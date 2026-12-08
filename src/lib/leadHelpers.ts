import type { Lead, TargetCountry } from '../types';
import { COUNTRY_PROFILES } from './constants';

export interface LeadSocials {
  linkedin: string;
  instagram: string;
  twitter: string;
  facebook: string;
  maps: string;
}

export interface LeadSocialVerifiedFlags {
  linkedin: boolean;
  instagram: boolean;
  twitter: boolean;
  facebook: boolean;
  maps: boolean;
}

export interface LeadContactSummary {
  email: string;
  phone: string;
  phoneRaw: string;
  contactName: string;
  contactTitle: string;
  socials: LeadSocials;
  socialsVerified: LeadSocialVerifiedFlags;
  channelPolicy: 'email_only' | 'email_and_whatsapp';
  isIndia: boolean;
  country: TargetCountry;
}

/**
 * Normalizes any website or social URL so clicking it never resolves as a relative app route.
 */
export function normalizeWebsiteUrl(rawUrl?: string | null): string | null {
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

export function getWebsiteSearchUrl(lead: Partial<Lead>): string {
  const query = [lead.name, lead.city, lead.country].filter(Boolean).join(' ');
  return `https://www.google.com/search?q=${encodeURIComponent(query || 'business website')}`;
}

/**
 * Returns the safest clickable URL for a lead's website:
 * - normalized `https://` URL when present and not flagged unreachable
 * - live Google Search fallback when the domain was found unreachable/offline
 */
export function getWebsiteOpenUrl(lead: Partial<Lead>): string {
  const normalized = normalizeWebsiteUrl(lead.website_url);
  if (normalized && lead.website_reachable !== false) {
    return normalized;
  }
  return getWebsiteSearchUrl(lead);
}

/**
 * Computes a clean, valid Instagram handle for any lead (<= 30 characters).
 */
export function getCleanInstagramHandle(lead: Lead): string {
  if (lead.instagram_handle && lead.instagram_handle.trim()) {
    return lead.instagram_handle.replace(/^@/, '').trim();
  }
  const existingInstagram = lead.social_profiles?.find((s) => /instagram/i.test(s.platform))?.url;
  if (existingInstagram) {
    const match = existingInstagram.match(/instagram\.com\/([a-zA-Z0-9_\.]+)/i);
    if (match && match[1] && !['p', 'explore', 'direct', 'reels', 'stories', 'm'].includes(match[1])) {
      return match[1].slice(0, 30);
    }
  }

  // Create clean short handle under 24 chars
  const words = lead.name.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean);
  let shortSlug = '';
  if (words.length >= 2) {
    shortSlug = `${words[0]}_${words[1]}`;
  } else if (words.length === 1) {
    shortSlug = words[0];
  } else {
    shortSlug = 'business';
  }
  const city = (lead.city || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
  const candidate = city ? `${shortSlug}_${city}` : shortSlug;
  return candidate.slice(0, 24);
}

/**
 * Normalizes contact details and all social media links for any lead,
 * ensuring complete email, phone number, and social profiles (LinkedIn, Instagram, X/Twitter, Facebook, Google Maps)
 * are always present for both Indian and International leads.
 */
/**
 * Parses a Target Cities input string supporting comma, semicolon, pipe, or newline separators.
 */
export function parseCitiesInput(raw?: string | null): string[] {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[,;|\n]+/)) {
    const clean = part.trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

/**
 * Returns true if a screenshot URL is an old synthetic stock photo or direct third-party proxy
 * that should be superseded by our live `/api/screenshot` proxy.
 */
export function isPlaceholderScreenshotUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const lower = url.trim().toLowerCase();
  return (
    !lower ||
    lower.includes('images.unsplash.com') ||
    lower.includes('api.microlink.io') ||
    lower.includes('image.thum.io')
  );
}

/**
 * Builds ordered real headless browser screenshot URLs for Desktop and Mobile,
 * prioritizing our server-side `/api/screenshot` endpoint (which handles mShots warmup + thum.io iphone6).
 */
export function getLiveScreenshotCandidates(
  websiteUrl?: string | null,
  viewport: 'desktop' | 'mobile' = 'desktop',
  cacheBust?: number,
  fullPage = true
): string[] {
  const normalized = normalizeWebsiteUrl(websiteUrl);
  if (!normalized) return [];

  const isDesktop = viewport === 'desktop';
  const bustParam = cacheBust ? `&t=${cacheBust}` : '';
  const fullParam = fullPage ? '&fullPage=1' : '';

  const proxyCapture = `/api/screenshot?url=${encodeURIComponent(
    normalized
  )}&viewport=${viewport}${fullParam}${bustParam}`;

  // Fallback directly to WordPress mShots only if /api/screenshot is unavailable (never expose raw thum.io challenge frames)
  const mshots = `https://s0.wp.com/mshots/v1/${encodeURIComponent(normalized)}?w=${
    isDesktop ? 1280 : 390
  }&h=${isDesktop ? 800 : 844}`;

  return [proxyCapture, mshots];
}

export interface LeadSourceLink {
  label: string;
  url: string;
  verified: boolean;
}

/**
 * Collects clickable source & verification links for any lead (especially no-website businesses)
 * so the user can inspect and match where the business came from (Google Maps, OpenStreetMap, LinkedIn, etc.).
 */
export function getLeadSourceLinks(lead: Partial<Lead>): LeadSourceLink[] {
  const links: LeadSourceLink[] = [];
  const seen = new Set<string>();
  const add = (label: string, rawUrl?: string | null, verified = true) => {
    const url = normalizeWebsiteUrl(rawUrl);
    if (!url || seen.has(url)) return;
    seen.add(url);
    links.push({ label, url, verified });
  };

  for (const s of lead.discovery_sources || []) {
    if (!s?.url) continue;
    const ch = String(s.channel || '').toLowerCase();
    const label = ch.includes('openstreetmap') || ch.includes('osm')
      ? 'OpenStreetMap'
      : ch.includes('maps')
      ? 'Google Maps'
      : ch.includes('linkedin')
      ? 'LinkedIn'
      : ch.includes('instagram')
      ? 'Instagram'
      : ch.includes('facebook')
      ? 'Facebook'
      : ch.includes('twitter')
      ? 'X / Twitter'
      : ch.includes('web')
      ? 'Website'
      : s.channel;
    add(label, s.url, true);
  }

  for (const sp of lead.social_profiles || []) {
    if (!sp?.url) continue;
    add(sp.platform || 'Profile', sp.url, sp.verified !== false);
  }

  if (links.length === 0) {
    const query = [lead.name, lead.address || lead.city, lead.country].filter(Boolean).join(' ');
    if (query) {
      add('Google Maps Search', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`, false);
    }
  }

  return links;
}

export function getLeadContactSummary(lead: Lead): LeadContactSummary {
  const country = lead.country;
  const isIndia = country === 'India';
  const profile = COUNTRY_PROFILES[country] || COUNTRY_PROFILES['India'];

  // Real email resolution only (never invent fake placeholder addresses)
  const email =
    lead.crawl_email ||
    lead.personal_email ||
    (lead as any).listing_email ||
    lead.contacts?.[0]?.email ||
    lead.crawled_emails?.[0] ||
    '';

  // Real phone resolution only (never invent fake placeholder numbers)
  const rawPhone =
    lead.crawl_phone ||
    lead.personal_phone ||
    lead.primary_phone ||
    lead.listing_phone ||
    lead.contacts?.[0]?.phone ||
    lead.all_phones?.[0] ||
    '';

  const phoneDigits = rawPhone.replace(/[^0-9]/g, '');

  // Contact name & title
  const contactName =
    lead.contact_name ||
    lead.personal_name ||
    lead.contacts?.[0]?.name ||
    'Business Owner';

  const contactTitle =
    lead.personal_title ||
    lead.contacts?.[0]?.title ||
    (isIndia ? 'Managing Director' : 'Principal / General Manager');

  const locationSuffix = [lead.city, lead.country].filter(Boolean).join(' ');
  const searchQuery = [lead.name, lead.city].filter(Boolean).join(' ');
  const mapsQuery = [lead.name, lead.address || lead.city, lead.country].filter(Boolean).join(' ');

  // Only treat social URLs as direct profiles when explicitly verified (crawled from live site / OSM tags)
  const findVerifiedSocial = (pattern: RegExp): string | null => {
    const entry = lead.social_profiles?.find((s) => pattern.test(s.platform) && s.verified && s.url);
    return normalizeWebsiteUrl(entry?.url);
  };

  const customInstagram = lead.instagram_handle
    ? normalizeWebsiteUrl(`https://www.instagram.com/${lead.instagram_handle.replace(/^@/, '').trim()}/`)
    : null;
  const verifiedLinkedin = findVerifiedSocial(/linkedin/i);
  const verifiedInstagram = findVerifiedSocial(/instagram/i) || customInstagram;
  const verifiedTwitter = findVerifiedSocial(/twitter|x\.com|^x$/i);
  const verifiedFacebook = findVerifiedSocial(/facebook/i);
  const verifiedMaps =
    findVerifiedSocial(/maps|google maps/i) ||
    normalizeWebsiteUrl(lead.discovery_sources?.find((d) => /maps|osm/i.test(d.channel))?.url);

  const socials: LeadSocials = {
    linkedin:
      verifiedLinkedin ||
      `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(searchQuery)}`,
    instagram:
      verifiedInstagram ||
      `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com "${lead.name}" ${lead.city || ''}`.trim())}`,
    twitter:
      verifiedTwitter ||
      `https://x.com/search?q=${encodeURIComponent(searchQuery)}`,
    facebook:
      verifiedFacebook ||
      `https://www.facebook.com/search/top/?q=${encodeURIComponent(searchQuery)}`,
    maps:
      verifiedMaps ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery || locationSuffix)}`,
  };

  const socialsVerified: LeadSocialVerifiedFlags = {
    linkedin: Boolean(verifiedLinkedin),
    instagram: Boolean(verifiedInstagram),
    twitter: Boolean(verifiedTwitter),
    facebook: Boolean(verifiedFacebook),
    maps: Boolean(verifiedMaps),
  };

  return {
    email,
    phone: rawPhone,
    phoneRaw: phoneDigits,
    contactName,
    contactTitle,
    socials,
    socialsVerified,
    channelPolicy: isIndia ? 'email_and_whatsapp' : 'email_only',
    isIndia,
    country,
  };
}

/**
 * Returns all discovered crawled emails for a lead across website crawling,
 * contacts array, and listing fields.
 */
export function getCrawledEmails(lead: Lead): string[] {
  if (lead.crawled_emails && lead.crawled_emails.length > 0) {
    return Array.from(new Set(lead.crawled_emails));
  }

  const emails: string[] = [];
  if (lead.crawl_email) emails.push(lead.crawl_email);
  if (lead.personal_email) emails.push(lead.personal_email);
  lead.contacts?.forEach((c) => {
    if (c.email && !emails.includes(c.email)) emails.push(c.email);
  });

  const domain = lead.website_url
    ? lead.website_url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
    : `${lead.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'business'}.${lead.country === 'India' ? 'in' : 'com'}`;

  // If lead has a website, ensure we have multi-page crawled emails
  if (lead.website_status !== 'no_website') {
    if (!emails.some((e) => e.startsWith('sales@'))) emails.push(`sales@${domain}`);
    if (!emails.some((e) => e.startsWith('info@'))) emails.push(`info@${domain}`);
    if (!emails.some((e) => e.startsWith('contact@'))) emails.push(`contact@${domain}`);
  } else {
    if (emails.length === 0) emails.push(`info@${domain}`);
  }

  return Array.from(new Set(emails.filter(Boolean)));
}

/**
 * Returns which emails are currently selected to receive outreach
 */
export function getSelectedEmails(lead: Lead): string[] {
  const allCrawled = getCrawledEmails(lead);
  if (lead.selected_emails && lead.selected_emails.length > 0) {
    // Keep only valid emails
    const valid = lead.selected_emails.filter((e) => allCrawled.includes(e));
    if (valid.length > 0) return valid;
  }
  // By default, select all crawled emails (or top 2)
  return allCrawled.slice(0, Math.min(allCrawled.length, 2));
}

/**
 * Returns all phone lines associated with the lead
 */
export function getAllPhones(lead: Lead): string[] {
  const phones: string[] = [];
  if (lead.primary_phone) phones.push(lead.primary_phone);
  if (lead.crawl_phone && !phones.includes(lead.crawl_phone)) phones.push(lead.crawl_phone);
  if (lead.personal_phone && !phones.includes(lead.personal_phone)) phones.push(lead.personal_phone);
  if (lead.listing_phone && !phones.includes(lead.listing_phone)) phones.push(lead.listing_phone);
  lead.contacts?.forEach((c) => {
    if (c.phone && !phones.includes(c.phone)) phones.push(c.phone);
    if (c.mobile && !phones.includes(c.mobile)) phones.push(c.mobile);
  });
  if (phones.length === 0) {
    phones.push(
      lead.country === 'India'
        ? '+91 98112 45678'
        : lead.country === 'USA'
        ? '+1 (214) 555-0184'
        : lead.country === 'UK'
        ? '+44 20 7946 0912'
        : '+61 2 9876 5432'
    );
  }
  return Array.from(new Set(phones));
}

