/* Roster hub (owner 12-13): players publish .fopatch rosters inside the app and others download them.
   Storage: file bodies in R2 (env.ROSTERS if bound, else the existing cloud-save bucket env.SAVES under rosters/), rows in D1.
   No R2 binding -> every hub route answers 503 not_configured and the game hides the hub (file export/import still work).
     GET    /api/v1/rosters?sort=pop|new&q=&page=   public list (hidden items never listed)
     GET    /api/v1/rosters/ID                       public item
     GET    /api/v1/rosters/ID/comments             post, attribution, recent copies and comments (optional login for ownership)
     PUT    /api/v1/rosters/ID {body}                (login) edit post text
     POST   /api/v1/rosters/ID/comments {body}       (login) add comment, PUT/DELETE .../CID, POST .../CID/report
     PUT    /api/v1/rosters/ID/file                  (author) replace the attachment if its revision still matches
     GET    /api/v1/rosters/ID/file                  the .fopatch bytes (counts one download per IP per day)
     GET    /api/v1/rosters/ID/cover                 cover image
     GET    /api/v1/rosters/mine                     (login) my uploads, with their review state
     POST   /api/v1/rosters                          (login) multipart: meta (JSON), file (.fopatch), cover (optional image)
     DELETE /api/v1/rosters/ID                       (login) author only
     POST   /api/v1/rosters/ID/report {reason}       (login) one report per player; REPORT_HIDE reports hide the item until admin review
     admin (CUP_ADMIN): GET admin/rosters?state=review|all&q= · PUT admin/rosters/ID {hide} · DELETE admin/rosters/ID
   Responses carry the author's nickname only: never player ids, device ids, tokens, emails or IPs. */
import { json, err, readBytes, qInt, cached } from './http.js';
import { limited, ipKey } from './ratelimit.js';
import { THREAD_SQL, discussionCols, threadPath, thread, messageText, editPost, commentWrite, moderateComment } from './rosterthreads.js';
import { cupBadName } from '../../src/core/cup.mjs';

export const HUB_FILE_MAX = 20 * 1024 * 1024, HUB_COVER_MAX = 160 * 1024, HUB_BODY_MAX = HUB_FILE_MAX + HUB_COVER_MAX + 64 * 1024;
export const HUB_TAGS = ['real', 'fiction', 'fantasy'];
export const HUB_REASONS = ['photo', 'name', 'offensive', 'broken', 'other'];
export const REPORT_HIDE = 3, DAILY_UPLOADS = 5, ACTIVE_MAX = 20, PAGE = 24;
export const ROSTER_SQL = `-- Roster hub (owner 12-13): rows for shared .fopatch rosters; bodies live in R2. worker/v1/rosterhub.js creates the same tables on first use.
CREATE TABLE IF NOT EXISTS roster_hub (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  title TEXT NOT NULL,
  title_key TEXT NOT NULL,
  descr TEXT NOT NULL DEFAULT '',
  season INTEGER,
  tag TEXT NOT NULL,
  clubs INTEGER NOT NULL DEFAULT 0,
  players INTEGER NOT NULL DEFAULT 0,
  photos INTEGER NOT NULL DEFAULT 0,
  bytes INTEGER NOT NULL DEFAULT 0,
  cover TEXT,
  ver TEXT,
  bal TEXT,
  downloads INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  reviewed INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS roster_hub_new ON roster_hub (hidden, created);
CREATE INDEX IF NOT EXISTS roster_hub_pop ON roster_hub (hidden, downloads);
CREATE INDEX IF NOT EXISTS roster_hub_player ON roster_hub (player_id, created);
CREATE TABLE IF NOT EXISTS roster_reports (
  roster_id TEXT NOT NULL,
  reporter TEXT NOT NULL,
  reason TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (roster_id, reporter)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS roster_reports_by ON roster_reports (reporter);
`;
export const FILE_SQL = `CREATE TABLE IF NOT EXISTS roster_files (
  roster_id TEXT PRIMARY KEY REFERENCES roster_hub(id) ON DELETE CASCADE,
  revision TEXT NOT NULL,
  changed INTEGER NOT NULL
) WITHOUT ROWID;
`;
export const rosterStatements = () => (ROSTER_SQL + THREAD_SQL + FILE_SQL).split('\n').filter(l => !/^\s*--/.test(l)).join('\n').split(';').map(x => x.trim()).filter(Boolean);
let ready = false, gen = 0;
export function _hubReset() { ready = false; gen = 0; }
async function ensureHub(db) { if (ready) return true; await db.batch(rosterStatements().map(q => db.prepare(q))); ready = true; return true; }
export const hubBucket = env => env.ROSTERS || env.SAVES || null;
const objKey = id => 'rosters/' + id + '.fopatch', coverKey = id => 'rosters/' + id + '.cover';
const fileKey = (id,rev) => rev ? objKey(id+'-'+rev) : objKey(id);
const newId = () => 'r' + [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---- sanitising (same idea as deck-public.js: whitelist fields, never copy the upload object) ---- */
const INVIS = /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g;
export function hubText(s, max) { return [...String(s == null ? '' : s).replace(INVIS, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join(''); }
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
/* -> {meta} | {error} */
export function hubMeta(raw) {
  const m = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const title = hubText(m.title, 40);
  if ([...title].length < 2) return { error: 'hub_title' };
  const desc = hubText(m.desc, 200);
  if (cupBadName(title) || cupBadName(desc)) return { error: 'hub_words' };
  const tag = HUB_TAGS.includes(m.tag) ? m.tag : '';
  /* owner 12-16: classification is optional (the client no longer asks); old tags stay stored */
  const sy = Math.floor(Number(m.season));
  const ver = /^[0-9A-Za-z._-]{1,16}$/.test(String(m.ver || '')) ? String(m.ver) : '';
  return { meta: { title, desc, tag, season: sy >= 1900 && sy <= 2200 ? sy : null, clubs: int(m.clubs, 0, 64), players: int(m.players, 0, 20000), ver, bal: hubBal(m.bal) } };
}
/* roster balance numbers the game computed at publish (avg club strength, star count, strongest-weakest spread; raw ratings).
   Stored as "a,s,d"; the game turns them into the 표준 균형/강화됨/판타지 badge. Anything else -> null */
export function hubBal(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const n = (v, hi) => { const x = Number(v); return Number.isFinite(x) && x >= 0 && x <= hi ? Math.round(x * 10) / 10 : null; };
  const a = n(b.a, 150), s = n(b.s, 20000), d = n(b.d, 150);
  return a == null || s == null || d == null ? null : [a, Math.round(s), d].join(',');
}
const balOut = v => { const m = /^(\d+(?:\.\d)?),(\d+),(\d+(?:\.\d)?)$/.exec(String(v || '')); return m ? { a: +m[1], s: +m[2], d: +m[3] } : null; };
/* zip central directory: names only (a .fopatch is a zip with manifest/identity/players/staff.json and logos/ photos/ images) -> {photos, names} | null */
export function zipScan(u) {
  if (!(u instanceof Uint8Array) || u.length < 22 || u[0] !== 0x50 || u[1] !== 0x4b || u[2] !== 3 || u[3] !== 4) return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  let e = -1; for (let i = u.length - 22; i >= Math.max(0, u.length - 22 - 65535); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) return null;
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  if (n > 5000 || p >= u.length) return null;
  const names = [], dec = new TextDecoder('utf-8', { fatal: false });
  for (let i = 0; i < n; i++) {
    if (p + 46 > u.length || dv.getUint32(p, true) !== 0x02014b50) return null;
    const ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true);
    if (p + 46 + ln > u.length) return null;
    names.push(dec.decode(u.subarray(p + 46, p + 46 + ln))); p += 46 + ln + lx + lc;
  }
  if (names.some(x => x.startsWith('/') || x.includes('..') || x.includes('\\'))) return null;
  for (const need of ['manifest.json', 'identity.json', 'players.json']) if (!names.includes(need)) return null;
  return { names, photos: names.filter(x => /^photos\/[^/]+\.(png|webp)$/i.test(x)).length };
}
export function imageType(u) {
  if (!(u instanceof Uint8Array) || u.length < 12) return '';
  if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4e && u[3] === 0x47) return 'image/png';
  if (u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46 && u[8] === 0x57 && u[9] === 0x45 && u[10] === 0x42 && u[11] === 0x50) return 'image/webp';
  if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return 'image/jpeg';
  return '';
}
/* the only fields that leave the server for an item */
export function publicItem(r, mine) {
  const o = { id: r.id, title: r.title, desc: r.descr || '', season: r.season ?? null, tag: r.tag, author: r.nickname || '알 수 없음',
    clubs: r.clubs | 0, players: r.players | 0, photos: r.photos | 0, bytes: r.bytes | 0, downloads: r.downloads | 0, created: r.created, cover: !!r.cover, ver: r.ver || '', bal: balOut(r.bal) };
  if (r.revision) { o.revision=r.revision; o.updated=r.changed; }
  o.comments = r.comments | 0;
  o.derived = !!r.derived;
  if (mine) o.state = r.hidden === 2 ? 'removed' : r.hidden ? 'review' : 'shown';
  return o;
}
const COLS = 'h.id, h.title, h.descr, h.season, h.tag, h.clubs, h.players, h.photos, h.bytes, h.cover, h.ver, h.bal, h.downloads, h.hidden, h.created, p.nickname, (SELECT revision FROM roster_files WHERE roster_id=h.id) AS revision, (SELECT changed FROM roster_files WHERE roster_id=h.id) AS changed, ' + discussionCols;
const likeQ = q => '%' + q.replace(/[\\%_]/g, c => '\\' + c) + '%';
const titleKey = t => t.toLowerCase().replace(/\s+/g, '');

/* public, no login. Returns a Response or null (not a hub route) */
export async function hubPublic(rest, req, env, url, db, now) {
  if (rest !== 'rosters' && !rest.startsWith('rosters/')) return null;
  if (req.method !== 'GET' || rest === 'rosters/mine') return null; /* writes and 'mine' need the login below */
  const talk = threadPath(rest);
  if (talk && req.headers.has('Authorization')) return null;
  const B = hubBucket(env); if (!B) return err(503, 'not_configured');
  if (await limited(env, 'roster_get', await ipKey(req, env), now)) return err(429, 'rate_limited', null, { 'Retry-After': '60' });
  await ensureHub(db);
  if (talk && !talk[2]) return thread(db, talk[1], url, null, COLS, publicItem);
  if (rest === 'rosters') {
    const sort = url.searchParams.get('sort') === 'new' ? 'new' : 'pop', q = hubText(url.searchParams.get('q'), 40), page = qInt(url.searchParams.get('page'), 0, 0, 40);
    return cached(url, `rh4-${gen}:${sort}:${page}:${encodeURIComponent(titleKey(q))}`, 30, async () => {
      const where = 'h.hidden = 0' + (q ? " AND h.title_key LIKE ? ESCAPE '\\'" : '');
      const order = sort === 'new' ? 'COALESCE(changed,h.created) DESC, h.created DESC, h.id DESC' : 'h.downloads DESC, h.created DESC';
      const st = db.prepare(`SELECT ${COLS} FROM roster_hub h LEFT JOIN players p ON p.id = h.player_id WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`);
      const rows = (await (q ? st.bind(likeQ(titleKey(q)), PAGE + 1, page * PAGE) : st.bind(PAGE + 1, page * PAGE)).all()).results || [];
      return json(200, { ok: true, sort, q, page, more: rows.length > PAGE, items: rows.slice(0, PAGE).map(r => publicItem(r)) }, { 'Cache-Control': 'public, max-age=15' });
    }, db, false);
  }
  const m = rest.match(/^rosters\/(r[0-9a-f]{12})(?:\/(file|cover))?$/); if (!m) return err(404, 'not_found');
  const r = await db.prepare(`SELECT ${COLS} FROM roster_hub h LEFT JOIN players p ON p.id = h.player_id WHERE h.id = ?`).bind(m[1]).first();
  if (!r || r.hidden) return err(404, 'hub_gone');
  if (!m[2]) return json(200, { ok: true, item: publicItem(r) });
  if (m[2] === 'cover') {
    if (!r.cover) return err(404, 'not_found');
    const o = await B.get(coverKey(r.id)); if (!o) return err(404, 'not_found');
    return new Response(o.body, { status: 200, headers: { 'Content-Type': r.cover, 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
  }
  if (url.searchParams.has('rev') && url.searchParams.get('rev') !== (r.revision || '')) return err(409, 'hub_stale');
  const o = await B.get(fileKey(r.id,r.revision)); if (!o) return err(404, 'hub_gone');
  /* one counted download per IP per item per day (memory window; approximate on purpose: nothing about the downloader is stored) */
  if (!(await limited(env, 'roster_dlc', (await ipKey(req, env)) + ':' + r.id, now))) { try { await db.prepare('UPDATE roster_hub SET downloads = downloads + 1 WHERE id = ?').bind(r.id).run(); } catch (e) {} }
  return new Response(o.body, { status: 200, headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${r.id}.fopatch"`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

/* login routes. me = authPlayer row (id, nickname, secret_hash = this device) */
export async function hubRoute(rest, req, env, db, me, now) {
  if (rest !== 'rosters' && !rest.startsWith('rosters/')) return null;
  const B = hubBucket(env); if (!B) return err(503, 'not_configured');
  await ensureHub(db);
  const talk = threadPath(rest);
  if (talk) {
    if (req.method === 'GET' && !talk[2]) return thread(db, talk[1], new URL(req.url), me, COLS, publicItem);
    const r = await commentWrite(talk, req, env, db, me, now, REPORT_HIDE);
    if (r.ok) gen++;
    return r;
  }
  const replace = rest.match(/^rosters\/(r[0-9a-f]{12})\/file$/);
  if (replace && req.method === 'PUT') return replaceFile(replace[1], req, env, B, db, me, now);
  if (rest === 'rosters/mine' && req.method === 'GET') {
    const rows = (await db.prepare(`SELECT ${COLS} FROM roster_hub h LEFT JOIN players p ON p.id = h.player_id WHERE h.player_id = ? ORDER BY h.created DESC LIMIT 50`).bind(me.id).all()).results || [];
    return json(200, { ok: true, items: rows.map(r => publicItem(r, true)), daily: DAILY_UPLOADS, active: ACTIVE_MAX });
  }
  if (rest === 'rosters' && req.method === 'POST') return upload(req, env, B, db, me, now);
  const m = rest.match(/^rosters\/(r[0-9a-f]{12})(?:\/(report))?$/); if (!m) return err(404, 'not_found');
  if (!m[2] && req.method === 'PUT') {
    const r = await editPost(db, m[1], req, me, now, hubText);
    if (r.ok) gen++;
    return r;
  }
  if (!m[2] && req.method === 'DELETE') {
    const r = await db.prepare('SELECT id, player_id FROM roster_hub WHERE id = ?').bind(m[1]).first();
    if (!r || r.player_id !== me.id) return err(404, 'not_found');
    await removeItems(env, db, [r.id]); return json(200, { ok: true, deleted: r.id });
  }
  if (m[2] === 'report' && req.method === 'POST') {
    if (await limited(env, 'roster_report', me.id, now)) return err(429, 'rate_limited', null, { 'Retry-After': '600' });
    let b = {}; try { const t = await req.text(); b = t && t.length < 2048 ? JSON.parse(t) : {}; } catch (e) { return err(400, 'bad_json'); }
    const reason = HUB_REASONS.includes(b && b.reason) ? b.reason : 'other';
    const r = await db.prepare('SELECT id, player_id, hidden, reviewed FROM roster_hub WHERE id = ?').bind(m[1]).first();
    if (!r || r.hidden) return err(404, 'hub_gone');
    if (r.player_id === me.id) return err(400, 'hub_own');
    await db.prepare('INSERT OR IGNORE INTO roster_reports (roster_id, reporter, reason, at) VALUES (?, ?, ?, ?)').bind(r.id, me.id, reason, now).run();
    const c = await db.prepare('SELECT COUNT(*) AS n FROM roster_reports WHERE roster_id = ? AND at > ?').bind(r.id, r.reviewed || 0).first();
    const n = c ? c.n | 0 : 0, hide = n >= REPORT_HIDE;
    await db.prepare('UPDATE roster_hub SET reports = ?, hidden = CASE WHEN hidden = 0 AND ? THEN 1 ELSE hidden END WHERE id = ?').bind(n, hide ? 1 : 0, r.id).run();
    if (hide) gen++;
    return json(200, { ok: true, reported: true });
  }
  return err(405, 'method');
}

// Stage a unique object before publishing the pointer and stats in one D1
// transaction. A stale editor must never win a race or remove the winning file.
async function replaceFile(id, req, env, B, db, me, now) {
  const current = await db.prepare("SELECT COALESCE(f.revision,'') AS rev FROM roster_hub h LEFT JOIN roster_files f ON f.roster_id=h.id WHERE h.id=? AND h.player_id=? AND h.hidden=0").bind(id, me.id).first();
  if (!current) return err(404, 'not_found');
  if (await limited(env, 'roster_put', String(me.secret_hash || me.id), now)) return err(429, 'rate_limited');
  const ct = req.headers.get('Content-Type') || '';
  if (!/^multipart\/form-data;/i.test(ct)) return err(400, 'bad_format');
  const raw = await readBytes(req, HUB_BODY_MAX);
  if (raw.error) return err(413, 'hub_large');
  let form, data;
  try {
    form = await new Response(raw.bytes, { headers: { 'Content-Type': ct } }).formData();
    data = JSON.parse(String(form.get('meta')));
  } catch { return err(400, 'bad_format'); }
  if (data?.revision !== current.rev) return err(409, 'hub_stale');
  const { meta, error } = hubMeta(data);
  if (error) return err(400, error);
  const f = form.get('file');
  if (!f || typeof f === 'string') return err(400, 'hub_file');
  if (f.size > HUB_FILE_MAX) return err(413, 'hub_large');
  const file = new Uint8Array(await f.arrayBuffer()), z = zipScan(file);
  if (!z) return err(400, 'hub_file');
  const rev = newId(), key = fileKey(id, rev);
  let result;
  try {
    await B.put(key, file, { httpMetadata: { contentType: 'application/zip' } });
    result = await db.batch([
      db.prepare(`INSERT INTO roster_files (roster_id, revision, changed)
        SELECT id, ?, ? FROM roster_hub WHERE id=? AND player_id=? AND hidden=0
          AND COALESCE((SELECT revision FROM roster_files WHERE roster_id=?),'')=?
        ON CONFLICT(roster_id) DO UPDATE SET revision=excluded.revision, changed=excluded.changed`)
        .bind(rev, now, id, me.id, id, current.rev),
      db.prepare(`UPDATE roster_hub SET season=?,clubs=?,players=?,photos=?,bytes=?,ver=?,bal=?
        WHERE id=? AND player_id=? AND hidden=0 AND EXISTS (SELECT 1 FROM roster_files WHERE roster_id=? AND revision=?)`)
        .bind(meta.season,meta.clubs,meta.players,z.photos,file.length,meta.ver||null,meta.bal,id,me.id,id,rev)
    ]);
  } catch {
    // A transport error may follow a successful commit. Never discard the
    // published object unless the database confirms it is unreferenced.
    try {
      const saved = await db.prepare('SELECT revision FROM roster_files WHERE roster_id=?').bind(id).first();
      if (saved?.revision === rev) { gen++; return json(200, { ok:true, revision:rev }); }
      await B.delete([key]);
    } catch {}
    return err(500, 'server');
  }
  if (!result[0].meta.changes) {
    await B.delete([key]);
    return err(409, 'hub_stale');
  }
  gen++;
  try { await B.delete([fileKey(id, current.rev)]); } catch {}
  return json(200, { ok:true, revision:rev });
}


async function upload(req, env, B, db, me, now) {
  if (await limited(env, 'roster_put', String(me.secret_hash || me.id), now)) return err(429, 'rate_limited', null, { 'Retry-After': '600' }); /* per device */
  const day = await db.prepare('SELECT COUNT(*) AS n FROM roster_hub WHERE player_id = ? AND created > ?').bind(me.id, now - 86400e3).first();
  if (day && day.n >= DAILY_UPLOADS) return err(429, 'hub_daily', null, { 'Retry-After': '3600' });
  const act = await db.prepare('SELECT COUNT(*) AS n FROM roster_hub WHERE player_id = ? AND hidden < 2').bind(me.id).first();
  if (act && act.n >= ACTIVE_MAX) return err(409, 'hub_full');
  const ct = req.headers.get('Content-Type') || '';
  if (!/^multipart\/form-data;/i.test(ct)) return err(400, 'bad_format');
  const raw = await readBytes(req, HUB_BODY_MAX); if (raw.error) return err(413, 'hub_large');
  let form; try { form = await new Response(raw.bytes, { headers: { 'Content-Type': ct } }).formData(); } catch (e) { return err(400, 'bad_format'); }
  let mj = null; try { mj = JSON.parse(String(form.get('meta') || '')); } catch (e) { return err(400, 'bad_json'); }
  const { meta, error } = hubMeta(mj); if (error) return err(400, error);
  const msg = messageText(mj.body ?? meta.desc);
  if (msg.error) return err(400, msg.error);
  const parent = mj.parentId || null;
  if (parent && (typeof parent !== 'string' || !/^r[0-9a-f]{12}$/.test(parent))) return err(400, 'hub_parent');
  if (parent && !await db.prepare('SELECT id FROM roster_hub WHERE id = ? AND hidden = 0').bind(parent).first()) return err(404, 'hub_parent');
  meta.desc = hubText(msg.text, 200);
  const f = form.get('file'); if (!f || typeof f === 'string') return err(400, 'hub_file');
  const file = new Uint8Array(await f.arrayBuffer()); if (file.length > HUB_FILE_MAX) return err(413, 'hub_large');
  const z = zipScan(file); if (!z) return err(400, 'hub_file');
  let cover = null, ctype = null; const cv = form.get('cover');
  if (cv && typeof cv !== 'string' && cv.size) { cover = new Uint8Array(await cv.arrayBuffer()); ctype = imageType(cover); if (!ctype || cover.length > HUB_COVER_MAX) return err(400, 'hub_cover'); }
  const id = newId();
  try {
    await B.put(objKey(id), file, { httpMetadata: { contentType: 'application/zip' } });
    if (cover) await B.put(coverKey(id), cover, { httpMetadata: { contentType: ctype } });
  } catch (e) { try { await B.delete([objKey(id), coverKey(id)]); } catch (x) {} return err(500, 'server'); }
  try {
    const inserted = await db.batch([
      db.prepare('INSERT INTO roster_hub (id, player_id, title, title_key, descr, season, tag, clubs, players, photos, bytes, cover, ver, bal, created) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM players WHERE id = ?) AND (? IS NULL OR EXISTS (SELECT 1 FROM roster_hub WHERE id = ? AND hidden = 0))')
        .bind(id, me.id, meta.title, titleKey(meta.title), meta.desc, meta.season, meta.tag, meta.clubs, meta.players, z.photos, file.length, ctype, meta.ver || null, meta.bal, now, me.id, parent, parent),
      db.prepare('INSERT INTO roster_details (roster_id, body, parent_id) SELECT id, ?, ? FROM roster_hub WHERE id = ?').bind(msg.text, parent, id)
    ]);
    if (!inserted[0].meta.changes) {
      await B.delete([objKey(id), coverKey(id)]);
      return parent ? err(404, 'hub_parent') : err(401, 'auth');
    }
  } catch (e) { try { await B.delete([objKey(id), coverKey(id)]); } catch (x) {} return err(500, 'server'); }
  gen++;
  return json(201, { ok: true, item: publicItem(Object.assign({ id, derived: !!parent, descr: meta.desc, bytes: file.length, photos: z.photos, cover: ctype, downloads: 0, hidden: 0, created: now, nickname: me.nickname }, meta), true) });
}

async function removeItems(env, db, ids) {
  if (!ids.length) return;
  const B = hubBucket(env);
  const rows=await db.batch(ids.flatMap(id => [
    db.prepare('SELECT revision FROM roster_files WHERE roster_id=?').bind(id),
    db.prepare('DELETE FROM roster_files WHERE roster_id=?').bind(id),
    db.prepare('DELETE FROM roster_reports WHERE roster_id = ?').bind(id),
    db.prepare('DELETE FROM roster_hub WHERE id = ?').bind(id)
  ]));
  if (B) { try { await B.delete(ids.flatMap((id,i) => [fileKey(id,rows[i*4].results?.[0]?.revision), coverKey(id)])); } catch (e) {} }
  gen++;
}
/* DELETE /player and admin player delete: the player's uploads and the reports they filed */
export async function deleteHub(env, db, pid) {
  try {
    await ensureHub(db);
    const ids = ((await db.prepare('SELECT id FROM roster_hub WHERE player_id = ?').bind(pid).all()).results || []).map(r => r.id);
    for (let i = 0; i < ids.length; i += 40) await removeItems(env, db, ids.slice(i, i + 40));
    await db.prepare('DELETE FROM roster_reports WHERE reporter = ?').bind(pid).run();
  } catch (e) {}
}

/* admin (CUP_ADMIN already checked by the caller) */
export async function hubAdmin(rest, req, url, db, env, now) {
  if (rest !== 'rosters' && !rest.startsWith('rosters/')) return null;
  await ensureHub(db);
  const moderation = await moderateComment(rest, req, db);
  if (moderation) { if (moderation.ok && req.method !== 'GET') gen++; return moderation; }
  if (rest === 'rosters' && req.method === 'GET') {
    const state = url.searchParams.get('state') === 'all' ? 'all' : 'review', q = hubText(url.searchParams.get('q'), 40);
    const where = (state === 'review' ? '(h.hidden = 1 OR h.reports > 0)' : '1 = 1') + (q ? " AND h.title_key LIKE ? ESCAPE '\\'" : '');
    const st = db.prepare(`SELECT ${COLS}, h.reports, d.body FROM roster_hub h LEFT JOIN players p ON p.id = h.player_id LEFT JOIN roster_details d ON d.roster_id = h.id WHERE ${where} ORDER BY h.hidden = 1 DESC, h.reports DESC, h.created DESC LIMIT 100`);
    const rows = (await (q ? st.bind(likeQ(titleKey(q))) : st).all()).results || [];
    const out = [];
    for (const r of rows) {
      const rs = (await db.prepare('SELECT reason, COUNT(*) AS n FROM roster_reports WHERE roster_id = ? GROUP BY reason').bind(r.id).all()).results || [];
      out.push(Object.assign(publicItem(r, true), { body: r.body ?? r.descr, reports: r.reports | 0, reasons: Object.fromEntries(rs.map(x => [x.reason, x.n | 0])) }));
    }
    return json(200, { ok: true, state, items: out });
  }
  const m = rest.match(/^rosters\/(r[0-9a-f]{12})$/); if (!m) return err(404, 'not_found');
  const r = await db.prepare('SELECT id FROM roster_hub WHERE id = ?').bind(m[1]).first(); if (!r) return err(404, 'not_found');
  if (req.method === 'DELETE') { await removeItems(env, db, [r.id]); return json(200, { ok: true, deleted: r.id }); }
  if (req.method === 'PUT') {
    let b = {}; try { b = JSON.parse(await req.text() || '{}'); } catch (e) { return err(400, 'bad_json'); }
    if (b && b.hide) await db.prepare('UPDATE roster_hub SET hidden = 2 WHERE id = ?').bind(r.id).run();
    else await db.batch([db.prepare('UPDATE roster_hub SET hidden = 0, reports = 0, reviewed = ? WHERE id = ?').bind(now, r.id), db.prepare('DELETE FROM roster_reports WHERE roster_id = ?').bind(r.id)]);
    gen++;
    return json(200, { ok: true, id: r.id, hidden: !!(b && b.hide) });
  }
  return err(405, 'method');
}
