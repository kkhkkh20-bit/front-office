/* agc-pool-1212: 영입·계약 > 외국인 > 아시아쿼터 shows the role-type pill on candidates; 스태프·육성 > 스카우트 > 해외 에이전시 lists introduced clients.
   Checked at 1366x768 and 390x844: PC no page scroll, 390 no horizontal overflow, no page errors. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'); let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const n=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    G.startY=G.year-1; G.day=dnum(G.year,12,2); /* a later winter: the Asia-quota types are on (aqCapOn) */
    for(let i=0;i<8;i++){ const q=newForeign('아시아',{market:true}); G.fmarket.push(q.id); }
    for(const k of ['ns','bl'])agcState(k,G.user).rel=100; let m=0; for(const k of ['ns','bl','cb'])m+=agcIntro(k,3,G.user,agcClients(k),{kind:'용병',isP:null}).length;
    UI.ff=Object.assign({t:'yb',r:'all',s:'cur'},UI.ff||{},{t:'asia'}); save(); A.go('transfer:foreign'); return m; });
   await page.waitForTimeout(300);
   const pills=await page.evaluate(()=>[...document.querySelectorAll('.pill.acc')].map(x=>x.textContent).filter(t=>/불펜 투수|강속구|수비형|컨택·주루|유망주/.test(t)));
   assert.ok(pills.length>0,`${width}: no Asia type pill`);
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`); };
   await fit('asia');
   if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`asia-${width}.png`)}); }
   await page.evaluate(()=>{ A.agcOpen(); });
   await page.waitForTimeout(300);
   const intro=await page.locator('.pill.acc',{hasText:'소개'}).count();
   assert.ok(intro>0||n===0,`${width}: introduced clients not listed`);
   await fit('agency');
   if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,`agency-${width}.png`)});
   assert.deepEqual(errors,[],'page errors');
   console.log(`${width}: ok · types ${[...new Set(pills)].join(',')} · intros ${n} listed ${intro}`);
   await context.close(); }
  console.log('PASS agc-pool-1212 ui');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
