/* 관리자 › 플레이 분석 화면 점검(대표 12-18). 실제 Worker(worker/index.js)를 가짜 KV + 가짜 D1(node:sqlite)로 띄우고
   /api/v1/tele로 9일치 익명 묶음(긴 오류 메시지·많은 화면·두 버전)을 넣은 뒤 관리자 키로 '플레이 분석' 탭을 연다.
   - 요약(멈춘 곳 3·오류 3) · 퍼널 · 여기서 멈춘다 · 연차별 이탈 · 오류 목록(새 오류) · 기간 7/30 · 버전 거르기 · 2차(12-18): 핵심 3줄, 하위 탭 사용 현황·기능 효과·복귀·오류 상세·내보내기(zip 받기, 키 없이 403)
   - 3차(12-18): 맨 위 이번 주 인사이트(자세히·AI에 물어보기), 하위 탭 유입(UTM 링크 만들기)·기기(차원 바꾸기)·변화
   - 통계 대시보드 /stats(12-18): 키 한 번 입력·기억·로그아웃, 메뉴 10개, 표 정렬, 내보내기, 주소에 키 없음
   - PC 1366x768: 페이지 스크롤 없음(칸 안 스크롤), 휴대폰 390: 가로 넘침 없음. SHOT_DIR=폴더면 그림을 남긴다
   실행: bash build.sh 뒤 CHROMIUM_EXECUTABLE_PATH=... node tools/check-play-insight-1218.cjs */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { makeD1, hasSqlite } = require('./lib/d1-shim.cjs');
if (!hasSqlite) { console.log('플레이 분석 점검 건너뜀: node:sqlite 없음'); process.exit(0); }
const { chromium } = require('playwright');
(async () => {
  const { handle } = await import(require('node:url').pathToFileURL(path.resolve(__dirname, '../worker/index.js')).href);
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
    /* part 3 (12-18 유입·기기): one fixed first-visit segment per device, first visit on day 8 */
    const G3 = ['cafe.mobile.android.chrome.400_767.0.18_23.mon', 'google.pc.windows.chrome.1440p.0.12_17.tue', 'naver.mobile.ios.safari.lt400.0.18_23.sat', 'youtube.pc.mac.safari.1100_1439.0.6_11.sun', 'direct.tablet.ios.safari.768_1099.1.0_5.wed', 'comm.mobile.android.samsung.400_767.0.12_17.fri'], g = G3[i % G3.length];
    const ev = [{ n: 'start' }, Object.assign({ n: 'sg', g, s: d === 8 ? g.split('.')[0] : ['direct', 'cafe', 'pwa'][(i + d) % 3], r: d === 8 ? 0 : 1, b: g.split('.').slice(6).join('.') }, d === 8 && i % 3 === 0 ? { u: 'naver_cafe|notice|notice-' + (1210 + i % 4), h: 'cafe.naver.com' } : {})];
    if (d === 8) ev.push({ n: 'x1', s: SCR[i % 4], w: 60 + i * 30, g }); if (i % 5 === 0) ev.push({ n: 'es', g }); if (d % 3 === 0 && i % 4 && i % 4) ev.push({ n: 'back', s: SCR[(i + d) % SCR.length], y: STAGES[(i + 1) % STAGES.length] });
    if (d === 8 || i % 6 === 0) for (const k of ['title', 'team_pick', 'gm_created', 'guide', 'adv1', 'mail1', 'recruit1', 'season_open', 'game1'].slice(0, 2 + (i % 8))) ev.push({ n: 'f', k, s1: i % 3 ? 1 : 0, g });
    for (let j = 0; j < 8; j++) ev.push({ n: 'sc', s: SCR[(i * 3 + j + d) % SCR.length], w: [3, 15, 45, 120, 400, 2000][(i + j) % 6] });
    if (i % 5 === 0) ev.push({ n: 'err', m: ERR[(i + d) % 3], src: 'app.js:' + (100 + i), s: SCR[i % SCR.length], f: 1 });
    if (d < 2 && i % 7 === 0) ev.push({ n: 'err', m: 'new break after deploy: G.sea.rec is undefined', src: 'app.js:9001', s: 'league:stand', f: 1 });
    ev.push({ n: 'boot', k: i % 11 ? 'ok' : 'fail' });
    /* part 2 (12-18 사용 통계): profile, features, mail, cohort, grouped errors, paths */
    const F2 = ['trade_offer', 'fa_talk', 'gameplan', 'deleg', 'scout', 'train', 'mail', 'hub_get', 'editor', 'ladder'];
    ev.push({ n: 'pd', a: ((i * 37 + d) % 1024).toString(36), b: [String(1 + i % 6), ['0', '1', '2', '3_5'][i % 4], 'abcdefg'[i % 7], ['1', '2_3', '4_7', '8_14'][d % 4], ['1', '2', '3p'][i % 3], ['easy', 'norm', 'hard'][i % 3], ['base', 'roster', 'custom'][i % 3], ['day', 'week', 'auto'][(i + d) % 3], ['0', '1_25', '26_50', '51_75', '76_100'][i % 5]].join('.') }); ev[ev.length - 1].g = g;
    if (d < 8 && i % 3) ev.push({ n: 'pr', a: ((i * 37 + d + 1) % 1024).toString(36), g: 1 + (i % 9) });
    ev.push({ n: 'pt', a: ((i * 37 + d) % 1024).toString(36), w: 60 + i * 40, g });
    ev.push({ n: 'fc', c: Object.fromEntries(F2.filter((f, k) => (i + k + d) % 3 === 0).map((f, k) => [f, 1 + k])) });
    ev.push({ n: 'fn', k: F2[(i + d) % F2.length], r: d % 2 }); ev.push({ n: 'sv', s: SCR[i % SCR.length].split(':')[0], r: i % 2 });
    ev.push({ n: 'mc', c: { ['kind_' + (i % 6) + '|' + ['accept', 'reject', 'open'][i % 3]]: 1 + i % 4 } });
    if (i % 4 === 0) ev.push({ n: 'rt', w: ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14'][i % 5], v: ver, th: [0, 1, 3, 7, 14].slice(0, 1 + (i + d) % 5), g });
    if (i % 6 === 1) { ev.push({ n: 'fa', w: 30 + i * 60, p: ['home', 'roster', 'inbox', 'trade'].slice(0, 1 + i % 4) }); }
    if (i % 5 === 0) { ev.push({ n: 'err', m: ERR[(i + d) % 3] + ' ' + (100 + i), src: 'app.' + (d % 2 ? 'abc123de' : 'ff00aa11') + '.js:' + (100 + i), fn: 'render', s: SCR[i % SCR.length], g: 1, t: [SCR[i % SCR.length], 'advance', 'trade_propose'] }); if (i % 10 === 0) ev.push({ n: 'ee', m: ERR[(i + d) % 3], src: 'app.js', fn: 'render' }); }
    ev.push({ n: 'end', s: SCR[(i * 7 + d) % SCR.length], w: [5, 40, 260, 900][i % 4], y: STAGES[i % STAGES.length], t: [SCR[i % SCR.length], 'advance', SCR[(i + 2) % SCR.length]] });
    assert.equal(await call('POST', '/api/v1/tele', { v: 1, d: uid, ver, ev }, { ip: '10.2.' + i + '.' + d }, at), 202); n++; }
  const server = http.createServer(async (q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return r.end(html); }
    if (!q.url.startsWith('/api/') && !/^\/stats(\/|$|\?)/.test(q.url)) { r.writeHead(404); return r.end(); }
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
    assert.equal(await p.getAttribute('.pix-dash', 'href'), '/stats/', '게임 관리자 탭의 대시보드 열기 버튼');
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
    const SUB = { src: ['유입 경로별', '방문 경로', '들어온 사이트', 'UTM 링크 성과', 'UTM 링크 만들기'], env: ['기기 종류별', '첫 세션이 끝난 화면', '접속 시간대·요일'], chg: ['지난주 대비', '버전별 배포 전후'], use: ['기능 사용', '사용 프로필', '화면 방문·재방문', '메일 버튼 클릭'], eff: ['기능 효과', '다음 날 복귀'], ret: ['처음 시작한 주 코호트별 복귀', '처음 시작한 버전별 복귀', '첫 세션에서 첫 진행까지', '세션 끝 직전 화면 3개'], err: ['오류 묶음', '오류 직전 행동 3개'], exp: ['AI 분석용 내보내기', '표별 CSV'] };
    assert.ok((await p.evaluate(() => document.querySelector('.pix-k3').innerText)).includes('이번 주 핵심 3줄'));
    /* part 3: insights card on top (inside the screen), each line has 자세히; 자세히 opens its sub-tab */
    const IN = await p.evaluate(() => { const c = document.querySelector('.pix-hd'), r = c.getBoundingClientRect(); return { t: c.innerText, bottom: Math.round(r.bottom), ih: innerHeight, go: [...c.querySelectorAll('button[data-a="pixGo"]')].map(x => x.dataset.v), ask: !!c.querySelector('button[data-a="pixAsk"]'), n: (PIX.d.insights || []).length }; });
    assert.ok(IN.t.includes('이번 주 인사이트') && IN.ask && IN.n > 0 && IN.go.length === IN.n, '인사이트 칸 ' + JSON.stringify(IN).slice(0, 300)); assert.ok(IN.bottom <= IN.ih + 1, '인사이트 칸이 화면 밖');
    await p.click('.pix-hd button[data-a="pixGo"]'); await p.waitForFunction(v => PIX.sub === String(v).split(':')[0], IN.go[0]);
    if (shots) await p.screenshot({ path: path.join(shots, 'play-insight-go-1366.png') });
    for (const [k, words] of Object.entries(SUB)) { await p.click(`.pix-tabs button[data-v="${k}"]`); await p.waitForFunction(v => PIX.sub === v && document.querySelector('.pix-body.pix-' + v), k);
      const tx = await p.evaluate(() => document.querySelector('.pix-body').innerText); for (const w of words) assert.ok(tx.includes(w), k + ' ' + w);
      f = await fit(p); assert.equal(f.y, 0, k + ' PC 페이지 스크롤'); assert.ok(f.sw, k + ' PC 가로 넘침');
      const b = await p.evaluate(() => { const c = document.querySelector('.pix-body'), r = c.getBoundingClientRect(); return { bottom: Math.round(r.bottom), ih: innerHeight, sh: c.scrollHeight, ch: c.clientHeight, oy: getComputedStyle(c).overflowY }; });
      assert.ok(b.bottom <= b.ih + 1, k + ' 본문 칸이 화면 밖 ' + JSON.stringify(b)); if (b.sh > b.ch + 2) assert.ok(/auto|scroll/.test(b.oy), k + ' 본문 칸 안 스크롤');
      if (k === 'env') { await p.click('.pix-dims3 button[data-v="os"]'); await p.waitForFunction(() => PIX.dim === 'os'); f = await fit(p); assert.equal(f.y, 0, '기기 탭 차원 바꾼 뒤 페이지 스크롤'); }
      if (k === 'src') { await p.selectOption('select[data-pixu="s"]', 'youtube'); await p.fill('input[data-pixu="c"]', 'Notice 1218'); const o = await p.evaluate(() => document.querySelector('#pixUtmOut').value || document.querySelector('#pixUtmOut').innerText); assert.ok(/utm_source=youtube&utm_medium=[a-z_]+&utm_campaign=notice-1218/.test(o), 'UTM 링크 ' + o); }
      if (shots) await p.screenshot({ path: path.join(shots, 'play-insight-' + k + '-1366.png') }); }
    const dl = await p.evaluate(async () => { const r = await fetch('/api/v1/admin/insight/export?days=30&format=zip', { headers: { Authorization: 'Bearer ' + ADM.key } }); const b = new Uint8Array(await r.arrayBuffer()); return { s: r.status, pk: b[0] === 0x50 && b[1] === 0x4b, n: b.length }; });
    assert.ok(dl.s === 200 && dl.pk, 'zip 받기 ' + JSON.stringify(dl));
    assert.equal(await p.evaluate(async () => (await fetch('/api/v1/admin/insight/export?days=30&format=json')).status), 403, '키 없이 내보내기 403');
    await p.click('.pix-tabs button[data-v="exp"]'); const [d0] = await Promise.all([p.waitForEvent('download'), p.click('.pix-dl button[data-v="zip"]')]); assert.ok(/^play-insight-.*\.zip$/.test(d0.suggestedFilename()), d0.suggestedFilename());
    console.log('PC 1366 하위 탭 8개 통과 · zip ' + dl.n + 'B');
    const q = await open(390, 844); f = await fit(q); assert.ok(f.sw, '휴대폰 390 가로 넘침 ' + f.w);
    for (const k of Object.keys(SUB)) { await q.click(`.pix-tabs button[data-v="${k}"]`); await q.waitForFunction(v => PIX.sub === v, k); f = await fit(q); assert.ok(f.sw, k + ' 휴대폰 390 가로 넘침 ' + f.w);
      if (shots && (k === 'use' || k === 'ret' || k === 'src' || k === 'env')) await q.screenshot({ path: path.join(shots, 'play-insight-' + k + '-390.png'), fullPage: true }); }
    if (shots) await q.screenshot({ path: path.join(shots, 'play-insight-390.png'), fullPage: true });
    console.log('휴대폰 390 통과');
    /* 12-18 /stats dashboard: key once (kept only in this browser, sent only as a header), every menu, sortable tables, export, logout; PC no page scroll, 390 no overflow */
    const MENU = [['overview', '개요', ['오늘', '최근 7일', '최근 30일', '활성 기기', '신규 기기', '1일 복귀율', '7일 복귀율', '평균 플레이', '오류 겪은 기기·일', '이번 주 인사이트', '유입 경로', '시작 퍼널', '가장 많이 멈춘 화면', '새 오류']],
      ['src', '유입', ['유입 경로', '방문 경로', '첫 유입별 지표', 'UTM 링크 성과', '들어온 사이트']], ['funnel', '퍼널·이탈', ['시작 퍼널', '여기서 멈춘다', '게임 연차별 이탈']], ['feat', '기능 사용', ['기능 효과', '기능 사용']],
      ['ret', '복귀', ['복귀 곡선', '처음 온 주별', '처음 버전별']], ['env', '기기', ['기기 종류별 지표', '접속 시간대·요일']], ['err', '오류', ['오류 묶음', '지난주 대비 오류 묶음']], ['ver', '버전 비교', ['버전별 배포 전후', '세션 100당 오류', '지난주 대비']],
      ['exp', '내보내기·AI', ['전체 zip', 'AI에 물어보기', '복사하기']], ['utm', 'UTM 링크 만들기', ['붙일 곳', '매체', '캠페인 이름']]];
    const dash = async (w, h, pre) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }); const p = await ctx.newPage(), urls = []; p.on('request', x => urls.push(x.url())); p.on('pageerror', e => errs.push('stats ' + String(e)));
      if (pre) await p.addInitScript(k => { try { localStorage.setItem('fo-stats-key', k); } catch (e) {} }, pre); await p.goto(url + 'stats/'); return { p, urls, ctx }; };
    const fitD = p => p.evaluate(() => ({ y: document.documentElement.scrollHeight <= innerHeight + 1, sw: document.documentElement.scrollWidth <= innerWidth + 1, w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
    const { p: d1, urls: u1 } = await dash(1366, 768);
    await d1.waitForSelector('#k'); assert.ok(/noindex/.test(await d1.content()), 'noindex 메타');
    await d1.fill('#k', 'wrong-key'); await d1.press('#k', 'Enter'); await d1.waitForFunction(() => /키가 맞지 않습니다/.test(document.body.innerText));
    assert.equal(await d1.evaluate(() => localStorage.getItem('fo-stats-key')), null, '틀린 키는 기억하지 않음');
    if (shots) await d1.screenshot({ path: path.join(shots, 'stats-login-1366.png') });
    await d1.fill('#k', 'test-admin'); await d1.click('button[data-a="login"]'); await d1.waitForSelector('.kpi .kc', { timeout: 20000 });
    assert.equal(await d1.evaluate(() => localStorage.getItem('fo-stats-key')), 'test-admin', '이 브라우저에 기억');
    for (const [k, title, words] of MENU) { await d1.click('.menu a[href="#' + k + '"]'); await d1.waitForFunction(t => document.querySelector('main h2') && document.querySelector('main h2').innerText === t, title);
      const tx = await d1.evaluate(() => document.querySelector('main').innerText); for (const w of words) assert.ok(tx.includes(w), '대시보드 ' + k + ' ' + w);
      const f = await fitD(d1); assert.ok(f.y && f.sw, '대시보드 ' + k + ' PC 페이지 스크롤·넘침 ' + JSON.stringify(f));
      if (shots && ['overview', 'src', 'env', 'ret', 'exp', 'utm'].includes(k)) await d1.screenshot({ path: path.join(shots, 'stats-' + k + '-1366.png') }); }
    await d1.click('.menu a[href="#src"]'); await d1.waitForSelector('th button[data-t="visits"]');
    await d1.click('th button[data-t="visits"][data-k="sessions_return"]'); assert.equal(await d1.getAttribute('th button[data-t="visits"][data-k="sessions_return"]', 'aria-sort'), 'descending', '표 정렬');
    await d1.click('th button[data-t="visits"][data-k="sessions_return"]'); assert.equal(await d1.getAttribute('th button[data-t="visits"][data-k="sessions_return"]', 'aria-sort'), 'ascending', '표 정렬 뒤집기');
    await d1.click('.menu a[href="#utm"]'); await d1.selectOption('select[data-c="us"]', 'youtube'); await d1.fill('input[data-i="uc"]', 'Update 12');
    assert.ok(/\/\?utm_source=youtube&utm_medium=notice&utm_campaign=update-12$/.test(await d1.inputValue('#utmOut')), 'UTM 링크 ' + await d1.inputValue('#utmOut'));
    await d1.click('.menu a[href="#overview"]'); await d1.waitForSelector('.ins');
    const go = await d1.$('.ins button[data-a="go"]'); if (go) { await go.click(); await d1.waitForFunction(() => location.hash && location.hash !== '#overview'); }
    await d1.click('.menu a[href="#exp"]'); const [dz] = await Promise.all([d1.waitForEvent('download'), d1.click('button[data-a="dl"][data-v="zip"]')]); assert.ok(/\.zip$/.test(dz.suggestedFilename()), dz.suggestedFilename());
    await d1.selectOption('.top select[data-c="ver"]', '0.9-aaaaaaa'); await d1.waitForFunction(() => window.__stats.d && window.__stats.d.ver === '0.9-aaaaaaa');
    await d1.click('.top button[data-a="days"][data-v="30"]'); await d1.waitForFunction(() => window.__stats.d && window.__stats.d.days === 30);
    assert.ok(!u1.some(x => x.includes('test-admin') || x.includes('wrong-key')), '주소에 키 ' + u1.filter(x => /admin|key/.test(x)).join(' '));
    await d1.click('button[data-a="logout"]'); await d1.waitForSelector('#k'); assert.equal(await d1.evaluate(() => localStorage.getItem('fo-stats-key') || localStorage.getItem('fo-cup-admin')), null, '로그아웃이 키를 지움');
    console.log('대시보드 PC 1366 통과: 메뉴 ' + MENU.length + '개 · 요청 ' + u1.length + '개(주소에 키 없음)');
    const { p: d2, urls: u2 } = await dash(390, 844, 'test-admin'); await d2.waitForSelector('.kpi .kc', { timeout: 20000 });
    for (const [k, title] of MENU) { await d2.click('.menu a[href="#' + k + '"]'); await d2.waitForFunction(t => document.querySelector('main h2').innerText === t, title);
      const f = await fitD(d2); assert.ok(f.sw, '대시보드 ' + k + ' 휴대폰 390 가로 넘침 ' + f.w);
      if (shots && ['overview', 'src', 'exp'].includes(k)) await d2.screenshot({ path: path.join(shots, 'stats-' + k + '-390.png'), fullPage: true }); }
    assert.ok(!u2.some(x => x.includes('test-admin')), '휴대폰 주소에 키');
    console.log('대시보드 휴대폰 390 통과');
    assert.deepEqual(errs, [], '페이지 오류 ' + errs.join(' | '));
    console.log('플레이 분석 화면 점검 통과');
  } finally { if (b) await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
