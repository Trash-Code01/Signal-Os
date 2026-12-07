import { handler as netlifyHandler } from '../netlify/functions/mark-reply-read.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
