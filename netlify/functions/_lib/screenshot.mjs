import { normalizeHttpUrl } from './leadDiscovery.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchMshots(targetUrl, width, height) {
  const mshotsUrl = `https://s0.wp.com/mshots/v1/${encodeURIComponent(
    targetUrl
  )}?w=${width}&h=${height}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      await sleep(2000);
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
      if (buf.length >= 20000) {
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
      signal: AbortSignal.timeout(fullPage ? 8500 : 6500),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.startsWith('image/')) return { ok: false };
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 48000) {
      return { ok: false, fallbackBuffer: buf, fallbackContentType: ct };
    }
    return { ok: true, contentType: ct, buffer: buf, provider: fullPage ? 'thum.io-fullpage' : 'thum.io' };
  } catch {
    return { ok: false };
  }
}

export async function captureWebsiteScreenshot(rawUrl, viewport = 'desktop', options = {}) {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return { ok: false, error: 'Invalid website URL' };
  }

  const isMobile = viewport === 'mobile';
  const fullPage = Boolean(options?.fullPage);

  if (isMobile) {
    const [fullSettled, tallSettled, mshotsSettled] = await Promise.allSettled([
      fullPage ? fetchThum(normalized, 390, 2200, true, true) : Promise.resolve({ ok: false }),
      fetchThum(normalized, 390, fullPage ? 1800 : 844, true, false),
      fetchMshots(normalized, 390, 844),
    ]);
    const fullRes = fullSettled.status === 'fulfilled' ? fullSettled.value : { ok: false };
    const tallRes = tallSettled.status === 'fulfilled' ? tallSettled.value : { ok: false };
    const mshotsRes = mshotsSettled.status === 'fulfilled' ? mshotsSettled.value : { ok: false };

    if (fullRes.ok) return fullRes;
    if (tallRes.ok) return tallRes;
    if (mshotsRes.ok) return mshotsRes;
    const fallback = fullRes.fallbackBuffer ? fullRes : tallRes;
    if (fallback.fallbackBuffer) {
      return {
        ok: true,
        contentType: fallback.fallbackContentType || 'image/png',
        buffer: fallback.fallbackBuffer,
        provider: 'thum.io-fallback',
      };
    }
  } else {
    const [fullSettled, tallSettled, mshotsSettled] = await Promise.allSettled([
      fullPage ? fetchThum(normalized, 1280, 2200, false, true) : Promise.resolve({ ok: false }),
      fetchThum(normalized, 1440, fullPage ? 1800 : 900, false, false),
      fetchMshots(normalized, 1280, 800),
    ]);
    const fullRes = fullSettled.status === 'fulfilled' ? fullSettled.value : { ok: false };
    const tallRes = tallSettled.status === 'fulfilled' ? tallSettled.value : { ok: false };
    const mshotsRes = mshotsSettled.status === 'fulfilled' ? mshotsSettled.value : { ok: false };

    if (fullPage && fullRes.ok) return fullRes;
    if (fullPage && tallRes.ok) return tallRes;
    if (mshotsRes.ok) return mshotsRes;
    if (tallRes.ok) return tallRes;
    const fallback = fullRes.fallbackBuffer ? fullRes : tallRes;
    if (fallback.fallbackBuffer) {
      return {
        ok: true,
        contentType: fallback.fallbackContentType || 'image/png',
        buffer: fallback.fallbackBuffer,
        provider: 'thum.io-fallback',
      };
    }
  }

  return { ok: false, error: 'All screenshot providers failed for this URL' };
}
