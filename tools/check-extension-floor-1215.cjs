/* Exercise estimated and negotiated salaries in the form the player actually submits. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');

function setup(){
  DEMO.on=false;
  withRng(121521,()=>{buildWorld({lite:true});claimTeam(6);});
  G.tut={done:true,step:99}; G.medSet=true; G.stops=[]; G.evs=[];
  G.day=KD(11,6); G.rolled=G.year;
  const id=agInit().findIndex(a=>a.act!==false&&a.style==='rel'&&a.size!=='big');
  if(id<0)throw Error('no agent');
  const candidates=domestic(G.user).filter(p=>!p.foreign&&!milServing(p)&&!p.ys&&!p.prospect);
  for(const p of candidates)p.sal=MIN_SAL;
  // Friendly agent and a low estimate for a veteran whose demand is set by the guarantee.
  const p=candidates.find(p=>{
    if(hn('xe'+G.year,p.id)>-.4)return false;
    Object.assign(p,{age:38,faC:true,ext:true,yrs:1,cyrs:1,sal:4990,agId:id});
    delete p.extNext; delete p.extY; delete p.extNg; delete p.extCounter; delete p.joinY; delete p.wantOut;
    agRels(agentOf(p))[G.user]=85;
    if(canExtend(p)&&extVolOk(p)&&extDemandAll(p,2)<=4000)return true;
    p.sal=MIN_SAL;
  });
  if(!p)throw Error('no volunteer');
  UI.title=false; A.go('home'); A.ngtOpen('ext:'+p.id);
  return p.id;
}
async function check(page,url,width,split){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  if(split)await openSiteGame(page,url);
  else{
    await page.goto(url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  }
  const pid=await page.evaluate(setup);
  const market=await page.evaluate(()=>{
    const p=domestic(G.user).filter(q=>canExtend(q)&&q.age<=30&&faSvc(q)-(q.svc||0)>=4)
      .sort((a,b)=>ovr(b)-ovr(a)).find(q=>{
        const r=extParts(q,4);
        return r.faP>r.expFA*1.2&&money(r.faP)!==money(r.expFA);
      });
    if(!p)throw Error('no pre-FA example');
    A.ngtClose(); A.ngtOpen('ext:'+p.id); A.ngtSet('years:=4');
    const x=extParts(p,4),basis=document.querySelector('#sheet .ng-why').innerText.replace(/\s+/g,' ');
    const report=document.querySelector('#sheet .ng-rep').innerText.replace(/\s+/g,' ');
    A.ngtClose();
    return {basis,report,fa:money(x.faP),blended:money(x.expFA)};
  });
  console.log(width,market.fa,market.blended,market.basis.replace(/\s+/g,' ').slice(0,107));
  assert.ok(market.basis.includes('예상 FA 시장가 연 '+market.fa),'expected the FA price before service-time adjustment');
  for(const block of [market.basis,market.report])assert.ok(block.includes('계약 기준액 연 '+market.blended),'separate basis for reserve years');
  await page.evaluate(id=>A.ngtOpen('ext:'+id),pid);
  const box=page.locator('#sheet [data-money="ngt:annual"]');
  const read=()=>box.inputValue().then(s=>Math.round(Number(s)*100));
  const pick=async sel=>{
    const button=page.locator('#sheet '+sel+':visible').first();
    if(width<1100)await button.tap(); else await button.click();
  };
  const year=n=>pick('[data-a="ngtSet"][data-v="years:='+n+'"]');
  const initial=await read();
  const minimum=()=>page.evaluate(id=>{
    const p=G.players[id],y=UI.ngt.T.years;
    return document.querySelector('#sheet .ng-why').innerText.includes('연봉 하한 '+money(extHeldFloor(p,y)));
  },pid);
  assert.ok(await minimum(),'two-year protected minimum missing');
  await year(1);
  const one=await read();
  assert.ok(await minimum(),'one-year protected minimum missing');
  await year(2);
  const two=await read();
  await pick('[data-a="ngtDemand"]');
  const demand=await read();
  const ctr=await page.evaluate(id=>{
    const p=G.players[id];
    const terms={...UI.ngt.T,years:3,annual:4713,opt:40};
    p.extCounter={years:3,annual:4730,terms,until:G.day+3,y:G.year};
    const saved=JSON.stringify(p.extCounter);
    A.ngtClose(); A.ngtOpen('ext:'+id);
    if(JSON.stringify(p.extCounter)!==saved)throw Error('changed counter');
    return termsSame(UI.ngt.T,terms);
  },pid);
  const quote=await read();
  const expired=await page.evaluate(id=>{
    const p=G.players[id]; p.extCounter.until=G.day-1;
    A.ngtClose(); A.ngtOpen('ext:'+id);
    return !ngtCtr(UI.ngt)&&UI.ngt.T.years===2&&UI.ngt.T.opt===0;
  },pid);
  await box.fill('42.13'); await box.blur();
  await year(3);
  const edited=await read();
  const state=await page.evaluate(id=>({
    held:G.players[id].sal===4990&&!G.players[id].extNg,
    width:document.documentElement.scrollWidth<=innerWidth+1
  }),pid);
  console.log(width,JSON.stringify({initial,one,two,demand,ctr,quote,expired,edited,...state,errors}));
  assert.ok(initial>=3992&&two>=3992&&one>=4990,'opening offer violates the guaranteed salary');
  assert.ok(demand>=3992,'fill-to-demand violates the guaranteed salary');
  assert.ok(ctr&&quote===4713&&expired,'reopening a counter must preserve the exact amount only while valid');
  assert.equal(edited,4213,'changing duration overwrote an edited amount');
  assert.deepEqual(state,{held:true,width:true});
  // The last round is spent. Resubmit this counter through the ordinary form.
  await page.evaluate(id=>{
    const p=G.players[id];
    const terms={...UI.ngt.T,years:3,annual:4713,opt:40};
    const D=termsDemand(p,'ext',{annual:extDemandAll(p,3),years:3});
    const value=Math.ceil(termsVal(terms,D));
    if(value<=terms.annual)throw Error('expected a positive incentive value');
    p.extNg={rounds:ctRoundsMax(agentOf(p)),tid:p.team,d0:G.day};
    p.extCounter={years:3,annual:value,terms,until:G.day+3,y:G.year};
    A.ngtClose(); A.ngtOpen('ext:'+id);
  },pid);
  assert.equal(await read(),4713);
  await pick('[data-a="ngtSubmit"]');
  const signed=await page.evaluate(id=>{
    const p=G.players[id];
    return {salary:p.sal,years:p.yrs,incentive:p.opt?.a,done:extDoneNow(p),closed:!UI.ngt&&!p.extCounter&&!p.extNg};
  },pid);
  assert.deepEqual(signed,{salary:4713,years:3,incentive:40,done:true,closed:true});
  assert.deepEqual(errors,[]);
  console.log(width,'마지막 라운드 역제안 재제출과 보장 연봉·인센티브 분리 통과');
}
(async()=>{
  const split=process.env.EXT_SITE,server=split?await startSiteServer(split):await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [390,768,1366]){
      const page=await browser.newPage({viewport:{width,height:width===390?844:width===768?1024:768},hasTouch:width<1100,isMobile:width<1100});
      page.setDefaultTimeout(10000);
      try{await check(page,server.url,width,split);}finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
