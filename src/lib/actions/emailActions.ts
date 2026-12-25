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

export type PartnerEmailTheme = 'festive' | 'royal' | 'emerald' | 'amber' | 'slate';

export interface PersonalizedPartnerRecipient {
  email: string;
  name?: string;
  communityName?: string;
  groupLabel?: string;
  dashboardUrl?: string;
}

export interface PersonalizedPartnerEmailParams {
  recipients: PersonalizedPartnerRecipient[];
  subjectTemplate: string;
  greetingTemplate: string;
  badgeLabel: string;
  theme: PartnerEmailTheme;
  messageBody: string;
  heroImageUrl?: string | null;
  galleryImages?: { url: string; caption?: string }[];
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  senderDisplayName: string;
  brevoConfigOverride?: BrevoConfigOverride;
}

const THEME_PALETTES: Record<
  PartnerEmailTheme,
  {
    headerBg: string;
    headerAccent: string;
    badgeBg: string;
    badgeText: string;
    buttonBg: string;
    buttonText: string;
    borderAccent: string;
    tintBg: string;
  }
> = {
  festive: {
    headerBg: '#7f1d1d',
    headerAccent: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 55%, #065f46 100%)',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    buttonBg: '#b91c1c',
    buttonText: '#ffffff',
    borderAccent: '#fca5a5',
    tintBg: '#fffbeb',
  },
  royal: {
    headerBg: '#1e1b4b',
    headerAccent: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #4338ca 100%)',
    badgeBg: '#e0e7ff',
    badgeText: '#3730a3',
    buttonBg: '#4f46e5',
    buttonText: '#ffffff',
    borderAccent: '#c7d2fe',
    tintBg: '#f5f7ff',
  },
  emerald: {
    headerBg: '#064e3b',
    headerAccent: 'linear-gradient(135deg, #064e3b 0%, #0f766e 55%, #0284c7 100%)',
    badgeBg: '#d1fae5',
    badgeText: '#065f46',
    buttonBg: '#0d9488',
    buttonText: '#ffffff',
    borderAccent: '#99f6e4',
    tintBg: '#f0fdfa',
  },
  amber: {
    headerBg: '#78350f',
    headerAccent: 'linear-gradient(135deg, #78350f 0%, #b45309 55%, #d97706 100%)',
    badgeBg: '#fef3c7',
    badgeText: '#78350f',
    buttonBg: '#d97706',
    buttonText: '#ffffff',
    borderAccent: '#fde68a',
    tintBg: '#fffbeb',
  },
  slate: {
    headerBg: '#0f172a',
    headerAccent: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%)',
    badgeBg: '#e2e8f0',
    badgeText: '#0f172a',
    buttonBg: '#0f172a',
    buttonText: '#ffffff',
    borderAccent: '#cbd5e1',
    tintBg: '#f8fafc',
  },
};

function extractRecipientNames(rawName?: string): { firstName: string; fullName: string } {
  const cleaned = (rawName || '').replace(/[<>"]/g, '').trim();
  if (!cleaned || cleaned.includes('@')) {
    return { firstName: 'Valued Partner', fullName: 'Valued Partner' };
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const rawFirst = parts[0] || 'Valued Partner';
  const firstName = rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1);
  return { firstName, fullName: cleaned };
}

function applyPersonalizationTokens(
  template: string,
  tokens: { firstName: string; fullName: string; communityName: string }
): string {
  if (!template) return '';
  return template
    .replace(/\{\{\s*firstName\s*\}\}/gi, tokens.firstName)
    .replace(/\{\{\s*first_name\s*\}\}/gi, tokens.firstName)
    .replace(/\{\{\s*name\s*\}\}/gi, tokens.fullName)
    .replace(/\{\{\s*fullName\s*\}\}/gi, tokens.fullName)
    .replace(/\{\{\s*community\s*\}\}/gi, tokens.communityName || 'your community');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMessageBodyToHtml(body: string): string {
  const trimmed = (body || '').trim();
  if (!trimmed) return '';
  // If already contains HTML block tags, keep HTML structure
  if (/<(p|div|h[1-6]|ul|ol|li|br|strong|em|table)\b/i.test(trimmed)) {
    return trimmed;
  }
  // Convert plain text paragraphs cleanly
  return trimmed
    .split(/\n{2,}/)
    .map(
      (para) =>
        `<p style="margin: 0 0 16px 0; font-size: 16px; line-height: 1.65; color: #1e293b;">${escapeHtml(
          para
        ).replace(/\n/g, '<br/>')}</p>`
    )
    .join('');
}

function buildPersonalizedPartnerEmailHtml(opts: {
  greeting: string;
  badgeLabel: string;
  theme: PartnerEmailTheme;
  bodyHtml: string;
  heroImageUrl?: string | null;
  galleryImages?: { url: string; caption?: string }[];
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  senderDisplayName: string;
  groupLabel?: string;
}): string {
  const palette = THEME_PALETTES[opts.theme] || THEME_PALETTES.emerald;
  const validGallery = (opts.galleryImages || []).filter(
    (img) => img?.url && (img.url.startsWith('https://') || img.url.startsWith('http://'))
  );
  const validHero =
    opts.heroImageUrl &&
    (opts.heroImageUrl.startsWith('https://') || opts.heroImageUrl.startsWith('http://'))
      ? opts.heroImageUrl
      : null;

  let galleryHtml = '';
  if (validGallery.length === 1) {
    const g = validGallery[0];
    galleryHtml = `
      <div style="margin: 24px 0 8px 0; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0;">
        <img src="${escapeHtml(g.url)}" alt="${escapeHtml(g.caption || 'Community Hub Showcase')}" style="display: block; width: 100%; max-height: 340px; object-fit: cover;" />
        ${
          g.caption
            ? `<div style="padding: 10px 14px; background-color: #f8fafc; font-size: 13px; color: #475569; text-align: center;">${escapeHtml(
                g.caption
              )}</div>`
            : ''
        }
      </div>
    `;
  } else if (validGallery.length > 1) {
    const rows: string[] = [];
    for (let i = 0; i < validGallery.length; i += 2) {
      const left = validGallery[i];
      const right = validGallery[i + 1];
      rows.push(`
        <tr>
          <td width="50%" valign="top" style="padding: 6px;">
            <div style="border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; background: #f8fafc;">
              <img src="${escapeHtml(left.url)}" alt="${escapeHtml(left.caption || 'Community Hub')}" style="display: block; width: 100%; height: 170px; object-fit: cover;" />
              ${
                left.caption
                  ? `<div style="padding: 8px 10px; font-size: 12px; color: #475569;">${escapeHtml(left.caption)}</div>`
                  : ''
              }
            </div>
          </td>
          <td width="50%" valign="top" style="padding: 6px;">
            ${
              right
                ? `<div style="border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; background: #f8fafc;">
                    <img src="${escapeHtml(right.url)}" alt="${escapeHtml(right.caption || 'Community Hub')}" style="display: block; width: 100%; height: 170px; object-fit: cover;" />
                    ${
                      right.caption
                        ? `<div style="padding: 8px 10px; font-size: 12px; color: #475569;">${escapeHtml(right.caption)}</div>`
                        : ''
                    }
                  </div>`
                : ''
            }
          </td>
        </tr>
      `);
    }
    galleryHtml = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 18px 0 8px 0;">
        ${rows.join('')}
      </table>
    `;
  }

  return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 640px; margin: 0 auto; background-color: #ffffff; border-radius: 18px; overflow: hidden; border: 1px solid ${palette.borderAccent}; box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);">
      <tr>
        <td style="background-color: ${palette.headerBg}; background-image: ${palette.headerAccent}; padding: 32px 28px; color: #ffffff;">
          <div style="margin-bottom: 14px;">
            <span style="display: inline-block; background-color: ${palette.badgeBg}; color: ${palette.badgeText}; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; padding: 5px 12px; border-radius: 999px;">
              ${escapeHtml(opts.badgeLabel || 'Community Hub Partner Bulletin')}
            </span>
          </div>
          <h1 style="margin: 0; font-size: 26px; line-height: 1.25; font-weight: 800; color: #ffffff;">
            ${escapeHtml(opts.greeting)}
          </h1>
          <p style="margin: 8px 0 0 0; font-size: 13px; color: rgba(255,255,255,0.85);">
            From ${escapeHtml(opts.senderDisplayName || 'Community Hub HQ')}${
    opts.groupLabel ? ` &bull; ${escapeHtml(opts.groupLabel)}` : ''
  }
          </p>
        </td>
      </tr>
      ${
        validHero
          ? `<tr>
              <td style="padding: 0;">
                <img src="${escapeHtml(validHero)}" alt="${escapeHtml(opts.greeting)}" style="display: block; width: 100%; max-height: 320px; object-fit: cover;" />
              </td>
            </tr>`
          : ''
      }
      <tr>
        <td style="padding: 30px 28px 24px 28px; color: #1e293b;">
          <div style="font-size: 16px; line-height: 1.65; color: #1e293b;">
            ${opts.bodyHtml}
          </div>
          ${galleryHtml}
          ${
            opts.ctaLabel && opts.ctaUrl
              ? `<div style="margin: 28px 0 12px 0; text-align: center;">
                  <a href="${escapeHtml(opts.ctaUrl)}" style="display: inline-block; background-color: ${palette.buttonBg}; color: ${palette.buttonText}; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 28px; border-radius: 10px;">
                    ${escapeHtml(opts.ctaLabel)} &rarr;
                  </a>
                </div>`
              : ''
          }
          <div style="margin-top: 28px; padding: 16px 18px; border-radius: 12px; background-color: ${palette.tintBg}; border: 1px solid ${palette.borderAccent};">
            <p style="margin: 0; font-size: 14px; font-weight: 700; color: #0f172a;">
              Warm regards,
            </p>
            <p style="margin: 4px 0 0 0; font-size: 14px; color: #334155;">
              ${escapeHtml(opts.senderDisplayName || 'The Community Hub Team')}
            </p>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding: 18px 28px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">
            <strong>My Community Hub</strong> &bull; <a href="https://www.my-community-hub.co.uk" style="color: #0d9488; text-decoration: none;">my-community-hub.co.uk</a><br/>
            Sent privately as an individual 1-to-1 partner dispatch. Your email address is strictly protected and never visible to other recipients.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();
}

/**
 * Sends individually personalised 1-to-1 HTML emails to Partner & Staff groups or selected addresses
 * via Brevo `messageVersions` so every recipient gets their own name (`Merry Christmas, Ewan!`),
 * images, and dashboard link while keeping 100% of recipient email addresses completely private.
 */
export async function sendPersonalizedPartnerEmailsAction(
  params: PersonalizedPartnerEmailParams
): Promise<ActionResponse> {
  const {
    recipients,
    subjectTemplate,
    greetingTemplate,
    badgeLabel,
    theme,
    messageBody,
    heroImageUrl,
    galleryImages,
    ctaLabel,
    ctaUrl,
    senderDisplayName,
    brevoConfigOverride,
  } = params;

  const config = await getBrevoConfig(brevoConfigOverride);
  if (!config?.apiKey) {
    return { success: false, error: 'Brevo API key is not configured.' };
  }

  // Deduplicate & sanitize recipients
  const seen = new Set<string>();
  const cleanRecipients: PersonalizedPartnerRecipient[] = [];
  for (const r of recipients || []) {
    const rawEmail = typeof r?.email === 'string' ? r.email.trim() : '';
    if (!rawEmail || !rawEmail.includes('@')) continue;
    const lower = rawEmail.toLowerCase();
    if (
      lower.endsWith('@example.com') ||
      lower.endsWith('@communityhub.demo') ||
      seen.has(lower)
    ) {
      continue;
    }
    seen.add(lower);
    cleanRecipients.push({ ...r, email: rawEmail });
  }

  if (cleanRecipients.length === 0) {
    return { success: false, error: 'No valid recipient email addresses to send to.' };
  }

  const sender = {
    email: config.senderEmail,
    name: senderDisplayName || config.senderName || 'Community Hub',
  };

  try {
    const VERSION_BATCH_SIZE = 50;
    let totalSent = 0;

    for (let i = 0; i < cleanRecipients.length; i += VERSION_BATCH_SIZE) {
      const batch = cleanRecipients.slice(i, i + VERSION_BATCH_SIZE);

      const messageVersions = batch.map((recipient) => {
        const { firstName, fullName } = extractRecipientNames(recipient.name);
        const tokens = {
          firstName,
          fullName,
          communityName: recipient.communityName || 'your community',
        };

        const personalSubject =
          applyPersonalizationTokens(subjectTemplate, tokens).trim() ||
          'Message from Community Hub';
        const personalGreeting =
          applyPersonalizationTokens(greetingTemplate, tokens).trim() ||
          `Hello ${firstName},`;
        const personalBodyText = applyPersonalizationTokens(messageBody, tokens);
        const personalBodyHtml = formatMessageBodyToHtml(personalBodyText);

        const resolvedCtaUrl =
          ctaUrl === 'AUTO_DASHBOARD'
            ? recipient.dashboardUrl || 'https://www.my-community-hub.co.uk/home'
            : ctaUrl;

        const personalHtml = buildPersonalizedPartnerEmailHtml({
          greeting: personalGreeting,
          badgeLabel,
          theme,
          bodyHtml: personalBodyHtml,
          heroImageUrl,
          galleryImages,
          ctaLabel,
          ctaUrl: resolvedCtaUrl,
          senderDisplayName,
          groupLabel: recipient.groupLabel,
        });

        return {
          to: [
            {
              email: recipient.email,
              ...(recipient.name && !recipient.name.includes('@')
                ? { name: recipient.name.trim() }
                : {}),
            },
          ],
          subject: personalSubject,
          htmlContent: personalHtml,
        };
      });

      // Fallback root subject & htmlContent required by Brevo alongside messageVersions
      const fallbackSubject =
        applyPersonalizationTokens(subjectTemplate, {
          firstName: 'Valued Partner',
          fullName: 'Valued Partner',
          communityName: 'your community',
        }).trim() || 'Message from Community Hub';

      const payload =
        messageVersions.length === 1
          ? {
              sender,
              to: messageVersions[0].to,
              subject: messageVersions[0].subject,
              htmlContent: messageVersions[0].htmlContent,
            }
          : {
              sender,
              subject: fallbackSubject,
              htmlContent: messageVersions[0].htmlContent,
              messageVersions,
            };

      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'api-key': config.apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Brevo Personalized Dispatch Error:', errorData);
        throw new Error(`Brevo API Error: ${errorData.message || response.statusText}`);
      }

      totalSent += messageVersions.length;
    }

    try {
      const { firestore } = initializeAdminApp();
      firestore
        .collection('platform_settings')
        .doc('brevo')
        .set({ lastSentAt: Timestamp.now() }, { merge: true })
        .catch(() => {});
    } catch {}

    return { success: true, sentCount: totalSent };
  } catch (error: any) {
    console.error('Failed to send personalized partner emails:', error);
    return { success: false, error: error.message || 'Failed to dispatch partner emails.' };
  }
}
