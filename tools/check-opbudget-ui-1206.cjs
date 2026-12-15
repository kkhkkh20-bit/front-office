/* 운영비 내역 (12-06o): 재정 › 올해 예산 shows a folded '운영비 내역' under the three-budget table. Opened, it lists every running-cost line at budget time / now /
   change, the budget make-up (base + 재량 여유 + grants + moves - cut), used and left, and last season's settlement in the same form. The totals match b3Row('o').
   Checked at 1366 and 390: PC no page scroll, 390 no horizontal overflow, render does not change the save, no page errors. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'); let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>withRng(1214,()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const t=team(G.user); t.indie=false; const r=b3Of(G.user); G.spend.etc=(G.spend.etc||0)+850; G.spend.dev=(G.spend.dev||0)+300; /* this season: a camp and an exchange booked after the budget */
    const L=b3OpsLines(), L0={...L}; L0['단장 결정 지출']=0; const used=Object.values(L).reduce((a,v)=>a+v,0)+2200, base=Object.values(L0).reduce((a,v)=>a+v,0);
    t.b3last={y:r.fy-1,s:{a:0,u:0,left:0},p:{a:0,u:0,left:0},o:{a:base+1500,u:used,left:base+1500-used},oL:{...L,'단장 결정 지출':2200+(L['단장 결정 지출']||0)},oL0:L0,oP:{base,D:1500,gO:0,mo:0,cutO:0},covO:used-base-1500,carry:0,cutS:0,cutP:0,cutO:0,pen:0};
    save(); A.go('club:fin'); A.itab('fin:bud'); }));
   // The spending ledger and operating-cost detail are independent folds.
   await page.locator('details.b3od > summary').waitFor();
   assert.equal(await page.locator('details.fin-ledger').evaluate(el=>el.open),false,'ledger initially closed');
   const sum=page.locator('details.b3od > summary'); assert.equal(await sum.count(),1,'one 운영비 내역 fold'); assert.ok((await sum.innerText()).includes('운영비 내역'),'summary text');
   const g0=await page.evaluate(()=>JSON.stringify(G,(k,v)=>k==='rdg'?undefined:v));
   // 12-14 old→new: show the booked and future costs first. The original
   // allocation and both seasons remain available under the comparison tab.
   await sum.click();
   await page.locator('.fin-op-lines:visible').waitFor();
   const parts=await page.evaluate(()=>{
     const U=finBudgetUse(),o=U.bud.find(x=>x.k==='o'),t=document.querySelector('.fin-op-lines');
     const cells=[...t.querySelectorAll('tfoot td')].map(x=>x.textContent.trim());
     return {cells,expected:[o.u,o.r,o.u+o.r].map(v=>money(v)),count:t.tBodies[0].rows.length,n:U.parts.length,
       rows:[...t.tBodies[0].rows].map(r=>[...r.cells].map(c=>c.textContent.trim()))};
   });
   assert.deepEqual(parts.cells,parts.expected);
   assert.equal(parts.count,parts.n);
   assert.ok(parts.rows.some(r=>r[0]==='단장 결정 지출'&&r[1]===r[3]&&r[2]==='0원'));
   await page.locator('details.b3od button[data-v="compare"]').click();
   await page.locator('details.b3od[open] .b3ot').first().waitFor();
   const m=await page.evaluate(()=>{ const D=document.querySelector('details.b3od'), T=[...D.querySelectorAll('.b3ot')], last=T[0].querySelectorAll('tbody.b3o-sum tr'), num=s=>{ const neg=s.trim().startsWith('-'); const x=parseFloat(s.replace(/[^0-9.]/g,''))||0; const v=s.includes('억')?Math.round(x*100):Math.round(x/100); return neg?-v:v; };
     const o=b3Row(G.user,'o'), row=k=>[...last].find(tr=>tr.querySelector('th').textContent===k), cell=k=>row(k)?row(k).querySelector('td').textContent:'';
     return {tables:T.length,lines:T[0].querySelectorAll('tbody:not(.b3o-sum) tr').length,a:cell('운영비 예산'),u:cell('사용'),left:cell('남음'),o,money:{a:money(o.a),u:money(o.u),left:o.left<0?'-'+money(-o.left):money(o.left)},
      etc:[...T[0].querySelectorAll('tr')].some(tr=>tr.textContent.includes('단장 결정 지출')&&tr.querySelector('td.bad')),
      sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}; });
   assert.equal(await page.locator('details.fin-ledger').evaluate(el=>el.open),false,'operating costs work with ledger closed');
   assert.equal(m.tables,2,'this season and last season tables'); assert.ok(m.lines>=5,'running-cost lines '+m.lines);
   assert.equal(m.a,m.money.a,'운영비 예산 = b3Row a'); assert.equal(m.u,m.money.u,'사용 = b3Row u'); assert.equal(m.left,m.money.left,'남음 = b3Row left'); assert.ok(m.etc,'increase since budget time flagged');
   assert.ok(m.sw<=m.cw+1,`${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width}: page scroll ${m.sh}>${m.ch}`);
   if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.locator('details.b3od').scrollIntoViewIfNeeded(); await page.screenshot({path:path.join(process.env.SHOT,`opbudget-${width}.png`)}); }
   assert.equal(await page.evaluate(()=>JSON.stringify(G,(k,v)=>k==='rdg'?undefined:v)),g0,'opening the breakdown changed the save');
   assert.deepEqual(errors,[],'page errors'); console.log(`ok ${width}: ${m.lines} lines, 예산 ${m.a} 사용 ${m.u} 남음 ${m.left}`); await context.close(); }
  console.log('PASS 운영비 내역 UI');
 } finally { if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
