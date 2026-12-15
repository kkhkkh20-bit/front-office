/* Owner 11-26 (FM-style finances): finance tab sub-views 재정 보고서 / 대출 / 약정 지출 at 1366, 1024 and 390.
   Report table shows income and expense categories with totals equal to budget(); the loan form takes a bank loan through the UI
   (cash and the loan table update); the commitments table lists the loan instalments. PC no page scroll, 390 no horizontal overflow.
   FIN_1126_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.FIN_1126_OUT||path.join(os.tmpdir(),'finance-1126');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'finance-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,1024,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(2);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   G.aiTruth=1; /* as after the first played day */ const A=G.sea.att=G.sea.att||{}; A[G.user]=A[G.user]||{n:0,sum:0,so:0,best:0}; A[G.user].mo={4:{n:11,att:150000,tk:1500,fb:60},5:{n:12,att:170000,tk:1700,fb:70}}; /* two played months for the monthly table */
   worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  const tab=async k=>{ await page.evaluate(k=>{UI.it=UI.it||{};UI.it.fin=k;A.go('club:fin');},k); await page.locator(`.itabs>button.on[data-v="fin:${k}"],nav button.on[data-a="secgo"][data-v="club|fin|itab|fin:${k}"]`).first().waitFor({state:'visible'}); };
  await t('재정 보고서: categories, totals equal budget(), parent strength, monthly',async()=>{
   await tab('rep'); await page.locator('.fr-t').first().waitFor({state:'visible'});
   const v=await page.evaluate(()=>{ const b=budget(),B=finBreak(b.inc,b.exp),txt=document.querySelector('.fin-rep').innerText; return {ok:B.I===sum(b.inc.map(x=>x[1]))&&B.E===sum(b.exp.map(x=>x[1])),I:money(B.I),E:money(B.E),txt}; });
   assert.ok(v.ok,'category totals equal the ledger');
   for(const s of ['입장 수입','중계권','스폰서','유니폼·상품 판매','광고·마케팅 수입','선수 연봉·계약금','감독·코치·스태프','수입 합계','지출 합계','시즌권','모기업 재력','월별 추이','4월'])assert.ok(v.txt.includes(s),'shows '+s);
   assert.ok(v.txt.includes(v.I)&&v.txt.includes(v.E),'totals shown '+v.I+' '+v.E);
   await fit(); await page.screenshot({path:path.join(OUT,`report-${width}.png`)});});
  await t('대출: take a bank loan through the form, loan row and cash update',async()=>{
   // 12-02: parent clubs -> independent clubs only. Verify both cases.
   assert.equal(await page.evaluate(()=>loanTerms(G.user,'bank').ok),false);
   await tab('loan');
   assert.equal(await page.locator('[data-a="loanGo"]').count(),0,'a parent club cannot submit a bank loan');
   assert.equal(await page.locator('.fin-loan [data-v="club:owner"]').count(),1,'owner support link');
   await page.evaluate(()=>{team(G.user).indie=true;worldReset();});
   await tab('loan'); const c0=await page.evaluate(()=>team(G.user).cash);
   // Source picker → bank only for independent clubs. Assert the visible source and the actual loan record.
   assert.match(await page.locator('.fin-loan').innerText(),/은행 대출/);
   assert.equal(await page.evaluate(()=>UI.loanF.src),'bank');
   await page.locator('[data-a="loanSet"][data-v="amt:1000"]').click(); await page.locator('[data-a="loanSet"][data-v="yrs:2"]').click();
   await fit(); await page.screenshot({path:path.join(OUT,`loan-form-${width}.png`)});
   await page.locator('[data-a="loanGo"]').click(); await page.locator('.fin-loan .fr-t tbody tr').first().waitFor({state:'visible'});
   const s=await page.evaluate(()=>({cash:team(G.user).cash,L:loanList(G.user).map(l=>({amt:l.amt,n:l.n,src:l.src}))}));
   assert.deepEqual(s.L,[{amt:1000,n:2,src:'bank'}],'one bank loan 10억 / 2 years'); assert.equal(s.cash,c0+1000,'cash +10억');
   await fit(); await page.screenshot({path:path.join(OUT,`loan-${width}.png`)});});
  await t('약정 지출: loan instalments in the commitments table',async()=>{
   await tab('cmt'); await page.locator('.cm-t').waitFor({state:'visible'});
   const v=await page.evaluate(()=>{ const C=commitView(G.user),txt=document.querySelector('.cm-t').innerText; return {txt,rep:C.rows.find(r=>r[0]==='대출 원금 상환')[1].filter(x=>x>0).map(money)}; });
   assert.ok(v.rep.length>=1&&v.txt.includes('대출 원금 상환')&&v.rep.every(x=>v.txt.includes(x)),'loan instalments listed '+v.rep);
   await fit(); await page.screenshot({path:path.join(OUT,`commit-${width}.png`)});});
  await t('no page errors',async()=>{assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('finance 11-26 OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
