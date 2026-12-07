function normalizeQuery(req) {
  const out = {};
  if (req?.query && typeof req.query === 'object') {
    for (const [key, value] of Object.entries(req.query)) {
      if (Array.isArray(value)) {
        out[key] = value.length > 0 ? String(value[value.length - 1]) : '';
      } else if (value !== undefined && value !== null) {
        out[key] = String(value);
      }
    }
    if (Object.keys(out).length > 0) return out;
  }
  if (req?.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      for (const [k, v] of parsed.searchParams.entries()) {
        out[k] = v;
      }
    } catch {
      // Ignore malformed request URL
    }
  }
  return out;
}

function readRawRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function resolveBodyString(req) {
  if (req.body === undefined || req.body === null) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return '';
    }
    return readRawRequestBody(req);
  }
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  return JSON.stringify(req.body);
}

/**
 * Adapts a Netlify-style `(event) => { statusCode, headers, body, isBase64Encoded }`
 * handler so the exact same implementation runs as a Vercel Node.js function.
 */
export function createVercelHandler(netlifyHandler) {
  return async function vercelHandler(req, res) {
    try {
      const event = {
        httpMethod: String(req.method || 'GET').toUpperCase(),
        headers: req.headers || {},
        queryStringParameters: normalizeQuery(req),
        body: await resolveBodyString(req),
      };

      const result = await netlifyHandler(event);
      const statusCode = Number(result?.statusCode || 200);
      const headers = result?.headers || {};

      res.statusCode = statusCode;
      for (const [key, value] of Object.entries(headers)) {
        if (value !== undefined) {
          res.setHeader(key, value);
        }
      }

      if (result?.isBase64Encoded && typeof result.body === 'string') {
        res.end(Buffer.from(result.body, 'base64'));
        return;
      }

      res.end(result?.body ?? '');
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        success: false,
        error: err?.message || 'Vercel serverless adapter failure',
      }));
    }
  };
}
