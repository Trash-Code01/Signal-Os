import type { Lead, TargetCountry } from '../types';
import { INDUSTRY_STACKS } from './constants';

export type SdrAngle = 'screenshot_gap' | 'conversion_loss' | 'concise_executive' | 'case_study';

export interface GeneratedPitch {
  subject: string;
  email_body: string;
  whatsapp_body?: string | null;
  generated_via: 'gemini_flash' | 'expert_sdr_engine';
  model_name: string;
  quota_error?: boolean;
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
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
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
  overrideApiKey?: string
): Promise<GeneratedPitch> {
  const stack = INDUSTRY_STACKS.find((s) => s.id === lead.industry_stack_id) || INDUSTRY_STACKS[0];
  const contactName = lead.personal_name || lead.contact_name || lead.contacts?.[0]?.name || 'there';
  const companyName = lead.name;
  const isIndia = lead.country === 'India';
  const hasWebsite = lead.website_status === 'has_website' && Boolean(lead.website_url);

  // Construct context for the AI prompt
  const auditGaps =
    lead.dossier?.digital_gaps?.join('; ') ||
    lead.detected_ui_ux_gap ||
    'Mobile quotation friction and lack of instant calculation widget';
  const priceRange = stack.currency_range[lead.country as TargetCountry] || stack.currency_range.India;

  const apiKey = overrideApiKey || getEffectiveGeminiApiKey();

  // Try calling real Gemini 2.5 Flash if API key is present
  if (apiKey) {
    try {
      const systemInstruction = `You are the Principal Commercial Director and Senior B2B SDR at Devacia (devacia.com), a high-tier digital engineering consultancy.
Your goal is to write cold emails and WhatsApp messages that sound exceptionally professional, credible, and consultative.

STRICT TONE & COPYWRITING CONSTRAINTS:
1. Anti-AI Slop: NEVER use robotic clichés like "I hope this email finds you well", "In today's fast-paced digital world", "I was blown away by your website", "synergies", or "unlock your potential".
2. Peer-to-Peer Executive Stance: Write as a high-earning technical peer diagnosing a commercial bottleneck, not a needy salesperson begging for time.
3. Brevity: Keep emails under 110 words total. Clean short paragraphs (1-2 sentences each).
4. Concrete Evidence:
   - IF HAS WEBSITE: Specifically reference the audit finding: "${auditGaps}". Point out why mobile visitors fail to convert (e.g. friction in quote requests, slow mobile LCP, or multi-step forms).
   - IF NO WEBSITE: Reference the verified listing in ${lead.city}. Point out that 68%+ of commercial buyers default to web-enabled competitors with automated instant booking/pricing portals, causing lost revenue.
5. Clear Low-Friction Call-to-Action: Offer a 90-second asynchronous diagnostic walkthrough or a 1-page sample architecture mock-up.
6. International Compliance Rule:
   - For India: Provide both an email AND a 2-sentence WhatsApp message.
   - For International (${lead.country}): WhatsApp MUST BE null. Strict Cold Email only.
7. Return strictly valid JSON format matching schema:
   {
     "subject": "string",
     "email_body": "string",
     "whatsapp_body": "string | null"
   }`;

      const userPrompt = `Generate a personalized B2B outreach pitch for:
Company: ${companyName}
Contact Person: ${contactName} (${lead.personal_title || 'Owner / Managing Director'})
Industry & Vertical: ${lead.industry} (${stack.name})
Location: ${lead.city}, ${lead.country}
Website Status: ${hasWebsite ? `Has active website (${lead.website_url})` : 'NO WEBSITE (Offline operations & local directory only)'}
Screenshot Audit Evidence: ${auditGaps}
Devacia Value Proposition: ${stack.devacia_offer} (${priceRange})
Pitch Strategy Angle: ${angle}
${customInstruction ? `User Specific Direction: ${customInstruction}` : ''}

Output ONLY valid JSON.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemInstruction}\n\n${userPrompt}` }],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.35,
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'ready');
          return {
            subject: parsed.subject || `quick observation on ${companyName}'s mobile intake (${lead.city})`,
            email_body: parsed.email_body || '',
            whatsapp_body: isIndia ? (parsed.whatsapp_body || null) : null,
            generated_via: 'gemini_flash',
            model_name: 'gemini-2.5-flash',
          };
        }
      } else {
        const errJson = await res.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || res.statusText || '';
        if (res.status === 429 || errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('exhausted')) {
          localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'quota_exhausted');
          console.warn('[Gemini AI] Quota exhausted (429). Switching status indicator to quota_exhausted.');
        } else if (res.status === 400 || res.status === 403) {
          localStorage.setItem(STORAGE_KEY_GEMINI_STATUS, 'invalid_key');
        }
      }
    } catch (err) {
      console.warn('Gemini API fetch encountered network/quota issue:', err);
    }
  }

  // Elite Senior Consultant SDR Backup Engine (Deterministic & 100% Free)
  let subject = '';
  let email_body = '';
  let whatsapp_body: string | null = null;

  if (hasWebsite) {
    if (angle === 'screenshot_gap') {
      subject = `quick observation on ${companyName}'s mobile layout (${lead.city})`;
      email_body = `Hi ${contactName},\n\nI was reviewing ${companyName}'s mobile presence while conducting an audit of high-growth ${stack.name.toLowerCase()} providers in ${lead.city}.\n\nTaking a close look at your mobile viewport, I observed that prospective buyers currently encounter friction when requesting estimates: ${auditGaps.toLowerCase()}.\n\nAt Devacia, we build bespoke, lightning-fast digital booking and interactive quotation carts that eliminate manual intake friction and routinely increase qualified inbound conversion by 35–45%.\n\nWould you be open to a 2-minute diagnostic walkthrough showing how we solved this for comparable ${stack.name.toLowerCase()} operators?\n\nBest regards,\nLaraib Asjad\nPrincipal Partner | Devacia (devacia.com)`;
    } else if (angle === 'conversion_loss') {
      subject = `mobile conversion gap at ${companyName}`;
      email_body = `Hi ${contactName},\n\nMost high-intent buyers visiting ${companyName} on a smartphone will drop off if they cannot configure an estimate or book within 30 seconds.\n\nLooking at your digital audit, your mobile intake currently requires multiple manual clicks and lacks an instant quotation trigger (${auditGaps.toLowerCase()}).\n\nWe recently rolled out our dedicated ${stack.name} platform for an industry peer, achieving a 42% lift in qualified inbound inquiries within 30 days.\n\nOpen to reviewing a 2-page visual diagnostic mock-up for ${companyName} this week?\n\nBest regards,\nLaraib Asjad\nPrincipal Partner | Devacia (devacia.com)`;
    } else if (angle === 'concise_executive') {
      subject = `${companyName} digital booking flow`;
      email_body = `Hi ${contactName},\n\nNoticed ${companyName} has a strong reputation in ${lead.city}, but mobile visitors currently have no way to request a live spec quote directly on-site.\n\nWe build custom high-speed web platforms for ${stack.name} operators with 100% code ownership. Would you be open to a 3-minute prototype demo?\n\nBest regards,\nLaraib Asjad\nPrincipal Partner | Devacia (devacia.com)`;
    } else {
      // Case study
      subject = `how ${stack.case_study} scaled inbound inquiries (${lead.city})`;
      email_body = `Hi ${contactName},\n\nReaching out because we recently deployed a dedicated booking and quote infrastructure for a business in your vertical (${stack.case_study}).\n\nLooking at ${companyName}, you could implement the exact same automated funnel to capture institutional clients in ${lead.city}.\n\nAre you free for a quick 5-minute conversation on Thursday?\n\nBest regards,\nLaraib Asjad\nPrincipal Partner | Devacia (devacia.com)`;
    }
  } else {
    // NO WEBSITE BRANCH
    subject = `establishing ${companyName}'s direct digital presence in ${lead.city}`;
    email_body = `Hi ${contactName},\n\nI came across ${companyName} via your verified business listing in ${lead.city}. You clearly run a solid operation, but I noticed you currently do not have a dedicated company website or instant booking domain.\n\nWithout an owned digital storefront, prospective high-value clients searching in ${lead.city} default to competitors with automated quote portals.\n\nDevacia engineers turnkey, lightning-fast digital storefronts with 100% code ownership in under 14 days.\n\nWould you be open to seeing a custom prototype design we prepared for ${companyName}?\n\nBest regards,\nLaraib Asjad\nPrincipal Partner | Devacia (devacia.com)`;
  }

  // India WhatsApp Rule: Strict Email only for international, WhatsApp enabled for India
  if (isIndia) {
    if (hasWebsite) {
      whatsapp_body = `Hi ${contactName} 👋 — Laraib from Devacia (devacia.com). Noticed ${companyName}'s website mobile view has a slight friction in the quotation form. May I share a quick 1-page visual prototype showing how to streamline direct inquiries?`;
    } else {
      whatsapp_body = `Hi ${contactName} 👋 — Laraib from Devacia (devacia.com). Noticed ${companyName} in ${lead.city} doesn't have an official online portal yet. We created a quick 1-page sample layout for your review — may I send it across?`;
    }
  } else {
    whatsapp_body = null;
  }

  return {
    subject,
    email_body,
    whatsapp_body,
    generated_via: 'expert_sdr_engine',
    model_name: 'gemini-2.5-flash-sdr',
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
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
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

