/* HS director phase 1 (cafe 12-06h): the 운영 이사 page lists every high school with region/strength/facility/budget filters and
   apply buttons (odds shown, refusal cooldown), the "프로 구단 단장 제의 받지 않기" checkbox toggles G.hsNoPro, and the inbox
   고교 야구부 tab stays on its own empty state (새 소식 없음 + school page links) instead of bouncing to 전체.
   PC 1366x768 has no page scroll; 390px has no horizontal overflow. SHOT=<dir> saves screenshots. */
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
    resignGM(); G.jobs=(G.jobs||[]).map(j=>Object.assign(j,{done:true})); UI.it=UI.it||{}; UI.it.amhub='dir'; });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`hs-apply-${tag}-${width}.png`)});} };
   await page.evaluate(()=>{ A.go('league:am'); UI.it.amhub='dir'; render(); });
   let txt=await page.evaluate(()=>document.body.innerText);
   assert.ok(txt.includes('모든 고교에 지원')&&txt.includes('가능성')&&txt.includes('프로 구단 단장 제의 받지 않기'),'open view: '+txt.slice(0,300)); assert.ok(!/KBO/.test(txt),'league abbreviation');
   const all=await page.evaluate(()=>document.querySelectorAll('table.hsd-all tbody tr').length), nSch=await page.evaluate(()=>Object.keys(schList()).length);
   assert.equal(all,nSch,'every school listed');
   await fit('all');
   /* filters: region select narrows the list */
   const area=await page.evaluate(()=>Object.values(schList())[0].area);
   await page.locator('select[data-a="hsdF"]').first().selectOption(`a:${area}`);
   const rows=await page.evaluate(a=>[...document.querySelectorAll('table.hsd-all tbody tr td:nth-child(2)')].map(td=>td.innerText.trim()),area);
   assert.ok(rows.length>0&&rows.length<nSch&&rows.every(x=>x===area),'region filter '+rows.join(','));
   await page.locator('select[data-a="hsdF"]').nth(1).selectOption('lv:top');
   const lvs=await page.evaluate(()=>[...document.querySelectorAll('table.hsd-all tbody tr td:nth-child(3)')].map(td=>+td.innerText));
   assert.ok(lvs.every(v=>v>=65),'strength filter '+lvs.join(','));
   await page.evaluate(()=>{ UI.hsdF=null; render(); });
   /* setting checkbox */
   await page.locator('input[data-a="hsNoPro"]').first().click(); assert.equal(await page.evaluate(()=>!!G.hsNoPro),true,'setting on');
   assert.equal(await page.evaluate(()=>document.querySelector('input[data-a="hsNoPro"]').checked),true,'checkbox checked');
   /* apply to a school that refuses (guarded confirm), then cooldown shows */
   const bad=await page.evaluate(()=>{ const open=hsDirOpenings(); const S=Object.values(schList()).find(S=>!open.includes(S.n)&&u01('hsdApp',S.n+':'+G.year+':'+G.day)>=hsDirOdds(S.n)); return S&&S.n; });
   assert.ok(bad,'refusing school');
   await page.evaluate(n=>{ hsDirApply(n); render(); },bad); /* A.hsdApp goes through the GUARD confirm */
   assert.ok(await page.evaluate(n=>hsDirCool(n)>0&&!G.hsDir,bad),'refused + cooldown');
   txt=await page.evaluate(()=>document.querySelector('table.hsd-all').innerText); assert.ok(/\d+일 뒤/.test(txt),'cooldown shown');
   await fit('refused');
   /* take an opening school, then the inbox 고교 야구부 tab */
   await page.evaluate(()=>{ hsDirTake(hsDirOpenings()[0]); const n=G.hsDir.n; G.mail=G.mail.filter(m=>m.from!==n&&!(G.schools[m.from])); UI.tab='inbox'; UI.mf='hs'; UI.mfFrom=null; UI.mfUnread=false; render(); });
   txt=await page.evaluate(()=>document.body.innerText);
   assert.equal(await page.evaluate(()=>UI.mf),'hs','stays on HS tab');
   assert.ok(txt.includes('새 소식 없음'),'empty state: '+txt.slice(0,300));
   assert.ok(await page.evaluate(()=>!!document.querySelector('[data-a="mf"][data-v="hs"]')),'HS tab button');
   await fit('inbox-hs0');
   await page.locator('.ibx-hs0 button[data-a="hsdGo"][data-v="staff"]').click();
   assert.deepEqual(await page.evaluate(()=>[UI.tab,UI.it.amhub,UI.it.hsd]),['league','dir','staff'],'link to school page');
   /* with school mail the tab lists it */
   await page.evaluate(()=>{ mail(G.hsDir.n,'점검 소식','본문',{kind:'경력'}); UI.tab='inbox'; UI.mf='hs'; render(); });
   txt=await page.evaluate(()=>document.body.innerText); assert.ok(txt.includes('점검 소식')&&!txt.includes('새 소식 없음'),'HS mail listed');
   await fit('inbox-hs1');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok'); await context.close();
  }
  console.log('PASS hs dir apply 1206');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
