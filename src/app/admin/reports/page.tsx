"use client";

import * as React from "react";
import Link from "next/link";
import {
  Eye,
  CheckCircle,
  Archive,
  MoreHorizontal,
  Loader2,
  ArrowUpDown,
  User,
  ShieldAlert,
  Save,
  Clock,
  AlertTriangle,
  FileWarning,
  CheckCircle2,
  ExternalLink,
  FileText,
  Calendar,
  ImageIcon,
  Scale,
  Lock,
  Building2,
  Mail,
  Phone,
  ArrowRight,
} from "lucide-react";
import {
  collection,
  query,
  doc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { useCollection, useFirestore, useUser, useDoc, useMemoFirebase } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays, addDays } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateReportStatusAction } from "@/lib/actions/reportActions";

type ReportStatus = "New" | "In Progress" | "Escalated to Legal" | "Resolved" | "Archived";

type Report = {
  id: string;
  subject: string;
  reporterName: string;
  createdAt: any;
  status: ReportStatus;
  description: string;
  rawStatement?: string;
  severity: "Low" | "Moderate" | "Severe";
  category?: string;
  categoryLabel?: string;
  image?: string;
  images?: string[];
  reporterId: string;
  claimantEmail?: string;
  claimantPhone?: string;
  contactDetail?: string;
  isLeadershipClaim?: boolean;
  targetCommunityId?: string | null;
  targetCommunityName?: string | null;
  organisationName?: string | null;
  organisationRole?: string | null;
  organisationCredentials?: string | null;
  verificationReference?: string | null;
  resolutionNotes?: string;
  resolvedAt?: any;
  resolvedBy?: string;
  communityId?: string;
  escalatedCaseId?: string;
  escalatedCaseNumber?: string;
  escalatedAt?: any;
  escalatedByName?: string;
};

const MASTER_OWNER_EMAIL = "allan_jamieson@outlook.com";

const StatusBadge = ({ status }: { status: ReportStatus }) => {
  const statusStyles: { [key in ReportStatus]: string } = {
    New: "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700 font-bold",
    "In Progress": "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700 font-bold",
    "Escalated to Legal": "bg-indigo-100 text-indigo-900 border-indigo-400 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700 font-black",
    Resolved: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700 font-bold",
    Archived: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 font-semibold",
  };
  return (
    <Badge variant="outline" className={cn("shadow-2xs text-xs px-2 py-0.5", statusStyles[status] || statusStyles.New)}>
      {status === "Escalated to Legal" && <Lock className="h-3 w-3 mr-1 inline" />}
      {status}
    </Badge>
  );
};

const SeverityBadge = ({ severity }: { severity: Report["severity"] }) => {
  const severityStyles = {
    Low: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300",
    Moderate: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700 font-bold",
    Severe: "bg-rose-600 text-white font-black shadow-xs",
  };
  return (
    <Badge variant={severity === "Severe" ? "default" : "outline"} className={cn("text-[11px] px-2 py-0.5", severityStyles[severity] || severityStyles.Moderate)}>
      {severity || "Moderate"}
    </Badge>
  );
};

const TABS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "New", label: "New" },
  { value: "In Progress", label: "In Progress" },
  { value: "Escalated to Legal", label: "Handed to Legal" },
  { value: "Resolved", label: "Resolved" },
  { value: "Archived", label: "Archived" },
];

function getReportDate(d: any): Date {
  if (!d) return new Date(0);
  if (d instanceof Date) return d;
  if (typeof d?.toDate === "function") return d.toDate();
  if (typeof d === "object" && ("seconds" in d || "_seconds" in d)) {
    return new Date(Number(d.seconds ?? d._seconds) * 1000);
  }
  const parsed = new Date(d);
  return !isNaN(parsed.getTime()) ? parsed : new Date(0);
}

export default function LeaderReportsPage() {
  const { user } = useUser();
  const db = useFirestore();
  const userProfileRef = useMemoFirebase(() => (user && db ? doc(db, "users", user.uid) : null), [user, db]);
  const { data: userProfile } = useDoc<any>(userProfileRef);

  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("all");
  const [viewingReport, setViewingReport] = React.useState<Report | null>(null);
  const [resolutionNotes, setResolutionNotes] = React.useState("");
  const [sorting, setSorting] = React.useState<{ key: keyof Report; order: "asc" | "desc" }>({
    key: "createdAt",
    order: "desc",
  });

  // Handover to Legal Investigator Modal state
  const [escalatingReport, setEscalatingReport] = React.useState<Report | null>(null);
  const [escalateCommunityId, setEscalateCommunityId] = React.useState<string>("");
  const [assignedInvestigatorId, setAssignedInvestigatorId] = React.useState<string>("unassigned");
  const [triageSummary, setTriageSummary] = React.useState<string>("");
  const [isEscalating, setIsEscalating] = React.useState(false);

  const reportsQuery = useMemoFirebase(() => (db ? query(collection(db, "platform_reports")) : null), [db]);
  const { data: reports, isLoading } = useCollection<Report>(reportsQuery);

  const communitiesQuery = useMemoFirebase(() => (db ? query(collection(db, "communities")) : null), [db]);
  const { data: communities } = useCollection<any>(communitiesQuery);

  const usersQuery = useMemoFirebase(() => (db ? query(collection(db, "users")) : null), [db]);
  const { data: allUsers } = useCollection<any>(usersQuery);

  const isLegalInvestigatorUser = React.useMemo(() => {
    const email = user?.email?.toLowerCase().trim();
    const role = userProfile?.role?.toLowerCase?.() || "";
    return (
      email === MASTER_OWNER_EMAIL ||
      role === "owner" ||
      role === "investigator" ||
      userProfile?.permissions?.viewLegalInvestigations === true ||
      userProfile?.permissions?.actionLegalInvestigator === true
    );
  }, [user, userProfile]);

  const availableInvestigators = React.useMemo(() => {
    if (!allUsers) return [];
    return allUsers.filter((u: any) => {
      const email = u.email?.toLowerCase?.() || "";
      const role = u.role?.toLowerCase?.() || "";
      return (
        email === MASTER_OWNER_EMAIL ||
        role === "owner" ||
        role === "investigator" ||
        u.permissions?.viewLegalInvestigations === true ||
        u.permissions?.actionLegalInvestigator === true
      );
    });
  }, [allUsers]);

  const sortedCommunities = React.useMemo(() => {
    if (!communities) return [];
    return [...communities].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [communities]);

  const normalizeReportStatus = (status: string | undefined, report?: Report): ReportStatus => {
    if (report?.escalatedCaseId) return "Escalated to Legal";
    if (!status) return "New";
    const s = status.toLowerCase();
    if (s.includes("escalated") || s.includes("legal")) return "Escalated to Legal";
    if (s === "new" || s === "pending") return "New";
    if (s === "in progress" || s === "inprogress") return "In Progress";
    if (s === "resolved" || s === "complete") return "Resolved";
    if (s === "archived") return "Archived";
    return status as ReportStatus;
  };

  const handleUpdateStatus = async (report: Report, status: ReportStatus, notes?: string) => {
    if (report.escalatedCaseId || normalizeReportStatus(report.status, report) === "Escalated to Legal") {
      toast({
        title: "Locked by Legal Department",
        description: `This submission has been handed over to Legal Investigations (${report.escalatedCaseNumber || "Active Case"}) and cannot be modified from Platform Reports.`,
        variant: "destructive",
      });
      return;
    }

    // Client-first Firestore write to avoid App Hosting 7_PERMISSION_DENIED
    if (db) {
      try {
        const updateData: any = { status, updatedAt: serverTimestamp() };
        if (status === "In Progress") {
          updateData.acknowledgedAt = serverTimestamp();
          updateData.acknowledgedBy = userProfile?.name || user?.email || "Platform Administration";
        }
        if (status === "Resolved") {
          updateData.resolvedAt = serverTimestamp();
          updateData.resolvedBy = userProfile?.name || user?.email || "Platform Administration";
          if (notes) updateData.resolutionNotes = notes;
        }
        if (status === "Archived") {
          updateData.archivedAt = serverTimestamp();
          updateData.archivedBy = userProfile?.name || user?.email || "Platform Administration";
        }
        await updateDoc(doc(db, "platform_reports", report.id), updateData);
        toast({ title: "Success", description: `Report status updated to ${status}.` });
        return;
      } catch (clientErr) {
        console.warn("[Reports] Client update fallback to server action:", clientErr);
      }
    }

    try {
      const result = await updateReportStatusAction({
        reportId: report.id,
        status,
        resolutionNotes: notes,
        resolvedBy: userProfile?.name,
        reportType: "platform",
      });
      if (result.success) {
        toast({ title: "Success", description: `Report status updated to ${status}.` });
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update report status.",
        variant: "destructive",
      });
    }
  };

  const openEscalateModal = (report: Report) => {
    setEscalatingReport(report);
    const matchedCommId =
      report.targetCommunityId ||
      report.communityId ||
      sortedCommunities.find(
        (c) =>
          report.targetCommunityName &&
          c.name?.toLowerCase() === report.targetCommunityName.toLowerCase()
      )?.id ||
      "";
    setEscalateCommunityId(matchedCommId);
    setAssignedInvestigatorId("unassigned");
    setTriageSummary("");
  };

  const handleConfirmEscalateToLegal = async () => {
    if (!db || !user || !escalatingReport) return;
    if (!triageSummary.trim()) {
      toast({
        title: "Triage Handover Note Required",
        description: "Briefly record why this complaint/claim is being handed over to the Legal Investigator team.",
        variant: "destructive",
      });
      return;
    }

    setIsEscalating(true);
    try {
      const year = new Date().getFullYear();
      const shortRand = Math.floor(1000 + Math.random() * 9000);
      const caseNumber = `CASE-${year}-${shortRand}`;

      const targetComm = sortedCommunities.find((c) => c.id === escalateCommunityId) || null;
      const resolvedCommId = targetComm?.id || escalatingReport.targetCommunityId || null;
      const resolvedCommName =
        targetComm?.name || escalatingReport.targetCommunityName || "Unspecified Community";

      // Snapshot incumbent leader if a community is linked
      const incumbentLeader =
        resolvedCommId && allUsers
          ? allUsers.find((u: any) => {
              const directRole = (u.role || "").toLowerCase();
              const scopedRole = (u.communityRoles?.[resolvedCommId]?.role || "").toLowerCase();
              const matchesHome =
                u.homeCommunityId === resolvedCommId ||
                u.primaryHomeCommunityId === resolvedCommId ||
                u.communityId === resolvedCommId;
              return (
                scopedRole === "president" ||
                scopedRole === "leader" ||
                (matchesHome && (directRole === "president" || directRole === "leader"))
              );
            })
          : null;

      const assignedStaff =
        assignedInvestigatorId !== "unassigned"
          ? availableInvestigators.find((i: any) => i.id === assignedInvestigatorId)
          : null;

      const adminName = userProfile?.name || user.displayName || user.email || "Platform Admin";
      const nowIso = new Date().toISOString();
      const submittedIso = getReportDate(escalatingReport.createdAt).toISOString();

      const newCaseRef = doc(collection(db, "legal_investigations"));
      const batch = writeBatch(db);

      const evidenceImages: string[] =
        Array.isArray(escalatingReport.images) && escalatingReport.images.length > 0
          ? escalatingReport.images
          : escalatingReport.image
          ? [escalatingReport.image]
          : [];

      // 1. Create Sealed Legal Investigation Ticket
      batch.set(newCaseRef, {
        caseNumber,
        sourceReportId: escalatingReport.id,
        status: "Open",
        currentStage: 1,
        completedStages: [],
        trackDecision: null,
        subject: escalatingReport.subject,
        category: escalatingReport.categoryLabel || escalatingReport.category || "Leadership / Governance Claim",
        claimant: {
          userId:
            escalatingReport.reporterId && escalatingReport.reporterId !== "public_contact"
              ? escalatingReport.reporterId
              : null,
          name: escalatingReport.reporterName || "Claimant",
          email: escalatingReport.claimantEmail || escalatingReport.contactDetail || "",
          phone: escalatingReport.claimantPhone || "",
          organisationName: escalatingReport.organisationName || "",
          organisationRole: escalatingReport.organisationRole || "",
          organisationCredentials: escalatingReport.organisationCredentials || "",
          verificationReference: escalatingReport.verificationReference || "",
          statement: escalatingReport.rawStatement || escalatingReport.description || "",
          evidenceImages,
        },
        targetCommunityId: resolvedCommId,
        targetCommunityName: resolvedCommName,
        incumbentLeaderSnapshot: incumbentLeader
          ? {
              userId: incumbentLeader.id,
              name: incumbentLeader.name || "Incumbent Leader",
              email: incumbentLeader.email || "",
              status: incumbentLeader.status || "active",
              stripeAccountId: incumbentLeader.stripeAccountId || incumbentLeader.stripeConnectId || null,
            }
          : null,
        assignedInvestigatorId: assignedStaff?.id || null,
        assignedInvestigatorName: assignedStaff?.name || "Legal Department Queue",
        assignedInvestigatorEmail: assignedStaff?.email || null,
        escalatedByAdminId: user.uid,
        escalatedByAdminName: adminName,
        triageSummary: triageSummary.trim(),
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
            timestamp: submittedIso,
            actorName: escalatingReport.reporterName || "Claimant",
            actorRole: "Claimant Intake",
            type: "intake",
            title: "Step 1 — Initial Complaint / Leadership Claim Received",
            details: `Submitted via Contact / Report Form. Subject: "${escalatingReport.subject}".${
              escalatingReport.organisationCredentials
                ? ` Declared Credentials: ${escalatingReport.organisationCredentials}.`
                : ""
            }`,
          },
          {
            id: `tl_${Date.now()}_2`,
            timestamp: nowIso,
            actorName: adminName,
            actorRole: "Admin Triage",
            type: "handover",
            title: "Step 2 — Verified as Real Concern & Handed Over to Legal Investigator",
            details: `Triage Handover Note: ${triageSummary.trim()}${
              assignedStaff ? ` | Assigned to: ${assignedStaff.name}.` : " | Placed in Legal Investigator Queue."
            } General Admin access to this complaint and target hub leadership is now locked.`,
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 2. Lock the original Platform Report so general admins cannot interfere
      batch.update(doc(db, "platform_reports", escalatingReport.id), {
        status: "Escalated to Legal",
        escalatedCaseId: newCaseRef.id,
        escalatedCaseNumber: caseNumber,
        escalatedAt: serverTimestamp(),
        escalatedById: user.uid,
        escalatedByName: adminName,
        triageSummary: triageSummary.trim(),
        updatedAt: serverTimestamp(),
      });

      // 3. Apply non-interference Legal Case Lock on Target Community & Incumbent Leader
      if (resolvedCommId) {
        batch.update(doc(db, "communities", resolvedCommId), {
          activeLegalCaseId: newCaseRef.id,
          activeLegalCaseNumber: caseNumber,
          updatedAt: serverTimestamp(),
        });
      }
      if (incumbentLeader?.id) {
        batch.update(doc(db, "users", incumbentLeader.id), {
          activeLegalCaseId: newCaseRef.id,
          activeLegalCaseNumber: caseNumber,
          updatedAt: serverTimestamp(),
        });
      }

      // 4. Notify Assigned Investigator (or Platform Admin / Owner) & Log Audit Entry
      batch.set(doc(collection(db, "notifications")), {
        recipientId: assignedStaff?.id || "platform_admin",
        type: "Legal Investigation Assigned",
        subject: `⚖️ New Legal Case ${caseNumber}: ${resolvedCommName}`,
        from: adminName,
        date: nowIso,
        status: "new",
        relatedId: newCaseRef.id,
        targetApp: "admin",
      });

      batch.set(doc(collection(db, "audit_log")), {
        adminId: user.uid,
        adminNameSnapshot: adminName,
        action: "report_escalated_to_legal_investigator",
        category: "Reports & Moderation",
        details: `Escalated report "${escalatingReport.subject}" into Legal Investigation Ticket ${caseNumber} (${resolvedCommName}). General admin interference lock activated.`,
        timestamp: serverTimestamp(),
        targetObject: {
          id: newCaseRef.id,
          name: caseNumber,
          type: "legal_investigation",
        },
      });

      await batch.commit();

      toast({
        title: `Handed Over to Legal Dept (${caseNumber})`,
        description:
          "Case ticket created and locked to the Legal Investigator desk. General admin interference is now blocked.",
      });
      setEscalatingReport(null);
      setViewingReport(null);
    } catch (err: any) {
      console.error("Failed to escalate report to legal:", err);
      toast({
        title: "Escalation Failed",
        description: err?.message || "Could not create Legal Investigation ticket.",
        variant: "destructive",
      });
    } finally {
      setIsEscalating(false);
    }
  };

  const handleSaveAndResolve = () => {
    if (viewingReport) {
      handleUpdateStatus(viewingReport, "Resolved", resolutionNotes);
      setViewingReport(null);
      setResolutionNotes("");
    }
  };

  const handleSort = (key: keyof Report) => {
    setSorting((prev) => ({
      key,
      order: prev.key === key && prev.order === "asc" ? "desc" : "asc",
    }));
  };

  const filteredAndSortedReports = React.useMemo(() => {
    if (!reports) return [];
    let filtered = reports;
    if (activeTab !== "all") {
      filtered = reports.filter((report) => normalizeReportStatus(report.status, report) === activeTab);
    }

    return [...filtered].sort((a, b) => {
      const key = sorting.key;
      const order = sorting.order === "asc" ? 1 : -1;

      let valA = a[key as keyof Report] as any;
      let valB = b[key as keyof Report] as any;

      if (key === "createdAt") {
        valA = getReportDate(a.createdAt);
        valB = getReportDate(b.createdAt);
        return (valA.getTime() - valB.getTime()) * order;
      }
      if (typeof valA === "string" && typeof valB === "string") {
        return valA.localeCompare(valB) * order;
      }
      return 0;
    });
  }, [reports, activeTab, sorting]);

  const ArchiveCountdown = ({ resolvedAt }: { resolvedAt?: any }) => {
    if (!resolvedAt) return null;
    const resolvedDate = getReportDate(resolvedAt);
    const deletionDate = addDays(resolvedDate, 90);
    const daysRemaining = differenceInDays(deletionDate, new Date());

    if (daysRemaining <= 0) {
      return <span className="text-xs text-muted-foreground">Ready for archival</span>;
    }

    return <span className="text-xs text-muted-foreground">Archives in {daysRemaining} days</span>;
  };

  const reportStats = React.useMemo(() => {
    const list = reports || [];
    return {
      total: list.length,
      newReports: list.filter((r) => normalizeReportStatus(r.status, r) === "New").length,
      inProgress: list.filter((r) => normalizeReportStatus(r.status, r) === "In Progress").length,
      escalated: list.filter((r) => normalizeReportStatus(r.status, r) === "Escalated to Legal").length,
      resolved: list.filter((r) => normalizeReportStatus(r.status, r) === "Resolved").length,
    };
  }, [reports]);

  return (
    <>
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-500/10 via-primary/5 to-indigo-500/10 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wider mb-1">
              <FileWarning className="h-3.5 w-3.5" />
              Step 2 — Intake Triage, Safety &amp; Legal Escalation
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-headline flex items-center gap-2 text-foreground">
              <ShieldAlert className="h-7 w-7 text-rose-600" />
              Platform Reports &amp; Contact Submissions
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Review incoming Contact Us enquiries, user reports, and Community Leadership claims. Verified governance disputes can be handed directly over to the Legal Investigator Desk.
            </p>
          </div>
          {isLegalInvestigatorUser && (
            <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 shrink-0">
              <Link href="/admin/investigations">
                <Scale className="h-4 w-4" />
                Open Legal Investigator Desk ({reportStats.escalated})
              </Link>
            </Button>
          )}
        </div>

        {/* KPI Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="border-t-4 border-t-slate-500 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between pb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Submissions</p>
                <div className="p-1.5 rounded-lg bg-slate-500/10 text-slate-600">
                  <FileWarning className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black">{reportStats.total}</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-rose-500 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between pb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">New Triage</p>
                <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600">
                  <AlertTriangle className="h-4 w-4 animate-pulse" />
                </div>
              </div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400">{reportStats.newReports}</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-amber-500 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between pb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">In Progress</p>
                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{reportStats.inProgress}</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-indigo-600 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between pb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Handed to Legal</p>
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
                  <Scale className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{reportStats.escalated}</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-emerald-500 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between pb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Resolved</p>
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <CheckCircle className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{reportStats.resolved}</div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-t-4 border-t-rose-500 shadow-sm">
          <CardHeader className="bg-gradient-to-r from-rose-500/5 via-transparent to-transparent rounded-t-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
              <div>
                <CardTitle className="text-lg font-bold">Incoming Triage Queue</CardTitle>
                <CardDescription>
                  Review submissions and resolve standard support items, or escalate verified leadership/governance claims to the Legal Investigator team.
                </CardDescription>
              </div>
            </div>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 h-auto">
                {TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="text-xs sm:text-sm font-semibold">
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <Button variant="ghost" onClick={() => handleSort("subject")}>
                        Subject <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" onClick={() => handleSort("status")}>
                        Status <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" onClick={() => handleSort("severity")}>
                        Severity <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" onClick={() => handleSort("reporterName")}>
                        Submitted By <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" onClick={() => handleSort("createdAt")}>
                        Date <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Loading reports...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredAndSortedReports.length > 0 ? (
                    filteredAndSortedReports.map((report) => {
                      const normStatus = normalizeReportStatus(report.status, report);
                      const isLockedLegal = normStatus === "Escalated to Legal";
                      const isClaim =
                        report.isLeadershipClaim ||
                        (report.category || "").toLowerCase().includes("leadership") ||
                        (report.category || "").toLowerCase().includes("council");

                      return (
                        <ContextMenu key={report.id}>
                          <ContextMenuTrigger asChild>
                            <TableRow className="cursor-context-menu hover:bg-muted/50 transition-colors">
                              <TableCell className="font-medium">
                                <div className="flex flex-col gap-1">
                                  <span>{report.subject}</span>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {isClaim && (
                                      <Badge variant="outline" className="text-[10px] border-indigo-500/40 text-indigo-700 dark:text-indigo-300 bg-indigo-500/5 font-bold">
                                        <Scale className="h-2.5 w-2.5 mr-1" />
                                        Leadership / Governance Claim
                                      </Badge>
                                    )}
                                    {report.targetCommunityName && (
                                      <Badge variant="secondary" className="text-[10px] font-semibold">
                                        <Building2 className="h-2.5 w-2.5 mr-1" />
                                        {report.targetCommunityName}
                                      </Badge>
                                    )}
                                    {report.escalatedCaseNumber && (
                                      <Badge className="text-[10px] bg-indigo-600 text-white font-mono">
                                        {report.escalatedCaseNumber}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <StatusBadge status={normStatus} />
                                  {normStatus === "Resolved" && report.resolvedAt && (
                                    <ArchiveCountdown resolvedAt={report.resolvedAt} />
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <SeverityBadge severity={report.severity} />
                              </TableCell>
                              <TableCell>
                                {report.reporterName ? (
                                  <div className="flex flex-col text-xs">
                                    <span className="font-semibold flex items-center gap-1.5">
                                      <User className="h-3 w-3" />
                                      {report.reporterName}
                                    </span>
                                    {(report.claimantEmail || report.contactDetail) && (
                                      <span className="text-[11px] text-muted-foreground">
                                        {report.claimantEmail || report.contactDetail}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">Anonymous</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {report.createdAt ? format(getReportDate(report.createdAt), "PPP") : "N/A"}
                              </TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                      <span className="sr-only">Open menu</span>
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuItem
                                      onSelect={(e) => {
                                        e.preventDefault();
                                        setViewingReport(report);
                                      }}
                                    >
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Submission
                                    </DropdownMenuItem>
                                    {!isLockedLegal && normStatus !== "Resolved" && normStatus !== "Archived" && (
                                      <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                          className="text-indigo-700 dark:text-indigo-300 font-bold focus:text-indigo-700"
                                          onSelect={(e) => {
                                            e.preventDefault();
                                            openEscalateModal(report);
                                          }}
                                        >
                                          <Scale className="mr-2 h-4 w-4" />
                                          Escalate to Legal Investigator
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        {normStatus === "New" && (
                                          <DropdownMenuItem onClick={() => handleUpdateStatus(report, "In Progress")}>
                                            <CheckCircle className="mr-2 h-4 w-4" /> Acknowledge &amp; Begin
                                          </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem onClick={() => handleUpdateStatus(report, "Archived")}>
                                          <Archive className="mr-2 h-4 w-4" /> Archive
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                    {isLockedLegal && isLegalInvestigatorUser && report.escalatedCaseId && (
                                      <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem asChild>
                                          <Link href={`/admin/investigations/${report.escalatedCaseId}`} className="font-bold text-indigo-600">
                                            <Scale className="mr-2 h-4 w-4" />
                                            Open Legal Case ({report.escalatedCaseNumber})
                                          </Link>
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          </ContextMenuTrigger>
                          <ContextMenuContent className="w-64">
                            <ContextMenuLabel>Triage Actions</ContextMenuLabel>
                            <ContextMenuSeparator />
                            <ContextMenuItem onSelect={() => setViewingReport(report)}>
                              <Eye className="mr-2 h-4 w-4" /> View Full Details
                            </ContextMenuItem>
                            {!isLockedLegal && normStatus !== "Resolved" && normStatus !== "Archived" && (
                              <>
                                <ContextMenuItem
                                  className="font-bold text-indigo-700 dark:text-indigo-300"
                                  onSelect={() => openEscalateModal(report)}
                                >
                                  <Scale className="mr-2 h-4 w-4" /> Escalate to Legal Investigator
                                </ContextMenuItem>
                                {normStatus === "New" && (
                                  <ContextMenuItem onClick={() => handleUpdateStatus(report, "In Progress")}>
                                    <CheckCircle className="mr-2 h-4 w-4" /> Acknowledge &amp; Begin
                                  </ContextMenuItem>
                                )}
                              </>
                            )}
                          </ContextMenuContent>
                        </ContextMenu>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                        No submissions in this category.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* VIEW SUBMISSION DETAILS DIALOG */}
      <Dialog
        open={!!viewingReport}
        onOpenChange={() => {
          setViewingReport(null);
          setResolutionNotes("");
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden shadow-2xl border-2">
          {viewingReport && (() => {
            const normStatus = normalizeReportStatus(viewingReport.status, viewingReport);
            const isLockedLegal = normStatus === "Escalated to Legal";
            const allImages =
              Array.isArray(viewingReport.images) && viewingReport.images.length > 0
                ? viewingReport.images
                : viewingReport.image
                ? [viewingReport.image]
                : [];

            return (
              <>
                <div
                  className={cn(
                    "p-5 border-b relative",
                    isLockedLegal
                      ? "bg-gradient-to-r from-indigo-600/15 via-indigo-500/5 to-transparent border-indigo-300 dark:border-indigo-800"
                      : viewingReport.severity === "Severe"
                      ? "bg-gradient-to-r from-rose-500/15 via-rose-500/5 to-transparent border-rose-200 dark:border-rose-900/50"
                      : "bg-gradient-to-r from-sky-500/15 via-sky-500/5 to-transparent border-sky-200 dark:border-sky-900/50"
                  )}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <SeverityBadge severity={viewingReport.severity} />
                      <StatusBadge status={normStatus} />
                      <span className="text-[10px] font-mono font-bold bg-muted/80 text-muted-foreground px-2 py-0.5 rounded-md">
                        ID: {viewingReport.id.substring(0, 8)}
                      </span>
                    </div>
                    <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                      {viewingReport.subject}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      Submitted on{" "}
                      {viewingReport.createdAt
                        ? format(getReportDate(viewingReport.createdAt), "PPP 'at' p")
                        : "Unknown date"}
                    </DialogDescription>
                  </div>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto max-h-[calc(90vh-140px)]">
                  {/* Claimant & Credentials Summary Card if present */}
                  {(viewingReport.claimantEmail ||
                    viewingReport.claimantPhone ||
                    viewingReport.organisationCredentials ||
                    viewingReport.targetCommunityName ||
                    viewingReport.verificationReference) && (
                    <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 space-y-2 text-xs">
                      <div className="font-black uppercase tracking-wider text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                        <Scale className="h-4 w-4 text-indigo-600" />
                        Claimant Contact &amp; Governance Credentials
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>
                          <span className="text-muted-foreground block">Sender Name:</span>
                          <strong>{viewingReport.reporterName || "Not provided"}</strong>
                        </div>
                        {(viewingReport.claimantEmail || viewingReport.contactDetail) && (
                          <div>
                            <span className="text-muted-foreground block">Email Address:</span>
                            <strong className="flex items-center gap-1">
                              <Mail className="h-3 w-3 text-indigo-500" />
                              {viewingReport.claimantEmail || viewingReport.contactDetail}
                            </strong>
                          </div>
                        )}
                        {viewingReport.claimantPhone && (
                          <div>
                            <span className="text-muted-foreground block">Phone Number:</span>
                            <strong className="flex items-center gap-1">
                              <Phone className="h-3 w-3 text-indigo-500" />
                              {viewingReport.claimantPhone}
                            </strong>
                          </div>
                        )}
                        {viewingReport.targetCommunityName && (
                          <div>
                            <span className="text-muted-foreground block">Target Community:</span>
                            <strong className="flex items-center gap-1">
                              <Building2 className="h-3 w-3 text-indigo-500" />
                              {viewingReport.targetCommunityName}
                            </strong>
                          </div>
                        )}
                        {viewingReport.organisationCredentials && (
                          <div className="sm:col-span-2">
                            <span className="text-muted-foreground block">Organisation / Role Credentials:</span>
                            <strong>{viewingReport.organisationCredentials}</strong>
                          </div>
                        )}
                        {viewingReport.verificationReference && (
                          <div className="sm:col-span-2">
                            <span className="text-muted-foreground block">Verification Links / Referee:</span>
                            <strong className="break-all">{viewingReport.verificationReference}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Attached Evidence Photos */}
                  {allImages.length > 0 && (
                    <div className="rounded-xl border border-sky-200/90 dark:border-sky-800/60 bg-sky-50/40 dark:bg-sky-950/20 p-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
                        <ImageIcon className="h-4 w-4 text-sky-600" />
                        <span>Attached Supporting Evidence ({allImages.length})</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {allImages.map((imgUrl, idx) => (
                          <a
                            key={idx}
                            href={imgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-lg overflow-hidden border bg-black/5 p-1.5 hover:opacity-95"
                          >
                            <img
                              src={imgUrl}
                              alt={`Evidence ${idx + 1}`}
                              className="max-h-[220px] w-full object-contain rounded"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  <div className="rounded-xl border bg-muted/30 p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-foreground">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      <span>Full Submission Transcript</span>
                    </div>
                    <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap pt-0.5">
                      {viewingReport.description || "No written description provided."}
                    </p>
                  </div>

                  {/* LOCKED LEGAL STATE (No Admin Interference Post-Handover) */}
                  {isLockedLegal ? (
                    <div className="rounded-xl border-2 border-indigo-500/40 bg-indigo-500/10 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-200 font-black text-sm">
                          <Lock className="h-4 w-4 text-indigo-600" />
                          Handed Over to Legal Department ({viewingReport.escalatedCaseNumber || "Active Case"})
                        </div>
                        <Badge className="bg-indigo-600 text-white font-bold text-[10px]">
                          Admin Read-Only Lock
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        This complaint has been verified and transferred to the internal <strong>Legal &amp; Investigations Desk</strong>
                        {viewingReport.escalatedByName ? ` by ${viewingReport.escalatedByName}` : ""}. To maintain strict chain-of-custody and prevent administrative interference, all case notes, freeze controls, and resolution decisions are now exclusively controlled inside the assigned Investigator Case Ticket.
                      </p>
                      {isLegalInvestigatorUser && viewingReport.escalatedCaseId && (
                        <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5">
                          <Link href={`/admin/investigations/${viewingReport.escalatedCaseId}`}>
                            <Scale className="h-4 w-4" />
                            Open Legal Case File ({viewingReport.escalatedCaseNumber})
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* ESCALATE TO LEGAL CALLOUT */}
                      {(normStatus === "New" || normStatus === "In Progress") && (
                        <div className="rounded-xl border-2 border-indigo-500/30 bg-indigo-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="text-xs font-black uppercase tracking-wider text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                              <Scale className="h-4 w-4 text-indigo-600" />
                              Leadership Claim or Serious Governance Concern?
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Hand this submission over to the Legal Investigator Desk to open a sealed Case Ticket and lock general admin interference.
                            </p>
                          </div>
                          <Button
                            size="sm"
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5 shrink-0"
                            onClick={() => openEscalateModal(viewingReport)}
                          >
                            <Scale className="h-3.5 w-3.5" />
                            Escalate to Legal Dept
                          </Button>
                        </div>
                      )}

                      {/* Standard Admin Resolution Panel for Non-Legal Issues */}
                      {(normStatus === "In Progress" || normStatus === "New") && (
                        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <Label
                              htmlFor="resolution-notes"
                              className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200 flex items-center gap-1.5"
                            >
                              <CheckCircle className="h-4 w-4 text-amber-600" />
                              Standard Support Resolution (Non-Legal)
                            </Label>
                            {normStatus === "New" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs font-bold"
                                onClick={() => handleUpdateStatus(viewingReport, "In Progress")}
                              >
                                <Clock className="mr-1.5 h-3.5 w-3.5" />
                                Mark In Progress
                              </Button>
                            )}
                          </div>
                          <Textarea
                            id="resolution-notes"
                            placeholder="For general support enquiries or bug reports, enter resolution notes before closing..."
                            value={resolutionNotes}
                            onChange={(e) => setResolutionNotes(e.target.value)}
                            className="min-h-[80px] bg-background text-sm"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              onClick={handleSaveAndResolve}
                              disabled={!resolutionNotes.trim()}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8"
                            >
                              <Save className="mr-1.5 h-3.5 w-3.5" />
                              Save &amp; Mark Resolved
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Resolved Summary */}
                  {normStatus === "Resolved" && viewingReport.resolutionNotes && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-black uppercase text-emerald-900 dark:text-emerald-300">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Official Resolution
                        </span>
                        {viewingReport.resolvedBy && <span>By {viewingReport.resolvedBy}</span>}
                      </div>
                      <div className="text-sm bg-background p-3 rounded-lg border whitespace-pre-wrap">
                        {viewingReport.resolutionNotes}
                      </div>
                    </div>
                  )}
                </div>

                <DialogFooter className="p-3.5 border-t bg-muted/20 flex flex-row items-center justify-between">
                  <span className="text-[11px] text-muted-foreground font-mono">
                    Status: <strong className="text-foreground">{normStatus}</strong>
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setViewingReport(null)} className="h-8 font-semibold">
                    Close
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* STEP 2 -> STEP 3 HANDOVER TO LEGAL INVESTIGATOR MODAL */}
      <Dialog open={!!escalatingReport} onOpenChange={(open) => !open && setEscalatingReport(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-black text-lg text-indigo-700 dark:text-indigo-300">
              <Scale className="h-5 w-5" />
              Hand Over to Legal &amp; Investigations Desk
            </DialogTitle>
            <DialogDescription>
              Create a sealed internal Case Ticket for <strong>{escalatingReport?.subject}</strong>. Once handed over, general administrative actions on this ticket and the target community&apos;s leadership are locked to the assigned Investigator.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Target Community Hub</Label>
              <Select value={escalateCommunityId} onValueChange={setEscalateCommunityId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select target community hub..." />
                </SelectTrigger>
                <SelectContent>
                  {sortedCommunities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Assign Legal Investigator</Label>
              <Select value={assignedInvestigatorId} onValueChange={setAssignedInvestigatorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Assign to investigator..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Legal Department Queue (Any Authorised Investigator)</SelectItem>
                  {availableInvestigators.map((inv: any) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.name} ({inv.title || inv.role || inv.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="triage-handover-notes">Admin Triage Verification Note *</Label>
              <Textarea
                id="triage-handover-notes"
                value={triageSummary}
                onChange={(e) => setTriageSummary(e.target.value)}
                placeholder="State why this submission is verified as a genuine concern for Legal Investigation (e.g., Community Council Chair disputing incumbent leader of hub; requires credential check & milestone audit)..."
                className="min-h-[100px]"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEscalatingReport(null)} disabled={isEscalating}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmEscalateToLegal}
              disabled={isEscalating || !triageSummary.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5"
            >
              {isEscalating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              Create Case Ticket &amp; Hand Over
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
