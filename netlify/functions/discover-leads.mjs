import { discoverLiveBusinesses } from './_lib/leadDiscovery.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload) => {
  return discoverLiveBusinesses(payload);
});
