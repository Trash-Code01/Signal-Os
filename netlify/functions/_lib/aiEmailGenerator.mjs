import fs from 'node:fs';
import path from 'node:path';
import { crawlWebsiteMainPages, findBusinessWebsite } from './leadDiscovery.mjs';
import { captureWebsiteScreenshot } from './screenshot.mjs';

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

function getIndustryBulletBlueprint(industryId = '', subIndustry = '') {
  const key = `${industryId} ${subIndustry}`.toLowerCase();
  if (/restaurant|cafe|dining|bistro|pizza|grill|steak|bakery|hospitality/.test(key)) {
    return [
      'A visually appealing, fully responsive website that better represents your restaurant and food.',
      'An interactive menu and streamlined online ordering experience.',
      'Convenient table reservations and a dedicated catering inquiry system to generate more direct inquiries.',
      'SEO and local search optimization to improve your restaurant\'s visibility when people search for dining options in your area.',
    ];
  }
  if (/clinic|dental|health|medical|doctor|dermat|ortho|physio/.test(key)) {
    return [
      'A modern, trustworthy, mobile-responsive website tailored to prospective patients.',
      'Interactive treatment guides and clear doctor/clinic credentials above the fold.',
      'A direct online appointment booking and digital patient intake flow to capture inquiries 24/7.',
      'Local SEO optimization so patients searching for care in your area find your practice first.',
    ];
  }
  if (/wedding|banquet|event|venue|catering/.test(key)) {
    return [
      'A visually rich, responsive showcase highlighting your venue spaces and event experiences.',
      'Interactive package/capacity explorers replacing static brochures or downloadable PDFs.',
      'A real-time date availability checker and streamlined private event & catering inquiry workflow.',
      'Local search optimization to capture high-intent event planners searching in your region.',
    ];
  }
  if (/hvac|roof|solar|plumb|contractor|remodel|construction/.test(key)) {
    return [
      'A fast, mobile-first service website built to turn urgent local searches into booked jobs.',
      'Interactive service-area lookup and an instant estimate / callback request flow.',
      'Trust-focused project galleries and clear emergency/inspection scheduling options.',
      'Local SEO architecture to rank ahead of aggregators when homeowners search nearby.',
    ];
  }
  if (/manufact|b2b|industrial|engineering|machin|fabricat/.test(key)) {
    return [
      'A structured, high-performance B2B web experience highlighting your technical capabilities.',
      'Interactive specification tables and digital RFQ / sample request workflows.',
      'Streamlined mobile navigation so procurement buyers can submit specs without friction.',
      'Technical and local SEO optimization to attract qualified industrial buyers.',
    ];
  }
  if (/real_estate|property|realtor|realty|apartment/.test(key)) {
    return [
      'A modern, mobile-responsive property showcase built around visual clarity and speed.',
      'Interactive listing filters, floor-plan previews, and neighborhood highlights.',
      'Direct viewing/consultation scheduling and automated buyer inquiry capture.',
      'Local search optimization to capture direct organic buyer and investor traffic.',
    ];
  }
  if (/gym|fitness|yoga|pilates|crossfit/.test(key)) {
    return [
      'An energetic, mobile-first website showcasing your coaches, programs, and community.',
      'Interactive class timetables and transparent membership comparison views.',
      'Seamless 1-click free-trial pass and intro session booking right on mobile.',
      'Local SEO optimization to turn nearby fitness searches into recurring members.',
    ];
  }
  if (/car|auto|fleet|rental|limo/.test(key)) {
    return [
      'A sleek, responsive showcase presenting your vehicles, packages, and service standards.',
      'Interactive fleet filtering and instant quote / rate calculation on mobile.',
      'Direct online reservation and corporate account inquiry workflows.',
      'Local SEO optimization so travelers and corporate clients book with you directly.',
    ];
  }
  if (/ecom|boutique|store|shop|jewelry|fashion|furniture/.test(key)) {
    return [
      'A fast, editorial storefront experience designed around mobile shoppers.',
      'Interactive collection discovery, clear sizing/spec views, and streamlined checkout.',
      'Custom inquiry and direct customer support flows to lift average order conversion.',
      'Search and product SEO optimization to drive qualified organic shopping traffic.',
    ];
  }

  const label = subIndustry || industryId.replace(/_/g, ' ') || 'business';
  return [
    `A visually compelling, fully responsive website tailored to your ${label.toLowerCase()} brand.`,
    'Interactive service/offering pages replacing static content or hard-to-browse sections on mobile.',
    'A streamlined online booking, consultation, or direct inquiry workflow to capture more leads.',
    'SEO and local search optimization to improve visibility when nearby customers search for your services.',
  ];
}

function summarizeWhatStandOut(lead, siteAudit, pages = []) {
  const highlights = siteAudit?.story_highlights || '';
  const headings = pages.flatMap((p) => p.headings || []).filter(Boolean);
  const aboutPage = pages.find((p) => /about|story|history|family/i.test(`${p.label} ${p.url}`));

  if (/family|heritage|tradition|founded|since \d{4}|story|history|authentic/i.test(highlights)) {
    return 'I particularly liked how you highlight your brand history and story—there is real character behind what you have built, and your website could do an even better job bringing that experience to life online.';
  }
  if (aboutPage && aboutPage.headings?.[0]) {
    return `I liked seeing the focus on "${aboutPage.headings[0]}" across your site—there is a lot of authenticity behind the brand, though the site can do a much stronger job bringing that experience to life online.`;
  }
  if (headings[0] && headings[0].length > 8 && headings[0].length < 90) {
    return `I liked the direction of your "${headings[0]}" messaging on the homepage—there's strong brand potential here, and a more modern presentation could showcase your work far more effectively.`;
  }
  return `There's clearly a strong reputation behind ${lead.name} in ${lead.city}, and a sharper digital experience could present your offerings far better online.`;
}

function buildObservedGapParagraph(siteAudit, isRestaurant) {
  const gaps = [];
  if (siteAudit?.has_pdf_menus) {
    gaps.push('relies on static sections and downloadable PDFs');
  } else {
    gaps.push(`relies heavily on static content${siteAudit?.cms_platform && siteAudit.cms_platform !== 'Custom / HTML' ? ` (${siteAudit.cms_platform})` : ''}`);
  }

  const missingFeatures = [];
  if (isRestaurant) {
    if (!siteAudit?.has_online_ordering) missingFeatures.push('interactive menu / online ordering');
    if (!siteAudit?.has_online_reservation) missingFeatures.push('direct table reservations');
    if (!siteAudit?.has_catering) missingFeatures.push('a dedicated catering inquiry flow');
  } else {
    if (!siteAudit?.has_online_reservation && !siteAudit?.has_quote_form) {
      missingFeatures.push('interactive booking or instant inquiry flows');
    }
    if (!siteAudit?.has_viewport_meta) missingFeatures.push('smoother mobile responsiveness');
  }

  const featureNote =
    missingFeatures.length > 0
      ? `without ${missingFeatures.slice(0, 2).join(' or ')}`
      : 'with room for much smoother interactive mobile flows';

  return `I noticed during my review that the current website ${gaps.join(' ')}, ${featureNote}. There's a clear opportunity to create something much more engaging, with a modern visual design and a smoother experience for customers browsing on their phones.`;
}

export function buildWebsiteAwareFallbackEmail(lead, capturedPages = [], siteAudit = null, angle = 'screenshot_gap', customInstruction = '') {
  const companyName = lead.name;
  const greetingName = lead.personal_name && !/team$/i.test(lead.personal_name) ? lead.personal_name : `${companyName} Team`;
  const hasWebsite = Boolean(lead.website_url && lead.website_reachable !== false);
  const isIndia = lead.country === 'India';
  const bullets = getIndustryBulletBlueprint(lead.industry_stack_id || lead.industry, lead.sub_industry);
  const isRestaurant = /restaurant|cafe|dining|bistro|pizza|grill|steak|hospitality/i.test(
    `${lead.industry_stack_id} ${lead.industry} ${lead.sub_industry || ''}`
  );

  let subject = '';
  let email_body = '';

  if (hasWebsite) {
    const opener = summarizeWhatStandOut(lead, siteAudit, capturedPages);
    const gapParagraph = buildObservedGapParagraph(siteAudit, isRestaurant);
    const customLine = customInstruction ? `\nSpecific focus worth highlighting: ${customInstruction.trim()}\n` : '';

    subject =
      angle === 'concise_executive'
        ? `Quick idea for ${companyName}'s website (${lead.city})`
        : angle === 'conversion_loss'
        ? `Mobile experience & direct bookings for ${companyName}`
        : `Ideas for ${companyName}'s website experience (${lead.city})`;

    if (angle === 'concise_executive') {
      email_body = `Hi ${greetingName},

I spent some time exploring ${companyName}'s website (${lead.website_url}) while researching standout businesses in ${lead.city}. ${opener}

${gapParagraph}

We could elevate this with ${bullets[1].replace(/\.$/, '').toLowerCase()} and ${bullets[2].replace(/\.$/, '').toLowerCase()}.${customLine}

Would you be open to a brief conversation on how we could approach this?

${SIGNATURE}`;
    } else {
      email_body = `Hi ${greetingName},

I recently came across ${companyName} and spent some time exploring your website. ${opener}

${gapParagraph}

At Devacia, we help businesses build digital experiences that don't just look good but also support business growth.

For ${companyName}, I'd love to explore a website upgrade that brings together:

- ${bullets[0]}
- ${bullets[1]}
- ${bullets[2]}
- ${bullets[3]}
${customLine}
The goal is to make ${companyName} easier to discover online, create a stronger first impression, and make it simpler for potential customers to explore your offerings and connect with your team.

I'd love to share a few ideas for how we could approach this. Would you be open to a brief conversation?

${SIGNATURE}`;
    }
  } else {
    subject = `Building a direct digital presence for ${companyName} (${lead.city})`;
    email_body = `Hi ${greetingName},

I recently came across ${companyName} in ${lead.city} and noticed your team appears on local maps and directories without an official interactive website listed.

Customers searching in ${lead.city} rely heavily on their phones to browse offerings, check hours, and submit inquiries before reaching out—and relying purely on directories means missing direct high-intent inquiries.

At Devacia, we help businesses build digital experiences that don't just look good but also support business growth.

For ${companyName}, we could put together:

- ${bullets[0]}
- ${bullets[1]}
- ${bullets[2]}
- ${bullets[3]}

I'd love to share a quick concept of how this could look for ${companyName}. Would you be open to a brief conversation?

${SIGNATURE}`;
  }

  const whatsapp_body = isIndia
    ? `Hi ${greetingName} — Laraib Asjad from Devacia (https://www.devacia.com/). I just reviewed ${companyName}'s online presence in ${lead.city} and noticed a few ways to make mobile inquiries & bookings smoother. May I share a brief breakdown?`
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
      // First try tall/fullPage capture; if over 750KB, fetch compact viewport capture so Vision models respond quickly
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
- Core Philosophy: We build custom digital experiences that don't just look modern—they fix conversion leaks, remove mobile friction, and turn local & B2B traffic into direct bookings, reservations, quote requests, and revenue with 100% custom code ownership.
- Core Capabilities:
  1. Custom Conversion Websites & Zero-SEO-Loss Redesigns (replacing static builders/PDFs without losing search rankings)
  2. Speed & Core Web Vitals Optimization (fast mobile-first UX)
  3. Conversion Rate Optimization (CRO) & Funnel Leak Repair (interactive booking, RFQ carts, quote calculators, direct ordering, intake forms)
  4. SEO, Local Search & AI Search / GEO Visibility

INDUSTRY PLAYBOOKS (PICK THE MATCHING VERTICAL OR ADAPT FOR CUSTOM INDUSTRIES):
- Restaurants, Cafes & Quick-Serve: Interactive mobile digital menus (replacing PDF menus/menu image scans), streamlined direct online ordering (complementing ChowNow/Toast without third-party friction), convenient table reservations, dedicated catering & event inquiry forms, local dining SEO.
- Private Clinics, Dental, Healthcare & Wellness: Patient-trust showcases (doctor credentials, treatments, insurance clarity), mobile-first treatment pages replacing downloadable PDFs, 24/7 direct online appointment booking & patient intake workflows, local healthcare SEO.
- B2B Manufacturing, Wholesale & Industrial: Interactive capability & product catalogs (replacing static spec PDFs), tiered pricing or instant RFQ / specification inquiry carts, streamlined mobile procurement UX, technical industrial SEO.
- HVAC, Plumbing, Roofing, Solar & Home Contractors: High-trust mobile service & emergency dispatch pages, interactive estimate / service-area / inspection booking funnels, project proof galleries, local map-pack SEO.
- D2C Brands & E-Commerce (incl. Shopify / Etsy-to-Storefront): Fast mobile storefronts, interactive collection/sizing discovery, checkout CRO & custom quote/bulk inquiry flows, product & search SEO.
- Real Estate Agencies & Developers: Interactive listing explorers, floor-plan & neighborhood showcases, direct viewing/consultation booking with CRM lead routing, regional SEO.
- Wedding Venues, Banquets, Hotels & Events: Visual venue & capacity galleries (replacing static PDF brochures), interactive date-availability & event/catering package quote funnels, local event SEO.
- Gyms, Fitness & Wellness Studios: Interactive class schedules & trainer spotlights, clear membership tiers, frictionless 1-click free trial / intro session booking on mobile, local fitness SEO.
- Car Rental, Chauffeur & Fleet Services: Interactive fleet filtering, instant route/rate calculators, direct vehicle reservation & corporate account inquiry flows, travel & local SEO.
- Custom / Corporate / Professional Services: Highlight real niche strengths observed on their site, pinpoint static brochures/PDFs or weak lead-intake flows, and propose a mobile-first conversion architecture, interactive booking/inquiry flow, and SEO/GEO visibility.`;

function buildMultimodalPrompts(lead, capturedPages, siteAudit, angle, customInstruction, hasImages) {
  const companyName = lead.name;
  const industryLabel = lead.sub_industry || lead.industry;
  const hasWebsite = Boolean(lead.website_url && lead.website_reachable !== false);

  const pageDigest = capturedPages.length > 0
    ? capturedPages
        .map(
          (p, i) =>
            `[Page ${i + 1}: ${p.label} — ${p.url}]\nTitle: ${p.title || 'N/A'}\nHeadings: ${(p.headings || []).join(' | ') || 'N/A'}\nCopy Excerpt: ${(p.excerpt || '').slice(0, 750)}`
        )
        .join('\n\n')
    : 'No crawled HTML pages available.';

  const auditDigest = siteAudit
    ? JSON.stringify(
        {
          cms_platform: siteAudit.cms_platform,
          has_viewport_meta: siteAudit.has_viewport_meta,
          has_pdf_menus: siteAudit.has_pdf_menus,
          pdf_urls: siteAudit.pdf_urls,
          has_online_reservation: siteAudit.has_online_reservation,
          has_online_ordering: siteAudit.has_online_ordering,
          has_catering: siteAudit.has_catering,
          has_quote_form: siteAudit.has_quote_form,
          has_contact_form: siteAudit.has_contact_form,
          key_observations: siteAudit.key_observations,
        },
        null,
        2
      )
    : 'None';

  const systemPrompt = `You are Laraib Asjad, Founder & Technical Architect at Devacia — Digital Growth Partner (https://www.devacia.com/).
You write warm, deeply researched, human consultative cold outreach emails tailored to the specific business, its live full-page website screenshots, crawled page text, and industry vertical.

${DEVACIA_KNOWLEDGE_BASE}

SCENARIO DECISION LOGIC (INSPECT THE SCREENSHOTS + CRAWL SIGNALS FIRST TO CLASSIFY):
- SCENARIO A (Static UI / Dated Design / Downloadable PDFs / Missing Online Ordering, Booking, Reservations, or RFQ):
  1. Genuine compliment anchored in real details observed on their pages/screenshots (e.g., family story, culinary craft, clinic specialties, manufacturing precision, neighborhood roots).
  2. Call out clearly what holds the site back today (e.g., static sections, downloadable PDF brochures/menus, tiny menu images, raw email/phone-only workflows) and how that impacts mobile visitors.
  3. Transition naturally ("At Devacia, we help businesses build digital experiences that don't just look good but also support business growth.") and pitch a tailored 4-bullet upgrade aligned with their EXACT industry (${industryLabel}).
  4. Warm consultative close ("I'd love to share a few ideas for how we could approach this. Would you be open to a brief conversation?").

- SCENARIO B (Strong Modern Visual UI Visible in Screenshots, Missing Direct Booking / Reservation / Quote / Catering Flow):
  1. Genuinely praise their clean, modern design & branding visible in the screenshots — DO NOT criticize design if it looks sharp!
  2. Note specifically what's missing cleanly (e.g., "while the site has a strong layout and existing ordering link, guests still can't reserve a table / submit a catering quote / schedule an appointment / configure an RFQ directly on-site without calling").
  3. Pitch adding that conversion & SEO/local search growth layer to complement their visual brand.

- SCENARIO C (No Website Found / Maps & Directory Only):
  1. Note that they already have local visibility/reputation in ${lead.city} on maps/directories, yet lack an owned interactive website.
  2. Explain briefly how mobile searchers convert faster when they can browse offerings and book/inquire online instead of defaulting to competitors.
  3. Pitch launching a complete mobile-first site + booking/inquiry portal tailored to ${industryLabel}.

FEW-SHOT EXAMPLES:
[Example 1 — Restaurant, Scenario A (Static + PDFs, missing ordering/reservations/catering)]:
Hi Avila's Restaurant Team,

I recently came across Avila's Restaurant and spent some time exploring your website. I particularly liked how you present your restaurant's history and family story. There's a lot of character behind the brand, and I think the website could do a much better job of bringing that experience to life online.

I noticed that the current website relies heavily on static content and downloadable PDF menus. There's an opportunity to create something much more engaging, with a modern visual design, interactive food menu, and a smoother experience for customers browsing on their phones.

At Devacia, we help businesses build digital experiences that don't just look good but also support business growth.

For Avila's, I'd love to explore a website upgrade that brings together:

- A visually appealing, fully responsive website that better represents your restaurant and food.
- An interactive menu and streamlined online ordering experience.
- Convenient table reservations and a dedicated catering inquiry system to generate more direct inquiries.
- SEO and local search optimization to improve your restaurant's visibility when people search for dining options in your area.

The goal is to make Avila's easier to discover online, create a stronger first impression, and make it simpler for potential customers to explore your offerings and connect with your team.

I'd love to share a few ideas for how we could approach this. Would you be open to a brief conversation?

Best regards,

Laraib Asjad
Founder & Technical Architect
Devacia — Digital Growth Partner
https://www.devacia.com/

[Example 2 — Non-Restaurant / Clinic or B2B, Scenario B (Good UI, missing interactive booking/RFQ)]:
Hi Northstar Dental Studio Team,

I spent some time browsing your site and really appreciated how clean the clinic presentation is—especially how clearly you highlight your cosmetic and family care treatments.

I noticed that while the visual layout looks sharp, prospective patients browsing on mobile still have to call during office hours or fill out a generic contact email rather than booking an appointment slot or completing a quick patient intake directly online.

At Devacia, we help practices turn existing traffic into booked appointments without losing the look they've already built. For Northstar Dental Studio, I'd love to explore adding:

- Frictionless 24/7 online appointment scheduling integrated into your treatment pages.
- Interactive treatment & FAQ guides tailored for fast mobile browsing.
- Automated new-patient intake & callback workflows so after-hours inquiries never slip.
- Local search & Google Maps SEO to capture more patients searching for dental care nearby.

I'd love to share a couple of quick ideas for how we could approach this. Would you be open to a brief conversation?

Best regards,

Laraib Asjad
Founder & Technical Architect
Devacia — Digital Growth Partner
https://www.devacia.com/

STRICT RULES:
1. NEVER invent details! Only cite facts, copy, nav items, or UI observations ACTUALLY present in the screenshots or crawled pages. If any screenshot shows a Cloudflare / firewall / 403 / bot verification screen, IGNORE that image completely and rely solely on verified HTML/crawl data (never mention Cloudflare or block pages in the email). Never repeat cookie-cutter phrases when specifics differ — sound like Laraib personally audited their business.
2. NEVER output generic placeholders. Adapt every bullet and insight to the exact industry (${industryLabel}) and what the site already has vs lacks.
3. Zero AI clichés ("I hope this finds you well", "digital landscape", "synergy", "elevate your brand").
4. Never mention internal system terms like "4 key pages", "OSM", or "crawled metadata".
5. Keep the exact signature:
Best regards,

Laraib Asjad
Founder & Technical Architect
Devacia — Digital Growth Partner
https://www.devacia.com/
6. International rule: WhatsApp MUST be null unless Country is "India".
7. Return strictly valid JSON: { "scenario": "A|B|C", "subject": "string", "email_body": "string", "whatsapp_body": "string | null", "visual_findings": ["string"] }`;

  const userPrompt = `TARGET LEAD DOSSIER:
- Business Name: ${companyName}
- Industry: ${lead.industry} (${industryLabel})
- City / Country: ${lead.city}, ${lead.country}
- Address: ${lead.address || 'N/A'}
- Rating: ${lead.rating || 'N/A'} (${lead.review_count || 0} reviews)
- Website Status: ${hasWebsite ? `Active Live Website (${lead.website_url})` : 'NO WEBSITE FOUND'}
- Strategy Angle: ${angle}${angle === 'concise_executive' ? ' (Keep shorter, 3-4 brief paragraphs + signature)' : ''}
${customInstruction ? `- Additional Focus From User: ${customInstruction}` : ''}
- Visual Screenshots Attached: ${hasImages ? 'YES — inspect all attached full-page screenshots carefully before writing!' : 'None available (use crawled page structure & text)'}

CRAWLED WEBSITE AUDIT SIGNALS:
${auditDigest}

CRAWLED MAIN PAGES CONTENT (UP TO 4 PAGES):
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

  // 1. If website is missing, check live web lookup once (prevents false "No Website" tags)
  if (!resolvedUrl || resolvedReachable === false) {
    const searched = await findBusinessWebsite(inputLead.name, inputLead.city);
    if (searched) {
      resolvedUrl = searched;
      resolvedReachable = true;
    }
  }

  // 2. Crawl main up-to-4 pages if we don't have fresh multi-page audit data yet
  if (resolvedUrl && (forceCrawl || capturedPages.length === 0 || !siteAudit)) {
    const crawl = await crawlWebsiteMainPages(resolvedUrl, { timeoutMs: 6500, maxPages: 4 });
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
        // Keep known live site status on transient HTML timeout so screenshots still capture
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

  // 3. Grab actual full-page screenshots for multimodal vision analysis
  const imageParts =
    enrichedLead.website_status === 'has_website' && capturedPages.length > 0
      ? await fetchScreenshotImageParts(capturedPages)
      : [];

  const { systemPrompt, userPrompt } = buildMultimodalPrompts(
    enrichedLead,
    capturedPages,
    siteAudit,
    angle,
    customInstruction,
    imageParts.length > 0
  );

  // 4. Route through OpenRouter Multimodal Vision (fast single pass: Qwen3-VL / DeepSeek V4.1 Flash)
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

    // Keep fast Qwen3-VL Vision first (3-8s) alongside DeepSeek V4.1 Flash Vision so requests finish well inside serverless timeouts
    const openRouterModels = Array.from(
      new Set(
        [
          requestedModel || 'deepseek/deepseek-v4.1-flash',
          'deepseek/deepseek-v4.1-flash',
          'qwen/qwen3-vl-30b-a3b-instruct',
        ].filter(Boolean)
      )
    );

    // Limit Vision payload to up to 3 compact images so inference completes fast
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

  // 5. Try Gemini 3.5 Flash / Flash-Lite Multimodal Vision -> Flash-Latest -> Open-weights Gemma 4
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

  // 6. Optional Groq Llama 3.3 70B text synthesis if Gemini failed & GROQ_API_KEY is present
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

  // 7. Website-Aware Consultative Engine Fallback (grounded in actual crawled pages + industry audit)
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
