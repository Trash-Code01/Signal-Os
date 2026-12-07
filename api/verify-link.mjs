import { handler as netlifyHandler } from '../netlify/functions/verify-link.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
