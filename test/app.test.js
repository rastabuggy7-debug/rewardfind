import { test } from 'node:test';
import assert from 'node:assert/strict';
import { providers } from '../src/providers.js';
import { recognize } from '../src/recognize.js';
import worker from '../worker.js';
import { server } from '../server.js';

test('recognizes all 15 providers', () => {
  assert.equal(providers.length, 15);
  for (const p of providers) assert.equal(recognize(p.website + '/x?ref=1').provider.id, p.id);
  assert.ok(recognize('  WWW.Cointiply.com ').ok);
});
test('rejects unsafe and lookalike links', () => {
  for (const u of ['', 'http://127.0.0.1', 'http://localhost', 'file:///etc/passwd', 'javascript:alert(1)',
    'https://cointiply.com.evil.com', 'https://cointiply.com@evil.com', 'https://evilcointiply.com',
    'https://cointiply.com:8080', 'https://paradigm.xyz', null])
    assert.equal(recognize(u).ok, false, String(u));
});
test('Cloudflare worker matches the API', async () => {
  const send = body => worker.fetch(new Request('https://x.test/api/discover', { method: 'POST', body }));
  assert.equal((await send('{"url":"freecash.com"}')).status, 200);
  assert.equal((await send('{"url":"example.com"}')).status, 422);
  assert.equal((await send('x'.repeat(5000))).status, 413);
});
test('HTTP endpoints', async t => {
  await new Promise(r => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}`;
  for (const path of ['/', '/app.js', '/style.css', '/api/providers']) assert.equal((await fetch(base + path)).status, 200);
  const post = body => fetch(base + '/api/discover', { method: 'POST', body });
  assert.equal((await post('{"url":"freecash.com"}')).status, 200);
  assert.equal((await post('{"url":"example.com"}')).status, 422);
  assert.equal((await post('nope')).status, 400);
  assert.equal((await fetch(base + '/../server.js')).status, 404);
});
