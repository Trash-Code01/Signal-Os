const COUNTRY_CODES = {
  India: 'IN',
  USA: 'US',
  UK: 'GB',
  Australia: 'AU',
};

const STACK_KEYWORDS = {
  b2b_manufacturing: ['manufacturing', 'industrial equipment', 'engineering'],
  manufacturing: ['manufacturing', 'industrial', 'machinery'],
  clinics_healthcare: ['dental clinic', 'dentist', 'medical clinic'],
  healthcare: ['dental', 'clinic', 'medical'],
  restaurants_dining: ['restaurant', 'bistro', 'cafe'],
  hospitality: ['restaurant', 'cafe', 'dining'],
  hvac_contractors: ['hvac', 'air conditioning', 'plumbing'],
  hvac: ['hvac', 'heating', 'plumbing'],
  roofing_solar: ['roofing', 'solar', 'contractor'],
  roofing: ['roofing', 'solar'],
  d2c_etsy_ecommerce: ['boutique', 'clothing store', 'jewelry'],
  ecommerce: ['boutique', 'store', 'shop'],
  real_estate_developers: ['real estate', 'realtor', 'property'],
  real_estate: ['real estate', 'property'],
  wedding_banquets: ['banquet', 'wedding venue', 'event space'],
  events: ['banquet', 'event venue'],
  gyms_fitness: ['gym', 'fitness', 'yoga studio'],
  fitness: ['gym', 'fitness'],
  car_rental_fleet: ['car rental', 'auto rental', 'limousine'],
  automotive: ['car rental', 'auto'],
};

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

export function normalizeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let clean = rawUrl.trim().replace(/['"<>]/g, '');
  if (!clean) return null;
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean.replace(/^\/+/, '')}`;
  }
  try {
    const parsed = new URL(clean);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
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

export async function verifyAndCrawlWebsite(rawUrl, timeoutMs = 2800) {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return { reachable: false, error: 'Invalid URL format' };
  }

  try {
    const res = await fetch(normalized, {
      method: 'GET',
      redirect: 'follow',
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(timeoutMs),
    });

    // Treat 2xx, 3xx, and WAF-protected 401/403/406/429 as live host (browser opens it fine)
    const isLive = res.status < 500 && res.status !== 404 && res.status !== 410;
    if (!isLive) {
      return { reachable: false, status: res.status, error: `HTTP ${res.status}` };
    }

    let extracted = { socials: {}, emails: [] };
    try {
      const ctype = res.headers.get('content-type') || '';
      if (ctype.includes('text/html') && res.status < 400) {
        const html = (await res.text()).slice(0, 180000);
        extracted = extractSocialAndContactsFromHtml(html);
      }
    } catch {
      // Non-fatal HTML read error
    }

    return {
      reachable: true,
      status: res.status,
      finalUrl: res.url || normalized,
      socials: extracted.socials,
      emails: extracted.emails,
    };
  } catch (err) {
    // Try HTTP fallback if HTTPS failed TLS
    if (normalized.startsWith('https://')) {
      try {
        const httpUrl = normalized.replace(/^https:\/\//i, 'http://');
        const res2 = await fetch(httpUrl, {
          method: 'GET',
          redirect: 'follow',
          headers: BROWSER_HEADERS,
          signal: AbortSignal.timeout(2000),
        });
        const isLive = res2.status < 500 && res2.status !== 404 && res2.status !== 410;
        if (isLive) {
          return {
            reachable: true,
            status: res2.status,
            finalUrl: res2.url || httpUrl,
            socials: {},
            emails: [],
          };
        }
      } catch {}
    }

    return {
      reachable: false,
      error: err?.cause?.code || err?.message || 'Site unreachable',
    };
  }
}

export async function discoverLiveBusinesses(params = {}) {
  const country = String(params.country || 'USA').trim();
  const cities =
    Array.isArray(params.cities) && params.cities.length > 0
      ? params.cities
      : [String(params.city || 'Dallas').trim()];
  const industryKey = String(params.industry_stack_id || params.industry || 'clinics_healthcare');
  const subIndustry = String(params.sub_industry || '').trim();
  const target = Math.min(Math.max(1, Number(params.target || 20)), 50);
  const websiteFilter = params.website_filter || 'all';
  const expectedCountryCode = COUNTRY_CODES[country] || '';

  const kwList =
    STACK_KEYWORDS[industryKey] ||
    (subIndustry ? [subIndustry.split('&')[0].trim()] : [industryKey.replace(/_/g, ' ')]);

  const primaryCity = cities[0] || 'Dallas';
  const queries = kwList.slice(0, 3).map((kw) => `${kw} ${primaryCity}`);

  // 1. Fetch real businesses across queries in parallel from Photon (OpenStreetMap)
  const photonFeatures = [];
  const seenOsm = new Set();

  const photonResults = await Promise.allSettled(
    queries.map(async (q) => {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=15`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data?.features || [];
    })
  );

  for (const r of photonResults) {
    if (r.status !== 'fulfilled') continue;
    for (const f of r.value) {
      const p = f?.properties || {};
      if (!p.osm_id || !p.osm_type || !p.name) continue;
      if (expectedCountryCode && p.countrycode && p.countrycode.toUpperCase() !== expectedCountryCode) {
        continue;
      }
      const key = `${p.osm_type}${p.osm_id}`;
      if (!seenOsm.has(key)) {
        seenOsm.add(key);
        photonFeatures.push(f);
      }
    }
  }

  if (photonFeatures.length === 0) {
    return { success: true, leads: [], source: 'osm_photon', discoveredCount: 0 };
  }

  // 2. Batch lookup OSM tags (website, phone, email, social tags, full address) via Nominatim
  const osmIds = photonFeatures
    .slice(0, 40)
    .map((f) => `${f.properties.osm_type}${f.properties.osm_id}`)
    .join(',');

  let nomItems = [];
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/lookup?osm_ids=${osmIds}&format=json&extratags=1&addressdetails=1`,
      {
        headers: { 'User-Agent': 'SignalOS-LeadIntel/1.0 (hello@devacia.com)' },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (nomRes.ok) {
      nomItems = await nomRes.json();
    }
  } catch {
    nomItems = [];
  }

  const nomByKey = new Map();
  for (const item of Array.isArray(nomItems) ? nomItems : []) {
    const typePrefix =
      item.osm_type === 'node' ? 'N' : item.osm_type === 'way' ? 'W' : item.osm_type === 'relation' ? 'R' : '';
    if (typePrefix && item.osm_id) {
      nomByKey.set(`${typePrefix}${item.osm_id}`, item);
    }
  }

  // Merge Photon + Nominatim records
  const mergedCandidates = photonFeatures.slice(0, 30).map((f) => {
    const p = f.properties;
    const key = `${p.osm_type}${p.osm_id}`;
    const nom = nomByKey.get(key);
    const tags = nom?.extratags || {};
    const addr = nom?.address || {};
    const coords = Array.isArray(f.geometry?.coordinates) ? f.geometry.coordinates : null;

    const rawWeb = tags.website || tags['contact:website'] || tags.url || null;
    const rawPhone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
    const rawEmail = tags.email || tags['contact:email'] || '';
    const cityVal =
      p.city || addr.city || addr.town || addr.suburb || addr.county || primaryCity;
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
      lat: coords ? coords[1] : nom?.lat ? Number(nom.lat) : null,
      lon: coords ? coords[0] : nom?.lon ? Number(nom.lon) : null,
      rawWebsite: normalizeHttpUrl(rawWeb),
      phone: rawPhone,
      email: rawEmail ? String(rawEmail).trim().toLowerCase() : '',
      osmSocials,
    };
  });

  // 3. Verify websites & crawl live HTML for social links + emails in parallel (fast 2.8s cap)
  const withWebsiteCandidates = mergedCandidates.filter((c) => Boolean(c.rawWebsite)).slice(0, 18);
  const siteChecks = new Map();

  await Promise.allSettled(
    withWebsiteCandidates.map(async (c) => {
      const check = await verifyAndCrawlWebsite(c.rawWebsite, 3400);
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
