/* 3군(잔류군) tag 11-25: roster row pill, player sheet pill, staff coverage text ("맡은 선수 N명" / "3군 미운영"), 1366 and 390 (PC no page scroll, phone no horizontal overflow).
   Real game state in the regular season; futures appearances are set on two players so the derived tag rule applies. THIRD_SQUAD_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.THIRD_SQUAD_OUT||path.join(os.tmpdir(),'third-squad-1125');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'third-squad-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const ids=await page.evaluate(()=>{withRng(1125,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   G.day=G.cal.open+40;G.entryY=G.year;for(const t of G.teams)setEntry(t.id);const y=G.year;
   G.fl={y,games:[],rec:{},playedDays:{},byDay:{},rot:{},div:{}};for(const t of G.teams)for(let i=0;i<20;i++)G.fl.games.push({d:G.cal.open+i,h:t.id,a:-99,r:i});
   const fut=(p,g)=>{p.hist=(p.hist||[]).filter(h=>!(h.y===y&&h.lvl==='퓨처스'));if(g>0){const h=lineFor(p,y,p.team,'퓨처스');h.g=g;h.pa=g*4;h.outs=g*6;}};
   for(const p of Object.values(G.players))if(p.team!=null){delete p.downDay;fut(p,12);}
   const farm=playersOf(G.user).filter(p=>!p.e1&&!p.isP&&!p.prospect&&!p.injOut&&!p.foreign), dev=farm[0], reh=farm[1]; fut(dev,0); reh.injOut=30;
   worldReset();UI.title=false;UI.trimHidden=true;UI.workspacePages={};UI.rscope='two';UI.seg='bat';closeSheets();return {dev:dev.id,reh:reh.id};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  await t('roster: 3군·육성 pill on the 2군 list row',async()=>{
   await page.evaluate(()=>{A.go('roster');});await page.waitForTimeout(300);
   const pill=page.locator(`tr[data-v="${ids.dev}"] .pill.sq3.dev`);assert.equal(await pill.count(),1,'육성 pill on the row');assert.match(await pill.first().innerText(),/3군·육성/);
   assert.ok((await pill.first().getAttribute('title')).includes('잔류군'),'tooltip names the coach');
   if(mobile)assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.pill.sq3')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)),'pill inside the viewport');
   await fit();await page.screenshot({path:path.join(OUT,`roster-${width}.png`)});});
  await t('roster all scope: 3군·재활 pill for the long injury',async()=>{await page.evaluate(()=>{UI.rscope='all';A.go('roster');});await page.waitForTimeout(300);assert.equal(await page.locator(`tr[data-v="${ids.reh}"] .pill.sq3.rehab`).count(),1,'재활 pill');await fit();});
  await t('player sheet: 3군 pill and reason',async()=>{await page.evaluate(id=>A.player(String(id)),ids.dev);await page.waitForTimeout(300);
   const p=page.locator('#sheet .pill.sq3:visible');assert.ok(await p.count()>=1,'sheet pill visible');assert.match(await page.locator('#sheet .sq3-why').first().innerText(),/잔류군 타격·수비코치 담당/);
   if(mobile)assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#sheet .pill.sq3,#sheet .sq3-why')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)),'sheet tag inside the viewport');
   await page.screenshot({path:path.join(OUT,`sheet-${width}.png`)});await page.evaluate(()=>closeSheets());});
  await t('staff: 잔류군 coach coverage and 3군 summary',async()=>{await page.evaluate(()=>{A.go('staff:coach');});await page.waitForTimeout(400);
   const txt=await page.evaluate(()=>document.querySelector('#app').innerText);assert.match(txt,/3군\(잔류군\)\s*운영/,'summary line');assert.match(txt,/맡은 선수 \d+명/,'coverage count');
   await fit();await page.screenshot({path:path.join(OUT,`staff-${width}.png`)});
   await page.evaluate(()=>{const C=G.coach[G.user];UI._keep3={rs:C.rs,rb:C.rb,rd:C.rd};C.rs=C.rb=C.rd=null;render();});await page.waitForTimeout(300);
   assert.match(await page.evaluate(()=>document.querySelector('#app').innerText),/3군 미운영/,'no 잔류군 coach shows 3군 미운영');await fit();
   await page.screenshot({path:path.join(OUT,`staff-no3-${width}.png`)});await page.evaluate(()=>{Object.assign(G.coach[G.user],UI._keep3);render();});});
  await t('entry tab still renders',async()=>{await page.evaluate(()=>{UI.it=UI.it||{};UI.it.roster='ent';A.go('roster');});await page.waitForTimeout(300);assert.ok(await page.locator('[data-roster-mode=entry]').count()>0,'entry view');await fit();});
  await t('no page errors',async()=>{assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('third squad OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
