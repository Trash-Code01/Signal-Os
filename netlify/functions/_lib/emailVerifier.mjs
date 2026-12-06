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
  'wixpress.com', 'wix.com', 'squarespace.com', 'wordpress.org',
  'wordpress.com', 'schema.org', 'w3.org',
]);

const mxCache = new Map();

export function normalizeEmailCandidate(raw = '') {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^mailto:/i, '')
    .split('?')[0]
    .replace(/^(?:\\?u003[ce]|&[lg]t;)+/i, '')
    .replace(/^[<>"'.,;:\s]+|[<>"'.,;:\s]+$/g, '');
  if (!clean || clean.length > 254 || clean.includes('..')) return null;
  if (/\.(png|jpg|jpeg|gif|svg|webp|ico|pdf)$/i.test(clean)) return null;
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
      new Promise((_, reject) => setTimeout(() => reject(new Error('DNS_TIMEOUT')), 3500)),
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

async function checkDisifyApi(email) {
  try {
    const res = await fetch(`https://www.disify.com/api/email/${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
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

  const domain = email.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { email, valid: false, status: 'invalid', reason: 'disposable_domain', mx_hosts: [] };
  }
  if (JUNK_DOMAINS.has(domain) || /\.(example|invalid|localhost|test)$/i.test(domain)) {
    return { email, valid: false, status: 'invalid', reason: 'non_routable_domain', mx_hosts: [] };
  }

  const [mx, disify] = await Promise.all([
    resolveDomainMx(domain),
    checkDisifyApi(email),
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
  ).slice(0, 10);

  if (unique.length === 0) {
    return { verified: [], rejected: [] };
  }

  const results = await Promise.all(unique.map((em) => verifyEmailDeliverability(em)));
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
