"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Scale,
  Lock,
  Unlock,
  Printer,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Building2,
  User,
  Mail,
  Phone,
  FileText,
  PlusCircle,
  Loader2,
  ExternalLink,
  Gavel,
  Users,
  Briefcase,
  Megaphone,
  Vote,
  AlertTriangle,
  History,
  MessageSquarePlus,
  Link2,
} from "lucide-react";
import {
  collection,
  doc,
  query,
  where,
  updateDoc,
  writeBatch,
  deleteField,
  serverTimestamp,
  addDoc,
} from "firebase/firestore";
import { format, addDays, differenceInMonths, differenceInDays } from "date-fns";

import { useFirestore, useUser, useDoc, useCollection, useMemoFirebase } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const MASTER_OWNER_EMAIL = "allan_jamieson@outlook.com";

const NOTE_CATEGORIES = [
  { value: "Claimant Verification / Call", label: "📞 Claimant Verification / Call" },
  { value: "Incumbent Leader Contact", label: "🗣️ Incumbent Leader Contact / Response" },
  { value: "Independent Credential Check", label: "🔎 Independent Credential / Council Minutes Check" },
  { value: "Milestone & Financial Review", label: "📊 Milestone, Stripe & Conduct Review" },
  { value: "Supporting Evidence Record", label: "📎 Supporting Evidence / Document Record" },
  { value: "Legal & Appeal Assessment", label: "⚖️ Legal Assessment / 10-Day Appeal Review" },
  { value: "General Investigation Note", label: "📝 General Investigation Note" },
];

const INVESTIGATION_STAGES = [
  {
    num: 1,
    title: "Stage 1 — Verify Claimant Identity & Local Credentials",
    desc: "Contact the claimant (personal Outlook/Gmail/Yahoo emails are normal for Community Councils), verify published minutes/role/referees, and record findings in Case Notes.",
  },
  {
    num: 2,
    title: "Stage 2 — Interim Safeguard & Broadcast Freeze Decision",
    desc: "Decide whether to temporarily pause the incumbent leader's broadcast permissions while keeping local businesses and resident feeds operating normally.",
  },
  {
    num: 3,
    title: "Stage 3 — Audit Tenure, 6-Month / 1-Year Milestones & Conduct",
    desc: "Review live community metrics (6 paying businesses at 6 months; 50 active members at 12 months), Stripe verification, and recent announcements.",
  },
  {
    num: 4,
    title: "Stage 4 — Determine Legal Track or Launch Resident Confidence Poll",
    desc: "Select Track A (Compliant Leader retains 70% share + Council Co-Governance), Track B (Non-performance/breach handover), launch a 7-day Resident Confidence Poll, or Dismiss Claim.",
  },
  {
    num: 5,
    title: "Stage 5 — Serve 30-Day Written Notice & 10-Day Appeal Window",
    desc: "For Track B handovers (non-fraud), log service of the 30-day notice, track the mandatory 10-day appeal deadline, and record any written appeal.",
  },
  {
    num: 6,
    title: "Stage 6 — Execute Atomic Governance Action & 70% Stripe Cut-Off",
    desc: "Execute Council Co-Governance, Atomic Leader Swap (reverting Person 1 to a free Personal Account), Revocation, or Dismissal directly from this ticket.",
  },
  {
    num: 7,
    title: "Stage 7 — Final Case Sign-Off, Lock Release & Sealed Archive",
    desc: "Confirm audit completeness, release temporary investigation locks, and seal the legal dossier for PDF archival.",
  },
];

function toDateSafe(d: any): Date {
  if (!d) return new Date(0);
  if (d instanceof Date) return d;
  if (typeof d?.toDate === "function") return d.toDate();
  if (typeof d === "object" && ("seconds" in d || "_seconds" in d)) {
    return new Date(Number(d.seconds ?? d._seconds) * 1000);
  }
  const parsed = new Date(d);
  return !isNaN(parsed.getTime()) ? parsed : new Date(0);
}

export default function SingleLegalInvestigationCasePage() {
  const params = useParams();
  const caseId = String(params?.caseId || "");
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(
    () => (user && db ? doc(db, "users", user.uid) : null),
    [user, db]
  );
  const { data: userProfile, isLoading: profileLoading } = useDoc<any>(userProfileRef);

  const isOwner = React.useMemo(() => {
    const email = user?.email?.toLowerCase().trim();
    const role = userProfile?.role?.toLowerCase?.() || "";
    return email === MASTER_OWNER_EMAIL || role === "owner";
  }, [user, userProfile]);

  const isLegalInvestigatorUser = React.useMemo(() => {
    if (!user) return false;
    const role = userProfile?.role?.toLowerCase?.() || "";
    return (
      isOwner ||
      role === "investigator" ||
      userProfile?.permissions?.viewLegalInvestigations === true ||
      userProfile?.permissions?.actionLegalInvestigator === true
    );
  }, [user, userProfile, isOwner]);

  const caseRef = useMemoFirebase(
    () => (db && caseId && isLegalInvestigatorUser ? doc(db, "legal_investigations", caseId) : null),
    [db, caseId, isLegalInvestigatorUser]
  );
  const { data: caseDoc, isLoading: caseLoading } = useDoc<any>(caseRef);

  const targetCommId = caseDoc?.targetCommunityId || null;

  const commRef = useMemoFirebase(
    () => (db && targetCommId && isLegalInvestigatorUser ? doc(db, "communities", targetCommId) : null),
    [db, targetCommId, isLegalInvestigatorUser]
  );
  const { data: liveCommunity } = useDoc<any>(commRef);

  const usersQuery = useMemoFirebase(
    () => (db && isLegalInvestigatorUser ? query(collection(db, "users")) : null),
    [db, isLegalInvestigatorUser]
  );
  const { data: allUsers } = useCollection<any>(usersQuery);

  const businessesQuery = useMemoFirebase(
    () =>
      db && targetCommId && isLegalInvestigatorUser
        ? query(collection(db, "businesses"), where("primaryCommunityId", "==", targetCommId))
        : null,
    [db, targetCommId, isLegalInvestigatorUser]
  );
  const { data: communityBusinesses } = useCollection<any>(businessesQuery);

  const announcementsQuery = useMemoFirebase(
    () =>
      db && targetCommId && isLegalInvestigatorUser
        ? query(collection(db, "announcements"), where("communityId", "==", targetCommId))
        : null,
    [db, targetCommId, isLegalInvestigatorUser]
  );
  const { data: communityAnnouncements } = useCollection<any>(announcementsQuery);

  const pollsQuery = useMemoFirebase(
    () =>
      db && targetCommId && isLegalInvestigatorUser
        ? query(collection(db, "communities", targetCommId, "polls"))
        : null,
    [db, targetCommId, isLegalInvestigatorUser]
  );
  const { data: communityPolls } = useCollection<any>(pollsQuery);

  // Investigator Notes composer state
  const [noteCategory, setNoteCategory] = React.useState<string>("Claimant Verification / Call");
  const [noteStageTag, setNoteStageTag] = React.useState<string>("current");
  const [noteEvidenceUrl, setNoteEvidenceUrl] = React.useState<string>("");
  const [noteContent, setNoteContent] = React.useState<string>("");
  const [noteFilter, setNoteFilter] = React.useState<string>("ALL");
  const [isSavingNote, setIsSavingNote] = React.useState(false);

  // Workflow & Execution state
  const [isBusy, setIsBusy] = React.useState(false);
  const [appealNotesInput, setAppealNotesInput] = React.useState("");
  const [incomingUserSearch, setIncomingUserSearch] = React.useState("");
  const [selectedIncomingUserId, setSelectedIncomingUserId] = React.useState("");
  const [executionMode, setExecutionMode] = React.useState<
    "co_governance" | "swap_leader" | "revoke_to_personal" | "dismiss_restore"
  >("co_governance");
  const [executionNotes, setExecutionNotes] = React.useState("");
  const [closingSummary, setClosingSummary] = React.useState("");

  // Sync appeal notes input when caseDoc loads
  React.useEffect(() => {
    if (caseDoc?.appealReceivedNotes && !appealNotesInput) {
      setAppealNotesInput(caseDoc.appealReceivedNotes);
    }
  }, [caseDoc?.appealReceivedNotes, appealNotesInput]);

  const actorName = React.useMemo(
    () => userProfile?.name || user?.displayName || user?.email || "Legal Investigator",
    [userProfile, user]
  );

  // Live Incumbent Leader lookup
  const liveIncumbent = React.useMemo(() => {
    if (!allUsers) return null;
    if (targetCommId) {
      const found = allUsers.find((u: any) => {
        const directRole = (u.role || "").toLowerCase();
        const scopedRole = (u.communityRoles?.[targetCommId]?.role || "").toLowerCase();
        const matchesHome =
          u.homeCommunityId === targetCommId ||
          u.primaryHomeCommunityId === targetCommId ||
          u.communityId === targetCommId;
        return (
          scopedRole === "president" ||
          scopedRole === "leader" ||
          (matchesHome && (directRole === "president" || directRole === "leader"))
        );
      });
      if (found) return found;
    }
    if (caseDoc?.incumbentLeaderSnapshot?.userId) {
      return allUsers.find((u: any) => u.id === caseDoc.incumbentLeaderSnapshot.userId) || null;
    }
    return null;
  }, [allUsers, targetCommId, caseDoc?.incumbentLeaderSnapshot?.userId]);

  // Auto-detect if Claimant has a registered user account by email
  const matchedClaimantAccount = React.useMemo(() => {
    if (!allUsers || !caseDoc?.claimant) return null;
    if (caseDoc.claimant.userId) {
      const byId = allUsers.find((u: any) => u.id === caseDoc.claimant.userId);
      if (byId) return byId;
    }
    const claimantEmail = (caseDoc.claimant.email || "").trim().toLowerCase();
    if (!claimantEmail) return null;
    return allUsers.find((u: any) => (u.email || "").trim().toLowerCase() === claimantEmail) || null;
  }, [allUsers, caseDoc?.claimant]);

  React.useEffect(() => {
    if (matchedClaimantAccount?.id && !selectedIncomingUserId) {
      setSelectedIncomingUserId(matchedClaimantAccount.id);
    }
  }, [matchedClaimantAccount?.id, selectedIncomingUserId]);

  // Live Community Member Count & Milestone Audit
  const liveAuditMetrics = React.useMemo(() => {
    if (!targetCommId || !allUsers) {
      return {
        memberCount: 0,
        businessCount: 0,
        payingBusinessCount: 0,
        tenureMonths: 0,
        meets6MonthBiz: false,
        meets1YearMembers: false,
      };
    }
    const realMembers = allUsers.filter((u: any) => {
      const email = (u.email || "").toLowerCase();
      const name = (u.name || "").toLowerCase();
      if (u.isDemo || email.includes("demo") || name.includes("demo resident")) return false;
      const inMemberOf = Array.isArray(u.memberOf) && u.memberOf.includes(targetCommId);
      const isHome =
        u.homeCommunityId === targetCommId ||
        u.primaryHomeCommunityId === targetCommId ||
        u.communityId === targetCommId;
      return inMemberOf || isHome;
    });

    const bizList = communityBusinesses || [];
    const payingBiz = bizList.filter(
      (b: any) =>
        b.subscriptionStatus === "active" ||
        b.status === "active" ||
        b.isPaid === true ||
        b.tier === "paid" ||
        b.hasStorefront === true
    );

    const createdDate = toDateSafe(
      liveCommunity?.leaderAppointedAt || liveCommunity?.createdAt || liveIncumbent?.createdAt
    );
    const tenureMonths =
      createdDate.getTime() > 0 ? Math.max(0, differenceInMonths(new Date(), createdDate)) : 0;

    return {
      memberCount: realMembers.length,
      businessCount: bizList.length,
      payingBusinessCount: payingBiz.length,
      tenureMonths,
      meets6MonthBiz: tenureMonths < 6 || payingBiz.length >= 6 || bizList.length >= 6,
      meets1YearMembers: tenureMonths < 12 || realMembers.length >= 50,
    };
  }, [targetCommId, allUsers, communityBusinesses, liveCommunity, liveIncumbent]);

  const recentIncumbentBroadcasts = React.useMemo(() => {
    if (!communityAnnouncements) return [];
    return [...communityAnnouncements]
      .sort((a: any, b: any) => toDateSafe(b.createdAt || b.date).getTime() - toDateSafe(a.createdAt || a.date).getTime())
      .slice(0, 5);
  }, [communityAnnouncements]);

  const linkedConfidencePoll = React.useMemo(() => {
    if (!communityPolls || !caseDoc?.confidencePollId) return null;
    return communityPolls.find((p: any) => p.id === caseDoc.confidencePollId) || null;
  }, [communityPolls, caseDoc?.confidencePollId]);

  const availableInvestigators = React.useMemo(() => {
    if (!allUsers) return [];
    return allUsers.filter((u: any) => {
      const email = (u.email || "").toLowerCase();
      const role = (u.role || "").toLowerCase();
      return (
        email === MASTER_OWNER_EMAIL ||
        role === "owner" ||
        role === "investigator" ||
        u.permissions?.viewLegalInvestigations === true ||
        u.permissions?.actionLegalInvestigator === true
      );
    });
  }, [allUsers]);

  const candidateIncomingUsers = React.useMemo(() => {
    if (!allUsers) return [];
    const q = incomingUserSearch.trim().toLowerCase();
    return allUsers
      .filter((u: any) => {
        if (u.isDemo) return false;
        if (liveIncumbent && u.id === liveIncumbent.id) return false;
        if (!q) return true;
        return (
          (u.name || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [allUsers, incomingUserSearch, liveIncumbent]);

  const isCaseSealed = caseDoc?.status === "Closed — Sealed";

  // Helper to append timeline item(s) and update fields on caseDoc
  const updateCaseWithTimeline = async (
    extraFields: Record<string, any>,
    timelineEntry: {
      type: string;
      title: string;
      details: string;
    }
  ) => {
    if (!db || !caseRef || !caseDoc) return;
    const existingTimeline = Array.isArray(caseDoc.timeline) ? caseDoc.timeline : [];
    const newEntry = {
      id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actorName,
      actorRole: isOwner ? "Platform Owner" : "Legal Investigator",
      ...timelineEntry,
    };
    await updateDoc(caseRef, {
      ...extraFields,
      timeline: [...existingTimeline, newEntry],
      updatedAt: serverTimestamp(),
    });
  };

  // ADD INVESTIGATOR NOTE
  const handleAddInvestigatorNote = async () => {
    if (!db || !caseRef || !caseDoc) return;
    if (!noteContent.trim()) {
      toast({
        title: "Note Content Empty",
        description: "Write your investigation observation, call record, or evidence summary before saving.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingNote(true);
    try {
      const stageNum =
        noteStageTag === "current" ? caseDoc.currentStage || 1 : Number(noteStageTag) || 1;
      const nowIso = new Date().toISOString();
      const newNote = {
        id: `note_${Date.now()}`,
        timestamp: nowIso,
        authorId: user?.uid || "",
        authorName: actorName,
        category: noteCategory,
        stage: stageNum,
        evidenceUrl: noteEvidenceUrl.trim() || null,
        content: noteContent.trim(),
      };

      const existingNotes = Array.isArray(caseDoc.caseNotes) ? caseDoc.caseNotes : [];
      const existingTimeline = Array.isArray(caseDoc.timeline) ? caseDoc.timeline : [];

      await updateDoc(caseRef, {
        caseNotes: [newNote, ...existingNotes],
        timeline: [
          ...existingTimeline,
          {
            id: `tl_${Date.now()}_note`,
            timestamp: nowIso,
            actorName,
            actorRole: isOwner ? "Platform Owner" : "Legal Investigator",
            type: "note",
            title: `Investigator Note Logged [${noteCategory}] (Stage ${stageNum})`,
            details: `${noteContent.trim()}${
              noteEvidenceUrl.trim() ? `\nReference / Evidence URL: ${noteEvidenceUrl.trim()}` : ""
            }`,
          },
        ],
        status: caseDoc.status === "Open" ? "Under Investigation" : caseDoc.status,
        updatedAt: serverTimestamp(),
      });

      setNoteContent("");
      setNoteEvidenceUrl("");
      toast({
        title: "Investigation Note Recorded",
        description: "Saved permanently to Case Notes and the Case Timeline.",
      });
    } catch (err: any) {
      toast({
        title: "Error Saving Note",
        description: err?.message || "Could not save investigator note.",
        variant: "destructive",
      });
    } finally {
      setIsSavingNote(false);
    }
  };

  // ASSIGN / CLAIM CASE
  const handleReassignInvestigator = async (staffId: string) => {
    if (!db || !caseRef || !caseDoc) return;
    const chosen = availableInvestigators.find((s: any) => s.id === staffId);
    if (!chosen) return;
    setIsBusy(true);
    try {
      await updateCaseWithTimeline(
        {
          assignedInvestigatorId: chosen.id,
          assignedInvestigatorName: chosen.name,
          assignedInvestigatorEmail: chosen.email || null,
          status: caseDoc.status === "Open" ? "Under Investigation" : caseDoc.status,
        },
        {
          type: "assignment",
          title: `Case Assigned to ${chosen.name}`,
          details: `Lead Investigator set to ${chosen.name} (${chosen.email || chosen.role}).`,
        }
      );
      toast({ title: "Investigator Assigned", description: `${chosen.name} now owns this case.` });
    } catch (err: any) {
      toast({ title: "Assignment Failed", description: err?.message, variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  // TOGGLE STAGE COMPLETION / ADVANCE STAGE
  const handleToggleStageComplete = async (stageNum: number) => {
    if (!caseDoc || isCaseSealed) return;
    const currentCompleted: number[] = Array.isArray(caseDoc.completedStages)
      ? caseDoc.completedStages
      : [];
    const isAlreadyDone = currentCompleted.includes(stageNum);
    const updatedCompleted = isAlreadyDone
      ? currentCompleted.filter((n) => n !== stageNum)
      : [...currentCompleted, stageNum].sort((a, b) => a - b);

    const nextStage = !isAlreadyDone
      ? Math.min(7, Math.max(caseDoc.currentStage || 1, stageNum + 1))
      : stageNum;

    setIsBusy(true);
    try {
      await updateCaseWithTimeline(
        {
          completedStages: updatedCompleted,
          currentStage: nextStage,
          status: caseDoc.status === "Open" ? "Under Investigation" : caseDoc.status,
        },
        {
          type: "stage",
          title: isAlreadyDone
            ? `Reopened Stage ${stageNum}`
            : `Completed Stage ${stageNum}`,
          details: `${INVESTIGATION_STAGES.find((s) => s.num === stageNum)?.title || `Stage ${stageNum}`} marked ${
            isAlreadyDone ? "reopened for further review" : "complete"
          }.`,
        }
      );
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 1: RECORD CREDENTIAL VERIFICATION VERDICT
  const handleRecordCredentialStatus = async (
    verdict: "Verified Genuine" | "Insufficient Proof Requested" | "Unverified / Rejected"
  ) => {
    if (!caseDoc || isCaseSealed) return;
    setIsBusy(true);
    try {
      const completed = Array.from(new Set([...(caseDoc.completedStages || []), 1]));
      await updateCaseWithTimeline(
        {
          claimantVerificationStatus: verdict,
          completedStages: verdict === "Verified Genuine" ? completed : caseDoc.completedStages || [],
          currentStage: verdict === "Verified Genuine" ? Math.max(caseDoc.currentStage || 1, 2) : caseDoc.currentStage || 1,
        },
        {
          type: "verification",
          title: `Stage 1 Credential Verification: ${verdict}`,
          details: `Claimant (${caseDoc.claimant?.name} — ${caseDoc.claimant?.email || "no email"}) credentials recorded as "${verdict}".`,
        }
      );
      toast({ title: `Credentials Marked: ${verdict}` });
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 2: PAUSE OR UNPAUSE INCUMBENT BROADCASTS
  const handleToggleBroadcastFreeze = async (freeze: boolean) => {
    if (!db || !caseDoc || !caseRef || isCaseSealed) return;
    setIsBusy(true);
    try {
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();

      if (targetCommId) {
        batch.update(doc(db, "communities", targetCommId), {
          status: freeze ? "under investigation" : "active",
          updatedAt: serverTimestamp(),
        });
      }
      if (liveIncumbent?.id) {
        batch.update(doc(db, "users", liveIncumbent.id), {
          status: freeze ? "under investigation" : "active",
          "permissions.hasBroadcastAccess": !freeze,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, "notifications")), {
          recipientId: liveIncumbent.id,
          type: "Legal Investigation Notice",
          subject: freeze
            ? `⚠️ Temporary Broadcast Hold (${caseDoc.caseNumber}): ${caseDoc.targetCommunityName}`
            : `✅ Broadcast Access Restored (${caseDoc.caseNumber}): ${caseDoc.targetCommunityName}`,
          from: "Legal & Investigations Department",
          date: nowIso,
          status: "new",
        });
      }

      const existingTimeline = Array.isArray(caseDoc.timeline) ? caseDoc.timeline : [];
      batch.update(caseRef, {
        broadcastPausedByCase: freeze,
        currentStage: Math.max(caseDoc.currentStage || 1, 3),
        completedStages: Array.from(new Set([...(caseDoc.completedStages || []), 2])),
        timeline: [
          ...existingTimeline,
          {
            id: `tl_${Date.now()}_freeze`,
            timestamp: nowIso,
            actorName,
            actorRole: isOwner ? "Platform Owner" : "Legal Investigator",
            type: "freeze",
            title: freeze
              ? "Stage 2 — Interim Broadcast Freeze Activated"
              : "Stage 2 — Interim Broadcast Freeze Lifted",
            details: freeze
              ? `Paused broadcast permissions for ${liveIncumbent?.name || "Incumbent Leader"} on ${caseDoc.targetCommunityName} while keeping local businesses and resident pages active.`
              : `Restored broadcast permissions for ${liveIncumbent?.name || "Incumbent Leader"} on ${caseDoc.targetCommunityName}.`,
          },
        ],
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      toast({
        title: freeze ? "Incumbent Broadcasts Paused" : "Broadcasts Restored",
        description: "Recorded in Case Timeline.",
      });
    } catch (err: any) {
      toast({ title: "Freeze Action Failed", description: err?.message, variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 3: STAMP LIVE MILESTONE & CONDUCT AUDIT SNAPSHOT
  const handleStampMilestoneSnapshot = async () => {
    if (!caseDoc || isCaseSealed) return;
    setIsBusy(true);
    try {
      const snapshotSummary = `Tenure: ${liveAuditMetrics.tenureMonths} month(s) | Active Residents: ${liveAuditMetrics.memberCount} (12-mo target: 50) | Local Businesses: ${liveAuditMetrics.businessCount} (${liveAuditMetrics.payingBusinessCount} active/paid; 6-mo target: 6) | Recent Broadcasts Reviewed: ${recentIncumbentBroadcasts.length}.`;
      await updateCaseWithTimeline(
        {
          milestoneAuditSnapshot: {
            ...liveAuditMetrics,
            stampedAt: new Date().toISOString(),
            stampedBy: actorName,
          },
          completedStages: Array.from(new Set([...(caseDoc.completedStages || []), 3])),
          currentStage: Math.max(caseDoc.currentStage || 1, 4),
        },
        {
          type: "audit",
          title: "Stage 3 — Official Milestone & Conduct Snapshot Stamped",
          details: snapshotSummary,
        }
      );
      toast({ title: "Milestone Audit Stamped to Case File" });
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 4: SELECT TRACK OR LAUNCH 7-DAY CONFIDENCE POLL
  const handleSelectTrack = async (
    track: "Track A — Council Co-Governance" | "Track B — 30-Day Handover" | "Track B — Immediate Gross Breach" | "Dismiss Claim"
  ) => {
    if (!caseDoc || isCaseSealed) return;
    setIsBusy(true);
    try {
      if (track === "Track A — Council Co-Governance") setExecutionMode("co_governance");
      else if (track.startsWith("Track B")) setExecutionMode("swap_leader");
      else setExecutionMode("dismiss_restore");

      await updateCaseWithTimeline(
        {
          trackDecision: track,
          completedStages: Array.from(new Set([...(caseDoc.completedStages || []), 4])),
          currentStage:
            track === "Track B — 30-Day Handover"
              ? Math.max(caseDoc.currentStage || 1, 5)
              : Math.max(caseDoc.currentStage || 1, 6),
        },
        {
          type: "track",
          title: `Stage 4 — Legal Track Selected: ${track}`,
          details: `Investigator selected "${track}" under Community Leader Partnership Agreement v2.0.`,
        }
      );
      toast({ title: `Selected: ${track}` });
    } finally {
      setIsBusy(false);
    }
  };

  const handleLaunchConfidencePoll = async () => {
    if (!db || !targetCommId || !caseDoc || isCaseSealed) return;
    setIsBusy(true);
    try {
      const closeDate = addDays(new Date(), 7);
      const pollDoc = await addDoc(collection(db, "communities", targetCommId, "polls"), {
        communityId: targetCommId,
        question: `Official Community Governance Poll (${caseDoc.caseNumber}): Should Community Hub leadership for ${caseDoc.targetCommunityName} transition to the verified local Community Council / representative team, or continue under current leadership with Civic Co-Governance?`,
        options: [
          { id: "opt_co_gov", text: "Keep Current Leader + Add Community Council Co-Governance", votes: 0 },
          { id: "opt_handover", text: "Transition Full Hub Leadership to Verified Community Representative", votes: 0 },
        ],
        votedBy: [],
        createdBy: user?.uid || "legal_investigator",
        authorName: "Platform Legal & Governance Desk",
        status: "active",
        closesAt: closeDate.toISOString(),
        createdAt: serverTimestamp(),
      });

      await updateCaseWithTimeline(
        {
          confidencePollId: pollDoc.id,
          confidencePollClosesAt: closeDate.toISOString(),
        },
        {
          type: "poll",
          title: "Stage 4 — Official 7-Day Resident Confidence Poll Launched",
          details: `Published in-app resident governance poll (Poll ID: ${pollDoc.id}) in ${caseDoc.targetCommunityName}, closing ${format(closeDate, "dd MMM yyyy")}.`,
        }
      );
      toast({
        title: "7-Day Resident Confidence Poll Live",
        description: "Live vote counts will now display directly inside this case file.",
      });
    } catch (err: any) {
      toast({ title: "Could Not Launch Poll", description: err?.message, variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 5: SERVE 30-DAY NOTICE & TRACK 10-DAY APPEAL
  const handleServe30DayNotice = async () => {
    if (!db || !caseDoc || !caseRef || isCaseSealed) return;
    setIsBusy(true);
    try {
      const now = new Date();
      const appealDeadline = addDays(now, 10);
      const effectiveHandover = addDays(now, 30);

      if (liveIncumbent?.id) {
        await addDoc(collection(db, "notifications"), {
          recipientId: liveIncumbent.id,
          type: "Formal Governance Notice",
          subject: `⚖️ 30-Day Leadership Handover Notice (${caseDoc.caseNumber}) — 10-Day Appeal Window`,
          from: "Legal & Investigations Department",
          date: now.toISOString(),
          status: "new",
        });
      }

      await updateCaseWithTimeline(
        {
          status: "Notice / Appeal Window",
          noticeServedAt: now.toISOString(),
          appealDeadlineAt: appealDeadline.toISOString(),
          handoverEffectiveAt: effectiveHandover.toISOString(),
          completedStages: Array.from(new Set([...(caseDoc.completedStages || []), 5])),
          currentStage: Math.max(caseDoc.currentStage || 1, 6),
        },
        {
          type: "notice",
          title: "Stage 5 — Formal 30-Day Handover Notice Served (10-Day Appeal Window Open)",
          details: `Notice served ${format(now, "dd MMM yyyy HH:mm")}. 10-Day Appeal Deadline: ${format(
            appealDeadline,
            "dd MMM yyyy"
          )}. 30-Day Effective Handover Date: ${format(effectiveHandover, "dd MMM yyyy")}.`,
        }
      );
      toast({
        title: "30-Day Notice Logged",
        description: `10-Day Appeal deadline set for ${format(appealDeadline, "dd MMM yyyy")}.`,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveAppealRecord = async () => {
    if (!caseDoc || !appealNotesInput.trim() || isCaseSealed) return;
    setIsBusy(true);
    try {
      await updateCaseWithTimeline(
        {
          appealReceivedNotes: appealNotesInput.trim(),
          appealLoggedAt: new Date().toISOString(),
        },
        {
          type: "appeal",
          title: "Stage 5 — Incumbent Written Appeal / Investigator Review Logged",
          details: appealNotesInput.trim(),
        }
      );
      toast({ title: "Appeal Record Saved to Case Timeline" });
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 6: ATOMIC GOVERNANCE EXECUTION
  const handleExecuteGovernanceDecision = async () => {
    if (!db || !caseDoc || !caseRef || isCaseSealed) return;
    if (!executionNotes.trim()) {
      toast({
        title: "Execution Decision Summary Required",
        description: "Record your legal & financial cut-off summary before executing the resolution.",
        variant: "destructive",
      });
      return;
    }
    if (
      (executionMode === "co_governance" || executionMode === "swap_leader") &&
      !selectedIncomingUserId
    ) {
      toast({
        title: "Select Verified Incoming User Account",
        description: "Choose the registered user account of the verified Council Representative / incoming Leader.",
        variant: "destructive",
      });
      return;
    }

    setIsBusy(true);
    try {
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();
      const commName = liveCommunity?.name || caseDoc.targetCommunityName || "Community Hub";
      const incomingUser = allUsers?.find((u: any) => u.id === selectedIncomingUserId) || null;

      let outcomeLabel = "";

      if (executionMode === "co_governance" && incomingUser && targetCommId) {
        outcomeLabel = `Track A — Council Co-Governance Granted to ${incomingUser.name} (Incumbent ${
          liveIncumbent?.name || "Leader"
        } Retains 70% Revenue Share)`;

        batch.update(doc(db, "communities", targetCommId), {
          status: "active",
          coGovernancePartnerId: incomingUser.id,
          coGovernancePartnerName: incomingUser.name,
          coGovernanceGrantedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (liveIncumbent?.id) {
          batch.update(doc(db, "users", liveIncumbent.id), {
            status: "active",
            "permissions.hasBroadcastAccess": true,
            updatedAt: serverTimestamp(),
          });
        }

        batch.update(doc(db, "users", incomingUser.id), {
          status: "active",
          title: "Community Council Representative",
          [`communityRoles.${targetCommId}`]: {
            role: "vice-president",
            title: "Community Council Co-Governance",
            appointedAt: nowIso,
          },
          "permissions.hasBackOfficeAccess": true,
          "permissions.hasBroadcastAccess": true,
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(collection(db, "notifications")), {
          recipientId: incomingUser.id,
          type: "Civic Co-Governance Activated",
          subject: `🏛️ Official Civic Co-Governance Activated for ${commName} (${caseDoc.caseNumber})`,
          from: "Legal & Investigations Department",
          date: nowIso,
          status: "new",
        });
      } else if (executionMode === "swap_leader" && incomingUser && targetCommId) {
        outcomeLabel = `Track B — Full Leadership Handover to ${incomingUser.name} (Outgoing ${
          liveIncumbent?.name || "Leader"
        } Reverted to Free Personal Account)`;

        if (liveIncumbent?.id && liveIncumbent.id !== incomingUser.id) {
          batch.update(doc(db, "users", liveIncumbent.id), {
            role: "member",
            accountType: "personal",
            title: deleteField(),
            status: "active",
            [`communityRoles.${targetCommId}`]: deleteField(),
            "permissions.hasBackOfficeAccess": false,
            "permissions.hasBroadcastAccess": false,
            previousLeadershipEndedAt: serverTimestamp(),
            previousLeadershipEndReason: `${caseDoc.caseNumber}: ${executionNotes.trim()}`,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(collection(db, "notifications")), {
            recipientId: liveIncumbent.id,
            type: "Leadership Handover Completed",
            subject: `Leadership Handover Completed for ${commName} (${caseDoc.caseNumber}) — Personal Account Active`,
            from: "Legal & Investigations Department",
            date: nowIso,
            status: "new",
          });
        }

        batch.update(doc(db, "users", incomingUser.id), {
          role: "president",
          accountType: "leader",
          title: "Community Leader",
          status: "active",
          homeCommunityId: targetCommId,
          primaryHomeCommunityId: targetCommId,
          communityId: targetCommId,
          homeCommunityName: commName,
          [`communityRoles.${targetCommId}`]: {
            role: "president",
            title: "Community Leader",
            appointedAt: nowIso,
          },
          "permissions.hasBackOfficeAccess": true,
          "permissions.hasBroadcastAccess": true,
          updatedAt: serverTimestamp(),
        });

        batch.update(doc(db, "communities", targetCommId), {
          status: "active",
          leaderCount: 1,
          leaderId: incomingUser.id,
          leaderName: incomingUser.name,
          lastLeadershipHandoverAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(collection(db, "notifications")), {
          recipientId: incomingUser.id,
          type: "Leadership Appointment",
          subject: `🎉 Appointed Official Community Leader for ${commName} (${caseDoc.caseNumber})`,
          from: "Legal & Investigations Department",
          date: nowIso,
          status: "new",
        });
      } else if (executionMode === "revoke_to_personal" && targetCommId) {
        outcomeLabel = `Track B — Incumbent Leadership Revoked (${
          liveIncumbent?.name || "Leader"
        } Reverted to Free Personal Account; Hub Open)`;

        if (liveIncumbent?.id) {
          batch.update(doc(db, "users", liveIncumbent.id), {
            role: "member",
            accountType: "personal",
            title: deleteField(),
            status: "active",
            [`communityRoles.${targetCommId}`]: deleteField(),
            "permissions.hasBackOfficeAccess": false,
            "permissions.hasBroadcastAccess": false,
            previousLeadershipEndedAt: serverTimestamp(),
            previousLeadershipEndReason: `${caseDoc.caseNumber}: ${executionNotes.trim()}`,
            updatedAt: serverTimestamp(),
          });
        }

        batch.update(doc(db, "communities", targetCommId), {
          status: "inactive",
          leaderCount: 0,
          leaderId: deleteField(),
          leaderName: deleteField(),
          updatedAt: serverTimestamp(),
        });
      } else {
        outcomeLabel = `Claim Dismissed — Incumbent Leader (${
          liveIncumbent?.name || "Leader"
        }) Restored to Full Active Status`;

        if (targetCommId) {
          batch.update(doc(db, "communities", targetCommId), {
            status: "active",
            updatedAt: serverTimestamp(),
          });
        }
        if (liveIncumbent?.id) {
          batch.update(doc(db, "users", liveIncumbent.id), {
            status: "active",
            "permissions.hasBroadcastAccess": true,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const existingTimeline = Array.isArray(caseDoc.timeline) ? caseDoc.timeline : [];
      batch.update(caseRef, {
        resolutionOutcome: outcomeLabel,
        resolutionSummary: executionNotes.trim(),
        resolutionExecutedAt: nowIso,
        resolutionExecutedBy: actorName,
        broadcastPausedByCase: false,
        completedStages: Array.from(new Set([...(caseDoc.completedStages || []), 6])),
        currentStage: 7,
        timeline: [
          ...existingTimeline,
          {
            id: `tl_${Date.now()}_exec`,
            timestamp: nowIso,
            actorName,
            actorRole: isOwner ? "Platform Owner" : "Legal Investigator",
            type: "resolution",
            title: `Stage 6 — Governance Resolution Executed: ${outcomeLabel}`,
            details: `Stripe 70% Cut-Off / Decision Summary: ${executionNotes.trim()}`,
          },
        ],
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(collection(db, "audit_log")), {
        adminId: user?.uid || "legal_investigator",
        adminNameSnapshot: actorName,
        action: `legal_case_resolution_${executionMode}`,
        category: "Communities & Hubs",
        details: `[${caseDoc.caseNumber}] ${outcomeLabel}. Notes: ${executionNotes.trim()}`,
        timestamp: serverTimestamp(),
        targetObject: { id: caseId, name: caseDoc.caseNumber, type: "legal_investigation" },
      });

      await batch.commit();
      toast({
        title: "Governance Resolution Executed",
        description: "Proceed to Stage 7 below to seal and close the case dossier.",
      });
    } catch (err: any) {
      toast({ title: "Execution Error", description: err?.message, variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  // STAGE 7: SEAL & CLOSE CASE (RELEASES NON-INTERFERENCE LOCKS)
  const handleSealAndCloseCase = async () => {
    if (!db || !caseDoc || !caseRef) return;
    setIsBusy(true);
    try {
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();

      if (targetCommId) {
        batch.update(doc(db, "communities", targetCommId), {
          activeLegalCaseId: deleteField(),
          activeLegalCaseNumber: deleteField(),
          updatedAt: serverTimestamp(),
        });
      }
      const prevIncumbentId = caseDoc.incumbentLeaderSnapshot?.userId || liveIncumbent?.id;
      if (prevIncumbentId) {
        batch.update(doc(db, "users", prevIncumbentId), {
          activeLegalCaseId: deleteField(),
          activeLegalCaseNumber: deleteField(),
          updatedAt: serverTimestamp(),
        });
      }

      const existingTimeline = Array.isArray(caseDoc.timeline) ? caseDoc.timeline : [];
      batch.update(caseRef, {
        status: "Closed — Sealed",
        closedAt: nowIso,
        closedBy: actorName,
        closingSummary: closingSummary.trim() || caseDoc.resolutionSummary || "Investigation completed and sealed.",
        completedStages: [1, 2, 3, 4, 5, 6, 7],
        currentStage: 7,
        timeline: [
          ...existingTimeline,
          {
            id: `tl_${Date.now()}_seal`,
            timestamp: nowIso,
            actorName,
            actorRole: isOwner ? "Platform Owner" : "Legal Investigator",
            type: "seal",
            title: "Stage 7 — Case File Officially Closed & Sealed",
            details: `Non-interference locks released. Final Closing Sign-Off: ${
              closingSummary.trim() || caseDoc.resolutionSummary || "Completed per SOP-01."
            }`,
          },
        ],
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      toast({
        title: `Case ${caseDoc.caseNumber} Sealed`,
        description: "The permanent case timeline is now archived and ready for A4 PDF export.",
      });
    } catch (err: any) {
      toast({ title: "Could Not Seal Case", description: err?.message, variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  const handleReopenSealedCase = async () => {
    if (!db || !caseDoc || !caseRef || !isOwner) return;
    setIsBusy(true);
    try {
      const batch = writeBatch(db);
      if (targetCommId) {
        batch.update(doc(db, "communities", targetCommId), {
          activeLegalCaseId: caseId,
          activeLegalCaseNumber: caseDoc.caseNumber,
        });
      }
      const existingTimeline = Array.isArray(caseDoc.timeline) ? caseDoc.timeline : [];
      batch.update(caseRef, {
        status: "Under Investigation",
        timeline: [
          ...existingTimeline,
          {
            id: `tl_${Date.now()}_reopen`,
            timestamp: new Date().toISOString(),
            actorName,
            actorRole: "Platform Owner",
            type: "handover",
            title: "Case Reopened by Platform Owner",
            details: "Case unsealed for supplementary review; non-interference lock re-applied.",
          },
        ],
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      toast({ title: "Case Reopened" });
    } finally {
      setIsBusy(false);
    }
  };

  if (isUserLoading || profileLoading || caseLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isLegalInvestigatorUser) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4">
        <Alert variant="destructive" className="border-2">
          <Lock className="h-5 w-5" />
          <AlertTitle className="font-black">Restricted Legal Case File</AlertTitle>
          <AlertDescription className="mt-2">
            Only the Platform Owner and authorised Legal Investigators may open or act on an internal investigation ticket.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!caseDoc) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <Scale className="h-10 w-10 text-muted-foreground mx-auto" />
        <h2 className="text-xl font-bold">Case Ticket Not Found</h2>
        <Button asChild variant="outline">
          <Link href="/admin/investigations">Back to Legal Case Register</Link>
        </Button>
      </div>
    );
  }

  const allNotes: any[] = Array.isArray(caseDoc.caseNotes) ? caseDoc.caseNotes : [];
  const filteredNotes =
    noteFilter === "ALL" ? allNotes : allNotes.filter((n) => n.category === noteFilter);
  const timelineEvents: any[] = Array.isArray(caseDoc.timeline) ? [...caseDoc.timeline] : [];
  const completedStages: number[] = Array.isArray(caseDoc.completedStages)
    ? caseDoc.completedStages
    : [];

  return (
    <div className="space-y-6 pb-20 print:space-y-4">
      {/* Top Navigation & Print Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="ghost" size="sm" className="gap-1.5 font-semibold">
          <Link href="/admin/investigations">
            <ArrowLeft className="h-4 w-4" />
            Back to Legal Case Register
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={caseDoc.assignedInvestigatorId || ""}
            onValueChange={handleReassignInvestigator}
            disabled={isBusy || isCaseSealed}
          >
            <SelectTrigger className="h-9 w-[240px] text-xs font-semibold">
              <SelectValue placeholder="Assign Lead Investigator..." />
            </SelectTrigger>
            <SelectContent>
              {availableInvestigators.map((inv: any) => (
                <SelectItem key={inv.id} value={inv.id}>
                  {inv.name} ({inv.role || "Investigator"})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5 font-bold"
          >
            <Printer className="h-4 w-4 text-indigo-600" />
            Export Case Dossier (A4 PDF)
          </Button>
        </div>
      </div>

      {/* CASE HEADER BANNER */}
      <div className="rounded-2xl border-2 border-indigo-500/35 bg-gradient-to-r from-indigo-600/15 via-background to-sky-500/10 p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-indigo-600 text-white font-mono font-black text-xs px-2.5 py-0.5">
              {caseDoc.caseNumber}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "font-bold text-xs",
                isCaseSealed
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              )}
            >
              {caseDoc.status || "Open"}
            </Badge>
            {!isCaseSealed && (
              <Badge variant="outline" className="border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                <Lock className="h-3 w-3 mr-1" />
                Admin Non-Interference Lock Active
              </Badge>
            )}
            {caseDoc.broadcastPausedByCase && !isCaseSealed && (
              <Badge variant="destructive" className="text-[11px] font-bold">
                Incumbent Broadcasts Frozen
              </Badge>
            )}
          </div>

          <span className="text-xs text-muted-foreground font-medium">
            Lead Investigator: <strong className="text-foreground">{caseDoc.assignedInvestigatorName || "Unassigned"}</strong>
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{caseDoc.subject}</h1>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-indigo-600" />
            Target Hub: <strong className="text-foreground">{liveCommunity?.name || caseDoc.targetCommunityName}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            Opened: <strong className="text-foreground">{caseDoc.createdAt ? format(toDateSafe(caseDoc.createdAt), "PPP 'at' p") : "Recently"}</strong>
          </span>
          {caseDoc.trackDecision && (
            <span className="flex items-center gap-1.5">
              <Gavel className="h-3.5 w-3.5 text-indigo-600" />
              Selected Track: <strong className="text-indigo-700 dark:text-indigo-300">{caseDoc.trackDecision}</strong>
            </span>
          )}
        </div>
      </div>

      {/* PANEL A: 3-COLUMN LIVE INTELLIGENCE (ZERO PAGE-HOPPING) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Claimant Dossier */}
        <Card className="border-t-4 border-t-indigo-500 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <User className="h-4 w-4" />
                1. Claimant &amp; Credentials
              </CardTitle>
              {caseDoc.claimantVerificationStatus && (
                <Badge variant="outline" className="text-[10px] font-bold border-emerald-500/50 text-emerald-700 dark:text-emerald-300">
                  {caseDoc.claimantVerificationStatus}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div>
              <span className="text-muted-foreground block">Full Name:</span>
              <strong className="text-sm">{caseDoc.claimant?.name || "Not provided"}</strong>
            </div>
            {caseDoc.claimant?.email && (
              <div>
                <span className="text-muted-foreground block">Contact Email (Personal or Org):</span>
                <a
                  href={`mailto:${caseDoc.claimant.email}?subject=${encodeURIComponent(`Regarding My Community Hub Case ${caseDoc.caseNumber}`)}`}
                  className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                >
                  <Mail className="h-3 w-3" />
                  {caseDoc.claimant.email}
                </a>
              </div>
            )}
            {caseDoc.claimant?.phone && (
              <div>
                <span className="text-muted-foreground block">Telephone:</span>
                <strong className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3 text-indigo-500" />
                  {caseDoc.claimant.phone}
                </strong>
              </div>
            )}
            {caseDoc.claimant?.organisationCredentials && (
              <div>
                <span className="text-muted-foreground block">Declared Role / Organisation:</span>
                <strong className="text-indigo-700 dark:text-indigo-300">
                  {caseDoc.claimant.organisationCredentials}
                </strong>
              </div>
            )}
            {caseDoc.claimant?.verificationReference && (
              <div>
                <span className="text-muted-foreground block">Supporting Links / Referees:</span>
                <p className="font-medium break-all">{caseDoc.claimant.verificationReference}</p>
              </div>
            )}
            <div className="pt-1">
              <span className="text-muted-foreground block mb-1">Registered Platform Account Match:</span>
              {matchedClaimantAccount ? (
                <Badge className="bg-emerald-600 text-white text-[10px]">
                  Matched Account: {matchedClaimantAccount.name} ({matchedClaimantAccount.accountType || "personal"})
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Not Yet Registered Under This Email
                </Badge>
              )}
            </div>

            <Separator className="my-2" />
            <div>
              <span className="text-muted-foreground block font-bold mb-1">Original Claim Statement:</span>
              <div className="rounded-lg border bg-muted/30 p-2.5 whitespace-pre-wrap text-xs max-h-44 overflow-y-auto leading-relaxed">
                {caseDoc.claimant?.statement || "No statement attached."}
              </div>
            </div>

            {Array.isArray(caseDoc.claimant?.evidenceImages) &&
              caseDoc.claimant.evidenceImages.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-muted-foreground block font-bold">
                    Submitted Evidence ({caseDoc.claimant.evidenceImages.length}):
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {caseDoc.claimant.evidenceImages.map((img: string, i: number) => (
                      <a
                        key={i}
                        href={img}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded border overflow-hidden bg-muted p-1 hover:opacity-90"
                      >
                        <img src={img} alt={`Evidence ${i + 1}`} className="h-20 w-full object-cover rounded" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
          </CardContent>
        </Card>

        {/* 2. Target Community Live Milestones */}
        <Card className="border-t-4 border-t-sky-500 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-black uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Building2 className="h-4 w-4" />
              2. Live Hub &amp; Milestone Intelligence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Tenure Elapsed
                </span>
                <span className="text-lg font-black">{liveAuditMetrics.tenureMonths} mo</span>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Revenue Share
                </span>
                <span className="text-lg font-black text-emerald-600">
                  {liveCommunity?.revenueShare || 70}%
                </span>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                  <Briefcase className="h-3 w-3" />
                  Businesses (6-Mo: 6)
                </span>
                <span className="text-base font-black">
                  {liveAuditMetrics.businessCount}{" "}
                  <span className="text-[11px] font-normal text-muted-foreground">
                    ({liveAuditMetrics.payingBusinessCount} active)
                  </span>
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "mt-1 text-[9px] block w-fit",
                    liveAuditMetrics.meets6MonthBiz
                      ? "border-emerald-500 text-emerald-700"
                      : "border-rose-500 text-rose-600"
                  )}
                >
                  {liveAuditMetrics.tenureMonths < 6
                    ? "Within 6-Mo Ramp"
                    : liveAuditMetrics.meets6MonthBiz
                    ? "Meets 6-Mo Target"
                    : "Below 6-Mo Target"}
                </Badge>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Residents (1-Yr: 50)
                </span>
                <span className="text-base font-black">{liveAuditMetrics.memberCount}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    "mt-1 text-[9px] block w-fit",
                    liveAuditMetrics.meets1YearMembers
                      ? "border-emerald-500 text-emerald-700"
                      : "border-rose-500 text-rose-600"
                  )}
                >
                  {liveAuditMetrics.tenureMonths < 12
                    ? "Within 12-Mo Ramp"
                    : liveAuditMetrics.meets1YearMembers
                    ? "Meets 1-Yr Target"
                    : "Below 1-Yr Target"}
                </Badge>
              </div>
            </div>

            <Separator />
            <div>
              <span className="font-bold text-muted-foreground flex items-center gap-1.5 mb-1.5">
                <Megaphone className="h-3.5 w-3.5 text-sky-600" />
                Recent Hub Broadcasts ({recentIncumbentBroadcasts.length})
              </span>
              {recentIncumbentBroadcasts.length > 0 ? (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {recentIncumbentBroadcasts.map((ann: any) => (
                    <div key={ann.id} className="rounded border bg-muted/30 p-2">
                      <div className="font-bold line-clamp-1">{ann.title || ann.subject || "Announcement"}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {ann.createdAt ? format(toDateSafe(ann.createdAt), "dd MMM yyyy") : ""}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground italic">No broadcasts recorded in this hub.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 3. Incumbent Leader & Triage Handover */}
        <Card className="border-t-4 border-t-amber-500 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4" />
              3. Incumbent Leader &amp; Triage File
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {liveIncumbent ? (
              <>
                <div>
                  <span className="text-muted-foreground block">Current Leader:</span>
                  <strong className="text-sm">{liveIncumbent.name}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground block">Email:</span>
                  <a
                    href={`mailto:${liveIncumbent.email}?subject=${encodeURIComponent(`Community Hub Governance Review (${caseDoc.caseNumber})`)}`}
                    className="font-bold text-primary hover:underline"
                  >
                    {liveIncumbent.email}
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Badge variant="outline" className="text-[10px] font-bold">
                    Account Status: {liveIncumbent.status || "active"}
                  </Badge>
                  <Badge
                    variant={liveIncumbent.permissions?.hasBroadcastAccess === false ? "destructive" : "secondary"}
                    className="text-[10px] font-bold"
                  >
                    Broadcasts: {liveIncumbent.permissions?.hasBroadcastAccess === false ? "PAUSED" : "Enabled"}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground block">Stripe Payout Onboarding:</span>
                  <strong>
                    {liveIncumbent.stripeAccountId ||
                    liveIncumbent.stripeConnectId ||
                    liveIncumbent.stripeOnboardingComplete
                      ? "Connected / Active (70% Share)"
                      : "Not Yet Connected"}
                  </strong>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed p-3 text-muted-foreground">
                No active President/Leader currently holds this community hub (or already reverted to Personal).
              </div>
            )}

            <Separator className="my-2" />
            <div>
              <span className="text-muted-foreground block font-bold mb-1">
                Step 2 Admin Triage Handover Note ({caseDoc.escalatedByAdminName || "Admin"}):
              </span>
              <div className="rounded-lg border bg-amber-500/5 border-amber-500/20 p-2.5 whitespace-pre-wrap leading-relaxed">
                {caseDoc.triageSummary || "No triage note recorded."}
              </div>
            </div>

            {caseDoc.noticeServedAt && (
              <div className="rounded-lg border-2 border-amber-500/40 bg-amber-500/10 p-2.5 space-y-1">
                <div className="font-black text-amber-800 dark:text-amber-300">
                  Active Notice &amp; Appeal Timers
                </div>
                <div>
                  10-Day Appeal Deadline:{" "}
                  <strong>{format(toDateSafe(caseDoc.appealDeadlineAt), "dd MMM yyyy")}</strong> (
                  {Math.max(0, differenceInDays(toDateSafe(caseDoc.appealDeadlineAt), new Date()))} days left)
                </div>
                <div>
                  30-Day Effective Handover:{" "}
                  <strong>{format(toDateSafe(caseDoc.handoverEffectiveAt), "dd MMM yyyy")}</strong>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* PANEL B: DEDICATED INVESTIGATOR CASE NOTES & EVIDENCE LOG (ALWAYS AVAILABLE) */}
      <Card className="border-2 border-indigo-500/30 shadow-md">
        <CardHeader className="bg-indigo-500/5 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg font-black flex items-center gap-2 text-indigo-800 dark:text-indigo-200">
                <MessageSquarePlus className="h-5 w-5 text-indigo-600" />
                Investigator Case Notes &amp; Verification Journal ({allNotes.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Record every phone call, email verification, council minutes check, interview summary, and financial observation as you carry out your investigation. Every note is permanently stamped into both this journal and the Case Timeline.
              </CardDescription>
            </div>
            <Select value={noteFilter} onValueChange={setNoteFilter}>
              <SelectTrigger className="w-full sm:w-[230px] h-8 text-xs bg-background print:hidden">
                <SelectValue placeholder="Filter notes..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Note Categories ({allNotes.length})</SelectItem>
                {NOTE_CATEGORIES.map((nc) => (
                  <SelectItem key={nc.value} value={nc.value}>
                    {nc.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {!isCaseSealed && (
            <div className="rounded-xl border bg-muted/25 p-4 space-y-3 print:hidden">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Note Type / Activity</Label>
                  <Select value={noteCategory} onValueChange={setNoteCategory}>
                    <SelectTrigger className="bg-background text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTE_CATEGORIES.map((nc) => (
                        <SelectItem key={nc.value} value={nc.value}>
                          {nc.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Investigation Stage</Label>
                  <Select value={noteStageTag} onValueChange={setNoteStageTag}>
                    <SelectTrigger className="bg-background text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="current">
                        Current Stage (Stage {caseDoc.currentStage || 1})
                      </SelectItem>
                      {INVESTIGATION_STAGES.map((s) => (
                        <SelectItem key={s.num} value={String(s.num)}>
                          Stage {s.num}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold flex items-center gap-1">
                    <Link2 className="h-3 w-3" />
                    Supporting Link / Doc Reference (Optional)
                  </Label>
                  <Input
                    value={noteEvidenceUrl}
                    onChange={(e) => setNoteEvidenceUrl(e.target.value)}
                    placeholder="https://... or council minute ref"
                    className="bg-background text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Investigation Note *</Label>
                <Textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Enter detailed investigator notes (e.g., Spoke with Community Council Secretary on 07700...; confirmed published minutes on council Facebook/website list claimant as elected Chair; incumbent contacted for response)..."
                  className="min-h-[95px] bg-background text-sm"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleAddInvestigatorNote}
                  disabled={isSavingNote || !noteContent.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
                >
                  {isSavingNote ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <PlusCircle className="h-3.5 w-3.5" />
                  )}
                  Add Note to Case File &amp; Timeline
                </Button>
              </div>
            </div>
          )}

          {/* Notes List */}
          {filteredNotes.length > 0 ? (
            <div className="space-y-3">
              {filteredNotes.map((n: any) => (
                <div key={n.id} className="rounded-xl border bg-card p-3.5 space-y-1.5 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="border-indigo-500/40 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                        {n.category}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        Stage {n.stage || 1}
                      </Badge>
                      <span className="font-bold text-foreground">{n.authorName}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {format(toDateSafe(n.timestamp), "dd MMM yyyy 'at' HH:mm")}
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed text-foreground/95">
                    {n.content}
                  </p>
                  {n.evidenceUrl && (
                    <div className="text-xs pt-1">
                      <span className="text-muted-foreground mr-1">Reference:</span>
                      {n.evidenceUrl.startsWith("http") ? (
                        <a
                          href={n.evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          {n.evidenceUrl}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="font-mono font-semibold">{n.evidenceUrl}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic text-center py-4">
              No investigator notes recorded yet. Add your first verification or call note above.
            </p>
          )}
        </CardContent>
      </Card>

      {/* PANEL C: SELF-CONTAINED 7-STAGE WORKFLOW & DIRECT EXECUTION CONTROLS */}
      <Card className="border-t-4 border-t-indigo-600 shadow-sm print:hidden">
        <CardHeader>
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <Gavel className="h-5 w-5 text-indigo-600" />
            Step-by-Step Investigator Action Console (Stages 1 – 7)
          </CardTitle>
          <CardDescription>
            Every investigative tool—credential sign-off, broadcast freeze, milestone stamp, resident poll, 30-day notice timer, and final handover—is contained right here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {INVESTIGATION_STAGES.map((st) => {
            const isDone = completedStages.includes(st.num);
            const isCurrent = (caseDoc.currentStage || 1) === st.num && !isCaseSealed;

            return (
              <div
                key={st.num}
                className={cn(
                  "rounded-xl border p-4 space-y-3 transition-colors",
                  isDone
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : isCurrent
                    ? "border-2 border-indigo-500 bg-indigo-500/5"
                    : "bg-card"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <span className="h-5 w-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                          {st.num}
                        </span>
                      )}
                      <h3 className="font-bold text-sm">{st.title}</h3>
                      {isCurrent && (
                        <Badge className="bg-indigo-600 text-white text-[10px]">Active Step</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 pl-7">{st.desc}</p>
                  </div>

                  {!isCaseSealed && (
                    <Button
                      variant={isDone ? "outline" : "secondary"}
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleToggleStageComplete(st.num)}
                      className="text-xs font-bold shrink-0"
                    >
                      {isDone ? "Mark Incomplete" : `Mark Stage ${st.num} Done`}
                    </Button>
                  )}
                </div>

                {/* Stage-specific direct controls */}
                {!isCaseSealed && st.num === 1 && (
                  <div className="pl-7 flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      disabled={isBusy}
                      onClick={() => handleRecordCredentialStatus("Verified Genuine")}
                    >
                      ✓ Credentials Verified Genuine
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs font-semibold"
                      disabled={isBusy}
                      onClick={() => handleRecordCredentialStatus("Insufficient Proof Requested")}
                    >
                      Request Additional Proof from Claimant
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="text-xs font-bold"
                      disabled={isBusy}
                      onClick={() => handleRecordCredentialStatus("Unverified / Rejected")}
                    >
                      ✕ Credentials Unverified / Bad Faith
                    </Button>
                  </div>
                )}

                {!isCaseSealed && st.num === 2 && (
                  <div className="pl-7 flex flex-wrap items-center gap-2 pt-1">
                    {!caseDoc.broadcastPausedByCase ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="text-xs font-bold gap-1.5"
                        disabled={isBusy}
                        onClick={() => handleToggleBroadcastFreeze(true)}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Pause Incumbent Broadcasts During Investigation
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs font-bold gap-1.5 border-emerald-500 text-emerald-700"
                        disabled={isBusy}
                        onClick={() => handleToggleBroadcastFreeze(false)}
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Lift Temporary Broadcast Freeze
                      </Button>
                    )}
                    <span className="text-[11px] text-muted-foreground">
                      Local businesses, Virtual High Street, and resident feeds remain 100% unaffected.
                    </span>
                  </div>
                )}

                {!isCaseSealed && st.num === 3 && (
                  <div className="pl-7 flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs font-bold border-sky-500/50"
                      disabled={isBusy}
                      onClick={handleStampMilestoneSnapshot}
                    >
                      Stamp Live Milestone &amp; Broadcast Snapshot to Timeline
                    </Button>
                  </div>
                )}

                {!isCaseSealed && st.num === 4 && (
                  <div className="pl-7 space-y-2.5 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={caseDoc.trackDecision === "Track A — Council Co-Governance" ? "default" : "outline"}
                        className="text-xs font-bold"
                        disabled={isBusy}
                        onClick={() => handleSelectTrack("Track A — Council Co-Governance")}
                      >
                        Track A: Compliant Leader (70% Kept + Council Co-Governance)
                      </Button>
                      <Button
                        size="sm"
                        variant={caseDoc.trackDecision === "Track B — 30-Day Handover" ? "default" : "outline"}
                        className="text-xs font-bold"
                        disabled={isBusy}
                        onClick={() => handleSelectTrack("Track B — 30-Day Handover")}
                      >
                        Track B: Non-Performance / Confidence Handover (30-Day Notice)
                      </Button>
                      <Button
                        size="sm"
                        variant={caseDoc.trackDecision === "Track B — Immediate Gross Breach" ? "destructive" : "outline"}
                        className="text-xs font-bold"
                        disabled={isBusy}
                        onClick={() => handleSelectTrack("Track B — Immediate Gross Breach")}
                      >
                        Track B: Gross Breach / Fraud (Immediate Removal)
                      </Button>
                      <Button
                        size="sm"
                        variant={caseDoc.trackDecision === "Dismiss Claim" ? "secondary" : "outline"}
                        className="text-xs font-semibold"
                        disabled={isBusy}
                        onClick={() => handleSelectTrack("Dismiss Claim")}
                      >
                        Dismiss Claim
                      </Button>
                    </div>

                    {targetCommId && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {!caseDoc.confidencePollId ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="text-xs font-bold gap-1.5"
                            disabled={isBusy}
                            onClick={handleLaunchConfidencePoll}
                          >
                            <Vote className="h-3.5 w-3.5 text-indigo-600" />
                            Optional: Launch 7-Day Resident Confidence Poll in {liveCommunity?.name || "Hub"}
                          </Button>
                        ) : (
                          <div className="rounded-lg border bg-background p-2.5 text-xs space-y-1">
                            <div className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                              <Vote className="h-3.5 w-3.5" />
                              Live Resident Confidence Poll Results
                            </div>
                            {linkedConfidencePoll?.options?.map((opt: any) => (
                              <div key={opt.id} className="flex items-center justify-between gap-4">
                                <span>{opt.text}:</span>
                                <strong>{opt.votes || 0} votes</strong>
                              </div>
                            )) || <span>Poll active (ID: {caseDoc.confidencePollId})</span>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {!isCaseSealed && st.num === 5 && (
                  <div className="pl-7 space-y-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                        disabled={isBusy}
                        onClick={handleServe30DayNotice}
                      >
                        Log Service of 30-Day Written Notice (Starts 10-Day Appeal Timer)
                      </Button>
                    </div>
                    <div className="space-y-1.5 max-w-2xl">
                      <Label className="text-xs font-bold">
                        10-Day Written Appeal Log &amp; Investigator Determination (If Received)
                      </Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Textarea
                          value={appealNotesInput}
                          onChange={(e) => setAppealNotesInput(e.target.value)}
                          placeholder="Record any written appeal submitted by the incumbent leader within the 10-day window and your determination..."
                          className="min-h-[68px] text-xs bg-background"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy || !appealNotesInput.trim()}
                          onClick={handleSaveAppealRecord}
                          className="shrink-0 font-bold text-xs"
                        >
                          Log Appeal Note
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {!isCaseSealed && st.num === 6 && (
                  <div className="pl-7 space-y-3 pt-1">
                    <div className="rounded-xl border bg-background p-4 space-y-3 max-w-3xl">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs font-bold">Governance Action to Execute</Label>
                          <Select
                            value={executionMode}
                            onValueChange={(v: any) => setExecutionMode(v)}
                          >
                            <SelectTrigger className="text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="co_governance">
                                Track A — Grant Council Co-Governance (Incumbent Keeps 70%)
                              </SelectItem>
                              <SelectItem value="swap_leader">
                                Track B — Remove &amp; Swap Leader (Incumbent → Free Personal)
                              </SelectItem>
                              <SelectItem value="revoke_to_personal">
                                Track B — Revoke Incumbent to Personal (Leave Hub Open)
                              </SelectItem>
                              <SelectItem value="dismiss_restore">
                                Dismiss Claim &amp; Restore Incumbent Active Status
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {(executionMode === "co_governance" || executionMode === "swap_leader") && (
                          <div className="space-y-1">
                            <Label className="text-xs font-bold">
                              Search / Filter Registered Incoming User
                            </Label>
                            <Input
                              value={incomingUserSearch}
                              onChange={(e) => setIncomingUserSearch(e.target.value)}
                              placeholder="Filter by name or email..."
                              className="text-xs"
                            />
                          </div>
                        )}
                      </div>

                      {(executionMode === "co_governance" || executionMode === "swap_leader") && (
                        <div className="space-y-1">
                          <Label className="text-xs font-bold">
                            Select Verified Incoming Council / Leader Account *
                          </Label>
                          <Select
                            value={selectedIncomingUserId}
                            onValueChange={setSelectedIncomingUserId}
                          >
                            <SelectTrigger className="text-xs">
                              <SelectValue placeholder="Choose registered user account..." />
                            </SelectTrigger>
                            <SelectContent>
                              {candidateIncomingUsers.map((u: any) => (
                                <SelectItem key={u.id} value={u.id}>
                                  {u.name} ({u.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div className="space-y-1">
                        <Label className="text-xs font-bold">
                          Official Decision &amp; 70% Stripe Payout Cut-Off Record *
                        </Label>
                        <Textarea
                          value={executionNotes}
                          onChange={(e) => setExecutionNotes(e.target.value)}
                          placeholder="State the final legal rationale and confirm any 70% net revenue cut-off reconciliation date under Financial Terms v2.0..."
                          className="min-h-[75px] text-xs"
                        />
                      </div>

                      <Button
                        onClick={handleExecuteGovernanceDecision}
                        disabled={isBusy}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                      >
                        {isBusy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                        Execute Atomic Governance Decision
                      </Button>
                    </div>

                    {caseDoc.resolutionOutcome && (
                      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs">
                        <strong className="text-emerald-800 dark:text-emerald-300 block">
                          Executed Outcome: {caseDoc.resolutionOutcome}
                        </strong>
                        <span className="text-muted-foreground">{caseDoc.resolutionSummary}</span>
                      </div>
                    )}
                  </div>
                )}

                {st.num === 7 && (
                  <div className="pl-7 space-y-2.5 pt-1">
                    {!isCaseSealed ? (
                      <div className="space-y-2 max-w-2xl">
                        <Textarea
                          value={closingSummary}
                          onChange={(e) => setClosingSummary(e.target.value)}
                          placeholder="Optional final closing sign-off note before sealing the case dossier and releasing admin non-interference locks..."
                          className="min-h-[68px] text-xs bg-background"
                        />
                        <Button
                          onClick={handleSealAndCloseCase}
                          disabled={isBusy}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Complete Investigation, Release Locks &amp; Seal Case File
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs">
                        <span>
                          <strong>Sealed Case Archive:</strong> Closed by {caseDoc.closedBy} on{" "}
                          {caseDoc.closedAt ? format(toDateSafe(caseDoc.closedAt), "PPP 'at' p") : "record"}.
                        </span>
                        {isOwner && (
                          <Button size="sm" variant="outline" onClick={handleReopenSealedCase} disabled={isBusy}>
                            Reopen Case (Owner Only)
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* PANEL D: COMPLETE CHRONOLOGICAL CASE TIMELINE */}
      <Card className="border-t-4 border-t-slate-700 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-600" />
            Complete Case Audit Timeline ({timelineEvents.length} Events)
          </CardTitle>
          <CardDescription>
            Immutable step-by-step chain of custody from initial Contact Form intake and Admin Triage handover through every Investigator note, notice, and final verdict.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative pl-6 border-l-2 border-indigo-500/30 space-y-5">
            {timelineEvents.map((ev: any, idx: number) => (
              <div key={ev.id || idx} className="relative">
                <span
                  className={cn(
                    "absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 border-background",
                    ev.type === "seal" || ev.type === "resolution"
                      ? "bg-emerald-600"
                      : ev.type === "freeze"
                      ? "bg-rose-600"
                      : ev.type === "note"
                      ? "bg-indigo-600"
                      : ev.type === "notice" || ev.type === "appeal"
                      ? "bg-amber-500"
                      : "bg-sky-600"
                  )}
                />
                <div className="rounded-xl border bg-card p-3.5 shadow-2xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-black text-foreground">{ev.title}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {ev.timestamp ? format(toDateSafe(ev.timestamp), "dd MMM yyyy 'at' HH:mm:ss") : ""}
                    </span>
                  </div>
                  <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">
                    {ev.actorName} ({ev.actorRole || "Investigator"})
                  </div>
                  <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed pt-0.5">
                    {ev.details}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
