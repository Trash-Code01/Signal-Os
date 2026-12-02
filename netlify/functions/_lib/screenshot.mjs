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

async function fetchThum(targetUrl, width, height, isMobile) {
  const deviceSeg = isMobile ? 'iphone6/' : '';
  const thumUrl = `https://image.thum.io/get/wait/2/width/${width}/crop/${height}/${deviceSeg}noanimate/${targetUrl}`;
  try {
    const res = await fetch(thumUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(6500),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.startsWith('image/')) return { ok: false };
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 48000) {
      return { ok: false, fallbackBuffer: buf, fallbackContentType: ct };
    }
    return { ok: true, contentType: ct, buffer: buf, provider: 'thum.io' };
  } catch {
    return { ok: false };
  }
}

export async function captureWebsiteScreenshot(rawUrl, viewport = 'desktop') {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return { ok: false, error: 'Invalid website URL' };
  }

  const isMobile = viewport === 'mobile';

  if (isMobile) {
    // Run responsive mobile capture + mShots in parallel so total time stays comfortably under 7s
    const [thumSettled, mshotsSettled] = await Promise.allSettled([
      fetchThum(normalized, 390, 844, true),
      fetchMshots(normalized, 390, 844),
    ]);
    const thumRes = thumSettled.status === 'fulfilled' ? thumSettled.value : { ok: false };
    const mshotsRes = mshotsSettled.status === 'fulfilled' ? mshotsSettled.value : { ok: false };

    if (thumRes.ok) return thumRes;
    if (mshotsRes.ok) return mshotsRes;
    if (thumRes.fallbackBuffer) {
      return {
        ok: true,
        contentType: thumRes.fallbackContentType || 'image/png',
        buffer: thumRes.fallbackBuffer,
        provider: 'thum.io-fallback',
      };
    }
  } else {
    // Desktop: run mShots + thum.io in parallel, preferring crisp mShots desktop render
    const [mshotsSettled, thumSettled] = await Promise.allSettled([
      fetchMshots(normalized, 1280, 800),
      fetchThum(normalized, 1440, 900, false),
    ]);
    const mshotsRes = mshotsSettled.status === 'fulfilled' ? mshotsSettled.value : { ok: false };
    const thumRes = thumSettled.status === 'fulfilled' ? thumSettled.value : { ok: false };

    if (mshotsRes.ok) return mshotsRes;
    if (thumRes.ok) return thumRes;
    if (thumRes.fallbackBuffer) {
      return {
        ok: true,
        contentType: thumRes.fallbackContentType || 'image/png',
        buffer: thumRes.fallbackBuffer,
        provider: 'thum.io-fallback',
      };
    }
  }

  return { ok: false, error: 'All screenshot providers failed for this URL' };
}
