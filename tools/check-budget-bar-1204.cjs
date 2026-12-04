/* Budget bar (owner 12-04, FM-style): 재정 > 올해 예산 has ONE bar 연봉 | 영입 | 운영 with two handles.
   Left handle moves money only 연봉<->영입 (r.mv), right handle only 영입<->운영 (r.mo); limits are b3MoveRange / b3OpsRange
   (parent club: owner cap, trust < 35 refuses). Drag at 1366 and 390, keyboard, live numbers before release, render keeps the save,
   PC no page scroll, 390 no horizontal overflow, no page errors. SHOT=<dir> saves screenshots. */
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
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`budget-bar-${width}-${n}.png`)}); } };
   await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const t=team(G.user); t.indie=false; t.trust=60; const r=b3Of(G.user); r.mv=0; r.mo=0; UI.b3hit=null; save(); A.go('club:fin'); A.itab('fin:bud'); });
   await page.locator('.b3bar').first().waitFor();
   const st=()=>page.evaluate(()=>{ const r=b3Of(G.user), A=b3Allow(G.user,r), bar=document.querySelector('.b3bar'), d=JSON.parse(bar.dataset.b3bar);
    return {mv:r.mv,mo:r.mo,p:Math.round(A.p),s:Math.round(A.s),o:Math.round(A.o),d,R:b3MoveRange(G.user),RO:b3OpsRange(G.user),
     txt:{p:bar.querySelector('[data-b3="p"]').textContent,s:bar.querySelector('[data-b3="s"]').textContent,o:bar.querySelector('[data-b3="o"]').textContent,hint:bar.querySelector('[data-b3="hint"]').textContent}}; });
   const layout=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
     modal:!!document.querySelector('.modal.show,.modal-bg.show,dialog[open]'),sl:document.querySelectorAll('input[data-a="b3sl"],input[data-a="b3so"]').length,
     hs:[...document.querySelectorAll('.b3h')].map(h=>{ const b=h.getBoundingClientRect(); return {w:b.width,h:b.height,r:b.right,l:b.left}; }),
     bars:[...document.querySelectorAll('.b3bar *')].filter(e=>{ const c=getComputedStyle(e); return c.borderLeftStyle!=='none'&&parseFloat(c.borderLeftWidth)>=2&&c.borderTopStyle==='none'; }).length}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    assert.ok(!m.modal,'popup shown'); assert.equal(m.sl,0,'old range sliders still on the page'); assert.equal(m.bars,0,'left accent bars');
    assert.equal(m.hs.length,2,'two handles'); for(const h of m.hs){ assert.ok(h.w>=32&&h.h>=32,'handle hit area '+JSON.stringify(h)); assert.ok(h.l>=0&&h.r<=m.cw+1,'handle off screen '+JSON.stringify(h)); } };
   const center=async k=>{ const b=await page.locator('.b3h-'+k).boundingBox(); return {x:b.x+b.width/2,y:b.y+b.height/2}; };
   const trackW=async()=>(await page.locator('.b3track').boundingBox()).width;
   /* 1. render alone keeps the save */
   const same=await page.evaluate(()=>{ const a=JSON.stringify(G); render(); A.itab('fin:bud'); render(); return a===JSON.stringify(G); }); assert.ok(same,'render changed the save');
   await layout('start'); await shot('before');
   const s0=await st(); assert.ok(s0.d.hi>s0.d.lo,'left handle has room '+JSON.stringify(s0.R)); assert.ok(s0.d.ohi>s0.d.olo,'right handle has room '+JSON.stringify(s0.RO));
   assert.ok(/억|만/.test(s0.txt.p)&&/억|만/.test(s0.txt.s)&&/억|만/.test(s0.txt.o),'segment labels '+JSON.stringify(s0.txt));
   const tot=s0.p+s0.s+s0.o;
   /* 2. left handle: drag right a bit, live numbers move before release, then commit only 연봉<->영입 */
   { const c=await center('l'), w=await trackW(), dx=Math.max(20,w*.08); await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x+dx/2,c.y,{steps:3}); await page.mouse.move(c.x+dx,c.y,{steps:3});
     const live=await st(); assert.equal(live.mv,s0.mv,'committed before release'); assert.notEqual(live.txt.p,s0.txt.p,'연봉 label not live while dragging'); assert.equal(live.txt.o,s0.txt.o,'운영 moved with the left handle');
     await page.mouse.up(); const s1=await st(); assert.ok(s1.mv>s0.mv&&s1.mv<=s0.d.hi,'left drag mv '+s1.mv); assert.equal(s1.mo,s0.mo,'left drag changed 운영 move'); assert.equal(s1.o,s0.o,'left drag changed 운영');
     assert.ok(Math.abs(s1.p-s0.p-(s1.mv-s0.mv))<=1&&Math.abs(s0.s-s1.s-(s1.mv-s0.mv))<=1,'연봉/영입 not moved 1:1'); assert.ok(Math.abs(s1.p+s1.s+s1.o-tot)<=2,'total changed');
     await layout('left drag'); await shot('after-left'); }
   /* 3. left handle far right: stops at the limit, hint shown */
   { const s=await st(), c=await center('l'); await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x+width,c.y,{steps:5}); await page.mouse.up(); const s2=await st();
     assert.equal(s2.mv,s.d.hi,'left handle past its limit '+s2.mv+'/'+s.d.hi); assert.ok(s2.txt.hint.length>0,'no hint at the limit'); assert.equal(s2.mo,s.mo,'운영 moved'); }
   /* 3b. handles on top of each other (영입 near 0 after step 3): dragging left must move the left handle (영입 back from 연봉) */
   { const s=await st(), a=await center('l'), b=await center('r');
     if(Math.abs(a.x-b.x)<10&&s.d.lo<s.mv){ await page.mouse.move(b.x,b.y); await page.mouse.down(); await page.mouse.move(b.x-40,b.y,{steps:4}); await page.mouse.up(); const s6=await st();
       assert.ok(s6.mv<s.mv&&s6.mo===s.mo,'overlapping handles: left drag did not move 연봉->영입 '+JSON.stringify([s.mv,s6.mv,s.mo,s6.mo])); console.log(width,'overlap ok'); } }
   /* 4. keyboard on the left handle: ArrowLeft = 1억 back to 영입 */
   { const s=await st(); await page.locator('.b3h-l').focus(); await page.keyboard.press('ArrowLeft'); const s3=await st(); assert.equal(s3.mv,s.mv-100,'ArrowLeft '+s.mv+'->'+s3.mv);
     const ar=await page.evaluate(()=>{ const h=document.querySelector('.b3h-l'); return {role:h.getAttribute('role'),now:+h.getAttribute('aria-valuenow'),t:h.getAttribute('aria-valuetext'),f:document.activeElement===h}; });
     assert.ok(ar.role==='slider'&&ar.now===s3.mv&&/연봉으로|영입으로|조정 없음/.test(ar.t)&&ar.f,'aria / focus '+JSON.stringify(ar)); }
   await page.evaluate(()=>{ b3Of(G.user).mv=0; UI.b3hit=null; render(); }); /* handles apart again for the right-handle checks */
   /* 5. right handle: drag left (영입 -> 운영) past the owner cap: stops at b3OpsRange hi (<= cap), 연봉 untouched */
   { const s=await st(), c=await center('r'); await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x-30,c.y,{steps:3});
     const live=await st(); assert.notEqual(live.txt.o,s.txt.o,'운영 label not live'); assert.equal(live.txt.p,s.txt.p,'연봉 moved with the right handle');
     await page.mouse.move(c.x-width,c.y,{steps:5}); await page.mouse.up(); const s4=await st();
     assert.equal(s4.mo,s.d.ohi,'right handle limit '+s4.mo+'/'+s.d.ohi); assert.ok(s4.mo<=s4.RO.cap,'over the owner cap'); assert.equal(s4.mv,s.mv,'right drag changed 연봉 move'); assert.equal(s4.p,s.p,'right drag changed 연봉');
     assert.ok(Math.abs(s4.o-s.o-(s4.mo-s.mo))<=1&&Math.abs(s.s-s4.s-(s4.mo-s.mo))<=1,'영입/운영 not moved 1:1');
     if(s.d.ohi>=Math.floor(s.RO.cap/100)*100)assert.ok(s4.txt.hint.includes('구단주 승인 한도'),'cap hint '+s4.txt.hint);
     await layout('right drag'); await shot('after-right'); }
   /* 6. right handle back right with the keyboard (End = no move) */
   { await page.locator('.b3h-r').focus(); await page.keyboard.press('End'); const s5=await st(); assert.equal(s5.mo,Math.max(0,s5.d.olo),'End on right handle '+s5.mo); }
   /* 7. trust < 35: right handle refuses more, rule hint shown; clicking a segment changes nothing */
   { await page.evaluate(()=>{ team(G.user).trust=30; render(); }); const s=await st(); assert.ok(s.txt.hint.includes('신뢰 35 미만'),'trust hint '+s.txt.hint);
     const c=await center('r'); await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x-width,c.y,{steps:4}); await page.mouse.up(); const s6=await st(); assert.ok(s6.mo<=s.mo,'trust<35 still moved to 운영');
     const tb=await page.locator('.b3track').boundingBox(); const before=await page.evaluate(()=>JSON.stringify(G)); await page.mouse.click(tb.x+tb.width*.5,tb.y+tb.height/2); assert.equal(await page.evaluate(()=>JSON.stringify(G)),before,'segment click changed the save'); }
   /* 8. independent club: both ways free (운영 -> 영입 below zero) */
   { await page.evaluate(()=>{ const t=team(G.user); t.trust=60; t.indie=true; b3Of(G.user).mo=0; render(); }); const s=await st(); assert.ok(s.d.olo<0||s.d.lO<=0,'indie lo '+JSON.stringify(s.RO));
     if(s.d.olo<0){ const c=await center('r'); await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x+width,c.y,{steps:4}); await page.mouse.up(); const s7=await st(); assert.equal(s7.mo,s.d.olo,'indie 운영 -> 영입'); assert.equal(s7.p,s.p,'indie right drag changed 연봉'); }
     await page.evaluate(()=>{ team(G.user).indie=false; b3Of(G.user).mo=0; render(); }); }
   await layout('end');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok'); await context.close();
  }
  console.log('PASS budget bar 1204');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
