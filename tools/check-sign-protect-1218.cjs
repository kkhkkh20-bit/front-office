/* 12-18 ops auto release: the free-agent sign confirm shows the new-arrival protection line and the roster count after signing (the button itself is
   disabled with the reason when the roster incl. returning soldiers is full: rosterFullMsg), at 1366x768 and 390px. Usage: build the site first (tools/build-site.cjs). SHOT=dir saves screenshots. */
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
    withRng(121802,()=>{buildWorld({lite:true});claimTeam(6);});
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
    const oth=G.teams.filter(t=>t.id!==G.user);
    const f=oth.flatMap(t=>domestic(t.id)).filter(p=>!p.ys&&!milServing(p)&&healthy(p)&&p.age>=25).sort((a,b)=>relKeep(a)-relKeep(b))[0];
    toFree(f,'테스트 방출',0,true); f.sal=5; f.name='남궁가나다라마바';
    for(const p of oth.flatMap(t=>domestic(t.id)).filter(x=>!x.ys&&!milServing(x)&&x!==f)){ if(Math.max(rosterN(G.user),rosterProj(G.user))>=ROSTER_MAX-1)break; p.team=G.user; }
    team(G.user).cash+=100000; UI.title=false; A.go('home'); A.player(f.id);
    return {id:f.id,why:freeWhy(f,G.user),n:rosterN(G.user),proj:rosterProj(G.user)};
  });
  assert.equal(info.why,'',info.why);
  await page.click('#sheet [data-a="signFree"]');
  await page.waitForFunction(()=>/운영팀 자동 정리 대상에서 빠집니다/.test(document.body.innerText));
  const r=await page.evaluate(()=>({txt:document.body.innerText,docW:document.documentElement.scrollWidth,vw:innerWidth,pageScroll:document.scrollingElement.scrollHeight>innerHeight+1}));
  console.log(width,JSON.stringify({docW:r.docW,vw:r.vw,pageScroll:r.pageScroll,n:info.n,proj:info.proj}));
  assert.match(r.txt,/계약하면 지금 \d+명 · 다음 개막 68명/);
  assert.ok(r.docW<=r.vw,'horizontal overflow '+r.docW);
  if(width>=1366)assert.ok(!r.pageScroll,'PC page scroll');
  if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'sign-protect-'+width+'.png')});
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
    console.log('PASS sign protect UI');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
