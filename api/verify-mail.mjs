import { handler as netlifyHandler } from '../netlify/functions/verify-mail.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
