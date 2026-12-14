/* Real delayed portrait responses must leave coach controls and scroll positions intact. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const root=path.resolve(__dirname,'..'),site=fs.mkdtempSync(path.join(os.tmpdir(),'front-staff-photo-controls-')),checks=[];
const check=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS '+name);};
let browser,server;
(async()=>{try{
 buildSite({root,out:site});server=await startSiteServer(site);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 for(const width of (process.env.STAFF_CONTROL_WIDTHS||'390,1366').split(',').map(Number)){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  // The site now loads the game from the title page after showing updates.
  await page.goto(server.url);
  const news=page.locator('.tpn-w .tpn-ok');if(await news.count())await news.click();
  await page.evaluate(()=>window.fronttimeOpen());
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  // 12-13 old 100ms timeout -> wait for the actual deferred repaint.
  // faceRefreshSoon coalesces arrivals for 150ms, up to 600ms in a burst.
  const refreshed=()=>page.waitForFunction(()=>!_faceRfT);
  const thumb=await page.evaluate(()=>new URL(COACH25.small[0],location.href).pathname);
  let releaseThumb,releaseDetail,thumbHits=0,detailHits=0;
  const thumbGate=new Promise(r=>releaseThumb=r),detailGate=new Promise(r=>releaseDetail=r);
  await page.route('**/'+thumb.split('/').pop()+'*',async r=>{thumbHits++;await thumbGate;await r.continue();});
  await page.route('**/assets/v25/coach12/00.webp*',async r=>{detailHits++;await detailGate;await(width===1366?r.fulfill({status:404,body:''}):r.continue());});
  const role=await page.evaluate(()=>{
   DEMO.on=false;withRng(11262670,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   const C=coachesOf(G.user),role=CKEYS.filter(k=>C[k]&&!C[k].ob).pop();if(!role)throw Error('Missing actual coach');
   const c=C[role];c.age=34;face7Idx({persona:'coach',pid:c.id,name:c.name,age:c.age,team:G.user});(G.f7=G.f7||{})['coach:'+c.id]=60;delete F6IMG['coach25-small:0'];delete F6IMG['coach25-large:0'];F6C.clear();F6B.clear();window._photoControlRole=role;window._photoControlCoach=c.id;
   UI.title=false;UI.menu=false;UI.coachCards=true;UI._clk=null;A.go('staff:coach');return role;
  });
  await page.waitForFunction(()=>F6IMG['coach25-small:0']&&!F6IMG['coach25-small:0'].ok);
  await page.waitForFunction(()=>Object.entries(F6IMG).every(([k,im])=>k==='coach25-small:0'||im.ok||im.bad));await page.waitForTimeout(80);
  check(width+' repeated portrait markup keeps a stable private binding',await page.evaluate(()=>{const c=coachesOf(G.user)[_photoControlRole],o={persona:'coach',pid:c.id,name:c.name,age:c.age,team:G.user};const first=avImg(o),size=FACE_VIEWS.size;return first===avImg({...o})&&first===avImg(o)&&FACE_VIEWS.size===size;}));
  const selector='.st-list [data-a="cslotOpen"][data-v="'+role+'"]';const retained=await page.$(selector);
  await page.evaluate(selector=>{
   const node=document.querySelector(selector);node.scrollIntoView({block:'center'});node.focus({preventScroll:true});window._photoControlNode=node;
   window._photoControlScroll=[window.scrollX,window.scrollY,...[...document.querySelectorAll('#app,#bodyScroll,.fm-main,.workspace')].map(e=>e.scrollTop)];
   window._photoControlRender=UI._rN;window._photoControlSave=JSON.stringify(G);window._photoControlRng=FO_RNG;window._photoControlCalls=0;FO_RNG=()=>{_photoControlCalls++;return _photoControlRng();};
  },selector);
  check(width+' real coach thumbnail request is delayed',thumbHits===1);
  releaseThumb();await page.waitForFunction(()=>F6IMG['coach25-small:0'].ok);await refreshed();
  check(width+' delayed photograph retains the exact role button and render',await page.evaluate(selector=>_photoControlNode.isConnected&&_photoControlNode===document.querySelector(selector)&&_photoControlRender===UI._rN,selector));
  check(width+' delayed photograph keeps keyboard focus and scroll',await page.evaluate(()=>document.activeElement===_photoControlNode&&JSON.stringify(_photoControlScroll)===JSON.stringify([window.scrollX,window.scrollY,...[...document.querySelectorAll('#app,#bodyScroll,.fm-main,.workspace')].map(e=>e.scrollTop)])));
  check(width+' photograph refresh preserves saved state and gameplay RNG',await page.evaluate(()=>_photoControlSave===JSON.stringify(G)&&_photoControlCalls===0));
  await page.waitForFunction(()=>{const im=_photoControlNode.querySelector('img.av'),a={s:'f7c',t:G.user,c:60};return im?.complete&&im.getAttribute('src')===faceCut(a)&&im.getAttribute('src')!==F6WAIT;});
  check(width+' pending list image becomes the correct same coach',true);
  await page.evaluate(()=>{FO_RNG=_photoControlRng;UI._clk=null;});await retained.scrollIntoViewIfNeeded();await retained.click();
  check(width+' retained native role control still opens its actual slot',await page.locator('.csl[data-role="'+role+'"]').count()===1);
  await page.evaluate(()=>A.person('c:'+_photoControlRole));await page.waitForFunction(()=>!!F6IMG['coach25-large:0']);
  await page.evaluate(()=>{window._photoHero=document.querySelector('#sheet .pc-hero');window._photoRoleAfter=document.querySelector('.st-list [data-a="cslotOpen"][data-v="'+_photoControlRole+'"]');window._photoHeroRender=UI._rN;if(F6IMG['coach25-large:0'])F6IMG['coach25-large:0']._n=3;});
  check(width+' coach profile requests exactly one held detail',detailHits===1);
  releaseDetail();await page.waitForFunction(()=>{const im=F6IMG['coach25-large:0'];return im.ok||im.bad;});await refreshed();
  check(width+' detail completion preserves profile and underlying controls',await page.evaluate(()=>_photoHero.isConnected&&_photoHero===document.querySelector('#sheet .pc-hero')&&_photoRoleAfter.isConnected&&_photoHeroRender===UI._rN));
  check(width+' detail success or failure keeps the same person',await page.evaluate(width=>{const a={s:'f7c',t:G.user,c:60},u=faceCut(a,true),im=document.querySelector('#sheet .pc-hero img.av'),cached=F6C.get('B'+faceKeyOf(a));return G.f7['coach:'+_photoControlCoach]===60&&im?.getAttribute('src')===u&&cached?.im.naturalWidth===(width===1366?128:384);},width));
  const entryThumb=await page.evaluate(()=>new URL(COACH25.small[1],location.href).pathname);let releaseEntry,entryHits=0;const entryGate=new Promise(r=>releaseEntry=r);
  await page.route('**/'+entryThumb.split('/').pop()+'*',async r=>{entryHits++;await entryGate;await r.continue();});
  await page.evaluate(()=>{A.detailBack();A.go('staff:coach');G.f7['coach:'+_photoControlCoach]=61;COACH25.small[1]+='?entry-photo-cold=1';delete F6IMG['coach25-small:1'];F6C.clear();F6B.clear();render();G.day=G.cal.open+2;UI.seg='bat';A.go('roster:ent');});
  await page.waitForFunction(()=>F6IMG['coach25-small:1']&&!F6IMG['coach25-small:1'].ok);
  await page.waitForFunction(()=>Object.entries(F6IMG).every(([k,im])=>k==='coach25-small:1'||im.ok||im.bad));await refreshed();
  await page.evaluate(()=>{const body=document.querySelector('[data-roster-mode="entry"] .roster-special-body');body.scrollTop=200;window._entryPhotoBody=body;window._entryPhotoY=body.scrollTop;window._entryPhotoRender=UI._rN;window._entryPhotoSave=JSON.stringify(G);});
  check(width+' real pending coach response survives navigation to a scrollable entry list',entryHits===1&&await page.evaluate(()=>_entryPhotoY>0));
  releaseEntry();await page.waitForFunction(()=>F6IMG['coach25-small:1'].ok);await refreshed();
  check(width+' late photograph keeps the actual entry scroll container connected',await page.evaluate(()=>_entryPhotoBody.isConnected&&_entryPhotoBody===document.querySelector('[data-roster-mode="entry"] .roster-special-body')&&_entryPhotoRender===UI._rN));
  check(width+' late photograph preserves entry reading position and game state',await page.evaluate(()=>_entryPhotoBody.scrollTop===_entryPhotoY&&JSON.stringify(G)===_entryPhotoSave));
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('Staff photo stable controls PASS '+checks.length+' checks');
}finally{await browser?.close();await server?.close();fs.rmSync(site,{recursive:true,force:true});}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
