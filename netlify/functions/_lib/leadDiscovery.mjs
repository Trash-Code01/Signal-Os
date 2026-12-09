import {
  buildAccurateGoogleMapsUrl,
  getIndustryProfile,
  matchesTargetIndustry,
} from './industryProfiles.mjs';
import { filterVerifiedEmails } from './emailVerifier.mjs';

const COUNTRY_CODES = {
  India: 'IN',
  USA: 'US',
  UK: 'GB',
  Australia: 'AU',
};

const STACK_KEYWORDS = {
  b2b_manufacturing: [
    'manufacturing',
    'industrial equipment',
    'engineering',
    'machine shop',
    'metal fabrication',
    'factory',
    'precision',
  ],
  manufacturing: [
    'manufacturing',
    'industrial',
    'machinery',
    'metal fabrication',
    'engineering',
    'factory',
  ],
  clinics_healthcare: [
    'dental clinic',
    'dentist',
    'medical clinic',
    'orthodontist',
    'dermatology',
    'chiropractor',
    'physical therapy',
    'optometrist',
  ],
  healthcare: ['dental', 'clinic', 'medical', 'dentist', 'doctor', 'chiropractor', 'optometry'],
  restaurants_dining: [
    'restaurant',
    'bistro',
    'cafe',
    'grill',
    'steakhouse',
    'pizzeria',
    'diner',
    'bakery',
  ],
  hospitality: ['restaurant', 'cafe', 'dining', 'bistro', 'grill', 'pizzeria', 'bakery'],
  hvac_contractors: [
    'hvac',
    'air conditioning',
    'plumbing',
    'heating',
    'plumber',
    'cooling',
    'mechanical',
  ],
  hvac: ['hvac', 'heating', 'plumbing', 'air conditioning', 'plumber'],
  roofing_solar: ['roofing', 'solar', 'contractor', 'roofer', 'exterior', 'construction', 'remodeling'],
  roofing: ['roofing', 'solar', 'roofer', 'contractor'],
  d2c_etsy_ecommerce: [
    'boutique',
    'clothing store',
    'jewelry',
    'furniture store',
    'gift shop',
    'fashion',
    'home decor',
  ],
  ecommerce: ['boutique', 'store', 'shop', 'jewelry', 'fashion', 'furniture'],
  real_estate_developers: [
    'real estate',
    'realtor',
    'property',
    'apartments',
    'realty',
    'mortgage',
    'brokerage',
  ],
  real_estate: ['real estate', 'property', 'realtor', 'realty'],
  wedding_banquets: [
    'banquet',
    'wedding venue',
    'event space',
    'hotel',
    'catering',
    'conference center',
    'ballroom',
  ],
  events: ['banquet', 'event venue', 'catering', 'wedding'],
  gyms_fitness: [
    'gym',
    'fitness',
    'yoga studio',
    'pilates',
    'crossfit',
    'health club',
    'martial arts',
  ],
  fitness: ['gym', 'fitness', 'yoga', 'pilates', 'crossfit'],
  car_rental_fleet: [
    'car rental',
    'auto rental',
    'limousine',
    'car dealer',
    'auto repair',
    'chauffeur',
    'fleet',
  ],
  automotive: ['car rental', 'auto', 'limousine', 'car dealer', 'auto repair'],
};

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const AGGREGATOR_DOMAINS = [
  'facebook.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'youtube.com',
  'tiktok.com',
  'pinterest.com',
  'yelp.com',
  'tripadvisor.com',
  'mapquest.com',
  'yellowpages.com',
  'whitepages.com',
  'nextdoor.com',
  'foursquare.com',
  'openstreetmap.org',
  'google.com',
  'maps.google.com',
  'goo.gl',
  'apple.com',
  'bing.com',
  'duckduckgo.com',
  'yahoo.com',
  'wikipedia.org',
  'wikidata.org',
  'doordash.com',
  'ubereats.com',
  'grubhub.com',
  'postmates.com',
  'seamless.com',
  'opentable.com',
  'resy.com',
  'toasttab.com',
  'zomato.com',
  'swiggy.com',
  'justdial.com',
  'indiamart.com',
  'sulekha.com',
  'practo.com',
  'healthgrades.com',
  'zocdoc.com',
  'chamberofcommerce.com',
  'bbb.org',
  'dnb.com',
  'zoominfo.com',
  'crunchbase.com',
];

function isAggregatorHost(hostname) {
  const clean = String(hostname || '').toLowerCase().replace(/^www\./, '');
  return AGGREGATOR_DOMAINS.some((d) => clean === d || clean.endsWith(`.${d}`));
}

export function normalizeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let clean = rawUrl.trim().replace(/['"<>()\[\],;]/g, '').replace(/\.+$/, '');
  if (!clean || clean.includes('@')) return null;
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean.replace(/^\/+/, '')}`;
  }
  try {
    const parsed = new URL(clean);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    if (/\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|pdf)$/i.test(parsed.pathname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractWebsiteFromOsmTags(tags = {}) {
  const directFields = [
    tags.website,
    tags['contact:website'],
    tags.url,
    tags['brand:website'],
    tags['operator:website'],
    tags['contact:url'],
    tags['source:website'],
    tags['opening_hours:url'],
    tags.reservation,
    tags.menu,
    tags['website:menu'],
  ];

  for (const val of directFields) {
    const normalized = normalizeHttpUrl(val);
    if (normalized) {
      try {
        if (!isAggregatorHost(new URL(normalized).hostname)) return normalized;
      } catch {}
    }
  }

  // Scan descriptions, notes, comments (e.g. Maps/OSM descriptions containing URLs/domains)
  const textFields = [
    tags.description,
    tags['description:en'],
    tags.note,
    tags.comment,
    tags.inscription,
  ]
    .filter(Boolean)
    .join(' ');

  if (textFields) {
    const urlMatches =
      textFields.match(/(?:https?:\/\/|www\.)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s"'<>)]*)?/gi) ||
      textFields.match(/\b[a-zA-Z0-9-]+\.(?:com|net|org|wine|co|io|biz|us|uk|in|au|dental|clinic|health|care|restaurant|cafe)\b(?:\/[^\s"'<>)]*)?/gi) ||
      [];
    for (const raw of urlMatches) {
      const normalized = normalizeHttpUrl(raw);
      if (!normalized) continue;
      try {
        if (!isAggregatorHost(new URL(normalized).hostname)) return normalized;
      } catch {}
    }
  }

  return null;
}

function decodeHtmlEntities(str = '') {
  return String(str || '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaDescription(html = '') {
  const matches = String(html || '').matchAll(/<meta\b[^>]{1,800}>/gi);
  for (const m of matches) {
    const tag = m[0];
    if (!/\bname\s*=\s*(?:"description"|'description'|description\b)/i.test(tag)) continue;
    const contentMatch = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (contentMatch) {
      return decodeHtmlEntities(contentMatch[1] ?? contentMatch[2] ?? '');
    }
  }
  return '';
}

function extractCtaButtons(html = '') {
  const ctas = new Set();
  const matches = html.matchAll(/<(?:a|button)[^>]{0,400}>([\s\S]{1,400}?)<\/(?:a|button)>/gi);
  for (const m of matches) {
    const text = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '));
    if (!text || text.length < 3 || text.length > 65) continue;
    if (/book|appoint|consult|schedule|reserve|order|quote|estimate|rfq|call|contact|trial|inquire|get\s+started|new\s+patient|menu|services/i.test(text)) {
      ctas.add(text);
    }
  }
  return Array.from(ctas).slice(0, 20);
}

function extractPageSignals(html = '', pageUrl = '', profile = null) {
  const cleanHtml = String(html || '');
  const resolvedProfile = profile || getIndustryProfile();
  const title = decodeHtmlEntities(cleanHtml.match(/<title[^>]*>([\s\S]{0,500}?)<\/title>/i)?.[1] || '');
  const metaDesc = extractMetaDescription(cleanHtml);
  const headings = [...cleanHtml.matchAll(/<h[1-3]\b[^>]{0,300}>([\s\S]{1,500}?)<\/h[1-3]>/gi)]
    .map((m) => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' ')))
    .filter((h) => h.length > 2 && h.length < 140)
    .slice(0, 10);

  const visibleText = decodeHtmlEntities(
    cleanHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );

  const excerpt = visibleText.slice(0, 1600);
  const lowerHtml = cleanHtml.toLowerCase();
  const lowerText = visibleText.toLowerCase();
  const ctaButtons = extractCtaButtons(cleanHtml);
  const ctaBlob = `${ctaButtons.join(' ')} ${lowerText} ${lowerHtml}`;

  const pdfUrls = Array.from(
    new Set(
      [...cleanHtml.matchAll(/(?:href|src)=["']([^"']+\.pdf(?:\?[^"']*)?)["']/gi)].map((m) => {
        try {
          return new URL(m[1], pageUrl).toString();
        } catch {
          return m[1];
        }
      })
    )
  ).slice(0, 6);

  const hasViewportMeta = /<meta[^>]+name=["']viewport["']/i.test(cleanHtml);
  const hasContactForm =
    /<form[\s>]/i.test(cleanHtml) && !/search/i.test(cleanHtml.match(/<form[^>]{0,160}>/i)?.[0] || '');

  let cms = 'Custom / HTML';
  if (/wixstatic\.com|wixsite|x-wix-/i.test(lowerHtml)) cms = 'Wix';
  else if (/wp-content|wp-includes|wordpress/i.test(lowerHtml)) cms = 'WordPress';
  else if (/squarespace\.com|static1\.squarespace/i.test(lowerHtml)) cms = 'Squarespace';
  else if (/cdn\.shopify\.com|myshopify/i.test(lowerHtml)) cms = 'Shopify';
  else if (/webflow\.com|website-files/i.test(lowerHtml)) cms = 'Webflow';
  else if (/godaddy|secureserver|wsimg\.com/i.test(lowerHtml)) cms = 'GoDaddy Builder';
  else if (/weebly/i.test(lowerHtml)) cms = 'Weebly';
  else if (/getbento|bentobox/i.test(lowerHtml)) cms = 'BentoBox';

  const hasReservationSystem =
    /opentable\.com|resy\.com|exploretock\.com|sevenrooms\.com|yelp\.com\/reservations|tableagent|toasttab\.com\/reserve|reserve a table|book a table|make a reservation/i.test(
      ctaBlob
    );
  const hasOnlineOrdering =
    /order\.toasttab|toasttab\.com|chownow\.com|orderport\.net|clover\.com\/online-ordering|squareup\.com\/store|slicelife\.com|olo\.com|order online|add to cart/i.test(
      ctaBlob
    );
  const hasCatering = /catering|private events|private dining|banquet inquiry|book catering/i.test(lowerText);
  const hasQuoteCalculator = /instant quote|get a quote|request a quote|quote calculator|estimate calculator|rfq|free estimate|free inspection/i.test(
    lowerText
  );
  const hasAppointmentBooking =
    resolvedProfile.ctaPatterns.some((re) => re.test(ctaBlob)) ||
    /book\s+(?:an?\s+)?(?:appointment|consult(?:ation)?)|schedule\s+(?:an?\s+)?(?:appointment|consult(?:ation)?)|request\s+(?:an?\s+)?appointment/i.test(
      ctaButtons.join(' ')
    );
  const hasServicesShowcase =
    /services|treatments|procedures|cosmetic|implants|orthodont|capabilities|solutions|packages|menu/i.test(
      `${headings.join(' ')} ${pageUrl}`
    );

  const isDoctorOrTeamPage = /doctor|dentist|provider|practitioner|team|staff|about|physician|meet-/i.test(
    `${pageUrl} ${title} ${headings.join(' ')}`
  );
  const pageHasBookingButton =
    ctaButtons.some((btn) =>
      /book|appoint|consult|schedule|request\s+visit|reserve|quote|estimate|trial/i.test(btn)
    ) || hasAppointmentBooking;

  return {
    title,
    metaDesc,
    headings,
    excerpt,
    ctaButtons,
    pdfUrls,
    hasViewportMeta,
    hasContactForm,
    cms,
    hasReservationSystem,
    hasOnlineOrdering,
    hasCatering,
    hasQuoteCalculator,
    hasAppointmentBooking,
    hasServicesShowcase,
    isDoctorOrTeamPage,
    pageHasBookingButton,
  };
}

function classifyPageLabel(urlStr = '', anchorText = '') {
  const combined = `${urlStr} ${anchorText}`.toLowerCase();
  if (/doctor|dentist|provider|practitioner|team|staff|about|story|history|family/i.test(combined)) {
    return /doctor|dentist|provider|practitioner/i.test(combined) ? 'Doctors / Team' : 'About / Team';
  }
  if (/menu|food|drink|wine|beer|catalog|product|service|treatment|procedure|solution/i.test(combined)) {
    return /treatment|procedure|service/i.test(combined) ? 'Services / Treatments' : 'Offerings / Menu';
  }
  if (/reserv|book|table|appoint|consult|schedule|order|shop|store|rfq|quote|estimate/i.test(combined)) {
    return /appoint|consult/i.test(combined) ? 'Book Appointment' : 'Booking / Inquiry';
  }
  if (/cater|event|private|party|banquet/i.test(combined)) return 'Catering / Events';
  if (/contact|location|hours|visit|find-us/i.test(combined)) return 'Contact & Hours';
  return anchorText ? anchorText.slice(0, 28) : 'Subpage';
}

function extractMainInternalLinks(html = '', baseUrl = '') {
  let base;
  try {
    base = new URL(baseUrl);
  } catch {
    return [];
  }

  const candidates = [];
  const seen = new Set([base.href.replace(/\/+$/, '')]);
  const linkRegex = /<a[^>]{1,400}\bhref=["']([^"'#]{1,400})["'][^>]{0,400}>([\s\S]{0,400}?)<\/a>/gi;
  let m;

  while ((m = linkRegex.exec(html)) !== null) {
    const rawHref = m[1].trim();
    if (!rawHref || /^(mailto:|tel:|javascript:)/i.test(rawHref)) continue;
    let resolved;
    try {
      resolved = new URL(rawHref, base);
    } catch {
      continue;
    }
    if (!/^https?:$/i.test(resolved.protocol)) continue;
    if (resolved.hostname.replace(/^www\./, '') !== base.hostname.replace(/^www\./, '')) continue;
    if (/\.(pdf|jpg|jpeg|png|gif|svg|webp|zip|mp4)$/i.test(resolved.pathname)) continue;

    const cleanHref = `${resolved.origin}${resolved.pathname}`.replace(/\/+$/, '');
    if (!cleanHref || cleanHref === base.origin || seen.has(cleanHref)) continue;
    seen.add(cleanHref);

    const text = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '));
    const combo = `${resolved.pathname} ${text}`.toLowerCase();

    if (/privacy|terms|cookie|accessibility|cart|login|wp-login|feed|sitemap/i.test(combo)) continue;

    let priority = 10;
    if (/\/blog\/|\/news\/|\/article\/|\/tag\/|\/category\//i.test(resolved.pathname)) priority = 2;
    else if (/contact|reach-us|get-in-touch/i.test(combo)) priority = 101;
    else if (/doctor|dentist|provider|team|staff|about|story|history/i.test(combo)) priority = 100;
    else if (/service|treatment|procedure|menu|food|product|catalog|offer|capabilit/i.test(combo)) priority = 95;
    else if (/book|appoint|consult|schedule|reserv|order|cater|event|quote|rfq/i.test(combo)) priority = 92;
    else if (/location|hours/i.test(combo)) priority = 80;
    else if (resolved.pathname.split('/').filter(Boolean).length <= 2) priority = 40;

    candidates.push({
      url: resolved.toString(),
      label: classifyPageLabel(resolved.pathname, text),
      priority,
    });
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, 6);
}

function parseSitemapXmlUrls(xmlText = '') {
  const pageUrls = [];
  const childSitemaps = [];
  if (!xmlText || !xmlText.includes('<')) return { pageUrls, childSitemaps };

  const isIndex = /<sitemapindex[\s>]/i.test(xmlText);
  const locMatches = [...xmlText.matchAll(/<loc>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/loc>|<loc>\s*(https?:\/\/[^<\s]+)\s*<\/loc>/gi)];
  for (const m of locMatches) {
    const loc = (m[1] || m[2] || '').trim();
    if (!loc) continue;
    if (isIndex && /sitemap/i.test(loc)) {
      childSitemaps.push(loc);
    } else if (isIndex) {
      childSitemaps.push(loc);
    } else {
      pageUrls.push(loc);
    }
  }
  return {
    pageUrls: pageUrls.slice(0, 400),
    childSitemaps: childSitemaps.slice(0, 3),
  };
}

export async function discoverWebsiteSitemap(baseUrl = '', profile = null) {
  let origin;
  let baseHost;
  try {
    const parsed = new URL(baseUrl);
    origin = parsed.origin;
    baseHost = parsed.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return { sitemap_found: false, sitemap_url: null, sitemap_total_urls: 0, sitemap_urls: [], important_pages_present: [], important_pages_map: [], important_pages_missing: [] };
  }

  const candidates = [];
  try {
    const robotsRes = await fetch(`${origin}/robots.txt`, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(1800),
    });
    if (robotsRes.ok) {
      const txt = await robotsRes.text();
      for (const line of txt.split(/\r?\n/)) {
        const match = line.match(/^sitemap:\s*(https?:\/\/\S+)/i);
        if (match) candidates.push(match[1].trim());
      }
    }
  } catch {}

  for (const suffix of ['/sitemap.xml', '/sitemap_index.xml']) {
    const u = `${origin}${suffix}`;
    if (!candidates.includes(u)) candidates.push(u);
  }

  const visited = new Set();
  const discovered = [];
  const seenUrls = new Set();
  let sitemapUrl = null;
  const queue = candidates.slice(0, 3);

  while (queue.length > 0 && visited.size < 4 && discovered.length < 400) {
    const smUrl = queue.shift();
    if (!smUrl || visited.has(smUrl)) continue;
    visited.add(smUrl);
    try {
      const res = await fetch(smUrl, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(2200),
      });
      if (!res.ok) continue;
      const body = (await res.text()).slice(0, 450000);
      const { pageUrls, childSitemaps } = parseSitemapXmlUrls(body);
      if (pageUrls.length > 0 || childSitemaps.length > 0) {
        if (!sitemapUrl) sitemapUrl = res.url || smUrl;
        for (const child of childSitemaps) {
          if (!visited.has(child)) queue.push(child);
        }
        for (const u of pageUrls) {
          try {
            const parsedU = new URL(u);
            const h = parsedU.hostname.replace(/^www\./, '').toLowerCase();
            if (h === baseHost && !seenUrls.has(parsedU.href)) {
              seenUrls.add(parsedU.href);
              discovered.push(parsedU.href);
            }
          } catch {}
        }
      }
    } catch {}
  }

  const resolvedProfile = profile || getIndustryProfile();
  const nonBlogUrls = discovered.filter((u) => !/\/blog\/|\/news\/|\/article\/|\/tag\/|\/category\/|hello-world/i.test(u));
  const importantPresent = [];
  const importantPresentMap = [];
  const importantMissing = [];
  for (const [catName, patterns] of Object.entries(resolvedProfile.importantPageCategories || {})) {
    const hit = nonBlogUrls.find((u) => {
      try {
        const pathAndQuery = new URL(u).pathname.toLowerCase();
        return patterns.some((p) => pathAndQuery.includes(p));
      } catch {
        return patterns.some((p) => u.toLowerCase().includes(p));
      }
    });
    if (hit) {
      let shortPath = hit;
      try {
        shortPath = new URL(hit).pathname || '/';
      } catch {}
      importantPresent.push(`${catName} (${shortPath})`);
      importantPresentMap.push({ section: catName, url: hit });
    } else {
      importantMissing.push(catName);
    }
  }

  return {
    sitemap_found: Boolean(sitemapUrl),
    sitemap_url: sitemapUrl,
    sitemap_total_urls: discovered.length,
    sitemap_urls: discovered,
    important_pages_present: importantPresent,
    important_pages_map: importantPresentMap,
    important_pages_missing: importantMissing,
  };
}

function buildScreenshotProxyUrl(targetUrl, viewport = 'desktop', fullPage = true) {
  return `/api/screenshot?url=${encodeURIComponent(targetUrl)}&viewport=${viewport}${
    fullPage ? '&fullPage=1' : ''
  }`;
}

export async function findBusinessWebsite(name, city = '', industryId = '', subIndustry = '') {
  if (!name) return null;
  const profile = getIndustryProfile(industryId, subIndustry);
  const cleanTokens = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'llc', 'inc', 'restaurant', 'bistro', 'bar', 'grill', 'dental', 'clinic', 'center', 'services'].includes(w));

  const industryHint = subIndustry || (profile.id !== 'custom' ? profile.includeKeywords[0] : '');
  const searchQuery = `"${name}" ${city || ''} ${industryHint || ''}`.trim();

  // Check Nominatim /search extratags (includes description/note/website/url) + Bing <cite> in parallel
  const [nomRes, bingHtml] = await Promise.all([
    fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        `${name} ${city || ''}`.trim()
      )}&format=json&extratags=1&limit=3`,
      {
        headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
        signal: AbortSignal.timeout(2800),
      }
    )
      .then(async (r) => (r.ok ? await r.json() : []))
      .catch(() => []),
    fetch(`https://www.bing.com/search?q=${encodeURIComponent(searchQuery)}`, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(2800),
    })
      .then(async (r) => (r.ok ? await r.text() : ''))
      .catch(() => ''),
  ]);

  if (Array.isArray(nomRes)) {
    for (const item of nomRes) {
      if (industryId && !matchesTargetIndustry(industryId, subIndustry, {
        name: item?.display_name || '',
        tags: item?.extratags || {},
      })) {
        continue;
      }
      const extracted = extractWebsiteFromOsmTags(item?.extratags || {});
      if (extracted) return extracted;
    }
  }

  const candidateUrls = new Set();
  if (bingHtml) {
    for (const m of bingHtml.matchAll(/<cite[^>]*>([\s\S]*?)<\/cite>/gi)) {
      const rawCite = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, '')).split(/[›\s]/)[0];
      const norm = normalizeHttpUrl(rawCite);
      if (norm) candidateUrls.add(norm);
    }
    for (const m of bingHtml.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)) {
      const decodedUrl = decodeBingTargetUrl(m[1]);
      if (decodedUrl) candidateUrls.add(decodedUrl);
    }
  }

  const probeDeadline = Date.now() + 4500;
  let probeCount = 0;
  for (const raw of candidateUrls) {
    if (probeCount >= 3 || Date.now() > probeDeadline) break;
    const norm = normalizeHttpUrl(raw);
    if (!norm) continue;
    try {
      const u = new URL(norm);
      if (isAggregatorHost(u.hostname)) continue;
      if (/^(r\.|aclick|login|accounts|support|schemas|cdn|static)/i.test(u.hostname)) continue;
      const hostAndPath = `${u.hostname} ${u.pathname}`.toLowerCase();
      const tokenMatches = cleanTokens.filter((t) => hostAndPath.includes(t));
      const acronym = String(name)
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0]?.toLowerCase() || '')
        .join('');
      const hasStrongDomainMatch =
        cleanTokens.length >= 2
          ? tokenMatches.length >= 2
          : tokenMatches.length >= 1 || (acronym.length >= 3 && u.hostname.toLowerCase().includes(acronym.slice(0, 3)));
      if (!hasStrongDomainMatch && tokenMatches.length === 0) continue;

      probeCount += 1;
      const probe = await fetch(u.origin, {
        method: 'GET',
        redirect: 'follow',
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(2200),
      });
      if (probe.status < 500 && probe.status !== 404 && probe.status !== 410) {
        const htmlSample = (await probe.text()).slice(0, 20000);
        const pageTitle = decodeHtmlEntities(htmlSample.match(/<title[^>]*>([\s\S]{0,500}?)<\/title>/i)?.[1] || '');
        const pageDesc = extractMetaDescription(htmlSample);
        const siteText = `${u.hostname} ${pageTitle} ${pageDesc}`.toLowerCase();
        // Verify business identity match (at least 2 name tokens or full distinctive name if short)
        const siteTokenHits = cleanTokens.filter((t) => siteText.includes(t)).length;
        if (cleanTokens.length >= 2 && siteTokenHits < 2 && tokenMatches.length < 2) {
          continue;
        }
        if (
          industryId &&
          !matchesTargetIndustry(industryId, subIndustry, {
            name: pageTitle || u.hostname,
            description: `${pageDesc} ${u.hostname}`,
            requirePositiveMatch: true,
          })
        ) {
          continue;
        }
        return probe.url || u.origin;
      }
    } catch {}
  }

  return null;
}

function decodeBingTargetUrl(rawUrl = '') {
  try {
    const clean = decodeHtmlEntities(rawUrl);
    const parsed = new URL(clean);
    if (/bing\.com$/i.test(parsed.hostname) && parsed.pathname.startsWith('/ck/')) {
      const uParam = parsed.searchParams.get('u');
      if (uParam && uParam.startsWith('a1')) {
        const b64 = uParam.slice(2).replace(/-/g, '+').replace(/_/g, '/');
        const decoded = Buffer.from(b64, 'base64').toString('utf8');
        if (/^https?:\/\//i.test(decoded)) return decoded;
      }
    }
    return clean;
  } catch {
    return rawUrl;
  }
}

/**
 * Gather online search snippets (Bing) and OSM directory metadata for personalization context.
 */
export async function gatherOnlineBusinessResearch({
  name = '',
  city = '',
  country = '',
  industry = '',
  sub_industry = '',
  address = '',
  lat = null,
  lon = null,
} = {}) {
  const cleanName = String(name || '').trim();
  const profile = getIndustryProfile(industry, sub_industry);
  const industryHint = sub_industry || (profile.id !== 'custom' ? profile.includeKeywords[0] : '');
  const query = `${cleanName} ${city || ''} ${industryHint || ''}`.trim();
  const maps_url = buildAccurateGoogleMapsUrl({ name: cleanName, address, city, country, lat, lon });

  if (!cleanName) {
    return { query, maps_url, osm_notes: [], search_results: [] };
  }

  const nameTokens = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'llc', 'inc', 'ltd'].includes(w));

  const [nomRes, bingHtml] = await Promise.all([
    fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        `${cleanName} ${city || ''} ${country || ''}`.trim()
      )}&format=json&extratags=1&limit=2`,
      {
        headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
        signal: AbortSignal.timeout(2500),
      }
    )
      .then(async (r) => (r.ok ? await r.json() : []))
      .catch(() => []),
    fetch(`https://www.bing.com/search?q=${encodeURIComponent(query)}&setlang=en-US`, {
      headers: {
        ...BROWSER_HEADERS,
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(2600),
    })
      .then(async (r) => (r.ok ? await r.text() : ''))
      .catch(() => ''),
  ]);

  const osm_notes = [];
  if (Array.isArray(nomRes)) {
    for (const item of nomRes) {
      const tags = item?.extratags || {};
      const parts = [
        item?.type ? `category=${item.type}` : '',
        tags.cuisine ? `cuisine=${tags.cuisine}` : '',
        tags['healthcare:speciality'] ? `speciality=${tags['healthcare:speciality']}` : '',
        tags.opening_hours ? `hours=${tags.opening_hours}` : '',
        tags.description || tags['description:en'] || '',
      ].filter(Boolean);
      if (parts.length > 0) osm_notes.push(parts.join('; '));
    }
  }

  const search_results = [];
  if (bingHtml) {
    const sections = bingHtml.split(/<li[^>]+class=["'][^"']*b_algo[^"']*["'][^>]*>/i).slice(1, 10);
    for (const chunk of sections) {
      const h2Match = chunk.match(/<h2[^>]*>[\s\S]*?<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
      if (!h2Match) continue;
      const url = decodeBingTargetUrl(h2Match[1]);
      const title = decodeHtmlEntities(h2Match[2].replace(/<[^>]+>/g, ' '));
      const pMatch =
        chunk.match(/<p[^>]*class=["'][^"']*b_lineclamp[^"']*["'][^>]*>([\s\S]*?)<\/p>/i) ||
        chunk.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      const snippet = pMatch
        ? decodeHtmlEntities(pMatch[1].replace(/<[^>]+>/g, ' ')).slice(0, 260)
        : '';
      const combinedLower = `${title} ${url} ${snippet}`.toLowerCase();
      if (/google\.(com|co\.\w+)/i.test(url) && !combinedLower.includes('maps')) continue;
      if (nameTokens.length > 0 && !nameTokens.some((tok) => combinedLower.includes(tok))) continue;
      if (title && (snippet || url)) {
        search_results.push({ title, url, snippet });
      }
      if (search_results.length >= 5) break;
    }
  }

  return {
    query,
    maps_url,
    osm_notes: osm_notes.slice(0, 2),
    search_results,
  };
}

function decodeCfEmail(hex = '') {
  try {
    const clean = String(hex || '').trim();
    if (!/^[0-9a-fA-F]{4,}$/.test(clean)) return null;
    const key = parseInt(clean.slice(0, 2), 16);
    let out = '';
    for (let i = 2; i + 1 < clean.length; i += 2) {
      out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16) ^ key);
    }
    return out.includes('@') ? out.toLowerCase() : null;
  } catch {
    return null;
  }
}

const SCRAPE_EXCLUDED_EMAIL_DOMAINS = new Set([
  'example.com', 'example.org', 'example.net', 'domain.com', 'email.com',
  'test.com', 'yourdomain.com', 'yoursite.com', 'company.com', 'business.com',
  'sentry.io', 'wixpress.com', 'wix.com', 'squarespace.com', 'wordpress.org',
  'wordpress.com', 'godaddy.com', 'secureserver.net', 'toasttab.com',
  'chownow.com', 'bentobox.com', 'getbento.com', 'opentable.com', 'resy.com',
  'doordash.com', 'ubereats.com', 'grubhub.com', 'shopify.com', 'myshopify.com',
  'schema.org', 'w3.org', 'google.com', 'gstatic.com', 'facebook.com',
]);

const SCRAPE_EXCLUDED_LOCAL_PARTS = new Set([
  'noreply', 'no-reply', 'donotreply', 'do-not-reply', 'mailer-daemon',
  'postmaster', 'user', 'example', 'yourname', 'name', 'filler', 'placeholder',
]);

function isCandidateEmailClean(raw = '') {
  let clean = decodeHtmlEntities(String(raw || ''))
    .trim()
    .toLowerCase()
    .replace(/^mailto:/i, '')
    .split('?')[0]
    .replace(/^%20+|%20+$/gi, '')
    .replace(/^[<>"'.,;:\s]+|[<>"'.,;:\s]+$/g, '');
  try {
    clean = decodeURIComponent(clean).trim().toLowerCase();
  } catch {}
  if (!clean || !clean.includes('@') || clean.length > 254 || clean.includes('..')) return null;
  if (/\.(png|jpg|jpeg|svg|webp|gif|ico|pdf|css|js)$/i.test(clean)) return null;
  const [local, domain] = clean.split('@');
  if (!local || !domain || !domain.includes('.')) return null;
  if (SCRAPE_EXCLUDED_LOCAL_PARTS.has(local)) return null;
  if (SCRAPE_EXCLUDED_EMAIL_DOMAINS.has(domain)) return null;
  return clean;
}

function getRootDomain(hostOrUrl = '') {
  try {
    const h = hostOrUrl.includes('://') ? new URL(hostOrUrl).hostname : String(hostOrUrl);
    const parts = h.toLowerCase().replace(/^www\./, '').split('.');
    return parts.length >= 2 ? parts.slice(-2).join('.') : h.toLowerCase();
  } catch {
    return '';
  }
}

function extractSocialAndContactsFromHtml(html = '', siteUrl = '') {
  const cleanHtml = String(html || '');
  const siteRootDomain = getRootDomain(siteUrl);

  const matchSocial = (regex, ignoredSegments = []) => {
    const matches = cleanHtml.match(regex) || [];
    for (const raw of matches) {
      const cleaned = raw.replace(/[)"'<>\\,;]+$/, '');
      const lower = cleaned.toLowerCase();
      if (ignoredSegments.some((seg) => lower.includes(seg))) continue;
      return cleaned;
    }
    return null;
  };

  const instagram = matchSocial(
    /https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9._-]+/gi,
    ['/p/', '/reel/', '/explore/', '/stories/', '/accounts/', '/share']
  );
  const facebook = matchSocial(
    /https?:\/\/(?:www\.)?facebook\.com\/[a-zA-Z0-9._/-]+/gi,
    ['/sharer', '/share.php', '/tr?', '/plugins/', '/dialog/']
  );
  const linkedin = matchSocial(
    /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._-]+/gi,
    ['/sharing/', '/shareArticle']
  );
  const twitter = matchSocial(
    /https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+/gi,
    ['/intent/', '/share', '/home', '/search', '/hashtag']
  );

  const emailMatches = new Set();
  const addEmail = (raw) => {
    const valid = isCandidateEmailClean(raw);
    if (valid) emailMatches.add(valid);
  };

  // 1. Direct mailto links (with HTML entity + URL-encoding decoding)
  const mailtoRegex = /mailto:([^"'<>?\s]+)/gi;
  let m;
  while ((m = mailtoRegex.exec(cleanHtml)) !== null) {
    addEmail(m[1]);
  }

  // 2. Cloudflare obfuscated emails (data-cfemail & /cdn-cgi/l/email-protection#)
  for (const cf of cleanHtml.matchAll(/data-cfemail=["']([0-9a-fA-F]+)["']/gi)) {
    const decoded = decodeCfEmail(cf[1]);
    if (decoded) addEmail(decoded);
  }
  for (const cf of cleanHtml.matchAll(/\/cdn-cgi\/l\/email-protection#([0-9a-fA-F]+)/gi)) {
    const decoded = decodeCfEmail(cf[1]);
    if (decoded) addEmail(decoded);
  }

  // 3. Structured JSON-LD business contact fields ("email", "telephone")
  let structuredPhone = '';
  for (const ld of cleanHtml.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const block = ld[1] || '';
    for (const em of block.matchAll(/"email"\s*:\s*"([^"]+)"/gi)) {
      addEmail(em[1]);
    }
    if (!structuredPhone) {
      const telMatch = block.match(/"telephone"\s*:\s*"([^"]+)"/i);
      if (telMatch?.[1]) structuredPhone = telMatch[1].trim();
    }
  }

  // 4. Visible body text emails (with &#64; entity normalization)
  const textWithoutScripts = decodeHtmlEntities(
    cleanHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#0*64;|&#x0*40;/gi, '@')
      .replace(/&#0*46;|&#x0*2e;/gi, '.')
  );
  const textEmailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  while ((m = textEmailRegex.exec(textWithoutScripts)) !== null) {
    addEmail(m[0]);
  }

  // Rank same-domain business emails first, then common webmail, then other domains
  const WEBMAIL = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'aol.com']);
  const sortedEmails = Array.from(emailMatches).sort((a, b) => {
    const aDomain = getRootDomain(a.split('@')[1]);
    const bDomain = getRootDomain(b.split('@')[1]);
    const aScore = aDomain === siteRootDomain ? 3 : WEBMAIL.has(aDomain) ? 2 : 1;
    const bScore = bDomain === siteRootDomain ? 3 : WEBMAIL.has(bDomain) ? 2 : 1;
    return bScore - aScore;
  });

  // Extract phone from tel: links, JSON-LD, or visible text
  let phone = '';
  const telHref = cleanHtml.match(/href=["']tel:([^"']+)["']/i)?.[1];
  if (telHref) {
    const cleanedTel = decodeURIComponent(telHref).replace(/[^\d+\-().\s]/g, '').trim();
    if (cleanedTel.replace(/\D/g, '').length >= 7) phone = cleanedTel;
  }
  if (!phone && structuredPhone && structuredPhone.replace(/\D/g, '').length >= 7) {
    phone = structuredPhone;
  }
  if (!phone) {
    const visiblePhone = textWithoutScripts.match(
      /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/
    );
    if (visiblePhone?.[0]) phone = visiblePhone[0].trim();
  }

  return {
    socials: { instagram, facebook, linkedin, twitter },
    emails: sortedEmails.slice(0, 10),
    phone,
  };
}

function buildIndustryObservations({
  profile,
  sitemapInfo,
  homeSignals,
  allPdfs,
  hasReservationSystem,
  hasOnlineOrdering,
  hasCatering,
  hasQuoteCalculator,
  hasAppointmentBooking,
  hasServicesShowcase,
  doctorPagesMissingBooking,
  doctorPagesWithBooking,
}) {
  const obs = [];
  const isRestaurant = profile.id === 'restaurants_dining';
  const isMedical = profile.id === 'clinics_healthcare';
  const isTrades = profile.id === 'hvac_contractors' || profile.id === 'roofing_solar';
  const isB2b = profile.id === 'b2b_manufacturing';

  if (sitemapInfo.sitemap_found) {
    const presentCount = sitemapInfo.important_pages_present.length;
    const missing = sitemapInfo.important_pages_missing;
    obs.push(
      missing.length > 0
        ? `Sitemap scan found ${sitemapInfo.sitemap_total_urls} total pages (${presentCount} core sections present; missing: ${missing.join(', ')})`
        : `Sitemap scan mapped ${sitemapInfo.sitemap_total_urls} total pages with core ${profile.label.toLowerCase()} sections present`
    );
  }

  if (allPdfs.size > 0) {
    obs.push(
      `Relies on downloadable PDF files (${allPdfs.size} PDF link${allPdfs.size > 1 ? 's' : ''}) instead of interactive mobile pages`
    );
  }

  if (isMedical) {
    if (doctorPagesMissingBooking.length > 0) {
      obs.push(
        `Doctor / team page (${doctorPagesMissingBooking[0]}) does not display a visible "Book an Appointment" or consultation button`
      );
    } else if (doctorPagesWithBooking.length > 0) {
      obs.push(`Doctor / team page includes an appointment booking CTA (${doctorPagesWithBooking[0]})`);
    }
    if (!hasAppointmentBooking) {
      obs.push('No direct "Book an Appointment" or online consultation scheduling flow detected across main pages');
    }
    if (!hasServicesShowcase) {
      obs.push('Dental / clinical services & treatments are not clearly structured in primary navigation');
    }
  } else if (isRestaurant) {
    if (!hasReservationSystem) obs.push('No direct table reservation flow (OpenTable/Resy/on-site booking) detected');
    if (!hasOnlineOrdering) obs.push('No streamlined self-serve online ordering flow detected');
    if (!hasCatering) obs.push('No dedicated interactive catering or private-dining inquiry funnel found');
  } else if (isTrades) {
    if (!hasQuoteCalculator && !hasAppointmentBooking) {
      obs.push(`No instant ${profile.primaryBookingTerms[0]} or automated estimate request flow detected`);
    }
    if (!hasServicesShowcase) {
      obs.push(`Core ${profile.label.toLowerCase()} service pages are thin or missing from navigation`);
    }
  } else if (isB2b) {
    if (!hasQuoteCalculator) {
      obs.push('No interactive RFQ / technical specification inquiry flow detected');
    }
    if (!hasServicesShowcase) {
      obs.push('Capabilities or product catalog pages are not prominently structured for mobile buyers');
    }
  } else {
    if (!hasAppointmentBooking && !hasQuoteCalculator) {
      obs.push(`No streamlined "${profile.primaryBookingTerms[0]}" or interactive lead-capture flow detected`);
    }
    if (!hasServicesShowcase) {
      obs.push(`Key ${profile.label.toLowerCase()} offerings are not clearly organized across dedicated pages`);
    }
  }

  if (!hasViewportMetaSafe(homeSignals)) {
    obs.push('Missing responsive mobile viewport optimization');
  }

  if (obs.length === 0) {
    obs.push(`Built on ${homeSignals.cms}; visual layout & mobile conversion funnel can be modernized for ${profile.label.toLowerCase()}`);
  }
  return obs;
}

async function readHtmlLimited(res, maxBytes = 320000) {
  try {
    if (!res.body || typeof res.body.getReader !== 'function') {
      return (await res.text()).slice(0, maxBytes);
    }
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      const take = Math.min(value.byteLength, maxBytes - total);
      chunks.push(take === value.byteLength ? value : value.subarray(0, take));
      total += take;
      if (total >= maxBytes) {
        reader.cancel().catch(() => {});
        break;
      }
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(merged);
  } catch {
    return '';
  }
}

async function mapWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      try {
        results[idx] = { status: 'fulfilled', value: await fn(items[idx], idx) };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  });
  await Promise.all(workers);
  return results;
}

export async function crawlWebsiteMainPages(rawUrl, options = {}) {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return { reachable: false, error: 'Invalid URL format', captured_pages: [] };
  }

  const profile = getIndustryProfile(options.industry || options.industry_stack_id || '', options.sub_industry || '');
  const timeoutMs = Number(options.timeoutMs || 4200);
  const subTimeoutMs = Number(options.subTimeoutMs || 2600);
  const maxPages = Math.min(Math.max(1, Number(options.maxPages || 6)), 8);
  const skipSitemap = Boolean(options.skipSitemap);

  const fetchHtml = async (url, ms) => {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(ms),
      });
      const isLive = res.status < 500 && res.status !== 404 && res.status !== 410;
      if (!isLive) return { ok: false, status: res.status };
      const ctype = res.headers.get('content-type') || '';
      let html = '';
      if (ctype.includes('text/html') && res.status < 400) {
        html = await readHtmlLimited(res, 320000);
      } else {
        res.body?.cancel?.().catch(() => {});
      }
      return { ok: true, status: res.status, finalUrl: res.url || url, html };
    } catch (err) {
      return { ok: false, error: err?.cause?.code || err?.message || 'Site unreachable' };
    }
  };

  // Run Homepage fetch (+ Sitemap scan unless fastDiscovery skipped it) in parallel
  const emptySitemap = {
    sitemap_found: false,
    sitemap_url: null,
    sitemap_total_urls: 0,
    sitemap_urls: [],
    important_pages_present: [],
    important_pages_map: [],
    important_pages_missing: [],
  };
  const [firstHomeRes, sitemapInfo] = await Promise.all([
    fetchHtml(normalized, timeoutMs),
    skipSitemap ? Promise.resolve(emptySitemap) : discoverWebsiteSitemap(normalized, profile),
  ]);

  let homeRes = firstHomeRes;
  if (!homeRes.ok && normalized.startsWith('https://')) {
    homeRes = await fetchHtml(normalized.replace(/^https:\/\//i, 'http://'), 2800);
  }
  if (!homeRes.ok) {
    return {
      reachable: false,
      status: homeRes.status,
      error: homeRes.error || (homeRes.status ? `HTTP ${homeRes.status}` : 'Site unreachable'),
      captured_pages: [],
    };
  }

  const finalHomeUrl = homeRes.finalUrl || normalized;
  const homeContacts = extractSocialAndContactsFromHtml(homeRes.html, finalHomeUrl);
  const homeSignals = extractPageSignals(homeRes.html, finalHomeUrl, profile);

  const capturedPages = [
    {
      url: finalHomeUrl,
      label: 'Homepage',
      title: homeSignals.title,
      headings: homeSignals.headings,
      excerpt: homeSignals.excerpt,
      cta_buttons: homeSignals.ctaButtons,
      has_booking_cta: homeSignals.pageHasBookingButton,
      desktop_screenshot_url: buildScreenshotProxyUrl(finalHomeUrl, 'desktop', true),
      mobile_screenshot_url: buildScreenshotProxyUrl(finalHomeUrl, 'mobile', true),
      captured_at: new Date().toISOString(),
    },
  ];

  // Combine important sitemap pages + nav internal links (deduplicated)
  const navLinks = extractMainInternalLinks(homeRes.html, finalHomeUrl);
  const candidateLinksMap = new Map();
  const homeNorm = finalHomeUrl.replace(/\/+$/, '');

  for (const item of sitemapInfo.important_pages_map || []) {
    if (!item?.url) continue;
    const cleanU = item.url.replace(/\/+$/, '');
    if (cleanU !== homeNorm && !candidateLinksMap.has(cleanU)) {
      candidateLinksMap.set(cleanU, {
        url: item.url,
        label: classifyPageLabel(item.url, item.section),
        priority: 98,
      });
    }
  }
  for (const link of navLinks) {
    const cleanU = link.url.replace(/\/+$/, '');
    if (cleanU !== homeNorm && !candidateLinksMap.has(cleanU)) {
      candidateLinksMap.set(cleanU, link);
    }
  }

  const subLinks =
    maxPages > 1
      ? Array.from(candidateLinksMap.values())
          .sort((a, b) => (b.priority || 0) - (a.priority || 0))
          .slice(0, maxPages - 1)
      : [];

  const allEmails = new Set(homeContacts.emails);
  const mergedSocials = { ...homeContacts.socials };
  let extractedPhone = homeContacts.phone || '';
  const allPdfs = new Set(homeSignals.pdfUrls);
  const allCtaButtons = new Set(homeSignals.ctaButtons);
  const doctorPagesMissingBooking = [];
  const doctorPagesWithBooking = [];

  if (homeSignals.isDoctorOrTeamPage) {
    if (homeSignals.pageHasBookingButton) doctorPagesWithBooking.push(finalHomeUrl);
    else doctorPagesMissingBooking.push(finalHomeUrl);
  }

  let hasReservationSystem = homeSignals.hasReservationSystem;
  let hasOnlineOrdering = homeSignals.hasOnlineOrdering;
  let hasCatering = homeSignals.hasCatering;
  let hasQuoteCalculator = homeSignals.hasQuoteCalculator;
  let hasAppointmentBooking = homeSignals.hasAppointmentBooking;
  let hasServicesShowcase = homeSignals.hasServicesShowcase;
  let hasContactForm = homeSignals.hasContactForm;
  const storyParts = [];
  if (homeSignals.metaDesc) storyParts.push(homeSignals.metaDesc);
  if (homeSignals.excerpt) storyParts.push(homeSignals.excerpt.slice(0, 500));

  if (subLinks.length > 0) {
    const subResults = await Promise.allSettled(
      subLinks.map(async (link) => {
        const res = await fetchHtml(link.url, subTimeoutMs);
        return { link, res };
      })
    );

    for (const r of subResults) {
      if (r.status !== 'fulfilled' || !r.value.res.ok) continue;
      const { link, res } = r.value;
      const pageUrl = res.finalUrl || link.url;
      const subSignals = extractPageSignals(res.html, pageUrl, profile);
      const subContacts = extractSocialAndContactsFromHtml(res.html, pageUrl);

      subContacts.emails.forEach((e) => allEmails.add(e));
      if (!extractedPhone && subContacts.phone) extractedPhone = subContacts.phone;
      if (!mergedSocials.instagram && subContacts.socials.instagram) mergedSocials.instagram = subContacts.socials.instagram;
      if (!mergedSocials.facebook && subContacts.socials.facebook) mergedSocials.facebook = subContacts.socials.facebook;
      if (!mergedSocials.linkedin && subContacts.socials.linkedin) mergedSocials.linkedin = subContacts.socials.linkedin;
      if (!mergedSocials.twitter && subContacts.socials.twitter) mergedSocials.twitter = subContacts.socials.twitter;

      subSignals.pdfUrls.forEach((p) => allPdfs.add(p));
      subSignals.ctaButtons.forEach((b) => allCtaButtons.add(b));
      if (subSignals.hasReservationSystem) hasReservationSystem = true;
      if (subSignals.hasOnlineOrdering) hasOnlineOrdering = true;
      if (subSignals.hasCatering) hasCatering = true;
      if (subSignals.hasQuoteCalculator) hasQuoteCalculator = true;
      if (subSignals.hasAppointmentBooking) hasAppointmentBooking = true;
      if (subSignals.hasServicesShowcase) hasServicesShowcase = true;
      if (subSignals.hasContactForm) hasContactForm = true;

      if (subSignals.isDoctorOrTeamPage) {
        if (subSignals.pageHasBookingButton) doctorPagesWithBooking.push(pageUrl);
        else doctorPagesMissingBooking.push(pageUrl);
      }

      if (/doctor|dentist|about|story|history|family|team/i.test(`${link.label} ${pageUrl}`) && subSignals.excerpt) {
        storyParts.unshift(`${link.label}: ${subSignals.excerpt.slice(0, 450)}`);
      }

      capturedPages.push({
        url: pageUrl,
        label: link.label,
        title: subSignals.title,
        headings: subSignals.headings,
        excerpt: subSignals.excerpt,
        cta_buttons: subSignals.ctaButtons,
        has_booking_cta: subSignals.pageHasBookingButton,
        desktop_screenshot_url: buildScreenshotProxyUrl(pageUrl, 'desktop', true),
        mobile_screenshot_url: buildScreenshotProxyUrl(pageUrl, 'mobile', true),
        captured_at: new Date().toISOString(),
      });
    }
  }

  // Verify discovered emails through free DNS MX + Disify deliverability checks
  const { verified: verifiedEmails, rejected: rejectedEmails } =
    options.skipEmailVerification === true
      ? { verified: Array.from(allEmails).slice(0, 8), rejected: [] }
      : await filterVerifiedEmails(Array.from(allEmails));

  const keyObservations = buildIndustryObservations({
    profile,
    sitemapInfo,
    homeSignals,
    allPdfs,
    hasReservationSystem,
    hasOnlineOrdering,
    hasCatering,
    hasQuoteCalculator,
    hasAppointmentBooking,
    hasServicesShowcase,
    doctorPagesMissingBooking,
    doctorPagesWithBooking,
  });

  const site_audit = {
    cms_platform: homeSignals.cms,
    industry_label: profile.label,
    has_viewport_meta: homeSignals.hasViewportMeta,
    has_pdf_menus: allPdfs.size > 0,
    pdf_urls: Array.from(allPdfs),
    has_online_reservation: hasReservationSystem,
    has_online_ordering: hasOnlineOrdering,
    has_catering: hasCatering,
    has_quote_form: hasQuoteCalculator,
    has_contact_form: hasContactForm,
    has_appointment_booking: hasAppointmentBooking,
    services_clearly_shown: hasServicesShowcase,
    doctor_page_has_booking_cta:
      doctorPagesWithBooking.length > 0 ? true : doctorPagesMissingBooking.length > 0 ? false : null,
    cta_buttons_found: Array.from(allCtaButtons).slice(0, 15),
    sitemap_found: sitemapInfo.sitemap_found,
    sitemap_url: sitemapInfo.sitemap_url,
    sitemap_total_urls: sitemapInfo.sitemap_total_urls,
    important_pages_present: sitemapInfo.important_pages_present,
    important_pages_missing: sitemapInfo.important_pages_missing,
    pages_crawled: capturedPages.length,
    story_highlights: storyParts.join(' | ').slice(0, 1100),
    page_titles: capturedPages.map((p) => `${p.label}: ${p.title || p.url}`),
    key_observations: keyObservations,
  };

  return {
    reachable: true,
    status: homeRes.status,
    finalUrl: finalHomeUrl,
    socials: mergedSocials,
    emails: verifiedEmails.slice(0, 8),
    phone: extractedPhone || '',
    rejected_emails: rejectedEmails,
    captured_pages: capturedPages,
    site_audit,
  };
}

function hasViewportMetaSafe(signals) {
  return signals?.hasViewportMeta !== false;
}

export async function verifyAndCrawlWebsite(rawUrl, timeoutMs = 2800, options = {}) {
  return crawlWebsiteMainPages(rawUrl, { timeoutMs, maxPages: 6, ...options });
}

const STACK_OSM_TAGS = {
  restaurants_dining: ['amenity:restaurant', 'amenity:cafe'],
  hospitality: ['amenity:restaurant', 'amenity:cafe'],
  clinics_healthcare: ['amenity:dentist', 'amenity:clinic', 'amenity:doctors'],
  healthcare: ['amenity:dentist', 'amenity:clinic', 'amenity:doctors'],
  gyms_fitness: ['leisure:fitness_centre'],
  fitness: ['leisure:fitness_centre'],
};

async function geocodeCityCoordinates(city, country = '', expectedCountryCode = '') {
  const cleanCity = String(city || '').trim();
  if (!cleanCity) return null;

  // 1. Fast Open-Meteo geocoder (~1-2s, no aggressive IP throttling)
  try {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=10&language=en&format=json`;
    const omRes = await fetch(omUrl, { signal: AbortSignal.timeout(3500) });
    if (omRes.ok) {
      const omData = await omRes.json();
      const results = Array.isArray(omData?.results) ? omData.results : [];
      const match =
        (expectedCountryCode
          ? results.find((r) => String(r?.country_code || '').toUpperCase() === expectedCountryCode)
          : null) || results[0];
      if (match?.latitude != null && match?.longitude != null) {
        return { lat: Number(match.latitude), lon: Number(match.longitude) };
      }
    }
  } catch {}

  // 2. Fallback to Photon city lookup
  try {
    const query = [cleanCity, country].filter(Boolean).join(', ');
    const pRes = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6`,
      { headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' }, signal: AbortSignal.timeout(5500) }
    );
    if (pRes.ok) {
      const pData = await pRes.json();
      const feats = Array.isArray(pData?.features) ? pData.features : [];
      const hit =
        (expectedCountryCode
          ? feats.find((f) => String(f?.properties?.countrycode || '').toUpperCase() === expectedCountryCode)
          : null) || feats[0];
      const coords = hit?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        return { lat: Number(coords[1]), lon: Number(coords[0]) };
      }
    }
  } catch {}

  // 3. Fallback to Nominatim search
  try {
    const query = [cleanCity, country].filter(Boolean).join(', ');
    const nRes = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=3`,
      { headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' }, signal: AbortSignal.timeout(5000) }
    );
    if (nRes.ok) {
      const nData = await nRes.json();
      if (nData?.[0]?.lat && nData?.[0]?.lon) {
        return { lat: Number(nData[0].lat), lon: Number(nData[0].lon) };
      }
    }
  } catch {}

  return null;
}

async function fetchOsmBatchTags(features = []) {
  const byKey = new Map();
  const nodeIds = [];
  const wayIds = [];
  const relIds = [];

  for (const f of features) {
    const p = f?.properties || {};
    if (!p.osm_id || !p.osm_type) continue;
    if (p.osm_type === 'N') nodeIds.push(p.osm_id);
    else if (p.osm_type === 'W') wayIds.push(p.osm_id);
    else if (p.osm_type === 'R') relIds.push(p.osm_id);
  }

  const chunkedFetch = async (ids, kind, prefix) => {
    const chunks = [];
    for (let i = 0; i < ids.length; i += 50) {
      chunks.push(ids.slice(i, i + 50));
    }
    await Promise.allSettled(
      chunks.map(async (group) => {
        const url = `https://api.openstreetmap.org/api/0.6/${kind}.json?${kind}=${group.join(',')}`;
        const r = await fetch(url, {
          headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
          signal: AbortSignal.timeout(6000),
        });
        if (!r.ok) return;
        const data = await r.json();
        for (const el of data?.elements || []) {
          const tags = el?.tags || {};
          byKey.set(`${prefix}${el.id}`, {
            osm_type: kind.slice(0, -1),
            osm_id: el.id,
            name: tags.name || tags['name:en'] || '',
            lat: el.lat ?? null,
            lon: el.lon ?? null,
            extratags: tags,
            address: {
              house_number: tags['addr:housenumber'] || '',
              road: tags['addr:street'] || '',
              neighbourhood: tags['addr:suburb'] || tags['addr:neighbourhood'] || '',
              city: tags['addr:city'] || '',
              state: tags['addr:state'] || '',
            },
          });
        }
      })
    );
  };

  await Promise.all([
    chunkedFetch(nodeIds, 'nodes', 'N'),
    chunkedFetch(wayIds, 'ways', 'W'),
    chunkedFetch(relIds, 'relations', 'R'),
  ]);

  // Nominatim lookup fallback only for any features missed by OSM v0.6 API
  const missingIds = features
    .map((f) => `${f.properties.osm_type}${f.properties.osm_id}`)
    .filter((k) => !byKey.has(k));
  if (missingIds.length > 0) {
    const nomChunks = [];
    for (let i = 0; i < missingIds.length; i += 50) {
      nomChunks.push(missingIds.slice(i, i + 50).join(','));
    }
    const nomResults = await Promise.allSettled(
      nomChunks.map(async (osmIds) => {
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/lookup?osm_ids=${osmIds}&format=json&extratags=1&addressdetails=1`,
          { headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' }, signal: AbortSignal.timeout(4500) }
        );
        if (!nomRes.ok) return [];
        return nomRes.json();
      })
    );
    for (const res of nomResults) {
      if (res.status !== 'fulfilled' || !Array.isArray(res.value)) continue;
      for (const item of res.value) {
        const typePrefix =
          item.osm_type === 'node' ? 'N' : item.osm_type === 'way' ? 'W' : item.osm_type === 'relation' ? 'R' : '';
        if (typePrefix && item.osm_id) {
          byKey.set(`${typePrefix}${item.osm_id}`, item);
        }
      }
    }
  }

  return byKey;
}

export async function discoverLiveBusinesses(params = {}) {
  const discoveryStart = Date.now();
  const discoveryDeadline = discoveryStart + 21000;
  const country = String(params.country || 'USA').trim();
  const rawCities =
    Array.isArray(params.cities) && params.cities.length > 0
      ? params.cities
      : [String(params.city || 'Dallas')];
  const parsedCities = rawCities
    .flatMap((c) => String(c || '').split(/[,;|\n]+/))
    .map((c) => c.trim())
    .filter(Boolean);
  const targetCities = (parsedCities.length > 0 ? Array.from(new Set(parsedCities)) : ['Dallas']).slice(0, 6);

  const industryKey = String(params.industry_stack_id || params.industry || 'clinics_healthcare');
  const rawSubIndustry = String(params.sub_industry || '').trim();
  const isPresetDisplayLabel = industryKey !== 'custom' && /[,&]/.test(rawSubIndustry);
  const subIndustry = isPresetDisplayLabel ? '' : rawSubIndustry;
  const target = Math.min(Math.max(1, Number(params.target || 20)), 150);
  const batchIndex = Math.max(0, Number(params.batchIndex || 0));
  const websiteFilter = params.website_filter || 'all';
  const expectedCountryCode = COUNTRY_CODES[country] || '';

  const excludeNames = new Set(
    (Array.isArray(params.excludeNames) ? params.excludeNames : []).map((n) =>
      String(n || '').trim().toLowerCase()
    )
  );
  const excludeDomains = new Set(
    (Array.isArray(params.excludeDomains) ? params.excludeDomains : []).map((d) =>
      String(d || '').trim().toLowerCase()
    )
  );

  // Build keyword list (sub-industry takes top priority)
  let kwList = [];
  if (subIndustry) {
    kwList.push(subIndustry);
    if (!/clinic|company|service|shop|store|restaurant|cafe/i.test(subIndustry)) {
      kwList.push(`${subIndustry} clinic`);
    }
  }
  if (industryKey !== 'custom' && STACK_KEYWORDS[industryKey]) {
    for (const kw of STACK_KEYWORDS[industryKey]) {
      if (!kwList.includes(kw)) kwList.push(kw);
    }
  } else if (kwList.length === 0) {
    const customTerms = industryKey
      .replace(/_/g, ' ')
      .split(/[,/|]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const expanded = new Set(customTerms);
    for (const term of customTerms) {
      if (!term.includes(' ')) {
        expanded.add(`${term} company`);
        expanded.add(`${term} services`);
      } else {
        expanded.add(term.split(' ')[0]);
      }
    }
    kwList = Array.from(expanded).slice(0, 6);
  }
  if (kwList.length === 0) kwList = ['business'];
  if (batchIndex > 0 && kwList.length > 1) {
    const shift = (batchIndex * 2) % kwList.length;
    kwList = [...kwList.slice(shift), ...kwList.slice(0, shift)];
  }

  // 0. Geocode each target city first (capped at 5s total)
  const cityCoordsEntries = await Promise.race([
    Promise.all(
      targetCities.map(async (c) => [c, await geocodeCityCoordinates(c, country, expectedCountryCode)])
    ),
    new Promise((resolve) => setTimeout(() => resolve(targetCities.map((c) => [c, null])), 5000)),
  ]);
  const tGeocodeMs = Date.now() - discoveryStart;
  const cityCoordsMap = new Map(cityCoordsEntries);
  const osmTagsForStack = STACK_OSM_TAGS[industryKey] || [];

  // Round-robin interleave queries across ALL target cities so every city gets equal coverage
  const querySpecs = [];
  const maxQueries = Math.min(10, Math.max(4, targetCities.length * 3));
  for (let kIdx = 0; kIdx < kwList.length && querySpecs.length < maxQueries; kIdx++) {
    for (const city of targetCities) {
      if (querySpecs.length >= maxQueries) break;
      const coords = cityCoordsMap.get(city);
      const osmTag = osmTagsForStack.length > 0 ? osmTagsForStack[kIdx % osmTagsForStack.length] : null;
      querySpecs.push({
        keyword: kwList[kIdx],
        query: coords ? kwList[kIdx] : `${kwList[kIdx]} ${city}`,
        targetCity: city,
        coords,
        osmTag: kIdx < 2 ? osmTag : null,
      });
    }
  }

  // 1. Fetch real businesses politely across Photon (lat/lon biased) + Nominatim Bounded Search
  const featuresByCity = new Map(targetCities.map((c) => [c, []]));
  const seenOsm = new Set();
  const nomByKey = new Map();

  const nomOffsets = [
    [0, 0],
    [0.038, 0.038],
    [-0.038, -0.038],
    [0.038, -0.038],
    [-0.038, 0.038],
  ];
  const [latShift, lonShift] = nomOffsets[batchIndex % nomOffsets.length];

  const nomQueries = [];
  for (const city of targetCities.slice(0, 4)) {
    const coords = cityCoordsMap.get(city);
    nomQueries.push({ keyword: kwList[0], targetCity: city, coords, latShift, lonShift });
    if (kwList[1] && nomQueries.length < 4) {
      nomQueries.push({ keyword: kwList[1], targetCity: city, coords, latShift, lonShift });
    }
    if (kwList[2] && nomQueries.length < 4 && target >= 20) {
      nomQueries.push({ keyword: kwList[2], targetCity: city, coords, latShift: -latShift, lonShift: -lonShift });
    }
  }

  const [photonResults, nomSearchResults] = await Promise.all([
    Promise.race([
      Promise.allSettled(
        querySpecs.slice(0, 4).map(async (spec) => {
          const qs = new URLSearchParams({ q: spec.query, limit: '35' });
          if (spec.coords) {
            qs.set('lat', String(spec.coords.lat + latShift));
            qs.set('lon', String(spec.coords.lon + lonShift));
          }
          if (spec.osmTag) {
            qs.set('osm_tag', spec.osmTag);
          }
          const url = `https://photon.komoot.io/api/?${qs.toString()}`;
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 4500);
          try {
            const res = await fetch(url, {
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SignalOS/1.0; +https://signal-os-six-beta.vercel.app)' },
              signal: ctrl.signal,
            });
            if (!res.ok) return { spec, features: [] };
            const data = await res.json();
            return { spec, features: data?.features || [] };
          } finally {
            clearTimeout(tid);
          }
        })
      ),
      new Promise((resolve) => setTimeout(() => resolve([]), 5000)),
    ]),
    Promise.race([
      Promise.allSettled(
        nomQueries.slice(0, 3).map(async (nq, qIdx) => {
          if (qIdx > 0) await new Promise((r) => setTimeout(r, qIdx * 280));
          const qs = new URLSearchParams({
            q: nq.coords ? nq.keyword : `${nq.keyword} ${nq.targetCity}`,
            format: 'json',
            extratags: '1',
            addressdetails: '1',
            limit: '50',
          });
          if (expectedCountryCode) qs.set('countrycodes', expectedCountryCode.toLowerCase());
          if (nq.coords) {
            const span = 0.16;
            const cLat = nq.coords.lat + (nq.latShift || 0);
            const cLon = nq.coords.lon + (nq.lonShift || 0);
            qs.set(
              'viewbox',
              `${cLon - span},${cLat + span},${cLon + span},${cLat - span}`
            );
            qs.set('bounded', '1');
          }
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 5000);
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?${qs.toString()}`, {
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SignalOS/1.0; +https://signal-os-six-beta.vercel.app)' },
              signal: ctrl.signal,
            });
            if (!res.ok) return { nq, items: [] };
            const items = await res.json();
            return { nq, items: Array.isArray(items) ? items : [] };
          } finally {
            clearTimeout(tid);
          }
        })
      ),
      new Promise((resolve) => setTimeout(() => resolve([]), 5500)),
    ]),
  ]);

  const addCandidateFeature = (feature, targetCity, preloadedNom = null) => {
    const p = feature?.properties || {};
    if (!p.osm_id || !p.osm_type || !p.name) return;
    if (expectedCountryCode && p.countrycode && p.countrycode.toUpperCase() !== expectedCountryCode) {
      return;
    }
    if (excludeNames.has(String(p.name).trim().toLowerCase())) return;
    if (
      !matchesTargetIndustry(industryKey, subIndustry, {
        name: p.name,
        osm_key: p.osm_key,
        osm_value: p.osm_value,
        tags: preloadedNom?.extratags || {},
      })
    ) {
      return;
    }
    const key = `${p.osm_type}${p.osm_id}`;
    if (preloadedNom && !nomByKey.has(key)) {
      nomByKey.set(key, preloadedNom);
    }
    if (!seenOsm.has(key)) {
      seenOsm.add(key);
      feature.__targetCity = targetCity;
      featuresByCity.get(targetCity)?.push(feature);
    }
  };

  for (const r of photonResults) {
    if (r.status !== 'fulfilled') continue;
    const { spec, features } = r.value;
    for (const f of features) {
      addCandidateFeature(f, spec.targetCity);
    }
  }

  for (const r of nomSearchResults) {
    if (r.status !== 'fulfilled') continue;
    const { nq, items } = r.value;
    for (const item of items) {
      const osmType =
        item.osm_type === 'node' ? 'N' : item.osm_type === 'way' ? 'W' : item.osm_type === 'relation' ? 'R' : '';
      if (!osmType || !item.osm_id) continue;
      const tags = item.extratags || {};
      const addr = item.address || {};
      const displayName = item.name || String(item.display_name || '').split(',')[0].trim();
      if (!displayName) continue;
      const syntheticFeature = {
        geometry: {
          coordinates:
            item.lon != null && item.lat != null ? [Number(item.lon), Number(item.lat)] : null,
        },
        properties: {
          osm_type: osmType,
          osm_id: item.osm_id,
          name: displayName,
          osm_key: item.class || '',
          osm_value: item.type || '',
          countrycode: String(addr.country_code || expectedCountryCode || '').toUpperCase(),
          city: addr.city || addr.town || addr.suburb || addr.county || nq.targetCity,
          state: addr.state || '',
          street: addr.road || '',
          housenumber: addr.house_number || '',
          locality: addr.neighbourhood || '',
        },
      };
      addCandidateFeature(syntheticFeature, nq.targetCity, {
        ...item,
        name: displayName,
      });
    }
  }

  // 1b. Multi-tile Official OSM v0.6 district grid across concentric city rings (bypasses Photon/Nominatim cloud rate limits)
  const currentTotalCandidates = Array.from(featuresByCity.values()).reduce((acc, arr) => acc + arr.length, 0);
  if (currentTotalCandidates < Math.max(target * 3, 75)) {
    const ringBatches = [
      [[0, 0], [0.0085, 0.0085], [-0.0085, 0.0085], [0.0085, -0.0085], [-0.0085, -0.0085]],
      [[0.017, 0], [-0.017, 0], [0, 0.017], [0, -0.017], [0.015, 0.015]],
      [[-0.015, 0.015], [0.015, -0.015], [-0.015, -0.015], [0.024, 0.009], [-0.024, -0.009]],
      [[0.028, 0], [-0.028, 0], [0, 0.028], [0, -0.028], [0.024, -0.024]],
      [[-0.024, 0.024], [0.024, 0.024], [-0.024, -0.024], [0.036, 0], [-0.036, 0]],
    ];
    const activeOffsets = ringBatches[batchIndex % ringBatches.length];
    const gridJobs = [];
    const activeCities = targetCities.slice(0, 3);
    const tilesPerCity = activeCities.length === 1 ? 5 : activeCities.length === 2 ? 3 : 2;
    const d = 0.0033;
    for (const city of activeCities) {
      const coords = cityCoordsMap.get(city);
      if (!coords) continue;
      for (const [dy, dx] of activeOffsets.slice(0, tilesPerCity)) {
        const cLat = coords.lat + dy;
        const cLon = coords.lon + dx;
        gridJobs.push({
          city,
          centerLat: cLat,
          centerLon: cLon,
          bbox: `${cLon - d},${cLat - d},${cLon + d},${cLat + d}`,
        });
      }
    }
    const gridResults = await Promise.race([
      Promise.allSettled(
        gridJobs.slice(0, 6).map(async (gj) => {
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 5000);
          try {
            const res = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${gj.bbox}`, {
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SignalOS/1.0; +https://signal-os-six-beta.vercel.app)' },
              signal: ctrl.signal,
            });
            if (!res.ok) return { ...gj, elements: [] };
            const data = await res.json();
            return { ...gj, elements: Array.isArray(data?.elements) ? data.elements : [] };
          } finally {
            clearTimeout(tid);
          }
        })
      ),
      new Promise((resolve) => setTimeout(() => resolve([]), 5600)),
    ]);
    for (const r of gridResults) {
      if (r.status !== 'fulfilled') continue;
      const { city, centerLat, centerLon, elements } = r.value;
      const nodeCoords = new Map();
      for (const el of elements) {
        if (el?.type === 'node' && el.id && el.lat != null && el.lon != null) {
          nodeCoords.set(el.id, [Number(el.lon), Number(el.lat)]);
        }
      }
      for (const el of elements) {
        const tags = el?.tags;
        if (!tags?.name) continue;
        const osmType = el.type === 'node' ? 'N' : el.type === 'way' ? 'W' : el.type === 'relation' ? 'R' : '';
        if (!osmType || !el.id) continue;
        const osmKey = tags.amenity ? 'amenity' : tags.shop ? 'shop' : tags.office ? 'office' : tags.leisure ? 'leisure' : '';
        const osmValue = tags.amenity || tags.shop || tags.office || tags.leisure || '';
        if (!osmValue) continue;
        let coordsPair = el.lon != null && el.lat != null ? [Number(el.lon), Number(el.lat)] : null;
        if (!coordsPair && Array.isArray(el.nodes) && el.nodes.length > 0) {
          coordsPair = nodeCoords.get(el.nodes[0]) || null;
        }
        if (!coordsPair) coordsPair = [centerLon, centerLat];
        const syntheticFeature = {
          geometry: { coordinates: coordsPair },
          properties: {
            osm_type: osmType,
            osm_id: el.id,
            name: tags.name,
            osm_key: osmKey,
            osm_value: osmValue,
            countrycode: expectedCountryCode || '',
            city: tags['addr:city'] || city,
            state: tags['addr:state'] || '',
            street: tags['addr:street'] || '',
            housenumber: tags['addr:housenumber'] || '',
            locality: tags['addr:suburb'] || '',
          },
        };
        addCandidateFeature(syntheticFeature, city, {
          osm_type: el.type,
          osm_id: el.id,
          name: tags.name,
          lat: coordsPair[1],
          lon: coordsPair[0],
          extratags: tags,
          address: {
            house_number: tags['addr:housenumber'] || '',
            road: tags['addr:street'] || '',
            neighbourhood: tags['addr:suburb'] || '',
            city: tags['addr:city'] || city,
            state: tags['addr:state'] || '',
          },
        });
      }
    }
  }

  // Prioritize candidates matching websiteFilter BEFORE interleaving & slicing maxLookup
  for (const city of targetCities) {
    const list = featuresByCity.get(city) || [];
    list.sort((a, b) => {
      const aNom = nomByKey.get(`${a.properties.osm_type}${a.properties.osm_id}`);
      const bNom = nomByKey.get(`${b.properties.osm_type}${b.properties.osm_id}`);
      const aWeb = aNom?.extratags ? Boolean(extractWebsiteFromOsmTags(aNom.extratags)) : false;
      const bWeb = bNom?.extratags ? Boolean(extractWebsiteFromOsmTags(bNom.extratags)) : false;
      if (websiteFilter === 'has_website') return Number(bWeb) - Number(aWeb);
      if (websiteFilter === 'no_website') return Number(!bWeb) - Number(!aWeb);
      return Number(bWeb) - Number(aWeb);
    });
  }

  // Interleave features evenly across all target cities
  const photonFeatures = [];
  let round = 0;
  let addedInRound = true;
  while (addedInRound && photonFeatures.length < 240) {
    addedInRound = false;
    for (const city of targetCities) {
      const list = featuresByCity.get(city) || [];
      if (round < list.length) {
        photonFeatures.push(list[round]);
        addedInRound = true;
      }
    }
    round += 1;
  }

  if (photonFeatures.length === 0) {
    return { success: true, leads: [], source: 'osm_multi_live', discoveredCount: 0 };
  }

  // 2. Batch lookup OSM tags ONLY for top candidates not already hydrated by Nominatim/OSM grid
  const maxLookup = Math.min(photonFeatures.length, Math.max(target * 4 + 20, 60), 180);
  const needsOsmTags = photonFeatures
    .slice(0, maxLookup)
    .filter((f) => !nomByKey.has(`${f.properties.osm_type}${f.properties.osm_id}`));
  if (needsOsmTags.length > 0 && Date.now() < discoveryDeadline - 5000) {
    const batchMap = await Promise.race([
      fetchOsmBatchTags(needsOsmTags),
      new Promise((resolve) => setTimeout(() => resolve(new Map()), Math.max(3000, discoveryDeadline - Date.now() - 4000))),
    ]);
    for (const [k, v] of batchMap.entries()) {
      nomByKey.set(k, v);
    }
  }

  const primaryCity = targetCities[0] || 'Dallas';

  // Merge Photon + Nominatim records and re-verify industry match with full Nominatim tags
  const mergedCandidates = photonFeatures
    .slice(0, maxLookup)
    .map((f) => {
      const p = f.properties;
      const key = `${p.osm_type}${p.osm_id}`;
      const nom = nomByKey.get(key);
      const tags = nom?.extratags || {};
      const addr = nom?.address || {};
      const coords = Array.isArray(f.geometry?.coordinates) ? f.geometry.coordinates : null;

      const normalizedWeb = extractWebsiteFromOsmTags(tags);
      const rawPhone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
      const rawEmail = tags.email || tags['contact:email'] || '';
      const cityVal =
        p.city || addr.city || addr.town || addr.suburb || addr.county || f.__targetCity || primaryCity;
      const streetParts = [
        p.housenumber || addr.house_number,
        p.street || addr.road,
        p.locality || addr.neighbourhood,
      ].filter(Boolean);
      const addressStr =
        streetParts.length > 0
          ? `${streetParts.join(' ')}, ${cityVal}`
          : `${cityVal}, ${country}`;

      const osmSocials = {
        instagram: normalizeHttpUrl(tags['contact:instagram'] || tags.instagram),
        facebook: normalizeHttpUrl(tags['contact:facebook'] || tags.facebook),
        linkedin: normalizeHttpUrl(tags['contact:linkedin'] || tags.linkedin),
        twitter: normalizeHttpUrl(tags['contact:twitter'] || tags.twitter),
      };

      return {
        osmKey: key,
        name: String(nom?.name || p.name).trim(),
        osm_key: p.osm_key,
        osm_value: p.osm_value,
        tags,
        city: cityVal,
        state: p.state || addr.state || '',
        address: addressStr,
        description: tags.description || tags['description:en'] || tags.note || '',
        lat: coords ? coords[1] : nom?.lat ? Number(nom.lat) : null,
        lon: coords ? coords[0] : nom?.lon ? Number(nom.lon) : null,
        rawWebsite: normalizedWeb,
        phone: rawPhone,
        email: rawEmail ? String(rawEmail).trim().toLowerCase() : '',
        osmSocials,
      };
    })
    .filter((c) => {
      if (excludeNames.has(c.name.toLowerCase())) return false;
      if (!matchesTargetIndustry(industryKey, subIndustry, c)) return false;
      if (c.rawWebsite) {
        try {
          const host = new URL(c.rawWebsite).hostname.replace(/^www\./, '').toLowerCase();
          if (excludeDomains.has(host)) return false;
        } catch {}
      }
      return true;
    });

  // 2b. Only resolve missing websites via search when OSM yielded fewer websites than target and time remains
  const existingWebsiteCount = mergedCandidates.filter((c) => Boolean(c.rawWebsite)).length;
  const missingSiteCandidates =
    existingWebsiteCount < target && websiteFilter !== 'no_website' && Date.now() < discoveryDeadline - 7000
      ? mergedCandidates.filter((c) => !c.rawWebsite).slice(0, 12)
      : [];
  if (missingSiteCandidates.length > 0) {
    await Promise.race([
      Promise.allSettled(
        missingSiteCandidates.map(async (c) => {
          const found = await findBusinessWebsite(c.name, c.city, industryKey, subIndustry);
          if (found) c.rawWebsite = found;
        })
      ),
      new Promise((resolve) => setTimeout(resolve, 4500)),
    ]);
  }

  // 3. Fast bounded-concurrency verification & HTML stream crawl (deep sitemap runs on pitch generation)
  const verifyCap =
    websiteFilter === 'no_website'
      ? Math.min(target + 4, 16)
      : websiteFilter === 'has_website'
      ? Math.min(Math.max(Math.ceil(target * 1.8) + 8, 24), 65)
      : Math.min(Math.max(target + 8, 20), 48);
  const withWebsiteCandidates = mergedCandidates.filter((c) => Boolean(c.rawWebsite)).slice(0, verifyCap);
  const siteChecks = new Map();

  const remainingCrawlMs = Math.max(3500, discoveryDeadline - Date.now() - 2500);
  await Promise.race([
    mapWithConcurrency(withWebsiteCandidates, 12, async (c, idx) => {
      if (Date.now() >= discoveryDeadline - 2000) return;
      const maxPages = target > 20 || idx >= Math.min(target + 2, 14) ? 1 : 2;
      const check = await crawlWebsiteMainPages(c.rawWebsite, {
        timeoutMs: 2200,
        subTimeoutMs: 1600,
        maxPages,
        skipSitemap: true,
        industry: industryKey,
        sub_industry: subIndustry,
        skipEmailVerification: true, // Verify combined candidate emails in one batch below
      });
      siteChecks.set(c.osmKey, check);
    }),
    new Promise((resolve) => setTimeout(resolve, remainingCrawlMs)),
  ]);

  // 3b. Recover dead OSM URLs only if reachable websites are still below target and >= 5s budget remains
  const reachableSoFar = Array.from(siteChecks.values()).filter((ch) => ch?.reachable).length;
  const deadSiteCandidates =
    reachableSoFar < target && Date.now() < discoveryDeadline - 5000
      ? withWebsiteCandidates.filter((c) => siteChecks.get(c.osmKey)?.reachable === false).slice(0, 3)
      : [];
  if (deadSiteCandidates.length > 0) {
    await Promise.race([
      Promise.allSettled(
        deadSiteCandidates.map(async (c) => {
          const recovered = await findBusinessWebsite(c.name, c.city, industryKey, subIndustry);
          if (recovered && recovered !== c.rawWebsite) {
            c.rawWebsite = recovered;
            const recheck = await crawlWebsiteMainPages(recovered, {
              timeoutMs: 2600,
              subTimeoutMs: 2000,
              maxPages: 2,
              skipSitemap: true,
              industry: industryKey,
              sub_industry: subIndustry,
              skipEmailVerification: true,
            });
            if (recheck.reachable) {
              siteChecks.set(c.osmKey, recheck);
            }
          }
        })
      ),
      new Promise((resolve) => setTimeout(resolve, 4500)),
    ]);
  }

  // Batch-verify all discovered emails (OSM + crawled) using fast cached DNS MX with 5s cap
  const allCandidateEmails = new Set();
  for (const c of mergedCandidates) {
    if (c.email) allCandidateEmails.add(c.email);
    const check = siteChecks.get(c.osmKey);
    for (const em of check?.emails || []) allCandidateEmails.add(em);
  }
  const emailList = Array.from(allCandidateEmails);
  const { verified: validEmailList } = await Promise.race([
    filterVerifiedEmails(emailList, { skipDisify: true }),
    new Promise((resolve) => setTimeout(() => resolve({ verified: [], rejected: [] }), 5000)),
  ]);
  const validEmailSet = new Set(validEmailList);

  // Filter & build structured leads
  const enriched = mergedCandidates.map((c) => {
    const check = siteChecks.get(c.osmKey);
    const verifiedWebsite = check?.reachable ? check.finalUrl || c.rawWebsite : null;

    const ig = check?.socials?.instagram || c.osmSocials.instagram || null;
    const fb = check?.socials?.facebook || c.osmSocials.facebook || null;
    const li = check?.socials?.linkedin || c.osmSocials.linkedin || null;
    const tw = check?.socials?.twitter || c.osmSocials.twitter || null;

    const emails = Array.from(
      new Set([...(check?.emails || []), c.email].map((e) => String(e || '').trim().toLowerCase()).filter((e) => validEmailSet.has(e)))
    );

    const mapsQuery = buildAccurateGoogleMapsUrl({
      name: c.name,
      address: c.address,
      city: c.city,
      country,
      lat: c.lat,
      lon: c.lon,
    });

    const osmMatch = String(c.osmKey || '').match(/^([NWR])(\d+)$/);
    const osmUrl = osmMatch
      ? `https://www.openstreetmap.org/${osmMatch[1] === 'N' ? 'node' : osmMatch[1] === 'W' ? 'way' : 'relation'}/${osmMatch[2]}`
      : null;

    const socialProfiles = [];
    if (li) socialProfiles.push({ platform: 'LinkedIn', url: li });
    if (ig) socialProfiles.push({ platform: 'Instagram', url: ig });
    if (tw) socialProfiles.push({ platform: 'Twitter', url: tw });
    if (fb) socialProfiles.push({ platform: 'Facebook', url: fb });
    socialProfiles.push({ platform: 'Google Maps', url: mapsQuery });
    if (osmUrl) socialProfiles.push({ platform: 'OpenStreetMap', url: osmUrl });

    const discoverySources = [
      ...(osmUrl ? [{ channel: 'openstreetmap', url: osmUrl }] : []),
      { channel: 'google_maps', url: mapsQuery },
      ...(li ? [{ channel: 'linkedin', url: li }] : []),
      ...(ig ? [{ channel: 'instagram', url: ig }] : []),
      ...(fb ? [{ channel: 'facebook', url: fb }] : []),
      ...(tw ? [{ channel: 'twitter', url: tw }] : []),
      ...(verifiedWebsite ? [{ channel: 'website', url: verifiedWebsite }] : []),
    ];

    return {
      ...c,
      phone: c.phone || check?.phone || '',
      website_url: verifiedWebsite,
      website_status: verifiedWebsite ? 'has_website' : 'no_website',
      emails,
      social_profiles: socialProfiles,
      discovery_sources: discoverySources,
      osm_url: osmUrl,
      maps_url: mapsQuery,
      website_reachable: Boolean(verifiedWebsite),
      captured_pages: check?.captured_pages || [],
      site_audit: check?.site_audit || null,
      crawled_pages_count: check?.captured_pages?.length || (verifiedWebsite ? 1 : 0),
    };
  });

  // Sort: requested city matches + live verified websites first (unless filter explicitly wants no_website)
  const targetCitySet = new Set(targetCities.map((c) => c.toLowerCase()));
  enriched.sort((a, b) => {
    const aCityMatch = targetCitySet.has(String(a.city || '').toLowerCase()) ? 1 : 0;
    const bCityMatch = targetCitySet.has(String(b.city || '').toLowerCase()) ? 1 : 0;
    if (aCityMatch !== bCityMatch) return bCityMatch - aCityMatch;
    if (websiteFilter === 'no_website') {
      return Number(!b.website_url) - Number(!a.website_url);
    }
    return Number(Boolean(b.website_url)) - Number(Boolean(a.website_url));
  });

  const filtered =
    websiteFilter === 'has_website'
      ? enriched.filter((e) => Boolean(e.website_url))
      : websiteFilter === 'no_website'
      ? enriched.filter((e) => !e.website_url)
      : enriched;

  return {
    success: true,
    leads: filtered.slice(0, target),
    discoveredCount: filtered.length,
    source: 'osm_photon_live',
    timings: {
      totalMs: Date.now() - discoveryStart,
      geocodeMs: tGeocodeMs,
    },
  };
}
