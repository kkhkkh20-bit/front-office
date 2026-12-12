/* First-winter home card (onboarding 12-12): 8 steps with deadline/status/buttons, collapse, no page scroll at 1366x768, no horizontal overflow at 390.
   SHOT=dir writes screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const root=path.join(__dirname,'..'); let server,browser;
  try{
    server=await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(),errors=[]; page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{ FO_RNG=seededRand('onboard-winter-ui'); DEMO.on=false; newGame(3,{real:true}); G.cfg=Object.assign({},G.cfg,{hard:false}); UI.title=false; winHoldAuto(); A.tab('home'); render(); });
      const card=page.locator('.hw-win'); await card.waitFor();
      assert.equal(await card.locator('.hw-wn>li').count(),8);
      const txt=await card.innerText(); for(const s of ['보류 명단','외국인 재계약','FA 시장','외국인 영입','연봉 협상','스태프 점검','2차 드래프트','캠프 준비','11월 25일','1월 31일','직원에게 맡기기'])assert.ok(txt.includes(s),'missing '+s);
      const check=async(name)=>{ const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        assert.ok(m.w<=m.cw+1,`${width} ${name} horizontal overflow ${m.w}>${m.cw}`); if(width===1366)assert.ok(m.h<=m.ch+1,`${width} ${name} page scroll ${m.h}>${m.ch}`);
        if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; document.querySelector('.hw-win')?.scrollIntoView({block:'start'}); }); await page.screenshot({path:path.join(process.env.SHOT,`onboard-${name}-${width}.png`)}); } };
      await check('open');
      await card.locator('button[data-a="winFold"]').click(); await page.locator('.hw-win.fold').waitFor(); assert.equal(await page.locator('.hw-win.fold .hw-wn>li').count(),8); assert.equal(await page.locator('.hw-win.fold .hw-wn button').count(),0); await check('fold');
      await page.waitForTimeout(500); /* 0.4s rapid-tap guard (41_guard_boot) */ await page.locator('.hw-win button[data-a="winFold"]').click(); await page.waitForFunction(()=>document.querySelector('.hw-win:not(.fold) .hw-wn button[data-a="guideGo"]'));
      await page.evaluate(()=>{ G.tut.done=true; render(); }); assert.equal(await page.locator('.hw-win').count(),0,'finished guide shows nothing');
      assert.deepEqual(errors,[]); await context.close(); console.log('ok',width);
    }
  } finally { await browser?.close(); await server?.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
