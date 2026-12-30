'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  List,
  Loader2,
  Plus,
  Trash2,
  Save,
  Tags,
  Code,
  PlusCircle,
  FolderPlus,
  Search,
  X,
  RefreshCw,
  Pencil,
  Check,
} from 'lucide-react';
import {
  collection,
  addDoc,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import {
  getDropdownOptions,
  updateDropdownOptions,
  type DropdownOption,
} from '@/lib/actions/dropdownActions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Label } from '@/components/ui/label';

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const KNOWN_CATEGORY_LABELS: Record<string, string> = {
  eventCategories: 'Event Categories',
  whatsonCategories: "What's On Categories",
  charityCategories: 'Charity Categories',
  newsCategories: 'News Categories',
  Petitions_Categories: 'Petitions Categories',
  businessCategories: 'Business Categories',
  productCategories: 'Product Categories',
  pCategories: 'Marketplace / Product Sub-Categories',
  jobCategories: 'Job Categories',
  ReportComLeader: 'Report to Community Leader Reasons',
  ReportPlatAdmin: 'Report to Platform Admin Reasons',
  Users_Roles: 'Platform Account & User Roles',
  CommunityMembersRoles: 'Community Committee & Member Roles',
  'Community Members': 'Community Member Classifications',
  agerange: 'Age Range Brackets',
  reportCategories: 'Report Categories',
};

const COMMUNITY_CIVIC_KEYS = new Set([
  'eventCategories',
  'whatsonCategories',
  'newsCategories',
  'charityCategories',
  'Petitions_Categories',
]);

const BUSINESS_SHOPPING_KEYS = new Set([
  'businessCategories',
  'productCategories',
  'pCategories',
  'jobCategories',
]);

const ROLES_MODERATION_KEYS = new Set([
  'ReportComLeader',
  'ReportPlatAdmin',
  'Users_Roles',
  'CommunityMembersRoles',
  'Community Members',
  'agerange',
]);

function humanizeFieldKey(key: string): string {
  if (KNOWN_CATEGORY_LABELS[key]) return KNOWN_CATEGORY_LABELS[key];
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeOptionArray(rawArr: any[]): DropdownOption[] {
  return rawArr
    .map((item) => {
      if (typeof item === 'string') {
        const clean = item.trim();
        return clean ? { id: slugify(clean) || clean, name: clean } : null;
      }
      if (item && typeof item === 'object') {
        const name = String(item.name ?? item.label ?? item.id ?? '').trim();
        const id = String(item.id ?? slugify(name)).trim() || slugify(name);
        return name ? { id, name } : null;
      }
      return null;
    })
    .filter((x): x is DropdownOption => Boolean(x));
}

const CategoryManager = ({
  title,
  categoryKey,
  options,
  setCategories,
  onDeleteGroup,
}: {
  title: string;
  categoryKey: string;
  options: DropdownOption[];
  setCategories: React.Dispatch<
    React.SetStateAction<Record<string, DropdownOption[]>>
  >;
  onDeleteGroup: (key: string) => void;
}) => {
  const [inputValue, setInputValue] = React.useState('');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingName, setEditingName] = React.useState('');

  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    if (
      options.some(
        (c) => c.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return;
    }
    const baseId = slugify(trimmed) || `opt-${Date.now()}`;
    const uniqueId = options.some((c) => c.id === baseId)
      ? `${baseId}-${Date.now().toString(36).slice(-3)}`
      : baseId;

    const newOption: DropdownOption = {
      id: uniqueId,
      name: trimmed,
    };
    setCategories((prev) => ({
      ...prev,
      [categoryKey]: [...(prev[categoryKey] || []), newOption],
    }));
    setInputValue('');
  };

  const handleRemove = (idToRemove: string) => {
    setCategories((prev) => ({
      ...prev,
      [categoryKey]: (prev[categoryKey] || []).filter(
        (c) => c.id !== idToRemove
      ),
    }));
  };

  const handleCommitRename = (targetId: string) => {
    const trimmed = editingName.trim();
    setEditingId(null);
    if (!trimmed) return;
    setCategories((prev) => ({
      ...prev,
      [categoryKey]: (prev[categoryKey] || []).map((c) =>
        c.id === targetId ? { ...c, name: trimmed } : c
      ),
    }));
  };

  return (
    <Card className="h-full flex flex-col group/card relative border shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <div className="space-y-1 min-w-0">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Tags className="h-4 w-4 text-primary shrink-0" />
              <span className="truncate">{title}</span>
            </CardTitle>
            <CardDescription className="text-xs">
              {options.length} configured option{options.length === 1 ? '' : 's'}
            </CardDescription>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge
              variant="outline"
              className="font-mono text-[10px] gap-1 bg-muted/40"
            >
              <Code className="h-3 w-3" />
              {categoryKey}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={() => onDeleteGroup(categoryKey)}
              title="Delete this entire dropdown list"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 flex-grow">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Add new option..."
            className="h-9 text-xs"
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <Button
            type="button"
            onClick={handleAdd}
            size="icon"
            className="h-9 w-9 shrink-0"
            title="Add option"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-1.5 p-2.5 border rounded-lg bg-muted/30 max-h-[290px] overflow-y-auto">
          {options.length > 0 ? (
            options.map((cat) => {
              const isEditing = editingId === cat.id;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-background border group"
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <Input
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitRename(cat.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="h-7 text-xs"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-emerald-600"
                        onClick={() => handleCommitRename(cat.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs sm:text-sm font-semibold truncate">
                          {cat.name}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground truncate">
                          ID: {cat.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditingName(cat.name);
                          }}
                          title="Rename option"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemove(cat.id)}
                          title="Remove option"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          ) : (
            <p className="text-xs text-muted-foreground italic p-3 text-center">
              No options defined yet — type above and press + to add.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default function DropdownManagementPage() {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const [categories, setCategories] = React.useState<
    Record<string, DropdownOption[]>
  >({});
  const [categoryLabels, setCategoryLabels] = React.useState<
    Record<string, string>
  >({ ...KNOWN_CATEGORY_LABELS });
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [searchFilter, setSearchFilter] = React.useState('');

  // New Group Dialog State
  const [isNewGroupOpen, setIsNewGroupOpen] = React.useState(false);
  const [newGroupLabel, setNewGroupLabel] = React.useState('');
  const [newGroupKey, setNewGroupKey] = React.useState('');

  const loadLiveDropdowns = React.useCallback(async () => {
    setLoading(true);
    try {
      let loadedMap: Record<string, DropdownOption[]> | null = null;

      // Primary: Direct authenticated client Firestore read (avoids App Hosting IAM `7 PERMISSION_DENIED`)
      if (db) {
        try {
          const snap = await getDoc(doc(db, 'platform_settings', 'dropdowns'));
          if (snap.exists()) {
            const rawData = snap.data() || {};
            const parsed: Record<string, DropdownOption[]> = {};
            for (const [key, val] of Object.entries(rawData)) {
              if (key === 'updatedAt' || key === 'updatedBy') continue;
              if (Array.isArray(val)) {
                parsed[key] = normalizeOptionArray(val);
              }
            }
            loadedMap = parsed;
          }
        } catch (clientErr) {
          console.warn(
            '[Dropdowns] Client Firestore read notice, trying server fallback:',
            clientErr
          );
        }
      }

      // Fallback to server action only if client Firestore was unavailable
      if (!loadedMap) {
        const serverOptions = await getDropdownOptions();
        if (serverOptions && Object.keys(serverOptions).length > 0) {
          loadedMap = serverOptions;
        }
      }

      const finalCategories = loadedMap || {};
      setCategories(finalCategories);

      setCategoryLabels((prev) => {
        const next = { ...KNOWN_CATEGORY_LABELS, ...prev };
        Object.keys(finalCategories).forEach((k) => {
          if (!next[k]) {
            next[k] = humanizeFieldKey(k);
          }
        });
        return next;
      });
    } catch (err: any) {
      toast({
        title: 'Could Not Load Dropdowns',
        description: err?.message || 'Failed reading platform_settings/dropdowns.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [db, toast]);

  React.useEffect(() => {
    loadLiveDropdowns();
  }, [loadLiveDropdowns]);

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      if (db) {
        // Full document write (without merge: true) so deleted list keys are cleanly removed too
        await setDoc(doc(db, 'platform_settings', 'dropdowns'), {
          ...categories,
          updatedAt: serverTimestamp(),
          updatedBy: user?.uid || 'platform_admin',
        });

        await addDoc(collection(db, 'audit_log'), {
          adminId: user?.uid || 'platform_admin',
          adminName: user?.displayName || user?.email || 'Platform Admin',
          action: 'platform_dropdowns_updated',
          category: 'Platform Settings',
          details: `Published ${Object.keys(categories).length} master dropdown lists to platform_settings/dropdowns.`,
          timestamp: serverTimestamp(),
        }).catch(() => {});

        toast({
          title: 'Configuration Published!',
          description: `Saved ${Object.keys(categories).length} live dropdown lists to platform_settings/dropdowns.`,
        });
      } else {
        const result = await updateDropdownOptions(categories);
        if (!result.success) throw new Error(result.error);
        toast({
          title: 'Configuration Saved',
          description: 'All global dropdown options have been updated.',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Save Failed',
        description: err?.message || 'Could not update platform_settings/dropdowns.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddGroup = () => {
    if (!newGroupLabel.trim() || !newGroupKey.trim()) return;
    const key = newGroupKey.trim();
    if (categories[key]) {
      toast({
        title: 'Key already exists',
        description: 'This field key is already in use.',
        variant: 'destructive',
      });
      return;
    }

    setCategories((prev) => ({ ...prev, [key]: [] }));
    setCategoryLabels((prev) => ({ ...prev, [key]: newGroupLabel.trim() }));
    setIsNewGroupOpen(false);
    setNewGroupLabel('');
    setNewGroupKey('');
    toast({
      title: 'New List Created',
      description: `Add options to "${newGroupLabel.trim()}" and click Publish Changes to save.`,
    });
  };

  const handleDeleteGroup = (key: string) => {
    if (
      !window.confirm(
        `Are you sure you want to delete the entire "${
          categoryLabels[key] || key
        }" (${key}) list? Click "Publish Changes" afterwards to commit.`
      )
    ) {
      return;
    }
    setCategories((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    toast({
      title: 'List Removed Locally',
      description: 'Click "Publish Changes" to update platform_settings/dropdowns.',
    });
  };

  const allKeys = React.useMemo(() => {
    const keys = Object.keys(categories);
    if (!searchFilter.trim()) return keys;
    const q = searchFilter.toLowerCase().trim();
    return keys.filter((k) => {
      const label = (categoryLabels[k] || humanizeFieldKey(k)).toLowerCase();
      if (k.toLowerCase().includes(q) || label.includes(q)) return true;
      return (categories[k] || []).some(
        (opt) =>
          opt.name.toLowerCase().includes(q) || opt.id.toLowerCase().includes(q)
      );
    });
  }, [categories, categoryLabels, searchFilter]);

  const communityKeys = allKeys.filter((k) => COMMUNITY_CIVIC_KEYS.has(k));
  const businessKeys = allKeys.filter((k) => BUSINESS_SHOPPING_KEYS.has(k));
  const rolesModerationKeys = allKeys.filter((k) => ROLES_MODERATION_KEYS.has(k));
  const customKeys = allKeys.filter(
    (k) =>
      !COMMUNITY_CIVIC_KEYS.has(k) &&
      !BUSINESS_SHOPPING_KEYS.has(k) &&
      !ROLES_MODERATION_KEYS.has(k)
  );

  const totalOptionsCount = React.useMemo(
    () =>
      Object.values(categories).reduce(
        (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
        0
      ),
    [categories]
  );

  const renderGridForKeys = (keys: string[], emptyMsg: string) => {
    if (keys.length === 0) {
      return (
        <Card className="border-dashed py-12 text-center bg-muted/20">
          <CardContent className="space-y-2">
            <PlusCircle className="h-8 w-8 text-muted-foreground mx-auto opacity-30" />
            <p className="text-sm text-muted-foreground">{emptyMsg}</p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid md:grid-cols-2 gap-6">
        {keys.map((key) => (
          <CategoryManager
            key={key}
            title={categoryLabels[key] || humanizeFieldKey(key)}
            categoryKey={key}
            options={categories[key] || []}
            setCategories={setCategories}
            onDeleteGroup={handleDeleteGroup}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
            <List className="h-8 w-8 text-primary" />
            Global Dropdown Management
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Live master lists synced directly with{' '}
            <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">
              platform_settings/dropdowns
            </code>{' '}
            ({Object.keys(categories).length} active lists • {totalOptionsCount}{' '}
            total options).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={loadLiveDropdowns}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Reload Live
          </Button>

          <Dialog open={isNewGroupOpen} onOpenChange={setIsNewGroupOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FolderPlus className="h-4 w-4 mr-2" />
                Create New List
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Category List</DialogTitle>
                <DialogDescription>
                  Add a new master dropdown category to{' '}
                  <code>platform_settings/dropdowns</code>.
                </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="group-label">Display Label</Label>
                  <Input
                    id="group-label"
                    placeholder="e.g., Volunteer Roles"
                    value={newGroupLabel}
                    onChange={(e) => {
                      setNewGroupLabel(e.target.value);
                      if (!newGroupKey) {
                        setNewGroupKey(slugify(e.target.value) + 'Categories');
                      }
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="group-key">Field Key (Firestore Field)</Label>
                  <Input
                    id="group-key"
                    placeholder="e.g., volunteerCategories"
                    value={newGroupKey}
                    onChange={(e) => setNewGroupKey(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button
                  onClick={handleAddGroup}
                  disabled={!newGroupLabel.trim() || !newGroupKey.trim()}
                >
                  Create List
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button
            onClick={handleSaveAll}
            disabled={isSaving || loading}
            className="shadow-md font-bold"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Publish Changes
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Search dropdown lists, field keys, or option names..."
          className="pl-9 pr-8 h-9 text-xs"
        />
        {searchFilter && (
          <button
            type="button"
            onClick={() => setSearchFilter('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-80">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground font-medium">
              Loading live platform_settings/dropdowns...
            </p>
          </div>
        </div>
      ) : (
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all" className="text-xs font-bold">
              All Live Lists ({allKeys.length})
            </TabsTrigger>
            <TabsTrigger value="community" className="text-xs font-bold">
              Community &amp; Civic ({communityKeys.length})
            </TabsTrigger>
            <TabsTrigger value="business" className="text-xs font-bold">
              Business &amp; Shopping ({businessKeys.length})
            </TabsTrigger>
            <TabsTrigger value="roles" className="text-xs font-bold">
              Roles, Reports &amp; Demographics ({rolesModerationKeys.length})
            </TabsTrigger>
            {customKeys.length > 0 && (
              <TabsTrigger value="custom" className="text-xs font-bold">
                Custom Lists ({customKeys.length})
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="all" className="space-y-6">
            {renderGridForKeys(
              allKeys,
              'No dropdown lists match your search filter.'
            )}
          </TabsContent>

          <TabsContent value="community" className="space-y-6">
            {renderGridForKeys(
              communityKeys,
              'No community or civic lists found.'
            )}
          </TabsContent>

          <TabsContent value="business" className="space-y-6">
            {renderGridForKeys(
              businessKeys,
              'No business or shopping lists found.'
            )}
          </TabsContent>

          <TabsContent value="roles" className="space-y-6">
            {renderGridForKeys(
              rolesModerationKeys,
              'No role, reporting, or demographic lists found.'
            )}
          </TabsContent>

          {customKeys.length > 0 && (
            <TabsContent value="custom" className="space-y-6">
              {renderGridForKeys(customKeys, 'No custom lists created yet.')}
            </TabsContent>
          )}
        </Tabs>
      )}
    </div>
  );
}
