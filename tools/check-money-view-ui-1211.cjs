/* 금액 표시 (owner 12-11): 설정 › 표시 › 금액 표시 = 그해 금액(default) / 실질 가치 (2026 prices). Checks: card + top chip show,
   money on the finance screen is divided by the price index, rendering in either mode leaves G identical, PC no page scroll,
   390px no horizontal overflow, no page errors. SHOT=<dir> saves before/after screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{
    localStorage.removeItem(MONEY_VIEW_KEY);_mvPref=null;
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    /* show a later season: 2028 prices are 15873/14397 of 2026 (display check only, the page is never saved) */
    G.year=2028;G.day=G.cal.open+20;render(); });
   const fit=async(tag)=>{ const a=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(a.sw<=a.cw+1,`${width} ${tag}: horizontal overflow ${a.sw}>${a.cw}`); if(width>=1100)assert.ok(a.sh<=a.ch+1,`${width} ${tag}: page scroll ${a.sh}>${a.ch}`); };
   const shot=async n=>{ if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)});} };
   const finTxt=()=>page.evaluate(()=>{ A.go('club:fin'); return document.querySelector('main')?.innerText||document.body.innerText; });
   const j0=await page.evaluate(()=>JSON.stringify(G));
   const nom=await finTxt(); await fit('finance nominal'); await shot('fin-before');
   assert.equal(await page.locator('.mvchip').count(),0,'chip shown while default');
   await page.evaluate(()=>{ A.go('cfg:set'); UI.it=Object.assign(UI.it||{},{setg:fmOn()?'view':'menu'}); render(); });
   await page.locator('text=금액 표시').first().waitFor(); await fit('settings'); 
   await page.locator('button[data-a="moneyView"][data-v="real"]').click();
   assert.equal(await page.evaluate(()=>localStorage.getItem(MONEY_VIEW_KEY)),'real');
   await shot('settings-after');
   const real=await finTxt(); await fit('finance real'); await shot('fin-after');
   const chip=page.locator('.mvchip').first(); assert.ok(await chip.count()>0,'2026 value chip missing'); assert.match(await chip.getAttribute('title'),/2026년 가치 기준/);
   const k=await page.evaluate(()=>mvIdx()); assert.ok(k>1.05,'index '+k);
   const salN=await page.evaluate(()=>money(team(G.user)&&playersOf(G.user).reduce((a,p)=>a+(p.sal||0),0)));
   assert.notEqual(nom,real,'finance screen unchanged in real mode');
   const j1=await page.evaluate(()=>{ for(const t of ['home','roster','club:fin','transfer','trade'])try{ A.go(t); }catch(e){} return JSON.stringify(G); });
   await page.evaluate(()=>{ moneyRealSet(false); for(const t of ['home','roster','club:fin','transfer','trade'])try{ A.go(t); }catch(e){} });
   const j2=await page.evaluate(()=>JSON.stringify(G));
   assert.equal(j1,j2,'real-mode rendering changed the game state');
   assert.equal(await page.evaluate(()=>money(1000)),'10억','outside a view money stays nominal');
   assert.deepEqual(errors,[],'page errors: '+errors.join(' | '));
   console.log(`ok ${width}: index ${k.toFixed(4)}, state ${j0===j2?'same as start':'changed only by navigation'}`);
   await context.close();
  }
  console.log('PASS money view UI');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
