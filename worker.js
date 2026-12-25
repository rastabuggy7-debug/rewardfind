// Cloudflare entry point. Static assets are served by the assets layer.
import { api, MAX_BODY } from './src/api.js';
import { submitCandidate, adminRequest, runMonitor } from './src/discovery.js';
import { runAutoDiscovery } from './src/auto-discovery.js';

async function readLimited(req) {
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new Error('BODY_TOO_LARGE');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}
async function hashIp(ip) {
  const bytes = new TextEncoder().encode(ip || 'unknown');
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
async function rateLimited(db, req) {
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  const key = await hashIp(ip);
  const now = Math.floor(Date.now() / 1000);
  await db.prepare(`INSERT INTO submission_limits (ip_hash, window_start, request_count)
    VALUES (?, ?, 1)
    ON CONFLICT(ip_hash) DO UPDATE SET
      request_count=CASE WHEN window_start < ? THEN 1 ELSE request_count+1 END,
      window_start=CASE WHEN window_start < ? THEN excluded.window_start ELSE window_start END`)
    .bind(key, now, now - 3600, now - 3600).run();
  const row = await db.prepare('SELECT request_count FROM submission_limits WHERE ip_hash=?').bind(key).first();
  return Number(row?.request_count || 0) > 10;
}
async function providerList(db) {
  const baseProviders = api('GET', '/api/providers')[1];
  try {
    const [dynamic, checks] = await Promise.all([
      db.prepare("SELECT id, name, host, website, status FROM dynamic_providers WHERE status IN ('verified','temporarily_unavailable') ORDER BY name").all(),
      db.prepare('SELECT provider_id, status, checked_at, http_status FROM provider_checks').all()
    ]);
    const statusById = new Map((checks.results || []).map(x => [x.provider_id, x]));
    const base = baseProviders.map(p => ({ ...p, availability: statusById.get(p.id) || null }));
    const added = (dynamic.results || []).map(p => ({
      id: 'dynamic-' + p.id, name: p.name, website: p.website, hosts: [p.host],
      integrationStatus: 'not_integrated', taskCategories: null, integrationMethod: null,
      authentication: null, currencies: null, withdrawals: null,
      note: 'Automatically screened candidate. Screening is not proof of legitimacy or partnership; no tasks, account access, or payouts are integrated.',
      availability: statusById.get('dynamic-' + p.id) || { status: p.status }
    }));
    return [...base, ...added];
  } catch {
    return baseProviders;
  }
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    let body = '';
    if (req.method === 'POST') {
      try { body = await readLimited(req); }
      catch (e) {
        if (e.message === 'BODY_TOO_LARGE') return Response.json({ ok: false, message: 'Request is too large.' }, { status: 413 });
        return Response.json({ ok: false, message: 'Could not read request.' }, { status: 400 });
      }
    }
    if (url.pathname === '/api/providers' && req.method === 'GET') {
      return Response.json(env?.DB ? await providerList(env.DB) : api('GET', '/api/providers')[1], { headers: { 'X-Content-Type-Options': 'nosniff' } });
    }
    if (url.pathname === '/api/discover' && req.method === 'POST') {
      const [status, data] = api(req.method, url.pathname, body);
      return Response.json(data, { status, headers: { 'X-Content-Type-Options': 'nosniff' } });
    }
    if (url.pathname === '/api/candidates' && req.method === 'POST') {
      if (!env?.DB) return Response.json({ ok: false, message: 'Database is not connected yet.' }, { status: 503 });
      if (await rateLimited(env.DB, req)) return Response.json({ ok: false, message: 'Too many submissions. Please try again later.' }, { status: 429 });
      let data;
      try { data = JSON.parse(body); } catch { return Response.json({ ok: false, message: 'Invalid request.' }, { status: 400 }); }
      const result = await submitCandidate(env.DB, data.url);
      return Response.json(result.body, { status: result.status });
    }
    if (url.pathname.startsWith('/api/admin/')) {
      if (!env?.DB) return Response.json({ ok: false, message: 'Database is not connected yet.' }, { status: 503 });
      return adminRequest(req, env, env.DB, url.pathname, body);
    }
    return Response.json({ ok: false, message: 'Not found.' }, { status: 404 });
  },
  async scheduled(controller, env, ctx) {
    if (!env.DB) return;
    ctx.waitUntil((async () => {
      await runAutoDiscovery(env.DB, 5);
      await runMonitor(env.DB, 8);
    })());
  }
};
