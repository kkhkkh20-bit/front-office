/* GA4 12-19: 'currentProgram.isReady' was the top 3D error (about 760 players). three's compileAsync polls
   every 10 ms until every shader reports ready and cannot be stopped. On a GPU whose parallel-compile signal
   never arrives, the mount stops waiting after 8 s but the poll keeps running; closing the broadcast disposes
   the materials and the next poll throws. This check fakes such a GPU (KHR_parallel_shader_compile present,
   COMPLETION_STATUS always false), then closes the broadcast while compiling and after the scene is up.
   Pass: the 3D scene still starts, no page errors, nothing left polling. SKIP_SITE_BUILD=1 reuses site/. */
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const slowGpu=()=>{const KHR=0x91B1;for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const P=C.prototype,gp=P.getParameter,ge=P.getExtension,gpp=P.getProgramParameter;
 P.getParameter=function(p){return p===0x9246?'ANGLE (NVIDIA GeForce GTX 1650)':p===0x9245?'NVIDIA':gp.call(this,p);};
 P.getExtension=function(n){const r=ge.call(this,n);return r||(n==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:KHR}:r);};
 P.getProgramParameter=function(pr,p){return p===KHR?false:gpp.call(this,pr,p);};}};
const setupGame=()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+2;for(const t of G.teams)setEntry(t.id);const op=G.teams.find(t=>t.id!==G.user).id,g=simGame(G.day,G.user,op,false);applyGame(G.day,G.user,op,g,false);G.games=[gameRecord(G.day,G.user,op,g,'')];UI.title=false;UI.tab='home';render();};
const errors=[];
(async()=>{const root=path.resolve(__dirname,'..');if(!process.env.SKIP_SITE_BUILD)buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:768}});await page.addInitScript(slowGpu);await page.addInitScript(()=>{window.__FO3D_AUTO=0;});
 await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await page.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);if(await page.locator('.tpn-ok').isVisible())await page.locator('.tpn-ok').click();await page.evaluate(()=>window.fronttimeOpen());
 await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:180000});await page.waitForFunction(()=>typeof newGame==='function'&&typeof A!=='undefined');
 await page.evaluate(setupGame);
 const stage=()=>page.evaluate(()=>document.querySelector('#cs-3d .cs-3d-status')?.textContent||'');
 // 1) close while the shaders are still "compiling"
 await page.evaluate(()=>{A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>/그래픽을 준비/.test(document.querySelector('#cs-3d .cs-3d-status')?.textContent||''),null,{timeout:240000});
 await page.waitForTimeout(2000);await page.evaluate(()=>A.castClose(true));await page.waitForTimeout(1500);
 assert.deepEqual(errors,[],'close while compiling: page errors');console.log('PASS close while compiling');
 // 2) the signal never comes: the scene starts after the wait, then the broadcast closes
 await page.evaluate(()=>{A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>typeof Match3D!=='undefined'&&Match3D.ready(),null,{timeout:240000});console.log('PASS 3D scene starts without the completion signal');
 await page.waitForTimeout(1000);await page.evaluate(()=>A.castClose(true));await page.waitForTimeout(1500);
 assert.deepEqual(errors,[],'close after start: page errors');console.log('PASS close after the scene started');
 // 3) once more, so a poll left from an earlier mount would surface
 await page.evaluate(()=>{A.cast(0);castJump(0,false);});await page.waitForFunction(()=>Match3D.ready(),null,{timeout:240000});await page.evaluate(()=>A.castClose(true));await page.waitForTimeout(1500);
 assert.deepEqual(errors,[],'reopen and close: page errors');console.log('PASS reopen and close, no page errors');
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(errors.length?errors:'',e);process.exit(1);});
