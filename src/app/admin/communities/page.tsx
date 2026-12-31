"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
    ArrowUpDown,
    MoreHorizontal,
    Globe,
    PlusCircle,
    UserCheck,
    ChevronDown,
    FilterX,
    CheckCircle,
    Construction,
    ShieldAlert,
    XCircle,
    Loader2,
    Lock,
    Crown,
    FileEdit,
    Replace,
    Percent,
    Save,
    Check,
    ChevronsUpDown,
    Clock,
    ShieldCheck,
    Upload,
    Eye,
    Printer,
    MapPin,
    Calendar,
    Users,
    TrendingUp,
    AlertTriangle,
    RotateCw,
    Info,
    CreditCard,
    QrCode,
    Search,
    Sparkles,
    Tag,
    Building2,
} from "lucide-react"
import { collection, query, onSnapshot, serverTimestamp, doc, getDocs, where, limit, writeBatch, getDoc, updateDoc, addDoc, arrayUnion, increment, deleteField } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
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
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { cn } from "@/lib/utils";
import { updateCommunityStatusAction, renameCommunityAction, updateCommunityTypeAction, updateCommunityVisibilityAction, runSetCommunityRevenueShare, runBulkUpdateCommunityStatus, toggleCommunityPosCardUnlockedAction, createCommunityAction } from "@/lib/actions/communityActions";
import { logAuditTrailAction } from "@/lib/actions/auditActions";
import { recalculateCommunityCounts } from "@/lib/actions/dataSyncActions";
import { runImpersonateUser } from "@/lib/actions/userActions";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { CommunitySelector, type CommunitySelection } from "@/components/community-selector";
import { appointCommunityLeaderAction } from "@/lib/actions/teamActions";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PaginationControls } from "@/components/ui/pagination";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandList, CommandItem } from "@/components/ui/command";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuTrigger, ContextMenuSub, ContextMenuSubTrigger, ContextMenuSubContent } from "@/components/ui/context-menu";
import { format } from "date-fns";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

// Ensure complex server actions have enough time to complete
export const maxDuration = 120;

export type Leader = {
  id: string;
  name: string;
  email: string;
  avatar: string;
};

export type Community = {
  id: string;
  name: string;
  type: "geographic" | "topic";
  category?: string;
  visibility: "public" | "private";
  country: string;
  state: string;
  region: string;
  leaders: number;
  status: "active" | "suspended" | "pending" | "under construction" | "under investigation" | "inactive";
  users: number;
  businesses: number;
  createdAt: any; 
  createdBy: string;
  monthlyIncome: number;
  revenueShare?: number;
  posCardUnlockedOverride?: boolean;
};

export type UserOption = {
  id: string;
  name: string;
  email: string;
  offenseCount?: number;
  memberOf?: string[];
  homeCommunityId?: string;
  role?: string;
  communityRoles?: Record<string, any>;
}

const communityStatuses: Community['status'][] = ["active", "pending", "suspended", "under construction", "under investigation", "inactive"];
const communityTypes: Community['type'][] = ["geographic", "topic"];
const communityVisibilities: Community['visibility'][] = ["public", "private"];


type LocationOption = {
    id: string;
    name: string;
    parent?: string;
};

const TOPIC_CATEGORY_SUGGESTIONS = [
    "Local Heritage",
    "Environment & Nature",
    "Sports & Recreation",
    "Business Network",
    "Arts & Culture",
    "Volunteering & Aid",
];

function InlineLocationPicker({
    stepNumber,
    label,
    placeholder,
    items,
    selectedId,
    onSelect,
    loading,
    disabled,
    isCreatingNew,
    onToggleCreateNew,
    newValue,
    onNewValueChange,
    newPlaceholder,
    accent = "emerald",
    emptyHint,
}: {
    stepNumber: number;
    label: string;
    placeholder: string;
    items: LocationOption[];
    selectedId: string;
    onSelect: (id: string) => void;
    loading?: boolean;
    disabled?: boolean;
    isCreatingNew: boolean;
    onToggleCreateNew: (creating: boolean) => void;
    newValue: string;
    onNewValueChange: (val: string) => void;
    newPlaceholder: string;
    accent?: "emerald" | "teal" | "cyan";
    emptyHint?: string;
}) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    const containerRef = React.useRef<HTMLDivElement | null>(null);

    const selectedItem = React.useMemo(
        () => items.find((i) => i.id === selectedId) || null,
        [items, selectedId]
    );

    const filteredItems = React.useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((i) => i.name.toLowerCase().includes(q));
    }, [items, search]);

    React.useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    React.useEffect(() => {
        if (disabled) setIsOpen(false);
    }, [disabled]);

    const badgeColors =
        accent === "emerald"
            ? "bg-emerald-600 text-white"
            : accent === "teal"
            ? "bg-teal-600 text-white"
            : "bg-cyan-600 text-white";

    return (
        <div ref={containerRef} className={cn("space-y-1.5", disabled && "opacity-55")}>
            <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-bold text-foreground flex items-center gap-2">
                    <span className={cn("inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black shadow-sm", badgeColors)}>
                        {stepNumber}
                    </span>
                    {label} <span className="text-rose-500">*</span>
                </Label>
                {!disabled && (
                    <button
                        type="button"
                        onClick={() => {
                            const next = !isCreatingNew;
                            onToggleCreateNew(next);
                            setIsOpen(false);
                            setSearch("");
                        }}
                        className={cn(
                            "text-[11px] font-bold px-2 py-0.5 rounded-full border transition-colors",
                            isCreatingNew
                                ? "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                        )}
                    >
                        {isCreatingNew ? (items.length > 0 ? "Choose Existing" : "New Entry") : "+ Add New"}
                    </button>
                )}
            </div>

            {isCreatingNew ? (
                <div className="rounded-lg border-2 border-emerald-500/40 bg-emerald-500/5 p-2.5 space-y-1.5">
                    {emptyHint && (
                        <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            {emptyHint}
                        </p>
                    )}
                    <Input
                        value={newValue}
                        onChange={(e) => onNewValueChange(e.target.value)}
                        placeholder={newPlaceholder}
                        disabled={disabled}
                        className="bg-background border-emerald-500/30 focus-visible:ring-emerald-500 h-9 text-sm font-medium"
                    />
                </div>
            ) : (
                <div className="relative">
                    <button
                        type="button"
                        disabled={disabled || loading}
                        onClick={() => {
                            setIsOpen((prev) => !prev);
                            setSearch("");
                        }}
                        className={cn(
                            "flex h-10 w-full items-center justify-between rounded-lg border px-3 py-2 text-sm transition-all text-left bg-background",
                            isOpen
                                ? "border-emerald-500 ring-2 ring-emerald-500/20"
                                : selectedItem
                                ? "border-emerald-500/40 bg-emerald-500/[0.03] hover:border-emerald-500/70"
                                : "border-input hover:border-emerald-500/50",
                            (disabled || loading) && "cursor-not-allowed bg-muted/40"
                        )}
                    >
                        <span className={cn("truncate flex items-center gap-2", !selectedItem && "text-muted-foreground")}>
                            {loading ? (
                                <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                                    <span>Loading options...</span>
                                </>
                            ) : selectedItem ? (
                                <>
                                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    <span className="font-semibold text-foreground">{selectedItem.name}</span>
                                </>
                            ) : (
                                <span>{placeholder}</span>
                            )}
                        </span>
                        <ChevronDown className={cn("h-4 w-4 text-muted-foreground shrink-0 transition-transform", isOpen && "rotate-180 text-emerald-600")} />
                    </button>

                    {isOpen && (
                        <div className="mt-1.5 rounded-xl border-2 border-emerald-500/30 bg-popover text-popover-foreground shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                            <div className="flex items-center gap-2 border-b bg-muted/30 px-3 py-2">
                                <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={`Search ${label.toLowerCase()}...`}
                                    autoFocus
                                    className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch("")}
                                        className="text-[10px] font-bold text-muted-foreground hover:text-foreground"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <div className="max-h-44 overflow-y-auto p-1">
                                {filteredItems.length > 0 ? (
                                    filteredItems.map((item) => {
                                        const active = item.id === selectedId;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => {
                                                    onSelect(item.id);
                                                    setIsOpen(false);
                                                    setSearch("");
                                                }}
                                                className={cn(
                                                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-left transition-colors",
                                                    active
                                                        ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold"
                                                        : "hover:bg-emerald-500/10 text-foreground"
                                                )}
                                            >
                                                <span className="truncate">{item.name}</span>
                                                {active && <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                                            </button>
                                        );
                                    })
                                ) : (
                                    <div className="py-4 px-3 text-center text-xs text-muted-foreground">
                                        No matching locations found.
                                    </div>
                                )}
                            </div>
                            <div className="border-t bg-emerald-500/5 p-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        onToggleCreateNew(true);
                                        if (search.trim()) onNewValueChange(search.trim());
                                        setIsOpen(false);
                                        setSearch("");
                                    }}
                                    className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
                                >
                                    <PlusCircle className="h-3.5 w-3.5" />
                                    Create new {label.toLowerCase()} {search.trim() ? `"${search.trim()}"` : ""}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function CreateCommunityDialog() {
    const { user } = useUser();
    const { toast } = useToast();
    const firestore = useFirestore();

    const [open, setOpen] = React.useState(false);
    const [loading, setLoading] = React.useState(false);

    // Hub classification
    const [communityType, setCommunityType] = React.useState<Community["type"]>("geographic");
    const [communityCategory, setCommunityCategory] = React.useState("");
    const [communityVisibility, setCommunityVisibility] = React.useState<Community["visibility"]>("public");
    const [initialStatus, setInitialStatus] = React.useState<Community["status"]>("inactive");

    // Location data lists from Firestore
    const [countries, setCountries] = React.useState<LocationOption[]>([]);
    const [states, setStates] = React.useState<LocationOption[]>([]);
    const [regions, setRegions] = React.useState<LocationOption[]>([]);
    const [existingCommunitiesInRegion, setExistingCommunitiesInRegion] = React.useState<string[]>([]);
    const [locLoading, setLocLoading] = React.useState({ countries: false, states: false, regions: false });

    // Selected or newly created hierarchy values
    const [selectedCountryId, setSelectedCountryId] = React.useState("");
    const [isNewCountry, setIsNewCountry] = React.useState(false);
    const [newCountryName, setNewCountryName] = React.useState("");

    const [selectedStateId, setSelectedStateId] = React.useState("");
    const [isNewState, setIsNewState] = React.useState(false);
    const [newStateName, setNewStateName] = React.useState("");

    const [selectedRegionId, setSelectedRegionId] = React.useState("");
    const [isNewRegion, setIsNewRegion] = React.useState(false);
    const [newRegionName, setNewRegionName] = React.useState("");

    const [communityName, setCommunityName] = React.useState("");

    // 1. Load countries when dialog opens
    React.useEffect(() => {
        if (!firestore || !open) return;
        setLocLoading((prev) => ({ ...prev, countries: true }));
        const q = query(collection(firestore, "locations"), where("type", "==", "country"));
        const unsub = onSnapshot(
            q,
            (snapshot) => {
                const popular = ["United Kingdom", "Ireland", "United States", "Canada", "Australia", "New Zealand"];
                const list = snapshot.docs
                    .map((d) => ({ id: d.id, ...(d.data() as { name: string; parent?: string }) }))
                    .filter((d) => !!d.name)
                    .sort((a, b) => {
                        const aPop = popular.indexOf(a.name);
                        const bPop = popular.indexOf(b.name);
                        if (aPop !== -1 && bPop !== -1) return aPop - bPop;
                        if (aPop !== -1) return -1;
                        if (bPop !== -1) return 1;
                        return a.name.localeCompare(b.name);
                    });
                setCountries(list);
                setLocLoading((prev) => ({ ...prev, countries: false }));

                // Pre-select United Kingdom on initial open if nothing chosen yet
                setSelectedCountryId((prevId) => {
                    if (prevId) return prevId;
                    const uk = list.find((c) => c.name === "United Kingdom");
                    return uk ? uk.id : "";
                });
            },
            () => setLocLoading((prev) => ({ ...prev, countries: false }))
        );
        return () => unsub();
    }, [firestore, open]);

    // 2. Load states for selected country
    React.useEffect(() => {
        if (!firestore || !open || isNewCountry || !selectedCountryId) {
            setStates([]);
            return;
        }
        setLocLoading((prev) => ({ ...prev, states: true }));
        const q = query(
            collection(firestore, "locations"),
            where("type", "==", "state"),
            where("parent", "==", selectedCountryId)
        );
        const unsub = onSnapshot(
            q,
            (snapshot) => {
                const list = snapshot.docs
                    .map((d) => ({ id: d.id, ...(d.data() as { name: string; parent?: string }) }))
                    .filter((d) => !!d.name)
                    .sort((a, b) => a.name.localeCompare(b.name));
                setStates(list);
                setLocLoading((prev) => ({ ...prev, states: false }));
                if (list.length === 0) {
                    setIsNewState(true);
                }
            },
            () => setLocLoading((prev) => ({ ...prev, states: false }))
        );
        return () => unsub();
    }, [firestore, open, selectedCountryId, isNewCountry]);

    // 3. Load regions for selected state
    React.useEffect(() => {
        if (!firestore || !open || isNewCountry || isNewState || !selectedStateId) {
            setRegions([]);
            return;
        }
        setLocLoading((prev) => ({ ...prev, regions: true }));
        const q = query(
            collection(firestore, "locations"),
            where("type", "==", "region"),
            where("parent", "==", selectedStateId)
        );
        const unsub = onSnapshot(
            q,
            (snapshot) => {
                const list = snapshot.docs
                    .map((d) => ({ id: d.id, ...(d.data() as { name: string; parent?: string }) }))
                    .filter((d) => !!d.name)
                    .sort((a, b) => a.name.localeCompare(b.name));
                setRegions(list);
                setLocLoading((prev) => ({ ...prev, regions: false }));
                if (list.length === 0) {
                    setIsNewRegion(true);
                }
            },
            () => setLocLoading((prev) => ({ ...prev, regions: false }))
        );
        return () => unsub();
    }, [firestore, open, selectedStateId, isNewCountry, isNewState]);

    // 4. Load existing communities in the selected region for duplicate check & context
    const resolvedCountryName = isNewCountry
        ? newCountryName.trim()
        : countries.find((c) => c.id === selectedCountryId)?.name || "";
    const resolvedStateName = isNewState
        ? newStateName.trim()
        : states.find((s) => s.id === selectedStateId)?.name || "";
    const resolvedRegionName = isNewRegion
        ? newRegionName.trim()
        : regions.find((r) => r.id === selectedRegionId)?.name || "";

    React.useEffect(() => {
        if (!firestore || !open || !resolvedRegionName || isNewRegion) {
            setExistingCommunitiesInRegion([]);
            return;
        }
        const q = query(collection(firestore, "communities"), where("region", "==", resolvedRegionName));
        const unsub = onSnapshot(
            q,
            (snapshot) => {
                const names = snapshot.docs
                    .map((d) => (d.data().name as string) || "")
                    .filter(Boolean)
                    .sort((a, b) => a.localeCompare(b));
                setExistingCommunitiesInRegion(names);
            },
            () => setExistingCommunitiesInRegion([])
        );
        return () => unsub();
    }, [firestore, open, resolvedRegionName, isNewRegion]);

    const duplicateExists = React.useMemo(() => {
        const trimmed = communityName.trim().toLowerCase();
        if (!trimmed) return false;
        return existingCommunitiesInRegion.some((n) => n.toLowerCase() === trimmed);
    }, [communityName, existingCommunitiesInRegion]);

    const isFormComplete =
        Boolean(resolvedCountryName) &&
        Boolean(resolvedStateName) &&
        Boolean(resolvedRegionName) &&
        Boolean(communityName.trim()) &&
        (communityType !== "topic" || Boolean(communityCategory.trim()));

    const resetForm = () => {
        setCommunityType("geographic");
        setCommunityCategory("");
        setCommunityVisibility("public");
        setInitialStatus("inactive");
        setIsNewCountry(false);
        setNewCountryName("");
        setSelectedStateId("");
        setIsNewState(false);
        setNewStateName("");
        setSelectedRegionId("");
        setIsNewRegion(false);
        setNewRegionName("");
        setCommunityName("");
    };

    const onCreateCommunity = async () => {
        if (!isFormComplete) {
            toast({
                title: "Missing Required Details",
                description: "Please complete the location hierarchy and enter a community hub name.",
                variant: "destructive",
            });
            return;
        }

        setLoading(true);
        try {
            const trimmedCommunityName = communityName.trim();
            let created = false;

            // 1. Primary path: authenticated Admin client Firestore writeBatch
            if (firestore) {
                try {
                    const batch = writeBatch(firestore);

                    let finalCountryId = selectedCountryId;
                    if (isNewCountry || !finalCountryId) {
                        const countryRef = doc(collection(firestore, "locations"));
                        batch.set(countryRef, { name: resolvedCountryName, type: "country" });
                        finalCountryId = countryRef.id;
                    }

                    let finalStateId = selectedStateId;
                    if (isNewState || !finalStateId) {
                        const stateRef = doc(collection(firestore, "locations"));
                        batch.set(stateRef, {
                            name: resolvedStateName,
                            type: "state",
                            parent: finalCountryId,
                        });
                        finalStateId = stateRef.id;
                    }

                    let finalRegionId = selectedRegionId;
                    if (isNewRegion || !finalRegionId) {
                        const regionRef = doc(collection(firestore, "locations"));
                        batch.set(regionRef, {
                            name: resolvedRegionName,
                            type: "region",
                            parent: finalStateId,
                        });
                        finalRegionId = regionRef.id;
                    }

                    const newCommunityRef = doc(collection(firestore, "communities"));
                    batch.set(newCommunityRef, {
                        name: trimmedCommunityName,
                        country: resolvedCountryName,
                        countryId: finalCountryId,
                        state: resolvedStateName,
                        stateId: finalStateId,
                        region: resolvedRegionName,
                        regionId: finalRegionId,
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp(),
                        status: initialStatus,
                        type: communityType,
                        visibility: communityVisibility,
                        category: communityType === "topic" ? communityCategory.trim() : "",
                        profileId: newCommunityRef.id,
                        leaderCount: 0,
                        memberCount: 0,
                        createdBy: user?.uid || "system_admin",
                    });

                    await batch.commit();
                    created = true;

                    addDoc(collection(firestore, "audit_log"), {
                        adminId: user?.uid || "system_admin",
                        adminName: user?.displayName || user?.email || "Platform Administration",
                        action: "community_created",
                        category: "Communities & Hubs",
                        details: `Created ${communityVisibility} ${communityType} community "${trimmedCommunityName}" (${resolvedRegionName}, ${resolvedStateName}, ${resolvedCountryName}) with status "${initialStatus}".`,
                        targetObject: { id: newCommunityRef.id, name: trimmedCommunityName, type: "Community Hub" },
                        metadata: {
                            country: resolvedCountryName,
                            state: resolvedStateName,
                            region: resolvedRegionName,
                            type: communityType,
                            visibility: communityVisibility,
                            status: initialStatus,
                        },
                        timestamp: serverTimestamp(),
                    }).catch(() => {});
                } catch (clientErr) {
                    console.warn("Client writeBatch encountered error, falling back to server action:", clientErr);
                }
            }

            // 2. Fallback path: Admin SDK Server Action
            if (!created) {
                const res = await createCommunityAction({
                    name: trimmedCommunityName,
                    type: communityType,
                    visibility: communityVisibility,
                    status: initialStatus,
                    category: communityType === "topic" ? communityCategory.trim() : "",
                    countryId: selectedCountryId,
                    countryName: resolvedCountryName,
                    isNewCountry,
                    stateId: selectedStateId,
                    stateName: resolvedStateName,
                    isNewState,
                    regionId: selectedRegionId,
                    regionName: resolvedRegionName,
                    isNewRegion,
                    createdBy: user?.uid || "system_admin",
                    adminName: user?.displayName || "Platform Administration",
                });
                if (!res.success) {
                    throw new Error(res.error || "Could not create community.");
                }
            }

            toast({
                title: "Community Hub Created",
                description: `"${trimmedCommunityName}" (${resolvedRegionName}, ${resolvedStateName}) has been added as ${initialStatus}.`,
            });
            resetForm();
            setOpen(false);
        } catch (error: any) {
            toast({
                title: "Error Creating Community",
                description: error.message || "An unexpected error occurred.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const statusOptions: { value: Community["status"]; label: string; activeClass: string; dotClass: string }[] = [
        {
            value: "inactive",
            label: "Inactive",
            activeClass: "border-slate-500 bg-slate-500/15 text-slate-800 dark:text-slate-100 ring-2 ring-slate-500/20",
            dotClass: "bg-slate-500",
        },
        {
            value: "active",
            label: "Active",
            activeClass: "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 ring-2 ring-emerald-500/20",
            dotClass: "bg-emerald-500",
        },
        {
            value: "pending",
            label: "Pending",
            activeClass: "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200 ring-2 ring-amber-500/20",
            dotClass: "bg-amber-500",
        },
        {
            value: "under construction",
            label: "Under Construction",
            activeClass: "border-orange-500 bg-orange-500/15 text-orange-800 dark:text-orange-200 ring-2 ring-orange-500/20",
            dotClass: "bg-orange-500",
        },
    ];

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    disabled={loading}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-sm border-0"
                >
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                    Create Community
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl p-0 overflow-hidden border-2 border-emerald-500/30 shadow-2xl gap-0 [&>button]:text-white [&>button]:hover:bg-white/20 [&>button]:rounded-full [&>button]:p-1.5 [&>button]:opacity-95">
                {/* Colorful Gradient Header */}
                <DialogHeader className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 px-6 py-5 text-left text-white">
                    <div className="flex items-center gap-2 text-emerald-100 text-[10px] font-black uppercase tracking-widest mb-1">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        Territories & Hub Governance
                    </div>
                    <DialogTitle className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
                        <span className="inline-flex p-2 rounded-xl bg-white/15 border border-white/25 shadow-sm">
                            <Globe className="h-5 w-5 text-white" />
                        </span>
                        Create New Community Hub
                    </DialogTitle>
                    <DialogDescription className="text-emerald-50/90 text-xs sm:text-sm pt-0.5">
                        Configure hub classification, visibility, and geographic jurisdiction. You can select existing regions or add new ones inline.
                    </DialogDescription>
                </DialogHeader>

                {/* Scrollable Body */}
                <div className="max-h-[68vh] overflow-y-auto px-6 py-5 space-y-5 bg-background">
                    {/* Section 1: Hub Type & Visibility Cards */}
                    <div className="rounded-xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/[0.06] via-background to-purple-500/[0.06] p-4 space-y-4">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            <Tag className="h-3.5 w-3.5" />
                            1. Hub Classification & Visibility
                        </div>

                        {/* Type Selector Cards */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-bold text-foreground">Community Type *</Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setCommunityType("geographic")}
                                    className={cn(
                                        "flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all",
                                        communityType === "geographic"
                                            ? "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20 shadow-sm"
                                            : "border-border bg-card hover:border-emerald-500/40 hover:bg-emerald-500/5"
                                    )}
                                >
                                    <div className={cn(
                                        "p-2 rounded-lg shrink-0",
                                        communityType === "geographic" ? "bg-emerald-600 text-white" : "bg-emerald-500/10 text-emerald-600"
                                    )}>
                                        <MapPin className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-foreground">Geographic Hub</span>
                                            {communityType === "geographic" && <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                                            Town, village, or mapped civic territory
                                        </p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setCommunityType("topic")}
                                    className={cn(
                                        "flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all",
                                        communityType === "topic"
                                            ? "border-purple-500 bg-purple-500/10 ring-2 ring-purple-500/20 shadow-sm"
                                            : "border-border bg-card hover:border-purple-500/40 hover:bg-purple-500/5"
                                    )}
                                >
                                    <div className={cn(
                                        "p-2 rounded-lg shrink-0",
                                        communityType === "topic" ? "bg-purple-600 text-white" : "bg-purple-500/10 text-purple-600"
                                    )}>
                                        <Sparkles className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-foreground">Topic Hub</span>
                                            {communityType === "topic" && <CheckCircle className="h-4 w-4 text-purple-600 shrink-0" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                                            Shared interest, trade, or regional group
                                        </p>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Topic Category (when Topic Hub is chosen) */}
                        {communityType === "topic" && (
                            <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3.5 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                                <Label htmlFor="topic-category" className="text-xs font-bold text-purple-800 dark:text-purple-200">
                                    Topic Category <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="topic-category"
                                    value={communityCategory}
                                    onChange={(e) => setCommunityCategory(e.target.value)}
                                    placeholder="e.g., Local Heritage, Renewable Energy, Cycling Club..."
                                    className="bg-background border-purple-500/30 focus-visible:ring-purple-500 h-9 text-sm"
                                />
                                <div className="flex flex-wrap gap-1.5">
                                    {TOPIC_CATEGORY_SUGGESTIONS.map((cat) => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setCommunityCategory(cat)}
                                            className={cn(
                                                "text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition-colors",
                                                communityCategory === cat
                                                    ? "bg-purple-600 text-white border-purple-600"
                                                    : "bg-background hover:bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-300"
                                            )}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Visibility Selector Cards */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-bold text-foreground">Directory Visibility *</Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setCommunityVisibility("public")}
                                    className={cn(
                                        "flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all",
                                        communityVisibility === "public"
                                            ? "border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20 shadow-sm"
                                            : "border-border bg-card hover:border-blue-500/40 hover:bg-blue-500/5"
                                    )}
                                >
                                    <div className={cn(
                                        "p-2 rounded-lg shrink-0",
                                        communityVisibility === "public" ? "bg-blue-600 text-white" : "bg-blue-500/10 text-blue-600"
                                    )}>
                                        <Globe className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-foreground">Public</span>
                                            {communityVisibility === "public" && <CheckCircle className="h-4 w-4 text-blue-600 shrink-0" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                                            Visible on maps & open to all residents
                                        </p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setCommunityVisibility("private")}
                                    className={cn(
                                        "flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all",
                                        communityVisibility === "private"
                                            ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20 shadow-sm"
                                            : "border-border bg-card hover:border-amber-500/40 hover:bg-amber-500/5"
                                    )}
                                >
                                    <div className={cn(
                                        "p-2 rounded-lg shrink-0",
                                        communityVisibility === "private" ? "bg-amber-600 text-white" : "bg-amber-500/10 text-amber-600"
                                    )}>
                                        <Lock className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-foreground">Private</span>
                                            {communityVisibility === "private" && <CheckCircle className="h-4 w-4 text-amber-600 shrink-0" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                                            Restricted access & invite-only membership
                                        </p>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Geographic Hierarchy & Hub Name */}
                    <div className="rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.07] via-background to-teal-500/[0.07] p-4 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                <Building2 className="h-3.5 w-3.5" />
                                2. Jurisdiction & Community Name
                            </div>
                            <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-500/5">
                                Click any dropdown or + Add New
                            </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <InlineLocationPicker
                                stepNumber={1}
                                label="Country"
                                placeholder="Select Country..."
                                items={countries}
                                selectedId={selectedCountryId}
                                onSelect={(id) => {
                                    setSelectedCountryId(id);
                                    setSelectedStateId("");
                                    setIsNewState(false);
                                    setNewStateName("");
                                    setSelectedRegionId("");
                                    setIsNewRegion(false);
                                    setNewRegionName("");
                                }}
                                loading={locLoading.countries}
                                isCreatingNew={isNewCountry}
                                onToggleCreateNew={(creating) => {
                                    setIsNewCountry(creating);
                                    if (creating) {
                                        setIsNewState(true);
                                        setIsNewRegion(true);
                                    } else {
                                        setIsNewState(false);
                                        setIsNewRegion(false);
                                    }
                                }}
                                newValue={newCountryName}
                                onNewValueChange={setNewCountryName}
                                newPlaceholder="e.g., United Kingdom"
                                accent="emerald"
                            />

                            <InlineLocationPicker
                                stepNumber={2}
                                label="State / Nation"
                                placeholder={resolvedCountryName ? "Select State or Nation..." : "Select Country first"}
                                items={states}
                                selectedId={selectedStateId}
                                onSelect={(id) => {
                                    setSelectedStateId(id);
                                    setSelectedRegionId("");
                                    setIsNewRegion(false);
                                    setNewRegionName("");
                                }}
                                loading={locLoading.states}
                                disabled={!resolvedCountryName}
                                isCreatingNew={isNewState}
                                onToggleCreateNew={(creating) => {
                                    setIsNewState(creating);
                                    if (creating) {
                                        setIsNewRegion(true);
                                    } else if (regions.length > 0) {
                                        setIsNewRegion(false);
                                    }
                                }}
                                newValue={newStateName}
                                onNewValueChange={setNewStateName}
                                newPlaceholder="e.g., Scotland, England, Wales, Northern Ireland"
                                accent="teal"
                                emptyHint={!isNewCountry && states.length === 0 && !locLoading.states ? `No states recorded for ${resolvedCountryName} yet — enter a new one:` : undefined}
                            />
                        </div>

                        <InlineLocationPicker
                            stepNumber={3}
                            label="Region / County / Council Area"
                            placeholder={resolvedStateName ? "Select Region or County..." : "Select State / Nation first"}
                            items={regions}
                            selectedId={selectedRegionId}
                            onSelect={(id) => setSelectedRegionId(id)}
                            loading={locLoading.regions}
                            disabled={!resolvedStateName}
                            isCreatingNew={isNewRegion}
                            onToggleCreateNew={setIsNewRegion}
                            newValue={newRegionName}
                            onNewValueChange={setNewRegionName}
                            newPlaceholder="e.g., Stirling, Pembrokeshire, Cumbria, County Antrim..."
                            accent="cyan"
                            emptyHint={!isNewState && regions.length === 0 && !locLoading.regions && resolvedStateName ? `No regions recorded for ${resolvedStateName} yet — enter a new county/region:` : undefined}
                        />

                        {/* Step 4: New Community Hub Name */}
                        <div className={cn("space-y-2 pt-1", !resolvedRegionName && "opacity-60")}>
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="new-hub-name-input" className="text-xs font-bold text-foreground flex items-center gap-2">
                                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black bg-amber-500 text-white shadow-sm">
                                        4
                                    </span>
                                    New Community Hub Name <span className="text-rose-500">*</span>
                                </Label>
                                {communityName.trim() && resolvedRegionName && (
                                    duplicateExists ? (
                                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                            <AlertTriangle className="h-3 w-3" /> Already exists in {resolvedRegionName}
                                        </span>
                                    ) : (
                                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                            <CheckCircle className="h-3 w-3" /> Available in {resolvedRegionName}
                                        </span>
                                    )
                                )}
                            </div>
                            <Input
                                id="new-hub-name-input"
                                value={communityName}
                                onChange={(e) => setCommunityName(e.target.value)}
                                disabled={!resolvedRegionName}
                                placeholder={resolvedRegionName ? `Enter town, village, or hub name in ${resolvedRegionName}...` : "Select or create a region above first..."}
                                className="h-10 bg-background border-emerald-500/40 focus-visible:ring-emerald-500 font-semibold"
                            />

                            {!isNewRegion && resolvedRegionName && existingCommunitiesInRegion.length > 0 && (
                                <div className="rounded-lg border border-border/80 bg-background/80 p-2.5 space-y-1.5">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                        Existing Hubs in {resolvedRegionName} ({existingCommunitiesInRegion.length})
                                    </p>
                                    <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                                        {existingCommunitiesInRegion.slice(0, 18).map((hubName) => (
                                            <Badge key={hubName} variant="secondary" className="text-[10px] font-medium py-0 h-5">
                                                {hubName}
                                            </Badge>
                                        ))}
                                        {existingCommunitiesInRegion.length > 18 && (
                                            <Badge variant="outline" className="text-[10px] py-0 h-5">
                                                +{existingCommunitiesInRegion.length - 18} more
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Section 3: Launch Status & Live Preview */}
                    <div className="rounded-xl border border-amber-500/25 bg-gradient-to-br from-amber-500/[0.06] via-background to-emerald-500/[0.05] p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                3. Initial Launch Status
                            </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {statusOptions.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setInitialStatus(opt.value)}
                                    className={cn(
                                        "flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition-all",
                                        initialStatus === opt.value
                                            ? opt.activeClass
                                            : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30"
                                    )}
                                >
                                    <span className={cn("h-2 w-2 rounded-full shrink-0", opt.dotClass)} />
                                    <span className="truncate">{opt.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* Live Breadcrumb Summary */}
                        <div className="rounded-lg border border-emerald-500/25 bg-background/90 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5 font-medium text-muted-foreground">
                                <span className={cn(resolvedCountryName && "text-foreground font-semibold")}>
                                    {resolvedCountryName || "Country"}
                                </span>
                                <span>›</span>
                                <span className={cn(resolvedStateName && "text-foreground font-semibold")}>
                                    {resolvedStateName || "State"}
                                </span>
                                <span>›</span>
                                <span className={cn(resolvedRegionName && "text-foreground font-semibold")}>
                                    {resolvedRegionName || "Region"}
                                </span>
                                <span>›</span>
                                <span className={cn(communityName.trim() ? "text-emerald-600 dark:text-emerald-400 font-black" : "italic")}>
                                    {communityName.trim() || "New Hub Name"}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Badge variant="outline" className="capitalize text-[10px] border-indigo-500/30 text-indigo-600 dark:text-indigo-300">
                                    {communityType}
                                </Badge>
                                <Badge variant="outline" className="capitalize text-[10px] border-blue-500/30 text-blue-600 dark:text-blue-300">
                                    {communityVisibility}
                                </Badge>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <DialogFooter className="bg-muted/40 border-t px-6 py-3.5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="text-xs text-muted-foreground font-medium">
                        {isFormComplete ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                                <CheckCircle className="h-3.5 w-3.5" /> Ready to create community hub
                            </span>
                        ) : (
                            <span>Select country, state, region, and enter a hub name</span>
                        )}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={onCreateCommunity}
                            disabled={loading || !isFormComplete}
                            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md border-0"
                        >
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                            Create Community
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function ManageCommunitiesTable() {
  const searchParams = useSearchParams();
  const disputeId = searchParams.get('dispute');
  const withId = searchParams.get('with');
  const viewCommunityId = searchParams.get('view') || searchParams.get('id') || searchParams.get('communityId');

  const [allCommunities, setAllCommunities] = React.useState<Community[]>([]);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();

  const userProfileRef = useMemoFirebase(() => (user ? doc(db, 'users', user.uid) : null), [user, db]);
  const { data: userProfile } = useDoc(userProfileRef);
  
  // Table State
  const [filters, setFilters] = React.useState<{name: string; country: string; state: string; region: string; status: string[]; type: string[]; visibility: string[]}>({
      name: "",
      country: "",
      state: "",
      region: "",
      status: [],
      type: [],
      visibility: [],
  });
  const [sorting, setSorting] = React.useState<{key: keyof Community; order: 'asc' | 'desc'}>({ key: 'createdAt', order: 'desc' });
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: 10 });
  
  // Dialog states
  const [isAppointDialogOpen, setIsAppointDialogOpen] = React.useState(false);
  const [selectedCommunity, setSelectedCommunity] = React.useState<Community | null>(null);
  const [allUsers, setAllUsers] = React.useState<UserOption[]>([]);
  const [selectedUserForAppointment, setSelectedUserForAppointment] = React.useState("");
  const [isAppointing, setIsAppointing] = React.useState(false);
  
  // Community Details Dialog
  const [viewingCommunityDetails, setViewingCommunityDetails] = React.useState<Community | null>(null);

  // Combobox states
  const [isUserSearchOpen, setIsUserSearchOpen] = React.useState(false);
  const [userSearchQuery, setUserSearchQuery] = React.useState("");
  
  const [isRenameDialogOpen, setIsRenameDialogOpen] = React.useState(false);
  const [communityToRename, setCommunityToRename] = React.useState<Community | null>(null);
  const [newCommunityName, setNewCommunityName] = React.useState("");
  const [isRenaming, setIsRenaming] = React.useState(false);

  const [isChangeTypeOpen, setIsChangeTypeOpen] = React.useState(false);
  const [communityToChangeType, setCommunityToChangeType] = React.useState<Community | null>(null);
  const [newCommunityType, setNewCommunityType] = React.useState<Community['type']>('geographic');
  const [isChangingType, setIsChangingType] = React.useState(false);
  
  const [isChangeVisibilityOpen, setIsChangeVisibilityOpen] = React.useState(false);
  const [communityToChangeVisibility, setCommunityToChangeVisibility] = React.useState<Community | null>(null);
  const [isChangingVisibility, setIsChangingVisibility] = React.useState(false);

  const [isRevenueDialogOpen, setIsRevenueDialogOpen] = React.useState(false);
  const [communityForRevenue, setCommunityForRevenue] = React.useState<Community | null>(null);
  const [revenueShare, setRevenueShare] = React.useState(0);
  const [revenueShareReason, setRevenueShareReason] = React.useState("");
  const [isSavingRevenue, setIsSavingRevenue] = React.useState(false);

  // Prevent Radix UI bug from freezing page interaction after closing dialogs
  React.useEffect(() => {
    const handlePointerFix = () => {
      const hasOpenDialog = document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');
      if (!hasOpenDialog) {
        if (document.body.style.pointerEvents === 'none') {
          document.body.style.pointerEvents = '';
        }
        if (document.body.style.overflow === 'hidden') {
          document.body.style.overflow = '';
        }
        if (document.body.hasAttribute('data-scroll-locked')) {
          document.body.removeAttribute('data-scroll-locked');
        }
      }
    };
    const observer = new MutationObserver(() => {
      handlePointerFix();
      setTimeout(handlePointerFix, 50);
      setTimeout(handlePointerFix, 260);
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['style', 'data-scroll-locked'], childList: true });
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!db) {
        setLoading(false);
        return;
    }
    setLoading(true);

    const communitiesQuery = query(collection(db, "communities"));
    const unsubCommunities = onSnapshot(communitiesQuery, (snapshot) => {
        const communitiesData = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                users: data.memberCount || 0,
                businesses: 0, 
                leaders: data.leaderCount || 0,
                monthlyIncome: data.monthlyIncome || 0,
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
            } as Community;
        });

        setAllCommunities(communitiesData);
        setLoading(false);
    });

    const usersQuery = query(collection(db, "users"));
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
        const allUsersData: UserOption[] = [];
        snapshot.forEach(docSnap => {
            const userData = docSnap.data();
            allUsersData.push({ 
                id: docSnap.id, 
                name: userData.name, 
                email: userData.email, 
                offenseCount: userData.offenseCount || 0,
                memberOf: userData.memberOf || [],
                homeCommunityId: userData.homeCommunityId || '',
                role: userData.role,
                communityRoles: userData.communityRoles || {}
            });
        });
        setAllUsers(allUsersData);
    });

    return () => {
        unsubCommunities();
        unsubUsers();
    };
  }, [db]);

  // Auto-open requested community from URL param (e.g. from admin notification)
  const handledViewRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!viewCommunityId || allCommunities.length === 0) return;
    if (handledViewRef.current === viewCommunityId) return;

    const targetCommunity = allCommunities.find(c => c.id === viewCommunityId);
    if (targetCommunity) {
      handledViewRef.current = viewCommunityId;
      setViewingCommunityDetails(targetCommunity);
      setFilters(prev => ({ ...prev, name: targetCommunity.name }));
    }
  }, [viewCommunityId, allCommunities]);
  
  // Stats calculation
  const stats = React.useMemo(() => {
      return {
          total: allCommunities.length,
          active: allCommunities.filter(c => c.status === 'active').length,
          pending: allCommunities.filter(c => c.status === 'pending').length,
          suspended: allCommunities.filter(c => c.status === 'suspended').length,
          inactive: allCommunities.filter(c => c.status === 'inactive').length,
          private: allCommunities.filter(c => c.visibility === 'private').length,
          public: allCommunities.filter(c => c.visibility === 'public').length,
      }
  }, [allCommunities]);

  const filteredAndSortedCommunities = React.useMemo(() => {
      let communities = [...allCommunities];

      if (filters.name) {
          communities = communities.filter(c => c.name.toLowerCase().includes(filters.name.toLowerCase()));
      }
      if(filters.country) {
          communities = communities.filter(c => c.country.toLowerCase().includes(filters.country.toLowerCase()));
      }
      if(filters.state) {
           communities = communities.filter(c => c.state.toLowerCase().includes(filters.state.toLowerCase()));
      }
       if(filters.region) {
           communities = communities.filter(c => c.region.toLowerCase().includes(filters.region.toLowerCase()));
      }
      if(filters.status.length > 0) {
           communities = communities.filter(c => filters.status.includes(c.status));
      }
      if (filters.type.length > 0) {
        communities = communities.filter(c => filters.type.includes(c.type));
      }
      if (filters.visibility.length > 0) {
        communities = communities.filter(c => filters.visibility.includes(c.visibility));
      }

      communities.sort((a, b) => {
          const key = sorting.key;
          const order = sorting.order === 'asc' ? 1 : -1;
          const valA = key === 'revenueShare' ? (a.revenueShare ?? (a.type === 'topic' ? 0 : 70)) : (a[key as keyof Community] ?? '');
          const valB = key === 'revenueShare' ? (b.revenueShare ?? (b.type === 'topic' ? 0 : 70)) : (b[key as keyof Community] ?? '');

          if (valA < valB) return -1 * order;
          if (valA > valB) return 1 * order;
          return 0;
      });

      return communities;
  }, [allCommunities, filters, sorting]);
  
  const filteredUsers = React.useMemo(() => {
    if (!userSearchQuery) return allUsers;
    return allUsers.filter(user => 
        user.name.toLowerCase().includes(userSearchQuery.toLowerCase()) || 
        user.email.toLowerCase().includes(userSearchQuery.toLowerCase())
    );
  }, [allUsers, userSearchQuery]);

  const paginatedCommunities = React.useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    const end = start + pagination.pageSize;
    return filteredAndSortedCommunities.slice(start, end);
  }, [filteredAndSortedCommunities, pagination]);

  const pageCount = Math.ceil(filteredAndSortedCommunities.length / pagination.pageSize);

  const handleSort = (key: keyof Community) => {
    setSorting(prev => ({
        key,
        order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  
    const logClientAudit = (params: {
        action: string;
        details: string;
        targetId: string;
        targetName: string;
        metadata?: Record<string, any>;
    }) => {
        if (!db) return;
        addDoc(collection(db, 'audit_log'), {
            adminId: user?.uid || 'system_admin',
            adminName: (userProfile as any)?.name || user?.displayName || user?.email || 'Platform Administration',
            action: params.action,
            category: 'Communities & Hubs',
            details: params.details,
            targetObject: { id: params.targetId, name: params.targetName, type: 'Community Hub' },
            metadata: params.metadata || {},
            timestamp: serverTimestamp(),
        }).catch(() => {});
    };

    const handleUpdateStatus = async (communityId: string, status: Community['status']) => {
        let updated = false;
        const targetComm = allCommunities.find(c => c.id === communityId);

        // 1. Direct update via client Firestore instance using authenticated admin session
        if (db) {
            try {
                await updateDoc(doc(db, 'communities', communityId), {
                    status,
                    updatedAt: serverTimestamp()
                });
                updated = true;
                logClientAudit({
                    action: `community_status_${status.replace(/\s+/g, '_')}`,
                    details: `Updated status of community "${targetComm?.name || communityId}" to "${status}".`,
                    targetId: communityId,
                    targetName: targetComm?.name || communityId,
                    metadata: { previousStatus: targetComm?.status, newStatus: status },
                });
            } catch (clientErr) {
                console.warn("Client direct update encountered error, falling back to server action:", clientErr);
            }
        }

        // 2. Server action fallback if client direct update was not performed or failed
        if (!updated) {
            const result = await updateCommunityStatusAction({ 
                communityId, 
                newStatus: status,
                adminId: user?.uid,
                adminName: (userProfile as any)?.name || user?.displayName || 'Platform Administration'
            });
            if (!result.success) {
                toast({ title: 'Error', description: result.error || 'Failed to update community status.', variant: "destructive" });
                return;
            }
        }

        toast({ title: 'Status Updated', description: `Community status changed to ${status}.` });
    };
    
    const handleAppointClick = (community: Community) => {
        setSelectedCommunity(community);
        setIsAppointDialogOpen(true);
    };

    const handleConfirmAppointment = async () => {
        if (!selectedCommunity || !selectedUserForAppointment) return;

        setIsAppointing(true);
        let appointed = false;
        const chosenUser = allUsers.find(u => u.id === selectedUserForAppointment);

        if (db) {
            try {
                const batch = writeBatch(db);
                const userRef = doc(db, 'users', selectedUserForAppointment);
                const commRef = doc(db, 'communities', selectedCommunity.id);

                batch.update(userRef, {
                    role: 'president',
                    title: 'President',
                    communityId: selectedCommunity.id,
                    homeCommunityId: selectedCommunity.id,
                    memberOf: arrayUnion(selectedCommunity.id),
                    [`communityRoles.${selectedCommunity.id}`]: {
                        role: 'president',
                        title: 'President',
                    },
                    updatedAt: serverTimestamp(),
                });

                batch.update(commRef, {
                    leaderCount: increment(1),
                    status: 'active',
                    updatedAt: serverTimestamp(),
                });

                await batch.commit();
                appointed = true;

                logClientAudit({
                    action: 'community_leader_appointed',
                    details: `Appointed "${chosenUser?.name || selectedUserForAppointment}" as leader of "${selectedCommunity.name}".`,
                    targetId: selectedCommunity.id,
                    targetName: selectedCommunity.name,
                    metadata: { appointedUserId: selectedUserForAppointment, appointedUserName: chosenUser?.name },
                });
            } catch (clientErr) {
                console.warn("Client leader appointment failed, falling back to server action:", clientErr);
            }
        }

        if (!appointed) {
            const result = await appointCommunityLeaderAction({
                userId: selectedUserForAppointment,
                communityId: selectedCommunity.id,
                communityName: selectedCommunity.name,
            });
            if (!result.success) {
                setIsAppointing(false);
                toast({ title: "Error", description: result.error || "Failed to appoint leader.", variant: "destructive" });
                return;
            }
        }

        setIsAppointing(false);
        toast({ title: "Leader Appointed", description: `${chosenUser?.name || 'User'} has been appointed as leader of ${selectedCommunity.name}.` });
        setIsAppointDialogOpen(false);
        setSelectedUserForAppointment("");
        setSelectedCommunity(null);
    };
    
    const handleRenameClick = (community: Community) => {
        setCommunityToRename(community);
        setNewCommunityName(community.name);
        setIsRenameDialogOpen(true);
    };

    const handleConfirmRename = async () => {
        const trimmedName = newCommunityName.trim();
        if (!communityToRename || !trimmedName) {
            toast({ variant: 'destructive', title: "Invalid Name", description: "Please provide a new name." });
            return;
        }
        setIsRenaming(true);
        const oldName = communityToRename.name;
        let updated = false;

        if (db) {
            try {
                await updateDoc(doc(db, 'communities', communityToRename.id), {
                    name: trimmedName,
                    updatedAt: serverTimestamp(),
                });
                updated = true;
                logClientAudit({
                    action: 'community_renamed',
                    details: `Renamed community "${oldName}" to "${trimmedName}".`,
                    targetId: communityToRename.id,
                    targetName: trimmedName,
                    metadata: { previousName: oldName, newName: trimmedName },
                });
            } catch (clientErr) {
                console.warn("Client rename failed, falling back to server action:", clientErr);
            }
        }

        if (!updated) {
            const result = await renameCommunityAction({ communityId: communityToRename.id, newName: trimmedName });
            if (!result.success) {
                setIsRenaming(false);
                toast({ title: "Error", description: result.error || "Failed to rename community.", variant: "destructive" });
                return;
            }
        }

        setIsRenaming(false);
        toast({ title: "Community Renamed", description: `"${oldName}" has been renamed to "${trimmedName}".` });
        setIsRenameDialogOpen(false);
        setCommunityToRename(null);
        setNewCommunityName("");
    };
    
    const handleChangeTypeClick = (community: Community) => {
        setCommunityToChangeType(community);
        setNewCommunityType(community.type);
        setIsChangeTypeOpen(true);
    };

    const handleConfirmChangeType = async () => {
        if (!communityToChangeType) return;
        setIsChangingType(true);
        let updated = false;

        if (db) {
            try {
                await updateDoc(doc(db, 'communities', communityToChangeType.id), {
                    type: newCommunityType,
                    updatedAt: serverTimestamp(),
                });
                updated = true;
                logClientAudit({
                    action: 'community_type_changed',
                    details: `Changed community "${communityToChangeType.name}" type from "${communityToChangeType.type}" to "${newCommunityType}".`,
                    targetId: communityToChangeType.id,
                    targetName: communityToChangeType.name,
                    metadata: { previousType: communityToChangeType.type, newType: newCommunityType },
                });
            } catch (clientErr) {
                console.warn("Client type change failed, falling back to server action:", clientErr);
            }
        }

        if (!updated) {
            const result = await updateCommunityTypeAction({ communityId: communityToChangeType.id, newType: newCommunityType });
            if (!result.success) {
                setIsChangingType(false);
                toast({ title: "Error", description: result.error || "Failed to change community type.", variant: "destructive" });
                return;
            }
        }

        setIsChangingType(false);
        toast({ title: "Community Type Changed", description: `Type changed to ${newCommunityType}.` });
        setIsChangeTypeOpen(false);
    };
    
    const handleChangeVisibilityClick = (community: Community) => {
        setCommunityToChangeVisibility(community);
        setIsChangeVisibilityOpen(true);
    };

    const handleConfirmChangeVisibility = async () => {
        if (!communityToChangeVisibility) return;
        const newVisibility = communityToChangeVisibility.visibility === 'public' ? 'private' : 'public';
        setIsChangingVisibility(true);
        let updated = false;

        if (db) {
            try {
                await updateDoc(doc(db, 'communities', communityToChangeVisibility.id), {
                    visibility: newVisibility,
                    updatedAt: serverTimestamp(),
                });
                updated = true;
                logClientAudit({
                    action: 'community_visibility_changed',
                    details: `Changed visibility of "${communityToChangeVisibility.name}" to "${newVisibility}".`,
                    targetId: communityToChangeVisibility.id,
                    targetName: communityToChangeVisibility.name,
                    metadata: { previousVisibility: communityToChangeVisibility.visibility, newVisibility },
                });
            } catch (clientErr) {
                console.warn("Client visibility change failed, falling back to server action:", clientErr);
            }
        }

        if (!updated) {
            const result = await updateCommunityVisibilityAction({ communityId: communityToChangeVisibility.id, newVisibility });
            if (!result.success) {
                setIsChangingVisibility(false);
                toast({ title: "Error", description: result.error || "Failed to change visibility.", variant: "destructive" });
                return;
            }
        }

        setIsChangingVisibility(false);
        toast({ title: "Community Visibility Changed", description: `Visibility changed to ${newVisibility}.` });
        setIsChangeVisibilityOpen(false);
    };
    
    const handleRevenueShareClick = (community: Community) => {
        setCommunityForRevenue(community);
        setRevenueShare(community.revenueShare ?? (community.type === 'topic' ? 0 : 70));
        setRevenueShareReason("");
        setIsRevenueDialogOpen(true);
    };

    const handleConfirmRevenueShare = async () => {
        if (!communityForRevenue || !db) return;
        setIsSavingRevenue(true);
        let updated = false;

        try {
            await updateDoc(doc(db, 'communities', communityForRevenue.id), {
                revenueShare,
                revenueShareReason,
                updatedAt: serverTimestamp(),
            });
            updated = true;
            logClientAudit({
                action: 'community_revenue_share_updated',
                details: `Updated revenue share for "${communityForRevenue.name}" to ${revenueShare}%. Reason: ${revenueShareReason}`,
                targetId: communityForRevenue.id,
                targetName: communityForRevenue.name,
                metadata: { revenueShare, reason: revenueShareReason },
            });
        } catch (clientErr) {
            console.warn("Client revenue share update failed, falling back to server action:", clientErr);
        }

        if (!updated) {
            const leader = await getDocs(query(collection(db, "users"), where("communityId", "==", communityForRevenue.id), where("role", "==", "president"), limit(1)));
            const leaderId = leader.empty ? null : leader.docs[0].id;
            const result = await runSetCommunityRevenueShare({ communityId: communityForRevenue.id, share: revenueShare, reason: revenueShareReason, leaderId });
            if (!result.success) {
                setIsSavingRevenue(false);
                toast({ title: "Error", description: result.error || "Failed to update revenue share.", variant: "destructive"});
                return;
            }
        }

        setIsSavingRevenue(false);
        toast({ title: "Success", description: "Revenue share has been updated."});
        setIsRevenueDialogOpen(false);
    };

    const handleTogglePosCardUnlocked = async (community: Community) => {
        const newUnlocked = !community.posCardUnlockedOverride;
        let updated = false;

        if (db) {
            try {
                await updateDoc(doc(db, 'communities', community.id), {
                    posCardUnlockedOverride: newUnlocked,
                    updatedAt: serverTimestamp()
                });
                updated = true;
                logClientAudit({
                    action: newUnlocked ? 'community_pos_card_unlocked' : 'community_pos_card_locked',
                    details: `${newUnlocked ? 'Enabled' : 'Disabled'} POS QR/Card sample access override for community "${community.name}".`,
                    targetId: community.id,
                    targetName: community.name,
                    metadata: { posCardUnlockedOverride: newUnlocked },
                });
                toast({
                    title: newUnlocked ? 'POS Sample Access Enabled' : 'POS Sample Access Disabled',
                    description: `QR / Card payments for "${community.name}" are now ${newUnlocked ? 'unlocked for pilot testing (bypassing 3-subscription requirement)' : 'locked until 3 active business subscriptions are reached'}.`
                });
            } catch (clientErr) {
                console.warn("Client direct update encountered error, falling back to server action:", clientErr);
            }
        }

        if (!updated) {
            const result = await toggleCommunityPosCardUnlockedAction({
                communityId: community.id,
                unlocked: newUnlocked,
                adminId: user?.uid,
                adminName: (userProfile as any)?.name || user?.displayName || 'Platform Administration'
            });
            if (result.success) {
                toast({
                    title: newUnlocked ? 'POS Sample Access Enabled' : 'POS Sample Access Disabled',
                    description: `QR / Card payments for "${community.name}" are now ${newUnlocked ? 'unlocked for pilot testing (bypassing 3-subscription requirement)' : 'locked until 3 active business subscriptions are reached'}.`
                });
            } else {
                toast({ title: 'Error', description: result.error || 'Failed to update POS override.', variant: 'destructive' });
            }
        }
    };

    const handleImpersonateLeader = async (community: Community) => {
        const canImpersonate =
            (userProfile as any)?.role === 'owner' ||
            userProfile?.permissions?.actionImpersonateLeader ||
            userProfile?.permissions?.actionImpersonateUser;

        if (!canImpersonate) {
            toast({ title: "Permission Denied", description: "You do not have rights to impersonate community leaders.", variant: "destructive" });
            return;
        }

        // Find the president of this community
        const leader = allUsers.find(u => {
            if (u.role === 'president' && u.homeCommunityId === community.id) return true;
            if (u.communityRoles?.[community.id]?.role === 'president') return true;
            return false;
        });

        if (!leader) {
            toast({ title: "No Leader Found", description: "This community currently has no designated president to impersonate.", variant: "destructive" });
            return;
        }

        let loggedViaClient = false;
        if (db && user) {
            try {
                await addDoc(collection(db, 'audit_log'), {
                    adminId: user.uid,
                    adminNameSnapshot: (userProfile as any)?.name || user.displayName || user.email || 'Admin',
                    action: 'user_impersonation_initiated',
                    details: `Admin initiated leader impersonation of ${leader.name} (${leader.id}) for ${community.name}`,
                    timestamp: serverTimestamp(),
                    targetUser: { id: leader.id, name: leader.name },
                });
                loggedViaClient = true;
            } catch (clientErr) {
                console.warn("Client audit log for impersonation failed, trying server action:", clientErr);
            }
        }

        if (!loggedViaClient) {
            const result = await runImpersonateUser({
                targetUserId: leader.id,
                adminId: userProfile?.id || user?.uid || 'system_admin'
            });
            if (!result.success) {
                toast({ title: "Override Failed", description: result.error, variant: "destructive" });
                return;
            }
        }

        toast({ title: "Leader Impersonation Active", description: `You are now browsing as ${leader.name} for ${community.name}. Redirecting...` });
        window.location.href = `https://www.my-community-hub.co.uk/?impersonate=${leader.id}&scope=${community.id}`;
    };

    // Calculate details for the Audit Snapshot
    const communityLeader = viewingCommunityDetails ? allUsers.find(u => {
        const r = String(u.role || '').toLowerCase();
        const cRole = String(u.communityRoles?.[viewingCommunityDetails.id]?.role || '').toLowerCase();
        if (['president', 'leader'].includes(cRole)) return true;
        if (
            ['president', 'leader'].includes(r) &&
            (u.homeCommunityId === viewingCommunityDetails.id ||
             (u as any).primaryHomeCommunityId === viewingCommunityDetails.id ||
             (u as any).communityId === viewingCommunityDetails.id)
        ) {
            return true;
        }
        return false;
    }) : null;

    const isLegalInvestigatorUser = React.useMemo(() => {
        const email = user?.email?.toLowerCase().trim();
        const role = (userProfile as any)?.role?.toLowerCase?.() || '';
        return (
            email === 'allan_jamieson@outlook.com' ||
            role === 'owner' ||
            role === 'investigator' ||
            (userProfile as any)?.permissions?.viewLegalInvestigations === true ||
            (userProfile as any)?.permissions?.actionLegalInvestigator === true
        );
    }, [user, userProfile]);

    // Leadership Dispute, Pause, Co-Governance & Handover Modal State
    const [isDisputeModalOpen, setIsDisputeModalOpen] = React.useState(false);
    const [disputeActionMode, setDisputeActionMode] = React.useState<
        'pause_investigate' | 'restore_active' | 'co_governance' | 'swap_leader' | 'revoke_to_personal'
    >('pause_investigate');
    const [disputeReplacementUid, setDisputeReplacementUid] = React.useState('');
    const [disputeUserSearch, setDisputeUserSearch] = React.useState('');
    const [disputeCaseNotes, setDisputeCaseNotes] = React.useState('');
    const [isExecutingDisputeAction, setIsExecutingDisputeAction] = React.useState(false);

    const handleExecuteLeadershipResolution = async () => {
        if (!db || !viewingCommunityDetails) return;
        if (!disputeCaseNotes.trim()) {
            toast({
                title: "Investigator Case Notes Required",
                description: "Enter a brief case reference or investigation summary for the permanent Forensic Audit Log.",
                variant: "destructive",
            });
            return;
        }
        if (
            (disputeActionMode === 'co_governance' || disputeActionMode === 'swap_leader') &&
            !disputeReplacementUid
        ) {
            toast({
                title: "Select Incoming User / Council Representative",
                description: "Choose the verified incoming user account from the member directory.",
                variant: "destructive",
            });
            return;
        }

        setIsExecutingDisputeAction(true);
        const commId = viewingCommunityDetails.id;
        const commName = viewingCommunityDetails.name;
        const commRef = doc(db, 'communities', commId);
        const incomingUser = allUsers.find((u) => u.id === disputeReplacementUid);

        try {
            const batch = writeBatch(db);
            const nowIso = new Date().toISOString();

            if (disputeActionMode === 'pause_investigate') {
                batch.update(commRef, {
                    status: 'under investigation',
                    investigationStartedAt: serverTimestamp(),
                    investigationNotes: disputeCaseNotes.trim(),
                    updatedAt: serverTimestamp(),
                });
                if (communityLeader) {
                    batch.update(doc(db, 'users', communityLeader.id), {
                        status: 'under investigation',
                        'permissions.hasBroadcastAccess': false,
                        updatedAt: serverTimestamp(),
                    });
                    batch.set(doc(collection(db, 'notifications')), {
                        recipientId: communityLeader.id,
                        type: 'Account Update',
                        subject: `⚠️ Leadership Review In Progress: ${commName}`,
                        from: 'Platform Investigations Team',
                        date: nowIso,
                        status: 'New',
                    });
                }
            } else if (disputeActionMode === 'restore_active') {
                batch.update(commRef, {
                    status: 'active',
                    updatedAt: serverTimestamp(),
                });
                if (communityLeader) {
                    batch.update(doc(db, 'users', communityLeader.id), {
                        status: 'active',
                        'permissions.hasBroadcastAccess': true,
                        'permissions.hasBackOfficeAccess': true,
                        updatedAt: serverTimestamp(),
                    });
                }
            } else if (disputeActionMode === 'co_governance' && incomingUser) {
                // Clause 4.2: Keep incumbent Leader & 70% revenue share, grant verified Council official Civic Co-Governance access
                batch.update(commRef, {
                    status: 'active',
                    coGovernanceCouncilUserId: incomingUser.id,
                    updatedAt: serverTimestamp(),
                });
                if (communityLeader) {
                    batch.update(doc(db, 'users', communityLeader.id), {
                        status: 'active',
                        'permissions.hasBroadcastAccess': true,
                        'permissions.hasBackOfficeAccess': true,
                        updatedAt: serverTimestamp(),
                    });
                }
                batch.update(doc(db, 'users', incomingUser.id), {
                    status: 'active',
                    memberOf: arrayUnion(commId),
                    [`communityRoles.${commId}`]: {
                        role: 'vice-president',
                        title: 'Community Council Representative',
                    },
                    'permissions.hasBroadcastAccess': true,
                    'permissions.hasBackOfficeAccess': true,
                    updatedAt: serverTimestamp(),
                });
                batch.set(doc(collection(db, 'notifications')), {
                    recipientId: incomingUser.id,
                    type: 'Account Update',
                    subject: `🤝 Civic Council Co-Governance Activated for ${commName}`,
                    from: 'Platform Administration',
                    date: nowIso,
                    status: 'New',
                });
            } else if (disputeActionMode === 'swap_leader' && incomingUser) {
                // Demote incumbent Leader cleanly to Personal Resident & appoint verified incoming Leader as President
                if (communityLeader && communityLeader.id !== incomingUser.id) {
                    batch.update(doc(db, 'users', communityLeader.id), {
                        role: 'personal',
                        title: 'Personal',
                        accountType: 'personal',
                        status: 'active',
                        [`communityRoles.${commId}`]: deleteField(),
                        'permissions.hasBackOfficeAccess': false,
                        'permissions.hasBroadcastAccess': false,
                        previousLeadershipEndedAt: serverTimestamp(),
                        previousLeadershipCommunityId: commId,
                        updatedAt: serverTimestamp(),
                    });
                    batch.set(doc(collection(db, 'notifications')), {
                        recipientId: communityLeader.id,
                        type: 'Account Update',
                        subject: `Leadership Transition Completed: ${commName}`,
                        from: 'Platform Administration',
                        date: nowIso,
                        status: 'New',
                    });
                }

                batch.update(doc(db, 'users', incomingUser.id), {
                    role: 'president',
                    title: 'President',
                    accountType: 'leader',
                    status: 'active',
                    communityId: commId,
                    homeCommunityId: commId,
                    primaryHomeCommunityId: commId,
                    memberOf: arrayUnion(commId),
                    [`communityRoles.${commId}`]: {
                        role: 'president',
                        title: 'President',
                    },
                    'permissions.hasBackOfficeAccess': true,
                    'permissions.hasBroadcastAccess': true,
                    updatedAt: serverTimestamp(),
                });

                batch.update(commRef, {
                    leaderCount: 1,
                    status: 'active',
                    updatedAt: serverTimestamp(),
                });

                batch.set(doc(collection(db, 'notifications')), {
                    recipientId: incomingUser.id,
                    type: 'Account Update',
                    subject: `👑 Appointed Community Leader for ${commName}`,
                    from: 'Platform Administration',
                    date: nowIso,
                    status: 'New',
                });
            } else if (disputeActionMode === 'revoke_to_personal' && communityLeader) {
                batch.update(doc(db, 'users', communityLeader.id), {
                    role: 'personal',
                    title: 'Personal',
                    accountType: 'personal',
                    status: 'active',
                    [`communityRoles.${commId}`]: deleteField(),
                    'permissions.hasBackOfficeAccess': false,
                    'permissions.hasBroadcastAccess': false,
                    previousLeadershipEndedAt: serverTimestamp(),
                    previousLeadershipCommunityId: commId,
                    updatedAt: serverTimestamp(),
                });
                batch.update(commRef, {
                    leaderCount: 0,
                    status: 'inactive',
                    updatedAt: serverTimestamp(),
                });
            }

            await batch.commit();

            await logClientAudit({
                action: `leadership_dispute_${disputeActionMode}`,
                details: `[${commName}] Executed "${disputeActionMode}" — Incumbent: ${
                    communityLeader ? `${communityLeader.name} (${communityLeader.email})` : 'None'
                }${
                    incomingUser ? ` | Incoming: ${incomingUser.name} (${incomingUser.email})` : ''
                } | Investigator Notes: ${disputeCaseNotes.trim()}`,
                targetId: commId,
                targetName: commName,
                metadata: {
                    mode: disputeActionMode,
                    incumbentLeaderId: communityLeader?.id || null,
                    incomingUserId: incomingUser?.id || null,
                    caseNotes: disputeCaseNotes.trim(),
                },
            });

            toast({
                title: "Leadership Resolution Executed & Audited",
                description: `Completed "${disputeActionMode.replace(/_/g, ' ')}" for ${commName}.`,
            });
            setIsDisputeModalOpen(false);
            setDisputeCaseNotes('');
            setDisputeReplacementUid('');
        } catch (err: any) {
            toast({
                title: "Action Failed",
                description: err?.message || "Could not complete leadership action.",
                variant: "destructive",
            });
        } finally {
            setIsExecutingDisputeAction(false);
        }
    };

    const membersWithOffenses = viewingCommunityDetails ? allUsers.filter(u => 
        u.homeCommunityId === viewingCommunityDetails.id && u.offenseCount && u.offenseCount > 0
    ) : [];

  return (
    <>
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-primary/5 to-teal-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm mb-6">
        <div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
                <Globe className="h-3.5 w-3.5" />
                Territories & Community Governance
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-headline flex items-center gap-2 text-foreground">
                <Globe className="h-7 w-7 text-emerald-600" />
                Community Hubs Directory
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
                Platform jurisdiction management, leader appointments, visibility controls, and revenue share.
            </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <CreateCommunityDialog />
          <Button asChild variant="outline" size="sm" className="font-bold border-emerald-500/30 hover:bg-emerald-500/10">
            <Link href="/admin/communities/map">
              <MapPin className="mr-2 h-4 w-4 text-emerald-600" />
              View Map
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
          <Card className="border-t-4 border-t-primary shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Hubs</p>
                      <div className="p-1 rounded bg-primary/10 text-primary">
                        <Globe className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black">{stats.total}</div>
              </CardContent>
          </Card>
          <Card className="border-t-4 border-t-emerald-500 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Active</p>
                      <div className="p-1 rounded bg-emerald-500/10 text-emerald-600">
                        <CheckCircle className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">{stats.active}</div>
              </CardContent>
          </Card>
          <Card className="border-t-4 border-t-amber-500 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Pending</p>
                      <div className="p-1 rounded bg-amber-500/10 text-amber-600">
                        <Clock className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">{stats.pending}</div>
              </CardContent>
          </Card>
          <Card className="border-t-4 border-t-slate-500 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Inactive</p>
                      <div className="p-1 rounded bg-slate-500/10 text-slate-600">
                        <XCircle className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-slate-600 dark:text-slate-400">{stats.inactive}</div>
              </CardContent>
          </Card>
          <Card className="border-t-4 border-t-rose-500 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Suspended</p>
                      <div className="p-1 rounded bg-rose-500/10 text-rose-600">
                        <ShieldAlert className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400">{stats.suspended}</div>
              </CardContent>
          </Card>
          <Card className="border-t-4 border-t-purple-500 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Private</p>
                      <div className="p-1 rounded bg-purple-500/10 text-purple-600">
                        <Lock className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400">{stats.private}</div>
              </CardContent>
          </Card>
          <Card className="border-t-4 border-t-blue-500 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3.5">
                  <div className="flex items-center justify-between space-y-0 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Public</p>
                      <div className="p-1 rounded bg-blue-500/10 text-blue-600">
                        <Globe className="h-3.5 w-3.5" />
                      </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">{stats.public}</div>
              </CardContent>
          </Card>
      </div>

      <Card className="border-t-4 border-t-emerald-500 shadow-sm">
        <CardHeader className="bg-gradient-to-r from-emerald-500/5 via-transparent to-transparent rounded-t-lg">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold">Community Directory</CardTitle>
              <CardDescription>
                Detailed list of all hubs with administrative controls. Member counts represent registered residents only.
              </CardDescription>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-4">
            <Input
              placeholder="Search hubs by name..."
              value={filters.name}
              onChange={(event) =>
                setFilters((f) => ({ ...f, name: event.target.value }))
              }
              className="max-w-sm"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Status <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {communityStatuses.map((status) => (
                  <DropdownMenuCheckboxItem
                    key={status}
                    checked={filters.status.includes(status)}
                    onCheckedChange={() => {
                      setFilters((f) => ({
                        ...f,
                        status: f.status.includes(status)
                          ? f.status.filter((s) => s !== status)
                          : [...f.status, status],
                      }));
                    }}
                  >
                    {status}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Type <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {communityTypes.map((type) => (
                  <DropdownMenuCheckboxItem
                    key={type}
                    checked={filters.type.includes(type)}
                    onCheckedChange={() => {
                      setFilters((f) => ({
                        ...f,
                        type: f.type.includes(type)
                          ? f.type.filter((s) => s !== type)
                          : [...f.type, type],
                      }));
                    }}
                    className="capitalize"
                  >
                    {type}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Visibility <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {communityVisibilities.map((visibility) => (
                  <DropdownMenuCheckboxItem
                    key={visibility}
                    checked={filters.visibility.includes(visibility)}
                    onCheckedChange={() => {
                      setFilters((f) => ({
                        ...f,
                        visibility: f.visibility.includes(visibility)
                          ? f.visibility.filter((s) => s !== visibility)
                          : [...f.visibility, visibility],
                      }));
                    }}
                    className="capitalize"
                  >
                    {visibility}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {Object.values(filters).some((v) =>
              Array.isArray(v) ? v.length > 0 : !!v
            ) && (
              <Button
                variant="ghost"
                onClick={() =>
                  setFilters({
                    name: "",
                    country: "",
                    state: "",
                    region: "",
                    status: [],
                    type: [],
                    visibility: [],
                  })
                }
              >
                Reset
                <FilterX className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("name")}
                    >
                      Community Name <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("type")}
                    >
                      Type <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("visibility")}
                    >
                      Visibility <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("users")}
                    >
                      Members <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-center">Leaders</TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("revenueShare")}
                    >
                      Revenue Share <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("status")}
                    >
                      Status <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("monthlyIncome")}
                    >
                      Monthly Income <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      <Loader2 className="animate-spin mx-auto" />
                    </TableCell>
                  </TableRow>
                ) : paginatedCommunities.length > 0 ? (
                  paginatedCommunities.map((community) => {
                    const isDisputed =
                      community.id === disputeId || community.id === withId;
                    const leaderCount = community.leaders ?? 0;
                    const canAppoint =
                      community.type === "topic" &&
                      community.visibility === "private" &&
                      leaderCount === 0;

                    return (
                        <ContextMenu key={community.id}>
                            <ContextMenuTrigger asChild>
                                <TableRow className={cn(isDisputed && "bg-destructive/10", "hover:bg-muted/50 cursor-context-menu")}>
                                    <TableCell>
                                      <div className="font-medium flex items-center gap-1.5 flex-wrap">
                                        <span>{community.name}</span>
                                        {community.posCardUnlockedOverride && (
                                          <Badge variant="outline" className="border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 text-[10px] font-semibold px-1.5 py-0">
                                            POS Pilot
                                          </Badge>
                                        )}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {community.type === "geographic"
                                          ? [
                                              community.region,
                                              community.state,
                                              community.country,
                                            ]
                                              .filter(Boolean)
                                              .join(", ")
                                          : community.category}
                                      </div>
                                    </TableCell>
                                    <TableCell className="capitalize">
                                      {community.type || "geographic"}
                                    </TableCell>
                                    <TableCell>
                                      <Badge
                                        variant={
                                          community.visibility === "public"
                                            ? "outline"
                                            : "secondary"
                                        }
                                        className="capitalize"
                                      >
                                        {community.visibility === "private" && (
                                          <Lock className="mr-1.5 h-3 w-3" />
                                        )}
                                        {community.visibility || "public"}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>{community.users}</TableCell>
                                    <TableCell className="text-center">
                                      {leaderCount}
                                    </TableCell>
                                    <TableCell className="text-center font-medium">
                                      {community.revenueShare ??
                                        (community.type === "topic" ? 0 : 70)}
                                      %
                                    </TableCell>
                                    <TableCell>
                                      <Badge className={{
                                            active: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
                                            suspended: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300",
                                            pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300",
                                            inactive: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
                                            "under construction": "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300",
                                            "under investigation": "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300",
                                          }[community.status]}>{community.status}</Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-bold">{new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(community.monthlyIncome || 0)}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Open menu</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                <DropdownMenuItem onSelect={() => {
                                                    setTimeout(() => {
                                                        setViewingCommunityDetails(community);
                                                    }, 0);
                                                }}>
                                                    <Eye className="mr-2 h-4 w-4" />
                                                    View Details
                                                </DropdownMenuItem>
                                                {userProfile?.permissions?.actionImpersonateLeader && (
                                                    <DropdownMenuItem onClick={() => handleImpersonateLeader(community)} className="text-primary font-bold">
                                                        <UserCheck className="mr-2 h-4 w-4" />
                                                        Impersonate Leader
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuItem onSelect={() => handleRenameClick(community)}>
                                                    <FileEdit className="mr-2 h-4 w-4" /> Rename
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onSelect={() => handleChangeTypeClick(community)}>
                                                    <Replace className="mr-2 h-4 w-4" /> Change Type
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onSelect={() => handleRevenueShareClick(community)}>
                                                    <Percent className="mr-2 h-4 w-4" /> Set Revenue Share
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onSelect={() => handleChangeVisibilityClick(community)}>
                                                    {community.visibility === 'public' ? <Lock className="mr-2 h-4 w-4" /> : <Globe className="mr-2 h-4 w-4" />}
                                                    Make {community.visibility === 'public' ? 'Private' : 'Public'}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleTogglePosCardUnlocked(community)}>
                                                    <CreditCard className="mr-2 h-4 w-4 text-blue-600 dark:text-blue-400" />
                                                    {community.posCardUnlockedOverride ? 'Disable POS Card Pilot Access' : 'Enable POS Card Pilot Access'}
                                                </DropdownMenuItem>
                                                
                                                <DropdownMenuSeparator />
                                                <DropdownMenuSub>
                                                    <DropdownMenuSubTrigger>
                                                        <ShieldCheck className="mr-2 h-4 w-4" />
                                                        <span>Change Status</span>
                                                    </DropdownMenuSubTrigger>
                                                    <DropdownMenuSubContent>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(community.id, 'active')}>
                                                            <CheckCircle className="mr-2 h-4 w-4 text-green-600" /> Active
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(community.id, 'pending')}>
                                                            <Clock className="mr-2 h-4 w-4 text-yellow-600" /> Pending
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(community.id, 'inactive')}>
                                                            <XCircle className="mr-2 h-4 w-4 text-slate-600" /> Inactive
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(community.id, 'suspended')} className="text-destructive">
                                                            <ShieldAlert className="mr-2 h-4 w-4" /> Suspended
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(community.id, 'under construction')}>
                                                            <Construction className="mr-2 h-4 w-4" /> Under Construction
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(community.id, 'under investigation')}>
                                                            <ShieldAlert className="mr-2 h-4 w-4" /> Under Investigation
                                                        </DropdownMenuItem>
                                                    </DropdownMenuSubContent>
                                                </DropdownMenuSub>

                                                <DropdownMenuSeparator />
                                                {canAppoint && (
                                                    <DropdownMenuItem onSelect={() => handleAppointClick(community)}>
                                                        <Crown className="mr-2 h-4 w-4" /> Appoint a Leader
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            </ContextMenuTrigger>
                            <ContextMenuContent>
                                <ContextMenuLabel>Actions for {community.name}</ContextMenuLabel>
                                <ContextMenuSeparator />
                                <ContextMenuItem onSelect={() => {
                                    setTimeout(() => {
                                        setViewingCommunityDetails(community);
                                    }, 0);
                                }}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Audit Snapshot
                                </ContextMenuItem>
                                {userProfile?.permissions?.actionImpersonateLeader && (
                                    <ContextMenuItem onClick={() => handleImpersonateLeader(community)} className="text-primary font-bold">
                                        <UserCheck className="mr-2 h-4 w-4" />
                                        Impersonate Leader
                                    </ContextMenuItem>
                                )}
                                <ContextMenuItem onSelect={() => handleRenameClick(community)}>
                                    <FileEdit className="mr-2 h-4 w-4" /> Rename
                                </ContextMenuItem>
                                <ContextMenuItem onSelect={() => handleChangeTypeClick(community)}>
                                    <Replace className="mr-2 h-4 w-4" /> Change Type
                                </ContextMenuItem>
                                 <ContextMenuItem onSelect={() => handleRevenueShareClick(community)}>
                                    <Percent className="mr-2 h-4 w-4" /> Set Revenue Share
                                 </ContextMenuItem>
                                <ContextMenuItem onSelect={() => handleChangeVisibilityClick(community)}>
                                    {community.visibility === 'public' ? <Lock className="mr-2 h-4 w-4" /> : <Globe className="mr-2 h-4 w-4" />}
                                    Make {community.visibility === 'public' ? 'Private' : 'Public'}
                                </ContextMenuItem>
                                <ContextMenuItem onClick={() => handleTogglePosCardUnlocked(community)}>
                                    <CreditCard className="mr-2 h-4 w-4 text-blue-600 dark:text-blue-400" />
                                    {community.posCardUnlockedOverride ? 'Disable POS Card Pilot Access' : 'Enable POS Card Pilot Access'}
                                </ContextMenuItem>
                                <ContextMenuSeparator />
                                <ContextMenuSub>
                                    <ContextMenuSubTrigger className="flex items-center px-2 py-1.5 text-sm">
                                        <ShieldCheck className="mr-2 h-4 w-4" />
                                        <span>Change Status</span>
                                    </ContextMenuSubTrigger>
                                    <ContextMenuSubContent>
                                        <ContextMenuItem onClick={() => handleUpdateStatus(community.id, 'active')}>
                                            <CheckCircle className="mr-2 h-4 w-4 text-green-600" /> Active
                                        </ContextMenuItem>
                                        <ContextMenuItem onClick={() => handleUpdateStatus(community.id, 'pending')}>
                                            <Clock className="mr-2 h-4 w-4 text-yellow-600" /> Pending
                                        </ContextMenuItem>
                                        <ContextMenuItem onClick={() => handleUpdateStatus(community.id, 'inactive')}>
                                            <XCircle className="mr-2 h-4 w-4 text-slate-600" /> Inactive
                                        </ContextMenuItem>
                                        <ContextMenuSeparator />
                                        <ContextMenuItem onClick={() => handleUpdateStatus(community.id, 'suspended')} className="text-destructive">
                                            <ShieldAlert className="mr-2 h-4 w-4" /> Suspended
                                        </ContextMenuItem>
                                        <ContextMenuItem onClick={() => handleUpdateStatus(community.id, 'under construction')}>
                                            <Construction className="mr-2 h-4 w-4" /> Under Construction
                                        </ContextMenuItem>
                                        <ContextMenuItem onClick={() => handleUpdateStatus(community.id, 'under investigation')}>
                                            <ShieldAlert className="mr-2 h-4 w-4" /> Under Investigation
                                        </ContextMenuItem>
                                    </ContextMenuSubContent>
                                </ContextMenuSub>
                                <ContextMenuSeparator />
                                {canAppoint && (
                                    <ContextMenuItem onSelect={() => handleAppointClick(community)}>
                                        <Crown className="mr-2 h-4 w-4" /> Appoint a Leader
                                    </ContextMenuItem>
                                )}
                            </ContextMenuContent>
                        </ContextMenu>
                        )
                    })
                    ) : (
                    <TableRow><TableCell colSpan={12} className="h-24 text-center">No results.</TableCell></TableRow>
                    )}
                </TableBody>
                </Table>
            </div>
            <PaginationControls pagination={pagination} setPagination={setPagination} pageCount={pageCount} totalRows={filteredAndSortedCommunities.length} />
            </CardContent>
            </Card>

            {/* AUDIT SNAPSHOT DIALOG */}
            <Dialog open={!!viewingCommunityDetails} onOpenChange={(open) => {
                if (!open) {
                    setViewingCommunityDetails(null);
                    setTimeout(() => {
                        document.body.style.pointerEvents = '';
                    }, 50);
                }
            }}>
                <DialogContent className="max-w-2xl max-h-[90vh]">
                    <DialogHeader className="border-b pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-primary/10 rounded-lg">
                                    <Globe className="h-6 w-6 text-primary" />
                                </div>
                                {viewingCommunityDetails && (
                                    <div>
                                        <DialogTitle className="text-2xl font-black font-headline uppercase tracking-tighter">Community Audit Snapshot</DialogTitle>
                                        <DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Administrative Record</DialogDescription>
                                    </div>
                                )}
                            </div>
                            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-2 text-xs font-bold uppercase tracking-tighter">
                                <Printer className="h-3.5 w-3.5" /> Print Report
                            </Button>
                        </div>
                    </DialogHeader>
                    
                    <ScrollArea className="flex-1 pr-4 mt-4">
                        {viewingCommunityDetails && (
                            <div className="space-y-8 py-2">
                                <div className="grid md:grid-cols-2 gap-8">
                                    <section className="space-y-3">
                                        <h3 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Jurisdiction</h3>
                                        <div className="space-y-1.5 p-3 rounded-lg bg-muted/30 border">
                                            <p className="text-xl font-bold leading-none mb-2">{viewingCommunityDetails.name}</p>
                                            <div className="text-xs font-medium space-y-1">
                                                <p className="text-muted-foreground uppercase text-[10px]">Location Path</p>
                                                <p>{viewingCommunityDetails.country} &rsaquo; {viewingCommunityDetails.state} &rsaquo; {viewingCommunityDetails.region}</p>
                                            </div>
                                        </div>
                                    </section>

                                    <section className="space-y-3">
                                        <h3 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-1.5"><ShieldCheck className="h-3 w-3" /> Status & Growth</h3>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="p-2 border rounded-md bg-muted/20">
                                                <p className="text-[9px] font-bold uppercase text-muted-foreground mb-1">Status</p>
                                                <Badge variant="outline" className="capitalize text-[10px] font-bold">{viewingCommunityDetails.status}</Badge>
                                            </div>
                                            <div className="p-2 border rounded-md bg-muted/20">
                                                <p className="text-[9px] font-bold uppercase text-muted-foreground mb-1">Created</p>
                                                <p className="text-xs font-bold">{viewingCommunityDetails.createdAt ? format(new Date(viewingCommunityDetails.createdAt), 'dd MMM yyyy') : 'Pending'}</p>
                                            </div>
                                            <div className="p-2 border rounded-md bg-muted/20">
                                                <p className="text-[9px] font-bold uppercase text-muted-foreground mb-1">Members</p>
                                                <p className="text-lg font-black leading-none">{viewingCommunityDetails.users}</p>
                                            </div>
                                            <div className="p-2 border rounded-md bg-muted/20">
                                                <p className="text-[9px] font-bold uppercase text-muted-foreground mb-1">Type</p>
                                                <p className="text-xs font-bold capitalize">{viewingCommunityDetails.type}</p>
                                            </div>
                                            <div className="p-2 border rounded-md bg-muted/20 col-span-2">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">POS Card / QR Pilot Override</p>
                                                        <p className="text-xs font-semibold text-foreground mt-0.5">
                                                            {viewingCommunityDetails.posCardUnlockedOverride ? 'Pilot Sample Access Enabled' : 'Standard 3-Sub Requirement'}
                                                        </p>
                                                    </div>
                                                    <Badge variant={viewingCommunityDetails.posCardUnlockedOverride ? "default" : "outline"} className={cn("text-[10px] font-bold", viewingCommunityDetails.posCardUnlockedOverride ? "bg-blue-600 text-white" : "")}>
                                                        {viewingCommunityDetails.posCardUnlockedOverride ? 'Pilot Active' : 'Normal Gating'}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                </div>

                                <Separator />

                                <section className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <h3 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-1.5"><Crown className="h-3 w-3" /> Leadership</h3>
                                        {communityLeader && <Badge className="bg-green-100 text-green-800 text-[10px] uppercase font-bold">President Active</Badge>}
                                    </div>
                                    <Card className="bg-muted/10 border-dashed">
                                        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <div className="flex items-center gap-4">
                                                <div className="h-12 w-12 rounded-full bg-primary/5 border-2 border-primary/20 flex items-center justify-center shrink-0">
                                                    <Crown className={cn("h-6 w-6", communityLeader ? "text-primary" : "text-muted-foreground/30")} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold">{communityLeader ? communityLeader.name : 'Leaderless Community'}</p>
                                                    <p className="text-xs text-muted-foreground">{communityLeader ? communityLeader.email : 'This community is currently managed by platform administrators.'}</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {(viewingCommunityDetails as any).activeLegalCaseId ? (
                                                    isLegalInvestigatorUser ? (
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                            className="font-bold text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
                                                        >
                                                            <a href={`/admin/investigations/${(viewingCommunityDetails as any).activeLegalCaseId}`}>
                                                                <ShieldAlert className="h-3.5 w-3.5" />
                                                                Open Legal Case {(viewingCommunityDetails as any).activeLegalCaseNumber || ''}
                                                            </a>
                                                        </Button>
                                                    ) : (
                                                        <Badge variant="outline" className="border-indigo-500/50 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold text-xs py-1 px-2.5">
                                                            🔒 Locked by Legal Dept ({(viewingCommunityDetails as any).activeLegalCaseNumber || 'Active Case'})
                                                        </Badge>
                                                    )
                                                ) : (
                                                    <>
                                                        {!communityLeader && (
                                                            <Button size="sm" variant="outline" onClick={() => handleAppointClick(viewingCommunityDetails)}>
                                                                Appoint Now
                                                            </Button>
                                                        )}
                                                        {isLegalInvestigatorUser && (
                                                            <Button
                                                                size="sm"
                                                                variant="secondary"
                                                                className="font-bold text-xs gap-1.5 border border-amber-500/40"
                                                                onClick={() => {
                                                                    setDisputeActionMode(
                                                                        viewingCommunityDetails.status === 'under investigation'
                                                                            ? 'restore_active'
                                                                            : communityLeader
                                                                            ? 'pause_investigate'
                                                                            : 'swap_leader'
                                                                    );
                                                                    setIsDisputeModalOpen(true);
                                                                }}
                                                            >
                                                                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                                                                Dispute, Pause &amp; Handover
                                                            </Button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                </section>

                                <section className="space-y-4">
                                    <h3 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-1.5"><TrendingUp className="h-3 w-3" /> Commercial Performance</h3>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="p-3 border rounded-lg bg-blue-50/50">
                                            <p className="text-[9px] font-bold uppercase text-blue-600 mb-1">Revenue Share</p>
                                            <p className="text-xl font-black">{viewingCommunityDetails.revenueShare || (viewingCommunityDetails.type === 'topic' ? 0 : 70)}%</p>
                                        </div>
                                        <div className="p-3 border rounded-lg bg-green-50/50">
                                            <p className="text-[9px] font-bold uppercase text-green-600 mb-1">Monthly Net Yield</p>
                                            <p className="text-xl font-black text-green-700">{new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(viewingCommunityDetails.monthlyIncome || 0)}</p>
                                        </div>
                                        <div className="p-3 border rounded-lg bg-slate-50">
                                            <p className="text-[9px] font-bold uppercase text-slate-600 mb-1">Businesses</p>
                                            <p className="text-xl font-black">{viewingCommunityDetails.businesses}</p>
                                        </div>
                                         <div className="p-3 border rounded-lg bg-slate-50">
                                            <p className="text-[9px] font-bold uppercase text-slate-600 mb-1">Local Growth</p>
                                            <p className="text-xs font-bold text-slate-500 italic">Tracking Active</p>
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground italic">* Monthly Net Yield is calculated after 2.5% Stripe fees. Includes Listing Share ({viewingCommunityDetails.revenueShare || 70}%) and Storefront Share (10%).</p>
                                </section>

                                <section className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <h3 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-1.5"><ShieldAlert className="h-3 w-3" /> Community Health & Safety</h3>
                                        <Badge variant={membersWithOffenses.length > 0 ? "destructive" : "outline"} className="text-[10px] font-bold uppercase">
                                            {membersWithOffenses.length} Active Violations
                                        </Badge>
                                    </div>
                                    {membersWithOffenses.length > 0 ? (
                                        <div className="space-y-2">
                                            {membersWithOffenses.map(member => (
                                                <div key={member.id} className="flex items-center justify-between p-2 rounded-md border bg-red-50/30 border-red-100">
                                                    <div className="flex items-center gap-3">
                                                        <ShieldAlert className="h-4 w-4 text-destructive" />
                                                        <div>
                                                            <p className="text-xs font-bold leading-none">{member.name}</p>
                                                            <p className="text-[10px] text-muted-foreground">{member.email}</p>
                                                        </div>
                                                    </div>
                                                    <Badge variant="destructive" className="h-5 text-[9px] uppercase font-black">{member.offenseCount} Offenses</Badge>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center border border-dashed rounded-lg bg-muted/20">
                                            <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2 opacity-30" />
                                            <p className="text-sm text-muted-foreground font-medium">No members currently on report in this community.</p>
                                        </div>
                                    )}
                                </section>
                            </div>
                        )}
                    </ScrollArea>

                    <DialogFooter className="border-t pt-4">
                        <DialogClose asChild>
                            <Button variant="outline" className="font-bold uppercase tracking-tighter text-xs">Close Audit</Button>
                        </DialogClose>
                        <Button asChild className="font-bold uppercase tracking-tighter text-xs">
                             <Link href={`/admin/manage-users?communityId=${viewingCommunityDetails?.id}`}>
                                <Users className="h-3 w-3 mr-2" /> Manage All Members
                             </Link>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isAppointDialogOpen} onOpenChange={setIsAppointDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Appoint Community Leader</DialogTitle>
                        <DialogDescription>
                            Appoint a leader for the private community: <span className="font-bold">{selectedCommunity?.name}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                         <div className="space-y-2">
                            <Label>Select a User</Label>
                            <Popover open={isUserSearchOpen} onOpenChange={setIsUserSearchOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={isUserSearchOpen}
                                        className="w-full justify-between"
                                    >
                                        {selectedUserForAppointment
                                            ? allUsers.find(user => user.id === selectedUserForAppointment)?.name
                                            : "Select a user..."}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                    <Command>
                                        <CommandInput 
                                            placeholder="Search by name or email..."
                                            value={userSearchQuery}
                                            onValueChange={setUserSearchQuery}
                                        />
                                        <CommandEmpty>No user found.</CommandEmpty>
                                        <ScrollArea className="max-h-60">
                                            <CommandGroup>
                                                {filteredUsers.map(user => (
                                                    <CommandItem
                                                        key={user.id}
                                                        value={user.id}
                                                        onSelect={(currentValue) => {
                                                            setSelectedUserForAppointment(currentValue === selectedUserForAppointment ? "" : currentValue)
                                                            setIsUserSearchOpen(false)
                                                            setUserSearchQuery("")
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                selectedUserForAppointment === user.id ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
                                                        {user.name} ({user.email})
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </ScrollArea>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAppointDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleConfirmAppointment} disabled={!selectedUserForAppointment || isAppointing}>
                            {isAppointing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Appointment & Send Invite
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* LEADERSHIP DISPUTE, PAUSE, CO-GOVERNANCE & HANDOVER CONSOLE */}
            <Dialog open={isDisputeModalOpen} onOpenChange={setIsDisputeModalOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 font-black text-lg">
                            <ShieldAlert className="h-5 w-5 text-amber-600" />
                            Leadership Dispute, Pause &amp; Handover Console
                        </DialogTitle>
                        <DialogDescription>
                            Execute an audited investigator action for <strong>{viewingCommunityDetails?.name}</strong> (Incumbent: <strong>{communityLeader ? `${communityLeader.name} (${communityLeader.email})` : 'None'}</strong>).
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                                1. Select Investigator Action
                            </Label>
                            <Select
                                value={disputeActionMode}
                                onValueChange={(v) => setDisputeActionMode(v as any)}
                            >
                                <SelectTrigger className="text-xs font-bold">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pause_investigate" className="text-xs">
                                        🟠 Pause &amp; Place Under Investigation (Freeze Leader Broadcasts)
                                    </SelectItem>
                                    <SelectItem value="co_governance" className="text-xs">
                                        🤝 Co-Governance (Keep Leader 70% Share + Grant Council Civic Access)
                                    </SelectItem>
                                    <SelectItem value="swap_leader" className="text-xs">
                                        🔄 Official Leader Swap (Demote Incumbent → Personal &amp; Appoint New Leader)
                                    </SelectItem>
                                    <SelectItem value="revoke_to_personal" className="text-xs">
                                        🔻 Revoke Leadership Only (Revert Incumbent → Personal, Hub Leaderless)
                                    </SelectItem>
                                    <SelectItem value="restore_active" className="text-xs">
                                        ✅ Clear Investigation &amp; Restore Active Leadership
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {(disputeActionMode === 'co_governance' || disputeActionMode === 'swap_leader') && (
                            <div className="space-y-1.5">
                                <Label className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                                    2. Select Verified Incoming {disputeActionMode === 'co_governance' ? 'Community Council Representative' : 'Community Leader'}
                                </Label>
                                <Input
                                    placeholder="Filter member directory by name or email..."
                                    value={disputeUserSearch}
                                    onChange={(e) => setDisputeUserSearch(e.target.value)}
                                    className="h-8 text-xs mb-1"
                                />
                                <Select value={disputeReplacementUid} onValueChange={setDisputeReplacementUid}>
                                    <SelectTrigger className="text-xs">
                                        <SelectValue placeholder="Choose verified account..." />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-60">
                                        {allUsers
                                            .filter((u) => {
                                                if (!disputeUserSearch.trim()) return true;
                                                const q = disputeUserSearch.toLowerCase();
                                                return (
                                                    u.name?.toLowerCase().includes(q) ||
                                                    u.email?.toLowerCase().includes(q)
                                                );
                                            })
                                            .slice(0, 60)
                                            .map((u) => (
                                                <SelectItem key={u.id} value={u.id} className="text-xs">
                                                    {u.name} ({u.email})
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                                {(disputeActionMode === 'co_governance' || disputeActionMode === 'swap_leader') ? '3.' : '2.'} Investigator Case Reference &amp; Audit Notes *
                            </Label>
                            <Textarea
                                value={disputeCaseNotes}
                                onChange={(e) => setDisputeCaseNotes(e.target.value)}
                                rows={3}
                                placeholder="e.g. Case #LD-2026-04: Verified Parish Council minutes dated 12 Dec; incumbent met 6-month shop threshold — applying Clause 4.2 Co-Governance..."
                                className="text-xs"
                            />
                        </div>
                    </div>

                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setIsDisputeModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleExecuteLeadershipResolution}
                            disabled={isExecutingDisputeAction || !disputeCaseNotes.trim()}
                            className="font-bold"
                        >
                            {isExecutingDisputeAction && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Execute &amp; Record in Audit Log
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
             <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Rename Community</DialogTitle>
                        <DialogDescription>
                            Enter a new name for the community: <span className="font-bold">{communityToRename?.name}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-2">
                        <Label htmlFor="new-community-name">New Community Name</Label>
                        <Input 
                            id="new-community-name" 
                            value={newCommunityName}
                            onChange={(e) => setNewCommunityName(e.target.value)}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsRenameDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleConfirmRename} disabled={!newCommunityName.trim() || isRenaming}>
                            {isRenaming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={isChangeTypeOpen} onOpenChange={setIsChangeTypeOpen}>
                 <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Change Community Type</DialogTitle>
                         <DialogDescription>
                           Select a new type for the community: <span className="font-bold">{communityToChangeType?.name}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-2">
                        <Label htmlFor="new-community-type">New Type</Label>
                        <Select value={newCommunityType} onValueChange={(val: Community['type']) => setNewCommunityType(val)}>
                            <SelectTrigger id="new-community-type">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="geographic">Geographic</SelectItem>
                                <SelectItem value="topic">Topic</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsChangeTypeOpen(false)}>Cancel</Button>
                        <Button onClick={handleConfirmChangeType} disabled={isChangingType}>
                            {isChangingType && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
             <Dialog open={isChangeVisibilityOpen} onOpenChange={setIsChangeVisibilityOpen}>
                 <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Change Community Visibility</DialogTitle>
                         <DialogDescription>
                           Are you sure you want to make the community <span className="font-bold">{communityToChangeVisibility?.name}</span> {communityToChangeVisibility?.visibility === 'public' ? 'Private' : 'Public'}?
                        </DialogDescription>
                    </DialogHeader>
                     <DialogFooter>
                        <Button variant="outline" onClick={() => setIsChangeVisibilityOpen(false)}>Cancel</Button>
                        <Button onClick={handleConfirmChangeVisibility} disabled={isChangingVisibility}>
                            {isChangingVisibility && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Change
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={isRevenueDialogOpen} onOpenChange={setIsRevenueDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Set Revenue Share for {communityForRevenue?.name}</DialogTitle>
                        <DialogDescription>
                           Set the percentage of business subscription revenue this community will receive.
                        </DialogDescription>
                    </DialogHeader>
                     <div className="py-4 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="revenue-share">Revenue Share (%)</Label>
                            <Input
                                id="revenue-share"
                                type="number"
                                value={revenueShare}
                                onChange={(e) => setRevenueShare(Math.max(0, Math.min(100, Number(e.target.value))))}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="revenue-reason">Reason for change</Label>
                            <Textarea 
                                id="revenue-reason"
                                placeholder="e.g., Standard 70% share for new geographic communities."
                                value={revenueShareReason}
                                onChange={(e) => setRevenueShareReason(e.target.value)}
                             />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsRevenueDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleConfirmRevenueShare} disabled={isSavingRevenue || !revenueShareReason}>
                             {isSavingRevenue && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                             <Save className="mr-2 h-4 w-4" /> Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
  );
}

export default function ManageCommunitiesPage() {
  return (
    <div className="space-y-8">
        <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
                <Globe className="h-8 w-8" />
                Manage Communities
            </h1>
            <p className="text-muted-foreground">
                View, approve, and manage all communities on the platform.
            </p>
        </div>
        <Tabs defaultValue="manage" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="manage">Manage Communities</TabsTrigger>
                <TabsTrigger value="bulk-upload">Bulk Upload & Maintenance</TabsTrigger>
            </TabsList>
            <TabsContent value="manage">
                 <React.Suspense fallback={<div className="flex justify-center items-center h-96"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
                    <ManageCommunitiesTable />
                </React.Suspense>
            </TabsContent>
            <TabsContent value="bulk-upload">
                <BulkUpload />
            </TabsContent>
        </Tabs>
    </div>
  );
}

function BulkUpload() {
    const [dataType, setDataType] = React.useState<"country" | "state" | "region" | "community">("country");
    const [locationInput, setLocationInput] = React.useState("");
    const [parentCountry, setParentCountry] = React.useState("");
    const [parentState, setParentState] = React.useState("");
    const [parentRegion, setParentRegion] = React.useState("");
    const [isUploading, setIsUploading] = React.useState(false);
    const [isMigrating, setIsMigrating] = React.useState(false);
    const [isSyncingStats, setIsSyncingStats] = React.useState(false);
    const { toast } = useToast();
    const db = useFirestore();

    const [countries, setCountries] = React.useState<{label: string, value: string}[]>([]);
    const [states, setCountriesStates] = React.useState<{label: string, value: string}[]>([]);
    const [regions, setCountriesRegions] = React.useState<{label: string, value: string}[]>([]);

    React.useEffect(() => {
        if (!db) return;
        const q = query(collection(db, "locations"), where("type", "==", "country"));
        const unsub = onSnapshot(q, (snapshot) => {
            const countryList = snapshot.docs.map(doc => ({ value: doc.id, label: doc.data().name }));
            countryList.sort((a, b) => a.label.localeCompare(b.label));
            setCountries(countryList);
        });
        return () => unsub();
    }, [db]);

    React.useEffect(() => {
        if (!db || !parentCountry) {
            setCountriesStates([]);
            setParentState("");
            return;
        };
        const q = query(collection(db, "locations"), where("type", "==", "state"), where("parent", "==", parentCountry));
        const unsub = onSnapshot(q, (snapshot) => {
            const stateList = snapshot.docs.map(doc => ({ value: doc.id, label: doc.data().name }));
            stateList.sort((a,b) => a.label.localeCompare(b.label));
            setCountriesStates(stateList);
        });
        return () => unsub();
    }, [db, parentCountry]);

     React.useEffect(() => {
        if (!db || !parentState) {
            setCountriesRegions([]);
            setParentRegion("");
            return;
        };
        const q = query(collection(db, "locations"), where("type", "==", "region"), where("parent", "==", parentState));
        const unsub = onSnapshot(q, (snapshot) => {
            const regionList = snapshot.docs.map(doc => ({ value: doc.id, label: doc.data().name }));
            regionList.sort((a,b) => a.label.localeCompare(b.label));
            setCountriesRegions(regionList);
        });
        return () => unsub();
    }, [db, parentState]);


    const handleUpload = async () => {
        if (!locationInput.trim()) {
            toast({ title: "No input", description: "Please enter a comma-separated list of locations.", variant: "destructive" });
            return;
        }
        if (!db) {
            toast({ title: "Error", description: "Database connection not available.", variant: "destructive" });
            return;
        }

        setIsUploading(true);
        try {
            const names = locationInput.split(',').map(name => name.trim()).filter(name => name.length > 0);
            const batch = writeBatch(db);

            if (dataType === 'community') {
                const countryName = countries.find(c => c.value === parentCountry)?.label;
                const stateName = states.find(s => s.value === parentState)?.label;
                const regionName = regions.find(r => r.value === parentRegion)?.label;

                if (!countryName || !stateName || !regionName) {
                    throw new Error("Parent country, state, and region must be selected for communities.");
                }

                names.forEach(name => {
                    const docRef = doc(collection(db, 'communities'));
                    batch.set(docRef, {
                        name,
                        country: countryName,
                        state: stateName,
                        region: regionName,
                        type: 'geographic',
                        visibility: 'public',
                        status: 'inactive', // DEFAULT TO INACTIVE
                        createdAt: serverTimestamp(),
                        leaderCount: 0,
                        memberCount: 0,
                        profileId: docRef.id
                    });
                });
            } else {
                 let parentId: string | undefined = undefined;
                if (dataType === 'state') {
                    if (!parentCountry) throw new Error('Parent Country Required');
                    parentId = parentCountry;
                }
                if (dataType === 'region') {
                    if (!parentState) throw new Error('Parent State Required');
                    parentId = parentState;
                }
                
                names.forEach(name => {
                    const docRef = doc(collection(db, 'locations'));
                    const locationData: { name: string; type: string; parent?: string } = { name, type: dataType };
                    if (parentId) {
                        locationData.parent = parentId;
                    }
                    batch.set(docRef, locationData);
                });
            }
            
            await batch.commit();

            toast({ title: "Upload Successful", description: `${names.length} locations were added.` });
            setLocationInput("");
        } catch (error: any) {
            toast({ title: "Upload Failed", description: error.message || 'An unknown error occurred.', variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };

    const handleMigration = async () => {
        if (!confirm("Are you sure you want to convert all 'pending' communities to 'inactive'? This will affect the public visibility of those hubs.")) return;
        
        setIsMigrating(true);
        try {
            if (db) {
                try {
                    const [snap1, snap2] = await Promise.all([
                        getDocs(query(collection(db, 'communities'), where('status', '==', 'pending'))),
                        getDocs(query(collection(db, 'communities'), where('status', '==', 'Pending'))),
                    ]);
                    const refsMap = new Map<string, any>();
                    snap1.docs.forEach((d) => refsMap.set(d.id, d.ref));
                    snap2.docs.forEach((d) => refsMap.set(d.id, d.ref));
                    const refs = Array.from(refsMap.values());

                    const CHUNK = 450;
                    for (let i = 0; i < refs.length; i += CHUNK) {
                        const batch = writeBatch(db);
                        refs.slice(i, i + CHUNK).forEach((ref) => {
                            batch.update(ref, { status: 'inactive', updatedAt: serverTimestamp() });
                        });
                        await batch.commit();
                    }

                    toast({ title: "Migration Successful", description: `Successfully converted ${refs.length} communities to Inactive.` });
                    return;
                } catch (clientErr) {
                    console.warn("Client migration failed, falling back to server action:", clientErr);
                }
            }

            const result = await runBulkUpdateCommunityStatus({ fromStatus: 'pending', toStatus: 'inactive' });
            if (result.success) {
                toast({ title: "Migration Successful", description: `Successfully converted ${result.count} communities to Inactive.` });
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
            toast({ title: "Migration Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsMigrating(false);
        }
    };

    const handleRecalculateStats = async () => {
        setIsSyncingStats(true);
        try {
            if (db) {
                try {
                    const [usersSnapshot, communitiesSnapshot] = await Promise.all([
                        getDocs(collection(db, 'users')),
                        getDocs(collection(db, 'communities')),
                    ]);

                    const memberCounts: Record<string, number> = {};
                    const leaderCounts: Record<string, number> = {};

                    usersSnapshot.docs.forEach((userDoc) => {
                        const data = userDoc.data();
                        const role = (data.role || '').toLowerCase();
                        const isGlobalLeader = ['president', 'leader'].includes(role);
                        const homeId = data.homeCommunityId || data.primaryHomeCommunityId;

                        if (homeId) {
                            memberCounts[homeId] = (memberCounts[homeId] || 0) + 1;
                            if (isGlobalLeader) {
                                leaderCounts[homeId] = (leaderCounts[homeId] || 0) + 1;
                            }
                        }

                        if (data.communityRoles && typeof data.communityRoles === 'object') {
                            Object.entries(data.communityRoles).forEach(([cid, roleData]: [string, any]) => {
                                if (!cid || cid === homeId) return;
                                const cRole = (roleData?.role || '').toLowerCase();
                                memberCounts[cid] = (memberCounts[cid] || 0) + 1;
                                if (['president', 'leader'].includes(cRole)) {
                                    leaderCounts[cid] = (leaderCounts[cid] || 0) + 1;
                                }
                            });
                        }
                    });

                    const CHUNK = 450;
                    const commDocs = communitiesSnapshot.docs;
                    for (let i = 0; i < commDocs.length; i += CHUNK) {
                        const batch = writeBatch(db);
                        commDocs.slice(i, i + CHUNK).forEach((cDoc) => {
                            const cid = cDoc.id;
                            const newMemberCount = memberCounts[cid] || 0;
                            const newLeaderCount = leaderCounts[cid] || 0;
                            const cData = cDoc.data();
                            const payload: Record<string, any> = {
                                memberCount: newMemberCount,
                                leaderCount: newLeaderCount,
                                lastStatsSync: serverTimestamp(),
                                updatedAt: serverTimestamp(),
                            };
                            if (newLeaderCount === 0 && cData.status === 'active') {
                                payload.status = 'inactive';
                            }
                            batch.update(cDoc.ref, payload);
                        });
                        await batch.commit();
                    }

                    toast({
                        title: "Statistics Synchronized",
                        description: `Recalculation complete. Synchronized stats for ${commDocs.length} community hubs.`,
                    });
                    return;
                } catch (clientErr) {
                    console.warn("Client stats sync failed, falling back to server action:", clientErr);
                }
            }

            const result = await recalculateCommunityCounts();
            if (result.success) {
                toast({ title: "Statistics Synchronized", description: result.message });
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
            toast({ title: "Sync Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsSyncingStats(false);
        }
    };

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Bulk Upload Locations</CardTitle>
                    <CardDescription>
                        Add multiple countries, states, regions or communities to the database by entering a comma-separated list.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label>1. Select Data Type</Label>
                        <Select onValueChange={(val) => setDataType(val as any)} defaultValue={dataType}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="country">Countries</SelectItem>
                                <SelectItem value="state">States / Constituents</SelectItem>
                                <SelectItem value="region">Regions / Counties</SelectItem>
                                <SelectItem value="community">Communities</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {(dataType === 'state' || dataType === 'region' || dataType === 'community') && (
                        <div className="space-y-2">
                            <Label>2. Select Parent Location(s)</Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="parent-country" className="text-xs text-muted-foreground">Parent Country</Label>
                                    <Select onValueChange={setParentCountry} value={parentCountry}>
                                        <SelectTrigger id="parent-country">
                                            <SelectValue placeholder="Select a Country" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {countries.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                {(dataType === 'region' || dataType === 'community') && (
                                    <div className="space-y-2">
                                        <Label htmlFor="parent-state" className="text-xs text-muted-foreground">Parent State</Label>
                                        <Select onValueChange={setParentState} value={parentState} disabled={!parentCountry || states.length === 0}>
                                            <SelectTrigger id="parent-state">
                                                <SelectValue placeholder="Select a State" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {states.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                                {dataType === 'community' && (
                                    <div className="space-y-2">
                                        <Label htmlFor="parent-region" className="text-xs text-muted-foreground">Parent Region</Label>
                                        <Select onValueChange={setParentRegion} value={parentRegion} disabled={!parentState || regions.length === 0}>
                                            <SelectTrigger id="parent-region">
                                                <SelectValue placeholder="Select a Region" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {regions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    
                    <div className="space-y-2">
                        <Label htmlFor="location-input">3. Enter {dataType.charAt(0).toUpperCase() + dataType.slice(1)} Names</Label>
                        <Textarea 
                            id="location-input"
                            placeholder={
                                dataType === 'country' ? "e.g., France, Germany, Spain" :
                                dataType === 'state' ? "e.g., California, Texas, Florida" :
                                dataType === 'region' ? "e.g., Los Angeles County, Cook County" :
                                "e.g., Sunnyvale, Riverdale, Maple Creek"
                            }
                            value={locationInput}
                            onChange={e => setLocationInput(e.target.value)}
                            className="min-h-[120px]"
                        />
                        <p className="text-xs text-muted-foreground">Separate each name with a comma. <strong>New hubs will be set to 'Inactive' by default.</strong></p>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleUpload} disabled={!locationInput.trim() || isUploading}>
                        {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                        Upload List
                    </Button>
                </CardFooter>
            </Card>

            <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="h-5 w-5 text-amber-600" />
                        <CardTitle className="text-amber-800 dark:text-amber-400">Database Maintenance</CardTitle>
                    </div>
                    <CardDescription className="text-amber-700/80 dark:text-amber-500/80">
                        Perform large-scale status migrations or statistics recalculations.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Alert variant="default" className="bg-white border-amber-200">
                        <Info className="h-4 w-4 text-amber-600" />
                        <AlertTitle className="text-amber-800">Hub Statistics Re-sync</AlertTitle>
                        <AlertDescription className="text-amber-700 text-xs">
                            Forces a platform-wide audit of all user records to update community member and leader counts. Run this if counts on the dashboard appear incorrect.
                        </AlertDescription>
                    </Alert>
                </CardContent>
                <CardFooter className="flex flex-wrap gap-4">
                    <Button 
                        variant="outline" 
                        className="border-amber-300 text-amber-800 hover:bg-amber-100" 
                        onClick={handleRecalculateStats}
                        disabled={isSyncingStats}
                    >
                        {isSyncingStats ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCw className="mr-2 h-4 w-4" />}
                        Recalculate Member/Leader Counts
                    </Button>
                    <Button 
                        variant="outline" 
                        className="border-amber-300 text-amber-800 hover:bg-amber-100" 
                        onClick={handleMigration}
                        disabled={isMigrating}
                    >
                        {isMigrating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCw className="mr-2 h-4 w-4" />}
                        Run Status Migration (Pending to Inactive)
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
