import { handler as netlifyHandler } from '../netlify/functions/screenshot.mjs';
import { createVercelHandler } from './_vercelAdapter.mjs';

export default createVercelHandler(netlifyHandler);
