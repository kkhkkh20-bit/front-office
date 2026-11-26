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
  await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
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
  const selector='.st-list [data-a="cslotOpen"][data-v="'+role+'"]';const retained=await page.$(selector);
  await page.evaluate(selector=>{
   const node=document.querySelector(selector);node.scrollIntoView({block:'center'});node.focus({preventScroll:true});window._photoControlNode=node;
   window._photoControlScroll=[window.scrollX,window.scrollY,...[...document.querySelectorAll('#app,#bodyScroll,.fm-main,.workspace')].map(e=>e.scrollTop)];
   window._photoControlRender=UI._rN;window._photoControlSave=JSON.stringify(G);window._photoControlRng=FO_RNG;window._photoControlCalls=0;FO_RNG=()=>{_photoControlCalls++;return _photoControlRng();};
  },selector);
  check(width+' real coach thumbnail request is delayed',thumbHits===1);
  releaseThumb();await page.waitForFunction(()=>F6IMG['coach25-small:0'].ok);await page.waitForTimeout(100);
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
  releaseDetail();await page.waitForFunction(()=>{const im=F6IMG['coach25-large:0'];return im.ok||im.bad;});await page.waitForTimeout(100);
  check(width+' detail completion preserves profile and underlying controls',await page.evaluate(()=>_photoHero.isConnected&&_photoHero===document.querySelector('#sheet .pc-hero')&&_photoRoleAfter.isConnected&&_photoHeroRender===UI._rN));
  check(width+' detail success or failure keeps the same person',await page.evaluate(width=>{const a={s:'f7c',t:G.user,c:60},u=faceCut(a,true),im=document.querySelector('#sheet .pc-hero img.av'),cached=F6C.get('B'+faceKeyOf(a));return G.f7['coach:'+_photoControlCoach]===60&&im?.getAttribute('src')===u&&cached?.im.naturalWidth===(width===1366?128:384);},width));
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('Staff photo stable controls PASS '+checks.length+' checks');
}finally{await browser?.close();await server?.close();fs.rmSync(site,{recursive:true,force:true});}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
