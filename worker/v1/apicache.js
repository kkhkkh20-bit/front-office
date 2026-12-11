/* D1 rows_read diet (12-11). The site runs on workers.dev, where the Cache API (caches.default) is a no-op, so the old
   per-colo cache in http.js never hit and every public GET re-ran its heavy query (meta ~17M rows/week).
   Layers now: isolate memory -> Cache API (custom domains only) -> D1 api_cache row (1 row read, shared by every isolate) -> make().
   Layers turn on only where the Cache API exists (Workers runtime, tests that install fake caches), so plain node tests stay uncached. */
export const CACHE_SQL = `-- D1 rows_read diet (12-11): shared response cache + indexes for the hottest public reads.
-- Runtime (worker/v1/apicache.js) runs the same idempotent SQL once per isolate.
CREATE TABLE IF NOT EXISTS api_cache (
  k TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  h TEXT NOT NULL,
  exp INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS api_cache_exp ON api_cache (exp);
CREATE INDEX IF NOT EXISTS decks_tier_at ON decks (tier, at);
CREATE INDEX IF NOT EXISTS players_hidden1 ON players (id) WHERE hidden = 1;
`;
export const cacheStatements = () => CACHE_SQL.split('\n').filter(l => !/^\s*--/.test(l)).join('\n').split(';').map(s => s.trim()).filter(Boolean);
const BODY_MAX = 900 * 1024, MEM_MAX = 128, RETRY_MS = 60e3;
/* keyed by the raw D1 binding: countDB() wraps it anew per request, tests make a fresh D1 per case */
const READY = new WeakMap(), MEMS = new WeakMap(), MEM0 = new Map();
const rawOf = db => (db && db._db) || db;
export const cacheOn = () => typeof caches !== 'undefined' && !!caches.default;
export async function ensureCache(db, now = Date.now()) {
  const raw = rawOf(db); if (!raw) return false;
  const s = READY.get(raw); if (s && (s.ok || now < s.retry)) return s.ok;
  let ok = false; try { await db.batch(cacheStatements().map(q => db.prepare(q))); ok = true; } catch (e) {}
  READY.set(raw, { ok, retry: now + RETRY_MS }); return ok;
}
export function _memReset(db) { if (db) MEMS.delete(rawOf(db)); else MEM0.clear(); } /* tests: act like a fresh isolate */
function memOf(db) { const raw = rawOf(db); if (!raw) return MEM0; let m = MEMS.get(raw); if (!m) { m = new Map(); MEMS.set(raw, m); } return m; }
export function memGet(db, key, now) { const m = memOf(db), e = m.get(key); if (e && e.exp > now) return e; if (e) m.delete(key); return null; }
export function memPut(db, key, v, exp) { const m = memOf(db); if (m.size >= MEM_MAX) m.clear(); m.set(key, Object.assign({ exp }, v)); }
/* D1 row: {body, h(headers object), exp}. null on miss/expired/error */
export async function d1Get(db, key, now) {
  if (!db || !(await ensureCache(db, now))) return null;
  try { const r = await db.prepare('SELECT body, h, exp FROM api_cache WHERE k = ?').bind(key).first(); if (!r || !(r.exp > now)) return null; return { body: r.body, h: JSON.parse(r.h || '{}'), exp: r.exp }; } catch (e) { return null; }
}
export async function d1Put(db, key, body, h, exp, now) {
  if (!db || body.length > BODY_MAX || !(await ensureCache(db, now))) return;
  try { await db.batch([
    db.prepare('INSERT INTO api_cache (k, body, h, exp) VALUES (?, ?, ?, ?) ON CONFLICT (k) DO UPDATE SET body = excluded.body, h = excluded.h, exp = excluded.exp').bind(key, body, JSON.stringify(h || {}), exp),
    db.prepare('DELETE FROM api_cache WHERE exp < ?').bind(now - 60e3), /* api_cache_exp: reads only the expired rows */
  ]); } catch (e) {}
}
/* JSON value cache (memory + D1) for an internal piece shared by several responses. Without the Cache API: just fn() */
export async function cachedJson(db, key, sec, fn) {
  if (!cacheOn()) return fn();
  const now = Date.now(), m = memGet(db, key, now); if (m) return JSON.parse(m.body);
  const d = await d1Get(db, key, now); if (d) { memPut(db, key, { body: d.body, h: d.h }, Math.min(d.exp, now + sec * 1000)); return JSON.parse(d.body); }
  const v = await fn(), body = JSON.stringify(v), exp = now + sec * 1000;
  memPut(db, key, { body, h: {} }, exp); await d1Put(db, key, body, {}, exp, now); return v;
}
