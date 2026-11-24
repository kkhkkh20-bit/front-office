/* Cafe 11-25: roster "등번호 정리" window stayed open after pressing "정리 모드" (and after Esc/back/navigation),
   covering the page so nothing else responded until F5. Real game state, real clicks, 1366 and 390. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'jersey-modal-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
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
  await t('no horizontal overflow, no page errors',async()=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('jersey modal OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
