import { handler as netlifyHandler } from '../netlify/functions/discover-leads.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
