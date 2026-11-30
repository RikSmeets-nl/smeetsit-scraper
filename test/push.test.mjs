import test from 'node:test';
import assert from 'node:assert/strict';
import { push } from '../lib/push.mjs';

const env = { PORTAL_URL: 'https://portal.test/', INGEST_SECRET: 'x'.repeat(40) };

test('push probeert opnieuw na een netwerkfout, met een nieuwe request-id', async (t) => {
  const rids = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    rids.push(init.headers['X-Request-Id']);
    if (rids.length < 3) throw new TypeError('fetch failed');
    return new Response('{"ok":true}', { status: 200 });
  });
  assert.deepEqual(await push(env, 'smeetsit', { wv: {} }, { wait: 1 }), { ok: true });
  assert.equal(new Set(rids).size, 3);
});

test('push geeft op na drie netwerkfouten en herhaalt een 4xx niet', async (t) => {
  let n = 0;
  t.mock.method(globalThis, 'fetch', async () => { n++; throw new TypeError('fetch failed'); });
  await assert.rejects(push(env, 'smeetsit', {}, { wait: 1 }), /na 3 pogingen/);
  assert.equal(n, 3);
  n = 0;
  t.mock.method(globalThis, 'fetch', async () => { n++; return new Response('nee', { status: 422 }); });
  await assert.rejects(push(env, 'smeetsit', {}, { wait: 1 }), /HTTP 422/);
  assert.equal(n, 1);
});
