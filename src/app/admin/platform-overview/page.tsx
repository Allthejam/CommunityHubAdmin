'use client';

import * as React from 'react';
import {
  LayoutGrid,
  Users,
  Briefcase,
  Crown,
  HeartHandshake,
  Globe,
  FileText,
  Megaphone,
  ShoppingCart,
  Calendar,
  Newspaper,
  MessageSquare,
  ShieldCheck,
  DollarSign,
  Siren,
  Loader2,
  Pencil,
  Trash2,
  PlusCircle,
  Save,
  MapPin,
  Sun,
  QrCode,
  Navigation,
  Vote,
  Layers,
  Sparkles,
  Eye,
  Building,
  Map as MapIcon,
  Truck,
  Shield,
  Copy,
  Check,
  Printer,
  FileDown,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lock,
  ArrowUpRight,
} from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  MASTER_PLATFORM_OVERVIEW,
  MASTER_BLUEPRINT_VERSION,
  type PlatformOverviewDocument,
  type AccountDossier,
  type AccountDossierAccent,
  type OverviewFeatureItem,
  type DossierPageEntry,
} from '@/lib/platform-overview-blueprint';
import {
  updatePlatformOverviewContent,
  aiExpandAccountDossierAction,
  aiExpandFeatureCardAction,
} from '@/lib/actions/platformOverviewActions';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const iconMap: Record<string, React.ElementType> = {
  LayoutGrid,
  Users,
  Briefcase,
  Crown,
  HeartHandshake,
  Globe,
  FileText,
  Megaphone,
  ShoppingCart,
  Calendar,
  Newspaper,
  MessageSquare,
  ShieldCheck,
  DollarSign,
  Siren,
  MapPin,
  Sun,
  QrCode,
  Navigation,
  Vote,
  Layers,
  Sparkles,
  Eye,
  Building,
  Map: MapIcon,
  Truck,
  Shield,
  Lock,
};

const ACCENT_THEMES: Record<
  AccountDossierAccent,
  {
    headerBg: string;
    borderClass: string;
    badgeClass: string;
    iconBoxClass: string;
    pdfHex: string;
  }
> = {
  emerald: {
    headerBg: 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white',
    borderClass: 'border-emerald-500/35',
    badgeClass: 'bg-emerald-400 text-slate-950',
    iconBoxClass: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200',
    pdfHex: '#065f46',
  },
  teal: {
    headerBg: 'bg-gradient-to-r from-slate-900 via-teal-900 to-cyan-900 text-white',
    borderClass: 'border-teal-500/35',
    badgeClass: 'bg-teal-300 text-slate-950',
    iconBoxClass: 'bg-teal-500/20 border-teal-300/40 text-teal-200',
    pdfHex: '#0f766e',
  },
  indigo: {
    headerBg: 'bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white',
    borderClass: 'border-indigo-500/35',
    badgeClass: 'bg-amber-400 text-slate-950',
    iconBoxClass: 'bg-indigo-500/20 border-indigo-300/40 text-indigo-200',
    pdfHex: '#312e81',
  },
  amber: {
    headerBg: 'bg-gradient-to-r from-amber-950 via-amber-800 to-orange-800 text-white',
    borderClass: 'border-amber-500/40',
    badgeClass: 'bg-amber-300 text-slate-950',
    iconBoxClass: 'bg-amber-500/20 border-amber-300/40 text-amber-100',
    pdfHex: '#92400e',
  },
  sky: {
    headerBg: 'bg-gradient-to-r from-slate-900 via-sky-900 to-blue-900 text-white',
    borderClass: 'border-sky-500/35',
    badgeClass: 'bg-sky-300 text-slate-950',
    iconBoxClass: 'bg-sky-500/20 border-sky-300/40 text-sky-200',
    pdfHex: '#075985',
  },
  rose: {
    headerBg: 'bg-gradient-to-r from-rose-950 via-red-900 to-orange-900 text-white',
    borderClass: 'border-rose-500/40',
    badgeClass: 'bg-rose-300 text-slate-950',
    iconBoxClass: 'bg-rose-500/20 border-rose-300/40 text-rose-200',
    pdfHex: '#9f1239',
  },
  violet: {
    headerBg: 'bg-gradient-to-r from-violet-950 via-purple-900 to-fuchsia-900 text-white',
    borderClass: 'border-violet-500/35',
    badgeClass: 'bg-violet-300 text-slate-950',
    iconBoxClass: 'bg-violet-500/20 border-violet-300/40 text-violet-200',
    pdfHex: '#5b21b6',
  },
  slate: {
    headerBg: 'bg-gradient-to-r from-slate-950 via-slate-800 to-slate-700 text-white',
    borderClass: 'border-slate-500/35',
    badgeClass: 'bg-slate-200 text-slate-950',
    iconBoxClass: 'bg-white/10 border-white/25 text-slate-200',
    pdfHex: '#1e293b',
  },
};

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDossierPlainText(d: AccountDossier): string {
  const lines: string[] = [
    `====================================================================`,
    `${d.title.toUpperCase()}`,
    `[${d.badge}]`,
    `====================================================================`,
    `WHO IT IS FOR: ${d.whoItIsFor}`,
    `PRICING & LIFECYCLE: ${d.pricingAndLifecycle}`,
    ``,
    `EXECUTIVE OVERVIEW:`,
    d.executiveOverview,
    ``,
    `KEY HIGHLIGHTS & CAPABILITIES:`,
    ...d.keyHighlights.map((h) => `• ${h}`),
    ``,
    `COMPLETE PAGE-BY-PAGE BREAKDOWN (${d.pageByPageBreakdown.length} MODULES):`,
    ...d.pageByPageBreakdown.map(
      (p, idx) =>
        `${idx + 1}. ${p.pageTitle}\n   Routes: ${p.route}\n   What You Can See & Do: ${p.capabilities}`
    ),
    ``,
  ];
  return lines.join('\n');
}

function formatEntireDocumentPlainText(docData: PlatformOverviewDocument): string {
  const parts: string[] = [
    `${docData.heroTitle.toUpperCase()}`,
    `Website: https://www.my-community-hub.co.uk`,
    `${docData.heroSubtitle}`,
    ``,
    `--- PLATFORM CHARTER & CORE GUARANTEES ---`,
    ...docData.charterPillars.map((p, idx) => `${idx + 1}. ${p.title}: ${p.description}`),
    ``,
    `--- CORE PLATFORM INFRASTRUCTURE & SYSTEMS (${docData.features.length}) ---`,
    ...docData.features.map((f) => `• [${f.category}] ${f.title}: ${f.description}`),
    ``,
    `--- COMPLETE ACCOUNT & BACK-OFFICE DOSSIERS (${docData.accountDossiers.length}) ---`,
    ``,
    ...docData.accountDossiers.map(formatDossierPlainText),
  ];
  return parts.join('\n');
}

function openPrintablePdfWindow(opts: {
  docData: PlatformOverviewDocument;
  singleDossier?: AccountDossier;
}) {
  const { docData, singleDossier } = opts;
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow pop-ups in your browser to open the PDF Print Preview.');
    return;
  }

  const dossiersToRender = singleDossier ? [singleDossier] : docData.accountDossiers;
  const docTitle = singleDossier
    ? `My Community Hub — ${singleDossier.title}`
    : docData.heroTitle;

  const charterHtml = `
    <div class="charter-grid">
      ${docData.charterPillars
        .map(
          (c) => `
          <div class="charter-card">
            <div class="charter-title">${escapeHtml(c.title)}</div>
            <div class="charter-desc">${escapeHtml(c.description)}</div>
          </div>
        `
        )
        .join('')}
    </div>
  `;

  const featuresHtml = singleDossier
    ? ''
    : `
      <section class="section-block">
        <h2 class="section-heading">Core Platform Systems &amp; Infrastructure (${docData.features.length} Modules)</h2>
        <div class="features-grid">
          ${docData.features
            .map(
              (f) => `
              <div class="feature-card">
                <div class="feature-cat">${escapeHtml(f.category)}</div>
                <div class="feature-title">${escapeHtml(f.title)}</div>
                <div class="feature-desc">${escapeHtml(f.description)}</div>
              </div>
            `
            )
            .join('')}
        </div>
      </section>
    `;

  const dossiersHtml = dossiersToRender
    .map((d) => {
      const hex = ACCENT_THEMES[d.accentColor]?.pdfHex || '#0f766e';
      const paragraphs = (d.executiveOverview || '')
        .split(/\n{2,}/)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
        .join('');

      return `
        <section class="dossier-section">
          <div class="dossier-banner" style="background: ${hex};">
            <div class="dossier-badge">${escapeHtml(d.badge)}</div>
            <h2 class="dossier-title">${escapeHtml(d.title)}</h2>
            <div class="dossier-who"><strong>Target Audience:</strong> ${escapeHtml(d.whoItIsFor)}</div>
          </div>

          <div class="lifecycle-box">
            <strong>Registration, Pricing &amp; Account Lifecycle:</strong> ${escapeHtml(
              d.pricingAndLifecycle
            )}
          </div>

          <div class="overview-prose">
            <h3>Executive Overview</h3>
            ${paragraphs}
          </div>

          <div class="highlights-box">
            <h3>Key Capabilities &amp; Benefits</h3>
            <ul>
              ${d.keyHighlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
            </ul>
          </div>

          <div class="pages-box">
            <h3>Page-by-Page Screen &amp; Back-Office Breakdown (${d.pageByPageBreakdown.length} Modules)</h3>
            <table class="pages-table">
              <thead>
                <tr>
                  <th style="width: 28%;">Page / Module &amp; Route</th>
                  <th style="width: 72%;">What This Account Can See &amp; Do</th>
                </tr>
              </thead>
              <tbody>
                ${d.pageByPageBreakdown
                  .map(
                    (p) => `
                    <tr>
                      <td>
                        <div class="page-name">${escapeHtml(p.pageTitle)}</div>
                        <div class="page-route">${escapeHtml(p.route)}</div>
                      </td>
                      <td>${escapeHtml(p.capabilities)}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;
    })
    .join('');

  const html = `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(docTitle)}</title>
    <style>
      @page { size: A4; margin: 13mm 14mm; }
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        color: #0f172a;
        line-height: 1.5;
        margin: 0;
        padding: 0;
        background: #ffffff;
        font-size: 11.5px;
      }
      .print-toolbar {
        position: sticky;
        top: 0;
        z-index: 50;
        background: #0f172a;
        color: #ffffff;
        padding: 10px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
      }
      .print-btn {
        background: #10b981;
        color: #052e16;
        border: 0;
        padding: 8px 16px;
        border-radius: 8px;
        font-weight: 800;
        cursor: pointer;
        font-size: 13px;
      }
      @media print {
        .print-toolbar { display: none !important; }
      }
      .cover-hero {
        background: linear-gradient(135deg, #0f172a 0%, #134e4a 55%, #1e1b4b 100%);
        color: #ffffff;
        padding: 26px 28px;
        border-radius: 14px;
        margin-bottom: 16px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .cover-kicker {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #5eead4;
        font-weight: 800;
        margin-bottom: 6px;
      }
      .cover-hero h1 {
        margin: 0 0 8px 0;
        font-size: 23px;
        line-height: 1.22;
      }
      .cover-hero p {
        margin: 0;
        font-size: 12.5px;
        color: rgba(255,255,255,0.9);
      }
      .charter-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-bottom: 20px;
      }
      .charter-card {
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        border-radius: 10px;
        padding: 10px 12px;
        page-break-inside: avoid;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .charter-title { font-weight: 800; font-size: 11.5px; color: #0f766e; margin-bottom: 3px; }
      .charter-desc { font-size: 10.5px; color: #334155; }
      .section-heading {
        font-size: 17px;
        font-weight: 800;
        border-bottom: 2px solid #0f766e;
        padding-bottom: 5px;
        margin: 18px 0 12px 0;
      }
      .features-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 9px;
        margin-bottom: 22px;
      }
      .feature-card {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 9px 11px;
        page-break-inside: avoid;
      }
      .feature-cat { font-size: 9px; text-transform: uppercase; font-weight: 800; color: #0d9488; letter-spacing: 0.06em; }
      .feature-title { font-weight: 800; font-size: 12px; margin: 2px 0 4px 0; }
      .feature-desc { font-size: 10.5px; color: #475569; }
      .dossier-section {
        margin-top: 22px;
        page-break-before: always;
      }
      .dossier-section:first-of-type {
        page-break-before: ${singleDossier ? 'avoid' : 'always'};
      }
      .dossier-banner {
        color: #ffffff;
        padding: 18px 20px;
        border-radius: 12px;
        margin-bottom: 12px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .dossier-badge {
        display: inline-block;
        background: rgba(255,255,255,0.92);
        color: #0f172a;
        font-size: 9.5px;
        font-weight: 800;
        padding: 3px 9px;
        border-radius: 999px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin-bottom: 6px;
      }
      .dossier-title { margin: 0 0 6px 0; font-size: 19px; line-height: 1.25; }
      .dossier-who { font-size: 11px; opacity: 0.92; }
      .lifecycle-box {
        background: #ecfdf5;
        border: 1px solid #6ee7b7;
        color: #064e3b;
        padding: 10px 13px;
        border-radius: 9px;
        font-size: 11px;
        margin-bottom: 12px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      h3 {
        font-size: 13.5px;
        font-weight: 800;
        color: #0f172a;
        margin: 14px 0 6px 0;
      }
      .overview-prose p { margin: 0 0 9px 0; font-size: 11.5px; color: #1e293b; }
      .highlights-box ul { margin: 4px 0 12px 0; padding-left: 18px; }
      .highlights-box li { margin-bottom: 4px; font-size: 11px; color: #1e293b; }
      .pages-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 6px;
      }
      .pages-table th {
        background: #0f172a;
        color: #ffffff;
        text-align: left;
        padding: 7px 10px;
        font-size: 10.5px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .pages-table td {
        border: 1px solid #cbd5e1;
        padding: 7px 10px;
        vertical-align: top;
        font-size: 10.5px;
      }
      .pages-table tr { page-break-inside: avoid; }
      .page-name { font-weight: 800; color: #0f172a; margin-bottom: 2px; }
      .page-route { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9.5px; color: #0f766e; word-break: break-word; }
      .doc-footer {
        margin-top: 24px;
        padding-top: 10px;
        border-top: 1px solid #cbd5e1;
        text-align: center;
        font-size: 10px;
        color: #64748b;
      }
    </style>
  </head>
  <body>
    <div class="print-toolbar">
      <div><strong>${escapeHtml(docTitle)}</strong> &bull; Choose <em>"Save as PDF"</em> in the Print destination</div>
      <button class="print-btn" onclick="window.print()">Save as PDF / Print</button>
    </div>

    <div class="cover-hero">
      <div class="cover-kicker">My Community Hub &bull; my-community-hub.co.uk &bull; Official Platform Dossier</div>
      <h1>${escapeHtml(docTitle)}</h1>
      <p>${escapeHtml(
        singleDossier ? singleDossier.whoItIsFor : docData.heroSubtitle
      )}</p>
    </div>

    ${charterHtml}
    ${featuresHtml}
    ${dossiersHtml}

    <div class="doc-footer">
      My Community Hub (my-community-hub.co.uk) &bull; 100% Free Registration &bull; Zero Personal Data Harvesting &bull; Generated ${new Date().toLocaleDateString()}
    </div>
  </body>
</html>
  `.trim();

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => {
    try {
      win.focus();
      win.print();
    } catch {}
  }, 450);
}

export default function PlatformOverviewPage() {
  const { toast } = useToast();
  const firestore = useFirestore();

  const [docData, setDocData] = React.useState<PlatformOverviewDocument>(MASTER_PLATFORM_OVERVIEW);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);

  const [searchQuery, setSearchQuery] = React.useState('');
  const [collapsedIds, setCollapsedIds] = React.useState<string[]>([]);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  // Feature Edit Modal State
  const [isFeatureModalOpen, setIsFeatureModalOpen] = React.useState(false);
  const [editingFeatureIdx, setEditingFeatureIdx] = React.useState<number | null>(null);
  const [featureDraft, setFeatureDraft] = React.useState<OverviewFeatureItem>({
    id: '',
    icon: 'Sparkles',
    category: 'Platform Module',
    title: '',
    description: '',
  });
  const [featureAiPrompt, setFeatureAiPrompt] = React.useState('');
  const [isFeatureAiLoading, setIsFeatureAiLoading] = React.useState(false);

  // Dossier Edit Modal State
  const [isDossierModalOpen, setIsDossierModalOpen] = React.useState(false);
  const [editingDossierIdx, setEditingDossierIdx] = React.useState<number | null>(null);
  const [dossierDraft, setDossierDraft] = React.useState<AccountDossier | null>(null);
  const [highlightsTextDraft, setHighlightsTextDraft] = React.useState('');

  // AI Expand Dossier Modal State
  const [aiModalDossierIdx, setAiModalDossierIdx] = React.useState<number | null>(null);
  const [aiInstruction, setAiInstruction] = React.useState('');
  const [isAiExpanding, setIsAiExpanding] = React.useState(false);

  // Load saved content_v3 from client Firestore (or seed cleanly with MASTER_PLATFORM_OVERVIEW)
  React.useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!firestore) {
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(firestore, 'platform_overview', 'content_v3'));
        if (snap.exists() && isMounted) {
          const saved = snap.data() as PlatformOverviewDocument;
          if (saved && Array.isArray(saved.accountDossiers) && saved.accountDossiers.length > 0) {
            setDocData({
              ...MASTER_PLATFORM_OVERVIEW,
              ...saved,
              charterPillars:
                Array.isArray(saved.charterPillars) && saved.charterPillars.length > 0
                  ? saved.charterPillars
                  : MASTER_PLATFORM_OVERVIEW.charterPillars,
              features:
                Array.isArray(saved.features) && saved.features.length > 0
                  ? saved.features
                  : MASTER_PLATFORM_OVERVIEW.features,
              accountDossiers: saved.accountDossiers,
            });
          }
        }
      } catch (err) {
        console.warn('Loading platform_overview/content_v3 fallback to master:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [firestore]);

  const persistDocument = async (nextDoc: PlatformOverviewDocument, successMsg?: string) => {
    setIsSaving(true);
    const payload: PlatformOverviewDocument = {
      ...nextDoc,
      updatedAtIso: new Date().toISOString(),
    };
    let saved = false;

    if (firestore) {
      try {
        await setDoc(doc(firestore, 'platform_overview', 'content_v3'), payload, { merge: true });
        saved = true;
      } catch (clientErr) {
        console.warn('Client Firestore save notice, trying server fallback:', clientErr);
      }
    }

    if (!saved) {
      const res = await updatePlatformOverviewContent(payload);
      saved = res.success;
    }

    setIsSaving(false);
    if (saved) {
      setDocData(payload);
      setHasUnsavedChanges(false);
      toast({
        title: 'Platform Overview Saved',
        description: successMsg || 'All changes saved to Firestore.',
      });
    } else {
      toast({
        title: 'Save Failed',
        description: 'Could not save platform overview changes.',
        variant: 'destructive',
      });
    }
  };

  // Smart Sync: Merge any new blueprint features/dossiers/pages while keeping custom edits
  const handleMergeLatestBlueprint = async () => {
    const existingFeatureIds = new Set(docData.features.map((f) => f.id));
    const mergedFeatures = [
      ...docData.features,
      ...MASTER_PLATFORM_OVERVIEW.features.filter((f) => !existingFeatureIds.has(f.id)),
    ];

    const existingDossierMap = new Map(docData.accountDossiers.map((d) => [d.id, d]));
    const mergedDossiers: AccountDossier[] = [];

    for (const masterDossier of MASTER_PLATFORM_OVERVIEW.accountDossiers) {
      const existing = existingDossierMap.get(masterDossier.id);
      if (!existing) {
        mergedDossiers.push(masterDossier);
      } else {
        const existingRoutes = new Set(existing.pageByPageBreakdown.map((p) => p.route));
        const missingPages = masterDossier.pageByPageBreakdown.filter(
          (p) => !existingRoutes.has(p.route)
        );
        mergedDossiers.push({
          ...existing,
          pageByPageBreakdown: [...existing.pageByPageBreakdown, ...missingPages],
        });
        existingDossierMap.delete(masterDossier.id);
      }
    }

    // Preserve any custom-added dossiers created by Admin
    for (const customDossier of existingDossierMap.values()) {
      mergedDossiers.push(customDossier);
    }

    const nextDoc: PlatformOverviewDocument = {
      ...docData,
      blueprintVersion: MASTER_BLUEPRINT_VERSION,
      features: mergedFeatures,
      accountDossiers: mergedDossiers,
    };

    await persistDocument(
      nextDoc,
      'Merged latest app routes and modules while keeping all your custom edits!'
    );
  };

  const handleResetToMasterBlueprint = async () => {
    if (
      !window.confirm(
        'Reset all sections to the latest complete Master Platform Blueprint? (Any custom text edits will be replaced by the fresh master copy.)'
      )
    ) {
      return;
    }
    await persistDocument(
      MASTER_PLATFORM_OVERVIEW,
      'Restored and saved the complete Master Platform Blueprint!'
    );
  };

  const handleCopyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
      toast({
        title: 'Copied to Clipboard',
        description: `${label} is ready to paste anywhere.`,
      });
    } catch {
      toast({ title: 'Copy Failed', description: 'Could not access clipboard.', variant: 'destructive' });
    }
  };

  // Feature Card Handlers
  const openEditFeature = (idx: number | null) => {
    setEditingFeatureIdx(idx);
    setFeatureAiPrompt('');
    if (idx !== null) {
      setFeatureDraft({ ...docData.features[idx] });
    } else {
      setFeatureDraft({
        id: `feat-custom-${Date.now()}`,
        icon: 'Sparkles',
        category: 'Platform Module',
        title: '',
        description: '',
      });
    }
    setIsFeatureModalOpen(true);
  };

  const handleSaveFeatureDraft = () => {
    if (!featureDraft.title.trim()) return;
    const nextFeatures = [...docData.features];
    if (editingFeatureIdx !== null) {
      nextFeatures[editingFeatureIdx] = featureDraft;
    } else {
      nextFeatures.push(featureDraft);
    }
    setDocData({ ...docData, features: nextFeatures });
    setHasUnsavedChanges(true);
    setIsFeatureModalOpen(false);
  };

  const handleDeleteFeature = (idx: number) => {
    if (!window.confirm('Remove this Core Feature card?')) return;
    const nextFeatures = docData.features.filter((_, i) => i !== idx);
    setDocData({ ...docData, features: nextFeatures });
    setHasUnsavedChanges(true);
  };

  const handleAiPolishFeature = async () => {
    setIsFeatureAiLoading(true);
    const res = await aiExpandFeatureCardAction({
      feature: featureDraft,
      customInstruction: featureAiPrompt,
    });
    setIsFeatureAiLoading(false);
    if (res.success && res.updatedFeature) {
      setFeatureDraft(res.updatedFeature);
      toast({ title: 'AI Updated Card', description: 'Review the updated text and click Apply.' });
    } else {
      toast({ title: 'AI Error', description: res.error || 'Could not run AI update.', variant: 'destructive' });
    }
  };

  // Dossier Handlers
  const openEditDossier = (idx: number | null) => {
    setEditingDossierIdx(idx);
    if (idx !== null) {
      const target = docData.accountDossiers[idx];
      setDossierDraft(JSON.parse(JSON.stringify(target)));
      setHighlightsTextDraft(target.keyHighlights.join('\n'));
    } else {
      const blank: AccountDossier = {
        id: `dossier-custom-${Date.now()}`,
        icon: 'Users',
        badge: 'SPECIALIST PLATFORM ROLE',
        accentColor: 'teal',
        title: 'New Account Type or Module Dossier',
        whoItIsFor: 'Describe who uses this account or module...',
        pricingAndLifecycle:
          '100% Free to Register • Zero Data Harvesting • Includes Full Personal Resident Account Core',
        executiveOverview: '',
        keyHighlights: [],
        pageByPageBreakdown: [
          {
            route: '/example',
            pageTitle: 'Main Dashboard',
            capabilities: 'Describe what users can see and do on this screen...',
          },
        ],
      };
      setDossierDraft(blank);
      setHighlightsTextDraft('');
    }
    setIsDossierModalOpen(true);
  };

  const handleSaveDossierDraft = () => {
    if (!dossierDraft || !dossierDraft.title.trim()) return;
    const cleanedHighlights = highlightsTextDraft
      .split('\n')
      .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
      .filter(Boolean);

    const finalized: AccountDossier = {
      ...dossierDraft,
      keyHighlights: cleanedHighlights,
      pageByPageBreakdown: dossierDraft.pageByPageBreakdown.filter(
        (p) => p.pageTitle.trim() || p.route.trim()
      ),
    };

    const nextDossiers = [...docData.accountDossiers];
    if (editingDossierIdx !== null) {
      nextDossiers[editingDossierIdx] = finalized;
    } else {
      nextDossiers.push(finalized);
    }
    setDocData({ ...docData, accountDossiers: nextDossiers });
    setHasUnsavedChanges(true);
    setIsDossierModalOpen(false);
  };

  const handleDeleteDossier = (idx: number) => {
    if (!window.confirm('Delete this entire Account Dossier?')) return;
    setDocData({
      ...docData,
      accountDossiers: docData.accountDossiers.filter((_, i) => i !== idx),
    });
    setHasUnsavedChanges(true);
  };

  const handleRunAiExpandDossier = async () => {
    if (aiModalDossierIdx === null) return;
    const target = docData.accountDossiers[aiModalDossierIdx];
    if (!target) return;

    setIsAiExpanding(true);
    const res = await aiExpandAccountDossierAction({
      dossier: target,
      customInstruction: aiInstruction,
    });
    setIsAiExpanding(false);

    if (res.success && res.updatedDossier) {
      const nextDossiers = [...docData.accountDossiers];
      nextDossiers[aiModalDossierIdx] = res.updatedDossier;
      const nextDoc = { ...docData, accountDossiers: nextDossiers };
      setDocData(nextDoc);
      setHasUnsavedChanges(true);
      setAiModalDossierIdx(null);
      setAiInstruction('');
      toast({
        title: 'AI Updated Dossier!',
        description: `"${res.updatedDossier.title}" has been expanded. Click "Save All Changes" to persist to Firestore.`,
      });
    } else {
      toast({
        title: 'AI Update Failed',
        description: res.error || 'Could not expand dossier.',
        variant: 'destructive',
      });
    }
  };

  const filteredFeatures = React.useMemo(() => {
    if (!searchQuery.trim()) return docData.features.map((f, idx) => ({ item: f, idx }));
    const q = searchQuery.toLowerCase();
    return docData.features
      .map((item, idx) => ({ item, idx }))
      .filter(
        ({ item }) =>
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      );
  }, [docData.features, searchQuery]);

  const filteredDossiers = React.useMemo(() => {
    if (!searchQuery.trim()) return docData.accountDossiers.map((d, idx) => ({ item: d, idx }));
    const q = searchQuery.toLowerCase();
    return docData.accountDossiers
      .map((item, idx) => ({ item, idx }))
      .filter(
        ({ item }) =>
          item.title.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q) ||
          item.whoItIsFor.toLowerCase().includes(q) ||
          item.executiveOverview.toLowerCase().includes(q) ||
          item.keyHighlights.some((h) => h.toLowerCase().includes(q)) ||
          item.pageByPageBreakdown.some(
            (p) =>
              p.route.toLowerCase().includes(q) ||
              p.pageTitle.toLowerCase().includes(q) ||
              p.capabilities.toLowerCase().includes(q)
          )
      );
  }, [docData.accountDossiers, searchQuery]);

  const totalDocumentedPages = React.useMemo(
    () =>
      docData.accountDossiers.reduce((sum, d) => sum + (d.pageByPageBreakdown?.length || 0), 0),
    [docData.accountDossiers]
  );

  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      {/* Top Executive Banner & Master Action Command Bar */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-teal-950 to-indigo-950 text-white p-6 sm:p-10 border border-teal-500/30 shadow-xl space-y-6">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6">
          <div className="space-y-3 max-w-4xl">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-emerald-400 text-slate-950 hover:bg-emerald-400 font-black text-xs px-3 py-0.5">
                Master Marketing &amp; Operations Bible
              </Badge>
              <Badge variant="outline" className="border-teal-300/40 text-teal-100 text-xs">
                {docData.accountDossiers.length} Account &amp; Back-Office Dossiers
              </Badge>
              <Badge variant="outline" className="border-indigo-300/40 text-indigo-100 text-xs">
                {totalDocumentedPages}+ Documented Screen &amp; Route Modules
              </Badge>
              {hasUnsavedChanges && (
                <Badge className="bg-amber-400 text-slate-950 font-black text-xs animate-pulse">
                  Unsaved Edits — Click Save
                </Badge>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight font-headline leading-tight">
              {docData.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-teal-100/90 leading-relaxed">
              {docData.heroSubtitle}
            </p>
          </div>

          {/* Master Export, Sync & Save Buttons */}
          <div className="flex flex-wrap xl:flex-col gap-2.5 shrink-0">
            <Button
              type="button"
              onClick={() => persistDocument(docData)}
              disabled={isSaving}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs h-10 shadow-md"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1.5" />
              )}
              Save All Changes
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => openPrintablePdfWindow({ docData })}
              className="font-bold text-xs h-10 gap-1.5"
            >
              <FileDown className="h-4 w-4 text-primary" />
              Download Full Platform PDF
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                handleCopyText(
                  'all',
                  formatEntireDocumentPlainText(docData),
                  'Entire Platform Overview Bible'
                )
              }
              className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-bold text-xs h-10 gap-1.5"
            >
              {copiedKey === 'all' ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copy Entire Overview Text
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25 font-bold text-xs h-10 gap-1.5"
                >
                  <RefreshCw className="h-4 w-4" />
                  Sync / Update Blueprint
                  <ChevronDown className="h-3.5 w-3.5 ml-0.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="text-xs">
                  Platform Blueprint Sync ({MASTER_BLUEPRINT_VERSION})
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleMergeLatestBlueprint} className="text-xs cursor-pointer">
                  <Sparkles className="h-4 w-4 mr-2 text-emerald-600" />
                  <div>
                    <div className="font-bold">Merge New Modules &amp; Routes</div>
                    <div className="text-[11px] text-muted-foreground">
                      Adds newly built features while keeping your edits
                    </div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleResetToMasterBlueprint}
                  className="text-xs cursor-pointer text-amber-700 dark:text-amber-300"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  <div>
                    <div className="font-bold">Reset to Full Master Blueprint</div>
                    <div className="text-[11px] text-muted-foreground">
                      Replaces all cards with the fresh codebase copy
                    </div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 4 Core Platform Charter Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {docData.charterPillars.map((pillar, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white/10 border border-white/15 p-4 backdrop-blur-xs space-y-1.5"
            >
              <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-xs">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{pillar.title}</span>
              </div>
              <p className="text-xs text-teal-50/85 leading-relaxed">{pillar.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick-Jump Directory & Live Search Bar */}
      <Card className="border-primary/20 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any feature, account type, route (e.g. /leader/emergency-plan, Stripe, 70%, Courier, Admin Staff)..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setCollapsedIds([])}
              >
                Expand All Dossiers
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setCollapsedIds(docData.accountDossiers.map((d) => d.id))}
              >
                Collapse All
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {docData.accountDossiers.map((d) => (
              <a
                key={d.id}
                href={`#${d.id}`}
                onClick={() =>
                  setCollapsedIds((prev) => prev.filter((item) => item !== d.id))
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border bg-muted/40 hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors"
              >
                <span>{d.title.replace(/^\d+\.\s*/, '').split('(')[0].trim()}</span>
                <ArrowUpRight className="h-3 w-3 opacity-60" />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* SECTION 1: Core Platform Systems & Infrastructure (16 Pillars) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black font-headline tracking-tight">
              Core Platform Infrastructure &amp; Modules ({filteredFeatures.length})
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              The shared engines powering every community, High Street shop, civic broadcast, and resilience plan.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openEditFeature(null)}
            className="font-bold text-xs gap-1.5"
          >
            <PlusCircle className="h-4 w-4 text-primary" />
            Add Core Feature
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {filteredFeatures.map(({ item, idx }) => {
            const Icon = iconMap[item.icon] || Sparkles;
            return (
              <Card
                key={item.id || idx}
                className="group flex flex-col justify-between border hover:border-primary/40 hover:shadow-md transition-all"
              >
                <CardHeader className="pb-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="text-[10px] font-bold uppercase">
                      {item.category || 'Platform System'}
                    </Badge>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEditFeature(idx)}
                        title="Edit or AI-update feature"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDeleteFeature(idx)}
                        title="Delete feature"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0 mt-0.5">
                      <Icon className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-sm font-extrabold leading-snug">
                      {item.title}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Complete Account Types, Registration Backbone & Admin Staff Prospectus */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black font-headline tracking-tight">
              Registration Backbone, Account Types &amp; Back-Office Dossiers ({filteredDossiers.length})
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Full narrative breakdowns and page-by-page screen guides — copy or export any individual dossier as a standalone PDF brochure, or edit &amp; expand with Gemini AI.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => openEditDossier(null)}
            className="font-bold text-xs gap-1.5"
          >
            <PlusCircle className="h-4 w-4" />
            Add Account / Role Dossier
          </Button>
        </div>

        <div className="space-y-8">
          {filteredDossiers.map(({ item: dossier, idx }) => {
            const Icon = iconMap[dossier.icon] || Users;
            const theme = ACCENT_THEMES[dossier.accentColor] || ACCENT_THEMES.teal;
            const isCollapsed = collapsedIds.includes(dossier.id);

            return (
              <Card
                key={dossier.id}
                id={dossier.id}
                className={cn(
                  'border-2 shadow-lg overflow-hidden scroll-mt-24 transition-all',
                  theme.borderClass
                )}
              >
                {/* Dossier Header Banner */}
                <div className={cn('p-5 sm:p-7', theme.headerBg)}>
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                    <div className="flex items-start gap-4 min-w-0">
                      <div
                        className={cn(
                          'hidden sm:flex h-12 w-12 rounded-2xl border items-center justify-center shrink-0',
                          theme.iconBoxClass
                        )}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={cn('text-[10px] font-black uppercase tracking-wider', theme.badgeClass)}>
                            {dossier.badge}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="border-white/25 text-white/90 text-[10px]"
                          >
                            {dossier.pageByPageBreakdown.length} Documented Modules
                          </Badge>
                        </div>
                        <h3 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
                          {dossier.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                          <strong>Who It&apos;s For:</strong> {dossier.whoItIsFor}
                        </p>
                      </div>
                    </div>

                    {/* Per-Dossier Action Bar */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-8 text-xs font-bold gap-1.5"
                        onClick={() =>
                          openPrintablePdfWindow({ docData, singleDossier: dossier })
                        }
                        title="Download or Print standalone A4 PDF brochure for just this role"
                      >
                        <Printer className="h-3.5 w-3.5 text-primary" />
                        Role PDF
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-bold bg-white/10 border-white/25 text-white hover:bg-white/20 gap-1.5"
                        onClick={() =>
                          handleCopyText(
                            dossier.id,
                            formatDossierPlainText(dossier),
                            dossier.title
                          )
                        }
                      >
                        {copiedKey === dossier.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-bold bg-amber-400/20 border-amber-300/40 text-amber-100 hover:bg-amber-400/30 gap-1"
                        onClick={() => {
                          setAiModalDossierIdx(idx);
                          setAiInstruction('');
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        AI Expand
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-bold bg-white/10 border-white/25 text-white hover:bg-white/20 gap-1"
                        onClick={() => openEditDossier(idx)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-white/80 hover:text-white hover:bg-white/15"
                        onClick={() => handleDeleteDossier(idx)}
                        title="Delete dossier"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-white hover:bg-white/15"
                        onClick={() =>
                          setCollapsedIds((prev) =>
                            prev.includes(dossier.id)
                              ? prev.filter((x) => x !== dossier.id)
                              : [...prev, dossier.id]
                          )
                        }
                        title={isCollapsed ? 'Expand details' : 'Collapse details'}
                      >
                        {isCollapsed ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronUp className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Pricing, Free Registration & Personal Reversion Banner */}
                <div className="px-5 sm:px-7 py-3 bg-emerald-500/10 border-b border-emerald-500/20 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Registration, Pricing &amp; Account Lifecycle:</strong>{' '}
                    {dossier.pricingAndLifecycle}
                  </div>
                </div>

                {!isCollapsed && (
                  <CardContent className="p-5 sm:p-7 space-y-7">
                    {/* Multi-Paragraph Executive Overview */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-widest text-primary">
                        Complete Account &amp; Architecture Overview
                      </h4>
                      <div className="space-y-3 text-sm sm:text-base text-foreground/90 leading-relaxed">
                        {(dossier.executiveOverview || '')
                          .split(/\n{2,}/)
                          .map((para, pIdx) => (
                            <p key={pIdx} className="whitespace-pre-line">
                              {para}
                            </p>
                          ))}
                      </div>
                    </div>

                    {/* Key Highlights Grid */}
                    {dossier.keyHighlights.length > 0 && (
                      <div className="rounded-2xl border bg-muted/25 p-4 sm:p-5 space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-widest text-primary">
                          Standout Capabilities &amp; Guarantees ({dossier.keyHighlights.length})
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {dossier.keyHighlights.map((hl, hIdx) => (
                            <div
                              key={hIdx}
                              className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed bg-card border rounded-xl p-3"
                            >
                              <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <span>{hl}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Exhaustive Page-by-Page Breakdown */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black uppercase tracking-widest text-primary">
                          Page-by-Page Screen &amp; Back-Office Breakdown ({dossier.pageByPageBreakdown.length} Modules)
                        </h4>
                      </div>

                      <div className="rounded-2xl border overflow-hidden">
                        <div className="divide-y">
                          {dossier.pageByPageBreakdown.map((page, pIdx) => (
                            <div
                              key={pIdx}
                              className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-3 hover:bg-muted/30 transition-colors"
                            >
                              <div className="lg:col-span-4 space-y-1">
                                <div className="font-extrabold text-sm text-foreground">
                                  {pIdx + 1}. {page.pageTitle}
                                </div>
                                <div className="text-[11px] font-mono text-teal-700 dark:text-teal-400 bg-teal-500/10 border border-teal-500/20 rounded-md px-2 py-1 inline-block break-all">
                                  {page.route}
                                </div>
                              </div>
                              <div className="lg:col-span-8 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                {page.capabilities}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Bottom Sticky/Floating Save Bar when Unsaved Changes Exist */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-5 right-5 z-40 rounded-2xl bg-slate-950 text-white border border-emerald-400/40 shadow-2xl px-5 py-3 flex items-center gap-4">
          <span className="text-xs font-bold">You have unsaved Platform Overview edits</span>
          <Button
            type="button"
            size="sm"
            disabled={isSaving}
            onClick={() => persistDocument(docData)}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
            Save to Firestore
          </Button>
        </div>
      )}

      {/* MODAL 1: Core Feature Editor (+ AI Polish) */}
      <Dialog open={isFeatureModalOpen} onOpenChange={setIsFeatureModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingFeatureIdx !== null ? 'Edit Core Platform Feature' : 'Add Core Platform Feature'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Edit manually or ask Gemini AI to polish/expand this system card.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Category Pill</Label>
                <Input
                  value={featureDraft.category}
                  onChange={(e) => setFeatureDraft({ ...featureDraft, category: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Icon</Label>
                <Select
                  value={featureDraft.icon}
                  onValueChange={(val) => setFeatureDraft({ ...featureDraft, icon: val })}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(iconMap).map((iconKey) => (
                      <SelectItem key={iconKey} value={iconKey} className="text-xs">
                        {iconKey}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Feature Title</Label>
              <Input
                value={featureDraft.title}
                onChange={(e) => setFeatureDraft({ ...featureDraft, title: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Description</Label>
              <Textarea
                rows={4}
                value={featureDraft.description}
                onChange={(e) => setFeatureDraft({ ...featureDraft, description: e.target.value })}
              />
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
              <Label className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Optional Gemini AI Update Instruction
              </Label>
              <div className="flex gap-2">
                <Input
                  value={featureAiPrompt}
                  onChange={(e) => setFeatureAiPrompt(e.target.value)}
                  placeholder="e.g. Emphasise zero commission and local courier integration..."
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={isFeatureAiLoading}
                  onClick={handleAiPolishFeature}
                  className="h-8 text-xs font-bold shrink-0"
                >
                  {isFeatureAiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    'AI Update'
                  )}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFeatureModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveFeatureDraft}>Apply Feature</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Gemini AI Expand / Update Dossier */}
      <Dialog
        open={aiModalDossierIdx !== null}
        onOpenChange={(open) => !open && setAiModalDossierIdx(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              AI Expand &amp; Update Dossier
            </DialogTitle>
            <DialogDescription className="text-xs">
              {aiModalDossierIdx !== null && docData.accountDossiers[aiModalDossierIdx]
                ? `Updating: ${docData.accountDossiers[aiModalDossierIdx].title}`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label className="text-xs font-bold">
              What would you like Gemini AI to add, expand, or emphasise? (Leave blank for automatic enrichment)
            </Label>
            <Textarea
              rows={4}
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="e.g. Add a new page /leader/partner-events we just built, or expand the marketing benefits for prospective High Street shopkeepers..."
              className="text-xs"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAiModalDossierIdx(null)}
              disabled={isAiExpanding}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRunAiExpandDossier}
              disabled={isAiExpanding}
              className="font-bold gap-1.5"
            >
              {isAiExpanding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {isAiExpanding ? 'Expanding with Gemini...' : 'Run AI Expansion'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Full Manual Account Dossier & Page-by-Page Editor */}
      <Dialog open={isDossierModalOpen} onOpenChange={setIsDossierModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-3 border-b">
            <DialogTitle>
              {editingDossierIdx !== null ? 'Edit Complete Account Dossier' : 'Add New Account / Role Dossier'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Edit every narrative paragraph, highlight bullet, and page-by-page route row.
            </DialogDescription>
          </DialogHeader>

          {dossierDraft && (
            <ScrollArea className="flex-1 px-6 py-4">
              <div className="space-y-5 pr-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">Dossier Title *</Label>
                    <Input
                      value={dossierDraft.title}
                      onChange={(e) => setDossierDraft({ ...dossierDraft, title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Colour Accent</Label>
                    <Select
                      value={dossierDraft.accentColor}
                      onValueChange={(v) =>
                        setDossierDraft({ ...dossierDraft, accentColor: v as AccountDossierAccent })
                      }
                    >
                      <SelectTrigger className="h-10 text-xs capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(ACCENT_THEMES).map((c) => (
                          <SelectItem key={c} value={c} className="text-xs capitalize">
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">Top Badge Ribbon</Label>
                    <Input
                      value={dossierDraft.badge}
                      onChange={(e) => setDossierDraft({ ...dossierDraft, badge: e.target.value })}
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Icon</Label>
                    <Select
                      value={dossierDraft.icon}
                      onValueChange={(v) => setDossierDraft({ ...dossierDraft, icon: v })}
                    >
                      <SelectTrigger className="h-10 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(iconMap).map((k) => (
                          <SelectItem key={k} value={k} className="text-xs">
                            {k}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Target Audience (Who It Is For)</Label>
                  <Input
                    value={dossierDraft.whoItIsFor}
                    onChange={(e) =>
                      setDossierDraft({ ...dossierDraft, whoItIsFor: e.target.value })
                    }
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    Registration, Pricing &amp; Reversion Lifecycle Line
                  </Label>
                  <Textarea
                    rows={2}
                    value={dossierDraft.pricingAndLifecycle}
                    onChange={(e) =>
                      setDossierDraft({ ...dossierDraft, pricingAndLifecycle: e.target.value })
                    }
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    Multi-Paragraph Executive Overview (Separate paragraphs with a blank line)
                  </Label>
                  <Textarea
                    rows={7}
                    value={dossierDraft.executiveOverview}
                    onChange={(e) =>
                      setDossierDraft({ ...dossierDraft, executiveOverview: e.target.value })
                    }
                    className="text-xs leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    Standout Highlights &amp; Guarantees (One bullet per line)
                  </Label>
                  <Textarea
                    rows={6}
                    value={highlightsTextDraft}
                    onChange={(e) => setHighlightsTextDraft(e.target.value)}
                    className="text-xs leading-relaxed"
                  />
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-black uppercase tracking-wider text-primary">
                      Page-by-Page Screen &amp; Route Entries ({dossierDraft.pageByPageBreakdown.length})
                    </Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs font-bold"
                      onClick={() =>
                        setDossierDraft({
                          ...dossierDraft,
                          pageByPageBreakdown: [
                            ...dossierDraft.pageByPageBreakdown,
                            { route: '', pageTitle: '', capabilities: '' },
                          ],
                        })
                      }
                    >
                      <PlusCircle className="h-3.5 w-3.5 mr-1" />
                      Add Page Row
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {dossierDraft.pageByPageBreakdown.map((pg, pIdx) => (
                      <div
                        key={pIdx}
                        className="rounded-xl border bg-muted/20 p-3 space-y-2 relative"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-8">
                          <Input
                            value={pg.pageTitle}
                            placeholder="Page / Screen Title"
                            onChange={(e) => {
                              const next = [...dossierDraft.pageByPageBreakdown];
                              next[pIdx] = { ...next[pIdx], pageTitle: e.target.value };
                              setDossierDraft({ ...dossierDraft, pageByPageBreakdown: next });
                            }}
                            className="h-8 text-xs font-bold"
                          />
                          <Input
                            value={pg.route}
                            placeholder="/route-path"
                            onChange={(e) => {
                              const next = [...dossierDraft.pageByPageBreakdown];
                              next[pIdx] = { ...next[pIdx], route: e.target.value };
                              setDossierDraft({ ...dossierDraft, pageByPageBreakdown: next });
                            }}
                            className="h-8 text-xs font-mono"
                          />
                        </div>
                        <Textarea
                          rows={2}
                          value={pg.capabilities}
                          placeholder="Detailed breakdown of what users can see and do on this page..."
                          onChange={(e) => {
                            const next = [...dossierDraft.pageByPageBreakdown];
                            next[pIdx] = { ...next[pIdx], capabilities: e.target.value };
                            setDossierDraft({ ...dossierDraft, pageByPageBreakdown: next });
                          }}
                          className="text-xs"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive absolute top-2 right-2"
                          onClick={() => {
                            const next = dossierDraft.pageByPageBreakdown.filter(
                              (_, i) => i !== pIdx
                            );
                            setDossierDraft({ ...dossierDraft, pageByPageBreakdown: next });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}

          <DialogFooter className="px-6 py-4 border-t bg-muted/30">
            <Button variant="outline" onClick={() => setIsDossierModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveDossierDraft} className="font-bold">
              Apply Dossier Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
