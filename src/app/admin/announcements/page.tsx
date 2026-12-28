"use client";

import * as React from "react";
import {
    MoreHorizontal,
    Bell,
    Archive,
    PauseCircle,
    PlayCircle,
    Eye,
    XCircle,
    Info,
    ChevronDown,
    FilterX,
    Loader2,
    ArrowUpDown,
    ChevronsLeft,
    ChevronLeft,
    ChevronRight,
    ChevronsRight,
    MapPin,
    Printer,
    Clock,
    FileText,
    History,
    Fingerprint,
    Globe,
    ShieldAlert,
    UserCircle,
    Database,
    Radio,
    Crown,
    Siren,
    Send,
    AlertCircle,
    AlertTriangle,
    LogIn,
    Calendar,
    RefreshCw,
    Mail,
} from "lucide-react"
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc, Timestamp } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { printForensicAuditReport } from "@/lib/utils/printForensicReport";
import {
    dispatchClientAnnouncementDelivery,
    formatScheduleWindowLabel,
    parseFirestoreTimestampMs,
    processDueAnnouncementsInAdminClient,
} from "@/lib/client-announcement-dispatcher";
import { Label } from "@/components/ui/label";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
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
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BroadcastComposer } from "@/components/broadcast-composer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type Announcement } from "@/lib/announcement-data";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import Image from "next/image";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toggleAnnouncementLoginPageAction } from "@/lib/actions/announcementActions";

const announcementTypes: (Announcement['type'] | 'Urgent')[] = ["Standard", "Urgent", "Emergency"];
const allStatuses: Announcement['status'][] = ["Live", "Scheduled", "Paused", "Archived"];

function toLocalDateTimeInputValue(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const GeographicalPath = ({ audience }: { audience: any }) => {
    const db = useFirestore();
    const [resolvedPaths, setResolvedPaths] = React.useState<{path: string, ids: string}[]>([]);
    const [loading, setLoading] = React.useState(false);

    React.useEffect(() => {
        if (!audience || !db || audience.type !== 'location') {
            setResolvedPaths([]);
            return;
        }

        const resolve = async () => {
            setLoading(true);
            const parts: string[] = [];
            const ids: string[] = [];
            try {
                if (audience.countries?.length > 0) {
                    const id = audience.countries[0];
                    const snap = await getDoc(doc(db, 'locations', id));
                    if (snap.exists()) { parts.push(snap.data().name); ids.push(id); }
                }
                if (audience.states?.length > 0) {
                    const id = audience.states[0];
                    const snap = await getDoc(doc(db, 'locations', id));
                    if (snap.exists()) { parts.push(snap.data().name); ids.push(id); }
                }
                if (audience.regions?.length > 0) {
                    const id = audience.regions[0];
                    const snap = await getDoc(doc(db, 'locations', id));
                    if (snap.exists()) { parts.push(snap.data().name); ids.push(id); }
                }
                if (audience.communities?.length > 0) {
                    const names: string[] = [];
                    for (const cid of audience.communities) {
                        const snap = await getDoc(doc(db, 'communities', cid));
                        if (snap.exists()) {
                            names.push(snap.data().name);
                        } else {
                            names.push(`Hub [${cid.substring(0, 5)}]`);
                        }
                        ids.push(cid);
                    }
                    parts.push(`[${names.join(', ')}]`);
                }
            } catch (e) {
                console.error("Audit Path resolution error:", e);
            }

            if (parts.length > 0) {
                setResolvedPaths([{
                    path: parts.join(' › '),
                    ids: ids.join(', ')
                }]);
            }
            setLoading(false);
        };

        resolve();
    }, [audience, db]);

    if (audience?.type === 'all') return <Badge variant="outline" className="bg-primary/5 border-primary/20 text-primary font-black uppercase text-[10px] h-7">Platform-Wide Dispatch</Badge>;
    if (audience?.type === 'roles') return (
        <div className="flex flex-wrap gap-1">
            {audience.roles?.map((r: string) => <Badge key={r} variant="secondary" className="capitalize">{r}</Badge>)}
        </div>
    );
    if (loading) return <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin"/> Resolving jurisdictional route...</div>;
    if (resolvedPaths.length === 0) return <span className="text-xs text-muted-foreground italic">No geographical targeting recorded.</span>;

    return (
        <div className="space-y-3">
            {resolvedPaths.map((item, i) => (
                <div key={i} className="space-y-1">
                    <div className="text-xs font-black text-primary bg-primary/5 p-3 rounded-lg border border-primary/20 leading-relaxed shadow-inner">
                        <MapPin className="h-3 w-3 inline mr-2 opacity-50" />
                        {item.path}
                    </div>
                    <p className="text-[8px] font-mono text-muted-foreground uppercase pl-3 tracking-tighter">Route IDs: {item.ids}</p>
                </div>
            ))}
        </div>
    );
}

const getTypeBadge = (announcement: Announcement) => {
    if (announcement.type === 'Standard' && announcement.severity === 'urgent') {
      return <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200">Urgent</Badge>;
    }
    const typeStyles: { [key in Announcement["type"]]: string } = {
        Standard: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300",
        Emergency: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-red-200",
    };
    return <Badge className={cn(typeStyles[announcement.type])}>{announcement.type}</Badge>;
};

const AnnouncementRow = React.memo(({ announcement, onPause, onReactivate, onReschedule, onCancel, onView, onToggleLoginPage, isTogglingLogin }: {
    announcement: Announcement;
    onPause: (id: string) => void;
    onReactivate: (id: string) => void;
    onReschedule?: (announcement: Announcement) => void;
    onCancel: (id: string) => void;
    onView: (announcement: Announcement) => void;
    onToggleLoginPage?: (announcement: Announcement, checked: boolean) => void;
    isTogglingLogin?: boolean;
}) => {
    const isArchived = announcement.status === 'Archived';
    const isLive = announcement.status === 'Live';
    const isPaused = announcement.status === 'Paused';
    const isScheduled = announcement.status === 'Scheduled';

    const getStatusBadge = () => {
         const statusStyles: { [key in Announcement["status"]]: string } = {
            Live: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
            Paused: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300",
            Scheduled: "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300",
            Archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300",
        };
        return <Badge className={cn(statusStyles[announcement.status])}>{announcement.status}</Badge>;
    }

    const getAudienceSummary = () => {
        const aud = announcement.audience;
        if (!aud || typeof aud !== 'object') return 'Legacy Structure';
        if (aud.type === 'all') return 'Full Platform';
        if (aud.type === 'roles') return `${aud.roles?.length || 0} Target Roles`;
        if (aud.type === 'location') return 'Targeted Geography';
        return 'Unknown';
    }

    return (
        <TableRow className="table-row cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onView(announcement)}>
            <TableCell className="table-cell" data-label="Select" onClick={(e) => e.stopPropagation()}><Checkbox /></TableCell>
            <TableCell className="table-cell font-medium" data-label="Subject">
                {announcement.subject.length > 40 ? announcement.subject.substring(0, 40) + "..." : announcement.subject}
            </TableCell>
            <TableCell className="table-cell" data-label="Type">{getTypeBadge(announcement)}</TableCell>
            <TableCell className="table-cell" data-label="Audience">{getAudienceSummary()}</TableCell>
            <TableCell className="table-cell" data-label="Status">{getStatusBadge()}</TableCell>
            <TableCell className="table-cell" data-label="Login Screen" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2">
                    <Switch
                        checked={!!announcement.showOnLoginPage}
                        disabled={isTogglingLogin}
                        onCheckedChange={(checked) => onToggleLoginPage?.(announcement, checked)}
                        aria-label="Toggle public login page display"
                    />
                    <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider",
                        announcement.showOnLoginPage 
                            ? "bg-primary/10 text-primary border border-primary/20" 
                            : "bg-muted text-muted-foreground"
                    )}>
                        {announcement.showOnLoginPage ? "Public" : "Internal"}
                    </span>
                </div>
            </TableCell>
            <TableCell className="table-cell" data-label="Scheduled Dates">
                <div className="space-y-1">
                    <div className="text-xs font-semibold">{announcement.scheduledDates}</div>
                    {isScheduled && (
                        <div className="flex flex-wrap items-center gap-1">
                            {(announcement as any).sendEmail && !(announcement as any).notificationsDispatched && (
                                <Badge variant="outline" className="text-[9px] py-0 h-4 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
                                    <Mail className="h-2.5 w-2.5 mr-1" /> BCC Email Queued
                                </Badge>
                            )}
                            {!(announcement as any).startDate && (
                                <Badge variant="outline" className="text-[9px] py-0 h-4 border-rose-500/40 text-rose-600">
                                    Needs Release Time
                                </Badge>
                            )}
                        </div>
                    )}
                </div>
            </TableCell>
            <TableCell className="table-cell" data-label="Sent By">{announcement.sentBy}</TableCell>
            <TableCell className="table-cell text-right" data-label="Actions" onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => onView(announcement)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Audit Record
                        </DropdownMenuItem>
                        
                        {!isArchived && <DropdownMenuSeparator />}

                        {!isArchived && onReschedule && (
                            <DropdownMenuItem onClick={() => onReschedule(announcement)}>
                                <Calendar className="mr-2 h-4 w-4 text-primary" />
                                Edit Schedule (Date &amp; Time)
                            </DropdownMenuItem>
                        )}
                        
                        {isLive && (
                            <DropdownMenuItem onClick={() => onPause(announcement.id)}>
                                <PauseCircle className="mr-2 h-4 w-4" />
                                Pause
                            </DropdownMenuItem>
                        )}

                        {(isPaused || isScheduled) && !isArchived && (
                            <DropdownMenuItem onClick={() => onReactivate(announcement.id)}>
                                <PlayCircle className="mr-2 h-4 w-4 text-emerald-600" />
                                {isScheduled ? "Publish & Dispatch Now" : "Reactivate"}
                            </DropdownMenuItem>
                        )}

                        {!isArchived && <DropdownMenuSeparator />}
                        
                        {!isArchived && (
                            <DropdownMenuItem 
                            onClick={() => onCancel(announcement.id)}
                            className="text-amber-600 focus:bg-amber-100 focus:text-amber-700 dark:text-amber-400 dark:focus:bg-amber-900/50 dark:focus:text-amber-300">
                                <XCircle className="mr-2 h-4 w-4" />
                                Cancel & Archive
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </TableCell>
        </TableRow>
    )
});
AnnouncementRow.displayName = 'AnnouncementRow';


const PaginationControls = ({ pagination, setPagination, pageCount, totalRows }: {
    pagination: { pageIndex: number; pageSize: number; };
    setPagination: React.Dispatch<React.SetStateAction<{ pageIndex: number; pageSize: number; }>>;
    pageCount: number;
    totalRows: number;
}) => (
       <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
                {totalRows} total row(s).
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 lg:gap-8">
                <div className="flex items-center space-x-2">
                    <p className="text-sm font-medium">Rows per page</p>
                    <Select
                        value={`${pagination.pageSize}`}
                        onValueChange={(value) => {
                            setPagination({ pageIndex: 0, pageSize: Number(value) });
                        }}
                        >
                        <SelectTrigger className="h-8 w-[70px]">
                            <SelectValue placeholder={`${pagination.pageSize}`} />
                        </SelectTrigger>
                        <SelectContent side="top">
                            {[10, 20, 30, 40, 50].map((pageSize) => (
                            <SelectItem key={pageSize} value={`${pageSize}`}>
                                {pageSize}
                            </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex w-full sm:w-[100px] items-center justify-center text-sm font-medium">
                    Page {pagination.pageIndex + 1} of{" "}
                    {pageCount || 1}
                </div>
                <div className="flex items-center space-x-2">
                    <Button variant="outline" className="hidden h-8 w-8 p-0 lg:flex" onClick={() => setPagination(p => ({ ...p, pageIndex: 0 }))} disabled={pagination.pageIndex === 0}><span className="sr-only">Go to first page</span><ChevronsLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" className="h-8 w-8 p-0" onClick={() => setPagination(p => ({ ...p, pageIndex: p.pageIndex - 1 }))} disabled={pagination.pageIndex === 0}><span className="sr-only">Go to previous page</span><ChevronLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" className="h-8 w-8 p-0" onClick={() => setPagination(p => ({ ...p, pageIndex: p.pageIndex + 1 }))} disabled={pagination.pageIndex >= pageCount - 1}><span className="sr-only">Go to next page</span><ChevronRight className="h-4 w-4" /></Button>
                    <Button variant="outline" className="hidden h-8 w-8 p-0 lg:flex" onClick={() => setPagination(p => ({ ...p, pageIndex: pageCount - 1 }))} disabled={pagination.pageIndex >= pageCount - 1}><span className="sr-only">Go to last page</span><ChevronsRight className="h-4 w-4" /></Button>
                </div>
            </div>
        </div>
);


export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = React.useState<Announcement[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [viewingAnnouncement, setViewingAnnouncement] = React.useState<Announcement | null>(null);
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [subjectFilter, setSubjectFilter] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<string[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<string[]>([]);
  
  const [archivedSubjectFilter, setArchivedSubjectFilter] = React.useState("");
  const [archivedTypeFilter, setArchivedTypeFilter] = React.useState<string[]>([]);
  
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: 10 });
  const [archivedPagination, setArchivedPagination] = React.useState({ pageIndex: 0, pageSize: 10 });
  
  const [sorting, setSorting] = React.useState<{ key: keyof Announcement; order: 'asc' | 'desc' }>({ key: 'createdAt', order: 'desc' });
  const [archivedSorting, setArchivedSorting] = React.useState<{ key: keyof Announcement; order: 'asc' | 'desc' }>({ key: 'createdAt', order: 'desc' });

  React.useEffect(() => {
    if (!user || !db) {
        setLoading(false);
        return;
    };

    setLoading(true);

    const q = query(
        collection(db, "announcements")
    );
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const platformAnnouncements: Announcement[] = [];
        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const startMs = parseFirestoreTimestampMs(data.startDate);
            const endMs = parseFirestoreTimestampMs(data.endDate);
            const computedSchedule =
                startMs || endMs
                    ? formatScheduleWindowLabel(
                          startMs ? new Date(startMs) : null,
                          endMs ? new Date(endMs) : null
                      )
                    : null;
            
            platformAnnouncements.push({ 
                id: docSnap.id,
                ...data,
                scheduledDates:
                    data.scheduledDates && data.scheduledDates !== 'Not specified'
                        ? data.scheduledDates
                        : computedSchedule || (data.createdAt?.toDate ? format(data.createdAt.toDate(), "dd MMM yyyy, HH:mm") : 'N/A'),
            } as Announcement);
        });
        setAnnouncements(platformAnnouncements);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching announcements:", error);
        toast({ title: "Error", description: "Could not load your announcements.", variant: "destructive"});
        setLoading(false);
    });

    return () => unsubscribe();
  }, [user, db, toast]);

  // Reschedule modal state
  const [reschedulingItem, setReschedulingItem] = React.useState<Announcement | null>(null);
  const [rescheduleStartStr, setRescheduleStartStr] = React.useState("");
  const [rescheduleEndStr, setRescheduleEndStr] = React.useState("");
  const [isSavingSchedule, setIsSavingSchedule] = React.useState(false);
  const [isCheckingQueue, setIsCheckingQueue] = React.useState(false);
  const isProcessingQueueRef = React.useRef(false);

  const runScheduledQueueCheck = React.useCallback(async (manual = false) => {
    if (!db || !user || isProcessingQueueRef.current || announcements.length === 0) return;
    isProcessingQueueRef.current = true;
    if (manual) setIsCheckingQueue(true);
    try {
      const res = await processDueAnnouncementsInAdminClient({
        db,
        announcements,
        actorId: user.uid,
      });
      if (res.releasedTitles.length > 0) {
        toast({
          title: `Scheduled Broadcast Released!`,
          description: `Automatically activated & dispatched: ${res.releasedTitles.join(', ')}`,
        });
      } else if (manual) {
        toast({
          title: "Scheduled Queue Checked",
          description: "No scheduled announcements are due for release yet.",
        });
      }
    } catch (err) {
      console.warn("Queue check notice:", err);
    } finally {
      isProcessingQueueRef.current = false;
      if (manual) setIsCheckingQueue(false);
    }
  }, [db, user, announcements, toast]);

  // Automatically watch and release due scheduled announcements every 20 seconds while console is open
  React.useEffect(() => {
    if (!db || !user) return;
    const initialTimer = setTimeout(() => {
      runScheduledQueueCheck(false);
    }, 1500);
    const interval = setInterval(() => {
      runScheduledQueueCheck(false);
    }, 20_000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [db, user, runScheduledQueueCheck]);

  const handleOpenReschedule = React.useCallback((ann: Announcement) => {
    const sMs = parseFirestoreTimestampMs((ann as any).startDate);
    const eMs = parseFirestoreTimestampMs((ann as any).endDate);
    setReschedulingItem(ann);
    setRescheduleStartStr(
      sMs ? toLocalDateTimeInputValue(new Date(sMs)) : toLocalDateTimeInputValue(new Date(Date.now() + 60 * 60 * 1000))
    );
    setRescheduleEndStr(eMs ? toLocalDateTimeInputValue(new Date(eMs)) : "");
  }, []);

  const handleSaveReschedule = async () => {
    if (!db || !user || !reschedulingItem) return;
    const parsedStart = rescheduleStartStr ? new Date(rescheduleStartStr) : null;
    const parsedEnd = rescheduleEndStr ? new Date(rescheduleEndStr) : null;

    if (!parsedStart || Number.isNaN(parsedStart.getTime())) {
      toast({ title: "Release Date & Time Required", variant: "destructive" });
      return;
    }
    if (parsedEnd && !Number.isNaN(parsedEnd.getTime()) && parsedEnd.getTime() <= parsedStart.getTime()) {
      toast({ title: "End Time Must Be After Release Time", variant: "destructive" });
      return;
    }

    setIsSavingSchedule(true);
    try {
      const nextStatus: Announcement['status'] =
        parsedStart.getTime() > Date.now() ? 'Scheduled' : 'Live';
      const label = formatScheduleWindowLabel(parsedStart, parsedEnd);
      const prevHistory = Array.isArray(reschedulingItem.history) ? reschedulingItem.history : [];

      await updateDoc(doc(db, 'announcements', reschedulingItem.id), {
        status: nextStatus,
        startDate: Timestamp.fromDate(parsedStart),
        endDate: parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? Timestamp.fromDate(parsedEnd) : null,
        scheduledDates: label,
        history: [...prevHistory, { status: nextStatus, actorId: user.uid, timestamp: new Date() }],
      });

      if (nextStatus === 'Live' && !(reschedulingItem as any).notificationsDispatched) {
        await dispatchClientAnnouncementDelivery({
          db,
          announcementId: reschedulingItem.id,
          actorId: user.uid,
        });
      }

      toast({
        title: nextStatus === 'Scheduled' ? "Broadcast Rescheduled" : "Broadcast Released Live",
        description: label,
      });
      setReschedulingItem(null);
    } catch (err: any) {
      toast({ title: "Failed to Update Schedule", description: err?.message, variant: "destructive" });
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const updateAnnouncementStatus = React.useCallback(async (announcementId: string, status: Announcement['status']) => {
    if (!db || !user) return;
    const target = announcements.find((a) => a.id === announcementId);
    const announcementRef = doc(db, 'announcements', announcementId);
    try {
        if (status === 'Live' && target && !(target as any).notificationsDispatched) {
            const delivery = await dispatchClientAnnouncementDelivery({
                db,
                announcementId,
                actorId: user.uid,
            });
            toast({
                title: "Scheduled Broadcast Published & Dispatched!",
                description: delivery.bccSentCount > 0
                    ? `Now Live and sent privately via BCC to ${delivery.bccSentCount} recipient(s).`
                    : `Now Live across ${delivery.recipientCount} targeted account(s).`,
            });
            return;
        }

        const prevHistory = Array.isArray(target?.history) ? target!.history : [];
        await updateDoc(announcementRef, { 
            status,
            history: [...prevHistory, { status, actorId: user.uid, timestamp: new Date() }]
        });
        toast({ title: "Success", description: `Status updated to ${status}.`});
    } catch (error) {
        console.error("Error updating status:", error);
        toast({ title: "Error", description: "Failed to update status.", variant: "destructive"});
    }
  }, [db, toast, user, announcements]);
  
  const handlePause = React.useCallback((announcementId: string) => updateAnnouncementStatus(announcementId, 'Paused'), [updateAnnouncementStatus]);
  const handleReactivate = React.useCallback((announcementId: string) => updateAnnouncementStatus(announcementId, 'Live'), [updateAnnouncementStatus]);
  const handleCancel = React.useCallback((announcementId: string) => updateAnnouncementStatus(announcementId, 'Archived'), [updateAnnouncementStatus]);
  const handleView = React.useCallback((announcement: Announcement) => setViewingAnnouncement(announcement), []);

  const [togglingLoginId, setTogglingLoginId] = React.useState<string | null>(null);

  const handleToggleLoginPage = React.useCallback(async (announcement: Announcement, checked: boolean) => {
    setTogglingLoginId(announcement.id);
    try {
      if (db) {
        await updateDoc(doc(db, 'announcements', announcement.id), {
          showOnLoginPage: checked,
        });
      } else {
        const res = await toggleAnnouncementLoginPageAction(announcement.id, checked);
        if (!res.success) throw new Error(res.error);
      }
      toast({
        title: checked ? "Pinned to Login Page" : "Removed from Login Page",
        description: `"${announcement.subject}" ${checked ? 'is now visible on the public sign-in page.' : 'is no longer shown on the sign-in page.'}`
      });
    } catch (err: any) {
      console.warn("Client update failed, falling back to server action:", err);
      try {
        const res = await toggleAnnouncementLoginPageAction(announcement.id, checked);
        if (!res.success) throw new Error(res.error);
        toast({
          title: checked ? "Pinned to Login Page" : "Removed from Login Page",
          description: `"${announcement.subject}" ${checked ? 'is now visible on the public sign-in page.' : 'is no longer shown on the sign-in page.'}`
        });
      } catch (fallbackErr: any) {
        toast({ title: "Update Failed", description: fallbackErr.message || "Failed to update login page status", variant: "destructive" });
      }
    } finally {
      setTogglingLoginId(null);
    }
  }, [db, toast]);

  const createSortHandler = (setter: React.Dispatch<React.SetStateAction<{ key: keyof Announcement; order: 'asc' | 'desc' }>>) => (key: keyof Announcement) => {
    setter(prev => ({
        key,
        order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const sortAnnouncements = (data: Announcement[], sortConfig: { key: keyof Announcement; order: 'asc' | 'desc' }) => {
    return [...data].sort((a,b) => {
        const valA = (a as any)[sortConfig.key] ?? '';
        const valB = (b as any)[sortConfig.key] ?? '';
        const order = sortConfig.order === 'asc' ? 1 : -1;
        if (typeof valA === 'string' && typeof valB === 'string') return valA.localeCompare(valB) * order;
        if (valA < valB) return -1 * order;
        if (valA > valB) return 1 * order;
        return 0;
     });
  };

  const filteredLiveAnnouncements = React.useMemo(() => {
    let filtered = announcements
      .filter(a => a.status !== 'Archived')
      .filter(a => subjectFilter ? a.subject.toLowerCase().includes(subjectFilter.toLowerCase()) : true)
      .filter(a => {
        if (typeFilter.length === 0) return true;
        const announcementType = a.type === 'Standard' && a.severity === 'urgent' ? 'Urgent' : a.type;
        return typeFilter.includes(announcementType);
      })
      .filter(a => statusFilter.length > 0 ? statusFilter.includes(a.status) : true);
    return sortAnnouncements(filtered, sorting);
  }, [announcements, subjectFilter, typeFilter, statusFilter, sorting]);

  const paginatedLiveAnnouncements = React.useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return filteredLiveAnnouncements.slice(start, start + pagination.pageSize);
  }, [filteredLiveAnnouncements, pagination]);
  
  const pageCount = Math.ceil(filteredLiveAnnouncements.length / pagination.pageSize);

  const filteredArchivedAnnouncements = React.useMemo(() => {
      let filtered = announcements
        .filter(a => a.status === 'Archived')
        .filter(a => archivedSubjectFilter ? a.subject.toLowerCase().includes(archivedSubjectFilter.toLowerCase()) : true)
        .filter(a => {
          if (archivedTypeFilter.length === 0) return true;
          const announcementType = a.type === 'Standard' && a.severity === 'urgent' ? 'Urgent' : a.type;
          return archivedTypeFilter.includes(announcementType);
        });
      return sortAnnouncements(filtered, archivedSorting);
  }, [announcements, archivedSubjectFilter, archivedTypeFilter, archivedSorting]);

  const paginatedArchivedAnnouncements = React.useMemo(() => {
    const start = archivedPagination.pageIndex * archivedPagination.pageSize;
    return filteredArchivedAnnouncements.slice(start, start + archivedPagination.pageSize);
  }, [filteredArchivedAnnouncements, archivedPagination]);
  const archivedPageCount = Math.ceil(filteredArchivedAnnouncements.length / archivedPagination.pageSize);

  const announcementStats = React.useMemo(() => {
    const list = announcements || [];
    return {
      total: list.length,
      live: list.filter(a => a.status === 'Live').length,
      scheduled: list.filter(a => a.status === 'Scheduled').length,
      urgent: list.filter(a => a.type === 'Standard' && a.severity === 'urgent').length,
      emergency: list.filter(a => a.type === 'Emergency').length,
      paused: list.filter(a => a.status === 'Paused').length,
      archived: list.filter(a => a.status === 'Archived').length,
    };
  }, [announcements]);
  
  if (loading) {
      return (
          <div className="flex justify-center items-center h-96">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
      );
  }

  const handlePrintForensicReport = () => {
    if (viewingAnnouncement) {
      printForensicAuditReport(viewingAnnouncement);
    }
  };

  // Helper for dynamic box colors
  const getAuthorityBoxStyles = (announcement: Announcement) => {
    if (announcement.type === 'Emergency') {
        return {
            container: "bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-900/50",
            label: "text-red-700 dark:text-red-400",
            icon: "text-red-500/50"
        };
    }
    if (announcement.type === 'Standard' && announcement.severity === 'urgent') {
        return {
            container: "bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50",
            label: "text-amber-700 dark:text-amber-400",
            icon: "text-amber-500/50"
        };
    }
    return {
        container: "bg-primary/10 border-primary/20",
        label: "text-primary",
        icon: "text-primary/50"
    };
  };

  return (
    <>
    <div className="space-y-8">
        {/* Central Core Hero Banner */}
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-primary/15 via-blue-600/10 to-indigo-700/15 border-2 border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-md relative overflow-hidden">
            <div className="relative z-10">
                <div className="flex items-center gap-2 text-primary font-black text-xs uppercase tracking-widest mb-1.5">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
                    <Crown className="h-4 w-4 text-amber-500" />
                    Central Platform Broadcast Engine • Core Omni-Dispatch
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight font-headline flex items-center gap-3 text-foreground">
                    <Radio className="h-8 w-8 text-primary animate-pulse" />
                    Platform Announcements & Broadcast Hub
                </h1>
                <p className="text-muted-foreground text-sm sm:text-base mt-2 max-w-3xl leading-relaxed">
                    The central command console for ecosystem-wide broadcasts, location-targeted municipal notices, and public safety announcements across all community hubs.
                </p>
            </div>
            <div className="flex flex-col sm:items-end gap-2 shrink-0 relative z-10">
                <div className="px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-black text-xs flex items-center gap-2">
                    <Radio className="h-3.5 w-3.5 text-emerald-500" />
                    {announcementStats.live} Live Omnicast Dispatches
                </div>
            </div>
        </div>

        {/* 6 Top KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card className="border-t-4 border-t-primary shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3.5">
                    <div className="flex items-center justify-between pb-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Dispatches</p>
                        <div className="p-1 rounded-md bg-primary/10 text-primary">
                            <Send className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="text-xl font-black">{announcementStats.total}</div>
                    <p className="text-[9px] text-muted-foreground font-semibold">Total records logged</p>
                </CardContent>
            </Card>

            <Card className="border-t-4 border-t-emerald-500 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3.5">
                    <div className="flex items-center justify-between pb-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Live Now</p>
                        <div className="p-1 rounded-md bg-emerald-500/10 text-emerald-600">
                            <Radio className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{announcementStats.live}</div>
                    <p className="text-[9px] text-muted-foreground font-semibold">Broadcasting on feeds</p>
                </CardContent>
            </Card>

            <Card className="border-t-4 border-t-blue-500 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3.5">
                    <div className="flex items-center justify-between pb-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Scheduled</p>
                        <div className="p-1 rounded-md bg-blue-500/10 text-blue-600">
                            <Clock className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="text-xl font-black text-blue-600 dark:text-blue-400">{announcementStats.scheduled}</div>
                    <p className="text-[9px] text-muted-foreground font-semibold">Awaiting release date</p>
                </CardContent>
            </Card>

            <Card className="border-t-4 border-t-amber-500 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3.5">
                    <div className="flex items-center justify-between pb-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Urgent Priority</p>
                        <div className="p-1 rounded-md bg-amber-500/10 text-amber-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="text-xl font-black text-amber-600 dark:text-amber-400">{announcementStats.urgent}</div>
                    <p className="text-[9px] text-muted-foreground font-semibold">High-visibility banner</p>
                </CardContent>
            </Card>

            <Card className="border-t-4 border-t-rose-600 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3.5">
                    <div className="flex items-center justify-between pb-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Emergencies</p>
                        <div className="p-1 rounded-md bg-rose-600/10 text-rose-600">
                            <Siren className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="text-xl font-black text-rose-600 dark:text-rose-400">{announcementStats.emergency}</div>
                    <p className="text-[9px] text-muted-foreground font-semibold">System override alerts</p>
                </CardContent>
            </Card>

            <Card className="border-t-4 border-t-slate-500 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3.5">
                    <div className="flex items-center justify-between pb-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Archived</p>
                        <div className="p-1 rounded-md bg-slate-500/10 text-slate-600">
                            <Archive className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="text-xl font-black text-slate-600 dark:text-slate-400">{announcementStats.archived}</div>
                    <p className="text-[9px] text-muted-foreground font-semibold">Historical audit log</p>
                </CardContent>
            </Card>
        </div>

        <BroadcastComposer />

        <Card className="border-t-4 border-t-primary shadow-sm">
            <CardHeader className="bg-gradient-to-r from-primary/5 via-transparent to-transparent rounded-t-lg">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <CardTitle className="text-lg font-bold">Platform Announcement History</CardTitle>
                        <CardDescription>View, monitor live engagement, reschedule release times, or audit your scheduled and active dispatches.</CardDescription>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => runScheduledQueueCheck(true)}
                        disabled={isCheckingQueue}
                        className="self-start sm:self-auto font-bold text-xs gap-1.5 border-primary/30"
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5 text-primary", isCheckingQueue && "animate-spin")} />
                        Check &amp; Release Due Queue ({announcementStats.scheduled})
                    </Button>
                </div>
                 <div className="flex items-center gap-2 pt-4">
                    <Input
                        placeholder="Filter by subject..."
                        value={subjectFilter}
                        onChange={(event) => setSubjectFilter(event.target.value)}
                        className="max-w-xs h-9 border-primary/20"
                    />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-9 font-bold text-xs">
                            Type <ChevronDown className="ml-2 h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            {announcementTypes.map(type => (
                                <DropdownMenuCheckboxItem
                                    key={type}
                                    checked={typeFilter.includes(type)}
                                    onCheckedChange={() => {
                                        setTypeFilter(prev => prev.includes(type) ? prev.filter(p => p !== type) : [...prev, type]);
                                    }}
                                >
                                    {type}
                                </DropdownMenuCheckboxItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-9 font-bold text-xs">
                            Status <ChevronDown className="ml-2 h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                             {allStatuses.filter(s => s !== 'Archived').map(status => (
                                <DropdownMenuCheckboxItem
                                    key={status}
                                    checked={statusFilter.includes(status)}
                                    onCheckedChange={() => {
                                        setStatusFilter(prev => prev.includes(status) ? prev.filter(p => p !== status) : [...prev, status]);
                                    }}
                                >
                                    {status}
                                </DropdownMenuCheckboxItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {(subjectFilter || typeFilter.length > 0 || statusFilter.length > 0) && (
                        <Button
                            variant="ghost"
                            onClick={() => {
                                setSubjectFilter("");
                                setTypeFilter([]);
                                setStatusFilter([]);
                            }}
                        >
                            Reset
                            <FilterX className="ml-2 h-4 w-4" />
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table className="responsive-table">
                        <TableHeader className="table-header">
                            <TableRow>
                                <TableHead><Checkbox /></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('subject')}>Subject <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('type')}>Type <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('audience')}>Audience <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('status')}>Status <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('showOnLoginPage')}>Login Screen <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('scheduledDates')}>Scheduled Dates <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead><Button variant="ghost" onClick={() => createSortHandler(setSorting)('sentBy')}>Sent By <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedLiveAnnouncements.length > 0 ? (
                                paginatedLiveAnnouncements.map((announcement) => (
                                    <AnnouncementRow
                                        key={announcement.id}
                                        announcement={announcement}
                                        onPause={handlePause}
                                        onReactivate={handleReactivate}
                                        onReschedule={handleOpenReschedule}
                                        onCancel={handleCancel}
                                        onView={handleView}
                                        onToggleLoginPage={handleToggleLoginPage}
                                        isTogglingLogin={togglingLoginId === announcement.id}
                                    />
                                ))
                            ) : (
                                <TableRow className="table-row">
                                    <TableCell colSpan={9} className="table-cell h-24 text-center">
                                        No active platform dispatches found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                <PaginationControls pagination={pagination} setPagination={setPagination} pageCount={pageCount} totalRows={filteredLiveAnnouncements.length} />
            </CardContent>
        </Card>

        <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        <Archive className="h-5 w-5" />
                        <h3 className="text-lg font-medium">View My Archived Platform Dispatches</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <Card className="border-t-4 border-t-slate-500 shadow-sm">
                        <CardHeader className="bg-gradient-to-r from-slate-500/5 via-transparent to-transparent rounded-t-lg">
                            <CardTitle className="text-lg font-bold">My Archived Dispatches</CardTitle>
                            <CardDescription>A list of your past and archived platform dispatches.</CardDescription>
                             <div className="flex items-center gap-2 pt-4">
                                <Input
                                    placeholder="Filter by subject..."
                                    value={archivedSubjectFilter}
                                    onChange={(event) => setArchivedSubjectFilter(event.target.value)}
                                    className="max-w-xs"
                                />
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline">
                                        Type <ChevronDown className="ml-2 h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        {announcementTypes.map(type => (
                                            <DropdownMenuCheckboxItem
                                                key={type}
                                                checked={archivedTypeFilter.includes(type)}
                                                onCheckedChange={() => {
                                                     setArchivedTypeFilter(prev => prev.includes(type) ? prev.filter(p => p !== type) : [...prev, type]);
                                                }}
                                            >
                                                {type}
                                            </DropdownMenuCheckboxItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                {(archivedSubjectFilter || archivedTypeFilter.length > 0) && (
                                    <Button
                                        variant="ghost"
                                        onClick={() => {
                                            setArchivedSubjectFilter("");
                                            setArchivedTypeFilter([]);
                                        }}
                                    >
                                        Reset
                                        <FilterX className="ml-2 h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                             <div className="rounded-md border">
                                <Table className="responsive-table">
                                    <TableHeader className="table-header">
                                        <TableRow>
                                            <TableHead><Checkbox /></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('subject')}>Subject <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('type')}>Type <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('audience')}>Audience <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('status')}>Status <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('showOnLoginPage')}>Login Screen <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('scheduledDates')}>Scheduled Dates <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead><Button variant="ghost" onClick={() => createSortHandler(setArchivedSorting)('sentBy')}>Sent By <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {paginatedArchivedAnnouncements.length > 0 ? (
                                            paginatedArchivedAnnouncements.map((announcement) => (
                                                <AnnouncementRow
                                                    key={announcement.id}
                                                    announcement={announcement}
                                                    onPause={handlePause}
                                                    onReactivate={handleReactivate}
                                                    onCancel={handleCancel}
                                                    onView={handleView}
                                                    onToggleLoginPage={handleToggleLoginPage}
                                                    isTogglingLogin={togglingLoginId === announcement.id}
                                                />
                                            ))
                                        ) : (
                                            <TableRow className="table-row">
                                                <TableCell colSpan={9} className="table-cell h-24 text-center">
                                                    No archived platform dispatches found.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                            <PaginationControls pagination={archivedPagination} setPagination={setArchivedPagination} pageCount={archivedPageCount} totalRows={filteredArchivedAnnouncements.length} />
                        </CardContent>
                    </Card>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    </div>
    
    <Dialog open={!!viewingAnnouncement} onOpenChange={(isOpen) => !isOpen && setViewingAnnouncement(null)}>
        <DialogContent id="printable-forensic-report" className="sm:max-w-3xl h-[90vh] flex flex-col p-0 overflow-hidden border-2 shadow-2xl print:h-auto print:max-h-none print:w-full print:max-w-none print:p-0 print:border-none print:shadow-none print:overflow-visible">
            <DialogHeader className="p-6 pb-4 border-b shrink-0 text-center sm:text-left flex flex-row items-center justify-between bg-primary/5">
                <div className="space-y-1 text-left">
                    <DialogTitle className="font-black text-2xl tracking-tighter flex items-center gap-2">
                        <Fingerprint className="h-6 w-6 text-primary" />
                        Official Investigative Audit Record
                    </DialogTitle>
                    <DialogDescription className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Permanent Platform Forensic communication log &bull; System Verified
                    </DialogDescription>
                </div>
                <Button variant="outline" size="sm" onClick={handlePrintForensicReport} className="shrink-0 gap-2 font-bold uppercase tracking-tighter text-xs shadow-sm bg-white no-print">
                    <Printer className="h-3.5 w-3.5" /> Print Forensic Report
                </Button>
            </DialogHeader>
            <ScrollArea className="flex-1">
                {viewingAnnouncement && (() => {
                    const styles = getAuthorityBoxStyles(viewingAnnouncement);
                    return (
                        <div className="p-6 space-y-10">
                            <section className={cn("p-6 rounded-2xl border-2 space-y-6 transition-colors duration-500", styles.container)}>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="space-y-2">
                                        <h4 className={cn("text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2", styles.label)}>
                                            <ShieldAlert className="h-3 w-3" />
                                            Verified Sender Authority
                                        </h4>
                                        <p className="text-3xl font-black font-headline tracking-tighter text-foreground flex items-center gap-3">
                                            <UserCircle className={cn("h-8 w-8", styles.icon)} />
                                            {viewingAnnouncement.sentBy}
                                        </p>
                                        <p className="text-[10px] font-mono text-muted-foreground uppercase bg-white/50 px-2 py-0.5 rounded w-fit border border-primary/10">
                                            Authority ID: {viewingAnnouncement.ownerId || viewingAnnouncement.userId || 'N/A'}
                                        </p>
                                    </div>
                                    <div className="space-y-2 md:text-right">
                                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Log Timestamp of Origin</h4>
                                        <p className="text-sm font-bold flex md:justify-end items-center gap-2">
                                            <Clock className={cn("h-4 w-4", styles.label)} />
                                            {viewingAnnouncement.createdAt?.toDate ? format(viewingAnnouncement.createdAt.toDate(), "PPPP 'at' HH:mm:ss 'UTC'") : 'N/A'}
                                        </p>
                                        <Badge variant="outline" className="bg-background font-black uppercase text-[10px] tracking-widest">
                                            Scope: {viewingAnnouncement.scope}-level
                                        </Badge>
                                    </div>
                                </div>
                            </section>

                            <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border">
                                <div className="flex items-center gap-3">
                                    <LogIn className="h-5 w-5 text-primary" />
                                    <div>
                                        <h4 className="text-xs font-bold">Public Sign-In Screen Placement</h4>
                                        <p className="text-[11px] text-muted-foreground">Status of public sign-in page announcement bulletin</p>
                                    </div>
                                </div>
                                <Badge variant={viewingAnnouncement.showOnLoginPage ? "default" : "secondary"} className={cn("font-black uppercase text-[10px]", viewingAnnouncement.showOnLoginPage && "bg-primary text-primary-foreground")}>
                                    {viewingAnnouncement.showOnLoginPage ? "Active on Login Screen" : "Internal Platform Only"}
                                </Badge>
                            </div>

                            {viewingAnnouncement.image && (
                                <div className="relative w-1/3 mx-auto aspect-video rounded-xl overflow-hidden shadow-sm border bg-muted group">
                                    <Image src={viewingAnnouncement.image} alt="Announcement Image" fill className="object-cover" />
                                    <div className="absolute top-2 right-2 bg-black/50 text-white px-2 py-1 rounded text-[8px] font-bold uppercase tracking-widest backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">Media Attachment</div>
                                </div>
                            )}

                            <section className="space-y-4">
                                <div className="space-y-1">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2">
                                        <FileText className="h-3 w-3" />
                                        Broadcast Subject Heading
                                    </h4>
                                    <p className="text-2xl font-black font-headline tracking-tight text-foreground leading-none">{viewingAnnouncement.subject}</p>
                                </div>
                                <Separator className="opacity-50" />
                                <div className="space-y-2">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Validated Message Body</h4>
                                    <div className="text-sm text-foreground bg-muted/20 p-5 rounded-xl border border-dashed prose dark:prose-invert max-w-none shadow-inner leading-relaxed" dangerouslySetInnerHTML={{ __html: viewingAnnouncement.message }} />
                                </div>
                            </section>

                            <section className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1.5">
                                    <Globe className="h-3 w-3" />
                                    Targeted Jurisdictional Routing Audit
                                </h4>
                                <div className="p-4 rounded-xl bg-muted/30 border-2 border-primary/10">
                                    <GeographicalPath audience={viewingAnnouncement.audience} />
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase mt-4 italic tracking-tighter opacity-70 border-t pt-2">
                                        Legal Notice: This broadcast was restricted to verified recipients in the jurisdictional route resolved above.
                                    </p>
                                </div>
                            </section>

                            <section className="space-y-6">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                                    <History className="h-3 w-3" />
                                    Forensic Lifecycle Audit Timeline
                                </h4>
                                <div className="space-y-6 pl-4 border-l-2 border-muted ml-2">
                                    {Array.isArray(viewingAnnouncement.history) ? (
                                        viewingAnnouncement.history.map((log: any, i: number) => (
                                            <div key={i} className="relative">
                                                <div className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-primary border-2 border-background ring-2 ring-primary/20" />
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-3">
                                                        <Badge variant="secondary" className="text-[9px] uppercase font-black bg-slate-900 text-white dark:bg-white dark:text-slate-900">{log.status}</Badge>
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Actor Auth ID: {log.actorId}</span>
                                                    </div>
                                                    <p className="text-[11px] font-medium flex items-center gap-1.5 text-foreground/70">
                                                        <Clock className="h-3 w-3" />
                                                        {log.timestamp?.toDate ? format(log.timestamp.toDate(), "PPPP 'at' HH:mm:ss 'UTC'") : 'TIMESTAMP CORRUPT'}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-xs text-muted-foreground italic p-4 bg-muted/20 rounded border border-dashed flex items-center gap-2">
                                            <AlertTriangle className="h-4 w-4 opacity-50" />
                                            Historical action array missing from database record. Initial creation timestamp used for baseline.
                                        </div>
                                    )}
                                </div>
                            </section>

                            <section className="pt-4 no-print">
                                <Accordion type="single" collapsible className="w-full">
                                    <AccordionItem value="raw-json" className="border-none">
                                        <AccordionTrigger className="bg-slate-900 text-white p-4 rounded-xl hover:no-underline">
                                            <div className="flex items-center gap-3">
                                                <Database className="h-4 w-4 text-primary" />
                                                <span className="font-black uppercase text-xs tracking-widest">Access Raw System Log (Forensic JSON)</span>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-4">
                                            <div className="bg-muted p-4 rounded-lg border font-mono text-[10px] whitespace-pre overflow-x-auto shadow-inner">
                                                {JSON.stringify(viewingAnnouncement, null, 2)}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            </section>

                            <div className="flex items-center gap-3 p-4 bg-slate-900 text-white rounded-xl shadow-lg group">
                                <Fingerprint className="h-8 w-8 text-primary opacity-50 group-hover:opacity-100 transition-opacity" />
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-[9px] font-black uppercase tracking-[0.2em] text-primary mb-1">Global Database Audit Reference</h4>
                                    <p className="text-[10px] font-mono truncate opacity-60 select-all">{viewingAnnouncement.id}</p>
                                </div>
                                <Info className="h-4 w-4 opacity-30" />
                            </div>
                        </div>
                    );
                })()}
            </ScrollArea>
            <DialogFooter className="p-6 pt-4 border-t shrink-0 bg-muted/10 no-print">
                <Button variant="outline" onClick={() => setViewingAnnouncement(null)} className="w-full sm:w-auto font-black uppercase tracking-tighter text-xs h-10 border-2">Close Investigation</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    {/* EDIT SCHEDULE (DATE & TIME) MODAL */}
    <Dialog open={!!reschedulingItem} onOpenChange={(open) => !open && setReschedulingItem(null)}>
        <DialogContent className="sm:max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-black text-lg">
                    <Calendar className="h-5 w-5 text-primary" />
                    Edit Broadcast Schedule (Date &amp; Time)
                </DialogTitle>
                <DialogDescription>
                    Adjust the automatic UK release date &amp; time or optional auto-archive expiry for &ldquo;{reschedulingItem?.subject}&rdquo;.
                </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs font-bold"
                        onClick={() => {
                            const nextJan1 = new Date(new Date().getFullYear() + 1, 0, 1, 0, 0, 0);
                            const jan3End = new Date(new Date().getFullYear() + 1, 0, 3, 23, 59, 0);
                            setRescheduleStartStr(toLocalDateTimeInputValue(nextJan1));
                            setRescheduleEndStr(toLocalDateTimeInputValue(jan3End));
                        }}
                    >
                        🎆 New Year&apos;s Midnight (1 Jan 00:00)
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs font-bold"
                        onClick={() => {
                            setRescheduleStartStr(toLocalDateTimeInputValue(new Date(Date.now() + 2 * 60 * 1000)));
                        }}
                    >
                        🧪 Test in 2 Mins
                    </Button>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs font-black uppercase tracking-wider text-primary">
                        Release Date &amp; Exact Time *
                    </Label>
                    <Input
                        type="datetime-local"
                        value={rescheduleStartStr}
                        onChange={(e) => setRescheduleStartStr(e.target.value)}
                        className="font-mono text-xs"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Optional Auto-Archive Date &amp; Time
                        </Label>
                        {rescheduleEndStr && (
                            <button
                                type="button"
                                onClick={() => setRescheduleEndStr("")}
                                className="text-[10px] font-bold text-rose-600 hover:underline"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                    <Input
                        type="datetime-local"
                        value={rescheduleEndStr}
                        onChange={(e) => setRescheduleEndStr(e.target.value)}
                        className="font-mono text-xs"
                    />
                </div>
            </div>

            <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setReschedulingItem(null)}>
                    Cancel
                </Button>
                <Button
                    onClick={handleSaveReschedule}
                    disabled={isSavingSchedule || !rescheduleStartStr}
                    className="font-bold"
                >
                    {isSavingSchedule && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Schedule
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    </>
  );
}
