/* Cafe 11-25 (two reports): (1) salary/contract and the non-FA extension (연장 협상) entry vanished from the player screen and roster
   after the '요약' tab was removed; (2) the 능력-tab season table cut off its right columns (HR, RBI, SO...) and a sideways swipe on it
   could fire a tap on a link, and the player's own name in his window could open a same-named player.
   Real game state, real clicks/touches at phone, landscape phone, tablet and PC widths. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.PROFILE_1125_OUT||path.join(os.tmpdir(),'player-profile-1125');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'profile-1125-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height,touch] of [[390,844,1],[844,390,1],[1024,768,1],[1180,820,1],[1366,768,0]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch&&width<900,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const fx=await page.evaluate(()=>{withRng(1125,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);
   const p=Object.values(G.players).find(q=>q.team===G.user&&!q.isP&&!q.foreign&&extSoon(q)), ai=Object.values(G.players).find(q=>q.team===1&&!q.isP&&!q.foreign);
   p.hist=[0,1,2,3,4,5].map(i=>Object.assign({},ZB,{y:G.year-1-i,t:i>3?2:G.user,lvl:'1군',g:120,pa:480,ab:420,h:120,d:22,tr:3,hr:18,rbi:70,r:60,sb:8,bb:50,so:90}));
   return {pid:p.id,ai:ai.id};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+'x'+height+' '+name);}catch(e){fails++;console.error('FAIL '+width+'x'+height+' '+name+': '+e.message.split('\n')[0]);}};
  const fits=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2));
  const open=async id=>{await page.evaluate(v=>{closeSheets();A.go('roster:list');A.player(v);},id);await page.locator('#sheet .sheet').waitFor();};
  const onScreen=async loc=>{for(let i=0;i<20;i++){if(await loc.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;}))return true;await page.waitForTimeout(100);}return false;}; /* the sheet slides in: wait for it to settle */

  await t('own player: salary and 연장 협상 on the ability screen lead to salary/contract + extension card (no 요약 tab)',async()=>{
   await open(fx.pid);
   assert.equal(await page.locator('#sheet .ptabs [data-v="sum"]').count(),0,'요약 tab is not back');
   const b=page.locator(width<1100?'#sheet .pf-ext-b:visible':'[data-a="jump"][data-v="ext"]:visible').first();assert.ok(await b.count(),'연장 협상 next to salary (phone/tablet) or in the player action bar (PC)');assert.ok(await onScreen(b),'연장 협상 button is on screen without scrolling sideways '+JSON.stringify(await b.evaluate(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom,innerWidth,innerHeight,e.className];})));
   assert.ok(await fits(),'layout fits');await page.screenshot({path:path.join(OUT,`ability-${width}x${height}.png`)});
   await b.click();await page.waitForTimeout(150);
   const s=await page.evaluate(()=>({tab:UI.ptab,kv:document.querySelector('#sheet .pf-ct-kv')?.innerText||'',ext:!!document.querySelector('#sheet .pf-ct-kv ~ section .eyebrow')&&[...document.querySelectorAll('#sheet .eyebrow')].some(e=>e.textContent.includes('비FA 다년계약'))}));
   assert.equal(s.tab,'mgmt');assert.ok(/연봉/.test(s.kv)&&/계약/.test(s.kv)&&/샐러리캡/.test(s.kv),'salary/contract table: '+s.kv.slice(0,80));assert.ok(s.ext,'extension negotiation card follows');
   assert.ok(await onScreen(page.locator('#sheet .pf-ct-kv')),'jump lands on the contract card');assert.ok(await fits(),'mgmt layout fits');
   await page.screenshot({path:path.join(OUT,`contract-${width}x${height}.png`)});});

  await t('other club player: no extension entry (parity with canExtend)',async()=>{
   await open(fx.ai);assert.equal(await page.locator('#sheet .pf-ext-b, [data-a="jump"][data-v="ext"]').count(),0);});

  await t('roster list: 연장 in the salary cell opens that player at the extension card',async()=>{
   await page.evaluate(()=>{closeSheets();UI.rscope='all';UI.rlayout='table';A.go('roster:list');A.rview('pay');});
   const btn=page.locator('#app .rt [data-a="extOpen"]:visible').first();assert.ok(await btn.count(),'extension button in roster salary column');
   const id=await btn.getAttribute('data-v');assert.ok(await page.evaluate(v=>extSoon(G.players[v])&&G.players[v].team===G.user,id),'only own players in their last year');
   await btn.scrollIntoViewIfNeeded();await btn.click();await page.waitForTimeout(150);
   assert.deepEqual(await page.evaluate(()=>[String(UI.sheet),UI.ptab]),[id,'mgmt']);
   assert.ok(await page.evaluate(()=>document.querySelector('#app .rt th.rtc-sal, #app .rt th')&&[...document.querySelectorAll('#app .rt thead th')].some(t=>t.textContent.trim()==='연봉')),'salary column shown in 연봉 정리 view');
   await page.evaluate(()=>{closeSheets();A.rview('base');});});

  if(width>=1100)await t('season table shows every column inside its own horizontal scroller; swipes scroll, never tap',async()=>{
   await open(fx.pid);
   const tw=page.locator('#sheet .pf-season-table .tw');await tw.waitFor();
   const info=await tw.evaluate(e=>({cols:[...e.querySelectorAll('thead th')].filter(t=>getComputedStyle(t).display!=='none').map(t=>t.textContent.trim()),cw:e.clientWidth,sw:e.scrollWidth}));
   for(const k of ['홈런','타점','삼진','BABIP'])assert.ok(info.cols.includes(k),'column '+k+' hidden: '+info.cols.join(','));
   assert.ok(await fits(),'page does not scroll');
   if(info.sw>info.cw+1){
    const cell=await page.locator('#sheet .pf-season-table tbody tr').nth(1).locator('td').nth(2).boundingBox();
    if(touch){const c=await ctx.newCDPSession(page),y=cell.y+cell.height/2,x=cell.x+cell.width/2;
     await page.evaluate(()=>{window.__clk1125=[];addEventListener('click',e=>__clk1125.push(e.target.closest('[data-a]')?.dataset.a||'-'),true);});
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-25*i,y}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(300);
     assert.ok(await tw.evaluate(e=>e.scrollLeft>0),'swipe scrolls the table');assert.equal(await page.evaluate(()=>String(UI.sheet)),String(fx.pid),'swipe keeps the same player');}
    else{await tw.evaluate(e=>{e.scrollLeft=e.scrollWidth;});assert.ok(await tw.evaluate(e=>e.scrollLeft>0),'table scrolls sideways');}
    const pinned=await page.locator('#sheet .pf-season-table tbody tr').first().locator('td').first().evaluate(e=>getComputedStyle(e).position);assert.equal(pinned,'sticky','season column stays visible');
    await page.screenshot({path:path.join(OUT,`season-${width}x${height}.png`)});}
   if(touch){
    await tw.evaluate(e=>{e.scrollLeft=0;});const club=page.locator('#sheet .pf-season-table tbody tr').nth(1).locator('[data-a="lteam"]').first();await club.waitFor();const b=await club.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    const c=await ctx.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=4;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-3*i,y}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>String(UI.sheet)),String(fx.pid),'a short sideways swipe starting on a club name does not open another screen');
    await page.touchscreen.tap(x,y);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>UI.sheet),null,'a real tap still opens the club');}});

  await t("player's own name in his window never links to a same-named player",async()=>{
   const r=await page.evaluate(()=>{closeSheets();const pro=Object.values(G.players).find(q=>q.team===G.user&&!q.foreign);const am=Object.values(G.players).find(q=>q.prospect)||Object.values(G.players).find(q=>q.team==null&&!q.foreign&&q.id!==pro.id);if(!am)return null;am.name=pro.name;
    A.player(am.id);const bad=[...document.querySelectorAll('#sheet [data-a="player"]')].filter(e=>e.textContent.trim()===pro.name&&e.dataset.v!==String(am.id)).length;return {bad,sheet:UI.sheet,am:am.id};});
   assert.ok(r,'fixture: amateur/free player');assert.equal(r.bad,0,'own name linked to the namesake');assert.equal(r.sheet,r.am);});

  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`player profile 1125: ${fails} failed`:'player profile 1125: all passed ('+OUT+')');process.exit(fails?1:0);
})();
