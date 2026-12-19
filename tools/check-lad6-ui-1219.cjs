/* Ladder v6 screen check (owner 12-19): the real Worker on a fake D1, 14 other GMs with decks from this world's clubs, one finished week (champion)
   and games this week (all opponents picked by the server, POST /l5/match). In the browser: register my deck, 내 덱 배치도 (depth chart), 선수단 table
   and a player sheet, 작전 (change the batting order and save it; the career plan stays), 대전 시작 -> pre-game (both depth charts) -> text relay ->
   result with score change -> a past game computed again from the stored decks and seed, 주간 순위 table and last week's champion, a public deck page.
   Checks: no account id or token in any ladder answer the screen got, no direct challenge request, PC 1366x768 has no page scroll, 390px has no
   horizontal overflow. Use: bash build.sh, then SHOT=artifacts/lad6-1219/lad6 node tools/check-lad6-ui-1219.cjs (CHROMIUM_EXECUTABLE_PATH may be needed) */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { makeD1, hasSqlite } = require('./lib/d1-shim.cjs');
if (!hasSqlite) { console.log('래더 v5 화면 점검 건너뜀: node:sqlite 없음'); process.exit(0); }
const { chromium } = require('playwright');
const DAY = 864e5;
(async () => {
  const { handle } = await import(require('url').pathToFileURL(path.resolve(__dirname, '../worker/index.js')).href);
  const DB = makeD1(), env = { CUP_ADMIN: 'test-admin', DB }, html = fs.readFileSync(path.resolve(__dirname, '../index.html'));
  const clock = { t: Date.now() - 7 * DAY };
  const call = async (method, p, body, h = {}) => { clock.t += 11e3; const r = await handle(new Request('http://seed.local' + p, { method, body: body == null ? undefined : JSON.stringify(body), headers: Object.assign({ 'CF-Connecting-IP': h.ip || '10.0.0.1', 'Content-Type': 'application/json' }, h.auth ? { Authorization: h.auth } : {}) }), env, clock.t); return r.json(); };
  const seen = [];
  const server = http.createServer(async (q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return r.end(html); }
    if (!q.url.startsWith('/api/')) { r.writeHead(404); return r.end(); }
    const body = await new Promise(ok => { const c = []; q.on('data', x => c.push(x)); q.on('end', () => ok(Buffer.concat(c))); });
    if (/\/api\/v1\/l5\//.test(q.url)) clock.t = Math.max(Date.now(), clock.t) + 11e3; /* page requests: keep the 10 s result gap without waiting */
    const res = await handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body }), env, Math.max(Date.now(), clock.t + 1000));
    const buf = Buffer.from(await res.arrayBuffer()); if (/\/api\/v1\/l5\//.test(q.url)) seen.push({ url: q.url, status: res.status, text: buf.toString('utf8') });
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(buf);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  assert.ok((await call('POST', '/api/v1/admin/migrate', null, { auth: 'Bearer test-admin' })).ok);
  const shot = process.env.SHOT || ''; if (shot) fs.mkdirSync(path.dirname(path.resolve(shot)), { recursive: true });
  let b, p, errs = []; try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' }); p = await b.newPage(); await p.setViewportSize({ width: 1366, height: 768 });    p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
    await p.goto(url); await p.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0); await p.waitForFunction(() => typeof newGame === 'function' && UI.title === true, null, { timeout: 90000 });
    await p.evaluate(() => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false; A.go('uld:mine'); });
    /* other GMs: this world's other clubs, payroll scaled under the cap (test data only) */
    const decks = await p.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => { const C = FrontOfficeCore; let e = cupEntryNow({ tid: (G.user + k) % 10, name: '구단' + k, plan: 1 }); e = C.ulSlim(e);
      let n = 0; while (!C.l5Cap(e).ok && n++ < 40) for (const q of e.P) q.sal = Math.floor(q.sal * 0.92); e.ovr = cupOvr(e); e.h = C.cupEntryHash(e); return e; }));
    const nick = ['번개손', '야구천재', '불펜장인', '홈런공장', '느림보', '수비요정', '도루왕', '마운드킹', '초보단장', '한밤의단장', '가성비왕', '강철어깨', '빅볼', '스몰볼'];
    const others = [];
    for (let i = 0; i < 14; i++) { const ip = '10.7.0.' + (i + 2), j = await call('POST', '/api/v1/player', { nickname: nick[i], platform: 'web' }, { ip }); assert.ok(j.ok, JSON.stringify(j));
      const e = Object.assign({}, decks[i % decks.length], { name: ['청룡', '백호', '주작', '현무', '번개', '태풍', '불꽃', '파도', '산맥', '별빛', '달빛', '새벽', '노을', '바람'][i] + ' ' + (i % 3 === 0 ? '군단' : i % 3 === 1 ? '클럽' : '덱'), desc: ['선발 다섯이 버팁니다', '한 방이면 끝', '뛰는 야구', ''][i % 4] });
      if (i === 10) for (const q of e.P) q.sal = Math.floor(q.sal * 0.6); delete e.h; const auth = 'Bearer ' + j.token;
      const d = await call('PUT', '/api/v1/ladder/deck', { e, tier: 0, man: 1, l5: 1 }, { auth, ip }); assert.ok(d.ok, '덱 ' + i + ' ' + JSON.stringify(d).slice(0, 300));
      const me = await call('GET', '/api/v1/l5/me', null, { auth, ip }); others.push({ auth, ip, pub: me.pub }); }
    /* every seeded game: the server picks the opponent (no direct challenge in v6) */
    const game = async (a, k) => { const t = await call('POST', '/api/v1/l5/match', {}, a); assert.ok(t.ok && t.ticket && t.opp && t.opp.pub && t.match, JSON.stringify(t).slice(0, 200));
      assert.ok(Math.abs(t.opp.score - t.me.score) <= (t.match.step || 1e9), '매칭 범위 밖 상대 ' + JSON.stringify(t.match));
      const sa = (k * 7 + 3) % 8, sb = (k * 5 + 1) % 6; const r = await call('POST', '/api/v1/l5/result', { ticket: t.ticket, sa, sb, inn: sa === sb ? 12 : 9, eng: 'seed', box: {} }, a); assert.ok(r.ok, JSON.stringify(r)); };
    for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) await game(others[i], k * 14 + i);
    clock.t = Date.now() - 600e3;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) await game(others[i], 100 + k * 14 + i);
    /* 12-19 standings: 45 more decks that never play this week, so the table has 2 pages of 50 and shows 0-0 decks */
    for (let i = 0; i < 45; i++) { const ip = '10.7.1.' + (i + 2), j = await call('POST', '/api/v1/player', { nickname: '쉬는단장' + i, platform: 'web' }, { ip }); assert.ok(j.ok, JSON.stringify(j));
      const e = Object.assign({}, decks[i % decks.length], { name: '휴식 ' + i }); delete e.h;
      const d = await call('PUT', '/api/v1/ladder/deck', { e, tier: 0, man: 1, l5: 1 }, { auth: 'Bearer ' + j.token, ip }); assert.ok(d.ok, '쉬는 덱 ' + i + ' ' + JSON.stringify(d).slice(0, 300)); }
    clock.t = Date.now();
    /* 1) 내 덱: register */
    await p.waitForSelector('[data-a="l5Reg"]', { timeout: 30000 });
    await p.fill('input[data-l5in="name"]', '와이번스 v6'); await p.fill('input[data-l5in="desc"]', '타순은 고정, 불펜은 길게 씁니다');
    const pre = await p.evaluate(() => { let x = null, er = ''; try { L5.pv = null; x = l5Preview(); } catch (e) { er = String(e && e.stack || e); } return { cap: x && x.cap, err: x && x.err, er, dis: document.querySelector('[data-a="l5Reg"]').disabled, unemp: G.unemp }; });
    if (!pre.cap) throw new Error('미리보기 실패 ' + JSON.stringify(pre).slice(0, 800));
    if (!pre.cap.ok) { console.log('내 구단 1군이 상한을 넘어 줄입니다(점검용)', pre.cap); await p.evaluate(() => { for (const p of Object.values(G.players)) if (p.team === G.user && p.sal) p.sal = Math.floor(p.sal * 0.7); L5.pv = null; render(); }); }
    await p.click('[data-a="l5Reg"]'); await p.waitForFunction(() => L5.me && L5.me.deck && !L5.busy, null, { timeout: 60000 });
    const fit = async () => p.evaluate(() => { window.scrollTo(0, 9999); return { scroll: scrollY, w: document.documentElement.scrollWidth, vw: innerWidth }; });
    const check = async (name) => { const f = await fit(); assert.equal(f.scroll, 0, name + ': PC 페이지 스크롤 없음 ' + JSON.stringify(f)); assert.ok(f.w <= f.vw, name + ': 가로 넘침 없음'); if (shot) await p.screenshot({ path: shot + '_' + name + '_1366.png' }); };
    /* the ladder depth chart = the career depth chart parts (dc-*) drawn from the deck snapshot */
    const ldc = sel => p.evaluate(sel => { const c = document.querySelector(sel); if (!c) return null; const pos = [...c.querySelectorAll('.dc-cell,.dc-pg,.dc-mnd')]; /* 12-19 third round: the overlap check also covers the pitcher groups and the mound */ const cellN = c.querySelectorAll('.dc-cell').length; /* 12-19 depth chart v2: eight position cells at the real spots (no DH), lineup batting no. on the cards */
      const R = pos.map(x => x.getBoundingClientRect()), pairs = []; R.forEach((a, i) => R.forEach((q, j) => { if (j > i && a.left < q.right - 1 && q.left < a.right - 1 && a.top < q.bottom - 1 && q.top < a.bottom - 1) pairs.push(pos[i].dataset.dcp + '/' + pos[j].dataset.dcp); })), hit = pairs.length > 0;
      return { n: cellN, hit, pairs, h: Math.round((c.querySelector('.dc-fld') || c).getBoundingClientRect().height), per: pos.map(x => x.dataset.dcp + ':' + x.querySelectorAll('.dc-pc').length).join(' '), filled: c.querySelectorAll('.dc-cell .dc-no').length, rot: c.querySelectorAll('.dc-rot .dc-r').length, pen: c.querySelectorAll('.dc-pen .dc-r').length, career: c.querySelectorAll('[data-a="dcPos"],[data-a="player"]').length, sum: (c.querySelector('.ldc-sum') || c.querySelector('.dc-sum'))?.innerText || '' }; }, sel);
    /* 1) 내 덱 배치도 */
    await p.evaluate(() => { A.l5Reload(); }); await p.waitForFunction(() => L5.me && L5.me.e && document.querySelector('.l6-tv'), null, { timeout: 30000 });
    /* 12-19 old .ldc summary (팀 종합·투수·타자) -> the career club-screen header (.l6-tv, 팀 종합·타자·투수 like the career depth chart).
       12-19 third round (owner): old = nine boxes with a DH box (n 9) and the full bullpen list beside the field (pen >= 5); new = eight cells at the real spots, no DH (n 8), and the bullpen core on the field (마무리·셋업·승리조, four) */
    { const d = await ldc('.l6-tv'); assert.ok(d && d.n === 8 && d.filled === 9 && !d.hit && !d.career && d.rot >= 5 && d.pen === 4, '내 덱 배치도 ' + JSON.stringify(d)); assert.match(d.sum, /팀 종합.*타자.*투수.*1군 연봉.*캡/s); }
    await check('mine');
    await p.click('.l6-tv .dc-cell[data-v$=":SS"] .dc-h'); await p.waitForSelector('.dc-sheet .ldc-cand table'); await check('mine_cand'); await p.evaluate(() => { closeSheets(); render(); });
    /* 2) 선수단 표 */
    await p.evaluate(() => A.go('uld:squad')); await p.waitForSelector('.l6-ros table, .l6-tbl');
    { const r = await p.evaluate(() => ({ rows: document.querySelectorAll('.l6-tbl tbody tr').length, th: [...document.querySelectorAll('.l6-tbl thead th')].map(x => x.innerText).join('|') }));
      assert.ok(r.rows >= 10, '선수단 행 ' + JSON.stringify(r)); assert.match(r.th, /선수.*나이.*종합.*잠재/s, '선수단 열 ' + r.th); /* 12-19 career roster header: 이름 -> 선수 */ }
    await check('squad');
    await p.click('.l6-tbl tbody [data-a="l6PSheet"]'); await p.waitForSelector('.lad-ps .pf-topnav'); await check('squad_sheet'); await p.evaluate(() => { closeSheets(); render(); }); /* 12-19 the career player sheet */
    /* 3) 작전: swap the first two batters and save; the career plan must stay */
    await p.evaluate(() => A.go('uld:plan')); await p.waitForSelector('.l6-ptabs');
    const gp0 = await p.evaluate(() => JSON.stringify(G.gplan || null));
    const ord = await p.evaluate(() => { const D = l6PdLoad(); const a = D.plan.lnR[0][0], b = D.plan.lnR[1][0]; A.l6Ord('0:1'); return { a, b }; });
    await check('plan');
    await p.click('[data-a="l6PSave"]'); await p.waitForFunction(() => !L5.busy && L6.pdMsg, null, { timeout: 30000 });
    { const r = await p.evaluate(() => ({ msg: L6.pdMsg, bad: L6.pdBad, ln: L5.me && L5.me.e && L5.me.e.ln.slice(0, 2).map(x => x[0]) }));
      assert.ok(!r.bad && r.ln && r.ln[0] === ord.b && r.ln[1] === ord.a, '작전 저장 ' + JSON.stringify(r)); }
    assert.equal(await p.evaluate(() => JSON.stringify(G.gplan || null)), gp0, '래더 작전 저장이 커리어 경기 운영을 바꿈');
    await p.evaluate(() => A.l6PTab('pit')); await p.waitForTimeout(200); await check('plan_pit');
    await p.evaluate(() => A.l6PTab('tac')); await p.waitForTimeout(200); await check('plan_tac');
    /* 4) 대전 시작 -> 경기 전 -> 문자 중계 -> 결과 */
    await p.evaluate(() => A.go('uld:ch')); await p.waitForSelector('[data-a="l6Find"]');
    assert.equal(await p.evaluate(() => document.querySelectorAll('[data-a="l6Find"]').length), 1, '대전 시작 버튼 하나');
    await check('ch');
    await p.click('[data-a="l6Find"]'); await p.waitForFunction(() => L6.m && (L6.m.st === 'pre' || L6.m.st === 'err'), null, { timeout: 90000 });
    { const m = await p.evaluate(() => ({ st: L6.m.st, msg: L6.m.msg, two: document.querySelectorAll('.l6-two .ldc').length, txt: document.querySelector('.l5x')?.innerText || '' }));
      assert.equal(m.st, 'pre', JSON.stringify(m).slice(0, 300)); assert.equal(m.two, 2, '양 팀 배치도'); assert.match(m.txt, /선발 대결/); assert.match(m.txt, /매칭: 내 점수 ±\d+|매칭: 점수 제한 없음/); }
    { const d = await ldc('.l6-two .l6-side:nth-child(2) .ldc'); assert.ok(d && d.n === 8 && d.filled === 9 && !d.hit, '상대 배치도 ' + JSON.stringify(d)); }
    await check('pre');
    await p.click('[data-a="l6Live"]'); await p.waitForFunction(() => L6.m.step > 12, null, { timeout: 30000 }); await check('live');
    await p.click('.l6-livec [data-a="l6Skip"]'); await p.waitForFunction(() => L6.m.st === 'post' && (L6.m.R || L6.m.rmsg), null, { timeout: 60000 });
    { const r = await p.evaluate(() => ({ R: L6.m.R, msg: L6.m.rmsg, txt: document.querySelector('.l5x')?.innerText || '' }));
      assert.ok(r.R && typeof r.R.d === 'number', '점수 변동 ' + r.msg); assert.match(r.txt, /R\s*H\s*E/); assert.match(r.txt, /승리 .*패전 .*세이브/s); assert.match(r.txt, /다음 대전/); }
    await check('post');
    await p.evaluate(() => A.l6MTab('hl')); await p.waitForTimeout(200); await check('post_hl');
    /* 5) 지난 경기: computed again from the stored decks, seed and engine */
    await p.evaluate(() => { A.l6MClose(); A.l5Reload(); }); await p.waitForFunction(() => L5.me && L5.me.games && L5.me.games.length && document.querySelector('[data-a="l6Game"]'), null, { timeout: 30000 });
    await p.click('[data-a="l6Game"]'); await p.waitForFunction(() => L6.gvSel != null && L6.gv[L6.gvSel] && L6.gv[L6.gvSel].st !== 'loading', null, { timeout: 60000 });
    { const v = await p.evaluate(() => { const V = L6.gv[L6.gvSel]; return { st: V.st, full: V.full, why: V.why, msg: V.msg }; }); assert.ok(v.st === 'ok' && v.full, '지난 경기 다시 계산 ' + JSON.stringify(v)); }
    await check('replay'); await p.evaluate(() => A.l6GClose());
    /* 6) 주간 순위 */
    await p.evaluate(() => A.go('uld:rank')); await p.waitForFunction(() => L5.board && L5.boardSt === 'ok' && document.querySelector('.l6-st'), null, { timeout: 20000 });
    { const B = await p.evaluate(() => ({ rows: document.querySelectorAll('.l6-st')[0].querySelectorAll('tbody tr').length, th: [...document.querySelectorAll('.l6-st')[0].querySelectorAll('thead th')].map(x => x.innerText).join('|'), champ: document.querySelectorAll('.l6-st').length,
        total: L5.board.total, pages: L5.board.pages, first: document.querySelector('.l6-st tbody td').innerText, zero: [...document.querySelectorAll('.l6-st')[0].querySelectorAll('tbody tr')].filter(r => /^0$/.test(r.children[3].innerText) && /^0$/.test(r.children[4].innerText)).length,
        my: (document.querySelector('.l6-myrank') || {}).innerText || '', pager: document.querySelectorAll('.l6-pager').length, rank: L5.me.rank }));
      /* old 10 -> new 50: 12-19 the table lists every registered deck (14 that played + 45 idle + mine = 60), 50 a page */
      assert.equal(B.rows, 50, '한 쪽 50개 ' + JSON.stringify(B)); assert.equal(B.total, 60, '등록 덱 전체 ' + JSON.stringify(B)); assert.equal(B.pages, 2); assert.equal(B.first, '1', '1위부터');
      assert.ok(B.zero > 0, '경기 안 한 덱이 0승 0패로 나옴'); assert.equal(B.pager, 2, '쪽 넘김'); assert.ok(/내 순위/.test(B.my) && B.my.includes(B.rank + '위') && /점수/.test(B.my) && /연승/.test(B.my), '내 순위 줄 ' + JSON.stringify(B));
      assert.match(B.th, /순위.*승.*패.*승률.*점수.*연승.*최근 10경기/s); assert.equal(B.champ, 2, '지난주 우승 표'); }
    await check('rank');
    { const want = Math.ceil((await p.evaluate(() => L5.me.rank)) / 50), other = want === 1 ? 2 : 1;
      await p.evaluate(v => A.l6RPage(String(v)), other); await p.waitForFunction(v => L5.boardSt === 'ok' && L5.board.page === v, other, { timeout: 20000 });
      assert.ok(await p.evaluate(() => !document.querySelector('.l6-st tr.me')), '다른 쪽에는 내 덱 줄 없음');
      await p.click('.l6-myr'); await p.waitForFunction(v => L5.boardSt === 'ok' && L5.board.page === v && document.querySelector('.l6-st tr.me'), want, { timeout: 20000 });
      const r = await p.evaluate(() => { const t = document.querySelector('.l6-st tr.me'), a = t.getBoundingClientRect(), s = t.closest('.l5-body, .ui-scroll').getBoundingClientRect(); return { rank: +t.children[0].innerText, me: L5.me.rank, vis: a.bottom > 0 && a.top < innerHeight }; });
      assert.equal(r.rank, r.me, '내 순위 줄을 누르면 내 덱이 있는 쪽 ' + JSON.stringify(r)); await check('rank_me'); }
    /* 7) 공개 덱 화면: depth chart + roster table, view only */
    await p.click('.l6-st [data-a="l5View"]'); await p.waitForFunction(() => L5.view && L5.dk[L5.view] && L5.dk[L5.view].st === 'ok' && document.querySelector('.l6-tv'), null, { timeout: 20000 });
    { const d = await ldc('.l6-tv'); assert.ok(d && d.n === 8 && d.filled === 9 && !d.hit, '공개 덱 배치도 ' /* 12-19 third round: old 9 boxes with DH -> 8 cells, no DH */ + JSON.stringify(d));
      const t = await p.evaluate(() => document.querySelector('.l6-tv').innerText); assert.ok(!/이 덱과 붙기/.test(t), '덱 화면에 직접 도전 버튼'); assert.ok(await p.evaluate(() => !document.querySelector('[data-a="l5Go"]'))); }
    await check('deck');
    /* no account id or token in any ladder answer; no direct challenge request */
    for (const s of seen) { assert.ok(!/"p[0-9a-f]{16}"/.test(s.text) && !/ft1\./.test(s.text) && !/"(pid|token|email|device|dev)"\s*:/.test(s.text) && !/10\.(0\.0\.1|7\.[01]\.\d+)\b/.test(s.text) /* "ip" is innings pitched in a deck record; look for the seeded addresses instead */, '공개 응답에 계정 id·토큰 없음 ' + s.url); assert.ok(!/l5\/(challenge|rec)\b/.test(s.url), '직접 도전 요청 ' + s.url); }
    console.log('PC 1366x768: 배치도·선수단·작전·대전(경기 전/중/후)·지난 경기·주간 순위·덱 화면 통과, 래더 응답', seen.length, '개에 계정 id 없음');
    /* phone 390 */
    const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(String(e)));
    const ls = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /^fo-net/.test(k)).map(k => [k, localStorage.getItem(k)])));
    await p2.goto(url); await p2.evaluate(ls => { for (const k in ls) localStorage.setItem(k, ls[k]); }, ls);
    await p2.goto(url); await p2.waitForFunction(() => typeof newGame === 'function' && UI.title === true, null, { timeout: 90000 });
    await p2.evaluate(() => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false; A.go('uld:mine'); });
    const c390 = async name => { await p2.waitForTimeout(300); const w = await p2.evaluate(() => ({ w: document.documentElement.scrollWidth, vw: innerWidth })); assert.ok(w.w <= w.vw, name + ' 390 가로 넘침 없음 ' + JSON.stringify(w)); if (shot) await p2.screenshot({ path: shot + '_' + name + '_390.png', fullPage: true }); };
    await p2.waitForSelector('.l6-tv', { timeout: 30000 }); await c390('mine');
    for (const [pg, sel] of [['squad', '.l6-tbl'], ['plan', '.l6-ptabs'], ['rank', '.l6-st'], ['ch', '[data-a="l6Find"]']]) { await p2.evaluate(pg => A.go('uld:' + pg), pg); await p2.waitForSelector(sel, { timeout: 20000 }); await c390(pg); }
    await p2.click('[data-a="l6Find"]'); await p2.waitForFunction(() => L6.m && L6.m.st === 'pre', null, { timeout: 90000 });
    assert.equal(await p2.evaluate(() => [...document.querySelectorAll('.l6-two .l6-side')].filter(x => x.offsetParent).length), 1, '390: 배치도는 한 팀씩');
    await c390('pre'); await p2.click('.l6-sidetab [data-v="b"]'); await c390('pre_opp');
    assert.ok(await p2.evaluate(() => [...document.querySelectorAll('.ldc .dc-cell b')].every(b => parseFloat(getComputedStyle(b).fontSize) <= 14)), '390: 배치도 칸 글자 크기');
    await p2.click('[data-a="l6Live"]'); await p2.waitForFunction(() => L6.m.step > 12, null, { timeout: 30000 }); await c390('live');
    await p2.click('.l6-livec [data-a="l6Skip"]'); await p2.waitForFunction(() => L6.m.st === 'post' && (L6.m.R || L6.m.rmsg), null, { timeout: 60000 }); await c390('post');
    console.log('휴대폰 390: 배치도·선수단·작전·순위·대전(경기 전/중/후) 가로 넘침 없음 통과');
    assert.deepEqual(errs, [], '페이지 오류 없음');
  } catch (e) { if (errs.length) console.error('페이지 오류', errs.slice(0, 3)); try { console.error('화면:', (await p.evaluate(() => document.querySelector('.l5x')?.innerText || '')).slice(0, 300), await p.evaluate(() => [...document.querySelectorAll('nav')].map(n => n.className + ':' + n.innerText.replace(/\s+/g, ' ').slice(0, 160)).join(' || '))); } catch (x) {} throw e; } finally { if (b) await b.close(); server.close(); }
  console.log('래더 v6 화면 점검 통과');
})().catch(e => { console.error(e); process.exit(1); });
