import type { Lead, TargetCountry } from '../types';
import { INDUSTRY_STACKS } from './constants';

export type SdrAngle = 'screenshot_gap' | 'conversion_loss' | 'concise_executive' | 'case_study';

export interface GeneratedPitch {
  subject: string;
  email_body: string;
  whatsapp_body?: string | null;
  generated_via: 'gemini_vision' | 'openrouter_vision' | 'groq_llama' | 'gemini_flash' | 'website_audit_engine' | 'expert_sdr_engine';
  model_name: string;
  quota_error?: boolean;
  screenshots_analyzed?: number;
  visual_findings?: string[];
  captured_pages?: Lead['captured_pages'];
  site_audit?: Lead['site_audit'];
  website_url?: string | null;
  website_status?: Lead['website_status'];
  website_reachable?: boolean | null;
  socials?: Record<string, string | null> | null;
  emails?: string[];
}

export const STORAGE_KEY_GEMINI_KEY = 'signalos_gemini_api_key';
export const STORAGE_KEY_GEMINI_STATUS = 'signalos_gemini_api_status';

/**
 * Returns the effective Gemini API key:
 * 1. User-configured key in localStorage
 * 2. Vite client env: import.meta.env.VITE_GEMINI_API_KEY
 * 3. Process env: process.env.GEMINI_API_KEY
 */
export function getEffectiveGeminiApiKey(): string | undefined {
  try {
    const userKey = localStorage.getItem(STORAGE_KEY_GEMINI_KEY);
    if (userKey && userKey.trim().length > 0) {
      return userKey.trim();
    }
  } catch {
    // Ignore localStorage access failures
  }

  // Client vite env
  try {
    const metaEnv = (import.meta as any)?.env;
    if (metaEnv && metaEnv.VITE_GEMINI_API_KEY) {
      return metaEnv.VITE_GEMINI_API_KEY;
    }
  } catch {
    // Ignore
  }

  // Node process env
  try {
    if (typeof process !== 'undefined' && process.env) {
      return process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    }
  } catch {
    // Ignore
  }

  return undefined;
}

/**
 * Verifies if an API key is functional and has credits available.
 */
export async function verifyGeminiKey(keyToTest?: string): Promise<{
  success: boolean;
  status: 'ready' | 'quota_exhausted' | 'invalid_key';
  message: string;
  httpCode?: number;
}> {
  const apiKey = keyToTest?.trim() || getEffectiveGeminiApiKey();

  if (!apiKey) {
    return {
      success: false,
      status: 'invalid_key',
      message: 'No API key provided or found in environment.',
    };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Respond with the single word: READY' }] }],
          generationConfig: {
            maxOutputTokens: 10,
            temperature: 0.1,
          },
        }),
      }
    );

    if (res.ok) {
      localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'ready');
      return {
        success: true,
        status: 'ready',
        message: 'Active & Verified (HTTP 200 OK — Free Tier Credits Available)',
        httpCode: res.status,
      };
    }

    const errData = await res.json().catch(() => ({}));
    const errMsg = errData?.error?.message || res.statusText || 'Error';

    if (res.status === 429 || errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('exhausted') || errMsg.toLowerCase().includes('resource_exhausted')) {
      localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'quota_exhausted');
      return {
        success: false,
        status: 'quota_exhausted',
        message: 'Quota Exhausted (HTTP 429: Free rate limits reached). Switch key to continue.',
        httpCode: res.status,
      };
    }

    if (res.status === 400 || res.status === 403 || errMsg.toLowerCase().includes('api_key_invalid') || errMsg.toLowerCase().includes('permission')) {
      localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'invalid_key');
      return {
        success: false,
        status: 'invalid_key',
        message: `API Key Authentication Failed (${res.status}: ${errMsg})`,
        httpCode: res.status,
      };
    }

    return {
      success: false,
      status: 'invalid_key',
      message: `Gemini API returned error ${res.status}: ${errMsg}`,
      httpCode: res.status,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 'invalid_key',
      message: `Network connection failed: ${err?.message || 'Check internet connection'}`,
    };
  }
}

/**
 * AI SDR Generator: Generates personalized, professional high-converting outreach copy
 * adhering to Devacia's proven consultative B2B frameworks.
 */
export async function generateAiSdrPitch(
  lead: Lead,
  angle: SdrAngle = 'screenshot_gap',
  customInstruction?: string,
  overrideApiKey?: string,
  options?: { forceCrawl?: boolean }
): Promise<GeneratedPitch> {
  const stack = INDUSTRY_STACKS.find((s) => s.id === lead.industry_stack_id) || INDUSTRY_STACKS[0];
  const contactName =
    lead.personal_name && !/team$/i.test(lead.personal_name)
      ? lead.personal_name
      : `${lead.name} Team`;
  const companyName = lead.name;
  const isIndia = lead.country === 'India';
  const apiKey = overrideApiKey || getEffectiveGeminiApiKey();

  // 1. Primary path: server-side Multimodal Vision + 4-page HTML crawl (/api/generate-email)
  try {
    const serverRes = await fetch('/api/generate-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lead,
        angle,
        customInstruction,
        geminiApiKey: apiKey,
        forceCrawl: Boolean(options?.forceCrawl),
      }),
    });

    if (serverRes.ok) {
      const data = await serverRes.json();
      if (data?.success && data?.email_body) {
        if (data.quota_error) {
          localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'quota_exhausted');
        } else if (data.generated_via === 'gemini_vision' || data.generated_via === 'gemini_flash') {
          localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'ready');
        }
        return {
          subject: data.subject || `Ideas for ${companyName}'s website (${lead.city})`,
          email_body: data.email_body,
          whatsapp_body: isIndia ? data.whatsapp_body || null : null,
          generated_via: data.generated_via || 'website_audit_engine',
          model_name: data.model_name || 'gemini-2.5-flash',
          quota_error: Boolean(data.quota_error),
          screenshots_analyzed: Number(data.screenshots_analyzed || 0),
          visual_findings: Array.isArray(data.visual_findings) ? data.visual_findings : undefined,
          captured_pages: Array.isArray(data.captured_pages) ? data.captured_pages : undefined,
          site_audit: data.site_audit || undefined,
          website_url: data.website_url,
          website_status: data.website_status,
          website_reachable: data.website_reachable,
          socials: data.socials,
          emails: data.emails,
        };
      }
    }
  } catch (err) {
    console.warn('[generateAiSdrPitch] /api/generate-email fallback:', err);
  }

  const hasWebsite = lead.website_status === 'has_website' && Boolean(lead.website_url);
  const signature = `Best regards,\n\nLaraib Asjad\nFounder & Technical Architect\nDevacia — Digital Growth Partner\nhttps://www.devacia.com/`;
  const auditGaps =
    lead.site_audit?.key_observations?.join('; ') ||
    lead.dossier?.digital_gaps?.join('; ') ||
    lead.detected_ui_ux_gap ||
    'static layout without interactive booking or mobile conversion flows';

  // Client-only fallback if /api/generate-email is unreachable
  const subject = hasWebsite
    ? `Ideas for ${companyName}'s website experience (${lead.city})`
    : `Building a direct digital presence for ${companyName} (${lead.city})`;

  const email_body = hasWebsite
    ? `Hi ${contactName},\n\nI recently came across ${companyName} and spent some time exploring your website (${lead.website_url}). There's clearly a lot of character behind the brand, and I think the website could do an even better job bringing that experience to life online.\n\nI noticed during my review that the site shows ${auditGaps.toLowerCase()}. There's a real opportunity to create a more engaging visual design with smoother mobile user flows.\n\nAt Devacia, we help businesses build digital experiences that don't just look good but also support business growth—tailored specifically to ${stack.name.toLowerCase()} workflows.\n\nI'd love to share a few ideas for how we could approach this. Would you be open to a brief conversation?\n\n${signature}`
    : `Hi ${contactName},\n\nI recently came across ${companyName} in ${lead.city} and noticed your team appears on local maps without a dedicated interactive website listed.\n\nCustomers searching in ${lead.city} rely heavily on mobile search before reaching out, and an interactive digital storefront makes it effortless for them to explore your offerings and inquire directly.\n\nI'd love to share a few practical ideas for how we could approach this. Would you be open to a brief conversation?\n\n${signature}`;

  const whatsapp_body = isIndia
    ? `Hi ${contactName} — Laraib Asjad from Devacia (https://www.devacia.com/). Just reviewed ${companyName}'s online presence in ${lead.city} and noticed a few ways to improve mobile inquiries. May I share a brief breakdown?`
    : null;

  return {
    subject,
    email_body,
    whatsapp_body,
    generated_via: 'website_audit_engine',
    model_name: 'website-audit-engine',
  };
}

/**
 * Generates an intelligent, consultative follow-up reply to an interested prospect's email.
 */
export async function generateAiReplyResponse(
  prospectName: string,
  companyName: string,
  snippet: string
): Promise<string> {
  const apiKey = getEffectiveGeminiApiKey();
  if (apiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
      const prompt = `You are Laraib Asjad, Principal Partner at Devacia (devacia.com). 
A prospective B2B client named "${prospectName}" from "${companyName}" replied to our cold outreach email with:
"${snippet}"

Write a concise, high-trust 3-sentence response:
1. Enthusiastically acknowledge their interest.
2. Directly answer their question or promise the portfolio/case study materials.
3. Propose a brief 15-minute screen share with 2 convenient times.
Sign off professionally as:
Best regards,
Laraib Asjad
Principal Partner | Devacia (devacia.com)`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text.trim();
      }
    } catch {
      // Fallback below
    }
  }

  return `Hi ${prospectName},\n\nThank you for getting back to us. We would be delighted to share the exact case studies and an interactive walkthrough for ${companyName}.\n\nAre you available for a brief 15-minute call this Thursday at 3 PM, or does Friday morning suit you better?\n\nBest regards,\nLaraib Asjad\nPrincipal Partner | Devacia (devacia.com)`;
}

