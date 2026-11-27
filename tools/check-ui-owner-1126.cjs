/* Owner 11-26: (3) update popup confirm button is centered. (1) roster sub-tab active mark has no underline (no red team colour) and identical on 포지션 진단 and other tabs, 1366/1024/390;
   (2) update popup shows the unseen entries expanded plus a collapsed '지난 패치노트' section whose entries expand on click (body filled lazily), 1366/390.
   PC no page scroll, 390 no horizontal overflow. UI_OWNER_1126_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.UI_OWNER_1126_OUT||path.join(os.tmpdir(),'ui-owner-1126');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ui-owner-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,1024,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  /* team 2: red team colour (--team-hi rgb(255,74,92)), the case the owner saw */
  await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(2);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  const settle=()=>page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>0))));
  const tabStyle=async k=>{ await page.evaluate(k=>{UI.it=UI.it||{};UI.it.roster=k;A.go('roster');},k);
   const on=page.locator(`.rt-tabs>button.on[data-v="roster:${k}"]`).first();await on.waitFor({state:'visible'});await settle();
   /* CI 11-26: a late re-render right after load detached the located button, so getComputedStyle read empty strings. Re-query a connected .on button inside the page and read it there. */
   const h=await page.waitForFunction(k=>{const e=document.querySelector(`.rt-tabs>button.on[data-v="roster:${k}"]`);if(!e||!e.isConnected)return false;const s=getComputedStyle(e);if(!s.boxShadow)return false;return {shadow:s.boxShadow,border:s.borderBottomColor,bg:s.backgroundColor,team:getComputedStyle(document.documentElement).getPropertyValue('--team-hi').trim()};},k,{timeout:15000});
   const v=await h.jsonValue();await h.dispose();return v; };
  await t('roster sub-tabs: 포지션 진단 active indicator neutral and same as other tabs',async()=>{
   const diag=await tabStyle('diag');await fit();await page.screenshot({path:path.join(OUT,`diag-${width}.png`)});
   const ent=await tabStyle('ent'),list=await tabStyle('list');
   assert.deepEqual({s:diag.shadow,b:diag.border,g:diag.bg},{s:ent.shadow,b:ent.border,g:ent.bg},'diag active == ent active '+JSON.stringify([diag,ent]));
   assert.deepEqual({s:diag.shadow,b:diag.border,g:diag.bg},{s:list.shadow,b:list.border,g:list.bg},'diag active == list active');
   assert.ok(!/rgb\(255, 74, 92\)/.test(diag.shadow+diag.border),'no red team colour on the indicator: '+diag.shadow);
   /* owner 11-26 (later): the underline itself is removed; the active tab is marked by bold ink text only (old: neutral inset underline) */
   assert.equal(diag.shadow,'none','no underline under the active sub-tab');
   await tabStyle('diag');const wp=page.locator('main .ws-pages>.ws-page.on');
   if(await wp.count()){const c=await wp.first().evaluate(e=>getComputedStyle(e).borderColor+' '+getComputedStyle(e).backgroundColor);assert.ok(!/rgb\(255, 74, 92\)|rgba?\((2[3-5]\d), (\d{1,2}), /.test(c),'no red on the 야수/투수 group button: '+c);}
   await page.screenshot({path:path.join(OUT,`diag-${width}.png`)});});
  if(width!==1024)await t('patch popup: unseen expanded + collapsed past history',async()=>{
   const info=await page.evaluate(()=>{ /* old→new (11-27): seen = list of read ids (was the top id only, which hid new same-day entries filed below it) */ const v=JSON.stringify(PATCH.slice(2).map(x=>x.id)); try{localStorage.setItem(PATCH_KEY,v);}catch(e){} UI.patchSeenMem=v;UI.patchTest=true;UI.patchClosed=false;UI.pnPast={};UI.pnPastOn=false;A.go('home');return {n:PATCH.length,id:PATCH[2].id};});
   const pop=page.locator('.rv.pn');await pop.waitFor({state:'visible'});await settle();
   assert.equal(await page.locator('.pn-body>div.pn-i').count(),2,'two unseen entries expanded');
   assert.ok(await page.locator('.pn-body>div.pn-i .pn-l').first().isVisible(),'unseen body visible');
   const past=page.locator('.pn-body>details.pn-past');assert.equal(await past.count(),1,'past section');
   assert.equal(await past.evaluate(d=>d.open),false,'past collapsed');
   assert.equal(await page.locator('details.pn-old').count(),info.n-2,'all older entries listed');
   assert.equal(await page.locator(`details.pn-old[data-pn="${info.id}"]`).count(),1,'first past = last seen entry');
   {const fb=await page.locator('.pn-foot').boundingBox(),bb=await page.locator('.pn-foot [data-a="patchOk"]').boundingBox();assert.ok(Math.abs((bb.x+bb.width/2)-(fb.x+fb.width/2))<2,'confirm button centered in footer (owner 11-26)');}
   await fit();await page.screenshot({path:path.join(OUT,`popup-${width}.png`)});
   await past.locator('>summary').click();await page.locator('details.pn-old').first().waitFor({state:'visible'});
   const first=page.locator('details.pn-old').first();assert.equal(await first.locator('.pn-l').count(),0,'body not rendered while collapsed');
   await first.locator('>summary').click();await first.locator('.pn-l').waitFor({state:'visible'});
   assert.ok(await first.locator('.pn-l li').count()>0,'expanded entry shows items');
   assert.ok(await page.locator('.pn-body').evaluate(b=>b.scrollHeight>b.clientHeight&&getComputedStyle(b).overflowY!=='visible'),'popup body scrolls');
   await fit();await page.screenshot({path:path.join(OUT,`popup-open-${width}.png`)});
   await page.locator('[data-a=patchOk]').click();await pop.waitFor({state:'detached'});
   assert.deepEqual(await page.evaluate(()=>JSON.parse(patchSeen()||UI.patchSeenMem)),await page.evaluate(()=>PATCH.map(x=>x.id)),'all entries marked read');
   /* legacy value (top id only): same-day entries other than that id stay new, older days are read (11-27 fix) */
   const lg=await page.evaluate(()=>{ const d=x=>x.id.slice(0,10), top=PATCH[0], same=PATCH.filter(x=>d(x)===d(top)&&x!==top).map(x=>x.id); const older=PATCH.find(x=>d(x)<d(top)); try{localStorage.setItem(PATCH_KEY,top.id);}catch(e){} UI.patchSeenMem=top.id; const U=patchUnseen().map(x=>x.id); return {same,U,older:older&&older.id,topIn:U.includes(top.id)}; });
   assert.ok(lg.same.every(id=>lg.U.includes(id))&&!lg.topIn&&!lg.U.includes(lg.older),'legacy seen value: same-day entries new, older read '+JSON.stringify(lg).slice(0,200));});
  await t('no page errors',async()=>{assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('ui owner 11-26 OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
