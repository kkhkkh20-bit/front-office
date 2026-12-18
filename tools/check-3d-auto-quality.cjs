/* 3D automatic quality (owner 12-18): slow frames during playback lower the quality one
   step at a time, the level is remembered in localStorage and the next broadcast starts there.
   The GPU name reads as a hardware GPU so the page leaves its software path; SwiftShader with a
   CPU throttle supplies the slow frames. No page errors. W/H/DPR (viewport), RATE (CPU throttle). */
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const pcGpu=()=>{for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const o=C.prototype.getParameter;C.prototype.getParameter=function(p){return p===0x9246?'ANGLE (NVIDIA GeForce GTX 1650)':p===0x9245?'NVIDIA':o.call(this,p);};}};
const setupGame=()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+2;for(const t of G.teams)setEntry(t.id);const op=G.teams.find(t=>t.id!==G.user).id,g=simGame(G.day,G.user,op,false);applyGame(G.day,G.user,op,g,false);G.games=[gameRecord(G.day,G.user,op,g,'')];UI.title=false;UI.tab='home';render();};
const read=()=>{const i=Match3D.info();return i&&{...i.autoQuality,attendance:i.crowd.keep,pixelRatio:i.pixelRatio,diag:globalThis.__fo3d?.q||null,stored:localStorage.getItem('fo3d-auto')};};
(async()=>{const root=path.resolve(__dirname,'..');if(!process.env.SKIP_SITE_BUILD)buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;const errors=[];try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:+(process.env.W||1000),height:+(process.env.H||700)},deviceScaleFactor:+(process.env.DPR||2)});
 const page=await ctx.newPage();await page.addInitScript(pcGpu);await page.addInitScript(()=>{window.__FO3D_DEBUG=1;});
 await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await page.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|favicon/.test(m.text()))errors.push('console: '+m.text().slice(0,200));});
 await page.goto(server.url);if(await page.locator('.tpn-ok').isVisible())await page.locator('.tpn-ok').click();await page.evaluate(()=>window.fronttimeOpen());
 await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>typeof newGame==='function'&&typeof A!=='undefined');
 await page.evaluate(setupGame);
 await page.evaluate(()=>{A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>typeof Match3D!=='undefined'&&Match3D.ready(),{},{timeout:240000});
 const first=await page.evaluate(read);console.log('ready',JSON.stringify(first));
 assert.equal(first.on,true,'automatic quality runs on a hardware GPU');assert.equal(first.level,0);assert.equal(first.stored,null);
 const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+(process.env.RATE||4)});
 const pas=await page.evaluate(()=>G.games[0].pbp.map((x,i)=>typeof x[1]==='number'?i:-1).filter(i=>i>=0));
 const seen=[first];let last=first,pa=0;const t0=Date.now();
 while(Date.now()-t0<300000&&last.level<3){
  if(await page.evaluate(()=>!CT.run&&!UI.cast?.play||!UI.cast))await page.evaluate(k=>{UI.cast.spd=3;UI.cast.mode='all';castJump(k,true);},pas[pa++%pas.length]);
  await page.waitForTimeout(250);const r=await page.evaluate(read);
  if(r.level!==last.level||r.shadow!==last.shadow||r.pixelRatio!==last.pixelRatio||r.crowd!==last.crowd){console.log(Math.round((Date.now()-t0)/1000)+'s',JSON.stringify(r));seen.push(r);}last=r;
 }
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 const levels=seen.map(r=>r.level);
 assert.ok(last.level>=3,'slow frames lower the quality step by step to level 3: '+levels);
 for(let i=1;i<levels.length;i++)assert.ok(levels[i]>=levels[i-1],'only steps down while slow: '+levels);
 assert.ok(last.pixelRatio<first.pixelRatio,'pixel ratio lowered');assert.equal(last.shadow,false,'shadows off at level 2');assert.ok(last.crowd<1&&last.attendance===first.attendance,'level 3 thins the crowd; attendance unchanged');
 assert.match(last.diag,/^\d단계 \d+fps$/,'diagnostic line shows level and fps');
 assert.equal(JSON.parse(last.stored).level,last.level,'level remembered');assert.ok(!/NVIDIA|GeForce/.test(last.stored),'only hashes stored');
 // Next broadcast starts at the remembered level.
 await page.evaluate(()=>{A.castClose(true);A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>typeof Match3D!=='undefined'&&Match3D.ready()&&Match3D.info(),{},{timeout:240000});
 const again=await page.evaluate(read);console.log('next cast',JSON.stringify(again));
 assert.ok(again.level>=last.level-0&&again.level===JSON.parse(last.stored).level,'next broadcast starts at the stored level');assert.equal(again.shadow,false);
 await page.screenshot({path:process.env.SHOT||path.join(require('node:os').tmpdir(),'auto-quality-1218.png')});
 assert.deepEqual(errors,[]);console.log('3D 자동 화질 점검 통과');
 }finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
