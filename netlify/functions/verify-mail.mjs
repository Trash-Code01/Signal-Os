import { verifyHostingerConnection } from './_lib/hostingerMail.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload) => {
  return verifyHostingerConnection(payload?.smtp || payload);
});
