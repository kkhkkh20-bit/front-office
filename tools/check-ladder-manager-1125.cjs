/* 래더 감독 모드 화면 점검(구단주 11-24 "레더는 감독모드로, OOTP처럼"): 실제 Worker(worker/index.js)를 가짜 D1(node:sqlite)로 띄우고
   덱 등록 → 리그 시작 → 다음 3연전 1·3차전을 '직접'으로 → '다음 3연전'에서 감독 화면이 열림 → 경기 전 타순·선발 바꾸기 → 타석마다 작전(도루·히트 앤드 런·번트/스퀴즈·고의4구·내야 전진·대타·투수 교체)
   → 세션을 새로 연 것처럼(기준 세계 캐시·저장 왕복) 다시 열어도 같은 장면(재실행) → 3연전 끝 → 결과 반영(연전에 결정 꾸러미, 같은 기록으로 다시 돌려 같은 점수)
   → 리그 끝까지 → 서버 결과 요청에 감독 모드 요약(직접 경기 수·해시)이 실리고 서버가 받는다(계정·기기 정보 없음).
   PC 1366×768은 페이지·감독 창이 통째로 스크롤되지 않고, 휴대폰 390×844는 가로로 넘치지 않는다.
 사용: bash build.sh 후 node tools/check-ladder-manager-1125.cjs (CHROMIUM_EXECUTABLE_PATH 필요할 수 있음). SHOT=경로 접두어면 그림. 노드 22.5 미만(node:sqlite 없음)이면 건너뛴다 */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { makeD1, hasSqlite } = require('./lib/d1-shim.cjs');
if (!hasSqlite) { console.log('래더 감독 모드 점검 건너뜀: node:sqlite 없음'); process.exit(0); }
const { chromium } = require('playwright');
(async () => {
  const { handle } = await import(path.resolve(__dirname, '../worker/index.js'));
  const m = new Map(), kv = { async get(k) { return m.has(k) ? m.get(k).v : null; }, async getWithMetadata(k) { const e = m.get(k); return { value: e ? e.v : null, metadata: e ? e.meta : null }; },
    async put(k, v, o = {}) { m.set(k, { v: String(v), meta: o.metadata || null }); }, async delete(k) { m.delete(k); }, async list({ prefix }) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name, metadata: m.get(name).meta })), list_complete: true }; } };
  const DB = makeD1(), env = { SAVE_KV: kv, CUP_ADMIN: 'test-admin', DB }, html = fs.readFileSync(path.resolve(__dirname, '../index.html')), sql = (q, ...a) => DB._sqlite.prepare(q).all(...a);
  const posted = [], replies = [];
  const server = http.createServer(async (q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return r.end(html); }
    if (!q.url.startsWith('/api/')) { r.writeHead(404); return r.end(); }
    const body = await new Promise(ok => { const c = []; q.on('data', x => c.push(x)); q.on('end', () => ok(Buffer.concat(c))); });
    if (q.url.startsWith('/api/v1/ladder/result')) posted.push(JSON.parse(body.toString() || '{}'));
    const res = await handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body }), env, Date.now());
    const buf = Buffer.from(await res.arrayBuffer()); if (q.url.startsWith('/api/v1/ladder/result')) replies.push(buf.toString());
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(buf);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  assert.equal((await (await handle(new Request('http://seed.local/api/v1/admin/migrate', { method: 'POST', headers: { Authorization: 'Bearer test-admin' } }), env, Date.now())).json()).ok, true);
  const shot = process.env.SHOT; let b;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' }); const p = await b.newPage(); await p.setViewportSize({ width: 1366, height: 768 });
    const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
    await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' })); await p.goto(url); await p.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0); await p.waitForFunction(() => typeof newGame === 'function', null, { timeout: 60000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false; A.go('uld:deck'); });
    const wait = (f, a, t) => p.waitForFunction(f, a, { timeout: t || 60000 });
    const fit = async (lab, mob) => { const f = await p.evaluate(() => { window.scrollTo(0, 9999); const o = document.getElementById('ulmg'); return { scroll: scrollY, h: document.documentElement.scrollHeight, v: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth, ow: o ? o.scrollWidth : 0, oh: o ? o.scrollHeight : 0, ov: o ? o.clientHeight : 0 }; });
      assert.ok((mob || f.scroll === 0 && f.h <= f.v + 2) && f.w <= f.iw + 1, lab + ' 페이지가 통째로 스크롤됨 ' + JSON.stringify(f)); assert.ok(f.ow <= f.iw + 1, lab + ' 감독 창이 가로로 넘침 ' + JSON.stringify(f)); return f; };
    await p.waitForSelector('#ulName', { timeout: 20000 }); await p.fill('#ulName', '감독'); await p.click('[data-a="ulReg"]'); await wait(() => /덱을 등록했습니다/.test(document.body.innerText), null, 30000);
    await p.evaluate(() => A.ulGoPg('league')); await p.waitForTimeout(300); await p.click('[data-a="ulStart"]'); await wait(() => /리그를 시작했습니다/.test(document.body.innerText));
    /* 계획: 1·3차전 직접 */
    await p.waitForSelector('.ul-mgp'); await p.waitForTimeout(450); await p.click('.ul-mgp [data-a="ulmPlan"][data-v="0:1"]'); await p.waitForTimeout(450); await p.click('.ul-mgp [data-a="ulmPlan"][data-v="2:1"]');
    { const key = await p.evaluate(() => ulMgNext(G.uld.league).key); assert.deepEqual(await p.evaluate(k => G.uld.league.mgp[k], key), [1, 0, 1], '계획 1·3차전 직접'); }
    await p.waitForTimeout(450); await p.click('[data-a="ulNext"]'); await wait(() => ULM.on && ULM.r && ULM.r.pause && ULM.r.pause.pt === 'pre').catch(async e => { console.log('DBG pre', await p.evaluate(() => JSON.stringify({ on: ULM.on, msg: ULM.msg, ul: UL.msg })), errs); throw e; });
    assert.equal(await p.evaluate(() => document.querySelectorAll('#ulmg .ulm-ln li').length), 9, '경기 전 타순 9명'); await fit('PC 1366 경기 전');
    if (shot) await p.screenshot({ path: shot + '_pre_1366.png' });
    /* 타순 1·2번 맞바꾸고 둘째 선발로 */
    const pre0 = await p.evaluate(() => ({ ln: ULM.pre.ln.map(x => x[0]), sp: ULM.r.pause.mine.sp, rot: ULM.r.pause.mine.rot }));
    await p.click('#ulmg [data-a="ulmPreDn"][data-v="0"]'); const sp2 = pre0.rot.find(id => id !== pre0.sp); await p.click(`#ulmg [data-a="ulmPreSp"][data-v="${sp2}"]`); await p.click('#ulmg [data-a="ulmPreGo"]');
    await wait(() => ULM.r && ULM.r.pause && ULM.r.pause.pt === 'pa');
    { const r = await p.evaluate(() => { const s = ULM.r.pause, my = s.sides[s.me]; return { o: my.order.slice(0, 2), sp: my.sp }; }); assert.deepEqual(r.o, [pre0.ln[1], pre0.ln[0]], '바꾼 타순이 경기에'); assert.equal(r.sp, sp2, '고른 선발이 경기에'); }
    await fit('PC 1366 경기 중'); if (shot) await p.screenshot({ path: shot + '_game_1366.png' });
    /* 타석마다 작전: 쓸 수 있을 때 한 번씩 */
    const used = {}, want = ['st', 'hr', 'bunt', 'al', 'ibb', 'ph', 'pc', 'pr'];
    const clickV = async (a, v) => { await p.click(`#ulmg [data-a="${a}"][data-v="${v}"]`); };
    for (let step = 0; step < 400; step++) {
      const s = await p.evaluate(() => { const r = ULM.r; if (!r || r.done) return { done: 1 }; const s = r.pause; if (s.pt !== 'pa') return { pt: s.pt, gi: r.gi }; const my = s.sides[s.me]; return { gi: r.gi, off: s.off, b: s.base, outs: s.outs, inn: s.inn, bench: my.bench, pen: my.pen.filter(x => x.ok && !x.used).map(x => x.id), al: my.al }; });
      if (s.done) break; if (s.pt === 'pre') { await p.click('#ulmg [data-a="ulmPreGo"]'); await p.waitForTimeout(60); continue; }
      const allUsed = want.every(k => used[k]);
      if (allUsed || s.gi > 0 && step > 260) { await p.click('#ulmg [data-a="ulmGo"][data-v="end"]'); await p.waitForTimeout(60); continue; }
      if (s.off) { await p.click('#ulmg [data-a="ulmTab"][data-v="off"]');
        if (!used.st && s.b[0] && !s.b[1]) { await clickV('ulmSt', '2'); used.st = 1; }
        else if (!used.hr && s.b[0] && !s.b[1] && s.outs < 2) { await clickV('ulmPl', 'hr'); used.hr = 1; }
        else if (!used.bunt && s.b[2] && s.outs < 2) { await clickV('ulmPl', 'sq'); used.bunt = 1; }
        else if (!used.bunt && (s.b[0] || s.b[1]) && !s.b[2] && s.outs < 2) { await clickV('ulmPl', 'sac'); used.bunt = 1; }
        else if (!used.pr && s.b[0] && s.bench.length) { await clickV('ulmPr', '0:' + s.bench[0]); used.pr = 1; }
        else if (!used.ph && s.bench.length && s.inn >= 3) { await clickV('ulmPh', s.bench[0]); used.ph = 1; } }
      else { await p.click('#ulmg [data-a="ulmTab"][data-v="def"]');
        if (!used.al && s.b[2] && s.outs < 2) { await clickV('ulmAl', 'i:1'); used.al = 1; }
        else if (!used.ibb && s.b[1] && !s.b[0]) { await clickV('ulmOne', 'ibb'); used.ibb = 1; }
        else if (!used.pc && s.inn >= 4 && s.pen.length) { await clickV('ulmPc', s.pen[0]); used.pc = 1; } }
      if (step === 6) { await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(150); await fit('휴대폰 390 경기 중', 1); if (shot) await p.screenshot({ path: shot + '_game_390.png', fullPage: false }); await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(150); }
      if (step === 12) { /* 세션을 새로 연 것처럼: 기준 세계 캐시를 버리고 저장을 JSON으로 왕복한 뒤 다시 열면 같은 장면 */
        const same = await p.evaluate(() => { const sig = r => { const s = r.pause; return JSON.stringify([r.gi, r.i, s.inn, s.top, s.outs, s.score, s.base, s.pbp.length, s.bat, s.pit]); }; const a = sig(ULM.r); LADDER_WORLD = null; G = JSON.parse(JSON.stringify(G)); worldReset(); ulmPeek('pa', { gi: -1, h: -1 }); ulmRender(); return [a, sig(ULM.r)]; });
        assert.equal(same[1], same[0], '다시 열면 같은 장면(재실행)'); }
      await p.click('#ulmg [data-a="ulmGo"][data-v="pa"]'); await p.waitForTimeout(40);
    }
    assert.ok(want.filter(k => used[k]).length >= 6, '작전을 충분히 써 보지 못함 ' + JSON.stringify(used));
    await wait(() => ULM.r && ULM.r.done, null, 60000); assert.match(await p.evaluate(() => document.querySelector('#ulmg').innerText), /3연전 끝[\s\S]*1차전[\s\S]*직접[\s\S]*2차전[\s\S]*자동[\s\S]*3차전[\s\S]*직접/, '끝 화면');
    if (shot) await p.screenshot({ path: shot + '_done_1366.png' });
    const done = await p.evaluate(() => ULM.r.games.map(g => [g[0], g[1]]));
    { const lg = await p.evaluate(() => { const L = G.uld.league, k = ulMgUnit(L).key; return Object.values(L.mgl[k]).filter(x => x && x.d).map(x => Object.values(x.d)); }); const all = lg.flat(); const has = k => all.some(d => d[k] != null);
      assert.ok(has('pl') && has('al') && has('pc'), '결정 기록에 작전·수비 위치·투수 교체 ' + JSON.stringify(all).slice(0, 300)); }
    await p.click('#ulmg [data-a="ulmCommit"]'); await wait(() => !ULM.on && G.uld.league.next >= 5 && !UL.busy);
    { const r = await p.evaluate(() => { const L = G.uld.league, x = L.series.find(s => s.mg); return { g: x && x.g.map(g => [g[0], g[1]]), side: x && x.mg.side, n: x && Object.keys(x.mg.g).length, pend: !!(L.mgl && Object.keys(L.mgl).length) }; });
      const me = r.side === 'A' ? 0 : 1; assert.deepEqual(r.g.map(g => [g[me], g[1 - me]]), done, '반영한 점수 = 감독 화면 점수(같은 기록으로 다시 돌림)'); assert.equal(r.n, 2, '직접 경기 2개 꾸러미'); assert.equal(r.pend, false, '진행 기록 정리'); }
    /* 리그 끝까지(자동) → 서버 결과 */
    await p.waitForTimeout(450); await p.click('[data-a="ulAll"]'); await wait(() => /리그가 끝났습니다/.test(document.body.innerText) && !UL.busy && G.uld.last, null, 180000);
    await wait(() => G.uld.last && G.uld.last.srv, null, 30000);
    const body = posted[posted.length - 1]; assert.ok(body && body.mg && body.mg.n === 2 && /^[0-9a-f]+$/.test(body.mg.h), '결과 요청에 감독 모드 요약 ' + JSON.stringify(body && body.mg));
    assert.ok(!/"(id|token|device|email|ip)"\s*:/.test(replies[replies.length - 1] || ''), '서버 응답에 계정·기기 정보');
    assert.equal(sql('SELECT COUNT(*) AS n FROM league_results')[0].n, 1, '서버가 결과를 받음');
    assert.equal(await p.evaluate(() => G.uld.last.mg && G.uld.last.mg.n), 2, '끝난 리그 결과에 직접 경기 요약');
    assert.deepEqual(errs, [], '페이지 오류');
    console.log(`래더 감독 모드 점검 통과: 작전 ${Object.keys(used).join(',')} · 직접 2경기 ${JSON.stringify(done)} · 서버 결과 1건`);
  } finally { if (b) await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
