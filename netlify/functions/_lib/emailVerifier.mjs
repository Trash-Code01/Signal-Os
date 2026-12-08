import dns from 'node:dns/promises';

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'tempmail.com',
  'temp-mail.org', '10minutemail.com', 'yopmail.com', 'throwawaymail.com',
  'trashmail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'fakeinbox.com', 'mintemail.com', 'mohmal.com',
]);

const JUNK_DOMAINS = new Set([
  'example.com', 'example.org', 'example.net', 'sentry.io',
  'domain.com', 'email.com', 'test.com', 'yourdomain.com', 'yoursite.com',
  'company.com', 'business.com', 'mysite.com', 'website.com',
  'wixpress.com', 'wix.com', 'squarespace.com', 'wordpress.org',
  'wordpress.com', 'godaddy.com', 'secureserver.net', 'weebly.com',
  'webflow.com', 'shopify.com', 'myshopify.com', 'schema.org', 'w3.org',
  'toasttab.com', 'chownow.com', 'bentobox.com', 'getbento.com',
  'opentable.com', 'resy.com', 'doordash.com', 'ubereats.com',
  'grubhub.com', 'postmates.com', 'seamless.com',
  'hubspot.com', 'mailchimp.com', 'klaviyo.com', 'constantcontact.com',
  'google.com', 'gstatic.com', 'googleapis.com',
]);

const JUNK_LOCAL_PARTS = new Set([
  'noreply', 'no-reply', 'donotreply', 'do-not-reply', 'mailer-daemon',
  'postmaster', 'bounce', 'bounces', 'user', 'example', 'yourname',
  'name', 'filler', 'placeholder', 'test', 'email', 'sample',
]);

const mxCache = new Map();
const disifyDomainCache = new Map();
let disifyConsecutiveFailures = 0;

export function normalizeEmailCandidate(raw = '') {
  let clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^mailto:/i, '')
    .split('?')[0]
    .replace(/^(?:\\?u003[ce]|&[lg]t;)+/i, '')
    .replace(/^%20+|%20+$/gi, '')
    .replace(/^[<>"'.,;:\s]+|[<>"'.,;:\s]+$/g, '');
  try {
    clean = decodeURIComponent(clean).trim().toLowerCase();
  } catch {}
  if (!clean || clean.length > 254 || clean.includes('..')) return null;
  if (/\.(png|jpg|jpeg|gif|svg|webp|ico|pdf|css|js)$/i.test(clean)) return null;
  if (!EMAIL_RE.test(clean)) return null;
  return clean;
}

async function resolveDomainMx(domain) {
  if (mxCache.has(domain)) {
    return mxCache.get(domain);
  }
  let result;
  try {
    const records = await Promise.race([
      dns.resolveMx(domain),
      new Promise((_, reject) => setTimeout(() => reject(new Error('DNS_TIMEOUT')), 2000)),
    ]);
    const validHosts = (records || [])
      .map((r) => String(r?.exchange || '').replace(/\.$/, '').toLowerCase())
      .filter((h) => h && h !== '.');
    if (validHosts.length > 0) {
      result = { ok: true, hosts: validHosts, reason: 'mx_found' };
    } else {
      result = { ok: false, hosts: [], reason: 'null_mx_record' };
    }
  } catch (err) {
    const code = err?.code || err?.message || 'DNS_ERROR';
    result = { ok: false, hosts: [], reason: String(code).toLowerCase() };
  }
  mxCache.set(domain, result);
  return result;
}

async function checkDisifyApi(email, domain) {
  if (disifyConsecutiveFailures >= 3) return null;
  if (domain && disifyDomainCache.has(domain)) {
    return disifyDomainCache.get(domain);
  }
  try {
    const res = await fetch(`https://www.disify.com/api/email/${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) {
      disifyConsecutiveFailures += 1;
      return null;
    }
    const data = await res.json();
    if (data && typeof data === 'object') {
      disifyConsecutiveFailures = 0;
      if (domain) disifyDomainCache.set(domain, data);
      return data;
    }
    return null;
  } catch {
    disifyConsecutiveFailures += 1;
    return null;
  }
}

/**
 * Verify that an email is syntactically valid, non-disposable, and backed by live MX records
 * + Disify free verification API before surfacing or sending outreach.
 */
export async function verifyEmailDeliverability(rawEmail) {
  const email = normalizeEmailCandidate(rawEmail);
  if (!email) {
    return { email: null, valid: false, status: 'invalid', reason: 'invalid_syntax', mx_hosts: [] };
  }

  const [localPart, domain] = email.split('@');
  if (JUNK_LOCAL_PARTS.has(localPart)) {
    return { email, valid: false, status: 'invalid', reason: 'placeholder_or_noreply_address', mx_hosts: [] };
  }
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { email, valid: false, status: 'invalid', reason: 'disposable_domain', mx_hosts: [] };
  }
  if (JUNK_DOMAINS.has(domain) || /\.(example|invalid|localhost|test)$/i.test(domain)) {
    return { email, valid: false, status: 'invalid', reason: 'non_routable_domain', mx_hosts: [] };
  }

  const [mx, disify] = await Promise.all([
    resolveDomainMx(domain),
    checkDisifyApi(email, domain),
  ]);

  if (disify) {
    if (disify.disposable === true) {
      return { email, valid: false, status: 'invalid', reason: 'disposable_domain', mx_hosts: mx.hosts };
    }
    if (disify.format === false) {
      return { email, valid: false, status: 'invalid', reason: 'disify_invalid_format', mx_hosts: mx.hosts };
    }
    if (disify.dns === false && !mx.ok) {
      return { email, valid: false, status: 'invalid', reason: 'domain_dns_or_mx_unreachable', mx_hosts: [] };
    }
  }

  if (!mx.ok) {
    // Allow only if Disify explicitly confirmed DNS & MX routing after a transient local DNS timeout
    if (mx.reason === 'dns_timeout' && disify?.dns === true) {
      return { email, valid: true, status: 'verified', reason: 'disify_verified', mx_hosts: [] };
    }
    return { email, valid: false, status: 'invalid', reason: mx.reason || 'no_mx_records', mx_hosts: [] };
  }

  return {
    email,
    valid: true,
    status: 'verified',
    reason: disify?.dns ? 'mx_and_disify_verified' : 'mx_verified',
    mx_hosts: mx.hosts,
  };
}

export async function filterVerifiedEmails(emails = []) {
  const unique = Array.from(
    new Set((Array.isArray(emails) ? emails : []).map(normalizeEmailCandidate).filter(Boolean))
  ).slice(0, 200);

  if (unique.length === 0) {
    return { verified: [], rejected: [] };
  }

  // Run in bounded batches of 25 so large campaigns verify quickly without throttling Disify
  const results = [];
  for (let i = 0; i < unique.length; i += 25) {
    const chunk = unique.slice(i, i + 25);
    const chunkRes = await Promise.all(chunk.map((em) => verifyEmailDeliverability(em)));
    results.push(...chunkRes);
  }
  const verified = [];
  const rejected = [];
  for (const r of results) {
    if (r.valid && r.email) {
      verified.push(r.email);
    } else if (r.email) {
      rejected.push({ email: r.email, reason: r.reason });
    }
  }
  return { verified, rejected };
}
