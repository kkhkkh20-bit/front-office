/* Cafe 11-25: roster "등번호 정리" window stayed open after pressing "정리 모드" (and after Esc/back/navigation),
   covering the page so nothing else responded until F5. Real game state, real clicks, 1366 and 390. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.JERSEY_OUT||path.join(os.tmpdir(),'jersey-numbers-1125');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'jersey-modal-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:60000}); /* 66MB page: 5s default flakes under load */
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:60000});
  await page.evaluate(()=>{withRng(1125,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;worldReset();UI.title=false;UI.trimHidden=true;UI.workspacePages={};closeSheets();});
  const st=()=>page.evaluate(()=>({noEdit:!!UI.noEdit,trimOn:!!UI.trimOn,tab:UI.tab,sheet:document.querySelectorAll('#sheet .ne-sheet').length,cosm:!!UI.cosm}));
  const roster=async()=>{await page.evaluate(()=>{if(UI.trimOn)A.trimClose();closeSheets();A.go('roster');});await page.waitForTimeout(150);};
  const openNo=async()=>{await page.locator('[data-a=noEditOpen]:visible').first().click();await page.waitForTimeout(150);assert.equal((await st()).sheet,1,width+': jersey window opens');};
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  await t('정리 모드 after 등번호 정리 closes the window and keeps the UI usable',async()=>{
   await roster();await openNo();
   const trim=page.locator('[data-a=trimOn]:visible').first();
   if(!mobile)await trim.click();else{ /* phone: the window covers the header, so the reachable route is the action itself */ await page.evaluate(()=>A.trimOn());}
   await page.waitForTimeout(150);let s=await st();assert.deepEqual([s.noEdit,s.sheet,s.trimOn],[false,0,true],'jersey window closed, trim mode on');
   await page.locator('[data-a=trimClose]:visible').first().click();await page.waitForTimeout(150);s=await st();assert.equal(s.trimOn,false,'trim mode closes');
   await page.locator('[data-a=tab][data-v=trade]:visible').first().click();await page.waitForTimeout(150);s=await st();assert.equal(s.tab,'trade','navigation responds');assert.equal(s.sheet,0);
  });
  await t('reverse order: 등번호 정리 while trim mode is on replaces trim mode',async()=>{
   await roster();await page.locator('[data-a=trimOn]:visible').first().click();await page.waitForTimeout(150);
   await page.evaluate(()=>A.noEditOpen());await page.waitForTimeout(150);let s=await st();assert.deepEqual([s.trimOn,s.sheet],[false,1]);
   await page.locator('#sheet [data-a=noEditClose]:visible').last().click();await page.waitForTimeout(150);s=await st();assert.deepEqual([s.noEdit,s.sheet],[false,0]);
   await page.locator('[data-a=trimOn]:visible').first().click();await page.waitForTimeout(150);assert.equal((await st()).trimOn,true,'trim mode still opens');
  });
  await t('Escape closes the jersey window',async()=>{await roster();await openNo();await page.keyboard.press('Escape');await page.waitForTimeout(150);const s=await st();assert.deepEqual([s.noEdit,s.sheet],[false,0]);});
  await t('back button closes the jersey window',async()=>{await roster();await openNo();const back=page.locator('[data-a=detailBack]:visible');if(await back.count()){await back.first().click();}else{await page.evaluate(()=>A.detailBack());}await page.waitForTimeout(150);const s=await st();assert.deepEqual([s.noEdit,s.sheet],[false,0]);});
  await t('navigating away closes the jersey window',async()=>{await roster();await openNo();await page.evaluate(()=>A.go('home'));await page.waitForTimeout(150);const s=await st();assert.deepEqual([s.tab,s.noEdit,s.sheet],['home',false,0]);});
  await t('navigating away closes the bulk name window',async()=>{await roster();await page.evaluate(()=>A.cosmOpen());await page.waitForTimeout(150);assert.equal((await st()).cosm,true);await page.evaluate(()=>A.go('home'));await page.waitForTimeout(150);const s=await st();assert.equal(s.cosm,false);assert.equal(await page.locator('#sheet .scrim').count(),0);});
  await t('free-number chips: tap a player, tap a free number, save; retired numbers not tappable; preferred fill and auto toggle (11-25)',async()=>{
   await roster();const ret=await page.evaluate(()=>{const n=freeNos(G.user).free[0];G.retNos=[{name:'전설',no:n,y:2020}];return n;});await openNo();
   const exp=await page.evaluate(()=>freeNos(G.user).free.length);assert.equal(await page.locator('#sheet button.ne-fn[data-a=noPick]').count(),exp,'free chips = free numbers');
   assert.equal(await page.locator(`#sheet span.ne-fn.ret`,{hasText:new RegExp('^'+ret+'$')}).count(),1,'retired number shown as unavailable');assert.equal(await page.locator(`#sheet button.ne-fn[data-v="${ret}"]`).count(),0,'retired number not tappable');
   await page.locator('#sheet .ne-sheet').waitFor({state:'visible',timeout:15000}); /* the sheet may not be laid out yet right after openNo (CI 11-25: boundingBox null) */
   const box=await page.locator('#sheet .ne-sheet').boundingBox(),vh=mobile?844:768;assert.ok(box.y>=-1&&box.y+box.height<=vh+2,'jersey sheet fits the viewport: '+JSON.stringify(box));
   if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll');
   fs.mkdirSync(OUT,{recursive:true});await page.screenshot({path:path.join(OUT,`jersey-free-${width}.png`)});
   const row=page.locator('#sheet .ne-r').nth(2),pid=await row.getAttribute('data-v');await row.locator('b').click();await page.waitForTimeout(100);
   assert.equal(await page.locator('#sheet .ne-r.sel').count(),1,'player row selected');
   const chip=page.locator('#sheet button.ne-fn[data-a=noPick]').nth(3),n=+(await chip.getAttribute('data-v')),old=await page.evaluate(id=>jno(G.players[id]),pid);
   await chip.click();await page.waitForTimeout(150);
   assert.equal(await page.locator(`#sheet .ne-in[data-pid="${pid}"]`).inputValue(),String(n),'tapped number goes into the selected player');
   assert.equal(await page.locator(`#sheet button.ne-fn[data-v="${n}"]`).count(),0,'assigned number no longer listed as free');assert.equal(await page.locator(`#sheet button.ne-fn[data-v="${old}"]`).count(),1,'old number now listed as free');
   assert.equal(await page.locator('#sheet .ne-r.sel').count(),1,'selection kept after redraw');
   await page.screenshot({path:path.join(OUT,`jersey-picked-${width}.png`)});
   await page.locator('#sheet [data-a=noEditSave]').click();await page.waitForTimeout(150);
   assert.deepEqual(await page.evaluate(id=>[jno(G.players[id]),G.players[id].noLk===G.user,!!UI.noEdit],pid),[n,true,false],'saved and locked');
   await openNo();const tog=page.locator('#sheet [data-a=noAutoTog]');await tog.click();await page.waitForTimeout(100);
   assert.equal(await page.evaluate(()=>!!G.noPrefOff),true,'auto toggle off');assert.match(await page.locator('#sheet [data-a=noAutoTog]').innerText(),/끔/);
   await page.locator('#sheet [data-a=noPrefFill]').click();await page.waitForTimeout(100);assert.ok(await page.locator('#sheet p.good').count(),'preferred fill reports');
   if(mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&[...document.querySelectorAll('#sheet .ne-free *')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)),'390: free list has no horizontal overflow');
   await page.evaluate(()=>{G.noPrefOff=false;A.noEditClose();});
  });
  await t('player sheet shows the preferred number',async()=>{await roster();await page.evaluate(()=>A.player(String(playersOf(G.user)[0].id)));await page.waitForTimeout(200);assert.match(await page.evaluate(()=>document.body.innerText+' '+[...document.querySelectorAll('.pinfo-pref')].map(e=>e.textContent).join(' ')),/선호 (등번호 )?\d+번/);assert.ok(await page.locator('.pinfo-pref:visible').count()>0,'preferred number visible');await page.screenshot({path:path.join(OUT,`player-pref-${width}.png`)});await page.evaluate(()=>closeSheets());});
  await t('no horizontal overflow, no page errors',async()=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('jersey modal OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
