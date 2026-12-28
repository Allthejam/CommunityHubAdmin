'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { sendEmail } from '@/lib/actions/emailActions';
import { sendPushNotificationAction } from '@/lib/actions/notificationActions';

const PUBLIC_MAIN_APP_URL = (
  process.env.NEXT_PUBLIC_MAIN_APP_URL || 'https://www.my-community-hub.co.uk'
).replace(/\/+$/, '');

export function parseFirestoreTimestampMs(val: any): number | null {
  if (!val) return null;
  if (typeof val?.toDate === 'function') return val.toDate().getTime();
  if (typeof val?.seconds === 'number') return val.seconds * 1000;
  if (typeof val?._seconds === 'number') return val._seconds * 1000;
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export function formatScheduleWindowLabel(
  startDate?: Date | null,
  endDate?: Date | null
): string {
  const fmt = (d: Date) =>
    d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

  if (startDate && endDate) {
    return `${fmt(startDate)} → ${fmt(endDate)}`;
  }
  if (startDate) {
    return `Releases ${fmt(startDate)}`;
  }
  if (endDate) {
    return `Now → ${fmt(endDate)}`;
  }
  return fmt(new Date());
}

/**
 * Atomically transitions an announcement to `Live` (if still `Scheduled` or `Paused`),
 * claims `notificationsDispatched = true` inside a Firestore transaction so neither the
 * 5-minute Cloud Cron nor another open Admin tab can ever double-send, and dispatches:
 *   1. In-app notification bell records
 *   2. Web push notifications
 *   3. Private BCC Brevo emails (with branded HTML + HTTPS banner image) when `sendEmail` is enabled
 */
export async function dispatchClientAnnouncementDelivery(params: {
  db: Firestore;
  announcementId: string;
  actorId?: string;
}): Promise<{
  alreadyDispatched: boolean;
  recipientCount: number;
  bccSentCount: number;
  emailError: string | null;
}> {
  const { db, announcementId, actorId = 'system-scheduled-release' } = params;
  const annRef = doc(db, 'announcements', announcementId);

  const claimedData = await runTransaction(db, async (tx) => {
    const snap = await tx.get(annRef);
    if (!snap.exists()) return null;
    const d = snap.data();

    const prevHistory = Array.isArray(d.history) ? d.history : [];
    const needsLiveTransition = d.status !== 'Live';

    if (d.notificationsDispatched === true) {
      if (needsLiveTransition) {
        tx.update(annRef, {
          status: 'Live',
          activatedAt: Timestamp.now(),
          history: [
            ...prevHistory,
            { status: 'Live', actorId, timestamp: new Date() },
          ],
        });
      }
      return { __alreadyDispatched: true };
    }

    tx.update(annRef, {
      status: 'Live',
      activatedAt: Timestamp.now(),
      notificationsDispatched: true,
      notificationsDispatchedAt: serverTimestamp(),
      ...(needsLiveTransition
        ? {
            history: [
              ...prevHistory,
              { status: 'Live', actorId, timestamp: new Date() },
            ],
          }
        : {}),
    });

    return d;
  });

  if (!claimedData || (claimedData as any).__alreadyDispatched) {
    return {
      alreadyDispatched: true,
      recipientCount: 0,
      bccSentCount: 0,
      emailError: null,
    };
  }

  const data: any = claimedData;
  const isEmergency = data.type === 'Emergency';
  const isUrgent = data.severity === 'urgent';
  const priorityPrefix = isEmergency
    ? '🚨 EMERGENCY: '
    : isUrgent
    ? '⚠️ URGENT: '
    : '📢 ';
  const displaySubject = `${priorityPrefix}${data.subject || 'Platform Announcement'}`;
  const senderIdentity = data.sentBy || 'Platform Admin';
  const finalAudience = data.audience || { type: 'all' };
  const resolvedNames: string[] = Array.isArray(data.targetNames)
    ? data.targetNames
    : [];

  // Resolve targeted recipients via authenticated client Firestore
  const usersSnap = await getDocs(collection(db, 'users'));
  const targetCommunitySet = new Set<string>();

  if (data.communityId) {
    targetCommunitySet.add(data.communityId);
  }
  if (finalAudience.type === 'location') {
    const audComms: string[] = finalAudience.communities || [];
    const audRegs: string[] = finalAudience.regions || [];
    const audStates: string[] = finalAudience.states || [];
    const audCountries: string[] = finalAudience.countries || [];

    if (audComms.length > 0) {
      audComms.forEach((id) => targetCommunitySet.add(id));
    } else if (
      audRegs.length > 0 ||
      audStates.length > 0 ||
      audCountries.length > 0
    ) {
      const commsSnap = await getDocs(collection(db, 'communities'));
      commsSnap.forEach((cDoc) => {
        const c = cDoc.data();
        if (
          (audRegs.length > 0 &&
            ((c.regionId && audRegs.includes(c.regionId)) ||
              (c.region && resolvedNames.includes(c.region)))) ||
          (audStates.length > 0 &&
            ((c.stateId && audStates.includes(c.stateId)) ||
              (c.state && resolvedNames.includes(c.state)))) ||
          (audCountries.length > 0 &&
            ((c.countryId && audCountries.includes(c.countryId)) ||
              (c.country && resolvedNames.includes(c.country))))
        ) {
          targetCommunitySet.add(cDoc.id);
        }
      });
    }
  }

  const roleTargets = new Set<string>(
    finalAudience.type === 'roles' && Array.isArray(finalAudience.roles)
      ? finalAudience.roles.map((r: string) => r.toLowerCase())
      : []
  );

  const recipientIds: string[] = [];
  const emailRecipients: { email: string; name?: string }[] = [];

  usersSnap.forEach((uDoc) => {
    const u = uDoc.data();
    const uid = uDoc.id;
    const rawEmail = typeof u.email === 'string' ? u.email.trim() : '';
    const lowerEmail = rawEmail.toLowerCase();

    if (
      u.isDemo === true ||
      u.isSeeded === true ||
      uid.startsWith('demo_') ||
      lowerEmail.endsWith('@example.com') ||
      lowerEmail.endsWith('@communityhub.demo')
    ) {
      return;
    }

    let matched = false;
    if (finalAudience.type === 'all') {
      matched = true;
    } else if (finalAudience.type === 'roles') {
      const uRole = String(u.role || '').toLowerCase();
      const uAccType = String(u.accountType || '').toLowerCase();
      matched = roleTargets.has(uRole) || roleTargets.has(uAccType);
    } else if (finalAudience.type === 'location' || targetCommunitySet.size > 0) {
      const userComms = [
        u.primaryHomeCommunityId,
        u.homeCommunityId,
        u.communityId,
        ...(Array.isArray(u.memberOf) ? u.memberOf : []),
      ].filter(Boolean);
      matched =
        userComms.some((cid: string) => targetCommunitySet.has(cid)) ||
        ((finalAudience.regions?.length || 0) > 0 &&
          ((u.regionId && finalAudience.regions.includes(u.regionId)) ||
            (u.region && resolvedNames.includes(u.region)))) ||
        ((finalAudience.states?.length || 0) > 0 &&
          ((u.stateId && finalAudience.states.includes(u.stateId)) ||
            (u.state && resolvedNames.includes(u.state)))) ||
        ((finalAudience.countries?.length || 0) > 0 &&
          ((u.countryId && finalAudience.countries.includes(u.countryId)) ||
            (u.country && resolvedNames.includes(u.country))));
    }

    if (!matched) return;

    recipientIds.push(uid);

    const standardEnabled = u.mailingLists?.standard !== false;
    if (rawEmail && rawEmail.includes('@') && (isEmergency || standardEnabled)) {
      emailRecipients.push({
        email: rawEmail,
        name: u.name || u.displayName || '',
      });
    }
  });

  // 1. Write batched in-app notifications
  if (recipientIds.length > 0) {
    try {
      const BATCH_SIZE = 450;
      const nowIso = new Date().toISOString();
      for (let i = 0; i < recipientIds.length; i += BATCH_SIZE) {
        const chunk = recipientIds.slice(i, i + BATCH_SIZE);
        const batch = writeBatch(db);
        chunk.forEach((recipientId) => {
          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            recipientId,
            type: 'Platform Announcement',
            subject: displaySubject,
            from: senderIdentity,
            date: nowIso,
            status: 'New',
            relatedId: announcementId,
          });
        });
        await batch.commit();
      }
    } catch (notifErr) {
      console.warn('[client-announcement-dispatcher] Notification batch notice:', notifErr);
    }

    // 2. Best-effort web push dispatch
    sendPushNotificationAction({
      audience: { type: 'users', value: recipientIds },
      notification: {
        title: displaySubject,
        body: `${senderIdentity}: ${String(data.message || '')
          .replace(/<[^>]*>?/gm, '')
          .substring(0, 100)}...`,
        tag: announcementId,
      },
    }).catch(() => {});
  }

  // 3. Private BCC Brevo Email Dispatch (when sendEmail or Emergency)
  let bccSentCount = 0;
  let emailError: string | null = null;

  if (data.sendEmail || isEmergency) {
    if (emailRecipients.length > 0) {
      let brevoConfigOverride:
        | { apiKey?: string; senderEmail?: string; senderName?: string }
        | undefined;
      try {
        const brevoSnap = await getDoc(doc(db, 'platform_settings', 'brevo'));
        if (brevoSnap.exists()) {
          const bd = brevoSnap.data();
          brevoConfigOverride = {
            apiKey: bd.apiKey,
            senderEmail: bd.senderEmail,
            senderName: bd.senderName || 'Community Hub',
          };
        }
      } catch {
        // Fallback to server env credentials
      }

      let bannerImgUrl = '';
      if (typeof data.image === 'string' && data.image.trim()) {
        bannerImgUrl = data.image.startsWith('http')
          ? data.image.trim()
          : `${PUBLIC_MAIN_APP_URL}/api/announcement-image/${encodeURIComponent(
              announcementId
            )}.jpg`;
      }

      const headerBg = isEmergency
        ? '#b91c1c'
        : isUrgent
        ? '#d97706'
        : '#0f172a';

      const richHtml = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
          <div style="background:${headerBg};color:#ffffff;padding:22px 26px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;opacity:0.88;margin-bottom:6px;">
              ${senderIdentity} • Official Broadcast
            </div>
            <h1 style="margin:0;font-size:22px;line-height:1.3;font-weight:800;color:#ffffff;">
              ${data.subject}
            </h1>
          </div>
          ${
            bannerImgUrl
              ? `<div style="background:#0f172a;text-align:center;"><img src="${bannerImgUrl}" alt="${String(
                  data.subject || 'Announcement'
                ).replace(/"/g, '&quot;')}" style="display:block;width:100%;max-height:360px;object-fit:cover;" /></div>`
              : ''
          }
          <div style="padding:24px 26px;color:#1e293b;font-size:15px;line-height:1.65;">
            ${data.message}
            <div style="margin-top:26px;padding-top:18px;border-top:1px solid #e2e8f0;text-align:center;">
              <a href="${PUBLIC_MAIN_APP_URL}/home" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">
                Open My Community Hub →
              </a>
            </div>
          </div>
          <div style="background:#f8fafc;padding:14px 26px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
            Sent from <strong>${senderIdentity}</strong> via <a href="${PUBLIC_MAIN_APP_URL}" style="color:#0284c7;text-decoration:none;">my-community-hub.co.uk</a>
          </div>
        </div>
      `;

      const emailResult = await sendEmail({
        to: [],
        bcc: emailRecipients,
        forceBcc: true,
        subject: displaySubject,
        htmlContent: richHtml,
        brevoConfigOverride,
      });

      if (emailResult.success) {
        bccSentCount = emailResult.sentCount ?? emailRecipients.length;
        setDoc(
          doc(db, 'platform_settings', 'brevo'),
          { lastSentAt: serverTimestamp() },
          { merge: true }
        ).catch(() => {});
      } else {
        emailError = emailResult.error || 'Brevo email dispatch failed.';
      }
    } else {
      emailError = 'No eligible user email addresses matched the selected audience.';
    }
  }

  return {
    alreadyDispatched: false,
    recipientCount: recipientIds.length,
    bccSentCount,
    emailError,
  };
}

/**
 * Checks all `announcements` in memory for:
 *  1. `status === 'Scheduled'` where `startDate <= now` -> auto-releases and dispatches notifications & BCC emails.
 *  2. `status === 'Live'` where explicit `endDate <= now` -> auto-archives.
 */
export async function processDueAnnouncementsInAdminClient(params: {
  db: Firestore;
  announcements: any[];
  actorId?: string;
}): Promise<{ releasedTitles: string[]; archivedTitles: string[] }> {
  const { db, announcements, actorId = 'admin-live-scheduler' } = params;
  const nowMs = Date.now();
  const releasedTitles: string[] = [];
  const archivedTitles: string[] = [];

  for (const item of announcements) {
    if (item.status === 'Scheduled') {
      const startMs = parseFirestoreTimestampMs(item.startDate);
      if (startMs !== null && startMs <= nowMs) {
        const res = await dispatchClientAnnouncementDelivery({
          db,
          announcementId: item.id,
          actorId,
        });
        if (!res.alreadyDispatched) {
          releasedTitles.push(item.subject || item.id);
        }
      }
    } else if (item.status === 'Live') {
      const endMs = parseFirestoreTimestampMs(item.endDate);
      if (endMs !== null && endMs <= nowMs) {
        const prevHistory = Array.isArray(item.history) ? item.history : [];
        await updateDoc(doc(db, 'announcements', item.id), {
          status: 'Archived',
          archivedAt: Timestamp.now(),
          history: [
            ...prevHistory,
            {
              status: 'Archived',
              actorId: 'system-scheduled-expiry',
              timestamp: new Date(),
            },
          ],
        });
        archivedTitles.push(item.subject || item.id);
      }
    }
  }

  return { releasedTitles, archivedTitles };
}
