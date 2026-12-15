const path=require('node:path'),assert=require('node:assert/strict');
const {build}=require('./build.cjs');
let seed=11010; const random=Math.random;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
try{new Function('assert',build({root:path.resolve(__dirname,'..'),write:false}).engine+String.raw`
DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);for(const t of G.teams)depth(t.id);
const base=JSON.stringify(G),reset=()=>{G=JSON.parse(base);worldReset();},check=(name,run)=>{reset();run();console.log('PASS '+name);};
const acceptOk=id=>{const e0=evalTrade;evalTrade=(...a)=>Object.assign(e0(...a),{ok:true});try{return answerOffer(id,true);}finally{evalTrade=e0;}}; /* 받은 제안의 값 재판정(공략 방지, check-logic에서 따로 검사)이 준비용 제안을 막지 않게: 여기선 약속·등급·지명권 판정만 본다 */
const reporter=()=>{const r=pressInit()[0];r.rel=100;return r;},target=()=>Object.values(G.players).find(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&!p.ys),ourBat=()=>playersOf(G.user).find(p=>!p.isP&&!p.ys);
check('#39 winter FA deadline',()=>{G.day=KD(11,20);const r=reporter(),p=target();G.fa={pool:[p.id],closed:false};pressPlay(r.id,'sign',p.id);assert.equal(G.pledges[0].until,dnum(G.year+1,1,24));});
check('#40 investment next opening',()=>{G.day=KD(11,20);pressPlay(reporter().id,'invest');assert.equal(G.pledges[0].until,onOrAfter(G.year+1,3,25,6));});
check('#41 late investment article',()=>{G.day=KD(9,12);G.pledges=[{k:'invest',tid:G.user,day:KD(4,15),until:G.day,base:capPay(G.user)/1.1}];ppDaily();assert.equal(G.pledges[0].ok,true);assert.match(G.news[0].b,/투자 약속을 이행/);assert.doesNotMatch(G.news[0].b,/개막을 맞/);});
check('#42 acquired then released retains promise credit',()=>{G.day=KD(6,1);const p=target();pressPlay(reporter().id,'sign',p.id);const pledge=G.pledges[0];const off={id:'audit-trade',from:p.team,give:[p.id],get:[],exp:G.day+3};G.offers=[off];const result=acceptOk(off.id);assert.equal(result.ok,true,result.msg);toFree(p,'감사 재현용 당일 방출');ppDaily();assert.equal(pledge.ok,true);assert.notEqual(p.team,G.user);});
check('#43 retired target waits until deadline and keeps name',()=>{G.day=KD(6,1);const p=target(),name=p.name;pressPlay(reporter().id,'sign',p.id);const pledge=G.pledges[0];retireOut(p,'감사 재현 은퇴');ppDaily();assert.equal(pledge.done,false);G.day=pledge.until+1;ppDaily();assert.equal(pledge.ok,false);assert.match(G.news[0].t,new RegExp(name));});
check('#44 postseason game application counts hype sample',()=>{G.day=G.cal.end+1;G.entryY=G.year;G.ps={done:false};const p=ourBat();p.hype={v:10,d:G.day,until:G.day+120,base:hypeSnap(p)};const tid=target().team;for(const t of [G.user,tid])setEntry(t);p.e1=true;const game=simGame(G.day,G.user,tid,{noTie:true});const side=game.S.h;side.box.set(p.id,{pa:53,ab:50,h:25,d:5,tr:0,hr:3,bb:3,hbp:0,sf:0,so:0,r:0,rbi:0,sb:0,cs:0,pc:0});applyGame(G.day,G.user,tid,game,true);assert.equal(hypeDiff(p,p.hype).pa,53);assert.equal(hypeForm(p,p.hype),'good');});
check('#45 cash receiving offer matches grade',()=>{for(const q of Object.values(G.players)){q.sal=MIN_SAL;delete q.capB;}const U=team(G.user),p=target();let off=null;for(const q of playersOf(G.user).filter(p=>!p.foreign))for(const z of playersOf(p.team).filter(p=>!p.foreign)){const raw=stackIn([tval(U,z,'in')])-tval(U,q,'out');if(raw<-1&&raw>=-4){off={id:'cash',from:p.team,give:[z.id],get:[q.id],cash:-3000,raw};break;}if(off)break;}assert.ok(off);assert.equal(tradeGrade(off.from,off.get,off.give,off.cash),'A');G.auto={tro:'good'};G.offers=[off];assert.equal(autoTradeOffer(off),false);assert.equal(G.offers.length,1);assert.ok(Math.abs(troDiff(off)-(off.raw+cashVal(U,3000)))<1e-9&&troDiff(off)>0,'부단장 평가: 받는 현금은 트레이드 값과 같은 체감 가치(cashVal, 11-17 통일)로 더해 이득으로 봐야 함 '+troDiff(off));delete off.raw;off.exp=G.day+3;const other=team(off.from);other.cash=5000;const received=G.spend.tradeIn||0,grade=tradeGrade(off.from,off.get,off.give,off.cash);const result=acceptOk(off.id);assert.equal(result.ok,true,result.msg);assert.equal(result.grade,grade);assert.equal(other.cash,2000);assert.equal(G.spend.tradeIn,received+3000);assert.equal(answerOffer(off.id,true).ok,false);assert.equal(G.spend.tradeIn,received+3000);});
check('#46 changing good filter handles existing bad offer',()=>{const p=playersOf(G.user).filter(p=>!p.foreign).sort((a,b)=>tval(team(G.user),b,'out')-tval(team(G.user),a,'out'))[0];const off={id:'bad',from:target().team,give:[],get:[p.id]};G.offers=[off];assert.ok(troDiff(off)<-1);autoSet('tro','good');assert.equal(G.offers.length,0);});
check('#47 injury prevents stale role request',()=>{G.day=KD(6,1);G.entryY=G.year;const p=ourBat();p.ctT=G.user;p.roleProm={t:'B',l:'주전 보장',until:G.year};p.injOut=45;const m=G.mgr[G.user],rel=m.rel,mor=p.mor;assert.match(mgrUseAsk(p.id,'role').sys,/부상/);assert.equal(p.roleProm.ok,undefined);assert.equal(m.rel,rel);assert.equal(p.mor,mor);assert.ok(!useCands().includes(p));});
check('#48 reregistration lock prevents role and alternative promises',()=>{G.day=KD(6,1);G.entryY=G.year;const p=ourBat();p.ctT=G.user;p.roleProm={t:'B',l:'주전 보장',until:G.year};p.e1=false;p.downDay=G.day;for(const choice of ['role','alt'])assert.match(mgrUseAsk(p.id,choice).sys,/10일/);assert.equal(p.roleProm.ok,undefined);assert.equal(p.promise,undefined);assert.ok(!useCands().includes(p));});
check('#49 respect relationship reward once per manager season',()=>{const m=G.mgr[G.user];m.rel=55;playersOf(G.user).filter(p=>!useUnavailable(p)).slice(0,4).forEach(p=>mgrUseAsk(p.id,'respect'));assert.equal(m.rel,56);});
// The pre-budget branch is used while creating the world. Restore the budget guard even if a check fails.
function beforeBudget(run){
  const busy=_b3Busy;
  try{_b3Busy=1;assert.equal(b3Of(G.user),null);run();}finally{_b3Busy=busy;}
}
check('#50 annual operations budget charges the meeting once',()=>{
  const t=team(G.user);t.indie=true;t.cash=50000;
  const r=b3Of(G.user);
  const e=evNew('truck','감사 재현','시위',[{l:'사과'},{l:'간담회'},{l:'무대응'}],{data:{F:{fan:[3,5,-4],own:[0,0,-1],cost:400}},def:2});
  const spend=JSON.stringify(G.spend),cash=t.cash,ops=G.spend.opsP||0,used=r.uO,etc=G.spend.etc||0;
  r.cutO+=b3OpsFungible(t.id)-399;
  assert.equal(opsFunds(t.id),399);
  assert.match(evPick(e.id,1),/운영비가 부족/);
  assert.equal(e.done,false);assert.equal(t.cash,cash);assert.equal(JSON.stringify(G.spend),spend);
  r.cutO--;
  assert.equal(opsFunds(t.id),400);
  assert.match(evPick(e.id,1),/팬 대표/);assert.equal(e.done,true);
  assert.equal(t.cash,cash-400);assert.equal(G.spend.opsP,ops+400);assert.equal(r.uO,used+400);
  assert.match(evPick(e.id,1),/이미 정한/);
  assert.equal(t.cash,cash-400);assert.equal(G.spend.opsP,ops+400);assert.equal(r.uO,used+400);assert.equal(G.spend.etc||0,etc);
});
check('#50 pre-budget cash checks and exactly one cash payment',()=>beforeBudget(()=>{const t=team(G.user);t.indie=true;t.cash=0;const e=evNew('truck','감사 재현','시위',[{l:'사과'},{l:'간담회'},{l:'무대응'}],{data:{F:{fan:[3,5,-4],own:[0,0,-1],cost:400}},def:2});const spend=G.spend.etc||0;assert.match(evPick(e.id,1),/현금이 부족/);assert.equal(e.done,false);assert.equal(G.spend.etc||0,spend);t.cash=400;G.spend.fan=1;assert.match(evPick(e.id,1),/현금이 부족/);G.spend.fan=0;G.spend.etc=spend+1;assert.match(evPick(e.id,1),/현금이 부족/);G.spend.etc=spend;assert.doesNotMatch(evPick(e.id,1),/현금이 부족/);assert.equal(e.done,true);assert.equal(t.cash,0);assert.equal(G.spend.etc||0,spend);}));
check('extra: promise from another club is void',()=>{G.pledges=[{k:'sign',tid:target().team,pid:target().id,until:G.day+2}];const fan=G.pr&&G.pr.fan;ppDaily();assert.equal(G.pledges[0].void,true);if(fan!=null)assert.equal(G.pr.fan,fan);});
check('extra: future entrant and national duty cannot receive role promises',()=>{const p=ourBat();p.joinY=G.year+1;assert.match(mgrUseAsk(p.id,'alt').sys,/다음 시즌/);delete p.joinY;p.mil={from:G.day,until:G.day+100};assert.match(mgrUseAsk(p.id,'alt').sys,/군 복무/);});
check('extra: truck does not reserve trade payment twice before budgeting',()=>beforeBudget(()=>{const t=team(G.user);t.indie=true;t.cash=800;G.spend.etc=400;G.spend.trC=400;G.spend.fan=0;const e={data:{F:{cost:400,fan:[3,5,-4]}}};assert.equal(truckCostWhy(e,1),'');assert.doesNotMatch(EVH.truck.pick(e,1),/현금이 부족/);assert.equal(t.cash,400);assert.match(truckCostWhy(e,1),/현금이 부족/);}));
check('extra: received offer transfers pick ownership once',()=>{for(const p of Object.values(G.players)){p.sal=MIN_SAL;delete p.capB;delete p.ntc;}G.draft=null;const received=target(),sent=ourBat(),tid=received.team,y=pkYear(),give='2:'+G.user,get='2:'+tid;const off={id:'audit-picks',from:tid,give:[received.id],get:[sent.id],exp:G.day+3,pk:{y,give:[give],get:[get]}};assert.equal(pkOwner(y,2,G.user),G.user);assert.equal(pkOwner(y,2,tid),tid);G.offers=[off];const result=acceptOk(off.id);assert.equal(result.ok,true,result.msg);assert.equal(pkOwner(y,2,G.user),tid);assert.equal(pkOwner(y,2,tid),G.user);assert.equal(received.team,G.user);assert.equal(sent.team,tid);const ownership=JSON.stringify(G.pkOwn),trades=G.trades.length;assert.equal(answerOffer(off.id,true).ok,false);assert.equal(JSON.stringify(G.pkOwn),ownership);assert.equal(G.trades.length,trades);});
check('extra: both clubs need transfer funds before accepting an offer',()=>{
  const received=target(),sent=ourBat(),me=G.user,tid=received.team;
  for(const p of [received,sent]){p.sal=MIN_SAL;delete p.capB;delete p.ntc;}
  for(const id of [me,tid]){
    const t=team(id);t.cash=0;t.indie=true;
    const r=b3Of(id);
    r.uS+=signFunds(id);
    assert.equal(signFunds(id),0);
  }
  for(const cash of [-3000,3000]){
    const off={id:'audit-unfunded-'+cash,from:tid,give:[received.id],get:[sent.id],cash,exp:G.day+3};
    G.offers=[off];
    const ledger=JSON.stringify(G.spend),trades=G.trades.length,trust=team(me).trust;
    const result=answerOffer(off.id,true);
    assert.equal(result.ok,false);
    if(cash<0)assert.equal(result.msg,tshort(tid)+'의 이적자금이 부족합니다.');
    else assert.match(result.msg,/^우리 구단 이적자금 .* 부족/);
    assert.equal(received.team,tid);assert.equal(sent.team,me);
    assert.equal(team(me).cash,0);assert.equal(team(tid).cash,0);
    assert.equal(JSON.stringify(G.spend),ledger);assert.equal(G.trades.length,trades);assert.equal(team(me).trust,trust);
    assert.equal(signFunds(me),0);assert.equal(signFunds(tid),0);
  }
});
check('extra: pre-budget unfunded received cash offers leave players and money unchanged',()=>beforeBudget(()=>{const received=target(),sent=ourBat(),tid=received.team;team(G.user).indie=true;team(G.user).cash=0;team(tid).cash=0;for(const cash of [-3000,3000]){const off={id:'audit-unfunded-'+cash,from:tid,give:[received.id],get:[sent.id],cash,exp:G.day+3};G.offers=[off];const ledger=JSON.stringify(G.spend),trades=G.trades.length,trust=team(G.user).trust;const result=answerOffer(off.id,true);assert.equal(result.ok,false);assert.match(result.msg,/현금 여유가 부족/);assert.equal(received.team,tid);assert.equal(sent.team,G.user);assert.equal(team(G.user).cash,0);assert.equal(team(tid).cash,0);assert.equal(JSON.stringify(G.spend),ledger);assert.equal(G.trades.length,trades);assert.equal(team(G.user).trust,trust);}}));
console.log('19 focused audit checks passed');
`)(assert);}finally{Math.random=random;}
