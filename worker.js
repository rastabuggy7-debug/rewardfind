// Cloudflare entry point. Files in public/ are served by the assets layer before this runs.
import { api, MAX_BODY } from './src/api.js';
export default {
  async fetch(req) {
    const tooBig = Number(req.headers.get('content-length')) > MAX_BODY;
    const body = req.method === 'POST' && !tooBig ? await req.text() : '';
    const [status, data] = tooBig ? [413, { ok: false, message: 'That link is too long.' }]
      : api(req.method, new URL(req.url).pathname, body);
    return Response.json(data, { status, headers: { 'X-Content-Type-Options': 'nosniff' } });
  }
};
