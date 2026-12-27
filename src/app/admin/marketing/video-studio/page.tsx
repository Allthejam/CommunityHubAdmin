'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import {
  Video,
  Youtube,
  RefreshCw,
  Plus,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Crown,
  Sparkles,
  Headphones,
  FileText,
  Image as ImageIcon,
  Smartphone,
  Monitor,
  Trash2,
  Edit3,
  QrCode,
  Download,
  Mail,
  Search,
  X,
  Loader2,
  Star,
  Clock,
  BookOpen,
  Upload,
  Megaphone,
  Play,
  Link2,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import {
  useFirestore,
  useCollection,
  useDoc,
  useMemoFirebase,
} from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  fetchYouTubeVideoMetadataAction,
  syncYouTubeChannelFeedAction,
} from '@/lib/actions/youtubeSyncActions';
import {
  clearFirestoreMediaChunks,
  resolvePlayableMediaUrl,
  uploadClientMediaAsset,
} from '@/lib/client-media-upload';
import { cn } from '@/lib/utils';

const PUBLIC_MAIN_APP_URL = (
  process.env.NEXT_PUBLIC_MAIN_APP_URL || 'https://www.my-community-hub.co.uk'
).replace(/\/+$/, '');

export type MediaFormatType =
  | 'youtube_video'
  | 'youtube_short'
  | 'audio_overview'
  | 'comic'
  | 'infographic'
  | 'report';

export type MediaTargetRole =
  | 'all'
  | 'leader'
  | 'business'
  | 'regional'
  | 'enterprise'
  | 'emergency'
  | 'recruitment';

export type PlatformMediaItem = {
  id: string;
  format: MediaFormatType;
  title: string;
  description: string;
  targetRole: MediaTargetRole;
  youtubeId?: string | null;
  playlistId?: string | null;
  watchUrl: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  assetUrl?: string; // High-res comic, infographic, PDF report, or audio stream URL
  publishedAt?: string;
  showOnShowcase: boolean;
  shareWithLeaders: boolean;
  isFeaturedHero?: boolean;
  sourceOrigin?: 'channel_sync' | 'manual' | 'audio_hub';
  updatedAt: number;
};

type YouTubeChannelConfig = {
  channelInput?: string;
  channelId?: string;
  channelTitle?: string;
  channelUrl?: string;
  subscribeUrl?: string;
  lastSyncedAt?: number;
  syncedCount?: number;
};

type SocialNetworkStyle =
  | 'linkedin'
  | 'facebook'
  | 'whatsapp'
  | 'x'
  | 'instagram';

const FORMAT_META: Record<
  MediaFormatType,
  { label: string; shortLabel: string; badgeClass: string; icon: React.ElementType }
> = {
  youtube_video: {
    label: 'YouTube Video (16:9)',
    shortLabel: 'YouTube 16:9',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
    icon: Monitor,
  },
  youtube_short: {
    label: 'YouTube Short / Reel (9:16)',
    shortLabel: 'Short 9:16',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    icon: Smartphone,
  },
  audio_overview: {
    label: 'Audio Overview / Podcast',
    shortLabel: 'Audio Overview',
    badgeClass:
      'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    icon: Headphones,
  },
  comic: {
    label: 'Visual Comic / Storyboard',
    shortLabel: 'Comic Strip',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    icon: Sparkles,
  },
  infographic: {
    label: 'Infographic / Visual Guide',
    shortLabel: 'Infographic',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    icon: ImageIcon,
  },
  report: {
    label: 'Deep-Dive Briefing / PDF Report',
    shortLabel: 'Briefing Report',
    badgeClass: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
    icon: BookOpen,
  },
};

const ROLE_META: Record<
  MediaTargetRole,
  {
    label: string;
    signupPath: string;
    valueHook: string;
    partnerGroups: string[];
    hashtags: string;
  }
> = {
  all: {
    label: 'All UK Residents & Towns',
    signupPath: '/signup/account-type',
    valueHook:
      '100% Free to Register • 0% Personal Data Harvesting • 8:00 AM Daily Town Briefings, Live GPS Community Map, Virtual High Street & Emergency Resilience.',
    partnerGroups: ['leaders', 'businesses'],
    hashtags:
      '#MyCommunityHub #UKCommunities #DigitalTownSquare #ShopLocalUK #ZeroDataHarvesting',
  },
  leader: {
    label: 'Community Leaders (70% Revenue Share)',
    signupPath: '/signup/leader',
    valueHook:
      'Step up as a Community Leader for free and earn an uncapped 70% local revenue share (e.g. 20 shops = £280/mo, 40 shops + 20 storefronts = £700/mo) reinvested into local leadership.',
    partnerGroups: ['leaders'],
    hashtags:
      '#CommunityLeadership #TownCouncils #UKVillages #CivicLeadership #MyCommunityHub',
  },
  business: {
    label: 'Local Businesses & Virtual High Street',
    signupPath: '/signup/business',
    valueHook:
      '0% Order Commission • £20/mo Directory Listing + £10/mo Virtual High Street Storefront with Community Courier delivery & free Business Account registration.',
    partnerGroups: ['businesses'],
    hashtags:
      '#ShopLocalUK #IndependentHighStreet #UKSmallBusiness #ZeroCommission #VirtualHighStreet',
  },
  regional: {
    label: 'Councils, National Parks & Regional Networks',
    signupPath: '/signup/regional',
    valueHook:
      'Verified multi-community regional broadcasts, tourist trail mapping, and ISO-aligned Civil Resilience (CEAP) across entire counties and National Parks.',
    partnerGroups: ['regional', 'leaders'],
    hashtags:
      '#LocalGovernmentUK #TownCouncil #NationalParksUK #CivicResilience #GovTechUK',
  },
  enterprise: {
    label: 'Enterprise Partners & Multi-Group',
    signupPath: '/signup/enterprise',
    valueHook:
      'Connect multi-branch organisations directly with local towns while returning 70% of subscription value back to local community hubs.',
    partnerGroups: ['enterprises'],
    hashtags:
      '#CommunityImpact #SocialValueUK #EnterprisePartnership #LocalEconomy #MyCommunityHub',
  },
  emergency: {
    label: 'Civil & Emergency Resilience (CEAP)',
    signupPath: '/showcase',
    valueHook:
      'Built-in Flood, Storm, Wildfire, Power Outage & Water Shortage response protocols, live refuge maps, and volunteer 4x4/radio asset rosters.',
    partnerGroups: ['leaders', 'regional'],
    hashtags:
      '#CommunityResilience #EmergencyPreparedness #UKWeatherAlerts #CivilResilience #MyCommunityHub',
  },
  recruitment: {
    label: 'Careers & Prospective Staff',
    signupPath: '/showcase',
    valueHook:
      'Explore how our secure multi-department platform and operations team support communities across the United Kingdom.',
    partnerGroups: ['staff'],
    hashtags: '#CivicTechCareers #UKTechJobs #PurposeDrivenWork #MyCommunityHub',
  },
};

function parseTimestampToSeconds(input: string): number {
  const clean = (input || '').trim();
  if (!clean) return 0;
  if (/^\d+$/.test(clean)) return parseInt(clean, 10);
  const parts = clean.split(':').map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function appendYouTubeTimestamp(url: string, seconds: number): string {
  if (!seconds || seconds <= 0 || !url) return url;
  if (!url.includes('youtube.com') && !url.includes('youtu.be')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}t=${seconds}s`;
}

function buildSocialPostText(params: {
  item: PlatformMediaItem;
  network: SocialNetworkStyle;
  shareUrl: string;
  subscribeUrl?: string;
}): string {
  const { item, network, shareUrl, subscribeUrl } = params;
  const roleCfg = ROLE_META[item.targetRole] || ROLE_META.all;
  const signupUrl = `${PUBLIC_MAIN_APP_URL}${roleCfg.signupPath}`;
  const summarySnippet = (item.description || '').trim().slice(0, 280);
  const mediaNoun =
    item.format === 'youtube_short'
      ? 'quick YouTube Short'
      : item.format === 'audio_overview'
      ? 'deep-dive Audio Overview'
      : item.format === 'comic'
      ? 'visual comic explainer'
      : item.format === 'infographic'
      ? 'visual infographic guide'
      : item.format === 'report'
      ? 'full briefing report'
      : 'new YouTube video';

  if (network === 'linkedin') {
    return `🎬 ${item.title}\n\n${
      summarySnippet
        ? `${summarySnippet}${item.description.length > 280 ? '...' : ''}\n\n`
        : ''
    }Why communities, independent shops, and councils across the UK are moving to My Community Hub:\n• ${
      roleCfg.valueHook
    }\n\n▶️ Watch / View the ${mediaNoun}:\n${shareUrl}${
      subscribeUrl ? `\n📺 Subscribe on YouTube: ${subscribeUrl}` : ''
    }\n\n✅ Register your free account at My Community Hub:\n${signupUrl}\n\n${
      roleCfg.hashtags
    }`;
  }

  if (network === 'facebook') {
    return `📢 ${item.title}\n\nHave a look at our ${mediaNoun} showing how My Community Hub brings your whole town together in one trusted, spam-free place!${
      summarySnippet ? `\n\n${summarySnippet}` : ''
    }\n\n✨ ${roleCfg.valueHook}\n\n▶️ Watch / View here:\n${shareUrl}\n\n👉 Join or claim your role 100% FREE today:\n${signupUrl}\n\n${
      roleCfg.hashtags
    }`;
  }

  if (network === 'whatsapp') {
    return `*${item.title}*\n\nThought you’d find this really useful — a ${mediaNoun} on *My Community Hub* (${roleCfg.label}):\n▶️ ${shareUrl}\n\n100% free to register with zero data harvesting:\n👉 ${signupUrl}`;
  }

  if (network === 'x') {
    return `🎬 ${item.title}\n\n100% Free Registration • 0% Data Harvesting • 70% Local Community Revenue Share.\n\n▶️ Watch: ${shareUrl}\n✅ Join free: ${signupUrl}\n\n#MyCommunityHub #UKCommunities`;
  }

  // Instagram / TikTok Caption Pack
  return `${item.title} 🇬🇧✨\n\n${
    summarySnippet ||
    'One trusted digital town square for UK communities — without noisy algorithms or data harvesting.'
  }\n\n✅ ${roleCfg.valueHook}\n\n🔗 Register free at my-community-hub.co.uk (${
    roleCfg.signupPath
  }) or watch the full explainer on our YouTube channel!\n\n${roleCfg.hashtags}`;
}

async function compressVisualImageToDataUrl(
  file: File,
  maxDim = 1600,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        try {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve((e.target?.result as string) || '');
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve((e.target?.result as string) || '');
        }
      };
      img.onerror = () => resolve((e.target?.result as string) || '');
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export default function YouTubeAndMediaSyndicationHubPage() {
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();

  // Firestore real-time subscriptions
  const channelConfigRef = useMemoFirebase(
    () => (db ? doc(db, 'platform_media_config', 'youtube') : null),
    [db]
  );
  const { data: channelConfig } = useDoc<YouTubeChannelConfig>(channelConfigRef);

  const mediaQuery = useMemoFirebase(
    () =>
      db
        ? query(collection(db, 'platform_media_hub'), orderBy('updatedAt', 'desc'))
        : null,
    [db]
  );
  const { data: mediaDocs, isLoading: mediaLoading } =
    useCollection<PlatformMediaItem>(mediaQuery);

  const audioToursQuery = useMemoFirebase(
    () =>
      db
        ? query(collection(db, 'audioTours'), orderBy('updatedAt', 'desc'))
        : null,
    [db]
  );
  const { data: audioToursDocs } = useCollection<any>(audioToursQuery);

  // Merge platform_media_hub items + ready audioTours (as selectable Audio Overviews!)
  const allMediaItems = React.useMemo<PlatformMediaItem[]>(() => {
    const base = [...(mediaDocs || [])];
    const existingIds = new Set(base.map((m) => m.id));

    for (const t of audioToursDocs || []) {
      if (!t?.audioUrl) continue;
      const syntheticId = `audio_${t.id}`;
      if (existingIds.has(syntheticId)) continue;
      base.push({
        id: syntheticId,
        format: 'audio_overview',
        title: t.title || 'Community Hub Audio Overview',
        description: t.text || '',
        targetRole: (t.targetRole as MediaTargetRole) || 'all',
        watchUrl: `${PUBLIC_MAIN_APP_URL}/listen/${t.id}`,
        assetUrl: t.audioUrl,
        showOnShowcase: Boolean(t.showOnShowcase),
        shareWithLeaders: Boolean(t.shareWithLeaders),
        sourceOrigin: 'audio_hub',
        updatedAt: typeof t.updatedAt === 'number' ? t.updatedAt : 0,
      });
    }

    return base.sort((a, b) => {
      if (a.isFeaturedHero && !b.isFeaturedHero) return -1;
      if (!a.isFeaturedHero && b.isFeaturedHero) return 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }, [mediaDocs, audioToursDocs]);

  // Channel Sync Bar state
  const [channelInput, setChannelInput] = React.useState('');
  const [isSyncingChannel, setIsSyncingChannel] = React.useState(false);

  React.useEffect(() => {
    if (channelConfig?.channelUrl || channelConfig?.channelInput) {
      setChannelInput((prev) =>
        prev || channelConfig.channelUrl || channelConfig.channelInput || ''
      );
    }
  }, [channelConfig]);

  // Quick YouTube Link Paste Bar state
  const [quickYoutubeUrl, setQuickYoutubeUrl] = React.useState('');
  const [quickTargetRole, setQuickTargetRole] =
    React.useState<MediaTargetRole>('all');
  const [isQuickImporting, setIsQuickImporting] = React.useState(false);

  // Selected Theatre Preview Item & Social Post State
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [startAtTimestamp, setStartAtTimestamp] = React.useState('');
  const [socialNetwork, setSocialNetwork] =
    React.useState<SocialNetworkStyle>('linkedin');
  const [customPostText, setCustomPostText] = React.useState('');
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  // Filters
  const [formatFilter, setFormatFilter] = React.useState<'all' | MediaFormatType>(
    'all'
  );
  const [roleFilter, setRoleFilter] = React.useState<'all_roles' | MediaTargetRole>(
    'all_roles'
  );
  const [placementFilter, setPlacementFilter] = React.useState<
    'any' | 'showcase' | 'leaders'
  >('any');
  const [searchText, setSearchText] = React.useState('');

  // Add / Edit Multi-Format Media Dialog state
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
  const [draftFormat, setDraftFormat] =
    React.useState<MediaFormatType>('youtube_video');
  const [draftRole, setDraftRole] = React.useState<MediaTargetRole>('all');
  const [draftUrl, setDraftUrl] = React.useState('');
  const [draftTitle, setDraftTitle] = React.useState('');
  const [draftDescription, setDraftDescription] = React.useState('');
  const [draftThumbnailUrl, setDraftThumbnailUrl] = React.useState('');
  const [draftFile, setDraftFile] = React.useState<File | null>(null);
  const [draftShowShowcase, setDraftShowShowcase] = React.useState(true);
  const [draftShareLeaders, setDraftShareLeaders] = React.useState(true);
  const [draftFeaturedHero, setDraftFeaturedHero] = React.useState(false);
  const [isSavingDraft, setIsSavingDraft] = React.useState(false);
  const [draftUploadProgress, setDraftUploadProgress] = React.useState(0);
  const modalFileRef = React.useRef<HTMLInputElement | null>(null);

  // QR Code Modal state
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [qrDataUrl, setQrDataUrl] = React.useState<string>('');
  const [qrTargetUrl, setQrTargetUrl] = React.useState<string>('');
  const [qrTargetTitle, setQrTargetTitle] = React.useState<string>('');

  // Auto-select first available item into Theatre Preview Stage
  React.useEffect(() => {
    if (allMediaItems.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !allMediaItems.some((m) => m.id === selectedId)) {
      setSelectedId(allMediaItems[0].id);
    }
  }, [allMediaItems, selectedId]);

  const activeItem = React.useMemo(
    () => allMediaItems.find((m) => m.id === selectedId) || null,
    [allMediaItems, selectedId]
  );

  const activeShareUrl = React.useMemo(() => {
    if (!activeItem) return PUBLIC_MAIN_APP_URL;
    const secs = parseTimestampToSeconds(startAtTimestamp);
    return appendYouTubeTimestamp(activeItem.watchUrl, secs);
  }, [activeItem, startAtTimestamp]);

  // Regenerate tailored social post text whenever active item, network tab, or timestamp changes
  React.useEffect(() => {
    if (!activeItem) {
      setCustomPostText('');
      return;
    }
    setCustomPostText(
      buildSocialPostText({
        item: activeItem,
        network: socialNetwork,
        shareUrl: activeShareUrl,
        subscribeUrl: channelConfig?.subscribeUrl,
      })
    );
  }, [activeItem, socialNetwork, activeShareUrl, channelConfig?.subscribeUrl]);

  const handleCopy = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
      toast({
        title: `${label} Copied!`,
        description: 'Ready to paste directly into your post or message.',
      });
    } catch {
      toast({ title: 'Copy Failed', variant: 'destructive' });
    }
  };

  // #1 Sync Entire YouTube Channel RSS Feed (£0 API Cost!)
  const handleSyncYouTubeChannel = async () => {
    if (!db) return;
    if (!channelInput.trim()) {
      toast({
        title: 'Enter Your YouTube Channel URL or @handle',
        description:
          'Paste e.g. https://www.youtube.com/@MyCommunityHub or your UC... Channel ID.',
        variant: 'destructive',
      });
      return;
    }

    setIsSyncingChannel(true);
    try {
      const res = await syncYouTubeChannelFeedAction(channelInput.trim());
      if (!res.success || !res.videos) {
        throw new Error(res.error || 'Could not sync YouTube channel feed.');
      }

      const existingMap = new Map(
        (mediaDocs || []).map((m) => [m.id, m])
      );

      for (const vid of res.videos) {
        const docId = `yt_${vid.youtubeId}`;
        const prev = existingMap.get(docId);
        await setDoc(
          doc(db, 'platform_media_hub', docId),
          {
            format:
              prev?.format ||
              (vid.isShort ? 'youtube_short' : 'youtube_video'),
            title: prev?.title || vid.title,
            description: prev?.description || vid.description || '',
            targetRole: prev?.targetRole || 'all',
            youtubeId: vid.youtubeId,
            watchUrl: vid.watchUrl,
            embedUrl: vid.embedUrl,
            thumbnailUrl: vid.thumbnailUrl,
            publishedAt: vid.publishedAt,
            showOnShowcase:
              prev?.showOnShowcase !== undefined ? prev.showOnShowcase : true,
            shareWithLeaders:
              prev?.shareWithLeaders !== undefined
                ? prev.shareWithLeaders
                : true,
            isFeaturedHero: Boolean(prev?.isFeaturedHero),
            sourceOrigin: 'channel_sync',
            updatedAt: prev?.updatedAt || Date.parse(vid.publishedAt) || Date.now(),
          },
          { merge: true }
        );
      }

      await setDoc(
        doc(db, 'platform_media_config', 'youtube'),
        {
          channelInput: channelInput.trim(),
          channelId: res.channelId,
          channelTitle: res.channelTitle,
          channelUrl: res.channelUrl,
          subscribeUrl: res.subscribeUrl,
          lastSyncedAt: Date.now(),
          syncedCount: res.videos.length,
        },
        { merge: true }
      );

      toast({
        title: `Synced ${res.videos.length} Video(s) from ${res.channelTitle}!`,
        description:
          'All latest uploads from your YouTube channel feed are now ready to preview and share at £0 API cost.',
      });
    } catch (err: any) {
      toast({
        title: 'Channel Sync Notice',
        description: err?.message || 'Could not fetch channel RSS feed.',
        variant: 'destructive',
      });
    } finally {
      setIsSyncingChannel(false);
    }
  };

  // Quick 1-Bar YouTube Video / Short / Playlist Importer
  const handleQuickImportYouTube = async () => {
    if (!db || !quickYoutubeUrl.trim()) return;
    setIsQuickImporting(true);
    try {
      const meta = await fetchYouTubeVideoMetadataAction(quickYoutubeUrl.trim());
      if (!meta.success || !meta.data) {
        throw new Error(meta.error || 'Invalid YouTube link.');
      }

      const d = meta.data;
      const docId = d.youtubeId
        ? `yt_${d.youtubeId}`
        : `ytpl_${d.playlistId || Date.now()}`;

      await setDoc(
        doc(db, 'platform_media_hub', docId),
        {
          format: d.isShort ? 'youtube_short' : 'youtube_video',
          title: d.title,
          description: `Official My Community Hub ${
            d.isShort ? 'YouTube Short' : 'video walkthrough'
          } tailored for ${ROLE_META[quickTargetRole].label}.`,
          targetRole: quickTargetRole,
          youtubeId: d.youtubeId,
          playlistId: d.playlistId,
          watchUrl: d.watchUrl,
          embedUrl: d.embedUrl,
          thumbnailUrl: d.thumbnailUrl,
          publishedAt: new Date().toISOString(),
          showOnShowcase: true,
          shareWithLeaders: true,
          sourceOrigin: 'manual',
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      setQuickYoutubeUrl('');
      setSelectedId(docId);
      toast({
        title: 'YouTube Video Added to Vault!',
        description: `"${d.title}" is loaded in the Theatre Preview and ready to share.`,
      });
    } catch (err: any) {
      toast({
        title: 'Could Not Import YouTube Link',
        description: err?.message || 'Please check the YouTube URL.',
        variant: 'destructive',
      });
    } finally {
      setIsQuickImporting(false);
    }
  };

  // Open Add / Edit Modal
  const openCreateMediaModal = (presetFormat: MediaFormatType = 'comic') => {
    setEditingItemId(null);
    setDraftFormat(presetFormat);
    setDraftRole('all');
    setDraftUrl('');
    setDraftTitle('');
    setDraftDescription('');
    setDraftThumbnailUrl('');
    setDraftFile(null);
    setDraftShowShowcase(true);
    setDraftShareLeaders(true);
    setDraftFeaturedHero(false);
    setIsAddModalOpen(true);
  };

  const openEditMediaModal = (item: PlatformMediaItem) => {
    if (item.sourceOrigin === 'audio_hub') {
      router.push('/admin/audio-hub');
      return;
    }
    setEditingItemId(item.id);
    setDraftFormat(item.format);
    setDraftRole(item.targetRole || 'all');
    setDraftUrl(item.watchUrl || '');
    setDraftTitle(item.title || '');
    setDraftDescription(item.description || '');
    setDraftThumbnailUrl(item.thumbnailUrl || '');
    setDraftFile(null);
    setDraftShowShowcase(Boolean(item.showOnShowcase));
    setDraftShareLeaders(Boolean(item.shareWithLeaders));
    setDraftFeaturedHero(Boolean(item.isFeaturedHero));
    setIsAddModalOpen(true);
  };

  // Auto-fill YouTube title/thumb inside Modal if user pastes a YouTube URL
  const handleAutoFetchDraftYoutube = async () => {
    if (!draftUrl.trim()) return;
    const res = await fetchYouTubeVideoMetadataAction(draftUrl.trim());
    if (res.success && res.data) {
      if (!draftTitle.trim()) setDraftTitle(res.data.title);
      setDraftThumbnailUrl(res.data.thumbnailUrl);
      if (res.data.isShort) setDraftFormat('youtube_short');
      toast({ title: 'Fetched YouTube Title & HD Thumbnail!' });
    }
  };

  // Save Multi-Format Media Item (YouTube Video/Short, Comic, Infographic, Report, or Audio Link)
  const handleSaveMediaModal = async () => {
    if (!db) return;
    if (!draftTitle.trim()) {
      toast({
        title: 'Title Required',
        description: 'Give this media asset a descriptive title.',
        variant: 'destructive',
      });
      return;
    }

    const isYoutubeType =
      draftFormat === 'youtube_video' || draftFormat === 'youtube_short';
    if (isYoutubeType && !draftUrl.trim()) {
      toast({
        title: 'YouTube URL Required',
        description: 'Paste the YouTube watch, Short, or playlist link.',
        variant: 'destructive',
      });
      return;
    }

    if (!isYoutubeType && !draftFile && !draftUrl.trim() && !editingItemId) {
      toast({
        title: 'Upload File or Paste Link',
        description:
          'Upload your Comic, Infographic, or PDF Report from your PC, or paste an external link.',
        variant: 'destructive',
      });
      return;
    }

    setIsSavingDraft(true);
    setDraftUploadProgress(10);

    try {
      const docId = editingItemId || `media_${crypto.randomUUID()}`;
      let youtubeId: string | null = null;
      let playlistId: string | null = null;
      let embedUrl = '';
      let finalWatchUrl = draftUrl.trim();
      let finalThumbnailUrl = draftThumbnailUrl.trim();
      let finalAssetUrl = '';

      if (draftUrl.includes('youtube.com') || draftUrl.includes('youtu.be')) {
        const ytMeta = await fetchYouTubeVideoMetadataAction(draftUrl.trim());
        if (ytMeta.success && ytMeta.data) {
          youtubeId = ytMeta.data.youtubeId;
          playlistId = ytMeta.data.playlistId;
          embedUrl = ytMeta.data.embedUrl;
          finalWatchUrl = ytMeta.data.watchUrl;
          if (!finalThumbnailUrl) finalThumbnailUrl = ytMeta.data.thumbnailUrl;
        }
      }

      if (draftFile) {
        const isImageFile = draftFile.type.startsWith('image/');
        if (
          isImageFile &&
          (draftFormat === 'comic' || draftFormat === 'infographic') &&
          draftFile.size <= 4 * 1024 * 1024
        ) {
          setDraftUploadProgress(45);
          const compressedDataUri = await compressVisualImageToDataUrl(
            draftFile,
            1800,
            0.86
          );
          const uploaded = await uploadClientMediaAsset({
            db,
            collectionName: 'platform_media_hub',
            docId,
            dataUri: compressedDataUri,
            fallbackMimeType: 'image/jpeg',
            onProgress: (p) => setDraftUploadProgress(p),
          });
          finalAssetUrl = uploaded.publicUrl;
          finalThumbnailUrl = uploaded.publicUrl;
          if (!finalWatchUrl) finalWatchUrl = uploaded.publicUrl;
        } else {
          const uploaded = await uploadClientMediaAsset({
            db,
            collectionName: 'platform_media_hub',
            docId,
            file: draftFile,
            fallbackMimeType: draftFile.type || 'application/pdf',
            onProgress: (p) => setDraftUploadProgress(p),
          });
          finalAssetUrl = uploaded.publicUrl;
          if (isImageFile && !finalThumbnailUrl) {
            finalThumbnailUrl = uploaded.publicUrl;
          }
          if (!finalWatchUrl) finalWatchUrl = uploaded.publicUrl;
        }
      } else if (editingItemId) {
        const prev = allMediaItems.find((m) => m.id === editingItemId);
        finalAssetUrl = prev?.assetUrl || '';
        if (!embedUrl && prev?.embedUrl) embedUrl = prev.embedUrl;
        if (!youtubeId && prev?.youtubeId) youtubeId = prev.youtubeId;
        if (!finalThumbnailUrl && prev?.thumbnailUrl)
          finalThumbnailUrl = prev.thumbnailUrl;
      }

      await setDoc(
        doc(db, 'platform_media_hub', docId),
        {
          format: draftFormat,
          title: draftTitle.trim(),
          description: draftDescription.trim(),
          targetRole: draftRole,
          youtubeId,
          playlistId,
          watchUrl: finalWatchUrl || finalAssetUrl,
          embedUrl,
          thumbnailUrl: finalThumbnailUrl,
          assetUrl: finalAssetUrl || finalWatchUrl,
          showOnShowcase: draftShowShowcase,
          shareWithLeaders: draftShareLeaders,
          isFeaturedHero: draftFeaturedHero,
          sourceOrigin: 'manual',
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      setIsAddModalOpen(false);
      setSelectedId(docId);
      toast({
        title: editingItemId ? 'Media Asset Updated!' : 'Added to Media Vault!',
        description: `"${draftTitle.trim()}" is live in your syndication hub.`,
      });
    } catch (err: any) {
      toast({
        title: 'Save Failed',
        description: err?.message || 'Could not save media item.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingDraft(false);
      setDraftUploadProgress(0);
    }
  };

  // Toggle Showcase / Leader Kit / Hero flags on either platform_media_hub or audioTours
  const handleToggleFlag = async (
    item: PlatformMediaItem,
    field: 'showOnShowcase' | 'shareWithLeaders' | 'isFeaturedHero',
    checked: boolean
  ) => {
    if (!db) return;
    try {
      if (item.sourceOrigin === 'audio_hub' && item.id.startsWith('audio_')) {
        const realAudioId = item.id.replace(/^audio_/, '');
        await setDoc(
          doc(db, 'audioTours', realAudioId),
          { [field]: checked, updatedAt: Date.now() },
          { merge: true }
        );
      } else {
        await setDoc(
          doc(db, 'platform_media_hub', item.id),
          { [field]: checked, updatedAt: Date.now() },
          { merge: true }
        );
      }
      toast({
        title: checked ? 'Enabled!' : 'Updated',
        description:
          field === 'showOnShowcase'
            ? checked
              ? `"${item.title}" is now live on the public /showcase page.`
              : 'Removed from public /showcase.'
            : field === 'shareWithLeaders'
            ? checked
              ? `"${item.title}" is now live in the Leader Back-Office Share Kit.`
              : 'Removed from Leader Share Kit.'
            : checked
            ? 'Pinned as Featured Hero Media.'
            : 'Unpinned Featured Hero.',
      });
    } catch (err: any) {
      toast({
        title: 'Update Error',
        description: err?.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteItem = async (item: PlatformMediaItem) => {
    if (!db) return;
    if (item.sourceOrigin === 'audio_hub') {
      toast({
        title: 'Managed in Audio Hub',
        description: 'Audio tracks can be replaced or deleted in Marketing → Audio Hub.',
      });
      return;
    }
    if (!window.confirm(`Delete "${item.title}" from your Media Vault?`)) return;
    try {
      await clearFirestoreMediaChunks(db, 'platform_media_hub', item.id);
      await deleteDoc(doc(db, 'platform_media_hub', item.id));
      toast({ title: 'Media Item Removed' });
    } catch (err: any) {
      toast({
        title: 'Delete Failed',
        description: err?.message,
        variant: 'destructive',
      });
    }
  };

  // Generate Branded QR Code PNG for Any YouTube Video / Media Link
  const handleOpenQrModal = async (url: string, title: string) => {
    try {
      const pngDataUrl = await QRCode.toDataURL(url, {
        width: 640,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });
      setQrDataUrl(pngDataUrl);
      setQrTargetUrl(url);
      setQrTargetTitle(title);
      setQrModalOpen(true);
    } catch {
      toast({ title: 'Could not generate QR code', variant: 'destructive' });
    }
  };

  // 1-Click Push to Partner & Group Mailer
  const handleSendToPartnerMailer = (item: PlatformMediaItem) => {
    const roleCfg = ROLE_META[item.targetRole] || ROLE_META.all;
    const ctaText =
      item.format === 'youtube_video' || item.format === 'youtube_short'
        ? 'Watch on YouTube →'
        : item.format === 'audio_overview'
        ? 'Listen to Audio Overview →'
        : item.format === 'report'
        ? 'Read Full Briefing Report →'
        : 'View Official Visual Guide →';

    if (typeof window !== 'undefined') {
      sessionStorage.setItem(
        'partnerMailerMediaPrefill',
        JSON.stringify({
          badgeLabel: FORMAT_META[item.format].shortLabel,
          subject: `🎬 New from My Community Hub: ${item.title}`,
          body: `${
            item.description
              ? `${item.description}\n\n`
              : `We've just published "${item.title}" to help showcase what makes My Community Hub unique across UK towns.\n\n`
          }Highlights:\n• ${roleCfg.valueHook}\n\nClick below to watch/view — and feel free to share the link across your local community networks, LinkedIn, Facebook, and WhatsApp groups!`,
          ctaLabel: ctaText,
          ctaUrl: activeShareUrl,
          heroImageUrl: item.thumbnailUrl || '',
          groups: roleCfg.partnerGroups,
        })
      );
    }
    router.push('/admin/partner-mailer');
  };

  // Filtered Library Items
  const filteredItems = React.useMemo(() => {
    return allMediaItems.filter((item) => {
      if (formatFilter !== 'all' && item.format !== formatFilter) return false;
      if (roleFilter !== 'all_roles' && item.targetRole !== roleFilter)
        return false;
      if (placementFilter === 'showcase' && !item.showOnShowcase) return false;
      if (placementFilter === 'leaders' && !item.shareWithLeaders) return false;
      if (searchText.trim()) {
        const q = searchText.toLowerCase();
        if (
          !item.title?.toLowerCase().includes(q) &&
          !item.description?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [allMediaItems, formatFilter, roleFilter, placementFilter, searchText]);

  const stats = React.useMemo(() => {
    const videos = allMediaItems.filter(
      (m) => m.format === 'youtube_video' || m.format === 'youtube_short'
    ).length;
    const visualsAndReports = allMediaItems.filter(
      (m) =>
        m.format === 'comic' ||
        m.format === 'infographic' ||
        m.format === 'report'
    ).length;
    const audioCount = allMediaItems.filter(
      (m) => m.format === 'audio_overview'
    ).length;
    const liveOnApp = allMediaItems.filter(
      (m) => m.showOnShowcase || m.shareWithLeaders
    ).length;
    return { videos, visualsAndReports, audioCount, liveOnApp };
  }, [allMediaItems]);

  return (
    <div className="space-y-7 max-w-7xl mx-auto pb-14">
      {/* HERO HEADER */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-red-600/15 via-amber-500/10 to-emerald-600/15 border-2 border-red-500/30 shadow-md space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-red-600 text-white font-black text-[11px] uppercase tracking-wider">
                <Youtube className="h-3.5 w-3.5 mr-1" />
                Zero-API-Cost YouTube &amp; Gemini Media Engine
              </Badge>
              <Badge
                variant="outline"
                className="border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold"
              >
                Videos • Shorts • Audio Overviews • Comics • Infographics • Reports
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight font-headline">
              YouTube Channel &amp; Digital Media Syndication Hub
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
              Sync your YouTube Channel feed automatically at £0 API cost, preview your Gemini &amp; NotebookLM videos, comics, infographics, audio overviews, and reports, and syndicate them in one click to Facebook, LinkedIn, WhatsApp, X, Partner Mailer, the Public Showcase, and every Community Leader&apos;s Back-Office Share Kit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={() => openCreateMediaModal('comic')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-1.5 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Upload Comic / Infographic / Report
            </Button>
            <Link href="/admin/audio-hub">
              <Button type="button" variant="outline" className="font-bold gap-1.5">
                <Headphones className="h-4 w-4 text-purple-600" />
                Audio Hub
              </Button>
            </Link>
          </div>
        </div>

        {/* YOUTUBE CHANNEL RSS CONNECTION BAR + QUICK VIDEO PASTE BAR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-border/60">
          {/* Channel Feed Sync */}
          <div className="lg:col-span-6 p-3.5 rounded-xl bg-background/90 border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-[11px] font-black uppercase tracking-wider text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <Youtube className="h-4 w-4" />
                1. Connect &amp; Sync YouTube Channel Feed (£0 API Cost)
              </Label>
              {channelConfig?.channelTitle && (
                <Badge variant="secondary" className="text-[10px] font-bold">
                  Connected: {channelConfig.channelTitle}
                </Badge>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                placeholder="https://www.youtube.com/@YourChannel or @handle or UC..."
                className="h-9 text-xs"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleSyncYouTubeChannel}
                disabled={isSyncingChannel}
                className="h-9 bg-red-600 hover:bg-red-700 text-white font-bold shrink-0 gap-1.5"
              >
                {isSyncingChannel ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Sync Channel
              </Button>
            </div>
            {channelConfig?.subscribeUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-0.5">
                <span>
                  Auto-pulls latest public videos &amp; Shorts via YouTube RSS
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'subUrl',
                        channelConfig.subscribeUrl!,
                        'YouTube Subscribe Link'
                      )
                    }
                    className="text-red-600 dark:text-red-400 font-bold hover:underline flex items-center gap-1"
                  >
                    <Copy className="h-3 w-3" /> Copy Subscribe Link
                  </button>
                  <a
                    href={channelConfig.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold hover:underline flex items-center gap-1"
                  >
                    Open Channel <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Quick Single YouTube Video / Short / Unlisted Paste */}
          <div className="lg:col-span-6 p-3.5 rounded-xl bg-background/90 border space-y-2">
            <Label className="text-[11px] font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Video className="h-4 w-4 text-primary" />
              2. Quick-Add Individual YouTube Video, Short, Unlisted Link or Playlist
            </Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={quickYoutubeUrl}
                onChange={(e) => setQuickYoutubeUrl(e.target.value)}
                placeholder="Paste https://youtu.be/... or youtube.com/watch?v=... or /shorts/..."
                className="h-9 text-xs flex-1"
              />
              <Select
                value={quickTargetRole}
                onValueChange={(v) => setQuickTargetRole(v as MediaTargetRole)}
              >
                <SelectTrigger className="h-9 w-full sm:w-44 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ROLE_META).map(([k, cfg]) => (
                    <SelectItem key={k} value={k} className="text-xs">
                      {cfg.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                size="sm"
                onClick={handleQuickImportYouTube}
                disabled={isQuickImporting || !quickYoutubeUrl.trim()}
                className="h-9 font-bold shrink-0 gap-1.5"
              >
                {isQuickImporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Add Video
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Automatically pulls video title &amp; HD thumbnail via YouTube oEmbed (works for Public &amp; Unlisted links).
            </p>
          </div>
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-t-4 border-t-red-600 shadow-sm">
          <CardContent className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              YouTube Videos &amp; Shorts
            </p>
            <div className="text-2xl font-black mt-0.5">{stats.videos}</div>
            <p className="text-[10px] text-muted-foreground">
              16:9 explainers &amp; 9:16 Reels
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500 shadow-sm">
          <CardContent className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Comics, Infographics &amp; Reports
            </p>
            <div className="text-2xl font-black mt-0.5">
              {stats.visualsAndReports}
            </div>
            <p className="text-[10px] text-muted-foreground">
              Gemini &amp; NotebookLM visuals
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-purple-600 shadow-sm">
          <CardContent className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Audio Overviews
            </p>
            <div className="text-2xl font-black mt-0.5">{stats.audioCount}</div>
            <p className="text-[10px] text-muted-foreground">
              Synced with Audio Hub
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-emerald-500 shadow-sm">
          <CardContent className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Published to App &amp; Leaders
            </p>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              {stats.liveOnApp}
            </div>
            <p className="text-[10px] text-muted-foreground">
              Live on Showcase &amp; Leader Share Kit
            </p>
          </CardContent>
        </Card>
      </div>

      {/* MAIN CINEMA PREVIEW & SOCIAL SYNDICATION STAGE */}
      {activeItem ? (
        <Card className="border-2 border-primary/25 shadow-lg overflow-hidden">
          <CardHeader className="bg-muted/30 border-b pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[11px] font-bold',
                      FORMAT_META[activeItem.format].badgeClass
                    )}
                  >
                    {FORMAT_META[activeItem.format].label}
                  </Badge>
                  <Badge variant="secondary" className="text-[11px] font-bold">
                    Target: {ROLE_META[activeItem.targetRole]?.label || 'All'}
                  </Badge>
                  {activeItem.isFeaturedHero && (
                    <Badge className="bg-amber-500 text-slate-950 font-black text-[10px]">
                      ⭐ Featured Hero
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-xl sm:text-2xl font-black">
                  {activeItem.title}
                </CardTitle>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-bold gap-1.5"
                  onClick={() =>
                    handleOpenQrModal(activeShareUrl, activeItem.title)
                  }
                >
                  <QrCode className="h-3.5 w-3.5 text-primary" />
                  Video / Media QR
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-bold gap-1.5"
                  onClick={() => openEditMediaModal(activeItem)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {activeItem.sourceOrigin === 'audio_hub'
                    ? 'Open in Audio Hub'
                    : 'Edit Details'}
                </Button>
                <a
                  href={activeShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs font-bold bg-red-600 hover:bg-red-700 text-white gap-1.5"
                  >
                    Open Live Link <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT: LIVE EMBEDDED YOUTUBE / MEDIA PREVIEW PLAYER */}
              <div className="lg:col-span-7 space-y-4">
                {activeItem.embedUrl || activeItem.youtubeId ? (
                  <div
                    className={cn(
                      'rounded-2xl overflow-hidden bg-slate-950 border shadow-inner mx-auto',
                      activeItem.format === 'youtube_short'
                        ? 'max-w-[320px] aspect-[9/16]'
                        : 'w-full aspect-video'
                    )}
                  >
                    <iframe
                      key={`${activeItem.id}_${startAtTimestamp}`}
                      src={`${
                        activeItem.embedUrl ||
                        `https://www.youtube.com/embed/${activeItem.youtubeId}`
                      }${
                        parseTimestampToSeconds(startAtTimestamp) > 0
                          ? `${
                              (
                                activeItem.embedUrl || ''
                              ).includes('?')
                                ? '&'
                                : '?'
                            }start=${parseTimestampToSeconds(startAtTimestamp)}`
                          : ''
                      }`}
                      title={activeItem.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                ) : activeItem.format === 'audio_overview' &&
                  activeItem.assetUrl ? (
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 text-white border border-purple-500/30 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center">
                        <Headphones className="h-6 w-6 text-purple-300" />
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wider text-purple-300 font-bold">
                          NotebookLM / Community Hub Audio Overview
                        </p>
                        <p className="font-black text-lg">{activeItem.title}</p>
                      </div>
                    </div>
                    <audio
                      controls
                      src={resolvePlayableMediaUrl(activeItem.assetUrl)}
                      className="w-full"
                    />
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Public Branded Listen Page:{' '}
                      <span className="font-mono text-emerald-300">
                        {activeItem.watchUrl}
                      </span>
                    </p>
                  </div>
                ) : activeItem.format === 'comic' ||
                  activeItem.format === 'infographic' ? (
                  <div className="rounded-2xl overflow-hidden bg-slate-950/95 border p-3 flex flex-col items-center justify-center space-y-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvePlayableMediaUrl(
                        activeItem.assetUrl ||
                          activeItem.thumbnailUrl ||
                          activeItem.watchUrl
                      )}
                      alt={activeItem.title}
                      className="max-h-[460px] w-auto object-contain rounded-lg"
                    />
                    <div className="flex items-center gap-2">
                      <a
                        href={resolvePlayableMediaUrl(
                          activeItem.assetUrl || activeItem.watchUrl
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button size="sm" variant="secondary" className="text-xs font-bold gap-1.5">
                          <ExternalLink className="h-3.5 w-3.5" /> View Full Resolution
                        </Button>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-muted/40 border text-center space-y-3">
                    <FileText className="h-12 w-12 mx-auto text-sky-600" />
                    <p className="font-black text-base">{activeItem.title}</p>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                      {activeItem.description ||
                        'Deep-dive briefing document ready to view, download, or attach to LinkedIn and council emails.'}
                    </p>
                    <a
                      href={resolvePlayableMediaUrl(
                        activeItem.assetUrl || activeItem.watchUrl
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button className="font-bold gap-1.5">
                        <Download className="h-4 w-4" /> Open / Download Briefing Report
                      </Button>
                    </a>
                  </div>
                )}

                {/* Controls Below Player: Timestamp Deep Link, HD Thumbnail & Live App Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(activeItem.youtubeId || activeItem.embedUrl) && (
                    <div className="p-3 rounded-xl bg-muted/30 border space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        Start Link at Timestamp (Optional)
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          value={startAtTimestamp}
                          onChange={(e) => setStartAtTimestamp(e.target.value)}
                          placeholder="e.g. 1:15 or 45"
                          className="h-8 text-xs font-mono"
                        />
                        {activeItem.youtubeId && (
                          <a
                            href={`https://i.ytimg.com/vi/${activeItem.youtubeId}/maxresdefault.jpg`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open HD YouTube Thumbnail"
                          >
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs shrink-0 gap-1"
                            >
                              <ImageIcon className="h-3.5 w-3.5" /> HD Thumb
                            </Button>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Live App Distribution Switches (#5) */}
                  <div
                    className={cn(
                      'p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/25 space-y-2',
                      !(activeItem.youtubeId || activeItem.embedUrl) &&
                        'sm:col-span-2'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-sky-600" />
                        Show on Public `/showcase`
                      </span>
                      <Switch
                        checked={Boolean(activeItem.showOnShowcase)}
                        onCheckedChange={(c) =>
                          handleToggleFlag(activeItem, 'showOnShowcase', c)
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-emerald-500/20">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <Crown className="h-3.5 w-3.5 text-amber-600" />
                        Leader Back-Office Share Kit
                      </span>
                      <Switch
                        checked={Boolean(activeItem.shareWithLeaders)}
                        onCheckedChange={(c) =>
                          handleToggleFlag(activeItem, 'shareWithLeaders', c)
                        }
                      />
                    </div>
                  </div>
                </div>

                {activeItem.description && (
                  <p className="text-xs text-muted-foreground leading-relaxed bg-muted/20 p-3 rounded-xl border">
                    {activeItem.description}
                  </p>
                )}
              </div>

              {/* RIGHT: SMART SOCIAL POST COMPOSER & 1-CLICK SYNDICATION BAR */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-2xl bg-card border-2 border-border space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Share2 className="h-4 w-4 text-emerald-600" />
                      Social Syndication Studio
                    </h3>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs font-bold gap-1"
                      onClick={() =>
                        handleCopy('shareUrl', activeShareUrl, 'Direct Media Link')
                      }
                    >
                      {copiedKey === 'shareUrl' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      Copy Watch Link
                    </Button>
                  </div>

                  {/* Platform Style Selector */}
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'linkedin', label: 'LinkedIn' },
                        { id: 'facebook', label: 'Facebook' },
                        { id: 'whatsapp', label: 'WhatsApp' },
                        { id: 'x', label: 'X / Post' },
                        { id: 'instagram', label: 'Instagram / TikTok' },
                      ] as { id: SocialNetworkStyle; label: string }[]
                    ).map((net) => (
                      <Button
                        key={net.id}
                        type="button"
                        size="sm"
                        variant={socialNetwork === net.id ? 'default' : 'outline'}
                        className="h-7 px-2.5 text-xs font-bold"
                        onClick={() => setSocialNetwork(net.id)}
                      >
                        {net.label}
                      </Button>
                    ))}
                  </div>

                  {/* Editable Social Copy */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] font-bold text-muted-foreground">
                        Auto-Built Post Copy (Watch Link + Free Sign-Up Link)
                      </Label>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          handleCopy(
                            'postBody',
                            customPostText,
                            'Full Social Post'
                          )
                        }
                        className="h-7 px-2.5 text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                      >
                        {copiedKey === 'postBody' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy Post Text
                      </Button>
                    </div>
                    <Textarea
                      value={customPostText}
                      onChange={(e) => setCustomPostText(e.target.value)}
                      rows={9}
                      className="text-xs leading-relaxed"
                    />
                  </div>

                  {/* 1-Click Direct Network Share Launchers */}
                  <div className="space-y-2 pt-1 border-t">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      1-Click Share Launchers (Tip: Click &ldquo;Copy Post Text&rdquo; first, then paste!)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                          activeShareUrl
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          navigator.clipboard.writeText(customPostText).catch(() => {});
                        }}
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="w-full bg-[#1877F2] hover:bg-[#1877F2]/90 text-white font-bold text-xs"
                        >
                          Facebook
                        </Button>
                      </a>

                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                          activeShareUrl
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          navigator.clipboard.writeText(customPostText).catch(() => {});
                        }}
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="w-full bg-[#0A66C2] hover:bg-[#0A66C2]/90 text-white font-bold text-xs"
                        >
                          LinkedIn
                        </Button>
                      </a>

                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                          customPostText
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="w-full bg-[#25D366] hover:bg-[#25D366]/90 text-slate-950 font-black text-xs"
                        >
                          WhatsApp
                        </Button>
                      </a>

                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                          `🎬 ${activeItem.title} — Watch & join free at My Community Hub:`
                        )}&url=${encodeURIComponent(activeShareUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-full font-bold text-xs"
                        >
                          X (Twitter)
                        </Button>
                      </a>

                      <a
                        href={`https://www.reddit.com/submit?url=${encodeURIComponent(
                          activeShareUrl
                        )}&title=${encodeURIComponent(activeItem.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-full font-bold text-xs"
                        >
                          Reddit
                        </Button>
                      </a>

                      <a
                        href={`mailto:?subject=${encodeURIComponent(
                          activeItem.title
                        )}&body=${encodeURIComponent(customPostText)}`}
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-full font-bold text-xs"
                        >
                          Email App
                        </Button>
                      </a>
                    </div>
                  </div>

                  {/* Internal Platform Distribution (#4) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="font-bold text-xs gap-1.5"
                      onClick={() => handleSendToPartnerMailer(activeItem)}
                    >
                      <Mail className="h-3.5 w-3.5 text-primary" />
                      Send via Partner Mailer
                    </Button>
                    <Link href="/admin/announcements">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="w-full font-bold text-xs gap-1.5"
                      >
                        <Megaphone className="h-3.5 w-3.5 text-amber-600" />
                        Announcements
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed border-2 p-10 text-center space-y-4">
          <Youtube className="h-12 w-12 mx-auto text-red-600 opacity-80" />
          <div className="space-y-1">
            <h3 className="text-lg font-black">
              Your YouTube &amp; Gemini Media Vault Is Ready
            </h3>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto">
              Paste your YouTube Channel `@handle` above to sync all your latest uploads automatically at £0 API cost, paste a single YouTube video link, or upload a Gemini/NotebookLM Comic, Infographic, or Briefing Report.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              onClick={() => openCreateMediaModal('youtube_video')}
              className="bg-red-600 hover:bg-red-700 text-white font-bold gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add First YouTube Video
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => openCreateMediaModal('comic')}
              className="font-bold gap-1.5"
            >
              <Upload className="h-4 w-4" /> Upload Comic / Infographic
            </Button>
          </div>
        </Card>
      )}

      {/* FILTERABLE MULTI-FORMAT MEDIA VAULT GRID */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black tracking-tight">
              Media Vault &amp; Feed Controls ({filteredItems.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Click any card to load it into the Theatre Preview &amp; Social Syndication Stage above.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search media vault..."
                className="h-8 pl-8 pr-7 text-xs"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Select
              value={roleFilter}
              onValueChange={(v) => setRoleFilter(v as any)}
            >
              <SelectTrigger className="h-8 w-44 text-xs">
                <SelectValue placeholder="Filter by Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all_roles" className="text-xs font-bold">
                  All Target Audiences
                </SelectItem>
                {Object.entries(ROLE_META).map(([k, cfg]) => (
                  <SelectItem key={k} value={k} className="text-xs">
                    {cfg.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={placementFilter}
              onValueChange={(v) => setPlacementFilter(v as any)}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any" className="text-xs">
                  All Placements
                </SelectItem>
                <SelectItem value="showcase" className="text-xs">
                  🌐 On Showcase
                </SelectItem>
                <SelectItem value="leaders" className="text-xs">
                  👑 In Leader Kit
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Format Tabs */}
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={formatFilter === 'all' ? 'default' : 'outline'}
            className="h-8 text-xs font-bold"
            onClick={() => setFormatFilter('all')}
          >
            All Media ({allMediaItems.length})
          </Button>
          {(Object.keys(FORMAT_META) as MediaFormatType[]).map((fmt) => {
            const Icon = FORMAT_META[fmt].icon;
            const count = allMediaItems.filter((m) => m.format === fmt).length;
            return (
              <Button
                key={fmt}
                type="button"
                size="sm"
                variant={formatFilter === fmt ? 'default' : 'outline'}
                className="h-8 text-xs font-bold gap-1.5"
                onClick={() => setFormatFilter(fmt)}
              >
                <Icon className="h-3.5 w-3.5" />
                {FORMAT_META[fmt].shortLabel} ({count})
              </Button>
            );
          })}
        </div>

        {mediaLoading ? (
          <div className="flex items-center justify-center h-48 gap-2 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-xs font-bold">Loading Media Vault...</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 rounded-2xl border border-dashed text-center text-muted-foreground text-sm">
            No media items match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isSelected = item.id === activeItem?.id;
              const FmtIcon = FORMAT_META[item.format].icon;

              return (
                <Card
                  key={item.id}
                  onClick={() => {
                    setSelectedId(item.id);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className={cn(
                    'cursor-pointer transition-all hover:shadow-md overflow-hidden flex flex-col justify-between',
                    isSelected
                      ? 'ring-2 ring-primary border-primary'
                      : 'border-border'
                  )}
                >
                  <div>
                    {/* Thumbnail / Cover */}
                    <div className="relative aspect-video bg-slate-900 overflow-hidden">
                      {item.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolvePlayableMediaUrl(item.thumbnailUrl)}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-emerald-950 text-white gap-2">
                          <FmtIcon className="h-9 w-9 opacity-80" />
                          <span className="text-[11px] font-bold opacity-80">
                            {FORMAT_META[item.format].shortLabel}
                          </span>
                        </div>
                      )}

                      <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                        <Badge className="bg-slate-950/85 text-white border-white/20 text-[10px] font-bold">
                          {FORMAT_META[item.format].shortLabel}
                        </Badge>
                        {item.isFeaturedHero && (
                          <Badge className="bg-amber-500 text-slate-950 text-[10px] font-black">
                            ⭐ Hero
                          </Badge>
                        )}
                      </div>

                      <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="h-11 w-11 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                          <Play className="h-5 w-5 fill-current ml-0.5" />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <p className="text-[11px] font-bold text-primary">
                        {ROLE_META[item.targetRole]?.label || 'All UK Residents'}
                      </p>
                      <h3 className="font-black text-sm leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Toggles & Quick Actions */}
                  <div
                    className="px-4 py-2.5 bg-muted/30 border-t flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3 text-[11px] font-bold">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <Switch
                          checked={Boolean(item.showOnShowcase)}
                          onCheckedChange={(c) =>
                            handleToggleFlag(item, 'showOnShowcase', c)
                          }
                          className="scale-75"
                        />
                        <span>Showcase</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <Switch
                          checked={Boolean(item.shareWithLeaders)}
                          onCheckedChange={(c) =>
                            handleToggleFlag(item, 'shareWithLeaders', c)
                          }
                          className="scale-75"
                        />
                        <span>Leaders</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-1">
                      {item.sourceOrigin !== 'audio_hub' && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className={cn(
                            'h-7 w-7',
                            item.isFeaturedHero && 'text-amber-500'
                          )}
                          onClick={() =>
                            handleToggleFlag(
                              item,
                              'isFeaturedHero',
                              !item.isFeaturedHero
                            )
                          }
                          title="Pin as Featured Hero"
                        >
                          <Star
                            className={cn(
                              'h-3.5 w-3.5',
                              item.isFeaturedHero && 'fill-current'
                            )}
                          />
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => openEditMediaModal(item)}
                        title="Edit"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      {item.sourceOrigin !== 'audio_hub' && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDeleteItem(item)}
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ADD / EDIT MULTI-FORMAT MEDIA ASSET MODAL */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-black text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-600" />
              {editingItemId
                ? 'Edit Media Asset'
                : 'Add YouTube Video, Comic, Infographic or Report'}
            </DialogTitle>
            <DialogDescription>
              Store and syndicate any Gemini, NotebookLM, or YouTube asset across social networks, the Public Showcase, and the Leader Share Kit.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Media Format
                </Label>
                <Select
                  value={draftFormat}
                  onValueChange={(v) => setDraftFormat(v as MediaFormatType)}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(FORMAT_META) as MediaFormatType[]).map((k) => (
                      <SelectItem key={k} value={k} className="text-xs">
                        {FORMAT_META[k].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Target Audience / Sign-Up CTA
                </Label>
                <Select
                  value={draftRole}
                  onValueChange={(v) => setDraftRole(v as MediaTargetRole)}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROLE_META).map(([k, cfg]) => (
                      <SelectItem key={k} value={k} className="text-xs">
                        {cfg.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* YouTube or External Link */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {draftFormat === 'youtube_video' ||
                draftFormat === 'youtube_short'
                  ? 'YouTube Video / Short / Playlist URL'
                  : 'YouTube or External Link (Optional if Uploading File Below)'}
              </Label>
              <div className="flex gap-2">
                <Input
                  value={draftUrl}
                  onChange={(e) => setDraftUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or external link"
                  className="text-xs"
                />
                {(draftUrl.includes('youtube.com') ||
                  draftUrl.includes('youtu.be')) && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleAutoFetchDraftYoutube}
                    className="shrink-0 text-xs font-bold"
                  >
                    Auto-Fill
                  </Button>
                )}
              </div>
            </div>

            {/* Direct File Upload for Comics, Infographics, Reports, or Audio */}
            {draftFormat !== 'youtube_video' &&
              draftFormat !== 'youtube_short' && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Upload File from PC (`.png`, `.jpg`, `.webp`, `.pdf`, `.mp3`)
                  </Label>
                  <input
                    ref={modalFileRef}
                    type="file"
                    accept="image/*,.pdf,audio/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setDraftFile(f);
                      if (!draftTitle.trim()) {
                        setDraftTitle(
                          f.name
                            .replace(/\.[^/.]+$/, '')
                            .replace(/[-_]+/g, ' ')
                            .trim()
                        );
                      }
                    }}
                    className="hidden"
                  />
                  <div
                    onClick={() => modalFileRef.current?.click()}
                    className="p-4 rounded-xl border-2 border-dashed border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500 cursor-pointer text-center space-y-1"
                  >
                    <Upload className="h-5 w-5 mx-auto text-emerald-600" />
                    {draftFile ? (
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        Selected: {draftFile.name} (
                        {(draftFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </p>
                    ) : (
                      <p className="text-xs font-bold">
                        Click to choose your Comic Strip, Infographic, or PDF Briefing Report
                      </p>
                    )}
                  </div>
                </div>
              )}

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Title
              </Label>
              <Input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="e.g. How a Town Council & 20 Shops Fund Their Own Digital High Street"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Summary / Key Takeaways (Used in Social Posts &amp; Showcase Cards)
              </Label>
              <Textarea
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                rows={4}
                placeholder="Brief summary of what viewers will learn..."
              />
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border space-y-2.5">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-bold">
                  🌐 Feature on Public `/showcase` Page
                </span>
                <Switch
                  checked={draftShowShowcase}
                  onCheckedChange={setDraftShowShowcase}
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer pt-2 border-t">
                <span className="text-xs font-bold">
                  👑 Include in Community Leader Back-Office Share Kit
                </span>
                <Switch
                  checked={draftShareLeaders}
                  onCheckedChange={setDraftShareLeaders}
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer pt-2 border-t">
                <span className="text-xs font-bold">
                  ⭐ Pin as Featured Hero Video / Asset
                </span>
                <Switch
                  checked={draftFeaturedHero}
                  onCheckedChange={setDraftFeaturedHero}
                />
              </label>
            </div>

            {isSavingDraft && draftUploadProgress > 0 && (
              <div className="space-y-1">
                <Progress value={draftUploadProgress} className="h-2" />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveMediaModal}
              disabled={isSavingDraft || !draftTitle.trim()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              {isSavingDraft && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Save to Media Vault
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR CODE DOWNLOAD MODAL */}
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="font-black text-lg flex items-center justify-center gap-2">
              <QrCode className="h-5 w-5 text-primary" />
              Scan to Watch / View QR Code
            </DialogTitle>
            <DialogDescription className="text-center">
              Drop this QR code onto printed posters, flyers, or council handouts to send people straight to your YouTube video or media asset.
            </DialogDescription>
          </DialogHeader>

          <div className="py-3 flex flex-col items-center space-y-3">
            {qrDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={qrTargetTitle}
                className="w-56 h-56 rounded-2xl border shadow-sm bg-white p-2"
              />
            )}
            <p className="text-xs font-bold line-clamp-2 px-4">{qrTargetTitle}</p>
            <p className="text-[11px] font-mono text-muted-foreground break-all px-4">
              {qrTargetUrl}
            </p>
          </div>

          <DialogFooter className="flex sm:justify-center gap-2">
            <Button variant="outline" onClick={() => setQrModalOpen(false)}>
              Close
            </Button>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`CommunityHub_QR_${qrTargetTitle
                  .replace(/[^a-zA-Z0-9]+/g, '_')
                  .slice(0, 40)}.png`}
              >
                <Button className="font-bold gap-1.5">
                  <Download className="h-4 w-4" /> Download PNG QR
                </Button>
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
