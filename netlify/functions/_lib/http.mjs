const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export function createJsonHandler(fn) {
  return async (event) => {
    if (event.httpMethod === 'OPTIONS') {
      return { statusCode: 204, headers: JSON_HEADERS, body: '' };
    }
    try {
      const payload = event.body ? JSON.parse(event.body) : {};
      const result = await fn(payload, event);
      const statusCode = result?.__statusCode || (result?.success === false ? 500 : 200);
      if (result && typeof result === 'object' && '__statusCode' in result) {
        delete result.__statusCode;
      }
      return {
        statusCode,
        headers: JSON_HEADERS,
        body: JSON.stringify(result),
      };
    } catch (err) {
      return {
        statusCode: 500,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          success: false,
          error: err?.message || 'Internal mail server error',
        }),
      };
    }
  };
}
