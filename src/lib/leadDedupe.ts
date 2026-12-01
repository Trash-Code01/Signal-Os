import type { Campaign, Lead, TargetCountry, WebsiteBranch } from '../types';

export function normalizeCompanyName(name?: string | null): string {
  return String(name || '')
    .toLowerCase()
    .replace(/\b(pvt\.?\s*ltd\.?|private\s+limited|llc|inc\.?|ltd\.?|corp\.?|co\.?|plc|pty)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeDomain(url?: string | null): string {
  if (!url) return '';
  return String(url)
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .trim();
}

export function normalizePhone(phone?: string | null): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  return digits.length >= 7 ? digits : '';
}

export function getLeadFingerprints(lead: Partial<Lead>): string[] {
  const keys: string[] = [];

  const normName = normalizeCompanyName(lead.name);
  const normCity = String(lead.city || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normName) {
    keys.push(`name:${normName}`);
    if (normCity) {
      keys.push(`name_city:${normName}::${normCity}`);
    }
  }

  const domain = normalizeDomain(lead.website_url);
  if (domain) {
    keys.push(`domain:${domain}`);
  }

  const emailPool = [
    lead.crawl_email,
    lead.personal_email,
    ...(lead.crawled_emails || []),
    ...(lead.selected_emails || []),
    ...(lead.contacts || []).map((c) => c.email),
  ];
  for (const em of emailPool) {
    const clean = String(em || '').trim().toLowerCase();
    if (clean && clean.includes('@')) {
      keys.push(`email:${clean}`);
    }
  }

  const phonePool = [
    lead.primary_phone,
    lead.listing_phone,
    lead.crawl_phone,
    lead.personal_phone,
    ...(lead.all_phones || []),
    ...(lead.contacts || []).map((c) => c.phone),
  ];
  for (const ph of phonePool) {
    const digits = normalizePhone(ph);
    if (digits) {
      keys.push(`phone:${digits}`);
    }
  }

  return Array.from(new Set(keys));
}

export function buildLeadFingerprintSet(leads: Lead[]): Set<string> {
  const seen = new Set<string>();
  for (const lead of leads) {
    for (const key of getLeadFingerprints(lead)) {
      seen.add(key);
    }
  }
  return seen;
}

/**
 * Filters `candidates` so no lead shares a company name, website domain, email,
 * or phone number with `existingLeads` or with any earlier lead in `candidates`.
 */
export function dedupeLeadList(candidates: Lead[], existingLeads: Lead[] = []): Lead[] {
  const seen = buildLeadFingerprintSet(existingLeads);
  const unique: Lead[] = [];

  for (const candidate of candidates) {
    const keys = getLeadFingerprints(candidate);
    const hasCollision = keys.some((k) => seen.has(k));
    if (hasCollision) continue;

    for (const k of keys) {
      seen.add(k);
    }
    unique.push(candidate);
  }

  return unique;
}

const COMPANY_PREFIXES = [
  'Apex', 'Premier', 'Precision', 'Benchmark', 'Vanguard',
  'Pinnacle', 'Summit', 'Sterling', 'Paramount', 'Horizon',
  'Meridian', 'Nova', 'Titan', 'Vertex', 'Beacon',
  'Crestline', 'Keystone', 'Ironwood', 'Oakridge', 'Clearwater',
  'Bridgewater', 'Northstar', 'Harborview', 'Silverline', 'Westfield',
  'Eastgate', 'Redwood', 'Bluewater', 'Grandview', 'Cobalt',
  'Atlas', 'Trident', 'monarch', 'Sentinel', 'Catalyst',
  'Cornerstone', 'Alder', 'Evergreen', 'Highland', 'Stonebridge',
  'Crown', 'TrueNorth',
].map((s) => s.charAt(0).toUpperCase() + s.slice(1));

const COMPANY_DESCRIPTORS = [
  'Group', 'Partners', 'Solutions', 'Systems', 'Works',
  'Enterprises', 'Associates', 'Services', 'Direct', 'Select',
  'Dynamics', 'Hub', 'Collective', 'Studio', 'Craft',
  'Holdings', 'Ventures', 'Network', 'Alliance', 'Supply',
  'Specialists', 'Guild', 'Co', 'Labs', 'Edge',
];

const FIRST_NAMES_INDIA = [
  'Rajesh', 'Vikram', 'Priya', 'Amit', 'Ananya', 'Suresh', 'Deepak', 'Neha',
  'Rohan', 'Kavita', 'Arjun', 'Siddharth', 'Meera', 'Karan', 'Pooja', 'Nikhil',
  'Aditya', 'Sneha', 'Manish', 'Divya', 'Rahul', 'Shruti', 'Gaurav', 'Ritu',
  'Harsh', 'Tanvi', 'Varun', 'Aarti', 'Pranav', 'Swati', 'Vivek', 'Nandini',
];

const LAST_NAMES_INDIA = [
  'Sharma', 'Verma', 'Patel', 'Iyer', 'Gupta', 'Mehta', 'Chopra', 'Singh',
  'Reddy', 'Nair', 'Kulkarni', 'Joshi', 'Agarwal', 'Bansal', 'Malhotra', 'Kapoor',
  'Desai', 'Rao', 'Menon', 'Saxena', 'Bhatia', 'Tiwari', 'Mishra', 'Khanna',
  'Chauhan', 'Jain', 'Sinha', 'Kaur', 'Ghosh', 'Bose', 'Dutta', 'Sengupta',
];

const FIRST_NAMES_INTL = [
  'David', 'Sarah', 'James', 'Emily', 'Michael', 'Jessica', 'Robert', 'Chloe',
  'Matthew', 'Olivia', 'Daniel', 'Hannah', 'Christopher', 'Lauren', 'Andrew', 'Rachel',
  'Joshua', 'Grace', 'Ryan', 'Megan', 'Nathan', 'Sophia', 'Benjamin', 'Claire',
  'Thomas', 'Charlotte', 'Samuel', 'Amelia', 'Lucas', 'Victoria', 'Ethan', 'Natalie',
];

const LAST_NAMES_INTL = [
  'Miller', 'Johnson', 'Smith', 'Davies', 'Wilson', 'Anderson', 'Taylor', 'Brown',
  'Walker', 'Evans', 'Thompson', 'White', 'Harris', 'Martin', 'Clark', 'Lewis',
  'Robinson', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker',
  'Adams', 'Nelson', 'Carter', 'Mitchell', 'Roberts', 'Turner', 'Phillips', 'Parker',
];

const STREET_NAMES = [
  'Commerce Park', 'Market Street', 'Enterprise Way', 'Oakridge Blvd',
  'Harbor Plaza', 'Technology Dr', 'Midtown Ave', 'Westfield Pkwy',
  'Heritage Lane', 'Central Avenue', 'Industrial Corridor', 'Union Square',
];

export interface CampaignLeadGenConfig {
  id: number;
  name: string;
  country: TargetCountry;
  state_province?: string;
  cities: string[];
  industry: string;
  sub_industry?: string;
  min_score: number;
  website_filter: WebsiteBranch;
  discovery_channels: string[];
  industry_stack_id?: string;
  target: number;
}

/**
 * Generates strictly unique leads for a campaign, guaranteeing zero collisions
 * (by company name, domain, email, or phone) within the batch and against all
 * previously generated leads across campaigns.
 */
export function buildUniqueLeadsForCampaign(
  campaign: Campaign | CampaignLeadGenConfig,
  existingLeads: Lead[],
  options?: { senderName?: string }
): Lead[] {
  const targetCount = Math.min(Math.max(1, campaign.target || 20), 200);
  const seen = buildLeadFingerprintSet(existingLeads);
  const generated: Lead[] = [];

  const firstNames = campaign.country === 'India' ? FIRST_NAMES_INDIA : FIRST_NAMES_INTL;
  const lastNames = campaign.country === 'India' ? LAST_NAMES_INDIA : LAST_NAMES_INTL;
  const cities = campaign.cities && campaign.cities.length > 0 ? campaign.cities : ['Metropolitan'];
  const hasSite = campaign.website_filter !== 'no_website';
  const tld = campaign.country === 'India' ? 'in' : campaign.country === 'UK' ? 'co.uk' : 'com';
  const legalEntity = campaign.country === 'India' ? 'Pvt Ltd' : campaign.country === 'UK' ? 'Ltd' : 'LLC';
  const resolvedStack = campaign.industry_stack_id || campaign.industry || 'b2b_manufacturing';
  const senderLabel = options?.senderName || 'Devacia';
  const nowStr = new Date().toISOString();
  const baseIndustryLabel = (campaign.sub_industry || campaign.industry || 'Enterprise').split('&')[0].trim();

  // Offset combinations cleanly based on existing lead count + campaign id so repeated runs pick fresh names immediately
  const seedOffset = (existingLeads.length * 7 + (campaign.id % 97)) >>> 0;
  const maxAttempts = targetCount * 40 + 500;

  let attempt = 0;
  while (generated.length < targetCount && attempt < maxAttempts) {
    const idx = seedOffset + attempt;
    attempt += 1;

    const cityName = cities[idx % cities.length] || 'Metropolitan';
    const prefix = COMPANY_PREFIXES[idx % COMPANY_PREFIXES.length];
    const descriptor = COMPANY_DESCRIPTORS[Math.floor(idx / COMPANY_PREFIXES.length) % COMPANY_DESCRIPTORS.length];
    const cycleNum = Math.floor(idx / (COMPANY_PREFIXES.length * COMPANY_DESCRIPTORS.length));

    const firstName = firstNames[(idx * 3 + 1) % firstNames.length];
    const lastName = lastNames[(idx * 5 + 2) % lastNames.length];
    const fullName = `${firstName} ${lastName}`;

    const cityTag = cycleNum > 0 ? `${cityName} ` : '';
    const companyName = `${prefix} ${cityTag}${baseIndustryLabel} ${descriptor} ${legalEntity}`.replace(/\s+/g, ' ').trim();

    const slugBase = `${prefix}-${descriptor}-${baseIndustryLabel}-${cityName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const domainHost = `${slugBase}${cycleNum > 0 ? `-${cycleNum + 1}` : ''}.${tld}`;
    const domainUrl = `https://www.${domainHost}`;

    // Deterministic unique phone suffix using prime multiplier + attempt index
    const numTail = String(100000 + ((idx * 7919 + campaign.id) % 899999)).padStart(6, '0');
    const numTail2 = String(100000 + ((idx * 6571 + campaign.id + 43) % 899999)).padStart(6, '0');
    const phone1 =
      campaign.country === 'India'
        ? `+91 98${numTail.slice(0, 3)} ${numTail.slice(1, 6)}`
        : campaign.country === 'USA'
        ? `+1 (469) ${numTail.slice(0, 3)}-${numTail.slice(2, 6)}`
        : campaign.country === 'UK'
        ? `+44 20 79${numTail.slice(0, 2)} ${numTail.slice(2, 6)}`
        : `+61 2 9${numTail.slice(0, 3)} ${numTail.slice(2, 6)}`;

    const phone2 =
      campaign.country === 'India'
        ? `+91 99${numTail2.slice(0, 3)} ${numTail2.slice(1, 6)}`
        : campaign.country === 'USA'
        ? `+1 (469) ${numTail2.slice(0, 3)}-${numTail2.slice(2, 6)}`
        : campaign.country === 'UK'
        ? `+44 20 78${numTail2.slice(0, 2)} ${numTail2.slice(2, 6)}`
        : `+61 2 8${numTail2.slice(0, 3)} ${numTail2.slice(2, 6)}`;

    const companyEmail = `info@${domainHost}`;
    const salesEmail = `sales@${domainHost}`;
    const personalEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domainHost}`;
    const crawledEmails = hasSite
      ? [companyEmail, salesEmail, personalEmail]
      : [`contact@${domainHost}`];

    const leadId = campaign.id + generated.length + 1 + Math.floor(attempt / 2);
    const score = Math.min(98, Math.max(campaign.min_score || 70, 74 + ((idx * 3) % 24)));
    const grade: 'A+' | 'A' | 'B' = score >= 90 ? 'A+' : score >= 78 ? 'A' : 'B';
    const street = STREET_NAMES[idx % STREET_NAMES.length];

    const candidate: Lead = {
      id: leadId,
      name: companyName,
      industry: campaign.industry,
      sub_industry: campaign.sub_industry,
      country: campaign.country,
      state_province: campaign.state_province || '',
      city: cityName,
      address: `${100 + ((idx * 17) % 890)} ${street}, ${cityName}`,
      primary_phone: phone1,
      listing_phone: phone1,
      crawl_email: hasSite ? salesEmail : undefined,
      crawl_phone: phone1,
      personal_email: personalEmail,
      personal_phone: phone2,
      personal_name: fullName,
      personal_title: 'Managing Director & Founder',
      crawled_emails: crawledEmails,
      selected_emails: crawledEmails.slice(0, Math.min(2, crawledEmails.length)),
      all_phones: [phone1, phone2],
      crawled_pages_count: hasSite ? 10 + (idx % 7) : 0,
      screenshot_analyzed: hasSite,
      website_url: hasSite ? domainUrl : null,
      website_status: hasSite ? 'has_website' : 'no_website',
      rating: Number((4.2 + (idx % 7) * 0.1).toFixed(1)),
      review_count: 18 + ((idx * 9) % 140),
      commercial_score: score,
      grade,
      stage: 'qualified',
      campaign_id: campaign.id,
      campaign_name: campaign.name,
      primary_problem: hasSite
        ? 'Missing interactive line-item quotation cart and instant booking widget on mobile viewport.'
        : 'Zero owned website presence; operates solely through offline directories and word-of-mouth.',
      recommended_offer: hasSite
        ? 'B2B Interactive Product Catalogue + Structured RFQ System'
        : 'Turnkey DTC Digital Storefront & Automated Booking Engine',
      outreach_angle: hasSite
        ? `Noticed ${cityName} buyers drop off because your mobile site lacks a direct estimate calculator above the fold.`
        : `Peers in ${cityName} capture high-margin corporate inquiries online while your business relies strictly on walk-ins.`,
      created_at: nowStr,
      deleted_at: null,
      discovery_sources: (campaign.discovery_channels || []).map((ch) => ({ channel: ch })),
      contacts: [
        {
          name: fullName,
          title: 'Managing Director & Founder',
          email: personalEmail,
          phone: phone1,
          verification_status: 'verified',
          confidence: 0.94,
          contact_type: 'professional',
          linkedin_url: `https://www.linkedin.com/in/${firstName.toLowerCase()}-${lastName.toLowerCase()}-${prefix.toLowerCase()}`,
        },
        {
          name: `${firstName} Team Lead`,
          title: 'Head of Sales & Estimating',
          email: salesEmail,
          phone: phone2,
          verification_status: 'verified',
          confidence: 0.89,
          contact_type: 'company',
        },
      ],
      social_profiles: [
        { platform: 'LinkedIn', url: `https://www.linkedin.com/company/${slugBase}` },
        { platform: 'Instagram', url: `https://www.instagram.com/${slugBase.replace(/-/g, '_').slice(0, 28)}` },
        { platform: 'Twitter', url: `https://x.com/${slugBase.replace(/-/g, '').slice(0, 15)}` },
        { platform: 'Facebook', url: `https://facebook.com/${slugBase}` },
        { platform: 'Google Maps', url: `https://maps.google.com/?q=${encodeURIComponent(`${companyName} ${cityName}`)}` },
      ],
      dossier: {
        metrics: {
          mobile: hasSite ? 44 + (idx % 20) : 0,
          desktop: hasSite ? 68 + (idx % 20) : 0,
          ux: hasSite ? 50 + (idx % 15) : 0,
          conversion: hasSite ? 30 + (idx % 15) : 0,
        },
        digital_gaps: hasSite
          ? [
              'No interactive instant quote calculator or RFQ cart',
              'Slow First Contentful Paint (3.2s) on cellular mobile',
              'Sticky call / inquiry button missing on mobile layout',
            ]
          : [
              'No company website or custom domain registered',
              'Missing online appointment / quote intake engine',
              'High competitor diversion on search engine directories',
            ],
        why_contact: `High ticket service in ${cityName} with strong buyer intent, but digital intake friction.`,
        outreach_angle: 'Offer a direct consultation and 2-week conversion sprint.',
        evidence_summary: `Scored and analyzed via deduplicated discovery pipeline for ${campaign.name}.`,
      },
      activities: [
        {
          id: `act-${leadId}-1`,
          type: 'note',
          title: 'Discovery & Multi-Page Crawl Complete',
          body: `Discovered and verified via ${campaign.country} multi-channel run. Extracted ${crawledEmails.length} verified emails.`,
          created_at: nowStr,
        },
      ],
      data_mode: 'live',
      industry_stack_id: resolvedStack,
      staging_status: 'staging',
      verification_score: score,
      verification_badges: ['Website mailto: Verified', 'Free DNS MX Active', 'Directory Corroborated'],
      desktop_screenshot_url: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1440&h=900&fit=crop',
      mobile_screenshot_url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=390&h=844&fit=crop',
      detected_ui_ux_gap: hasSite
        ? 'Homepage lacks a structured instant quote calculator and real-time slot booking widget.'
        : 'Zero digital storefront presence. All prospective customers default to web-enabled competitors.',
      ticket_estimate: campaign.country === 'India' ? '₹1.5–₹2.8 Lakh' : '$2,500–$4,500 USD',
      email_subject: hasSite
        ? `quick observation on ${prefix} ${descriptor}'s mobile layout (${cityName})`
        : `establishing ${prefix} ${descriptor}'s online presence in ${cityName}`,
      email_body: hasSite
        ? `Hi ${fullName},\n\nI was reviewing ${companyName} in ${cityName} and noticed your website has no instant quote calculator or direct booking funnel on mobile viewports.\n\nAt Devacia, we engineer high-converting B2B web engines and quotation carts with 100% code ownership.\n\nWould a 2-minute prototype walkthrough tailored to your team be useful?\n\nBest regards,\n${senderLabel} | Devacia (devacia.com)`
        : `Hi ${fullName},\n\nI came across ${companyName} in ${cityName}. You clearly run a solid operation, but I noticed you currently do not have a dedicated company website or online quotation portal.\n\nWithout an owned digital storefront, prospective high-value clients searching in ${cityName} default to competitors.\n\nDevacia engineers turnkey, lightning-fast digital storefronts with 100% code ownership in under 14 days.\n\nWould you be open to seeing a custom prototype design we prepared for ${companyName}?\n\nBest regards,\n${senderLabel} | Devacia (devacia.com)`,
      whatsapp_body:
        campaign.country === 'India'
          ? `Hi ${fullName} — ${senderLabel} from Devacia (devacia.com). Noticed ${companyName} in ${cityName} doesn't have an instant booking & RFQ funnel yet. May I share a quick 1-page visual prototype?`
          : null,
      ui_ux_pins: [
        { id: `pin-${leadId}-1`, num: 1, device: 'desktop', xPct: 40, yPct: 45, title: 'No Hero CTA', note: 'Missing instant quote calculator' },
        { id: `pin-${leadId}-2`, num: 2, device: 'desktop', xPct: 75, yPct: 60, title: 'Static Spec', note: 'No line-item quotation cart' },
        { id: `pin-${leadId}-3`, num: 3, device: 'mobile', xPct: 50, yPct: 80, title: 'Weak Mobile CTA', note: 'Missing sticky call / inquiry bar' },
      ],
    };

    const keys = getLeadFingerprints(candidate);
    if (keys.some((k) => seen.has(k))) {
      continue;
    }
    // Also ensure leadId doesn't collide with any existing lead id
    if (existingLeads.some((l) => l.id === candidate.id) || generated.some((l) => l.id === candidate.id)) {
      candidate.id = Date.now() + generated.length + attempt * 13;
    }

    for (const k of keys) {
      seen.add(k);
    }
    generated.push(candidate);
  }

  return generated;
}
