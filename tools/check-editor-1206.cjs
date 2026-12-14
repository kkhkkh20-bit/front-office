/* In-game editor (owner 12-06, 72b_editor / 22f_editor): first open shows the ladder-consequence confirm; the player window and team grid each have a body
   that scrolls inside (PC no page scroll, 390 no horizontal overflow). Applying a changed rating through the screen sets the sticky G.edited flag,
   writes the edit log and recomputes OVR; the ladder register button is then disabled with the reason. On 어려움 the '편집' button and the settings entry are gone.
   Checked at 1600x900 and 390x844. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1600,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`editor-${width}-${n}.png`)}); } };
   const fit=async w=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
     sheet:(()=>{ const s=document.querySelector('#edr-menu,#edr-pp .edr-pp,.edr-sheet'); if(!s)return null; const r=s.getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom}; })()}));
     assert.ok(m.sw<=m.cw+1,`${w} ${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${w} ${width}: PC page scroll ${m.sh}>${m.ch}`);
     if(m.sheet)assert.ok(m.sheet.l>=-1&&m.sheet.r<=width+1&&m.sheet.t>=-1&&m.sheet.b<=height+1,`${w} ${width}: sheet off screen ${JSON.stringify(m.sheet)}`); };
   const pid=await page.evaluate(()=>{
    FO_RNG=FrontOfficeCore.createSeededRandom(1206);DEMO.on=false;newGame(1);G.tut={done:true,step:99};G.medSet=true;UI.title=false;save();render();
    const p=playersOf(G.user).filter(q=>!q.isP&&!q.foreign).sort((a,b)=>ovr(b)-ovr(a))[0]; UI.sheet=p.id; renderSheet(); return p.id; });
   await page.locator('#sheet .edr-b:visible').first().waitFor(); /* '편집' next to 고치기 on the player sheet */
   await page.locator('#sheet .edr-b:visible').first().click();
   // Old single-player sheet → contextual window, keeping the same ladder/OVR checks.
   await page.locator('.edr-dd-ack').waitFor(); await shot('confirm'); await fit('confirm');
   assert.equal(await page.evaluate(()=>G.edited===undefined&&!(G.cfg&&G.cfg.edrAck)),true,'opening the editor tainted the save');
   await page.locator('[data-a="edrMenuAck"]').click(); await page.locator('#edr-pp .edr-pp').waitFor();
   assert.equal(await page.evaluate(()=>UI.edrPP.id),pid);
   assert.equal(await page.evaluate(()=>G.edited===undefined),true,'confirming tainted the save');
   await shot('player'); await fit('player');
   /* change one rating through the form (display scale) and apply */
   await page.click('#edr-pp [data-a="ppTab"][data-v="abil"]');
   const inp=page.locator('#edr-pp [data-tc$="|r.con"]'); const cur=+(await inp.inputValue()); await inp.fill(String(cur>=60?cur-6:cur+6));
   const o0=await page.evaluate(id=>ovr(G.players[id]),pid);
   await page.locator('#edr-pp [data-a="ppApply"]').click(); await page.locator('#edr-pp .pp-msg').waitFor();
   const st=await page.evaluate(id=>({ed:G.edited,log:(G.editLog||[]).map(x=>x.k),undo:edrStack().length,o:ovr(G.players[id]),msg:document.querySelector('#edr-pp .pp-msg').textContent}),pid);
   // Direct edrPlayer (one entry) → edtApply records the rating and its roster transaction, one Undo.
   assert.ok(st.ed&&st.ed.n===2&&st.o!==o0,'apply did not edit/flag/recompute: '+JSON.stringify(st));
   assert.deepEqual(st.log,['roster','rating']);
   assert.equal(st.undo,1);
   await shot('player-applied'); await fit('player-applied');
   await page.click('#edr-pp .pp-more');
   await page.click(`#edr-menu [data-a="edrMenuPick"][data-v="tbl:${pid}"]`);
   assert.equal(await page.evaluate(()=>UI.edr.v),'tbl');
   await page.locator(`[data-row="${pid}"].edt-hit`).first().waitFor();
   await page.evaluate(()=>A.edrOpen('grid')); await page.locator('.edr-t').waitFor(); await shot('grid'); await fit('grid');
   const g0=await page.evaluate(()=>G.edited.n); const gi=page.locator('.edr-t tr[data-id] input.edr-n[data-k="pow"]').first(); const gv=+(await gi.inputValue()); await gi.fill(String(gv>=60?gv-4:gv+4));
   await page.locator('[data-a="edrApply"]').click(); await page.waitForFunction(n=>G.edited.n===n+1,g0);
   await page.evaluate(()=>A.edrOpen('team')); await page.locator('.edr-body [data-edr="cash"]').waitFor(); await shot('team'); await fit('team');
   await page.evaluate(()=>A.edrClose());
   /* ladder: register button disabled with the reason */
   await page.evaluate(()=>{ A.go('uld:lobby'); }); await page.waitForTimeout(300);
   const lad=await page.evaluate(()=>{ const b=document.querySelector('[data-a="ulReg"]'); return b?{dis:b.disabled,why:(document.querySelector('.ul-edited')||{}).textContent||''}:null; });
   if(lad){ assert.equal(lad.dis,true,'ladder register button enabled on an edited save'); assert.match(lad.why,/에디터를 사용한 저장은 래더에 등록할 수 없습니다/); await shot('ladder'); }
   /* 어려움: no '편집' button, settings card shows the reason only */
   await page.evaluate(id=>{ G.cfg.hard=true; UI.sheet=id; renderSheet(); },pid); await page.waitForTimeout(100);
   assert.equal(await page.locator('#sheet .edr-b').count(),0,'편집 button on 어려움');
   assert.match(await page.evaluate(()=>edrCard()),/쉬움·보통 난이도에서만/,'settings card on 어려움');
   assert.deepEqual(errors,[],`${width}: page errors`);
   await context.close();
  }
  console.log('PASS editor 1206 UI (1600, 390)');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
