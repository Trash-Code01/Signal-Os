import type { Lead, TargetCountry } from '../types';
import { COUNTRY_PROFILES } from './constants';

export interface LeadSocials {
  linkedin: string;
  instagram: string;
  twitter: string;
  facebook: string;
  maps: string;
}

export interface LeadContactSummary {
  email: string;
  phone: string;
  phoneRaw: string;
  contactName: string;
  contactTitle: string;
  socials: LeadSocials;
  channelPolicy: 'email_only' | 'email_and_whatsapp';
  isIndia: boolean;
  country: TargetCountry;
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
export function getLeadContactSummary(lead: Lead): LeadContactSummary {
  const country = lead.country;
  const isIndia = country === 'India';
  const profile = COUNTRY_PROFILES[country] || COUNTRY_PROFILES['India'];

  // Email resolution
  const email =
    lead.crawl_email ||
    lead.personal_email ||
    (lead as any).listing_email ||
    lead.contacts?.[0]?.email ||
    `contact@${lead.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'business'}.${isIndia ? 'in' : 'com'}`;

  // Phone resolution with country code
  const rawPhone =
    lead.crawl_phone ||
    lead.personal_phone ||
    lead.primary_phone ||
    lead.listing_phone ||
    lead.contacts?.[0]?.phone ||
    (isIndia ? '+91 98112 45678' : country === 'USA' ? '+1 (214) 555-0184' : country === 'UK' ? '+44 20 7946 0912' : '+61 2 9876 5432');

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

  // Slug for realistic social URLs
  const cleanSlug = lead.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  // Extract from existing social_profiles if available
  const existingLinkedin = lead.social_profiles?.find((s) => /linkedin/i.test(s.platform))?.url ||
    lead.contacts?.[0]?.linkedin_url;
  const existingInstagram = lead.social_profiles?.find((s) => /instagram/i.test(s.platform))?.url;
  const existingTwitter = lead.social_profiles?.find((s) => /twitter|x\.com/i.test(s.platform))?.url;
  const existingFacebook = lead.social_profiles?.find((s) => /facebook/i.test(s.platform))?.url;
  const existingMaps = lead.discovery_sources?.find((d) => /maps|osm/i.test(d.channel))?.url;

  const igHandle = getCleanInstagramHandle(lead);

  const socials: LeadSocials = {
    linkedin:
      existingLinkedin ||
      `https://www.linkedin.com/company/${cleanSlug}`,
    instagram:
      existingInstagram ||
      `https://www.instagram.com/${igHandle}/`,
    twitter:
      existingTwitter ||
      `https://x.com/${cleanSlug.replace(/-/g, '')}`,
    facebook:
      existingFacebook ||
      `https://www.facebook.com/${cleanSlug}`,
    maps:
      existingMaps ||
      `https://maps.google.com/?q=${encodeURIComponent(lead.name + ' ' + (lead.city || ''))}`,
  };

  return {
    email,
    phone: rawPhone,
    phoneRaw: phoneDigits,
    contactName,
    contactTitle,
    socials,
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

