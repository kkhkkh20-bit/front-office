/* Editor phase 2 (owner 12-08, 72b_editor / 22f_editor): contract section (domestic multi-year, club option, service years; foreign salary, last season, re-sign years
   with the cap line) and the club finance section (three budgets, owner trust, parent support, ticket price). Applying through the screen edits, logs and flags;
   a cap-breaking foreign salary shows the warning. Sheet fits: PC 1366x768 no page scroll, 390x844 no horizontal overflow. SHOT=<dir> saves screenshots. */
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
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`editor2-${width}-${n}.png`)}); } };
   const fit=async w=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
     body:(()=>{ const b=document.querySelector('.edr-body'); return b?{sw:b.scrollWidth,cw:b.clientWidth}:null; })(),
     sheet:(()=>{ const s=document.querySelector('.edr-sheet'); if(!s)return null; const r=s.getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom}; })()}));
     assert.ok(m.sw<=m.cw+1,`${w} ${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${w} ${width}: PC page scroll ${m.sh}>${m.ch}`);
     if(m.body)assert.ok(m.body.sw<=m.body.cw+1,`${w} ${width}: editor body overflows sideways ${JSON.stringify(m.body)}`);
     if(m.sheet)assert.ok(m.sheet.l>=-1&&m.sheet.r<=width+1&&m.sheet.t>=-1&&m.sheet.b<=height+1,`${w} ${width}: sheet off screen ${JSON.stringify(m.sheet)}`); };
   const delayedPhoto=async label=>{
    const state=await page.evaluate(()=>{
     const inputs=Array.from(document.querySelectorAll('.edr-body [data-edr]'));
     const value=el=>el.type==='checkbox'?el.checked:el.value;
     const before=inputs.map(value);
     faceImageRefresh();
     return {n:inputs.length,kept:inputs.every((el,i)=>el.isConnected&&value(el)===before[i])};
    });
    assert.ok(state.n>0&&state.kept,'late portrait interrupted '+label+' entry');
   };
   const ids=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;save();render();
    const p=playersOf(G.user).filter(q=>!q.isP&&!q.foreign&&!q.faC).sort((a,b)=>ovr(b)-ovr(a))[0], f=Object.values(G.players).find(q=>q.foreign==='용병'&&q.team!=null&&!q.frehab);
    return {p:p.id,f:f.id}; });
   /* domestic: multi-year 3 years + club option 1 year */
   await page.evaluate(id=>A.edrOpen('p:'+id),ids.p); await page.locator('.edr-p [data-edr="multi"]').waitFor();
   await shot('player'); await fit('player');
   await page.locator('.edr-p [data-edr="multi"]').check(); await delayedPhoto('multi-year'); await page.locator('.edr-p [data-edr="yrs"]').fill('3'); await page.locator('.edr-p [data-edr="copt"]').selectOption('1');
   await page.locator('[data-a="edrApply"]').click(); await page.locator('.edr-msg').waitFor();
   const d=await page.evaluate(id=>{ const p=G.players[id]; return {faC:p.faC,yrs:p.yrs,co:p.cOpt&&p.cOpt.y,ed:G.edited&&G.edited.k,log:G.editLog&&G.editLog[0]&&G.editLog[0].k}; },ids.p);
   assert.ok(d.faC===true&&d.yrs===3&&d.co===1&&d.ed&&d.ed.includes('contract')&&d.log==='contract','domestic contract edit through the screen: '+JSON.stringify(d));
   await fit('player-applied');
   /* foreign: re-sign years and a cap-breaking salary -> warning */
   await page.evaluate(id=>A.edrOpen('p:'+id),ids.f); await page.locator('.edr-p [data-edr="rsy"]').waitFor(); await shot('foreign'); await fit('foreign');
   assert.ok(await page.locator('.edr-p [data-edr="fEnd"]').count()===1,'foreign last-season select missing');
   const years=page.locator('.edr-p [data-edr="rsy"]'),salary=page.locator('.edr-p [data-edr="sal"]');
   await years.fill('4');
   // Force the asynchronous placeholder -> portrait transition during a native edit.
   const refreshed=await page.evaluate(id=>{
     const draw=avImg, input=document.querySelector('.edr-p [data-edr="rsy"]');
     try{
       avImg=(o,big)=>o?.id===id?'<span class="av" data-test-portrait="ready"></span>':draw(o,big);
       render();
       return [input.isConnected,!!document.querySelector('.edr-who [data-test-portrait="ready"]')];
     }finally{ avImg=draw; renderSheet(); }
   },ids.f);
   assert.deepEqual(refreshed,[true,true],'A portrait refresh must update the photo and retain the input');
   assert.equal(await years.inputValue(),'4','A background render discarded the re-sign years');
   await salary.fill('틀림'); await page.locator('[data-a="edrApply"]').click();
   assert.match(await page.locator('.edr-msg').innerText(),/숫자/);
   assert.equal(await years.inputValue(),'4'); assert.equal(await salary.inputValue(),'틀림');
   await salary.fill('20000'); await page.evaluate(()=>renderSheet());
   assert.equal(await years.inputValue(),'4'); assert.equal(await salary.inputValue(),'20000');
   await salary.blur(); await delayedPhoto('foreign contract after blur');
   await page.locator('[data-a="edrApply"]').click(); await page.locator('.edr-msg').waitFor();
   const fr=await page.evaluate(id=>({rsy:G.players[id].rsy,sal:G.players[id].sal,msg:document.querySelector('.edr-msg').textContent}),ids.f);
   assert.ok(fr.rsy===4&&fr.sal===20000&&/주의: 외국인 선수 연봉 총액/.test(fr.msg),'foreign edit / cap warning: '+JSON.stringify(fr));
   assert.equal(await page.locator('.edr-msg.hint').count(),0,'cap warning cannot be hidden as help');
   await shot('foreign-warn'); await fit('foreign-warn');
   /* club finance */
   await page.evaluate(()=>A.edrOpen('team')); await page.locator('.edr-body [data-edr="trust"]').waitFor(); await shot('team'); await fit('team');
   for(const k of ['pay','sup','price'])assert.ok(await page.locator(`.edr-body [data-edr="${k}"]`).count()===1,'club field missing: '+k);
   await page.locator('.edr-body [data-edr="trust"]').fill('77'); await page.locator('[data-a="edrApply"]').click(); await page.locator('.edr-msg').waitFor();
   assert.equal(await page.evaluate(()=>team(UI.edr.tid).trust),77,'trust edit through the screen');
   await fit('team-applied');
   await page.evaluate(()=>A.edrClose());
   assert.deepEqual(errors,[],`${width}: page errors`);
   console.log(`ok editor2 ${width}x${height}`);
   await context.close();
  }
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
