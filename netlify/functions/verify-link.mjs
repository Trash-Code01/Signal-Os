import { verifyAndCrawlWebsite } from './_lib/leadDiscovery.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload, event) => {
  const url = payload?.url || event?.queryStringParameters?.url;
  if (!url) {
    return { __statusCode: 400, success: false, reachable: false, error: 'Missing url parameter' };
  }
  const result = await verifyAndCrawlWebsite(url, 3800);
  return { success: true, ...result };
});
