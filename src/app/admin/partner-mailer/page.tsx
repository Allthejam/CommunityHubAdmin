'use client';

import * as React from 'react';
import {
  Mail,
  Send,
  Sparkles,
  Users,
  Crown,
  Store,
  Building,
  Map as MapIcon,
  Star,
  Truck,
  Newspaper,
  Shield,
  Image as ImageIcon,
  Upload,
  CheckCircle2,
  Loader2,
  Search,
  X,
  Eye,
  LayoutDashboard,
  Calendar,
  Trash2,
  PauseCircle,
  PlayCircle,
  UserPlus,
  Check,
  Palette,
  ExternalLink,
  AlertCircle,
  Gift,
  Rocket,
  Megaphone,
  Lock,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import {
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  sendPersonalizedPartnerEmailsAction,
  type PartnerEmailTheme,
  type PersonalizedPartnerRecipient,
} from '@/lib/actions/emailActions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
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

export type PartnerGroupKey =
  | 'leaders'
  | 'businesses'
  | 'enterprises'
  | 'regional'
  | 'national'
  | 'couriers'
  | 'reporters'
  | 'staff';

type PartnerGroupConfig = {
  key: PartnerGroupKey;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ElementType;
  colorClass: string;
  dashboardUrl: string;
};

const BASE_MAIN_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.my-community-hub.co.uk';
const BASE_ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_APP_URL || 'https://admin.my-community-hub.co.uk';

const PARTNER_GROUPS: PartnerGroupConfig[] = [
  {
    key: 'leaders',
    label: 'Community Leaders & Committees',
    shortLabel: 'Leaders',
    description: 'Presidents, Leaders, Vice-Presidents & Hub Committee Officers',
    icon: Crown,
    colorClass: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    dashboardUrl: `${BASE_MAIN_URL}/leader/dashboard`,
  },
  {
    key: 'businesses',
    label: 'Local Business Owners',
    shortLabel: 'Businesses',
    description: 'High Street Shops, Trades & Local Business Team Accounts',
    icon: Store,
    colorClass: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    dashboardUrl: `${BASE_MAIN_URL}/business/dashboard`,
  },
  {
    key: 'enterprises',
    label: 'Enterprise Partners',
    shortLabel: 'Enterprises',
    description: 'Multi-Location Enterprises & Corporate Civic Sponsors',
    icon: Building,
    colorClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    dashboardUrl: `${BASE_MAIN_URL}/enterprise/dashboard`,
  },
  {
    key: 'regional',
    label: 'Regional Network Authorities',
    shortLabel: 'Regional',
    description: 'Councils, National Parks & Regional Resilience Networks',
    icon: MapIcon,
    colorClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    dashboardUrl: `${BASE_MAIN_URL}/regional/dashboard`,
  },
  {
    key: 'national',
    label: 'National Advertisers',
    shortLabel: 'Advertisers',
    description: 'Platform-Wide & Multi-Region Campaign Advertisers',
    icon: Star,
    colorClass: 'border-yellow-500/40 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300',
    dashboardUrl: `${BASE_MAIN_URL}/national/dashboard`,
  },
  {
    key: 'couriers',
    label: 'Community Couriers',
    shortLabel: 'Couriers',
    description: 'Approved Local High Street Delivery Couriers',
    icon: Truck,
    colorClass: 'border-teal-500/40 bg-teal-500/10 text-teal-700 dark:text-teal-300',
    dashboardUrl: `${BASE_MAIN_URL}/courier/dashboard`,
  },
  {
    key: 'reporters',
    label: 'Reporters & Police Liaison',
    shortLabel: 'Reporters',
    description: 'Verified Community News Reporters & Police Liaison Officers',
    icon: Newspaper,
    colorClass: 'border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300',
    dashboardUrl: `${BASE_MAIN_URL}/reporter/dashboard`,
  },
  {
    key: 'staff',
    label: 'Platform Staff & Moderators',
    shortLabel: 'Platform Staff',
    description: 'Internal Community Hub Administrators, Support & Staff',
    icon: Shield,
    colorClass: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    dashboardUrl: `${BASE_ADMIN_URL}/admin/dashboard`,
  },
];

type PresetTemplate = {
  id: string;
  label: string;
  icon: React.ElementType;
  theme: PartnerEmailTheme;
  badgeLabel: string;
  subject: string;
  greeting: string;
  body: string;
  ctaLabel: string;
};

const PRESET_TEMPLATES: PresetTemplate[] = [
  {
    id: 'leader_welcome',
    label: '👑 Leader Welcome & 70% Revenue Guide',
    icon: Crown,
    theme: 'royal',
    badgeLabel: '👑 Official Community Leader Welcome',
    subject: 'Welcome {{firstName}} to Your Community Hub Leadership Account ({{community}})!',
    greeting: 'Welcome {{name}} to Your Community Hub Leadership Account!',
    body: `Congratulations on stepping up to lead {{community}} on My Community Hub! You now have access to the full power of Community Hub, your Leader Back-Office, and our local Broadcast, Push Notification & 8:00 AM Daily Briefing systems.\n\n⏳ IMPORTANT 14-DAY REGISTRATION WINDOW:\nYou have 14 days from signup to complete your Leader Registration (Profile & Terms, Community Boundary Map, and Stripe Payout Verification). If registration is not completed within 14 days, your account automatically reverts to a standard Personal Account.\n\n✅ YOUR 4-STEP LAUNCH CHECKLIST:\n1. Back-Office Settings & Boundary Map (/leader/onboarding & /leader/settings): Lock in your town boundary and High Street Centre Pin.\n2. Financials & Stripe Connect (/leader/financials): Link your Stripe payout account so your standard 70% revenue share pays directly to you.\n3. Town "About" & What's On Showcase (/leader/about): Fill in your town description and photos so residents and shops see a thriving hub.\n4. Print Your Town QR Posters (/leader/qr-posters): Every QR code embeds {{community}}'s Hub ID automatically!\n\n💷 YOUR STANDARD 70% REVENUE SHARE (UNCAPPED — NO SUBSCRIPTION LIMIT!):\nLocal business subscriptions keep the platform running and reward your leadership at a standard 70% share:\n• 20 Local Businesses (£20/mo) = £280/month (£3,360/year)\n• 20 Businesses + 20 High Street Storefronts (£30/mo) = £420/month (£5,040/year)\n• 40 Local Businesses (£20/mo) = £560/month (£6,720/year)\n• 40 Businesses + 20 Storefronts = £700/month (£8,400/year)\nThere is zero cap on how many shops, trades, cafés, B&Bs, and Enterprise Partners you sign up!`,
    ctaLabel: 'Complete Your Leader Registration',
  },
  {
    id: 'leader_halfway',
    label: '⏳ 7-Day Leader Setup Reminder',
    icon: Clock,
    theme: 'amber',
    badgeLabel: '⏳ 14-Day Leader Window Reminder',
    subject: 'Reminder for {{firstName}}: Complete Your {{community}} Leader Registration',
    greeting: 'Don’t Lose Your {{community}} Leadership Claim, {{firstName}}!',
    body: `This is a friendly halfway reminder that new Community Leader accounts have a 14-day window to complete Leader Registration (Boundary Map, About Showcase & Stripe Payout Verification on the Financials page).\n\nIf registration is not completed before your 14-day window ends, your account automatically reverts to a standard Personal Account and opens {{community}} for another applicant.\n\nFinishing setup takes just a few minutes and locks in your standard 70% uncapped revenue share (e.g. 20 businesses = £280/mo • 20 businesses + 20 storefronts = £420/mo • 40 businesses + 20 storefronts = £700/mo — with no upper limit!).`,
    ctaLabel: 'Finish My Leader Setup Now',
  },
  {
    id: 'festive',
    label: '🎄 Festive / Seasonal Greeting',
    icon: Gift,
    theme: 'festive',
    badgeLabel: '🎄 Seasonal Greeting from Community Hub HQ',
    subject: 'Merry Christmas & Happy New Year, {{firstName}}! 🎄',
    greeting: 'Merry Christmas, {{firstName}}!',
    body: `Wishing you and everyone around you in {{community}} a warm, joyful Christmas and a prosperous New Year from all of us at My Community Hub!\n\nThank you for everything you do as a valued partner in strengthening local high streets, keeping neighbours informed, and building real civic resilience across our towns and villages.\n\nWe have exciting new features and growth tools arriving in the New Year — check your back-office dashboard anytime for the latest updates.`,
    ctaLabel: 'Open Your Back-Office Dashboard',
  },
  {
    id: 'feature',
    label: '🚀 New Feature Launch',
    icon: Rocket,
    theme: 'emerald',
    badgeLabel: '🚀 New Partner Feature Live',
    subject: 'New tools just landed in your dashboard, {{firstName}}!',
    greeting: 'Exciting New Tools for You, {{firstName}}!',
    body: `We have just rolled out brand-new tools inside your back-office console to help you get even more out of My Community Hub in {{community}}.\n\nLog into your dashboard today to explore the latest upgrades, marketing tools, and local engagement features — built specifically for our verified partners and community teams.`,
    ctaLabel: 'Explore Your Dashboard Now',
  },
  {
    id: 'governance',
    label: '👑 Partner & Revenue Update',
    icon: Crown,
    theme: 'royal',
    badgeLabel: '👑 Partner & Governance Bulletin',
    subject: 'Community Hub Partner Update for {{firstName}}',
    greeting: 'Hello {{firstName}},',
    body: `Thank you for your continued leadership and partnership across {{community}}.\n\nHere is an important update for our partner network regarding local hub growth, community revenue reinvestment, and upcoming opportunities across the platform.`,
    ctaLabel: 'View Partner Console',
  },
  {
    id: 'operational',
    label: '📣 Operational Notice',
    icon: Megaphone,
    theme: 'amber',
    badgeLabel: '📣 Important Partner Notice',
    subject: 'Important Partner Notice for {{firstName}} — My Community Hub',
    greeting: 'Hi {{firstName}},',
    body: `Please take a moment to review this operational update for your Community Hub back-office account.\n\nThis bulletin has also been pinned to your private back-office dashboard for quick reference.`,
    ctaLabel: 'Open Back-Office Console',
  },
  {
    id: 'custom',
    label: '✉️ Custom Blank Message',
    icon: Mail,
    theme: 'slate',
    badgeLabel: 'Community Hub HQ Bulletin',
    subject: 'A message for {{firstName}} from My Community Hub',
    greeting: 'Hello {{firstName}},',
    body: '',
    ctaLabel: 'Open Your Dashboard',
  },
];

const THEME_OPTIONS: { value: PartnerEmailTheme; label: string; swatch: string }[] = [
  { value: 'festive', label: 'Festive Crimson & Pine Gold', swatch: 'bg-gradient-to-r from-red-800 via-red-700 to-emerald-800' },
  { value: 'emerald', label: 'Community Hub Emerald & Sky', swatch: 'bg-gradient-to-r from-emerald-900 via-teal-700 to-sky-600' },
  { value: 'royal', label: 'Royal Indigo Executive', swatch: 'bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-600' },
  { value: 'amber', label: 'Warm Amber Spotlight', swatch: 'bg-gradient-to-r from-amber-900 via-amber-700 to-orange-500' },
  { value: 'slate', label: 'Executive Slate Authority', swatch: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-600' },
];

type GalleryAsset = {
  id: string;
  previewUrl: string;
  emailHttpsUrl: string;
  label: string;
  source: 'Marketing Gallery' | 'Community Photo';
};

type ResolvedPartnerUser = {
  uid: string;
  name: string;
  email: string;
  communityName: string;
  groups: PartnerGroupKey[];
  primaryGroupLabel: string;
  dashboardUrl: string;
  isIncompleteTrialLeader?: boolean;
};

type PartnerDispatchDoc = {
  id: string;
  subject: string;
  greetingTemplate: string;
  badgeLabel: string;
  theme: PartnerEmailTheme;
  messageBody: string;
  heroImageUrl?: string | null;
  heroImagePreview?: string | null;
  galleryImages?: { url: string; previewUrl?: string; caption?: string }[];
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  targetGroups: PartnerGroupKey[];
  targetUserIds: string[];
  pinToDashboard: boolean;
  sendAsEmail: boolean;
  status: 'Live' | 'Paused' | 'Archived';
  expiresAt?: any;
  senderName: string;
  recipientCount: number;
  emailSentCount: number;
  createdAt?: any;
};

async function compressImageToDataUrl(file: File, maxWidth = 1200, maxHeight = 900, quality = 0.82): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve((e.target?.result as string) || '');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve((e.target?.result as string) || '');
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function classifyUserPartnerGroups(u: any, uid: string, businessOwnerUids: Set<string>): PartnerGroupKey[] {
  const groups = new Set<PartnerGroupKey>();
  const role = String(u?.role || '').toLowerCase().trim();
  const accountType = String(u?.accountType || '').toLowerCase().trim();
  const perms = u?.permissions || {};

  // Staff / Admin
  if (
    u?.isStaff === true ||
    u?.isAdmin === true ||
    perms.isStaff === true ||
    perms.isAdmin === true ||
    ['admin', 'owner', 'administrator', 'superadmin', 'support-specialist', 'support'].includes(role) ||
    ['admin', 'owner', 'administrator'].includes(accountType)
  ) {
    groups.add('staff');
  }

  // Leaders & Committee Teams
  const leaderRoleNames = [
    'president',
    'leader',
    'vice-president',
    'moderator',
    'editor',
    'broadcaster',
    'treasurer',
    'secretary',
  ];
  const hasCommunityLeaderRole =
    u?.communityRoles &&
    typeof u.communityRoles === 'object' &&
    Object.values(u.communityRoles).some((r: any) =>
      leaderRoleNames.includes(String(r?.role || '').toLowerCase())
    );

  if (
    leaderRoleNames.includes(role) ||
    ['president', 'leader'].includes(accountType) ||
    hasCommunityLeaderRole ||
    (perms.hasBackOfficeAccess === true && role !== 'personal')
  ) {
    groups.add('leaders');
  }

  // Local Businesses
  if (
    accountType === 'business' ||
    perms.isBusinessOwner === true ||
    perms.isBusinessTeamMember === true ||
    businessOwnerUids.has(uid)
  ) {
    groups.add('businesses');
  }

  // Enterprise Partners
  if (accountType === 'enterprise' || perms.isEnterpriseUser === true) {
    groups.add('enterprises');
  }

  // Regional Network Authorities
  if (accountType === 'regional' || perms.isRegionalNetwork === true) {
    groups.add('regional');
  }

  // National Advertisers
  if (accountType === 'advertiser' || accountType === 'national') {
    groups.add('national');
  }

  // Couriers
  if (accountType === 'courier' || perms.isCourier === true || role === 'courier') {
    groups.add('couriers');
  }

  // Reporters & Police Liaison
  const hasCommunityLiaisonOrReporter =
    u?.communityRoles &&
    typeof u.communityRoles === 'object' &&
    Object.values(u.communityRoles).some((r: any) =>
      ['reporter', 'police-liaison-officer'].includes(String(r?.role || '').toLowerCase())
    );
  if (role === 'reporter' || role === 'police-liaison-officer' || hasCommunityLiaisonOrReporter) {
    groups.add('reporters');
  }

  return Array.from(groups);
}

function parseCustomEmailEntries(rawText: string): { email: string; name?: string }[] {
  if (!rawText.trim()) return [];
  const entries: { email: string; name?: string }[] = [];
  const lines = rawText
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    // Format 1: Name <email@domain.com>
    const angleMatch = line.match(/^([^<]+)<([^>]+@[^>]+)>$/);
    if (angleMatch) {
      entries.push({
        name: angleMatch[1].trim(),
        email: angleMatch[2].trim(),
      });
      continue;
    }
    // Format 2: Name, email@domain.com
    if (line.includes(',')) {
      const parts = line.split(',').map((p) => p.trim()).filter(Boolean);
      if (parts.length === 2 && parts[1].includes('@') && !parts[0].includes('@')) {
        entries.push({ name: parts[0], email: parts[1] });
        continue;
      }
      // Otherwise comma-separated bare emails on one line
      for (const part of parts) {
        if (part.includes('@')) entries.push({ email: part });
      }
      continue;
    }
    // Format 3: bare email@domain.com
    if (line.includes('@')) {
      entries.push({ email: line });
    }
  }
  return entries;
}

function applyPreviewTokens(
  text: string,
  sample: { name?: string; communityName?: string }
): string {
  const cleaned = (sample.name || '').trim();
  const fullName = cleaned && !cleaned.includes('@') ? cleaned : 'Valued Partner';
  const firstName =
    fullName === 'Valued Partner'
      ? 'Valued Partner'
      : fullName.split(/\s+/)[0].replace(/^./, (c) => c.toUpperCase());
  const community = sample.communityName || 'Grantown-on-Spey';

  return (text || '')
    .replace(/\{\{\s*firstName\s*\}\}/gi, firstName)
    .replace(/\{\{\s*first_name\s*\}\}/gi, firstName)
    .replace(/\{\{\s*name\s*\}\}/gi, fullName)
    .replace(/\{\{\s*fullName\s*\}\}/gi, fullName)
    .replace(/\{\{\s*community\s*\}\}/gi, community);
}

export default function PartnerGroupMailerPage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(
    () => (user && db ? doc(db, 'users', user.uid) : null),
    [user, db]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<any>(userProfileRef);

  const canUsePartnerMailer = React.useMemo(() => {
    if (!user) return false;
    const emailLower = user.email?.toLowerCase().trim();
    const isOwner =
      emailLower === 'allan_jamieson@outlook.com' ||
      userProfile?.role?.toLowerCase() === 'owner' ||
      userProfile?.accountType?.toLowerCase() === 'owner';
    return isOwner || userProfile?.permissions?.actionSendPartnerMailer === true;
  }, [user, userProfile]);

  // Audience State
  const [allPartnerUsers, setAllPartnerUsers] = React.useState<ResolvedPartnerUser[]>([]);
  const [allDirectoryUsers, setAllDirectoryUsers] = React.useState<ResolvedPartnerUser[]>([]);
  const [loadingUsers, setLoadingUsers] = React.useState(true);

  const [selectedGroups, setSelectedGroups] = React.useState<PartnerGroupKey[]>(['leaders', 'businesses']);
  const [handPickedUids, setHandPickedUids] = React.useState<string[]>([]);
  const [excludedEmails, setExcludedEmails] = React.useState<string[]>([]);
  const [customEmailsInput, setCustomEmailsInput] = React.useState('');
  const [memberSearch, setMemberSearch] = React.useState('');
  const [isPickerOpen, setIsPickerOpen] = React.useState(false);

  // Content & Template State
  const [activePresetId, setActivePresetId] = React.useState<string>('festive');
  const [theme, setTheme] = React.useState<PartnerEmailTheme>('festive');
  const [badgeLabel, setBadgeLabel] = React.useState(PRESET_TEMPLATES[0].badgeLabel);
  const [subject, setSubject] = React.useState(PRESET_TEMPLATES[0].subject);
  const [greeting, setGreeting] = React.useState(PRESET_TEMPLATES[0].greeting);
  const [messageBody, setMessageBody] = React.useState(PRESET_TEMPLATES[0].body);
  const [ctaLabel, setCtaLabel] = React.useState(PRESET_TEMPLATES[0].ctaLabel);
  const [ctaMode, setCtaMode] = React.useState<'auto_dashboard' | 'custom' | 'none'>('auto_dashboard');
  const [customCtaUrl, setCustomCtaUrl] = React.useState(`${BASE_MAIN_URL}/home`);
  const [senderName, setSenderName] = React.useState('Allan & The Community Hub Team');

  // Images State
  const [galleryAssets, setGalleryAssets] = React.useState<GalleryAsset[]>([]);
  const [gallerySearch, setGallerySearch] = React.useState('');
  const [isGalleryDialogOpen, setIsGalleryDialogOpen] = React.useState(false);
  const [galleryPickTarget, setGalleryPickTarget] = React.useState<'hero' | 'showcase'>('hero');
  const [heroAsset, setHeroAsset] = React.useState<GalleryAsset | null>(null);
  const [showcaseAssets, setShowcaseAssets] = React.useState<(GalleryAsset & { caption?: string })[]>([]);
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Delivery Options State
  const [sendAsEmail, setSendAsEmail] = React.useState(true);
  const [pinToDashboard, setPinToDashboard] = React.useState(true);
  const [expiryDays, setExpiryDays] = React.useState<string>('14');
  const [previewTab, setPreviewTab] = React.useState<'email' | 'dashboard'>('email');
  const [previewRecipientIdx, setPreviewRecipientIdx] = React.useState(0);

  // Submit & History State
  const [isSending, setIsSending] = React.useState(false);
  const [isSendingTest, setIsSendingTest] = React.useState(false);
  const [dispatches, setDispatches] = React.useState<PartnerDispatchDoc[]>([]);

  // Load Partner & Directory Users + Communities + Businesses
  React.useEffect(() => {
    if (!db || !canUsePartnerMailer) return;
    setLoadingUsers(true);

    let usersDocs: any[] = [];
    let communitiesMap = new Map<string, string>();
    let businessOwnerUids = new Set<string>();

    const recompute = () => {
      const partners: ResolvedPartnerUser[] = [];
      const directory: ResolvedPartnerUser[] = [];

      for (const raw of usersDocs) {
        const uid = raw.id;
        const email = typeof raw.email === 'string' ? raw.email.trim() : '';
        const lowerEmail = email.toLowerCase();
        if (
          raw.isDemo === true ||
          raw.isSeeded === true ||
          uid.startsWith('demo_') ||
          lowerEmail.endsWith('@example.com') ||
          lowerEmail.endsWith('@communityhub.demo')
        ) {
          continue;
        }

        const commId = raw.primaryHomeCommunityId || raw.homeCommunityId || raw.communityId || '';
        const commName =
          communitiesMap.get(commId) ||
          raw.primaryHomeCommunityName ||
          raw.homeCommunityName ||
          raw.communityName ||
          'Community Hub';

        const groups = classifyUserPartnerGroups(raw, uid, businessOwnerUids);
        const firstGroupCfg = PARTNER_GROUPS.find((g) => groups.includes(g.key));
        const isIncompleteTrialLeader =
          groups.includes('leaders') &&
          raw.onboardingCompleted !== true &&
          Boolean(raw.leaderTrialExpiresAt);

        const entry: ResolvedPartnerUser = {
          uid,
          name: raw.name || raw.displayName || 'Community Member',
          email,
          communityName: commName,
          groups,
          primaryGroupLabel: firstGroupCfg?.shortLabel || 'Individual Pick',
          dashboardUrl: firstGroupCfg?.dashboardUrl || `${BASE_MAIN_URL}/home`,
          isIncompleteTrialLeader,
        };

        if (email && email.includes('@')) {
          directory.push(entry);
          if (groups.length > 0) {
            partners.push(entry);
          }
        }
      }

      partners.sort((a, b) => a.name.localeCompare(b.name));
      directory.sort((a, b) => a.name.localeCompare(b.name));
      setAllPartnerUsers(partners);
      setAllDirectoryUsers(directory);
      setLoadingUsers(false);
    };

    const unsubComms = onSnapshot(collection(db, 'communities'), (snap) => {
      const m = new Map<string, string>();
      snap.forEach((d) => {
        const name = d.data()?.name;
        if (name) m.set(d.id, name);
      });
      communitiesMap = m;
      recompute();
    });

    const unsubBiz = onSnapshot(collection(db, 'businesses'), (snap) => {
      const owners = new Set<string>();
      snap.forEach((d) => {
        const ownerId = d.data()?.ownerId;
        if (ownerId) owners.add(ownerId);
      });
      businessOwnerUids = owners;
      recompute();
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      usersDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      recompute();
    });

    return () => {
      unsubComms();
      unsubBiz();
      unsubUsers();
    };
  }, [db, canUsePartnerMailer]);

  // Load Database Image Gallery (platform_marketing_gallery + community hero photos)
  React.useEffect(() => {
    if (!db || !canUsePartnerMailer) return;

    let marketingItems: GalleryAsset[] = [];
    let communityItems: GalleryAsset[] = [];

    const mergeAssets = () => {
      const seen = new Set<string>();
      const combined: GalleryAsset[] = [];
      for (const item of [...marketingItems, ...communityItems]) {
        if (!item.previewUrl || seen.has(item.id)) continue;
        seen.add(item.id);
        combined.push(item);
      }
      setGalleryAssets(combined);
    };

    const unsubGallery = onSnapshot(
      query(collection(db, 'platform_marketing_gallery'), orderBy('createdAt', 'desc')),
      (snap) => {
        marketingItems = snap.docs
          .map((d) => {
            const data = d.data();
            const rawUrl: string = data?.url || '';
            if (!rawUrl) return null;
            const emailHttpsUrl = rawUrl.startsWith('data:image/')
              ? `${BASE_MAIN_URL}/api/gallery-image/${d.id}.jpg`
              : rawUrl;
            const label =
              data?.description && data.description !== 'Auto-indexed from Storage'
                ? data.description
                : (data?.path || '').split('/').pop() || 'Marketing Asset';
            return {
              id: `mg_${d.id}`,
              previewUrl: rawUrl,
              emailHttpsUrl,
              label,
              source: 'Marketing Gallery' as const,
            };
          })
          .filter(Boolean) as GalleryAsset[];
        mergeAssets();
      }
    );

    const unsubProfiles = onSnapshot(collection(db, 'community_profiles'), (snap) => {
      const items: GalleryAsset[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const hero = data?.heroImage || data?.bannerImage || data?.image;
        if (typeof hero === 'string' && hero.startsWith('https://')) {
          items.push({
            id: `cp_${d.id}`,
            previewUrl: hero,
            emailHttpsUrl: hero,
            label: data?.name || data?.title || 'Community Showcase Photo',
            source: 'Community Photo',
          });
        }
      });
      communityItems = items;
      mergeAssets();
    });

    return () => {
      unsubGallery();
      unsubProfiles();
    };
  }, [db, canUsePartnerMailer]);

  // Load Past Partner Dispatches
  React.useEffect(() => {
    if (!db || !canUsePartnerMailer) return;
    const q = query(collection(db, 'partner_dispatches'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setDispatches(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as PartnerDispatchDoc))
        );
      },
      (err) => console.warn('partner_dispatches listener notice:', err)
    );
    return () => unsub();
  }, [db, canUsePartnerMailer]);

  // Accept 1-Click Media / YouTube / Audio Prefill from YouTube & Media Hub or Audio Hub
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = sessionStorage.getItem('partnerMailerMediaPrefill');
    if (!raw) return;
    sessionStorage.removeItem('partnerMailerMediaPrefill');
    try {
      const parsed = JSON.parse(raw);
      setActivePresetId('custom');
      setTheme('modern');
      if (parsed.badgeLabel) setBadgeLabel(String(parsed.badgeLabel));
      if (parsed.subject) setSubject(String(parsed.subject));
      if (parsed.body) setMessageBody(String(parsed.body));
      if (parsed.ctaLabel) setCtaLabel(String(parsed.ctaLabel));
      if (parsed.ctaUrl) {
        setCtaMode('custom');
        setCustomCtaUrl(String(parsed.ctaUrl));
      }
      if (Array.isArray(parsed.groups) && parsed.groups.length > 0) {
        setSelectedGroups(parsed.groups as PartnerGroupKey[]);
      }
      if (parsed.heroImageUrl && String(parsed.heroImageUrl).startsWith('http')) {
        setHeroAsset({
          id: `media-prefill-${Date.now()}`,
          url: String(parsed.heroImageUrl),
          label: String(parsed.subject || 'Featured Media Preview'),
          source: 'YouTube & Media Hub',
        });
      }
      toast({
        title: 'Media Loaded into Partner Mailer!',
        description: 'Review recipients and message below, then send or test.',
      });
    } catch (err) {
      console.warn('Could not parse partnerMailerMediaPrefill:', err);
    }
  }, [toast]);

  // Group counts
  const groupCounts = React.useMemo(() => {
    const counts: Record<PartnerGroupKey, number> = {
      leaders: 0,
      businesses: 0,
      enterprises: 0,
      regional: 0,
      national: 0,
      couriers: 0,
      reporters: 0,
      staff: 0,
    };
    for (const u of allPartnerUsers) {
      for (const g of u.groups) {
        counts[g] = (counts[g] || 0) + 1;
      }
    }
    return counts;
  }, [allPartnerUsers]);

  const incompleteTrialLeaders = React.useMemo(
    () => allPartnerUsers.filter((u) => u.isIncompleteTrialLeader),
    [allPartnerUsers]
  );

  // Final deduplicated recipients list
  const resolvedRecipients = React.useMemo(() => {
    const byEmail = new Map<
      string,
      PersonalizedPartnerRecipient & { uid?: string; sourceLabel: string }
    >();
    const excludedSet = new Set(excludedEmails.map((e) => e.toLowerCase()));

    // 1. From selected partner groups
    for (const u of allPartnerUsers) {
      const matchedGroups = u.groups.filter((g) => selectedGroups.includes(g));
      if (matchedGroups.length === 0) continue;
      const lower = u.email.toLowerCase();
      if (excludedSet.has(lower)) continue;
      const cfg = PARTNER_GROUPS.find((g) => g.key === matchedGroups[0]);
      byEmail.set(lower, {
        uid: u.uid,
        email: u.email,
        name: u.name,
        communityName: u.communityName,
        groupLabel: cfg?.shortLabel || u.primaryGroupLabel,
        dashboardUrl: cfg?.dashboardUrl || u.dashboardUrl,
        sourceLabel: matchedGroups
          .map((gk) => PARTNER_GROUPS.find((x) => x.key === gk)?.shortLabel)
          .filter(Boolean)
          .join(', '),
      });
    }

    // 2. From hand-picked individual users
    for (const uid of handPickedUids) {
      const u = allDirectoryUsers.find((x) => x.uid === uid);
      if (!u) continue;
      const lower = u.email.toLowerCase();
      if (excludedSet.has(lower)) continue;
      if (!byEmail.has(lower)) {
        byEmail.set(lower, {
          uid: u.uid,
          email: u.email,
          name: u.name,
          communityName: u.communityName,
          groupLabel: u.primaryGroupLabel,
          dashboardUrl: u.dashboardUrl,
          sourceLabel: 'Hand-Picked',
        });
      }
    }

    // 3. From custom pasted email addresses
    const customParsed = parseCustomEmailEntries(customEmailsInput);
    for (const c of customParsed) {
      const lower = c.email.trim().toLowerCase();
      if (!lower.includes('@') || excludedSet.has(lower)) continue;
      if (!byEmail.has(lower)) {
        byEmail.set(lower, {
          email: c.email.trim(),
          name: c.name,
          communityName: 'your community',
          groupLabel: 'Direct Contact',
          dashboardUrl: `${BASE_MAIN_URL}/home`,
          sourceLabel: 'Custom Email',
        });
      }
    }

    return Array.from(byEmail.values());
  }, [allPartnerUsers, allDirectoryUsers, selectedGroups, handPickedUids, customEmailsInput, excludedEmails]);

  const applyPreset = (preset: PresetTemplate) => {
    setActivePresetId(preset.id);
    setTheme(preset.theme);
    setBadgeLabel(preset.badgeLabel);
    setSubject(preset.subject);
    setGreeting(preset.greeting);
    setMessageBody(preset.body);
    setCtaLabel(preset.ctaLabel);
  };

  const toggleGroup = (key: PartnerGroupKey) => {
    setSelectedGroups((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleUploadFromPc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !db || !user) return;
    setIsUploadingImage(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      if (!compressedDataUrl) throw new Error('Could not process selected image.');

      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      const newDocRef = await addDoc(collection(db, 'platform_marketing_gallery'), {
        url: compressedDataUrl,
        path: `partner-mailer/${Date.now()}-${file.name}`,
        description: cleanTitle,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });

      const uploadedAsset: GalleryAsset = {
        id: `mg_${newDocRef.id}`,
        previewUrl: compressedDataUrl,
        emailHttpsUrl: `${BASE_MAIN_URL}/api/gallery-image/${newDocRef.id}.jpg`,
        label: cleanTitle,
        source: 'Marketing Gallery',
      };

      if (galleryPickTarget === 'hero' || !heroAsset) {
        setHeroAsset(uploadedAsset);
      } else if (showcaseAssets.length < 4) {
        setShowcaseAssets((prev) => [...prev, { ...uploadedAsset, caption: '' }]);
      }

      toast({
        title: 'Image Uploaded & Ready for Email',
        description: 'Saved to your Marketing Gallery with a public HTTPS email link.',
      });
    } catch (err: any) {
      toast({
        title: 'Upload Failed',
        description: err.message || 'Could not upload image.',
        variant: 'destructive',
      });
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getBrevoConfigFromClient = async () => {
    if (!db) return undefined;
    try {
      const snap = await getDoc(doc(db, 'platform_settings', 'brevo'));
      if (snap.exists()) {
        const d = snap.data();
        return {
          apiKey: d.apiKey,
          senderEmail: d.senderEmail,
          senderName: senderName || d.senderName || 'Community Hub',
        };
      }
    } catch (err) {
      console.warn('Client read of platform_settings/brevo notice:', err);
    }
    return undefined;
  };

  const handleSendTestToSelf = async () => {
    if (!canUsePartnerMailer) return;
    const adminEmail = user?.email || userProfile?.email;
    if (!adminEmail) {
      toast({ title: 'Missing Admin Email', description: 'Could not detect your account email.', variant: 'destructive' });
      return;
    }
    if (!subject.trim() || !messageBody.trim()) {
      toast({ title: 'Subject & Message Required', description: 'Please write a subject and message before testing.', variant: 'destructive' });
      return;
    }

    setIsSendingTest(true);
    try {
      const brevoConfigOverride = await getBrevoConfigFromClient();
      const resolvedCtaUrl =
        ctaMode === 'none' ? null : ctaMode === 'auto_dashboard' ? 'AUTO_DASHBOARD' : customCtaUrl;

      const res = await sendPersonalizedPartnerEmailsAction({
        recipients: [
          {
            email: adminEmail,
            name: userProfile?.name || 'Allan Jamieson',
            communityName: userProfile?.primaryHomeCommunityName || userProfile?.homeCommunityName || 'Grantown-on-Spey',
            groupLabel: 'Test Preview',
            dashboardUrl: `${BASE_MAIN_URL}/leader/dashboard`,
          },
        ],
        subjectTemplate: `[TEST PREVIEW] ${subject}`,
        greetingTemplate: greeting,
        badgeLabel,
        theme,
        messageBody,
        heroImageUrl: heroAsset?.emailHttpsUrl || null,
        galleryImages: showcaseAssets.map((s) => ({ url: s.emailHttpsUrl, caption: s.caption })),
        ctaLabel: ctaMode === 'none' ? null : ctaLabel,
        ctaUrl: resolvedCtaUrl,
        senderDisplayName: senderName,
        brevoConfigOverride,
      });

      if (!res.success) throw new Error(res.error);

      toast({
        title: 'Test Email Sent!',
        description: `Sent a personalised preview straight to ${adminEmail}.`,
      });
    } catch (err: any) {
      toast({
        title: 'Test Email Failed',
        description: err.message || 'Failed to send test email.',
        variant: 'destructive',
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleDeployDispatch = async () => {
    if (!user || !db || !canUsePartnerMailer) return;
    if (!subject.trim() || !messageBody.trim()) {
      toast({
        title: 'Subject & Message Required',
        description: 'Please fill in both the Subject and Message body.',
        variant: 'destructive',
      });
      return;
    }
    if (!sendAsEmail && !pinToDashboard) {
      toast({
        title: 'Choose a Delivery Channel',
        description: 'Enable Email delivery, Back-Office Dashboard Bulletin, or both.',
        variant: 'destructive',
      });
      return;
    }
    if (sendAsEmail && resolvedRecipients.length === 0) {
      toast({
        title: 'No Recipients Selected',
        description: 'Tick at least one Partner/Staff group, pick individuals, or paste email addresses.',
        variant: 'destructive',
      });
      return;
    }
    if (pinToDashboard && selectedGroups.length === 0 && handPickedUids.length === 0) {
      toast({
        title: 'Select Target Dashboard Group(s)',
        description: 'Tick at least one Partner/Staff group or specific account to pin to their dashboard.',
        variant: 'destructive',
      });
      return;
    }

    setIsSending(true);
    try {
      const resolvedCtaUrl =
        ctaMode === 'none' ? null : ctaMode === 'auto_dashboard' ? 'AUTO_DASHBOARD' : customCtaUrl;

      let emailSentCount = 0;
      let emailError: string | null = null;

      if (sendAsEmail && resolvedRecipients.length > 0) {
        const brevoConfigOverride = await getBrevoConfigFromClient();
        const emailRes = await sendPersonalizedPartnerEmailsAction({
          recipients: resolvedRecipients,
          subjectTemplate: subject,
          greetingTemplate: greeting,
          badgeLabel,
          theme,
          messageBody,
          heroImageUrl: heroAsset?.emailHttpsUrl || null,
          galleryImages: showcaseAssets.map((s) => ({ url: s.emailHttpsUrl, caption: s.caption })),
          ctaLabel: ctaMode === 'none' ? null : ctaLabel,
          ctaUrl: resolvedCtaUrl,
          senderDisplayName: senderName,
          brevoConfigOverride,
        });

        if (emailRes.success) {
          emailSentCount = emailRes.sentCount ?? resolvedRecipients.length;
          setDoc(
            doc(db, 'platform_settings', 'brevo'),
            { lastSentAt: serverTimestamp() },
            { merge: true }
          ).catch(() => {});
        } else {
          emailError = emailRes.error || 'Brevo returned an error.';
        }
      }

      const daysNum = Number(expiryDays);
      const expiresAt =
        daysNum > 0
          ? Timestamp.fromDate(new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000))
          : null;

      const dispatchRef = await addDoc(collection(db, 'partner_dispatches'), {
        subject,
        greetingTemplate: greeting,
        badgeLabel,
        theme,
        messageBody,
        heroImageUrl: heroAsset?.emailHttpsUrl || null,
        heroImagePreview: heroAsset?.previewUrl || null,
        galleryImages: showcaseAssets.map((s) => ({
          url: s.emailHttpsUrl,
          previewUrl: s.previewUrl,
          caption: s.caption || '',
        })),
        ctaLabel: ctaMode === 'none' ? null : ctaLabel,
        ctaUrl: resolvedCtaUrl,
        targetGroups: selectedGroups,
        targetUserIds: Array.from(
          new Set([
            ...handPickedUids,
            ...(resolvedRecipients.map((r) => r.uid).filter(Boolean) as string[]),
          ])
        ),
        pinToDashboard,
        sendAsEmail,
        status: 'Live',
        expiresAt,
        senderName,
        sentByUid: user.uid,
        recipientCount: resolvedRecipients.length,
        emailSentCount,
        createdAt: serverTimestamp(),
      });

      // Log in audit_log
      addDoc(collection(db, 'audit_log'), {
        adminId: user.uid,
        adminName: senderName,
        action: 'partner_group_mailer_dispatched',
        category: 'Partner & Team Communications',
        details: `Sent Partner & Group Dispatch "${subject}" to ${emailSentCount} email(s) across [${selectedGroups.join(', ') || 'Direct List'}] (Pinned to Back-Office Dashboards: ${pinToDashboard ? 'Yes' : 'No'}).`,
        timestamp: serverTimestamp(),
        targetObject: {
          id: dispatchRef.id,
          name: subject,
          type: 'Partner Dispatch',
        },
      }).catch(() => {});

      if (emailError) {
        toast({
          title: 'Bulletin Saved — Email Warning',
          description: `Saved to back-office dashboards, but Brevo reported: ${emailError}`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Partner Dispatch Deployed!',
          description: `${
            sendAsEmail ? `Sent ${emailSentCount} personalised 1-to-1 email(s)` : 'Bulletin saved'
          }${pinToDashboard ? ' & pinned to targeted Back-Office Dashboards.' : '.'}`,
        });
      }
    } catch (err: any) {
      toast({
        title: 'Dispatch Error',
        description: err.message || 'Could not deploy partner dispatch.',
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleUpdateDispatchStatus = async (
    id: string,
    updates: Partial<Pick<PartnerDispatchDoc, 'status' | 'pinToDashboard'>>
  ) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'partner_dispatches', id), updates as any);
      toast({ title: 'Updated', description: 'Partner bulletin status updated.' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteDispatch = async (id: string) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'partner_dispatches', id));
      toast({ title: 'Removed', description: 'Partner dispatch deleted.' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const sampleRecipient = resolvedRecipients[previewRecipientIdx] ||
    resolvedRecipients[0] || {
      name: userProfile?.name || 'Ewan MacGregor',
      email: 'partner@my-community-hub.co.uk',
      communityName: 'Grantown-on-Spey',
      groupLabel: 'Community Leader',
    };

  const previewSubject = applyPreviewTokens(subject, sampleRecipient);
  const previewGreeting = applyPreviewTokens(greeting, sampleRecipient);
  const previewBody = applyPreviewTokens(messageBody, sampleRecipient);

  const filteredGallery = React.useMemo(() => {
    if (!gallerySearch.trim()) return galleryAssets;
    const q = gallerySearch.toLowerCase();
    return galleryAssets.filter(
      (a) => a.label.toLowerCase().includes(q) || a.source.toLowerCase().includes(q)
    );
  }, [galleryAssets, gallerySearch]);

  const filteredDirectory = React.useMemo(() => {
    if (!memberSearch.trim()) return allPartnerUsers.slice(0, 80);
    const q = memberSearch.toLowerCase();
    return allDirectoryUsers
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.communityName.toLowerCase().includes(q) ||
          u.primaryGroupLabel.toLowerCase().includes(q)
      )
      .slice(0, 80);
  }, [allPartnerUsers, allDirectoryUsers, memberSearch]);

  const themeBannerClasses: Record<PartnerEmailTheme, string> = {
    festive: 'bg-gradient-to-r from-red-900 via-red-800 to-emerald-900 text-white border-red-400/40',
    emerald: 'bg-gradient-to-r from-emerald-900 via-teal-800 to-sky-800 text-white border-teal-400/40',
    royal: 'bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-800 text-white border-indigo-400/40',
    amber: 'bg-gradient-to-r from-amber-900 via-amber-700 to-orange-700 text-white border-amber-400/40',
    slate: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 text-white border-slate-400/40',
  };

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!canUsePartnerMailer) {
    return (
      <div className="max-w-xl mx-auto py-16">
        <Card className="border-2 border-amber-500/40 shadow-lg">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <Lock className="h-6 w-6" />
            </div>
            <Badge className="mx-auto bg-amber-600 text-white text-[10px] uppercase font-black">
              Restricted Metered Service
            </Badge>
            <CardTitle className="text-xl font-black">
              Partner &amp; Group Mailer Access Restricted
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              Because Brevo email dispatches incur metered per-email costs, access to the Partner &amp; Group Mailer is restricted to the Platform Owner and explicitly authorised staff members.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center pb-6">
            <Button asChild variant="outline" className="font-bold text-xs gap-1.5">
              <Link href="/admin/dashboard">
                <ArrowLeft className="h-4 w-4" />
                Return to Admin Dashboard
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Studio Hero Header */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-teal-900 to-indigo-950 text-white p-6 sm:p-8 border border-teal-500/30 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-amber-400 text-slate-950 hover:bg-amber-400 font-black text-xs px-3 py-0.5">
                <Sparkles className="h-3.5 w-3.5 mr-1" />
                Partner &amp; Team Direct Mailer
              </Badge>
              <Badge variant="outline" className="border-teal-300/40 text-teal-100 text-xs">
                1-to-1 Personalised Name Merge
              </Badge>
              <Badge variant="outline" className="border-emerald-300/40 text-emerald-200 text-xs">
                Hidden from General Residents
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight font-headline">
              Partner &amp; Group Email Studio + Back-Office HQ Bulletin
            </h1>
            <p className="text-sm sm:text-base text-teal-100/90 leading-relaxed">
              Send individually personalised HTML emails (with each person&apos;s own name &amp; selected gallery images) and pin private HQ bulletins straight onto Leader, Business, Enterprise, Regional, Advertiser, Courier, and Staff dashboards — keeping general residents strictly on in-app notifications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={handleSendTestToSelf}
              disabled={isSendingTest || isSending}
              className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-bold text-xs"
            >
              {isSendingTest ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              ) : (
                <Mail className="h-4 w-4 mr-1.5" />
              )}
              Send Test Email to Myself
            </Button>
          </div>
        </div>
      </div>

      {/* Step 1: One-Click Occasion / Template Presets */}
      <Card className="border-primary/20 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            1. Choose a Ready-Made Template or Seasonal Preset
          </CardTitle>
          <CardDescription className="text-xs">
            Click any preset to prefill a polished layout — you can customise every word, colour theme, and image below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {PRESET_TEMPLATES.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    'text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2',
                    active
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-xs'
                      : 'border-border hover:border-primary/40 hover:bg-muted/40'
                  )}
                >
                  <span className="font-bold text-xs sm:text-sm leading-snug">{preset.label}</span>
                  <span className="text-[11px] text-muted-foreground line-clamp-1">
                    {preset.greeting}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Main Two-Column Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Audience + Message + Images + Delivery */}
        <div className="xl:col-span-7 space-y-6">
          {/* Step 2: Target Partner & Staff Groups + Specific Emails */}
          <Card className="border-teal-500/30 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-600" />
                    2. Select Target Partner Groups &amp; Specific Addresses
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    General resident accounts are automatically excluded from group selection.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs font-bold border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20"
                    onClick={() => {
                      setSelectedGroups([]);
                      setHandPickedUids(incompleteTrialLeaders.map((u) => u.uid));
                      const reminderPreset = PRESET_TEMPLATES.find((p) => p.id === 'leader_halfway');
                      if (reminderPreset) applyPreset(reminderPreset);
                    }}
                  >
                    <Clock className="h-3.5 w-3.5 mr-1" />
                    Incomplete 14-Day Trial Leaders ({incompleteTrialLeaders.length})
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs font-semibold"
                    onClick={() => setSelectedGroups(PARTNER_GROUPS.map((g) => g.key))}
                  >
                    Select All Partner Groups
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      setSelectedGroups([]);
                      setHandPickedUids([]);
                    }}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PARTNER_GROUPS.map((group) => {
                  const checked = selectedGroups.includes(group.key);
                  const count = groupCounts[group.key] || 0;
                  const Icon = group.icon;
                  return (
                    <div
                      key={group.key}
                      onClick={() => toggleGroup(group.key)}
                      className={cn(
                        'cursor-pointer rounded-xl border p-3 transition-all flex items-start gap-3',
                        checked
                          ? `${group.colorClass} ring-1 ring-current shadow-xs`
                          : 'border-border bg-card hover:bg-muted/40'
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleGroup(group.key)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs flex items-center gap-1.5 truncate">
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            {group.label}
                          </span>
                          <Badge variant="secondary" className="text-[10px] font-bold shrink-0">
                            {loadingUsers ? '...' : count}
                          </Badge>
                        </div>
                        <p className="text-[11px] opacity-80 mt-0.5 line-clamp-1">
                          {group.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Separator />

              {/* Hand-pick individuals OR paste external emails */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold flex items-center justify-between">
                    <span>Hand-Pick Specific Accounts</span>
                    {handPickedUids.length > 0 && (
                      <Badge variant="outline" className="text-[10px]">
                        {handPickedUids.length} picked
                      </Badge>
                    )}
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start text-xs font-semibold h-10"
                    onClick={() => setIsPickerOpen(true)}
                  >
                    <UserPlus className="h-4 w-4 mr-2 text-primary" />
                    Search &amp; Tick Specific Members ({handPickedUids.length} selected)
                  </Button>
                  <p className="text-[11px] text-muted-foreground">
                    Ideal when sending a targeted note to just 1–5 specific leaders, businesses, or team members.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="custom-emails" className="text-xs font-bold">
                    Additional / External Email Addresses
                  </Label>
                  <Textarea
                    id="custom-emails"
                    rows={3}
                    value={customEmailsInput}
                    onChange={(e) => setCustomEmailsInput(e.target.value)}
                    placeholder={`Jane Smith <jane@council.gov.uk>\newan@highlandshop.co.uk`}
                    className="text-xs font-mono"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Use <code>Name &lt;email&gt;</code> or <code>Name, email</code> to include their personalised name!
                  </p>
                </div>
              </div>

              {/* Resolved Recipient Summary Bar */}
              <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-600" />
                    <span className="text-xs font-bold">
                      Resolved Unique Recipients:{' '}
                      <strong className="text-teal-700 dark:text-teal-300 text-sm">
                        {resolvedRecipients.length}
                      </strong>
                    </span>
                  </div>
                  {excludedEmails.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[11px] px-2"
                      onClick={() => setExcludedEmails([])}
                    >
                      Restore {excludedEmails.length} excluded
                    </Button>
                  )}
                </div>

                {resolvedRecipients.length > 0 && (
                  <ScrollArea className="max-h-28">
                    <div className="flex flex-wrap gap-1.5 pr-2">
                      {resolvedRecipients.map((r, idx) => (
                        <Badge
                          key={r.email}
                          variant="outline"
                          onClick={() => setPreviewRecipientIdx(idx)}
                          className={cn(
                            'text-[11px] py-0.5 pl-2 pr-1 gap-1 cursor-pointer bg-background',
                            previewRecipientIdx === idx && 'border-primary ring-1 ring-primary/40'
                          )}
                          title={`${r.email} (${r.sourceLabel}) — click to preview as this person`}
                        >
                          <span className="font-semibold truncate max-w-[135px]">
                            {r.name || r.email}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            ({r.groupLabel})
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExcludedEmails((prev) => [...prev, r.email]);
                            }}
                            className="ml-0.5 rounded-full hover:bg-destructive/15 p-0.5"
                            title="Exclude from this send"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Compose Personalised Message & Visual Theme */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    3. Personalised Message, Name Merge &amp; Colour Theme
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Use <code>{'{{firstName}}'}</code>, <code>{'{{name}}'}</code>, or <code>{'{{community}}'}</code> anywhere — every recipient gets their own name automatically.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-primary" />
                    Colour Theme
                  </Label>
                  <Select value={theme} onValueChange={(v) => setTheme(v as PartnerEmailTheme)}>
                    <SelectTrigger className="h-10 text-xs font-semibold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {THEME_OPTIONS.map((t) => (
                        <SelectItem key={t.value} value={t.value} className="text-xs">
                          <div className="flex items-center gap-2">
                            <span className={cn('h-3.5 w-6 rounded-sm inline-block', t.swatch)} />
                            <span>{t.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Top Badge Ribbon Text</Label>
                  <Input
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder="🎄 Seasonal Greeting from Community Hub HQ"
                    className="h-10 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Email Subject Line *</Label>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px] font-mono"
                      onClick={() => setSubject((s) => `${s} {{firstName}}`.trim())}
                    >
                      + {'{{firstName}}'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px] font-mono"
                      onClick={() => setSubject((s) => `${s} {{community}}`.trim())}
                    >
                      + {'{{community}}'}
                    </Button>
                  </div>
                </div>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Merry Christmas & Happy New Year, {{firstName}}! 🎄"
                  className="font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Personalised Greeting Headline *</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] font-mono"
                    onClick={() => setGreeting((g) => `${g} {{firstName}}`.trim())}
                  >
                    + {'{{firstName}}'}
                  </Button>
                </div>
                <Input
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                  placeholder="Merry Christmas, {{firstName}}!"
                  className="text-base font-extrabold"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <Label className="text-xs font-bold">Message Body *</Label>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-[11px] font-mono"
                      onClick={() => setMessageBody((b) => `${b}{{firstName}}`)}
                    >
                      + {'{{firstName}}'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-[11px] font-mono"
                      onClick={() => setMessageBody((b) => `${b}{{name}}`)}
                    >
                      + {'{{name}}'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-[11px] font-mono"
                      onClick={() => setMessageBody((b) => `${b}{{community}}`)}
                    >
                      + {'{{community}}'}
                    </Button>
                  </div>
                </div>
                <Textarea
                  rows={7}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Write your seasonal greeting or partner update..."
                  className="text-sm leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Call-to-Action Button</Label>
                  <Select
                    value={ctaMode}
                    onValueChange={(v) => setCtaMode(v as 'auto_dashboard' | 'custom' | 'none')}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto_dashboard" className="text-xs">
                        Smart Link to Recipient&apos;s Own Dashboard
                      </SelectItem>
                      <SelectItem value="custom" className="text-xs">
                        Custom URL Link
                      </SelectItem>
                      <SelectItem value="none" className="text-xs">
                        No Button
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {ctaMode !== 'none' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Button Label</Label>
                    <Input
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="Open Your Dashboard"
                      className="h-9 text-xs"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Sign-Off / Sender Name</Label>
                  <Input
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Allan & The Community Hub Team"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {ctaMode === 'custom' && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Custom Button Destination URL</Label>
                  <Input
                    value={customCtaUrl}
                    onChange={(e) => setCustomCtaUrl(e.target.value)}
                    placeholder="https://www.my-community-hub.co.uk/..."
                    className="h-9 text-xs font-mono"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 4: Images from Database Gallery or PC Upload */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-primary" />
                    4. Attach Hero Banner &amp; Showcase Images (Email + Dashboard)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Pick from your Database Image Gallery or upload a fresh graphic from your PC.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadFromPc}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingImage}
                    onClick={() => {
                      setGalleryPickTarget(heroAsset ? 'showcase' : 'hero');
                      fileInputRef.current?.click();
                    }}
                    className="text-xs font-semibold h-8"
                  >
                    {isUploadingImage ? (
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Upload Image from PC
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Hero Banner Slot */}
              <div className="rounded-xl border p-3.5 bg-muted/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Hero Banner Image (Top of Email &amp; Bulletin)</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-7 text-xs font-semibold"
                      onClick={() => {
                        setGalleryPickTarget('hero');
                        setIsGalleryDialogOpen(true);
                      }}
                    >
                      <ImageIcon className="h-3.5 w-3.5 mr-1.5" />
                      {heroAsset ? 'Change Hero Image' : 'Pick Hero from Gallery'}
                    </Button>
                    {heroAsset && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-destructive"
                        onClick={() => setHeroAsset(null)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
                {heroAsset ? (
                  <div className="relative rounded-lg overflow-hidden border h-40 bg-black/5">
                    <img
                      src={heroAsset.previewUrl}
                      alt={heroAsset.label}
                      className="w-full h-full object-cover"
                    />
                    <Badge className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px]">
                      {heroAsset.label}
                    </Badge>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    No hero banner selected (optional).
                  </p>
                )}
              </div>

              {/* Additional Showcase Images (up to 4) */}
              <div className="rounded-xl border p-3.5 bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">
                    Additional Images Inside Message ({showcaseAssets.length}/4)
                  </Label>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={showcaseAssets.length >= 4}
                    className="h-7 text-xs font-semibold"
                    onClick={() => {
                      setGalleryPickTarget('showcase');
                      setIsGalleryDialogOpen(true);
                    }}
                  >
                    <ImageIcon className="h-3.5 w-3.5 mr-1.5" />
                    Add Gallery Image
                  </Button>
                </div>

                {showcaseAssets.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {showcaseAssets.map((img, idx) => (
                      <div key={`${img.id}-${idx}`} className="rounded-lg border bg-card p-2 space-y-2">
                        <div className="relative h-28 rounded overflow-hidden">
                          <img
                            src={img.previewUrl}
                            alt={img.label}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowcaseAssets((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-red-600 text-white rounded-full p-1"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <Input
                          value={img.caption || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setShowcaseAssets((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, caption: val } : item))
                            );
                          }}
                          placeholder="Optional image caption..."
                          className="h-7 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    Add up to 4 showcase photos or graphics inside the email body &amp; bulletin card.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 5: Delivery Channels & Deploy Button */}
          <Card className="border-primary/30 shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Send className="h-4 w-4 text-primary" />
                5. Delivery Channels &amp; Launch
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={cn(
                    'rounded-xl border p-3.5 flex items-center justify-between gap-3',
                    sendAsEmail ? 'border-emerald-500/50 bg-emerald-500/10' : 'bg-muted/20'
                  )}
                >
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold flex items-center gap-1.5">
                      <Mail className="h-4 w-4 text-emerald-600" />
                      Send 1-to-1 Personalised Emails
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Each recipient gets their own name &amp; private 1-to-1 Brevo email.
                    </p>
                  </div>
                  <Switch checked={sendAsEmail} onCheckedChange={setSendAsEmail} />
                </div>

                <div
                  className={cn(
                    'rounded-xl border p-3.5 flex items-center justify-between gap-3',
                    pinToDashboard ? 'border-indigo-500/50 bg-indigo-500/10' : 'bg-muted/20'
                  )}
                >
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold flex items-center gap-1.5">
                      <LayoutDashboard className="h-4 w-4 text-indigo-600" />
                      Pin to Back-Office Dashboards
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Shows in the private HQ Bulletin Box (invisible to general public).
                    </p>
                  </div>
                  <Switch checked={pinToDashboard} onCheckedChange={setPinToDashboard} />
                </div>
              </div>

              {pinToDashboard && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>Auto-Clear from Back-Office Dashboards After:</span>
                  </div>
                  <Select value={expiryDays} onValueChange={setExpiryDays}>
                    <SelectTrigger className="w-44 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7" className="text-xs">7 Days</SelectItem>
                      <SelectItem value="14" className="text-xs">14 Days (Recommended)</SelectItem>
                      <SelectItem value="30" className="text-xs">30 Days</SelectItem>
                      <SelectItem value="0" className="text-xs">Stay Until Manually Unpinned</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
            <CardFooter className="bg-muted/30 border-t p-5 flex flex-col sm:flex-row gap-3">
              <Button
                type="button"
                onClick={handleDeployDispatch}
                disabled={isSending}
                className="w-full h-12 text-sm font-black uppercase tracking-wide shadow-md gap-2"
              >
                {isSending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
                {isSending
                  ? 'Deploying Personalised Dispatch...'
                  : `Send to ${sendAsEmail ? `${resolvedRecipients.length} Recipient(s)` : 'Selected Dashboards'}${
                      sendAsEmail && pinToDashboard ? ' + Pin to Dashboards' : ''
                    }`}
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* RIGHT COLUMN (5 cols): Sticky Live Split Preview (Email vs Back-Office Dashboard Box) */}
        <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-4">
          <Card className="border-primary/25 shadow-lg overflow-hidden">
            <CardHeader className="bg-muted/40 border-b pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  Live Personalised Preview
                </CardTitle>
                <div className="inline-flex rounded-lg border bg-background p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('email')}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-xs font-bold transition-colors',
                      previewTab === 'email'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Email Inbox
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('dashboard')}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-xs font-bold transition-colors',
                      previewTab === 'dashboard'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Dashboard Box
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Previewing personalised tokens for:{' '}
                <strong className="text-foreground">{sampleRecipient.name || sampleRecipient.email}</strong>
              </p>
            </CardHeader>

            <CardContent className="p-4 bg-slate-100 dark:bg-slate-950/70">
              {previewTab === 'email' ? (
                <div className="rounded-2xl bg-white text-slate-900 border shadow-md overflow-hidden">
                  {/* Mock Inbox Subject Bar */}
                  <div className="px-4 py-2.5 bg-slate-50 border-b text-xs space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>From: <strong>{senderName}</strong></span>
                      <Badge className="bg-emerald-600 text-white text-[9px] h-4">1-to-1 Private</Badge>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      To: <strong>{sampleRecipient.name}</strong> &lt;{sampleRecipient.email}&gt;
                    </div>
                    <div className="font-bold text-slate-900 pt-0.5">{previewSubject}</div>
                  </div>

                  {/* Email Header */}
                  <div className={cn('p-6', themeBannerClasses[theme])}>
                    <span className="inline-block bg-white/90 text-slate-900 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2.5">
                      {badgeLabel || 'Partner Bulletin'}
                    </span>
                    <h2 className="text-xl font-black leading-tight">{previewGreeting}</h2>
                    <p className="text-xs opacity-85 mt-1">
                      From {senderName} &bull; {sampleRecipient.groupLabel || 'Partner Network'}
                    </p>
                  </div>

                  {heroAsset && (
                    <img
                      src={heroAsset.previewUrl}
                      alt={heroAsset.label}
                      className="w-full max-h-52 object-cover"
                    />
                  )}

                  <div className="p-5 space-y-4">
                    <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {previewBody || 'Your personalised message will appear here...'}
                    </div>

                    {showcaseAssets.length > 0 && (
                      <div
                        className={cn(
                          'grid gap-2.5 pt-1',
                          showcaseAssets.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                        )}
                      >
                        {showcaseAssets.map((img, i) => (
                          <div key={i} className="rounded-lg overflow-hidden border bg-slate-50">
                            <img
                              src={img.previewUrl}
                              alt={img.caption || img.label}
                              className="w-full h-28 object-cover"
                            />
                            {img.caption && (
                              <p className="text-[11px] text-slate-600 p-1.5 text-center">
                                {img.caption}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {ctaMode !== 'none' && ctaLabel && (
                      <div className="pt-2 text-center">
                        <span className="inline-block rounded-lg bg-slate-900 text-white text-xs font-bold px-5 py-2.5">
                          {ctaLabel} &rarr;
                        </span>
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-50 border p-3 text-xs text-slate-700">
                      <p className="font-bold">Warm regards,</p>
                      <p>{senderName}</p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Back-Office Dashboard HQ Bulletin Preview */
                <div className="rounded-2xl border-2 border-primary/30 bg-card text-card-foreground shadow-md overflow-hidden">
                  <div className={cn('px-5 py-4', themeBannerClasses[theme])}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-block bg-white/90 text-slate-900 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                        {badgeLabel || 'HQ Partner Bulletin'}
                      </span>
                      <span className="text-[10px] bg-black/30 px-2 py-0.5 rounded-full font-semibold">
                        Private Back-Office Box
                      </span>
                    </div>
                    <h3 className="text-lg font-black">{previewGreeting}</h3>
                    <p className="text-[11px] opacity-85">From {senderName}</p>
                  </div>
                  <div className="p-4 space-y-3">
                    {heroAsset && (
                      <img
                        src={heroAsset.previewUrl}
                        alt={heroAsset.label}
                        className="w-full h-40 object-cover rounded-xl border"
                      />
                    )}
                    <p className="text-xs sm:text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
                      {previewBody || 'Your private partner dashboard bulletin message appears here...'}
                    </p>
                    {showcaseAssets.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {showcaseAssets.map((img, i) => (
                          <img
                            key={i}
                            src={img.previewUrl}
                            alt={img.label}
                            className="w-full h-24 object-cover rounded-lg border"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Active & Past Partner Dispatches Management Table */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-bold">
            Active &amp; Past Partner Dispatches ({dispatches.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Manage bulletins currently pinned on Partner &amp; Staff back-office dashboards or archive past seasonal greetings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dispatches.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No partner dispatches sent yet. Your first seasonal greeting or partner bulletin will appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {dispatches.map((d) => {
                const createdDate = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString() : 'Just now';
                return (
                  <div
                    key={d.id}
                    className="rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card hover:bg-muted/20"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={d.status === 'Live' ? 'default' : 'secondary'}
                          className="text-[10px]"
                        >
                          {d.status}
                        </Badge>
                        {d.pinToDashboard && d.status === 'Live' && (
                          <Badge variant="outline" className="text-[10px] border-indigo-500/40 text-indigo-600">
                            Pinned to Dashboards
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">{createdDate}</span>
                        <span className="text-xs text-muted-foreground">
                          &bull; {d.emailSentCount || 0} email(s) sent
                        </span>
                      </div>
                      <p className="font-bold text-sm truncate">{d.subject}</p>
                      <div className="flex flex-wrap gap-1">
                        {(d.targetGroups || []).map((gk) => (
                          <Badge key={gk} variant="secondary" className="text-[10px] capitalize">
                            {gk}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {d.status === 'Live' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleUpdateDispatchStatus(d.id, { status: 'Paused' })}
                        >
                          <PauseCircle className="h-3.5 w-3.5 mr-1" />
                          Unpin / Pause
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleUpdateDispatchStatus(d.id, { status: 'Live', pinToDashboard: true })}
                        >
                          <PlayCircle className="h-3.5 w-3.5 mr-1" />
                          Re-Pin Live
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs text-destructive"
                        onClick={() => handleDeleteDispatch(d.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal 1: Database Image Gallery Picker */}
      <Dialog open={isGalleryDialogOpen} onOpenChange={setIsGalleryDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Select {galleryPickTarget === 'hero' ? 'Hero Banner Image' : 'Showcase Image'} from Database Gallery
            </DialogTitle>
            <DialogDescription className="text-xs">
              Click any image from your Marketing Gallery or Community Showcase to attach it to your email &amp; dashboard bulletin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                value={gallerySearch}
                onChange={(e) => setGallerySearch(e.target.value)}
                placeholder="Search gallery images..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <ScrollArea className="h-96">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pr-3">
                {filteredGallery.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      if (galleryPickTarget === 'hero') {
                        setHeroAsset(asset);
                      } else if (showcaseAssets.length < 4) {
                        setShowcaseAssets((prev) => [...prev, { ...asset, caption: '' }]);
                      }
                      setIsGalleryDialogOpen(false);
                    }}
                    className="group text-left rounded-xl border overflow-hidden hover:border-primary hover:ring-2 hover:ring-primary/30 transition-all bg-card"
                  >
                    <div className="h-28 overflow-hidden bg-muted">
                      <img
                        src={asset.previewUrl}
                        alt={asset.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-2">
                      <p className="text-xs font-semibold truncate">{asset.label}</p>
                      <p className="text-[10px] text-muted-foreground">{asset.source}</p>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal 2: Hand-Pick Specific Partner / Account Directory */}
      <Dialog open={isPickerOpen} onOpenChange={setIsPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Hand-Pick Specific Partners or Accounts</DialogTitle>
            <DialogDescription className="text-xs">
              Search by name, email, role, or community to include specific people in this dispatch.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search name, email, or town..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <ScrollArea className="h-80 border rounded-xl p-2">
              <div className="space-y-1">
                {filteredDirectory.map((u) => {
                  const picked = handPickedUids.includes(u.uid);
                  return (
                    <div
                      key={u.uid}
                      onClick={() =>
                        setHandPickedUids((prev) =>
                          prev.includes(u.uid) ? prev.filter((x) => x !== u.uid) : [...prev, u.uid]
                        )
                      }
                      className={cn(
                        'flex items-center justify-between p-2.5 rounded-lg cursor-pointer text-xs',
                        picked ? 'bg-primary/10 border border-primary/30' : 'hover:bg-muted'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">
                          {u.name}{' '}
                          <span className="font-normal text-muted-foreground">&lt;{u.email}&gt;</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {u.primaryGroupLabel} &bull; {u.communityName}
                        </p>
                      </div>
                      <Checkbox checked={picked} />
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setIsPickerOpen(false)}>
              Done ({handPickedUids.length} Selected)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
