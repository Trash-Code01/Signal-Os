import { handler as netlifyHandler } from '../netlify/functions/send-email.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
