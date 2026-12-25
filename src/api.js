// Shared by server.js (local) and worker.js (Cloudflare) so both behave the same.
import { providers } from './providers.js';
import { recognize } from './recognize.js';
export const MAX_BODY = 4096;
export function api(method, path, body = '') {
  if (method === 'GET' && path === '/api/providers') return [200, providers];
  if (method === 'POST' && path === '/api/discover') {
    if (body.length > MAX_BODY) return [413, { ok: false, message: 'That link is too long.' }];
    let url;
    try { url = JSON.parse(body).url; } catch { return [400, { ok: false, message: 'Invalid request.' }]; }
    const found = recognize(url);
    return found.ok ? [200, { ...found, tasks: null }] : [422, found];
  }
  return [404, { ok: false, message: 'Not found.' }];
}
