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

      const rawWeb = tags.website || tags['contact:website'] || tags.url || null;
      const normalizedWeb = normalizeHttpUrl(rawWeb);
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

  // 3. Verify websites & crawl live HTML for social links + emails in parallel
  const verifyCap = Math.min(Math.max(target + 15, 25), 75);
  const withWebsiteCandidates = mergedCandidates.filter((c) => Boolean(c.rawWebsite)).slice(0, verifyCap);
  const siteChecks = new Map();

  await Promise.allSettled(
    withWebsiteCandidates.map(async (c) => {
      const check = await verifyAndCrawlWebsite(c.rawWebsite, 2600);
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
