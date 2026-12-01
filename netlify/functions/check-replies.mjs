import { fetchHostingerInbox } from './_lib/hostingerMail.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload, event) => {
  const limit = Number(event?.queryStringParameters?.limit || payload?.limit || 25);
  return fetchHostingerInbox(payload, {
    limit,
    includeAutomated: Boolean(payload?.includeAutomated),
  });
});
