/* Budget adjust (owner 12-04, FM 예산 조정): 재정 > 올해 예산 shows the table only; '예산 조정 ▾' opens an anchored panel with one bar
   연봉 | 영입 | 운영 and two handles. Left handle = 연봉<->영입 (r.mv), right handle = 영입<->운영 (r.mo); limits = b3MoveRange / b3OpsRange
   (parent club: owner cap, trust < 35 refuses). Dragging only previews (G unchanged), 취소/Esc/outside discards, 확인 applies exactly the preview.
   Checked at 1366 and 390: PC no page scroll, 390 no horizontal overflow, panel on screen (phone: full width), no page errors. SHOT=<dir> saves screenshots. */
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
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`budget-adj-${width}-${n}.png`)}); } };
   await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const t=team(G.user); t.indie=false; t.trust=60; const r=b3Of(G.user); r.mv=0; r.mo=0; save(); A.go('club:fin'); A.itab('fin:bud'); });
   await page.locator('.b3t').first().waitFor();
   const gj=()=>page.evaluate(()=>JSON.stringify(G,(k,v)=>k==='rdg'?undefined:v)); /* G.rdg is the save fingerprint stamped by a debounced save, not game state */
   const same=(a,b,msg)=>{ if(a===b)return; let i=0; while(i<a.length&&a[i]===b[i])i++; assert.fail(msg+' @'+i+': '+a.slice(Math.max(0,i-160),i+60)+' ### '+b.slice(Math.max(0,i-20),i+60)); };
   const st=()=>page.evaluate(()=>{ const r=b3Of(G.user), A=b3Allow(G.user,r), pop=document.querySelector('.b3pop'), q=k=>pop?pop.querySelector(`[data-b3="${k}"]`).textContent:null;
    return {mv:r.mv,mo:r.mo,p:Math.round(A.p),s:Math.round(A.s),o:Math.round(A.o),RO:b3OpsRange(G.user),open:!!pop,pv:_b3pv?{mv:_b3pv.mv,mo:_b3pv.mo,d:_b3pv.d}:null,
     txt:pop?{p:q('p'),s:q('s'),o:q('o'),hint:q('hint'),chg:q('chg'),cap:q('cap')}:null,
     rl:_b3pv?b3BarRange(_b3pv.d,'l',_b3pv.mv,_b3pv.mo):null, rr:_b3pv?b3BarRange(_b3pv.d,'r',_b3pv.mv,_b3pv.mo):null}; });
   const layout=async tag=>{ const m=await page.evaluate(()=>{ const p=document.querySelector('.b3pop'), b=p&&p.getBoundingClientRect();
     return {sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
     pop:b?{l:b.left,r:b.right,t:b.top,b:b.bottom}:null,modal:!!document.querySelector('.modal.show,.modal-bg.show,dialog[open]'),pageBar:!!document.querySelector('main .b3bar'),
     hs:[...document.querySelectorAll('.b3pop .b3h')].map(h=>{ const r=h.getBoundingClientRect(); return {w:r.width,h:r.height}; }),
     bars:[...document.querySelectorAll('.b3pop *')].filter(e=>{ const c=getComputedStyle(e); return c.borderLeftStyle!=='none'&&parseFloat(c.borderLeftWidth)>=2&&c.borderTopStyle==='none'; }).length}; });
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    assert.ok(!m.modal,'modal overlay'); assert.ok(!m.pageBar,'bar still on the page'); assert.equal(m.bars,0,'left accent bars');
    if(m.pop){ assert.ok(m.pop.l>=0&&m.pop.r<=m.cw+1&&m.pop.t>=0&&m.pop.b<=height+1,'panel off screen '+JSON.stringify(m.pop)); if(width<700)assert.ok(m.pop.l<=9&&m.pop.r>=m.cw-9,'phone panel not full width '+JSON.stringify(m.pop));
      assert.equal(m.hs.length,2,'two handles'); for(const h of m.hs)assert.ok(h.w>=32&&h.h>=32,'handle hit area '+JSON.stringify(h)); } };
   const center=async k=>{ const b=await page.locator('.b3pop .b3h-'+k).boundingBox(); return {x:b.x+b.width/2,y:b.y+b.height/2}; };
   const drag=async(k,dx,steps=4)=>{ const c=await center(k); await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x+dx,c.y,{steps}); await page.mouse.up(); };
   const open=async()=>{ await page.locator('.b3adj').first().click(); await page.locator('.b3pop').waitFor(); };
   /* 1. closed: table only, render keeps the save */
   assert.ok(await page.evaluate(()=>{ const a=JSON.stringify(G); render(); return a===JSON.stringify(G); }),'render changed the save');
   assert.equal(await page.locator('.b3adj').count(),1,'one 예산 조정 button'); assert.equal((await page.locator('.b3adj').innerText()).trim(),'예산 조정 ▾','button text');
   await layout('closed'); await shot('closed');
   /* 2. open, drag both handles: preview only */
   const g0=await gj(), s0=await st(); await open(); const s1=await st(); assert.ok(s1.open&&s1.pv,'panel open');
   assert.ok(s1.rl[1]>s1.rl[0]&&s1.rr[1]>s1.rr[0],'both handles movable '+JSON.stringify([s1.rl,s1.rr]));
   { const w=(await page.locator('.b3pop .b3track').boundingBox()).width; await drag('l',Math.max(20,w*.08)); }
   let s2=await st(); assert.ok(s2.pv.mv>s0.mv&&s2.pv.mo===s0.mo,'left drag preview '+JSON.stringify(s2.pv)); assert.notEqual(s2.txt.p,s1.txt.p,'연봉 label not live'); assert.equal(s2.txt.o,s1.txt.o,'운영 moved with left handle');
   assert.ok(s2.txt.chg.includes('영입 → 연봉'),'change line '+s2.txt.chg); same(await gj(),g0,'left drag changed G');
   await drag('r',-width,6); const s3=await st(); assert.equal(s3.pv.mo,s3.rr[1],'right handle stops at its limit'); assert.ok(s3.pv.mo<=s3.RO.cap,'over owner cap'); assert.equal(s3.pv.mv,s2.pv.mv,'right drag moved 연봉');
   assert.equal(s3.txt.p,s2.txt.p,'연봉 label moved with right handle'); assert.ok(s3.txt.hint.length>0||s3.txt.cap.includes('구단주 승인 한도'),'no hint at the limit'); assert.ok(s3.txt.cap.includes('구단주 승인 한도'),'cap line '+s3.txt.cap);
   assert.ok(s3.pv.d.ls-(s3.pv.mv-s0.mv)-(s3.pv.mo-s0.mo)>=0,'joint limit: 영입 left below zero'); same(await gj(),g0,'right drag changed G');
   await layout('open'); await shot('open-dragged');
   /* 3. 취소 discards */
   await page.locator('[data-b3pop="cancel"]').click(); assert.equal(await page.locator('.b3pop').count(),0,'panel still open after 취소'); same(await gj(),g0,'취소 changed G');
   /* 4. Esc and outside click discard too */
   await open(); await drag('l',-30); await page.keyboard.press('Escape'); assert.equal(await page.locator('.b3pop').count(),0,'Esc'); same(await gj(),g0,'Esc changed G');
   await open(); await drag('l',-30); { const tb=await page.locator('.b3t thead th').first().boundingBox(); await page.mouse.click(tb.x+4,tb.y+tb.height/2); } assert.equal(await page.locator('.b3pop').count(),0,'outside click'); same(await gj(),g0,'outside click changed G');
   /* 5. 확인 applies exactly the preview */
   await open(); { const w=(await page.locator('.b3pop .b3track').boundingBox()).width; await drag('l',Math.max(20,w*.06)); } await drag('r',-40);
   const pv=(await st()).pv; assert.ok(pv.mv!==s0.mv||pv.mo!==s0.mo,'nothing previewed'); await shot('open-before-ok');
   await page.locator('[data-b3pop="ok"]').click(); const s5=await st(); assert.ok(!s5.open,'panel open after 확인');
   assert.equal(s5.mv,pv.mv,'확인 mv'); assert.equal(s5.mo,pv.mo,'확인 mo'); assert.ok(Math.abs(s5.p+s5.s+s5.o-(s0.p+s0.s+s0.o))<=2,'total changed');
   assert.ok(Math.abs(s5.p-s0.p-(pv.mv-s0.mv))<=1&&Math.abs(s5.o-s0.o-(pv.mo-s0.mo))<=1,'연봉/운영 not as previewed'); await layout('after ok'); await shot('after-ok');
   /* 6. keyboard: ArrowLeft previews 1억, Enter applies */
   { await open(); const a=await st(); await page.locator('.b3pop .b3h-l').focus(); await page.keyboard.press('ArrowLeft'); const b=await st(); assert.equal(b.pv.mv,a.pv.mv-100,'ArrowLeft preview'); assert.equal(b.mv,a.mv,'ArrowLeft changed G');
     const ar=await page.evaluate(()=>{ const h=document.querySelector('.b3pop .b3h-l'); return {role:h.getAttribute('role'),now:+h.getAttribute('aria-valuenow'),t:h.getAttribute('aria-valuetext')}; }); assert.ok(ar.role==='slider'&&ar.now===b.pv.mv&&/옮김|조정 없음/.test(ar.t),'aria '+JSON.stringify(ar));
     await page.keyboard.press('Enter'); const c=await st(); assert.ok(!c.open&&c.mv===b.pv.mv,'Enter applies'); }
   /* 7. overlapping handles (영입 previewed to ~0): dragging left moves the left handle */
   { await open(); await drag('l',width,6); const a=await st(), l=await center('l'), r=await center('r');
     if(Math.abs(l.x-r.x)<10&&a.pv.mv>a.rl[0]){ await page.mouse.move(r.x,r.y); await page.mouse.down(); await page.mouse.move(r.x-40,r.y,{steps:4}); await page.mouse.up(); const b=await st(); assert.ok(b.pv.mv<a.pv.mv&&b.pv.mo===a.pv.mo,'overlap pick '+JSON.stringify([a.pv.mv,b.pv.mv])); console.log(width,'overlap ok'); }
     await page.locator('[data-b3pop="cancel"]').click(); }
   /* 8. trust < 35: right handle cannot move more to 운영, rule shown */
   { await page.evaluate(()=>{ team(G.user).trust=30; render(); }); await open(); const a=await st(); assert.ok(a.txt.cap.includes('신뢰 35 미만'),'trust line '+a.txt.cap); assert.ok(a.rr[1]<=a.mo,'trust<35 range '+JSON.stringify(a.rr));
     await page.locator('[data-b3pop="cancel"]').click(); await page.evaluate(()=>{ team(G.user).trust=60; render(); }); }
   /* 9. independent club: 운영 -> 영입 below zero, applied as previewed */
   { await page.evaluate(()=>{ team(G.user).indie=true; b3Of(G.user).mo=0; render(); }); await open(); const a=await st();
     if(a.rr[0]<0){ await drag('r',width,6); const b=await st(); assert.equal(b.pv.mo,a.rr[0],'indie 운영 -> 영입 limit'); await page.locator('[data-b3pop="ok"]').click(); assert.equal((await st()).mo,b.pv.mo,'indie 확인'); } else await page.locator('[data-b3pop="cancel"]').click();
     await page.evaluate(()=>{ team(G.user).indie=false; b3Of(G.user).mo=0; render(); }); }
   await layout('end');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok'); await context.close();
  }
  console.log('PASS budget adjust panel 1204');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
