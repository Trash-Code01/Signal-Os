import { captureWebsiteScreenshot } from './_lib/screenshot.mjs';

export const handler = async (event) => {
  const url = event?.queryStringParameters?.url || '';
  const viewport = event?.queryStringParameters?.viewport === 'mobile' ? 'mobile' : 'desktop';
  const fullPage = event?.queryStringParameters?.fullPage === '1' || event?.queryStringParameters?.fullPage === 'true';

  if (!url) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Missing url query parameter' }),
    };
  }

  const result = await captureWebsiteScreenshot(url, viewport, { fullPage });
  if (!result.ok || !result.buffer) {
    return {
      statusCode: result.blockedByWaf ? 422 : 502,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        error: result.error || 'Screenshot capture failed',
        blockedByWaf: Boolean(result.blockedByWaf),
      }),
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': result.contentType || 'image/jpeg',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
    },
    body: result.buffer.toString('base64'),
    isBase64Encoded: true,
  };
};
