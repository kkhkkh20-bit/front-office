const {openSiteGame}=require('./lib/open-site-game.cjs');
/* Scout lists and native profiles must show the same saved photographic identity. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const root=path.resolve(__dirname,'..'),site=fs.mkdtempSync(path.join(os.tmpdir(),'front-scout-photo-')),out=process.env.SCOUT_PHOTO_OUT||path.join(root,'artifacts/scout-photo-1127');
fs.mkdirSync(out,{recursive:true});const checks=[],check=(name,v)=>{assert.ok(v,name);checks.push(name);console.log('PASS '+name);};let browser,server;
async function settle(page){await page.waitForFunction(()=>Object.values(F6IMG).every(im=>im.ok||im.bad));await page.waitForTimeout(150);}
(async()=>{try{
 buildSite({root,out:site});server=await startSiteServer(site);browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 for(const width of [1366,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112727,()=>{buildWorld({lite:true});claimTeam(0);hireMgr(G.mmarket[0].id,3);});stInit();scoutMkt();G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.coachCards=true;A.smkGo('sc');});await settle(page);
  await page.screenshot({path:path.join(out,'scout-market-'+width+'.png')});
  check(width+' short and full scout roles resolve to the same photograph',await page.evaluate(()=>{const s=G.scouts[0],o={persona:'staff',pid:s.id,name:s.name,age:s.age};const a=face7Idx({...o,role:'sc'}),b=face7Idx({...o,role:'scout'});return a?.k==='8'&&a.c===b?.c&&face8Role({...o,role:'sc'})==='scout';}));
  const images=await page.evaluate(()=>{const good=im=>im.complete&&im.naturalWidth>0&&im.getAttribute('src')!==F6WAIT&&!im.src.startsWith('data:image/svg');const own=[...document.querySelectorAll('.cmk-mi img.av')],market=[...document.querySelectorAll('.cmk-list img.av')];return {own:own.length,market:market.length,ownGood:own.every(good),marketGood:market.every(good)};});
  check(width+' every visible owned scout has a real photograph',images.own>0&&images.ownGood);check(width+' every visible candidate has a real photograph',images.market>0&&images.marketGood);
  for(const kind of ['own','market']){
   if(kind==='own'&&await page.locator('.cmk-cur .cmk-det:not([open]) > summary').count())await page.locator('.cmk-cur .cmk-det:not([open]) > summary').click();
   const scope=kind==='own'?'.cmk-mi':'.cmk-list .tcard',button=page.locator(scope+' [data-a="person"]').first(),ref=await button.getAttribute('data-v');
   const before=await page.evaluate(ref=>{const s=staffPerson(ref),o={persona:'staff',role:'scout',pid:s.s.id,name:s.s.name,age:s.s.age,team:s.tid};return {id:s.s.id,c:face7Idx(o).c,src:faceSVG(o),key:cimgKey(o)};},ref);
   await button.click();await settle(page);
   check(width+' '+kind+' native name opens the correct scout',await page.evaluate(ref=>UI.person===ref,ref));
   check(width+' '+kind+' profile keeps the list photographic identity',await page.evaluate(o=>{const im=document.querySelector('#sheet .pc-hero img.av'),src=im?.getAttribute('src'),v=[...F6C].find(([k,v])=>k.startsWith('B')&&v.u===src)?.[1];const s=staffPerson(UI.person),av={persona:'staff',role:'scout',pid:s.s.id,name:s.s.name,age:s.s.age,team:s.tid};return face7Idx(av).c===o.c&&v?.im.ok&&v.im.src.includes('/staff-photo-hd/')&&src!==F6WAIT;},before));
   check(width+' '+kind+' portrait and controls fit viewport',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   if(kind==='market')await page.screenshot({path:path.join(out,'scout-profile-'+width+'.png')});
   const saved=await page.evaluate(()=>JSON.stringify(G));await page.evaluate(saved=>{G=JSON.parse(saved);worldReset();},saved);
   check(width+' '+kind+' save/reload retains the same person',await page.evaluate(o=>{const s=staffPerson(UI.person);return s?.s.id===o.id&&face7Idx({persona:'staff',role:'scout',pid:s.s.id,name:s.s.name,age:s.s.age,team:s.tid}).c===o.c;},before));
   await page.evaluate(()=>{closeSheets();A.smkGo('sc');});await settle(page);
  }
  check(width+' custom uploads have priority in list and profile',await page.evaluate(()=>{const s=G.scoutMarket[0],o={persona:'staff',role:'scout',pid:s.id,name:s.name,age:s.age,team:null},cv=document.createElement('canvas');cv.width=cv.height=16;const u=cv.toDataURL();(G.cimg=G.cimg||{})[cimgKey(o)]=u;return scoutCard(s,'').includes(u)&&faceSVG(personX('sc:'+s.id).av)===u&&faceBust(u)===u;}));
  await page.evaluate(()=>{const s=G.scoutMarket.find(s=>!s.fid&&!G.cimg?.['P:staff:'+s.id]),p=playersOf(G.user)[0];window._scoutRetired=s.id;face6Idx(p);(G.obFace=G.obFace||{})[s.id]=p.id;faceSVG(personX('sc:'+s.id).av);});await settle(page);
  check(width+' retired-player scouts keep their player photograph',await page.evaluate(()=>{const s=G.scoutMarket.find(s=>s.id===_scoutRetired),o=personX('sc:'+s.id).av,u=obPhotoSrc(o);return !!u&&u!==F6WAIT&&faceSVG(o)===u&&scoutCard(s,'').includes(u);}));
  check(width+' warm rendering preserves gameplay randomness',await page.evaluate(()=>{const before=FO_RNG;FO_RNG=()=>{throw Error('Scout photo consumed game RNG');};try{const s=G.scouts[0];return !!avImg({persona:'staff',role:'sc',pid:s.id,name:s.name,age:s.age});}finally{FO_RNG=before;}}));
  assert.deepEqual(errors,[]);await ctx.close();
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks},null,2));console.log('Scout photographic identity PASS '+checks.length+' checks');
}finally{await browser?.close();await server?.close();fs.rmSync(site,{recursive:true,force:true});}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
