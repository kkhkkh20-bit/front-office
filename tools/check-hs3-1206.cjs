/* HS director phase 3 (cafe 12-06h FC서울): the intake card (admission choice over quota, then 입부 테스트), the 12-month training plan,
   current/potential stars in the squad table, the 우리 학교 shortcut and the '다음 달 1일까지' advance button render without errors and work;
   PC 1366x768 has no page scroll, 390px no horizontal overflow. SHOT=<dir> saves screenshots (hs3-*.png). */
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
    resignGM(); G.jobs=(G.jobs||[]).map(j=>Object.assign(j,{done:true})); schList(); const s=hsDirOpenings()[0]; hsDirTake(s); G.hsDir.bud=500;
    /* next year's intake with 14 recruits for a 12-place quota */
    const Y=G.year+1; G.year=Y; G.day=dnum(Y,1,2); const U=amPipe().L, AR=areaDef(G.schools[s].area);
    withRng(rngHash('hs3shot',s),()=>{ for(let i=0;i<14;i++){ const e=amGenEntry(Y+2,false,0); e.s=s; e.a=AR.k; U[e.id]=e; } }); hsiIntake(Y);
    A.go('league:am'); UI.it=UI.it||{}; UI.it.amhub='dir'; UI.it.hsd='rec'; render(); });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`hs3-${tag}-${width}.png`)});} };
   let txt=await page.evaluate(()=>document.body.innerText);
   assert.ok(txt.includes('입부 정리')&&txt.includes('입부 확정'),'choice card: '+txt.slice(0,300)); assert.ok(!/KBO/.test(txt),'league abbreviation');
   assert.equal(await page.locator('button[data-a="hsiPick"]').count(),14,'14 recruits listed');
   assert.ok(await page.locator('.hsi-card .hsst').count()>=14,'stars on intake rows');
   /* the 다음 달 1일까지 button and the 우리 학교 shortcut */
   assert.equal(await page.locator('[data-a="hsMon"]').count()>=1,true,'month advance button');
   assert.ok(await page.locator('[data-a="hsdGo"][data-v="sq"]').count()>=1,'우리 학교 shortcut');
   await fit('intake-choice');
   for(let i=0;i<11;i++){ await page.locator('button[data-a="hsiPick"]:not(.primary)').first().click(); await page.waitForTimeout(450); } /* merge 12-06: taps 0.45 s apart; the rapid-tap guard (41_guard_boot) drops a different button within 0.4 s / 30 px of the last tap after a redraw, which hit this loop at 390px once the list scrolled */
   assert.equal(await page.evaluate(()=>hsiQI().pk.length),11,'picked 11');
   await page.locator('button[data-a="hsiOk"]').click();
   assert.equal(await page.evaluate(()=>hsiNamed(G.hsDir.n,G.year).length),11,'11 admitted');
   await page.evaluate(()=>{ hsfDaily(dobj(G.day)); render(); }); /* the tryout opens the next day check */
   txt=await page.evaluate(()=>document.body.innerText); assert.ok(txt.includes('입부 테스트')&&txt.includes('일반 입부'),'tryout card: '+txt.slice(0,300));
   assert.equal(await page.locator('button[data-a="hsfAdmit"]').count(),3,'1 place x 3 applicants');
   await page.locator('button[data-a="hsfAdmit"]').first().click(); assert.equal(await page.evaluate(()=>hsiNamed(G.hsDir.n,G.year).length),12,'walk-on admitted');
   await fit('intake-tryout');
   /* training calendar */
   await page.evaluate(()=>{ UI.it.hsd='tr'; render(); });
   txt=await page.evaluate(()=>document.body.innerText); assert.ok(txt.includes('연간 훈련 계획')&&txt.includes('이번 달'),'plan card');
   assert.equal(await page.locator('select[data-a="hsfPlanM"]').count(),12,'12 months');
   const sel=page.locator('select[data-a="hsfPlanM"]').nth(2); const v=await sel.evaluate(el=>[...el.options].find(o=>o.value.endsWith(':tech:1')).value); await sel.selectOption(v);
   assert.equal(await page.evaluate(k=>JSON.stringify(G.hsDir.tpP[k]),+v.split(':')[0]),'["tech",1]','plan saved');
   await fit('train');
   /* squad stars via the shortcut */
   await page.locator('[data-a="hsdGo"][data-v="sq"]').first().click();
   assert.equal(await page.evaluate(()=>UI.it.hsd),'sq','shortcut opens the squad');
   const st=await page.evaluate(()=>({rows:document.querySelectorAll('table.hsq-t tbody tr').length,stars:document.querySelectorAll('table.hsq-t .hsst').length}));
   assert.ok(st.rows>0&&st.stars===st.rows,'stars per row '+JSON.stringify(st));
   await fit('stars');
   /* a player page with stars */
   await page.evaluate(()=>{ const e=hsiNamed(G.hsDir.n,G.year)[0]; UI.amP=e.id; render(); });
   assert.ok(await page.locator('.hsst').count()>=1,'player page stars');
   await fit('player');
   assert.deepEqual(errors,[],'page errors');
   await context.close();
  }
  console.log('PASS hs3 intake/plan/stars/shortcut');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
