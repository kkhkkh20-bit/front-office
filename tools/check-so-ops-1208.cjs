/* owner 12-08 (rival GM game ideas): 재정 > 재정 전망 (4월 말까지 월별 현금, 예산별 사용·예약·남음, 운영비 부서별, 3시즌 연봉),
   코치진 공석 표시·보직 능력 강조·'2군 코치진 구성을 퓨처스 감독에게 위임', 의료 요약 줄(출전 불가·제한 출전·복귀 후 관찰·피로 누적·경기력 부족·복귀 일정).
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
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`so-ops-${width}-${n}.png`)}); } };
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`); };
   await page.evaluate(()=>{ DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    n=0; while(n++<400&&!(period()==='season'&&dobj(G.day).m>=5)){ G.live=null;G.res=null;G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
      if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
    const P=playersOf(G.user); P[0].injOut=20; P[1].fat=80; P[2].reInj={left:5};
    const C=G.coach[G.user]; C.fp=null; C.rb=null; C.pc=null; if(G.auto)G.auto.cvac=false; save(); });
   /* 1. 재정 전망 */
   await page.evaluate(()=>{ A.go('club:fin'); A.itab('fin:out'); }); await page.locator('.fo-cash').first().waitFor();
   const fo=await page.evaluate(()=>{ const O=finOutlook(); return {txt:document.querySelector('.fo').innerText,months:document.querySelectorAll('.fo-m').length,n:O.months.length,end:O.end,cash:O.cash,set:O.set,ev:document.querySelectorAll('.fo-m.ev').length}; });
   assert.ok(fo.txt.includes('4월 말 예상 현금')&&fo.txt.includes('예산별 사용 현황')&&fo.txt.includes('운영비 부서별')&&fo.txt.includes('연봉 전망'),'재정 전망 sections');
   assert.equal(fo.months,fo.n,'one row per month'); assert.ok(fo.set!=null&&fo.ev===1,'settlement month marked '+JSON.stringify(fo));
   if(width>=1100)assert.ok(await page.locator('.fm-sub,.fmsh').first().innerText().then(t=>t.includes('재정 전망')),'재정 전망 tab in the header');
   await fit('finance outlook'); await shot('fin-out');
   /* 2. 코치진: 공석, 보직 능력 강조, 2군 위임 */
   await page.evaluate(()=>{ UI.coachCards=0; A.go('staff:coach'); }); await page.waitForTimeout(300);
   if(width>=1100){
     assert.ok((await page.locator('.sf-t tr.miss .vac').count())>=3,'공석 rows');
     await page.locator('.sf-post[data-v="fp"]').first().click(); await page.locator('.sf-abx').first().waitFor();
     const ab=await page.evaluate(()=>({dom:document.querySelectorAll('.sf-abx .dom').length,need:CDOM.fp.length,sel:!!document.querySelector('.sf-t tr.sel')})); assert.ok(ab.sel&&ab.dom===ab.need,'post abilities highlighted '+JSON.stringify(ab));
     await page.locator('.sf-post[data-v="hc"]').first().click(); const ab2=await page.evaluate(()=>({dom:document.querySelectorAll('.sf-abx .dom').length,need:CDOM.hc.length,all:document.querySelectorAll('.sf-abx .sf-ab>span').length})); assert.ok(ab2.dom===ab2.need&&ab2.all>ab2.dom,'filled post shows all abilities '+JSON.stringify(ab2));
     await fit('coach post'); await shot('coach-post');
   } else assert.ok((await page.locator('.st-r.st-emp').first().innerText()).includes('공석'),'phone 공석 row');
   assert.equal(await page.locator('input[data-a="cvac2"]').count(),1,'delegation checkbox');
   await page.locator('input[data-a="cvac2"]').click(); await page.waitForTimeout(300);
   const cv=await page.evaluate(()=>{ const C=G.coach[G.user]; return {on:!!G.auto.cvac2,fp:!!C.fp,rb:!!C.rb,pc:!!C.pc}; }); assert.ok(cv.on&&cv.fp&&cv.rb&&!cv.pc,'delegation fills 2군 only '+JSON.stringify(cv));
   assert.ok(await page.locator('input[data-a="cvac2"]').isChecked(),'checkbox stays on'); await fit('coach delegated'); await shot('coach-deleg');
   /* 3. 의료 요약 줄 */
   await page.evaluate(()=>A.go('staff:med')); await page.locator('.mo').first().waitFor();
   const mo=await page.evaluate(()=>({h:[...document.querySelectorAll('.mo h4')].map(h=>h.innerText.replace(/\s+/g,' ')),risk:(document.querySelector('.md-rk')||{getBoundingClientRect:()=>({height:999})}).getBoundingClientRect().height}));
   assert.deepEqual(mo.h.map(x=>x.replace(/\s*\d+$/,'')),['출전 불가','제한 출전','복귀 후 관찰','피로 누적','경기력 부족','복귀 일정'],'summary boxes '+mo.h);
   assert.ok(+mo.h[0].match(/\d+$/)[0]>=1&&+mo.h[1].match(/\d+$/)[0]>=1&&+mo.h[3].match(/\d+$/)[0]>=1,'counts '+mo.h); if(width>=1100)assert.ok(mo.risk>=150,'risk table squeezed '+mo.risk);
   await fit('medical'); await shot('med');
   assert.deepEqual(errors,[],'page errors'); await context.close(); console.log(width,'ok');
  }
  console.log('PASS so-ops 1208');
 } finally { if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
