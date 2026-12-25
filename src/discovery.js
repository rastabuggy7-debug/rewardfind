import { providers } from './providers.js';

const MAX_CANDIDATE_LENGTH = 2048;
const HOST_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
function parseCandidate(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > MAX_CANDIDATE_LENGTH) return null;
  let value = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = 'https://' + value;
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  if (!HOST_RE.test(host) || host === 'localhost' || /^\d/.test(host)) return null;
  if (providers.some(p => p.hosts.includes(host))) return null;
  return { host, url: 'https://' + host };
}
export function candidateFromInput(input) { return parseCandidate(input); }

export async function submitCandidate(db, input) {
  const candidate = parseCandidate(input);
  if (!candidate) return { status: 400, body: { ok: false, message: 'Enter a valid HTTPS rewards website that is not already supported.' } };
  try {
    await db.prepare('INSERT INTO candidates (url, host) VALUES (?, ?)').bind(candidate.url, candidate.host).run();
    return { status: 201, body: { ok: true, message: 'Submitted for review. It will not appear as supported until verified.' } };
  } catch (e) {
    if (String(e).includes('UNIQUE')) return { status: 200, body: { ok: true, message: 'This website is already in the review queue.' } };
    throw e;
  }
}
export async function adminRequest(req, env, db, pathname, bodyText) {
  const token = env.ADMIN_TOKEN;
  const auth = req.headers.get('authorization') || '';
  if (!token || auth !== 'Bearer ' + token) return Response.json({ ok: false, message: 'Unauthorized.' }, { status: 401 });
  if (req.method === 'GET' && pathname === '/api/admin/candidates') {
    const { results = [] } = await db.prepare("SELECT id, url, host, submitted_at FROM candidates WHERE status='pending' ORDER BY submitted_at LIMIT 100").all();
    return Response.json({ ok: true, candidates: results });
  }
  if (req.method === 'POST' && pathname === '/api/admin/review') {
    let data;
    try { data = JSON.parse(bodyText); } catch { return Response.json({ ok: false, message: 'Invalid request.' }, { status: 400 }); }
    const id = Number(data.id);
    const action = data.action;
    if (!Number.isSafeInteger(id) || id < 1 || !['approve','reject'].includes(action)) return Response.json({ ok: false, message: 'Provide a valid candidate ID and approve/reject action.' }, { status: 400 });
    const candidate = await db.prepare("SELECT id, host, url FROM candidates WHERE id=? AND status='pending'").bind(id).first();
    if (!candidate) return Response.json({ ok: false, message: 'Pending candidate not found.' }, { status: 404 });
    if (action === 'approve') {
      const name = typeof data.name === 'string' ? data.name.trim().slice(0,100) : '';
      if (!name) return Response.json({ ok: false, message: 'A display name is required before approval.' }, { status: 400 });
      await db.batch([
        db.prepare('INSERT INTO dynamic_providers (name, host, website) VALUES (?, ?, ?)').bind(name, candidate.host, candidate.url),
        db.prepare("UPDATE candidates SET status='approved', reviewed_at=CURRENT_TIMESTAMP WHERE id=?").bind(id)
      ]);
    } else {
      await db.prepare("UPDATE candidates SET status='rejected', reviewed_at=CURRENT_TIMESTAMP WHERE id=?").bind(id);
    }
    return Response.json({ ok: true, message: action === 'approve' ? 'Website approved and added to the supported list.' : 'Candidate rejected.' });
  }
  return Response.json({ ok: false, message: 'Not found.' }, { status: 404 });
}

async function checkHost(host) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const endpoint = 'https://' + host + '/';
    const headers = { 'User-Agent': 'Rewardfind-Availability-Monitor/1.0' };
    let response = await fetch(endpoint, { method: 'HEAD', redirect: 'manual', signal: controller.signal, headers });
    if (response.status === 405 || response.status === 501) {
      response = await fetch(endpoint, { method: 'GET', redirect: 'manual', signal: controller.signal,
        headers: { ...headers, Range: 'bytes=0-0' } });
    }
    const reachable = response.status >= 200 && response.status < 400;
    const indeterminate = response.status === 403 || response.status === 429;
    return { ok: reachable || indeterminate, indeterminate, status: response.status, detail: indeterminate ? 'Site blocked or rate-limited the monitor; availability is inconclusive.' : reachable ? 'Site responded.' : 'Site returned an HTTP error.' };
  } catch {
    return { ok: false, indeterminate: false, status: null, detail: 'Connection failed or timed out.' };
  } finally { clearTimeout(timeout); }
}
export async function runMonitor(db, batchSize = 8) {
  const dynamic = await db.prepare("SELECT id, name, host FROM dynamic_providers WHERE status != 'discontinued' ORDER BY id").all();
  const all = [...providers.map(p => ({ id: p.id, host: p.hosts[0] })), ...(dynamic.results || []).map(p => ({ id: 'dynamic-' + p.id, host: p.host }))];
  if (!all.length) return { checked: 0 };
  const cursorRow = await db.prepare('SELECT next_index FROM monitor_cursor WHERE id=1').first();
  const start = Number(cursorRow?.next_index || 0) % all.length;
  const selected = Array.from({ length: Math.min(batchSize, all.length) }, (_, i) => all[(start + i) % all.length]);
  for (const item of selected) {
    const result = await checkHost(item.host);
    const previous = await db.prepare('SELECT consecutive_failures, consecutive_successes FROM provider_checks WHERE provider_id=?').bind(item.id).first();
    const failures = result.indeterminate ? Number(previous?.consecutive_failures || 0) : result.ok ? 0 : Number(previous?.consecutive_failures || 0) + 1;
    const successes = result.indeterminate ? Number(previous?.consecutive_successes || 0) : result.ok ? Number(previous?.consecutive_successes || 0) + 1 : 0;
    const status = result.indeterminate ? (previous?.status || 'under_review') : failures >= 3 ? 'temporarily_unavailable' : successes >= 2 ? 'verified' : (previous ? 'under_review' : 'unknown');
    await db.prepare(`INSERT INTO provider_checks (provider_id, host, status, consecutive_failures, consecutive_successes, checked_at, http_status, detail)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?)
      ON CONFLICT(provider_id) DO UPDATE SET host=excluded.host, status=excluded.status,
      consecutive_failures=excluded.consecutive_failures, consecutive_successes=excluded.consecutive_successes,
      checked_at=excluded.checked_at, http_status=excluded.http_status, detail=excluded.detail`)
      .bind(item.id, item.host, status, failures, successes, result.status, result.detail).run();
    if (item.id.startsWith('dynamic-')) {
      const providerId = Number(item.id.slice(8));
      await db.prepare('UPDATE dynamic_providers SET status=? WHERE id=?').bind(status === 'unknown' ? 'under_review' : status, providerId).run();
    }
  }
  await db.prepare('UPDATE monitor_cursor SET next_index=? WHERE id=1').bind((start + selected.length) % all.length).run();
  return { checked: selected.length };
}
