/* Ladder v5 server (owner 12-19, worker/v1/lad5.js): registration under the salary cap, challenge tickets, Elo moves (defender half),
   repeat decay, weekly close with champion and soft reset, carry-over of old tier decks, public answers without account ids, reports, old KV writes closed. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { setup, deck, hasSqlite } = require('../lib/topdecks-fixture.cjs');
const root = path.resolve(__dirname, '../..');
const dbTest = (name, fn) => test(name, { skip: hasSqlite ? false : 'node:sqlite 없음' }, fn);
const C = import(path.join(root, 'src/core/lad5.mjs'));
const DAY = 864e5;
const sq = (DB, q, ...a) => DB._sqlite.prepare(q).all(...a);
const pubOf = (DB, id) => sq(DB, 'SELECT pub FROM l5_rate WHERE player_id = ?', id)[0]?.pub;
const strong = name => { const e = deck(name); for (const p of e.P) { if (p.isP) { p.r.stf = 70; p.r.ctl = 68; } else { p.r.con = 68; p.r.pow = 70; p.r.eye = 66; } } e.ovr = { t: 72, p: 72, b: 72 }; return e; };
const secretsOut = (o, P, why) => { const s = JSON.stringify(o); for (const p of P) { assert.ok(!s.includes(p.id), why + ': 계정 id'); assert.ok(!s.includes(p.token), why + ': 토큰'); } assert.ok(!/p[0-9a-f]{16}/.test(s), why + ': p+16hex 없음'); };
async function three() {
  const S = await setup(), a = await S.mk('도전자', 1), b = await S.mk('수비수', 2), c = await S.mk('구경꾼', 3);
  for (const [p, n] of [[a, '도전팀'], [b, '수비팀'], [c, '구경팀']]) assert.equal((await S.put(p, deck(n)))._s, 200);
  return Object.assign(S, { a, b, c });
}
/* v6: the server picks opponents (POST /l5/match); these score tests need a known opponent, so they take a ticket through the test-only _l5TicketVs (same issue path) */
const LW = import(path.join(root, 'worker/v1/lad5.js'));
const ticket = async (S, p, pub) => Object.assign({ _s: 200 }, await (await LW)._l5TicketVs(S.DB, p.id, pub, S.clock.now));
const play = async (S, p, pub, sa, sb, extra = {}) => { const t = await ticket(S, p, pub); assert.equal(t._s, 200, JSON.stringify(t)); S.clock.now += 11e3;
  return S.J('POST', '/api/v1/l5/result', Object.assign({ ticket: t.ticket, sa, sb, inn: sa === sb ? 12 : 9, eng: 'abc1234' }, extra), p.A); };

dbTest('[12-19 래더 v5] 등록: 연봉 상한을 넘으면 넘은 금액과 함께 막고, 상한 안 덱은 점수 1000으로 시작하며 다시 등록해도 점수가 남는다', async () => {
  const S = await setup(), a = await S.mk('상한', 1);
  const big = deck('비싼팀'); for (const p of big.P) p.sal = 700;
  const j = await S.put(a, big); assert.equal(j._s, 400); assert.equal(j.error, 'over_cap'); assert.equal(j.cap.over, 700 * 24 - 14397); assert.match(j.errors[0], /샐러리캡보다 2,403만 원/);
  assert.equal((await S.put(a, deck('싼팀')))._s, 200);
  assert.equal(sq(S.DB, 'SELECT score FROM l5_rate WHERE player_id = ?', a.id)[0].score, 1000);
  S.DB._sqlite.prepare('UPDATE l5_rate SET score = 1130 WHERE player_id = ?').run(a.id);
  const e2 = deck('싼팀'); e2.desc = '<b>투수 왕국</b>\u200b 입니다'; e2.plan = { tac: { st: 2, bu: 9 }, pc: 300, lnR: 'x' };
  assert.equal((await S.put(a, e2))._s, 200);
  const r = sq(S.DB, 'SELECT score, pub FROM l5_rate WHERE player_id = ?', a.id)[0]; assert.equal(r.score, 1130, '다시 등록해도 점수 유지'); assert.match(r.pub, /^d[0-9a-f]{12}$/);
  const body = JSON.parse(sq(S.DB, 'SELECT body FROM decks WHERE player_id = ?', a.id)[0].body);
  assert.match(body.desc, /투수 왕국/); assert.ok(!/[<>\u200b]/.test(body.desc), '소개 글 정리');
  assert.deepEqual([body.plan.tac.st, body.plan.tac.bu, body.plan.pc, body.plan.lnR], [2, 1, undefined, undefined], '작전 정리');
});
dbTest('[12-19 래더 v5] 점수: 도전권으로만 결과를 받고, 공격 쪽은 K×(결과−기대), 수비 쪽은 절반, 같은 도전권·빠른 연속·말이 안 되는 점수는 거절', async () => {
  const S = await three(), { a, b } = S, L = await C, pb = pubOf(S.DB, b.id);
  S.DB._sqlite.prepare('UPDATE l5_rate SET score = 900 WHERE player_id = ?').run(b.id);
  const t = await ticket(S, a, pb); assert.equal(t._s, 200);
  assert.equal(t.win, L.l5Delta(1000, 900, 1, 0).a); assert.equal(t.lose, L.l5Delta(1000, 900, 0, 0).a); secretsOut(t, [a, b, S.c], '도전권');
  assert.equal(t.e.P.length, 24); assert.ok(!('wid' in t.e) && !('cup' in t.e), '덱은 허용 목록만');
  assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: t.ticket, sa: 50, sb: 1, inn: 9 }, a.A)).error, 'implausible');
  assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: t.ticket, sa: 3, sb: 3, inn: 9 }, a.A)).error, 'implausible', '9회 무승부 없음');
  assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: 't' + '0'.repeat(24), sa: 3, sb: 1, inn: 9 }, a.A)).error, 'bad_ticket');
  assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: t.ticket, sa: 3, sb: 1, inn: 9 }, S.c.A)).error, 'bad_ticket', '남의 도전권');
  const r = await S.J('POST', '/api/v1/l5/result', { ticket: t.ticket, sa: 3, sb: 1, inn: 9, la: [0, 0, 0, 0, 0, 0, 0, 0, 3], lb: [1, 0, 0, 0, 0, 0, 0, 0, 0], box: {}, eng: 'abc1234' }, a.A);
  assert.equal(r._s, 200, JSON.stringify(r)); const d = L.l5Delta(1000, 900, 1, 0); assert.equal(r.d, d.a); assert.equal(r.dopp, d.b); assert.equal(r.score, 1000 + d.a); assert.equal(r.opp_score, 900 + d.b);
  assert.ok(Math.abs(d.b) <= Math.ceil(Math.abs(d.a) / 2), '수비 쪽은 절반');
  assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: t.ticket, sa: 3, sb: 1, inn: 9 }, a.A))._s, 409, '같은 도전권 두 번 없음');
  const g = sq(S.DB, 'SELECT * FROM l5_games')[0]; assert.equal(g.seed, t.ticket); assert.equal(g.eng, 'abc1234'); assert.ok(g.ha && g.hb, '덱 버전'); assert.equal(g.cb, 1, '역전승');
  const t2 = await ticket(S, a, pb); assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: t2.ticket, sa: 3, sb: 1, inn: 9 }, a.A))._s, 429, '10초 안 연속 제출');
  /* a win over a lower deck gains less than a win over a higher deck */
  assert.ok(L.l5Delta(1000, 800, 1, 0).a < L.l5Delta(1000, 1200, 1, 0).a);
});
dbTest('[12-19 래더 v5] 같은 상대 반복: 24시간 안 세 번째 경기부터 변동이 크게 준다', async () => {
  const S = await three(), { a, b } = S, pb = pubOf(S.DB, b.id), L = await C;
  const ds = []; for (let i = 0; i < 4; i++) ds.push((await play(S, a, pb, 5, 1)).f);
  assert.deepEqual(ds, [1, 1, L.L5_REPEAT_F, L.L5_REPEAT_F]);
  S.clock.now += DAY; assert.equal((await play(S, a, pb, 5, 1)).f, 1, '24시간 뒤 다시 전부');
});
dbTest('[12-19 래더 v5] 주간 마감: 다음 주 첫 요청이 지난주 1위를 우승으로 남기고 상위 10을 저장, 모든 점수를 1000 쪽으로 절반 당긴다', async () => {
  const S = await three(), { a, b, c } = S, L = await C;
  await play(S, a, pubOf(S.DB, b.id), 4, 2); await play(S, c, pubOf(S.DB, a.id), 0, 3);
  const before = new Map(sq(S.DB, 'SELECT player_id, score FROM l5_rate').map(r => [r.player_id, r.score]));
  const wk = L.l5Week(S.clock.now), top = (await S.J('GET', '/api/v1/l5/board')).top; assert.equal(top[0].pub, pubOf(S.DB, a.id));
  S.clock.now = L.l5WeekRange(wk + 1).start + 1000;
  const bd = await S.J('GET', '/api/v1/l5/board'); assert.equal(bd.week, wk + 1); assert.equal(bd.top.length, 3, '새 주도 등록 덱 전체(old 0 -> new 3: 12-19 순위표는 경기 안 한 덱도 0승 0패로 나온다)'); assert.ok(bd.top.every(r => r.w + r.l + r.t === 0), '새 주는 0승 0패'); assert.equal(bd.n, 0, '우승 후보(이번 주 1경기 이상)는 아직 0');
  assert.equal(bd.champ.pub, pubOf(S.DB, a.id)); assert.equal(bd.champ.name, '도전팀'); assert.equal(bd.champ.nickname, '도전자');
  const h = await S.J('GET', '/api/v1/l5/hist'); assert.equal(h.champs.length, 1); assert.deepEqual([h.champs[0].w, h.champs[0].l], [2, 0]);
  const wk10 = await S.J('GET', '/api/v1/l5/hist?week=' + wk); assert.equal(wk10.top.length, 3, '그 주 경기한 덱만 순위(v6: 방어 경기도 셈, 예전 2 -> 3)'); 
  const sn = await S.J('GET', `/api/v1/l5/snap/${wk}/1`); assert.equal(sn._s, 200); assert.equal(sn.e.name, '도전팀');
  for (const [id, s] of before) assert.equal(sq(S.DB, 'SELECT score FROM l5_rate WHERE player_id = ?', id)[0].score, L.l5Soft(s), '절반 당기기');
  assert.equal(sq(S.DB, 'SELECT titles FROM l5_rate WHERE player_id = ?', a.id)[0].titles, 1);
  await S.J('GET', '/api/v1/l5/board'); assert.equal(sq(S.DB, 'SELECT titles FROM l5_rate WHERE player_id = ?', a.id)[0].titles, 1, '마감은 한 번만');
  secretsOut([bd, h, wk10, sn], [a, b, c], '우승 기록');
});
dbTest('[12-19 래더 v5] 공개 응답(순위·덱·검색·기록·상대·옛 순위표)에 계정 id·토큰·신고자 정보가 없고, 신고는 관리자만 본다', async () => {
  const S = await three(), { a, b, c } = S, pa = pubOf(S.DB, a.id);
  await play(S, b, pa, 2, 1);
  assert.equal((await S.J('POST', '/api/v1/l5/report', { pub: pa, why: '편집 의심' }, c.A))._s, 200);
  const out = [await S.J('GET', '/api/v1/l5/board'), await S.J('GET', '/api/v1/l5/deck/' + pa), await S.J('GET', '/api/v1/l5/search?q=' + encodeURIComponent('팀')),
    await S.J('GET', '/api/v1/l5/hist'), await S.J('GET', '/api/v1/l5/me', null, c.A), await S.J('GET', '/api/v1/ladder/opponents?n=9', null, c.A),
    await S.J('GET', '/api/v1/ladder/leaderboard?tier=all'), await S.J('GET', '/api/v1/ladder/feed'), await S.J('GET', '/api/v1/l5/me', null, b.A)];
  for (const o of out) assert.equal(o._s, 200, JSON.stringify(o).slice(0, 200));
  secretsOut(out, [a, b, c], '공개 응답'); assert.ok(!JSON.stringify(out).includes('편집 의심'), '신고 내용 없음'); assert.ok(!JSON.stringify(out[1]).includes('구경꾼'), '신고자 없음');
  const dk = out[1]; assert.equal(dk.pub, pa); assert.equal(dk.src.edited, false); assert.equal(typeof dk.scout, 'string'); assert.equal(dk.recent.length, 1);
  const ad = await S.J('GET', '/api/v1/admin/l5/reports', null, S.AK); assert.equal(ad.reports[0].pid, a.id); assert.deepEqual(ad.reports[0].why, ['편집 의심']);
  assert.equal((await S.J('GET', '/api/v1/admin/l5/reports'))._s, 401);
  assert.equal((await S.J('PUT', '/api/v1/admin/hide', { pid: a.id, hide: 1 }, S.AK))._s, 200); assert.equal((await S.J('GET', '/api/v1/l5/deck/' + pa))._s, 404, '숨긴 덱');
});
dbTest('[12-19 래더 v5] 덱 분석: 6축 백분위가 등록 덱 분포로 계산되고, 태그·가성비가 규칙대로, 기대 승률이 Elo 식과 같다', async () => {
  const S = await setup(), L = await C, P = [];
  for (let i = 0; i < 9; i++) { const p = await S.mk('유저' + i, 10 + i); P.push(p); assert.equal((await S.put(p, deck('평범' + i)))._s, 200); }
  const top = await S.mk('강자', 30); const e = strong('강팀'); for (const p of e.P) p.sal = 300; assert.equal((await S.put(top, e))._s, 200);
  const pt = pubOf(S.DB, top.id), dk = await S.J('GET', '/api/v1/l5/deck/' + pt); assert.equal(dk._s, 200);
  const rows = sq(S.DB, 'SELECT ax, ovr FROM l5_rate'); const sorted = k => rows.map(r => JSON.parse(r.ax)[k]).sort((x, y) => x - y);
  for (const [k] of L.L5_AX) assert.equal(dk.tops[k], L.l5Top(L.l5Pct(dk.axes[k], sorted(k))), '백분위 ' + k);
  assert.equal(dk.tops.pow, 5, '10개 중 혼자 높으면 상위 5%'); assert.equal(dk.decks, 10);
  assert.deepEqual(dk.tags, L.l5Tags(dk.tops, dk.value)); assert.ok(dk.tags.includes('가성비'), '연봉 50%로 최상위 전력'); assert.ok(dk.tags.length <= 2);
  assert.equal(dk.value.r, Math.round(7200 / 14397 * 1000) / 1000); assert.match(dk.value.text, /샐러리캡의 50%로 상위 \d+% 전력/);
  assert.equal(dk.aces.b.id != null && dk.aces.p.id != null, true);
  const plain = await S.J('GET', '/api/v1/l5/deck/' + pubOf(S.DB, P[0].id)); assert.ok(!plain.tags.includes('가성비'), '평범한 덱은 태그 없음');
  assert.equal(L.l5Expect(1000, 1200), 1 / (1 + Math.pow(10, 200 / 400)));
  const rc = await S.J('POST', '/api/v1/l5/match', {}, P[0].A); assert.equal(rc._s, 200); assert.equal(rc.exp, Math.round(L.l5Expect(rc.me.score, rc.opp.score) * 1000) / 1000, 'v6: 추천 목록 대신 매칭 기대 승률');
});
dbTest('[12-19 래더 v5] 옛 단계 덱 옮기기: 덱마다 1000+25×단계로 한 번만, 예전 KV 래더는 덮어쓰기·지우기를 받지 않는다', async () => {
  const S = await setup(), a = await S.mk('옛유저', 1);
  assert.equal((await S.put(a, deck('옛덱')))._s, 200);
  S.DB._sqlite.exec("DELETE FROM l5_rate; DELETE FROM meta WHERE k = 'l5_seed'; UPDATE decks SET tier = 3");
  (await import(path.join(root, 'worker/v1/lad5.js')))._l5Reset();
  await S.J('GET', '/api/v1/l5/board'); assert.equal(sq(S.DB, 'SELECT score FROM l5_rate WHERE player_id = ?', a.id)[0].score, 1075);
  S.DB._sqlite.prepare('UPDATE l5_rate SET score = 1200').run(); (await import(path.join(root, 'worker/v1/lad5.js')))._l5Reset();
  await S.J('GET', '/api/v1/l5/board'); assert.equal(sq(S.DB, 'SELECT score FROM l5_rate')[0].score, 1200, '다시 옮기지 않음');
  const kv = new Map(); S.env.SAVE_KV = { async get(k) { return kv.get(k) ?? null; }, async getWithMetadata(k) { return { value: kv.get(k) ?? null, metadata: null }; }, async put(k, v) { kv.set(k, v); }, async delete(k) { kv.delete(k); }, async list() { return { keys: [], list_complete: true }; } };
  for (const [m, p] of [['PUT', '/api/ladder/deck'], ['PUT', '/api/ladder/tier'], ['DELETE', '/api/ladder/deck/w0000000000000001']]) { const r = await S.H(m, p, { wid: 'w0000000000000001', tier: 0, e: deck() }); assert.equal(r.status, 410, m + ' ' + p); }
  assert.equal(kv.size, 0);
});
test('[12-19 래더 v5] 스키마: migrations/0013_lad5.sql + 0014_lad6.sql + 0015_lad6_board.sql이 worker/v1/lad5.js L5_SQL과 같다', async () => {
  const fs = require('node:fs'), { L5_SQL } = await import(path.join(root, 'worker/v1/lad5.js'));
  const body = ['0013_lad5.sql', '0014_lad6.sql', '0015_lad6_board.sql'].flatMap(f => fs.readFileSync(path.join(root, 'migrations', f), 'utf8').split('\n').filter(l => l && !l.startsWith('--')));
  assert.deepEqual(body, L5_SQL.map(q => q.replace(/\n\s+/g, ' ') + ';'));
});
/* ---- v6 (owner 12-19): server matching, ladder plan, replays, defence games on the board ---- */
dbTest('[12-19 래더 v6] 매칭: 서버가 점수 창 안에서 seed로 결정적으로 고르고, 최근 상대·같은 저장·숨김·신고 덱은 뺀다', async () => {
  const S = await setup(), L = await C, P = [];
  for (let i = 0; i < 8; i++) { const p = await S.mk('단장' + i, 20 + i); P.push(p); assert.equal((await S.put(p, deck('팀' + i)))._s, 200); }
  const twin = await S.mk('부계정', 20); assert.equal((await S.put(twin, deck('부캐팀')))._s, 200); /* same save (wid) as P[0] */
  const sc = [1000, 1010, 1030, 1045, 1300, 1500, 990, 1700];
  P.forEach((p, i) => S.DB._sqlite.prepare('UPDATE l5_rate SET score = ? WHERE player_id = ?').run(sc[i], p.id)); S.DB._sqlite.prepare('UPDATE l5_rate SET score = 1001 WHERE player_id = ?').run(twin.id);
  const m = await S.J('POST', '/api/v1/l5/match', {}, P[0].A); assert.equal(m._s, 200, JSON.stringify(m)); secretsOut(m, [...P, twin], '매칭');
  assert.equal(m.match.step, 50); assert.equal(m.match.n, 4, '±50 안 4개(1010·1030·1045·990), 같은 저장 덱 빠짐');
  assert.ok([1010, 1030, 1045, 990].includes(m.opp.score)); assert.ok(m.e && m.mine && m.seed === m.ticket, '상대 덱·내 덱·seed');
  const W = await LW, again = await W.matchFor(S.DB, { id: P[0].id }, S.clock.now, m.ticket); assert.equal((await again.json()).opp.pub, m.opp.pub, '같은 seed = 같은 상대');
  /* hidden, reported and recent decks drop out; the window widens */
  assert.equal((await S.J('PUT', '/api/v1/admin/hide', { pid: P[1].id, hide: 1 }, S.AK))._s, 200);
  assert.equal((await S.J('POST', '/api/v1/l5/report', { pub: pubOf(S.DB, P[2].id), why: '편집' }, P[0].A))._s, 200);
  S.clock.now += 11e3; const t = await ticket(S, P[0], pubOf(S.DB, P[3].id)); S.clock.now += 11e3;
  assert.equal((await S.J('POST', '/api/v1/l5/result', { ticket: t.ticket, sa: 3, sb: 2, inn: 9 }, P[0].A))._s, 200);
  S.clock.now += 11e3; const m2 = await S.J('POST', '/api/v1/l5/match', {}, P[0].A); assert.equal(m2._s, 200);
  assert.equal(m2.match.step, 800, '숨김·내가 신고·최근 상대를 빼면 ±400까지 2개뿐이라 ±800으로 넓힌다'); assert.equal(m2.match.n, 4);
  assert.ok([6, 4, 5, 7].map(i => pubOf(S.DB, P[i].id)).includes(m2.opp.pub), '남은 990·1300·1500·1700 가운데');
  const pick = L.l5MatchPick([{ k: 'x', pub: 'd000000000001', score: 1000 }], { k: 'me', score: 1000, recent: ['x'] }, 's'); assert.equal(pick.relaxed, true, '남은 덱이 최근 상대뿐이면 다시 허용');
});
dbTest('[12-19 래더 v6] 직접 지목 도전과 추천 목록은 410으로 거절한다', async () => {
  const S = await three(), { a, b } = S;
  const r = await S.J('POST', '/api/v1/l5/challenge', { pub: pubOf(S.DB, b.id) }, a.A); assert.equal(r._s, 410); assert.equal(r.error, 'direct_off');
  assert.equal((await S.J('GET', '/api/v1/l5/rec', null, a.A))._s, 410);
  assert.equal(sq(S.DB, 'SELECT COUNT(*) AS n FROM l5_tickets')[0].n, 0, '도전권 없음');
});
dbTest('[12-19 래더 v6] 래더 작전 저장: 등록 덱에만 저장되고 경기에 쓰는 필드(타순·로테이션·불펜 역할)가 바뀌며, 연봉 상한을 넘으면 막는다', async () => {
  const S = await three(), { a, b } = S;
  const e0 = JSON.parse(sq(S.DB, 'SELECT body FROM decks WHERE player_id = ?', a.id)[0].body), bats = e0.ln.map(x => x[0]), pits = e0.P.filter(p => p.isP).map(p => p.id);
  const lnR = e0.ln.map((x, i) => [bats[(i + 1) % 9], e0.ln.find(y => y[0] === bats[(i + 1) % 9])[1]]);
  const plan = { tac: { st: 2, bu: 0 }, lnR, rot: [pits[4], pits[3], pits[2], pits[1], pits[0]], pen: { cl: pits[6], su: [pits[7]], lr: pits[5] }, pc: 95 };
  const r = await S.J('POST', '/api/v1/l5/plan', { plan }, a.A); assert.equal(r._s, 200, JSON.stringify(r)); secretsOut(r, [a, b, S.c], '작전 저장');
  const e = JSON.parse(sq(S.DB, 'SELECT body FROM decks WHERE player_id = ?', a.id)[0].body);
  assert.deepEqual(e.ln, lnR); assert.deepEqual(e.rot, plan.rot); assert.equal(e.pen[0], pits[6]); assert.equal(e.bp[pits[6]], 'cl'); assert.equal(e.bp[pits[5]], 'lr'); assert.equal(e.pen[e.pen.length - 1], pits[5]);
  assert.deepEqual([e.plan.tac.st, e.plan.tac.bu, e.plan.pc], [2, 0, 95]); assert.notEqual(e.h, e0.h, '해시 다시 계산');
  const me = await S.J('GET', '/api/v1/l5/me', null, a.A); assert.deepEqual(me.e.ln, lnR); assert.ok(me.plan.includes('도루 적극'));
  S.DB._sqlite.prepare('UPDATE decks SET body = ? WHERE player_id = ?').run(JSON.stringify(Object.assign(e, { P: e.P.map(p => Object.assign(p, { sal: 900 })) })), a.id);
  const over = await S.J('POST', '/api/v1/l5/plan', { plan }, a.A); assert.equal(over._s, 400); assert.equal(over.error, 'over_cap', '저장할 때도 연봉 상한 검사');
});
dbTest('[12-19 래더 v6] 지난 경기: 두 덱(해시)·seed·엔진·요약이 남아 다시 계산할 수 있고, 두 당사자만 연다', async () => {
  const S = await three(), { a, b, c } = S;
  const m = await S.J('POST', '/api/v1/l5/match', {}, a.A); S.clock.now += 11e3;
  const r = await S.J('POST', '/api/v1/l5/result', { ticket: m.ticket, sa: 4, sb: 2, inn: 9, la: [0, 0, 1, 0, 0, 3, 0, 0, 0], lb: [0, 2, 0, 0, 0, 0, 0, 0, 0], eng: 'abc1234', sum: { w: '김승리', l: '이패전', sv: '박세이브', mvp: '<b>최타자</b>', spa: '선발A', spb: '선발B' } }, a.A);
  assert.equal(r._s, 200); assert.ok(r.id > 0, '경기 번호');
  const g = await S.J('GET', '/api/v1/l5/game/' + r.id, null, a.A); assert.equal(g._s, 200); secretsOut(g, [a, b, c], '지난 경기');
  assert.equal(g.seed, m.ticket); assert.equal(g.eng, 'abc1234'); assert.deepEqual(g.a.e, m.mine); assert.deepEqual(g.b.e, m.e, '그때 덱 그대로');
  assert.deepEqual([g.sum.w, g.sum.sv], ['김승리', '박세이브']); assert.match(g.sum.mvp, /최타자/); assert.ok(!/[<>]/.test(g.sum.mvp), '요약 글 정리'); assert.deepEqual(g.sum.la, [0, 0, 1, 0, 0, 3, 0, 0, 0]);
  const opp = m.opp.pub === pubOf(S.DB, b.id) ? b : c, other = opp === b ? c : b;
  assert.equal((await S.J('GET', '/api/v1/l5/game/' + r.id, null, opp.A)).r, 'L', '상대도 연다(방어 경기 다시 보기)');
  assert.equal((await S.J('GET', '/api/v1/l5/game/' + r.id, null, other.A))._s, 404, '남의 경기는 못 연다');
});
dbTest('[12-19 래더 v6] 방어만 한 덱도 주간 상위 10에 들고, 내 덱에 공격·방어 전적과 자리 비운 사이 방어 결과가 나온다', async () => {
  const S = await three(), { a, b, c } = S, pb = pubOf(S.DB, b.id), t0 = S.clock.now;
  await play(S, a, pb, 1, 4); S.clock.now += 11e3; await play(S, c, pb, 0, 2);
  const bd = await S.J('GET', '/api/v1/l5/board'); const row = bd.top.find(x => x.pub === pb);
  assert.ok(row, '도전 0회, 방어 2승인 덱이 순위에'); assert.equal(row.rank, 1); assert.deepEqual([row.w, row.l, row.streak], [2, 0, 2]); assert.deepEqual(row.last10, ['W', 'W']);
  const me = await S.J('GET', '/api/v1/l5/me?since=' + t0, null, b.A); assert.equal(me.rank, 1);
  assert.deepEqual([me.sides.att.n, me.sides.def.n, me.sides.def.w, me.sides.def.l], [0, 2, 2, 0]); assert.ok(me.sides.def.d > 0, '방어 점수 변동 합');
  assert.deepEqual([me.away.n, me.away.w, me.away.l], [2, 2, 0]); assert.equal(me.away.d, me.sides.def.d);
  assert.equal(me.games.filter(g => g.role === 'b').length, 2); assert.ok(me.games.every(g => g.id > 0), '방어 경기도 다시 보기 번호');
});
/* ---- 12-19 순위표 (owner "쭉 떠야지 1위부터", "본인 순위 쪽"): every registered deck, 50 a page; the title still needs a game this week ---- */
dbTest('[12-19 래더 순위] 이번 주 순위는 경기 안 한 덱까지 점수순 1위부터 50개씩 쪽으로 나오고, 내 순위는 그 표의 순위이며, 우승은 1경기 이상 덱만', async () => {
  const S = await setup(), L = await C, P = [];
  for (let i = 0; i < 56; i++) { const p = await S.mk('단장' + i, 10 + i); assert.equal((await S.put(p, deck('덱' + i)))._s, 200); P.push(p); }
  /* scores: deck i = 2000 - 10 i (deck 0 top), deck 7 ties deck 6 (older row first), deck 55 hidden */
  P.forEach((p, i) => S.DB._sqlite.prepare('UPDATE l5_rate SET score = ? WHERE player_id = ?').run(i === 7 ? 2000 - 60 : 2000 - 10 * i, p.id));
  S.DB._sqlite.prepare('UPDATE players SET hidden = 1 WHERE id = ?').run(P[55].id);
  const order = sq(S.DB, 'SELECT r.pub FROM l5_rate r JOIN players p ON p.id = r.player_id WHERE p.hidden = 0 ORDER BY r.score DESC, r.created ASC, r.player_id ASC').map(r => r.pub);
  assert.equal(order.length, 55);
  const b1 = await S.J('GET', '/api/v1/l5/board'); secretsOut(b1, P, '순위표 1쪽');
  assert.deepEqual([b1.total, b1.page, b1.pages, b1.per, b1.top.length], [55, 1, 2, 50, 50], '등록 덱 전체를 50개씩');
  assert.deepEqual(b1.top.map(r => r.pub), order.slice(0, 50)); assert.deepEqual(b1.top.map(r => r.rank), order.slice(0, 50).map((_, i) => i + 1));
  assert.ok(b1.top.every(r => r.w === 0 && r.l === 0 && r.t === 0), '경기 안 한 덱도 0승 0패로'); assert.equal(b1.n, 0, '우승 후보는 아직 없음');
  assert.ok(!b1.top.some(r => r.pub === pubOf(S.DB, P[55].id)), '숨긴 덱은 빠짐');
  const b2 = await S.J('GET', '/api/v1/l5/board?page=2'); assert.deepEqual(b2.top.map(r => r.rank), [51, 52, 53, 54, 55]); assert.deepEqual(b2.top.map(r => r.pub), order.slice(50));
  assert.equal((await S.J('GET', '/api/v1/l5/board?page=99')).page, 2, '없는 쪽은 마지막 쪽으로');
  const low = P[53], me = await S.J('GET', '/api/v1/l5/me', null, low.A); secretsOut(me, P, '내 덱');
  assert.equal(me.rank, order.indexOf(me.pub) + 1, '내 순위 = 표의 순위'); assert.ok(me.rank > 50);
  /* the top deck never plays; deck 3 wins one game -> the week's title goes to a deck with a game this week */
  await play(S, P[3], pubOf(S.DB, P[54].id), 5, 0);
  const wk = L.l5Week(S.clock.now); assert.equal((await S.J('GET', '/api/v1/l5/board')).n, 2, '우승 후보 = 이번 주 경기한 덱(공격·방어)');
  S.clock.now = L.l5WeekRange(wk + 1).start + 1000;
  const nb = await S.J('GET', '/api/v1/l5/board'); assert.equal(nb.champ.pub, pubOf(S.DB, P[3].id), '0경기 1위 덱이 우승하지 않음');
  assert.equal(nb.total, 55, '새 주에도 전체 덱');
});
