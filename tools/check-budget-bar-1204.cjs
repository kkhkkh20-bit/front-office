/* Budget adjust (owner 12-04, FM 예산 조정 100분위): 재정 > 올해 예산 shows the spending cards and a folded ledger; '예산 조정 ▾' opens an anchored panel whose bar is ONE pool
   (the three budgets' unspent money) split 연봉 | 영입 | 운영 by two handles in 1% steps (b3Split / b3SplitSet). 연봉 <-> 영입 free; the net move into 운영
   keeps the owner cap (shaded no-go zone), trust < 35 refuses more, independent clubs free. Dragging only previews (G unchanged), 취소/Esc/outside discards,
   확인 applies exactly the preview. Owner's case: 영입 남음 near 0 and 연봉 남음 large -> the handles move far.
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
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`budget-pool-${width}-${n}.png`)}); } };
   await page.evaluate(()=>withRng(1214,()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const t=team(G.user); t.indie=false; t.trust=60; const r=b3Of(G.user); r.mv=0; r.mo=0;
    if(b3Left(G.user,'o')<800)r.gO=Math.round((r.gO||0)+800-b3Left(G.user,'o')); r.mv=Math.round(r.mv+b3Left(G.user,'s')-35); /* owner's case: 영입 남음 3,500만, 연봉 남음 large, 운영 남음 positive */
    save(); A.go('club:fin'); A.itab('fin:bud'); }));
   const ledger=page.locator('details.fin-ledger');
   await ledger.locator('summary').waitFor();
   assert.equal(await ledger.evaluate(el=>el.open),false,'ledger initially closed');
   await ledger.locator('summary').click();
   await ledger.locator('.fin-balances').waitFor();
   await ledger.locator('summary').click();
   assert.equal(await ledger.evaluate(el=>el.open),false,'ledger closes');
   const gj=()=>page.evaluate(()=>JSON.stringify(G,(k,v)=>k==='rdg'?undefined:v)); /* G.rdg is the save fingerprint stamped by a delayed save, not game state */
   const same=(a,b,msg)=>{ if(a===b)return; let i=0; while(i<a.length&&a[i]===b[i])i++; assert.fail(msg+' @'+i+': '+a.slice(Math.max(0,i-160),i+60)+' ### '+b.slice(Math.max(0,i-20),i+60)); };
   const st=()=>page.evaluate(()=>{ const u=G.user, r=b3Of(u), pop=document.querySelector('.b3pop'), q=k=>pop?pop.querySelector(`[data-b3="${k}"]`).textContent:null, L={p:Math.round(b3Left(u,'p')),s:Math.round(b3Left(u,'s')),o:Math.round(b3Left(u,'o'))};
    return {mv:r.mv,mo:r.mo,L,S:b3Split(u),open:!!pop,pv:_b3pv?{p:_b3pv.p,o:_b3pv.o,d:_b3pv.d}:null,txt:pop?{pp:q('pp'),ps:q('ps'),po:q('po'),ls:q('ls'),hint:q('hint'),chg:q('chg'),cap:q('cap')}:null,
     rl:_b3pv?b3BarRange(_b3pv.d,'l',_b3pv.p,_b3pv.o):null, rr:_b3pv?b3BarRange(_b3pv.d,'r',_b3pv.p,_b3pv.o):null}; });
   const onGrid=(pool,v)=>{ for(let a=0;a<=100;a++)if(Math.round(pool*a/100)===v||pool-Math.round(pool*a/100)===v)return true; return false; };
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
   const trackW=async()=>(await page.locator('.b3pop .b3track').boundingBox()).width;
   const dragFrom=async(c,dx,steps=5)=>{ await page.mouse.move(c.x,c.y); await page.mouse.down(); await page.mouse.move(c.x+dx,c.y,{steps}); await page.mouse.up(); };
   const drag=async(k,dx,steps)=>dragFrom(await center(k),dx,steps);
   const open=async()=>{ await page.locator('.b3adj').first().click(); await page.locator('.b3pop').waitFor(); };
   /* 1. The adjustment button works with the itemized ledger closed. */
   assert.ok(await page.evaluate(()=>{ const a=JSON.stringify(G,(k,v)=>k==='rdg'?undefined:v); render(); return a===JSON.stringify(G,(k,v)=>k==='rdg'?undefined:v); }),'render changed the save');
   assert.equal(await page.locator('.b3adj').count(),1,'one 예산 조정 button'); assert.equal((await page.locator('.b3adj').innerText()).trim(),'예산 조정 ▾','button text');
   await layout('closed'); await shot('closed');
   /* 2. owner's case: 영입 남음 ~0, the left handle still moves far (연봉 -> 영입), in 1% steps, preview only */
   const g0=await gj(), s0=await st(); assert.ok(s0.L.s<=40&&s0.L.p>s0.S.pool*.5,'setup '+JSON.stringify(s0.L));
   await open(); const s1=await st(); assert.ok(s1.open&&s1.pv&&s1.pv.p===s0.S.p&&s1.pv.o===s0.S.o,'panel open');
   { const w=await trackW(); await drag('l',-w*.4,8); } const s2=await st();
   assert.ok(s2.pv.p<s1.pv.p-s1.S.pool*.3,'left handle did not move far '+JSON.stringify([s1.pv.p,s2.pv.p,s1.S.pool])); assert.equal(s2.pv.o,s1.pv.o,'left drag moved 운영');
   assert.ok(onGrid(s1.S.pool,s2.pv.p),'not on a 1% step '+s2.pv.p); assert.ok(s2.txt.chg.includes('연봉 -')&&s2.txt.chg.includes('영입 +'),'change line '+s2.txt.chg); same(await gj(),g0,'left drag changed G');
   /* 3. right handle far left: stops at the owner cap (shaded zone), 연봉 untouched */
   await drag('r',-width,8); const s3=await st(); assert.equal(s3.pv.o,s3.rr[1],'right handle limit'); assert.equal(s3.pv.o,Math.min(s3.S.oHi,s3.S.pool-s3.pv.p),'운영 range');
   assert.ok(s3.pv.o-s3.S.o<=s3.S.cap,'over the owner cap'); assert.equal(s3.pv.p,s2.pv.p,'right drag moved 연봉'); assert.ok(s3.txt.cap.includes('구단주 승인 한도'),'cap line '+s3.txt.cap);
   assert.ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.b3pop .b3no-a')).display!=='none'),'no-go zone not drawn'); same(await gj(),g0,'right drag changed G');
   await layout('open'); await shot('open-dragged');
   /* 4. 취소 / Esc / outside discard */
   await page.locator('[data-b3pop="cancel"]').click(); assert.equal(await page.locator('.b3pop').count(),0,'panel open after 취소'); same(await gj(),g0,'취소 changed G');
   await open(); await drag('l',-30); await page.keyboard.press('Escape'); assert.equal(await page.locator('.b3pop').count(),0,'Esc'); same(await gj(),g0,'Esc changed G');
   await open(); await drag('l',-30); { const rect=await page.locator('.b3pop').boundingBox(); assert.ok(rect.x>1,'margin outside the adjustment panel'); await page.mouse.click(1,rect.y+rect.height/2); } assert.equal(await page.locator('.b3pop').count(),0,'outside click'); same(await gj(),g0,'outside click changed G');
   /* 5. 확인 applies exactly the preview; the pool is conserved */
   await open(); { const w=await trackW(); await drag('l',-w*.3,6); } await drag('r',-30); const pv=(await st()).pv; await shot('open-before-ok');
   await page.locator('[data-b3pop="ok"]').click(); const s5=await st(); assert.ok(!s5.open,'panel open after 확인');
   assert.equal(s5.L.p,pv.p,'확인 연봉 남음'); assert.equal(s5.L.o,pv.o,'확인 운영 남음'); assert.equal(s5.L.s,s0.S.pool-pv.p-pv.o,'확인 영입 남음'); assert.equal(s5.L.p+s5.L.s+s5.L.o,s0.S.pool,'pool not conserved');
   assert.ok(s5.mo>=0&&s5.mo<=s0.S.cap,'mo outside 0..cap '+s5.mo); await layout('after ok'); await shot('after-ok');
   /* 6. keyboard: ArrowLeft = one 1% step, Enter applies */
   { await open(); const a=await st(); await page.locator('.b3pop .b3h-l').focus(); await page.keyboard.press('ArrowLeft'); const b=await st();
     assert.ok(b.pv.p<a.pv.p&&a.pv.p-b.pv.p<=Math.ceil(a.S.pool/100)+1&&onGrid(a.S.pool,b.pv.p),'ArrowLeft step '+JSON.stringify([a.pv.p,b.pv.p,a.S.pool])); assert.equal(b.L.p,a.L.p,'ArrowLeft changed G');
     const ar=await page.evaluate(()=>{ const h=document.querySelector('.b3pop .b3h-l'); return {role:h.getAttribute('role'),now:+h.getAttribute('aria-valuenow'),t:h.getAttribute('aria-valuetext')}; }); assert.ok(ar.role==='slider'&&ar.now>=0&&ar.now<=100&&/연봉 \d+%/.test(ar.t),'aria '+JSON.stringify(ar));
     await page.keyboard.press('Enter'); const c=await st(); assert.ok(!c.open&&c.L.p===b.pv.p,'Enter applies'); }
   /* 7. trust < 35: no more into 운영, rule shown */
   { await page.evaluate(()=>{ team(G.user).trust=30; render(); }); await open(); const a=await st(); assert.ok(a.txt.cap.includes('신뢰 35 미만'),'trust line '+a.txt.cap); assert.equal(a.rr[1],a.S.o,'trust<35 range '+JSON.stringify(a.rr));
     await drag('r',-width,6); assert.equal((await st()).pv.o,a.S.o,'trust<35 still moved to 운영'); await page.locator('[data-b3pop="cancel"]').click(); await page.evaluate(()=>{ team(G.user).trust=60; render(); }); }
   /* 8. independent club: 운영 -> 연봉/영입 too, applied as previewed */
   { await page.evaluate(()=>{ team(G.user).indie=true; render(); }); await open(); const a=await st(); assert.ok(a.S.free&&a.S.oLo===0,'indie range');
     await drag('r',width,6); const b=await st(); assert.equal(b.pv.o,0,'indie 운영 to 0'); await page.locator('[data-b3pop="ok"]').click(); const c=await st(); assert.equal(c.L.o,0,'indie 확인'); assert.ok(c.mo<0,'indie mo<0 '+c.mo);
     await page.evaluate(()=>{ team(G.user).indie=false; render(); }); }
   await layout('end');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok'); await context.close();
  }
  console.log('PASS budget pool panel 1204');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
