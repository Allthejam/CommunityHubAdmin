"use client";

import * as React from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    CardFooter,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { 
    Calendar, 
    Clock, 
    Send, 
    Siren, 
    Loader2, 
    Upload, 
    Camera, 
    Bell, 
    X, 
    Users, 
    Globe, 
    Mail, 
    Info, 
    Target, 
    Building,
    CheckCircle2,
    ShieldCheck,
    AlertTriangle,
    AlertCircle,
    UserCircle,
    Shield,
    LogIn,
    Sparkles
} from "lucide-react";
import { Input } from "./ui/input";
import { Switch } from "./ui/switch";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { RichTextEditor } from "./rich-text-editor";
import Image from 'next/image';
import { useToast } from "@/hooks/use-toast";
import { useUser, useFirestore } from "@/firebase";
import { createPlatformAnnouncementAction, getTargetAudienceCountAction } from "@/lib/actions/announcementActions";
import {
    dispatchClientAnnouncementDelivery,
    formatScheduleWindowLabel,
} from "@/lib/client-announcement-dispatcher";
import { MultiSelect } from "./ui/multi-select";
import { CommunitySelector, type CommunitySelection } from "./community-selector";
import { Badge } from "./ui/badge";
import { useDoc, useMemoFirebase } from "@/firebase";
import { 
    collection, 
    doc, 
    getDoc, 
    getDocs, 
    getCountFromServer, 
    query, 
    where, 
    addDoc, 
    setDoc,
    serverTimestamp, 
    Timestamp, 
    writeBatch 
} from 'firebase/firestore';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useDebouncedCallback } from 'use-debounce';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";


type BroadcastTier = 'standard' | 'urgent' | 'emergency';

const userRoles = [
  { value: "leader", label: "Community Leaders" },
  { value: "business", label: "Business Owners" },
  { value: "personal", label: "Personal Accounts" },
  { value: "reporter", label: "Reporters" },
  { value: "courier", label: "Local Couriers" },
];

const MASTER_OWNER_EMAIL = 'allan_jamieson@outlook.com';

function toLocalDateTimeInputValue(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function BroadcastComposer() {
    const { user, isUserLoading: authLoading } = useUser();
    const db = useFirestore();

    const userProfileRef = useMemoFirebase(() => {
        if (!user || !db) return null;
        return doc(db, 'users', user.uid);
    }, [user, db]);

    const { data: userProfile } = useDoc(userProfileRef);

    const { toast } = useToast();
    
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [selectedTier, setSelectedTier] = React.useState<BroadcastTier>('standard');
    
    // Form State
    const [subject, setSubject] = React.useState("");
    const [message, setMessage] = React.useState("");
    const [activateImmediately, setActivateImmediately] = React.useState(true);
    const [startDateTimeStr, setStartDateTimeStr] = React.useState<string>("");
    const [endDateTimeStr, setEndDateTimeStr] = React.useState<string>("");
    const [image, setImage] = React.useState<string | null>(null);
    const [isCameraOpen, setIsCameraOpen] = React.useState(false);
    const [hasCameraPermission, setHasCameraPermission] = React.useState<boolean | null>(null);
    const [showOnLoginPage, setShowOnLoginPage] = React.useState(false);
    const [sendAsEmail, setSendAsEmail] = React.useState(false);
    const [senderIdentity, setSenderIdentity] = React.useState<string>("");
    
    const [audienceType, setAudienceType] = React.useState('all');
    const [selectedRoles, setSelectedRoles] = React.useState<string[]>([]);
    const [selectedLocation, setSelectedLocation] = React.useState<CommunitySelection>({
        id: "broadcast-target", 
        country: null, state: null, region: null, community: null,
        countries: [], states: [], regions: [], communities: []
    });

    const [targetedUserCount, setTargetedUserCount] = React.useState<number | null>(null);
    const [targetedCommunityCount, setTargetedCommunityCount] = React.useState<number | null>(null);
    const [isCalculatingCount, setIsCalculatingCount] = React.useState(false);
    
    const [resolvedNames, setResolvedNames] = React.useState<string[]>([]);

    const videoRef = React.useRef<HTMLVideoElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // Dynamic Permission Logic
    const normalizedEmail = user?.email?.toLowerCase().trim();
    const isMaster = normalizedEmail === MASTER_OWNER_EMAIL;
    const userRole = (userProfile?.role || "").toLowerCase();
    
    // Explicit Authority Check
    const isFullAdmin = isMaster || userRole === 'admin' || userRole === 'owner' || userRole === 'administrator';
    
    const canSendStandard = isFullAdmin || userProfile?.permissions?.canSendStandard === true;
    const canSendEmergency = isFullAdmin || userProfile?.permissions?.canSendEmergency === true;
    
    React.useEffect(() => {
        if (!canSendEmergency && selectedTier === 'emergency') {
            setSelectedTier('standard');
        }
    }, [canSendEmergency, selectedTier]);

    React.useEffect(() => {
        if (isCameraOpen) {
            const getCameraPermission = async () => {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    setHasCameraPermission(true);
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                } catch (error) {
                    console.error('Error accessing camera:', error);
                    setHasCameraPermission(false);
                    setIsCameraOpen(false);
                    toast({ 
                        variant: "destructive", 
                        title: "Camera Access Denied", 
                        description: "Please enable camera permissions in your browser settings to use this feature." 
                    });
                }
            };
            getCameraPermission();
        } else if (videoRef.current?.srcObject) {
            (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
    }, [isCameraOpen, toast]);

    const debouncedFetchCount = useDebouncedCallback(async (type: string, roles: string[], location: CommunitySelection) => {
        setIsCalculatingCount(true);
        try {
            let userCount = 0;
            let communityCount = 0;

            // Direct client Firestore audience calculation (100% resilient on live without service account)
            if (db) {
                try {
                    const usersRef = collection(db, 'users');
                    if (type === 'all') {
                        const countSnap = await getCountFromServer(usersRef);
                        userCount = countSnap.data().count;

                        const commsRef = collection(db, 'communities');
                        const commsCountSnap = await getCountFromServer(query(commsRef, where('status', '==', 'active')));
                        communityCount = commsCountSnap.data().count;
                    } else if (type === 'roles' && roles.length > 0) {
                        const q = query(usersRef, where('role', 'in', roles));
                        const countSnap = await getCountFromServer(q);
                        userCount = countSnap.data().count;
                    } else if (type === 'location') {
                        const { countries = [], states = [], regions = [], communities = [] } = location;
                        const uniqueUserIds = new Set<string>();
                        const uniqueCommunityIds = new Set<string>(communities);

                        if (communities.length > 0) {
                            for (let i = 0; i < communities.length; i += 10) {
                                const chunk = communities.slice(i, i + 10);
                                const snap = await getDocs(query(usersRef, where('homeCommunityId', 'in', chunk)));
                                snap.docs.forEach(d => uniqueUserIds.add(d.id));
                            }
                        } else if (regions.length > 0) {
                            for (let i = 0; i < regions.length; i += 10) {
                                const chunk = regions.slice(i, i + 10);
                                const snap = await getDocs(query(usersRef, where('regionId', 'in', chunk)));
                                snap.docs.forEach(d => uniqueUserIds.add(d.id));
                            }
                        } else if (states.length > 0) {
                            for (let i = 0; i < states.length; i += 10) {
                                const chunk = states.slice(i, i + 10);
                                const snap = await getDocs(query(usersRef, where('stateId', 'in', chunk)));
                                snap.docs.forEach(d => uniqueUserIds.add(d.id));
                            }
                        } else if (countries.length > 0) {
                            for (let i = 0; i < countries.length; i += 10) {
                                const chunk = countries.slice(i, i + 10);
                                const snap = await getDocs(query(usersRef, where('countryId', 'in', chunk)));
                                snap.docs.forEach(d => uniqueUserIds.add(d.id));
                            }
                        }
                        userCount = uniqueUserIds.size;
                        communityCount = uniqueCommunityIds.size;
                    }
                } catch (clientCountErr) {
                    console.warn("Client count failed, falling back to server action:", clientCountErr);
                }
            }

            // Fallback to server action if client count is 0 and db was not initialized
            if (userCount === 0 && !db) {
                const result = await getTargetAudienceCountAction({
                    audienceType: type,
                    selectedRoles: roles,
                    selectedLocation: location
                });
                userCount = result.userCount;
                communityCount = result.communityCount;
            }

            setTargetedUserCount(userCount);
            setTargetedCommunityCount(communityCount);
            
            if (type === 'location' && db) {
                const names: string[] = [];
                if (location.countries?.length) {
                    for (const id of location.countries) {
                        const snap = await getDoc(doc(db, 'locations', id));
                        if (snap.exists()) names.push(snap.data().name);
                    }
                }
                if (location.states?.length) {
                    for (const id of location.states) {
                        const snap = await getDoc(doc(db, 'locations', id));
                        if (snap.exists()) names.push(snap.data().name);
                    }
                }
                if (location.regions?.length) {
                    for (const id of location.regions) {
                        const snap = await getDoc(doc(db, 'locations', id));
                        if (snap.exists()) names.push(snap.data().name);
                    }
                }
                if (location.communities?.length) {
                    for (const id of location.communities) {
                        const snap = await getDoc(doc(db, 'communities', id));
                        if (snap.exists()) names.push(snap.data().name);
                    }
                }
                setResolvedNames(names);
            } else {
                setResolvedNames([]);
            }
        } catch (error) {
            console.error("Count tally error:", error);
        } finally {
            setIsCalculatingCount(false);
        }
    }, 500);

    React.useEffect(() => {
        debouncedFetchCount(audienceType, selectedRoles, selectedLocation);
    }, [audienceType, selectedRoles, selectedLocation, debouncedFetchCount]);

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d')?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            setImage(canvas.toDataURL('image/jpeg', 0.9));
            setIsCameraOpen(false);
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setImage(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const resetForm = () => {
        setSubject("");
        setMessage("");
        setActivateImmediately(true);
        setStartDateTimeStr("");
        setEndDateTimeStr("");
        setImage(null);
        setShowOnLoginPage(false);
        setSendAsEmail(false);
        setSenderIdentity("");
        setAudienceType('all');
        setSelectedRoles([]);
        setSelectedLocation({
            id: "broadcast-target", 
            country: null, state: null, region: null, community: null,
            countries: [], states: [], regions: [], communities: []
        });
    };
    
    const getPrunedAudience = () => {
        if (audienceType === 'all') return { type: 'all' };
        if (audienceType === 'roles') return { type: 'roles', roles: selectedRoles };
        
        return {
            type: 'location',
            countries: selectedLocation.communities?.length ? [] : (selectedLocation.regions?.length ? [] : (selectedLocation.states?.length ? [] : selectedLocation.countries || [])),
            states: selectedLocation.communities?.length ? [] : (selectedLocation.regions?.length ? [] : selectedLocation.states || []),
            regions: selectedLocation.communities?.length ? [] : selectedLocation.regions || [],
            communities: selectedLocation.communities || []
        };
    };
    
    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "Authentication required.", variant: "destructive" });
            return;
        }
        if (!subject.trim() || !message.trim()) {
            toast({ title: "Error", description: "Subject and message are required.", variant: "destructive" });
            return;
        }
        if (!senderIdentity) {
            toast({ title: "Selection Required", description: "Please select a Sender Identity before deploying.", variant: "destructive" });
            return;
        }

        const isImmediate = activateImmediately || selectedTier === 'emergency';
        const parsedStart = !isImmediate && startDateTimeStr ? new Date(startDateTimeStr) : null;
        const parsedEnd = endDateTimeStr ? new Date(endDateTimeStr) : null;

        if (!isImmediate) {
            if (!parsedStart || Number.isNaN(parsedStart.getTime())) {
                toast({
                    title: "Release Date & Time Required",
                    description: "Please choose the exact date and time you want this scheduled announcement to go live.",
                    variant: "destructive",
                });
                return;
            }
            if (parsedStart.getTime() <= Date.now() - 60_000) {
                toast({
                    title: "Release Time Is in the Past",
                    description: "Choose a future release date & time, or switch to Broadcast Immediately.",
                    variant: "destructive",
                });
                return;
            }
        }

        if (parsedEnd && !Number.isNaN(parsedEnd.getTime())) {
            const refStartMs = parsedStart ? parsedStart.getTime() : Date.now();
            if (parsedEnd.getTime() <= refStartMs) {
                toast({
                    title: "Invalid Auto-Archive Time",
                    description: "The optional End / Auto-Archive date & time must be after the Release time.",
                    variant: "destructive",
                });
                return;
            }
        }

        setIsSubmitting(true);
        
        try {
            const finalAudience = getPrunedAudience();
            const scheduleLabel = isImmediate
                ? formatScheduleWindowLabel(new Date(), parsedEnd)
                : formatScheduleWindowLabel(parsedStart, parsedEnd);
            
            if (db) {
                // Direct Client Firestore saving (100% resilient on Firebase App Hosting)
                const targetNames = resolvedNames.length > 0 ? resolvedNames : (audienceType === 'all' ? ['All Platform Users'] : (audienceType === 'roles' ? selectedRoles : ['Geographical Route Resolution Active']));
                const isEmergency = selectedTier === 'emergency';
                const isUrgent = selectedTier === 'urgent';
                const announcementType = isEmergency ? 'Emergency' : 'Standard';
                const announcementSeverity = isUrgent ? 'urgent' : 'normal';
                
                const announcementData: any = {
                    subject,
                    message,
                    image: image || null,
                    type: announcementType,
                    severity: announcementSeverity,
                    status: isImmediate ? "Live" : "Scheduled",
                    audience: finalAudience,
                    showOnLoginPage,
                    sendEmail: sendAsEmail,
                    notificationsDispatched: false,
                    scheduledDates: scheduleLabel,
                    startDate: !isImmediate && parsedStart ? Timestamp.fromDate(parsedStart) : Timestamp.now(),
                    endDate: parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? Timestamp.fromDate(parsedEnd) : null,
                    scope: 'platform',
                    sentBy: senderIdentity,
                    ownerId: user.uid,
                    userId: user.uid,
                    targetNames,
                    createdAt: serverTimestamp(),
                    history: [{ status: isImmediate ? "Live" : "Scheduled", actorId: user.uid, timestamp: new Date() }]
                };

                const newRef = await addDoc(collection(db, 'announcements'), announcementData);

                // Log audit trail directly via authenticated client Firestore
                try {
                    await addDoc(collection(db, 'audit_log'), {
                        adminId: user.uid,
                        adminName: senderIdentity,
                        action: isEmergency ? 'emergency_broadcast_dispatched' : (isImmediate ? 'platform_announcement_created' : 'platform_announcement_scheduled'),
                        category: 'Broadcasts & Dispatches',
                        details: `${isImmediate ? 'Dispatched' : 'Scheduled'} ${announcementType} platform broadcast: "${subject}" (Schedule: ${scheduleLabel}, Audience: ${finalAudience.type || 'all'}, Email BCC: ${sendAsEmail ? 'Yes' : 'No'})`,
                        timestamp: serverTimestamp(),
                        targetObject: {
                            id: newRef.id,
                            name: subject,
                            type: 'Platform Announcement',
                        },
                        metadata: {
                            type: announcementType,
                            severity: announcementSeverity,
                            status: isImmediate ? 'Live' : 'Scheduled',
                            scheduledDates: scheduleLabel,
                            showOnLoginPage,
                            sendEmail: sendAsEmail,
                            targetNames,
                        },
                    });
                } catch (auditErr) {
                    console.warn("Audit log write notice:", auditErr);
                }

                if (isImmediate) {
                    const delivery = await dispatchClientAnnouncementDelivery({
                        db,
                        announcementId: newRef.id,
                        actorId: user.uid,
                    });

                    if (delivery.emailError) {
                        toast({
                            title: "Broadcast Live — Email Warning",
                            description: `Announcement is live, but email dispatch reported: ${delivery.emailError}`,
                            variant: "destructive",
                        });
                    } else if (sendAsEmail) {
                        toast({
                            title: "Broadcast & Private BCC Emails Dispatched",
                            description: `Announcement is live and sent privately via BCC to ${delivery.bccSentCount} recipient(s).`,
                        });
                    } else {
                        toast({
                            title: "Broadcast Live!",
                            description: `Announcement is live across ${delivery.recipientCount} targeted account(s).`,
                        });
                    }
                } else {
                    toast({
                        title: "Announcement Scheduled!",
                        description: `"${subject}" is queued in Platform Announcement History and will automatically go live${sendAsEmail ? ' + send private BCC emails' : ''} on ${scheduleLabel.replace(/^Releases\s+/i, '')}.`,
                    });
                }
                resetForm();
            } else {
                // Server action fallback
                const result = await createPlatformAnnouncementAction({
                    userId: user.uid,
                    subject,
                    message,
                    image,
                    type: selectedTier === 'emergency' ? 'Emergency' : 'Standard',
                    severity: selectedTier === 'urgent' ? 'urgent' : 'normal',
                    status: isImmediate ? "Live" : "Scheduled",
                    audience: finalAudience as any,
                    showOnLoginPage,
                    sendEmail: sendAsEmail,
                    scheduledDates: scheduleLabel,
                    startDate: !isImmediate ? parsedStart : null,
                    endDate: parsedEnd,
                    scope: 'platform',
                    sentBy: senderIdentity,
                });

                if (result.success) {
                    toast({ title: isImmediate ? "Broadcast Dispatched" : "Broadcast Scheduled", description: scheduleLabel });
                    resetForm();
                } else {
                    throw new Error(result.error);
                }
            }
        } catch (error: any) {
            console.error("Announcement dispatch error:", error);
            toast({ title: "Error", description: error.message || "Failed to dispatch announcement.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRemoveTarget = (name: string) => {
        const newLocation = { ...selectedLocation };
        const updateArray = async (collectionName: string, arrayKey: 'countries' | 'states' | 'regions' | 'communities') => {
            const ids = newLocation[arrayKey] || [];
            for (const id of ids) {
                const collection = db ? (arrayKey === 'communities' ? 'communities' : 'locations') : '';
                const snap = await getDoc(doc(db!, collection, id));
                if (snap.exists() && snap.data().name === name) {
                    newLocation[arrayKey] = ids.filter(i => i !== id);
                    setSelectedLocation(newLocation);
                    return true;
                }
            }
            return false;
        };
        if (db) {
            updateArray('locations', 'countries').then(found => {
                if (!found) updateArray('locations', 'states').then(found => {
                    if (!found) updateArray('locations', 'regions').then(found => {
                        if (!found) updateArray('communities', 'communities');
                    });
                });
            });
        }
    };

    if (authLoading) return <Card className="p-12 flex justify-center"><Loader2 className="animate-spin"/></Card>;
    
    return (
        <Card className={cn(
            "transition-all duration-500 shadow-lg",
            selectedTier === 'emergency' && "border-destructive bg-destructive/5 ring-2 ring-destructive/20",
            selectedTier === 'urgent' && "border-amber-500 bg-amber-50 dark:bg-amber-900/30 ring-2 ring-amber-500/20",
        )}>
            <CardHeader>
                <CardTitle className="font-black uppercase tracking-tight text-xl">Platform Broadcast Console</CardTitle>
                 <div className="grid md:grid-cols-3 gap-4 pt-4">
                    <div
                        className={cn(
                            "p-5 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between",
                            selectedTier === 'standard' ? "border-primary bg-primary/5 shadow-inner" : "border-border hover:border-primary/50",
                            !canSendStandard && "opacity-20 cursor-not-allowed grayscale"
                        )}
                        onClick={() => canSendStandard && setSelectedTier('standard')}
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className={cn("p-2 rounded-full", selectedTier === 'standard' ? "bg-primary text-white" : "bg-muted")}>
                                <Bell className="h-5 w-5" />
                            </div>
                            <h3 className="font-bold">Standard</h3>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-tight">General updates, news, and community engagement posts.</p>
                    </div>

                    <div
                        className={cn(
                            "p-5 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between",
                            selectedTier === 'urgent' ? "border-amber-500 bg-amber-500/10 shadow-inner" : "border-border hover:border-amber-500/50",
                            !canSendStandard && "opacity-20 cursor-not-allowed grayscale"
                        )}
                        onClick={() => canSendStandard && setSelectedTier('urgent')}
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className={cn("p-2 rounded-full", selectedTier === 'urgent' ? "bg-amber-500 text-white" : "bg-muted")}>
                                <AlertCircle className="h-5 w-5" />
                            </div>
                            <h3 className="font-bold">Urgent</h3>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-tight">High-priority notices. Bold highlighting. Immediate activation.</p>
                    </div>

                    <div
                        className={cn(
                            "p-5 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between",
                            selectedTier === 'emergency' ? "border-destructive bg-destructive/10 shadow-inner" : "border-border hover:border-destructive/50",
                            !canSendEmergency && "opacity-20 cursor-not-allowed grayscale"
                        )}
                        onClick={() => canSendEmergency && setSelectedTier('emergency')}
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className={cn("p-2 rounded-full", selectedTier === 'emergency' ? "bg-destructive text-white animate-pulse" : "bg-muted")}>
                                <Siren className="h-5 w-5" />
                            </div>
                            <h3 className="font-bold">Emergency</h3>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-tight">Public safety alerts. System override. Non-dismissible.</p>
                    </div>
                </div>
            </CardHeader>
             <CardContent className="space-y-6">
                
                <div className="space-y-2">
                    <Label htmlFor="subject" className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Subject</Label>
                    <Input id="subject" className="font-bold h-11" placeholder="Broadcast Title..." value={subject} onChange={e => setSubject(e.target.value)} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="message" className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Message Body</Label>
                    <RichTextEditor value={message} onChange={setMessage} placeholder="Compose your announcement..." />
                </div>

                <div className="space-y-2">
                    <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Media Attachment</Label>
                    {image ? (
                        <div className="relative w-48 h-32">
                            <Image src={image} alt="Preview" fill className="rounded-md object-cover border" />
                            <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-7 w-7 rounded-full shadow-md" onClick={() => setImage(null)}><X className="h-4 w-4" /></Button>
                        </div>
                    ) : (
                        <div className="flex gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-3.5 w-3.5" /> Upload</Button>
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                            <Button type="button" variant="outline" size="sm" onClick={() => setIsCameraOpen(true)}><Camera className="mr-2 h-3.5 w-3.5" /> Camera</Button>
                        </div>
                    )}
                </div>

                <div className={cn("space-y-2", !isCameraOpen && "hidden")}>
                    <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
                    <div className="flex gap-2">
                        <Button type="button" onClick={handleCapture} disabled={hasCameraPermission !== true}><Camera className="mr-2" /> Capture</Button>
                        <Button type="button" variant="outline" onClick={() => setIsCameraOpen(false)}>Cancel</Button>
                    </div>
                </div>
                <canvas ref={canvasRef} className="hidden" />

                <div className="space-y-4 pt-4 border-t">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Audience Segmentation</Label>
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="h-7 gap-2 bg-background border-primary/20 text-primary font-bold">
                                {isCalculatingCount ? <Loader2 className="h-3 w-3 animate-spin" /> : <Users className="h-3 w-3" />}
                                Target Audience: {targetedUserCount ?? '...'}
                            </Badge>
                            <Badge variant="outline" className="h-7 gap-2 bg-background border-primary/20 text-primary font-bold">
                                {isCalculatingCount ? <Loader2 className="h-3 w-3 animate-spin" /> : <Target className="h-3 w-3" />}
                                Target Hubs: {targetedCommunityCount ?? '...'}
                            </Badge>
                        </div>
                    </div>

                    {audienceType === 'location' && (
                        <Alert className="bg-amber-50 border-amber-200 animate-in fade-in slide-in-from-top-2">
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                            <AlertTitle className="text-amber-800 text-xs font-bold uppercase">Critical Targeting Workflow</AlertTitle>
                            <AlertDescription className="text-amber-700 text-xs leading-relaxed">
                                Start by selecting broad <strong>Countries</strong>, then drill down to specific <strong>Regions</strong> or <strong>Hubs</strong>. Parent categories are automatically pruned if a sub-target is selected.
                            </AlertDescription>
                        </Alert>
                    )}

                    <RadioGroup defaultValue="all" value={audienceType} onValueChange={setAudienceType} className="flex flex-wrap gap-4">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="all" id="audience-all" />
                            <Label htmlFor="audience-all" className="font-medium text-sm">Full Platform</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="roles" id="audience-roles" />
                            <Label htmlFor="audience-roles" className="font-medium text-sm">By Role</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="location" id="audience-location" />
                            <Label htmlFor="audience-location" className="font-medium text-sm">By Geography</Label>
                        </div>
                    </RadioGroup>
                    
                    {audienceType === 'roles' && (
                        <MultiSelect options={userRoles} selected={selectedRoles} onChange={setSelectedRoles} className="max-w-md animate-in slide-in-from-left-2" />
                    )}
                    {audienceType === 'location' && (
                        <div className="space-y-4 animate-in slide-in-from-left-2">
                            <CommunitySelector selection={selectedLocation} onSelectionChange={setSelectedLocation} multi={true} allowCreation={false} />
                            
                            <div className="p-4 rounded-lg border bg-primary/5 border-primary/20 flex flex-col gap-3">
                                <div className="flex items-center justify-between border-b border-primary/10 pb-2">
                                    <div className="flex items-center gap-2">
                                        <Target className="h-4 w-4 text-primary" />
                                        <h4 className="text-xs font-black uppercase text-primary tracking-widest">Target Resolution</h4>
                                    </div>
                                    <Badge className="text-[9px] uppercase bg-primary text-white">{resolvedNames.length} Nodes</Badge>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {resolvedNames.length > 0 ? (
                                        resolvedNames.map((name, i) => (
                                            <Badge key={i} variant="secondary" className="flex items-center gap-1.5 h-7 px-2 bg-white dark:bg-slate-950 border shadow-sm">
                                                <span className="text-[10px] uppercase font-bold">{name}</span>
                                                <button onClick={() => handleRemoveTarget(name)} className="rounded-full hover:bg-black/10 dark:hover:bg-white/10 p-0.5" title="Remove from targets"><X className="h-3 w-3" /></button>
                                            </Badge>
                                        ))
                                    ) : (
                                        <p className="text-[10px] text-muted-foreground italic">Add Countries, Regions or Communities to begin resolution...</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-3">
                    <div className={cn(
                        "flex items-center justify-between p-4 rounded-lg border transition-all",
                        sendAsEmail ? "bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30" : "bg-secondary/20 border-border"
                    )}>
                        <div className="space-y-0.5">
                            <Label htmlFor="email-dist" className="text-base flex items-center gap-2 font-bold">
                                <Mail className={cn("h-5 w-5", sendAsEmail ? "text-amber-600 dark:text-amber-400" : "text-primary")} />
                                Dispatch to Email
                            </Label>
                            <p className="text-xs text-muted-foreground">Simultaneously send as an email alert to targeted users.</p>
                        </div>
                        <Switch id="email-dist" checked={sendAsEmail} onCheckedChange={setSendAsEmail} />
                    </div>

                    {sendAsEmail && (
                        <Alert variant="destructive" className="bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-500/50 text-rose-900 dark:text-rose-200 animate-in fade-in slide-in-from-top-2">
                            <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                                <AlertTitle className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-300 flex items-center gap-2">
                                    <span>⚠️ Financial Cost & Brevo Quota Warning — Use with Extreme Caution</span>
                                </AlertTitle>
                                <AlertDescription className="text-xs leading-relaxed text-rose-800 dark:text-rose-300 space-y-2">
                                    <p>
                                        Dispatches to email utilize the <strong>Brevo (Sendinblue) API</strong>, which is a <strong>paid, metered third-party service with per-email billing costs</strong>.
                                    </p>
                                    <div className="p-2.5 rounded bg-rose-100/70 dark:bg-rose-900/40 border border-rose-300 dark:border-rose-800 text-[11px] font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div>
                                            Target Recipient Load: <strong className="text-rose-900 dark:text-rose-100">{targetedUserCount ?? 'Calculating...'} user mailbox(es)</strong>
                                            {audienceType === 'all' && (
                                                <span className="block sm:inline sm:ml-1 text-rose-600 dark:text-rose-400 font-black uppercase">(Worldwide Full Platform Broadcast)</span>
                                            )}
                                        </div>
                                        <Badge className="bg-rose-600 text-white font-black text-[10px] uppercase tracking-wider shrink-0">
                                            Metered Service
                                        </Badge>
                                    </div>
                                    <p className="text-[11px] italic">
                                        Please ensure this email blast is strictly necessary before deploying. Consider narrowing down the audience by <strong>Geography (Hub / Region)</strong> or <strong>Account Role</strong> rather than selecting &quot;Full Platform&quot; to conserve Brevo email quotas.
                                    </p>
                                </AlertDescription>
                            </div>
                        </Alert>
                    )}
                </div>

                <div className="space-y-4 pt-4 border-t">
                    <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Scheduling &amp; Placement</Label>
                    <div className="flex flex-col gap-4">
                        {selectedTier !== 'emergency' ? (
                            <div className="p-4 rounded-xl border-2 border-primary/20 bg-primary/5 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                            <Clock className="h-4 w-4 text-primary" />
                                            <Label htmlFor="activation-mode" className="text-sm font-black cursor-pointer">
                                                {activateImmediately
                                                    ? "⚡ Broadcast Immediately Upon Submit"
                                                    : "🗓️ Schedule Release for Specific Date & Time"}
                                            </Label>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {activateImmediately
                                                ? "Switch off to queue this broadcast in Platform Announcement History for automatic timed release (e.g. Midnight New Year's)."
                                                : "Automatically switches from Scheduled → Live and dispatches notifications & queued BCC emails at your chosen UK time."}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="text-xs font-bold text-muted-foreground">Immediate</span>
                                        <Switch
                                            id="activation-mode"
                                            checked={!activateImmediately}
                                            onCheckedChange={(scheduleOn) => {
                                                setActivateImmediately(!scheduleOn);
                                                if (scheduleOn && !startDateTimeStr) {
                                                    const oneHour = new Date(Date.now() + 60 * 60 * 1000);
                                                    setStartDateTimeStr(toLocalDateTimeInputValue(oneHour));
                                                }
                                            }}
                                        />
                                        <span className={cn("text-xs font-black", !activateImmediately ? "text-primary" : "text-muted-foreground")}>
                                            Scheduled
                                        </span>
                                    </div>
                                </div>

                                {!activateImmediately && (
                                    <div className="space-y-4 pt-3 border-t border-primary/15 animate-in fade-in slide-in-from-top-2">
                                        {/* Quick Time Presets */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Quick Presets:
                                            </span>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-7 text-xs font-bold bg-background"
                                                onClick={() => {
                                                    const nextJan1 = new Date(new Date().getFullYear() + 1, 0, 1, 0, 0, 0);
                                                    const jan3End = new Date(new Date().getFullYear() + 1, 0, 3, 23, 59, 0);
                                                    setStartDateTimeStr(toLocalDateTimeInputValue(nextJan1));
                                                    setEndDateTimeStr(toLocalDateTimeInputValue(jan3End));
                                                }}
                                            >
                                                🎆 New Year&apos;s Midnight (1 Jan 00:00)
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-7 text-xs font-bold bg-background"
                                                onClick={() => {
                                                    const tmrw = new Date();
                                                    tmrw.setDate(tmrw.getDate() + 1);
                                                    tmrw.setHours(8, 0, 0, 0);
                                                    setStartDateTimeStr(toLocalDateTimeInputValue(tmrw));
                                                }}
                                            >
                                                🌅 Tomorrow 08:00 AM
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-7 text-xs font-bold bg-background"
                                                onClick={() => {
                                                    setStartDateTimeStr(toLocalDateTimeInputValue(new Date(Date.now() + 60 * 60 * 1000)));
                                                }}
                                            >
                                                ⏱️ +1 Hour
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-7 text-xs font-bold bg-background"
                                                onClick={() => {
                                                    setStartDateTimeStr(toLocalDateTimeInputValue(new Date(Date.now() + 2 * 60 * 1000)));
                                                }}
                                            >
                                                🧪 Test in 2 Mins
                                            </Button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="release-datetime" className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                                                    <Calendar className="h-3.5 w-3.5" />
                                                    Release Date &amp; Exact Time *
                                                </Label>
                                                <Input
                                                    id="release-datetime"
                                                    type="datetime-local"
                                                    value={startDateTimeStr}
                                                    onChange={(e) => setStartDateTimeStr(e.target.value)}
                                                    className="bg-background font-mono text-xs h-10"
                                                />
                                                <p className="text-[11px] text-muted-foreground">
                                                    Goes Live + dispatches notifications{sendAsEmail ? ' & BCC emails' : ''} at this time.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between">
                                                    <Label htmlFor="expiry-datetime" className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                                        <Clock className="h-3.5 w-3.5" />
                                                        Auto-Archive Date &amp; Time (Optional)
                                                    </Label>
                                                    {endDateTimeStr && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setEndDateTimeStr("")}
                                                            className="text-[10px] font-bold text-rose-600 hover:underline"
                                                        >
                                                            Clear
                                                        </button>
                                                    )}
                                                </div>
                                                <Input
                                                    id="expiry-datetime"
                                                    type="datetime-local"
                                                    value={endDateTimeStr}
                                                    onChange={(e) => setEndDateTimeStr(e.target.value)}
                                                    className="bg-background font-mono text-xs h-10"
                                                />
                                                <p className="text-[11px] text-muted-foreground">
                                                    Leave blank to keep active for 14 days (or archive manually).
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-xs font-bold text-destructive">
                                Emergency broadcasts always deploy immediately without scheduling delay.
                            </p>
                        )}

                        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors">
                            <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                    <LogIn className="h-4 w-4 text-primary" />
                                    <Label htmlFor="login-page-switch" className="text-sm font-semibold cursor-pointer">
                                        Display on Public Login Page
                                    </Label>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Pins this announcement as an official bulletin banner on the platform sign-in screen.
                                </p>
                            </div>
                            <Switch 
                                id="login-page-switch" 
                                checked={showOnLoginPage} 
                                onCheckedChange={setShowOnLoginPage} 
                            />
                        </div>
                    </div>
                </div>

                <Separator />

                <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-primary" />
                        <Label className="font-black uppercase text-[10px] tracking-widest text-primary">Official Sender Identity *</Label>
                    </div>
                    <Select value={senderIdentity} onValueChange={setSenderIdentity}>
                        <SelectTrigger className="h-12 border-2">
                            <SelectValue placeholder="Select official authority name..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Platform Admin">
                                <div className="flex items-center gap-2">
                                    <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span>Platform Admin</span>
                                </div>
                            </SelectItem>
                            <SelectItem value={userProfile?.name || 'My Name'}>
                                <div className="flex items-center gap-2">
                                    <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span>Personal Name: {userProfile?.name}</span>
                                </div>
                            </SelectItem>
                            <SelectItem value="Platform Announcement">
                                <div className="flex items-center gap-2">
                                    <Bell className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span>Platform Announcement</span>
                                </div>
                            </SelectItem>
                        </SelectContent>
                    </Select>
                    <p className="text-[9px] text-muted-foreground uppercase italic font-bold">This name will be displayed as the primary source of the broadcast.</p>
                </div>
            </CardContent>
            <CardFooter className="bg-muted/30 border-t p-6">
                 <Button 
                    className="w-full h-12 text-md font-black uppercase tracking-tighter shadow-md"
                    variant={selectedTier === 'emergency' ? 'destructive' : (selectedTier === 'urgent' ? 'default' : 'default')} 
                    style={selectedTier === 'urgent' ? {backgroundColor: '#f59e0b', color: 'white'} : {}}
                    onClick={handleSubmit}
                    disabled={isSubmitting || !senderIdentity}
                >
                    {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                    {isSubmitting
                        ? "PROCESSING DISPATCH..."
                        : !activateImmediately && selectedTier !== 'emergency'
                        ? `Schedule ${selectedTier.toUpperCase()} Broadcast${
                              startDateTimeStr
                                  ? ` (${formatScheduleWindowLabel(new Date(startDateTimeStr), null).replace(/^Releases\s+/i, '')})`
                                  : ''
                          }`
                        : `Deploy ${selectedTier.toUpperCase()} Broadcast Now`}
                </Button>
            </CardFooter>
        </Card>
    );
}
