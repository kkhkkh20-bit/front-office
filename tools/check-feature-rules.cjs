const fs=require('node:fs'),assert=require('node:assert/strict');
new Function('assert',fs.readFileSync(require('node:path').resolve(__dirname,'../dist/engine.js'),'utf8')+`
DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);const base=JSON.stringify(G);const reset=()=>G=JSON.parse(base);
// Twelve monthly credits and the annual expense must be one salary, including old saves without a ledger.
reset();G.myC={tid:G.user,sal:240,y0:G.year,y1:G.year+2,earn:0,stints:[],seas:[]};delete G.personal;for(let m=1;m<=12;m++){G.day=dnum(G.year,m,1);personalMonthlyPay();personalMonthlyPay();}assert.equal(personalState().cash,240);assert.equal(myCPay(),240);assert.equal(personalState().cash,240);assert.equal(G.myC.earn,240);
reset();G.myC={tid:G.user,sal:240,y0:G.year,y1:G.year+2,earn:0,stints:[],seas:[]};delete G.personal;myCPay();assert.equal(personalState().cash,240,'first settlement cannot initialize from earned salary and pay it twice');
G.last={y:G.year};G.day=dnum(G.year,12,1);personalMonthlyPay();assert.equal(personalState().cash,260,'결산 후 다음 회계연도 월급은 새로 지급');personalMonthlyPay();assert.equal(personalState().cash,260,'같은 월 중복 지급 방지');
// old→new: a player meal costs one unit from the GM's wallet. Other
// contacts and club-funded events have their own prices.
const p=domestic(G.user)[0],cash=team(G.user).cash,wallet=personalState();
assert.equal(PERSONAL_ACT.meal.cost,1);
const beforeMeal=wallet.cash,spent=wallet.spent;
personalActivity('meal',p.id);
assert.equal(wallet.cash,beforeMeal-1);assert.equal(wallet.spent,spent+1);
assert.equal(team(G.user).cash,cash);assert.ok(friendshipScore(p)>30);
const paidOnce=()=>{assert.equal(personalState().cash,259);assert.equal(personalState().spent,spent+1);assert.equal(team(G.user).cash,cash);};
personalActivity('meal',p.id);paidOnce();
p.injOut=0;personalActivity('rehab',p.id);paidOnce();
personalState().study=5;personalActivity('study');paidOnce();
assert.ok(personalAdvice(p,'contract').length>=4);
assert.equal(personalAdvice(Object.values(G.players).find(q=>q.team!==G.user),'contract').length,0);
console.log('개인 지갑: 월급/결산 중복 없음·기존 저장·구단 돈 분리·활동 제한·관계 저장 통과');
reset();const q=domestic(G.user).find(p=>p.isP&&!p.foreign);q.age=22;q.pot=78;q.r.stf=45;q.r.ctl=45;const before=JSON.stringify(q),forecast=ovsForecast(q,OVS.us,60);assert.ok(Math.abs(Object.values(forecast).reduce((a,b)=>a+b,0)-1)<1e-9);assert.equal(JSON.stringify(q),before,'forecast is read only');{const result=ovsRoll(q,OVS.us,60);const h=q.ovsH.at(-1);assert.ok(h.before&&h.after&&h.text);assert.ok(Object.keys(h.before).every(k=>Number.isFinite(h.after[k])));assert.ok(result.txt.includes('→'));}
console.log('해외연수: 실제 확률 합계·조회 무변경·귀국 전후 능력과 결과 저장 통과');
reset();facInit();team(G.user).cash=200000;G.fac.it.indoor=3;for(const k of FACK)if(k!=='indoor')G.fac.it[k]=1;assert.match(buildFacItem('indoor'),/기반 시설이 먼저/,'4단계는 다른 시설 세 곳 2단계가 먼저(선행 조건 11-13)');for(const k of FACK.filter(k=>k!=='indoor').slice(0,FAC_PRE.base))G.fac.it[k]=2;const paid=team(G.user).cash;assert.equal(buildFacItem('indoor'),'');const b=G.fac.bld.indoor;assert.equal(b.lv,4);assert.equal(team(G.user).cash,paid-FACI.indoor.c[4]);assert.equal(G.fac.it.indoor,3);G.day=b.done-1;facDaily();assert.equal(G.fac.it.indoor,3);G.day++;facDaily();assert.equal(G.fac.it.indoor,4);assert.ok(facImpact(6)>facImpact(3)&&facImpact(6)-facImpact(5)<1);
// old→new: the six training facilities retain six levels. The four extra
// upgrades have separate three-level price and construction schedules.
assert.deepEqual(Object.keys(FACI).sort(),[...FACKA].sort());
assert.equal(FAC_MAX,6);assert.equal(FACK.length,6);
assert.deepEqual([...FACX].sort(),['ana','hq','locker','pen']);
for(const k of FACKA){
  const F=FACI[k],max=facMax(k);
  assert.equal(max,FACX.includes(k)?3:6,k);
  for(let i=1;i<=max;i++){
    assert.ok(Number.isFinite(F.c[i])&&Number.isFinite(F.up[i])&&F.days[i]>0,k+' '+i);
    assert.ok(F.lv[i],k+' label '+i);
  }
}
G.fac.it.indoor=FAC_MAX;assert.notEqual(buildFacItem('indoor'),'');
const t=G.teams.find(t=>t.id!==G.user),S=aiFacInit(t);t.cash=200000;for(const k of FACK)S.it[k]=3;
// Finish the support upgrades first so the AI's next investment tests
// the fourth training level, independent of its weighting of support items.
for(const k of FACX)S.it[k]=facMax(k);
S.bld={};let built=null;for(let y=G.year;y<G.year+12&&!built;y++){const old=G.year;G.year=y;built=aiFacPlan(t,S,false);G.year=old;}assert.ok(built&&S.bld[built].lv===4,'AI can invest past the former cap');
console.log('훈련시설: 6단계·기존 3단계 유지·착공/완공·비용·AI 동일 상위 투자 통과');
reset();G.day=dnum(G.year,11,15);team(G.user).cash=200000;const st=stadOf(G.user);st.lv.seat=5;st.build=[];assert.equal(stadStart('seat'),'');assert.equal(st.build[0].lv,6);assert.equal(st.lv.seat,5);G.day=st.build[0].done;stadDaily();assert.equal(st.lv.seat,6);assert.ok(Number.isFinite(stadProj(G.user).ticket));for(let i=1;i<=STAD_MAX;i++)assert.ok(Number.isFinite(STAD_COST[i])&&Number.isFinite(STAD_UP[i])&&Number.isFinite(STAD_DAYS[i]));assert.ok(stadPower(8)-stadPower(7)<1);
console.log('구장: 8단계·기존 투자 보존·공사·유지비·수입 계산 통과');
const saved=JSON.parse(JSON.stringify(G));G=saved;facInit();assert.equal(stadOf(G.user).lv.seat,6);console.log('새 데이터 저장/복원 통과');
`)(assert);
