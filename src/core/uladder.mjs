/* 유저 래더(덱 리그) 공용 규칙: 단계·승강·상대 고르기·기록 요약. 게임 상태(G)·화면을 참조하지 않는다. 게임과 Worker(/api/ladder)가 같은 코드를 쓴다.
   덱 = 프런트컵 엔트리 형식(src/core/cup.mjs) 그대로. 리그 = 내 덱 + 같은 단계 덱 9개, 짝마다 3연전(팀당 27경기). 1·2위 승격, 9·10위 강등.
   리그는 유저 기기에서 돈다(평범한 난수). 결과 조작은 신경 쓰지 않는다(구단주: 래더는 덱 전력을 재는 곳) */
import { dvL as dv } from './ratings.mjs'; /* ladder profiles/limits stay on the pre-11-28 curve (stored server-side, compared across client versions) */
import { cupPayCheck, cupValidate, cupWon, cupName, cupBadName, cupPOvr } from './cup.mjs';
export const UL_V = 2; /* 2: 래더 v2(선수·상대 누적 기록, 사용자 11-17) */
export const UL_TIERS = Object.freeze(['루키', '마이너', '1부', '챔피언스', '레전드']);
export const UL_TEAMS = 10, UL_UP = 2, UL_DOWN = 2;
/* 단계별 AI 덱 기준 OVR(총): 그 단계 등록 덱이 모자랄 때 채우는 AI 구단 전력(사용자 11-17 "레더 ai 도 챔피언스 이런곳은 고 오버롤로").
   예전 60·63·66·69·72는 실제 등록 덱(서버 11-17: 루키 평균 74.3, 레전드 77.5~82.5)보다 한참 약해 윗단계가 쉬웠다.
   새 게임 1군 63~68(시드 6개)이 루키·마이너를 넘고, 1부부터는 덱을 다듬어야 하며, 챔피언스·레전드는 상한 안에서 잘 짠 덱(실제 서버의 78~79 덱 1군 연봉 합 104억~128억: 상한 안에서도 짤 수 있는 수준으로 추정)이라야 이긴다.
   서버가 그 단계 평균(등록 덱 3개 이상)을 주면 기준 ~ 기준+3 안에서 그 값을 쓴다(ulAiTarget) */
export const UL_TIER_OVR = Object.freeze([62, 66, 70, 75, 79]);
export const ulAiTarget = (tier, avg, count) => { const b = UL_TIER_OVR[Math.max(0, Math.min(UL_TIER_OVR.length - 1, tier | 0))]; return avg && count >= 3 ? Math.max(b, Math.min(b + 3, Math.round(avg))) : b; };
/* 한 리그 AI 9팀의 OVR 벌림(평균 0): 모두 같은 전력이면 순위표가 밋밋하다 */
export const UL_AI_SPREAD = Object.freeze([2, -2, 1, -1, 1, -1, 0, 0, 0]);
/* ===== 연봉 상한(사용자 11-17 "레더나 대회마다 연봉에 제약을 두게 하면 좋을것 같음 공평하게") =====
   덱 연봉 합 ≤ 143.97억(첫 시즌 샐러리캡, CUP_CAP_WON) × 단계 배수(지금 모두 1), 경계 포함. 예전 '리그 평균 배수' 규칙은 11-17에 고정 금액으로 바뀜.
   (예전 측정: 창단 드래프트 뒤 새 게임 1군 120구단, 리그 평균 대비 평균 0.97배, 90% 1.36배, 최대 1.79배)
   → 루키는 어느 구단이든 바로 시작(2배 넘는 구단 0), 마이너는 97.5%가 그대로, 1부(1.25배)는 76%가 그대로이고 나머지는 1~2명을 빼면 들어간다.
   윗단계는 모두 같은 예산 안에서 덱 짜는 실력 싸움(공평하게). 단계마다 다르면 승격 때 상한이 줄어 덱을 다시 맞춰야 한다(로비·덱 화면이 알려 준다).
   AI 구단은 연봉이 없는 가상 구단이라 상한을 보지 않는다(단계 난이도 기준일 뿐, 시즌 포인트·칭호를 받지 않는다).
   예전 덱(연봉 기록 없음)은 다음 시즌(UL_CAP_FROM: 11.30 0시 한국시간, S23)이 시작될 때까지 그대로 쓴다. 그 뒤에는 다시 등록해야 리그를 시작하고 상대로 나온다 */
export const UL_CAP = Object.freeze([1, 1, 1, 1, 1]); /* 모든 단계 같은 금액 = 첫 시즌 샐러리캡 143.97억(CUP_CAP_WON, 사용자 11-17 "초기 샐캡기준으로 잡자 모든것을 · 비율 두지 말고") */
export const ulCapX = t => UL_CAP[Math.max(0, Math.min(UL_CAP.length - 1, t | 0))];
export const ulCap = (e, tier) => Object.assign(cupPayCheck(e, ulCapX(tier)), { tier: tier | 0 });
/* 이 덱으로 이 단계 리그에 나갈 수 있나: 상한 안 → ok. 연봉 기록이 없는 예전 덱 → 유예 기간(UL_CAP_FROM 전)만 ok(grace). AI 덱은 언제나 ok */
/* 래더 연봉 상한 없음(구단주 11-18 "래더는 일단 상한을 두지 말고 자유롭게"): UL_CAP_ON = false면 어떤 덱이든(연봉 기록이 없는 예전 덱도) 나간다.
   상한 계산(ulCap)은 정보로만 남긴다. 프런트컵 상한(cupPayCheck·payCapX)은 따로라 그대로 */
export const UL_CAP_ON = false;
export function ulCapGate(e, tier, now) {
  if (e && e.ai) return { ok: true, ai: true };
  if (!UL_CAP_ON) return { ok: true, free: true, msg: '' };
  const c = ulCap(e, tier), name = ulTierName(tier);
  if (!c.known) { const g = (now == null ? Date.now() : now) < UL_CAP_FROM; return Object.assign(c, { ok: g, grace: g, msg: g ? `연봉 기록이 없는 예전 덱입니다. ${ulSeason(UL_CAP_FROM).label.split('~')[0]} 시즌부터는 다시 등록해야 리그를 시작할 수 있습니다.` : '연봉 기록이 없는 예전 덱입니다. 덱을 다시 등록해 주세요.' }); }
  return Object.assign(c, { msg: c.ok ? '' : `덱 연봉 ${cupWon(c.pay)}이 ${name} 상한 ${cupWon(c.cap)}을 ${cupWon(-c.room)} 넘습니다.` });
}
/* 덱에서 선수 빼기(상한 맞추기): 타순에서 빠지면 그 자리에 벤치 야수(같은 포지션 먼저, 그다음 OVR 높은 순), 선발에서 빠지면 불펜 투수(OVR 높은 순)가 들어간다.
   {e(새 엔트리), err}. 검증(20명·투수 9명·타순 9명)에 걸리면 err */
export function ulCapDrop(e, ids) {
  const x = JSON.parse(JSON.stringify(e || {})), no = new Set((ids || []).map(Number)); if (!Array.isArray(x.P)) return { e: x, err: '덱이 없습니다.' };
  x.P = x.P.filter(p => !no.has(p.id)); const P = new Map(x.P.map(p => [p.id, p])), O = p => ulPOvr(p);
  x.bn = (x.bn || []).filter(id => P.has(id)); x.pen = (x.pen || []).filter(id => P.has(id));
  for (const s of x.ln || []) { if (P.has(s[0])) continue; const c = x.bn.map(id => P.get(id)).filter(p => p && !p.isP && !(p.injOut > 0)).sort((a, b) => (b.pos === s[1]) - (a.pos === s[1]) || O(b) - O(a))[0];
    if (!c) return { e: x, err: '타순을 채울 벤치 야수가 없습니다.' }; s[0] = c.id; x.bn = x.bn.filter(id => id !== c.id); }
  x.rot = (x.rot || []).map(id => { if (P.has(id)) return id; const c = x.pen.map(i => P.get(i)).filter(p => p && p.isP).sort((a, b) => O(b) - O(a))[0]; if (!c) return null; x.pen = x.pen.filter(i => i !== c.id); return c.id; }).filter(id => id != null);
  if (x.bp) for (const k in x.bp) if (!P.has(+k)) delete x.bp[k];
  x.pay = Math.round(x.P.reduce((a, p) => a + (+p.sal || 0), 0)); delete x.h;
  const v = cupValidate(x, {}); return { e: x, err: v.ok ? '' : v.errors[0].msg };
}
/* 상한에 맞추려면 뺄 선수(추천): 넘는 돈을 한 명으로 메울 수 있으면 그중 OVR이 가장 낮은 선수, 아니면 연봉 대비 OVR이 가장 낮은(연봉 ÷ (OVR − 35)이 큰) 선수부터.
   빼도 덱 규칙(20명·투수 9명·타순)이 지켜지는 선수만 고른다. 6명까지. {ids, ok(빼면 들어가는지)} */
export const ulCapSuggest = (e, tier) => ulCapSuggestX(e, ulCapX(tier));
/* 같은 추천을 배수 x(대회 설정 payCapX)로: 대회 신청에도 '선수 빼기'(래더 v3, 사용자 11-17) */
export function ulCapSuggestX(e, x) { const cap = d => cupPayCheck(d, x);
  let c = cap(e); if (!c.known || c.ok) return { ids: [], ok: c.ok }; const ids = [];
  for (let k = 0; k < 6 && !c.ok; k++) {
    const can = e.P.filter(p => !ids.includes(p.id) && !ulCapDrop(e, ids.concat(p.id)).err), over = -c.room; if (!can.length) break;
    const one = can.filter(p => (+p.sal || 0) >= over).sort((a, b) => ulPOvr(a) - ulPOvr(b) || a.sal - b.sal)[0];
    const p = one || can.slice().sort((a, b) => (b.sal || 0) / Math.max(1, ulPOvr(b) - 35) - (a.sal || 0) / Math.max(1, ulPOvr(a) - 35))[0];
    ids.push(p.id); c = cap(ulCapDrop(e, ids).e); }
  return { ids, ok: c.ok };
}
export const ulTierName = t => UL_TIERS[Math.max(0, Math.min(UL_TIERS.length - 1, t | 0))];
/* 승강: 1·2위 한 단계 위(레전드는 그대로), 9·10위 한 단계 아래(루키는 그대로), 나머지 그대로.
   래더 v4(구단주 11-18 §3): 리그 우승팀(ps 'c')은 정규 순위와 무관하게 승격. 이미 승격권(1·2위)이면 추가 효과 없음(한 단계만). champ: 우승으로 올라간 경우 1 */
export function ulTierAfter(tier, rank, n, ps) {
  n = n || UL_TEAMS; tier = Math.max(0, Math.min(UL_TIERS.length - 1, tier | 0));
  if (rank <= UL_UP) return { tier: Math.min(UL_TIERS.length - 1, tier + 1), move: tier < UL_TIERS.length - 1 ? 'up' : 'stay' };
  if (ps === 'c') return tier < UL_TIERS.length - 1 ? { tier: tier + 1, move: 'up', champ: 1 } : { tier, move: 'stay' };
  if (rank > n - UL_DOWN) return { tier: Math.max(0, tier - 1), move: tier > 0 ? 'down' : 'stay' };
  return { tier, move: 'stay' };
}
/* 상대 고르기: 같은 단계에서 내 OVR과 가장 가까운 덱부터 n개(같으면 최근 등록 먼저). list: [{wid, ovr:{t}, at}] */
export function ulPick(list, myOvr, n, skip) {
  const no = new Set(skip || []);
  return (list || []).filter(x => x && !no.has(x.wid) && !x.hide).map(x => [Math.abs(((x.ovr && x.ovr.t) || 0) - (myOvr || 0)), x])
    .sort((a, b) => a[0] - b[0] || (b[1].at || 0) - (a[1].at || 0)).slice(0, Math.max(0, n | 0)).map(x => x[1]);
}
/* 서버에 올릴 덱: 사진(f)·세계 id·지난 성적처럼 경기에 안 쓰는 값을 빼서 작게(약 8KB) */
export function ulSlim(e) {
  const x = JSON.parse(JSON.stringify(e || {})); delete x.wid; delete x.ts; delete x.at; delete x.flags;
  if (x.club) { delete x.club.badge; } for (const p of x.P || []) delete p.f; return x;
}
/* 기록 요약: hist [{tier(그 리그 단계), rank, to(다음 단계), move, d(등록한 덱 번호: 리그 중 고쳐도 같은 덱), name, at}]
   → 단계별 리그 수·우승·승격·강등, 최고 단계, 마지막 덱이 그 단계에서 연달아 치른 리그 수(stay) */
export function ulSummary(hist, cur, car) {
  hist = hist || []; const by = UL_TIERS.map(() => ({ n: 0, win: 0, up: 0, down: 0 })); let best = cur | 0;
  for (const x of hist) { const b = by[x.tier | 0]; if (!b) continue; b.n++; if (x.rank === 1) b.win++; if (x.move === 'up') b.up++; if (x.move === 'down') b.down++; if (x.ps === 'c') b.ch = (b.ch | 0) + 1; if (x.ps === 'r') b.ru = (b.ru | 0) + 1; best = Math.max(best, x.tier | 0, x.to | 0); }
  const last = hist[hist.length - 1]; let n = 0;
  if (last) for (let i = hist.length - 1; i >= 0 && hist[i].d === last.d && hist[i].tier === last.tier; i--) n++;
  const stay = last ? { tier: last.tier, n, name: last.name } : null;
  if (car && car.n >= hist.length) return { leagues: car.n, best: Math.max(best, car.best | 0), by: car.by.map(x => Object.assign({}, x)), stay, w: car.w, l: car.l, t: car.t, rd: car.rd }; /* 통산은 따로 센 값(기록 줄은 최근 200리그만) */
  return { leagues: hist.length, best, by, stay, w: hist.reduce((a, x) => a + (x.w | 0), 0), l: hist.reduce((a, x) => a + (x.l | 0), 0), t: hist.reduce((a, x) => a + (x.t | 0), 0), rd: hist.reduce((a, x) => a + (x.rd | 0), 0) };
}
/* 통산 칸(외부 검수 11-17: 기록 줄이 200리그로 잘리면 통산·최고 단계·배지가 줄어들던 것). 리그마다 한 줄씩 더하고, 예전 저장은 처음 한 번 남은 기록 줄로 만든다 */
export function ulCareerAdd(car, x) { const c = car || { v: 1, n: 0, by: UL_TIERS.map(() => ({ n: 0, win: 0, up: 0, down: 0 })), best: 0, w: 0, l: 0, t: 0, rd: 0, bg: [] };
  const b = c.by[x.tier | 0]; if (b) { b.n++; if (x.rank === 1) b.win++; if (x.move === 'up') b.up++; if (x.move === 'down') b.down++; if (x.ps === 'c') b.ch = (b.ch | 0) + 1; if (x.ps === 'r') b.ru = (b.ru | 0) + 1; } /* 우승·준우승(포스트시즌, 사용자 11-18): 정규 1위(win)와 따로 */
  c.n++; c.best = Math.max(c.best | 0, x.tier | 0, x.to | 0); for (const f of ['w', 'l', 't', 'rd']) c[f] = (c[f] | 0) + (x[f] | 0); return c; }
export function ulCareerInit(hist, best) { let c = null; for (const x of hist || []) c = ulCareerAdd(c, x); c = c || ulCareerAdd(null, { tier: -1 }); if (!(hist || []).length) c.n = 0; c.best = Math.max(c.best | 0, best | 0); c.bg = ulBadges(hist).filter(x => x.on).map(x => x.k); return c; }
/* 리그 점수: 단계 × 100 + (10 − 순위) × 10. 루키 1위 90 · 마이너 10위 100 · 레전드 1위 490. 십의 자리 = 아래에 둔 팀 수라 단계를 넘어 한 줄로 비교된다 */
export const ulPts = (tier, rank, n) => Math.max(0, Math.min(UL_TIERS.length - 1, tier | 0)) * 100 + Math.max(0, (n || UL_TEAMS) - (rank | 0)) * 10;
/* 래더 시즌: 한국 시간 월요일 0시에 시작하는 2주. 기준 2026-01-12(월): 11.16(월)에 시즌이 바뀐다. 단계는 시즌이 바뀌어도 그대로, 시즌 기록(최고 단계·점수)만 새로 센다 */
export const UL_SEASON_MS = 14 * 864e5, UL_SEASON_0 = Date.UTC(2026, 0, 11, 15);
export function ulSeason(ms) { const n = Math.floor(((ms == null ? Date.now() : ms) - UL_SEASON_0) / UL_SEASON_MS), start = UL_SEASON_0 + n * UL_SEASON_MS;
  const md = t => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`; };
  return { id: 'S' + n, n, start, end: start + UL_SEASON_MS, label: `${md(start)}~${md(start + UL_SEASON_MS - 864e5)}` }; }
export const UL_CAP_FROM = UL_SEASON_0 + 23 * UL_SEASON_MS; /* 연봉 상한 유예 끝(사용자 11-17): S23 시작 = 2026-11-30 0시 한국시간 */
/* 시즌 기록에 리그 하나 더하기(새 객체). s: {id, label, n(리그 수), best(최고 단계: 승격 뒤 단계 포함), top(최고 리그 점수), sum(점수 합), win, up} */
export function ulSeasonAdd(s, sid, label, x) { const o = s && s.id === sid ? Object.assign({}, s) : { id: sid, label, n: 0, best: 0, top: 0, sum: 0, win: 0, up: 0 };
  const p = ulPts(x.tier, x.rank); o.n++; o.best = Math.max(o.best, x.tier | 0, x.to | 0); o.top = Math.max(o.top, p); o.sum += p; if (x.rank === 1) o.win++; if (x.move === 'up') o.up++; if (x.ps === 'c') o.ch = (o.ch | 0) + 1; if (x.ps === 'r') o.ru = (o.ru | 0) + 1; return o; }
/* 배지(칭호): 기록(hist)만으로 정한다. 본게임에는 영향이 없다 */
export const UL_BADGES = Object.freeze([
  ['up1', '첫 승격', '처음으로 승격했습니다.'],
  ['win', '정규 1위', '정규 시즌을 1위로 마쳤습니다.'],
  ['up3', '파죽지세', '세 리그 연달아 승격했습니다.'],
  ['keep5', '장기 집권', '같은 덱으로 같은 단계에서 5리그를 치렀습니다(1부 이상).'],
  ['back', '오뚝이', '강등된 바로 다음 리그에서 다시 승격했습니다.'],
  ['legend', '레전드', '레전드 단계에 올랐습니다.'],
  ['king', '레전드 1위', '레전드 리그 정규 시즌을 1위로 마쳤습니다.'],
  ['champ', '우승', '포스트시즌 결승에서 이겼습니다.'],
  ['kingc', '레전드 우승', '레전드 리그 포스트시즌에서 우승했습니다.'],
]);
export function ulBadges(hist, car) { hist = hist || []; const got = new Set((car && car.bg) || []); let run = 0, keep = 0; /* 통산 칸에 받아 둔 배지는 기록 줄이 잘려도 남는다 */
  hist.forEach((x, i) => { const pv = hist[i - 1];
    if (x.move === 'up') { got.add('up1'); run++; if (run >= 3) got.add('up3'); if (pv && pv.move === 'down') got.add('back'); } else run = 0;
    if (x.rank === 1) { got.add('win'); if ((x.tier | 0) === UL_TIERS.length - 1) got.add('king'); }
    if (x.ps === 'c') { got.add('champ'); if ((x.tier | 0) === UL_TIERS.length - 1) got.add('kingc'); } /* 3연전 리그 포스트시즌(사용자 11-18) */
    if ((x.to | 0) === UL_TIERS.length - 1 || (x.tier | 0) === UL_TIERS.length - 1) got.add('legend');
    keep = pv && pv.d === x.d && pv.tier === x.tier ? keep + 1 : 1; if (keep >= 5 && (x.tier | 0) >= 2) got.add('keep5'); });
  return UL_BADGES.map(([k, n, d]) => ({ k, n, d, on: got.has(k) })); }
/* ===== 래더 v2(사용자 11-17 "디테일한 데이터 뽑아보게해 계속적으로 우리선수나 래더 선수구성이나 등"): 선수 누적 기록·팀 시즌 기록·덱 구성(메타)·미션·CSV =====
   모두 게임 상태(G)를 모르는 순수 함수. 저장(G.uld)에는 묶음 합계만 둔다(선수 120명 × 시즌·단계 칸 24개까지). 서버 v1 메타 집계(worker/v1/ladder.js)도 같은 함수를 쓴다 */
export const UL_BF = Object.freeze(['g', 'pa', 'ab', 'h', 'd', 'tr', 'hr', 'bb', 'hbp', 'sf', 'rbi', 'r', 'sb', 'so']);
/* hbp is appended: existing packed pitching columns retain their positions. */
export const UL_PF = Object.freeze(['g', 'gs', 'outs', 'h', 'bb', 'so', 'r', 'er', 'hr', 'w', 'l', 'sv', 'hbp', 'hld']); /* hld(홀드)도 끝에 붙였다(래더 기록 세분화 11-18): 예전 칸은 0 */
const UL_PF_HBP = 13; /* 사구(hbp)까지 있는 칸 길이: 이보다 짧으면 볼넷·사구가 합쳐진 예전 칸 */
export const UL_PS_MAX = 120, UL_SPLIT_MAX = 24, UL_OPP_MAX = 60;
const arrOf = (o, F) => F.map(f => +(o && o[f]) || 0), objOf = (a, F) => { const o = {}; F.forEach((f, i) => { o[f] = (a && a[i]) || 0; }); return o; };
const addArr = (a, b) => { for (let i = 0; i < b.length; i++) a[i] = (a[i] || 0) + (b[i] || 0); return a; };
const sidN = s => +String(s || '').slice(1) || 0;
/* 리그 하나의 우리 선수 기록 더하기. ps: G.uld.ps(고쳐 쓴다). x: {sid(시즌), tier, lid(리그 번호), P:[{id,name,pos,isP,age,foreign}], bat:[{id,...UL_BF}], pit:[{id,...UL_PF}]} */
export function ulPsAdd(ps, x) {
  const info = new Map((x.P || []).map(p => [String(p.id), p])), key = `${x.sid}|${x.tier | 0}`;
  const slot = (id, isP) => { id = String(id); const p = info.get(id) || {}; const o = ps[id] || (ps[id] = { n: p.name || '', pos: p.pos || '', P: isP ? 1 : 0, s: {} });
    if (p.name) o.n = p.name; if (p.pos) o.pos = p.pos; if (p.age != null) o.age = p.age; if (p.foreign) o.fr = 1; if (isP) o.P = 1; o.at = x.lid | 0;
    const sp = o.s[key] || (o.s[key] = {}); if (p.name && sp.nm == null) { sp.nm = p.name; sp.ps = p.pos || ''; if (p.age != null) sp.ag = p.age; }
    else if (sp.nm != null) { if (!sp.ps && p.pos) sp.ps = p.pos; if (sp.ag == null && p.age != null) sp.ag = p.age; } /* 예전에 빈 포지션으로 남은 칸은 기록 때 값으로 채운다(검수 11-17 #182) */
    sp.l = x.lid | 0; return sp; }; /* sp.l: 이 칸에 마지막으로 더한 리그 번호(가장 최근 칸 고르기, #180) */ /* 그 시즌·단계 칸에 그때 이름·포지션·나이(외부 검수 11-17 #48: 지난 시즌 줄이 지금 값으로 바뀌던 것) */
  for (const b of x.bat || []) { const s = slot(b.id, 0); s.b = addArr(s.b || UL_BF.map(() => 0), arrOf(b, UL_BF)); }
  for (const p of x.pit || []) { const s = slot(p.id, 1); if (s.p && s.p.length < UL_PF_HBP || p.bbMixed) s.pm = 1; s.p = addArr(s.p || UL_PF.map(() => 0), arrOf(p, UL_PF)); }
  /* 한도: 시즌 칸은 오래된 시즌부터, 선수는 가장 오래 안 나온 선수부터 뺀다 */
  for (const id in ps) { const S = ps[id].s, ks = Object.keys(S); if (ks.length > UL_SPLIT_MAX) ks.sort((a, b) => sidN(a.split('|')[0]) - sidN(b.split('|')[0])).slice(0, ks.length - UL_SPLIT_MAX).forEach(k => delete S[k]); }
  const ids = Object.keys(ps); if (ids.length > UL_PS_MAX) ids.sort((a, b) => (ps[a].at || 0) - (ps[b].at || 0)).slice(0, ids.length - UL_PS_MAX).forEach(id => delete ps[id]);
  return ps;
}
const r3 = x => Math.round(x * 1000) / 1000, r2 = x => Math.round(x * 100) / 100;
export function ulBatRates(t) { const ab = t.ab || 0, ob = ab + (t.bb || 0) + (t.hbp || 0) + (t.sf || 0), tb = (t.h || 0) + (t.d || 0) + 2 * (t.tr || 0) + 3 * (t.hr || 0);
  const obp = ob ? ((t.h || 0) + (t.bb || 0) + (t.hbp || 0)) / ob : 0, slg = ab ? tb / ab : 0, pa = t.pa || 0;
  /* 래더 기록 세분화(구단주 11-18): BB%(볼넷+사구 ÷ 타석) · K%(삼진 ÷ 타석) · 루타 */
  return { avg: ab ? r3(t.h / ab) : 0, obp: r3(obp), slg: r3(slg), ops: r3(obp + slg), tb, bbp: pa ? r3(((t.bb || 0) + (t.hbp || 0)) / pa) : null, kp: pa ? r3((t.so || 0) / pa) : null }; }
export function ulPitRates(t) { const o = t.outs || 0; return { ip: `${Math.floor(o / 3)}${o % 3 ? '.' + (o % 3) : ''}`, ipn: o / 3, era: o ? r2((t.er || 0) * 27 / o) : null, whip: o && !t.bbMixed ? r2(((t.h || 0) + (t.bb || 0)) * 3 / o) : null, k9: o ? r2((t.so || 0) * 27 / o) : null,
  bb9: o && !t.bbMixed ? r2(((t.bb || 0) + (t.hbp || 0)) * 27 / o) : null, hr9: o ? r2((t.hr || 0) * 27 / o) : null }; }
/* FIP 비슷한 값(래더 기록 세분화 11-18): (13×피홈런 + 3×(볼넷+사구) − 2×탈삼진) ÷ 이닝 + 리그 상수(리그 ERA에 맞춘다). 예전 칸(볼넷·사구 합침)도 합으로 쓴다 */
export const ulFipRaw = t => { const ip = (t.outs || 0) / 3; return ip ? (13 * (t.hr || 0) + 3 * ((t.bb || 0) + (t.hbp || 0)) - 2 * (t.so || 0)) / ip : null; };
export function ulFipC(lg) { const raw = ulFipRaw(lg), ip = (lg.outs || 0) / 3; return raw == null || !ip ? 3.1 : (lg.er || 0) * 9 / ip - raw; }
export const ulFip = (t, c) => { const raw = ulFipRaw(t); return raw == null ? null : r2(raw + (c == null ? 3.1 : c)); };
/* 표 줄: kind 'b'(타자)·'p'(투수), f: {season:'S12'|'', tier:-1|0~4, pos:''|'C'|…|'SP'|'RP'}. 줄마다 시즌별 나눔(splits)도 붙인다 */
export function ulPsRows(ps, kind, f) {
  f = f || {}; const k = kind === 'p' ? 'p' : 'b', F = k === 'p' ? UL_PF : UL_BF, rate = k === 'p' ? ulPitRates : ulBatRates, out = [];
  /* 검수 11-17 #180·#181·#182: 포지션·나이는 그 시즌·단계 칸에 남긴 그때 값으로 본다(지금 값 X). 타자 포지션 거르기도 칸마다(그 시즌 포수였던 기록만 포수로).
     칸에 포지션이 비어 있으면(예전 저장: 리그 중 덱에서 뺀 선수) 선수 칸 값으로 메운다(읽을 때만, 저장은 그대로) */
  const isNewer = (a, b) => { if (!b) return true; for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; }; /* [리그 번호, 시즌, 단계] 큰 쪽이 최근 */
  for (const id in ps || {}) { const o = ps[id], tot = F.map(() => 0), by = {}, byT = {}, snapS = {}, snapT = {}, mixS = {}, mixT = {}; let last = null, mixed = false;
    for (const sk in o.s) { const [sid, t] = sk.split('|'); if (f.season && sid !== f.season) continue; if (f.tier != null && f.tier >= 0 && +t !== +f.tier) continue; const c = o.s[sk], a = c[k]; if (!a) continue;
      const sn = { name: c.nm || o.n || '', pos: c.ps || o.pos || '', age: c.ag != null ? c.ag : o.age };
      if (k === 'b' && f.pos && sn.pos !== f.pos) continue;
      const unknown = k === 'p' && (!!c.pm || a.length < UL_PF_HBP); if (unknown) { mixed = true; mixS[sid] = true; mixT[sk] = true; }
      addArr(tot, a); addArr(by[sid] || (by[sid] = F.map(() => 0)), a); byT[sk] = a; snapT[sk] = sn;
      const rk = [c.l | 0, sidN(sid), +t]; if (!snapS[sid] || isNewer(rk, snapS[sid].rk)) snapS[sid] = { sn, rk }; if (!last || isNewer(rk, last.rk)) last = { sn, rk }; }
    if (!tot[0]) continue; const t = objOf(tot, F); if (mixed) t.bbMixed = true; const cur = last ? last.sn : { pos: o.pos, age: o.age }, pos = k === 'p' ? (t.gs * 2 >= t.g ? 'SP' : 'RP') : cur.pos;
    if (k === 'p' && f.pos && f.pos !== pos) continue;
    out.push(Object.assign({ id, name: o.n, pos, age: cur.age, fr: o.fr ? 1 : 0, at: o.at || 0 }, t, rate(t),
      { splits: Object.keys(by).sort((a, b) => sidN(b) - sidN(a)).map(sid => { const x = objOf(by[sid], F); if (mixS[sid]) x.bbMixed = true; return Object.assign({ sid }, snapS[sid].sn, x, rate(x)); }),
        tsplits: Object.keys(byT).sort((a, b) => sidN(b.split('|')[0]) - sidN(a.split('|')[0]) || +a.split('|')[1] - +b.split('|')[1]).map(sk => { const [sid, t] = sk.split('|'), x = objOf(byT[sk], F); if (mixT[sk]) x.bbMixed = true; return Object.assign({ sid, tier: +t }, snapT[sk], x, rate(x)); }) })); } /* 시즌·단계별 나눔(CSV 단계 열, #51): 칸마다 그 칸의 포지션·나이(#181) */
  return out;
}
/* 팀 시즌 칸(ulSeasonAdd 확장): 승·패·무·득점·실점·강등·순위 합. 예전 칸에 없는 값은 0으로 본다 */
export function ulSeasonAdd2(s, sid, label, x) { const o = ulSeasonAdd(s, sid, label, x), was = s && s.id === sid ? s : {};
  for (const f of ['w', 'l', 't', 'rs', 'ra']) o[f] = (was[f] || 0) + (x[f] || 0); o.dn = (was.dn || 0) + (x.move === 'down' ? 1 : 0); o.rk = (was.rk || 0) + (x.rank | 0); return o; }
/* 시즌 미션(이번 시즌 기록만으로 정한다: 따로 저장하지 않는다) */
export function ulMissions(seas, hist, sid, tier) {
  tier = tier | 0; const S = seas && seas.id === sid ? seas : { n: 0, up: 0, win: 0, top: 0, best: 0 }, H = (hist || []).filter(x => x.s === sid), top = UL_TIERS.length - 1, goal = Math.min(top, tier + 1), pts = tier * 100 + 70;
  return [
    { k: 'play', n: '리그 3번 치르기', cur: Math.min(3, S.n | 0), goal: 3 },
    { k: 'top3', n: '3위 안에 들기', cur: Math.min(1, H.filter(x => x.rank <= 3).length), goal: 1 },
    { k: 'plus', n: '승률 5할 넘긴 리그 2번', cur: Math.min(2, H.filter(x => (x.w || 0) > (x.l || 0)).length), goal: 2 },
    tier >= top ? { k: 'up', n: '레전드 리그 우승', cur: Math.min(1, H.filter(x => (x.tier | 0) === top && x.rank === 1).length), goal: 1 } /* 레전드에서 1위 한 리그만(외부 검수 11-17 #41) */ : { k: 'up', n: `${ulTierName(goal)} 승격`, cur: (S.best | 0) >= goal ? 1 : 0, goal: 1 },
    { k: 'pts', n: `리그 점수 ${pts}점`, cur: Math.min(pts, S.top | 0), goal: pts },
  ].map(m => Object.assign(m, { done: m.cur >= m.goal }));
}
/* ---- 덱 구성(메타) ---- 선수 OVR은 본게임 종합 능력(ovr)과 같은 식, 표시 척도(dv) */
export const ulPOvr = p => dv(cupPOvr(p)); /* 화면 척도 선수 OVR(내부 식은 cup.mjs cupPOvr = 엔진 ovr()) */
export const UL_POS = Object.freeze(['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH']);
export const UL_ARCH = Object.freeze({ pow: '거포형', con: '교타형', spd: '기동력형', def: '수비형', sp: '선발 왕국', pen: '불펜 야구', bal: '균형형' });
/* 갈래별 기준(표시 척도, 리그 평균 수준 덱·AI 덱 15개로 맞춤 11-17). 덱 성향 = 기준보다 가장 크게 앞선 갈래(3 미만이면 균형형) */
export const UL_ARCH_BASE = Object.freeze({ pow: 63, con: 62, spd: 64, def: 67, sp: 69, pen: 63 });
export const UL_OVR_BK = Object.freeze([50, 55, 60, 65, 70, 75]); /* 칸: ~49 · 50~54 · … · 75~ */
export const UL_AGE_BK = Object.freeze([25, 29, 33]); /* ~24 · 25~28 · 29~32 · 33~ */
const bk = (v, B) => { let i = 0; while (i < B.length && v >= B[i]) i++; return i; };
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
export function ulDeckMeta(e) {
  if (!e || !Array.isArray(e.P)) return null; const P = new Map(e.P.map(p => [p.id, p])), ok = p => p && p.r && !(p.injOut > 0);
  const L = (e.ln || []).map(([id, pos]) => [P.get(id), pos]).filter(x => x[0] && x[0].r), pos = {};
  for (const [p, k] of L) pos[k] = ulPOvr(p);
  const rot = (e.rot || []).map(id => P.get(id)).filter(ok), pen = (e.pen || []).map(id => P.get(id)).filter(ok), R = k => mean(L.map(x => x[0].r[k] || 0));
  const pf = { pow: dv(R('pow')), con: dv(R('con')), spd: dv(R('spd')), def: dv(mean(L.filter(x => x[1] !== 'DH').map(x => x[0].r.def || 0))),
    sp: dv(mean(rot.map(p => p.r.stf * .45 + p.r.ctl * .4 + p.r.sta * .15))), pen: dv(mean(pen.map(p => p.r.stf * .55 + p.r.ctl * .45).sort((a, b) => b - a).slice(0, 5))) };
  let a = 'bal', best = 2.99; for (const k in UL_ARCH_BASE) { const d = (pf[k] || 0) - UL_ARCH_BASE[k]; if (d > best) { best = d; a = k; } }
  const age = [0, 0, 0, 0]; for (const p of e.P) age[bk(p.age || 0, UL_AGE_BK)]++;
  const o = e.ovr && typeof e.ovr === 'object' ? e.ovr : {};
  return { v: 1, t: o.t | 0, p: o.p | 0, b: o.b | 0, pos, sp: Math.round(mean(rot.map(ulPOvr))), rp: Math.round(mean(pen.map(ulPOvr).sort((x, y) => y - x).slice(0, 5))), fr: e.P.filter(p => p.foreign).length, n: e.P.length, age, aa: Math.round(mean(e.P.map(p => p.age || 0)) * 10) / 10, pf, a };
}
/* 여러 덱 구성 → 집계: 평균·분포(OVR 칸)·외국인 비율·나이 분포·덱 성향 수 */
export function ulMetaAgg(list) {
  list = (list || []).filter(x => x && x.v); const n = list.length;
  const dist = vals => { vals = vals.filter(v => v > 0); const h = UL_OVR_BK.map(() => 0).concat(0); for (const v of vals) h[bk(v, UL_OVR_BK)]++; return { avg: Math.round(mean(vals) * 10) / 10, h }; };
  const pos = {}; for (const k of UL_POS) pos[k] = dist(list.map(x => x.pos && x.pos[k]));
  const age = [0, 0, 0, 0]; for (const x of list) (x.age || []).forEach((c, i) => { if (i < 4) age[i] += c || 0; });
  const arch = {}; for (const k in UL_ARCH) arch[k] = 0; for (const x of list) if (x.a in arch) arch[x.a]++;
  const pf = {}; for (const k in UL_ARCH_BASE) pf[k] = Math.round(mean(list.map(x => (x.pf && x.pf[k]) || 0)) * 10) / 10;
  const pl = list.reduce((s, x) => s + (x.n || 0), 0);
  return { n, t: dist(list.map(x => x.t)), p: dist(list.map(x => x.p)), b: dist(list.map(x => x.b)), sp: dist(list.map(x => x.sp)), rp: dist(list.map(x => x.rp)), pos,
    fr: pl ? Math.round(list.reduce((s, x) => s + (x.fr || 0), 0) / pl * 1000) / 1000 : 0, frDeck: Math.round(mean(list.map(x => x.fr || 0)) * 10) / 10, age, aa: Math.round(mean(list.map(x => x.aa || 0)) * 10) / 10, arch, pf };
}
/* CSV 한 덩어리(엑셀에서 한글이 깨지지 않게 화면이 앞에 BOM을 붙인다). cols: [[키 또는 함수, 제목], …] */
/* 칸 앞이 = + - @ 탭·CR이면 엑셀이 식으로 읽는다(외부 검수 11-17 #42): 숫자가 아닌 글이면 ' 를 붙인다(음수 득실 같은 숫자는 그대로) */
export function ulCsv(rows, cols) { const q = v => { let s = v == null ? '' : String(v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.map(c => q(c[1])).join(','), ...(rows || []).map(r => cols.map(c => q(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(','))].join('\r\n'); }
/* 예전 저장(G.uld v1) → v2: 선수 기록(ps)·상대 기록(opp) 칸을 만들고, 마지막 리그 결과의 승패를 기록 줄에 채운다. 여러 번 해도 같다(난수 없음) */
export function ulMigrate(U) {
  if (!U || typeof U !== 'object' || (U.v | 0) >= 2) return U;
  U.ps = U.ps && typeof U.ps === 'object' ? U.ps : {}; U.opp = U.opp && typeof U.opp === 'object' ? U.opp : {}; U.hist = Array.isArray(U.hist) ? U.hist : [];
  const L = U.last, h = U.hist[U.hist.length - 1];
  if (L && h && h.w == null && h.rank === L.rank && h.tier === L.tier) { const me = (L.stand || []).find(x => x.kind === 'me'); Object.assign(h, { w: L.w | 0, l: L.l | 0, t: L.t | 0, pts: L.pts != null ? L.pts : ulPts(L.tier, L.rank) }); if (me && me.diff != null) h.rd = me.diff; }
  U.v = 2; return U;
}
/* ===== 래더 v3(사용자 11-17 "레더랑 대회 쪽 유아이랑 시스템 제대로 더 개선해야하고", "컴프매처럼 좀 재미있게") =====
   매일·주간 목표: 한국시간 날·주(월요일 0시 시작)마다 정해지는 목표 3개씩. 진척은 리그 기록(hist의 ts)만으로 센다(따로 저장하지 않음).
   목표를 다 채우면 도장 하나(G.uld.gl: 날·주마다 한 번). 보상은 꾸미기뿐: 단계 문장 테두리(동·은·금)와 칭호. 재화·능력치 보상은 없다(구단주 조건) */
export const UL_DAY = 864e5, UL_KST = 9 * 36e5;
export const ulDayId = ms => Math.floor(((ms == null ? Date.now() : ms) + UL_KST) / UL_DAY);
export const ulWeekId = ms => Math.floor(((ms == null ? Date.now() : ms) + UL_KST - 4 * UL_DAY) / (7 * UL_DAY)); /* 1970-01-05(월) 0시가 0주 */
const cnt = f => H => H.filter(f).length;
const UL_DPOOL = [
  ['plus', '5할 넘긴 리그 1번', cnt(x => (x.w | 0) > (x.l | 0)), 1], ['top5', '5위 안에 들기', cnt(x => x.rank <= 5), 1], ['rd10', '득실 +10 넘긴 리그 1번', cnt(x => (x.rd | 0) >= 10), 1],
  ['play2', '리그 2번 끝내기', H => H.length, 2], ['top3', '3위 안에 들기', cnt(x => x.rank <= 3), 1], ['safe', '강등 없이 리그 2번', cnt(x => x.move !== 'down'), 2], ['w15', '한 리그 15승', cnt(x => (x.w | 0) >= 15), 1],
];
/* 오늘 목표: 첫째는 늘 '리그 1번 끝내기', 나머지 둘은 날 번호로 고른다(누구나 같은 날 같은 목표) */
export function ulDailyGoals(hist, now) {
  const d = ulDayId(now), H = (hist || []).filter(x => x && x.ts && ulDayId(x.ts) === d), n = UL_DPOOL.length, a = d % n, b = (a + 1 + (Math.floor(d / n) % (n - 1))) % n;
  return [['play1', '리그 1번 끝내기', X => X.length, 1], UL_DPOOL[a], UL_DPOOL[b === a ? (a + 1) % n : b]].map(([k, t, f, goal]) => { const cur = Math.min(goal, f(H)); return { k, n: t, cur, goal, done: cur >= goal }; });
}
/* 이번 주 목표: 리그 5번 · 3위 안 3번 · 승격 1번(레전드면 레전드 3위 안) */
/* 검수 11-17 #184: 목표는 그 주 처음 단계로 고정한다 — 이번 주 첫 리그 기록의 단계(= 주가 시작될 때 단계). 이번 주 기록이 없으면 지금 단계.
   (주중에 레전드로 올라가면 마지막 목표가 '레전드 3위 안'으로 바뀌어 받은 도장이 다시 미완료로 보이던 것. 저장 칸 없이 기록 줄로 정해 예전 저장도 그대로 맞다) */
export function ulWeeklyGoals(hist, now, tier) {
  const w = ulWeekId(now), H = (hist || []).filter(x => x && x.ts && ulWeekId(x.ts) === w), top = UL_TIERS.length - 1;
  if (H.length && H[0].tier != null) tier = H[0].tier;
  return [['play5', '리그 5번 끝내기', H.length, 5], ['top3x3', '3위 안 3번', cnt(x => x.rank <= 3)(H), 3],
    (tier | 0) >= top ? ['up', '레전드 3위 안', cnt(x => (x.tier | 0) === top && x.rank <= 3)(H), 1] : ['up', '승격 1번', cnt(x => x.move === 'up')(H), 1]]
    .map(([k, t, c, goal]) => ({ k, n: t, cur: Math.min(goal, c), goal, done: c >= goal }));
}
/* 리그가 끝날 때 한 번: 오늘·이번 주 목표를 다 채웠으면 도장(날·주마다 한 번). {gl(새 칸), day, week} */
export function ulGoalsTick(gl, hist, now, tier) {
  const g = Object.assign({ ds: 0, ws: 0, dd: -1, wd: -1 }, gl || {}), d = ulDayId(now), w = ulWeekId(now); let day = false, week = false;
  if (g.dd !== d && ulDailyGoals(hist, now).every(x => x.done)) { g.ds++; g.dd = d; day = true; }
  if (g.wd !== w && ulWeeklyGoals(hist, now, tier).every(x => x.done)) { g.ws++; g.wd = w; week = true; }
  return { gl: g, day, week };
}
/* 꾸미기: 도장 점수(매일 1 · 주간 3)로 문장 테두리, 도장 수로 칭호 */
export const UL_FRAMES = Object.freeze([[0, ''], [3, '동 테두리'], [10, '은 테두리'], [25, '금 테두리']]);
export const UL_GTITLES = Object.freeze([['d1', '첫 도장', g => g.ds >= 1], ['w1', '주간 완주', g => g.ws >= 1], ['d7', '개근 단장', g => g.ds >= 7], ['w4', '한 달 완주', g => g.ws >= 4], ['d30', '래더 장인', g => g.ds >= 30]]);
export function ulCosmetic(gl) {
  const g = Object.assign({ ds: 0, ws: 0 }, gl || {}), sc = g.ds + g.ws * 3; let f = 0; UL_FRAMES.forEach(([m], i) => { if (sc >= m) f = i; });
  const nx = UL_FRAMES[f + 1]; return { score: sc, frame: f, frameName: UL_FRAMES[f][1], next: nx ? { need: nx[0] - sc, name: nx[1] } : null, titles: UL_GTITLES.map(([k, n, t]) => ({ k, n, on: !!t(g) })) };
}
/* ===== 3연전 리그(사용자 11-18, docs/design/ladder-series-2026-11-18.md): 정규 9라운드(라운드마다 모든 덱이 다른 상대와 3연전, 팀당 27경기) → 상위 4팀 포스트시즌 =====
   준결승 1위-4위·2위-3위 3전 2선승, 결승 5전 3선승. 승강은 정규 순위 그대로. 아래는 모두 G를 모르는 순수 함수(난수 없음) */
export const UL_PS_SEEDS = 4, UL_PS_BEST = Object.freeze({ sf: 3, f: 5 });
export const UL_PS_PTS = Object.freeze({ c: 30, r: 10 }); /* 리그 점수 보너스(화면·기록용, 승강과 무관): 우승 +30 · 준우승 +10 */
export const UL_PS_NAME = Object.freeze({ c: '우승', r: '준우승', s: '4강' });
/* 포스트시즌 대진: 정규 순위 키 4개 → [준결승1(1v4), 준결승2(2v3), 결승(승자끼리, 높은 시드가 a)] */
export function ulPsBracket(seeds) { const S = (seeds || []).slice(0, UL_PS_SEEDS); if (S.length < UL_PS_SEEDS) return null;
  return [{ id: 'SF1', k: 'sf', a: S[0], b: S[3], best: UL_PS_BEST.sf }, { id: 'SF2', k: 'sf', a: S[1], b: S[2], best: UL_PS_BEST.sf }, { id: 'F', k: 'f', a: null, b: null, best: UL_PS_BEST.f }]; }
/* 결승 짝: 두 준결승 승자. 시드가 높은(정규 순위가 앞선) 팀이 a(1·3·5차전 홈) */
export function ulPsFinal(seeds, w1, w2) { const i = k => seeds.indexOf(k); return i(w1) <= i(w2) ? [w1, w2] : [w2, w1]; }
/* 시리즈 승자: games [[a점수, b점수], ...], best → 'a' | 'b' | null(아직) */
export function ulPsWin(games, best) { const need = Math.floor(best / 2) + 1; let a = 0, b = 0; for (const g of games || []) { if (g[0] > g[1]) a++; else if (g[1] > g[0]) b++; } return a >= need ? 'a' : b >= need ? 'b' : null; }
/* 피타고리안 기대 승률(지수 1.83) */
export const ulPyth = (rs, ra) => rs + ra > 0 ? Math.pow(rs, 1.83) / (Math.pow(rs, 1.83) + Math.pow(ra, 1.83)) : 0.5;
/* 예상 성적(A-3 "덱 전력 체감"): 두 덱 OVR(총) 차 d → 한 경기 승리 확률 1/(1+10^(−d/27)) (10 차이 ≈ 70%). 팀마다 상대 9팀과 3경기씩 더한 예상 승수, 그 순서가 예상 순위 */
export const UL_EXP_K = 27;
export const ulWinP = (a, b) => 1 / (1 + Math.pow(10, -((+a || 0) - (+b || 0)) / UL_EXP_K));
export function ulExpect(ovrs, games) { const n = (ovrs || []).length, gp = games || 3, w = ovrs.map((o, i) => { let s = 0; for (let j = 0; j < n; j++) if (j !== i) s += gp * ulWinP(o, ovrs[j]); return Math.round(s * 10) / 10; });
  const ord = w.map((x, i) => i).sort((a, b) => w[b] - w[a] || (+ovrs[b] || 0) - (+ovrs[a] || 0) || a - b), rank = w.map(() => 0); ord.forEach((i, k) => { rank[i] = k + 1; }); return { w, rank }; }
/* 최근 흐름: 경기 결과 줄(1 승 · −1 패 · 0 무, 오래된 것부터) → 최근 5경기, 연속 기록 */
export function ulForm(res) { const L = res || [], l5 = L.slice(-5); let n = 0; const last = L[L.length - 1];
  if (last != null) for (let i = L.length - 1; i >= 0 && L[i] === last; i--) n++;
  return { l5, strk: last == null ? '' : `${n}${last > 0 ? '연승' : last < 0 ? '연패' : '무'}`, run: last == null ? 0 : last > 0 ? n : last < 0 ? -n : 0 }; }
/* 개인 순위 규정(27경기에 맞춤): 규정 타석 = 경기 × 3.1, 규정 이닝 = 경기 × 1.0 */
export const ulQualPa = g => Math.round((g || 27) * 3.1), ulQualOuts = g => Math.round((g || 27) * 3);


/* ===== 래더 v4 자동 등록(구단주 11-18, docs/design/ladder-v4-2026-11-18.md §1) =====
   모든 유저의 지금 구단 1군을 래더 덱으로 자동 등록한다. 갱신: 하루 한 번(그날 처음 켜거나 날짜를 넘길 때)과 시즌이 끝날 때, 바뀐 게 없으면 올리지 않는다.
   이름: 닉네임을 정하지 않았으면 '구단명#4자리 태그'(단장 이름은 쓰지 않는다). 아래는 G·화면을 모르는 순수 함수 */
export const UL_TAG_LEN = 4, UL_NICK_MAX = 12;
/* '구단명#태그': 닉네임 한도(12자) 안에 태그가 늘 들어가게 구단명을 줄인다. 구단명이 쓸 수 없으면 '구단' */
export function ulAutoName(club, tag) {
  const t = String(tag == null ? '' : tag).replace(/\D/g, '').padStart(UL_TAG_LEN, '0').slice(-UL_TAG_LEN);
  let c = [...cupName(String(club || '').replace(/#/g, ''))].slice(0, UL_NICK_MAX - UL_TAG_LEN - 1).join('').trim();
  if ([...c].length < 2 || cupBadName(c)) c = '구단';
  return c + '#' + t;
}
/* 보이는 이름: 직접 정한 닉네임(set) → 그것, 아니면 자동 이름 */
export const ulShowName = (nick, set, club, tag) => set && nick ? String(nick) : ulAutoName(club, tag);
/* 자동 갱신을 지금 할지. A = 이 저장의 자동 등록 상태 {day(마지막으로 본 날), h(올린 덱 해시), alb(본 시즌 종료 앨범 번호), pend(못 올려 기다림)}.
   → {due(지금 볼 차례), why('first'|'season'|'pend'|'day'|''), upload(올릴 것: 덱이 바뀌었거나 기다리던 것), day} */
export function ulAutoDue(A, now, h, alb) {
  A = A || {}; const day = ulDayId(now), season = !!alb && alb !== (A.alb || 0);
  const why = !A.day ? 'first' : season ? 'season' : A.pend ? 'pend' : A.day !== day ? 'day' : '';
  return { due: !!why, why, day, upload: !!why && (h !== A.h || !!A.pend) };
}
/* 직접 '지금 덱으로 다시 등록': 하루 한 번(한국시간 날짜) */
export const ulManOk = (A, now) => true; /* owner 12-02: re-register the deck freely; the server still caps changed decks at UL_REG_DAY (20) a day. Was once per Korean day (A.man) */
