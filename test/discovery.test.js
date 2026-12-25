import { test } from 'node:test';
import assert from 'node:assert/strict';
import { candidateFromInput } from '../src/discovery.js';

test('candidate URLs are normalized to HTTPS host roots', () => {
  assert.deepEqual(candidateFromInput('https://newrewards.example/path?q=1'), {
    host: 'newrewards.example', url: 'https://newrewards.example'
  });
  assert.deepEqual(candidateFromInput('www.newrewards.example'), {
    host: 'newrewards.example', url: 'https://newrewards.example'
  });
});
test('candidate intake rejects unsafe, malformed, and already-listed hosts', () => {
  for (const value of ['', 'http://newrewards.example', 'file:///etc/passwd',
    'https://user:pass@newrewards.example', 'https://newrewards.example:8443',
    'https://localhost', 'https://127.0.0.1', 'https://freecash.com',
    'https://cointiply.com.evil.example', 'not a website']) {
    assert.equal(candidateFromInput(value), null, String(value));
  }
});
