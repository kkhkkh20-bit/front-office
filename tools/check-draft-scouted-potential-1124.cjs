/* 실제 지명 함수가 공통 관측 보고서·현재 준비도·역할을 쓰고 숨은 미래를 읽지 않는지 검증한다.
   clubPotEstimate/clubPotObserve 공통 스카우트 변경과 함께 실행한다. */
const path=require('node:path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
const engine=require('./build.cjs').build({root,write:false}).engine;let seed=2947;
const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
const report=new Function('assert','random','setSeed',engine.replace('createRandom(Math.random)','createRandom(random)').replace('const FO_RNG0=Math.random;','const FO_RNG0=random;')+`
DEMO.on=false;newGame(6);G.cfg={scale:'2080'};const buyer=G.teams.find(t=>t.id!==G.user);buyer.mode='rebuild';buyer.plan={k:'build'};let count=0;
const check=(name,fn)=>{fn();count++;console.log('PASS '+name);};
const template=JSON.parse(JSON.stringify(G.players[G.draftClass[0]]));
const make=(id,{pot=64,now=40,isP=false,role,body=50,age=18}={})=>{const p=JSON.parse(JSON.stringify(template));Object.assign(p,{id,pot,age,isP,pos:isP?'P':'1B',prospect:true,team:null,hidT:0,hidR:null,amZ:0,realK:.4,potB:30,dt:'norm',hist:[],injOut:0,mil:{done:true}});p.r=isP?{stf:now,ctl:now,sta:body}:{con:now,pow:now,eye:now,spd:now,def:now,vit:body};if(role)p.role=role;else delete p.role;delete p.potReports;delete p.potBase;G.players[id]=p;return p;};
const score=p=>aiDraftScore(buyer.id,p,{}),value=p=>aiDraftEst(buyer.id,p).v,observe=p=>clubPotObserve(buyer.id,p,{draft:true});
check('같은 현재 기량이면 높은 재능으로 관측한 신인을 실제 지명 함수가 선택',()=>{const a=make(900001,{pot:45}),b=make(900002,{pot:72});observe(a);observe(b);assert.ok(value(b)>value(a)+10);assert.equal(aiDraftChoose(buyer.id,[a.id,b.id],1,0),b.id);});
check('공통 보고서를 한 번 소비하며 기존 잡음·툴 취향을 소비자에서 다시 더하지 않음',()=>{const p=make(900003,{pot:75}),est=clubPotEstimate,lean=clubLean;let n=0;try{clubPotEstimate=()=>{n++;return {value:60,sd:1.5};};clubLean=()=>{throw Error('소비자 중복 취향');};const r=aiDraftEst(buyer.id,p);assert.equal(r.v,60);assert.equal(r.sd,1.5);assert.equal(n,1);}finally{clubPotEstimate=est;clubLean=lean;}});
check('타자의 체력만 높여도 별도 야구 기량·지명 점수가 부풀지 않음',()=>{const p=make(900004,{pot:66,body:25});observe(p);const before=score(p),v=value(p);p.r.vit=80;assert.equal(score(p),before);assert.equal(value(p),v);});
let rp,sp;
check('불펜의 체력을 선발 기량으로 잘못 더하지 않음',()=>{const p=make(900005,{pot:68,now:45,isP:true,role:'RP',body:25});observe(p);const lo={core:draftCoreNow(p),score:score(p)};p.r.sta=80;const hi={core:draftCoreNow(p),score:score(p)};assert.equal(isSPr(p),false);assert.equal(hi.core,lo.core);assert.ok(hi.score<=lo.score+.0001);rp={lo,hi};});
check('진짜 선발의 체력은 준비도와 지명 가치에 계속 기여',()=>{const p=make(900006,{pot:68,now:50,isP:true,role:'SP',body:35});observe(p);const lo={core:draftCoreNow(p),score:score(p)};p.r.sta=75;const hi={core:draftCoreNow(p),score:score(p)};assert.ok(isSPr(p));assert.ok(hi.core>lo.core&&hi.score>lo.score);sp={lo,hi};});
check('우승 경쟁 구단은 작은 잠재력 차이보다 실제 준비도를 고려',()=>{const old=buyer.plan;buyer.plan={k:'win'};buyer.mode='contend';const raw=make(900007,{pot:60,now:25}),ready=make(900008,{pot:56,now:52,age:22});observe(raw);observe(ready);assert.equal(aiDraftChoose(buyer.id,[raw.id,ready.id],1,0),ready.id);buyer.plan=old;buyer.mode='rebuild';});
check('숨은 실현율·성장 유형·미래 개화 일정은 AI 평가에 들어가지 않음',()=>{const p=make(900009,{pot:67});observe(p);const before=score(p);p.realK=1;p.potB=60;p.dt='stall';p.bloomY=G.year+1;assert.equal(score(p),before);p.realK=.2;p.dt='late';p.bloomY=G.year+10;assert.equal(score(p),before);});
let bloom;
check('개화의 실제 잠재력은 즉시 유출하지 않고 다음 실제 관찰 뒤 재평가',()=>{const p=make(900010,{pot:52,now:35,age:22});observe(p);const before=value(p);p.bloomY=G.year;setSeed(73519);develop(p);assert.ok(p.pot>52);const hidden=value(p);assert.equal(hidden,before);const d=G.day;G.day++;obsAdd(p,buyer.id,1);assert.ok(observe(p));const after=value(p);assert.ok(after>before+2);bloom={before,hidden,after,pot:p.pot};G.day=d;});
check('평가 반복·저장 복원은 보고서나 성장·경기 난수를 다시 뽑지 않음',()=>{const p=G.players[900009],saved=JSON.stringify(p),v=value(p);setSeed(39017);const expected=R();setSeed(39017);for(let i=0;i<20;i++){value(p);score(p);}assert.equal(R(),expected);assert.equal(JSON.stringify(p),saved);G.players[p.id]=JSON.parse(saved);assert.equal(value(G.players[p.id]),v);});
check('시작 세계 생성 중에는 기존 식을 유지하고 새 보고서에 의존하지 않음',()=>{const p=G.players[900009],est=clubPotEstimate,core=draftCoreNow;WORLD_BUILD++;try{const before=score(p);clubPotEstimate=()=>{throw Error('시작 세계 새 평가');};draftCoreNow=()=>{throw Error('시작 세계 역할 변경');};assert.equal(score(p),before);}finally{WORLD_BUILD--;clubPotEstimate=est;draftCoreNow=core;}});
const native=G.draftClass.filter(id=>G.players[id]?.prospect&&G.players[id].team==null),pool=native.slice(),rounds=[],errors=[];
for(const id of native){const p=G.players[id];observe(p);errors.push(clubPotEstimate(buyer.id,p,{draft:true}).value-p.pot);}
check('좋은 AI 판단에도 과대·과소 평가가 모두 남음',()=>{assert.ok(errors.filter(x=>x>0).length>10&&errors.filter(x=>x<0).length>10);assert.ok(avg(errors.map(Math.abs))>.2);});
for(let rd=1;rd<=3;rd++){const picks=[];for(const t of G.teams){if(!pool.length)break;const id=aiDraftChoose(t.id,pool,rd,0),p=G.players[id];assert.ok(p&&pool.includes(id));pool.splice(pool.indexOf(id),1);p.gmSeen=G.year;const r=scoutReport(p);picks.push({id,pot:p.pot,core:draftCoreNow(p),stars:potTierP(r,p)?.st||0,pot100:FrontOfficeCore.dv(p.pot),pot2080:dv(p.pot)});}rounds.push({round:rd,n:picks.length,meanActualPot:avg(picks.map(p=>p.pot)),meanCore:avg(picks.map(p=>p.core)),fourStars:picks.filter(p=>p.stars>=4).length,potential70on100:picks.filter(p=>p.pot100>=70).length,potential70on2080:picks.filter(p=>p.pot2080>=70).length});}
check('자연 후보군 3라운드 지명: 상위 라운드의 실제 재능이 높고 중복 지명 없음',()=>{assert.equal(rounds.length,3);assert.ok(rounds[0].meanActualPot>rounds[2].meanActualPot);assert.equal(new Set(native.filter(id=>!pool.includes(id))).size,rounds.reduce((n,r)=>n+r.n,0));});
return {count,rp,sp,bloom,error:{n:errors.length,mae:avg(errors.map(Math.abs)),under:errors.filter(x=>x<0).length,over:errors.filter(x=>x>0).length},rounds};
`)(assert,random,s=>{seed=s;});
console.log(JSON.stringify(report,null,2));
