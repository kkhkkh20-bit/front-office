/* Play insight, part 2 (owner 12-18 '프로그램 사용 통계'): usage profile, feature use and effect, retention cohorts, paths,
   grouped errors and an export for AI analysis. Same storage as part 1 (tele_daily daily totals, no raw events, no device id).
   The client keeps its own summary in localStorage (fo_tele_p: first week, feature bits, max game year ...) and sends only those values;
   the server adds them as dimensions. Field meanings for the export: docs/claude/PLAY-INSIGHT-SCHEMA.md (keep in sync with EXPORT_COLS).
   New kinds in tele_daily (k):
     pd daily profile (a feature mask base36, b profile 'yr.seas.pt.days.slots.diff.mode.unit.dlg'), one per device-day
     pr return after a device-day (a that day's mask, b gap bucket; stored on the earlier day) · pt play seconds per session (a mask of the day)
     fu feature uses (a feature, n uses, s sessions) · fn first use / first reuse per device (b 1|2) · sv tab first visit / revisit per device (b 1|2)
     mk mail button clicks (a mail kind, b act) · pe last 3 screens before the end · fa first advance time bucket (s seconds) · fp screens before it
     rt retention (a first week, b 'threshold|first version') · eg grouped error (a group, b screen, s first-hit devices)
     ep 3 actions before an error (a group, b trail) · ee session ended within 60 s after the error (a group) */
import { json, err, kstDay } from './http.js';

const DAY = 86400e3;
/* Feature bits (append only: the bit position is stored in masks). Client copy: TSV_FEAT in src/ui/runtime/72_telemetry.js */
export const FEATS = Object.freeze(['trade_offer', 'trade_done', 'fa_talk', 'fa_sign', 'draft', 'gameplan', 'lineup', 'train', 'editor', 'hub_get', 'hub_put', 'ladder', 'hs', 'deleg', 'owner', 'facility', 'scout', 'mail', 'role', 'manager', 'media', 'overseas', 'posconv']);
const FMAX = (1 << FEATS.length) - 1;
/* Profile fields and their allowed values, in the order of the 'pd' b string */
export const PROF = Object.freeze([
  ['yr', ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11p']],
  ['seas', ['0', '1', '2', '3_5', '6_10', '11p']],
  ['pt', ['a', 'b', 'c', 'd', 'e', 'f', 'g']],
  ['days', ['1', '2_3', '4_7', '8_14', '15_30', '31p']],
  ['slots', ['0', '1', '2', '3p']],
  ['diff', ['easy', 'norm', 'hard', 'x']],
  ['mode', ['base', 'roster', 'custom', 'x']],
  ['unit', ['day', 'week', 'auto', 'x']],
  ['dlg', ['0', '1_25', '26_50', '51_75', '76_100', 'x']],
]);
export const PT_EDGES = Object.freeze([600, 1800, 3600, 10800, 36000, 108000]); /* a <10m · b 10-30m · c 30m-1h · d 1-3h · e 3-10h · f 10-30h · g 30h+ */
export const RET_TH = Object.freeze([0, 1, 3, 7, 14, 30]);
export const FA_EDGES = Object.freeze([60, 180, 600, 1800, 3600]); /* a <1m · b 1-3m · c 3-10m · d 10-30m · e 30m-1h · f 1h+ */
const GAPS = ['1', '2', '3_7', '8_30'];
const gapOf = g => g <= 1 ? '1' : g === 2 ? '2' : g <= 7 ? '3_7' : '8_30';
export const EE_S = 60;

const TOK = /^[A-Za-z0-9_.:-]{1,40}$/, MASK = /^[0-9a-z]{1,6}$/, WEEK = /^20\d\d-\d\d-\d\d$/;
const tok = v => { const s = String(v == null ? '' : v); return TOK.test(s) ? s : ''; };
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
export const maskOf = v => { const s = String(v == null ? '' : v); if (!MASK.test(s)) return ''; const n = parseInt(s, 36); return Number.isFinite(n) ? (n & FMAX).toString(36) : ''; };
const verOf = v => { const s = String(v == null ? '' : v).slice(0, 24); return /^[A-Za-z0-9_.-]{1,24}$/.test(s) ? s : ''; };
export const profOf = v => { const p = String(v == null ? '' : v).split('.'); return p.length === PROF.length && p.every((x, i) => PROF[i][1].includes(x)) ? p.join('.') : ''; };
const trail = (t, n) => { const L = (Array.isArray(t) ? t : []).slice(-n).map(tok); return L.length && L.every(Boolean) ? L.join('>') : ''; };
const edgeB = (w, E) => 'abcdefg'[E.filter(e => w >= e).length];

/* Error grouping: the same fault from another build, line or id folds into one key 'message @ file fn'.
   Message: urls, hex ids and numbers become '#'. File: last path part without query, line/column and build hash. The client has the same rules (teleErrKey). */
export function errMsgN(m) {
  return String(m == null ? '' : m).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/https?:\/\/\S+/g, '#url').replace(/\b0x[0-9a-f]+\b/gi, '#').replace(/\b[0-9a-f]{8,}\b/gi, '#')
    .replace(/\d+(?:\.\d+)?/g, '#').replace(/#(?:[\s.,:]*#)+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 100);
}
export function errFileN(src) {
  let s = String(src == null ? '' : src).split(/[?#]/)[0]; s = s.slice(s.lastIndexOf('/') + 1).replace(/(:\d+)+$/, '');
  s = s.replace(/[.-]([A-Za-z0-9_]{6,})(?=\.m?js$)/, (x, h) => /\d/.test(h) && /[a-z]/i.test(h) ? '' : x);
  return s.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40) || '?';
}
export function errKey(m, src, fn) { const M = errMsgN(m); if (!M) return ''; const f = tok(fn); return (M + ' @ ' + errFileN(src) + (f ? ' ' + f : '')).slice(0, 160); }

/* Part-2 kinds of one event. add(k, a, b, n, s, dayOffset) */
export function fold2(e, add) {
  const n = e.n;
  if (n === 'pd') { const a = maskOf(e.a), b = profOf(e.b); if (a && b) add('pd', a, b, 1, 0); }
  else if (n === 'pr') { const a = maskOf(e.a), g = int(e.g, 1, 30); if (a && g) add('pr', a, gapOf(g), 1, 0, g); }
  else if (n === 'pt') { const a = maskOf(e.a), w = int(e.w, 0, 14400); if (a && w != null) add('pt', a, '', 1, w); }
  else if (n === 'fc' || n === 'mc') { const c = e.c && typeof e.c === 'object' ? e.c : {};
    for (const [k, v] of Object.entries(c).slice(0, 40)) { const x = int(v, 1, 500); if (!x) continue;
      if (n === 'fc') { if (FEATS.includes(k)) add('fu', k, '', x, 1); }
      else { const [mk, act] = String(k).split('|'), a = tok(mk), b = tok(act); if (a && b) add('mk', a, b, x, 0); } } }
  else if (n === 'fn') { const k = String(e.k || ''); if (FEATS.includes(k)) add('fn', k, e.r ? '2' : '1', 1, 0); }
  else if (n === 'sv') { const s = tok(e.s); if (s && !s.includes(':')) add('sv', s, e.r ? '2' : '1', 1, 0); }
  else if (n === 'fa') { const w = int(e.w, 0, 864000); if (w != null) { add('fa', edgeB(w, FA_EDGES), '', 1, w); const p = trail(e.p, 6); if (p) add('fp', p, '', 1, 0); } }
  else if (n === 'rt') { const w = String(e.w || ''), v = verOf(e.v) || '?';
    if (WEEK.test(w)) for (const t of (Array.isArray(e.th) ? e.th : []).slice(0, RET_TH.length)) if (RET_TH.includes(t)) add('rt', w, t + '|' + v, 1, 0); }
  else if (n === 'ee') { const k = errKey(e.m, e.src, e.fn); if (k) add('ee', k, '', 1, 0); }
  else if (n === 'end') { const p = trail(e.p, 3); if (p) add('pe', p, '', 1, 0); }
  else if (n === 'err') { const k = errKey(e.m, e.src, e.fn); if (k) { add('eg', k, tok(e.s) || '?', 1, e.g ? 1 : 0); const t = trail(e.t, 3); if (t) add('ep', k, t, 1, 0); } }
}
export const KINDS2 = Object.freeze(['pd', 'pr', 'pt', 'fu', 'fn', 'sv', 'mk', 'pe', 'fa', 'fp', 'rt', 'eg', 'ep', 'ee']);

/* ---------- export tables (one builder for the admin screen, JSON and CSV/zip) ---------- */
/* Columns per table. docs/claude/PLAY-INSIGHT-SCHEMA.md lists exactly these (test: '[12-18 플레이 분석 2차] 내보내기 ... 스키마 문서'). */
export const EXPORT_COLS = Object.freeze({
  meta: ['key', 'value'],
  daily: ['day', 'devices', 'sessions', 'session_ends', 'errors', 'writes', 'refused_batches', 'sample_pct'],
  versions: ['ver', 'first_day', 'last_day', 'sessions'],
  funnel: ['step', 'devices', 'first_session_devices', 'rate'],
  stops: ['screen', 'ended', 'returned', 'stopped', 'share', 'last_dwell_s', 'avg_dwell_s', 'stuck'],
  years: ['stage', 'ended', 'returned', 'stopped'],
  screens: ['screen', 'views', 'avg_dwell_s', 'under_10s', 's10_60', 'm1_5', 'm5_30', 'over_30m'],
  screen_revisit: ['tab', 'first_devices', 'revisit_devices', 'revisit_rate'],
  features: ['feature', 'uses', 'sessions_used', 'uses_per_session', 'first_devices', 'reuse_devices', 'reuse_rate', 'device_days_with', 'device_days_share'],
  feature_effect: ['feature', 'days_used', 'days_not', 'ret1_used', 'ret1_not', 'ret7_used', 'ret7_not', 'play_s_used', 'play_s_not', 'year_used', 'year_not'],
  profile: ['dimension', 'value', 'device_days', 'share'],
  retention: ['cohort_week', 'devices', 'r1', 'r3', 'r7', 'r14', 'r30', 'n1', 'n3', 'n7', 'n14', 'n30'],
  retention_ver: ['first_ver', 'devices', 'r1', 'r3', 'r7', 'r14', 'r30', 'n1', 'n3', 'n7', 'n14', 'n30'],
  paths_end: ['path', 'sessions', 'share'],
  trails: ['trail', 'sessions'],
  first_advance: ['bucket', 'devices', 'avg_s'],
  first_path: ['path', 'devices'],
  errors: ['group', 'message', 'location', 'count', 'devices', 'ended_after', 'ended_after_rate', 'top_screen', 'first_day', 'last_day', 'versions', 'new_this_week', 'new_in_latest'],
  error_before: ['group', 'before', 'count'],
  mail_clicks: ['mail_kind', 'act', 'clicks'],
  boot: ['result', 'count'],
  /* part 3 (12-18 유입·기기·인사이트): worker/v1/insight3.js */
  insights: ['rank', 'level', 'kind', 'text', 'a', 'b', 'n_a', 'n_b', 'z', 'small', 'go'],
  segments: ['dimension', 'value', 'new_devices', 'funnel_title', 'funnel_gm_created', 'funnel_adv1', 'funnel_season_open', 'adv1_rate', 'season_open_rate', 'first_end_screen', 'first_end_share', 'first_session_s',
    'r1', 'r7', 'r30', 'r1_base', 'r7_base', 'r30_base', 'device_days', 'sessions', 'play_s_per_day', 'year_avg', 'error_day_rate'],
  segment_funnel: ['dimension', 'value', 'step', 'devices', 'rate'],
  segment_first_end: ['dimension', 'value', 'screen', 'devices', 'share'],
  segment_retention: ['dimension', 'value', 'devices', 'r1', 'r3', 'r7', 'r14', 'r30', 'b1', 'b3', 'b7', 'b14', 'b30'],
  segment_features: ['dimension', 'value', 'feature', 'device_days_with', 'share'],
  visits: ['source', 'sessions_new', 'sessions_return', 'return_share'],
  visit_time: ['hour', 'weekday', 'sessions'],
  ref_domains: ['domain', 'source', 'new_devices'],
  utm: ['utm_source', 'utm_medium', 'utm_campaign', 'new_devices', 'reach_gm_created', 'reach_adv1', 'reach_season_open', 'r1', 'r7', 'r1_base', 'r7_base'],
  week_compare: ['metric', 'this_week', 'last_week', 'change', 'z', 'significant'],
  ver_compare: ['ver', 'first_day', 'sessions', 'errors', 'errors_per_100', 'new_devices', 'adv1', 'adv1_rate', 'new_error_groups', 'new_error_devices'],
  error_week: ['group', 'this_week', 'last_week', 'devices', 'spike'],
});
const r3 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000;
const r1 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10;
const div = (a, b) => b > 0 ? a / b : null;
const dayAdd = (d, k) => kstDay(Date.parse(d + 'T00:00:00Z') - 9 * 3600e3 + k * DAY);
const yrNum = y => y === '11p' ? 11 : +y || 0;

/* Retention: a cohort week W is mature for threshold T when every member has had T days (today >= W + 6 + T).
   rT = devices that came back on day T or later / cohort devices, over mature (week) cells only. Immature: null (n still shown). */
export function retentionRows(rows, today, key) {
  const g = new Map();
  for (const r of rows) { const [t, v] = String(r.b).split('|'), K = key === 'ver' ? v : r.a, x = g.get(K) || (g.set(K, new Map()), g.get(K)); const w = x.get(r.a) || (x.set(r.a, {}), x.get(r.a)); w[t] = (w[t] || 0) + r.n; }
  const out = [];
  for (const [K, weeks] of g) {
    const o = { devices: 0 }; let size = {};
    for (const [w, c] of weeks) { o.devices += c[0] || 0; for (const T of RET_TH.slice(1)) { o['n' + T] = (o['n' + T] || 0) + (c[T] || 0); if (today >= dayAdd(w, 6 + T)) { size[T] = (size[T] || 0) + (c[0] || 0); o['_m' + T] = (o['_m' + T] || 0) + (c[T] || 0); } } }
    const row = key === 'ver' ? { first_ver: K } : { cohort_week: K }; row.devices = o.devices;
    for (const T of RET_TH.slice(1)) row['r' + T] = size[T] ? r3(o['_m' + T] / size[T]) : null;
    for (const T of RET_TH.slice(1)) row['n' + T] = o['n' + T] || 0;
    out.push(row);
  }
  return out.sort((x, y) => String(y.cohort_week || y.first_ver).localeCompare(String(x.cohort_week || x.first_ver)));
}

/* Feature effect from device-day profiles. Returns are counted on the earlier day, so day D's denominator is the profiles of D.
   ret1 = came back the next day, over days [from-1, today-1]; ret7 = came back within 7 days, over [from-7, today-7]. Play and year over [from, today]. */
export function effectRows(P, from, today, raw) { /* raw (part 3 insights): the day-1 return counts behind ret1_used / ret1_not */
  const t1 = dayAdd(today, -1), t7 = dayAdd(today, -7), f1 = dayAdd(from, -1), f7 = dayAdd(from, -7);
  const pd = P.filter(r => r.k === 'pd'), pr = P.filter(r => r.k === 'pr'), pt = P.filter(r => r.k === 'pt');
  const has = (m, i) => (parseInt(m, 36) >> i) & 1;
  return FEATS.map((f, i) => {
    const S = { u: { d: 0, y: 0, d1: 0, r1: 0, d7: 0, r7: 0, ps: 0 }, x: { d: 0, y: 0, d1: 0, r1: 0, d7: 0, r7: 0, ps: 0 } };
    for (const r of pd) { const o = has(r.a, i) ? S.u : S.x;
      if (r.day >= from) { o.d += r.n; o.y += yrNum(r.b.split('.')[0]) * r.n; }
      if (r.day >= f1 && r.day <= t1) o.d1 += r.n; if (r.day >= f7 && r.day <= t7) o.d7 += r.n; }
    for (const r of pr) { const o = has(r.a, i) ? S.u : S.x; if (r.b === '1' && r.day >= f1 && r.day <= t1) o.r1 += r.n; if (r.b !== '8_30' && r.day >= f7 && r.day <= t7) o.r7 += r.n; }
    for (const r of pt) if (r.day >= from) (has(r.a, i) ? S.u : S.x).ps += r.s;
    if (raw) return { feature: f, n_used: S.u.d1, n_not: S.x.d1, back_used: S.u.r1, back_not: S.x.r1 };
    return { feature: f, days_used: S.u.d, days_not: S.x.d, ret1_used: r3(div(S.u.r1, S.u.d1)), ret1_not: r3(div(S.x.r1, S.x.d1)), ret7_used: r3(div(S.u.r7, S.u.d7)), ret7_not: r3(div(S.x.r7, S.x.d7)),
      play_s_used: div(S.u.ps, S.u.d) == null ? null : Math.round(S.u.ps / S.u.d), play_s_not: div(S.x.ps, S.x.d) == null ? null : Math.round(S.x.ps / S.x.d), year_used: r1(div(S.u.y, S.u.d)), year_not: r1(div(S.x.y, S.x.d)) };
  });
}

/* All tables for a window. base = the part-1 admin reply (funnel, stops, years, dwell, trails, boot, vers) so both screens agree. */
export async function teleTables(db, now, days, verQ, base, keepDays) {
  const today = kstDay(now), from = kstDay(now - (days - 1) * DAY), old = kstDay(now - (keepDays - 1) * DAY), wk = kstDay(now - 6 * DAY);
  const q = (s, ...a) => db.prepare(s).bind(...a).all().then(r => r.results || []);
  const [W, P, RT, EG, D] = await Promise.all([
    q("SELECT k, a, b, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND k IN ('fu', 'fn', 'sv', 'mk', 'pe', 'fa', 'fp', 'eg', 'ep', 'ee') AND (? = '' OR ver = ?) GROUP BY k, a, b", from, verQ, verQ),
    q("SELECT day, k, a, b, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND k IN ('pd', 'pr', 'pt') AND (? = '' OR ver = ?) GROUP BY day, k, a, b", dayAdd(from, -7), verQ, verQ),
    q("SELECT a, b, SUM(n) AS n FROM tele_daily WHERE k = 'rt' AND day >= ? GROUP BY a, b", old),
    q("SELECT a, ver, MIN(day) AS first, MAX(day) AS last, SUM(n) AS n FROM tele_daily WHERE k = 'eg' AND day >= ? GROUP BY a, ver", old),
    q("SELECT day, k, SUM(n) AS n FROM tele_daily WHERE day >= ? AND k IN ('dev', 'sess', 'end', 'err', 'w', 'drop', 'pct') AND (? = '' OR ver = ? OR k IN ('w', 'drop', 'pct')) GROUP BY day, k", from, verQ, verQ),
  ]);
  const by = k => W.filter(r => r.k === k), T = {};
  /* daily */
  const dm = new Map(); for (const r of D) { const o = dm.get(r.day) || (dm.set(r.day, {}), dm.get(r.day)); o[r.k] = (o[r.k] || 0) + r.n; }
  T.daily = [...dm.keys()].sort().map(d => { const o = dm.get(d); return { day: d, devices: o.dev || 0, sessions: o.sess || 0, session_ends: o.end || 0, errors: o.err || 0, writes: o.w || 0, refused_batches: o.drop || 0, sample_pct: o.pct || null }; });
  T.versions = (base.vers || []).map(v => ({ ver: v.ver, first_day: v.first, last_day: v.last, sessions: v.sessions }));
  T.funnel = (base.funnel || []).map(x => ({ step: x.k, devices: x.n, first_session_devices: x.s1, rate: x.rate }));
  T.stops = (base.stops || []).map(x => ({ screen: x.s, ended: x.end, returned: x.back, stopped: x.left, share: x.share, last_dwell_s: x.last_dwell, avg_dwell_s: x.avg_dwell, stuck: x.stuck }));
  T.years = (base.years || []).map(x => ({ stage: x.y, ended: x.end, returned: x.back, stopped: x.left }));
  T.screens = (base.dwell_all || base.dwell || []).map(x => ({ screen: x.s, views: x.n, avg_dwell_s: x.avg, under_10s: x.b.a || 0, s10_60: x.b.b || 0, m1_5: x.b.c || 0, m5_30: x.b.d || 0, over_30m: x.b.e || 0 }));
  const sv = {}; for (const r of by('sv')) { const o = sv[r.a] || (sv[r.a] = { f: 0, r: 0 }); if (r.b === '2') o.r += r.n; else o.f += r.n; }
  T.screen_revisit = Object.entries(sv).map(([t, o]) => ({ tab: t, first_devices: o.f, revisit_devices: o.r, revisit_rate: r3(div(o.r, o.f)) })).sort((x, y) => y.first_devices - x.first_devices || y.revisit_devices - x.revisit_devices);
  /* features */
  const fu = {}, fn = {}; for (const r of by('fu')) { const o = fu[r.a] || (fu[r.a] = { n: 0, s: 0 }); o.n += r.n; o.s += r.s; } for (const r of by('fn')) { const o = fn[r.a] || (fn[r.a] = { f: 0, r: 0 }); if (r.b === '2') o.r += r.n; else o.f += r.n; }
  T.feature_effect = effectRows(P, from, today); Object.defineProperty(T, 'effect_base', { value: effectRows(P, from, today, true), enumerable: false }); /* part 3 insights only, not in the reply */
  const pdAll = P.filter(r => r.k === 'pd' && r.day >= from), ddays = pdAll.reduce((x, r) => x + r.n, 0);
  T.features = FEATS.map((f, i) => { const u = fu[f] || { n: 0, s: 0 }, o = fn[f] || { f: 0, r: 0 }, w = pdAll.filter(r => (parseInt(r.a, 36) >> i) & 1).reduce((x, r) => x + r.n, 0);
    return { feature: f, uses: u.n, sessions_used: u.s, uses_per_session: r1(div(u.n, u.s)), first_devices: o.f, reuse_devices: o.r, reuse_rate: r3(div(o.r, o.f)), device_days_with: w, device_days_share: r3(div(w, ddays)) }; })
    .sort((x, y) => y.sessions_used - x.sessions_used || y.uses - x.uses || y.device_days_with - x.device_days_with);
  /* profile: one dimension per row, share of device-days */
  const pm = new Map(); for (const r of pdAll) r.b.split('.').forEach((v, i) => { const k = PROF[i][0] + '\u0001' + v; pm.set(k, (pm.get(k) || 0) + r.n); });
  T.profile = PROF.flatMap(([d, vals]) => vals.map(v => ({ dimension: d, value: v, device_days: pm.get(d + '\u0001' + v) || 0 })).map(x => Object.assign(x, { share: r3(div(x.device_days, ddays)) })));
  /* retention */
  const rtRows = RT.filter(r => !verQ || String(r.b).split('|')[1] === verQ);
  T.retention = retentionRows(rtRows, today, 'week');
  T.retention_ver = retentionRows(RT, today, 'ver').slice(0, 30);
  /* paths */
  const pe = by('pe').sort((x, y) => y.n - x.n), peN = pe.reduce((x, r) => x + r.n, 0);
  T.paths_end = pe.slice(0, 50).map(r => ({ path: r.a, sessions: r.n, share: r3(div(r.n, peN)) }));
  T.trails = (base.trails_all || base.trails || []).map(x => ({ trail: x.t.join('>'), sessions: x.n }));
  const fa = {}; for (const r of by('fa')) { const o = fa[r.a] || (fa[r.a] = { n: 0, s: 0 }); o.n += r.n; o.s += r.s; }
  T.first_advance = 'abcdef'.split('').map(b => ({ bucket: b, devices: (fa[b] || {}).n || 0, avg_s: fa[b] && fa[b].n ? Math.round(fa[b].s / fa[b].n) : null }));
  T.first_path = by('fp').sort((x, y) => y.n - x.n).slice(0, 30).map(r => ({ path: r.a, devices: r.n }));
  /* errors, grouped */
  const latest = base.latest || '', ee = {}; for (const r of by('ee')) ee[r.a] = (ee[r.a] || 0) + r.n;
  const life = {}; for (const r of EG) { const o = life[r.a] || (life[r.a] = { first: r.first, last: r.last, vers: new Set() }); if (r.first < o.first) o.first = r.first; if (r.last > o.last) o.last = r.last; o.vers.add(r.ver); }
  const eg = {}; for (const r of by('eg')) { const o = eg[r.a] || (eg[r.a] = { n: 0, s: 0, scr: {} }); o.n += r.n; o.s += r.s; o.scr[r.b] = (o.scr[r.b] || 0) + r.n; }
  T.errors = Object.entries(eg).map(([g, o]) => { const L = life[g] || { first: '', last: '', vers: new Set() }, i = g.lastIndexOf(' @ '), vs = [...L.vers].filter(Boolean);
    return { group: g, message: i > 0 ? g.slice(0, i) : g, location: i > 0 ? g.slice(i + 3) : '', count: o.n, devices: o.s, ended_after: ee[g] || 0, ended_after_rate: r3(div(ee[g] || 0, o.n)),
      top_screen: Object.entries(o.scr).sort((x, y) => y[1] - x[1])[0][0], first_day: L.first, last_day: L.last, versions: vs.sort().join(' '), new_this_week: L.first >= wk ? 1 : 0, new_in_latest: latest && vs.length && vs.every(v => v === latest) ? 1 : 0 }; })
    .sort((x, y) => y.count - x.count || y.devices - x.devices).slice(0, 100);
  T.error_before = by('ep').sort((x, y) => y.n - x.n).slice(0, 150).map(r => ({ group: r.a, before: r.b, count: r.n }));
  T.mail_clicks = by('mk').sort((x, y) => y.n - x.n).slice(0, 100).map(r => ({ mail_kind: r.a, act: r.b, clicks: r.n }));
  T.boot = Object.entries(base.boot || {}).map(([k, n]) => ({ result: k, count: n }));
  const U = base.usage || {};
  T.meta = [['generated_at', new Date(now).toISOString()], ['days', days], ['from', from], ['to', today], ['ver', verQ || 'all'], ['latest_ver', latest || ''], ['sample_pct_today', U.sample],
    ['sample_set_by_admin', U.sample_set ? 1 : 0], ['write_cap_per_day', U.cap], ['keep_days', keepDays], ['device_days', ddays], ['schema_doc', 'docs/claude/PLAY-INSIGHT-SCHEMA.md']].map(([key, value]) => ({ key, value }));
  return T;
}

/* This week's three lines (always the last 7 days): most used feature, D1 return change between the two newest mature cohorts, new error groups */
export function key3(T7) {
  const f = (T7.features || []).find(x => x.sessions_used > 0) || null;
  const coh = (T7.retention || []).filter(x => x.r1 != null);
  const nw = (T7.errors || []).filter(x => x.new_this_week);
  return { feature: f && { feature: f.feature, uses: f.uses, sessions: f.sessions_used, share: f.device_days_share },
    ret: coh.length ? { week: coh[0].cohort_week, r1: coh[0].r1, r7: coh[0].r7, prev_week: coh[1] ? coh[1].cohort_week : null, prev_r1: coh[1] ? coh[1].r1 : null } : null,
    new_err: { n: nw.length, top: nw[0] ? { group: nw[0].group, count: nw[0].count, devices: nw[0].devices } : null } };
}

/* ---------- CSV and zip ---------- */
const cell = v => { if (v == null) return ''; const s = String(v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; }; /* formula-looking cells are quoted with a leading ' */
export const toCsv = (name, rows) => [EXPORT_COLS[name].join(','), ...rows.map(r => EXPORT_COLS[name].map(c => cell(r[c])).join(','))].join('\n') + '\n';
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/* Stored (no compression) zip; enough for a few hundred KB of CSV */
export function zipStore(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + data.length;
  }
  const csz = cen.reduce((x, b) => x + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
  const all = [...parts, ...cen, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((x, b) => x + b.length, 0)); let p = 0; for (const b of all) { out.set(b, p); p += b.length; } return out;
}
const README = 'Play insight export (anonymous daily totals; no device id, IP or account).\nField meanings, units and caveats: docs/claude/PLAY-INSIGHT-SCHEMA.md in the game repository.\nOne CSV per table; data.json has the same tables.\n';

/* GET admin/insight/export?days=7|30|90&ver=&format=json|csv|zip&table= (admin key checked by the router) */
export function exportReply(url, T, stamp) {
  const fmt = url.searchParams.get('format') || 'json', name = 'play-insight-' + stamp;
  const disp = f => ({ 'Content-Disposition': `attachment; filename="${f}"` });
  if (fmt === 'csv') { const t = url.searchParams.get('table'); if (!EXPORT_COLS[t]) return err(400, 'bad_format', { tables: Object.keys(EXPORT_COLS) });
    return new Response('\ufeff' + toCsv(t, T[t] || []), { status: 200, headers: Object.assign({ 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, disp(name + '-' + t + '.csv')) }); }
  const data = { ok: true, schema_doc: 'docs/claude/PLAY-INSIGHT-SCHEMA.md', columns: EXPORT_COLS, tables: Object.fromEntries(Object.keys(EXPORT_COLS).map(t => [t, T[t] || []])) };
  if (fmt === 'zip') { const z = zipStore([['README.txt', README], ['data.json', JSON.stringify(data, null, 1)], ...Object.keys(EXPORT_COLS).map(t => [t + '.csv', toCsv(t, T[t] || [])])]);
    return new Response(z, { status: 200, headers: Object.assign({ 'Content-Type': 'application/zip', 'Cache-Control': 'no-store' }, disp(name + '.zip')) }); }
  return json(200, data, disp(name + '.json'));
}
