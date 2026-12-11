/* HS director season (owner 12-02): the director screen has a 훈련·행사 tab (training plan buttons, pending event choices, event log)
   and the 영입 tab shows 입부생 점검 · 입부 테스트 in Jan~Feb with admit buttons. PC 1366x768 has no page scroll; 390px has
   no horizontal overflow; no league abbreviation; no thin left accent bars. SHOT=<dir> saves screenshots. */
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
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    resignGM(); const s=hsDirOpenings()[0]; hsDirTake(s); const J=G.hsDir, Y=G.year+1;
    G.day=dnum(Y,1,2); G.year=Y; hsfDaily(dobj(G.day)); G.day=dnum(Y,2,10); hsfDaily(dobj(G.day));
    J.evL=J.evL||[]; for(let i=0;i<6;i++)J.evL.push({d:G.day-i,t:'시험 행사 '+i,tone:i%3-1});
    UI.it=UI.it||{}; UI.it.amhub='dir'; UI.it.hsd='tr'; });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    const bars=await page.evaluate(()=>[...document.querySelectorAll('.hsj *')].filter(e=>{ const c=getComputedStyle(e); return c.borderLeftStyle!=='none'&&parseFloat(c.borderLeftWidth)>=2&&c.borderRightStyle==='none'; }).length); assert.equal(bars,0,`${width} ${tag}: left accent bar`);
    if(process.env.SHOT){
     fs.mkdirSync(process.env.SHOT,{recursive:true});
     await page.evaluate(()=>{const t=document.getElementById('toast'); if(t)t.style.display='none';});
     await page.screenshot({path:path.join(process.env.SHOT,`hs-season-${tag}-${width}.png`)});
    } };
   await page.evaluate(()=>{ A.go('league:am'); render(); }); let txt=await page.evaluate(()=>document.querySelector('.hsj')?document.querySelector('.hsj').innerText:'');
   assert.ok(txt.includes('훈련 계획')&&txt.includes('행사·사건')&&txt.includes('학부모 총회'),'training tab: '+txt.slice(0,300)); assert.ok(!/KBO/.test(txt),'league abbreviation');
   const task=page.locator('.hsj select[data-a="hs3Task"]').first();
   await task.waitFor(); const taskId=await task.getAttribute('data-v'), oldTask=await task.inputValue();
   const nextTask=await task.locator('option').evaluateAll(options=>options.find(o=>!o.selected).value);
   assert.notEqual(nextTask,oldTask);
   await task.selectOption(nextTask);
   assert.equal(await page.evaluate(id=>hs3View(G.hsDir.n).rows.find(x=>String(x.id)===id).k,taskId),nextTask,'task change');
   await fit('train');
   await page.locator('.hsj button[data-a="hsfPlan"][data-v="tech:0"]').first().click(); const P=await page.evaluate(()=>hsfPlan()); assert.equal(P.f,'tech','plan click');
   await page.locator('.hsj button[data-a="hsfAns"]').first().click(); const pa=await page.evaluate(()=>{ const E=hsfEv('pa'+G.year); return E&&E.c; }); assert.equal(pa,0,'event answer');
   await page.evaluate(()=>{ UI.it.hsd='rec'; render(); }); txt=await page.evaluate(()=>document.querySelector('.hsj').innerText);
   assert.ok(txt.includes('입부 테스트')&&txt.includes('올해 신입생'),'rec tab: '+txt.slice(0,300)); await fit('walkon');
   await page.locator('.hsj button[data-a="hsfAdmit"]').first().click(); const adm=await page.evaluate(()=>hsfWo().adm.length); assert.equal(adm,1,'admit');
   await fit('admitted');
   await page.evaluate(()=>{ const y=G.year,J=G.hsDir; G.day=dnum(y,3,1); const S=G.amL=amNewSeason(y,true); const a=amTourSpan(y,AM_TOURS()[0])[0]; for(let d=G.day;d<=a;d++){G.day=d;amPlayDay(S,d);} UI.it.hsd='comp';render(); });
   await page.getByText('시즌 달력',{exact:true}).waitFor();
   await page.getByText('전국대회 대진표',{exact:true}).waitFor();
   await page.getByText(/권역 순위표/).first().waitFor();
   await page.getByText(/진행 중/).last().waitFor(); await fit('competition');
   await page.evaluate(()=>{
    const S=G.amL, n=G.hsDir.n;
    for(let i=0;i<21;i++){
     if(Object.values(S.hsdPitch?.[n]||{}).some(([d,pc])=>d===G.day&&pc>0))break;
     amPlayDay(S,++G.day);
    }
    UI.it.hsd='game'; render();
   });
   const board=page.getByRole('heading',{name:/^투수 상태판/});
   await board.waitFor();
   await page.getByRole('columnheader',{name:'투수 피로'}).waitFor();
   const topFatigue=await page.locator('.hs3-pitch tbody tr').first().locator('td').last().innerText();
   assert.ok(parseInt(topFatigue,10)>0,'actual workload appears first');
   if(width<1100)await board.evaluate(el=>el.scrollIntoView({block:'start'}));
   await fit('fatigue');
   await page.getByText('박스스코어 요약',{exact:true}).first().click(); await fit('pitch-and-box');
   /* stage 2 (12-11): operating policy on the 지도자 tab; the coach refuses by style */
   await page.evaluate(()=>{ const S=hsDirSchool(); S.coach.sty='엄격형'; UI.hspAsk=null; UI.it.hsd='staff'; render(); });
   await page.locator('.hsj .hsp').waitFor();
   await page.locator('.hsj button[data-a="hspSel"][data-v="ace:90"]').click(); await page.locator('.hsj button[data-a="hspSel"][data-v="pri:nat"]').click();
   await page.locator('.hsj button[data-a="hspGo"]').click(); const pol=await page.evaluate(()=>amPol(G.hsDir.n));
   assert.equal(pol.ace,105,'strict coach refuses 90'); assert.equal(pol.pri,'nat','priority accepted');
   txt=await page.evaluate(()=>document.querySelector('.hsj').innerText); assert.ok(txt.includes('지난 협의에서 거절')&&!/KBO/.test(txt),'policy result: '+txt.slice(0,300)); if(process.env.SHOT)await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; }); await fit('policy');
   /* cafe 12-11: 102 schools and 13 weekend-league groups from the next Jan 1 */
   await page.evaluate(()=>{ amFillOpen(G.year); const y=G.year; G.day=dnum(y,3,1); const S=G.amL=amNewSeason(y,true); const a=amTourSpan(y,AM_TOURS()[0])[0]; for(let d=G.day;d<=a;d++){G.day=d;amPlayDay(S,d);} UI.it.hsd='comp';render(); });
   await page.getByText('시즌 달력',{exact:true}).waitFor(); if(process.env.SHOT)await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; }); const ng=await page.evaluate(()=>amGroups().length); assert.equal(ng,13,'13 groups'); await fit('competition-102');
   await page.evaluate(()=>{ const n=Object.keys(G.amL.res).find(n=>n!==G.hsDir.n&&schList()[n]); clubPageOpen('sch:'+n,'home'); });
   await page.getByRole('button',{name:'육성·투수',exact:true}).click();
   await page.getByRole('heading',{name:/육성 과제/}).waitFor();
   await page.getByRole('columnheader',{name:'투수 피로'}).waitFor();
   assert.equal(await page.locator('select[data-a="hs3Task"]').count(),0,'AI tasks read-only');
   await fit('ai-development');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok'); await context.close();
  }
  console.log('PASS hs season ui 1203');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
