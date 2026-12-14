/* 래더 3D 중계 지휘 점검(구단주 12-02 "레더 직접 운용기능 빼고. 3d그래픽안에서 할수있는것으로 해"): 실제 Worker(worker/index.js)를 가짜 D1(node:sqlite)로 띄우고
   덱 등록 → 리그 시작 → 리그 화면 '3D 지휘' 켬·매 타석 → '다음 3연전'에서 우리 1차전이 3D 중계로 열림 → 우리 결정 지점에서 멈추고 3D 위 작전 줄(대타·투수 교체 등)
   → 지시가 기록되고 중계가 바뀐 경기로 이어짐 → 끝으로 건너뛰어 2·3차전 → 결과 반영(연전에 결정 꾸러미, 같은 기록으로 다시 돌린 점수 = 마지막 중계 점수).
   PC 1366×768은 페이지가 통째로 스크롤되지 않고, 휴대폰 390×844는 가로로 넘치지 않으며 작전 줄이 화면 안에 있다. 예전 감독 창(#ulmg)은 없다.
 사용: bash build.sh 후 node tools/check-ladder-cast-1202.cjs (CHROMIUM_EXECUTABLE_PATH 필요할 수 있음). SHOT=경로 접두어면 그림. 노드 22.5 미만(node:sqlite 없음)이면 건너뛴다 */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { makeD1, hasSqlite } = require('./lib/d1-shim.cjs');
if (!hasSqlite) { console.log('래더 3D 지휘 점검 건너뜀: node:sqlite 없음'); process.exit(0); }
const { chromium } = require('playwright');
(async () => {
  const { handle } = await import(require('node:url').pathToFileURL(path.resolve(__dirname, '../worker/index.js')).href);
  const m = new Map(), kv = { async get(k) { return m.has(k) ? m.get(k).v : null; }, async getWithMetadata(k) { const e = m.get(k); return { value: e ? e.v : null, metadata: e ? e.meta : null }; },
    async put(k, v, o = {}) { m.set(k, { v: String(v), meta: o.metadata || null }); }, async delete(k) { m.delete(k); }, async list({ prefix }) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name, metadata: m.get(name).meta })), list_complete: true }; } };
  const DB = makeD1(), env = { SAVE_KV: kv, CUP_ADMIN: 'test-admin', DB }, html = fs.readFileSync(path.resolve(__dirname, '../index.html'));
  const server = http.createServer(async (q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return r.end(html); }
    if (!q.url.startsWith('/api/')) { r.writeHead(404); return r.end(); }
    const body = await new Promise(ok => { const c = []; q.on('data', x => c.push(x)); q.on('end', () => ok(Buffer.concat(c))); });
    const res = await handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body }), env, Date.now());
    const buf = Buffer.from(await res.arrayBuffer()); r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(buf);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  assert.equal((await (await handle(new Request('http://seed.local/api/v1/admin/migrate', { method: 'POST', headers: { Authorization: 'Bearer test-admin' } }), env, Date.now())).json()).ok, true);
  const shot = process.env.SHOT; let b;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] }); const p = await b.newPage(); await p.setViewportSize({ width: 1366, height: 768 });
    const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
    await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' })); await p.goto(url); await p.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0); await p.waitForFunction(() => typeof newGame === 'function', null, { timeout: 60000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false; A.go('uld:deck'); });
    const wait = (f, a, t) => p.waitForFunction(f, a, { timeout: t || 60000 });
    const fit = async (lab, mob) => { const f = await p.evaluate(() => { window.scrollTo(0, 9999); const s = document.getElementById('ulc'), r = s && !s.hidden ? s.getBoundingClientRect() : null, st = document.getElementById('cs-stage'), sr = st ? st.getBoundingClientRect() : null;
        return { scroll: scrollY, h: document.documentElement.scrollHeight, v: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth, strip: r && [r.left, r.right, r.top, r.bottom].map(Math.round), stage: sr && [sr.left, sr.right, sr.top, sr.bottom].map(Math.round) }; });
      assert.ok((mob || f.scroll === 0 && f.h <= f.v + 2) && f.w <= f.iw + 1, lab + ' 페이지가 스크롤·가로로 넘침 ' + JSON.stringify(f));
      if (f.strip) { assert.ok(f.strip[0] >= -1 && f.strip[1] <= f.iw + 1, lab + ' 작전 줄이 화면 밖 ' + JSON.stringify(f)); assert.ok(f.strip[0] >= f.stage[0] - 1 && f.strip[1] <= f.stage[1] + 1 && f.strip[3] <= f.stage[3] + 1, lab + ' 작전 줄이 경기장 밖 ' + JSON.stringify(f)); }
      return f; };
    await p.waitForSelector('#ulName', { timeout: 20000 }); await p.fill('#ulName', '지휘'); await p.click('[data-a="ulReg"]'); await wait(() => /덱을 등록했습니다/.test(document.body.innerText), null, 30000);
    await p.evaluate(() => A.ulGoPg('league')); await p.waitForTimeout(300); await p.click('[data-a="ulStart"]'); await wait(() => /리그를 시작했습니다/.test(document.body.innerText));
    /* 리그 화면 카드: 3D 지휘 켬, 매 타석 */
    await p.waitForSelector('.ulc-card'); assert.equal(await p.locator('.ul-mgp, #ulmg').count(), 0, '예전 감독 모드 카드·창'); await p.waitForTimeout(450);
    await p.click('.ulc-card [data-a="ulcWatch"][data-v="1"]'); await p.waitForSelector('.ulc-card [data-a="ulcStopSet"][data-v="pa"]'); await p.click('.ulc-card [data-a="ulcStopSet"][data-v="pa"]');
    const key = await p.evaluate(() => ulMgNext(G.uld.league).key); assert.deepEqual(await p.evaluate(k => G.uld.league.mgp[k], key), [1, 1, 1], '다음 연전 세 경기 모두 중계로');
    assert.equal(await p.evaluate(() => G.uld.cs), 'pa', '멈춤 설정 저장');
    if (shot) await p.screenshot({ path: shot + '_card_1366.png' });
    await p.waitForTimeout(450); await p.click('[data-a="ulNext"]'); await wait(() => UI.cast && UI.cast.ul && UI.cast.g === 'ul' && document.querySelector('.cast[data-ul]'), null, 90000).catch(async e => { console.log('DBG open', await p.evaluate(() => { try { castSheet(); } catch (x) { return String(x.stack).slice(0, 900); } return 'sheet ok'; }), await p.evaluate(() => JSON.stringify({ msg: UL.msg, busy: UL.busy, cast: UI.cast && { g: UI.cast.g, ul: !!UI.cast.ul }, need: !!ulMgNeed(G.uld.league), cur: ulMgCur(G.uld.league), next: G.uld.league.next, sheet: (document.getElementById('sheet') || {}).innerHTML?.slice(0, 200) })), errs); throw e; });
    { const r = await p.evaluate(() => ({ k: Object.keys(G.games).includes('ul'), js: JSON.stringify(G.games).includes('래더 1차전'), lent: !!G.games.ul, pl: G.games.ul.pbp.filter(x => typeof x[1] === 'number').every(x => !!G.players[x[1]]), enumP: G.games.ul.pbp.filter(x => typeof x[1] === 'number').some(x => G.players.propertyIsEnumerable(x[1])), t: !!G.teams.ul0 && G.teams.length < 100 }));
      assert.deepEqual(r, { k: false, js: false, lent: true, pl: true, enumP: false, t: true }, '빌린 경기·선수가 저장·목록에 보이지 않음'); }
    /* 덱 선수 번호가 커리어 선수와 겹치면 빌린 사본만 빈 번호로 옮긴다(커리어 선수는 그대로) */
    { const r = await p.evaluate(() => { const x = G.games.ul.pbp.find(r => typeof r[1] === 'number')[1], nm = G.players[x].name; A.castClose(true); G.players[x] = { id: x, name: '충돌', hist: [], team: null }; ulcOpen();
        const row = G.games.ul.pbp.find(r => typeof r[1] === 'number'), out = { moved: row[1] !== x, name: G.players[row[1]].name === nm, keep: G.players[x].name === '충돌' }; A.castClose(true); delete G.players[x]; ulcOpen(); return out; });
      assert.deepEqual(r, { moved: true, name: true, keep: true }, '번호 충돌 처리'); }
    await wait(() => document.querySelector('.cast[data-ul]'));
    await wait(() => (typeof Match3D !== 'undefined' && Match3D.ready()) || document.getElementById('cs-3d')?.dataset.state === 'failed', null, 120000).catch(() => console.log('3D 준비 안 됨: 기본 중계로'));
    await p.evaluate(() => { if (UI.cast.pre) A.castPlay(); UI.cast.spd = 3; });
    if (shot) await p.screenshot({ path: shot + '_start_1366.png' });
    const gate = async () => { await wait(() => { const s = document.getElementById('ulc'); return s && !s.hidden && UI.cast.ul.at; }, null, 120000); return p.evaluate(() => { const u = UI.cast.ul, s = u.s, my = s.sides[s.me]; return { i: u.at[0], k: u.at[1], ck: UI.cast.k, play: UI.cast.play, off: s.off, bench: my.bench, pen: my.pen.filter(x => x.ok && !x.used).map(x => x.id), btn: [...document.querySelectorAll('#ulc .ulc-b')].map(x => x.textContent) }; }); };
    /* 결정 지점에서 멈춤 → 공격이면 대타, 수비면 투수 교체 */
    const used = {}; let g0 = null;
    for (let n = 0; n < 60 && !(used.ph && used.pc); n++) {
      const s = await gate(); assert.equal(s.k, s.ck, '멈춘 줄 = 묻는 곳'); assert.equal(s.play, false, '멈춤'); assert.ok(s.btn.includes('▶'), '그대로 진행 단추');
      if (n === 0) { console.log('3D', await p.evaluate(() => JSON.stringify({ st: (document.getElementById('cs-3d') || {}).dataset?.state, ready: typeof Match3D !== 'undefined' && Match3D.ready() }))); await p.waitForTimeout(1500); await fit('PC 1366 결정 지점'); if (shot) await p.screenshot({ path: shot + '_gate_1366.png' }); }
      if (n === 1) { await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(2500); await fit('휴대폰 390 결정 지점', 1); if (shot) await p.screenshot({ path: shot + '_gate_390.png' }); await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(500); }
      const before = await p.evaluate(() => JSON.stringify(G.games.ul.pbp.slice(0, UI.cast.k)));
      if (s.off && !used.ph && s.bench.length) { assert.ok(s.btn.includes('대타')); await p.click('#ulc [data-a="ulcPick"][data-v="ph"]'); await p.click(`#ulc [data-a="ulcPh"][data-v="${s.bench[0]}"]`); used.ph = s.bench[0]; }
      else if (!s.off && !used.pc && s.pen.length && n >= 2) { assert.ok(s.btn.includes('투수 교체')); await p.click('#ulc [data-a="ulcPick"][data-v="pc"]'); if (shot && !used.pcShot) { used.pcShot = 1; await p.screenshot({ path: shot + '_pen_1366.png' }); } await p.click(`#ulc [data-a="ulcPc"][data-v="${s.pen[0]}"]`); used.pc = s.pen[0]; }
      else { await p.click('#ulc [data-a="ulcGo"]'); await wait(() => !UI.cast.ul.at && UI.cast.play); continue; }
      // Use the decision's original index. At 3x a play may already have elapsed after the click.
      const r = await p.evaluate(k => ({ pre: JSON.stringify(G.games.ul.pbp.slice(0, k)), row: G.games.ul.pbp.slice(k).find(x => typeof x[1] === 'number' || x[1] === 'PC'), play: UI.cast.play, k: UI.cast.k }), s.k);
      assert.ok(r.k >= s.k, '작전 뒤 결정 지점부터 재생');
      assert.equal(r.pre, before, '결정 앞 장면이 그대로'); assert.ok(r.play, '결정 뒤 중계가 이어짐');
      if (used.pc && !used.pcOk) { assert.deepEqual([r.row[1], r.row[2]], ['PC', used.pc], '투수 교체가 다음 줄'); used.pcOk = 1; } else if (used.ph && !used.phOk) { assert.equal(r.row[1], used.ph, '대타가 다음 타석'); used.phOk = 1; }
    }
    assert.ok(used.ph && used.pc, '대타·투수 교체를 써 보지 못함 ' + JSON.stringify(used));
    { const d = await p.evaluate(k => Object.values(G.uld.league.mgl[k][0].d), key); assert.ok(d.some(x => x.ph === used.ph) && d.some(x => x.pc === used.pc), '결정이 기록에 ' + JSON.stringify(d)); }
    /* 끝으로 → 2·3차전 → 결과 반영 */
    for (let gi = 0; gi < 3; gi++) {
      await p.evaluate(() => { const c = UI.cast; if (c.pre) A.castPlay(); A.castEnd(); }); await wait(() => document.querySelector('#cs-endcard:not([hidden]) [data-a="ulcNext"],#cs-endcard:not([hidden]) [data-a="ulcCommit"]') && document.getElementById('ulc').hidden);
      // Rendering after the late 3D mount used to remove the only action on
      // this card. Exercise both that redraw and a seek back to the end.
      assert.ok(await p.evaluate(() => {
        const button = () => document.querySelector('#cs-endcard .ulc-endb');
        const b = button(), c = UI.cast, k = c.k;
        cDraw(k, 0);
        if (!b || button() !== b) return false;
        castJump(k - 1, false);
        castJump(k, false);
        return !!button() && button().dataset.a === b.dataset.a;
      }), '3D 준비 및 재탐색 후에도 래더 종료 버튼 유지');
      if (gi === 0 && shot) await p.screenshot({ path: shot + '_end_1366.png' });
      if (gi < 2) { assert.equal(await p.textContent('#cs-endcard [data-a="ulcNext"]'), (gi + 2) + '차전 ▶'); await p.click('#cs-endcard [data-a="ulcNext"]'); await wait(gi2 => UI.cast && UI.cast.ul && UI.cast.ul.gi === gi2, gi + 1); }
    }
    g0 = await p.evaluate(() => UI.cast.ul.games);
    await p.click('#cs-endcard [data-a="ulcCommit"]'); await wait(() => !UI.cast && !UL.busy && G.uld.league.series.some(s => s.mg), null, 90000);
    { const r = await p.evaluate(() => { const L = G.uld.league, x = L.series.find(s => s.mg); return { g: x.g.map(g => [g[0], g[1]]), n: Object.keys(x.mg.g[0].d).length, v: ulMgVerify(L, x.mg), pend: !!(L.mgl && L.mgl[x.mg.k]), lent: !!G.games.ul || Object.getOwnPropertyNames(G.players).some(id => !G.players.propertyIsEnumerable(id)) }; });
      assert.deepEqual(r.g, g0, '반영 점수 = 마지막 중계 점수'); assert.ok(r.n >= 2, '결정 꾸러미'); assert.equal(r.v, 'ok', '꾸러미 검증'); assert.equal(r.pend, false, '진행 기록 정리'); assert.equal(r.lent, false, '닫은 뒤 빌린 경기·선수가 남음'); }
    assert.equal(await p.locator('#ulmg').count(), 0, '예전 감독 창');
    assert.deepEqual(errs, [], '페이지 오류');
    console.log(`래더 3D 지휘 점검 통과: 대타·투수 교체 · 세 경기 중계 · 반영 ${JSON.stringify(g0)}`);
  } finally { if (b) await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
