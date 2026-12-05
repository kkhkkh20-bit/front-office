/* Cafe 449 / owner 11-26: the phone back button runs the in-game back instead of closing the game.
   390 (touch) and 1366: open a player sheet -> back closes it and stays in the game; on home with nothing to go back to, the first back
   shows a toast and stays, a second back leaves the page. No page errors. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'back-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [390,1366]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());
  await page.goto('about:blank');await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(2);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();A.go('home');});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const inGame=()=>page.evaluate(()=>typeof G!=='undefined'&&!!G&&!UI.title).catch(()=>false);
  await t('back closes an open player sheet and stays in the game',async()=>{
   await page.mouse.click(5,5); /* first gesture pushes the guard entry */
   await page.evaluate(()=>{const p=playersOf(G.user)[0];A.player(p.id);});await page.waitForFunction(()=>UI.sheet!=null);
   await page.goBack({waitUntil:'commit'}).catch(()=>{});await page.waitForFunction(()=>UI.sheet==null,null,{timeout:5000});
   assert.ok(page.url().startsWith(srv.url),'left the page: '+page.url());assert.ok(await inGame(),'game closed');});
  await t('with nothing to go back to: first back stays with a toast, second back leaves',async()=>{
   await page.evaluate(()=>{UI.navI=0;closeSheets();render();});await page.mouse.click(5,5);
   await page.goBack({waitUntil:'commit'}).catch(()=>{});await page.waitForTimeout(300);
   assert.ok(page.url().startsWith(srv.url),'first back left the page');assert.ok(await inGame(),'game closed on first back');
   assert.ok(await page.evaluate(()=>UI.backExit>0),'no exit warning');
   await page.goBack({waitUntil:'commit'}).catch(()=>{});await page.waitForTimeout(500);
   assert.ok(!page.url().startsWith(srv.url),'second back did not leave: '+page.url());});
  await t('no page errors',async()=>assert.deepEqual(errors,[]));
  await ctx.close();
 }
 }finally{if(browser)await browser.close();srv.close&&await srv.close();}
 if(fails){console.error('back button 11-26 FAIL '+fails);process.exit(1);}console.log('back button 11-26 OK');
})().catch(e=>{console.error(e);process.exit(1);});
