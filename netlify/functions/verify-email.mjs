import { verifyEmailDeliverability, filterVerifiedEmails } from './_lib/emailVerifier.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload = {}) => {
  if (Array.isArray(payload.emails)) {
    const result = await filterVerifiedEmails(payload.emails);
    return { success: true, ...result };
  }
  if (payload.email) {
    const result = await verifyEmailDeliverability(payload.email);
    return { success: true, ...result };
  }
  return { __statusCode: 400, success: false, error: 'Provide email or emails[] to verify.' };
});
