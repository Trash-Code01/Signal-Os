import { normalizeHttpUrl } from './leadDiscovery.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function checkIfWafGated(targetUrl) {
  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(2500),
    });

    const cfMitigated = (res.headers.get('cf-mitigated') || '').toLowerCase();
    if (cfMitigated.includes('challenge')) {
      return { gated: true, reason: 'Cloudflare bot verification active on target domain' };
    }

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) {
      const sample = (await res.text()).slice(0, 12000).toLowerCase();
      const hasChallengeTitle =
        /<title[^>]*>[^<]*(just a moment|attention required|access denied|security check|ddos-guard|verify you are human)/i.test(
          sample
        );
      const hasTurnstileOrCaptcha =
        /challenges\.cloudflare\.com|cf-turnstile|cf-challenge|__cf_chl_opt|g-recaptcha|h-captcha/i.test(sample) &&
        (res.status === 403 || res.status === 429 || res.status === 503 || hasChallengeTitle);

      if (hasChallengeTitle || hasTurnstileOrCaptcha) {
        return { gated: true, reason: 'Website is gated by Cloudflare / anti-bot verification' };
      }
    }
  } catch {
    // Network timeouts do not confirm WAF gating; let renderers attempt capture
  }
  return { gated: false };
}

async function fetchMshots(targetUrl, width, height) {
  const mshotsUrl = `https://s0.wp.com/mshots/v1/${encodeURIComponent(
    targetUrl
  )}?w=${width}&h=${height}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      await sleep(1800);
    }
    try {
      const res = await fetch(mshotsUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SignalOS/1.0)' },
        signal: AbortSignal.timeout(4000),
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      const isDefaultPlaceholder =
        res.url.endsWith('/default') || res.url.includes('/mshots/v1/default') || ct.includes('gif');
      if (!res.ok || isDefaultPlaceholder || !ct.startsWith('image/')) {
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length >= 22000) {
        return { ok: true, contentType: ct, buffer: buf, provider: 'mshots' };
      }
    } catch {
      // Retry on next attempt
    }
  }
  return { ok: false };
}

async function fetchThum(targetUrl, width, height, isMobile, fullPage = false) {
  const deviceSeg = isMobile ? 'iphone6/' : '';
  const sizeSeg = fullPage ? `fullpage/wait/2/width/${width}/` : `wait/2/width/${width}/crop/${height}/`;
  const thumUrl = `https://image.thum.io/get/${sizeSeg}${deviceSeg}noanimate/${targetUrl}`;
  try {
    const res = await fetch(thumUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(fullPage ? 10500 : 8000),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.startsWith('image/')) return { ok: false };
    const buf = Buffer.from(await res.arrayBuffer());
    // Reject undersized PNGs (<48KB), which are typically blank renders or thum.io error/WAF challenge frames
    if (buf.length < 48000) {
      return { ok: false };
    }
    return { ok: true, contentType: ct, buffer: buf, provider: fullPage ? 'thum.io-fullpage' : 'thum.io' };
  } catch {
    return { ok: false };
  }
}

async function fetchMicrolink(targetUrl, isMobile, fullPage = false) {
  try {
    const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(
      targetUrl
    )}&screenshot=true&screenshot.type=jpeg&screenshot.quality=82&meta=false&viewport.width=${
      isMobile ? 390 : 1280
    }&viewport.height=${isMobile ? 844 : 800}${isMobile ? '&viewport.isMobile=true' : ''}${
      fullPage ? '&screenshot.fullPage=true' : ''
    }`;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return { ok: false };
    const json = await res.json().catch(() => ({}));
    const imgUrl = json?.data?.screenshot?.url;
    if (!imgUrl) return { ok: false };
    const imgRes = await fetch(imgUrl, { signal: AbortSignal.timeout(6000) });
    const ct = (imgRes.headers.get('content-type') || '').toLowerCase();
    if (!imgRes.ok || !ct.startsWith('image/')) return { ok: false };
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.length < 22000) return { ok: false };
    return { ok: true, contentType: ct, buffer: buf, provider: 'microlink' };
  } catch {
    return { ok: false };
  }
}

export async function captureWebsiteScreenshot(rawUrl, viewport = 'desktop', options = {}) {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return { ok: false, error: 'Invalid website URL' };
  }

  // Respect Cloudflare / anti-bot challenge gates instead of returning challenge screenshots
  const wafCheck = await checkIfWafGated(normalized);
  if (wafCheck.gated) {
    return { ok: false, blockedByWaf: true, error: wafCheck.reason };
  }

  const isMobile = viewport === 'mobile';
  const fullPage = Boolean(options?.fullPage);

  // Run one single Thum request + mShots in parallel (avoiding double-hit throttling against thum.io)
  const [thumSettled, mshotsSettled] = await Promise.allSettled([
    fetchThum(normalized, isMobile ? 390 : 1280, isMobile ? 844 : 900, isMobile, fullPage),
    fetchMshots(normalized, isMobile ? 390 : 1280, isMobile ? 844 : 800),
  ]);
  const thumRes = thumSettled.status === 'fulfilled' ? thumSettled.value : { ok: false };
  const mshotsRes = mshotsSettled.status === 'fulfilled' ? mshotsSettled.value : { ok: false };

  if (fullPage && thumRes.ok) return thumRes;
  if (mshotsRes.ok) return mshotsRes;
  if (thumRes.ok) return thumRes;

  const microRes = await fetchMicrolink(normalized, isMobile, fullPage);
  if (microRes.ok) return microRes;

  return { ok: false, error: 'All screenshot providers failed or returned a blocked/blank frame for this URL' };
}
