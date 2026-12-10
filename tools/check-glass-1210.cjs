/* Glass body warnings and injury editor (owner 12-10, 45b injGlass / 72b_editor edrInjView): the editor's injury section edits proneness, days left,
   chronic parts and history through the screen; a player with three hamstring injuries in three years shows the 유리몸 tag and the scout sentence on his
   profile. Sheet fits: PC 1366x768 no page scroll, 390x844 no horizontal overflow. SHOT=<dir> saves screenshots. */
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
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`glass-${width}-${n}.png`)}); } };
   const fit=async w=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
     body:(()=>{ const b=document.querySelector('.edr-body'); return b?{sw:b.scrollWidth,cw:b.clientWidth}:null; })()}));
     assert.ok(m.sw<=m.cw+1,`${w} ${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${w} ${width}: PC page scroll ${m.sh}>${m.ch}`);
     if(m.body)assert.ok(m.body.sw<=m.body.cw+1,`${w} ${width}: editor body overflows sideways ${JSON.stringify(m.body)}`); };
   const id=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;
    const p=playersOf(G.user).filter(q=>!q.isP&&!q.foreign&&!(q.injOut>0)).sort((a,b)=>ovr(b)-ovr(a))[0];
    p.injHist=[400,250,90].map((a,i)=>({y:G.year,d:G.day-a,days:25,k:'ham1',part:'햄스트링',sev:2,bk:G.day-a+25,ret:G.day-a+25,id:'ui1210:'+i}));
    injStart(p,{days:30,k:'ham1'}); save(); render(); return p.id; });
   /* profile: tag next to the name and the scout warning in the report */
   await page.evaluate(id=>A.player(id),id); await page.waitForTimeout(300);
   const prof=await page.evaluate(()=>({pill:!!document.querySelector('#sheet .glass-p'),txt:document.querySelector('#sheet').textContent}));
   assert.ok(prof.pill&&/햄스트링을 네 번 다쳤습니다|햄스트링을 세 번 다쳤습니다/.test(prof.txt),'profile warning missing');
   await shot('profile'); await fit('profile');
   await page.evaluate(()=>{ UI.sheet=null; renderSheet(); });
   /* editor injury section */
   await page.evaluate(id=>A.edrOpen('p:'+id),id); await page.locator('.edr-p [data-edr="inj"]').waitFor();
   await page.locator('.edr-p [data-edr="inj"]').scrollIntoViewIfNeeded(); await shot('editor'); await fit('editor');
   const iv=(await page.locator('.edr-p [data-edr="inj"]').getAttribute('data-o'))==='32'?'33':'32'; await page.locator('.edr-p [data-edr="inj"]').fill(iv); await page.locator('.edr-p [data-edr="injDays"]').fill('7');
   await page.locator('.edr-p [data-edr-chr="햄스트링"]').uncheck(); await page.locator('.edr-p [data-edr-del="ui1210:0"]').check();
   await page.locator('[data-a="edrApply"]').click(); await page.locator('.edr-msg').waitFor();
   const d=await page.evaluate(id=>{ const p=G.players[id]; return {inj:p.inj,out:p.injOut,chr:injChronic(p,'햄스트링'),n:p.injHist.length,del:!p.injHist.some(h=>h.id==='ui1210:0'),ed:isEdited()}; },id);
   assert.ok(Math.abs(d.inj-iv/100)<1e-9&&d.out===7&&!d.chr&&d.n===3&&d.del&&d.ed,'editor injury edit through the screen: '+JSON.stringify(d));
   await page.locator('.edr-p [data-edr="inj"]').scrollIntoViewIfNeeded(); await shot('editor-applied'); await fit('editor-applied');
   await page.evaluate(()=>A.edrClose());
   assert.deepEqual(errors,[],`${width}: page errors`);
   console.log(`ok glass ${width}x${height}`);
   await context.close();
  }
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
