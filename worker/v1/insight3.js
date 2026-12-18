/* Play insight, part 3 (owner 12-18 "어디서 온 유저인지부터, 인사이트를 바로"): first-visit source, device environment, UTM links,
   per-source / per-device metrics, week and version comparisons and rule-based insight lines. Same storage as parts 1-2 (tele_daily daily totals).
   Client: src/ui/runtime/72_telemetry.js (teleLand, teleEnv, teleSrc). The client reads document.referrer only for its host name
   (query and path are dropped before anything is kept) and keeps fo_tele_src {g segment, u utm key, nw new device} in localStorage.
   Segment g = 'src.dev.os.br.scr.pwa.hr.wd' of the first visit; every part comes from a fixed list (SEG), anything else is dropped.
   New kinds in tele_daily (k):
     sn new device (b seg) · vs page-load session (a visit source, b 'n|r.hour.weekday') · rd first-visit referrer host of a new device (a host, b source)
     ut new device with a first-visit UTM (a 'source|medium|campaign') · uf funnel step of UTM devices (a utm, b step) · ur cohort return of UTM devices (a utm, b 'week|T')
     fs funnel step (a step, b seg) · xs first-session end screen (a screen, b seg, s seconds of that session)
     rs cohort return (a 'week|T', b seg) · ds device-day (a 'year.keymask', b seg) · ps session play (b seg, s seconds) · es device-day with an error (b seg)
   Caps: hosts and UTM keys are limited per day (HOST_MAX, UTM_MAX distinct; the rest is stored as 'etc'). Field meanings: docs/claude/PLAY-INSIGHT-SCHEMA.md */
import { kstDay } from './http.js';
import { FEATS, RET_TH, maskOf, profOf } from './insight2.js';

const DAY = 86400e3;
export const SEG = Object.freeze([
  ['src', ['cafe', 'naver', 'google', 'daum', 'youtube', 'comm', 'sns', 'direct', 'pwa', 'etc', 'old']],
  ['dev', ['mobile', 'tablet', 'pc', 'x']],
  ['os', ['android', 'ios', 'windows', 'mac', 'linux', 'chromeos', 'etc']],
  ['br', ['chrome', 'safari', 'samsung', 'edge', 'whale', 'firefox', 'naver', 'kakao', 'inapp', 'etc']],
  ['scr', ['lt400', '400_767', '768_1099', '1100_1439', '1440p', 'x']],
  ['pwa', ['0', '1']],
  ['hr', ['0_5', '6_11', '12_17', '18_23']],
  ['wd', ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']],
]);
const SEG_D = SEG.map(x => x[0]), HRS = SEG[6][1], WDS = SEG[7][1];
export const VIS = Object.freeze(SEG[0][1].filter(x => x !== 'old'));
export const SEG_LABEL = Object.freeze({
  dims: { src: '첫 유입', dev: '기기 종류', os: '운영체제', br: '브라우저', scr: '화면 폭', pwa: '실행 방식', hr: '첫 접속 시간', wd: '첫 접속 요일' },
  src: { cafe: '네이버 카페', naver: '네이버 검색', google: '구글', daum: '다음·카카오', youtube: '유튜브', comm: '커뮤니티(디시 등)', sns: 'SNS', direct: '직접 입력·북마크', pwa: '홈 화면 앱', etc: '기타', old: '이전부터 하던 기기' },
  dev: { mobile: '모바일', tablet: '태블릿', pc: 'PC', x: '모름' },
  os: { android: '안드로이드', ios: 'iOS', windows: '윈도우', mac: '맥', linux: '리눅스', chromeos: '크롬OS', etc: '기타 OS' },
  br: { chrome: '크롬', safari: '사파리', samsung: '삼성 인터넷', edge: '엣지', whale: '웨일', firefox: '파이어폭스', naver: '네이버 앱', kakao: '카카오톡', inapp: '기타 앱 안 브라우저', etc: '기타 브라우저' },
  scr: { lt400: '폭 400 미만', '400_767': '폭 400~767', '768_1099': '폭 768~1099', '1100_1439': '폭 1100~1439', '1440p': '폭 1440 이상', x: '폭 모름' },
  pwa: { 0: '브라우저', 1: '홈 화면 앱' },
  hr: { '0_5': '0~6시', '6_11': '6~12시', '12_17': '12~18시', '18_23': '18~24시' },
  wd: { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' },
});
/* Key features for the per-segment usage rate (bit i of the key mask = KEY_FEATS[i]; positions in FEATS never move) */
export const KEY_FEATS = Object.freeze(['trade_offer', 'fa_talk', 'draft', 'gameplan', 'train', 'deleg', 'scout', 'hub_get']);
const KEY_BITS = KEY_FEATS.map(f => FEATS.indexOf(f));
const keyMask = m => { const v = parseInt(m, 36) || 0; let k = 0; KEY_BITS.forEach((b, i) => { if ((v >> b) & 1) k |= 1 << i; }); return k.toString(36); };
/* UTM: only these source / medium values are kept (client copy TL_USRC / TL_UMED in 72_telemetry.js); anything else is 'etc', missing is '-' */
export const UTM_SRC = Object.freeze(['naver_cafe', 'cafe', 'naver', 'blog', 'google', 'daum', 'kakao', 'youtube', 'dc', 'fmkorea', 'ruliweb', 'arca', 'inven', 'theqoo', 'clien', 'community', 'x', 'twitter', 'instagram', 'facebook', 'threads', 'discord', 'tiktok', 'band', 'sns', 'email', 'etc']);
export const UTM_MED = Object.freeze(['notice', 'post', 'comment', 'video', 'description', 'shorts', 'banner', 'profile', 'chat', 'share', 'social', 'referral', 'email', 'cpc', 'etc']);
export const UTM_STEPS = Object.freeze(['title', 'team_pick', 'gm_created', 'adv1', 'season_open']);
export const UTM_MAX = 40, HOST_MAX = 60;
const CAMP = /^[a-z0-9][a-z0-9_-]{0,23}$/, HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/, WEEK = /^20\d\d-\d\d-\d\d$/, TOK = /^[A-Za-z0-9_.:-]{1,40}$/;
export const segOf = v => { const p = String(v == null ? '' : v).split('.'); return p.length === SEG.length && p.every((x, i) => SEG[i][1].includes(x)) ? p.join('.') : ''; };
export const utmOf = v => { const s = String(v == null ? '' : v); if (s.length > 80) return ''; const p = s.split('|'); if (p.length !== 3) return '';
  const a = p[0] === '-' || UTM_SRC.includes(p[0]) ? p[0] : 'etc', b = p[1] === '-' || UTM_MED.includes(p[1]) ? p[1] : 'etc', c = p[2] === '-' || CAMP.test(p[2]) ? p[2] : 'etc';
  return a === '-' && b === '-' && c === '-' ? '' : a + '|' + b + '|' + c; };
export const hostOf = v => { const s = String(v == null ? '' : v).toLowerCase(); return s.length <= 60 && HOST.test(s) ? s : ''; };
const tok = v => { const s = String(v == null ? '' : v); return TOK.test(s) ? s : ''; };
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
const r3 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000;
const r1 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10;
const div = (a, b) => b > 0 ? a / b : null;
const dayAdd = (d, k) => kstDay(Date.parse(d + 'T00:00:00Z') - 9 * 3600e3 + k * DAY);
const yrNum = y => y === '11p' ? 11 : +y || 0;

/* Part-3 rows of one event. add(k, a, b, n, s). steps = funnel step ids (worker/v1/insight.js TELE_STEPS) */
export function fold3(e, add, steps) {
  const n = e.n, g = segOf(e.g);
  if (n === 'sg') {
    const s = VIS.includes(e.s) ? e.s : 'etc', [h, w] = String(e.b == null ? '' : e.b).split('.');
    add('vs', s, (e.r ? 'r' : 'n') + '.' + (HRS.includes(h) ? h : 'x') + '.' + (WDS.includes(w) ? w : 'x'), 1, 0);
    if (!e.r && g) { add('sn', '', g, 1, 0); const u = utmOf(e.u); if (u) add('ut', u, '', 1, 0); const ho = hostOf(e.h); if (ho) add('rd', ho, g.split('.')[0], 1, 0); }
  } else if (n === 'f') { const k = String(e.k || ''); if (!steps.includes(k)) return; if (g) add('fs', k, g, 1, 0); const u = utmOf(e.u); if (u && UTM_STEPS.includes(k)) add('uf', u, k, 1, 0); }
  else if (n === 'x1') { const s = tok(e.s), w = int(e.w, 0, 14400); if (g && s) add('xs', s, g, 1, w || 0); }
  else if (n === 'rt') { const w = String(e.w || ''); if (!WEEK.test(w)) return; const u = utmOf(e.u);
    for (const t of (Array.isArray(e.th) ? e.th : []).slice(0, RET_TH.length)) if (RET_TH.includes(t)) { if (g) add('rs', w + '|' + t, g, 1, 0); if (u) add('ur', u, w + '|' + t, 1, 0); } }
  else if (n === 'pd') { const m = maskOf(e.a), p = profOf(e.b); if (g && m && p) add('ds', p.split('.')[0] + '.' + keyMask(m), g, 1, 0); }
  else if (n === 'pt') { const w = int(e.w, 0, 14400); if (g && w != null) add('ps', '', g, 1, w); }
  else if (n === 'es') { if (g) add('es', '', g, 1, 0); }
}
export const KINDS3 = Object.freeze(['sn', 'vs', 'rd', 'ut', 'uf', 'ur', 'fs', 'xs', 'rs', 'ds', 'ps', 'es']);

/* Combination cap: at most UTM_MAX utm keys and HOST_MAX hosts a day; later new ones are stored as 'etc'. Rows are changed in place. */
export async function capDims(db, day, rows) {
  const hit = rows.filter(r => r[0] === 'ut' || r[0] === 'uf' || r[0] === 'ur' || r[0] === 'rd'); if (!hit.length) return;
  const R = (await db.prepare("SELECT DISTINCT k, a FROM tele_daily WHERE day = ? AND k IN ('ut', 'uf', 'ur', 'rd')").bind(day).all()).results || [];
  const U = new Set(R.filter(r => r.k !== 'rd').map(r => r.a)), H = new Set(R.filter(r => r.k === 'rd').map(r => r.a));
  for (const r of hit) { const host = r[0] === 'rd', S = host ? H : U;
    if (!S.has(r[1])) { if (S.size >= (host ? HOST_MAX : UTM_MAX)) r[1] = host ? 'etc' : 'etc|etc|etc'; else S.add(r[1]); } }
}

/* ---------- admin tables ---------- */
/* Cohort return per key with maturity (same rule as part-2 retention): week W counts for T when today >= W + 6 + T */
function retOf(weeks, today) {
  const o = { devices: 0 };
  for (const c of Object.values(weeks)) o.devices += c[0] || 0;
  for (const T of RET_TH.slice(1)) { let base = 0, hit = 0; for (const [w, c] of Object.entries(weeks)) if (today >= dayAdd(w, 6 + T)) { base += c[0] || 0; hit += c[T] || 0; }
    o['r' + T] = base ? r3(hit / base) : null; o['b' + T] = base; o['h' + T] = hit; }
  return o;
}
const addWeek = (o, wt, n) => { const [w, t] = String(wt).split('|'); if (!WEEK.test(w)) return; const x = o[w] || (o[w] = {}); x[t] = (x[t] || 0) + n; };

/* Source / device tables for a window. Retention uses every cohort of the last keepDays (maturity rule), like part-2 retention. */
export async function teleSeg(db, now, days, verQ, keepDays, steps) {
  const today = kstDay(now), from = kstDay(now - (days - 1) * DAY), old = kstDay(now - (keepDays - 1) * DAY);
  const q = (s, ...a) => db.prepare(s).bind(...a).all().then(r => r.results || []);
  const [W, R] = await Promise.all([
    q("SELECT k, a, b, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND k IN ('sn', 'vs', 'rd', 'ut', 'uf', 'fs', 'xs', 'ds', 'ps', 'es') AND (? = '' OR ver = ?) GROUP BY k, a, b", from, verQ, verQ),
    q("SELECT k, a, b, SUM(n) AS n FROM tele_daily WHERE day >= ? AND k IN ('rs', 'ur') GROUP BY k, a, b", old),
  ]);
  const A = new Map(), cell = (d, v) => { const key = d + '\u0001' + v; let o = A.get(key); if (!o) A.set(key, o = { d, v, nw: 0, f: {}, xs: {}, xn: 0, xsec: 0, dd: 0, yr: 0, km: KEY_FEATS.map(() => 0), pn: 0, ps: 0, es: 0, rt: {} }); return o; };
  const each = (seg, fn) => { if (segOf(seg)) seg.split('.').forEach((v, i) => fn(cell(SEG_D[i], v))); };
  for (const r of W) {
    if (r.k === 'sn') each(r.b, o => { o.nw += r.n; });
    else if (r.k === 'fs') each(r.b, o => { o.f[r.a] = (o.f[r.a] || 0) + r.n; });
    else if (r.k === 'xs') each(r.b, o => { o.xs[r.a] = (o.xs[r.a] || 0) + r.n; o.xn += r.n; o.xsec += r.s; });
    else if (r.k === 'ds') { const [y, km] = String(r.a).split('.'), kv = parseInt(km, 36) || 0; each(r.b, o => { o.dd += r.n; o.yr += yrNum(y) * r.n; KEY_FEATS.forEach((f, i) => { if ((kv >> i) & 1) o.km[i] += r.n; }); }); }
    else if (r.k === 'ps') each(r.b, o => { o.pn += r.n; o.ps += r.s; });
    else if (r.k === 'es') each(r.b, o => { o.es += r.n; });
  }
  for (const r of R) if (r.k === 'rs') { const wt = r.a; each(r.b, o => addWeek(o.rt, wt, r.n)); }
  const cells = SEG.flatMap(([d, vals]) => vals.map(v => A.get(d + '\u0001' + v)).filter(Boolean)).map(o => Object.assign(o, { R: retOf(o.rt, today), base: o.f.title || o.nw }));
  const S = {};
  S.segments = cells.map(o => { const top = Object.entries(o.xs).sort((x, y) => y[1] - x[1])[0];
    return { dimension: o.d, value: o.v, new_devices: o.nw, funnel_title: o.f.title || 0, funnel_gm_created: o.f.gm_created || 0, funnel_adv1: o.f.adv1 || 0, funnel_season_open: o.f.season_open || 0,
      adv1_rate: r3(div(o.f.adv1 || 0, o.base)), season_open_rate: r3(div(o.f.season_open || 0, o.base)), first_end_screen: top ? top[0] : '', first_end_share: top ? r3(top[1] / o.xn) : null, first_session_s: o.xn ? Math.round(o.xsec / o.xn) : null,
      r1: o.R.r1, r7: o.R.r7, r30: o.R.r30, r1_base: o.R.b1, r7_base: o.R.b7, r30_base: o.R.b30, device_days: o.dd, sessions: o.pn, play_s_per_day: o.dd ? Math.round(o.ps / o.dd) : null, year_avg: r1(div(o.yr, o.dd)), error_day_rate: r3(div(o.es, o.dd)) }; });
  S.segment_funnel = cells.flatMap(o => steps.filter(k => o.f[k]).map(k => ({ dimension: o.d, value: o.v, step: k, devices: o.f[k], rate: r3(div(o.f[k], o.base)) })));
  S.segment_first_end = cells.flatMap(o => Object.entries(o.xs).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([s, n]) => ({ dimension: o.d, value: o.v, screen: s, devices: n, share: r3(n / o.xn) })));
  S.segment_retention = cells.filter(o => o.R.devices > 0).map(o => ({ dimension: o.d, value: o.v, devices: o.R.devices, r1: o.R.r1, r3: o.R.r3, r7: o.R.r7, r14: o.R.r14, r30: o.R.r30, b1: o.R.b1, b3: o.R.b3, b7: o.R.b7, b14: o.R.b14, b30: o.R.b30 }));
  S.segment_features = cells.filter(o => o.dd > 0).flatMap(o => KEY_FEATS.map((f, i) => ({ dimension: o.d, value: o.v, feature: f, device_days_with: o.km[i], share: r3(o.km[i] / o.dd) })));
  /* visits: every page load by the source of that visit (first and later visits counted apart) */
  const vs = {}, vt = {};
  for (const r of W.filter(r => r.k === 'vs')) { const [nr, h, w] = String(r.b).split('.'), o = vs[r.a] || (vs[r.a] = { n: 0, r: 0 }); if (nr === 'r') o.r += r.n; else o.n += r.n; const k = h + '.' + w; vt[k] = (vt[k] || 0) + r.n; }
  S.visits = VIS.filter(v => vs[v]).map(v => ({ source: v, sessions_new: vs[v].n, sessions_return: vs[v].r, return_share: r3(div(vs[v].r, vs[v].n + vs[v].r)) }));
  S.visit_time = HRS.concat('x').flatMap(h => WDS.concat('x').filter(w => vt[h + '.' + w]).map(w => ({ hour: h, weekday: w, sessions: vt[h + '.' + w] })));
  const rd = W.filter(r => r.k === 'rd'), rdm = {}; for (const r of rd) { const k = r.a + '\u0001' + r.b; rdm[k] = (rdm[k] || 0) + r.n; }
  S.ref_domains = Object.entries(rdm).map(([k, n]) => { const [d, s] = k.split('\u0001'); return { domain: d, source: s, new_devices: n }; }).sort((x, y) => y.new_devices - x.new_devices || x.domain.localeCompare(y.domain)).slice(0, 50);
  /* UTM: top 30 keys by new devices, the rest in one 'etc' row */
  const U = new Map(), uc = k => U.get(k) || (U.set(k, { nw: 0, f: {}, rt: {} }), U.get(k));
  for (const r of W) { if (r.k === 'ut') uc(r.a).nw += r.n; else if (r.k === 'uf') { const o = uc(r.a); o.f[r.b] = (o.f[r.b] || 0) + r.n; } }
  for (const r of R) if (r.k === 'ur') addWeek(uc(r.a).rt, r.b, r.n);
  const ETC = 'etc|etc|etc'; let UL = [...U.entries()].filter(([k]) => k !== ETC).sort((x, y) => y[1].nw - x[1].nw || x[0].localeCompare(y[0]));
  if (UL.length > 30 || U.has(ETC)) { const rest = { nw: 0, f: {}, rt: {} }; for (const [, o] of UL.slice(30).concat(U.has(ETC) ? [[ETC, U.get(ETC)]] : [])) { rest.nw += o.nw; for (const [k, n] of Object.entries(o.f)) rest.f[k] = (rest.f[k] || 0) + n; for (const [w, c] of Object.entries(o.rt)) for (const [t, n] of Object.entries(c)) addWeek(rest.rt, w + '|' + t, n); } UL = UL.slice(0, 30).concat([[ETC, rest]]); }
  S.utm = UL.map(([k, o]) => { const [s, m, c] = k.split('|'), R2 = retOf(o.rt, today); return { utm_source: s, utm_medium: m, utm_campaign: c, new_devices: o.nw, reach_gm_created: o.f.gm_created || 0, reach_adv1: o.f.adv1 || 0, reach_season_open: o.f.season_open || 0, r1: R2.r1, r7: R2.r7, r1_base: R2.b1, r7_base: R2.b7 }; });
  /* raw counts behind the rates, for the insight tests (not in the reply) */
  Object.defineProperty(S, 'cells', { value: cells, enumerable: false });
  return S;
}

/* Week and version comparisons. This week = the 7 full days before today, last week = the 7 days before that (today is still filling up).
   Counts are divided by the day's sample rate (x 100 / pct). Error spikes compare the last 7 days with today against the 7 before. */
export async function teleChange(db, now, verQ, keepDays, base) {
  const today = kstDay(now), w0 = kstDay(now - 7 * DAY), w1 = kstDay(now - 14 * DAY), e0 = kstDay(now - 6 * DAY), e1 = kstDay(now - 13 * DAY), old = kstDay(now - (keepDays - 1) * DAY);
  const q = (s, ...a) => db.prepare(s).bind(...a).all().then(r => r.results || []);
  const [D, EG, VR, EV] = await Promise.all([
    q("SELECT day, k, a, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND day < ? AND (k IN ('dev', 'sess', 'ds', 'es', 'ps', 'pct') OR (k = 'f' AND a IN ('title', 'adv1'))) AND (? = '' OR ver = ? OR k = 'pct') GROUP BY day, k, a", w1, today, verQ, verQ),
    q("SELECT a, SUM(CASE WHEN day >= ? THEN n ELSE 0 END) AS nw, SUM(CASE WHEN day < ? THEN n ELSE 0 END) AS nl, SUM(CASE WHEN day >= ? THEN s ELSE 0 END) AS dw FROM tele_daily WHERE k = 'eg' AND day >= ? AND (? = '' OR ver = ?) GROUP BY a", e0, e0, e0, e1, verQ, verQ),
    q("SELECT ver, k, a, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND ver != '' AND (k IN ('sess', 'err') OR (k = 'f' AND a IN ('title', 'adv1'))) GROUP BY ver, k, a", old),
    q("SELECT a, ver, MIN(day) AS first, SUM(s) AS s FROM tele_daily WHERE k = 'eg' AND day >= ? AND ver != '' GROUP BY a, ver", old),
  ]);
  const pct = {}; for (const r of D) if (r.k === 'pct') pct[r.day] = r.n || 100;
  const wk = { t: { raw: {}, adj: {} }, l: { raw: {}, adj: {} } };
  for (const r of D) { if (r.k === 'pct') continue; const W = r.day >= w0 ? wk.t : wk.l, key = r.k === 'f' ? 'f_' + r.a : r.k, f = 100 / (pct[r.day] || 100);
    W.raw[key] = (W.raw[key] || 0) + r.n; W.adj[key] = (W.adj[key] || 0) + r.n * f; if (r.k === 'ps') W.raw.ps_s = (W.raw.ps_s || 0) + r.s; }
  const g = (W, k) => W.raw[k] || 0, ga = (W, k) => Math.round(W.adj[k] || 0), T = wk.t, L = wk.l;
  const C = {};
  const cnt = (metric, k) => { const a = g(T, k), b = g(L, k); return { metric, this_week: ga(T, k), last_week: ga(L, k), change: b ? r3(ga(T, k) / Math.max(1, ga(L, k)) - 1) : null, z: r3(zPois(a, b)), significant: a >= MIN_N && b >= MIN_N && Math.abs(zPois(a, b)) >= Z_SIG && Math.abs(ga(T, k) / Math.max(1, ga(L, k)) - 1) >= 0.2 ? 1 : 0, _a: a, _b: b }; };
  const rate = (metric, x, n) => { const a = div(g(T, x), g(T, n)), b = div(g(L, x), g(L, n)), z = z2(g(T, x), g(T, n), g(L, x), g(L, n));
    return { metric, this_week: r3(a), last_week: r3(b), change: a != null && b != null ? r3(a - b) : null, z: r3(z), significant: big(g(T, x), g(T, n), g(L, x), g(L, n)) && Math.abs(z) >= Z_SIG && Math.abs(a - b) >= MIN_DIFF ? 1 : 0, _a: g(T, n), _b: g(L, n) }; };
  const play = { metric: 'play_s_per_day', this_week: g(T, 'ds') ? Math.round(g(T, 'ps_s') / g(T, 'ds')) : null, last_week: g(L, 'ds') ? Math.round(g(L, 'ps_s') / g(L, 'ds')) : null, change: null, z: null, significant: 0 };
  if (play.this_week != null && play.last_week) play.change = r3(play.this_week / play.last_week - 1);
  const WC = [cnt('device_days', 'dev'), cnt('sessions', 'sess'), cnt('new_devices', 'f_title'), rate('adv1_rate', 'f_adv1', 'f_title'), rate('error_day_rate', 'es', 'ds'), play];
  C.week_compare = WC.map(({ _a, _b, ...x }) => x); Object.defineProperty(C, 'wk', { value: WC, enumerable: false });
  /* error groups: last 7 days vs the 7 before */
  C.error_week = EG.filter(r => r.nw > 0 || r.nl > 0).map(r => ({ group: r.a, this_week: r.nw, last_week: r.nl, devices: r.dw, spike: r.nw >= 10 && r.nw >= 3 * (r.nl + 1) && zPois(r.nw, r.nl) >= 3 ? 1 : 0 }))
    .sort((x, y) => y.spike - x.spike || y.this_week - x.this_week).slice(0, 50);
  /* versions (newest first): errors per 100 sessions, first-advance rate of new devices, error groups first seen in that version */
  const firstVer = {}, devOf = {};
  for (const r of EV) { const o = firstVer[r.a]; if (!o || r.first < o.first || (r.first === o.first && r.ver < o.ver)) firstVer[r.a] = { ver: r.ver, first: r.first }; devOf[r.a] = (devOf[r.a] || 0) + (r.s || 0); }
  const nv = {}; for (const [a, o] of Object.entries(firstVer)) { const x = nv[o.ver] || (nv[o.ver] = { n: 0, d: 0 }); x.n++; x.d += devOf[a]; }
  const vm = {}; for (const r of VR) { const o = vm[r.ver] || (vm[r.ver] = {}), k = r.k === 'f' ? 'f_' + r.a : r.k; o[k] = (o[k] || 0) + r.n; }
  C.ver_compare = (base.vers || []).slice(0, 12).map(v => { const o = vm[v.ver] || {}, s = o.sess || 0, e = o.err || 0, t = o.f_title || 0, a = o.f_adv1 || 0, x = nv[v.ver] || { n: 0, d: 0 };
    return { ver: v.ver, first_day: v.first, sessions: s, errors: e, errors_per_100: s ? r1(e / s * 100) : null, new_devices: t, adv1: a, adv1_rate: r3(div(a, t)), new_error_groups: x.n, new_error_devices: x.d }; });
  return C;
}

/* ---------- insight lines ---------- */
/* Rules: two groups are compared only when both have at least MIN_N in the denominator and the pooled counts are >= 5 each way
   (normal approximation); a line is shown when |z| >= Z_SIG (two-sided p < 0.01, strict because many pairs are looked at),
   the gap is at least MIN_DIFF (5 %p) and the ratio at least MIN_RATIO. Per dimension and metric only the best vs the worst value
   with enough sample is tested. Big gaps (>= 15 %p, x1.5) with a smaller sample (n >= 5) are listed with small = 1 ('표본 적음'). */
export const MIN_N = 30, Z_SIG = 2.58, MIN_DIFF = 0.05, MIN_RATIO = 1.25, SMALL_N = 5, SMALL_DIFF = 0.15, SMALL_RATIO = 1.5;
export function z2(x1, n1, x2, n2) { if (!(n1 > 0 && n2 > 0)) return 0; const p = (x1 + x2) / (n1 + n2), se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2)); return se > 0 ? (x1 / n1 - x2 / n2) / se : 0; }
export function zPois(a, b) { return a + b > 0 ? (a - b) / Math.sqrt(a + b) : 0; }
const big = (x1, n1, x2, n2) => { const N = n1 + n2, p = N ? (x1 + x2) / N : 0; return n1 >= MIN_N && n2 >= MIN_N && p * N >= 5 && (1 - p) * N >= 5; };
/* verdict for a pair: 'sig' (shown), 'small' (big gap, small sample), '' (no line) */
export function judge(x1, n1, x2, n2) {
  const a = div(x1, n1), b = div(x2, n2); if (a == null || b == null) return { v: '', z: 0 };
  const z = z2(x1, n1, x2, n2), d = Math.abs(a - b), hi = Math.max(a, b), lo = Math.min(a, b), ratio = lo > 0 ? hi / lo : Infinity;
  if (big(x1, n1, x2, n2)) return { v: Math.abs(z) >= Z_SIG && d >= MIN_DIFF && ratio >= MIN_RATIO ? 'sig' : '', z };
  if (Math.min(n1, n2) >= SMALL_N && d >= SMALL_DIFF && ratio >= SMALL_RATIO) return { v: 'small', z };
  return { v: '', z };
}
const pc = x => x == null ? '-' : Math.round(x * 1000) / 10 + '%';
const nf = n => Math.round(+n || 0).toLocaleString('en-US');
const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : b); };
const segName = (d, v) => { const L = (SEG_LABEL[d] || {})[v] || v; return d === 'src' ? L + ' 유입' : d === 'hr' ? '첫 접속 ' + L : d === 'wd' ? '첫 접속 ' + L + '요일' : d === 'scr' ? '화면 ' + L : L; };
const MET = { r1: ['1일 복귀율', 'h1', 'b1', 'ret'], r7: ['7일 복귀율', 'h7', 'b7', 'ret'], r30: ['30일 복귀율', 'h30', 'b30', 'ret'], adv1: ['첫 진행 도달률', 'adv1', 'base', 'fun'], season_open: ['첫 개막 도달률', 'season_open', 'base', 'fun'], err: ['오류 겪은 날 비율', 'es', 'dd', 'err'] };
const metX = (o, m) => { const M = MET[m]; return M[3] === 'ret' ? [o.R[M[1]], o.R[M[2]]] : M[3] === 'fun' ? [o.f[M[1]] || 0, o.base] : [o.es, o.dd]; };

/* S7 = teleSeg over the last 7 days, C = teleChange, T7 = part-2 tables over the last 7 days. Text tokens [[scr:id]] / [[feat:id]] are shown with screen / feature names. */
export function insights3(S7, C, T7, base) {
  const out = [], cells = S7.cells || [], push = x => out.push(Object.assign({ a: null, b: null, n_a: null, n_b: null, z: null, small: 0 }, x));
  /* 1) source / device differences */
  for (const [d] of SEG) for (const m of Object.keys(MET)) {
    const L = cells.filter(o => o.d === d && !['old', 'x'].includes(o.v)).map(o => { const [x, n] = metX(o, m); return { o, x, n, p: div(x, n) }; }).filter(r => r.n > 0);
    if (L.length < 2) continue;
    const ok = L.filter(r => r.n >= MIN_N), pick = ok.length >= 2 ? ok : L.filter(r => r.n >= SMALL_N);
    if (pick.length < 2) continue;
    const hi = pick.reduce((x, y) => y.p > x.p ? y : x), lo = pick.reduce((x, y) => y.p < x.p ? y : x); if (hi === lo) continue;
    const J = judge(hi.x, hi.n, lo.x, lo.n); if (!J.v) continue;
    push({ level: m === 'err' ? 'down' : 'info', kind: 'seg', text: `${segName(d, hi.o.v)}의 ${MET[m][0]} ${pc(hi.p)}, ${segName(d, lo.o.v)} ${pc(lo.p)} (표본 ${nf(hi.n)}/${nf(lo.n)})`,
      a: r3(hi.p), b: r3(lo.p), n_a: hi.n, n_b: lo.n, z: r3(J.z), small: J.v === 'small' ? 1 : 0, go: d === 'src' ? 'src' : 'env:' + d, dup: m + '|' + hi.x + '/' + hi.n + '|' + lo.x + '/' + lo.n });
  }
  /* 2) where first sessions end: mobile vs PC (and other device kinds) per screen */
  const dev = cells.filter(o => o.d === 'dev' && o.xn > 0), mob = dev.find(o => o.v === 'mobile'), pcx = dev.find(o => o.v === 'pc');
  if (mob && pcx) { let best = null;
    for (const s of new Set([...Object.keys(mob.xs), ...Object.keys(pcx.xs)])) { const a = mob.xs[s] || 0, b = pcx.xs[s] || 0; if (a + b < 10) continue;
      const J = judge(a, mob.xn, b, pcx.xn); if (!J.v) continue; const pa = a / mob.xn, pb = b / pcx.xn, hiM = pa >= pb, ratio = hiM ? (pb ? pa / pb : Infinity) : (pa ? pb / pa : Infinity);
      if (!(ratio >= 1.5)) continue; const sc = J.v === 'sig' ? Math.abs(J.z) + 100 : Math.abs(J.z); if (!best || sc > best.sc) best = { s, a, b, pa, pb, hiM, ratio, J, sc }; }
    if (best) { const [x, y] = best.hiM ? ['모바일', 'PC'] : ['PC', '모바일'], r = Number.isFinite(best.ratio) ? Math.round(best.ratio * 10) / 10 + '배' : '훨씬';
      push({ level: 'down', kind: 'stop', text: `${jo(x, '은', '는')} [[scr:${best.s}]]에서 ${y}보다 ${r} 더 많이 멈춥니다 (첫 세션 끝 ${pc(best.pa)}/${pc(best.pb)}, 표본 ${nf(mob.xn)}/${nf(pcx.xn)})`,
        a: r3(best.pa), b: r3(best.pb), n_a: mob.xn, n_b: pcx.xn, z: r3(best.J.z), small: best.J.v === 'small' ? 1 : 0, go: 'env:dev' }); } }
  /* 3) feature use vs next-day return (correlation, part-2 feature effect) */
  for (const e of (T7.effect_base || [])) { const J = judge(e.back_used, e.n_used, e.back_not, e.n_not); if (J.v !== 'sig') continue;
    const a = e.back_used / e.n_used, b = e.back_not / e.n_not;
    push({ level: a > b ? 'up' : 'down', kind: 'feat', text: `[[feat:${e.feature}]] 써 본 기기·일의 다음 날 복귀율 ${pc(a)}, 안 써 본 쪽 ${pc(b)} (표본 ${nf(e.n_used)}/${nf(e.n_not)}, 상관관계)`, a: r3(a), b: r3(b), n_a: e.n_used, n_b: e.n_not, z: r3(J.z), go: 'eff' }); }
  /* 4) this week vs last week */
  const WL = { device_days: '활동 기기·일', sessions: '세션', new_devices: '새 기기', adv1_rate: '새 기기의 첫 진행 도달률', error_day_rate: '오류 겪은 날 비율' };
  for (const w of (C.wk || [])) { if (!WL[w.metric]) continue; const isRate = /_rate$/.test(w.metric);
    if (!w.significant) continue;
    const up = isRate ? w.this_week > w.last_week : w.this_week > w.last_week, ch = isRate ? `${pc(w.last_week)} → ${pc(w.this_week)}` : `${nf(w.last_week)} → ${nf(w.this_week)}, ${w.change > 0 ? '+' : ''}${Math.round(w.change * 100)}%`;
    push({ level: (w.metric === 'error_day_rate') === up ? 'down' : 'up', kind: 'week', text: `지난주 대비 ${WL[w.metric]} ${ch}${isRate ? ` (표본 ${nf(w._b)}/${nf(w._a)})` : ''}`, a: w.this_week, b: w.last_week, n_a: w._a, n_b: w._b, z: w.z, go: 'chg' }); }
  /* 5) latest deploy vs the one before */
  const V = C.ver_compare || [], v0 = V[0], v1 = V[1];
  if (v0 && v0.new_error_groups > 0) push({ level: 'alert', kind: 'ver', text: `배포 ${v0.ver} 이후 새 오류 ${v0.new_error_groups}종, 영향 기기 ${nf(v0.new_error_devices)}대`, a: v0.new_error_groups, b: null, n_a: v0.new_error_devices, z: null, small: v0.new_error_devices < SMALL_N ? 1 : 0, go: 'err' });
  if (v0 && v1 && v0.sessions >= 100 && v1.sessions >= 100) { const ra = v0.errors / v0.sessions, rb = v1.errors / v1.sessions, se = Math.sqrt(v0.errors / v0.sessions ** 2 + v1.errors / v1.sessions ** 2), z = se ? (ra - rb) / se : 0;
    if (Math.abs(z) >= Z_SIG && Math.max(ra, rb) >= MIN_RATIO * Math.min(ra, rb) && Math.abs(v0.errors - v1.errors) >= 5)
      push({ level: ra > rb ? 'alert' : 'up', kind: 'ver', text: `배포 ${v0.ver} 뒤 세션 100개당 오류 ${r1(ra * 100)}건, 이전 ${v1.ver} ${r1(rb * 100)}건 (세션 ${nf(v0.sessions)}/${nf(v1.sessions)})`, a: r3(ra), b: r3(rb), n_a: v0.sessions, n_b: v1.sessions, z: r3(z), go: 'chg' }); }
  if (v0 && v1) { const J = judge(v0.adv1, v0.new_devices, v1.adv1, v1.new_devices); if (J.v === 'sig')
    push({ level: v0.adv1_rate > v1.adv1_rate ? 'up' : 'down', kind: 'ver', text: `배포 ${v0.ver} 뒤 새 기기의 첫 진행 도달률 ${pc(v0.adv1_rate)}, 이전 ${v1.ver} ${pc(v1.adv1_rate)} (표본 ${nf(v0.new_devices)}/${nf(v1.new_devices)})`, a: v0.adv1_rate, b: v1.adv1_rate, n_a: v0.new_devices, n_b: v1.new_devices, z: r3(J.z), go: 'chg' }); }
  /* 6) error spikes */
  for (const e of (C.error_week || []).filter(x => x.spike).slice(0, 3)) { const i = e.group.lastIndexOf(' @ '), msg = (i > 0 ? e.group.slice(0, i) : e.group).slice(0, 60);
    push({ level: 'alert', kind: 'spike', text: `오류 급증: ${msg} 이번 주 ${nf(e.this_week)}번, 지난주 ${nf(e.last_week)}번 (기기 ${nf(e.devices)})`, a: e.this_week, b: e.last_week, n_a: e.devices, z: r3(zPois(e.this_week, e.last_week)), go: 'err' }); }
  /* the same numbers seen through another dimension (e.g. all cafe visitors are on Android) are said once, by the first dimension in SEG order */
  const seen = new Set(), uniq = out.filter(x => { if (!x.dup) return true; if (seen.has(x.dup)) return false; seen.add(x.dup); return true; });
  /* order: alerts, then shown lines by |z|, then small-sample lines (at most 3) */
  const rankOf = x => (x.small ? 2 : x.level === 'alert' ? 0 : 1);
  const L = uniq.sort((x, y) => rankOf(x) - rankOf(y) || Math.abs(y.z || 0) - Math.abs(x.z || 0));
  const shown = L.filter(x => !x.small).slice(0, 10).concat(L.filter(x => x.small).slice(0, 3));
  return shown.map((x, i) => ({ rank: i + 1, level: x.level, kind: x.kind, text: x.text, a: x.a, b: x.b, n_a: x.n_a, n_b: x.n_b, z: x.z, small: x.small, go: x.go }));
}
/* tokens to plain ids for the export and the AI summary */
export const untoken = t => String(t == null ? '' : t).replace(/\[\[(?:scr|feat):([^\]]+)\]\]/g, '$1');

/* ---------- headline numbers for the stats dashboard (reply only, not an export table) ----------
   Windows end today (KST): today vs yesterday, last 7 days vs the 7 before, last 30 vs the 30 before. Counts are divided by the day's
   sample rate. active = device-days / days (daily average), new = first-screen devices, play = session play seconds per device-day,
   err = device-days with an error. Return: cohort weeks mature for the threshold (today/7d: newest mature week vs the week before;
   30d: mature weeks started in the last 36 days vs the 36 before). */
export async function teleKpi(db, now, verQ, keepDays) {
  const today = kstDay(now), from = dayAdd(today, -59), old = kstDay(now - (keepDays - 1) * DAY);
  const q = (s, ...a) => db.prepare(s).bind(...a).all().then(r => r.results || []);
  const [D, RT] = await Promise.all([
    q("SELECT day, k, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE day >= ? AND (k IN ('dev', 'sess', 'ds', 'es', 'ps', 'pct') OR (k = 'f' AND a = 'title')) AND (? = '' OR ver = ? OR k = 'pct') GROUP BY day, k", from, verQ, verQ),
    q("SELECT a, b, SUM(n) AS n FROM tele_daily WHERE k = 'rt' AND day >= ? GROUP BY a, b", old),
  ]);
  const pct = {}; for (const r of D) if (r.k === 'pct') pct[r.day] = r.n || 100;
  const by = {}; for (const r of D) { if (r.k === 'pct') continue; const o = by[r.day] || (by[r.day] = {}), f = 100 / (pct[r.day] || 100), k = r.k === 'f' ? 'new' : r.k;
    o[k] = (o[k] || 0) + r.n * f; if (r.k === 'ps') o.ps_s = (o.ps_s || 0) + (r.s || 0) * f; }
  const W = {}; for (const r of RT) { const [t, v] = String(r.b).split('|'); if (verQ && v !== verQ) continue; if (!WEEK.test(r.a)) continue; const x = W[r.a] || (W[r.a] = {}); x[t] = (x[t] || 0) + r.n; }
  const weeks = Object.keys(W).sort();
  const ret = (T, lo, hi) => { let b = 0, h = 0; for (const w of weeks) if (w >= lo && w <= hi && today >= dayAdd(w, 6 + T)) { b += W[w][0] || 0; h += W[w][T] || 0; } return { r: b ? r3(h / b) : null, n: b }; };
  const lastMature = (T, skip) => { const m = weeks.filter(w => today >= dayAdd(w, 6 + T) && (W[w][0] || 0) > 0); const w = m[m.length - 1 - skip]; return w ? ret(T, w, w) : { r: null, n: 0 }; };
  const sum = (a, b) => { const o = { days: 0 }; for (let d = a; d <= b; d = dayAdd(d, 1)) { o.days++; const x = by[d]; if (x) for (const [k, v] of Object.entries(x)) o[k] = (o[k] || 0) + v; } return o; };
  const pack = (S, r1o, r7o) => ({ active: Math.round((S.dev || 0) / S.days), device_days: Math.round(S.dev || 0), new_devices: Math.round(S.new || 0), sessions: Math.round(S.sess || 0),
    r1: r1o.r, r1_n: r1o.n, r7: r7o.r, r7_n: r7o.n, play_s: S.ds ? Math.round((S.ps_s || 0) / S.ds) : null, err_days: Math.round(S.es || 0), err_rate: S.ds ? r3((S.es || 0) / S.ds) : null });
  const win = (key, n) => { const a = dayAdd(today, -(n - 1)), pa = dayAdd(today, -(2 * n - 1)), pb = dayAdd(today, -n);
    const cur = n === 30 ? pack(sum(a, today), ret(1, dayAdd(today, -35), today), ret(7, dayAdd(today, -35), today)) : pack(sum(a, today), lastMature(1, 0), lastMature(7, 0));
    const prev = n === 30 ? pack(sum(pa, pb), ret(1, dayAdd(today, -71), dayAdd(today, -36)), ret(7, dayAdd(today, -71), dayAdd(today, -36))) : pack(sum(pa, pb), lastMature(1, 1), lastMature(7, 1));
    return { win: key, days: n, from: a, to: today, prev_from: pa, prev_to: pb, cur, prev }; };
  /* series: last 30 days; prev (12-18 dashboard 2): the 30 days before, same fields, drawn dashed for comparison. play_s = play seconds per device-day */
  const day1 = d => { const x = by[d] || {}; return { day: d, active: Math.round(x.dev || 0), new_devices: Math.round(x.new || 0), sessions: Math.round(x.sess || 0), err_days: Math.round(x.es || 0), play_s: x.ds ? Math.round((x.ps_s || 0) / x.ds) : null }; };
  const series = [], prev = []; for (let d = dayAdd(today, -29); d <= today; d = dayAdd(d, 1)) { series.push(day1(d)); prev.push(day1(dayAdd(d, -30))); }
  return { kpi: [win('today', 1), win('d7', 7), win('d30', 30)], series, prev };
}

/* ---------- error detail for the dashboard's error tab (12-18 dashboard 2; reply only, not an export table) ----------
   Per error group (same key as tables.errors): first/last version (the version with the earliest first day / latest last day in the keep window)
   and devices that first hit it per day for the last 14 days (s of k='eg', the same count as tables.errors.devices). No device id: daily totals only. */
export async function teleErrDetail(db, now, verQ, keepDays, groups) {
  const today = kstDay(now), old = kstDay(now - (keepDays - 1) * DAY), from = dayAdd(today, -13), want = new Set(groups || []);
  if (!want.size) return {};
  const R = await db.prepare("SELECT day, a, ver, SUM(n) AS n, SUM(s) AS s FROM tele_daily WHERE k = 'eg' AND day >= ? AND (? = '' OR ver = ?) GROUP BY day, a, ver").bind(old, verQ, verQ).all().then(r => r.results || []);
  const out = {};
  for (const r of R) { if (!want.has(r.a)) continue; const o = out[r.a] || (out[r.a] = { first_ver: '', last_ver: '', f: '', l: '', days: new Array(14).fill(0), counts: new Array(14).fill(0) });
    if (r.ver && (!o.f || r.day < o.f || (r.day === o.f && r.ver < o.first_ver))) { o.f = r.day; o.first_ver = r.ver; }
    if (r.ver && (!o.l || r.day > o.l || (r.day === o.l && r.ver > o.last_ver))) { o.l = r.day; o.last_ver = r.ver; }
    if (r.day >= from) { const i = Math.round((Date.parse(r.day) - Date.parse(from)) / DAY); if (i >= 0 && i < 14) { o.days[i] += r.s || 0; o.counts[i] += r.n || 0; } } }
  for (const o of Object.values(out)) { delete o.f; delete o.l; }
  return { from, days: 14, groups: out };
}
