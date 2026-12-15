/* Run the real extension sheet with one partial year of military service.
   Use EXT_SITE=site for the built release or the current index.html by default. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const {startHtmlServer}=require('./lib/ui-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');

function setup(){
  DEMO.on=false;localStorage.setItem('fo_snd','0');
  withRng(1216,()=>{buildWorld({lite:true});claimTeam(6);});
  G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];
  G.day=G.cal.open-10;UI.title=false;UI.trimHidden=true;
  const r=b3Of(G.user);r.gS+=20000;r.room+=50000;
  const p=domestic(G.user).find(p=>!p.mil&&!p.foreign&&canExtend(p)&&!p.wantOut&&extDemandAll(p,4)<500);
  if(!p)throw Error('No eligible player');
  p.sal=80;p.e1=false;
  A.go('home');
  return p.id;
}
function quote({id,short}){
  if(UI.ngt)A.ngtClose();
  const y=sponSeason(),t=G.user,p=G.players[id];
  const [start,end]=payWin(y),until=start+(short?69:71);
  p.mil={from:until-547,until,unit:'army'};apDirty();
  if(!milServing(p)||!canExtend(p)||!preSeason(y))throw Error('Expected a preseason returnee');
  const fr=(end-until)/(end-start),annual=1000;
  const need=Math.round(annual*fr)-Math.round(p.sal*fr);
  if(need!==Math.round((annual-p.sal)*fr)+(short?1:-1))throw Error('Lost rounding boundary');
  const available=need-Number(short);
  b3Of(t).uS+=signFunds(t)-available;apDirty();
  A.ngtOpen('ext:'+id);A.ngtSet('years:=4');A.ngtSet('annual:='+annual);
  const T=UI.ngt.T;
  if(T.annual!==annual||T.years!==4||T.bonus)throw Error('Unexpected terms '+JSON.stringify(T));
  return {need,available,pay:payYear(t,y),change:'연봉 차액 +'+money(need),
    balance:money(available)+' → '+(short?money(1)+' 부족':money(0))};
}
async function check(browser,server,width,height,split){
  const touch=width<1100,errors=[];
  const page=await browser.newPage({viewport:{width,height},locale:'ko-KR',isMobile:touch,hasTouch:touch});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(server.url)?r.continue():r.abort());
  try{
    if(split)await openSiteGame(page,server.url);
    else{
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    }
    const id=await page.evaluate(setup);
    for(const short of [true,false]){
      const q=await page.evaluate(quote,{id,short});
      const box=page.locator('#sheet .ng-fin-check:visible').first();
      const change=await box.locator('strong').innerText(),balance=await box.locator('b').innerText();
      console.log(width,short?'one short':'exact',change,balance);
      assert.equal(change,q.change);assert.equal(balance,q.balance);
      const layout=await page.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,
        y:document.documentElement.scrollHeight-innerHeight}));
      assert.ok(layout.x<=2&&(touch||layout.y<=2),JSON.stringify(layout));
      const submit=page.locator('#sheet [data-a="ngtSubmit"]:visible');
      if(touch)await submit.tap();else await submit.click();
      const result=await page.evaluate(id=>({salary:G.players[id].sal,years:G.players[id].yrs,
        left:signFunds(G.user),pay:payYear(G.user,sponSeason()),message:UI.ngt?.msg,
        closed:!UI.ngt,done:extDoneNow(G.players[id])}),id);
      if(short){
        assert.match(result.message,/이적자금 100만 부족/);
        assert.equal(result.salary,80);assert.equal(result.left,q.available);
        assert.equal(result.pay,q.pay);assert.equal(result.done,false);assert.equal(result.closed,false);
      }else{
        assert.equal(result.salary,1000);assert.equal(result.years,4);assert.equal(result.left,0);
        assert.equal(result.pay-q.pay,q.need);assert.equal(result.done,true);assert.equal(result.closed,true);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'partial service extension, exact funds and one unit short');
  }finally{await page.close();}
}
(async()=>{
  const root=path.resolve(__dirname,'..');
  const split=process.env.EXT_SITE,server=split?await startSiteServer(split):await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
    browser=await chromium.launch(exe?{executablePath:exe}:{});
    for(const [w,h] of [[1366,768],[390,844],[768,1024]])await check(browser,server,w,h,split);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
