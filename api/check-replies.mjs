import { handler as netlifyHandler } from '../netlify/functions/check-replies.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
