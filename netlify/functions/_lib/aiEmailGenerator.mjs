import fs from 'node:fs';
import path from 'node:path';
import { crawlWebsiteMainPages, findBusinessWebsite, gatherOnlineBusinessResearch } from './leadDiscovery.mjs';
import { captureWebsiteScreenshot } from './screenshot.mjs';
import { getIndustryProfile } from './industryProfiles.mjs';

const SIGNATURE = `Best regards,

Laraib Asjad
Founder & Technical Architect
Devacia — Digital Growth Partner
https://www.devacia.com/`;

let cachedEnvMap = null;
function getEnvVar(key) {
  if (process.env[key] && String(process.env[key]).trim()) {
    return String(process.env[key]).trim();
  }
  if (!cachedEnvMap) {
    cachedEnvMap = {};
    try {
      const envPath = path.resolve(process.cwd(), '.env');
      if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
          const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
          if (m) {
            cachedEnvMap[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
          }
        }
      }
    } catch {
      // Ignore missing .env in serverless runtime
    }
  }
  const val = cachedEnvMap[key] || '';
  if (!val || /your_|placeholder|example/i.test(val)) return '';
  return val;
}

function summarizeWhatStandOut(lead, siteAudit, pages = []) {
  const highlights = siteAudit?.story_highlights || '';
  const headings = pages.flatMap((p) => p.headings || []).filter(Boolean);
  const aboutPage = pages.find((p) => /doctor|dentist|about|story|history|family|team/i.test(`${p.label} ${p.url}`));

  if (/family|heritage|tradition|founded|since \d{4}|story|history|authentic|experience|board[- ]certified/i.test(highlights)) {
    return 'I particularly liked how you highlight your background and experience—there is real credibility behind what you have built, and your website could do an even better job bringing that trust to life online.';
  }
  if (aboutPage && aboutPage.headings?.[0]) {
    return `I liked seeing the focus on "${aboutPage.headings[0]}" across your site—there is real authenticity behind the team, though the site can do a much stronger job converting mobile visitors.`;
  }
  if (headings[0] && headings[0].length > 8 && headings[0].length < 90) {
    return `I liked the direction of your "${headings[0]}" messaging on the homepage—there's strong brand potential here, and a sharper conversion flow could showcase your services far more effectively.`;
  }
  return `There's clearly a strong local reputation behind ${lead.name} in ${lead.city}, and a sharper digital experience could present your offerings far better online.`;
}

function buildObservedGapParagraph(siteAudit, profile) {
  const gaps = [];
  if (siteAudit?.has_pdf_menus) {
    gaps.push('relies on static sections and downloadable PDFs');
  } else {
    gaps.push(`relies heavily on static content${siteAudit?.cms_platform && siteAudit.cms_platform !== 'Custom / HTML' ? ` (${siteAudit.cms_platform})` : ''}`);
  }

  const missingFeatures = [];
  if (profile.id === 'restaurants_dining') {
    if (!siteAudit?.has_online_ordering) missingFeatures.push('interactive menu / online ordering');
    if (!siteAudit?.has_online_reservation) missingFeatures.push('direct table reservations');
    if (!siteAudit?.has_catering) missingFeatures.push('a dedicated catering inquiry flow');
  } else if (profile.id === 'clinics_healthcare') {
    if (siteAudit?.doctor_page_has_booking_cta === false) {
      missingFeatures.push('a visible "Book an Appointment" button on your doctor/team page');
    } else if (!siteAudit?.has_appointment_booking) {
      missingFeatures.push('direct online appointment & consultation booking');
    }
    if (siteAudit?.services_clearly_shown === false) {
      missingFeatures.push('clear mobile treatment & service showcases');
    }
    if (!siteAudit?.has_viewport_meta) missingFeatures.push('smoother mobile responsiveness');
  } else {
    const primaryCta = profile.primaryBookingTerms?.[0] || 'online consultation or inquiry flow';
    if (!siteAudit?.has_appointment_booking && !siteAudit?.has_quote_form) {
      missingFeatures.push(`a streamlined "${primaryCta}" flow`);
    }
    if (siteAudit?.services_clearly_shown === false) {
      missingFeatures.push(`clear ${profile.label.toLowerCase()} service pages`);
    }
    if (!siteAudit?.has_viewport_meta) missingFeatures.push('smoother mobile responsiveness');
  }

  const featureNote =
    missingFeatures.length > 0
      ? `without ${missingFeatures.slice(0, 2).join(' or ')}`
      : 'with room for much smoother interactive mobile flows';

  return `I noticed during my review that the current website ${gaps.join(' ')}, ${featureNote}. There's a clear opportunity to create something much more engaging, with a modern visual design and a smoother experience for visitors browsing on their phones.`;
}

export function buildWebsiteAwareFallbackEmail(lead, capturedPages = [], siteAudit = null, angle = 'screenshot_gap', customInstruction = '') {
  const companyName = lead.name;
  const greetingName = lead.personal_name && !/team$/i.test(lead.personal_name) ? lead.personal_name : `${companyName} Team`;
  const hasWebsite = Boolean(lead.website_url && lead.website_reachable !== false);
  const isIndia = lead.country === 'India';
  const profile = getIndustryProfile(lead.industry_stack_id || lead.industry, lead.sub_industry);
  const bullets = profile.solutionBullets;

  let subject = '';
  let email_body = '';

  if (hasWebsite) {
    const opener = summarizeWhatStandOut(lead, siteAudit, capturedPages);
    const gapParagraph = buildObservedGapParagraph(siteAudit, profile);
    const customLine = customInstruction ? `\nSpecific focus worth highlighting: ${customInstruction.trim()}\n` : '';

    subject =
      angle === 'concise_executive'
        ? `Quick idea for ${companyName}'s website (${lead.city})`
        : angle === 'conversion_loss'
        ? `Mobile experience & ${profile.primaryBookingTerms?.[0] || 'bookings'} for ${companyName}`
        : `Ideas for ${companyName}'s website experience (${lead.city})`;

    if (angle === 'concise_executive') {
      email_body = `Hi ${greetingName},

I spent some time exploring ${companyName}'s website (${lead.website_url}) while researching standout ${profile.label.toLowerCase()} businesses in ${lead.city}. ${opener}

${gapParagraph}

We could elevate this with ${bullets[1].replace(/\.$/, '').toLowerCase()} and ${bullets[2].replace(/\.$/, '').toLowerCase()}.${customLine}

Would you be open to a brief conversation on how we could approach this?

${SIGNATURE}`;
    } else {
      email_body = `Hi ${greetingName},

I recently came across ${companyName} and spent some time exploring your website. ${opener}

${gapParagraph}

At Devacia, we help ${profile.label.toLowerCase()} teams build digital experiences that don't just look good but also drive measurable growth.

For ${companyName}, I'd love to explore a website upgrade that brings together:

- ${bullets[0]}
- ${bullets[1]}
- ${bullets[2]}
- ${bullets[3]}
${customLine}
The goal is to make ${companyName} easier to discover online, create a stronger first impression, and make it effortless for prospects to explore your offerings and ${profile.primaryBookingTerms?.[0] || 'connect with your team'}.

I'd love to share a few ideas for how we could approach this. Would you be open to a brief conversation?

${SIGNATURE}`;
    }
  } else {
    subject = `Building a direct digital presence for ${companyName} (${lead.city})`;
    email_body = `Hi ${greetingName},

I recently came across ${companyName} in ${lead.city} and noticed your team appears on local maps without an official interactive website listed.

Prospects searching in ${lead.city} rely heavily on their phones to review services, verify credentials, and ${profile.primaryBookingTerms?.[0] || 'reach out'}—and relying purely on map directories means losing high-intent inquiries directly to competitors.

At Devacia, we help ${profile.label.toLowerCase()} businesses build high-converting digital storefronts that turn local searches into booked pipeline.

For ${companyName}, we could put together:

- ${bullets[0]}
- ${bullets[1]}
- ${bullets[2]}
- ${bullets[3]}

I'd love to share a quick concept of how this could look for ${companyName}. Would you be open to a brief conversation?

${SIGNATURE}`;
  }

  const whatsapp_body = isIndia
    ? `Hi ${greetingName} — Laraib Asjad from Devacia (https://www.devacia.com/). I just reviewed ${companyName}'s online presence in ${lead.city} and noticed a few ways to make mobile inquiries & ${profile.primaryBookingTerms?.[0] || 'bookings'} smoother. May I share a brief breakdown?`
    : null;

  return {
    subject,
    email_body,
    whatsapp_body,
    generated_via: 'website_audit_engine',
    model_name: 'website-audit-engine',
  };
}

async function fetchScreenshotImageParts(capturedPages = []) {
  // Capture up to 4 compact images across the main crawled pages for fast Vision inspection
  const targets = [];
  if (capturedPages[0]?.url) {
    targets.push({ label: `${capturedPages[0].label} (Desktop)`, url: capturedPages[0].url, viewport: 'desktop' });
    targets.push({ label: `${capturedPages[0].label} (Mobile)`, url: capturedPages[0].url, viewport: 'mobile' });
  }
  for (const page of capturedPages.slice(1, 3)) {
    targets.push({ label: `${page.label} (Desktop)`, url: page.url, viewport: 'desktop' });
  }

  const settled = await Promise.allSettled(
    targets.map(async (t) => {
      let cap = await captureWebsiteScreenshot(t.url, t.viewport, { fullPage: true });
      if (!cap.ok || !cap.buffer || cap.buffer.length > 750000) {
        const compact = await captureWebsiteScreenshot(t.url, t.viewport, { fullPage: false });
        if (compact.ok && compact.buffer && compact.buffer.length <= 950000) {
          cap = compact;
        }
      }
      if (!cap.ok || !cap.buffer || cap.buffer.length > 1200000) return null;
      return {
        label: t.label,
        mimeType: (cap.contentType || 'image/jpeg').split(';')[0],
        data: cap.buffer.toString('base64'),
      };
    })
  );

  return settled
    .filter((r) => r.status === 'fulfilled' && r.value)
    .map((r) => r.value);
}

const DEVACIA_KNOWLEDGE_BASE = `ABOUT DEVACIA (WHO WE ARE & WHAT WE OFFER):
- Agency: Devacia — Digital Growth Partner & Web Engineering / Performance Marketing Studio (https://www.devacia.com/), led by Laraib Asjad (Founder & Technical Architect).
- Core Philosophy: We build custom digital experiences tailored to each exact industry—fixing conversion leaks, removing mobile friction, ensuring all important industry pages exist, and turning local & B2B traffic into direct bookings, consultations, quote requests, and revenue.
- Core Capabilities:
  1. Custom Conversion Websites & Zero-SEO-Loss Redesigns (replacing static builders/PDFs without losing search rankings)
  2. Speed & Core Web Vitals Optimization (fast mobile-first UX)
  3. Conversion Rate Optimization (CRO) & Funnel Leak Repair (appointment/consultation scheduling, RFQ carts, quote calculators, direct ordering, patient/client intake forms)
  4. SEO, Local Search & AI Search / GEO Visibility`;

function buildMultimodalPrompts(lead, capturedPages, siteAudit, angle, customInstruction, hasImages, onlineResearch = null) {
  const companyName = lead.name;
  const profile = getIndustryProfile(lead.industry_stack_id || lead.industry, lead.sub_industry);
  const industryLabel = profile.label;
  const hasWebsite = Boolean(lead.website_url && lead.website_reachable !== false);

  const pageDigest = capturedPages.length > 0
    ? capturedPages
        .map(
          (p, i) =>
            `[Page ${i + 1}: ${p.label} — ${p.url}]\nTitle: ${p.title || 'N/A'}\nHeadings: ${(p.headings || []).join(' | ') || 'N/A'}\nObserved CTA Buttons: ${(p.cta_buttons || []).join(', ') || 'None'}\nCopy Excerpt: ${(p.excerpt || '').slice(0, 900)}`
        )
        .join('\n\n')
    : 'No crawled HTML pages available.';

  const auditDigest = siteAudit
    ? JSON.stringify(
        {
          industry_label: siteAudit.industry_label || industryLabel,
          cms_platform: siteAudit.cms_platform,
          has_viewport_meta: siteAudit.has_viewport_meta,
          sitemap_found: siteAudit.sitemap_found,
          sitemap_total_urls: siteAudit.sitemap_total_urls,
          important_pages_present: siteAudit.important_pages_present,
          important_pages_missing: siteAudit.important_pages_missing,
          has_appointment_booking: siteAudit.has_appointment_booking,
          doctor_page_has_booking_cta: siteAudit.doctor_page_has_booking_cta,
          services_clearly_shown: siteAudit.services_clearly_shown,
          cta_buttons_found: siteAudit.cta_buttons_found,
          has_pdf_menus: siteAudit.has_pdf_menus,
          pdf_urls: siteAudit.pdf_urls,
          has_online_reservation: siteAudit.has_online_reservation,
          has_online_ordering: siteAudit.has_online_ordering,
          has_quote_form: siteAudit.has_quote_form,
          has_contact_form: siteAudit.has_contact_form,
          key_observations: siteAudit.key_observations,
        },
        null,
        2
      )
    : 'None';

  const systemPrompt = `You are Laraib Asjad, Founder & Technical Architect at Devacia — Digital Growth Partner (https://www.devacia.com/).
You write warm, deeply researched, human consultative cold outreach emails tailored strictly to the business's exact industry (${industryLabel}), its live website screenshots, full sitemap structure, crawled page text, and conversion UI checks.

${DEVACIA_KNOWLEDGE_BASE}

TARGET INDUSTRY PROFILE (${industryLabel}):
- Native Conversion Actions for this Vertical: ${profile.primaryBookingTerms.join(', ')}
- Important Website Sections Expected: ${profile.importantPageLabels.join(', ')}
- Recommended Offer Focus: ${profile.recommendedOffer}
- Tailored Value Bullets (adapt specifically to what their site actually lacks vs has):
  * ${profile.solutionBullets.join('\n  * ')}
- TERMINOLOGY GUARDRAIL: ${profile.forbiddenNote}

SCENARIO DECISION LOGIC (INSPECT THE SCREENSHOTS + SITEMAP + CRAWL SIGNALS FIRST):
- SCENARIO A (Static UI / Dated Design / Downloadable PDFs / Missing Important Pages or Primary Conversion CTA):
  1. Genuine compliment anchored in real details observed on their pages/screenshots (e.g., team/doctor credentials, specialized treatments, craftsmanship, neighborhood roots).
  2. Call out clearly what holds the site back today using real observations (e.g., missing important sitemap sections like ${(siteAudit?.important_pages_missing || []).join(', ') || 'dedicated service/booking pages'}, doctor/team page lacking a visible "${profile.primaryBookingTerms[0]}" button, downloadable PDFs, or weak mobile UX).
  3. Transition naturally ("At Devacia, we help ${industryLabel.toLowerCase()} teams build digital experiences that don't just look good but also drive growth.") and pitch a tailored 4-bullet upgrade aligned strictly with ${industryLabel}.
  4. Warm consultative close ("I'd love to share a few ideas for how we could approach this. Would you be open to a brief conversation?").

- SCENARIO B (Strong Modern Visual UI Visible in Screenshots, Missing Specific Conversion Layer):
  1. Genuinely praise their clean, modern design & branding visible in the screenshots — DO NOT criticize design if it looks sharp!
  2. Note specifically what's missing cleanly in ${industryLabel} terms (for example, while the layout looks clean and services are visible, visitors still can't ${profile.primaryBookingTerms[0]} directly from key pages without calling).
  3. Pitch adding that exact conversion & local search layer to complement their visual brand.

- SCENARIO C (No Website Found / Maps Only):
  1. Note that they already have local visibility/reputation in ${lead.city} on maps/directories, yet lack an owned interactive website.
  2. Explain briefly how local searchers convert faster when they can review offerings and ${profile.primaryBookingTerms[0]} online instead of calling competitors.
  3. Pitch launching a complete mobile-first site + ${profile.recommendedOffer}.

STRICT RULES:
1. NEVER invent details! Only cite facts, copy, nav items, sitemap sections, or UI observations ACTUALLY present in the screenshots or crawled pages. If any screenshot shows a Cloudflare / firewall / 403 / bot verification screen, IGNORE that image completely and rely solely on verified HTML/crawl data.
2. STRICT VERTICAL ACCURACY: Use ONLY vocabulary native to ${industryLabel}. ${profile.forbiddenNote}
3. Zero AI clichés ("I hope this finds you well", "digital landscape", "synergy", "elevate your brand").
4. Never mention internal system terms like "OSM", "sitemap_total_urls", or "crawled metadata" — translate findings into natural human observations (e.g., "across your 40+ pages" or "on your Doctors page").
5. Keep the exact signature:
Best regards,

Laraib Asjad
Founder & Technical Architect
Devacia — Digital Growth Partner
https://www.devacia.com/
6. International rule: WhatsApp MUST be null unless Country is "India".
7. Return strictly valid JSON: { "scenario": "A|B|C", "subject": "string", "email_body": "string", "whatsapp_body": "string | null", "visual_findings": ["string"] }`;

  const mapsLink =
    onlineResearch?.maps_url ||
    lead.maps_url ||
    (Array.isArray(lead.social_profiles)
      ? lead.social_profiles.find((s) => /maps/i.test(String(s?.platform || '')))?.url
      : '') ||
    'N/A';

  const searchResearchDigest =
    onlineResearch && (onlineResearch.search_results?.length > 0 || onlineResearch.osm_notes?.length > 0)
      ? [
          `Search Query: ${onlineResearch.query}`,
          onlineResearch.osm_notes?.length > 0 ? `Maps/OSM Directory Notes: ${onlineResearch.osm_notes.join(' | ')}` : '',
          ...(onlineResearch.search_results || []).map(
            (r, idx) => `[Result ${idx + 1}] ${r.title} (${r.url})\nSnippet: ${r.snippet || 'N/A'}`
          ),
        ]
          .filter(Boolean)
          .join('\n')
      : lead.description || 'No external search snippets returned.';

  const userPrompt = `TARGET LEAD DOSSIER:
- Business Name: ${companyName}
- Industry: ${lead.industry} -> Resolved Vertical: ${industryLabel}
- City / Country: ${lead.city}, ${lead.country}
- Address: ${lead.address || 'N/A'}
- Google Maps Listing URL: ${mapsLink}
- Rating: ${lead.rating || 'N/A'} (${lead.review_count || 0} reviews)
- Website Status: ${hasWebsite ? `Active Live Website (${lead.website_url})` : 'NO WEBSITE FOUND'}
- Strategy Angle: ${angle}${angle === 'concise_executive' ? ' (Keep shorter, 3-4 brief paragraphs + signature)' : ''}
${customInstruction ? `- Additional Focus From User: ${customInstruction}` : ''}
- Visual Screenshots Attached: ${hasImages ? 'YES — inspect all attached full-page screenshots carefully before writing!' : 'None available (use sitemap + crawled page structure & text)'}

SITEMAP & WEBSITE AUDIT SIGNALS:
${auditDigest}

ONLINE SEARCH & DIRECTORY RESEARCH SIGNALS:
${searchResearchDigest}

CRAWLED WEBSITE PAGES CONTENT (HOMEPAGE + KEY SUBPAGES):
${pageDigest}

Generate the personalized outreach JSON now.`;

  return { systemPrompt, userPrompt };
}

export async function generatePersonalizedEmailFromSite(payload = {}) {
  const inputLead = payload.lead;
  if (!inputLead || !inputLead.name) {
    return { success: false, error: 'Missing lead payload' };
  }

  const angle = payload.angle || 'screenshot_gap';
  const customInstruction = String(payload.customInstruction || '').trim();
  const forceCrawl = Boolean(payload.forceCrawl);
  const preferredProvider = payload.provider || getEnvVar('AI_PROVIDER') || 'auto';

  let resolvedUrl = inputLead.website_url || null;
  let resolvedReachable = inputLead.website_reachable;
  let capturedPages = Array.isArray(inputLead.captured_pages) ? [...inputLead.captured_pages] : [];
  let siteAudit = inputLead.site_audit || null;
  let discoveredSocials = null;
  let discoveredEmails = [];

  // 1. If website is missing, check industry-verified live web lookup once
  if (!resolvedUrl || resolvedReachable === false) {
    const searched = await findBusinessWebsite(
      inputLead.name,
      inputLead.city,
      inputLead.industry_stack_id || inputLead.industry,
      inputLead.sub_industry || ''
    );
    if (searched) {
      resolvedUrl = searched;
      resolvedReachable = true;
    }
  }

  // 2. Crawl sitemap + up to 6 key pages if we don't have fresh multi-page audit data yet
  if (resolvedUrl && (forceCrawl || capturedPages.length === 0 || !siteAudit || siteAudit.sitemap_found === undefined)) {
    const crawl = await crawlWebsiteMainPages(resolvedUrl, {
      timeoutMs: 6500,
      maxPages: 6,
      industry: inputLead.industry_stack_id || inputLead.industry,
      sub_industry: inputLead.sub_industry || '',
    });
    if (crawl.reachable) {
      resolvedUrl = crawl.finalUrl || resolvedUrl;
      resolvedReachable = true;
      capturedPages = crawl.captured_pages || [];
      siteAudit = crawl.site_audit || null;
      discoveredSocials = crawl.socials || null;
      discoveredEmails = crawl.emails || [];
    } else if (capturedPages.length === 0) {
      const isHardDead = crawl.status === 404 || crawl.status === 410;
      if (isHardDead) {
        resolvedReachable = false;
      } else if (inputLead.website_status === 'has_website') {
        resolvedReachable = true;
        capturedPages = [{ url: resolvedUrl, label: 'Homepage' }];
      } else {
        resolvedReachable = false;
      }
    }
  }

  const enrichedLead = {
    ...inputLead,
    website_url: resolvedUrl,
    website_status: resolvedUrl && resolvedReachable !== false ? 'has_website' : 'no_website',
    website_reachable: resolvedUrl ? resolvedReachable !== false : null,
    captured_pages: capturedPages,
    site_audit: siteAudit,
  };

  // 3. Grab actual full-page screenshots & online web research concurrently for multimodal synthesis
  const [imageParts, onlineResearch] = await Promise.all([
    enrichedLead.website_status === 'has_website' && capturedPages.length > 0
      ? fetchScreenshotImageParts(capturedPages)
      : Promise.resolve([]),
    gatherOnlineBusinessResearch({
      name: enrichedLead.name,
      city: enrichedLead.city,
      country: enrichedLead.country,
      industry: enrichedLead.industry_stack_id || enrichedLead.industry,
      sub_industry: enrichedLead.sub_industry || '',
      address: enrichedLead.address || '',
    }).catch(() => null),
  ]);

  const { systemPrompt, userPrompt } = buildMultimodalPrompts(
    enrichedLead,
    capturedPages,
    siteAudit,
    angle,
    customInstruction,
    imageParts.length > 0,
    onlineResearch
  );

  // 4. Route through OpenRouter Multimodal Vision (DeepSeek V4.1 Flash Vision / Qwen3-VL)
  const openRouterKey = String(payload.openRouterApiKey || getEnvVar('OPENROUTER_API_KEY') || '').trim();
  const groqKey = String(payload.groqApiKey || getEnvVar('GROQ_API_KEY') || '').trim();
  const geminiKey = String(payload.geminiApiKey || getEnvVar('GEMINI_API_KEY') || '').trim();

  if ((preferredProvider === 'openrouter' || preferredProvider === 'auto' || !geminiKey) && openRouterKey) {
    const requestedModel = payload.model || getEnvVar('OPENROUTER_MODEL');
    const orHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openRouterKey}`,
      'HTTP-Referer': 'https://www.devacia.com/',
      'X-Title': 'Devacia SignalOS',
    };

    const parseOpenRouterJson = (data) => {
      const rawText = String(data?.choices?.[0]?.message?.content || '')
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    };

    const openRouterModels = Array.from(
      new Set(
        [
          requestedModel || 'deepseek/deepseek-v4.1-flash',
          'deepseek/deepseek-v4.1-flash',
          getEnvVar('OPENROUTER_FALLBACK_MODEL') || 'qwen/qwen3-vl-30b-a3b-instruct',
        ].filter(Boolean)
      )
    );

    const visionImgs = imageParts.slice(0, 3);

    for (const orModel of openRouterModels) {
      try {
        const supportsVision = /vision|v4\.1-flash|flash-latest|vl/i.test(orModel);
        const contentParts =
          supportsVision && visionImgs.length > 0
            ? [
                { type: 'text', text: `${systemPrompt}\n\n${userPrompt}` },
                ...visionImgs.map((img) => ({
                  type: 'image_url',
                  image_url: { url: `data:${img.mimeType};base64,${img.data}` },
                })),
              ]
            : `${systemPrompt}\n\n${userPrompt}`;

        const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: orHeaders,
          body: JSON.stringify({
            model: orModel,
            max_tokens: 2500,
            temperature: 0.35,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content: contentParts }],
          }),
          signal: AbortSignal.timeout(18000),
        });
        if (orRes.ok) {
          const parsed = parseOpenRouterJson(await orRes.json());
          if (parsed?.email_body) {
            return {
              success: true,
              subject: parsed.subject || `Ideas for ${enrichedLead.name}'s website (${enrichedLead.city})`,
              email_body: parsed.email_body,
              whatsapp_body: enrichedLead.country === 'India' ? parsed.whatsapp_body || null : null,
              visual_findings: Array.isArray(parsed.visual_findings)
                ? parsed.visual_findings
                : siteAudit?.key_observations || [],
              generated_via: 'openrouter_vision',
              model_name: orModel,
              screenshots_analyzed: supportsVision ? visionImgs.length : 0,
              captured_pages: capturedPages,
              site_audit: siteAudit,
              website_url: resolvedUrl,
              website_status: enrichedLead.website_status,
              website_reachable: enrichedLead.website_reachable,
              socials: discoveredSocials,
              emails: discoveredEmails,
            };
          }
        }
      } catch (err) {
        console.warn(`[OpenRouter ${orModel}] fallback:`, err?.message || err);
      }
    }
  }

  // 5. Try Gemini Multimodal Vision -> Gemma 4
  let quotaError = false;
  let apiError = '';
  if (geminiKey) {
    const geminiModels = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemma-4-31b-it'];
    for (const modelName of geminiModels) {
      try {
        const parts = [{ text: `${systemPrompt}\n\n${userPrompt}` }];
        if (!modelName.startsWith('gemma')) {
          for (const img of imageParts) {
            parts.push({ text: `[Attached Screenshot: ${img.label}]` });
            parts.push({
              inlineData: {
                mimeType: img.mimeType,
                data: img.data,
              },
            });
          }
        }

        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts }],
              generationConfig: {
                ...(modelName.startsWith('gemma') ? {} : { responseMimeType: 'application/json' }),
                temperature: 0.35,
              },
            }),
            signal: AbortSignal.timeout(16000),
          }
        );

        if (gRes.ok) {
          const gData = await gRes.json();
          const rawText = (gData?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
          if (parsed?.email_body) {
            return {
              success: true,
              subject: parsed.subject || `Ideas for ${enrichedLead.name}'s website (${enrichedLead.city})`,
              email_body: parsed.email_body,
              whatsapp_body: enrichedLead.country === 'India' ? parsed.whatsapp_body || null : null,
              visual_findings: Array.isArray(parsed.visual_findings)
                ? parsed.visual_findings
                : siteAudit?.key_observations || [],
              generated_via: modelName.startsWith('gemma') ? 'gemma_open' : 'gemini_vision',
              model_name: modelName,
              screenshots_analyzed: imageParts.length,
              captured_pages: capturedPages,
              site_audit: siteAudit,
              website_url: resolvedUrl,
              website_status: enrichedLead.website_status,
              website_reachable: enrichedLead.website_reachable,
              socials: discoveredSocials,
              emails: discoveredEmails,
            };
          }
        } else {
          const errJson = await gRes.json().catch(() => ({}));
          apiError = errJson?.error?.message || gRes.statusText || `HTTP ${gRes.status}`;
          if (gRes.status === 429 || /quota|exhausted|resource_exhausted/i.test(apiError)) {
            quotaError = true;
          }
        }
      } catch (err) {
        apiError = err?.message || 'Gemini Vision request error';
      }
    }
  }

  // 6. Optional Groq Llama 3.3 70B text synthesis
  if (groqKey) {
    try {
      const gqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.35,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (gqRes.ok) {
        const gqData = await gqRes.json();
        const parsed = JSON.parse(gqData?.choices?.[0]?.message?.content || '{}');
        if (parsed?.email_body) {
          return {
            success: true,
            subject: parsed.subject || `Ideas for ${enrichedLead.name}'s website (${enrichedLead.city})`,
            email_body: parsed.email_body,
            whatsapp_body: enrichedLead.country === 'India' ? parsed.whatsapp_body || null : null,
            visual_findings: Array.isArray(parsed.visual_findings)
              ? parsed.visual_findings
              : siteAudit?.key_observations || [],
            generated_via: 'groq_llama',
            model_name: 'llama-3.3-70b-versatile',
            screenshots_analyzed: imageParts.length,
            captured_pages: capturedPages,
            site_audit: siteAudit,
            website_url: resolvedUrl,
            website_status: enrichedLead.website_status,
            website_reachable: enrichedLead.website_reachable,
            socials: discoveredSocials,
            emails: discoveredEmails,
          };
        }
      }
    } catch {}
  }

  // 7. Website-Aware Consultative Engine Fallback
  const fallback = buildWebsiteAwareFallbackEmail(enrichedLead, capturedPages, siteAudit, angle, customInstruction);
  return {
    success: true,
    ...fallback,
    quota_error: quotaError,
    api_error: apiError || undefined,
    visual_findings: siteAudit?.key_observations || [],
    screenshots_analyzed: imageParts.length,
    captured_pages: capturedPages,
    site_audit: siteAudit,
    website_url: resolvedUrl,
    website_status: enrichedLead.website_status,
    website_reachable: enrichedLead.website_reachable,
    socials: discoveredSocials,
    emails: discoveredEmails,
  };
}
