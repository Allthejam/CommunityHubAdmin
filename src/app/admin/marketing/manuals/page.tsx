'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Video,
  PlusCircle,
  Youtube,
  PlayCircle,
  Info,
  Loader2,
  Trash2,
  Copy,
  Check,
  Pencil,
  BookOpen,
  ShieldAlert,
  Printer,
  FileText,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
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
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  saveVideoResourceAction,
  deleteVideoResourceAction,
} from '@/lib/actions/resourceActions';
import { AspectRatio } from '@/components/ui/aspect-ratio';

type VideoResource = {
  id: string;
  title: string;
  youtubeUrl: string;
  videoId: string;
  accountType: string;
};

export type SopStepItem = {
  stage: string;
  timeline: string;
  adminRoute: string;
  instructions: string;
};

export type StaffSopManual = {
  id: string;
  code: string;
  title: string;
  department: string;
  summary: string;
  legalReference: string;
  steps: SopStepItem[];
  updatedAt?: any;
};

const BUILTIN_STAFF_SOP_MANUALS: StaffSopManual[] = [
  {
    id: 'sop-01-leadership-dispute-handover',
    code: 'SOP-01',
    title:
      'Community Leadership Dispute, Investigation & Handover Protocol',
    department: 'Platform Investigations & Governance',
    legalReference:
      'Community Leader Partnership Agreement v2.0 (Clauses 2.2, 4.1, 4.2, 6.1–6.5, 7.1 & 10.1–10.3) & Financial Payout Terms v2.0',
    summary:
      'End-to-end step-by-step operating manual for an assigned Staff Investigator handling a contested Community Hub leadership claim (e.g., where an official Community/Parish Council challenges an incumbent commercial Community Leader). Designed to protect active revenue-generating leaders while guaranteeing official civic bodies public representation.',
    steps: [
      {
        stage: 'Stage 1 — Initial Claim Intake & Case Registration',
        timeline: 'Day 0 (Within 24 Hours of Receipt)',
        adminRoute: '/admin/moderation  •  /admin/applications',
        instructions:
          '1. Locate the incoming report in Settings → Moderation ("report a community leader"), Applications → Leadership Applications, or official support email.\n2. Assign a dedicated Staff Investigator and open a Case Reference ID (format: #LD-YYYY-XX, e.g., #LD-2026-01).\n3. Send an initial acknowledgement to the claimant confirming the matter is under formal review under Clause 6.5 of the Community Leader Agreement. Never promise removal before auditing facts.',
      },
      {
        stage:
          'Stage 2 — Protective Pause ("Under Investigation" & Broadcast Freeze)',
        timeline: 'Day 0 – Day 1 (If Contested or Risk of Retaliation)',
        adminRoute: '/admin/communities (Inspect Hub → Dispute, Pause & Handover)',
        instructions:
          '1. Open Communities → Community List, click the disputed Community Hub to open its Audit Record, and click "Dispute, Pause & Handover" under the Leadership card.\n2. Select "🟠 Pause & Place Under Investigation (Freeze Leader Broadcasts)", enter your Case ID (#LD-YYYY-XX), and click Execute.\n3. Effect: Sets both the Community and Incumbent Leader status to "under investigation" and pauses the Leader\'s broadcast button so they cannot send angry or retaliatory broadcasts — while keeping all local High Street businesses, storefronts, and resident feeds operating normally with zero revenue disruption.',
      },
      {
        stage:
          'Stage 3 — Dual Verification Audit (Verify Challenger + Audit Incumbent Milestones)',
        timeline: 'Days 1 – 3',
        adminRoute: '/admin/communities  •  /admin/audit-log  •  /admin/financials',
        instructions:
          'A. VERIFY THE CHALLENGER (PERSON 2):\n• Require official proof of civic authority: an email from an official .gov.uk / Parish or Community Council clerk domain PLUS signed/published council meeting minutes resolving to request official representation on My Community Hub.\n• If Person 2 is simply another private individual trying to take over a profitable town without official council mandate or misconduct proof, prepare for Outcome C (Dismissal).\n\nB. AUDIT THE INCUMBENT LEADER (PERSON 1) AGAINST AGREEMENT v2.0 THRESHOLDS:\n• 14-Day Initial Setup (Clause 2.2): Did they complete their Community About profile and KYC-verified Stripe Connect?\n• 6-Month High Street Threshold (Clause 6.1): If leading for 6+ months, have they onboarded at least 6 paying local businesses?\n• 1-Year Growth Threshold (Clause 6.2): If leading for 12+ months, does the hub maintain at least 50 active registered members?\n• Conduct & Safety Audit (Clause 6.3): Check Settings → Audit Log and Moderation for any broadcast abuse, political misuse, or failure to relay emergency alerts.',
      },
      {
        stage:
          'Stage 4 — Mandatory Dual-Party Consultation & Optional Resident Poll',
        timeline: 'Days 3 – 7',
        adminRoute: '/admin/partner-mailer  •  In-App Community Polls',
        instructions:
          '1. Under Clause 6.5, the Investigator MUST consult both Person 1 (Incumbent) and Person 2 (Verified Council/Challenger) before any final decision is reached.\n2. Present the Co-Governance option (Clause 4.2) first: explain that Person 1 can continue managing commercial High Street growth while the Council receives official Civic Co-Governance access for Announcements, News, Polls, and Emergency Plans at zero cost.\n3. Optional Democratic Trigger (Clause 6.4): Only if there is credible resident dissatisfaction with Person 1 and Co-Governance is refused, run a 7-day verified In-App Community Confidence Poll restricted to geofenced local residents.',
      },
      {
        stage: 'Stage 5 — Apply the Three-Outcome Resolution Matrix',
        timeline: 'Day 7 (Written Determination)',
        adminRoute: '/admin/terms-and-conditions (Community Leader Agreement v2.0)',
        instructions:
          'Select the exact contractual outcome based on Stages 3 & 4:\n\n• OUTCOME A — CO-GOVERNANCE (DEFAULT WHEN PERSON 1 MET ALL TARGETS & RULES):\nUnder Clause 4.1, because Person 1 built the hub in good faith and met the 6-month (6+ paying shops) / 1-year (50+ members) milestones, Person 1 RETAINS their Leadership seat and 70% commercial revenue share. Under Clause 4.2, grant the verified Community Council mandatory "Civic Council Representative" Co-Governance access (Announcements, News, Polls & CEAP Emergency Plans).\n\n• OUTCOME B — 30-DAY LEADERSHIP HANDOVER (NON-PERFORMANCE, BREACH, OR POLL VOTE):\nIf Person 1 failed the 6-month / 1-year performance milestones, lost a Clause 6.4 resident confidence poll, or mutually agreed to step aside, issue formal 30 Days\' Written Notice of Leadership Transition under Clause 10.1 (or immediate termination under Clause 10.2 for fraud, unlawful activity, or severe broadcast/safety breach).\n\n• OUTCOME C — CLAIM DISMISSED:\nIf the challenger failed to prove official civic authority and Person 1 is in good standing, dismiss the claim in writing and restore Person 1 to active status immediately.',
      },
      {
        stage:
          'Stage 6 — 10-Day Written Appeal Window & Financial / Stripe Cut-Off Check',
        timeline: 'Days 7 – 17 (Appeals)  •  Day 30 (Handover Cut-Off)',
        adminRoute: '/admin/financials',
        instructions:
          '1. 10-Day Appeal Right (Clause 7.1): If Outcome B (Removal/Handover) was issued, allow 10 calendar days for Person 1 to submit a written appeal. Escalate any timely appeal to the Platform Owner / Senior Admin for final sign-off (Clause 7.2).\n2. Financial Reconciliation (Clause 10.3 & Financial Payout Terms v2.0): Verify in Team Management → Financials that Person 1 receives 100% of their earned 70% net revenue share on business subscriptions collected UP TO the effective handover date (Day 30). From Day 31 onwards, future renewals accrue to the incoming verified Leader.',
      },
      {
        stage:
          'Stage 7 — Execute Atomic Resolution in Admin Console & Archive Forensic Report',
        timeline: 'Completion Day',
        adminRoute: '/admin/communities  •  /admin/audit-log',
        instructions:
          'Open Communities → Community List → Click the Community Hub → Click "Dispute, Pause & Handover" and execute the approved resolution:\n\n• For Outcome A (Co-Governance): Choose "🤝 Co-Governance", pick the verified Council account, enter Case #LD-YYYY-XX summary, and click Execute.\n• For Outcome B (Full Swap): Choose "🔄 Official Leader Swap", pick the verified incoming Leader account, enter Case #LD-YYYY-XX summary, and click Execute. This atomically reverts Person 1 to a free Personal Resident Account (revoking back-office/broadcast powers and stamping previousLeadershipEndedAt), appoints Person 2 as President, keeps leaderCount accurate, notifies both parties, and logs the permanent Audit Trail.\n• For Outcome C (Dismissal): Choose "✅ Clear Investigation & Restore Active Leadership", enter Case #LD-YYYY-XX closure notes, and click Execute.\n\nFinally, verify the permanent record in Settings → Audit Log.',
      },
    ],
  },
  {
    id: 'sop-02-moderation-escalation',
    code: 'SOP-02',
    title: 'Content Moderation, Member Suspension & Law Enforcement Escalation',
    department: 'Trust, Safety & Compliance',
    legalReference: 'Standard Terms & Conditions • Guidelines • UK GDPR',
    summary:
      'Step-by-step protocol for reviewing flagged posts, issuing formal member warnings or suspensions, and handling verified Police Liaison / statutory law enforcement requests.',
    steps: [
      {
        stage: 'Stage 1 — Inspect Flagged Content',
        timeline: 'Within 12 Hours of Flag',
        adminRoute: '/admin/moderation',
        instructions:
          'Open Settings → Moderation, click Inspect on the reported item, review the original post/comment and reporter reason, and check the author\'s prior offenseCount in Users → Active Directory.',
      },
      {
        stage: 'Stage 2 — Apply Graduated Enforcement Action',
        timeline: 'Same Day',
        adminRoute: '/admin/moderation  •  /admin/manage-users',
        instructions:
          '1st Minor Breach: Remove content & issue Warning.\nRepeated or Serious Harassment/Scam: Remove content & set User Status to "suspended" in Users → Active Directory (automatically revoking broadcast permissions).',
      },
      {
        stage: 'Stage 3 — Statutory Law Enforcement Escalation',
        timeline: 'Immediate for Crime / Public Safety Threats',
        adminRoute: '/admin/law-enforcement  •  /admin/applications/police-liaison',
        instructions:
          'Where credible criminal activity or immediate risk to life is identified, preserve the Forensic Audit Record (do not hard-delete raw database evidence) and coordinate through Settings → Law Enforcement with verified UK Police Liaison officers.',
      },
    ],
  },
];

const accountTypes = [
  { type: 'personal', title: 'Personal Users', icon: Youtube },
  { type: 'business', title: 'Business Owners', icon: Youtube },
  { type: 'leader', title: 'Community Leaders', icon: Youtube },
  { type: 'regional', title: 'Regional Authorities', icon: Youtube },
  { type: 'enterprise', title: 'Enterprise Partners', icon: Youtube },
  { type: 'national', title: 'National Advertisers', icon: Youtube },
];

function extractYoutubeId(url: string): string {
  const trimmed = (url || '').trim();
  const match = trimmed.match(
    /(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : trimmed.slice(0, 11);
}

function formatSopPlainText(manual: StaffSopManual): string {
  const lines = [
    `${manual.code}: ${manual.title}`,
    `Department: ${manual.department}`,
    `Legal Authority: ${manual.legalReference}`,
    '',
    manual.summary,
    '',
    ...manual.steps.map(
      (s) =>
        `=== ${s.stage} (${s.timeline}) ===\nConsole Route: ${s.adminRoute}\n${s.instructions}\n`
    ),
  ];
  return lines.join('\n');
}

function printSopManualA4Pdf(manual: StaffSopManual) {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=960,height=1100');
  if (!win) return;

  const esc = (s: string) =>
    (s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const stepsHtml = manual.steps
    .map(
      (st) => `
      <div class="step">
        <div class="step-head">
          <span class="stage">${esc(st.stage)}</span>
          <span class="timeline">${esc(st.timeline)}</span>
        </div>
        <div class="route">Admin Console Path: <code>${esc(st.adminRoute)}</code></div>
        <div class="body">${esc(st.instructions).replace(/\n/g, '<br/>')}</div>
      </div>
    `
    )
    .join('');

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${esc(manual.code)} — ${esc(manual.title)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #0f172a; line-height: 1.5; margin: 0; }
    .banner { background: linear-gradient(135deg, #0f172a, #065f46); color: #fff; padding: 20px 24px; border-radius: 12px; margin-bottom: 18px; }
    .badge { display: inline-block; background: #10b981; color: #052e16; font-weight: 900; font-size: 11px; padding: 3px 9px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.08em; }
    h1 { margin: 8px 0 6px; font-size: 20px; line-height: 1.25; }
    .meta { font-size: 11px; opacity: 0.9; }
    .summary { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #059669; padding: 12px 16px; border-radius: 8px; font-size: 12.5px; margin-bottom: 16px; }
    .step { border: 1px solid #cbd5e1; border-radius: 10px; padding: 13px 16px; margin-bottom: 12px; page-break-inside: avoid; }
    .step-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 6px; }
    .stage { font-weight: 800; font-size: 13.5px; color: #0f172a; }
    .timeline { font-size: 11px; font-weight: 700; color: #047857; background: #ecfdf5; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
    .route { font-size: 11px; color: #475569; margin-bottom: 8px; }
    code { background: #f1f5f9; padding: 1px 6px; border-radius: 4px; font-size: 10.5px; }
    .body { font-size: 12px; color: #1e293b; }
    .footer { margin-top: 18px; text-align: center; font-size: 10.5px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="banner">
    <span class="badge">${esc(manual.code)} • ${esc(manual.department)}</span>
    <h1>${esc(manual.title)}</h1>
    <div class="meta">Authority: ${esc(manual.legalReference)}</div>
  </div>
  <div class="summary">${esc(manual.summary)}</div>
  ${stepsHtml}
  <div class="footer">My Community Hub — Internal Staff &amp; Investigator Standard Operating Procedure • Printed ${new Date().toLocaleDateString('en-GB')}</div>
  <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
</body>
</html>`);
  win.document.close();
}

const CopyIdButton = ({ id }: { id: string }) => {
  const [copied, setCopied] = React.useState(false);
  const { toast } = useToast();

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopied(true);
    toast({
      title: 'ID Copied',
      description: 'Resource ID has been copied to clipboard.',
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-6 w-6 text-muted-foreground hover:text-primary"
      onClick={handleCopy}
      title="Copy Resource ID"
    >
      {copied ? (
        <Check className="h-3 w-3 text-green-500" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </Button>
  );
};

export default function InstructionManualsAndSopPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();

  // --- SOP MANUALS STATE ---
  const sopQuery = useMemoFirebase(
    () => (db ? query(collection(db, 'platform_sop_manuals')) : null),
    [db]
  );
  const { data: customSopDocs } = useCollection<StaffSopManual>(sopQuery);

  const mergedSops = React.useMemo(() => {
    const byId = new Map<string, StaffSopManual>();
    for (const b of BUILTIN_STAFF_SOP_MANUALS) {
      byId.set(b.id, b);
    }
    for (const c of customSopDocs || []) {
      if (c?.id && c?.title) {
        byId.set(c.id, c);
      }
    }
    return Array.from(byId.values()).sort((a, b) =>
      (a.code || '').localeCompare(b.code || '')
    );
  }, [customSopDocs]);

  const [selectedSopId, setSelectedSopId] = React.useState<string>(
    BUILTIN_STAFF_SOP_MANUALS[0].id
  );
  const [copiedSopId, setCopiedSopId] = React.useState<string | null>(null);

  // Create / Edit SOP Modal State
  const [isSopModalOpen, setIsSopModalOpen] = React.useState(false);
  const [sopDraft, setSopDraft] = React.useState<StaffSopManual>(
    BUILTIN_STAFF_SOP_MANUALS[0]
  );
  const [isSavingSop, setIsSavingSop] = React.useState(false);

  const activeSop =
    mergedSops.find((m) => m.id === selectedSopId) || mergedSops[0];

  const openEditSop = (manual?: StaffSopManual) => {
    if (manual) {
      setSopDraft(JSON.parse(JSON.stringify(manual)));
    } else {
      const nextNum = String(mergedSops.length + 1).padStart(2, '0');
      setSopDraft({
        id: `sop-custom-${Date.now()}`,
        code: `SOP-${nextNum}`,
        title: '',
        department: 'Platform Operations',
        legalReference: 'Global Terms & Conditions',
        summary: '',
        steps: [
          {
            stage: 'Stage 1 — Intake & Verification',
            timeline: 'Day 0',
            adminRoute: '/admin/dashboard',
            instructions: '',
          },
        ],
      });
    }
    setIsSopModalOpen(true);
  };

  const handleSaveSop = async () => {
    if (!db || !sopDraft.title.trim()) return;
    setIsSavingSop(true);
    try {
      await setDoc(
        doc(db, 'platform_sop_manuals', sopDraft.id),
        {
          ...sopDraft,
          updatedAt: serverTimestamp(),
          updatedBy: user?.uid || 'platform_admin',
        },
        { merge: true }
      );
      setSelectedSopId(sopDraft.id);
      setIsSopModalOpen(false);
      toast({
        title: 'Staff SOP Manual Saved!',
        description: `${sopDraft.code}: ${sopDraft.title} is now live for staff reference.`,
      });
    } catch (err: any) {
      toast({
        title: 'Save Failed',
        description: err?.message || 'Could not save SOP manual.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingSop(false);
    }
  };

  // --- YOUTUBE WALKTHROUGH VIDEOS STATE ---
  const [isSaving, setIsSaving] = React.useState(false);
  const [newVideoUrl, setNewVideoUrl] = React.useState('');
  const [newVideoTitle, setNewVideoTitle] = React.useState('');
  const [activeAccountType, setActiveAccountType] = React.useState<
    string | null
  >(null);
  const [editingVideo, setEditingVideo] = React.useState<VideoResource | null>(
    null
  );
  const [previewVideo, setPreviewVideo] = React.useState<VideoResource | null>(
    null
  );
  const [videoToDelete, setVideoToDelete] =
    React.useState<VideoResource | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const videoQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, 'video_resources'), orderBy('createdAt', 'asc'));
  }, [db]);

  const { data: videos, isLoading } = useCollection<VideoResource>(videoQuery);

  const handleSaveVideo = async () => {
    if (!newVideoUrl || !newVideoTitle || !activeAccountType) {
      toast({
        title: 'Missing Fields',
        description: 'Please provide both a title and a valid YouTube URL.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      if (db) {
        const docId = editingVideo?.id || crypto.randomUUID();
        const videoId = extractYoutubeId(newVideoUrl);
        await setDoc(
          doc(db, 'video_resources', docId),
          {
            title: newVideoTitle.trim(),
            youtubeUrl: newVideoUrl.trim(),
            videoId,
            accountType: activeAccountType,
            ...(editingVideo ? {} : { createdAt: serverTimestamp() }),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        toast({
          title: editingVideo ? 'Video Updated' : 'Video Added',
          description: 'The instructional guide has been saved.',
        });
        setNewVideoUrl('');
        setNewVideoTitle('');
        setActiveAccountType(null);
        setEditingVideo(null);
        setIsSaving(false);
        return;
      }

      const result = await saveVideoResourceAction({
        id: editingVideo?.id,
        title: newVideoTitle,
        youtubeUrl: newVideoUrl,
        accountType: activeAccountType as any,
      });

      if (result.success) {
        toast({
          title: editingVideo ? 'Video Updated' : 'Video Added',
          description: 'The instructional guide has been saved.',
        });
        setNewVideoUrl('');
        setNewVideoTitle('');
        setActiveAccountType(null);
        setEditingVideo(null);
      } else {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err?.message || 'Failed to save video guide.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!videoToDelete) return;
    setIsDeleting(true);
    try {
      if (db) {
        await deleteDoc(doc(db, 'video_resources', videoToDelete.id));
        toast({
          title: 'Video Removed',
          description: `"${videoToDelete.title}" has been deleted.`,
        });
        setVideoToDelete(null);
        setIsDeleting(false);
        return;
      }
      const result = await deleteVideoResourceAction(videoToDelete.id);
      if (result.success) {
        toast({
          title: 'Video Removed',
          description: `"${videoToDelete.title}" has been deleted.`,
        });
        setVideoToDelete(null);
      } else {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditClick = (video: VideoResource) => {
    setEditingVideo(video);
    setNewVideoTitle(video.title);
    setNewVideoUrl(video.youtubeUrl);
    setActiveAccountType(video.accountType);
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight font-headline flex items-center gap-2.5">
            <BookOpen className="h-8 w-8 text-primary" />
            Instruction Manuals &amp; Investigator SOPs
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Step-by-step Standard Operating Procedures for Staff Investigators alongside user-facing YouTube walkthrough guides.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => openEditSop()}
            className="font-bold gap-1.5"
          >
            <PlusCircle className="h-4 w-4 text-primary" />
            New Staff SOP Manual
          </Button>
          <Button asChild variant="secondary" className="font-bold gap-1.5">
            <Link href="/admin/terms-and-conditions">
              <FileText className="h-4 w-4" />
              Legal T&amp;Cs (v2.0)
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="staff-sops" className="space-y-6">
        <TabsList className="grid w-full max-w-xl grid-cols-2">
          <TabsTrigger value="staff-sops" className="font-bold text-xs gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
            Staff &amp; Investigator SOPs ({mergedSops.length})
          </TabsTrigger>
          <TabsTrigger value="video-guides" className="font-bold text-xs gap-1.5">
            <Video className="h-3.5 w-3.5 text-primary" />
            User Video Walkthroughs ({videos?.length || 0})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: STAFF & INVESTIGATOR SOP MANUALS */}
        <TabsContent value="staff-sops" className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {mergedSops.map((m) => (
              <Button
                key={m.id}
                type="button"
                size="sm"
                variant={m.id === activeSop?.id ? 'default' : 'outline'}
                onClick={() => setSelectedSopId(m.id)}
                className="font-bold text-xs gap-1.5"
              >
                <Badge
                  variant="secondary"
                  className="text-[10px] font-black px-1.5 py-0"
                >
                  {m.code}
                </Badge>
                <span className="truncate max-w-[260px]">{m.title}</span>
              </Button>
            ))}
          </div>

          {activeSop && (
            <Card className="border-2 border-primary/20 shadow-md overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-emerald-500 text-slate-950 font-black text-xs">
                        {activeSop.code}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-white/30 text-white text-xs"
                      >
                        {activeSop.department}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl sm:text-2xl font-black text-white">
                      {activeSop.title}
                    </CardTitle>
                    <p className="text-xs text-emerald-200/90 font-medium">
                      <strong>Governing Legal Authority:</strong>{' '}
                      {activeSop.legalReference}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="font-bold text-xs gap-1.5"
                      onClick={() => printSopManualA4Pdf(activeSop)}
                    >
                      <Printer className="h-3.5 w-3.5 text-primary" />
                      Print / Save A4 PDF
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-bold text-xs gap-1.5"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(formatSopPlainText(activeSop))
                          .then(() => {
                            setCopiedSopId(activeSop.id);
                            setTimeout(() => setCopiedSopId(null), 2000);
                            toast({
                              title: 'SOP Manual Copied!',
                              description: 'Ready to paste or share with staff.',
                            });
                          });
                      }}
                    >
                      {copiedSopId === activeSop.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy Manual
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-bold text-xs gap-1.5"
                      onClick={() => openEditSop(activeSop)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit SOP
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs sm:text-sm text-foreground leading-relaxed">
                  <strong>Purpose &amp; Scope:</strong> {activeSop.summary}
                </div>

                <div className="space-y-4">
                  {activeSop.steps.map((st, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border bg-card p-4 sm:p-5 space-y-2.5 shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          <h3 className="font-black text-sm sm:text-base text-foreground">
                            {st.stage}
                          </h3>
                        </div>
                        <Badge
                          variant="secondary"
                          className="self-start sm:self-auto text-[11px] font-bold"
                        >
                          ⏱️ {st.timeline}
                        </Badge>
                      </div>

                      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-foreground">
                          Admin Console Tool:
                        </span>
                        <code className="bg-muted px-2 py-0.5 rounded font-mono text-[11px] text-primary">
                          {st.adminRoute}
                        </code>
                      </div>

                      <p className="text-xs sm:text-sm text-foreground/90 whitespace-pre-line leading-relaxed pt-1">
                        {st.instructions}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>

              <CardFooter className="bg-muted/30 border-t px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  Ready to execute a leadership pause, co-governance setup, or handover?
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline" className="text-xs font-bold">
                    <Link href="/admin/audit-log">
                      View Forensic Audit Log <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild size="sm" className="text-xs font-bold">
                    <Link href="/admin/communities">
                      Open Communities Console <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardFooter>
            </Card>
          )}
        </TabsContent>

        {/* TAB 2: USER VIDEO WALKTHROUGHS */}
        <TabsContent value="video-guides" className="space-y-6">
          <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-900">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertTitle>Developer &amp; Linking Info</AlertTitle>
            <AlertDescription>
              Each video has a unique <strong>Resource ID</strong>. Use these IDs to trigger specific walkthroughs from context-sensitive help buttons throughout the app.
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {accountTypes.map((acc) => {
              const accountVideos =
                videos?.filter((v) => v.accountType === acc.type) || [];

              return (
                <Card key={acc.type} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <acc.icon className="h-5 w-5 text-primary" />
                      </div>
                      <CardTitle className="text-xl">{acc.title}</CardTitle>
                    </div>
                    <CardDescription>
                      Walkthroughs for {acc.title.toLowerCase()}.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    {isLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin opacity-20" />
                      </div>
                    ) : accountVideos.length > 0 ? (
                      <div className="space-y-3">
                        {accountVideos.map((video) => (
                          <div
                            key={video.id}
                            className="flex flex-col gap-1 p-2 rounded-md bg-muted/50 border group"
                          >
                            <div className="flex items-center justify-between">
                              <div
                                className="flex items-center gap-2 overflow-hidden hover:text-primary transition-colors text-left flex-1 cursor-pointer"
                                onClick={() => setPreviewVideo(video)}
                              >
                                <PlayCircle className="h-4 w-4 text-primary shrink-0" />
                                <span className="text-xs font-bold truncate">
                                  {video.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-primary"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditClick(video);
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setVideoToDelete(video);
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                            <div className="flex items-center justify-between px-6">
                              <span className="text-[10px] font-mono text-muted-foreground truncate">
                                ID: {video.id}
                              </span>
                              <CopyIdButton id={video.id} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 border-2 border-dashed rounded-lg bg-muted/30">
                        <PlayCircle className="h-10 w-10 text-muted-foreground/20 mx-auto" />
                        <p className="text-xs text-muted-foreground italic mt-2">
                          No videos linked yet
                        </p>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="pt-4 border-t bg-muted/10">
                    <Dialog
                      open={activeAccountType === acc.type}
                      onOpenChange={(open) => {
                        if (!open) {
                          setActiveAccountType(null);
                          setEditingVideo(null);
                          setNewVideoTitle('');
                          setNewVideoUrl('');
                        } else {
                          setActiveAccountType(acc.type);
                        }
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button variant="outline" className="w-full">
                          <PlusCircle className="mr-2 h-4 w-4" /> Add Video Link
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>
                            {editingVideo ? 'Edit' : 'Add'} Video Guide:{' '}
                            {acc.title}
                          </DialogTitle>
                          <DialogDescription>
                            Paste a YouTube URL to{' '}
                            {editingVideo ? 'update this' : 'link a new'}{' '}
                            instructional guide.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="video-title">Video Title</Label>
                            <Input
                              id="video-title"
                              placeholder="e.g., How to set up your business profile"
                              value={newVideoTitle}
                              onChange={(e) => setNewVideoTitle(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="video-url">YouTube URL</Label>
                            <Input
                              id="video-url"
                              placeholder="https://youtu.be/..."
                              value={newVideoUrl}
                              onChange={(e) => setNewVideoUrl(e.target.value)}
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button variant="outline">Cancel</Button>
                          </DialogClose>
                          <Button
                            onClick={handleSaveVideo}
                            disabled={
                              isSaving || !newVideoUrl || !newVideoTitle
                            }
                          >
                            {isSaving && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {editingVideo ? 'Save Changes' : 'Save Guide'}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* CREATE / EDIT STAFF SOP MODAL */}
      <Dialog open={isSopModalOpen} onOpenChange={setIsSopModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-black text-lg">
              Edit / Create Staff SOP Manual
            </DialogTitle>
            <DialogDescription>
              Saved directly to <code>platform_sop_manuals</code> for staff and investigators.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">SOP Code</Label>
                <Input
                  value={sopDraft.code}
                  onChange={(e) =>
                    setSopDraft((p) => ({ ...p, code: e.target.value }))
                  }
                  placeholder="SOP-03"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs font-bold">Department</Label>
                <Input
                  value={sopDraft.department}
                  onChange={(e) =>
                    setSopDraft((p) => ({ ...p, department: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Manual Title</Label>
              <Input
                value={sopDraft.title}
                onChange={(e) =>
                  setSopDraft((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Protocol title..."
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Legal / Policy Reference</Label>
              <Input
                value={sopDraft.legalReference}
                onChange={(e) =>
                  setSopDraft((p) => ({
                    ...p,
                    legalReference: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Summary &amp; Scope</Label>
              <Textarea
                rows={3}
                value={sopDraft.summary}
                onChange={(e) =>
                  setSopDraft((p) => ({ ...p, summary: e.target.value }))
                }
              />
            </div>

            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-black uppercase tracking-wider">
                  Step-by-Step Stages ({sopDraft.steps.length})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs font-bold"
                  onClick={() =>
                    setSopDraft((p) => ({
                      ...p,
                      steps: [
                        ...p.steps,
                        {
                          stage: `Stage ${p.steps.length + 1} — `,
                          timeline: 'Day 1',
                          adminRoute: '/admin/communities',
                          instructions: '',
                        },
                      ],
                    }))
                  }
                >
                  + Add Stage
                </Button>
              </div>

              {sopDraft.steps.map((step, sIdx) => (
                <div
                  key={sIdx}
                  className="p-3 rounded-xl border bg-muted/20 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <Input
                      className="sm:col-span-6 h-8 text-xs font-bold"
                      value={step.stage}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSopDraft((p) => ({
                          ...p,
                          steps: p.steps.map((it, i) =>
                            i === sIdx ? { ...it, stage: val } : it
                          ),
                        }));
                      }}
                      placeholder="Stage heading..."
                    />
                    <Input
                      className="sm:col-span-3 h-8 text-xs"
                      value={step.timeline}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSopDraft((p) => ({
                          ...p,
                          steps: p.steps.map((it, i) =>
                            i === sIdx ? { ...it, timeline: val } : it
                          ),
                        }));
                      }}
                      placeholder="Timeline..."
                    />
                    <div className="sm:col-span-3 flex gap-1">
                      <Input
                        className="h-8 text-xs font-mono"
                        value={step.adminRoute}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSopDraft((p) => ({
                            ...p,
                            steps: p.steps.map((it, i) =>
                              i === sIdx ? { ...it, adminRoute: val } : it
                            ),
                          }));
                        }}
                        placeholder="/admin/..."
                      />
                      {sopDraft.steps.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive shrink-0"
                          onClick={() =>
                            setSopDraft((p) => ({
                              ...p,
                              steps: p.steps.filter((_, i) => i !== sIdx),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <Textarea
                    rows={4}
                    className="text-xs"
                    value={step.instructions}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSopDraft((p) => ({
                        ...p,
                        steps: p.steps.map((it, i) =>
                          i === sIdx ? { ...it, instructions: val } : it
                        ),
                      }));
                    }}
                    placeholder="Detailed investigator instructions..."
                  />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSopModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveSop}
              disabled={isSavingSop || !sopDraft.title.trim()}
              className="font-bold"
            >
              {isSavingSop && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Staff SOP Manual
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={!!previewVideo}
        onOpenChange={(open) => !open && setPreviewVideo(null)}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewVideo?.title}</DialogTitle>
            <DialogDescription>
              Previewing internal guide for {previewVideo?.accountType} accounts.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <AspectRatio
              ratio={16 / 9}
              className="bg-muted rounded-lg overflow-hidden"
            >
              {previewVideo?.videoId && (
                <iframe
                  src={`https://www.youtube.com/embed/${previewVideo.videoId}`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
            </AspectRatio>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Close Preview</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!videoToDelete}
        onOpenChange={(open) => !open && setVideoToDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Video Guide?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{' '}
              <strong>&ldquo;{videoToDelete?.title}&rdquo;</strong>? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setVideoToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Resource
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
