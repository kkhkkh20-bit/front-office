/* Play insight (owner 12-18) server checks on the fake D1 (node:sqlite): schema = migration, admin migrate, budget cap, sampling, bad input.
   The day-folding / 403 / privacy cases also run in check-logic (ONLY="12-18 플레이 분석") through tools/lib/play-insight-1218.cjs. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const { makeD1, hasSqlite } = require('../lib/d1-shim.cjs');
const W = import(path.join(root, 'worker/index.js')), V = import(path.join(root, 'worker/v1/index.js')), RL = import(path.join(root, 'worker/v1/ratelimit.js')), IN = import(path.join(root, 'worker/v1/insight.js'));
const ORIGIN = 'https://fronttime.example.workers.dev';
const dbTest = (name, fn) => test(name, { skip: hasSqlite ? false : 'node:sqlite missing (node 22.5+)' }, fn);
async function setup(extra = {}) {
  const { handle } = await W; (await V)._v1Reset(); (await RL)._resetRL(); (await IN)._teleReset();
  const DB = makeD1(), env = Object.assign({ DB, CUP_ADMIN: 's3cret' }, extra), clock = { now: Date.UTC(2026, 11, 18, 3) };
  const J = async (m, p, b, h = {}) => { const r = await handle(new Request(ORIGIN + p, { method: m, body: b == null ? undefined : (typeof b === 'string' ? b : JSON.stringify(b)), headers: Object.assign({ Origin: ORIGIN, 'CF-Connecting-IP': '198.51.100.4', 'Content-Type': 'application/json' }, h) }), env, clock.now); clock.now += 1000; return Object.assign(await r.json().catch(() => ({})), { _s: r.status }); };
  return { DB, env, J, clock, sql: (q, ...a) => DB._sqlite.prepare(q).all(...a) };
}
const batch = (d, ev, ver = '0.9-1234567') => ({ v: 1, d, ver, ev });

test('schema: migrations/0012_play_insight.sql equals TELE_SQL', async () => {
  const { TELE_SQL, teleStatements } = await IN;
  assert.equal(TELE_SQL, fs.readFileSync(path.join(root, 'migrations/0012_play_insight.sql'), 'utf8'));
  assert.equal(teleStatements().length, 3);
});
dbTest('admin migrate creates the play insight tables; ingest creates them by itself too', async () => {
  const { J, sql } = await setup();
  assert.equal((await J('POST', '/api/v1/admin/migrate', null, { Authorization: 'Bearer s3cret' }))._s, 200);
  assert.ok(sql("SELECT name FROM sqlite_master WHERE name IN ('tele_daily','tele_dev')").length === 2);
  const s2 = await setup(); assert.equal((await s2.J('POST', '/api/v1/tele', batch('uFresh1234', [{ n: 'start' }])))._s, 202);
  assert.equal(s2.sql("SELECT n FROM tele_daily WHERE k = 'sess'")[0].n, 1);
});
dbTest('bad input: wrong method, bad device, oversize body, foreign origin', async () => {
  const { J } = await setup();
  assert.equal((await J('GET', '/api/v1/tele'))._s, 405);
  assert.equal((await J('POST', '/api/v1/tele', batch('x', [])))._s, 400);
  assert.equal((await J('POST', '/api/v1/tele', { v: 1, d: 'uGood12345' }))._s, 400);
  assert.equal((await J('POST', '/api/v1/tele', 'x'.repeat(20000)))._s, 413);
  assert.equal((await J('POST', '/api/v1/tele', batch('uGood12345', [{ n: 'start' }]), { Origin: 'https://evil.example' }))._s, 403);
});
dbTest('daily write cap stops ingest and counts the refused batches', async () => {
  const { J, sql } = await setup({ TELE_MAX_W: '5' });
  assert.equal((await J('POST', '/api/v1/tele', batch('uCap123456', [{ n: 'start' }, { n: 'sc', s: 'home', w: 4 }])))._s, 202);
  const r = await J('POST', '/api/v1/tele', batch('uCap123456', [{ n: 'start' }])); assert.equal(r._s, 202); assert.equal(r.full, true);
  assert.equal(sql("SELECT SUM(n) AS n FROM tele_daily WHERE k = 'sess'")[0].n, 1);
  assert.equal(sql("SELECT n FROM tele_daily WHERE k = 'drop'")[0].n, 1);
  const A = await J('GET', '/api/v1/admin/insight', null, { Authorization: 'Bearer s3cret' }); assert.equal(A.usage.cap, 5); assert.equal(A.usage.drop, 1);
});
dbTest('sampling keeps or drops whole devices; 1% keeps few of 200', async () => {
  const { J, sql } = await setup({ TELE_SAMPLE: '1' });
  for (let i = 0; i < 200; i++) await J('POST', '/api/v1/tele', batch('uSample' + i + 'abc', [{ n: 'start' }]), { 'CF-Connecting-IP': '198.51.100.' + (i % 200) });
  const n = (sql("SELECT SUM(n) AS n FROM tele_daily WHERE k = 'sess'")[0] || {}).n || 0; assert.ok(n < 15, 'kept ' + n);
});
dbTest('automatic sampling: a day over the cap lowers the next day rate in proportion', async () => {
  const { J, sql, clock, DB } = await setup({ TELE_MAX_W: '60' }); const T = await IN;
  for (let i = 0; i < 40; i++) await J('POST', '/api/v1/tele', batch('uAuto' + i + 'xyz', [{ n: 'start' }, { n: 'sc', s: 'home', w: 4 }]), { 'CF-Connecting-IP': '198.51.100.' + i });
  const g = k => sql("SELECT n, s FROM tele_daily WHERE ver = '' AND k = ?", k)[0], w = g('w'), drop = g('drop');
  assert.ok(drop && drop.n > 0, 'refused batches counted'); assert.equal(g('pct').n, 100, 'first day at full rate');
  const need = w.n + drop.n * w.n / w.s, want = Math.max(1, Math.floor(100 * 60 * 0.8 / need));
  T._teleReset(); const pct = await T.teleSample({ TELE_MAX_W: '60' }, DB, clock.now + 86400e3);
  assert.equal(pct, want); assert.ok(pct < 100 && pct >= 1, String(pct));
  T._teleReset(); assert.equal(await T.teleSample({ TELE_MAX_W: '60', TELE_SAMPLE: '40' }, DB, clock.now + 86400e3), 40, 'explicit setting wins');
});
dbTest('per-device daily limit (in memory) answers 429', async () => {
  const { J } = await setup(); let last = 0;
  for (let i = 0; i < 62; i++) last = (await J('POST', '/api/v1/tele', batch('uBusy123456', [{ n: 'start' }]), { 'CF-Connecting-IP': '198.51.100.' + (i % 250) }))._s;
  assert.equal(last, 429);
});
dbTest('day folding, 403 without the key, reply without device numbers or IPs (shared probe)', async () => {
  const r = await require('../lib/play-insight-1218.cjs').probe(root), s = r.server;
  assert.ok(!s.err, s.err); assert.equal(s.noKey, 403); assert.equal(s.wrongKey, 403); assert.equal(s.day1.sess, 3); assert.equal(s.day1.dev, 2); assert.equal(s.day2.sess, 1);
  for (const x of [r.UID, r.UID2, r.IP]) assert.ok(!s.admin.text.includes(x) && !s.rawUid.includes(x), x);
  assert.ok(!r.client.err, r.client.err); assert.equal(r.client.off.beacons + r.client.off.fetches, 0); assert.equal(r.client.on.boomN, 1);
});
