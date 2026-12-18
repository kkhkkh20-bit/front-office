/* Ladder v5 screen check (owner 12-19): the real Worker on a fake D1, 14 other GMs with decks from this world's clubs, one finished week (champion)
   and games this week. In the browser: register my deck (name, intro, cap meter), challenge a recommended deck (one game on this device, result with
   score change), weekly top 10 with my rank, champion history, a public deck page (six axes, scouting line, value, aces, real record, 나와 붙으면).
   Checks: no account id in any v5 answer the screen got, PC 1366x768 has no page scroll, 390px has no horizontal overflow.
   Use: bash build.sh, then SHOT=artifacts/lad5-1219/lad5 node tools/check-lad5-ui-1219.cjs (CHROMIUM_EXECUTABLE_PATH may be needed) */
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
    const res = await handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body }), env, Math.max(Date.now(), clock.t + 1000));
    const buf = Buffer.from(await res.arrayBuffer()); if (/\/api\/v1\/l5\//.test(q.url)) seen.push({ url: q.url, status: res.status, text: buf.toString('utf8') });
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(buf);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  assert.ok((await call('POST', '/api/v1/admin/migrate', null, { auth: 'Bearer test-admin' })).ok);
  const shot = process.env.SHOT || ''; if (shot) fs.mkdirSync(path.dirname(path.resolve(shot)), { recursive: true });
  let b; try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' }); const p = await b.newPage(); await p.setViewportSize({ width: 1366, height: 768 });
    const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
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
    const game = async (a, bb, sa, sb) => { const t = await call('POST', '/api/v1/l5/challenge', { pub: bb.pub }, a); assert.ok(t.ok, JSON.stringify(t).slice(0, 200));
      const r = await call('POST', '/api/v1/l5/result', { ticket: t.ticket, sa, sb, inn: sa === sb ? 12 : 9, eng: 'seed', box: {} }, a); assert.ok(r.ok, JSON.stringify(r)); };
    /* last week: the first clubs win more (a champion), then this week */
    for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const a = others[i], bb = others[(i + 1 + k * 3) % 14]; await game(a, bb, 3 + ((i + k) % 5), (i * 7 + k) % 6); }
    clock.t = Date.now() - 600e3;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) { const a = others[i], bb = others[(i + 5 + k) % 14]; await game(a, bb, (i * 3 + k) % 7, (i + 2 * k) % 5); }
    clock.t = Date.now();
    /* 1) 내 덱: register */
    await p.waitForSelector('[data-a="l5Reg"]', { timeout: 30000 });
    await p.fill('input[data-l5in="name"]', '와이번스 v5'); await p.fill('input[data-l5in="desc"]', '타순은 고정, 불펜은 길게 씁니다');
    const pre = await p.evaluate(() => { let x = null, er = ''; try { L5.pv = null; x = l5Preview(); } catch (e) { er = String(e && e.stack || e); } return { cap: x && x.cap, err: x && x.err, er, dis: document.querySelector('[data-a="l5Reg"]').disabled, unemp: G.unemp }; });
    if (!pre.cap) throw new Error('미리보기 실패 ' + JSON.stringify(pre).slice(0, 800));
    if (!pre.cap.ok) { console.log('내 구단 1군이 상한을 넘어 줄입니다(점검용)', pre.cap); await p.evaluate(() => { for (const p of Object.values(G.players)) if (p.team === G.user && p.sal) p.sal = Math.floor(p.sal * 0.7); L5.pv = null; render(); }); }
    await p.click('[data-a="l5Reg"]'); await p.waitForFunction(() => L5.me && L5.me.deck && !L5.busy, null, { timeout: 60000 });
    const fit = async () => p.evaluate(() => { window.scrollTo(0, 9999); return { scroll: scrollY, w: document.documentElement.scrollWidth, vw: innerWidth }; });
    const check = async (name) => { const f = await fit(); assert.equal(f.scroll, 0, name + ': PC 페이지 스크롤 없음 ' + JSON.stringify(f)); assert.ok(f.w <= f.vw, name + ': 가로 넘침 없음'); if (shot) await p.screenshot({ path: shot + '_' + name + '_1366.png' }); };
    await p.evaluate(() => render()); await p.waitForTimeout(300); await check('mine');
    /* 2) 도전 */
    await p.evaluate(() => A.go('uld:ch')); await p.waitForFunction(() => L5.rec && L5.rec.decks && L5.rec.decks.length >= 3, null, { timeout: 30000 });
    assert.ok(await p.evaluate(() => document.querySelectorAll('.l5-opp').length) >= 3, '추천 상대 3~5');
    await p.click('.l5-opp [data-a="l5Go"]'); await p.waitForFunction(() => L5.play && (L5.play.st === 'done' || L5.play.st === 'err'), null, { timeout: 90000 });
    const P1 = await p.evaluate(() => ({ st: L5.play.st, msg: L5.play.msg, R: L5.play.R, txt: document.querySelector('.l5-res')?.innerText || '' }));
    assert.equal(P1.st, 'done', JSON.stringify(P1).slice(0, 300)); assert.ok(P1.R && typeof P1.R.d === 'number', '점수 변동 ' + P1.msg); assert.match(P1.txt, /내 점수/); assert.match(P1.txt, /R\s*H\s*E/);
    await check('challenge');
    /* 3) 주간 순위 */
    await p.evaluate(() => A.go('uld:rank')); await p.waitForFunction(() => L5.board && L5.boardSt === 'ok', null, { timeout: 20000 });
    const B = await p.evaluate(() => ({ rows: document.querySelectorAll('.l5-top .l5-row').length, mine: document.querySelector('.l5-mine')?.innerText || '', champ: !!document.querySelector('.l5-champ') }));
    assert.equal(B.rows, 10, '상위 10'); assert.match(B.mine, /내 순위/); assert.ok(B.champ, '지난주 우승'); await check('rank');
    /* 4) 우승 기록 */
    await p.evaluate(() => A.go('uld:hist')); await p.waitForFunction(() => L5.hist && L5.histSt === 'ok', null, { timeout: 20000 });
    assert.equal(await p.evaluate(() => L5.hist.champs.length), 1); await p.click('.l5-ht [data-a="l5Week"]'); await p.waitForFunction(() => document.querySelectorAll('.l5-card .l5-row').length >= 5);
    await check('hist');
    /* 5) 공개 덱 화면 */
    await p.evaluate(() => A.go('uld:rank')); await p.waitForSelector('.l5-top .l5-row'); await p.click('.l5-top .l5-row');
    await p.waitForFunction(() => L5.view && L5.dk[L5.view] && L5.dk[L5.view].st === 'ok', null, { timeout: 20000 });
    const D = await p.evaluate(() => ({ t: document.querySelector('.l5x').innerText, radar: !!document.querySelector('.l5-radar .l5-rp'), mine: !!document.querySelector('.l5-radar .l5-rm') }));
    for (const k of ['덱 전력 분석', '상위', '간판 타자', '간판 투수', '실전 성적', '나와 붙으면', '예상 승률', '이 덱과 붙기', '덱 출처', '의심 덱 신고', '타순', '선발', '불펜']) assert.ok(D.t.includes(k), '덱 화면: ' + k);
    assert.ok(D.radar && D.mine, '6축 그래프와 내 덱 겹치기'); await check('deck');
    /* no account id in any v5 answer the screen received */
    for (const s of seen) assert.ok(!/"p[0-9a-f]{16}"/.test(s.text) && !/ft1\./.test(s.text), '공개 응답에 계정 id·토큰 없음 ' + s.url);
    console.log('PC 1366x768: 내 덱·도전·주간 순위·우승 기록·덱 화면 통과, v5 응답', seen.length, '개에 계정 id 없음');
    /* phone 390 */
    const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(String(e)));
    const ls = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /^fo-net/.test(k)).map(k => [k, localStorage.getItem(k)])));
    await p2.goto(url); await p2.evaluate(ls => { for (const k in ls) localStorage.setItem(k, ls[k]); }, ls);
    await p2.goto(url); await p2.waitForFunction(() => typeof newGame === 'function' && UI.title === true, null, { timeout: 90000 });
    await p2.evaluate(() => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false; A.go('uld:rank'); });
    for (const [pg, sel] of [['rank', '.l5-top .l5-row'], ['hist', '.l5-ht'], ['mine', '.l5-card'], ['ch', '.l5-card']]) {
      await p2.evaluate(pg => A.go('uld:' + pg), pg); await p2.waitForSelector(sel, { timeout: 20000 }); await p2.waitForTimeout(400);
      const w = await p2.evaluate(() => ({ w: document.documentElement.scrollWidth, vw: innerWidth })); assert.ok(w.w <= w.vw, pg + ' 390 가로 넘침 없음 ' + JSON.stringify(w)); if (shot) await p2.screenshot({ path: shot + '_' + pg + '_390.png', fullPage: true }); }
    await p2.evaluate(() => A.go('uld:rank')); await p2.waitForSelector('.l5-top .l5-row'); await p2.click('.l5-top .l5-row'); await p2.waitForFunction(() => L5.view && L5.dk[L5.view] && L5.dk[L5.view].st === 'ok', null, { timeout: 20000 }); await p2.waitForTimeout(300);
    { const w = await p2.evaluate(() => ({ w: document.documentElement.scrollWidth, vw: innerWidth })); assert.ok(w.w <= w.vw, '덱 화면 390 가로 넘침 없음 ' + JSON.stringify(w)); if (shot) await p2.screenshot({ path: shot + '_deck_390.png', fullPage: true }); }
    console.log('휴대폰 390: 네 부분과 덱 화면 가로 넘침 없음 통과');
    assert.deepEqual(errs, [], '페이지 오류 없음');
  } finally { if (b) await b.close(); server.close(); }
  console.log('래더 v5 화면 점검 통과');
})().catch(e => { console.error(e); process.exit(1); });
