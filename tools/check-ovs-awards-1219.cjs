/* Overseas 시상 · 올스타 · 기록실 screen check (owner 12-19). A new game, then one overseas season played with the real
   daily hooks (ovgDaily + ovawDaily) and the season close (ovawSeasonEnd); then the overseas league hub tabs for MLB, NPB,
   Triple-A and CPBL. Checks: the tabs render their content, PC 1366x768 has no page scroll, 390px has no horizontal overflow.
   Use: bash build.sh, then SHOT=artifacts/ovs-aw-1219/aw node tools/check-ovs-awards-1219.cjs (CHROMIUM_EXECUTABLE_PATH may be needed) */
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require('playwright');
(async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'));
  const server = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return r.end(html); } r.writeHead(404); r.end(); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
  const shot = process.env.SHOT || ''; if (shot) fs.mkdirSync(path.dirname(path.resolve(shot)), { recursive: true });
  let b, errs = [];
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' });
    const setup = async p => {
      p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.dismiss());
      await p.goto(url); await p.waitForFunction(() => typeof newGame === 'function' && UI.title === true, null, { timeout: 120000 });
      return p.evaluate(() => { DEMO.on = false; newGame(6); fdStart(); fdAdvance(false); let n = 0; while (G.fd && !G.fd.done && n++ < 500) fdAdvance(true); hireMgr(G.mmarket[0].id, 3); G.tut = { done: true, step: 99 }; G.medSet = true; UI.title = false;
        const y = G.year, d0 = G.day, end = ovgmBounds('NPB', y)[1]; let games = 0;
        for (let d = Math.max(d0, ovusStart(y) - 1); d <= end; d++) { G.day = d; games += ovgDaily(); ovawDaily(); }
        const n2 = ovawSeasonEnd(y); G.day = end + 1; UI.tab = 'overseas'; UI.it = UI.it || {}; UI.it.ovlv = 'stand'; render();
        return { y, games, leagues: n2, as: Object.keys(G.ovaw?.as?.[y] || {}) }; }); };
    const fit = p => p.evaluate(() => { window.scrollTo(0, 9999); return { scroll: scrollY, w: document.documentElement.scrollWidth, vw: innerWidth }; });
    const go = (p, lg, tab, sub) => p.evaluate(([lg, tab, sub]) => { UI.it.ovls = lg; UI.it.ovlh = tab; if (sub) UI.it['ovrm' + lg] = sub; render(); }, [lg, tab, sub]);
    const views = [['MLB', 'aw'], ['MLB', 'as'], ['MLB', 'rm', 'car'], ['MLB', 'rm', 'best'], ['MLB', 'rm', 'ms'], ['MLB', 'rm', 'hof'], ['NPB', 'aw'], ['NPB', 'as'], ['AAA', 'aw'], ['CPBL', 'aw']];
    const want = { aw: '.awb-h', as: '.ova-ast', car: '.am-lt', best: '.am-lt', ms: '.ova-ms, .empty-state', hof: '.ova-ms, .empty-state' };
    /* PC */
    const p = await b.newPage(); await p.setViewportSize({ width: 1366, height: 768 });
    const S = await setup(p); console.log('시즌', S); assert.equal(S.leagues, 4, '네 리그 시상'); assert.deepEqual(S.as.sort(), ['MLB', 'NPB']);
    for (const [lg, tab, sub] of views) { await go(p, lg, tab, sub); await p.waitForTimeout(150);
      const sel = want[sub || tab], n = await p.locator(sel).count(); assert.ok(n > 0, `${lg} ${tab} ${sub || ''} 내용 없음 (${sel})`);
      const f = await fit(p); assert.equal(f.scroll, 0, `${lg} ${tab} ${sub || ''}: PC 페이지 스크롤 ${JSON.stringify(f)}`); assert.ok(f.w <= f.vw, `${lg} ${tab}: PC 가로 넘침`);
      if (shot) await p.screenshot({ path: `${shot}_${lg}_${tab}${sub ? '_' + sub : ''}_1366.png` }); }
    const t = await p.evaluate(() => { UI.it.ovls = 'MLB'; UI.it.ovlh = 'aw'; render(); return document.querySelector('.ova-awb')?.innerText || ''; });
    assert.match(t, /MVP/); assert.match(t, /최고 투수상/); assert.match(t, /골드글러브/); assert.match(t, /실버슬러거/); assert.ok(!/사이영|사와무라/.test(t), '실존 인물 상 이름');
    /* reachable through the shell nav (the hub tab bar is replaced by the shell row) */
    for (const v of ['h:aw', 'h:as', 'h:rm']) { await p.evaluate(() => { UI.it.ovls = 'MLB'; UI.it.ovlh = 'stand'; render(); });
      const btn = p.locator(`[data-a="secgo"][data-v$="|ovGo|${v}"]:visible`); assert.ok(await btn.count() > 0, `상단 메뉴에 ${v} 없음`);
      await btn.first().click(); await p.waitForTimeout(150); assert.equal(await p.evaluate(() => UI.it.ovlh), v.slice(2), `${v} 이동`); }
    console.log('PC 1366x768: MLB·NPB·트리플A·CPBL 시상, 올스타, 기록실 4개 탭 통과 (페이지 스크롤 없음)');
    /* phone */
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const q = await ctx.newPage(); await setup(q);
    for (const [lg, tab, sub] of views) { await go(q, lg, tab, sub); await q.waitForTimeout(150);
      const w = await q.evaluate(() => ({ w: document.documentElement.scrollWidth, vw: innerWidth })); assert.ok(w.w <= w.vw, `${lg} ${tab} ${sub || ''}: 390 가로 넘침 ${JSON.stringify(w)}`);
      if (shot) await q.screenshot({ path: `${shot}_${lg}_${tab}${sub ? '_' + sub : ''}_390.png`, fullPage: true }); }
    console.log('휴대폰 390: 같은 화면 가로 넘침 없음 통과');
    assert.deepEqual(errs, [], '페이지 오류'); console.log('해외 시상 화면 점검 통과');
  } finally { if (b) await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
