/* Ladder v5 (owner 12-19): one open league, register a deck to show it off, challenge any deck, Elo score, weekly top 10 and champions.
   Shared by the screen (FrontOfficeCore), the Worker (worker/v1/lad5.js) and the rule tests. No game state, no randomness.
   Score: start 1000, expected = 1/(1+10^((opp-me)/400)), change = K*(result-expected), K 32. The defender moves by half (L5_DEF).
   Repeats: the 3rd and later challenge of the same pair inside 24 hours counts at L5_REPEAT_F of the change.
   Week: Monday 00:00 to Sunday 23:59 KST (ulWeekId). A new week pulls every score halfway back to 1000 (l5Soft). */
import { ulWeekId, UL_KST, UL_DAY, ulPOvr, UL_FRAMES } from './uladder.mjs';
import { cupPayCheck, CUP_RULES } from './cup.mjs';

export const L5_V = 1, L5_START = 1000, L5_K = 32, L5_DEF = 0.5, L5_REPEAT_N = 2, L5_REPEAT_F = 0.2, L5_REPEAT_MS = 864e5;
export const L5_GAP_MS = 10e3; /* minimum gap between two results of one account (server abuse guard only; no daily cap) */
export const L5_TOP = 10, L5_REC_N = 5, L5_TICKET_MS = 30 * 60e3;
export const L5_CAP_X = 1; /* salary cap = CUP_CAP_WON (first-season cap, owner 11-17) x 1: the same amount for every save */

export const l5Expect = (me, opp) => 1 / (1 + Math.pow(10, ((+opp || 0) - (+me || 0)) / 400));
/* repeat factor: n = earlier counted challenges between the same two decks in the last 24 hours (either direction) */
export const l5RepeatF = n => ((n | 0) >= L5_REPEAT_N ? L5_REPEAT_F : 1);
/* res: 1 win, 0.5 tie, 0 loss (challenger view). {a: challenger change, b: defender change, exp} */
export function l5Delta(me, opp, res, n) {
  const e = l5Expect(me, opp), f = l5RepeatF(n), raw = L5_K * (res - e) * f;
  let a = Math.round(raw);
  if (f === 1 && res === 1 && a < 1) a = 1; /* a full-count win always moves at least one point */
  if (f === 1 && res === 0 && a > -1) a = -1;
  const b = Math.round(-raw * L5_DEF);
  return { a, b, exp: Math.round(e * 1000) / 1000, f };
}
export const l5Soft = s => Math.round(L5_START + ((+s || L5_START) - L5_START) / 2);
export const l5Week = ms => ulWeekId(ms);
/* week id -> {start, end} in UTC ms (start = Monday 00:00 KST) and a label like '12/15~12/21' */
export function l5WeekRange(w) {
  const start = (w | 0) * 7 * UL_DAY + 4 * UL_DAY - UL_KST, end = start + 7 * UL_DAY - 1;
  const md = ms => { const d = new Date(ms + UL_KST); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const y = new Date(start + UL_KST).getUTCFullYear();
  return { start, end, label: `${md(start)}~${md(end)}`, year: y };
}
/* salary cap gate for registration (screen and Worker use the same numbers) */
export function l5Cap(e) {
  const c = cupPayCheck(e, L5_CAP_X);
  return { ok: c.ok, known: c.known, pay: c.pay, cap: c.cap, over: Math.max(0, -c.room), room: c.room };
}
/* result sanity: runs 0..40, innings 9..20 (a tie only after extra innings, regular-season rules) */
export function l5Plaus(r) {
  const i = x => Number.isInteger(x) ? x : NaN, sa = i(r && r.sa), sb = i(r && r.sb), inn = i(r && r.inn);
  if (!(sa >= 0 && sa <= 40 && sb >= 0 && sb <= 40)) return 'score';
  if (!(inn >= 9 && inn <= 20)) return 'innings';
  if (sa === sb && inn < 10) return 'tie';
  return '';
}
export const l5Res = (sa, sb) => (sa > sb ? 1 : sa < sb ? 0 : 0.5);

/* ---- game plan carried by a deck (the career game plan lines, owner 12-19) ---- */
export const L5_TAC = Object.freeze({
  st: ['도루', ['자제', '감독 성향', '적극']], bu: ['희생번트', ['자제', '감독 성향', '적극']], ph: ['대타', ['자제', '감독 성향', '적극']], pr: ['대주자', ['자제', '감독 성향', '적극']],
  hook: ['선발 교체', ['빠르게', '감독 성향', '길게']], ibb: ['고의4구', ['안 함', '상황별', '적극']], al: ['수비 위치', ['정석', '상황별', '적극']], cl: ['마무리 기용', ['세이브 상황만', '감독 성향', '동점에도']],
});
const POS9 = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
const isInt = x => Number.isInteger(x);
const lnOk = (ln, ids) => Array.isArray(ln) && ln.length === 9 && ln.every(x => Array.isArray(x) && ids.has(x[0]) && POS9.includes(x[1])) && new Set(ln.map(x => x[1])).size === 9 && new Set(ln.map(x => x[0])).size === 9;
const jsonSmall = (v, max) => { try { const s = JSON.stringify(v); return s && s.length <= max ? JSON.parse(s) : undefined; } catch (e) { return undefined; } };
/* keep only the known plan lines, ids that are on the deck, values in range. The game engine checks again when it applies them */
export function l5PlanClean(plan, e) {
  if (!plan || typeof plan !== 'object') return null;
  const ids = new Set((e && Array.isArray(e.P) ? e.P : []).map(p => p && p.id).filter(isInt)), out = {};
  const tac = {}; for (const k of Object.keys(L5_TAC)) { const v = plan.tac && plan.tac[k]; tac[k] = v === 0 || v === 1 || v === 2 ? v : 1; } out.tac = tac;
  for (const k of ['lnR', 'lnL']) if (lnOk(plan[k], ids)) out[k] = plan[k].map(x => [x[0], x[1]]);
  if (Array.isArray(plan.rot)) { const r = plan.rot.filter(id => ids.has(id)).slice(0, 6); if (r.length) out.rot = r; }
  if (plan.pen && typeof plan.pen === 'object') { const p = {}; if (ids.has(plan.pen.cl)) p.cl = plan.pen.cl; if (ids.has(plan.pen.lr)) p.lr = plan.pen.lr; for (const k of ['su', 'mu']) if (Array.isArray(plan.pen[k])) p[k] = plan.pen[k].filter(id => ids.has(id)).slice(0, 4); if (Object.keys(p).length) out.pen = p; }
  if (isInt(plan.pc) && plan.pc >= 50 && plan.pc <= 140) out.pc = plan.pc;
  if (plan.late) out.late = 1;
  if (plan.php && typeof plan.php === 'object') { const p = {}; for (const k of ['R', 'L']) if (ids.has(plan.php[k])) p[k] = plan.php[k]; if (Object.keys(p).length) out.php = p; }
  if (plan.pi && typeof plan.pi === 'object') { const p = {}; for (const [k, v] of Object.entries(plan.pi).slice(0, 40)) { const id = +k; if (!ids.has(id) || !v || typeof v !== 'object') continue; const y = {}; for (const f of ['st', 'bu', 'ap', 'pc', 'cd']) if (isInt(v[f]) && v[f] >= 0 && v[f] <= 140) y[f] = v[f]; if (Object.keys(y).length) p[id] = y; } if (Object.keys(p).length) out.pi = p; }
  if (plan.field && typeof plan.field === 'object') { const f = jsonSmall(plan.field, 4096); if (f) out.field = f; }
  if (Array.isArray(plan.situ)) { const s = jsonSmall(plan.situ.slice(0, 6).filter(r => r && typeof r === 'object' && L5_TAC[r.k]), 3072); if (s && s.length) out.situ = s; }
  return out;
}
/* plan summary for the public deck page: the tactics that differ from the manager's own way, plus the lines the GM set */
export function l5PlanSum(plan) {
  if (!plan || typeof plan !== 'object') return [];
  const out = [];
  for (const [k, [lab, L]] of Object.entries(L5_TAC)) { const v = plan.tac && plan.tac[k]; if (v === 0 || v === 2) out.push(`${lab} ${L[v]}`); }
  if (plan.pc) out.push(`선발 투구 수 한도 ${plan.pc}구`);
  if (plan.late) out.push('리드 시 후반 계투 지정');
  if (plan.lnL) out.push('좌투 상대 타순 따로');
  if (plan.situ && plan.situ.length) out.push(`상황별 지시 ${plan.situ.length}개`);
  if (plan.pi && Object.keys(plan.pi).length) out.push(`선수별 지시 ${Object.keys(plan.pi).length}명`);
  if (plan.field) out.push('수비 전술 지정');
  if (!out.length) out.push('감독 성향 그대로');
  return out;
}
/* one-line intro: plain text, 60 characters, no markup or control characters */
export function l5Desc(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}
/* public deck id: 'd' + 12 hex (server makes it at random, never derived from the account) */
export const l5PubOk = s => /^d[0-9a-f]{12}$/.test(String(s || ''));

/* ---- deck scouting (owner 12-19 "덱 구경하는 재미"): six axes from the deck itself, percentiles against every registered deck ---- */
export const L5_AX = Object.freeze([['bat', '타격', '타격은'], ['pow', '장타', '장타는'], ['sp', '선발', '선발진은'], ['rp', '불펜', '불펜은'], ['def', '수비', '수비는'], ['run', '주루', '주루는']]);
export const L5_AX_TAG = Object.freeze({ bat: '교타 군단', pow: '홈런 군단', sp: '선발 왕국', rp: '철벽 불펜', def: '그물 수비', run: '발야구' });
export const L5_TAG_TOP = 15, L5_VAL_TOP = 25, L5_VAL_R = 0.85, L5_TAG_N = 2;
const L5_TIP = Object.freeze({ sp: '초반에 점수를 내면 흔들립니다.', rp: '6회까지 버티면 해볼 만합니다.', bat: '투수전으로 끌고 가면 유리합니다.', pow: '큰 것 한 방이 적어 리드를 지키기 좋습니다.', def: '공을 맞혀 굴리면 기회가 납니다.', run: '주자가 나가도 크게 흔들 걱정은 적습니다.' });
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const r1 = x => Math.round(x * 10) / 10;
/* raw axis values (rating scale): lineup contact/eye, power, fielding (no DH), speed; top five starters; top five relievers */
export function l5Axes(e) {
  if (!e || !Array.isArray(e.P)) return null;
  const P = new Map(e.P.filter(p => p && p.r).map(p => [p.id, p]));
  const L = (Array.isArray(e.ln) ? e.ln : []).map(x => Array.isArray(x) ? [P.get(x[0]), x[1]] : [null]).filter(x => x[0]);
  const R = (p, k) => +p.r[k] || 0;
  const rot = (e.rot || []).map(id => P.get(id)).filter(Boolean).map(p => R(p, 'stf') * .45 + R(p, 'ctl') * .4 + R(p, 'sta') * .15).sort((a, b) => b - a).slice(0, 5);
  const pen = (e.pen || []).map(id => P.get(id)).filter(Boolean).map(p => R(p, 'stf') * .55 + R(p, 'ctl') * .45).sort((a, b) => b - a).slice(0, 5);
  return { bat: r1(avg(L.map(([p]) => R(p, 'con') * .6 + R(p, 'eye') * .4))), pow: r1(avg(L.map(([p]) => R(p, 'pow')))), sp: r1(avg(rot)), rp: r1(avg(pen)),
    def: r1(avg(L.filter(x => x[1] !== 'DH').map(([p]) => R(p, 'def')))), run: r1(avg(L.map(([p]) => R(p, 'spd')))) };
}
/* percentile rank of v among the sorted (ascending) values: share below plus half of the ties, 0..100. "상위 x%" = l5Top */
export function l5Pct(v, sorted) {
  const a = Array.isArray(sorted) ? sorted : [], n = a.length; if (!n) return 50;
  let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } const below = lo;
  let eq = 0; for (let i = lo; i < n && a[i] === v; i++) eq++;
  return (below + eq / 2) / n * 100;
}
export const l5Top = pct => Math.max(1, Math.min(100, Math.round(100 - pct)));
/* per-axis "top x%" from a distribution {bat:[sorted], ...} */
export function l5Tops(ax, dist) { if (!ax) return null; const o = {}; for (const [k] of L5_AX) o[k] = l5Top(l5Pct(+ax[k] || 0, dist && dist[k])); return o; }
/* value for money: share of the cap paid, and the strength (deck OVR) percentile. Tagged when strength is in the top 25% on at most 85% of the cap */
export function l5Value(strTop, pay, cap) {
  const r = cap > 0 && pay > 0 ? pay / cap : null, tag = r != null && strTop <= L5_VAL_TOP && r <= L5_VAL_R;
  return { r: r == null ? null : Math.round(r * 1000) / 1000, top: strTop, tag, text: r == null ? '' : `샐러리캡의 ${Math.round(r * 100)}%로 상위 ${strTop}% 전력` };
}
/* up to two tags: value first, then the strongest axes inside the top 15% */
export function l5Tags(tops, val) {
  const out = []; if (val && val.tag) out.push('가성비');
  if (tops) for (const [k] of L5_AX.slice().sort((a, b) => (tops[a[0]] - tops[b[0]]) || 0)) if (tops[k] <= L5_TAG_TOP && out.length < L5_TAG_N) out.push(L5_AX_TAG[k]);
  return out.slice(0, L5_TAG_N);
}
/* scouting line: best axis and weakest axis with the real percentiles */
export function l5Scout(tops) {
  if (!tops) return '';
  const ks = L5_AX.map(x => x[0]), best = ks.reduce((a, k) => tops[k] < tops[a] ? k : a, ks[0]), worst = ks.reduce((a, k) => tops[k] > tops[a] ? k : a, ks[0]);
  const lab = k => L5_AX.find(x => x[0] === k)[2];
  if (tops[worst] <= 50) return `${lab(best)} 래더 상위 ${tops[best]}%, 뚜렷한 약점이 없는 덱입니다.`;
  return `${lab(best)} 래더 상위 ${tops[best]}%, ${lab(worst)} 하위 ${Math.max(1, 100 - tops[worst])}% — ${L5_TIP[worst]}`;
}
/* the deck's best batter (lineup) and best pitcher (rotation and bullpen) by overall rating */
export function l5Aces(e) {
  if (!e || !Array.isArray(e.P)) return { b: null, p: null };
  const P = new Map(e.P.filter(p => p && p.r).map(p => [p.id, p])), best = ids => { let o = null, v = -1; for (const id of ids) { const p = P.get(id); if (!p) continue; const x = ulPOvr(p); if (x > v) { v = x; o = id; } } return o; };
  return { b: best((e.ln || []).map(x => Array.isArray(x) ? x[0] : null)), p: best([...(e.rot || []), ...(e.pen || [])]) };
}
/* did each side trail at the end of some half inning? la: challenger (away) runs by inning, lb: defender (home). null when the line does not add up */
export function l5Trail(la, lb, sa, sb) {
  const ok = a => Array.isArray(a) && a.length <= 20 && a.every(x => x == null || (Number.isInteger(x) && x >= 0 && x <= 40));
  if (!ok(la) || !ok(lb)) return null;
  const sum = a => a.reduce((s, x) => s + (x || 0), 0); if (sum(la) !== sa || sum(lb) !== sb) return null;
  let A = 0, B = 0, ta = false, tb = false;
  for (let i = 0; i < la.length; i++) { A += la[i] || 0; if (A < B) ta = true; if (B < A) tb = true; B += lb[i] || 0; if (A < B) ta = true; if (B < A) tb = true; }
  return { a: ta, b: tb };
}

/* titles, badges and frames now come from the weekly ranking (owner 12-19): frame by best weekly finish, titles by real ladder results */
export const L5_TITLES = Object.freeze([['w1', '첫 승리', r => (r.cw | 0) >= 1], ['s5', '5연승', r => (r.best_streak | 0) >= 5], ['t10', '주간 10위', r => r.best_rank != null && r.best_rank <= 10],
  ['t3', '주간 3위', r => r.best_rank != null && r.best_rank <= 3], ['c1', '주간 우승', r => (r.titles | 0) >= 1], ['c3', '세 번 우승', r => (r.titles | 0) >= 3]]);
export function l5Cosmetic(r) {
  r = r || {}; const br = r.best_rank == null ? null : +r.best_rank, frame = (r.titles | 0) >= 1 ? 3 : br != null && br <= 3 ? 2 : br != null && br <= 10 ? 1 : 0;
  return { frame, frameName: UL_FRAMES[frame][1], tier: [0, 2, 3, 4][frame], titles: L5_TITLES.map(([k, n, t]) => ({ k, n, on: !!t(r) })) };
}

/* ---- Ladder v6 (owner 12-19 "게임에서 매칭해 줘야"): the server picks the opponent; the deck carries its own plan ---- */
/* matching: decks near my score. Window ±50, then ±100, ±200, ±400, ±800, then any score, widening while fewer than L5_MATCH_MIN decks fit.
   Left out: my own deck, decks from the same save (my other accounts), hidden decks, decks I reported, decks with L5_REPORT_HIDE+ reports,
   and the opponents of my last L5_RECENT_N games (only when nothing else is left are recent opponents allowed back). The pick is
   l5Hash32(seed + the ordered candidate ids) mod n: the same seed and pool always give the same deck (server seed, never Math.random). */
export const L5_MATCH_STEPS = Object.freeze([50, 100, 200, 400, 800]), L5_MATCH_MIN = 3, L5_RECENT_N = 5, L5_REPORT_HIDE = 3, L5_POOL_N = 400;
export function l5Hash32(s) { let h = 0x811c9dc5; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
/* rows: [{k (private key), pub, score, hidden, reports, byMe, same}] · me: {k, score, recent:[k]} -> {row, step (0 = any score), n, relaxed} or null */
export function l5MatchPick(rows, me, seed) {
  me = me || {}; const sc = +me.score || 0, d = r => Math.abs((+r.score || 0) - sc);
  const pool = (Array.isArray(rows) ? rows : []).filter(r => r && r.pub && r.k !== me.k && !r.hidden && !r.byMe && !r.same && (r.reports | 0) < L5_REPORT_HIDE);
  const rec = new Set(Array.isArray(me.recent) ? me.recent : []);
  let base = pool.filter(r => !rec.has(r.k)), relaxed = false;
  if (!base.length) { base = pool; relaxed = true; }
  if (!base.length) return null;
  let cand = [], step = 0;
  for (const s of L5_MATCH_STEPS) { cand = base.filter(r => d(r) <= s); step = s; if (cand.length >= L5_MATCH_MIN) break; }
  if (cand.length < L5_MATCH_MIN) { cand = base.slice(); step = 0; }
  cand.sort((a, b) => d(a) - d(b) || (a.pub < b.pub ? -1 : a.pub > b.pub ? 1 : 0));
  const i = l5Hash32(String(seed) + '|' + cand.map(r => r.pub).join(',')) % cand.length;
  return { row: cand[i], step, n: cand.length, relaxed };
}
export const l5StepText = s => (s ? `내 점수 ±${s}` : '점수 제한 없음');
/* the ladder plan of a registered deck (owner 12-19: edited on the ladder, never the career G.gplan). Returns a new deck: plan cleaned against
   the deck, lineup and bench from the plan's lineup against right-handers, rotation from plan.rot (1..5 pitchers), bullpen order and roles
   (bp) from plan.pen (마무리 first, 필승조, 추격조, 롱릴리프 last). Pure, no randomness; the game engine reads exactly these fields. */
export function l5DeckPlan(e, plan) {
  if (!e || !Array.isArray(e.P)) return null;
  const x = JSON.parse(JSON.stringify(e)), p = l5PlanClean(plan, x) || { tac: {} }, P = new Map(x.P.map(q => [q.id, q]));
  x.plan = p;
  if (p.lnR && p.lnR.every(([id]) => P.get(id) && !P.get(id).isP)) { x.ln = p.lnR.map(a => [a[0], a[1]]); const inLn = new Set(x.ln.map(a => a[0])); x.bn = x.P.filter(q => !q.isP && !inLn.has(q.id)).map(q => q.id); }
  const pit = x.P.filter(q => q.isP).map(q => q.id);
  if (p.rot) { const r = [...new Set(p.rot.filter(id => P.get(id) && P.get(id).isP))].slice(0, CUP_RULES.rot); if (r.length) x.rot = r; }
  const inRot = new Set(x.rot || []), order = (x.pen || []).filter(id => !inRot.has(id)).concat(pit.filter(id => !inRot.has(id) && !(x.pen || []).includes(id)));
  if (p.pen) { const pe = p.pen, take = id => inRot.has(id) ? null : id, cl = take(pe.cl), su = (pe.su || []).map(take).filter(v => v != null && v !== cl), lr = take(pe.lr);
    const used = new Set([cl, ...su, lr].filter(v => v != null)), mid = order.filter(id => !used.has(id));
    x.pen = [...(cl != null ? [cl] : []), ...su, ...mid, ...(lr != null && lr !== cl && !su.includes(lr) ? [lr] : [])];
    const bp = {}; if (cl != null) bp[cl] = 'cl'; for (const id of su) bp[id] = 'su'; for (const id of mid) bp[id] = 'mr'; if (lr != null && bp[lr] == null) bp[lr] = 'lr'; x.bp = bp;
  } else x.pen = order;
  return x;
}
/* replay of a stored game: same engine commit and same decks, else only the stored summary is shown */
export const l5ReplayOk = (g, eng) => !!(g && g.a && g.b && g.seed && g.eng && eng && String(g.eng) === String(eng));
/* a stored game summary (from the client's result, trimmed; names only, no ids) */
export function l5SumClean(s) {
  if (!s || typeof s !== 'object') return null; const t = v => typeof v === 'string' ? l5Desc(v).slice(0, 24) : null, o = {};
  for (const k of ['w', 'l', 'sv', 'mvp', 'spa', 'spb']) { const v = t(s[k]); if (v) o[k] = v; }
  const ln = a => Array.isArray(a) && a.length <= 20 && a.every(v => v == null || (Number.isInteger(v) && v >= 0 && v <= 40)) ? a : null;
  if (ln(s.la)) o.la = s.la; if (ln(s.lb)) o.lb = s.lb;
  return o;
}
