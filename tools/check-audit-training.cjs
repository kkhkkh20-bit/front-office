const assert=require('node:assert/strict'),path=require('node:path');
const {build}=require('./build.cjs');const engine=build({root:path.resolve(__dirname,'..'),write:false}).engine;
// A declared seed makes the audit reproducible; offer pricing below still uses the real engine.
let seed=Number(process.env.TRAINING_AUDIT_SEED||11010)>>>0;const random=Math.random;
Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
try{new Function('assert',engine+`
{
DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);for(const t of G.teams)depth(t.id);const base=JSON.stringify(G),reset=()=>{G=JSON.parse(base);worldReset();},pickPlayer=()=>domestic(G.user).find(p=>!p.isP&&!p.ys&&!milServing(p)&&!(p.joinY>G.year));
reset();trnPolSet('grow');const dest=G.teams.find(t=>t.id!==G.user).id;switchTeam(dest);assert.equal(trnPol(),'bal');assert.deepEqual(G.trnI,{});console.log('#12 이직: 육성 방침 균형 초기화·개인 지시 정리 통과');
reset();const a=pickPlayer();a.age=22;a.r.vit=80;trnPolSet('grow');assert.equal(trnI(a),3);resignGM();assert.ok(G.unemp);const aiI=trnIAi(a);assert.equal(trnI(a),aiI);G.trnPol='rec';assert.equal(trnI(a),aiI,'사임한 단장의 육성 방침이 전 구단 선수에 남음');G.trnPol='grow'; /* 전 구단은 AI가 자기 방침으로 운영한다(AI 동등): 단장 방침과 무관한지만 본다 */assert.equal(trnIRisk(a),1);assert.equal(trnIFat(a),1);assert.match(trnPolSet('grow'),/맡고 있지/);console.log('#13 사임: 전 구단 선수에 단장 정책·부하 효과 없음 통과');
reset();let p=pickPlayer();const other=G.teams.find(t=>t.id!==G.user).id;let swap=domestic(other).find(p=>!p.isP&&!p.ys&&!milServing(p));G.day=G.cal.open+30;for(const q of [p,swap]){termsClear(q);q.faC=false;q.ext=false;q.sal=MIN_SAL;q.yrs=0;delete q.promise;q.age=27;q.injHist=[];q.injOut=0;q.inj=.14;q.injFx=[];delete q.ucl;q.pos=q===p?'LF':'3B';} /* Healthy synthetic trade actors: clearing history alone leaves inherited medical discounts. */for(const k in p.r)p.r[k]=65;p.pot=70;for(const k in swap.r)swap.r[k]=30;swap.pot=35;team(other).rel=100;trnISet(p.id,3);assert.equal(trnI(p),3);const stamp=p.acq.n;
// Buy at the real valuation, including repeat/core/fit margins and the unchanged cash cap.
// Explicit funds are fixture data; eligibility, owner approval and parity remain enabled.
team(G.user).cash=100000;
const fairTrade=(give,get)=>{
 for(const id of [...give,...get]){const x=G.players[id];assert.ok(tradeEligible(x,{tid:give.includes(id)?G.user:other,ntc:give.includes(id)?other:G.user}));assert.equal(medTradeF(x),1);}
 const e=evalTrade(other,give,get,0),gap=Math.max(0,e.need-e.gain+.01),cash=cashFor(team(other),gap,e.cashCap);
 assert.ok(!gap||cash>0,'A player package outside the real cash cap is not a fair fixture');
 assert.ok(cash<=3000&&cash<=spendable(G.user),'The fixture must fund its legal offer');
 const priced=evalTrade(other,give,get,cash);assert.ok(priced.ok,JSON.stringify({gain:priced.gain,need:priced.need,cash,cap:priced.cashCap}));
 assert.ok(tradeCtrOk(other,{give,get,cash}),'Real eligibility/owner/cap approval');
 const valid=tradePreflight(other,give,get,cash);assert.ok(valid.ok,valid.msg);
 console.log('Training trade valuation '+JSON.stringify({give,get,cash,gain:priced.gain,need:priced.need,medical:[...give,...get].map(id=>medTradeF(G.players[id]))}));
 return proposeTrade(other,give,get,cash);
};
// A genuinely refused offer must neither move players nor clear the outgoing instruction.
const eligible=JSON.stringify(G);
for(const k in p.r)p.r[k]=30;p.pot=35;for(const k in swap.r)swap.r[k]=80;swap.pot=80;
assert.ok(!evalTrade(other,[p.id],[swap.id],0).ok,'Underpriced control must really fail valuation');
let refused=proposeTrade(other,[p.id],[swap.id],0);assert.equal(refused.ok,false);assert.equal(p.team,G.user);assert.equal(G.trnI[p.id],3);
// A separate shared-rule eligibility rejection also preserves the training instruction.
G=JSON.parse(eligible);worldReset();G.players[p.id].foreign=true;
refused=proposeTrade(other,[p.id],[swap.id],0);assert.equal(refused.ok,false);assert.equal(G.players[p.id].team,G.user);assert.equal(G.trnI[p.id],3);
G=JSON.parse(eligible);worldReset();p=G.players[p.id];swap=G.players[swap.id];
let trade=fairTrade([p.id],[swap.id]);assert.ok(trade.ok,trade.msg);assert.equal(p.team,other);assert.equal(G.trnI[p.id],undefined,'떠난 선수의 개인 강도 지시가 남음');assert.equal(trnI(p),trnIAi(p),'다른 구단 선수는 그 구단 AI 강도(AI 동등)');G.day+=45;for(const k in swap.r)swap.r[k]=80;swap.pot=80;team(other).rel=100;trade=fairTrade([swap.id],[p.id]);assert.ok(trade.ok,trade.msg);assert.equal(p.team,G.user);assert.ok(p.acq.n>stamp);assert.equal(G.trnI[p.id],undefined);assert.equal(trnI(p),trnIAuto(p).i,'돌아온 선수는 개인 지시 없이 자동 강도');console.log('#14 재영입: 실제 트레이드 왕복·45일 간격·개인 강도 부활 없음 통과');
reset();const q=pickPlayer();q.joinY=G.year+1;assert.match(trnISet(q.id,3),/합류하지/);assert.equal(G.trnI[q.id],undefined);assert.equal(trnIRisk(q,3),1);assert.equal(trnIFat(q,0),1);console.log('#15 합류 전: 강도 건의 거절·부하 효과 없음 통과');
reset();G.day=G.cal.open+30;const r=pickPlayer();r.injOut=20;r.ntFrom=G.day-1;r.ntAway=G.day+20;trnPolSet('rec');trnWeek();assert.equal(r.injOut,20);assert.equal(trnIRisk(r,3),1);assert.equal(trnIFat(r,0),1);assert.match(trnISet(r.id,1),/차출/);console.log('#16 대표팀 차출: 구단 재활 단축·강도·피로 보정 제외 통과');
reset();G.day=G.cal.open+30;const s=pickPlayer();trnISet(s.id,3);s.injOut=20;trnPolSet('rec');assert.equal(trnI(s),0);trnWeek();assert.equal(s.injOut,19);assert.match(trnISet(s.id,3),/재활 중/);console.log('#17 재활: 회복 우선이 이전 고강도보다 우선·주간 단축 통과');
reset();const v=pickPlayer();G.day=G.cal.end+1;G.ps={done:false};trnISet(v.id,3);assert.equal(period(),'post');assert.equal(trnIRisk(v),1);assert.equal(trnIFat(v),1);const before=JSON.stringify(v.r);trnWeek();assert.equal(JSON.stringify(v.r),before);console.log('#18 포스트시즌: 주간 성장 없는 시기 부하 위험도 중립 통과');
reset();const w=pickPlayer();G.day=dnum(G.year,12,15);G.ps={done:true};assert.equal(period(),'off');w.fat=70;trnISet(w.id,3);recoverAll(1);const high=w.fat;w.fat=70;trnISet(w.id,0);recoverAll(1);assert.equal(w.fat,high);console.log('#19 비시즌: 저장 강도에 따라 피로 회복이 달라지지 않음 통과');
reset();G.day=G.cal.open+30;const u=pickPlayer();u.injOut=20;trnISet(u.id,0);trnWeek();assert.equal(u.injOut,19,'단장 개별 회복 건의도 재활 단축');u.injOut=20;u.hold=true;trnWeek();assert.equal(u.injOut,20,'미계약 제외');u.hold=false;u.joinY=G.year+1;trnWeek();assert.equal(u.injOut,20,'합류 전 제외');delete u.joinY;u.prospect=true;trnWeek();assert.equal(u.injOut,20,'유망주 제외');console.log('추가 경계: 개별 회복·미계약·합류 전·유망주 범위 통과');
reset();G.day=G.cal.open+30;const z=pickPlayer();trnISet(z.id,3);assert.ok(trnIRisk(z)>1);assert.ok(trnIFat(z)<1);trnISet(z.id,0);assert.equal(trnIRisk(z),.85);assert.equal(trnIFat(z),1.15);console.log('기존 기능: 정규시즌 고강도·회복 위주의 위험/피로 차등 유지 통과');
}
`)(assert);console.log('훈련 강도 자체 감사 통과');}finally{Math.random=random;}
