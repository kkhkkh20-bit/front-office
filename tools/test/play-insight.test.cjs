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

/* ---- part 2 (12-18 '프로그램 사용 통계'): worker/v1/insight2.js ---- */
const I2 = import(path.join(root, 'worker/v1/insight2.js'));
test('part 2 fold: whitelisted kinds only, masks clamped, bad profile/week/tab dropped, pr stored on the earlier day', async () => {
  const { fold2, FEATS } = await I2, rows = [], add = (...r) => rows.push(r);
  fold2({ n: 'pd', a: 'zzzzzz', b: '1.0.a.1.1.norm.base.day.0' }, add); assert.equal(rows[0][1], (parseInt('zzzzzz', 36) & ((1 << FEATS.length) - 1)).toString(36));
  for (const e of [{ n: 'pd', a: '1', b: '1.0.a' }, { n: 'pd', a: 'A!', b: '1.0.a.1.1.norm.base.day.0' }, { n: 'pr', a: '1', g: 0 }, { n: 'pr', a: '1', g: 31 }, { n: 'sv', s: 'a:b' }, { n: 'rt', w: '2026-1-1', th: [0] }, { n: 'rt', w: '2026-12-14', th: [2] }, { n: 'fc', c: { nope: 3, trade_offer: 0 } }, { n: 'fn', k: 'nope' }, { n: 'mc', c: { 'a b|x': 1 } }, { n: 'zzz' }]) fold2(e, add);
  assert.equal(rows.length, 1, JSON.stringify(rows));
  fold2({ n: 'pr', a: '3', g: 5 }, add); assert.deepEqual(rows[1], ['pr', '3', '3_7', 1, 0, 5]);
  fold2({ n: 'fc', c: { trade_offer: 9999 } }, add); assert.equal(rows.length, 2, 'count over 500 dropped');
});
test('part 2 retention: a week is mature for N days only after week start + 6 + N', async () => {
  const { retentionRows } = await I2, R = [['2026-12-07', '0|v1', 10], ['2026-12-07', '1|v1', 5], ['2026-12-07', '7|v1', 2], ['2026-12-14', '0|v1', 10], ['2026-12-14', '1|v1', 9]].map(([a, b, n]) => ({ a, b, n }));
  const w = retentionRows(R, '2026-12-20', 'week'); assert.equal(w.find(x => x.cohort_week === '2026-12-07').r1, 0.5); assert.equal(w.find(x => x.cohort_week === '2026-12-07').r7, 0.2);
  assert.equal(w.find(x => x.cohort_week === '2026-12-14').r1, null, '12-14 + 7 > 12-20'); assert.equal(w.find(x => x.cohort_week === '2026-12-14').n1, 9);
  const v = retentionRows(R, '2026-12-21', 'ver')[0]; assert.equal(v.r1, Math.round(14 / 20 * 1000) / 1000, 'both weeks mature for day 1'); assert.equal(v.r7, 0.2, 'only 12-07 mature for day 7');
});
dbTest('part 2 export: 403 without the key, csv header, zip entries with valid CRC', async () => {
  const { J, env, clock } = await setup(); const { EXPORT_COLS } = await I2, { handle } = await W;
  await J('POST', '/api/v1/tele', batch('uExp123456', [{ n: 'start' }, { n: 'fc', c: { trade_offer: 2 } }, { n: 'err', m: 'x is not a function', src: 'app.js:3', s: 'home', g: 1 }]));
  assert.equal((await J('GET', '/api/v1/admin/insight/export?format=zip'))._s, 403);
  const raw = q => handle(new Request(ORIGIN + '/api/v1/admin/insight/export?' + q, { headers: { Origin: ORIGIN, Authorization: 'Bearer s3cret' } }), env, clock.now);
  const c = await raw('days=7&format=csv&table=features'); assert.equal(c.status, 200); assert.equal((await c.text()).replace(/^\ufeff/, '').split('\n')[0], EXPORT_COLS.features.join(','));
  const z = Buffer.from(await (await raw('days=90&format=zip')).arrayBuffer()), zlib = require('node:zlib');
  const eocd = z.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])), n = z.readUInt16LE(eocd + 10); let p = z.readUInt32LE(eocd + 16); const names = [];
  for (let i = 0; i < n; i++) { const nl = z.readUInt16LE(p + 28), off = z.readUInt32LE(p + 42), crc = z.readUInt32LE(p + 16), size = z.readUInt32LE(p + 20), name = z.slice(p + 46, p + 46 + nl).toString();
    const ln = z.readUInt16LE(off + 26), data = z.slice(off + 30 + ln, off + 30 + ln + size); if (zlib.crc32) assert.equal(zlib.crc32(data), crc, name); names.push(name); p += 46 + nl; }
  assert.deepEqual(names, ['README.txt', 'data.json', ...Object.keys(EXPORT_COLS).map(t => t + '.csv')]);
  assert.ok(!z.toString('latin1').includes('uExp123456'));
});
dbTest('part 2 shared probe: cohort, grouping, export fields = schema doc, no device numbers or IPs', async () => {
  const r = await require('../lib/play-insight2-1218.cjs').probe(root), s = r.server;
  assert.ok(!s.err, s.err); assert.ok(!r.client.err, r.client.err);
  assert.equal(s.noKey, 403); assert.equal(s.wrongKey, 403);
  assert.equal(s.view.tables.retention.find(x => x.cohort_week === '2026-11-30').r1, 0.75);
  assert.equal(s.view.tables.errors[0].count, 2);
  for (const t of Object.keys(s.cols)) assert.deepEqual(r.doc.tables[t], s.cols[t], t);
  for (const x of [r.UID, r.IP]) assert.ok(!s.json.text.includes(x) && !s.zip.text.includes(x) && !s.rawAll.includes(x), x);
  assert.equal(r.client.off.sent, 0);
});
