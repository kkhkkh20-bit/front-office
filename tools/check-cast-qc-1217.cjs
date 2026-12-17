/* 12-17 broadcast QC (cafe): the zone panel uses the camera's side. With the 중계 lens the
   3D ball and the panel dot sit on the same side of the screen; other lenses keep the catcher
   view. Checks 1366x768 and 390x844 for page scroll and horizontal overflow.
   Use: CHROMIUM_EXECUTABLE_PATH=... OUT=dir node tools/check-cast-qc-1217.cjs */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const errors=[];try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:768}});page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://**',r=>r.fulfill({body:'',contentType:'text/css'}));
 await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,{},{timeout:180000});
 await page.evaluate(()=>{localStorage.setItem('fo_pitch_view','broadcast');DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+2;for(const t of G.teams)setEntry(t.id);const other=G.teams.find(t=>t.id!==G.user).id,g=simGame(G.day,G.user,other,false);applyGame(G.day,G.user,other,g,false);G.games=[gameRecord(G.day,G.user,other,g,'')];UI.title=false;UI.tab='home';render();A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>Match3D.ready(),{},{timeout:240000});
 await page.evaluate(()=>{UI.cast.mode='all';UI.cast.spd=1;A.castPlay();});
 await page.waitForFunction(()=>UI.cast?.pitch?.shown>0,{},{timeout:120000});
 await page.evaluate(()=>{if(UI.cast.play)A.castPlay();});await page.waitForTimeout(400);
 const probe=()=>page.evaluate(()=>{const map=document.querySelector('.md-zone-map'),dot=document.querySelector('#md-pitch-dots .md-pitch-dot.latest'),src=document.getElementById('cs-pitch-source')?.textContent;
   const x=+dot?.dataset.x,left=parseFloat(dot?.style.left);return {view:map?.dataset.view,x,left,src,lens:castPitchView()};});
 const a=await probe();console.log('broadcast',JSON.stringify(a));
 assert.equal(a.view,'pitcher');assert.ok(/투수\s뒤\s시점/.test(a.src),a.src);
 if(Number.isFinite(a.x)&&a.x>=0&&a.x<=1&&Math.abs(a.x-.5)>.05)assert.ok((a.left>50)===(a.x<.5),'3루 쪽 공이 투구판 오른쪽(중계 시점)');
 await page.evaluate(()=>A.castLens('plate'));await page.waitForTimeout(200);
 const b=await probe();console.log('plate',JSON.stringify(b));assert.equal(b.view,'catcher');
 if(Number.isFinite(b.x)&&b.x>=0&&b.x<=1&&Math.abs(b.x-.5)>.05)assert.ok((b.left>50)===(b.x>.5),'포수 뒤 시점은 그대로');
 await page.evaluate(()=>A.castLens('broadcast'));await page.waitForTimeout(200);
 const out=process.env.OUT||'.';
 for(const size of [{width:1366,height:768},{width:390,height:844}]){await page.setViewportSize(size);await page.waitForFunction(()=>document.body.classList.contains('fm')===fmOn(),{},{timeout:30000});await page.waitForTimeout(600);
  await page.evaluate(()=>{const d=document.getElementById('md-pitch-detail');if(d)d.open=true;});await page.waitForTimeout(200);
  const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));console.log(size.width,JSON.stringify(m));
  assert.ok(m.sw<=m.cw+1,'가로 넘침 없음');if(size.width>1000)assert.ok(m.sh<=m.ch+1,'PC 페이지 스크롤 없음');
  await page.screenshot({path:path.join(out,'cast-qc-'+size.width+'.png')});}
 assert.deepEqual(errors,[]);console.log('PASS cast QC 12-17');
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
