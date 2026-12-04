/* Club legends (owner 12-02): the club page shows a compact legends block (PC: 인물 box tab '레전드'; phone: card) with
   invite buttons. Inviting a legend to a ceremony shows the result in the block. PC 1366x768 has no page scroll; 390px has
   no horizontal overflow. SHOT=<dir> saves screenshots.
   Owner 12-03 (FM club profile): the 레전드 tab groups every club figure by tier (전설적인 선수 · 상징적인 인물 · 좋아하는 인물);
   the 구단 인물 tab (phone: card) shows the tiers side by side, plus FM's 4th column 싫어하는 인물, also for other clubs. */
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
   const name=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.clubLore={v:1,cutoff:2025,excluded:[]};G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const me=G.user; G.ob=G.ob||[]; const ob={id:'obUiLeg',fid:'fUi',name:'오태림',isP:true,pos:'선발',team:me,ys:16,war:72.4,tys:{[me]:{ys:16,war:72.4}},retY:G.year-5,age:38,pers:{pro:12,amb:8,loy:16,temp:10},path:'media',fame:90,readyY:0,log:[],hof:true}; G.ob.push(ob); /* legal-safety 12-04: OB test name no longer reuses the retired lore name 장태림 */
    G.retNos=(G.retNos||[]).concat([{name:ob.name,no:41,y:G.year-5,ob:ob.id}]);
    G.day=G.cal.open+10; legendDaily(); G.legend.log.unshift({d:G.day,y:G.year,tid:me,id:ob.id,n:ob.name,k:'sell',q:'솔직히 이해가 안 됩니다. 이런 선수를 왜 내보냅니까?',fx:-1});
    A.go('club:info'); return ob.name; });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`legends-${tag}-${width}.png`)});} };
   const open=async()=>{ if(width>=1100)await page.evaluate(()=>A.itab('clubppl:leg')); else await page.evaluate(()=>[...document.querySelectorAll('button.ws-page')].find(b=>/구단 레전드/.test(b.textContent))?.click()); /* phones stack the cards (owner 12-04): no group button there */ }; /* old: clicked the visible ws-page button; new (12-04 탭 정리): the group switch is a .ws-sel select driving hidden buttons */
   await open();
   const box=page.locator('.leg-box').first(); await box.waitFor();
   const text=await box.innerText(); assert.ok(text.includes(name)&&text.includes('최근 발언')&&text.includes('영구결번'),'legends block content: '+text.slice(0,200));
   assert.ok(!/KBO/.test(text),'no league abbreviation'); await fit('block');
   const bg=await page.evaluate(()=>{ const r=document.querySelector('.leg-row'); const cs=getComputedStyle(r); return [cs.borderLeftWidth,cs.borderLeftStyle]; }); assert.ok(bg[1]==='none'||parseFloat(bg[0])===0,'left accent bar');
   await page.locator('.leg-box button[data-a="legInv"][data-v^="cer:"]').first().click();
   if(!await page.locator('.leg-msg').first().isVisible())await open();
   await page.locator('.leg-msg').first().waitFor(); const msg=await page.locator('.leg-msg').first().innerText(); assert.ok(/초청 시구/.test(msg),'invite result: '+msg); await fit('invited');
   /* owner 12-03: FM tiers. The legends tab groups every club figure by tier; the 구단 인물 tab (phone: card) shows three columns */
   const t2=await page.locator('.leg-box').first().innerText(); for(const w of ['전설적인 선수','상징적인 인물','좋아하는 인물','싫어하는 인물'])assert.ok(t2.includes(w),'tier heading '+w);
   assert.ok(t2.includes('위상훈')&&t2.includes('감독'),'lore manager in the tiered list');
   if(width>=1100)await page.evaluate(()=>A.itab('clubppl:fig')); else await page.evaluate(()=>[...document.querySelectorAll('button.ws-page')].find(b=>/구단 인물/.test(b.textContent))?.click()); /* old→new: see open() */
   const cols=page.locator('.fig-cols').first(); await cols.waitFor(); assert.equal(await cols.locator('.fig-col').count(),4,'four columns');
   const ct=await cols.innerText(); assert.ok(ct.includes('위상훈')&&ct.includes('반태호')&&ct.includes(name),'figure columns: '+ct.slice(0,200)); await fit('fig'); /* 12-04 lore re-authored: 윤도겸 -> 반태호 */
   await page.evaluate(()=>{ closeSheets(); A.lteamRos('6'); A.itab('roster:home'); A.itab('clubppl:fig'); });
   const oc=page.locator('#app .fmx-club[data-club-view="6"] .fig-cols').first(); await oc.waitFor(); const ot=await oc.innerText(); assert.ok(ot.includes('마철웅')&&ot.includes('도현강')&&ot.includes('문기훈')&&ot.includes('싫어하는 인물')&&ot.includes('권오찬'),'other club figures: '+ot.slice(0,200)); await fit('other-fig'); /* 12-04 lore re-authored: 구민혁 -> 도현강 */
   await page.evaluate(()=>A.itab('clubppl:leg')); const ol=page.locator('#app .fmx-club[data-club-view="6"] .leg-box').first(); await ol.waitFor(); const olt=await ol.innerText(); assert.ok(/* 12-04 lore re-authored: 광주 1983–2000 -> 1983–1999 */ olt.includes('광주 1983–1999')&&olt.includes('좋아하는 인물')&&!/KBO/.test(olt),'other club legends tab'); await fit('other-leg');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok',msg); await context.close();
  }
  console.log('PASS legends ui 1203');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
