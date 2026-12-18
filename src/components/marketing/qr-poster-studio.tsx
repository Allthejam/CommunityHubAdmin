'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Share2,
  Loader2,
  EyeOff,
  Maximize2,
  X,
  ArrowRight,
  Megaphone,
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
  shortPills: string[];
  ctaInstruction: string;
  socialCtaButton: string;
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
        ? `Skip noisy social media groups. Get ${town}’s verified 8 AM briefing, local shops, events & alerts — 100% free for residents.`
        : 'Skip noisy social media groups. Get verified local updates, independent shops, events & civic alerts — 100% free for residents.',
    bullets: [
      '8:00 AM Daily Morning Briefing: weather, 30-mile roadworks & school alerts',
      'Shop your Virtual High Street with local Community Courier doorstep delivery',
      'What’s On guides, Events Calendar, Buy/Swap/Sell & Lost and Found boards',
      'Have your say in Community Polls & stay protected with Emergency Resilience alerts',
    ],
    shortPills: ['8 AM Daily Briefing', 'Virtual High Street', 'Events & What’s On', '100% Free for Residents'],
    ctaInstruction: 'Scan to Join Free as a Resident',
    socialCtaButton: 'Join Your Community Free →',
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
    shortPills: ['0% Order Commission', 'Local Directory & Offers', 'Courier & Click-Collect', '40%+ Town Reinvestment'],
    ctaInstruction: 'Scan to Register Your Business',
    socialCtaButton: 'List Your Business on the High Street →',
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
    shortPills: ['40%–70% Revenue Share', 'Champion Local Shops', 'Polls & Morning Notices', 'Civil Resilience Tools'],
    ctaInstruction: 'Scan to Apply as a Community Leader',
    socialCtaButton: 'Apply to Lead Your Town Hub →',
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
    shortPills: ['Multi-Branch Directory', 'Jobs & Events Reach', 'Storefront Capable', 'Zero Pay-Per-Click'],
    ctaInstruction: 'Scan for Enterprise Registration',
    socialCtaButton: 'Register Your Organisation →',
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
    shortPills: ['GeoJSON Perimeter Map', 'Verified Civic Alerts', 'Public Consultations', 'Emergency Coordination'],
    ctaInstruction: 'Scan for Regional Network Access',
    socialCtaButton: 'Connect Your Regional Authority →',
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
    shortPills: ['Flat-Rate Sponsorship', 'Unlimited Clicks', 'Brand-Safe Civic Reach', 'Supports UK Towns'],
    ctaInstruction: 'Scan for National Advertiser Portal',
    socialCtaButton: 'Explore National Sponsorship →',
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
        ? `Residents, local shops, community groups, and leaders in ${town} — join your trusted local platform today.`
        : 'Residents, independent shops, community groups, and local leaders — join your trusted local platform today.',
    bullets: [
      'Residents: Free 8:00 AM Daily Briefing, GPS Map, Events & High Street shopping',
      'Local Businesses: Directory listing, 0% commission storefront & local couriers',
      'Civic Voice: Polls, Petitions, Buy/Swap/Sell, Charities & Lost and Found',
      'Emergency Resilience: Verified local alerts & volunteer coordination',
    ],
    shortPills: ['Free for Residents', 'Virtual High Street', '8 AM Daily Briefing', 'Emergency Resilience'],
    ctaInstruction: 'Scan to Choose Your Account',
    socialCtaButton: 'Get Started on Community Hub →',
    usesCommunityParam: true,
  },
];

export type CanvasSizeKey =
  | 'print_a3'
  | 'print_a4'
  | 'print_a5'
  | 'social_square'
  | 'social_portrait'
  | 'social_story'
  | 'social_landscape'
  | 'social_fb_cover';

export type CanvasSizePreset = {
  key: CanvasSizeKey;
  category: 'print' | 'social';
  label: string;
  subLabel: string;
  badge: string;
  orientation: 'portrait' | 'square' | 'landscape' | 'tall';
  aspectCss: string;
  previewMaxW: string;
  exportWidth: number;
  exportHeight: number;
  printPageCss?: string;
  printWidthMm?: number;
  printHeightMm?: number;
  defaultIncludeQr: boolean;
  sourceTag: string;
};

export const CANVAS_SIZE_PRESETS: CanvasSizePreset[] = [
  // Print Presets
  {
    key: 'print_a3',
    category: 'print',
    label: 'A3 Billboard Poster',
    subLabel: '297 × 420 mm • Large Noticeboard',
    badge: 'A3 PRINT',
    orientation: 'portrait',
    aspectCss: '297 / 420',
    previewMaxW: 'max-w-[760px]',
    exportWidth: 2480,
    exportHeight: 3508,
    printPageCss: 'A3 portrait',
    printWidthMm: 297,
    printHeightMm: 420,
    defaultIncludeQr: true,
    sourceTag: 'poster_a3',
  },
  {
    key: 'print_a4',
    category: 'print',
    label: 'A4 Standard Poster',
    subLabel: '210 × 297 mm • Shop Window & Board',
    badge: 'A4 PRINT',
    orientation: 'portrait',
    aspectCss: '210 / 297',
    previewMaxW: 'max-w-[720px]',
    exportWidth: 1754,
    exportHeight: 2480,
    printPageCss: 'A4 portrait',
    printWidthMm: 210,
    printHeightMm: 297,
    defaultIncludeQr: true,
    sourceTag: 'poster_a4',
  },
  {
    key: 'print_a5',
    category: 'print',
    label: 'A5 Counter Flyer',
    subLabel: '148 × 210 mm • Till Handout & Leaflet',
    badge: 'A5 PRINT',
    orientation: 'portrait',
    aspectCss: '148 / 210',
    previewMaxW: 'max-w-[640px]',
    exportWidth: 1240,
    exportHeight: 1754,
    printPageCss: 'A5 portrait',
    printWidthMm: 148,
    printHeightMm: 210,
    defaultIncludeQr: true,
    sourceTag: 'flyer_a5',
  },
  // Social Media Presets
  {
    key: 'social_square',
    category: 'social',
    label: 'Facebook & Instagram Square',
    subLabel: '1080 × 1080 px (1:1 Feed Post)',
    badge: 'FB / IG 1:1',
    orientation: 'square',
    aspectCss: '1 / 1',
    previewMaxW: 'max-w-[680px]',
    exportWidth: 1080,
    exportHeight: 1080,
    defaultIncludeQr: false,
    sourceTag: 'social_square',
  },
  {
    key: 'social_portrait',
    category: 'social',
    label: 'Instagram & FB Portrait',
    subLabel: '1080 × 1350 px (4:5 Mobile Feed)',
    badge: 'IG / FB 4:5',
    orientation: 'portrait',
    aspectCss: '4 / 5',
    previewMaxW: 'max-w-[640px]',
    exportWidth: 1080,
    exportHeight: 1350,
    defaultIncludeQr: false,
    sourceTag: 'instagram_feed',
  },
  {
    key: 'social_landscape',
    category: 'social',
    label: 'LinkedIn, Facebook & X Ad',
    subLabel: '1200 × 628 px (1.91:1 Link / Feed Ad)',
    badge: 'LINKEDIN / FB',
    orientation: 'landscape',
    aspectCss: '1200 / 628',
    previewMaxW: 'max-w-[820px]',
    exportWidth: 1200,
    exportHeight: 628,
    defaultIncludeQr: false,
    sourceTag: 'linkedin_fb_ad',
  },
  {
    key: 'social_story',
    category: 'social',
    label: 'Stories, Reels & WhatsApp',
    subLabel: '1080 × 1920 px (9:16 Full Screen)',
    badge: 'STORY 9:16',
    orientation: 'tall',
    aspectCss: '9 / 16',
    previewMaxW: 'max-w-[460px]',
    exportWidth: 1080,
    exportHeight: 1920,
    defaultIncludeQr: false,
    sourceTag: 'story_reel',
  },
  {
    key: 'social_fb_cover',
    category: 'social',
    label: 'Facebook Group / Page Cover',
    subLabel: '1640 × 624 px (Wide Header Banner)',
    badge: 'FB COVER',
    orientation: 'landscape',
    aspectCss: '1640 / 624',
    previewMaxW: 'max-w-[840px]',
    exportWidth: 1640,
    exportHeight: 624,
    defaultIncludeQr: false,
    sourceTag: 'fb_cover',
  },
];

type ArtworkMode = 'gallery' | 'highstreet' | 'economy' | 'editorial';
type CollageStyle = 'spotlight' | 'grid';
type PosterLayoutMode = 'single' | 'multi';
type SocialPlatformTab = 'facebook' | 'instagram' | 'linkedin' | 'whatsapp';

type GalleryPhoto = {
  id: string;
  url: string;
  label: string;
  isBuiltin?: boolean;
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
 * Routes remote HTTP images through our same-origin /api/image-proxy so
 * html-to-image PNG export never encounters CORS canvas tainting.
 */
function toExportSafeUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/')) {
    return url;
  }
  if (url.startsWith('https://')) {
    return `/api/image-proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

function cleanGalleryTitle(rawDesc?: string, rawPath?: string): string {
  if (rawDesc && rawDesc.trim() && rawDesc !== 'Auto-indexed from Storage') {
    return rawDesc.trim();
  }
  if (rawPath) {
    const filename = rawPath.split('/').pop() || '';
    const cleaned = filename
      .replace(/^\d+[-_]/, '')
      .replace(/\.[^/.]+$/, '')
      .replace(/[-_]/g, ' ')
      .trim();
    if (cleaned) {
      return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  return 'Marketing Gallery Image';
}

/**
 * Renders a high-resolution (1024x1024) QR code offscreen with Error Correction Level H,
 * embeds the Community Hub logo in the center, and displays a strictly sized crisp <img>.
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

/**
 * Adaptive 1-to-6 Image Collage Renderer (supports both Spotlight Hero+Mosaic and Balanced Even Grid).
 */
function AdaptivePhotoCollage({
  photos,
  collageStyle,
  className,
}: {
  photos: GalleryPhoto[];
  collageStyle: CollageStyle;
  className?: string;
}) {
  const count = Math.min(photos.length, 6);
  const items = photos.slice(0, 6);

  if (count === 0) return null;

  // 1 Single Image — Clean full-bleed frame
  if (count === 1) {
    return (
      <div className={cn('w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-100', className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={toExportSafeUrl(items[0].url)} alt={items[0].label} className="w-full h-full object-cover" />
      </div>
    );
  }

  // Balanced Even Grid mode (2, 3, 4, 5, 6 images)
  if (collageStyle === 'grid') {
    const gridCols =
      count === 2
        ? 'grid-cols-2 grid-rows-1'
        : count === 3
        ? 'grid-cols-3 grid-rows-1'
        : count === 4
        ? 'grid-cols-2 grid-rows-2'
        : 'grid-cols-3 grid-rows-2';

    return (
      <div
        className={cn(
          'w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-100 grid gap-1.5 p-1.5',
          gridCols,
          className
        )}
      >
        {items.map((photo, idx) => (
          <div
            key={photo.id}
            className={cn(
              'relative rounded-xl overflow-hidden bg-slate-200 min-h-0',
              count === 5 && idx === 0 && 'col-span-2'
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={toExportSafeUrl(photo.url)} alt={photo.label} className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
    );
  }

  // Spotlight Hero + Mosaic mode (1 large hero image + 1..5 supporting tiles)
  const gridSetup =
    count === 2
      ? 'grid-cols-12 grid-rows-1'
      : count === 3
      ? 'grid-cols-12 grid-rows-2'
      : count === 4
      ? 'grid-cols-12 grid-rows-2'
      : count === 5
      ? 'grid-cols-12 grid-rows-2'
      : 'grid-cols-12 grid-rows-3';

  const getSpanClass = (idx: number): string => {
    if (count === 2) {
      return idx === 0 ? 'col-span-7 row-span-1' : 'col-span-5 row-span-1';
    }
    if (count === 3) {
      return idx === 0 ? 'col-span-7 row-span-2' : 'col-span-5 row-span-1';
    }
    if (count === 4) {
      if (idx === 0) return 'col-span-7 row-span-2';
      if (idx === 1) return 'col-span-5 row-span-1';
      return 'col-span-2 first-of-type:col-span-3 row-span-1';
    }
    if (count === 5) {
      if (idx === 0) return 'col-span-6 row-span-2';
      return 'col-span-3 row-span-1';
    }
    // count === 6
    if (idx === 0) return 'col-span-6 row-span-3';
    if (idx === 1) return 'col-span-6 row-span-1';
    return 'col-span-3 row-span-1';
  };

  return (
    <div
      className={cn(
        'w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-100 grid gap-1.5 p-1.5',
        gridSetup,
        className
      )}
    >
      {items.map((photo, idx) => {
        const span =
          count === 4
            ? idx === 0
              ? 'col-span-7 row-span-2'
              : idx === 1
              ? 'col-span-5 row-span-1'
              : idx === 2
              ? 'col-span-3 row-span-1'
              : 'col-span-2 row-span-1'
            : getSpanClass(idx);

        return (
          <div key={photo.id} className={cn('relative rounded-xl overflow-hidden bg-slate-200 min-h-0', span)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={toExportSafeUrl(photo.url)} alt={photo.label} className="w-full h-full object-cover" />
          </div>
        );
      })}
    </div>
  );
}

const BUILTIN_ARTWORK_PHOTOS: GalleryPhoto[] = [
  {
    id: 'builtin-highstreet',
    url: '/marketing/town-high-street.jpg',
    label: 'UK Market Town High Street (Custom Art)',
    isBuiltin: true,
  },
  {
    id: 'builtin-economy',
    url: '/marketing/connected-local-economy.jpg',
    label: 'Connected Local Economy & Courier (Custom Art)',
    isBuiltin: true,
  },
];

/**
 * Generates platform-tailored social media post copy, headline, and hashtags.
 */
function buildDefaultSocialCopy(params: {
  platform: SocialPlatformTab;
  account: PosterAccountConfig;
  townName: string;
  regionName?: string;
  signupUrl: string;
}): { headline: string; body: string; hashtags: string } {
  const { platform, account, townName, regionName, signupUrl } = params;
  const place = townName || 'your town';
  const placeTag = townName ? `#${townName.replace(/[^a-zA-Z0-9]/g, '')} ` : '';
  const regionTag = regionName ? `#${regionName.replace(/[^a-zA-Z0-9]/g, '')} ` : '';

  const headline = account.defaultHeadline(townName || undefined);

  if (platform === 'linkedin') {
    const bodyByKey: Record<PosterAccountTypeKey, string> = {
      personal: `Local civic updates shouldn't be buried inside noisy social media algorithms.\n\nCommunity Hub brings ${place} together in one verified digital town square — combining an 8:00 AM Daily Morning Briefing (weather, 30-mile roadworks, and school alerts), a Virtual High Street supporting independent retailers, and built-in civil emergency resilience.\n\nResidents can join completely free here:\n👉 ${signupUrl}`,
      business: `Independent High Street businesses are the backbone of ${place}.\n\nOn Community Hub’s Virtual High Street, local shops, cafes, and trades reach verified local residents with:\n• 0% commission per order (keep 100% of your margins)\n• Click & Collect plus local Community Courier doorstep delivery\n• 40%+ of subscription revenue reinvested directly back into ${place}\n\nRegister your business profile today:\n👉 ${signupUrl}`,
      leader: `We’re looking for community-minded leaders to champion ${place} on Community Hub.\n\nWhether you serve on a Community Council, run a local association, or care deeply about your town, Community Leaders coordinate local High Street growth, morning bulletins, polls, and civil resilience — while earning 40%–70% local revenue share to fund town initiatives.\n\nApply to lead ${place}’s hub:\n👉 ${signupUrl}`,
      enterprise: `Does your organisation serve ${place} and surrounding communities?\n\nCommunity Hub’s Enterprise Directory connects multi-branch businesses, regional employers, and community organisations directly with verified residents — with zero pay-per-click waste.\n\nExplore Enterprise registration:\n👉 ${signupUrl}`,
      regional: `Built for Regional Councils, National Park Authorities, and statutory agencies.\n\nMap your GeoJSON boundary once on Community Hub to dispatch verified regional broadcasts, public consultations, and multi-community severe weather or utility alerts directly to residents.\n\nRequest Regional Network access:\n👉 ${signupUrl}`,
      national: `Looking for brand-safe, ethical UK sponsorship without pay-per-click inflation?\n\nCommunity Hub offers flat-rate national sponsorship across connected UK towns and villages — with revenue directly supporting local community infrastructure.\n\nLearn more:\n👉 ${signupUrl}`,
      all: `Discover Community Hub — the digital town square built for ${place}.\n\nFrom free 8:00 AM Daily Morning Briefings for residents to 0%-commission Virtual High Street storefronts for local businesses and verified civil resilience alerts.\n\nChoose your account and get connected:\n👉 ${signupUrl}`,
    };

    return {
      headline,
      body: bodyByKey[account.key],
      hashtags: `${placeTag}${regionTag}#CommunityHub #CivicTech #ShopLocalUK #UKCommunities #LocalEconomy #DigitalHighStreet`.trim(),
    };
  }

  if (platform === 'instagram') {
    return {
      headline,
      body: `✨ ${headline}\n\n${account.defaultSubheadline(townName || undefined)}\n\n✅ ${account.bullets[0]}\n✅ ${account.bullets[1]}\n✅ ${account.bullets[2]}\n\n📲 Tap the link in our bio or register directly at:\n${signupUrl}`,
      hashtags: `${placeTag}${regionTag}#CommunityHub #SupportLocalUK #MyTown #HighStreetUK #LoveLocal #UKTowns #ShopIndependent #CommunityFirst #LocalLife`.trim(),
    };
  }

  if (platform === 'whatsapp') {
    return {
      headline,
      body: `👋 *${headline}*\n\n${account.defaultSubheadline(townName || undefined)}\n\n• ${account.shortPills[0]}\n• ${account.shortPills[1]}\n• ${account.shortPills[2]}\n\nJoin ${townName ? `${townName} on ` : ''}Community Hub here:\n${signupUrl}`,
      hashtags: '',
    };
  }

  // Default: Facebook Post / Ad
  return {
    headline,
    body: `📍 ${headline}\n\n${account.defaultSubheadline(townName || undefined)}\n\nWhat’s inside Community Hub:\n✅ ${account.bullets[0]}\n✅ ${account.bullets[1]}\n✅ ${account.bullets[2]}\n✅ ${account.bullets[3]}\n\n👇 Click below to get started in under a minute:\n${signupUrl}`,
    hashtags: `${placeTag}${regionTag}#CommunityHub #SupportLocal #ShopLocalUK #LocalCommunity #UKTowns`.trim(),
  };
}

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

  // Base site URL & source tracking
  const [baseUrl, setBaseUrl] = React.useState('https://www.my-community-hub.co.uk');
  const [includeSourceTag, setIncludeSourceTag] = React.useState(true);

  // Canvas Size Preset (Print A3/A4/A5 + Social Square/Portrait/Landscape/Story/Cover)
  const [sizeKey, setSizeKey] = React.useState<CanvasSizeKey>('print_a4');
  const activeSizePreset =
    CANVAS_SIZE_PRESETS.find((s) => s.key === sizeKey) || CANVAS_SIZE_PRESETS[1];

  // Include QR Code Toggle (Yes for Print Posters by default; No for Social Ads by default, user-overridable anytime!)
  const [includeQrCode, setIncludeQrCode] = React.useState<boolean>(true);

  const handleSelectSizePreset = (preset: CanvasSizePreset) => {
    setSizeKey(preset.key);
    setIncludeQrCode(preset.defaultIncludeQr);
    // Multi-QR noticeboard requires QR codes & suits portrait/tall layouts
    if (!preset.defaultIncludeQr || preset.orientation === 'landscape') {
      setLayoutMode('single');
    }
  };

  // Target Community Hub state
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

  const availableAccounts = React.useMemo(() => {
    if (mode === 'leader') {
      return POSTER_ACCOUNT_CONFIGS.filter((c) =>
        ['personal', 'business', 'enterprise', 'all'].includes(c.key)
      );
    }
    return POSTER_ACCOUNT_CONFIGS;
  }, [mode]);

  // Layout & Account selection
  const [layoutMode, setLayoutMode] = React.useState<PosterLayoutMode>('single');
  const [selectedAccountKey, setSelectedAccountKey] =
    React.useState<PosterAccountTypeKey>('personal');
  const [multiAccountKeys, setMultiAccountKeys] = React.useState<PosterAccountTypeKey[]>(
    mode === 'leader' ? ['personal', 'business', 'enterprise'] : ['personal', 'business', 'leader']
  );

  // Artwork & Marketing Image Gallery state (supports 1 single image OR 2..6 image collage!)
  const [artworkMode, setArtworkMode] = React.useState<ArtworkMode>('gallery');
  const [collageStyle, setCollageStyle] = React.useState<CollageStyle>('spotlight');
  const [galleryPhotos, setGalleryPhotos] = React.useState<GalleryPhoto[]>([]);
  const [selectedCollageIds, setSelectedCollageIds] = React.useState<string[]>([]);
  const [galleryModalOpen, setGalleryModalOpen] = React.useState(false);
  const [gallerySearch, setGallerySearch] = React.useState('');

  React.useEffect(() => {
    if (initialGalleryImages && initialGalleryImages.length > 0) {
      const mapped: GalleryPhoto[] = initialGalleryImages
        .filter((img) => !!img.url)
        .map((img) => ({
          id: img.id,
          url: img.url,
          label: cleanGalleryTitle(img.description, img.path),
        }));
      const combined = [...mapped, ...BUILTIN_ARTWORK_PHOTOS];
      setGalleryPhotos(combined);
      setSelectedCollageIds((prev) =>
        prev.length > 0 ? prev : combined.slice(0, 4).map((p) => p.id)
      );
      return;
    }

    if (!db) {
      setGalleryPhotos(BUILTIN_ARTWORK_PHOTOS);
      setSelectedCollageIds(BUILTIN_ARTWORK_PHOTOS.map((p) => p.id));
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
              label: cleanGalleryTitle(data.description as string, data.path as string),
            };
          })
          .filter((p) => !!p.url);

        const combined = [...dbPhotos, ...BUILTIN_ARTWORK_PHOTOS];
        setGalleryPhotos(combined);
        setSelectedCollageIds((prev) =>
          prev.length > 0 ? prev : combined.slice(0, Math.min(4, combined.length)).map((p) => p.id)
        );
      },
      () => {
        setGalleryPhotos(BUILTIN_ARTWORK_PHOTOS);
        setSelectedCollageIds(BUILTIN_ARTWORK_PHOTOS.map((p) => p.id));
      }
    );
    return () => unsub();
  }, [db, initialGalleryImages]);

  const filteredModalGallery = React.useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    if (!q) return galleryPhotos;
    return galleryPhotos.filter((p) => p.label.toLowerCase().includes(q));
  }, [galleryPhotos, gallerySearch]);

  const activeAccountConfig =
    POSTER_ACCOUNT_CONFIGS.find((c) => c.key === selectedAccountKey) || POSTER_ACCOUNT_CONFIGS[0];

  const townDisplayName = activeCommunity?.name || '';

  const [customHeadline, setCustomHeadline] = React.useState('');
  const [customSubheadline, setCustomSubheadline] = React.useState('');
  const [footerCallout, setFooterCallout] = React.useState(
    'Trusted UK Digital Town Square • Available on Mobile, Tablet & Desktop'
  );

  React.useEffect(() => {
    if (includeQrCode) {
      setFooterCallout(
        'Open your phone camera and point it at the QR code — no app store search required.'
      );
    } else {
      setFooterCallout(
        'Click the link in this post or visit my-community-hub.co.uk to join in under 60 seconds.'
      );
    }
  }, [includeQrCode]);

  React.useEffect(() => {
    if (layoutMode === 'single' || !includeQrCode) {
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
  }, [layoutMode, includeQrCode, activeAccountConfig, townDisplayName]);

  // Build final signup URL for a given account config + optional source tag
  const buildSignupUrl = React.useCallback(
    (config: PosterAccountConfig, customSource?: string) => {
      const cleanBase = baseUrl.trim().replace(/\/+$/, '') || 'https://www.my-community-hub.co.uk';
      const url = `${cleanBase}${config.signupPath}`;
      const params = new URLSearchParams();
      if (activeCommunity?.id && config.usesCommunityParam) {
        params.set('community', activeCommunity.id);
      }
      if (includeSourceTag) {
        params.set('src', customSource || activeSizePreset.sourceTag);
      }
      const qs = params.toString();
      return qs ? `${url}?${qs}` : url;
    },
    [baseUrl, activeCommunity?.id, includeSourceTag, activeSizePreset.sourceTag]
  );

  // Option on A3, A4, A5 print posters to render the Advert Headline / Hook & Primary Post Copy directly on the poster
  const [includeAdCopyOnPoster, setIncludeAdCopyOnPoster] = React.useState<boolean>(false);

  // Social Media Ad Copy Generator State
  const [socialPlatform, setSocialPlatform] = React.useState<SocialPlatformTab>('facebook');
  const [socialAdHeadline, setSocialAdHeadline] = React.useState('');
  const [socialAdBody, setSocialAdBody] = React.useState('');
  const [socialAdHashtags, setSocialAdHashtags] = React.useState('');
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  const primarySocialSignupUrl = React.useMemo(
    () => buildSignupUrl(activeAccountConfig, socialPlatform),
    [buildSignupUrl, activeAccountConfig, socialPlatform]
  );

  React.useEffect(() => {
    const generated = buildDefaultSocialCopy({
      platform: socialPlatform,
      account: activeAccountConfig,
      townName: townDisplayName,
      regionName: activeCommunity?.region,
      signupUrl: primarySocialSignupUrl,
    });
    setSocialAdHeadline(generated.headline);
    setSocialAdBody(generated.body);
    setSocialAdHashtags(generated.hashtags);
  }, [
    socialPlatform,
    activeAccountConfig,
    townDisplayName,
    activeCommunity?.region,
    primarySocialSignupUrl,
  ]);

  const copyText = (key: string, text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(key);
      toast({ title: `${label} Copied!`, description: 'Ready to paste into your social post.' });
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  // High-res PNG export of the entire graphic canvas + standalone QR PNG export
  const posterNodeRef = React.useRef<HTMLDivElement | null>(null);
  const qrDataUrlMapRef = React.useRef<Record<string, string>>({});
  const [isExportingGraphic, setIsExportingGraphic] = React.useState(false);

  const handleDownloadFullGraphicPng = async () => {
    const node = posterNodeRef.current;
    if (!node) return;
    setIsExportingGraphic(true);
    try {
      const pngDataUrl = await toPng(node, {
        cacheBust: true,
        canvasWidth: activeSizePreset.exportWidth,
        canvasHeight: activeSizePreset.exportHeight,
        pixelRatio: 1,
        backgroundColor: '#FFFFFF',
      });
      const a = document.createElement('a');
      const slugTown = (townDisplayName || 'community-hub')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      a.href = pngDataUrl;
      a.download = `${slugTown}-${activeAccountConfig.key}-${activeSizePreset.key}-${activeSizePreset.exportWidth}x${activeSizePreset.exportHeight}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast({
        title: 'Graphic Exported as PNG',
        description: `Downloaded ${activeSizePreset.exportWidth}×${activeSizePreset.exportHeight}px image for ${activeSizePreset.label}.`,
      });
    } catch (err: any) {
      console.error('Graphic PNG export error:', err);
      toast({
        title: 'Export Failed',
        description: err.message || 'Could not export graphic as PNG.',
        variant: 'destructive',
      });
    } finally {
      setIsExportingGraphic(false);
    }
  };

  const handleDownloadQrPng = (config: PosterAccountConfig) => {
    const dataUrl = qrDataUrlMapRef.current[config.key];
    if (!dataUrl) {
      toast({
        title: 'QR Not Ready',
        description: 'Turn "Use QR Code" to YES first so the QR code is generated.',
        variant: 'destructive',
      });
      return;
    }
    const a = document.createElement('a');
    const slugTown = (townDisplayName || 'community-hub')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = dataUrl;
    a.download = `${slugTown}-${config.key}-qr-code-1024px.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast({
      title: 'High-Res QR Downloaded',
      description: `Saved 1024×1024px ${config.shortLabel} QR code with Community Hub logo.`,
    });
  };

  // Gallery selection handlers (1 to 6 photos!)
  const handleToggleCollagePhoto = (id: string) => {
    setArtworkMode('gallery');
    setSelectedCollageIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 6) {
        toast({
          title: 'Maximum 6 Collage Images',
          description: 'Replaced the oldest image to keep the collage crisp (up to 6 photos).',
        });
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleSetSingleImage = (id?: string) => {
    setArtworkMode('gallery');
    const target = id || selectedCollageIds[0] || galleryPhotos[0]?.id;
    if (target) setSelectedCollageIds([target]);
  };

  const handleShuffleCollage = (count = 4) => {
    if (galleryPhotos.length === 0) return;
    const shuffled = [...galleryPhotos].sort(() => Math.random() - 0.5);
    setSelectedCollageIds(shuffled.slice(0, Math.min(count, shuffled.length)).map((p) => p.id));
    setArtworkMode('gallery');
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
        setSelectedCollageIds((prev) =>
          prev.length >= 6 ? [newPhoto.id, ...prev.slice(0, 5)] : [...prev, newPhoto.id]
        );
        setArtworkMode('gallery');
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
    return BUILTIN_ARTWORK_PHOTOS.slice(0, 1);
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

  const isPrintPreset = activeSizePreset.category === 'print';
  const isLandscape = activeSizePreset.orientation === 'landscape';
  const isSquare = activeSizePreset.orientation === 'square';
  const isTallStory = activeSizePreset.orientation === 'tall';
  const isA5 = activeSizePreset.key === 'print_a5';

  // Reusable Hero Artwork renderer across orientations
  const renderArtworkBlock = (heightClass: string) => {
    if (artworkMode === 'gallery') {
      return (
        <AdaptivePhotoCollage
          photos={activeCollagePhotos}
          collageStyle={collageStyle}
          className={heightClass}
        />
      );
    }
    if (artworkMode === 'highstreet') {
      return (
        <div className={cn('w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm relative', heightClass)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marketing/town-high-street.jpg" alt="UK Market Town High Street" className="w-full h-full object-cover" />
        </div>
      );
    }
    if (artworkMode === 'economy') {
      return (
        <div className={cn('w-full rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm relative', heightClass)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marketing/connected-local-economy.jpg" alt="Connected Local Community" className="w-full h-full object-cover" />
        </div>
      );
    }
    return (
      <div
        className={cn(
          'w-full rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-amber-50 p-4 flex flex-col justify-center items-center text-center',
          heightClass
        )}
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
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
        <p className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
          {activeCommunity
            ? `Built for ${activeCommunity.name} Residents, Independent Shops & Local Groups`
            : 'Built for UK Towns, Villages, Independent Shops & Community Leaders'}
        </p>
      </div>
    );
  };

  const printWidthMm = activeSizePreset.printWidthMm || 210;
  const printHeightMm = activeSizePreset.printHeightMm || 297;
  const printPageSizeCss = activeSizePreset.printPageCss || 'A4 portrait';

  return (
    <div className="space-y-6">
      {/* Dynamic Print Stylesheet supporting A3, A4, and A5 exact physical dimensions */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: ${printPageSizeCss};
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
            width: ${printWidthMm}mm !important;
            height: ${printHeightMm}mm !important;
            max-width: ${printWidthMm}mm !important;
            max-height: ${printHeightMm}mm !important;
            margin: 0 auto !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: hidden !important;
            z-index: 99999 !important;
          }
        }
      `,
        }}
      />

      {/* Studio Hero Banner */}
      <div className="print:hidden p-6 sm:p-7 rounded-2xl bg-gradient-to-r from-emerald-600/15 via-teal-600/10 to-indigo-600/15 border-2 border-emerald-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-black text-xs uppercase tracking-widest">
            <Megaphone className="h-4 w-4" />
            Platform Print Posters & Social Media Advert Studio
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-headline text-foreground flex flex-wrap items-center gap-2.5">
            <span>Print Posters (A3/A4/A5) & Social Ad Builder</span>
            {activeCommunity && (
              <Badge className="bg-emerald-600 text-white font-bold text-xs px-3 py-1 gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {activeCommunity.name}
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground text-sm max-w-3xl leading-relaxed">
            Design <strong className="text-foreground">A3, A4 & A5 print posters</strong> with center-logo QR codes, or switch to{' '}
            <strong className="text-foreground">Facebook, Instagram, LinkedIn & Story ad sizes</strong> with single or multi-image gallery collages, optional QR toggle, and ready-to-paste ad copy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            onClick={handleDownloadFullGraphicPng}
            disabled={isExportingGraphic}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold shadow-md border-0"
          >
            {isExportingGraphic ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download {isPrintPreset ? 'Poster PNG' : `Ad PNG (${activeSizePreset.exportWidth}×${activeSizePreset.exportHeight})`}
          </Button>

          {isPrintPreset && (
            <Button
              onClick={handlePrintPoster}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md border-0"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print {activeSizePreset.badge.replace(' PRINT', '')} / Save PDF
            </Button>
          )}

          {includeQrCode && (
            <Button
              variant="outline"
              onClick={() =>
                handleDownloadQrPng(layoutMode === 'single' ? activeAccountConfig : multiConfigs[0])
              }
              className="font-bold border-emerald-500/30 hover:bg-emerald-500/10"
            >
              <QrCode className="mr-2 h-4 w-4 text-emerald-600" />
              QR Only PNG
            </Button>
          )}
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Controls (5 cols) */}
        <div className="print:hidden xl:col-span-5 space-y-5">
          {/* 1. Size Format (Print A3/A4/A5 vs Social Sizes) + QR Yes/No Toggle */}
          <Card className="border-t-4 border-t-indigo-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Share2 className="h-4 w-4 text-indigo-600" />
                1. Canvas Size & QR Code Toggle
              </CardTitle>
              <CardDescription className="text-xs">
                Pick a physical paper size for printing or a social network size for digital adverts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Print Paper Sizes */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <Printer className="h-3.5 w-3.5" />
                  Print Paper Sizes (Posters & Flyers)
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {CANVAS_SIZE_PRESETS.filter((p) => p.category === 'print').map((preset) => {
                    const active = sizeKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleSelectSizePreset(preset)}
                        className={cn(
                          'rounded-xl border-2 p-2.5 text-left transition-all',
                          active
                            ? 'border-emerald-600 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                            : 'border-border hover:border-emerald-500/40'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                            {preset.badge.replace(' PRINT', '')}
                          </span>
                          {active && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                        </div>
                        <div className="text-xs font-bold text-foreground mt-1.5 leading-tight">
                          {preset.label.replace(' Poster', '').replace(' Flyer', '')}
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                          {preset.subLabel.split(' • ')[0]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Social Media Sizes */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <Share2 className="h-3.5 w-3.5" />
                  Social Media Ad Sizes (Facebook, Instagram, LinkedIn)
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CANVAS_SIZE_PRESETS.filter((p) => p.category === 'social').map((preset) => {
                    const active = sizeKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleSelectSizePreset(preset)}
                        className={cn(
                          'rounded-xl border-2 p-2.5 text-left transition-all',
                          active
                            ? 'border-indigo-600 bg-indigo-500/10 ring-2 ring-indigo-500/20'
                            : 'border-border hover:border-indigo-500/40'
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                            {preset.badge}
                          </span>
                          {active && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
                        </div>
                        <div className="text-xs font-bold text-foreground mt-1 leading-tight">
                          {preset.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                          {preset.subLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* USE QR CODE: YES / NO TOGGLE */}
              <div className="rounded-xl border-2 border-emerald-500/30 bg-gradient-to-r from-emerald-500/5 to-indigo-500/5 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <QrCode className="h-4 w-4 text-emerald-600" />
                    Include QR Code on Graphic?
                  </Label>
                  <Badge variant="outline" className="text-[10px] font-bold">
                    {isPrintPreset ? 'Recommended for Print' : 'Optional on Social Ads'}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIncludeQrCode(true)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 px-3 text-xs font-bold transition-all',
                      includeQrCode
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Yes — Show QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIncludeQrCode(false);
                      setLayoutMode('single');
                    }}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 px-3 text-xs font-bold transition-all',
                      !includeQrCode
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    No — Social Ad Only
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. Target Community Hub & Account Audience */}
          <Card className="border-t-4 border-t-emerald-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                2. Target Hub & Account Type
              </CardTitle>
              <CardDescription className="text-xs">
                Target a specific town (auto-prefills their hub on signup) or keep it UK-wide.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode === 'admin' && (
                <div ref={hubPickerRef} className="space-y-1.5 relative">
                  <Label className="text-xs font-bold">Target Community Hub</Label>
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
                        : 'Platform-Wide Campaign (All UK Towns & Villages)'}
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
                          <span>🇬🇧 Platform-Wide (No Specific Hub ID)</span>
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

              {/* Single vs Multi-QR toggle (shown when QR is enabled and not landscape) */}
              {includeQrCode && !isLandscape && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">QR Poster Layout</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLayoutMode('single')}
                      className={cn(
                        'rounded-xl border-2 p-2.5 text-left transition-all',
                        layoutMode === 'single'
                          ? 'border-emerald-600 bg-emerald-500/10'
                          : 'border-border hover:border-emerald-500/40'
                      )}
                    >
                      <div className="text-xs font-bold text-foreground">1 Account Spotlight</div>
                      <div className="text-[10px] text-muted-foreground">Single focused QR & benefits</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('multi')}
                      className={cn(
                        'rounded-xl border-2 p-2.5 text-left transition-all',
                        layoutMode === 'multi'
                          ? 'border-teal-600 bg-teal-500/10'
                          : 'border-border hover:border-teal-500/40'
                      )}
                    >
                      <div className="text-xs font-bold text-foreground">2–3 Multi-QR Board</div>
                      <div className="text-[10px] text-muted-foreground">Side-by-side noticeboard QRs</div>
                    </button>
                  </div>
                </div>
              )}

              {/* Account Type List */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  {includeQrCode && layoutMode === 'multi'
                    ? 'Select 2 or 3 Account Types for Multi-QR'
                    : 'Target Account Subscribe Page'}
                </Label>
                <div className="grid grid-cols-1 gap-1.5">
                  {availableAccounts.map((cfg) => {
                    const Icon = cfg.icon;
                    const isSelected =
                      !includeQrCode || layoutMode === 'single'
                        ? selectedAccountKey === cfg.key
                        : multiAccountKeys.includes(cfg.key);
                    const linkUrl = buildSignupUrl(cfg);

                    return (
                      <div
                        key={cfg.key}
                        className={cn(
                          'rounded-xl border-2 p-2 transition-all flex items-center justify-between gap-2',
                          isSelected
                            ? `${cfg.borderClass} ${cfg.bgTintClass}`
                            : 'border-border bg-card hover:bg-muted/40'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            !includeQrCode || layoutMode === 'single'
                              ? setSelectedAccountKey(cfg.key)
                              : toggleMultiAccount(cfg.key)
                          }
                          className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                        >
                          <div
                            className="p-1.5 rounded-lg text-white shrink-0"
                            style={{ backgroundColor: cfg.accentHex }}
                          >
                            <Icon className="h-3.5 w-3.5" />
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
                              {linkUrl.replace(/^https?:\/\//, '')}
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
                            onClick={() => copyText(`url-${cfg.key}`, linkUrl, 'Signup Link')}
                          >
                            {copiedField === `url-${cfg.key}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3. Marketing Image Gallery & Single / Multi-Image Collage (1 to 6 Images) */}
          <Card className="border-t-4 border-t-amber-500 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-amber-600" />
                  3. Image Gallery & Collage (1–6 Photos)
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setGalleryModalOpen(true)}
                  className="h-7 text-[11px] font-bold border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
                >
                  <Maximize2 className="mr-1 h-3 w-3" />
                  Browse Full Gallery ({galleryPhotos.length})
                </Button>
              </div>
              <CardDescription className="text-xs">
                Pick <strong>1 single image</strong> or select <strong>2 to 6 images</strong> from your Marketing Image Gallery for an automatic collage.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {/* Visual Style Tabs */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setArtworkMode('gallery')}
                  className={cn(
                    'rounded-xl border-2 p-2 text-left transition-all',
                    artworkMode === 'gallery'
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-border hover:border-amber-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <LayoutGrid className="h-3.5 w-3.5 text-amber-600" />
                    Gallery Photo / Collage
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {selectedCollageIds.length === 1
                      ? '1 image selected'
                      : `${selectedCollageIds.length}-image collage active`}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setArtworkMode('highstreet')}
                  className={cn(
                    'rounded-xl border-2 p-2 text-left transition-all',
                    artworkMode === 'highstreet'
                      ? 'border-emerald-600 bg-emerald-500/10'
                      : 'border-border hover:border-emerald-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    UK High Street Art
                  </div>
                  <div className="text-[10px] text-muted-foreground">Illustrated town square</div>
                </button>

                <button
                  type="button"
                  onClick={() => setArtworkMode('economy')}
                  className={cn(
                    'rounded-xl border-2 p-2 text-left transition-all',
                    artworkMode === 'economy'
                      ? 'border-teal-600 bg-teal-500/10'
                      : 'border-border hover:border-teal-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileImage className="h-3.5 w-3.5 text-teal-600" />
                    Connected Town Art
                  </div>
                  <div className="text-[10px] text-muted-foreground">Shops & courier illustration</div>
                </button>

                <button
                  type="button"
                  onClick={() => setArtworkMode('editorial')}
                  className={cn(
                    'rounded-xl border-2 p-2 text-left transition-all',
                    artworkMode === 'editorial'
                      ? 'border-indigo-600 bg-indigo-500/10'
                      : 'border-border hover:border-indigo-500/40'
                  )}
                >
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                    Clean Print Banner
                  </div>
                  <div className="text-[10px] text-muted-foreground">Ink-friendly bold text</div>
                </button>
              </div>

              {artworkMode === 'gallery' && (
                <div className="space-y-2.5 pt-2 border-t">
                  {/* Quick Single vs Collage & Layout Style controls */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant={selectedCollageIds.length === 1 ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleSetSingleImage()}
                        className="h-7 px-2.5 text-[11px] font-bold"
                      >
                        1 Single Image
                      </Button>
                      <Button
                        type="button"
                        variant={selectedCollageIds.length > 1 ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => {
                          if (selectedCollageIds.length <= 1) handleShuffleCollage(4);
                        }}
                        className="h-7 px-2.5 text-[11px] font-bold"
                      >
                        Collage ({selectedCollageIds.length > 1 ? selectedCollageIds.length : '2–6'})
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleShuffleCollage(selectedCollageIds.length > 1 ? selectedCollageIds.length : 4)
                        }
                        className="h-7 px-2 text-[11px] font-bold"
                      >
                        <Shuffle className="mr-1 h-3 w-3" /> Shuffle
                      </Button>
                      <label className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer hover:bg-emerald-500/20">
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

                  {/* Collage arrangement toggle when 2+ images are active */}
                  {selectedCollageIds.length > 1 && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCollageStyle('spotlight')}
                        className={cn(
                          'rounded-lg border py-1.5 px-2 text-[11px] font-bold transition-colors',
                          collageStyle === 'spotlight'
                            ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                            : 'border-border text-muted-foreground hover:text-foreground'
                        )}
                      >
                        ★ Hero + Side Mosaic
                      </button>
                      <button
                        type="button"
                        onClick={() => setCollageStyle('grid')}
                        className={cn(
                          'rounded-lg border py-1.5 px-2 text-[11px] font-bold transition-colors',
                          collageStyle === 'grid'
                            ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                            : 'border-border text-muted-foreground hover:text-foreground'
                        )}
                      >
                        ⊞ Balanced Even Grid
                      </button>
                    </div>
                  )}

                  {/* Selected Images Strip (click X to remove or reorder) */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {activeCollagePhotos.map((p, i) => (
                      <div
                        key={p.id}
                        className="relative h-12 w-12 rounded-lg overflow-hidden border-2 border-emerald-500 shrink-0 group"
                        title={`#${i + 1}: ${p.label}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                        <span className="absolute bottom-0.5 left-0.5 h-4 w-4 rounded-full bg-emerald-600 text-white text-[9px] font-black flex items-center justify-center">
                          {i + 1}
                        </span>
                        {activeCollagePhotos.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleToggleCollagePhoto(p.id)}
                            className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-black/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Quick Gallery Thumbnail Grid */}
                  <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1.5 rounded-xl border bg-muted/20">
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
                              : 'border-transparent opacity-80 hover:opacity-100'
                          )}
                          title={photo.label}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photo.url} alt={photo.label} className="w-full h-full object-cover" />
                          <div className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-[9px] font-medium text-white truncate">
                            {photo.label}
                          </div>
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

          {/* 4. Custom Graphic Text */}
          <Card className="border-t-4 border-t-teal-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">4. Graphic Headline & Text</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isPrintPreset && (
                <div className="rounded-xl border-2 border-purple-500/30 bg-purple-500/5 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                      Print Advert Copy on {activeSizePreset.badge.replace(' PRINT', '')} Poster?
                    </Label>
                    <Badge variant="outline" className="text-[10px] font-bold border-purple-500/40 text-purple-700 dark:text-purple-300">
                      A3 / A4 / A5 Option
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Display the <strong>Advert Headline / Hook</strong> and <strong>Primary Post Copy (with Direct Subscribe Link)</strong> directly on your printed poster.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setIncludeAdCopyOnPoster(false)}
                      className={cn(
                        'rounded-lg border-2 py-1.5 px-2.5 text-xs font-bold transition-all',
                        !includeAdCopyOnPoster
                          ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Standard Feature Bullets
                    </button>
                    <button
                      type="button"
                      onClick={() => setIncludeAdCopyOnPoster(true)}
                      className={cn(
                        'rounded-lg border-2 py-1.5 px-2.5 text-xs font-bold transition-all',
                        includeAdCopyOnPoster
                          ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Include Ad Headline & Copy
                    </button>
                  </div>
                </div>
              )}

              {!(isPrintPreset && includeAdCopyOnPoster) && (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold">Headline on Graphic</Label>
                    <Input
                      value={customHeadline}
                      onChange={(e) => setCustomHeadline(e.target.value)}
                      className="text-sm font-semibold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold">Supporting Subtitle</Label>
                    <Textarea
                      value={customSubheadline}
                      onChange={(e) => setCustomSubheadline(e.target.value)}
                      rows={2}
                      className="text-xs"
                    />
                  </div>
                </>
              )}
              <div className="space-y-1">
                <Label className="text-xs font-bold">Bottom Strip Text</Label>
                <Input
                  value={footerCallout}
                  onChange={(e) => setFooterCallout(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSourceTag}
                    onChange={(e) => setIncludeSourceTag(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span>Add campaign tracking tag (`?src={activeSizePreset.sourceTag}`)</span>
                </label>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Live Multi-Format Preview + Copy-Paste Social Ad Post Text (7 cols) */}
        <div className="xl:col-span-7 space-y-6">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                'print:hidden w-full flex flex-wrap items-center justify-between gap-2 mb-2.5 px-1',
                activeSizePreset.previewMaxW
              )}
            >
              <div className="flex items-center gap-2">
                <Badge className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-black">
                  {activeSizePreset.badge}
                </Badge>
                <span className="text-xs font-bold text-foreground">
                  {activeSizePreset.label} ({activeSizePreset.subLabel.split(' • ')[0]})
                </span>
              </div>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {includeQrCode ? 'QR Code: ON (Center Logo)' : 'QR Code: OFF (Clean Social Ad)'}
              </span>
            </div>

            {/* LIVE GRAPHIC / POSTER CANVAS */}
            <div
              ref={posterNodeRef}
              id="ch-printable-poster-root"
              style={{ aspectRatio: activeSizePreset.aspectCss }}
              className={cn(
                'w-full bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col justify-between select-none',
                activeSizePreset.previewMaxW
              )}
            >
              {/* TOP BRAND BAR */}
              <div
                className={cn(
                  'text-white flex items-center justify-between gap-3 shrink-0',
                  isLandscape || isA5 ? 'px-5 py-2.5' : 'px-6 py-3.5'
                )}
                style={{
                  background:
                    !includeQrCode || layoutMode === 'single'
                      ? `linear-gradient(135deg, ${activeAccountConfig.qrDarkColor} 0%, ${activeAccountConfig.accentHex} 100%)`
                      : 'linear-gradient(135deg, #064e3b 0%, #0f766e 55%, #0284c7 100%)',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'rounded-xl bg-white p-1 shadow-md flex items-center justify-center shrink-0',
                      isLandscape || isA5 ? 'h-8 w-8' : 'h-10 w-10'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/marketing/hub-logo.png"
                      alt="Community Hub"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <div
                      className={cn(
                        'font-black tracking-tight leading-none',
                        isLandscape || isA5 ? 'text-sm' : 'text-base sm:text-lg'
                      )}
                    >
                      COMMUNITY HUB
                    </div>
                    <div className="text-[10px] font-semibold text-white/85 tracking-wide mt-0.5">
                      my-community-hub.co.uk • Your Digital Town Square
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  {activeCommunity ? (
                    <div className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/30 px-3 py-0.5 text-[10.5px] font-black uppercase tracking-wider">
                      <span>📍 {activeCommunity.name}</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/30 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider">
                      {activeAccountConfig.badgeText}
                    </div>
                  )}
                </div>
              </div>

              {/* MAIN BODY — ADAPTS TO LANDSCAPE vs SQUARE vs PORTRAIT/STORY & QR ON/OFF */}
              {isLandscape ? (
                /* LANDSCAPE (LinkedIn / Facebook 1200x628 & FB Cover 1640x624) */
                <div className="flex-1 min-h-0 grid grid-cols-12 gap-4 px-5 py-3 items-center overflow-hidden">
                  {/* Left: Single Image or Collage */}
                  <div className="col-span-6 h-full min-h-0 flex items-center">
                    {renderArtworkBlock('h-full max-h-[260px]')}
                  </div>

                  {/* Right: Copy + Either CTA Pill (No QR) OR Compact QR (With QR) */}
                  <div className="col-span-6 h-full flex flex-col justify-between py-1">
                    <div className="space-y-1.5">
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white"
                        style={{ backgroundColor: activeAccountConfig.accentHex }}
                      >
                        {activeAccountConfig.badgeText}
                      </span>
                      <h2 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight line-clamp-2">
                        {customHeadline}
                      </h2>
                      <p className="text-[11px] text-slate-600 font-medium leading-snug line-clamp-2">
                        {customSubheadline}
                      </p>
                    </div>

                    {includeQrCode ? (
                      <div className="flex items-center gap-3 pt-1">
                        <div className="space-y-1 flex-1 min-w-0">
                          {activeAccountConfig.shortPills.slice(0, 3).map((pill, i) => (
                            <div key={i} className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-800">
                              <span
                                className="h-3.5 w-3.5 rounded-full text-white text-[8px] font-black flex items-center justify-center shrink-0"
                                style={{ backgroundColor: activeAccountConfig.accentHex }}
                              >
                                ✓
                              </span>
                              <span className="truncate">{pill}</span>
                            </div>
                          ))}
                        </div>
                        <div
                          className="rounded-xl border-2 bg-white p-1.5 shadow-sm flex flex-col items-center shrink-0"
                          style={{ borderColor: activeAccountConfig.accentHex }}
                        >
                          <LogoQRCodeCanvas
                            url={buildSignupUrl(activeAccountConfig)}
                            darkColor={activeAccountConfig.qrDarkColor}
                            accentColor={activeAccountConfig.accentHex}
                            displaySize={86}
                            onDataUrlReady={(png) => {
                              qrDataUrlMapRef.current[activeAccountConfig.key] = png;
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-2 gap-1.5">
                          {activeAccountConfig.shortPills.map((pill, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-800"
                            >
                              <span
                                className="h-3.5 w-3.5 rounded-full text-white text-[8px] font-black flex items-center justify-center shrink-0"
                                style={{ backgroundColor: activeAccountConfig.accentHex }}
                              >
                                ✓
                              </span>
                              <span className="truncate">{pill}</span>
                            </div>
                          ))}
                        </div>
                        <div>
                          <div
                            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black text-white shadow-md"
                            style={{ backgroundColor: activeAccountConfig.accentHex }}
                          >
                            <span>{activeAccountConfig.socialCtaButton}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* PORTRAIT (A3 / A4 / A5 / IG 4:5), SQUARE (1:1), AND TALL STORY (9:16) */
                <>
                  {/* ARTWORK / GALLERY COLLAGE HERO */}
                  <div className={cn('px-6 pt-3 shrink-0', isSquare && 'px-5 pt-2.5')}>
                    {renderArtworkBlock(
                      isTallStory
                        ? includeQrCode
                          ? 'h-[235px]'
                          : 'h-[290px]'
                        : isSquare
                        ? includeQrCode
                          ? 'h-[195px]'
                          : 'h-[255px]'
                        : isA5
                        ? isPrintPreset && includeAdCopyOnPoster
                          ? 'h-[125px]'
                          : includeQrCode
                          ? 'h-[145px]'
                          : 'h-[190px]'
                        : isPrintPreset && includeAdCopyOnPoster
                        ? layoutMode === 'multi' && includeQrCode
                          ? 'h-[125px]'
                          : 'h-[155px]'
                        : includeQrCode
                        ? layoutMode === 'single'
                          ? 'h-[175px]'
                          : 'h-[155px]'
                        : 'h-[245px]'
                    )}
                  </div>

                  {/* HEADLINE + BENEFITS / ADVERT POST COPY + OPTIONAL QR OR SOCIAL CTA */}
                  <div
                    className={cn(
                      'px-6 pt-2.5 pb-2 flex-1 min-h-0 flex flex-col justify-between overflow-hidden',
                      isSquare && 'px-5 pt-2'
                    )}
                  >
                    <div className="text-center space-y-1 shrink-0">
                      <h2
                        className={cn(
                          'font-black tracking-tight text-slate-900 leading-snug',
                          isSquare || isA5 ? 'text-lg sm:text-xl' : 'text-xl sm:text-[22px]'
                        )}
                      >
                        {isPrintPreset && includeAdCopyOnPoster ? socialAdHeadline : customHeadline}
                      </h2>
                      {!(isPrintPreset && includeAdCopyOnPoster) && (
                        <p className="text-[11px] sm:text-xs text-slate-600 max-w-xl mx-auto leading-relaxed font-medium line-clamp-2">
                          {customSubheadline}
                        </p>
                      )}
                    </div>

                    {!includeQrCode ? (
                      /* CLEAN BODY WITHOUT QR CODE */
                      isPrintPreset && includeAdCopyOnPoster ? (
                        <div className="my-auto py-2 space-y-2.5 overflow-hidden">
                          <div
                            className={cn(
                              'rounded-2xl bg-slate-50 border border-slate-200/90 p-3.5 text-left whitespace-pre-line font-medium text-slate-800 break-words',
                              isA5 ? 'text-[10px] leading-snug' : 'text-[11.5px] leading-relaxed'
                            )}
                          >
                            {socialAdBody}
                          </div>
                          <div className="flex justify-center">
                            <div
                              className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-black text-white shadow-md"
                              style={{ backgroundColor: activeAccountConfig.accentHex }}
                            >
                              <span>{activeAccountConfig.socialCtaButton}</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="my-auto py-2 space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            {(isSquare ? activeAccountConfig.shortPills : activeAccountConfig.bullets).map(
                              (item, i) => (
                                <div
                                  key={i}
                                  className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/90 px-3 py-2"
                                >
                                  <span
                                    className="h-4 w-4 rounded-full text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5"
                                    style={{ backgroundColor: activeAccountConfig.accentHex }}
                                  >
                                    ✓
                                  </span>
                                  <span className="text-[11px] font-bold text-slate-800 leading-snug">
                                    {item}
                                  </span>
                                </div>
                              )
                            )}
                          </div>

                          <div className="flex flex-col items-center justify-center pt-1">
                            <div
                              className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs sm:text-sm font-black text-white shadow-lg"
                              style={{ backgroundColor: activeAccountConfig.accentHex }}
                            >
                              <span>{activeAccountConfig.socialCtaButton}</span>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-slate-500 mt-1">
                              my-community-hub.co.uk{activeAccountConfig.signupPath}
                            </span>
                          </div>
                        </div>
                      )
                    ) : layoutMode === 'single' ? (
                      /* SINGLE QR POSTER / CARD BODY */
                      <div className="grid grid-cols-12 gap-3.5 items-center my-auto py-1.5 min-h-0">
                        <div className="col-span-7 space-y-1.5 min-w-0">
                          <div
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white"
                            style={{ backgroundColor: activeAccountConfig.accentHex }}
                          >
                            {activeAccountConfig.badgeText}
                          </div>

                          {isPrintPreset && includeAdCopyOnPoster ? (
                            <div
                              className={cn(
                                'rounded-xl bg-slate-50 border border-slate-200/90 p-3 text-left whitespace-pre-line font-medium text-slate-800 break-words overflow-hidden',
                                isA5
                                  ? 'text-[9px] leading-tight max-h-[215px]'
                                  : 'text-[10.5px] leading-snug max-h-[250px]'
                              )}
                            >
                              {socialAdBody}
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              {(isSquare || isA5
                                ? activeAccountConfig.bullets.slice(0, 3)
                                : activeAccountConfig.bullets
                              ).map((b, i) => (
                                <div
                                  key={i}
                                  className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-1.5"
                                >
                                  <span
                                    className="h-4 w-4 rounded-full text-white text-[9.5px] font-black flex items-center justify-center shrink-0 mt-0.5"
                                    style={{ backgroundColor: activeAccountConfig.accentHex }}
                                  >
                                    ✓
                                  </span>
                                  <span className="text-[10.5px] font-semibold text-slate-800 leading-snug">
                                    {b}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="col-span-5 flex flex-col items-center justify-center">
                          <div
                            className="w-full max-w-[188px] rounded-2xl border-2 bg-white p-2.5 shadow-md flex flex-col items-center text-center"
                            style={{ borderColor: activeAccountConfig.accentHex }}
                          >
                            <div
                              className="text-[9px] font-black uppercase tracking-wider mb-1 leading-tight"
                              style={{ color: activeAccountConfig.accentHex }}
                            >
                              {activeAccountConfig.ctaInstruction}
                            </div>
                            <LogoQRCodeCanvas
                              url={buildSignupUrl(activeAccountConfig)}
                              darkColor={activeAccountConfig.qrDarkColor}
                              accentColor={activeAccountConfig.accentHex}
                              displaySize={isSquare || isA5 ? 110 : 128}
                              onDataUrlReady={(png) => {
                                qrDataUrlMapRef.current[activeAccountConfig.key] = png;
                              }}
                            />
                            {activeCommunity && activeAccountConfig.usesCommunityParam && (
                              <div className="mt-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[8.5px] font-bold text-emerald-800 truncate max-w-full">
                                Auto-selects {activeCommunity.name}
                              </div>
                            )}
                            <div className="mt-1 text-[8px] font-mono text-slate-500 break-all leading-tight">
                              my-community-hub.co.uk{activeAccountConfig.signupPath}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* MULTI-QR NOTICEBOARD BODY */
                      <div className="my-auto py-1 space-y-2 min-h-0">
                        {isPrintPreset && includeAdCopyOnPoster ? (
                          <div
                            className={cn(
                              'rounded-xl bg-slate-50 border border-slate-200/90 px-3 py-2 text-left whitespace-pre-line font-medium text-slate-800 break-words overflow-hidden',
                              isA5 ? 'text-[8.5px] leading-tight max-h-[82px]' : 'text-[9.5px] leading-snug max-h-[105px]'
                            )}
                          >
                            {socialAdBody}
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 gap-1.5 text-center">
                            {[
                              { icon: Bell, title: '8 AM Briefing', sub: 'Weather & Roads' },
                              { icon: MapPin, title: 'Live GPS Map', sub: 'Town Boundaries' },
                              { icon: Store, title: 'High Street', sub: 'Shops & Couriers' },
                              { icon: ShieldCheck, title: 'Civic & Safety', sub: 'Polls & Alerts' },
                            ].map((pill, idx) => {
                              const PIcon = pill.icon;
                              return (
                                <div
                                  key={idx}
                                  className="rounded-xl bg-slate-50 border border-slate-200 px-1.5 py-1.5 flex flex-col items-center"
                                >
                                  <PIcon className="h-3.5 w-3.5 text-emerald-700 mb-0.5" />
                                  <div className="text-[9.5px] font-black text-slate-900 leading-tight">
                                    {pill.title}
                                  </div>
                                  <div className="text-[8.5px] text-slate-500 font-medium">{pill.sub}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div
                          className={cn(
                            'grid gap-2',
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
                                className="w-full rounded-md py-0.5 px-1.5 text-[8.5px] font-black uppercase tracking-wider text-white mb-1 truncate"
                                style={{ backgroundColor: cfg.accentHex }}
                              >
                                {cfg.shortLabel}
                              </div>

                              <LogoQRCodeCanvas
                                url={buildSignupUrl(cfg)}
                                darkColor={cfg.qrDarkColor}
                                accentColor={cfg.accentHex}
                                displaySize={multiConfigs.length === 2 ? 106 : 92}
                                onDataUrlReady={(png) => {
                                  qrDataUrlMapRef.current[cfg.key] = png;
                                }}
                              />

                              <div className="mt-1 space-y-0.5 w-full">
                                <div className="text-[9px] font-extrabold text-slate-800 leading-tight">
                                  {cfg.ctaInstruction}
                                </div>
                                <div className="text-[7.5px] font-mono text-slate-500 truncate">
                                  my-community-hub.co.uk{cfg.signupPath}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* BOTTOM FOOTER STRIP */}
              <div
                className={cn(
                  'bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0',
                  isLandscape || isA5 ? 'px-5 py-2' : 'px-6 py-2.5'
                )}
              >
                <div className="text-[10.5px] font-semibold text-slate-200 truncate">
                  {includeQrCode ? '📱 ' : '🌐 '}
                  {footerCallout}
                </div>
                <div className="text-[11px] font-black text-amber-300 tracking-wide shrink-0">
                  my-community-hub.co.uk
                </div>
              </div>
            </div>
          </div>

          {/* SOCIAL MEDIA AD COPY & POST TEXT GENERATOR CARD */}
          <Card className="print:hidden border-t-4 border-t-purple-600 shadow-sm max-w-[820px] mx-auto">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    Ready-to-Copy Social Advert & Post Text
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Tailored to <strong>{activeAccountConfig.shortLabel}</strong>
                    {townDisplayName ? ` in ${townDisplayName}` : ''} — edit freely and copy straight into your social post
                    {isPrintPreset ? ' (or toggle onto your A3/A4/A5 poster!).' : '.'}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isPrintPreset && (
                    <Button
                      type="button"
                      variant={includeAdCopyOnPoster ? 'default' : 'outline'}
                      onClick={() => setIncludeAdCopyOnPoster((v) => !v)}
                      className={cn(
                        'font-bold text-xs',
                        includeAdCopyOnPoster
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-0'
                          : 'border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10'
                      )}
                    >
                      <Printer className="mr-1.5 h-3.5 w-3.5" />
                      {includeAdCopyOnPoster ? 'Showing on Poster: ON' : 'Show on Print Poster'}
                    </Button>
                  )}
                  <Button
                    type="button"
                    onClick={() => {
                      const combined = [socialAdBody.trim(), socialAdHashtags.trim()]
                        .filter(Boolean)
                        .join('\n\n');
                      copyText('full-social-post', combined, 'Complete Social Post');
                    }}
                    className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-sm border-0 shrink-0"
                  >
                    {copiedField === 'full-social-post' ? (
                      <Check className="mr-1.5 h-3.5 w-3.5" />
                    ) : (
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Copy Complete Post + Link
                  </Button>
                </div>
              </div>

              {/* Platform Switcher Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                {(
                  [
                    { id: 'facebook', label: 'Facebook Ad / Post' },
                    { id: 'instagram', label: 'Instagram Caption' },
                    { id: 'linkedin', label: 'LinkedIn Post' },
                    { id: 'whatsapp', label: 'WhatsApp / X Share' },
                  ] as { id: SocialPlatformTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSocialPlatform(tab.id)}
                    className={cn(
                      'rounded-lg border py-1.5 px-2.5 text-xs font-bold transition-all',
                      socialPlatform === tab.id
                        ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="space-y-3.5">
              {/* Ad Headline */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Advert Headline / Hook</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyText('ad-headline', socialAdHeadline, 'Ad Headline')}
                    className="h-6 px-2 text-[11px] font-bold"
                  >
                    {copiedField === 'ad-headline' ? (
                      <Check className="mr-1 h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="mr-1 h-3 w-3" />
                    )}
                    Copy Headline
                  </Button>
                </div>
                <Input
                  value={socialAdHeadline}
                  onChange={(e) => setSocialAdHeadline(e.target.value)}
                  className="text-xs font-semibold"
                />
              </div>

              {/* Main Post Body */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Primary Post Copy (Includes Direct Subscribe Link)</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyText('ad-body', socialAdBody, 'Post Copy')}
                    className="h-6 px-2 text-[11px] font-bold"
                  >
                    {copiedField === 'ad-body' ? (
                      <Check className="mr-1 h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="mr-1 h-3 w-3" />
                    )}
                    Copy Text
                  </Button>
                </div>
                <Textarea
                  value={socialAdBody}
                  onChange={(e) => setSocialAdBody(e.target.value)}
                  rows={7}
                  className="text-xs leading-relaxed font-medium"
                />
              </div>

              {/* Direct Subscribe URL */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Direct Destination Link (Ad CTA Button URL)</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyText('ad-direct-url', primarySocialSignupUrl, 'Destination URL')}
                    className="h-6 px-2 text-[11px] font-bold"
                  >
                    {copiedField === 'ad-direct-url' ? (
                      <Check className="mr-1 h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="mr-1 h-3 w-3" />
                    )}
                    Copy Link
                  </Button>
                </div>
                <Input readOnly value={primarySocialSignupUrl} className="text-xs font-mono bg-muted/30" />
              </div>

              {/* Hashtags */}
              {socialAdHashtags && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold">Hashtags</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyText('ad-hashtags', socialAdHashtags, 'Hashtags')}
                      className="h-6 px-2 text-[11px] font-bold"
                    >
                      {copiedField === 'ad-hashtags' ? (
                        <Check className="mr-1 h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="mr-1 h-3 w-3" />
                      )}
                      Copy Hashtags
                    </Button>
                  </div>
                  <Input
                    value={socialAdHashtags}
                    onChange={(e) => setSocialAdHashtags(e.target.value)}
                    className="text-xs text-muted-foreground"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* FULL MARKETING IMAGE GALLERY PICKER MODAL */}
      <Dialog open={galleryModalOpen} onOpenChange={setGalleryModalOpen}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden border-2 border-amber-500/30 gap-0">
          <DialogHeader className="bg-gradient-to-r from-amber-600 via-orange-600 to-teal-700 px-6 py-4 text-white text-left">
            <DialogTitle className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              Marketing Image Gallery — Select 1 Image or up to 6 for a Collage
            </DialogTitle>
            <DialogDescription className="text-amber-50/90 text-xs">
              Click images in the order you want them displayed. Image #1 becomes your main hero photo; selecting 2–6 images builds an automatic collage.
            </DialogDescription>
          </DialogHeader>

          <div className="p-5 space-y-4 bg-background">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={gallerySearch}
                  onChange={(e) => setGallerySearch(e.target.value)}
                  placeholder="Search gallery images by title..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-xs font-bold">
                  {selectedCollageIds.length} / 6 Selected
                </Badge>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSetSingleImage()}
                  className="h-8 text-xs font-bold"
                >
                  Keep Only 1st Image
                </Button>
                <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload New Photo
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

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[52vh] overflow-y-auto p-1">
              {filteredModalGallery.map((photo) => {
                const idx = selectedCollageIds.indexOf(photo.id);
                const isPicked = idx !== -1;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => handleToggleCollagePhoto(photo.id)}
                    className={cn(
                      'relative rounded-xl overflow-hidden border-2 text-left transition-all group bg-muted/30',
                      isPicked
                        ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
                        : 'border-border hover:border-amber-500/60'
                    )}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-2 flex items-center justify-between gap-1 bg-card">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {photo.label}
                      </span>
                      {isPicked && (
                        <span className="h-5 px-1.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                          #{idx + 1}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter className="bg-muted/40 border-t px-6 py-3 flex items-center justify-between">
            <div className="text-xs text-muted-foreground font-medium">
              {selectedCollageIds.length === 1
                ? 'Single full-frame image mode active'
                : `${selectedCollageIds.length}-photo ${collageStyle === 'spotlight' ? 'Hero + Mosaic' : 'Even Grid'} collage active`}
            </div>
            <Button
              type="button"
              onClick={() => {
                setArtworkMode('gallery');
                setGalleryModalOpen(false);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Apply to Graphic <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
