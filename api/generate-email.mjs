import { handler as netlifyHandler } from '../netlify/functions/generate-email.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
