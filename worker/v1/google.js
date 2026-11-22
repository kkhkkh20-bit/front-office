// Google Identity Services web sign-in. PGS player IDs remain a separate provider.
// References: developers.google.com/identity/gsi/web/guides/verify-google-id-token
// and developers.google.com/identity/gsi/web/reference/js-reference#nonce.
import { json, err, readJson, readText } from './http.js';
import { issueDevice, profile, sha256 } from './auth.js';
import { limited, ipKey } from './ratelimit.js';

export const GOOGLE_SQL = `-- Google web login: short-lived, one-time challenge bound to an existing player/device.
-- No Google tokens, email addresses or raw nonces are stored. Runtime uses the same idempotent SQL.
CREATE TABLE IF NOT EXISTS google_nonces (
  nonce_hash TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  secret_hash TEXT NOT NULL UNIQUE,
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS google_nonces_player ON google_nonces (player_id);
CREATE INDEX IF NOT EXISTS google_nonces_expires ON google_nonces (expires);
`;
export const googleStatements = () => GOOGLE_SQL.split('\n').filter(l => !/^\s*--/.test(l)).join('\n').split(';').map(s => s.trim()).filter(Boolean);
export const GOOGLE_NONCE_TTL = 300000;
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs', NONCE_RE = /^[0-9a-f]{64}$/;
let ready = false, keyCache = null, keyFlight = null;
export function _googleReset() { ready = false; keyCache = null; keyFlight = null; }
export async function ensureGoogle(db) { if (!ready) { await db.batch(googleStatements().map(q => db.prepare(q))); ready = true; } }
export function googleClient(env) { const id = String(env.GOOGLE_CLIENT_ID || '').trim(); return /^[A-Za-z0-9_-]{1,200}\.apps\.googleusercontent\.com$/.test(id) ? id : ''; }
export const googlePublic = env => { const id = googleClient(env); return json(200, id ? { ok: true, enabled: true, client_id: id } : { ok: true, enabled: false }); };
const nonceHash = n => sha256('ft-google:' + n);
const hex = a => [...a].map(b => b.toString(16).padStart(2, '0')).join('');
function decode(s) {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) throw Error('encoding');
  const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const part = s => { const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decode(s))); if (!object(o)) throw Error('json'); return o; };

async function googleKeys(now, fetcher) {
  if (keyFlight) return keyFlight;
  const work = (async () => {
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 5000);
    try {
      const r = await fetcher(JWKS_URL, { redirect: 'error', signal: ac.signal });
      if (!r.ok) throw Error('keys');
      const body = await readText(r, 65536); if (body.error) throw Error('keys');
      const j = JSON.parse(body.text); if (!Array.isArray(j.keys) || !j.keys.length || j.keys.length > 20) throw Error('keys');
      const keys = j.keys.filter(k => object(k) && k.kty === 'RSA' && k.alg === 'RS256' && (!k.use || k.use === 'sig') && typeof k.kid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(k.kid));
      if (!keys.length || new Set(keys.map(k => k.kid)).size !== keys.length) throw Error('keys');
      const age = /(?:^|,)\s*max-age=(\d+)/i.exec(r.headers.get('Cache-Control') || '');
      const ttl = age ? Math.min(86400, +age[1]) : 300;
      return keyCache = { keys, until: now + ttl * 1000, fetched: now };
    } finally { clearTimeout(timer); }
  })();
  keyFlight = work; try { return await work; } finally { if (keyFlight === work) keyFlight = null; }
}

// All identity claims are trusted only after an RS256 proof from Google's fixed JWKS endpoint.
export async function verifyGoogle(credential, client, now, fetcher = fetch) {
  try {
    if (typeof credential !== 'string' || credential.length > 16384) return null;
    const p = credential.split('.'); if (p.length !== 3) return null;
    const h = part(p[0]), c = part(p[1]), sec = Math.floor(now / 1000);
    if (h.alg !== 'RS256' || (h.typ != null && h.typ !== 'JWT') || h.crit != null || typeof h.kid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(h.kid)) return null;
    if (c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') return null;
    if (typeof c.aud !== 'string' || c.aud !== client || (c.azp != null && c.azp !== client)) return null;
    if (!Number.isSafeInteger(c.exp) || c.exp <= sec || c.exp > sec + 86400 || !Number.isSafeInteger(c.iat) || c.iat > sec + 60 || c.exp <= c.iat) return null;
    if (typeof c.sub !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(c.sub) || typeof c.nonce !== 'string' || !NONCE_RE.test(c.nonce)) return null;
    let cache = keyCache;
    if (!cache || cache.until <= now) cache = await googleKeys(now, fetcher);
    let jwk = cache.keys.find(k => k.kid === h.kid);
    // Google rotates keys. Unknown-kid refresh is bounded to avoid attacker-driven remote requests.
    if (!jwk && now - cache.fetched >= 60000) { cache = await googleKeys(now, fetcher); jwk = cache.keys.find(k => k.kid === h.kid); }
    if (!jwk || decode(jwk.n).length < 256 || decode(jwk.n).length > 1024 || decode(jwk.e).length > 8) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decode(p[2]), new TextEncoder().encode(p[0] + '.' + p[1]));
    return valid ? { uid: c.sub, nonce: c.nonce } : null;
  } catch (e) { return null; }
}

// Both writes require the current bearer, so cross-site form posts/ambient cookies cannot log a guest into an attacker's account.
export async function googleRoute(rest, req, env, db, me, now, fetcher) {
  if (req.method !== 'POST' || (rest !== 'auth/google/nonce' && rest !== 'auth/google/login')) return null;
  const client = googleClient(env); if (!client) return err(501, 'not_implemented');
  const kind = rest.endsWith('/nonce') ? 'google_nonce' : 'google_login';
  if (await limited(env, kind, me.id, now) || await limited(env, kind, 'ip:' + await ipKey(req, env), now)) return err(429, 'rate_limited', null, { 'Retry-After': '3600' });
  await ensureGoogle(db);
  if (rest.endsWith('/nonce')) {
    const nonce = hex(crypto.getRandomValues(new Uint8Array(32))), expires = now + GOOGLE_NONCE_TTL;
    await db.batch([
      db.prepare('DELETE FROM google_nonces WHERE expires <= ?').bind(now),
      db.prepare('INSERT INTO google_nonces (nonce_hash, player_id, secret_hash, created, expires) SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM devices WHERE secret_hash = ? AND player_id = ?) ON CONFLICT (secret_hash) DO UPDATE SET nonce_hash=excluded.nonce_hash, player_id=excluded.player_id, created=excluded.created, expires=excluded.expires').bind(await nonceHash(nonce), me.id, me.secret_hash, now, expires, me.secret_hash, me.id),
    ]);
    return json(200, { ok: true, nonce, expiresAt: expires });
  }
  const { body: b, error } = await readJson(req, 18000); if (error) return err(400, error);
  const v = await verifyGoogle(b.credential, client, now, fetcher); if (!v) return err(400, 'link_failed');
  // DELETE RETURNING is atomic: exactly one racing request may redeem the proof.
  const challenge = await db.prepare('DELETE FROM google_nonces WHERE nonce_hash = ? AND player_id = ? AND secret_hash = ? AND expires > ? AND EXISTS (SELECT 1 FROM devices WHERE secret_hash = ? AND player_id = ?) RETURNING nonce_hash').bind(await nonceHash(v.nonce), me.id, me.secret_hash, now, me.secret_hash, me.id).first();
  if (!challenge) return err(400, 'link_failed');
  // A new identity may attach only once per player/provider. Already linked identities always select their original owner.
  await db.prepare("INSERT INTO identities (provider, provider_uid, player_id, created) SELECT 'google', ?, ?, ? WHERE EXISTS (SELECT 1 FROM players WHERE id = ?) AND NOT EXISTS (SELECT 1 FROM identities WHERE provider = 'google' AND player_id = ?) ON CONFLICT (provider, provider_uid) DO NOTHING").bind(v.uid, me.id, now, me.id, me.id).run();
  const owner = await db.prepare("SELECT p.* FROM identities i JOIN players p ON p.id=i.player_id WHERE i.provider='google' AND i.provider_uid=?").bind(v.uid).first();
  if (!owner) return err(409, 'linked_other');
  const dev = await issueDevice(db, owner.id, 'web', now); await dev.stmt.run();
  return json(200, { ok: true, player: profile(owner), token: dev.token, linked: true, switched: owner.id !== me.id });
}
