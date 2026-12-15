/* Disposable, packaged-site trades. Never read an existing save or contact a live service.
   node tools/check-trade-funding-1216.cjs after both project builds */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');

function setup(){
  DEMO.on=false; FO_RNG=FrontOfficeCore.createSeededRandom(1216);
  localStorage.setItem('fo_snd','0');
  newGame(6); fdStart(); fdAdvance(false);
  let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true);
  G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
  for(const id of [...G.fmarket]){
    const p=G.players[id]; if(p&&!foreignCheck(G.user,p))signForeign(G.user,id);
  }
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+19;
  for(const t of G.teams){ const r=b3Of(t.id); r.gS+=40000; r.room+=40000; }
  const U=G.user, clubs=G.teams.filter(t=>t.id!==U).map(t=>t.id);
  const candidates=(tid,dir)=>domestic(tid).filter(p=>tradeEligible(p)&&!p.mil&&!p.prospect)
    .sort((a,b)=>dir*(trueVal(b)-trueVal(a)));
  const offer=i=>{
    const tid=clubs[i], give=[candidates(U,1)[2].id], get=[candidates(tid,-1)[6].id];
    return {tid,give,get,cash:100};
  };
  const first=offer(0);
  const delta=tr=>(G.players[tr.get[0]].sal-G.players[tr.give[0]].sal)*tradeYrFrac();
  const a=delta(first);
  const r=proposeTrade(first.tid,first.give,first.get,first.cash);
  if(!r.ok)throw Error('First trade failed '+r.msg);
  // Use a date where the real salaries expose independent vs club rounding.
  const next=offer(1);
  let b,wages;
  for(let i=20;i<=65;i++){
    G.day=G.cal.open+i; b=delta(next); wages=Math.round(a+b)-Math.round(a);
    if(wages===Math.round(b)+1&&wages+next.cash>1)break;
  }
  const need=wages+next.cash;
  if(wages!==Math.round(b)+1||need<=1||!tradeOpen())throw Error('Expected a rounding boundary '+[a,b,wages]);
  b3Of(U).uS+=signFunds(U)-need+1;
  apDirty(); A.go('trade:table');
  UI.trade={...next,seg:'bat',side:'get',sort:'cur',msg:''}; render();
  return {...next,U,need,wages,awayWages:Math.round(-b),count:G.trades.length,other:signFunds(next.tid)};
}
function inspect(spec){
  const {U,tid,give,get,cash,wages,need}=spec, before=signFunds(U), after=before-need;
  const impact=document.createElement('div'); impact.innerHTML=dealMoney(give,get,cash);
  const doc=document.documentElement;
  return {
    wages:(wages>=0?'+':'')+money(wages),
    balance:after<0?money(-after)+' 부족':money(after),
    line:'이적자금 '+money(before)+' → '+money(after),
    burden:impact.querySelector('b')?.textContent,expectedBurden:'올해 총부담 '+money(need),
    summary:Object.fromEntries([...document.querySelectorAll('.tsum>div')].map(e=>[
      e.querySelector('dt').textContent.trim(),e.querySelector('dd').textContent.trim()])),
    before,other:signFunds(tid),count:G.trades.length,teams:[G.players[give[0]].team,G.players[get[0]].team],
    x:doc.scrollWidth-innerWidth,y:doc.scrollHeight-innerHeight,
  };
}
async function verify(browser,url,width,height){
  const touch=width<700;
  const page=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  page.setDefaultTimeout(35000);
  const hit=async selector=>{
    const button=page.locator(selector+':visible');
    if(touch)await button.tap();else await button.click();
  };
  try{
    await openSiteGame(page,url);
    const spec=await page.evaluate(setup);
    for(const short of [true,false]){
      if(!short)await page.evaluate(()=>{b3Of(G.user).uS--;apDirty();render();});
      const review='[data-a="tradeReview"]';
      if(touch&&await page.locator(review+':visible').count())await hit(review);
      await page.locator('.tsum:visible').first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const s=await page.evaluate(inspect,spec);
      console.log(width,short?'short':'exact',JSON.stringify(s));
      assert.equal(s.before,spec.need-Number(short));assert.equal(s.other,spec.other);
      assert.equal(s.count,spec.count);assert.deepEqual(s.teams,[spec.U,spec.tid]);
      assert.equal(s.summary['올해 연봉 차액'],s.wages);assert.equal(s.summary['거래 후 이적자금'],s.balance);
      assert.equal(s.burden,s.expectedBurden);assert.ok(s.x<=2&&(touch||s.y<=2));
      await hit('.tprop-bar [data-a="tpropose"]');
      const doc=page.locator('#cfm .cfm:visible'); await doc.waitFor();
      const txt=await doc.innerText();assert.ok(txt.includes(s.line),txt+' wanted '+s.line);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      await hit('#cfm [data-a="cfmOk"]');
      await doc.waitFor({state:'hidden'});
      const result=await page.evaluate(({U,tid,give,get,cash})=>({
        msg:UI.trade.msg,n:G.trades.length,mine:signFunds(U),other:signFunds(tid),
        credit:Math.round(cash*B3_SALE),teams:[G.players[give[0]].team,G.players[get[0]].team],
      }),spec);
      console.log(width,JSON.stringify(result));
      assert.equal(result.n,spec.count+Number(!short));
      assert.deepEqual(result.teams,short?[spec.U,spec.tid]:[spec.tid,spec.U]);
      assert.equal(result.mine,short?spec.need-1:0);
      assert.equal(result.other,short?spec.other:spec.other-spec.awayWages+result.credit);
      if(short)assert.match(result.msg,/이적자금 .*부족/);
    }
    assert.deepEqual(errors,[]);console.log('PASS',width,'trade preview, confirmation, insufficient funds, exact funds and both balances');
  }finally{await page.close();}
}
(async()=>{
  const root=path.resolve(__dirname,'..');
  buildSite({root});
  const server=await startSiteServer(path.join(root,'site'));let browser;
  try{
    const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
    browser=await chromium.launch(exe?{executablePath:exe}:{});
    for(const [w,h] of [[1366,768],[390,844]])await verify(browser,server.url,w,h);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
