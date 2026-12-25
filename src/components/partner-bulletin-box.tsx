'use client';

import * as React from 'react';
import {
  collection,
  doc,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import {
  Sparkles,
  X,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Mail,
  Eye,
} from 'lucide-react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export type PartnerDashboardGroup =
  | 'leaders'
  | 'businesses'
  | 'enterprises'
  | 'regional'
  | 'national'
  | 'couriers'
  | 'reporters'
  | 'staff';

type BulletinTheme = 'festive' | 'royal' | 'emerald' | 'amber' | 'slate';

type PartnerDispatchBulletin = {
  id: string;
  subject: string;
  greetingTemplate: string;
  badgeLabel: string;
  theme: BulletinTheme;
  messageBody: string;
  heroImageUrl?: string | null;
  heroImagePreview?: string | null;
  galleryImages?: { url: string; previewUrl?: string; caption?: string }[];
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  targetGroups?: PartnerDashboardGroup[];
  targetUserIds?: string[];
  pinToDashboard?: boolean;
  status?: string;
  expiresAt?: any;
  senderName?: string;
  createdAt?: any;
};

const THEME_STYLES: Record<
  BulletinTheme,
  {
    headerClass: string;
    borderClass: string;
    cardBgClass: string;
  }
> = {
  festive: {
    headerClass: 'bg-gradient-to-r from-red-900 via-red-800 to-emerald-900 text-white',
    borderClass: 'border-red-500/35',
    cardBgClass: 'bg-gradient-to-b from-amber-50/40 to-card dark:from-red-950/15 dark:to-card',
  },
  emerald: {
    headerClass: 'bg-gradient-to-r from-emerald-900 via-teal-800 to-sky-800 text-white',
    borderClass: 'border-teal-500/35',
    cardBgClass: 'bg-gradient-to-b from-teal-50/40 to-card dark:from-teal-950/15 dark:to-card',
  },
  royal: {
    headerClass: 'bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-800 text-white',
    borderClass: 'border-indigo-500/35',
    cardBgClass: 'bg-gradient-to-b from-indigo-50/40 to-card dark:from-indigo-950/15 dark:to-card',
  },
  amber: {
    headerClass: 'bg-gradient-to-r from-amber-900 via-amber-700 to-orange-700 text-white',
    borderClass: 'border-amber-500/35',
    cardBgClass: 'bg-gradient-to-b from-amber-50/40 to-card dark:from-amber-950/15 dark:to-card',
  },
  slate: {
    headerClass: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 text-white',
    borderClass: 'border-slate-500/35',
    cardBgClass: 'bg-card',
  },
};

function personalizeText(
  template: string,
  recipientName?: string,
  communityName?: string
): string {
  const cleaned = (recipientName || '').trim();
  const fullName = cleaned && !cleaned.includes('@') ? cleaned : 'Valued Partner';
  const firstName =
    fullName === 'Valued Partner'
      ? 'Valued Partner'
      : fullName.split(/\s+/)[0].replace(/^./, (c) => c.toUpperCase());

  return (template || '')
    .replace(/\{\{\s*firstName\s*\}\}/gi, firstName)
    .replace(/\{\{\s*first_name\s*\}\}/gi, firstName)
    .replace(/\{\{\s*name\s*\}\}/gi, fullName)
    .replace(/\{\{\s*fullName\s*\}\}/gi, fullName)
    .replace(/\{\{\s*community\s*\}\}/gi, communityName || 'Platform HQ');
}

export function PartnerBulletinBox({
  dashboardGroup,
  communityNameOverride,
  className,
}: {
  dashboardGroup: PartnerDashboardGroup;
  communityNameOverride?: string;
  className?: string;
}) {
  const { user } = useUser();
  const db = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user && db ? doc(db, 'users', user.uid) : null),
    [user, db]
  );
  const { data: userProfile } = useDoc<any>(userProfileRef);

  const [bulletins, setBulletins] = React.useState<PartnerDispatchBulletin[]>([]);
  const [dismissedIds, setDismissedIds] = React.useState<string[]>([]);
  const [collapsedIds, setCollapsedIds] = React.useState<string[]>([]);
  const [showDismissed, setShowDismissed] = React.useState(false);
  const [lightboxImage, setLightboxImage] = React.useState<{ url: string; caption?: string } | null>(
    null
  );

  const storageKey = user?.uid ? `hq_partner_bulletins_dismissed_${user.uid}` : null;

  React.useEffect(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setDismissedIds(JSON.parse(saved));
    } catch {}
  }, [storageKey]);

  React.useEffect(() => {
    if (!db || !user) return;

    const q = query(
      collection(db, 'partner_dispatches'),
      where('status', '==', 'Live')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const items: PartnerDispatchBulletin[] = [];

        snap.forEach((docSnap) => {
          const d = docSnap.data() as any;
          if (d.pinToDashboard === false) return;

          if (d.expiresAt) {
            const expMs = d.expiresAt?.toDate
              ? d.expiresAt.toDate().getTime()
              : d.expiresAt?.seconds
              ? d.expiresAt.seconds * 1000
              : new Date(d.expiresAt).getTime();
            if (!Number.isNaN(expMs) && now > expMs) return;
          }

          const groups: string[] = Array.isArray(d.targetGroups) ? d.targetGroups : [];
          const uids: string[] = Array.isArray(d.targetUserIds) ? d.targetUserIds : [];

          if (groups.includes(dashboardGroup) || uids.includes(user.uid)) {
            items.push({ id: docSnap.id, ...d });
          }
        });

        items.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() || (a.createdAt?.seconds || 0) * 1000;
          const tb = b.createdAt?.toMillis?.() || (b.createdAt?.seconds || 0) * 1000;
          return tb - ta;
        });

        setBulletins(items);
      },
      (err) => console.warn('PartnerBulletinBox listener notice:', err)
    );

    return () => unsub();
  }, [db, user, dashboardGroup]);

  if (!user || bulletins.length === 0) return null;

  const dismissBulletin = (id: string) => {
    const next = Array.from(new Set([...dismissedIds, id]));
    setDismissedIds(next);
    if (storageKey && typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
    }
  };

  const restoreAll = () => {
    setDismissedIds([]);
    setShowDismissed(false);
    if (storageKey && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }
  };

  const visibleBulletins = showDismissed
    ? bulletins
    : bulletins.filter((b) => !dismissedIds.includes(b.id));

  const hiddenCount = bulletins.length - visibleBulletins.length;

  const viewerName = userProfile?.name || user?.displayName || 'Team Member';
  const viewerCommunity =
    communityNameOverride ||
    userProfile?.primaryHomeCommunityName ||
    userProfile?.homeCommunityName ||
    userProfile?.communityName ||
    'Community Hub HQ';

  if (visibleBulletins.length === 0 && hiddenCount > 0) {
    return (
      <div className={cn('flex justify-end', className)}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={restoreAll}
          className="h-7 text-xs gap-1.5 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
        >
          <Mail className="h-3.5 w-3.5" />
          Show {hiddenCount} HQ Staff Bulletin{hiddenCount > 1 ? 's' : ''}
        </Button>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {visibleBulletins.map((b) => {
        const themeCfg = THEME_STYLES[b.theme] || THEME_STYLES.emerald;
        const isCollapsed = collapsedIds.includes(b.id);
        const greeting = personalizeText(
          b.greetingTemplate || b.subject,
          viewerName,
          viewerCommunity
        );
        const body = personalizeText(b.messageBody, viewerName, viewerCommunity);
        const heroImg = b.heroImagePreview || b.heroImageUrl || null;
        const gallery = (b.galleryImages || []).filter((g) => g?.previewUrl || g?.url);

        return (
          <div
            key={b.id}
            className={cn(
              'rounded-2xl border-2 shadow-md overflow-hidden transition-all',
              themeCfg.borderClass,
              themeCfg.cardBgClass
            )}
          >
            <div className={cn('px-5 py-4 sm:px-6', themeCfg.headerClass)}>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className="bg-white/95 text-slate-900 hover:bg-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5">
                      <Sparkles className="h-3 w-3 mr-1 text-amber-600" />
                      {b.badgeLabel || 'Community Hub HQ Bulletin'}
                    </Badge>
                    <span className="text-[10px] bg-black/25 text-white/90 px-2 py-0.5 rounded-full font-semibold">
                      Internal Staff &amp; Partners
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black tracking-tight leading-snug pt-0.5">
                    {greeting}
                  </h2>
                  <p className="text-xs text-white/85">
                    From <strong>{b.senderName || 'Community Hub HQ'}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white hover:bg-white/15 rounded-full"
                    onClick={() =>
                      setCollapsedIds((prev) =>
                        prev.includes(b.id) ? prev.filter((x) => x !== b.id) : [...prev, b.id]
                      )
                    }
                  >
                    {isCollapsed ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronUp className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white hover:bg-white/15 rounded-full"
                    onClick={() => dismissBulletin(b.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {!isCollapsed && (
              <div className="p-5 sm:p-6 space-y-4">
                <div
                  className={cn(
                    'grid gap-5 items-start',
                    heroImg ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
                  )}
                >
                  {heroImg && (
                    <div className="lg:col-span-5">
                      <button
                        type="button"
                        onClick={() => setLightboxImage({ url: heroImg, caption: greeting })}
                        className="group relative w-full rounded-xl overflow-hidden border shadow-xs block"
                      >
                        <img
                          src={heroImg}
                          alt={greeting}
                          className="w-full max-h-60 object-cover"
                        />
                        <span className="absolute bottom-2 right-2 bg-black/65 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Eye className="h-3 w-3" /> Enlarge
                        </span>
                      </button>
                    </div>
                  )}

                  <div className={cn('space-y-4', heroImg ? 'lg:col-span-7' : '')}>
                    <div className="text-sm sm:text-base text-foreground/90 whitespace-pre-line leading-relaxed">
                      {body}
                    </div>

                    {gallery.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                        {gallery.map((g, idx) => {
                          const src = g.previewUrl || g.url;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setLightboxImage({ url: src, caption: g.caption })}
                              className="group text-left rounded-xl overflow-hidden border bg-background"
                            >
                              <img
                                src={src}
                                alt={g.caption || 'Showcase'}
                                className="w-full h-24 object-cover"
                              />
                              {g.caption && (
                                <p className="text-[11px] text-muted-foreground p-1.5 truncate">
                                  {g.caption}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {b.ctaLabel && b.ctaUrl && b.ctaUrl !== 'AUTO_DASHBOARD' && (
                      <div className="pt-1">
                        <Button asChild size="sm" className="font-bold gap-1.5">
                          <a href={b.ctaUrl} target="_blank" rel="noopener noreferrer">
                            {b.ctaLabel}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      <Dialog open={!!lightboxImage} onOpenChange={(open) => !open && setLightboxImage(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm">
              {lightboxImage?.caption || 'HQ Bulletin Image'}
            </DialogTitle>
          </DialogHeader>
          {lightboxImage && (
            <img
              src={lightboxImage.url}
              alt={lightboxImage.caption || 'HQ Bulletin'}
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
