/* Owner 11-26 phase B (squad status, discontent grades): at 1366 and 390 the player sheet shows the discontent grade and squad status, the roster
   list shows the grade pill, and the player meeting room shows the meeting request's promise options; answering one records the promise.
   PC no page scroll, 390 no horizontal overflow, no page errors. SQ1126_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.SQ1126_OUT||path.join(os.tmpdir(),'squad-status-1126');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'squad-status-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const pid=await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(2);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();G.aiTruth=1;
   const L=playersOf(G.user).filter(q=>!q.ys&&!q.foreign&&!q.isP&&healthy(q)&&!isAway(q)&&!q.listed&&!q.promise&&canUp(q));const p=L[0];
   p.grv={pt:9};p.pers={pro:10,amb:10,loy:10,temp:10};p.mor=55;p.e1=false;sqAskUser(p);return p.id;});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  await t('roster list shows the grade mark',async()=>{
   await page.evaluate(()=>{UI.it=UI.it||{};UI.it.roster='list';A.go('roster');});const pill=page.locator('main .sq-mark').first();await pill.waitFor({state:'attached'});
   assert.ok(/불만 단계: (아쉬움|불만|매우 불만|이적 요구|공개 불만)/.test(await pill.getAttribute('title')),'grade mark title');await fit();await page.screenshot({path:path.join(OUT,`roster-${width}.png`)});});
  await t('player sheet shows discontent grade and squad status',async()=>{
   await page.locator(`main [data-a="player"][data-v="${pid}"]`).first().click();const ov=page.locator('#sheet .pf-overview').first();await ov.waitFor({state:'visible'});await page.waitForTimeout(300);
   const txt=await page.evaluate(()=>[...document.querySelectorAll('#sheet .pf-overview')].map(e=>e.innerText).join(' '));assert.ok(/불만 단계/.test(txt)&&/불만/.test(txt),'grade row');/* old→new (rebuild 11-27): the row is now '동의한 위상' (was '스쿼드 지위') */ assert.ok(/동의한 위상/.test(txt)&&/(핵심|주전|로테이션|백업|유망주)/.test(txt),'status row');assert.ok(/출전 기대/.test(txt),'expected share row');
   await fit();await page.locator('#sheet .pf-state').first().scrollIntoViewIfNeeded().catch(()=>0);await page.screenshot({path:path.join(OUT,`sheet-${width}.png`)});await page.evaluate(()=>closeSheets());});
  await t('meeting room shows the request and promise options; answering records the promise',async()=>{
   await page.evaluate(id=>{A.meetOpen('pl:'+id);},pid);const mp=page.locator('main .meet-page');await mp.waitFor({state:'visible'});
   const head=await page.locator('.meet-heading').innerText();assert.ok(/불만/.test(head),'grade in meeting header: '+head);assert.ok(/(핵심|주전|로테이션|백업|유망주)/.test(head),'status in meeting header');
   const opts=page.locator('.meet-page [data-a="meetDo"][data-v^="sq:"]');assert.equal(await opts.count(),4,'four answers (playing time, call-up, trade, refuse)');
   const labels=(await opts.allInnerTexts()).join('|');assert.ok(/경기 안에 출전/.test(labels)&&/1군에 올리겠다/.test(labels)&&/트레이드/.test(labels)&&/약속할 수 없다/.test(labels),labels);
   await fit();await page.screenshot({path:path.join(OUT,`meeting-${width}.png`)});
   await opts.first().click();await page.waitForFunction(id=>!!G.players[id].promise,pid);
   const st=await page.evaluate(id=>{const p=G.players[id];return {sq:p.promise&&p.promise.sq,open:!!sqAskEv(p),log:[...document.querySelectorAll('.mt-log .mt-sys')].map(e=>e.textContent).join('|')};},pid);
   assert.ok(st.sq===1&&!st.open&&/약속/.test(st.log),'promise recorded '+JSON.stringify(st));assert.equal(await page.locator('.meet-page [data-a="meetDo"][data-v^="sq:"]').count(),0,'answered request leaves the topics');
   await fit();await page.screenshot({path:path.join(OUT,`meeting-answer-${width}.png`)});});
  await t('no page errors',async()=>{assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('squad status 11-26 OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
