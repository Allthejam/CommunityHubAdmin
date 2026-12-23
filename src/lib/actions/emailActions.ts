'use server';

import { initializeAdminApp } from '@/firebase/admin-app';
import { Timestamp } from 'firebase-admin/firestore';

type ActionResponse = {
  success: boolean;
  error?: string;
  sentCount?: number;
};

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface BrevoConfigOverride {
  apiKey?: string;
  senderEmail?: string;
  senderName?: string;
}

export interface EmailParams {
  to: EmailRecipient[];
  bcc?: EmailRecipient[];
  /**
   * When true (or automatically whenever >1 recipient or any bcc is provided),
   * all recipient addresses are strictly isolated in BCC with `to` set to the
   * platform sender address so no recipient's email is ever visible to others.
   */
  forceBcc?: boolean;
  subject: string;
  htmlContent: string;
  brevoConfigOverride?: BrevoConfigOverride;
}

let cachedBrevoConfig: { apiKey: string; senderEmail: string; senderName: string } | null = null;

async function getBrevoConfig(
  override?: BrevoConfigOverride
): Promise<{ apiKey: string; senderEmail: string; senderName: string } | null> {
  const defaultSenderEmail = process.env.BREVO_SENDER_EMAIL || 'info@my-community-hub.co.uk';
  const defaultSenderName = 'Community Hub';

  if (override?.apiKey && override.apiKey.trim().length > 15) {
    return {
      apiKey: override.apiKey.trim(),
      senderEmail: (override.senderEmail || defaultSenderEmail).trim(),
      senderName: (override.senderName || defaultSenderName).trim(),
    };
  }

  const envKey = process.env.BREVO_API_KEY;
  if (envKey && envKey.trim().length > 15) {
    return {
      apiKey: envKey.trim(),
      senderEmail: (override?.senderEmail || defaultSenderEmail).trim(),
      senderName: (override?.senderName || defaultSenderName).trim(),
    };
  }

  if (cachedBrevoConfig) {
    return cachedBrevoConfig;
  }

  try {
    const { firestore } = initializeAdminApp();
    const doc = await firestore.collection('platform_settings').doc('brevo').get();
    if (doc.exists) {
      const data = doc.data();
      if (data?.apiKey) {
        cachedBrevoConfig = {
          apiKey: String(data.apiKey).trim(),
          senderEmail: String(data.senderEmail || defaultSenderEmail).trim(),
          senderName: String(data.senderName || defaultSenderName).trim(),
        };
        return cachedBrevoConfig;
      }
    }
  } catch (err) {
    console.error('Failed to load Brevo config from platform_settings/brevo:', err);
  }

  return null;
}

function sanitizeAndDedupeRecipients(list: EmailRecipient[] | undefined): EmailRecipient[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const clean: EmailRecipient[] = [];
  for (const item of list) {
    const rawEmail = typeof item?.email === 'string' ? item.email.trim() : '';
    if (!rawEmail || !rawEmail.includes('@')) continue;
    const lower = rawEmail.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    clean.push({
      email: rawEmail,
      ...(item.name ? { name: item.name.trim() } : {}),
    });
  }
  return clean;
}

export async function sendEmail(params: EmailParams): Promise<ActionResponse> {
  const { to, bcc, forceBcc, subject, htmlContent, brevoConfigOverride } = params;

  const config = await getBrevoConfig(brevoConfigOverride);
  if (!config?.apiKey) {
    console.error('Brevo API key is not configured.');
    return { success: false, error: 'Email service is not configured on the server.' };
  }

  const sender = {
    email: config.senderEmail,
    name: config.senderName || 'Community Hub',
  };
  const senderLower = sender.email.toLowerCase();

  const cleanTo = sanitizeAndDedupeRecipients(to);
  const cleanBcc = sanitizeAndDedupeRecipients(bcc);

  // HARD PRIVACY GUARD:
  // Only send directly in `to` when it is strictly a 1-to-1 single-recipient transactional email
  // with zero `bcc` entries and `forceBcc` not set.
  // Whenever >1 recipient exists OR `bcc` is provided OR `forceBcc` is true, 100% of user
  // addresses are forced into chunked BCC with `to` set exclusively to the platform sender.
  const isSingleDirectEmail = !forceBcc && cleanBcc.length === 0 && cleanTo.length === 1;

  try {
    if (isSingleDirectEmail) {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'api-key': config.apiKey,
        },
        body: JSON.stringify({
          sender,
          to: [cleanTo[0]],
          subject,
          htmlContent,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Brevo API Error:', errorData);
        throw new Error(`Brevo API Error: ${errorData.message || response.statusText}`);
      }

      const responseData = await response.json().catch(() => ({}));
      console.log('1-to-1 email sent successfully via Brevo. Message ID:', responseData.messageId);
    } else {
      const combined = sanitizeAndDedupeRecipients([...cleanTo, ...cleanBcc]);
      if (combined.length === 0) {
        return { success: false, error: 'No valid email recipients provided.' };
      }

      // Exclude sender.email from BCC because `to` already sends to `sender.email`
      // (Brevo rejects payloads where the same address appears in both `to` and `bcc`).
      const privateBccAll = combined.filter((r) => r.email.toLowerCase() !== senderLower);

      if (privateBccAll.length === 0) {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'api-key': config.apiKey,
          },
          body: JSON.stringify({
            sender,
            to: [{ email: sender.email, name: sender.name }],
            subject,
            htmlContent,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('Brevo API Error:', errorData);
          throw new Error(`Brevo API Error: ${errorData.message || response.statusText}`);
        }
      } else {
        const BCC_CHUNK_SIZE = 90;
        for (let i = 0; i < privateBccAll.length; i += BCC_CHUNK_SIZE) {
          const bccChunk = privateBccAll.slice(i, i + BCC_CHUNK_SIZE);
          const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
              'api-key': config.apiKey,
            },
            body: JSON.stringify({
              sender,
              to: [{ email: sender.email, name: sender.name }],
              bcc: bccChunk,
              subject,
              htmlContent,
            }),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('Brevo BCC Batch API Error:', errorData);
            throw new Error(`Brevo API Error: ${errorData.message || response.statusText}`);
          }

          const responseData = await response.json().catch(() => ({}));
          console.log(
            `BCC email batch sent via Brevo (${bccChunk.length} hidden recipients). Message ID:`,
            responseData.messageId
          );
        }
      }
    }

    // Best-effort update of lastSentAt in Firestore platform_settings/brevo
    try {
      const { firestore } = initializeAdminApp();
      firestore
        .collection('platform_settings')
        .doc('brevo')
        .set({ lastSentAt: Timestamp.now() }, { merge: true })
        .catch(() => {});
    } catch {}

    return {
      success: true,
      sentCount: isSingleDirectEmail ? 1 : sanitizeAndDedupeRecipients([...cleanTo, ...cleanBcc]).length,
    };
  } catch (error: any) {
    console.error('Failed to send email:', error);
    return { success: false, error: error.message };
  }
}
