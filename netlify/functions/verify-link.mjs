import { crawlWebsiteMainPages, findBusinessWebsite } from './_lib/leadDiscovery.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload, event) => {
  let url = payload?.url || event?.queryStringParameters?.url || '';
  const name = payload?.name || event?.queryStringParameters?.name || '';
  const city = payload?.city || event?.queryStringParameters?.city || '';

  if (!url && name) {
    url = (await findBusinessWebsite(name, city)) || '';
  }

  if (!url) {
    return { __statusCode: 200, success: true, reachable: false, error: 'No website found online', captured_pages: [] };
  }

  const result = await crawlWebsiteMainPages(url, { timeoutMs: 3800, maxPages: 4 });
  return { success: true, ...result };
});
