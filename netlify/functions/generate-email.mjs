import { generatePersonalizedEmailFromSite } from './_lib/aiEmailGenerator.mjs';
import { createJsonHandler } from './_lib/http.mjs';

export const handler = createJsonHandler(async (payload) => {
  const result = await generatePersonalizedEmailFromSite(payload || {});
  if (!result.success) {
    return { __statusCode: 400, ...result };
  }
  return result;
});
