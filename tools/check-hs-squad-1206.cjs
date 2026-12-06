/* HS director phase 2 (cafe 12-06h2): the 부원 tab (학업·기분·충성 table, per-player and per-group training selects, 면담)
   and the 일정 tab (fixed official schedule, practice-game opponents with booking, booked list with cancel) render without errors,
   the controls change state, and PC 1366x768 has no page scroll / 390px no horizontal overflow. SHOT=<dir> saves screenshots. */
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
    resignGM(); G.jobs=(G.jobs||[]).map(j=>Object.assign(j,{done:true})); schList(); const s=hsDirOpenings()[0]; hsDirTake(s); G.hsDir.bud=500; G.day=dnum(G.year,4,6);
    A.go('league:am'); UI.it=UI.it||{}; UI.it.amhub='dir'; UI.it.hsd='sq'; render(); });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`hs-squad-${tag}-${width}.png`)});} };
   let txt=await page.evaluate(()=>document.body.innerText);
   assert.ok(txt.includes('부원 관리')&&txt.includes('학업')&&txt.includes('기분')&&txt.includes('충성'),'squad view: '+txt.slice(0,300)); assert.ok(!/KBO/.test(txt),'league abbreviation');
   const rows=await page.evaluate(()=>document.querySelectorAll('table.hsq-t tbody tr').length), nM=await page.evaluate(()=>hsfMembers().length); assert.equal(rows,nM,'every named member listed');
   await fit('squad');
   /* per-player focus select and group select */
   const sel=page.locator('select[data-a="hsqFo"]').first(); const v=await sel.evaluate(el=>[...el.options].find(o=>o.value.endsWith(':study')).value); await sel.selectOption(v);
   const id=v.slice(0,v.lastIndexOf(':')); assert.equal(await page.evaluate(i=>G.hsDir.sq[i].fo,id),'study','focus saved');
   await page.locator('select[data-a="hsqGF"]').first().selectOption('P:rest');
   assert.ok(await page.evaluate(()=>hsfMembers().filter(x=>hsqGrp(x)==='P').every(x=>G.hsDir.sq[x.id].fo==='rest')),'group focus');
   await page.locator('button[data-a="hsqTalk"]').first().click(); assert.equal(await page.evaluate(()=>G.hsDir.tk.n),1,'talk counted');
   await fit('squad2');
   /* schedule tab */
   await page.evaluate(()=>{ UI.it.hsd='pg'; render(); });
   txt=await page.evaluate(()=>document.body.innerText);
   assert.ok(txt.includes('공식 일정')&&txt.includes('친선경기 잡기')&&txt.includes('주말리그')&&txt.includes('대학'),'schedule view: '+txt.slice(0,300));
   await page.locator('button[data-a="hsqPg"]').first().click(); assert.equal(await page.evaluate(()=>hsqPgList().length),1,'booked');
   txt=await page.evaluate(()=>document.body.innerText); assert.ok(/취소/.test(txt),'booked list');
   await fit('sched');
   await page.locator('button[data-a="hsqPgX"]').first().click(); assert.equal(await page.evaluate(()=>hsqPgList().length),0,'cancelled');
   /* a pending transfer request renders with its buttons */
   await page.evaluate(()=>{ const x=hsfMembers().find(z=>z.k==='e')||hsfMembers()[0]; G.hsDir.tro=[{id:String(x.id),n:x.n,why:'play',to:Object.keys(G.schools).find(k=>k!==G.hsDir.n),d:G.day,st:-1}]; UI.it.hsd='sq'; render(); });
   assert.equal(await page.locator('button[data-a="hsqTro"]').count(),2,'transfer request buttons');
   await fit('req');
   assert.deepEqual(errors,[],'page errors');
   await context.close();
  }
  console.log('PASS hs squad/schedule tabs');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
