/* cafe 11-27 (응애박): "spending money does not lower 보유 현금 or 영입 가능액". Header chip after spending that is paid at settlement
   (FA bonus, trade cash, compensation): over the owner goal and for a cash-rich club, 영입 가능액 drops by the amount at once and equals spendable().
   12-02 old->new (three budgets, 19d): the chip now shows 영입 예산 left and 운영비 left; these signing spends lower 영입 예산 left by the amount at once and leave 운영비 unchanged. */
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let b;const errors=[];
try{b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>errors.push(e.message));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('club:fin');});
const chip=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#app .chipn.bud')].find(e=>e.offsetParent);const f=e&&e.querySelector('.bud-f');const bs=f?[...f.querySelectorAll('b')].map(x=>x.textContent):[];
  const sm=v=>v>=0?money(v):'-'+money(-v); return {buy:bs[0]||'',cash:bs[1]||'',want:sm(b3Left(G.user,'s')),wantCash:sm(b3Left(G.user,'o')),sp:Math.round(b3Left(G.user,'s')),over:document.documentElement.scrollWidth>innerWidth+1};});
const spend=js=>p.evaluate(js=>{(0,eval)(js);render();},js);
for(const [label,setup] of [['목표 초과','team(G.user).cash=4000;G.spend.etc=(G.spend.etc||0)+budget().roomGoal+500;'],['현금 많은 구단','team(G.user).cash=30000;G.spend={};']]){
  await spend(setup);await p.waitForTimeout(80);const c0=await chip();assert.equal(c0.buy,c0.want,label+' 칩 = 영입 가능액 '+JSON.stringify(c0));
  const o=await p.evaluate(()=>G.teams.find(x=>x.id!==G.user&&!x.indie).id);
  for(const [what,js,amt] of [['FA 계약금',"ledgerMe('faB',1000)",1000],['트레이드 현금',`tradeCashPay(G.user,${o},700)`,700],['FA 보상금',"ledgerMe('comp',400)",400]]){
    const a=await chip();await spend(js);await p.waitForTimeout(60);const c=await chip();
    assert.equal(c.sp,a.sp-amt,label+' '+what+' 뒤 영입 가능액이 '+amt+' 줄어야 함 '+JSON.stringify([a,c]));assert.equal(c.buy,c.want,label+' '+what+' 뒤 칩이 바로 바뀜 '+JSON.stringify(c));assert.notEqual(c.buy,a.buy,label+' '+what+' 칩 숫자 변화');assert.equal(c.cash,c.wantCash,label+' 운영비 표시');assert.equal(c.cash,a.cash,label+' '+what+' 영입 지출이 운영비를 바꿈');assert.ok(!c.over,'가로 넘침');
    console.log(label,what,a.buy,'→',c.buy,'· 운영',c.cash);}
}
}finally{await b?.close();await server.close();}assert.equal(errors.length,0,errors.join('\n'));console.log('영입 예산 칩: 결산 때 내는 지출도 바로 줄어듦 통과');})().catch(e=>{console.error(e.message);process.exitCode=1;});
