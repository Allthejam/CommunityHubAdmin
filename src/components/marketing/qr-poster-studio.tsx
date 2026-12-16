'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  QrCode,
  Printer,
  Download,
  Copy,
  Check,
  Sparkles,
  Image as ImageIcon,
  Shuffle,
  Upload,
  MapPin,
  User,
  Briefcase,
  Crown,
  Building,
  Globe,
  Map as MapIcon,
  Layers,
  LayoutGrid,
  FileImage,
  Search,
  CheckCircle2,
  ChevronDown,
  Smartphone,
  ShieldCheck,
  Store,
  Bell,
} from 'lucide-react';

export type PosterAccountTypeKey =
  | 'personal'
  | 'business'
  | 'leader'
  | 'enterprise'
  | 'regional'
  | 'national'
  | 'all';

export type PosterAccountConfig = {
  key: PosterAccountTypeKey;
  label: string;
  shortLabel: string;
  badgeText: string;
  signupPath: string;
  qrDarkColor: string;
  accentHex: string;
  borderClass: string;
  bgTintClass: string;
  badgeClass: string;
  icon: React.ElementType;
  defaultHeadline: (townName?: string) => string;
  defaultSubheadline: (townName?: string) => string;
  bullets: string[];
  ctaInstruction: string;
  usesCommunityParam: boolean;
};

export const POSTER_ACCOUNT_CONFIGS: PosterAccountConfig[] = [
  {
    key: 'personal',
    label: 'Personal / Resident Account',
    shortLabel: 'Residents (Free)',
    badgeText: 'FREE RESIDENT ACCESS',
    signupPath: '/signup/personal',
    qrDarkColor: '#064e3b',
    accentHex: '#059669',
    borderClass: 'border-emerald-500',
    bgTintClass: 'bg-emerald-500/10',
    badgeClass: 'bg-emerald-600 text-white',
    icon: User,
    defaultHeadline: (town) =>
      town ? `Your ${town}, Connected in One Trusted Hub.` : 'Your Town, Connected in One Trusted Hub.',
    defaultSubheadline: (town) =>
      town
        ? `Skip the noisy social media feeds. Get ${town}'s verified daily updates, local shops, events, and civic alerts — 100% free for residents.`
        : 'Skip the noisy social media feeds. Get verified local updates, independent shops, events, and civic alerts — 100% free for residents.',
    bullets: [
      '8:00 AM Daily Morning Briefing: weather, 30-mile roadworks & school alerts',
      'Shop your Virtual High Street with local Community Courier doorstep delivery',
      'What’s On guides, Events Calendar, Buy/Swap/Sell & Lost and Found boards',
      'Have your say in Community Polls & stay protected with Emergency Resilience alerts',
    ],
    ctaInstruction: 'Scan to Join Free as a Resident',
    usesCommunityParam: true,
  },
  {
    key: 'business',
    label: 'Local Business & Shop Account',
    shortLabel: 'Local Shops & Trades',
    badgeText: 'VIRTUAL HIGH STREET',
    signupPath: '/signup/business',
    qrDarkColor: '#78350f',
    accentHex: '#d97706',
    borderClass: 'border-amber-500',
    bgTintClass: 'bg-amber-500/10',
    badgeClass: 'bg-amber-600 text-white',
    icon: Store,
    defaultHeadline: (town) =>
      town
        ? `Bring Your Business onto ${town}’s Virtual High Street.`
        : 'Bring Your Business onto Your Town’s Virtual High Street.',
    defaultSubheadline: (town) =>
      town
        ? `Reach verified local residents in ${town} with zero algorithm suppression, 0% order commission, and local community reinvestment.`
        : 'Reach verified local residents with zero algorithm suppression, 0% order commission, and local community reinvestment.',
    bullets: [
      'Full Business Directory listing, local offers, and community event promotion',
      'Interactive eCommerce Storefront with Click & Collect and local Courier delivery',
      'Zero commission per order — keep your margins inside the local economy',
      '40%+ of subscription revenue stays directly in your local community',
    ],
    ctaInstruction: 'Scan to Register Your Business',
    usesCommunityParam: true,
  },
  {
    key: 'leader',
    label: 'Community Leader Account',
    shortLabel: 'Community Leaders',
    badgeText: 'LEAD YOUR TOWN HUB',
    signupPath: '/signup/leader',
    qrDarkColor: '#1e1b4b',
    accentHex: '#4f46e5',
    borderClass: 'border-indigo-500',
    bgTintClass: 'bg-indigo-500/10',
    badgeClass: 'bg-indigo-600 text-white',
    icon: Crown,
    defaultHeadline: (town) =>
      town
        ? `Step Up & Lead ${town}’s Digital Community Hub.`
        : 'Step Up & Lead Your Town’s Digital Community Hub.',
    defaultSubheadline: () =>
      'Empower local residents, champion independent High Street shops, coordinate civil resilience, and earn 40%+ local revenue share.',
    bullets: [
      'Earn 40%–70% revenue share to fund local projects or run a sustainable hub',
      'Publish 8:00 AM Leader Notices, Community Polls, Petitions & What’s On guides',
      'Approve local High Street businesses, charities, and community couriers',
      'Coordinate local Emergency & Civil Resilience (CEAP) protocols and volunteers',
    ],
    ctaInstruction: 'Scan to Apply as a Community Leader',
    usesCommunityParam: true,
  },
  {
    key: 'enterprise',
    label: 'Enterprise & Multi-Site Group',
    shortLabel: 'Enterprise & Groups',
    badgeText: 'ENTERPRISE DIRECTORY',
    signupPath: '/signup/enterprise',
    qrDarkColor: '#3b0764',
    accentHex: '#9333ea',
    borderClass: 'border-purple-500',
    bgTintClass: 'bg-purple-500/10',
    badgeClass: 'bg-purple-600 text-white',
    icon: Building,
    defaultHeadline: (town) =>
      town
        ? `Connect Your Organisation with ${town} & Surrounding Hubs.`
        : 'Connect Your Organisation Across Local Community Hubs.',
    defaultSubheadline: () =>
      'Built for multi-branch organisations, regional employers, hospitality groups, and community enterprises.',
    bullets: [
      'Showcase multiple branches or group services in the Enterprise Directory',
      'Post local vacancies, public events, and multi-community promotions',
      'Optional eCommerce storefront & Click-and-Collect ordering',
      'Direct engagement with verified residents without pay-per-click waste',
    ],
    ctaInstruction: 'Scan for Enterprise Registration',
    usesCommunityParam: true,
  },
  {
    key: 'regional',
    label: 'Regional Authority & Network',
    shortLabel: 'Councils & Parks',
    badgeText: 'REGIONAL AUTHORITY',
    signupPath: '/signup/regional',
    qrDarkColor: '#134e4a',
    accentHex: '#0d9488',
    borderClass: 'border-teal-500',
    bgTintClass: 'bg-teal-500/10',
    badgeClass: 'bg-teal-600 text-white',
    icon: MapIcon,
    defaultHeadline: () => 'Verified Regional Broadcasts for Councils & National Parks.',
    defaultSubheadline: () =>
      'Map your statutory boundary once and communicate directly with every connected town and village inside your jurisdiction.',
    bullets: [
      'Custom GeoJSON regional boundary spanning multiple towns & parishes',
      'Verified regional announcements, public consultations, and surveys',
      'Multi-community severe weather, flood, wildfire, and utility alerts',
      'Direct coordination with local Community Leaders and resilience teams',
    ],
    ctaInstruction: 'Scan for Regional Network Access',
    usesCommunityParam: false,
  },
  {
    key: 'national',
    label: 'National Brand Advertiser',
    shortLabel: 'National Brands',
    badgeText: 'NATIONAL SPONSORSHIP',
    signupPath: '/signup/national',
    qrDarkColor: '#0f172a',
    accentHex: '#2563eb',
    borderClass: 'border-blue-500',
    bgTintClass: 'bg-blue-500/10',
    badgeClass: 'bg-blue-600 text-white',
    icon: Globe,
    defaultHeadline: () => 'Ethical National Sponsorship — Zero Pay-Per-Click.',
    defaultSubheadline: () =>
      'Reach engaged UK towns and villages with transparent flat-rate campaigns that reinvest directly into grass-roots communities.',
    bullets: [
      'Flat monthly or annual sponsorship — unlimited impressions & clicks',
      'Interest and regional targeting across active UK Community Hubs',
      'Trusted, brand-safe civic environment free from social media toxicity',
      'Directly supports local community infrastructure and town initiatives',
    ],
    ctaInstruction: 'Scan for National Advertiser Portal',
    usesCommunityParam: false,
  },
  {
    key: 'all',
    label: 'All-in-One Account Chooser',
    shortLabel: 'Choose Account Type',
    badgeText: 'ALL ACCOUNT TYPES',
    signupPath: '/signup/account-type',
    qrDarkColor: '#064e3b',
    accentHex: '#059669',
    borderClass: 'border-emerald-600',
    bgTintClass: 'bg-emerald-500/10',
    badgeClass: 'bg-emerald-700 text-white',
    icon: Layers,
    defaultHeadline: (town) =>
      town ? `Welcome to ${town}’s Official Community Hub.` : 'Welcome to Community Hub — Your Digital Town Square.',
    defaultSubheadline: (town) =>
      town
        ? `Residents, local shops, community groups, and leaders in ${town} — scan below to choose your account and get connected.`
        : 'Residents, independent shops, community groups, and local leaders — scan below to choose your account and get connected.',
    bullets: [
      'Residents: Free 8:00 AM Daily Briefing, GPS Map, Events & High Street shopping',
      'Local Businesses: Directory listing, 0% commission storefront & local couriers',
      'Civic Voice: Polls, Petitions, Buy/Swap/Sell, Charities & Lost and Found',
      'Emergency Resilience: Verified local alerts & volunteer coordination',
    ],
    ctaInstruction: 'Scan to Choose Your Account',
    usesCommunityParam: true,
  },
];

type ArtworkMode = 'collage' | 'highstreet' | 'economy' | 'editorial';
type PosterLayoutMode = 'single' | 'multi';

type GalleryPhoto = {
  id: string;
  url: string;
  label: string;
};

type CommunityOption = {
  id: string;
  name: string;
  region?: string;
  state?: string;
  country?: string;
  status?: string;
};

/**
 * Renders a high-resolution (1024x1024) QR code offscreen with Error Correction Level H,
 * embeds the Community Hub logo in the center, and displays a strictly sized crisp <img>
 * so qrcode's inline canvas style mutation (1024px) never enlarges the poster QR.
 */
export function LogoQRCodeCanvas({
  url,
  darkColor = '#064e3b',
  accentColor = '#059669',
  displaySize = 136,
  className,
  onDataUrlReady,
}: {
  url: string;
  darkColor?: string;
  accentColor?: string;
  displaySize?: number;
  className?: string;
  onDataUrlReady?: (dataUrl: string) => void;
}) {
  const [dataUrl, setDataUrl] = React.useState<string>('');
  const onReadyRef = React.useRef(onDataUrlReady);
  onReadyRef.current = onDataUrlReady;

  React.useEffect(() => {
    let cancelled = false;
    if (!url || typeof document === 'undefined') return;

    const HI_RES = 1024;
    const offscreen = document.createElement('canvas');
    offscreen.width = HI_RES;
    offscreen.height = HI_RES;

    const publish = () => {
      if (cancelled) return;
      try {
        const png = offscreen.toDataURL('image/png');
        setDataUrl(png);
        onReadyRef.current?.(png);
      } catch {
        // ignore
      }
    };

    const drawRoundedRect = (
      ctx: CanvasRenderingContext2D,
      rx: number,
      ry: number,
      rw: number,
      rh: number,
      rr: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(rx + rr, ry);
      ctx.lineTo(rx + rw - rr, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
      ctx.lineTo(rx + rw, ry + rh - rr);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
      ctx.lineTo(rx + rr, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr);
      ctx.lineTo(rx, ry + rr);
      ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
      ctx.closePath();
    };

    const drawLogoBadge = (ctx: CanvasRenderingContext2D) => {
      const badgeSize = Math.round(HI_RES * 0.22);
      const half = badgeSize / 2;
      const cx = HI_RES / 2;
      const cy = HI_RES / 2;
      const x = cx - half;
      const y = cy - half;
      const radius = Math.round(badgeSize * 0.24);

      ctx.save();
      drawRoundedRect(ctx, x - 12, y - 12, badgeSize + 24, badgeSize + 24, radius + 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      drawRoundedRect(ctx, x, y, badgeSize, badgeSize, radius);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = accentColor;
      ctx.stroke();
      ctx.restore();

      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const pad = Math.round(badgeSize * 0.14);
        ctx.save();
        drawRoundedRect(ctx, x + 6, y + 6, badgeSize - 12, badgeSize - 12, Math.max(8, radius - 4));
        ctx.clip();
        ctx.drawImage(img, x + pad, y + pad, badgeSize - pad * 2, badgeSize - pad * 2);
        ctx.restore();
        publish();
      };
      img.onerror = () => {
        if (cancelled) return;
        ctx.save();
        drawRoundedRect(ctx, x + 14, y + 14, badgeSize - 28, badgeSize - 28, Math.max(8, radius - 8));
        ctx.fillStyle = accentColor;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 84px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CH', cx, cy + 4);
        ctx.restore();
        publish();
      };
      img.src = '/marketing/hub-logo.png';
    };

    QRCode.toCanvas(
      offscreen,
      url,
      {
        errorCorrectionLevel: 'H',
        width: HI_RES,
        margin: 2,
        color: {
          dark: darkColor,
          light: '#FFFFFF',
        },
      },
      (err) => {
        if (err || cancelled) return;
        const ctx = offscreen.getContext('2d');
        if (ctx) {
          publish();
          drawLogoBadge(ctx);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [url, darkColor, accentColor]);

  return (
    <div
      style={{ width: displaySize, height: displaySize }}
      className={cn(
        'rounded-lg bg-white p-1 flex items-center justify-center shrink-0 mx-auto overflow-hidden',
        className
      )}
    >
      {dataUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={dataUrl}
          alt="Community Hub QR Code"
          style={{ width: '100%', height: '100%' }}
          className="block w-full h-full object-contain"
        />
      ) : (
        <div className="w-full h-full rounded bg-slate-100 animate-pulse" />
      )}
    </div>
  );
}

const FALLBACK_ARTWORK_PHOTOS: GalleryPhoto[] = [
  {
    id: 'builtin-highstreet',
    url: '/marketing/town-high-street.jpg',
    label: 'UK Market Town High Street',
  },
  {
    id: 'builtin-economy',
    url: '/marketing/connected-local-economy.jpg',
    label: 'Connected Local Economy & Courier',
  },
];

export interface QRPosterStudioProps {
  mode: 'admin' | 'leader';
  lockedCommunity?: {
    id: string;
    name: string;
    region?: string;
    state?: string;
  } | null;
  initialGalleryImages?: { id: string; url: string; description?: string; path?: string }[];
}

export function QRPosterStudio({
  mode,
  lockedCommunity,
  initialGalleryImages,
}: QRPosterStudioProps) {
  const db = useFirestore();
  const { toast } = useToast();

  // Base site URL
  const [baseUrl, setBaseUrl] = React.useState('https://www.my-community-hub.co.uk');

  // Target Community Hub state (Admin can pick any hub or Platform-Wide; Leader is locked to their hub)
  const [communities, setCommunities] = React.useState<CommunityOption[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = React.useState<string>(
    lockedCommunity?.id || ''
  );
  const [hubPickerOpen, setHubPickerOpen] = React.useState(false);
  const [hubSearch, setHubSearch] = React.useState('');
  const hubPickerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (lockedCommunity?.id) {
      setSelectedCommunityId(lockedCommunity.id);
    }
  }, [lockedCommunity?.id]);

  // Load communities list in Admin mode
  React.useEffect(() => {
    if (mode !== 'admin' || !db) return;
    const q = query(collection(db, 'communities'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: CommunityOption[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: (data.name as string) || 'Unnamed Hub',
              region: data.region as string | undefined,
              state: data.state as string | undefined,
              country: data.country as string | undefined,
              status: data.status as string | undefined,
            };
          })
          .sort((a, b) => {
            // Active communities first, then alphabetical
            const aActive = a.status === 'active' ? 0 : 1;
            const bActive = b.status === 'active' ? 0 : 1;
            if (aActive !== bActive) return aActive - bActive;
            return a.name.localeCompare(b.name);
          });
        setCommunities(list);
      },
      (err) => console.warn('Could not load communities for QR studio:', err)
    );
    return () => unsub();
  }, [mode, db]);

  // Close hub dropdown on outside click
  React.useEffect(() => {
    if (!hubPickerOpen) return;
    const handler = (e: MouseEvent) => {
      if (hubPickerRef.current && !hubPickerRef.current.contains(e.target as Node)) {
        setHubPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [hubPickerOpen]);

  const activeCommunity: CommunityOption | null = React.useMemo(() => {
    if (mode === 'leader' && lockedCommunity) {
      return {
        id: lockedCommunity.id,
        name: lockedCommunity.name,
        region: lockedCommunity.region,
        state: lockedCommunity.state,
      };
    }
    if (!selectedCommunityId) return null;
    return communities.find((c) => c.id === selectedCommunityId) || null;
  }, [mode, lockedCommunity, selectedCommunityId, communities]);

  const filteredCommunities = React.useMemo(() => {
    const q = hubSearch.trim().toLowerCase();
    if (!q) return communities.slice(0, 80);
    return communities
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.region && c.region.toLowerCase().includes(q)) ||
          (c.state && c.state.toLowerCase().includes(q))
      )
      .slice(0, 80);
  }, [communities, hubSearch]);

  // Available account types (Leaders focus on growing their town: Residents, Local Shops, Enterprise, All-in-One)
  const availableAccounts = React.useMemo(() => {
    if (mode === 'leader') {
      return POSTER_ACCOUNT_CONFIGS.filter((c) =>
        ['personal', 'business', 'enterprise', 'all'].includes(c.key)
      );
    }
    return POSTER_ACCOUNT_CONFIGS;
  }, [mode]);

  // Poster layout & account selection
  const [layoutMode, setLayoutMode] = React.useState<PosterLayoutMode>('single');
  const [selectedAccountKey, setSelectedAccountKey] =
    React.useState<PosterAccountTypeKey>('personal');
  const [multiAccountKeys, setMultiAccountKeys] = React.useState<PosterAccountTypeKey[]>(
    mode === 'leader' ? ['personal', 'business', 'enterprise'] : ['personal', 'business', 'leader']
  );

  // Artwork & Gallery Collage state
  const [artworkMode, setArtworkMode] = React.useState<ArtworkMode>('collage');
  const [galleryPhotos, setGalleryPhotos] = React.useState<GalleryPhoto[]>([]);
  const [selectedCollageIds, setSelectedCollageIds] = React.useState<string[]>([]);

  // Populate from initialGalleryImages or live Firestore `platform_marketing_gallery`
  React.useEffect(() => {
    if (initialGalleryImages && initialGalleryImages.length > 0) {
      const mapped = initialGalleryImages
        .filter((img) => !!img.url)
        .map((img) => ({
          id: img.id,
          url: img.url,
          label: img.description || 'Community Gallery Photo',
        }));
      const combined = [...mapped, ...FALLBACK_ARTWORK_PHOTOS];
      setGalleryPhotos(combined);
      setSelectedCollageIds((prev) =>
        prev.length > 0 ? prev : combined.slice(0, 4).map((p) => p.id)
      );
      return;
    }

    if (!db) {
      setGalleryPhotos(FALLBACK_ARTWORK_PHOTOS);
      setSelectedCollageIds(FALLBACK_ARTWORK_PHOTOS.map((p) => p.id));
      return;
    }

    const q = query(collection(db, 'platform_marketing_gallery'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const dbPhotos: GalleryPhoto[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              url: (data.url as string) || '',
              label: (data.description as string) || 'Marketing Gallery Asset',
            };
          })
          .filter((p) => !!p.url);

        const combined = [...dbPhotos, ...FALLBACK_ARTWORK_PHOTOS];
        setGalleryPhotos(combined);
        setSelectedCollageIds((prev) =>
          prev.length > 0 ? prev : combined.slice(0, 4).map((p) => p.id)
        );
      },
      () => {
        setGalleryPhotos(FALLBACK_ARTWORK_PHOTOS);
        setSelectedCollageIds(FALLBACK_ARTWORK_PHOTOS.map((p) => p.id));
      }
    );
    return () => unsub();
  }, [db, initialGalleryImages]);

  // Editable poster copy overrides
  const activeAccountConfig =
    POSTER_ACCOUNT_CONFIGS.find((c) => c.key === selectedAccountKey) || POSTER_ACCOUNT_CONFIGS[0];

  const townDisplayName = activeCommunity?.name || '';

  const [customHeadline, setCustomHeadline] = React.useState('');
  const [customSubheadline, setCustomSubheadline] = React.useState('');
  const [footerCallout, setFooterCallout] = React.useState(
    'Open your phone camera and point it at the QR code — no app store search required.'
  );

  // Reset custom headline overrides when switching account type or town so defaults stay fresh
  React.useEffect(() => {
    if (layoutMode === 'single') {
      setCustomHeadline(activeAccountConfig.defaultHeadline(townDisplayName || undefined));
      setCustomSubheadline(activeAccountConfig.defaultSubheadline(townDisplayName || undefined));
    } else {
      setCustomHeadline(
        townDisplayName
          ? `${townDisplayName}’s Official Digital Community Hub`
          : 'Your Town’s Official Digital Community Hub'
      );
      setCustomSubheadline(
        townDisplayName
          ? `One trusted local platform for ${townDisplayName} residents, independent High Street shops, and community groups. Scan your QR code below to join.`
          : 'One trusted local platform for UK residents, independent High Street shops, and community leaders. Scan your QR code below to join.'
      );
    }
  }, [layoutMode, activeAccountConfig, townDisplayName]);

  // Build final signup URL for a given account config
  const buildQrUrl = React.useCallback(
    (config: PosterAccountConfig) => {
      const cleanBase = baseUrl.trim().replace(/\/+$/, '') || 'https://www.my-community-hub.co.uk';
      const url = `${cleanBase}${config.signupPath}`;
      if (activeCommunity?.id && config.usesCommunityParam) {
        return `${url}?community=${encodeURIComponent(activeCommunity.id)}`;
      }
      return url;
    },
    [baseUrl, activeCommunity?.id]
  );

  // High-res PNG data URLs for standalone downloads
  const qrDataUrlMapRef = React.useRef<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  const handleDownloadQrPng = (config: PosterAccountConfig) => {
    const dataUrl = qrDataUrlMapRef.current[config.key];
    if (!dataUrl) {
      toast({
        title: 'QR Not Ready',
        description: 'Please make sure this QR code is visible on the poster preview first.',
        variant: 'destructive',
      });
      return;
    }
    try {
      const a = document.createElement('a');
      const slugTown = (townDisplayName || 'community-hub')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      a.href = dataUrl;
      a.download = `${slugTown}-${config.key}-qr-code.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast({
        title: 'High-Res QR Downloaded',
        description: `Saved 1024×1024px ${config.shortLabel} QR code with Community Hub logo.`,
      });
    } catch (err: any) {
      toast({
        title: 'Download Failed',
        description: err.message || 'Could not export QR image.',
        variant: 'destructive',
      });
    }
  };

  const handleCopyUrl = (config: PosterAccountConfig) => {
    const link = buildQrUrl(config);
    navigator.clipboard.writeText(link).then(() => {
      setCopiedKey(config.key);
      toast({
        title: 'Signup Link Copied',
        description: link,
      });
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };

  const handleToggleCollagePhoto = (id: string) => {
    setSelectedCollageIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleShuffleCollage = () => {
    if (galleryPhotos.length <= 1) return;
    const shuffled = [...galleryPhotos].sort(() => Math.random() - 0.5);
    setSelectedCollageIds(shuffled.slice(0, Math.min(4, shuffled.length)).map((p) => p.id));
    setArtworkMode('collage');
  };

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const url = ev.target?.result as string;
        if (!url) return;
        const newPhoto: GalleryPhoto = {
          id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          label: file.name.replace(/\.[^/.]+$/, ''),
        };
        setGalleryPhotos((prev) => [newPhoto, ...prev]);
        setSelectedCollageIds((prev) => [newPhoto.id, ...prev.slice(0, 3)]);
        setArtworkMode('collage');
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const toggleMultiAccount = (key: PosterAccountTypeKey) => {
    setMultiAccountKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 2) {
          toast({
            title: 'Minimum 2 QR Cards',
            description: 'Multi-QR noticeboard posters display 2 or 3 account QR codes.',
          });
          return prev;
        }
        return prev.filter((k) => k !== key);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), key];
      }
      return [...prev, key];
    });
  };

  const activeCollagePhotos = React.useMemo(() => {
    const chosen = selectedCollageIds
      .map((id) => galleryPhotos.find((p) => p.id === id))
      .filter((p): p is GalleryPhoto => !!p);
    if (chosen.length > 0) return chosen;
    return FALLBACK_ARTWORK_PHOTOS;
  }, [selectedCollageIds, galleryPhotos]);

  const multiConfigs = React.useMemo(
    () =>
      multiAccountKeys
        .map((k) => POSTER_ACCOUNT_CONFIGS.find((c) => c.key === k))
        .filter((c): c is PosterAccountConfig => !!c),
    [multiAccountKeys]
  );

  const handlePrintPoster = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Dedicated A4 Print Stylesheet: hides chrome and prints ONLY the A4 poster cleanly */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          #ch-printable-poster-root,
          #ch-printable-poster-root * {
            visibility: visible !important;
          }
          #ch-printable-poster-root {
            position: fixed !important;
            inset: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            max-width: 210mm !important;
            max-height: 297mm !important;
            margin: 0 auto !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: hidden !important;
            z-index: 99999 !important;
          }
        }
      `}</style>

      {/* Studio Hero Banner */}
      <div className="print:hidden p-6 sm:p-7 rounded-2xl bg-gradient-to-r from-emerald-600/15 via-teal-600/10 to-amber-500/15 border-2 border-emerald-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-black text-xs uppercase tracking-widest">
            <QrCode className="h-4 w-4" />
            {mode === 'leader'
              ? 'Community Leader Print & Shop Window Toolkit'
              : 'Platform Marketing & Print Collateral Studio'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-headline text-foreground flex flex-wrap items-center gap-2.5">
            <span>QR Subscribe & Print Poster Studio</span>
            {activeCommunity && (
              <Badge className="bg-emerald-600 text-white font-bold text-xs px-3 py-1 gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {activeCommunity.name}
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground text-sm max-w-3xl leading-relaxed">
            Generate print-ready A4 posters for shop windows, counters, village halls, and billboards — complete with{' '}
            <strong className="text-foreground">center-logo QR codes</strong> that open directly on the right signup page
            {activeCommunity ? (
              <>
                {' '}with <strong className="text-emerald-700 dark:text-emerald-400">{activeCommunity.name}</strong> automatically pre-selected.
              </>
            ) : (
              '.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={() =>
              handleDownloadQrPng(layoutMode === 'single' ? activeAccountConfig : multiConfigs[0])
            }
            className="font-bold border-emerald-500/30 hover:bg-emerald-500/10"
          >
            <Download className="mr-2 h-4 w-4 text-emerald-600" />
            Download QR PNG
          </Button>
          <Button
            onClick={handlePrintPoster}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md border-0"
          >
            <Printer className="mr-2 h-4 w-4" />
            Print A4 Poster / Save PDF
          </Button>
        </div>
      </div>

      {/* Main Studio Grid: Controls Left (5 cols) + Live A4 Poster Preview Right (7 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Controls */}
        <div className="print:hidden xl:col-span-5 space-y-5">
          {/* 1. Target Community Hub & Format */}
          <Card className="border-t-4 border-t-emerald-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                1. Target Hub & Poster Layout
              </CardTitle>
              <CardDescription className="text-xs">
                {mode === 'leader'
                  ? 'Every QR code on your poster is automatically linked to your Community Hub ID.'
                  : 'Link the QR code to a specific town (auto-prefills their hub on signup) or create a UK-wide poster.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode === 'leader' ? (
                <div className="rounded-xl border-2 border-emerald-500/30 bg-emerald-500/5 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Locked to Your Active Community Hub
                    </div>
                    <div className="text-sm font-black text-foreground truncate">
                      {activeCommunity?.name || 'Your Community Hub'}
                      {activeCommunity?.region ? (
                        <span className="font-medium text-muted-foreground">
                          {' '}• {activeCommunity.region}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                      Hub ID: {activeCommunity?.id}
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                </div>
              ) : (
                <div ref={hubPickerRef} className="space-y-1.5 relative">
                  <Label className="text-xs font-bold">Target Community Hub (Optional Hub ID Link)</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setHubPickerOpen((o) => !o);
                      setHubSearch('');
                    }}
                    className="flex h-10 w-full items-center justify-between rounded-lg border border-emerald-500/40 bg-background px-3 py-2 text-sm font-semibold hover:border-emerald-500 transition-colors"
                  >
                    <span className="truncate flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
                      {activeCommunity
                        ? `${activeCommunity.name}${activeCommunity.region ? ` (${activeCommunity.region})` : ''}`
                        : 'Platform-Wide Poster (No Specific Hub Pre-Selected)'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                  </button>

                  {hubPickerOpen && (
                    <div className="mt-1 rounded-xl border-2 border-emerald-500/30 bg-popover text-popover-foreground shadow-xl overflow-hidden z-30">
                      <div className="flex items-center gap-2 border-b bg-muted/30 px-3 py-2">
                        <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <input
                          type="text"
                          value={hubSearch}
                          onChange={(e) => setHubSearch(e.target.value)}
                          placeholder="Search town, village, or county..."
                          autoFocus
                          className="w-full bg-transparent text-xs outline-none"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCommunityId('');
                            setHubPickerOpen(false);
                          }}
                          className={cn(
                            'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-bold text-left',
                            !selectedCommunityId
                              ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                              : 'hover:bg-muted'
                          )}
                        >
                          <span>🇬🇧 Platform-Wide Poster (No Specific Hub ID)</span>
                          {!selectedCommunityId && <Check className="h-3.5 w-3.5 text-emerald-600" />}
                        </button>
                        {filteredCommunities.map((comm) => (
                          <button
                            key={comm.id}
                            type="button"
                            onClick={() => {
                              setSelectedCommunityId(comm.id);
                              setHubPickerOpen(false);
                            }}
                            className={cn(
                              'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left',
                              selectedCommunityId === comm.id
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold'
                                : 'hover:bg-emerald-500/10'
                            )}
                          >
                            <span className="truncate">
                              {comm.name}
                              {comm.region ? (
                                <span className="text-muted-foreground font-normal">
                                  {' '}— {comm.region}
                                </span>
                              ) : null}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {comm.status === 'active' && (
                                <span className="h-2 w-2 rounded-full bg-emerald-500" title="Active Hub" />
                              )}
                              {selectedCommunityId === comm.id && (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Layout Mode Toggle */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Poster Print Format</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLayoutMode('single')}
                    className={cn(
                      'rounded-xl border-2 p-3 text-left transition-all',
                      layoutMode === 'single'
                        ? 'border-emerald-600 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                        : 'border-border hover:border-emerald-500/40'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <QrCode className="h-4 w-4 text-emerald-600" />
                      {layoutMode === 'single' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-xs font-bold text-foreground">Single Account Spotlight</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      1 large central QR for a specific audience
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLayoutMode('multi')}
                    className={cn(
                      'rounded-xl border-2 p-3 text-left transition-all',
                      layoutMode === 'multi'
                        ? 'border-teal-600 bg-teal-500/10 ring-2 ring-teal-500/20'
                        : 'border-border hover:border-teal-500/40'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <LayoutGrid className="h-4 w-4 text-teal-600" />
                      {layoutMode === 'multi' && (
                        <CheckCircle2 className="h-4 w-4 text-teal-600" />
                      )}
                    </div>
                    <div className="text-xs font-bold text-foreground">Noticeboard Multi-QR</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      2–3 QR codes side-by-side for town boards
                    </div>
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. Account Type QR Selector */}
          <Card className="border-t-4 border-t-indigo-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-indigo-600" />
                {layoutMode === 'single'
                  ? '2. Choose Target Subscribe Page'
                  : '2. Choose 2 or 3 QR Cards for Noticeboard'}
              </CardTitle>
              <CardDescription className="text-xs">
                {layoutMode === 'single'
                  ? 'Each account type has its own colour-coded QR code and direct signup URL.'
                  : 'Click up to 3 account types to place side-by-side along the bottom of the poster.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2">
                {availableAccounts.map((cfg) => {
                  const Icon = cfg.icon;
                  const isSelected =
                    layoutMode === 'single'
                      ? selectedAccountKey === cfg.key
                      : multiAccountKeys.includes(cfg.key);
                  const qrUrl = buildQrUrl(cfg);

                  return (
                    <div
                      key={cfg.key}
                      className={cn(
                        'rounded-xl border-2 p-2.5 transition-all flex items-center justify-between gap-2',
                        isSelected
                          ? `${cfg.borderClass} ${cfg.bgTintClass} shadow-xs`
                          : 'border-border bg-card hover:bg-muted/40'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          layoutMode === 'single'
                            ? setSelectedAccountKey(cfg.key)
                            : toggleMultiAccount(cfg.key)
                        }
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                      >
                        <div
                          className="p-2 rounded-lg text-white shrink-0"
                          style={{ backgroundColor: cfg.accentHex }}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <span className="truncate">{cfg.label}</span>
                            {isSelected && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: cfg.accentHex }}
                              />
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground truncate">
                            {qrUrl.replace(/^https?:\/\//, '')}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Copy direct signup link"
                          onClick={() => handleCopyUrl(cfg)}
                        >
                          {copiedKey === cfg.key ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        {isSelected && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Download standalone Logo-QR PNG"
                            onClick={() => handleDownloadQrPng(cfg)}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 3. Artwork & Database Gallery Collage */}
          <Card className="border-t-4 border-t-amber-500 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-amber-600" />
                3. Poster Artwork & Photo Collage
              </CardTitle>
              <CardDescription className="text-xs">
                Build a live photo collage from your database gallery or use bespoke UK town artwork.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setArtworkMode('collage')}
                  className={cn(
                    'rounded-xl border-2 p-2.5 text-left transition-all',
                    artworkMode === 'collage'
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-border hover:border-amber-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <LayoutGrid className="h-3.5 w-3.5 text-amber-600" />
                    Database Collage
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    3–4 photo mosaic from gallery
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setArtworkMode('highstreet')}
                  className={cn(
                    'rounded-xl border-2 p-2.5 text-left transition-all',
                    artworkMode === 'highstreet'
                      ? 'border-emerald-600 bg-emerald-500/10'
                      : 'border-border hover:border-emerald-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    UK High Street Art
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Illustrated market town scene
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setArtworkMode('economy')}
                  className={cn(
                    'rounded-xl border-2 p-2.5 text-left transition-all',
                    artworkMode === 'economy'
                      ? 'border-teal-600 bg-teal-500/10'
                      : 'border-border hover:border-teal-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileImage className="h-3.5 w-3.5 text-teal-600" />
                    Connected Town Art
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Shops, courier & town hall art
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setArtworkMode('editorial')}
                  className={cn(
                    'rounded-xl border-2 p-2.5 text-left transition-all',
                    artworkMode === 'editorial'
                      ? 'border-indigo-600 bg-indigo-500/10'
                      : 'border-border hover:border-indigo-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                    Clean Print Graphic
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Ink-friendly bold civic banner
                  </div>
                </button>
              </div>

              {artworkMode === 'collage' && (
                <div className="space-y-2.5 pt-2 border-t">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">
                      Select up to 4 Collage Photos ({selectedCollageIds.length}/4)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleShuffleCollage}
                        className="h-7 px-2 text-[11px] font-bold"
                      >
                        <Shuffle className="mr-1 h-3 w-3" /> Shuffle
                      </Button>
                      <label className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer hover:bg-emerald-500/20">
                        <Upload className="h-3 w-3" />
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleCustomPhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto p-1 rounded-lg border bg-muted/20">
                    {galleryPhotos.map((photo) => {
                      const idx = selectedCollageIds.indexOf(photo.id);
                      const isPicked = idx !== -1;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => handleToggleCollagePhoto(photo.id)}
                          className={cn(
                            'relative aspect-square rounded-lg overflow-hidden border-2 transition-all group',
                            isPicked
                              ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          )}
                          title={photo.label}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.url}
                            alt={photo.label}
                            className="w-full h-full object-cover"
                          />
                          {isPicked && (
                            <span className="absolute top-1 right-1 h-5 w-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shadow">
                              {idx + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 4. Custom Poster Copy */}
          <Card className="border-t-4 border-t-teal-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">4. Customise Poster Text</CardTitle>
              <CardDescription className="text-xs">
                Fine-tune the headline or instructions before printing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Poster Headline</Label>
                <Input
                  value={customHeadline}
                  onChange={(e) => setCustomHeadline(e.target.value)}
                  className="text-sm font-semibold"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Supporting Description</Label>
                <Textarea
                  value={customSubheadline}
                  onChange={(e) => setCustomSubheadline(e.target.value)}
                  rows={2}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Bottom Scan Tip</Label>
                <Input
                  value={footerCallout}
                  onChange={(e) => setFooterCallout(e.target.value)}
                  className="text-xs"
                />
              </div>
              {mode === 'admin' && (
                <div className="space-y-1 pt-1">
                  <Label className="text-[11px] font-bold text-muted-foreground">
                    Destination Domain
                  </Label>
                  <Input
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Live Print-Ready A4 Poster Canvas */}
        <div className="xl:col-span-7 flex flex-col items-center">
          <div className="print:hidden w-full max-w-[760px] flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Live A4 Print Preview (210mm × 297mm)
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              Level-H High Error Correction • Center Logo Active
            </span>
          </div>

          {/* A4 Aspect Ratio Sheet (1 : 1.4142) */}
          <div
            id="ch-printable-poster-root"
            className="w-full max-w-[760px] aspect-[210/297] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col justify-between select-none"
          >
            {/* TOP BRAND BAR */}
            <div
              className="px-7 py-4 text-white flex items-center justify-between gap-4 shrink-0"
              style={{
                background:
                  layoutMode === 'single'
                    ? `linear-gradient(135deg, ${activeAccountConfig.qrDarkColor} 0%, ${activeAccountConfig.accentHex} 100%)`
                    : 'linear-gradient(135deg, #064e3b 0%, #0f766e 55%, #0284c7 100%)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/marketing/hub-logo.png"
                    alt="Community Hub"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-lg font-black tracking-tight leading-none">
                    COMMUNITY HUB
                  </div>
                  <div className="text-[11px] font-semibold text-white/85 tracking-wide mt-0.5">
                    my-community-hub.co.uk • Your Digital Town Square
                  </div>
                </div>
              </div>

              <div className="text-right">
                {activeCommunity ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/30 px-3.5 py-1 text-xs font-black uppercase tracking-wider">
                    <span>📍 {activeCommunity.name}</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/30 px-3.5 py-1 text-xs font-black uppercase tracking-wider">
                    {layoutMode === 'single'
                      ? activeAccountConfig.badgeText
                      : 'UK TOWNS & VILLAGES'}
                  </div>
                )}
              </div>
            </div>

            {/* ARTWORK / DATABASE COLLAGE HERO */}
            <div className="px-6 pt-3 shrink-0">
              {artworkMode === 'collage' && (
                <div
                  className={cn(
                    'w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-100 grid gap-1.5 p-1.5',
                    layoutMode === 'single' ? 'h-[175px]' : 'h-[155px]',
                    activeCollagePhotos.length === 1 && 'grid-cols-1',
                    activeCollagePhotos.length === 2 && 'grid-cols-2',
                    activeCollagePhotos.length === 3 && 'grid-cols-3',
                    activeCollagePhotos.length >= 4 && 'grid-cols-12 grid-rows-2'
                  )}
                >
                  {activeCollagePhotos.slice(0, 4).map((photo, idx) => {
                    const spanClass =
                      activeCollagePhotos.length >= 4
                        ? idx === 0
                          ? 'col-span-7 row-span-2'
                          : idx === 1
                          ? 'col-span-5 row-span-1'
                          : idx === 2
                          ? 'col-span-3 row-span-1'
                          : 'col-span-2 row-span-1'
                        : '';
                    return (
                      <div
                        key={photo.id}
                        className={cn('relative rounded-xl overflow-hidden bg-slate-200', spanClass)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.label}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {artworkMode === 'highstreet' && (
                <div
                  className={cn(
                    'w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm relative',
                    layoutMode === 'single' ? 'h-[175px]' : 'h-[155px]'
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/marketing/town-high-street.jpg"
                    alt="UK Market Town High Street"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {artworkMode === 'economy' && (
                <div
                  className={cn(
                    'w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm relative',
                    layoutMode === 'single' ? 'h-[175px]' : 'h-[155px]'
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/marketing/connected-local-economy.jpg"
                    alt="Connected Local Community"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {artworkMode === 'editorial' && (
                <div
                  className={cn(
                    'w-full rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-amber-50 p-4 flex flex-col justify-center items-center text-center',
                    layoutMode === 'single' ? 'h-[150px]' : 'h-[135px]'
                  )}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[9.5px] font-black uppercase tracking-widest">
                      8:00 AM Daily Briefing
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[9.5px] font-black uppercase tracking-widest">
                      Virtual High Street
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-700 text-white text-[9.5px] font-black uppercase tracking-widest">
                      Civil Resilience
                    </span>
                  </div>
                  <p className="text-lg font-black text-slate-900 tracking-tight">
                    {activeCommunity
                      ? `Built for ${activeCommunity.name} Residents, Independent Shops & Local Groups`
                      : 'Built for UK Towns, Villages, Independent Shops & Community Leaders'}
                  </p>
                </div>
              )}
            </div>

            {/* HEADLINE & VALUE PROPOSITION */}
            <div className="px-6 pt-2.5 pb-2 flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
              <div className="text-center space-y-1 shrink-0">
                <h2 className="text-xl sm:text-[22px] font-black tracking-tight text-slate-900 leading-snug">
                  {customHeadline}
                </h2>
                <p className="text-[11.5px] sm:text-xs text-slate-600 max-w-xl mx-auto leading-relaxed font-medium">
                  {customSubheadline}
                </p>
              </div>

              {layoutMode === 'single' ? (
                /* SINGLE ACCOUNT SPOTLIGHT BODY */
                <div className="grid grid-cols-12 gap-4 items-center my-auto py-2">
                  {/* Left: 4 Verified Feature Highlights */}
                  <div className="col-span-7 space-y-2">
                    <div
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white"
                      style={{ backgroundColor: activeAccountConfig.accentHex }}
                    >
                      {activeAccountConfig.badgeText}
                    </div>
                    <div className="space-y-1.5">
                      {activeAccountConfig.bullets.map((b, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2"
                        >
                          <span
                            className="h-4 w-4 rounded-full text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5"
                            style={{ backgroundColor: activeAccountConfig.accentHex }}
                          >
                            ✓
                          </span>
                          <span className="text-[11px] font-semibold text-slate-800 leading-snug">
                            {b}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Compact, Well-Proportioned Branded Logo-QR Card */}
                  <div className="col-span-5 flex flex-col items-center justify-center">
                    <div
                      className="w-full max-w-[195px] rounded-2xl border-2 bg-white p-3 shadow-md flex flex-col items-center text-center"
                      style={{ borderColor: activeAccountConfig.accentHex }}
                    >
                      <div
                        className="text-[9.5px] font-black uppercase tracking-wider mb-1 leading-tight"
                        style={{ color: activeAccountConfig.accentHex }}
                      >
                        {activeAccountConfig.ctaInstruction}
                      </div>
                      <LogoQRCodeCanvas
                        url={buildQrUrl(activeAccountConfig)}
                        darkColor={activeAccountConfig.qrDarkColor}
                        accentColor={activeAccountConfig.accentHex}
                        displaySize={132}
                        onDataUrlReady={(png) => {
                          qrDataUrlMapRef.current[activeAccountConfig.key] = png;
                        }}
                      />
                      {activeCommunity && activeAccountConfig.usesCommunityParam && (
                        <div className="mt-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[9px] font-bold text-emerald-800 truncate max-w-full">
                          Auto-selects {activeCommunity.name}
                        </div>
                      )}
                      <div className="mt-1 text-[8.5px] font-mono text-slate-500 break-all leading-tight">
                        my-community-hub.co.uk{activeAccountConfig.signupPath}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* MULTI-QR TOWN NOTICEBOARD BODY */
                <div className="my-auto py-1.5 space-y-2.5">
                  {/* Feature Ribbon */}
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {[
                      { icon: Bell, title: '8 AM Daily Briefing', sub: 'Weather & Roadworks' },
                      { icon: MapPin, title: 'Live GPS Town Map', sub: 'Geofenced Boundaries' },
                      { icon: Store, title: 'Virtual High Street', sub: 'Local Shops & Couriers' },
                      { icon: ShieldCheck, title: 'Civic & Emergency', sub: 'Polls & Resilience' },
                    ].map((pill, idx) => {
                      const PIcon = pill.icon;
                      return (
                        <div
                          key={idx}
                          className="rounded-xl bg-slate-50 border border-slate-200 px-1.5 py-1.5 flex flex-col items-center"
                        >
                          <PIcon className="h-3.5 w-3.5 text-emerald-700 mb-0.5" />
                          <div className="text-[10px] font-black text-slate-900 leading-tight">
                            {pill.title}
                          </div>
                          <div className="text-[9px] text-slate-500 font-medium">{pill.sub}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 2 or 3 Side-by-Side Compact QR Cards */}
                  <div
                    className={cn(
                      'grid gap-2.5',
                      multiConfigs.length === 2 ? 'grid-cols-2 max-w-md mx-auto' : 'grid-cols-3'
                    )}
                  >
                    {multiConfigs.map((cfg) => (
                      <div
                        key={cfg.key}
                        className="rounded-xl border-2 bg-white p-2 shadow-sm flex flex-col items-center text-center justify-between"
                        style={{ borderColor: cfg.accentHex }}
                      >
                        <div
                          className="w-full rounded-md py-0.5 px-1.5 text-[9px] font-black uppercase tracking-wider text-white mb-1 truncate"
                          style={{ backgroundColor: cfg.accentHex }}
                        >
                          {cfg.shortLabel}
                        </div>

                        <LogoQRCodeCanvas
                          url={buildQrUrl(cfg)}
                          darkColor={cfg.qrDarkColor}
                          accentColor={cfg.accentHex}
                          displaySize={multiConfigs.length === 2 ? 112 : 98}
                          onDataUrlReady={(png) => {
                            qrDataUrlMapRef.current[cfg.key] = png;
                          }}
                        />

                        <div className="mt-1 space-y-0.5 w-full">
                          <div className="text-[9.5px] font-extrabold text-slate-800 leading-tight">
                            {cfg.ctaInstruction}
                          </div>
                          <div className="text-[8px] font-mono text-slate-500 truncate">
                            my-community-hub.co.uk{cfg.signupPath}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* BOTTOM FOOTER STRIP */}
            <div className="px-7 py-3 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
              <div className="text-[11px] font-semibold text-slate-200 truncate">
                📱 {footerCallout}
              </div>
              <div className="text-xs font-black text-amber-300 tracking-wide shrink-0">
                my-community-hub.co.uk
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
