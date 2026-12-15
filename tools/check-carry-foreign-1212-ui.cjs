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
   await page.evaluate(()=>withRng(1214,()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const t=team(G.user); t.indie=false; const r=b3Of(G.user); r.leanU=6000; r.lean0=3000; r.lean=Math.min(r.lean0,b3LeanCap(r));
    save(); A.go('club:fin'); A.itab('fin:bud'); }));
   const ledger=page.locator('details.fin-ledger');
   const summary=ledger.locator('summary'),line=ledger.locator('.b3-n.keep');
   await summary.waitFor();
   assert.equal(await ledger.evaluate(el=>el.open),false,'itemized ledger starts closed');
   const checkLine=async()=>{
    if(!await ledger.evaluate(el=>el.open))await (width<1100?summary.tap():summary.click());
    await ledger.locator('.fin-balances').waitFor();
    await line.waitFor();
    const text=await line.innerText();
    const r=await page.evaluate(()=>{
     const r=b3Of(G.user),cap=Math.round((r.sign+(r.fab||0))*.2);
     const amount=Math.min(cap,Math.round(r.leanU*.5));
     return {cap,actual:r.lean,amount,capped:amount<r.lean0,used:money(r.leanU),added:money(amount)};
    });
    assert.ok(r.cap>1,'need a non-zero signing allowance');
    assert.equal(r.actual,r.amount,'carryover amount');
    assert.ok(text.includes('작년에 아낀 영입·연봉 예산 '+r.used+'의 50%를 영입 +'+r.added),'carry line missing: '+text);
    assert.equal(text.includes('상한: 영입 기본 예산의 20%'),r.capped,'cap explanation: '+text);
    const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
     sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width}: horizontal overflow ${m.sw}>${m.cw}`);
    if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width}: page scroll ${m.sh}>${m.ch}`);
    if(process.env.SHOT){
     fs.mkdirSync(process.env.SHOT,{recursive:true});
     await line.scrollIntoViewIfNeeded();
     await page.screenshot({path:path.join(process.env.SHOT,`carry-${width}${r.capped?'':'-below'}.png`)});
    }
    console.log(width,r.capped?'capped':'below cap',r.used,'→',r.added);
    return r.capped;
   };
   const first=await checkLine();
   await page.evaluate(first=>{
    const r=b3Of(G.user),cap=b3LeanCap(r);
    r.lean0=first?Math.floor(cap/2):cap+1;
    r.leanU=r.lean0*2;
    r.lean=Math.min(r.lean0,cap);
    render();
   },first);
   assert.equal(await checkLine(),!first,'check both sides of the cap');
   assert.deepEqual(errors,[],'page errors');
   await context.close(); }
  console.log('PASS carry-foreign-1212 ui');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
