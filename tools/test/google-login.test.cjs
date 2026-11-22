// Real Worker routes + D1 shim + locally signed RS256 tokens; no Google/network calls.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const root = path.resolve(__dirname, '../..'), { makeD1, hasSqlite } = require('../lib/d1-shim.cjs');
const W = import(path.join(root, 'worker/index.js')), V = import(path.join(root, 'worker/v1/index.js')), RL = import(path.join(root, 'worker/v1/ratelimit.js'));
const ORIGIN = 'https://fronttime.example.workers.dev', CLIENT = 'test-web.apps.googleusercontent.com';
const dbTest = (name, fn) => test(name, { skip: hasSqlite ? false : 'node:sqlite unavailable' }, fn);
const keys = crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
async function setup(config = true) {
  const { handle } = await W, v = await V; v._v1Reset(); (await RL)._resetRL();
  const DB = makeD1(), env = { DB, CUP_ADMIN: 'fixture-admin', ...(config ? { GOOGLE_CLIENT_ID: CLIENT } : {}) }, clock = { now: Date.UTC(2026, 10, 21, 6) };
  const requests = [], jwk = { ...await crypto.subtle.exportKey('jwk', (await keys).publicKey), kid: 'fixture-key', alg: 'RS256', use: 'sig' };
  let jwks = [jwk], remoteError = false;
  v._setFetch(async (u, o) => { requests.push(String(u)); assert.equal(String(u), 'https://www.googleapis.com/oauth2/v3/certs'); assert.equal(o?.redirect, 'error'); if (remoteError) throw Error('JWKS offline'); return new Response(JSON.stringify({ keys: jwks }), { headers: { 'Cache-Control': 'public, max-age=300' } }); });
  const H = (m, p, b, h = {}) => handle(new Request(ORIGIN + '/api/v1' + p, { method: m, body: b == null ? undefined : JSON.stringify(b), headers: { Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.99', ...h } }), env, clock.now);
  const J = async (...a) => { const r = await H(...a); return { _s: r.status, ...await r.json() }; };
  assert.equal((await J('POST', '/admin/migrate', null, { Authorization: 'Bearer fixture-admin' }))._s, 200);
  const mk = async nick => { const r = await J('POST', '/player', { nickname: nick }); assert.equal(r._s, 201); return { id: r.player.id, A: { Authorization: 'Bearer ' + r.token } }; };
  const nonce = async a => { const r = await J('POST', '/auth/google/nonce', null, a.A); assert.equal(r._s, 200, JSON.stringify(r)); return r; };
  const sign = async (nonce, extra = {}, hdr = {}, privateKey) => {
    const input = b64({ alg: 'RS256', kid: 'fixture-key', typ: 'JWT', ...hdr }) + '.' + b64({ iss: 'https://accounts.google.com', aud: CLIENT, sub: 'google-subject-1', exp: Math.floor(clock.now / 1000) + 3600, iat: Math.floor(clock.now / 1000), nonce, email: 'never-store@example.test', ...extra });
    return input + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey || (await keys).privateKey, new TextEncoder().encode(input))).toString('base64url');
  };
  const login = (a, credential) => J('POST', '/auth/google/login', { credential }, a.A);
  return { DB, env, J, H, mk, nonce, sign, login, clock, requests, jwk, setJwks: x => { jwks = x; }, offline: () => { remoteError = true; } };
}

dbTest('Google is opt-in: metadata disabled, no remote request, no login without configuration', async () => {
  const s = await setup(false), a = await s.mk('게스트');
  assert.deepEqual(await s.J('GET', '/auth/google'), { _s: 200, ok: true, enabled: false });
  assert.equal((await s.J('POST', '/auth/google/nonce', null, a.A))._s, 501);
  assert.equal((await s.login(a, 'untrusted'))._s, 501); assert.equal(s.requests.length, 0);
  s.env.GOOGLE_CLIENT_ID = 'not-a-web-client'; assert.equal((await s.J('GET', '/auth/google')).enabled, false);
});
dbTest('Google nonce and login require the same live bearer device and allowed origin', async () => {
  const s = await setup(), a = await s.mk('게스트'), b = await s.mk('다른기기');
  assert.deepEqual(await s.J('GET', '/auth/google'), { _s: 200, ok: true, enabled: true, client_id: CLIENT });
  assert.equal((await s.J('POST', '/auth/google/nonce'))._s, 401);
  const c = await s.nonce(a); assert.match(c.nonce, /^[0-9a-f]{64}$/); assert.equal(c.expiresAt - s.clock.now, 300000);
  assert.equal((await s.J('POST', '/auth/google/login', { credential: await s.sign(c.nonce) }))._s, 401);
  assert.equal((await s.login(b, await s.sign(c.nonce))).error, 'link_failed');
  assert.equal((await s.J('POST', '/auth/google/nonce', null, { ...a.A, Origin: 'https://foreign.example' }))._s, 403);
  assert.equal((await s.J('POST', '/auth/google/login', { credential: await s.sign(c.nonce) }, { ...a.A, Origin: 'https://foreign.example' }))._s, 403);
  const first = await s.login(a, await s.sign(c.nonce)); assert.equal(first._s, 200, 'wrong-device and wrong-origin attempts cannot consume the original nonce');
  const samePlayerOtherDevice = { A: { Authorization: 'Bearer ' + first.token } }, c2 = await s.nonce(a), jwt = await s.sign(c2.nonce);
  assert.equal((await s.login(samePlayerOtherDevice, jwt)).error, 'link_failed', 'same player with another device cannot redeem this nonce');
  assert.equal((await s.login(a, jwt))._s, 200);
  for (const endpoint of ['/player/link','/player/login']) assert.equal((await s.J('POST', endpoint, { provider: 'google', credential: jwt }, a.A))._s, 501, 'legacy routes cannot bypass Google challenge');
});
dbTest('First Google login preserves anonymous player, existing token and cloud rows; no email or Google token storage', async () => {
  const s = await setup(), a = await s.mk('원래게스트');
  await s.DB.prepare('INSERT INTO cloud_saves (player_id,slot,updated,rev,bytes) VALUES (?,?,?,?,?)').bind(a.id, 'savedgame', s.clock.now, 2, 80).run();
  const before = s.DB._sqlite.prepare('SELECT * FROM cloud_saves').all(), c = await s.nonce(a), credential = await s.sign(c.nonce), r = await s.login(a, credential);
  assert.equal(r._s, 200, JSON.stringify(r)); assert.equal(r.player.id, a.id); assert.equal(r.switched, false); assert.equal(r.linked, true); assert.match(r.token, /^ft1\.[0-9a-f]{32}$/);
  assert.equal((await s.J('GET', '/player/me', null, a.A)).player.id, a.id, 'anonymous device remains valid');
  assert.equal((await s.J('GET', '/player/me', null, { Authorization: 'Bearer ' + r.token })).player.id, a.id);
  assert.deepEqual(s.DB._sqlite.prepare('SELECT * FROM cloud_saves').all(), before);
  const identity = s.DB._sqlite.prepare('SELECT * FROM identities').all(); assert.equal(identity.length, 1); assert.equal(identity[0].provider, 'google'); assert.equal(identity[0].provider_uid, 'google-subject-1');
  const dump = JSON.stringify(['players','devices','identities','google_nonces'].flatMap(t => s.DB._sqlite.prepare('SELECT * FROM ' + t).all()));
  assert.ok(!dump.includes('never-store@') && !dump.includes(credential) && !dump.includes(c.nonce));
  assert.equal((await s.login(a, credential)).error, 'link_failed', 'nonce is one-time');
});
dbTest('Returning Google account signs in to its original player without merging either guest save', async () => {
  const s = await setup(), a = await s.mk('구글기존'), b = await s.mk('새기기');
  const first = await s.nonce(a); await s.login(a, await s.sign(first.nonce));
  for (const x of [a,b]) await s.DB.prepare('INSERT INTO cloud_saves (player_id,slot,updated,rev,bytes) VALUES (?,?,?,?,?)').bind(x.id, 'sameworld', s.clock.now, x === a ? 8 : 1, 80).run();
  const before = s.DB._sqlite.prepare('SELECT * FROM cloud_saves ORDER BY player_id').all(), c = await s.nonce(b), r = await s.login(b, await s.sign(c.nonce));
  assert.equal(r._s, 200); assert.equal(r.player.id, a.id); assert.equal(r.switched, true);
  assert.equal((await s.J('GET', '/player/me', null, b.A)).player.id, b.id, 'previous guest remains available');
  assert.deepEqual(s.DB._sqlite.prepare('SELECT * FROM cloud_saves ORDER BY player_id').all(), before);
});
dbTest('RS256 verification rejects tampering, wrong algorithm/key/issuer/audience/expiry/sub/nonce without binding an identity', async () => {
  const s = await setup(), a = await s.mk('검증게스트'), c = await s.nonce(a), ts = Math.floor(s.clock.now / 1000);
  const bad = [
    await s.sign(c.nonce, {}, { alg: 'none' }), await s.sign(c.nonce, {}, { alg: 'HS256' }),
    await s.sign(c.nonce, {}, { kid: 'other-key' }), await s.sign(c.nonce, { iss: 'https://attacker.example' }),
    await s.sign(c.nonce, { aud: 'other.apps.googleusercontent.com' }), await s.sign(c.nonce, { aud: [CLIENT] }), await s.sign(c.nonce, { azp: 'other.apps.googleusercontent.com' }),
    await s.sign(c.nonce, { exp: ts }), await s.sign(c.nonce, { exp: '9999999999' }), await s.sign(c.nonce, { iat: ts + 300 }),
    await s.sign(c.nonce, { sub: '' }), await s.sign(c.nonce, { sub: 'x'.repeat(256) }),
    await s.sign(c.nonce, { nonce: '0'.repeat(64) }), await s.sign(c.nonce, { nonce: undefined }),
  ];
  const valid = await s.sign(c.nonce), parts = valid.split('.'); parts[1] = b64({ ...JSON.parse(Buffer.from(parts[1],'base64url')), sub: 'injected' }); bad.push(parts.join('.'));
  const forged = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign','verify']);
  bad.push(await s.sign(c.nonce, {}, {}, forged.privateKey));
  for (const credential of bad) assert.equal((await s.login(a, credential)).error, 'link_failed');
  assert.equal(s.DB._sqlite.prepare('SELECT COUNT(*) AS n FROM identities').get().n, 0);
  assert.equal((await s.login(a, valid))._s, 200, 'invalid proofs never consume the original valid challenge');
});
dbTest('Nonce renewal, expiry, device revocation and replay fail safely', async () => {
  const s = await setup(), a = await s.mk('만료확인'), old = await s.nonce(a), fresh = await s.nonce(a);
  assert.notEqual(old.nonce, fresh.nonce); assert.equal((await s.login(a, await s.sign(old.nonce))).error, 'link_failed');
  s.clock.now = fresh.expiresAt; assert.equal((await s.login(a, await s.sign(fresh.nonce))).error, 'link_failed');
  const c = await s.nonce(a); await s.DB.prepare('DELETE FROM devices WHERE player_id = ?').bind(a.id).run();
  assert.equal((await s.login(a, await s.sign(c.nonce)))._s, 401);
});
dbTest('Concurrent nonce redemption and concurrent first identity linking converge without duplicates', async () => {
  const s = await setup(), a = await s.mk('첫기기'), b = await s.mk('둘째기기'), ca = await s.nonce(a), cb = await s.nonce(b), jwt = await s.sign(ca.nonce);
  const replay = await Promise.all([s.login(a, jwt), s.login(a, jwt)]); assert.equal(replay.filter(r => r._s === 200).length, 1); assert.equal(replay.filter(r => r.error === 'link_failed').length, 1);
  const c2 = await s.nonce(a), reject = await s.login(a, await s.sign(c2.nonce, { sub: 'another-sub' }));
  // A player already bound to one Google account cannot absorb a second new Google identity.
  assert.equal(reject._s, 409); const other = await s.login(b, await s.sign(cb.nonce, { sub: 'another-sub' })); assert.equal(other._s, 200); assert.equal(other.player.id, b.id);
  const c = await s.mk('셋째기기'), d = await s.mk('넷째기기'), cc = await s.nonce(c), cd = await s.nonce(d);
  const both = await Promise.all([s.login(c, await s.sign(cc.nonce, { sub: 'race-sub' })), s.login(d, await s.sign(cd.nonce, { sub: 'race-sub' }))]);
  assert.ok(both.every(r => r._s === 200)); assert.equal(both[0].player.id, both[1].player.id);
  assert.equal(s.DB._sqlite.prepare("SELECT COUNT(*) AS n FROM identities WHERE provider='google' AND provider_uid='race-sub'").get().n, 1);
});
dbTest('Two devices cannot bind two new Google subjects to the same anonymous player concurrently', async () => {
  const s = await setup(), a = await s.mk('중복연결검사'), { issueDevice } = await import(path.join(root,'worker/v1/auth.js'));
  const dev = await issueDevice(s.DB,a.id,'web',s.clock.now); await dev.stmt.run(); const b = { A: { Authorization: 'Bearer '+dev.token } };
  const ca = await s.nonce(a), cb = await s.nonce(b);
  const both = await Promise.all([s.login(a,await s.sign(ca.nonce,{sub:'same-player-account-a'})),s.login(b,await s.sign(cb.nonce,{sub:'same-player-account-b'}))]);
  assert.equal(both.filter(r=>r._s===200).length,1); assert.equal(both.filter(r=>r._s===409).length,1);
  assert.equal(s.DB._sqlite.prepare("SELECT COUNT(*) AS n FROM identities WHERE provider='google' AND player_id=?").get(a.id).n,1);
});
dbTest('JWKS cache follows max-age, refreshes rotated keys, fails closed while offline', async () => {
  const s = await setup(), a = await s.mk('키회전'), c = await s.nonce(a); assert.equal((await s.login(a, await s.sign(c.nonce)))._s, 200); assert.equal(s.requests.length, 1);
  const c2 = await s.nonce(a); assert.equal((await s.login(a, await s.sign(c2.nonce)))._s, 200); assert.equal(s.requests.length, 1, 'cache hit');
  const replacement = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign','verify']);
  s.setJwks([{ ...await crypto.subtle.exportKey('jwk', replacement.publicKey), kid: 'rotated', alg: 'RS256', use: 'sig' }]);
  s.clock.now += 61000; const c3 = await s.nonce(a); assert.equal((await s.login(a, await s.sign(c3.nonce, {}, { kid: 'rotated' }, replacement.privateKey)))._s, 200); assert.equal(s.requests.length, 2);
  s.clock.now += 301000; s.offline(); const c4 = await s.nonce(a); assert.equal((await s.login(a, await s.sign(c4.nonce, {}, { kid: 'rotated' }, replacement.privateKey))).error, 'link_failed');
});
dbTest('Legacy schema initializes nonce table idempotently; deletion removes pending Google challenges', async () => {
  const s = await setup(), a = await s.mk('옛계정'); s.DB._sqlite.exec('DROP TABLE IF EXISTS google_nonces'); (await V)._v1Reset();
  const c = await s.nonce(a); assert.equal((await s.login(a, await s.sign(c.nonce, { iss: 'accounts.google.com' })))._s, 200);
  await s.nonce(a); assert.equal((await s.J('POST', '/admin/migrate', null, { Authorization: 'Bearer fixture-admin' }))._s, 200);
  assert.equal((await s.J('DELETE', '/player', null, a.A))._s, 200);
  assert.equal(s.DB._sqlite.prepare('SELECT COUNT(*) AS n FROM google_nonces WHERE player_id=?').get(a.id).n, 0);
  assert.equal(s.DB._sqlite.prepare('SELECT COUNT(*) AS n FROM identities WHERE player_id=?').get(a.id).n, 0);
});
dbTest('Google nonce/login rate limits protect verification before fetching Google keys', async () => {
  const s = await setup(), a = await s.mk('횟수제한'); let r;
  for (let i=0;i<11;i++) r = await s.J('POST','/auth/google/nonce',null,a.A);
  assert.equal(r._s,429); assert.equal(s.requests.length,0);
  const { LIMITS } = await RL;
  for (let i=0;i<=LIMITS.google_login[0];i++) r = await s.login(a,'not-a-token');
  assert.equal(r._s,429); assert.equal(s.requests.length,0);
});
test('Google migration is the same idempotent SQL as its runtime schema', async () => {
  const { GOOGLE_SQL, googleStatements } = await import(path.join(root,'worker/v1/google.js'));
  assert.equal(GOOGLE_SQL,fs.readFileSync(path.join(root,'migrations/0007_google_login.sql'),'utf8'));
  assert.ok(googleStatements().every(s=>/^CREATE (TABLE|INDEX) IF NOT EXISTS/.test(s)));
});
