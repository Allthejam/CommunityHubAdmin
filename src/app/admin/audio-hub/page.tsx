'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  useUser,
  useFirestore,
  useCollection,
  useMemoFirebase,
} from '@/firebase';
import {
  collection,
  deleteDoc,
  doc,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2,
  Play,
  Trash2,
  Mic,
  Pause,
  Share2,
  Download,
  AlertTriangle,
  Headphones,
  Radio,
  Sparkles,
  Volume2,
  Music,
  CheckCircle2,
  FileText,
  Search,
  X,
  Edit3,
  Copy,
  RotateCcw,
  VolumeX,
  Clock,
  Upload,
  Globe,
  Crown,
  ExternalLink,
  Mail,
  Check,
  Link2,
} from 'lucide-react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { PaginationControls } from '@/components/ui/pagination';
import { synthesizeAudioBase64Action } from '@/lib/actions/ttsActions';
import {
  clearFirestoreMediaChunks,
  resolvePlayableMediaUrl,
  uploadClientMediaAsset,
} from '@/lib/client-media-upload';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

export const maxDuration = 120;

const MAX_AI_SCRIPT_WORDS = 400;
const MAX_AUDIO_FILE_MB = 40;
const PUBLIC_MAIN_APP_URL =
  process.env.NEXT_PUBLIC_MAIN_APP_URL || 'https://www.my-community-hub.co.uk';

export type AudioTour = {
  id: string;
  title: string;
  text: string;
  updatedAt: any;
  voice?: string;
  audioUrl?: string;
  audioMimeType?: string;
  sourceType?: 'upload' | 'external_url' | 'ai_tts';
  targetRole?: string;
  durationLabel?: string;
  showOnShowcase?: boolean;
  shareWithLeaders?: boolean;
  byteSize?: number;
};

const REGISTRATION_AUDIO_SLOTS: {
  id: string;
  label: string;
  role: string;
}[] = [
  {
    id: '276b69c9-7752-43ac-8874-e2db6853ee42',
    label: 'Sign-Up Page: Main Welcome Overview',
    role: 'all',
  },
  {
    id: '436e743e-d460-45d1-b5fd-da3dea9b5b4b',
    label: 'Sign-Up Card: Personal / Resident Account',
    role: 'all',
  },
  {
    id: 'e63ac093-d937-4aaf-8b59-becb3c32f0a1',
    label: 'Sign-Up Card: Local Business Account',
    role: 'business',
  },
  {
    id: '61e42e62-4271-4c56-99e5-6cc135a3cfe2',
    label: 'Sign-Up Card: Community Leader (70% Share)',
    role: 'leader',
  },
  {
    id: '91ad514e-d802-4856-9efb-781e0b772cfd',
    label: 'Sign-Up Card: Enterprise Partner Account',
    role: 'enterprise',
  },
  {
    id: '199d2ecd-79b8-487d-b894-e0aa3fd80f05',
    label: 'Sign-Up Card: National Advertiser Account',
    role: 'national',
  },
  {
    id: 'regional-network-audio-tour',
    label: 'Sign-Up Card: Regional Network Authority',
    role: 'regional',
  },
];

const TARGET_ROLES = [
  { value: 'all', label: 'All UK Residents & General Overview' },
  { value: 'leader', label: 'Community Leaders (70% Uncapped Share)' },
  { value: 'business', label: 'Local Businesses & Virtual High Street' },
  { value: 'regional', label: 'Councils, National Parks & Regional Networks' },
  { value: 'enterprise', label: 'Enterprise Partners & Multi-Group' },
  { value: 'national', label: 'National & Multi-Region Advertisers' },
];

const VOICE_OPTIONS = [
  { value: 'Kore', label: 'Kore (Female - Warm & Clear)' },
  { value: 'Algenib', label: 'Algenib (Male - Authoritative & Calm)' },
  { value: 'Achernar', label: 'Achernar (Male - Deep & Trustworthy)' },
  { value: 'Vindemiatrix', label: 'Vindemiatrix (Female - Friendly)' },
  { value: 'Leda', label: 'Leda (Female - Dynamic & Bright)' },
  { value: 'Puck', label: 'Puck (Male - Modern & Energetic)' },
];

const ROLE_SIGNUP_PATH: Record<string, string> = {
  all: '/signup/account-type',
  leader: '/signup/leader',
  business: '/signup/business',
  regional: '/signup/regional',
  enterprise: '/signup/enterprise',
  national: '/signup/national',
};

function readAudioFileDuration(file: File): Promise<string> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      const cleanup = () => URL.revokeObjectURL(url);
      const timer = setTimeout(() => {
        cleanup();
        resolve('');
      }, 4000);
      audio.onloadedmetadata = () => {
        clearTimeout(timer);
        const d = audio.duration;
        cleanup();
        if (Number.isFinite(d) && d > 0) {
          const m = Math.floor(d / 60);
          const s = Math.round(d % 60);
          resolve(`${m}:${String(s).padStart(2, '0')}`);
        } else {
          resolve('');
        }
      };
      audio.onerror = () => {
        clearTimeout(timer);
        cleanup();
        resolve('');
      };
      audio.src = url;
    } catch {
      resolve('');
    }
  });
}

export default function AudioHubPage() {
  const router = useRouter();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [tours, setTours] = React.useState<AudioTour[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Left Studio Mode: 'upload' (default, £0 cost NotebookLM/MP3 upload) vs 'tts'
  const [createMode, setCreateMode] = React.useState<'upload' | 'tts'>('upload');

  // Upload Audio Overview state
  const [uploadTitle, setUploadTitle] = React.useState('');
  const [uploadSummary, setUploadSummary] = React.useState('');
  const [uploadRole, setUploadRole] = React.useState('all');
  const [uploadSlotId, setUploadSlotId] = React.useState('standalone');
  const [uploadFile, setUploadFile] = React.useState<File | null>(null);
  const [externalAudioUrl, setExternalAudioUrl] = React.useState('');
  const [uploadShowcase, setUploadShowcase] = React.useState(true);
  const [uploadShareLeaders, setUploadShareLeaders] = React.useState(true);
  const [isUploadingNew, setIsUploadingNew] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadStageLabel, setUploadStageLabel] = React.useState('');
  const newFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Replace existing track file state
  const replaceFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [replacingTour, setReplacingTour] = React.useState<AudioTour | null>(null);
  const [replacingProgress, setReplacingProgress] = React.useState(0);

  // AI Voice Script state
  const [newTitle, setNewTitle] = React.useState('');
  const [newText, setNewText] = React.useState('');
  const [newVoice, setNewVoice] = React.useState('Kore');
  const [isSavingScript, setIsSavingScript] = React.useState(false);

  // Operational state
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [playingId, setPlayingId] = React.useState<string | null>(null);
  const [generatingId, setGeneratingId] = React.useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // Share & Syndicate Modal state
  const [sharingTour, setSharingTour] = React.useState<AudioTour | null>(null);
  const [sharePostCopy, setSharePostCopy] = React.useState('');
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<string>('all');
  const [sourceFilter, setSourceFilter] = React.useState<string>('all');

  // Pagination state
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: 10 });

  // Edit modal state
  const [editingTour, setEditingTour] = React.useState<AudioTour | null>(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [editText, setEditText] = React.useState('');
  const [editVoice, setEditVoice] = React.useState('Kore');
  const [editRole, setEditRole] = React.useState('all');
  const [editShowcase, setEditShowcase] = React.useState(false);
  const [editShareLeaders, setEditShareLeaders] = React.useState(false);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const getWordCount = (text: string) =>
    (text || '').trim().split(/\s+/).filter(Boolean).length;

  const currentWordCount = getWordCount(newText);
  const isOverLimit = currentWordCount > MAX_AI_SCRIPT_WORDS;

  const toursQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, 'audioTours'), orderBy('updatedAt', 'desc'));
  }, [db]);

  const { data: toursData, isLoading: toursLoading } =
    useCollection<AudioTour>(toursQuery);

  React.useEffect(() => {
    if (toursData) {
      setTours(toursData);
    }
    setLoading(toursLoading);
  }, [toursData, toursLoading]);

  React.useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Auto-populate title/role when choosing an In-App Sign-Up Audio Slot
  const handleSelectSlot = (slotVal: string) => {
    setUploadSlotId(slotVal);
    const matched = REGISTRATION_AUDIO_SLOTS.find((s) => s.id === slotVal);
    if (matched) {
      setUploadRole(matched.role);
      if (!uploadTitle.trim()) {
        setUploadTitle(matched.label.replace(/^Sign-Up (Page|Card): /, ''));
      }
    }
  };

  const handlePickUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_AUDIO_FILE_MB * 1024 * 1024) {
      toast({
        title: 'File Too Large',
        description: `Please select an audio file under ${MAX_AUDIO_FILE_MB}MB (MP3 or M4A is ideal for long overviews).`,
        variant: 'destructive',
      });
      return;
    }
    setUploadFile(file);
    if (!uploadTitle.trim()) {
      const cleaned = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      setUploadTitle(cleaned);
    }
  };

  // Upload & Save Brand-New Audio Overview (or overwrite chosen Registration Slot) — 100% Client Firebase
  const handleUploadAndSaveTrack = async () => {
    if (!user || !db) return;
    if (!uploadTitle.trim()) {
      toast({
        title: 'Title Required',
        description: 'Give your audio overview a clear title before uploading.',
        variant: 'destructive',
      });
      return;
    }
    if (!uploadFile && !externalAudioUrl.trim()) {
      toast({
        title: 'Audio File or URL Required',
        description: 'Select an .mp3 / .wav / .m4a file from your PC or paste an external audio stream URL.',
        variant: 'destructive',
      });
      return;
    }

    const tourId =
      uploadSlotId !== 'standalone' ? uploadSlotId : crypto.randomUUID();
    const isSlotAssignment = uploadSlotId !== 'standalone';

    setIsUploadingNew(true);
    setUploadProgress(5);
    setUploadStageLabel('Preparing audio track...');

    try {
      let finalAudioUrl = externalAudioUrl.trim();
      let mimeType = 'audio/mpeg';
      let byteSize = 0;
      let durationLabel = '';

      if (uploadFile) {
        durationLabel = await readAudioFileDuration(uploadFile);
        const uploaded = await uploadClientMediaAsset({
          db,
          collectionName: 'audioTours',
          docId: tourId,
          file: uploadFile,
          fallbackMimeType: uploadFile.type || 'audio/mpeg',
          onProgress: (pct, lbl) => {
            setUploadProgress(pct);
            setUploadStageLabel(lbl);
          },
        });
        finalAudioUrl = uploaded.publicUrl;
        mimeType = uploaded.mimeType;
        byteSize = uploaded.byteSize;
      }

      const tourRef = doc(db, 'audioTours', tourId);
      await setDoc(
        tourRef,
        {
          title: uploadTitle.trim(),
          text:
            uploadSummary.trim() ||
            `Official My Community Hub audio overview: ${uploadTitle.trim()}.`,
          audioUrl: finalAudioUrl,
          audioMimeType: mimeType,
          byteSize,
          durationLabel,
          sourceType: uploadFile ? 'upload' : 'external_url',
          voice: uploadFile ? 'NotebookLM / Uploaded Audio' : 'External Audio Stream',
          targetRole: uploadRole,
          showOnShowcase: uploadShowcase,
          shareWithLeaders: uploadShareLeaders,
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      setUploadTitle('');
      setUploadSummary('');
      setUploadFile(null);
      setExternalAudioUrl('');
      setUploadSlotId('standalone');
      if (newFileInputRef.current) newFileInputRef.current.value = '';

      toast({
        title: isSlotAssignment
          ? 'Sign-Up Audio Slot Updated!'
          : 'Audio Overview Uploaded & Live!',
        description: `"${uploadTitle.trim()}" is ready to play and share across social media or the live app.`,
      });
    } catch (err: any) {
      console.error('[Audio Hub] Upload error:', err);
      toast({
        title: 'Upload Failed',
        description: err?.message || 'Could not save uploaded audio track.',
        variant: 'destructive',
      });
    } finally {
      setIsUploadingNew(false);
      setUploadProgress(0);
      setUploadStageLabel('');
    }
  };

  // Replace audio file on any existing track directly via client Firebase
  const triggerReplaceFileForTour = (tour: AudioTour) => {
    setReplacingTour(tour);
    replaceFileInputRef.current?.click();
  };

  const handleReplaceExistingAudioFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    const targetTour = replacingTour;
    if (e.target) e.target.value = '';
    if (!file || !targetTour || !db) {
      setReplacingTour(null);
      return;
    }

    if (file.size > MAX_AUDIO_FILE_MB * 1024 * 1024) {
      toast({
        title: 'File Too Large',
        description: `Please choose an audio file under ${MAX_AUDIO_FILE_MB}MB.`,
        variant: 'destructive',
      });
      setReplacingTour(null);
      return;
    }

    setReplacingProgress(10);
    try {
      const durationLabel = await readAudioFileDuration(file);
      const uploaded = await uploadClientMediaAsset({
        db,
        collectionName: 'audioTours',
        docId: targetTour.id,
        file,
        fallbackMimeType: file.type || 'audio/mpeg',
        onProgress: (pct) => setReplacingProgress(pct),
      });

      await setDoc(
        doc(db, 'audioTours', targetTour.id),
        {
          audioUrl: uploaded.publicUrl,
          audioMimeType: uploaded.mimeType,
          byteSize: uploaded.byteSize,
          ...(durationLabel ? { durationLabel } : {}),
          sourceType: 'upload',
          voice: 'NotebookLM / Uploaded Audio',
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      toast({
        title: 'Audio Recording Replaced!',
        description: `"${targetTour.title}" now streams your newly uploaded audio file.`,
      });
    } catch (err: any) {
      toast({
        title: 'Replace Failed',
        description: err?.message || 'Could not replace audio file.',
        variant: 'destructive',
      });
    } finally {
      setReplacingTour(null);
      setReplacingProgress(0);
    }
  };

  // Create AI Script Tab (Client Firestore)
  const saveNewScriptTour = async () => {
    if (!user || !db) return;
    if (!newTitle.trim() || !newText.trim()) {
      toast({
        title: 'Missing fields',
        description: 'Title and script text are required.',
        variant: 'destructive',
      });
      return;
    }
    if (getWordCount(newText) > MAX_AI_SCRIPT_WORDS) {
      toast({
        title: 'Script Too Long',
        description: `Limit AI TTS scripts to ${MAX_AI_SCRIPT_WORDS} words (or use the Upload Audio tab for full-length recordings!).`,
        variant: 'destructive',
      });
      return;
    }

    const tourId = crypto.randomUUID();
    setIsSavingScript(true);
    try {
      await setDoc(
        doc(db, 'audioTours', tourId),
        {
          title: newTitle.trim(),
          text: newText.trim(),
          voice: newVoice,
          sourceType: 'ai_tts',
          targetRole: 'all',
          showOnShowcase: false,
          shareWithLeaders: false,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      setNewTitle('');
      setNewText('');
      setNewVoice('Kore');
      toast({
        title: 'Audio Script Saved',
        description: `"${newTitle.trim()}" added. Click the microphone icon to synthesize or upload an MP3 directly.`,
      });
    } catch (e: any) {
      toast({
        title: 'Error',
        description: e?.message || 'Could not save audio tab.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingScript(false);
    }
  };

  // Synthesize AI Voice -> Upload & Save via Authenticated Client (Zero `7 PERMISSION_DENIED`!)
  const generateAndSaveAudio = async (tour: AudioTour) => {
    if (!db) return;
    if (getWordCount(tour.text) > MAX_AI_SCRIPT_WORDS) {
      toast({
        title: 'Script Too Long for AI TTS',
        description: `AI synthesis supports up to ${MAX_AI_SCRIPT_WORDS} words. For long overviews, upload your Gemini/NotebookLM MP3 directly!`,
        variant: 'destructive',
      });
      return;
    }

    setGeneratingId(tour.id);
    try {
      const result = await synthesizeAudioBase64Action({
        text: tour.text,
        voice:
          VOICE_OPTIONS.some((v) => v.value === tour.voice) && tour.voice
            ? tour.voice
            : 'Kore',
      });

      if (!result.success || !result.mediaDataUri) {
        throw new Error(result.error || 'Failed to synthesize audio.');
      }

      const uploaded = await uploadClientMediaAsset({
        db,
        collectionName: 'audioTours',
        docId: tour.id,
        dataUri: result.mediaDataUri,
        fallbackMimeType: 'audio/wav',
      });

      await setDoc(
        doc(db, 'audioTours', tour.id),
        {
          audioUrl: uploaded.publicUrl,
          audioMimeType: uploaded.mimeType,
          byteSize: uploaded.byteSize,
          sourceType: 'ai_tts',
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      toast({
        title: 'Audio Synthesized & Saved!',
        description: `"${tour.title}" is live and ready to stream.`,
      });
    } catch (err: any) {
      toast({
        title: 'Synthesis Error',
        description: err?.message || 'Failed to generate voice.',
        variant: 'destructive',
      });
    } finally {
      setGeneratingId(null);
    }
  };

  // Delete Track — 100% Client Firestore (Zero `7 PERMISSION_DENIED`!)
  const deleteTour = async (id: string, title?: string) => {
    if (!db) return;
    const isSlot = REGISTRATION_AUDIO_SLOTS.some((s) => s.id === id);
    const msg = isSlot
      ? `"${title}" is linked to a Sign-Up page audio card. Delete it anyway? (You can re-upload to that slot anytime.)`
      : `Are you sure you want to permanently delete "${title || 'this track'}"?`;
    if (!window.confirm(msg)) return;

    setDeletingId(id);
    try {
      if (playingId === id) {
        audioRef.current?.pause();
        setPlayingId(null);
      }
      await clearFirestoreMediaChunks(db, 'audioTours', id);
      await deleteDoc(doc(db, 'audioTours', id));
      toast({
        title: 'Audio Track Deleted',
        description: 'Removed cleanly from your library.',
      });
    } catch (e: any) {
      toast({
        title: 'Delete Failed',
        description: e?.message || 'Could not delete audio track.',
        variant: 'destructive',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const toggleQuickFlag = async (
    tour: AudioTour,
    field: 'showOnShowcase' | 'shareWithLeaders',
    checked: boolean
  ) => {
    if (!db) return;
    try {
      await setDoc(
        doc(db, 'audioTours', tour.id),
        { [field]: checked, updatedAt: Date.now() },
        { merge: true }
      );
      toast({
        title: checked ? 'Published Live' : 'Removed from Feed',
        description:
          field === 'showOnShowcase'
            ? checked
              ? `"${tour.title}" is now featured on the public /showcase page.`
              : `Hidden from the public /showcase page.`
            : checked
            ? `"${tour.title}" is now available in the Community Leader Share Kit.`
            : `Removed from the Community Leader Share Kit.`,
      });
    } catch (e: any) {
      toast({
        title: 'Update Failed',
        description: e?.message || 'Could not update visibility toggle.',
        variant: 'destructive',
      });
    }
  };

  const openEditModal = (tour: AudioTour) => {
    setEditingTour(tour);
    setEditTitle(tour.title);
    setEditText(tour.text || '');
    setEditVoice(
      VOICE_OPTIONS.some((v) => v.value === tour.voice) ? tour.voice! : 'Kore'
    );
    setEditRole(tour.targetRole || 'all');
    setEditShowcase(Boolean(tour.showOnShowcase));
    setEditShareLeaders(Boolean(tour.shareWithLeaders));
  };

  const saveEditTour = async (andRegenerate = false) => {
    if (!db || !editingTour) return;
    if (!editTitle.trim()) {
      toast({ title: 'Title Required', variant: 'destructive' });
      return;
    }

    setIsUpdating(true);
    try {
      const payload: Partial<AudioTour> = {
        title: editTitle.trim(),
        text: editText.trim(),
        targetRole: editRole,
        showOnShowcase: editShowcase,
        shareWithLeaders: editShareLeaders,
        ...(editingTour.sourceType === 'ai_tts' ? { voice: editVoice } : {}),
        updatedAt: Date.now(),
      };
      await setDoc(doc(db, 'audioTours', editingTour.id), payload, {
        merge: true,
      });
      toast({ title: 'Track Details Updated' });
      const merged = { ...editingTour, ...payload };
      setEditingTour(null);
      if (andRegenerate) {
        await generateAndSaveAudio(merged);
      }
    } catch (e: any) {
      toast({
        title: 'Update Failed',
        description: e?.message,
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const playAudio = async (rawUrl: string | undefined, id: string) => {
    if (playingId === id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    audioRef.current?.pause();

    const playable = resolvePlayableMediaUrl(rawUrl);
    if (!playable) {
      toast({
        title: 'No Audio Attached Yet',
        description: 'Upload an MP3/WAV file or synthesize AI voice first.',
        variant: 'destructive',
      });
      return;
    }

    setPlayingId(id);
    try {
      let audio = audioRef.current;
      if (!audio) {
        audio = new Audio();
        audioRef.current = audio;
      }
      audio.preload = 'auto';
      audio.src = playable;
      audio.load();
      audio.onended = () => setPlayingId(null);
      audio.onerror = () => {
        toast({
          title: 'Playback Error',
          description: 'Could not stream this audio file.',
          variant: 'destructive',
        });
        setPlayingId(null);
      };
      await audio.play();
    } catch (err: any) {
      toast({
        title: 'Playback Blocked',
        description: err?.message || 'Unable to start audio playback.',
        variant: 'destructive',
      });
      setPlayingId(null);
    }
  };

  // Share & Syndicate Modal helper
  const openShareModal = (tour: AudioTour) => {
    const listenUrl = `${PUBLIC_MAIN_APP_URL.replace(/\/+$/, '')}/listen/${tour.id}`;
    const signupPath = ROLE_SIGNUP_PATH[tour.targetRole || 'all'] || '/signup/account-type';
    const signupUrl = `${PUBLIC_MAIN_APP_URL.replace(/\/+$/, '')}${signupPath}`;
    const defaultCopy = `🎧 Listen: ${tour.title}\n\n${
      tour.text ? `${tour.text.slice(0, 220)}${tour.text.length > 220 ? '...' : ''}\n\n` : ''
    }▶️ Listen to the full Audio Overview here:\n${listenUrl}\n\n✅ Register 100% FREE (0% Data Harvesting • Uncapped 70% Community Leader Revenue Share):\n${signupUrl}\n\n#MyCommunityHub #UKCommunities #ShopLocalUK #CivicTech #CommunityLeaders`;

    setSharingTour(tour);
    setSharePostCopy(defaultCopy);
  };

  const handleCopyValue = async (key: string, val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 2000);
      toast({ title: `${label} Copied!` });
    } catch {
      toast({ title: 'Copy Failed', variant: 'destructive' });
    }
  };

  const handleSendAudioToPartnerMailer = (tour: AudioTour) => {
    const listenUrl = `${PUBLIC_MAIN_APP_URL.replace(/\/+$/, '')}/listen/${tour.id}`;
    const roleToGroup: Record<string, string[]> = {
      leader: ['leaders'],
      business: ['businesses'],
      enterprise: ['enterprises'],
      regional: ['regional'],
      national: ['national'],
      all: ['leaders', 'businesses'],
    };
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(
        'partnerMailerMediaPrefill',
        JSON.stringify({
          badgeLabel: 'New Audio Briefing',
          subject: `🎧 New Community Hub Audio Overview: ${tour.title}`,
          body: `We have published a new Audio Overview covering "${tour.title}".\n\n${
            tour.text ? `${tour.text.slice(0, 380)}\n\n` : ''
          }Click below to listen right in your browser and share it with prospective local shops, councils, and neighbours in your community.`,
          ctaLabel: 'Listen to Audio Overview →',
          ctaUrl: listenUrl,
          groups: roleToGroup[tour.targetRole || 'all'] || ['leaders', 'businesses'],
        })
      );
    }
    router.push('/admin/partner-mailer');
  };

  const filteredTours = React.useMemo(() => {
    return tours.filter((tour) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !tour.title?.toLowerCase().includes(q) &&
          !tour.text?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (statusFilter === 'ready' && !tour.audioUrl) return false;
      if (statusFilter === 'pending' && !!tour.audioUrl) return false;
      if (sourceFilter === 'upload' && tour.sourceType !== 'upload' && tour.sourceType !== 'external_url')
        return false;
      if (sourceFilter === 'showcase' && !tour.showOnShowcase) return false;
      if (sourceFilter === 'leaders' && !tour.shareWithLeaders) return false;
      if (
        sourceFilter === 'signup_slots' &&
        !REGISTRATION_AUDIO_SLOTS.some((s) => s.id === tour.id)
      )
        return false;
      return true;
    });
  }, [tours, searchQuery, statusFilter, sourceFilter]);

  React.useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [searchQuery, statusFilter, sourceFilter]);

  const paginatedTours = React.useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return filteredTours.slice(start, start + pagination.pageSize);
  }, [filteredTours, pagination]);

  const pageCount = Math.ceil(filteredTours.length / pagination.pageSize);

  const audioStats = React.useMemo(() => {
    const list = tours || [];
    return {
      total: list.length,
      ready: list.filter((t) => !!t.audioUrl).length,
      showcase: list.filter((t) => !!t.showOnShowcase).length,
      leadersKit: list.filter((t) => !!t.shareWithLeaders).length,
    };
  }, [tours]);

  const formatLastUpdated = (updatedAt: any) => {
    if (!updatedAt) return 'Unknown';
    try {
      const date =
        typeof updatedAt === 'number'
          ? new Date(updatedAt)
          : updatedAt.toDate
          ? updatedAt.toDate()
          : new Date(updatedAt);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <audio ref={audioRef} preload="auto" className="hidden" />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
        className="hidden"
        onChange={handleReplaceExistingAudioFile}
      />

      {/* Hero Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-purple-600/15 via-fuchsia-600/10 to-emerald-600/15 border-2 border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-md">
        <div>
          <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-black text-xs uppercase tracking-widest mb-1.5">
            <Headphones className="h-4 w-4 text-fuchsia-500" />
            NotebookLM Audio Overviews • Podcasts • In-App Sign-Up Guides
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight font-headline flex items-center gap-3 text-foreground">
            Community Audio Hub &amp; Syndication Studio
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-2 max-w-3xl leading-relaxed">
            Upload full-length Gemini &amp; NotebookLM Audio Overviews (`.mp3`, `.wav`, `.m4a`) at zero API cost, assign them to live Registration cards or the Public Showcase, and share branded Listen pages straight to Facebook, LinkedIn, WhatsApp, and Partner Mailer.
          </p>
        </div>
        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center gap-2">
            <Radio className="h-3.5 w-3.5 text-emerald-500" />
            {audioStats.ready} Streamable Audio Tracks
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-t-4 border-t-purple-600 shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Audio Tracks
              </p>
              <Music className="h-3.5 w-3.5 text-purple-600" />
            </div>
            <div className="text-xl font-black">{audioStats.total}</div>
            <p className="text-[10px] text-muted-foreground">Overviews &amp; registration clips</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-emerald-500 shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Ready to Stream
              </p>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              {audioStats.ready}
            </div>
            <p className="text-[10px] text-muted-foreground">Public `/listen/[id]` live</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-sky-500 shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Public Showcase
              </p>
              <Globe className="h-3.5 w-3.5 text-sky-600" />
            </div>
            <div className="text-xl font-black text-sky-600 dark:text-sky-400">
              {audioStats.showcase}
            </div>
            <p className="text-[10px] text-muted-foreground">Featured on `/showcase`</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500 shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Leader Share Kit
              </p>
              <Crown className="h-3.5 w-3.5 text-amber-600" />
            </div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400">
              {audioStats.leadersKit}
            </div>
            <p className="text-[10px] text-muted-foreground">Shared to Leaders Back-Office</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Upload Audio Overview OR Create AI Script */}
        <section className="lg:col-span-5">
          <Card className="border-t-4 border-t-purple-600 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <Upload className="h-5 w-5 text-purple-600" /> Add or Upload Audio
              </CardTitle>
              <CardDescription>
                Upload your Gemini / NotebookLM Audio Overviews (`.mp3`, `.wav`, `.m4a`) at £0 API cost, or write a short AI voice script.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <Tabs
                value={createMode}
                onValueChange={(v) => setCreateMode(v as 'upload' | 'tts')}
                className="space-y-4"
              >
                <TabsList className="grid grid-cols-2 w-full">
                  <TabsTrigger value="upload" className="text-xs font-bold gap-1.5">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Audio (£0 API)
                  </TabsTrigger>
                  <TabsTrigger value="tts" className="text-xs font-bold gap-1.5">
                    <Mic className="h-3.5 w-3.5" />
                    Quick AI Script
                  </TabsTrigger>
                </TabsList>

                {/* TAB 1: UPLOAD NOTEBOOKLM / CUSTOM AUDIO */}
                <TabsContent value="upload" className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      1. Where Should This Audio Live?
                    </Label>
                    <Select value={uploadSlotId} onValueChange={handleSelectSlot}>
                      <SelectTrigger className="text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standalone" className="font-bold text-xs">
                          ✨ New Standalone Shareable Audio Overview / Podcast
                        </SelectItem>
                        {REGISTRATION_AUDIO_SLOTS.map((slot) => (
                          <SelectItem key={slot.id} value={slot.id} className="text-xs">
                            🎯 {slot.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      2. Select Audio File (`.mp3`, `.wav`, `.m4a`, `.ogg`)
                    </Label>
                    <input
                      ref={newFileInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                      onChange={handlePickUploadFile}
                      className="hidden"
                    />
                    <div
                      onClick={() => newFileInputRef.current?.click()}
                      className={cn(
                        'p-4 rounded-xl border-2 border-dashed cursor-pointer transition-all text-center space-y-1.5',
                        uploadFile
                          ? 'border-emerald-500/60 bg-emerald-500/5'
                          : 'border-purple-500/30 hover:border-purple-500/60 bg-purple-500/5'
                      )}
                    >
                      <Upload className="h-6 w-6 mx-auto text-purple-600" />
                      {uploadFile ? (
                        <div>
                          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 truncate">
                            {uploadFile.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB — Click to choose a different file
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-xs font-bold text-foreground">
                            Click to browse your PC for an MP3, WAV, or M4A file
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Supports long-form Gemini &amp; NotebookLM Audio Overviews up to {MAX_AUDIO_FILE_MB}MB
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="pt-1">
                      <Input
                        value={externalAudioUrl}
                        onChange={(e) => setExternalAudioUrl(e.target.value)}
                        placeholder="Or paste an external direct audio stream URL (optional)..."
                        className="h-8 text-xs"
                        disabled={!!uploadFile}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      3. Track Title
                    </Label>
                    <Input
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="e.g. Deep Dive: How Community Leaders Earn 70% Revenue Share"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      4. Target Audience / Sign-Up CTA Role
                    </Label>
                    <Select value={uploadRole} onValueChange={setUploadRole}>
                      <SelectTrigger className="text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TARGET_ROLES.map((r) => (
                          <SelectItem key={r.value} value={r.value} className="text-xs">
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      5. Episode Summary / Show Notes (Shown on Public Listen Page &amp; Social Posts)
                    </Label>
                    <Textarea
                      value={uploadSummary}
                      onChange={(e) => setUploadSummary(e.target.value)}
                      rows={4}
                      placeholder="Describe what listeners will learn in this audio overview (no word limit!)..."
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-muted/40 border space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-sky-600" />
                          Feature on Public `/showcase` Page
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Visitors can listen before signing up
                        </p>
                      </div>
                      <Switch
                        checked={uploadShowcase}
                        onCheckedChange={setUploadShowcase}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t">
                      <div>
                        <p className="text-xs font-bold flex items-center gap-1.5">
                          <Crown className="h-3.5 w-3.5 text-amber-600" />
                          Include in Leader Back-Office Share Kit
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Leaders can share with their town referral link
                        </p>
                      </div>
                      <Switch
                        checked={uploadShareLeaders}
                        onCheckedChange={setUploadShareLeaders}
                      />
                    </div>
                  </div>

                  {isUploadingNew && (
                    <div className="space-y-1.5 p-3 rounded-xl bg-purple-500/10 border border-purple-500/30">
                      <div className="flex items-center justify-between text-xs font-bold text-purple-700 dark:text-purple-300">
                        <span>{uploadStageLabel || 'Uploading...'}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <Progress value={uploadProgress} className="h-2" />
                    </div>
                  )}

                  <Button
                    onClick={handleUploadAndSaveTrack}
                    disabled={
                      isUploadingNew ||
                      !uploadTitle.trim() ||
                      (!uploadFile && !externalAudioUrl.trim())
                    }
                    className="w-full h-11 font-bold bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    {isUploadingNew ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading Audio Overview...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload &amp; Publish Audio Track
                      </>
                    )}
                  </Button>
                </TabsContent>

                {/* TAB 2: OPTIONAL QUICK AI VOICE SCRIPT */}
                <TabsContent value="tts" className="space-y-4 mt-2">
                  <div>
                    <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                      Tab Heading
                    </Label>
                    <Input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Short Welcome Clip"
                      className="mt-1"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                      AI Voice Persona
                    </Label>
                    <Select value={newVoice} onValueChange={setNewVoice}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VOICE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                        Short Script
                      </Label>
                      <span
                        className={cn(
                          'text-[10px] font-bold uppercase',
                          isOverLimit ? 'text-destructive' : 'text-muted-foreground'
                        )}
                      >
                        {currentWordCount} / {MAX_AI_SCRIPT_WORDS} words
                      </span>
                    </div>
                    <Textarea
                      value={newText}
                      onChange={(e) => setNewText(e.target.value)}
                      rows={5}
                      placeholder="Short narration script..."
                    />
                  </div>
                  <Button
                    onClick={saveNewScriptTour}
                    disabled={
                      isSavingScript ||
                      !newTitle.trim() ||
                      !newText.trim() ||
                      isOverLimit
                    }
                    className="w-full font-bold h-10"
                  >
                    {isSavingScript ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="mr-2 h-4 w-4" />
                    )}
                    Save Draft Script
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

        {/* Right Column: Live Audio Repository & Sharing Table */}
        <section className="lg:col-span-7 space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/10 border-b pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Volume2 className="h-5 w-5 text-purple-600" />
                    Audio Library &amp; Sharing Controls
                  </CardTitle>
                  <CardDescription>
                    Play, replace audio files, toggle Showcase / Leader Kit visibility, or share externally.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  {filteredTours.length} of {tours.length} Track(s)
                </Badge>
              </div>

              {replacingTour && (
                <div className="mt-3 p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-purple-700 dark:text-purple-300">
                    <span>Uploading replacement audio for &ldquo;{replacingTour.title}&rdquo;...</span>
                    <span>{replacingProgress}%</span>
                  </div>
                  <Progress value={replacingProgress} className="h-2" />
                </div>
              )}

              {/* Filters */}
              <div className="pt-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6 relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tracks..."
                    className="pl-9 pr-8 h-9 text-xs"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All Statuses</SelectItem>
                      <SelectItem value="ready" className="text-xs">🟢 Ready Audio</SelectItem>
                      <SelectItem value="pending" className="text-xs">🟡 Drafts</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-3">
                  <Select value={sourceFilter} onValueChange={setSourceFilter}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All Placements</SelectItem>
                      <SelectItem value="upload" className="text-xs">📁 Uploaded Files</SelectItem>
                      <SelectItem value="signup_slots" className="text-xs">🎯 Sign-Up Cards</SelectItem>
                      <SelectItem value="showcase" className="text-xs">🌐 On Showcase</SelectItem>
                      <SelectItem value="leaders" className="text-xs">👑 Leader Kit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="flex flex-col justify-center items-center h-64 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                  <p className="text-xs font-bold text-muted-foreground">
                    Loading audio library...
                  </p>
                </div>
              ) : filteredTours.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">
                  <Headphones className="h-10 w-10 mx-auto opacity-30 mb-2" />
                  <p className="font-bold text-foreground text-sm">
                    No audio tracks match your current filter.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                      setSourceFilter('all');
                    }}
                    className="mt-3 text-xs"
                  >
                    <RotateCcw className="h-3 w-3 mr-1" /> Reset Filters
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="w-12 text-center">Play</TableHead>
                        <TableHead className="min-w-[220px]">Track &amp; Placement</TableHead>
                        <TableHead className="w-32 text-center">Live Feeds</TableHead>
                        <TableHead className="w-40 text-right pr-4">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedTours.map((tour) => {
                        const isPlaying = playingId === tour.id;
                        const isGenerating = generatingId === tour.id;
                        const matchedSlot = REGISTRATION_AUDIO_SLOTS.find(
                          (s) => s.id === tour.id
                        );

                        return (
                          <TableRow
                            key={tour.id}
                            className={cn(
                              'group transition-colors',
                              isPlaying && 'bg-purple-500/5'
                            )}
                          >
                            <TableCell className="text-center align-middle pl-4">
                              {tour.audioUrl ? (
                                <Button
                                  variant={isPlaying ? 'default' : 'outline'}
                                  size="icon"
                                  className={cn(
                                    'h-9 w-9 rounded-full shrink-0',
                                    isPlaying
                                      ? 'bg-purple-600 hover:bg-purple-700 text-white'
                                      : 'hover:border-purple-500 hover:text-purple-600'
                                  )}
                                  onClick={() => playAudio(tour.audioUrl, tour.id)}
                                >
                                  {isPlaying ? (
                                    <Pause className="h-4 w-4" />
                                  ) : (
                                    <Play className="h-4 w-4 ml-0.5" />
                                  )}
                                </Button>
                              ) : (
                                <div
                                  className="h-9 w-9 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 mx-auto"
                                  title="No audio file yet — upload an MP3 or synthesize voice"
                                >
                                  <VolumeX className="h-4 w-4 opacity-70" />
                                </div>
                              )}
                            </TableCell>

                            <TableCell className="align-middle">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-sm text-foreground">
                                    {tour.title}
                                  </span>
                                  {tour.durationLabel && (
                                    <Badge variant="secondary" className="text-[10px] py-0 h-4 font-mono">
                                      {tour.durationLabel}
                                    </Badge>
                                  )}
                                  {matchedSlot && (
                                    <Badge className="bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 text-[10px] py-0 h-4">
                                      🎯 {matchedSlot.label}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {tour.text}
                                </p>
                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                  <span className="bg-muted px-1.5 py-0.5 rounded font-medium">
                                    {tour.sourceType === 'upload'
                                      ? '📁 Uploaded Audio'
                                      : tour.sourceType === 'external_url'
                                      ? '🔗 External Stream'
                                      : `🎙️ ${tour.voice || 'Kore'}`}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-2.5 w-2.5" />
                                    {formatLastUpdated(tour.updatedAt)}
                                  </span>
                                </div>
                              </div>
                            </TableCell>

                            {/* Quick Showcase & Leader Kit Switches */}
                            <TableCell className="align-middle">
                              <div className="flex flex-col gap-1.5 items-start text-[10px]">
                                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                                  <Switch
                                    checked={Boolean(tour.showOnShowcase)}
                                    onCheckedChange={(c) =>
                                      toggleQuickFlag(tour, 'showOnShowcase', c)
                                    }
                                    disabled={!tour.audioUrl}
                                    className="scale-75"
                                  />
                                  <span>Showcase</span>
                                </label>
                                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                                  <Switch
                                    checked={Boolean(tour.shareWithLeaders)}
                                    onCheckedChange={(c) =>
                                      toggleQuickFlag(tour, 'shareWithLeaders', c)
                                    }
                                    disabled={!tour.audioUrl}
                                    className="scale-75"
                                  />
                                  <span>Leader Kit</span>
                                </label>
                              </div>
                            </TableCell>

                            {/* Actions */}
                            <TableCell className="align-middle text-right pr-4">
                              <div className="flex items-center justify-end gap-1">
                                {/* Share & Syndicate Button */}
                                {tour.audioUrl && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-2.5 text-xs font-bold border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 gap-1"
                                    onClick={() => openShareModal(tour)}
                                    title="Share branded Listen page to Facebook, LinkedIn, WhatsApp, or Partner Mailer"
                                  >
                                    <Share2 className="h-3.5 w-3.5" />
                                    Share
                                  </Button>
                                )}

                                {/* Upload / Replace Audio File */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-purple-600 hover:bg-purple-500/10"
                                  onClick={() => triggerReplaceFileForTour(tour)}
                                  title="Upload / Replace audio file (.mp3, .wav, .m4a)"
                                >
                                  <Upload className="h-4 w-4" />
                                </Button>

                                {/* Optional AI TTS Synthesis */}
                                {getWordCount(tour.text) <= MAX_AI_SCRIPT_WORDS && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-purple-600"
                                    onClick={() => generateAndSaveAudio(tour)}
                                    disabled={isGenerating}
                                    title="Synthesize short AI voice script"
                                  >
                                    {isGenerating ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Mic className="h-4 w-4" />
                                    )}
                                  </Button>
                                )}

                                {/* Edit Metadata */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                  onClick={() => openEditModal(tour)}
                                  title="Edit title, notes & placement"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </Button>

                                {/* Delete */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => deleteTour(tour.id, tour.title)}
                                  disabled={deletingId === tour.id}
                                  title="Delete audio track"
                                >
                                  {deletingId === tour.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>

            {filteredTours.length > 0 && (
              <CardFooter className="border-t px-4 py-2 bg-muted/5">
                <PaginationControls
                  pagination={pagination}
                  setPagination={setPagination}
                  pageCount={pageCount}
                  totalRows={filteredTours.length}
                />
              </CardFooter>
            )}
          </Card>
        </section>
      </div>

      {/* SHARE & SYNDICATE AUDIO DIALOG */}
      <Dialog
        open={!!sharingTour}
        onOpenChange={(open) => !open && setSharingTour(null)}
      >
        <DialogContent className="max-w-2xl">
          {sharingTour && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg font-black">
                  <Share2 className="h-5 w-5 text-emerald-600" />
                  Share &amp; Syndicate Audio Overview
                </DialogTitle>
                <DialogDescription>
                  Share a branded Community Hub Listen Card (`my-community-hub.co.uk/listen/...`) with built-in audio player and direct Free Sign-Up button.
                </DialogDescription>
              </DialogHeader>

              {(() => {
                const publicListenUrl = `${PUBLIC_MAIN_APP_URL.replace(
                  /\/+$/,
                  ''
                )}/listen/${sharingTour.id}`;
                const playableUrl = resolvePlayableMediaUrl(sharingTour.audioUrl);

                return (
                  <div className="space-y-4 py-2">
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                      <Label className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Public Branded Listen Page URL (Best for Social Media &amp; Email)
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          readOnly
                          value={publicListenUrl}
                          className="font-mono text-xs bg-background"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleCopyValue('listenUrl', publicListenUrl, 'Listen Page URL')
                          }
                          className="shrink-0 gap-1.5 font-bold"
                        >
                          {copiedField === 'listenUrl' ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Copy
                        </Button>
                        <a
                          href={
                            typeof window !== 'undefined' &&
                            window.location.hostname === 'localhost'
                              ? `http://localhost:9002/listen/${sharingTour.id}`
                              : publicListenUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button type="button" size="sm" variant="outline" className="gap-1">
                            <ExternalLink className="h-3.5 w-3.5" /> Open
                          </Button>
                        </a>
                      </div>
                    </div>

                    {/* Editable Social Post Copy */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Ready-to-Paste Social Post Copy (Includes Listen + Free Sign-Up Links)
                        </Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs font-bold gap-1"
                          onClick={() =>
                            handleCopyValue('postCopy', sharePostCopy, 'Social Post Copy')
                          }
                        >
                          {copiedField === 'postCopy' ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Copy Full Post
                        </Button>
                      </div>
                      <Textarea
                        value={sharePostCopy}
                        onChange={(e) => setSharePostCopy(e.target.value)}
                        rows={6}
                        className="text-xs leading-relaxed"
                      />
                    </div>

                    {/* 1-Click Launchers */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                          publicListenUrl
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="bg-[#1877F2] hover:bg-[#1877F2]/90 text-white font-bold text-xs"
                        >
                          Share to Facebook
                        </Button>
                      </a>

                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                          publicListenUrl
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="bg-[#0A66C2] hover:bg-[#0A66C2]/90 text-white font-bold text-xs"
                        >
                          Share to LinkedIn
                        </Button>
                      </a>

                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                          sharePostCopy
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="bg-[#25D366] hover:bg-[#25D366]/90 text-slate-950 font-black text-xs"
                        >
                          Send via WhatsApp
                        </Button>
                      </a>

                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                          `🎧 ${sharingTour.title} — Listen now on My Community Hub:`
                        )}&url=${encodeURIComponent(publicListenUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button type="button" size="sm" variant="outline" className="font-bold text-xs">
                          Post on X
                        </Button>
                      </a>

                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="font-bold text-xs gap-1.5"
                        onClick={() => handleSendAudioToPartnerMailer(sharingTour)}
                      >
                        <Mail className="h-3.5 w-3.5 text-purple-600" />
                        Send via Partner Mailer
                      </Button>
                    </div>

                    {/* Direct Raw Stream & Download */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-xs">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-xs gap-1.5"
                        onClick={() =>
                          handleCopyValue(
                            'rawAudio',
                            sharingTour.audioUrl || '',
                            'Direct Audio Stream URL'
                          )
                        }
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Copy Raw Audio Stream URL
                      </Button>
                      {playableUrl && (
                        <a
                          href={
                            playableUrl.includes('/api/audio-stream/')
                              ? `${playableUrl}${playableUrl.includes('?') ? '&' : '?'}download=1`
                              : playableUrl
                          }
                          download
                        >
                          <Button type="button" variant="outline" size="sm" className="text-xs gap-1.5">
                            <Download className="h-3.5 w-3.5" /> Download Audio File
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT TRACK MODAL */}
      <Dialog
        open={!!editingTour}
        onOpenChange={(open) => !open && setEditingTour(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <Edit3 className="h-5 w-5 text-purple-600" />
              Edit Audio Track Details &amp; Placements
            </DialogTitle>
            <DialogDescription>
              Update title, episode summary/script, target audience CTA, and live feed visibility.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Track Title
              </Label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                  Target Audience Role
                </Label>
                <Select value={editRole} onValueChange={setEditRole}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TARGET_ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value} className="text-xs">
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {editingTour?.sourceType === 'ai_tts' && (
                <div className="space-y-1.5">
                  <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    AI Voice Persona
                  </Label>
                  <Select value={editVoice} onValueChange={setEditVoice}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VOICE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Summary / Episode Notes (or Short AI Script)
              </Label>
              <Textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={6}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-muted/40 border">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold">Feature on `/showcase`</span>
                <Switch
                  checked={editShowcase}
                  onCheckedChange={setEditShowcase}
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold">Include in Leader Share Kit</span>
                <Switch
                  checked={editShareLeaders}
                  onCheckedChange={setEditShareLeaders}
                />
              </label>
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 border-t pt-4">
            <Button variant="outline" onClick={() => setEditingTour(null)}>
              Cancel
            </Button>
            {editingTour && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const t = editingTour;
                  setEditingTour(null);
                  triggerReplaceFileForTour(t);
                }}
                className="gap-1.5"
              >
                <Upload className="h-4 w-4 text-purple-600" />
                Upload New Audio File
              </Button>
            )}
            <Button
              onClick={() => saveEditTour(false)}
              disabled={isUpdating || !editTitle.trim()}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
            >
              {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
