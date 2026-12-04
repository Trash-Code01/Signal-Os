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
      textFields.match(/\b[a-zA-Z0-9-]+\.(?:com|net|org|wine|co|io|biz|us|uk|in|au|restaurant|cafe|grill|pizza|menu)\b(?:\/[^\s"'<>)]*)?/gi) ||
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

function extractPageSignals(html = '', pageUrl = '') {
  const cleanHtml = String(html || '');
  const title = decodeHtmlEntities(cleanHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
  const metaDesc = decodeHtmlEntities(
    cleanHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i)?.[1] ||
      cleanHtml.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i)?.[1] ||
      ''
  );
  const headings = [...cleanHtml.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)]
    .map((m) => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' ')))
    .filter((h) => h.length > 2 && h.length < 140)
    .slice(0, 8);

  const visibleText = decodeHtmlEntities(
    cleanHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );

  const excerpt = visibleText.slice(0, 1400);
  const lowerHtml = cleanHtml.toLowerCase();
  const lowerText = visibleText.toLowerCase();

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
  const hasContactForm = /<form[\s>]/i.test(cleanHtml) && !/search/i.test(cleanHtml.match(/<form[\s\S]{0,120}>/i)?.[0] || '');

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
      `${lowerHtml} ${lowerText}`
    );
  const hasOnlineOrdering =
    /order\.toasttab|toasttab\.com|chownow\.com|orderport\.net|clover\.com\/online-ordering|squareup\.com\/store|slicelife\.com|olo\.com|order online|add to cart/i.test(
      `${lowerHtml} ${lowerText}`
    );
  const hasCatering = /catering|private events|private dining|banquet inquiry|book catering/i.test(lowerText);
  const hasQuoteCalculator = /instant quote|get a quote|request a quote|quote calculator|estimate calculator|rfq/i.test(
    lowerText
  );

  return {
    title,
    metaDesc,
    headings,
    excerpt,
    pdfUrls,
    hasViewportMeta,
    hasContactForm,
    cms,
    hasReservationSystem,
    hasOnlineOrdering,
    hasCatering,
    hasQuoteCalculator,
  };
}

function classifyPageLabel(urlStr = '', anchorText = '') {
  const combined = `${urlStr} ${anchorText}`.toLowerCase();
  if (/about|story|history|heritage|family|team|who-we-are/i.test(combined)) return 'About / Story';
  if (/menu|food|drink|wine|beer|catalog|product|service|treatment|solution/i.test(combined)) return 'Menu / Offerings';
  if (/reserv|book|table|appoint|schedule|order|shop|store/i.test(combined)) return 'Booking / Order';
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
  const linkRegex = /<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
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

    let priority = 10;
    if (/about|story|history|family/i.test(combo)) priority = 100;
    else if (/menu|food|service|product|catalog|wine|offer/i.test(combo)) priority = 95;
    else if (/reserv|book|order|cater|event|quote|appoint/i.test(combo)) priority = 90;
    else if (/contact|location|hours/i.test(combo)) priority = 80;
    else if (resolved.pathname.split('/').filter(Boolean).length <= 2) priority = 40;

    if (/privacy|terms|cookie|accessibility|cart|login|wp-login|feed|sitemap/i.test(combo)) continue;

    candidates.push({
      url: resolved.toString(),
      label: classifyPageLabel(resolved.pathname, text),
      priority,
    });
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, 3);
}

function buildScreenshotProxyUrl(targetUrl, viewport = 'desktop', fullPage = true) {
  return `/api/screenshot?url=${encodeURIComponent(targetUrl)}&viewport=${viewport}${
    fullPage ? '&fullPage=1' : ''
  }`;
}

export async function findBusinessWebsite(name, city = '') {
  if (!name) return null;
  const cleanTokens = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'llc', 'inc', 'restaurant', 'bistro', 'bar', 'grill'].includes(w));

  const searchQuery = `"${name}" ${city || ''}`.trim();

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
      candidateUrls.add(m[1]);
    }
  }

  for (const raw of candidateUrls) {
    const norm = normalizeHttpUrl(raw);
    if (!norm) continue;
    try {
      const u = new URL(norm);
      if (isAggregatorHost(u.hostname)) continue;
      if (/^(r\.|aclick|login|accounts|support|schemas|cdn|static)/i.test(u.hostname)) continue;
      const hostAndPath = `${u.hostname} ${u.pathname}`.toLowerCase();
      const acronym = String(name)
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0]?.toLowerCase() || '')
        .join('');
      const hasToken =
        cleanTokens.some((t) => hostAndPath.includes(t)) ||
        (acronym.length >= 3 && u.hostname.toLowerCase().includes(acronym.slice(0, 3)));
      if (!hasToken) continue;

      const probe = await fetch(u.origin, {
        method: 'GET',
        redirect: 'follow',
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(2200),
      });
      if (probe.status < 500 && probe.status !== 404 && probe.status !== 410) {
        return probe.url || u.origin;
      }
    } catch {}
  }

  return null;
}

function extractSocialAndContactsFromHtml(html = '') {
  const cleanHtml = String(html || '');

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
  const mailtoRegex = /mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  let m;
  while ((m = mailtoRegex.exec(cleanHtml)) !== null) {
    const em = m[1].toLowerCase();
    if (!/\.(png|jpg|jpeg|svg|webp|gif)$/i.test(em) && !em.includes('example.com')) {
      emailMatches.add(em);
    }
  }

  return {
    socials: { instagram, facebook, linkedin, twitter },
    emails: Array.from(emailMatches).slice(0, 5),
  };
}

export async function crawlWebsiteMainPages(rawUrl, options = {}) {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return { reachable: false, error: 'Invalid URL format', captured_pages: [] };
  }

  const timeoutMs = Number(options.timeoutMs || 3200);
  const maxPages = Math.min(Math.max(1, Number(options.maxPages || 4)), 4);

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
        html = (await res.text()).slice(0, 220000);
      }
      return { ok: true, status: res.status, finalUrl: res.url || url, html };
    } catch (err) {
      return { ok: false, error: err?.cause?.code || err?.message || 'Site unreachable' };
    }
  };

  let homeRes = await fetchHtml(normalized, timeoutMs);
  if (!homeRes.ok && normalized.startsWith('https://')) {
    homeRes = await fetchHtml(normalized.replace(/^https:\/\//i, 'http://'), 2400);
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
  const homeContacts = extractSocialAndContactsFromHtml(homeRes.html);
  const homeSignals = extractPageSignals(homeRes.html, finalHomeUrl);

  const capturedPages = [
    {
      url: finalHomeUrl,
      label: 'Homepage',
      title: homeSignals.title,
      headings: homeSignals.headings,
      excerpt: homeSignals.excerpt,
      desktop_screenshot_url: buildScreenshotProxyUrl(finalHomeUrl, 'desktop', true),
      mobile_screenshot_url: buildScreenshotProxyUrl(finalHomeUrl, 'mobile', true),
      captured_at: new Date().toISOString(),
    },
  ];

  const subLinks = maxPages > 1 ? extractMainInternalLinks(homeRes.html, finalHomeUrl).slice(0, maxPages - 1) : [];
  const allEmails = new Set(homeContacts.emails);
  const mergedSocials = { ...homeContacts.socials };
  const allPdfs = new Set(homeSignals.pdfUrls);
  let hasReservationSystem = homeSignals.hasReservationSystem;
  let hasOnlineOrdering = homeSignals.hasOnlineOrdering;
  let hasCatering = homeSignals.hasCatering;
  let hasQuoteCalculator = homeSignals.hasQuoteCalculator;
  let hasContactForm = homeSignals.hasContactForm;
  const storyParts = [];
  if (homeSignals.metaDesc) storyParts.push(homeSignals.metaDesc);
  if (homeSignals.excerpt) storyParts.push(homeSignals.excerpt.slice(0, 500));

  if (subLinks.length > 0) {
    const subResults = await Promise.allSettled(
      subLinks.map(async (link) => {
        const res = await fetchHtml(link.url, 2200);
        return { link, res };
      })
    );

    for (const r of subResults) {
      if (r.status !== 'fulfilled' || !r.value.res.ok) continue;
      const { link, res } = r.value;
      const pageUrl = res.finalUrl || link.url;
      const subSignals = extractPageSignals(res.html, pageUrl);
      const subContacts = extractSocialAndContactsFromHtml(res.html);

      subContacts.emails.forEach((e) => allEmails.add(e));
      if (!mergedSocials.instagram && subContacts.socials.instagram) mergedSocials.instagram = subContacts.socials.instagram;
      if (!mergedSocials.facebook && subContacts.socials.facebook) mergedSocials.facebook = subContacts.socials.facebook;
      if (!mergedSocials.linkedin && subContacts.socials.linkedin) mergedSocials.linkedin = subContacts.socials.linkedin;
      if (!mergedSocials.twitter && subContacts.socials.twitter) mergedSocials.twitter = subContacts.socials.twitter;

      subSignals.pdfUrls.forEach((p) => allPdfs.add(p));
      if (subSignals.hasReservationSystem) hasReservationSystem = true;
      if (subSignals.hasOnlineOrdering) hasOnlineOrdering = true;
      if (subSignals.hasCatering) hasCatering = true;
      if (subSignals.hasQuoteCalculator) hasQuoteCalculator = true;
      if (subSignals.hasContactForm) hasContactForm = true;
      if (/about|story|history|family/i.test(`${link.label} ${pageUrl}`) && subSignals.excerpt) {
        storyParts.unshift(`${link.label}: ${subSignals.excerpt.slice(0, 450)}`);
      }

      capturedPages.push({
        url: pageUrl,
        label: link.label,
        title: subSignals.title,
        headings: subSignals.headings,
        excerpt: subSignals.excerpt,
        desktop_screenshot_url: buildScreenshotProxyUrl(pageUrl, 'desktop', true),
        mobile_screenshot_url: buildScreenshotProxyUrl(pageUrl, 'mobile', true),
        captured_at: new Date().toISOString(),
      });
    }
  }

  const keyObservations = [];
  if (allPdfs.size > 0) keyObservations.push(`Relies on downloadable PDF files (${allPdfs.size} PDF link${allPdfs.size > 1 ? 's' : ''}) instead of an interactive mobile view`);
  if (!hasReservationSystem && !hasQuoteCalculator) keyObservations.push('No interactive online reservation, instant booking, or quote request flow detected');
  if (!hasOnlineOrdering) keyObservations.push('No streamlined self-serve online ordering or interactive catalog checkout detected');
  if (!hasViewportMetaSafe(homeSignals)) keyObservations.push('Missing responsive mobile viewport optimization');
  if (!hasCatering && /restaurant|bistro|grill|pizza|cafe|dining|catering/i.test(`${homeSignals.title} ${homeSignals.excerpt}`)) {
    keyObservations.push('No dedicated interactive catering or event inquiry funnel found');
  }
  if (keyObservations.length === 0) {
    keyObservations.push(`Built on ${homeSignals.cms}; visual layout & mobile conversion funnel can be modernized`);
  }

  const site_audit = {
    cms_platform: homeSignals.cms,
    has_viewport_meta: homeSignals.hasViewportMeta,
    has_pdf_menus: allPdfs.size > 0,
    pdf_urls: Array.from(allPdfs),
    has_online_reservation: hasReservationSystem,
    has_online_ordering: hasOnlineOrdering,
    has_catering: hasCatering,
    has_quote_form: hasQuoteCalculator,
    has_contact_form: hasContactForm,
    pages_crawled: capturedPages.length,
    story_highlights: storyParts.join(' | ').slice(0, 900),
    page_titles: capturedPages.map((p) => `${p.label}: ${p.title || p.url}`),
    key_observations: keyObservations,
  };

  return {
    reachable: true,
    status: homeRes.status,
    finalUrl: finalHomeUrl,
    socials: mergedSocials,
    emails: Array.from(allEmails).slice(0, 8),
    captured_pages: capturedPages,
    site_audit,
  };
}

function hasViewportMetaSafe(signals) {
  return signals?.hasViewportMeta !== false;
}

export async function verifyAndCrawlWebsite(rawUrl, timeoutMs = 2800) {
  return crawlWebsiteMainPages(rawUrl, { timeoutMs, maxPages: 4 });
}

export async function discoverLiveBusinesses(params = {}) {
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
  const subIndustry = String(params.sub_industry || '').trim();
  const target = Math.min(Math.max(1, Number(params.target || 20)), 150);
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

  // Build keyword list (supports both preset stacks and user-entered custom industries)
  let kwList = [];
  if (industryKey !== 'custom' && STACK_KEYWORDS[industryKey]) {
    kwList = STACK_KEYWORDS[industryKey];
  } else {
    const customTerms = (subIndustry || industryKey.replace(/_/g, ' '))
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

  // Round-robin interleave queries across ALL target cities so every city gets equal coverage
  const querySpecs = [];
  const maxQueries = Math.min(12, Math.max(6, targetCities.length * 3));
  for (let kIdx = 0; kIdx < kwList.length && querySpecs.length < maxQueries; kIdx++) {
    for (const city of targetCities) {
      if (querySpecs.length >= maxQueries) break;
      querySpecs.push({ query: `${kwList[kIdx]} ${city}`, targetCity: city });
    }
  }

  // 1. Fetch real businesses across expanded queries in parallel from Photon (OpenStreetMap)
  const featuresByCity = new Map(targetCities.map((c) => [c, []]));
  const seenOsm = new Set();

  const photonResults = await Promise.allSettled(
    querySpecs.map(async (spec) => {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(spec.query)}&limit=35`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) return { spec, features: [] };
      const data = await res.json();
      return { spec, features: data?.features || [] };
    })
  );

  for (const r of photonResults) {
    if (r.status !== 'fulfilled') continue;
    const { spec, features } = r.value;
    for (const f of features) {
      const p = f?.properties || {};
      if (!p.osm_id || !p.osm_type || !p.name) continue;
      if (expectedCountryCode && p.countrycode && p.countrycode.toUpperCase() !== expectedCountryCode) {
        continue;
      }
      if (excludeNames.has(String(p.name).trim().toLowerCase())) continue;
      const key = `${p.osm_type}${p.osm_id}`;
      if (!seenOsm.has(key)) {
        seenOsm.add(key);
        f.__targetCity = spec.targetCity;
        featuresByCity.get(spec.targetCity)?.push(f);
      }
    }
  }

  // Interleave features evenly across all target cities
  const photonFeatures = [];
  let round = 0;
  let addedInRound = true;
  while (addedInRound && photonFeatures.length < 150) {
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
    return { success: true, leads: [], source: 'osm_photon', discoveredCount: 0 };
  }

  // 2. Batch lookup OSM tags (website, phone, email, social tags, full address) via parallel Nominatim chunks of 50
  const maxLookup = Math.min(photonFeatures.length, 150);
  const chunks = [];
  for (let i = 0; i < maxLookup; i += 50) {
    chunks.push(
      photonFeatures
        .slice(i, i + 50)
        .map((f) => `${f.properties.osm_type}${f.properties.osm_id}`)
        .join(',')
    );
  }

  const nomBatchResults = await Promise.allSettled(
    chunks.map(async (osmIds) => {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/lookup?osm_ids=${osmIds}&format=json&extratags=1&addressdetails=1`,
        {
          headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
          signal: AbortSignal.timeout(4500),
        }
      );
      if (!nomRes.ok) return [];
      return nomRes.json();
    })
  );

  const nomByKey = new Map();
  for (const res of nomBatchResults) {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value)) continue;
    for (const item of res.value) {
      const typePrefix =
        item.osm_type === 'node' ? 'N' : item.osm_type === 'way' ? 'W' : item.osm_type === 'relation' ? 'R' : '';
      if (typePrefix && item.osm_id) {
        nomByKey.set(`${typePrefix}${item.osm_id}`, item);
      }
    }
  }

  const primaryCity = targetCities[0] || 'Dallas';

  // Merge Photon + Nominatim records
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
      if (c.rawWebsite) {
        try {
          const host = new URL(c.rawWebsite).hostname.replace(/^www\./, '').toLowerCase();
          if (excludeDomains.has(host)) return false;
        } catch {}
      }
      return true;
    });

  // 2b. Resolve missing websites via live web search before categorizing as no_website
  const missingSiteCandidates = mergedCandidates.filter((c) => !c.rawWebsite).slice(0, 12);
  if (missingSiteCandidates.length > 0) {
    await Promise.allSettled(
      missingSiteCandidates.map(async (c) => {
        const found = await findBusinessWebsite(c.name, c.city);
        if (found) c.rawWebsite = found;
      })
    );
  }

  // 3. Verify websites & crawl main up-to-4 pages for screenshots + site audit in parallel
  const verifyCap = Math.min(Math.max(target + 10, 25), 55);
  const withWebsiteCandidates = mergedCandidates.filter((c) => Boolean(c.rawWebsite)).slice(0, verifyCap);
  const siteChecks = new Map();

  await Promise.allSettled(
    withWebsiteCandidates.map(async (c, idx) => {
      // Deep 4-page crawl for the top batch (within target); fast homepage crawl beyond that so total latency stays low
      const maxPages = idx < Math.min(target, 30) ? 4 : 1;
      const check = await crawlWebsiteMainPages(c.rawWebsite, { timeoutMs: 2500, maxPages });
      siteChecks.set(c.osmKey, check);
    })
  );

  // Filter & build structured leads
  const enriched = mergedCandidates.map((c) => {
    const check = siteChecks.get(c.osmKey);
    const verifiedWebsite = check?.reachable ? check.finalUrl || c.rawWebsite : null;

    const ig = check?.socials?.instagram || c.osmSocials.instagram || null;
    const fb = check?.socials?.facebook || c.osmSocials.facebook || null;
    const li = check?.socials?.linkedin || c.osmSocials.linkedin || null;
    const tw = check?.socials?.twitter || c.osmSocials.twitter || null;

    const emails = Array.from(
      new Set([c.email, ...(check?.emails || [])].filter((e) => e && e.includes('@')))
    );

    const mapsQuery = c.lat && c.lon
      ? `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lon}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name} ${c.address} ${country}`)}`;

    const socialProfiles = [];
    if (li) socialProfiles.push({ platform: 'LinkedIn', url: li });
    if (ig) socialProfiles.push({ platform: 'Instagram', url: ig });
    if (tw) socialProfiles.push({ platform: 'Twitter', url: tw });
    if (fb) socialProfiles.push({ platform: 'Facebook', url: fb });
    socialProfiles.push({ platform: 'Google Maps', url: mapsQuery });

    return {
      ...c,
      website_url: verifiedWebsite,
      website_status: verifiedWebsite ? 'has_website' : 'no_website',
      emails,
      social_profiles: socialProfiles,
      maps_url: mapsQuery,
      website_reachable: Boolean(verifiedWebsite),
      captured_pages: check?.captured_pages || [],
      site_audit: check?.site_audit || null,
      crawled_pages_count: check?.captured_pages?.length || (verifiedWebsite ? 1 : 0),
    };
  });

  // Sort: live verified websites first (unless filter explicitly wants no_website)
  enriched.sort((a, b) => {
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
  };
}
