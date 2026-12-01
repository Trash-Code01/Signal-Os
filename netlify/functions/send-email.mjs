import { sendHostingerEmail } from './_lib/hostingerMail.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload, event) => {
  if (event.httpMethod !== 'POST') {
    return { __statusCode: 405, success: false, error: 'Method not allowed' };
  }
  const result = await sendHostingerEmail(payload);
  if (!result.success) {
    return { __statusCode: 400, ...result };
  }
  return result;
});
