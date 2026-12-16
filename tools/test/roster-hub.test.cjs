/* Roster hub (worker/v1/rosterhub.js, owner 12-13) with fake D1 (node:sqlite) and fake R2 (Map):
   schema file match · upload/list/get/download byte round trip · metadata sanitising · size/format limits · per-device and daily limits ·
   author-only delete · reports hide until admin review · admin hide/delete · DELETE /player removes uploads · no private fields in any response · 503 without R2 */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const { makeD1, hasSqlite } = require('../lib/d1-shim.cjs');
const W = import(path.join(root, 'worker/index.js')), V = import(path.join(root, 'worker/v1/index.js')), RL = import(path.join(root, 'worker/v1/ratelimit.js')),
  SE = import(path.join(root, 'worker/v1/season.js')), US = import(path.join(root, 'worker/v1/usage.js')), LD = import(path.join(root, 'worker/v1/ladder.js')), HB = import(path.join(root, 'worker/v1/rosterhub.js'));
const ORIGIN = 'https://fronttime.example.workers.dev';
function fakeR2() {
  const m = new Map();
  return { m,
    async put(k, v) { const b = v instanceof Uint8Array ? v : new Uint8Array(await new Response(v).arrayBuffer()); m.set(k, Buffer.from(b)); return { key: k }; },
    async get(k) { const b = m.get(k); return b ? { key: k, body: new Response(b).body } : null; },
    async delete(k) { for (const x of [].concat(k)) m.delete(x); },
    async list({ prefix = '' } = {}) { return { objects: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })), truncated: false }; } };
}
/* stored (method 0) zip: enough for the server's central-directory scan */
function zip(files) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  for (const [name, data] of Object.entries(files)) {
    const n = enc.encode(name), d = typeof data === 'string' ? enc.encode(data) : data;
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(d.length, 18); lh.writeUInt32LE(d.length, 22); lh.writeUInt16LE(n.length, 26);
    parts.push(lh, Buffer.from(n), Buffer.from(d));
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(d.length, 20); ch.writeUInt32LE(d.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(off, 42);
    cd.push(ch, Buffer.from(n)); off += 30 + n.length + d.length;
  }
  const cdb = Buffer.concat(cd), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(cd.length / 2, 8); e.writeUInt16LE(cd.length / 2, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...parts, cdb, e]));
}
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 1, 2, 3]);
const patch = (n = 3, extra = {}) => zip(Object.assign({ 'manifest.json': '{"version":1,"title":"t"}', 'identity.json': '{"league":{},"clubs":[]}', 'players.json': '[]', 'staff.json': '[]' },
  Object.fromEntries(Array.from({ length: n }, (_, i) => ['photos/player-' + (i + 1) + '.webp', new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80, i])])), { 'logos/a.png': PNG }, extra));
async function setup(o = {}) {
  const { handle } = await W; (await V)._v1Reset(); (await RL)._resetRL(); (await SE)._resetSeason(); (await US)._resetUsage(); (await LD)._metaReset(); (await LD)._genReset();
  const DB = makeD1(), R2 = o.noR2 ? undefined : fakeR2(), env = { DB, SAVES: R2, CUP_ADMIN: 's3cret' }, clock = { now: Date.UTC(2026, 11, 13, 3) };
  const seen = [];
  const H = async (m, p, b, h = {}) => {
    const r = await handle(new Request(ORIGIN + p, { method: m, body: b == null ? undefined : b instanceof FormData || typeof b === 'string' ? b : JSON.stringify(b), headers: Object.assign({ Origin: ORIGIN, 'CF-Connecting-IP': '10.0.0.1' }, h) }), env, clock.now);
    return r;
  };
  const J = async (...a) => { const r = await H(...a); const t = await r.text(); seen.push(t); let j = {}; try { j = JSON.parse(t); } catch (e) {} return Object.assign({ _s: r.status }, j); };
  assert.equal((await J('POST', '/api/v1/admin/migrate', null, { Authorization: 'Bearer s3cret' }))._s, 200);
  const mk = async (nick, ip) => { const j = await J('POST', '/api/v1/player', { nickname: nick, platform: 'web' }, ip ? { 'CF-Connecting-IP': ip } : {}); assert.equal(j._s, 201); return { id: j.player.id, token: j.token, A: { Authorization: 'Bearer ' + j.token } }; };
  const up = (who, meta, file = patch(), cover = PNG) => { const f = new FormData(); f.set('meta', JSON.stringify(meta)); f.set('file', new Blob([file]), 'x.fopatch'); if (cover) f.set('cover', new Blob([cover]), 'c.png'); return J('POST', '/api/v1/rosters', f, who.A); };
  return { env, R2, DB, H, J, mk, up, clock, seen };
}
const dbTest = (name, fn) => test(name, { skip: hasSqlite ? false : 'node:sqlite missing (node 22.5+)' }, fn);
const META = { title: '2027 리얼 로스터', desc: '사진 포함', season: 2027, tag: 'real', clubs: 10, players: 600, ver: '12.13a', bal: { a: 52.34, s: 14, d: 9.2, extra: 'x' } };

test('schema: migrations/0009_roster_hub.sql equals ROSTER_SQL; R2 binding reused', async () => {
  const { ROSTER_SQL, rosterStatements, hubBucket } = await HB;
  assert.equal(ROSTER_SQL, fs.readFileSync(path.join(root, 'migrations/0009_roster_hub.sql'), 'utf8'));
  assert.ok(rosterStatements().every(s => /^CREATE (TABLE|INDEX) IF NOT EXISTS/.test(s)));
  assert.equal(hubBucket({ SAVES: 1 }), 1); assert.equal(hubBucket({ SAVES: 1, ROSTERS: 2 }), 2); assert.equal(hubBucket({}), null);
});
test('sanitising: whitelist meta, strip markup/control/invisible, bad words, tags', async () => {
  const { hubMeta, zipScan, imageType, publicItem } = await HB;
  const m = hubMeta({ title: '  <b>내\u0007 로스터</b>  ', desc: 'x'.repeat(500), tag: 'fantasy', season: '2031', clubs: 999, players: -4, ver: '<x>', player_id: 'p0123456789abcdef', email: 'a@b.c' }).meta;
  assert.equal(m.title, 'b 내 로스터 /b'); assert.equal(m.desc.length, 200); assert.equal(m.season, 2031); assert.equal(m.clubs, 64); assert.equal(m.players, 0); assert.equal(m.ver, '');
  assert.deepEqual(Object.keys(m).sort(), ['bal', 'clubs', 'desc', 'players', 'season', 'tag', 'title', 'ver']); assert.equal(m.bal, null);
  const { hubBal } = await HB; assert.equal(hubBal({ a: 49.66, s: 3.4, d: 5 }), '49.7,3,5'); assert.equal(hubBal({ a: -1, s: 3, d: 5 }), null); assert.equal(hubBal({ a: 'x', s: 3, d: 5 }), null);
  assert.equal(hubBal({ a: 50, s: 3 }), null); assert.equal(hubBal([1, 2, 3]), null); assert.equal(hubBal({ a: 1e9, s: 3, d: 5 }), null);
  assert.deepEqual(publicItem({ id: 'r000000000001', title: 't', tag: 'real', bal: '49.7,3,5' }).bal, { a: 49.7, s: 3, d: 5 }); assert.equal(publicItem({ id: 'r000000000001', title: 't', tag: 'real', bal: '1,<b>,2' }).bal, null);
  assert.equal(hubMeta({ title: 'a', tag: 'real' }).error, 'hub_title'); assert.equal(hubMeta({ title: '좋은 이름', tag: 'x' }).error, 'hub_tag');
  assert.equal(hubMeta({ title: '시1발 로스터', tag: 'real' }).error, 'hub_words'); assert.equal(hubMeta(null).error, 'hub_title');
  assert.equal(zipScan(patch(4)).photos, 4); assert.equal(zipScan(zip({ 'manifest.json': '{}' })), null, 'needs identity/players'); assert.equal(zipScan(new Uint8Array(100)), null);
  assert.equal(zipScan(zip({ 'manifest.json': '1', 'identity.json': '1', 'players.json': '1', '../evil.json': '1' })), null, 'path escape');
  assert.equal(imageType(PNG), 'image/png'); assert.equal(imageType(new Uint8Array(20)), '');
  const pub = publicItem({ id: 'r000000000001', title: 't', tag: 'real', nickname: 'n', player_id: 'p0123456789abcdef', created: 1, hidden: 1, secret_hash: 'h' }, true);
  assert.ok(!('player_id' in pub) && !('secret_hash' in pub)); assert.equal(pub.state, 'review');
});
dbTest('upload, list, item, cover and file: bytes round trip, author nickname only, download counted once per IP per day', async () => {
  const { J, H, mk, up, R2, seen } = await setup(); const a = await mk('로스터장인'), b = await mk('받는사람', '10.0.0.9');
  assert.equal((await J('POST', '/api/v1/rosters', new FormData()))._s, 401, 'login needed');
  const file = patch(5), u = await up(a, Object.assign({ player_id: a.id, nickname: 'fake' }, META), file);
  assert.equal(u._s, 201, JSON.stringify(u)); const id = u.item.id; assert.match(id, /^r[0-9a-f]{12}$/);
  assert.equal(u.item.author, '로스터장인'); assert.equal(u.item.photos, 5, 'photos counted by the server'); assert.equal(u.item.bytes, file.length); assert.equal(u.item.state, 'shown');
  assert.ok(R2.m.has('rosters/' + id + '.fopatch') && R2.m.has('rosters/' + id + '.cover'));
  const l = await J('GET', '/api/v1/rosters'); assert.equal(l._s, 200); assert.equal(l.items.length, 1); assert.equal(l.items[0].title, META.title); assert.equal(l.items[0].cover, true); assert.deepEqual(l.items[0].bal, { a: 52.3, s: 14, d: 9.2 }, 'balance numbers kept, extra keys dropped');
  assert.equal((await J('GET', '/api/v1/rosters/' + id)).item.clubs, 10);
  const c = await H('GET', '/api/v1/rosters/' + id + '/cover'); assert.equal(c.headers.get('Content-Type'), 'image/png'); assert.deepEqual(new Uint8Array(await c.arrayBuffer()), PNG);
  for (let i = 0; i < 2; i++) { const f = await H('GET', '/api/v1/rosters/' + id + '/file', null, { 'CF-Connecting-IP': '10.0.0.5' }); assert.equal(f.status, 200); assert.deepEqual(new Uint8Array(await f.arrayBuffer()), file, 'same bytes back'); }
  await H('GET', '/api/v1/rosters/' + id + '/file', null, { 'CF-Connecting-IP': '10.0.0.6' });
  assert.equal((await J('GET', '/api/v1/rosters/' + id)).item.downloads, 2);
  const mine = await J('GET', '/api/v1/rosters/mine', null, a.A); assert.equal(mine.items.length, 1); assert.equal(mine.items[0].state, 'shown');
  assert.equal((await J('GET', '/api/v1/rosters/mine', null, b.A)).items.length, 0);
  /* privacy: no response so far carries a player id, token, device hash or IP */
  const all = seen.slice(1).filter(t => !t.includes('"token"')).join('\n');
  for (const s of [a.id, b.id, a.token, b.token, '10.0.0', 'player_id', 'secret_hash', 'device']) assert.ok(!all.includes(s), 'leaked ' + s);
});
dbTest('search and sort: title search, popular vs new, hidden never listed', async () => {
  const { J, H, mk, up, clock } = await setup(); const a = await mk('제작자');
  const x = await up(a, Object.assign({}, META, { title: '판타지 드림팀', tag: 'fantasy' })); clock.now += 1000;
  const y = await up(a, Object.assign({}, META, { title: '가상 리그 100%_' , tag: 'fiction' }), patch(1), null);
  assert.equal(y.item.cover, false);
  await H('GET', '/api/v1/rosters/' + x.item.id + '/file');
  assert.deepEqual((await J('GET', '/api/v1/rosters?sort=pop')).items.map(i => i.id), [x.item.id, y.item.id]);
  assert.deepEqual((await J('GET', '/api/v1/rosters?sort=new')).items.map(i => i.id), [y.item.id, x.item.id]);
  clock.now += 1000;
  const revised=new FormData();
  revised.set('meta',JSON.stringify({...META,revision:''}));
  revised.set('file',new Blob([patch(2)]),'revision.fopatch');
  assert.equal((await J('PUT','/api/v1/rosters/'+x.item.id+'/file',revised,a.A))._s,200);
  assert.deepEqual((await J('GET', '/api/v1/rosters?sort=new')).items.map(i => i.id), [x.item.id, y.item.id]);
  assert.deepEqual((await J('GET', '/api/v1/rosters?q=' + encodeURIComponent('드림'))).items.map(i => i.id), [x.item.id]);
  assert.deepEqual((await J('GET', '/api/v1/rosters?q=' + encodeURIComponent('100%_'))).items.map(i => i.id), [y.item.id], 'LIKE wildcards escaped');
  assert.equal((await J('GET', '/api/v1/rosters?q=' + encodeURIComponent('없는%'))).items.length, 0);
});
dbTest('limits: format, size, cover type, per-device tries, daily cap', async () => {
  const { J, mk, up, clock } = await setup(); const a = await mk('제한');
  assert.equal((await up(a, META, new Uint8Array(500).fill(1))).error, 'hub_file');
  assert.equal((await up(a, META, patch(), new Uint8Array(50).fill(3))).error, 'hub_cover');
  assert.equal((await up(a, Object.assign({}, META, { tag: '' }))).error, 'hub_tag');
  const big = patch(0, { 'photos/huge.webp': new Uint8Array(20 * 1024 * 1024 + 10) }); const r = await up(a, META, big);
  assert.equal(r._s, 413); assert.equal(r.error, 'hub_large'); assert.match(r.message, /20MB/);
  assert.equal((await J('POST', '/api/v1/rosters', '{"a":1}', Object.assign({ 'Content-Type': 'application/json' }, a.A))).error, 'bad_format');
  /* 5 tries per device per 10 minutes (failed tries count), 5 uploads per player per day */
  assert.equal((await up(a, META))._s, 429, 'sixth try from the same device in 10 minutes');
  const b = await mk('많이올림', '10.0.0.2');
  for (let i = 0; i < 4; i++) { assert.equal((await up(b, META))._s, 201); clock.now += 1000; }
  clock.now += 601e3; assert.equal((await up(b, META))._s, 201);
  const d = await up(b, META); assert.equal(d._s, 429); assert.equal(d.error, 'hub_daily');
  clock.now += 86400e3; assert.equal((await up(b, META))._s, 201);
});
dbTest('delete own only; reports hide after 3 players until admin review; admin hide/delete; 503 without R2', async () => {
  const { J, H, mk, up, R2 } = await setup(); const a = await mk('작성자'), b = await mk('다른사람', '10.0.0.3');
  const id = (await up(a, META)).item.id, id2 = (await up(a, Object.assign({}, META, { title: '두번째' }))).item.id;
  assert.equal((await J('DELETE', '/api/v1/rosters/' + id, null, b.A))._s, 404, 'not mine');
  assert.equal((await J('DELETE', '/api/v1/rosters/' + id2, null, a.A))._s, 200); assert.ok(!R2.m.has('rosters/' + id2 + '.fopatch'));
  assert.equal((await J('POST', '/api/v1/rosters/' + id + '/report', { reason: 'photo' }, a.A)).error, 'hub_own');
  const rs = [b, await mk('신고둘', '10.0.0.4'), await mk('신고셋', '10.0.0.5')];
  for (const [i, who] of rs.entries()) {
    assert.equal((await J('POST', '/api/v1/rosters/' + id + '/report', { reason: 'name' }, who.A))._s, 200);
    if (i === 0) assert.equal((await J('POST', '/api/v1/rosters/' + id + '/report', { reason: 'name' }, who.A))._s, 200, 'repeat report counts once');
    assert.equal((await J('GET', '/api/v1/rosters')).items.length, i < 2 ? 1 : 0);
  }
  assert.equal((await H('GET', '/api/v1/rosters/' + id + '/file')).status, 404, 'hidden until review');
  assert.equal((await J('GET', '/api/v1/rosters/mine', null, a.A)).items[0].state, 'review');
  assert.equal((await J('GET', '/api/v1/admin/rosters'))._s, 401);
  const ADM = { Authorization: 'Bearer s3cret' };
  const q = await J('GET', '/api/v1/admin/rosters', null, ADM); assert.equal(q.items.length, 1); assert.equal(q.items[0].reports, 3); assert.equal(q.items[0].reasons.name, 3);
  assert.ok(!JSON.stringify(q).includes(a.id), 'admin list has no player id either');
  assert.equal((await J('PUT', '/api/v1/admin/rosters/' + id, { hide: false }, ADM))._s, 200);
  assert.equal((await J('GET', '/api/v1/rosters')).items.length, 1, 'restored after review');
  assert.equal((await J('POST', '/api/v1/rosters/' + id + '/report', { reason: 'name' }, b.A))._s, 200);
  assert.equal((await J('GET', '/api/v1/rosters')).items.length, 1, 'old reports cleared by review');
  assert.equal((await J('PUT', '/api/v1/admin/rosters/' + id, { hide: true }, ADM))._s, 200);
  assert.equal((await J('GET', '/api/v1/rosters')).items.length, 0); assert.equal((await J('GET', '/api/v1/rosters/mine', null, a.A)).items[0].state, 'removed');
  assert.equal((await J('DELETE', '/api/v1/admin/rosters/' + id, null, ADM))._s, 200); assert.equal(R2.m.size, 0);
  const n = await setup({ noR2: true }), c = await n.mk('무버킷');
  assert.equal((await n.J('GET', '/api/v1/rosters'))._s, 503); assert.equal((await n.up(c, META))._s, 503); assert.equal((await n.J('GET', '/api/v1/health'))._s, 200);
});
dbTest('DELETE /player removes the player\'s uploads and reports', async () => {
  const { J, mk, up, R2, DB } = await setup(); const a = await mk('떠남'), b = await mk('남음', '10.0.0.7');
  const id = (await up(a, META)).item.id, keep = (await up(b, META)).item.id;
  await J('POST', '/api/v1/rosters/' + keep + '/report', { reason: 'other' }, a.A);
  assert.equal((await J('DELETE', '/api/v1/player', null, a.A))._s, 200);
  assert.ok(!R2.m.has('rosters/' + id + '.fopatch')); assert.ok(R2.m.has('rosters/' + keep + '.fopatch'));
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM roster_reports').first()).n, 0);
  assert.deepEqual((await J('GET', '/api/v1/rosters')).items.map(i => i.id), [keep]);
});

const TS = import(path.join(root, 'worker/v1/rosterthreads.js'));
const hub = '/api/v1/rosters/', mod = '/api/v1/admin/rosters/', adm = { Authorization: 'Bearer s3cret' };
test('0010 is additive and exactly matches the thread bootstrap', async () => {
  assert.equal((await TS).THREAD_SQL, fs.readFileSync(path.join(root, 'migrations/0010_roster_threads.sql'), 'utf8').replace(/\r\n/g, '\n'));
});
dbTest('thread: legacy teaser, editable body, verified attribution, hidden/deleted ancestors and no private fields', async () => {
  const { J, H, mk, up, DB, R2 } = await setup();
  const a = await mk('원제작자'), b = await mk('수정한단장');
  const original = (await up(a, META)).item, id = original.id;
  await DB.prepare('DELETE FROM roster_details').run(); // simulate a v9 upload
  const base = hub + id, read = base + '/comments';
  assert.equal((await J('GET', read)).item.body, META.desc);
  const full = '왼손 투수 기록 반영\n\n' + '장'.repeat(2500) + '마지막 줄';
  assert.equal((await J('PUT', base, { body: full }, b.A))._s, 404);
  assert.equal((await J('PUT', base, { body: full, parentId: id }, a.A))._s, 200);
  const t = await J('GET', read, null, a.A);
  assert.equal(t.item.body, full); assert.ok(t.item.mine && t.item.edited && !t.item.parent);
  assert.equal((await J('GET', read)).item.mine, false);
  assert.equal((await H('GET', read, null, a.A)).headers.get('Cache-Control'), 'no-store');
  assert.equal((await J('GET', '/api/v1/rosters')).items[0].desc.length, 200);
  assert.equal((await J('GET', '/api/v1/rosters')).items[0].body, undefined);
  const meta = { ...META, title: '수정한 시험 로스터', body: '바꾼 내용\n선수 특성', parentId: id, parent: { title: '잘못된 제목' }, author: '가짜' };
  const copy = (await up(b, meta)).item, copied = hub + copy.id + '/comments';
  const detail = await J('GET', copied, null, b.A);
  assert.equal(detail.item.body, meta.body);
  assert.deepEqual(detail.item.parent, { id, title: META.title, author: '원제작자' });
  assert.deepEqual((await J('GET', read)).item.copies, [{ id: copy.id, title: meta.title, author: '수정한단장' }]);
  assert.ok(!JSON.stringify(detail).match(new RegExp([a.id, b.id, a.token, b.token, 'player_id', 'secret_hash'].join('|'))));
  assert.ok(copy.derived);
  assert.equal((await J('PUT', hub + copy.id, { body: '고침' }, b.A))._s, 200);
  assert.equal((await J('GET', copied)).item.parent.id, id, 'edit preserves attribution');
  assert.equal((await J('PUT', mod + id, { hide: true }, adm))._s, 200);
  assert.equal((await J('GET', read, null, a.A))._s, 404);
  assert.equal((await J('GET', copied)).item.parent, null);
  assert.equal((await up(b, meta)).error, 'hub_parent');
  assert.equal((await up(b, { ...meta, parentId: 'other' })).error, 'hub_parent');
  assert.equal((await up(b, { ...meta, body: '글'.repeat(3001) })).error, 'hub_body');
  assert.equal((await up(b, { ...meta, body: '글'.repeat(300) + 'ㅅㅂ' })).error, 'hub_words');
  assert.equal(R2.m.size, 4);
  assert.equal((await J('DELETE', base, null, a.A))._s, 200);
  assert.equal((await J('GET', copied)).item.parent, null);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM roster_details').first()).n, 1);
});
dbTest('discussion: only the owner edits, reports are unique, hidden comments leave counts and review restores or removes them', async () => {
  const { J, mk, up, DB } = await setup();
  const a = await mk('작성자'), b = await mk('편집자'), c = await mk('응원단'), e = await mk('직관단');
  const id = (await up(a, META)).item.id, list = hub + id + '/comments', second = hub + (await up(a, META)).item.id + '/comments';
  const created = { body: '  좋아요\r\n\r\n\r\n<선수> 한 명 ', player_id: a.id, byAuthor: true };
  assert.equal((await J('POST', list, created))._s, 401);
  for (const body of ['', ' \u200b  ', '글'.repeat(501), [], 7]) assert.equal((await J('POST', list, { body }, b.A)).error, 'hub_comment');
  assert.equal((await J('POST', list, { body: 'ㅅㅂ' }, b.A)).error, 'hub_words');
  const entry = await J('POST', list, created, b.A), route = list + '/' + entry.id;
  assert.equal(entry._s, 201);
  const view = await J('GET', list, null, b.A);
  assert.equal(view.comments[0].body, '좋아요\n\n선수 한 명');
  assert.ok(view.comments[0].mine && !view.comments[0].byAuthor && !view.item.mine);
  assert.ok(!JSON.stringify(view).match(new RegExp([a.id, b.id, b.token, 'player_id', 'secret_hash'].join('|'))));
  assert.equal((await J('GET', list)).comments[0].mine, false);
  assert.equal((await J('PUT', route, { body: '수정' }, a.A))._s, 404);
  assert.equal((await J('DELETE', second + '/' + entry.id, null, b.A))._s, 404);
  assert.equal((await J('DELETE', route, null, a.A))._s, 404);
  assert.equal((await J('PUT', route, { body: '수정' }, b.A))._s, 200);
  assert.ok((await J('GET', list)).comments[0].edited);
  assert.equal((await J('POST', route + '/report', {}, b.A)).error, 'hub_own_comment');
  const report = who => J('POST', route + '/report', { reason: 'spam' }, who.A);
  for (const who of [a, a, c]) assert.ok((await report(who)).ok);
  assert.equal((await J('GET', list)).item.comments, 1);
  assert.ok((await report(e)).ok);
  const hidden = await J('GET', list);
  assert.equal(hidden.item.comments, 0); assert.equal(hidden.comments.length, 0);
  assert.equal((await J('PUT', route, { body: '수정' }, b.A))._s, 404);
  const queue = mod + 'comments', review = queue + '/' + entry.id;
  assert.equal((await J('GET', queue, null, a.A))._s, 401);
  const check = (await J('GET', queue, null, adm)).items[0];
  assert.equal(check.reports, 3); assert.equal(check.spam, 3); assert.equal(check.state, 'review');
  assert.equal((await J('PUT', review, { hide: false }, adm))._s, 200);
  assert.equal((await J('GET', list)).item.comments, 1);
  assert.equal((await J('GET', queue, null, adm)).items.length, 0);
  assert.ok((await report(a)).ok);
  assert.equal((await J('PUT', review, { hide: true }, adm))._s, 200);
  assert.equal((await J('GET', list)).item.comments, 0);
  assert.equal((await J('DELETE', review, null, adm))._s, 200);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM roster_comment_reports').first()).n, 0);
  const note = await J('POST', list, { body: '답변' }, a.A);
  assert.equal((await J('GET', list)).comments[0].byAuthor, true);
  assert.equal((await J('DELETE', list + '/' + note.id, null, a.A))._s, 200);
});

dbTest('tied cursors, rate limit, no discussion on a hidden post, account and roster cleanup', async () => {
  const { J, mk, up, DB, clock } = await setup();
  const a = await mk('제작팀'), b = await mk('분석팀');
  const id = (await up(a, META)).item.id, list = hub + id + '/comments';
  for (let i = 0; i < 20; i++) assert.equal((await J('POST', list, { body: String(i) }, b.A))._s, 201);
  assert.equal((await J('POST', list, { body: '초과' }, b.A))._s, 429);
  await J('POST', list, { body: '답변' }, a.A);
  const first = await J('GET', list);
  assert.ok(first.before && first.comments.length === 20);
  clock.now += 601e3;
  const note = await J('POST', list, { body: '다시 작성' }, b.A);
  assert.equal(note._s, 201);
  const older = await J('GET', list + '?before=' + first.before);
  assert.equal(new Set([...first.comments, ...older.comments].map(r => r.id)).size, 21);
  assert.ok(!older.before);
  assert.equal((await J('GET', list + '?before=oops'))._s, 400);
  await J('POST', list + '/' + note.id + '/report', { reason: 'other' }, a.A);
  await J('PUT', mod + id, { hide: true }, adm);
  assert.equal((await J('GET', list))._s, 404);
  assert.equal((await J('POST', list, { body: '새 글' }, b.A))._s, 404);
  assert.equal((await J('PUT', list + '/' + note.id, { body: '수정' }, b.A))._s, 404);
  await J('PUT', mod + id, { hide: false }, adm);
  assert.equal((await J('DELETE', '/api/v1/player', null, b.A))._s, 200);
  assert.equal((await J('GET', list)).item.comments, 1);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM roster_comment_reports').first()).n, 0);
  assert.equal((await J('DELETE', hub + id, null, a.A))._s, 200);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM roster_comments').first()).n, 0);
});

dbTest('Replacing a public attachment requires its author and current revision; immutable copies survive conflicts',async()=>{
  const {mk,up,J,H,R2}=await setup(), a=await mk('푸른하늘'), b=await mk('붉은구름','127.0.0.71');
  const {item}=await up(a,META), url='/api/v1/rosters/'+item.id;
  const send=(who,revision='',file=patch(1))=>{
    const form=new FormData();
    form.set('meta',JSON.stringify({...META,revision,players:510,title:'변경 무시'}));
    form.set('file',new Blob([file]),'data.fopatch');
    return J('PUT',url+'/file',form,who.A);
  };
  assert.equal((await send(b))._s,404);
  assert.equal((await send(a,'',new Uint8Array(9)))._s,400);
  const original=await H('GET',url+'/file');
  assert.deepEqual(new Uint8Array(await original.arrayBuffer()),patch());
  const r=await send(a);
  assert.equal(r._s,200,JSON.stringify(r));
  assert.ok(r.revision);
  assert.equal((await send(a))._s,409);
  const changed=(await J('GET',url)).item;
  assert.equal(changed.id,item.id);
  assert.equal(changed.title,item.title);
  assert.equal(changed.downloads,1);
  assert.equal(changed.players,510);
  assert.equal(changed.photos,1);
  assert.equal(changed.revision,r.revision);
  assert.equal((await H('GET',url+'/file?rev=stale')).status,409);
  assert.deepEqual(new Uint8Array(await (await H('GET',url+'/file')).arrayBuffer()),patch(1));
  assert.equal((await J('DELETE',url,null,a.A))._s,200);
  assert.equal([...R2.m.keys()].filter(k=>k.includes(item.id)).length,0);
});

dbTest('Only one concurrent replacement wins; a failed commit leaves the live attachment readable',async()=>{
  const {mk,up,J,H,R2,DB}=await setup(), owner=await mk('파도구단');
  const {item}=await up(owner,META), url='/api/v1/rosters/'+item.id+'/file';
  const send=async(n,revision='')=>{
    const f=new FormData();
    f.set('meta',JSON.stringify({...META,revision}));
    f.set('file',new Blob([patch(n)]),'data.fopatch');
    return J('PUT',url,f,owner.A);
  };
  const pair=await Promise.all([send(2),send(4)]);
  assert.deepEqual(pair.map(x=>x._s).sort(),[200,409]);
  const win=pair.findIndex(x=>x._s===200);
  const keys=Array.from(R2.m.keys()).sort();
  assert.equal(keys.filter(k=>k.endsWith('.fopatch')).length,1);
  const batch=DB.batch;
  DB.batch=async()=>{ throw Error('simulated rollback'); };
  try{assert.equal((await send(6,pair[win].revision))._s,500);}finally{DB.batch=batch;}
  assert.deepEqual(Array.from(R2.m.keys()).sort(),keys);
  assert.deepEqual(new Uint8Array(await (await H('GET',url)).arrayBuffer()),patch(win?4:2));
});

test('Attachment pointer schema matches migration 0011',async()=>{
  assert.equal((await HB).FILE_SQL,fs.readFileSync(path.join(root,'migrations/0011_roster_files.sql'),'utf8'));
});
dbTest('Hidden posts cannot be updated and successful subsequent replacements retire only the previous attachment',async()=>{
  const {mk,up,J,R2,DB}=await setup(), author=await mk('바다별');
  const {item}=await up(author,META), url='/api/v1/rosters/'+item.id;
  const replace=(revision,n)=>{
    const fd=new FormData();
    fd.set('meta',JSON.stringify({...META,revision}));
    fd.set('file',new Blob([patch(n)]),'data.fopatch');
    return J('PUT',url+'/file',fd,author.A);
  };
  const a=await replace('',2), b=await replace(a.revision,4);
  assert.equal(b._s,200);
  assert.notEqual(a.revision,b.revision);
  assert.equal(R2.m.has('rosters/'+item.id+'-'+a.revision+'.fopatch'),false);
  assert.equal(R2.m.has('rosters/'+item.id+'-'+b.revision+'.fopatch'),true);
  await DB.prepare('UPDATE roster_hub SET hidden=1 WHERE id=?').bind(item.id).run();
  assert.equal((await replace(b.revision,6))._s,404);
  assert.equal((await J('GET',url))._s,404);
});
