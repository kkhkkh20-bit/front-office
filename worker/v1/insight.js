/* Play insight (owner 12-18 '플레이 분석'): where players stop and where they hit errors, without GA4.
   POST /api/v1/tele          anonymous batch from the game (src/ui/runtime/72_telemetry.js teleSrv*, site boot beacon in tools/lib/site-runtime.cjs)
   GET  /api/v1/admin/insight admin only (Bearer CUP_ADMIN; 403 without it) ?days=7|30&ver=
   Storage: no raw events. Each batch is folded into tele_daily (one row per day·ver·kind·key) by UPSERT.
   The device number is only hashed with a secret salt + the KST day (tele_dev, kept 2 days) to count today's unique devices.
   No IP is stored: the per-IP limit uses the existing in-memory ratelimit key. Rows older than 90 days are deleted.
   D1 budget: env.TELE_MAX_W (default 30000 row writes a day, 30% of the free 100k) stops ingest for the rest of the day.
   Sampling keeps whole devices (bucket = hash of the device number, same every day): env.TELE_SAMPLE (1-100 %) when set,
   otherwise automatic from yesterday (writes + refused batches at yesterday's rate) so that a full day fits in 80% of the cap. */
import { json, err, readJson, kstDay } from './http.js';
import { limited, ipKey } from './ratelimit.js';
import { fold2, teleTables, key3, exportReply } from './insight2.js'; /* part 2 (12-18 사용 통계): profile, features, retention, grouped errors, export */
import { fold3, capDims, teleSeg, teleChange, insights3, untoken, teleKpi, teleErrDetail, SEG_LABEL, MIN_N, Z_SIG } from './insight3.js'; /* part 3 (12-18 유입·기기·인사이트): first-visit source, device, UTM, comparisons */

export const TELE_SQL = `-- Play insight (admin tab '플레이 분석'): anonymous play records folded into daily totals. Raw events are not stored.
-- The server creates these on first use (same statements, IF NOT EXISTS). To add them ahead: admin POST /api/v1/admin/migrate or wrangler d1 migrations apply.
-- k: f funnel step (devices) · sess session starts · end last screen · back returned after that screen · yr/yb game-year stage ended/returned
--    dw dwell bucket per screen · stuck long stay then leave · tr last 3 screens/actions · err error (s = devices first hit) · boot loading · dev unique devices
--    w row writes (s = batches) · drop refused batches · pct sample rate of the day
CREATE TABLE IF NOT EXISTS tele_daily (
  day TEXT NOT NULL,
  ver TEXT NOT NULL,
  k TEXT NOT NULL,
  a TEXT NOT NULL DEFAULT '',
  b TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  s INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, ver, k, a, b)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS tele_daily_k ON tele_daily (k, day);
-- Daily unique devices: first 16 hex of SHA-256(salt | KST day | device number). The number itself is never stored. Deleted after 2 days.
CREATE TABLE IF NOT EXISTS tele_dev (
  day TEXT NOT NULL,
  h TEXT NOT NULL,
  PRIMARY KEY (day, h)
) WITHOUT ROWID;
`;
export const teleStatements = () => TELE_SQL.split('\n').filter(l => !/^\s*--/.test(l)).join('\n').split(';').map(x => x.trim()).filter(Boolean);

const DAY = 86400e3, KEEP_DAYS = 90, BODY_MAX = 16 * 1024, EV_MAX = 120;
export const TELE_STEPS = Object.freeze(['title', 'team_pick', 'gm_created', 'guide', 'adv1', 'mail1', 'recruit1', 'season_open', 'game1', 'guide_done', 'season_end', 'gm_out']);
const BOOT = ['ok', 'fail', 'error', 'slow', 'leave'];
export const DW_EDGES = Object.freeze([10, 60, 300, 1800]); /* a <10s · b 10s-1m · c 1-5m · d 5-30m · e 30m+ */
export const STUCK_S = 180;
const TOK = /^[A-Za-z0-9_.:-]{1,40}$/, STAGE = /^(title|unemp|y([1-9]|10):(pre|season|post|off))$/, UID = /^[A-Za-z0-9_-]{4,48}$/;
const tok = v => { const s = String(v == null ? '' : v); return TOK.test(s) ? s : ''; };
const sec = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 ? Math.min(n, 14400) : -1; };
const bucket = w => 'abcde'[DW_EDGES.filter(e => w >= e).length];
/* Error text: code messages only (first 120 chars, whitespace folded, digits kept). Markup characters dropped. */
const msgOf = v => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
const srcOf = v => String(v == null ? '' : v).replace(/[^A-Za-z0-9_.:\-/]/g, '').slice(0, 60);
export const verOf = v => { const s = String(v == null ? '' : v).slice(0, 24); return /^[A-Za-z0-9_.-]{0,24}$/.test(s) ? s : ''; };

let teleOk = false, cleanDay = '', autoP = { day: '', pct: 100 };
export function _teleReset() { teleOk = false; cleanDay = ''; autoP = { day: '', pct: 100 }; }
export async function ensureTele(db) { if (teleOk) return true; try { await db.batch(teleStatements().map(q => db.prepare(q))); teleOk = true; } catch (e) { teleOk = false; } return teleOk; }

async function devHash(env, uid, day) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((env.TELE_SALT || env.RL_SALT || 'fronttime-tele') + '|' + day + '|' + uid));
  return [...new Uint8Array(d).slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const teleCap = env => { const n = Math.floor(Number(env.TELE_MAX_W)); return Number.isFinite(n) && n > 0 ? n : 30000; };
const sampleSet = env => { const n = Math.floor(Number(env.TELE_SAMPLE)); return Number.isFinite(n) && n >= 1 && n <= 100 ? n : 0; };
/* Today's sample rate. Automatic: yesterday's demand = writes + refused batches x writes per batch, measured at yesterday's rate. */
export async function teleSample(env, db, now) {
  const set = sampleSet(env); if (set) return set;
  const day = kstDay(now); if (autoP.day === day || !db) return autoP.day === day ? autoP.pct : 100;
  let pct = 100;
  try {
    if (await ensureTele(db)) {
      const R = (await db.prepare("SELECT k, n, s FROM tele_daily WHERE day = ? AND ver = '' AND k IN ('w', 'drop', 'pct') AND a = '' AND b = ''").bind(kstDay(now - DAY)).all()).results || [];
      const g = k => R.find(r => r.k === k) || { n: 0, s: 0 }, w = g('w'), drop = g('drop'), prev = g('pct').n || 100;
      const need = w.n + drop.n * (w.s ? w.n / w.s : 20), room = teleCap(env) * 0.8;
      if (need > 0) pct = Math.max(1, Math.min(100, Math.floor(prev * room / need)));
    }
  } catch (e) { pct = 100; }
  autoP = { day, pct }; return pct;
}

/* Fold one batch into {k|a|b: [k, a, b, n, s]}. Unknown kinds and malformed fields are skipped (never stored as text). */
export function foldBatch(evs) {
  const out = new Map(), add = (k, a, b, n, s, o = 0) => { const key = k + '\u0001' + a + '\u0001' + b + '\u0001' + o, r = out.get(key); if (r) { r[3] += n; r[4] += s; } else out.set(key, o ? [k, a, b, n, s, o] : [k, a, b, n, s]); }; /* o: days before today (part 2 'pr' is stored on the earlier day) */
  for (const e of (Array.isArray(evs) ? evs : []).slice(0, EV_MAX)) {
    if (!e || typeof e !== 'object') continue;
    const n = e.n; fold3(e, add, TELE_STEPS);
    if (n === 'f') { const k = tok(e.k); if (TELE_STEPS.includes(k)) add('f', k, e.s1 ? '1' : '', 1, 0); }
    else if (n === 'start') add('sess', '', '', 1, 0);
    else if (n === 'back') { const s = tok(e.s), y = STAGE.test(e.y) ? e.y : ''; if (s) add('back', s, '', 1, 0); if (y) add('yb', y, '', 1, 0); }
    else if (n === 'sc') { const s = tok(e.s), w = sec(e.w); if (s && w >= 0) add('dw', s, bucket(w), 1, w); }
    else if (n === 'end') {
      const s = tok(e.s), w = sec(e.w), y = STAGE.test(e.y) ? e.y : '';
      if (s) { add('end', s, '', 1, Math.max(0, w)); if (w >= 0) add('dw', s, bucket(w), 1, w); if (w >= STUCK_S) add('stuck', s, '', 1, w); }
      if (y) add('yr', y, '', 1, 0);
      const t = (Array.isArray(e.t) ? e.t : []).slice(-3).map(tok); if (t.length && t.every(Boolean)) add('tr', t.join('>'), '', 1, 0);
      fold2(e, add);
    }
    else if (n === 'err') { const m = msgOf(e.m); if (m) add('err', m, (srcOf(e.src) || '?') + '|' + (tok(e.s) || '?'), 1, e.f ? 1 : 0); fold2(e, add); }
    else if (n === 'boot') { const k = tok(e.k); if (BOOT.includes(k)) add('boot', k, '', 1, 0); }
    else fold2(e, add);
  }
  return [...out.values()];
}
const UPSERT = 'INSERT INTO tele_daily (day, ver, k, a, b, n, s) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (day, ver, k, a, b) DO UPDATE SET n = n + excluded.n, s = s + excluded.s';

export async function teleIngest(req, env, db, now) {
  if (req.method !== 'POST') return err(405, 'method');
  if (await limited(env, 'tele_ip', await ipKey(req, env), now)) return err(429, 'rate_limited');
  const { body: b, error } = await readJson(req, BODY_MAX); if (error) return err(error === 'too_large' ? 413 : 400, error);
  const uid = String(b.d || ''); if (!UID.test(uid) || !Array.isArray(b.ev)) return err(400, 'bad_format');
  const day = kstDay(now), h = await devHash(env, uid, day);
  if (await limited(env, 'tele', h, now)) return err(429, 'rate_limited');
  const rows = foldBatch(b.ev); if (!rows.length) return json(202, { ok: true, kept: 0 });
  if (!(await ensureTele(db))) return err(503, 'schema_missing');
  const pct = await teleSample(env, db, now);
  if (pct < 100 && parseInt((await devHash(env, uid, 'sample')).slice(0, 4), 16) % 100 >= pct) return json(202, { ok: true, kept: 0 }); /* sampled out: the whole device, the same bucket every day */
  const ver = verOf(b.ver), cap = teleCap(env);
  const used = (await db.prepare("SELECT n FROM tele_daily WHERE day = ? AND ver = '' AND k = 'w' AND a = '' AND b = ''").bind(day).first('n')) || 0;
  if (used >= cap) { await db.prepare(UPSERT).bind(day, '', 'drop', '', '', 1, 0).run(); return json(202, { ok: true, kept: 0, full: true }); }
  await capDims(db, day, rows); /* part 3: at most UTM_MAX utm keys / HOST_MAX hosts a day, the rest as 'etc' */
  const fresh = await db.prepare('INSERT INTO tele_dev (day, h) VALUES (?, ?) ON CONFLICT (day, h) DO NOTHING').bind(day, h).run();
  if (fresh && fresh.meta && fresh.meta.changes) rows.push(['dev', '', '', 1, 0]);
  const L = rows.map(r => db.prepare(UPSERT).bind(r[5] ? kstDay(now - r[5] * DAY) : day, ver, r[0], r[1], r[2], r[3], r[4]));
  L.push(db.prepare(UPSERT).bind(day, '', 'w', '', '', L.length + 2, 1)); /* n ~ row writes of this batch (upserts + device row + this counter), s = batches */
  if (fresh && fresh.meta && fresh.meta.changes) L.push(db.prepare("INSERT INTO tele_daily (day, ver, k, a, b, n, s) VALUES (?, '', 'pct', '', '', ?, 0) ON CONFLICT (day, ver, k, a, b) DO NOTHING").bind(day, pct)); /* today's rate, for tomorrow's automatic rate */
  await db.batch(L);
  if (cleanDay !== day) { cleanDay = day; try { await teleClean(db, now); } catch (e) {} }
  return json(202, { ok: true, kept: rows.length });
}
/* 90-day retention of the totals, 2 days for the hashed device rows */
export async function teleClean(db, now) {
  if (!(await ensureTele(db))) return;
  await db.batch([db.prepare('DELETE FROM tele_daily WHERE day < ?').bind(kstDay(now - KEEP_DAYS * DAY)), db.prepare('DELETE FROM tele_dev WHERE day < ?').bind(kstDay(now - DAY))]);
}

const STAGE_ORDER = s => s === 'title' ? 0 : s === 'unemp' ? 999 : (+s.slice(1, s.indexOf(':'))) * 10 + ['pre', 'season', 'post', 'off'].indexOf(s.slice(s.indexOf(':') + 1)) + 1;
/* Admin view: everything is a total over the window. No device number, hash or IP appears in the reply. */
const daysOf = url => { const d = url.searchParams.get('days'); return d === '90' ? 90 : d === '30' ? 30 : d === '14' ? 14 : 7; };
async function teleBase(env, db, now, days, verQ) {
  const from = kstDay(now - (days - 1) * DAY), old = kstDay(now - (KEEP_DAYS - 1) * DAY), today = kstDay(now);
  const q = (s, ...a) => db.prepare(s).bind(...a).all().then(r => r.results || []);
  const [W, E, V, U] = await Promise.all([
    q("SELECT k, a, b, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND k IN ('f', 'dev', 'sess', 'end', 'back', 'yr', 'yb', 'dw', 'stuck', 'tr', 'boot') AND (? = '' OR ver = ?) GROUP BY k, a, b", from, verQ, verQ),
    q("SELECT ver, a, b, SUM(n) AS n, SUM(s) AS s, MIN(day) AS first, MAX(day) AS last, SUM(CASE WHEN day >= ? THEN n ELSE 0 END) AS nw, SUM(CASE WHEN day >= ? THEN s ELSE 0 END) AS sw FROM tele_daily WHERE k = 'err' AND day >= ? GROUP BY ver, a, b", from, from, old),
    q("SELECT ver, MIN(day) AS first, MAX(day) AS last, SUM(n) AS n FROM tele_daily WHERE k = 'sess' AND day >= ? AND ver != '' GROUP BY ver", old),
    q("SELECT day, k, SUM(n) AS n FROM tele_daily WHERE day >= ? AND k IN ('w', 'drop') GROUP BY day, k", from),
  ]);
  const by = (k) => W.filter(r => r.k === k), one = (k, a) => W.filter(r => r.k === k && r.a === a).reduce((x, r) => x + r.n, 0);
  /* versions, newest first by first day seen */
  const vers = V.sort((x, y) => (y.first || '').localeCompare(x.first || '') || (y.last || '').localeCompare(x.last || '')).slice(0, 30).map(v => ({ ver: v.ver, first: v.first, last: v.last, sessions: v.n }));
  const latest = vers[0] || null;
  /* funnel: devices that reached each step for the first time (new devices only) */
  const top = Math.max(1, one('f', 'title'));
  const funnel = TELE_STEPS.map(k => { const n = one('f', k), s1 = W.filter(r => r.k === 'f' && r.a === k && r.b === '1').reduce((x, r) => x + r.n, 0); return { k, n, s1, rate: Math.round(n / top * 1000) / 1000 }; });
  /* where sessions stop: ends after a screen minus returns after that screen */
  const dwAll = {}; for (const r of by('dw')) { const d = dwAll[r.a] || (dwAll[r.a] = { n: 0, s: 0, b: { a: 0, b: 0, c: 0, d: 0, e: 0 } }); d.n += r.n; d.s += r.s; if (r.b in d.b) d.b[r.b] += r.n; }
  const back = {}; for (const r of by('back')) back[r.a] = (back[r.a] || 0) + r.n;
  const stuck = {}; for (const r of by('stuck')) stuck[r.a] = (stuck[r.a] || 0) + r.n;
  const ends = by('end'), endSum = ends.reduce((x, r) => x + r.n, 0);
  let stops = ends.map(r => { const left = Math.max(0, r.n - (back[r.a] || 0)), d = dwAll[r.a]; return { s: r.a, end: r.n, back: back[r.a] || 0, left, last_dwell: r.n ? Math.round(r.s / r.n) : 0, avg_dwell: d && d.n ? Math.round(d.s / d.n) : 0, stuck: stuck[r.a] || 0 }; });
  const leftSum = stops.reduce((x, r) => x + r.left, 0) || 1;
  stops = stops.map(r => Object.assign(r, { share: Math.round(r.left / leftSum * 1000) / 1000 })).sort((x, y) => y.left - x.left || y.end - x.end).slice(0, 40);
  /* game-year stages */
  const yb = {}; for (const r of by('yb')) yb[r.a] = (yb[r.a] || 0) + r.n;
  const years = by('yr').map(r => ({ y: r.a, end: r.n, back: yb[r.a] || 0, left: Math.max(0, r.n - (yb[r.a] || 0)) })).sort((x, y) => STAGE_ORDER(x.y) - STAGE_ORDER(y.y));
  /* errors: per message + place + screen + version; new = first seen only in the newest version */
  const verFirst = {}; for (const v of vers) verFirst[v.ver] = v.first;
  const keyVers = {}; for (const r of E) { const k = r.a + '\u0001' + r.b; (keyVers[k] || (keyVers[k] = [])).push(r.ver); }
  let errors = E.filter(r => r.nw > 0 && (!verQ || r.ver === verQ)).map(r => { const [src, s] = r.b.split('|'), vs = keyVers[r.a + '\u0001' + r.b];
    return { m: r.a, src, s, ver: r.ver, n: r.nw, devs: r.sw, first: r.first, last: r.last, total: r.n, new: !!latest && vs.every(v => v === latest.ver) && r.ver === latest.ver }; });
  errors.sort((x, y) => y.n - x.n || y.devs - x.devs); const errN = errors.reduce((x, r) => x + r.n, 0); errors = errors.slice(0, 60);
  const boot = {}; for (const k of BOOT) boot[k] = one('boot', k);
  const trails_all = by('tr').sort((x, y) => y.n - x.n).slice(0, 100).map(r => ({ t: r.a.split('>'), n: r.n })), trails = trails_all.slice(0, 12);
  const dwell_all = Object.entries(dwAll).map(([s, d]) => ({ s, n: d.n, avg: d.n ? Math.round(d.s / d.n) : 0, b: d.b })).sort((x, y) => y.n - x.n), dwell = dwell_all.slice(0, 20);
  const wToday = U.filter(r => r.day === today && r.k === 'w').reduce((x, r) => x + r.n, 0);
  const usage = { w_today: wToday, w_days: U.filter(r => r.k === 'w').reduce((x, r) => x + r.n, 0), drop: U.filter(r => r.k === 'drop').reduce((x, r) => x + r.n, 0), cap: teleCap(env), sample: await teleSample(env, db, now), sample_set: !!sampleSet(env) };
  return { ok: true, at: now, days, from, ver: verQ, vers, latest: latest && latest.ver,
    totals: { devices: one('dev', ''), sessions: one('sess', ''), ends: endSum, errors: errN },
    summary: { stops: stops.slice(0, 3).map(r => ({ s: r.s, left: r.left, share: r.share, avg_dwell: r.avg_dwell })), errors: errors.slice(0, 3).map(r => ({ m: r.m, s: r.s, n: r.n, devs: r.devs, new: r.new })) },
    funnel, stops, years, errors, boot, trails, dwell, edges: DW_EDGES, stuck_s: STUCK_S, usage, keep_days: KEEP_DAYS, trails_all, dwell_all };
}
/* Part 1 view + part 2 tables (worker/v1/insight2.js) for the same window, and this week's three lines (always 7 days) */
async function teleAll(env, db, now, days, verQ) {
  const B = await teleBase(env, db, now, days, verQ), T = await teleTables(db, now, days, verQ, B, KEEP_DAYS);
  const T7 = days === 7 ? T : await teleTables(db, now, 7, verQ, await teleBase(env, db, now, 7, verQ), KEEP_DAYS);
  /* part 3: source / device tables for the window, insights always from the last 7 days (plus 90-day cohorts, week and version changes) */
  const S = await teleSeg(db, now, days, verQ, KEEP_DAYS, TELE_STEPS), S7 = days === 7 ? S : await teleSeg(db, now, 7, verQ, KEEP_DAYS, TELE_STEPS);
  const C = await teleChange(db, now, verQ, KEEP_DAYS, B), ins = insights3(S7, C, T7, B);
  Object.assign(T, S, C, { insights: ins.map(x => Object.assign({}, x, { text: untoken(x.text) })) });
  T.meta.push({ key: 'insight_min_n', value: MIN_N }, { key: 'insight_z', value: Z_SIG });
  delete B.trails_all; delete B.dwell_all; return { B, T, k3: key3(T7), ins };
}
export async function teleAdmin(req, env, url, db, now) {
  if (req.method !== 'GET') return err(405, 'method');
  if (!(await ensureTele(db))) return err(503, 'schema_missing');
  const verQ = verOf(url.searchParams.get('ver')), { B, T, k3, ins } = await teleAll(env, db, now, daysOf(url), verQ), K = await teleKpi(db, now, verQ, KEEP_DAYS);
  const ED = await teleErrDetail(db, now, verQ, KEEP_DAYS, (T.errors || []).map(e => e.group)); /* 12-18 dashboard 2: error versions and 14-day trend */
  return json(200, Object.assign(B, { key3: k3, insights: ins, seg_labels: SEG_LABEL, kpi: K.kpi, kpi_series: K.series, kpi_series_prev: K.prev, error_detail: ED, tables: T }));
}
/* GET admin/insight/export?days=7|30|90&ver=&format=json|csv|zip&table= : the same tables as files for AI analysis (no device number, hash or IP) */
export async function teleExport(req, env, url, db, now) {
  if (req.method !== 'GET') return err(405, 'method');
  if (!(await ensureTele(db))) return err(503, 'schema_missing');
  const days = daysOf(url), verQ = verOf(url.searchParams.get('ver')), { T, k3 } = await teleAll(env, db, now, days, verQ);
  T.meta.push({ key: 'key3', value: JSON.stringify(k3) });
  return exportReply(url, T, kstDay(now - (days - 1) * DAY) + '_' + kstDay(now) + (verQ ? '-' + verQ : ''));
}
