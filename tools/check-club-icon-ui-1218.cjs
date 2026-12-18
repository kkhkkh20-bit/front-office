/* 12-18 club icon: the profile mark next to the name ('구단 상징' or '레전드') with its ? evidence, at 1366x768 and 390px.
   Usage: build the site first (tools/build-site.cjs). SHOT=dir saves screenshots. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
async function run(page,url,width){
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,url);
  const info=await page.evaluate(()=>{
    DEMO.on=false;
    withRng(121801,()=>{buildWorld({lite:true});claimTeam(6);});
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
    const p=domestic(G.user).filter(q=>!q.prospect&&!q.fdPool).sort((a,b)=>a.id-b.id)[0];
    p.name='남궁가나다라마바'; iconSet(p,true); iconJoinSet(p,'2016');
    UI.title=false;A.go('home');A.player(p.id);
    return {id:p.id,why:clubIconOf(p).why};
  });
  await page.waitForFunction(()=>[...document.querySelectorAll('#sheet .pf-screen .icon-p')].some(e=>e.getClientRects().length));
  const r=await page.evaluate(()=>{
    const pill=[...document.querySelectorAll('#sheet .pf-screen .icon-p')].find(e=>e.getClientRects().length), h=pill.parentElement, tip=pill.nextElementSibling;
    const b=pill.getBoundingClientRect(), hb=h.getBoundingClientRect();
    return {pill:pill.textContent,tip:tip&&tip.classList.contains('hi-i')?tip.getAttribute('data-tip'):'',
      inside:b.right<=hb.right+1&&b.left>=hb.left-1,docW:document.documentElement.scrollWidth,vw:innerWidth,
      pageScroll:document.scrollingElement.scrollHeight>innerHeight+1};
  });
  console.log(width,JSON.stringify({...r,tip:r.tip.slice(0,80)}));
  assert.equal(r.pill,'구단 상징');
  assert.match(r.tip,/근거: 로스터 지정/);
  assert.match(r.tip,/2016년 입단/);
  assert.ok(r.inside,'mark clipped');
  assert.ok(r.docW<=r.vw,'horizontal overflow '+r.docW);
  if(width>=1366)assert.ok(!r.pageScroll,'PC page scroll');
  if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'club-icon-'+width+'.png')});
  assert.deepEqual(errors,[]);
}
(async()=>{
  const server=await startSiteServer(path.resolve(__dirname,'../site'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390]){
      const page=await browser.newPage({viewport:{width,height:width===390?844:768},isMobile:width<1100,hasTouch:width<1100});
      try{await run(page,server.url,width);}finally{await page.close();}
    }
    console.log('PASS club icon UI');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
