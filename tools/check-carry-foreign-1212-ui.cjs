/* carry-foreign-1212: 재정 > 올해 예산 shows the budget carryover line (작년에 아낀 영입·연봉 예산 …를 영입 +…, cap note when capped).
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
   await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const t=team(G.user); t.indie=false; const r=b3Of(G.user); r.leanU=6000; r.lean0=3000; r.lean=Math.min(r.lean0,b3LeanCap(r));
    save(); A.go('club:fin'); A.itab('fin:bud'); });
   await page.locator('.b3t').first().waitFor();
   const txt=await page.locator('.b3-n.keep').first().innerText(); const r=await page.evaluate(()=>{ const r=b3Of(G.user); return {lean:r.lean,cap:b3LeanCap(r)}; });
   assert.ok(txt.includes('작년에 아낀 영입·연봉 예산')&&txt.includes('영입 +'),'carry line missing: '+txt);
   if(r.lean<3000)assert.ok(txt.includes('상한: 영입 기본 예산의 20%'),'cap note missing: '+txt);
   const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
   assert.ok(m.sw<=m.cw+1,`${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width}: page scroll ${m.sh}>${m.ch}`);
   if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.locator('.b3-n.keep').first().scrollIntoViewIfNeeded(); await page.screenshot({path:path.join(process.env.SHOT,`carry-${width}.png`)}); }
   assert.deepEqual(errors,[],'page errors');
   console.log(`${width}: ok · ${txt.split(' · ').find(s=>s.includes('아낀'))}`);
   await context.close(); }
  console.log('PASS carry-foreign-1212 ui');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
