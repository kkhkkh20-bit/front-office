/* Ladder screens = career club screens (owner 12-19). The real Worker on a fake D1 with 4 other GMs. In the browser: register my deck, then
   내 덱 (club-screen frame: depth chart field, mound, staff, compact roster), an opponent deck page, and the player window for my player and an
   opponent's player. The same captures are taken of the career own-club / other-club depth chart and a career player sheet, so they can be
   compared side by side. Checks: the ladder player window is the career sheet (pf-screen header + overview), opponent decks have no edit button,
   no account id or token in any ladder answer, PC 1366x768 has no page scroll, 390px has no horizontal overflow.
   Use: bash build.sh, then SHOT=artifacts/lad-1219/lad node tools/check-ladder-ui-1219.cjs (CHROMIUM_EXECUTABLE_PATH may be needed) */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { makeD1, hasSqlite } = require('./lib/d1-shim.cjs');
if (!hasSqlite) { console.log('래더 화면 통일 점검 건너뜀: node:sqlite 없음'); process.exit(0); }
const { chromium } = require('playwright');
const DAY = 864e5;
const boot = () => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false; A.go('uld:mine'); };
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
    if (/\/api\/v1\/l5\//.test(q.url)) clock.t = Math.max(Date.now(), clock.t) + 11e3;
    const res = await handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body }), env, Math.max(Date.now(), clock.t + 1000));
    const buf = Buffer.from(await res.arrayBuffer()); if (/\/api\/v1\/(l5|ladder)\//.test(q.url)) seen.push({ url: q.url, status: res.status, text: buf.toString('utf8') });
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(buf);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  assert.ok((await call('POST', '/api/v1/admin/migrate', null, { auth: 'Bearer test-admin' })).ok);
  const shot = process.env.SHOT || ''; if (shot) fs.mkdirSync(path.dirname(path.resolve(shot)), { recursive: true });
  let b, errs = []; try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' });
    const p = await b.newPage(); await p.setViewportSize({ width: 1366, height: 768 }); p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
    await p.goto(url); await p.waitForFunction(() => typeof newGame === 'function' && UI.title === true, null, { timeout: 90000 });
    await p.evaluate(boot);
    /* other GMs: this world's other clubs, payroll scaled under the cap (test data only) */
    const decks = await p.evaluate(() => [1, 2, 3, 4].map(k => { const C = FrontOfficeCore; let e = cupEntryNow({ tid: (G.user + k) % 10, name: '구단' + k, plan: 1 }); e = C.ulSlim(e);
      let n = 0; while (!C.l5Cap(e).ok && n++ < 40) for (const q of e.P) q.sal = Math.floor(q.sal * 0.92); e.ovr = cupOvr(e); e.h = C.cupEntryHash(e); return e; }));
    const pubs = [];
    for (let i = 0; i < 4; i++) { const ip = '10.7.0.' + (i + 2), j = await call('POST', '/api/v1/player', { nickname: ['번개손', '야구천재', '불펜장인', '홈런공장'][i], platform: 'web' }, { ip }); assert.ok(j.ok, JSON.stringify(j));
      const e = Object.assign({}, decks[i], { name: ['청룡 군단', '백호 클럽', '주작 덱', '현무 군단'][i], desc: '선발 다섯이 버팁니다' }); delete e.h; const auth = 'Bearer ' + j.token;
      const d = await call('PUT', '/api/v1/ladder/deck', { e, tier: 0, man: 1, l5: 1 }, { auth, ip }); assert.ok(d.ok, '덱 ' + i + ' ' + JSON.stringify(d).slice(0, 300));
      pubs.push((await call('GET', '/api/v1/l5/me', null, { auth, ip })).pub); }
    clock.t = Date.now();
    await p.waitForSelector('[data-a="l5Reg"]', { timeout: 30000 });
    await p.fill('input[data-l5in="name"]', '와이번스 v6'); await p.fill('input[data-l5in="desc"]', '타순은 고정, 불펜은 길게 씁니다');
    const pre = await p.evaluate(() => { L5.pv = null; const x = l5Preview(); return { cap: x && x.cap }; });
    if (pre.cap && !pre.cap.ok) await p.evaluate(() => { for (const p of Object.values(G.players)) if (p.team === G.user && p.sal) p.sal = Math.floor(p.sal * 0.7); L5.pv = null; render(); });
    await p.click('[data-a="l5Reg"]'); await p.waitForFunction(() => L5.me && L5.me.deck && !L5.busy, null, { timeout: 60000 });
    await p.evaluate(() => A.l5Reload()); await p.waitForFunction(() => L5.me && L5.me.e && document.querySelector('.l6-tv'), null, { timeout: 30000 });
    const fit = async () => p.evaluate(() => { window.scrollTo(0, 9999); return { scroll: scrollY, w: document.documentElement.scrollWidth, vw: innerWidth }; });
    const check = async name => { await p.waitForTimeout(300); const f = await fit(); assert.equal(f.scroll, 0, name + ': PC 페이지 스크롤 없음 ' + JSON.stringify(f)); assert.ok(f.w <= f.vw, name + ': 가로 넘침 없음'); if (shot) await p.screenshot({ path: shot + '_' + name + '_1366.png' }); };
    /* the club-screen frame: field with 9 filled spots, mound, staff (rotation + bullpen), compact roster with photos.
       12-19 depth chart third round: old = nine .dc-pos boxes with a DH box, mound .dc-p, the full bullpen beside the field (pen >= 5);
       new = eight .dc-cell cells at the real spots (no DH; the nine batting numbers are on the cards), mound .dc-mnd, the bullpen core on the field (four) */
    const tv = () => p.evaluate(() => { const c = document.querySelector('.l6-tv'); if (!c) return null; const pos = [...c.querySelectorAll('.dc-field .dc-cell')];
      return { pos: pos.length, filled: c.querySelectorAll('.dc-field .dc-cell .dc-no').length, mound: c.querySelectorAll('.dc-field .dc-mnd').length, rot: c.querySelectorAll('.dc-rot .dc-r').length, pen: c.querySelectorAll('.dc-pen .dc-r').length,
        rows: c.querySelectorAll('.l6-ros tbody tr').length, faces: c.querySelectorAll('.l6-ros tbody img, .l6-ros tbody svg').length, sum: (c.querySelector('.dc-sum') || {}).innerText || '',
        edit: c.querySelectorAll('[data-v="uld:plan"]').length, ana: /전력 분석|6각/.test(c.innerText) }; });
    { const d = await tv(); assert.ok(d && d.pos === 8 && d.filled === 9 && d.mound === 1 && d.rot >= 5 && d.pen === 4 && d.rows >= 10 && d.faces >= 10, '내 덱 구단 화면 ' + JSON.stringify(d));
      assert.match(d.sum, /팀 종합/); assert.equal(d.edit, 1, '내 덱에는 작전 바꾸기 버튼'); }
    await check('mine');
    await p.evaluate(() => { const b = document.querySelector('.l6-tvb'); b.scrollTop = b.scrollHeight; }); await check('mine_roster'); await p.evaluate(() => { document.querySelector('.l6-tvb').scrollTop = 0; });
    /* player window: the career sheet */
    const sheet = () => p.evaluate(() => { const s = document.querySelector('.lad-ps'); if (!s) return null; return { pf: !!s.querySelector('.pf-topnav'), ov: s.querySelectorAll('.pf-card, .card').length, own: s.dataset.lad,
      money: s.querySelectorAll('[data-a="offer"],[data-a="extend"],[data-a="tradeFor"],[data-a="release"],[data-a="pfCompare"]').length, txt: s.innerText }; });
    await p.click('.l6-tv .l6-ros tbody tr[data-a="l6PSheet"]'); await p.waitForSelector('.lad-ps');
    { const s = await sheet(); assert.ok(s.pf && s.ov >= 3 && s.own === 'own' && !s.money, '내 선수 창 ' + JSON.stringify(s).slice(0, 300)); assert.match(s.txt, /래더 등록/); }
    await check('mine_player');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    if (await p.$('.lad-ps')) await p.evaluate(() => { closeSheets(); render(); });
    assert.ok(!(await p.$('.lad-ps')), '선수 창 닫힘');
    /* position box (candidates) in the shared sheet frame */
    await p.click('.l6-tv .dc-field .dc-cell[data-v$=":SS"] .dc-h'); await p.waitForSelector('.dc-sheet .ldc-cand table'); await check('mine_pos');
    await p.evaluate(() => { closeSheets(); render(); });
    /* opponent deck page: other-club view, no edit buttons */
    await p.evaluate(v => A.l5View(v), pubs[0]); await p.waitForFunction(() => L5.view && L5.dk[L5.view] && L5.dk[L5.view].st === 'ok' && document.querySelector('.l6-tv'), null, { timeout: 20000 });
    { const d = await tv(); assert.ok(d && d.pos === 8 && d.filled === 9 && d.rows >= 10, '상대 덱 구단 화면 ' + JSON.stringify(d)); assert.equal(d.edit, 0, '상대 덱에 수정 버튼');
      assert.ok(await p.evaluate(() => !document.querySelector('.l6-tv [data-a="l6Ord"],.l6-tv [data-a="l6PSave"],.l6-tv [data-a="l5Go"]')), '상대 덱 편집·도전 버튼 없음'); }
    await check('opp');
    await p.click('.l6-tv .l6-ros tbody tr[data-a="l6PSheet"]'); await p.waitForSelector('.lad-ps');
    { const s = await sheet(); assert.ok(s.pf && s.own === 'opp' && !s.money, '상대 선수 창 ' + JSON.stringify(s).slice(0, 300)); }
    await check('opp_player');
    await p.evaluate(() => { closeSheets(); render(); });
    /* career captures for comparison */
    await p.evaluate(() => { L5.view = null; UI.rosterTeam = null; A.go('roster:dc'); }); await p.waitForTimeout(600); if (shot) await p.screenshot({ path: shot + '_career_own_1366.png' });
    await p.evaluate(() => { A.lteamRos(String((G.user + 1) % 10)); UI.it.roster = 'dc'; render(); }); await p.waitForTimeout(600); if (shot) await p.screenshot({ path: shot + '_career_opp_1366.png' });
    await p.evaluate(() => { const id = G.teams[(G.user + 1) % 10] ? Object.values(G.players).find(x => x.team === (G.user + 1) % 10 && !x.isP).id : null; A.player(id); }); await p.waitForTimeout(600); if (shot) await p.screenshot({ path: shot + '_career_player_1366.png' });
    for (const s of seen) assert.ok(!/"p[0-9a-f]{16}"/.test(s.text) && !/ft1\./.test(s.text) && !/"(pid|token|email|device|dev)"\s*:/.test(s.text) && !/10\.(0\.0\.1|7\.0\.\d+)\b/.test(s.text), '래더 응답에 계정 id·토큰 없음 ' + s.url);
    console.log('PC 1366x768: 내 덱·상대 덱 구단 화면, 선수 창(커리어 화면), 포지션 후보 통과, 래더 응답', seen.length, '개에 계정 정보 없음');
    /* phone 390 */
    const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(String(e)));
    const ls = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /^fo-net/.test(k)).map(k => [k, localStorage.getItem(k)])));
    await p2.goto(url); await p2.evaluate(ls => { for (const k in ls) localStorage.setItem(k, ls[k]); }, ls);
    await p2.goto(url); await p2.waitForFunction(() => typeof newGame === 'function' && UI.title === true, null, { timeout: 90000 });
    await p2.evaluate(boot);
    const c390 = async name => { await p2.waitForTimeout(400); const w = await p2.evaluate(() => ({ w: document.documentElement.scrollWidth, vw: innerWidth })); assert.ok(w.w <= w.vw, name + ' 390 가로 넘침 없음 ' + JSON.stringify(w)); if (shot) await p2.screenshot({ path: shot + '_' + name + '_390.png', fullPage: true }); };
    await p2.waitForSelector('.l6-tv', { timeout: 30000 }); await c390('mine');
    await p2.click('.l6-tv .l6-ros tbody tr[data-a="l6PSheet"]'); await p2.waitForSelector('.lad-ps'); await c390('mine_player'); await p2.evaluate(() => { closeSheets(); render(); });
    await p2.evaluate(v => A.l5View(v), pubs[1]); await p2.waitForFunction(() => L5.view && L5.dk[L5.view] && L5.dk[L5.view].st === 'ok' && document.querySelector('.l6-tv'), null, { timeout: 20000 }); await c390('opp');
    await p2.click('.l6-tv .l6-ros tbody tr[data-a="l6PSheet"]'); await p2.waitForSelector('.lad-ps'); await c390('opp_player'); await p2.evaluate(() => { closeSheets(); render(); });
    await p2.evaluate(() => { L5.view = null; UI.rosterTeam = null; A.go('roster:dc'); }); await p2.waitForTimeout(600); if (shot) await p2.screenshot({ path: shot + '_career_own_390.png', fullPage: true });
    console.log('휴대폰 390: 내 덱·상대 덱·선수 창 가로 넘침 없음 통과');
    assert.deepEqual(errs, [], '페이지 오류');
  } finally { if (b) await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
