'use server';

import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { initializeAdminApp } from '@/firebase/admin-app';
import {
  MASTER_PLATFORM_OVERVIEW,
  type PlatformOverviewDocument,
  type AccountDossier,
  type OverviewFeatureItem,
} from '@/lib/platform-overview-blueprint';

type ActionResponse = {
  success: boolean;
  error?: string;
  data?: PlatformOverviewDocument;
};

async function resolveGeminiApiKey(): Promise<string> {
  const candidateFiles = [
    path.join(process.cwd(), '.env.local'),
    path.join(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', 'Main Community Hub APP', '.env.local'),
  ];

  for (const file of candidateFiles) {
    if (fs.existsSync(file)) {
      try {
        const parsed = dotenv.parse(fs.readFileSync(file, 'utf8'));
        const candidate = parsed.GEMINI_API_KEY || parsed.GOOGLE_GENAI_API_KEY;
        if (candidate && candidate.trim().length > 12 && !candidate.includes('AIzaSyDzbik9uEALmhNwtiY9JKzrP9lcdN1KD1s')) {
          return candidate.trim();
        }
      } catch {}
    }
  }

  const envKeys = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_GENAI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.NEXT_PUBLIC_GEMINI_API_KEY,
  ];
  for (const k of envKeys) {
    if (k && k.trim().length > 12) return k.trim();
  }

  try {
    const webKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCf2j994HoQsQ8SnhnhAR5Vzs-ymJJxJe8';
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'studio-293583498-5253a';
    const restUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/platform_settings/system?key=${webKey}`;
    const res = await fetch(restUrl);
    if (res.ok) {
      const data = await res.json();
      const dbKey =
        data?.fields?.geminiApiKey?.stringValue ||
        data?.fields?.googleGenAiApiKey?.stringValue ||
        data?.fields?.GEMINI_API_KEY?.stringValue ||
        data?.fields?.apiKey?.stringValue;
      if (dbKey && dbKey.trim().length > 12) return dbKey.trim();
    }
  } catch {}

  return '';
}

async function callGeminiJson(promptText: string): Promise<any> {
  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error('Gemini API key not configured. Please check your .env.local or system settings.');
  }

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = 'AI request failed.';

  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        lastError = `Gemini (${model}) HTTP ${res.status}: ${errBody.slice(0, 220)}`;
        continue;
      }

      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = 'Gemini returned an empty candidate.';
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (err: any) {
      lastError = err?.message || String(err);
    }
  }

  throw new Error(lastError);
}

export async function getPlatformOverviewContent(): Promise<ActionResponse> {
  try {
    const { firestore } = initializeAdminApp();
    const docRef = firestore.collection('platform_overview').doc('content_v3');
    const docSnap = await docRef.get();

    if (docSnap.exists) {
      const data = docSnap.data() as PlatformOverviewDocument;
      if (data && Array.isArray(data.accountDossiers) && data.accountDossiers.length > 0) {
        return { success: true, data };
      }
    }
    return { success: true, data: MASTER_PLATFORM_OVERVIEW };
  } catch (error: any) {
    console.warn('getPlatformOverviewContent fallback to master blueprint:', error?.message);
    return { success: true, data: MASTER_PLATFORM_OVERVIEW };
  }
}

export async function updatePlatformOverviewContent(
  content: PlatformOverviewDocument
): Promise<ActionResponse> {
  try {
    const { firestore } = initializeAdminApp();
    await firestore
      .collection('platform_overview')
      .doc('content_v3')
      .set(
        {
          ...content,
          updatedAtIso: new Date().toISOString(),
        },
        { merge: true }
      );
    return { success: true };
  } catch (error: any) {
    console.error('Error updating platform overview content:', error);
    return { success: false, error: error.message };
  }
}

export async function aiExpandAccountDossierAction(params: {
  dossier: AccountDossier;
  customInstruction?: string;
}): Promise<{ success: boolean; updatedDossier?: AccountDossier; error?: string }> {
  try {
    const { dossier, customInstruction } = params;
    const instruction = (customInstruction || '').trim()
      ? `Specific admin update instruction: "${customInstruction!.trim()}"`
      : 'Expand, enrich, and polish this account dossier so it reads like a comprehensive, authoritative, marketing-ready and onboarding-ready multi-page platform prospectus while keeping every factual detail accurate.';

    const prompt = `
You are writing official marketing, onboarding, and technical overview documentation for **My Community Hub (my-community-hub.co.uk)** — a UK & global hyper-local digital town square, zero-commission Virtual High Street, and ISO 22301 civil resilience platform.

CRITICAL VERIFIED PLATFORM FACTS (NEVER INVENT CONTRADICTING NUMBERS):
- Every account type is **100% free to register** with **0% personal data harvesting** and zero surveillance algorithms.
- Every specialist account includes **100% of the Personal / Resident Account** at its core, with its specialist Back-Office layered on top.
- Uncompleted time-limited registrations (like the 14-day Community Leader onboarding & Stripe verification window, which includes a mandatory Day-7 halfway reminder) or inactive/cancelled commercial roles gracefully revert to a **Personal Account**, and any user can re-upgrade anytime for free.
- **Standard Community Leader revenue share is 70% (uncapped — no upper limit on subscriptions)**. Local Business Listing is £20/mo (£200/yr) and Virtual High Street Storefront Add-on is +£10/mo (£100/yr) with **0% order commission**. (Examples at 70%: 20 businesses = £280/mo / £3,360/yr; 20 businesses + 20 storefronts = £420/mo / £5,040/yr; 40 businesses = £560/mo / £6,720/yr; 40 businesses + 20 storefronts = £700/mo / £8,400/yr).
- Never expose any secret keys, passwords, or internal private credentials.

${instruction}

Current Dossier JSON:
${JSON.stringify(dossier, null, 2)}

Return ONLY valid JSON with these exact keys preserving all existing real routes (and adding/updating only accurate details requested):
{
  "title": "string",
  "badge": "string",
  "whoItIsFor": "string",
  "pricingAndLifecycle": "string",
  "executiveOverview": "multi-paragraph string separated by \\n\\n",
  "keyHighlights": ["string", "..."],
  "pageByPageBreakdown": [
    {
      "route": "string",
      "pageTitle": "string",
      "capabilities": "detailed string"
    }
  ]
}
`.trim();

    const parsed = await callGeminiJson(prompt);
    const updatedDossier: AccountDossier = {
      ...dossier,
      title: parsed.title || dossier.title,
      badge: parsed.badge || dossier.badge,
      whoItIsFor: parsed.whoItIsFor || dossier.whoItIsFor,
      pricingAndLifecycle: parsed.pricingAndLifecycle || dossier.pricingAndLifecycle,
      executiveOverview: parsed.executiveOverview || dossier.executiveOverview,
      keyHighlights:
        Array.isArray(parsed.keyHighlights) && parsed.keyHighlights.length > 0
          ? parsed.keyHighlights
          : dossier.keyHighlights,
      pageByPageBreakdown:
        Array.isArray(parsed.pageByPageBreakdown) && parsed.pageByPageBreakdown.length > 0
          ? parsed.pageByPageBreakdown
          : dossier.pageByPageBreakdown,
    };

    return { success: true, updatedDossier };
  } catch (error: any) {
    console.error('aiExpandAccountDossierAction error:', error);
    return { success: false, error: error.message || 'AI expansion failed.' };
  }
}

export async function aiExpandFeatureCardAction(params: {
  feature: OverviewFeatureItem;
  customInstruction?: string;
}): Promise<{ success: boolean; updatedFeature?: OverviewFeatureItem; error?: string }> {
  try {
    const { feature, customInstruction } = params;
    const prompt = `
You are refining a Core Platform Feature card for **My Community Hub (my-community-hub.co.uk)**.
Verified rules: 100% free registration, 0% data harvesting, 0% order commission on Virtual High Street, standard uncapped 70% Community Leader revenue share.
${customInstruction ? `Admin instruction: "${customInstruction}"` : 'Make the title crisp and the description rich, persuasive, and crystal-accurate (2–4 sentences).'}

Current Feature JSON:
${JSON.stringify(feature, null, 2)}

Return ONLY valid JSON:
{
  "category": "string",
  "title": "string",
  "description": "string"
}
`.trim();

    const parsed = await callGeminiJson(prompt);
    return {
      success: true,
      updatedFeature: {
        ...feature,
        category: parsed.category || feature.category,
        title: parsed.title || feature.title,
        description: parsed.description || feature.description,
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'AI feature update failed.' };
  }
}
