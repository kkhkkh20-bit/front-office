/* 관리자 › 플레이 분석 화면 점검(대표 12-18). 실제 Worker(worker/index.js)를 가짜 KV + 가짜 D1(node:sqlite)로 띄우고
   /api/v1/tele로 9일치 익명 묶음(긴 오류 메시지·많은 화면·두 버전)을 넣은 뒤 관리자 키로 '플레이 분석' 탭을 연다.
   - 요약(멈춘 곳 3·오류 3) · 퍼널 · 여기서 멈춘다 · 연차별 이탈 · 오류 목록(새 오류) · 기간 7/30 · 버전 거르기 · 2차(12-18): 핵심 3줄, 하위 탭 사용 현황·기능 효과·복귀·오류 상세·내보내기(zip 받기, 키 없이 403)
   - PC 1366x768: 페이지 스크롤 없음(칸 안 스크롤), 휴대폰 390: 가로 넘침 없음. SHOT_DIR=폴더면 그림을 남긴다
   실행: bash build.sh 뒤 CHROMIUM_EXECUTABLE_PATH=... node tools/check-play-insight-1218.cjs */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { makeD1, hasSqlite } = require('./lib/d1-shim.cjs');
if (!hasSqlite) { console.log('플레이 분석 점검 건너뜀: node:sqlite 없음'); process.exit(0); }
const { chromium } = require('playwright');
(async () => {
  const { handle } = await import(path.resolve(__dirname, '../worker/index.js'));
  const m = new Map(), kv = { async get(k) { return m.has(k) ? m.get(k).v : null; }, async getWithMetadata(k) { const e = m.get(k); return { value: e ? e.v : null, metadata: e ? e.meta : null }; },
    async put(k, v, o = {}) { m.set(k, { v: String(v), meta: o.metadata || null }); }, async delete(k) { m.delete(k); }, async list({ prefix }) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name, metadata: m.get(name).meta })), list_complete: true }; } };
  const env = { SAVE_KV: kv, CUP_ADMIN: 'test-admin', DB: makeD1() }, html = fs.readFileSync(path.resolve(__dirname, '../index.html')), ORIGIN = 'http://seed.local';
  const call = async (method, p, body, h = {}, now = Date.now()) => { const r = await handle(new Request(ORIGIN + p, { method, body: body == null ? undefined : JSON.stringify(body), headers: Object.assign({ 'CF-Connecting-IP': h.ip || '10.0.0.1', Origin: ORIGIN, 'Content-Type': 'application/json' }, h.auth ? { Authorization: h.auth } : {}) }), env, now); return r.status; };
  assert.equal(await call('POST', '/api/v1/admin/migrate', null, { auth: 'Bearer test-admin' }), 200);
  const DAY = 86400e3, now0 = Date.now(), SCR = ['home', 'inbox', 'roster:list', 'roster:ent', 'transfer:fa', 'trade', 'league:stand', 'staff:scouts', 'cal', 'me', 'club:fin', 'scout:board', 'train:plan', 'overseas:mlb'];
  const STAGES = ['title', 'y1:pre', 'y1:pre', 'y1:season', 'y1:season', 'y1:post', 'y1:off', 'y2:pre', 'y2:season', 'y3:off', 'y5:season', 'unemp'];
  const ERR = ["Cannot read properties of undefined (reading 'rec') in a very long stack frame description that keeps going and going to test wrapping", 'stop', 'x is not a function', 'ResizeObserver loop completed with undelivered notifications.'];
  let n = 0;
  for (let d = 8; d >= 0; d--) for (let i = 0; i < 24; i++) { const at = now0 - d * DAY - (i % 5) * 600e3, ver = d < 2 ? '0.9-bbbbbbb' : '0.9-aaaaaaa', uid = 'uSeed' + i + 'dev' + (d % 3);
    const ev = [{ n: 'start' }]; if (d % 3 === 0 && i % 4) ev.push({ n: 'back', s: SCR[(i + d) % SCR.length], y: STAGES[(i + 1) % STAGES.length] });
    if (d === 8 || i % 6 === 0) for (const k of ['title', 'team_pick', 'gm_created', 'guide', 'adv1', 'mail1', 'recruit1', 'season_open', 'game1'].slice(0, 2 + (i % 8))) ev.push({ n: 'f', k, s1: i % 3 ? 1 : 0 });
    for (let j = 0; j < 8; j++) ev.push({ n: 'sc', s: SCR[(i * 3 + j + d) % SCR.length], w: [3, 15, 45, 120, 400, 2000][(i + j) % 6] });
    if (i % 5 === 0) ev.push({ n: 'err', m: ERR[(i + d) % 3], src: 'app.js:' + (100 + i), s: SCR[i % SCR.length], f: 1 });
    if (d < 2 && i % 7 === 0) ev.push({ n: 'err', m: 'new break after deploy: G.sea.rec is undefined', src: 'app.js:9001', s: 'league:stand', f: 1 });
    ev.push({ n: 'boot', k: i % 11 ? 'ok' : 'fail' });
    /* part 2 (12-18 사용 통계): profile, features, mail, cohort, grouped errors, paths */
    const F2 = ['trade_offer', 'fa_talk', 'gameplan', 'deleg', 'scout', 'train', 'mail', 'hub_get', 'editor', 'ladder'];
    ev.push({ n: 'pd', a: ((i * 37 + d) % 1024).toString(36), b: [String(1 + i % 6), ['0', '1', '2', '3_5'][i % 4], 'abcdefg'[i % 7], ['1', '2_3', '4_7', '8_14'][d % 4], ['1', '2', '3p'][i % 3], ['easy', 'norm', 'hard'][i % 3], ['base', 'roster', 'custom'][i % 3], ['day', 'week', 'auto'][(i + d) % 3], ['0', '1_25', '26_50', '51_75', '76_100'][i % 5]].join('.') });
    if (d < 8 && i % 3) ev.push({ n: 'pr', a: ((i * 37 + d + 1) % 1024).toString(36), g: 1 + (i % 9) });
    ev.push({ n: 'pt', a: ((i * 37 + d) % 1024).toString(36), w: 60 + i * 40 });
    ev.push({ n: 'fc', c: Object.fromEntries(F2.filter((f, k) => (i + k + d) % 3 === 0).map((f, k) => [f, 1 + k])) });
    ev.push({ n: 'fn', k: F2[(i + d) % F2.length], r: d % 2 }); ev.push({ n: 'sv', s: SCR[i % SCR.length].split(':')[0], r: i % 2 });
    ev.push({ n: 'mc', c: { ['kind_' + (i % 6) + '|' + ['accept', 'reject', 'open'][i % 3]]: 1 + i % 4 } });
    if (i % 4 === 0) ev.push({ n: 'rt', w: ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14'][i % 5], v: ver, th: [0, 1, 3, 7, 14].slice(0, 1 + (i + d) % 5) });
    if (i % 6 === 1) { ev.push({ n: 'fa', w: 30 + i * 60, p: ['home', 'roster', 'inbox', 'trade'].slice(0, 1 + i % 4) }); }
    if (i % 5 === 0) { ev.push({ n: 'err', m: ERR[(i + d) % 3] + ' ' + (100 + i), src: 'app.' + (d % 2 ? 'abc123de' : 'ff00aa11') + '.js:' + (100 + i), fn: 'render', s: SCR[i % SCR.length], g: 1, t: [SCR[i % SCR.length], 'advance', 'trade_propose'] }); if (i % 10 === 0) ev.push({ n: 'ee', m: ERR[(i + d) % 3], src: 'app.js', fn: 'render' }); }
    ev.push({ n: 'end', s: SCR[(i * 7 + d) % SCR.length], w: [5, 40, 260, 900][i % 4], y: STAGES[i % STAGES.length], t: [SCR[i % SCR.length], 'advance', SCR[(i + 2) % SCR.length]] });
    assert.equal(await call('POST', '/api/v1/tele', { v: 1, d: uid, ver, ev }, { ip: '10.2.' + i + '.' + d }, at), 202); n++; }
  const server = http.createServer(async (q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return r.end(html); }
    if (!q.url.startsWith('/api/')) { r.writeHead(404); return r.end(); }
    const body = await new Promise(ok => { const c = []; q.on('data', x => c.push(x)); q.on('end', () => ok(Buffer.concat(c))); });
    const res = await handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: Object.assign({}, q.headers), body: ['GET', 'HEAD'].includes(q.method) ? undefined : body }), env, Date.now());
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(Buffer.from(await res.arrayBuffer()));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  const shots = process.env.SHOT_DIR; if (shots) fs.mkdirSync(shots, { recursive: true });
  let b; try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' });
    const errs = [];
    const open = async (w, h) => { const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
      await p.addInitScript(() => { try { localStorage.setItem('fo-cup-admin', 'test-admin'); } catch (e) {} }); await p.goto(url); await p.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0);
      await p.waitForFunction(() => typeof A === 'object' && typeof ADM === 'object' && typeof PIX === 'object', null, { timeout: 30000 });
      await p.evaluate(() => { ADM.chk = ''; admCheck(); }); await p.waitForFunction(() => ADM.chk === 'ok', null, { timeout: 10000 });
      await p.evaluate(() => { A.admOpen(); }); await p.waitForSelector('.adm-tabs', { timeout: 30000 });
      await p.click('.adm-tabs button[data-v="play"]'); await p.waitForFunction(() => PIX.st === 'ok' && document.querySelector('.pix-sum'), null, { timeout: 20000 }); return p; };
    const fit = p => p.evaluate(() => { window.scrollTo(0, 9999); return { y: scrollY, sw: document.documentElement.scrollWidth <= innerWidth + 1, w: document.documentElement.scrollWidth }; });
    const p = await open(1366, 768);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.adm-tabs button')].map(x => x.innerText)), ['래더 현황', '플레이 분석', '프런트컵']);
    const t = await p.evaluate(() => document.querySelector('.pix').innerText);
    for (const s of ['가장 많이 멈춘 곳 3', '가장 많은 오류 3', '시작 퍼널', '여기서 멈춘다', '게임 연차별 이탈', '오류 목록', '새 오류', '1년 차 개막 전', '로딩', '끝 직전 화면·행동 3개', '화면별 머문 시간', '수집 상태']) assert.ok(t.includes(s), s);
    const D = await p.evaluate(() => PIX.d); assert.equal(D.summary.stops.length, 3); assert.equal(D.summary.errors.length, 3); assert.ok(D.errors.some(e => e.new && /new break/.test(e.m)), '새 오류');
    assert.ok(!/uSeed/.test(JSON.stringify(D)), '응답에 기기 번호');
    let f = await fit(p); assert.equal(f.y, 0, 'PC 1366 페이지 스크롤'); assert.ok(f.sw, 'PC 가로 넘침 ' + f.w);
    const R = await p.evaluate(() => ({ ih: innerHeight, c: [...document.querySelectorAll('.pix>.setc')].map(c => ({ bottom: Math.round(c.getBoundingClientRect().bottom), sh: c.scrollHeight, ch: c.clientHeight, oy: getComputedStyle(c).overflowY })) }));
    for (const c of R.c) { assert.ok(c.bottom <= R.ih + 1, '칸이 화면 밖 ' + JSON.stringify(c)); if (c.sh > c.ch + 2) assert.ok(/auto|scroll/.test(c.oy), '칸 안 스크롤 ' + JSON.stringify(c)); }
    if (shots) await p.screenshot({ path: path.join(shots, 'play-insight-1366.png') });
    await p.evaluate(() => A.pixDays('30')); await p.waitForFunction(() => PIX.st === 'ok' && PIX.d.days === 30);
    await p.selectOption('.pix select[data-a="pixVer"]', '0.9-aaaaaaa'); await p.waitForFunction(() => PIX.st === 'ok' && PIX.d.ver === '0.9-aaaaaaa');
    assert.ok(await p.evaluate(() => PIX.d.errors.every(e => e.ver === '0.9-aaaaaaa')), '버전 거르기');
    f = await fit(p); assert.equal(f.y, 0, '30일·버전 거르기 뒤 페이지 스크롤');
    console.log('PC 1366 통과: 묶음 ' + n + ' · 멈춤 1위 ' + D.summary.stops[0].s + ' · 오류 ' + D.errors.length + '종');
    /* part 2 sub-tabs: each one keeps the page fixed (body panel scrolls) and shows its headings */
    const SUB = { use: ['기능 사용', '사용 프로필', '화면 방문·재방문', '메일 버튼 클릭'], eff: ['기능 효과', '다음 날 복귀'], ret: ['처음 시작한 주 코호트별 복귀', '처음 시작한 버전별 복귀', '첫 세션에서 첫 진행까지', '세션 끝 직전 화면 3개'], err: ['오류 묶음', '오류 직전 행동 3개'], exp: ['AI 분석용 내보내기', '표별 CSV'] };
    assert.ok((await p.evaluate(() => document.querySelector('.pix-k3').innerText)).includes('이번 주 핵심 3줄'));
    for (const [k, words] of Object.entries(SUB)) { await p.click(`.pix-tabs button[data-v="${k}"]`); await p.waitForFunction(v => PIX.sub === v && document.querySelector('.pix-body.pix-' + v), k);
      const tx = await p.evaluate(() => document.querySelector('.pix-body').innerText); for (const w of words) assert.ok(tx.includes(w), k + ' ' + w);
      f = await fit(p); assert.equal(f.y, 0, k + ' PC 페이지 스크롤'); assert.ok(f.sw, k + ' PC 가로 넘침');
      const b = await p.evaluate(() => { const c = document.querySelector('.pix-body'), r = c.getBoundingClientRect(); return { bottom: Math.round(r.bottom), ih: innerHeight, sh: c.scrollHeight, ch: c.clientHeight, oy: getComputedStyle(c).overflowY }; });
      assert.ok(b.bottom <= b.ih + 1, k + ' 본문 칸이 화면 밖 ' + JSON.stringify(b)); if (b.sh > b.ch + 2) assert.ok(/auto|scroll/.test(b.oy), k + ' 본문 칸 안 스크롤');
      if (shots) await p.screenshot({ path: path.join(shots, 'play-insight-' + k + '-1366.png') }); }
    const dl = await p.evaluate(async () => { const r = await fetch('/api/v1/admin/insight/export?days=30&format=zip', { headers: { Authorization: 'Bearer ' + ADM.key } }); const b = new Uint8Array(await r.arrayBuffer()); return { s: r.status, pk: b[0] === 0x50 && b[1] === 0x4b, n: b.length }; });
    assert.ok(dl.s === 200 && dl.pk, 'zip 받기 ' + JSON.stringify(dl));
    assert.equal(await p.evaluate(async () => (await fetch('/api/v1/admin/insight/export?days=30&format=json')).status), 403, '키 없이 내보내기 403');
    await p.click('.pix-tabs button[data-v="exp"]'); const [d0] = await Promise.all([p.waitForEvent('download'), p.click('.pix-dl button[data-v="zip"]')]); assert.ok(/^play-insight-.*\.zip$/.test(d0.suggestedFilename()), d0.suggestedFilename());
    console.log('PC 1366 하위 탭 5개 통과 · zip ' + dl.n + 'B');
    const q = await open(390, 844); f = await fit(q); assert.ok(f.sw, '휴대폰 390 가로 넘침 ' + f.w);
    for (const k of Object.keys(SUB)) { await q.click(`.pix-tabs button[data-v="${k}"]`); await q.waitForFunction(v => PIX.sub === v, k); f = await fit(q); assert.ok(f.sw, k + ' 휴대폰 390 가로 넘침 ' + f.w);
      if (shots && (k === 'use' || k === 'ret')) await q.screenshot({ path: path.join(shots, 'play-insight-' + k + '-390.png'), fullPage: true }); }
    if (shots) await q.screenshot({ path: path.join(shots, 'play-insight-390.png'), fullPage: true });
    console.log('휴대폰 390 통과');
    assert.deepEqual(errs, [], '페이지 오류 ' + errs.join(' | '));
    console.log('플레이 분석 화면 점검 통과');
  } finally { if (b) await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
