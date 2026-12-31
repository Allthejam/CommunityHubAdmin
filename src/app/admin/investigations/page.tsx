"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Scale,
  ShieldAlert,
  Lock,
  PlusCircle,
  Search,
  Clock,
  CheckCircle2,
  Building2,
  User,
  FileText,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Gavel,
  BookOpen,
} from "lucide-react";
import {
  collection,
  doc,
  query,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { format } from "date-fns";

import { useFirestore, useUser, useDoc, useCollection, useMemoFirebase } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const MASTER_OWNER_EMAIL = "allan_jamieson@outlook.com";

const STAGE_LABELS: Record<number, string> = {
  1: "Stage 1: Verify Claimant Credentials",
  2: "Stage 2: Interim Broadcast Freeze Review",
  3: "Stage 3: Tenure, Milestone & Conduct Audit",
  4: "Stage 4: Track Selection / Confidence Poll",
  5: "Stage 5: 30-Day Notice & 10-Day Appeal",
  6: "Stage 6: Governance Execution & Stripe Cut-Off",
  7: "Stage 7: Case Sign-Off & Seal",
};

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

export default function LegalInvestigationsDeskPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(
    () => (user && db ? doc(db, "users", user.uid) : null),
    [user, db]
  );
  const { data: userProfile, isLoading: profileLoading } = useDoc<any>(userProfileRef);

  const isLegalInvestigatorUser = React.useMemo(() => {
    if (!user) return false;
    const email = user.email?.toLowerCase().trim();
    const role = userProfile?.role?.toLowerCase?.() || "";
    return (
      email === MASTER_OWNER_EMAIL ||
      role === "owner" ||
      role === "investigator" ||
      userProfile?.permissions?.viewLegalInvestigations === true ||
      userProfile?.permissions?.actionLegalInvestigator === true
    );
  }, [user, userProfile]);

  const casesQuery = useMemoFirebase(
    () => (db && isLegalInvestigatorUser ? query(collection(db, "legal_investigations")) : null),
    [db, isLegalInvestigatorUser]
  );
  const { data: cases, isLoading: casesLoading } = useCollection<any>(casesQuery);

  const communitiesQuery = useMemoFirebase(
    () => (db && isLegalInvestigatorUser ? query(collection(db, "communities")) : null),
    [db, isLegalInvestigatorUser]
  );
  const { data: communities } = useCollection<any>(communitiesQuery);

  const usersQuery = useMemoFirebase(
    () => (db && isLegalInvestigatorUser ? query(collection(db, "users")) : null),
    [db, isLegalInvestigatorUser]
  );
  const { data: allUsers } = useCollection<any>(usersQuery);

  const [activeTab, setActiveTab] = React.useState<string>("active");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  // Manual Case Creation Modal
  const [isNewCaseOpen, setIsNewCaseOpen] = React.useState(false);
  const [newSubject, setNewSubject] = React.useState("");
  const [newClaimantName, setNewClaimantName] = React.useState("");
  const [newClaimantEmail, setNewClaimantEmail] = React.useState("");
  const [newClaimantPhone, setNewClaimantPhone] = React.useState("");
  const [newClaimantCredentials, setNewClaimantCredentials] = React.useState("");
  const [newVerificationRef, setNewVerificationRef] = React.useState("");
  const [newTargetCommId, setNewTargetCommId] = React.useState("");
  const [newStatement, setNewStatement] = React.useState("");
  const [isCreating, setIsCreating] = React.useState(false);

  const sortedCommunities = React.useMemo(() => {
    if (!communities) return [];
    return [...communities].sort((a: any, b: any) => (a.name || "").localeCompare(b.name || ""));
  }, [communities]);

  const stats = React.useMemo(() => {
    const list = cases || [];
    return {
      total: list.length,
      active: list.filter((c: any) => c.status !== "Closed — Sealed").length,
      noticeWindow: list.filter((c: any) => c.status === "Notice / Appeal Window").length,
      frozen: list.filter((c: any) => c.broadcastPausedByCase && c.status !== "Closed — Sealed").length,
      closed: list.filter((c: any) => c.status === "Closed — Sealed").length,
    };
  }, [cases]);

  const filteredCases = React.useMemo(() => {
    const list = cases || [];
    const q = searchQuery.trim().toLowerCase();

    return list
      .filter((c: any) => {
        if (activeTab === "active" && c.status === "Closed — Sealed") return false;
        if (activeTab === "notice" && c.status !== "Notice / Appeal Window") return false;
        if (activeTab === "mine" && c.assignedInvestigatorId !== user?.uid) return false;
        if (activeTab === "closed" && c.status !== "Closed — Sealed") return false;

        if (!q) return true;
        const hay = [
          c.caseNumber,
          c.subject,
          c.targetCommunityName,
          c.claimant?.name,
          c.claimant?.email,
          c.claimant?.organisationCredentials,
          c.incumbentLeaderSnapshot?.name,
          c.assignedInvestigatorName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a: any, b: any) => toDateSafe(b.createdAt).getTime() - toDateSafe(a.createdAt).getTime());
  }, [cases, activeTab, searchQuery, user?.uid]);

  const handleCreateDirectCase = async () => {
    if (!db || !user) return;
    if (!newSubject.trim() || !newClaimantName.trim() || !newStatement.trim()) {
      toast({
        title: "Missing Case Fields",
        description: "Enter a case subject, claimant name, and initial statement/grounds.",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const year = new Date().getFullYear();
      const shortRand = Math.floor(1000 + Math.random() * 9000);
      const caseNumber = `CASE-${year}-${shortRand}`;
      const comm = sortedCommunities.find((c: any) => c.id === newTargetCommId) || null;

      const incumbentLeader =
        comm && allUsers
          ? allUsers.find((u: any) => {
              const directRole = (u.role || "").toLowerCase();
              const scopedRole = (u.communityRoles?.[comm.id]?.role || "").toLowerCase();
              const matchesHome =
                u.homeCommunityId === comm.id ||
                u.primaryHomeCommunityId === comm.id ||
                u.communityId === comm.id;
              return (
                scopedRole === "president" ||
                scopedRole === "leader" ||
                (matchesHome && (directRole === "president" || directRole === "leader"))
              );
            })
          : null;

      const actorName = userProfile?.name || user.displayName || user.email || "Legal Investigator";
      const nowIso = new Date().toISOString();
      const caseRef = doc(collection(db, "legal_investigations"));
      const batch = writeBatch(db);

      batch.set(caseRef, {
        caseNumber,
        sourceReportId: null,
        status: "Under Investigation",
        currentStage: 1,
        completedStages: [],
        trackDecision: null,
        subject: newSubject.trim(),
        category: "Community Leadership / Council Claim",
        claimant: {
          userId: null,
          name: newClaimantName.trim(),
          email: newClaimantEmail.trim(),
          phone: newClaimantPhone.trim(),
          organisationName: "",
          organisationRole: "",
          organisationCredentials: newClaimantCredentials.trim(),
          verificationReference: newVerificationRef.trim(),
          statement: newStatement.trim(),
          evidenceImages: [],
        },
        targetCommunityId: comm?.id || null,
        targetCommunityName: comm?.name || "Unspecified Community",
        incumbentLeaderSnapshot: incumbentLeader
          ? {
              userId: incumbentLeader.id,
              name: incumbentLeader.name || "Incumbent Leader",
              email: incumbentLeader.email || "",
              status: incumbentLeader.status || "active",
              stripeAccountId: incumbentLeader.stripeAccountId || incumbentLeader.stripeConnectId || null,
            }
          : null,
        assignedInvestigatorId: user.uid,
        assignedInvestigatorName: actorName,
        assignedInvestigatorEmail: user.email || null,
        escalatedByAdminId: user.uid,
        escalatedByAdminName: actorName,
        triageSummary: "Opened directly inside Legal & Investigations Desk.",
        broadcastPausedByCase: false,
        noticeServedAt: null,
        appealDeadlineAt: null,
        handoverEffectiveAt: null,
        appealReceivedNotes: "",
        resolutionOutcome: null,
        resolutionSummary: "",
        caseNotes: [],
        timeline: [
          {
            id: `tl_${Date.now()}_1`,
            timestamp: nowIso,
            actorName,
            actorRole: "Legal Investigator",
            type: "handover",
            title: "Case Ticket Opened Directly in Legal & Investigations Desk",
            details: `Opened case ${caseNumber} for ${comm?.name || "Unspecified Community"}. Claimant: ${newClaimantName.trim()}${
              newClaimantCredentials.trim() ? ` (${newClaimantCredentials.trim()})` : ""
            }. Non-interference lock activated.`,
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (comm?.id) {
        batch.update(doc(db, "communities", comm.id), {
          activeLegalCaseId: caseRef.id,
          activeLegalCaseNumber: caseNumber,
          updatedAt: serverTimestamp(),
        });
      }
      if (incumbentLeader?.id) {
        batch.update(doc(db, "users", incumbentLeader.id), {
          activeLegalCaseId: caseRef.id,
          activeLegalCaseNumber: caseNumber,
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(doc(collection(db, "audit_log")), {
        adminId: user.uid,
        adminNameSnapshot: actorName,
        action: "legal_investigation_case_created",
        category: "Communities & Hubs",
        details: `Opened Legal Investigation Ticket ${caseNumber} for ${comm?.name || "Unspecified Community"}.`,
        timestamp: serverTimestamp(),
        targetObject: { id: caseRef.id, name: caseNumber, type: "legal_investigation" },
      });

      await batch.commit();
      toast({
        title: `Case ${caseNumber} Created`,
        description: "Opening dedicated single-case workspace...",
      });
      setIsNewCaseOpen(false);
      router.push(`/admin/investigations/${caseRef.id}`);
    } catch (err: any) {
      toast({
        title: "Failed to Create Case",
        description: err?.message || "Could not create case file.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  if (isUserLoading || profileLoading) {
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
          <AlertTitle className="font-black text-base">
            Restricted Legal Department Workspace
          </AlertTitle>
          <AlertDescription className="text-sm mt-2">
            Access to active Legal &amp; Leadership Investigation tickets is strictly restricted to the Platform Owner and authorised Legal Investigators to prevent administrative interference during active governance reviews.
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="mt-6 w-full font-bold">
          <Link href="/admin/dashboard">Return to Admin Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-600/15 via-slate-900/5 to-sky-500/10 border-2 border-indigo-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-black text-xs uppercase tracking-widest">
            <Lock className="h-3.5 w-3.5" />
            Internal Legal Department • Isolated Chain-of-Custody Workspace
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-headline flex items-center gap-2.5">
            <Scale className="h-8 w-8 text-indigo-600" />
            Legal &amp; Leadership Investigations Desk
          </h1>
          <p className="text-sm text-muted-foreground max-w-3xl">
            Self-contained ticket workspace for Community Leadership disputes, Council Co-Governance claims, milestone audits, and formal handovers. While a case is open, general admin actions on the target community&apos;s leadership are locked.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button asChild variant="outline" size="sm" className="font-bold gap-1.5">
            <Link href="/admin/marketing/manuals">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Investigator SOP-01 Manual
            </Link>
          </Button>
          <Button
            onClick={() => setIsNewCaseOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5"
          >
            <PlusCircle className="h-4 w-4" />
            Open Direct Legal Case
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-t-4 border-t-indigo-600 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Active Investigations
              </p>
              <Scale className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {stats.active}
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                30-Day Notice / Appeal Window
              </p>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {stats.noticeWindow}
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-rose-500 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Broadcast Freeze Active
              </p>
              <ShieldAlert className="h-4 w-4 text-rose-600" />
            </div>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
              {stats.frozen}
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-emerald-600 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Closed &amp; Sealed Dossiers
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {stats.closed}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Case Register Table */}
      <Card className="border-t-4 border-t-indigo-600 shadow-sm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Gavel className="h-5 w-5 text-indigo-600" />
                Legal Case Register
              </CardTitle>
              <CardDescription>
                Open any ticket to view live community milestones, record investigation notes, manage notices/appeals, and execute governance decisions in one self-contained screen.
              </CardDescription>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search case #, community, claimant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto">
              <TabsTrigger value="active" className="text-xs font-bold">
                Active Queue ({stats.active})
              </TabsTrigger>
              <TabsTrigger value="mine" className="text-xs font-bold">
                Assigned to Me
              </TabsTrigger>
              <TabsTrigger value="notice" className="text-xs font-bold">
                Notice &amp; Appeal ({stats.noticeWindow})
              </TabsTrigger>
              <TabsTrigger value="closed" className="text-xs font-bold">
                Sealed Archive ({stats.closed})
              </TabsTrigger>
              <TabsTrigger value="all" className="text-xs font-bold">
                All Cases ({stats.total})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case Ticket</TableHead>
                  <TableHead>Target Community</TableHead>
                  <TableHead>Claimant &amp; Credentials</TableHead>
                  <TableHead>Current Stage &amp; Status</TableHead>
                  <TableHead>Investigator / Notes</TableHead>
                  <TableHead className="text-right">Workspace</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {casesLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading Legal Case Register...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredCases.length > 0 ? (
                  filteredCases.map((c: any) => {
                    const isClosed = c.status === "Closed — Sealed";
                    const notesCount = Array.isArray(c.caseNotes) ? c.caseNotes.length : 0;
                    const timelineCount = Array.isArray(c.timeline) ? c.timeline.length : 0;

                    return (
                      <TableRow key={c.id} className="hover:bg-muted/50">
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="font-mono font-black text-xs text-indigo-700 dark:text-indigo-300">
                              {c.caseNumber}
                            </span>
                            <span className="font-semibold text-xs line-clamp-1 max-w-[220px]">
                              {c.subject}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              Opened {c.createdAt ? format(toDateSafe(c.createdAt), "dd MMM yyyy") : "Recently"}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="font-bold text-xs flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-primary" />
                              {c.targetCommunityName || "Unspecified"}
                            </span>
                            {c.incumbentLeaderSnapshot?.name && (
                              <span className="text-[11px] text-muted-foreground">
                                Incumbent: <strong>{c.incumbentLeaderSnapshot.name}</strong>
                              </span>
                            )}
                            {c.broadcastPausedByCase && !isClosed && (
                              <Badge variant="destructive" className="w-fit text-[9px] px-1.5 py-0">
                                Broadcasts Frozen
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col gap-0.5 text-xs">
                            <span className="font-semibold flex items-center gap-1">
                              <User className="h-3 w-3 text-indigo-500" />
                              {c.claimant?.name || "Claimant"}
                            </span>
                            {c.claimant?.email && (
                              <span className="text-[11px] text-muted-foreground">
                                {c.claimant.email}
                              </span>
                            )}
                            {c.claimant?.organisationCredentials && (
                              <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 line-clamp-1 max-w-[210px]">
                                {c.claimant.organisationCredentials}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge
                              variant="outline"
                              className={cn(
                                "w-fit text-[10px] font-bold",
                                isClosed
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : c.status === "Notice / Appeal Window"
                                  ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                                  : "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
                              )}
                            >
                              {isClosed ? "Closed — Sealed" : c.status || "Open"}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {STAGE_LABELS[c.currentStage || 1] || `Stage ${c.currentStage || 1}`}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col gap-0.5 text-xs">
                            <span className="font-semibold">
                              {c.assignedInvestigatorName || "Legal Dept Queue"}
                            </span>
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <FileText className="h-3 w-3" />
                              {notesCount} note{notesCount === 1 ? "" : "s"} • {timelineCount} log events
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5">
                            <Link href={`/admin/investigations/${c.id}`}>
                              Open Case
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-1.5">
                        <Scale className="h-6 w-6 text-muted-foreground/60" />
                        <p className="text-sm font-semibold">No investigation tickets in this view.</p>
                        <p className="text-xs">
                          Complaints verified in <strong>Platform Reports</strong> appear here automatically once escalated to Legal, or click <strong>Open Direct Legal Case</strong> above.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* DIRECT LEGAL CASE CREATION MODAL */}
      <Dialog open={isNewCaseOpen} onOpenChange={setIsNewCaseOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-black text-lg text-indigo-700 dark:text-indigo-300">
              <Scale className="h-5 w-5" />
              Open Direct Legal Investigation Ticket
            </DialogTitle>
            <DialogDescription>
              Create a sealed case file directly inside the Legal Desk (for example, following a direct letter, telephone enquiry, or internal referral).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Case Subject *</Label>
              <Input
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="e.g., Leadership Claim — Kilmacolm Community Council"
              />
            </div>

            <div className="space-y-2">
              <Label>Target Community Hub</Label>
              <Select value={newTargetCommId} onValueChange={setNewTargetCommId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select community hub..." />
                </SelectTrigger>
                <SelectContent>
                  {sortedCommunities.map((comm: any) => (
                    <SelectItem key={comm.id} value={comm.id}>
                      {comm.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Claimant Full Name *</Label>
                <Input
                  value={newClaimantName}
                  onChange={(e) => setNewClaimantName(e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Claimant Email (Any Provider)</Label>
                <Input
                  type="email"
                  value={newClaimantEmail}
                  onChange={(e) => setNewClaimantEmail(e.target.value)}
                  placeholder="Outlook, Gmail, Yahoo, etc."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Claimant Phone</Label>
                <Input
                  value={newClaimantPhone}
                  onChange={(e) => setNewClaimantPhone(e.target.value)}
                  placeholder="07700..."
                />
              </div>
              <div className="space-y-1.5">
                <Label>Organisation &amp; Role Credentials</Label>
                <Input
                  value={newClaimantCredentials}
                  onChange={(e) => setNewClaimantCredentials(e.target.value)}
                  placeholder="e.g., Secretary, Community Council"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Verification Links / Supporting Referees</Label>
              <Input
                value={newVerificationRef}
                onChange={(e) => setNewVerificationRef(e.target.value)}
                placeholder="Minutes URL, website, charity reg, or referee contact"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Initial Claim / Investigation Grounds *</Label>
              <Textarea
                value={newStatement}
                onChange={(e) => setNewStatement(e.target.value)}
                placeholder="Detail the initial claim or concern..."
                className="min-h-[100px]"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsNewCaseOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateDirectCase}
              disabled={isCreating}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Ticket &amp; Open Workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
