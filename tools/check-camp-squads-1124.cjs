/* Real camp scenarios. --world additionally compares a normal world to the pre-change engine. */
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {build}=require('./build.cjs');
const engine=build({write:false}).engine,digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
new Function('assert','digest',engine+String.raw`
DEMO.on=false;withRng(112407,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
G.day=G.cal.camp-2;G.camp=null;G.campA=null;G.scp=null;const saved=JSON.stringify(G);
const reset=()=>{G=JSON.parse(saved);worldReset();};
const noRng=fn=>{const old=FO_RNG;FO_RNG=()=>{throw Error('New camp operation consumed shared RNG');};try{return fn();}finally{FO_RNG=old;}};
const test=(name,fn)=>{reset();fn();console.log('PASS '+name);};
const setup=()=>{for(const t of G.teams){const P=sprcPlan(t.id);P.s1='tw';P.s2='home';P.int='norm';P.pgN=4;}G.day=G.cal.camp;withRng(112408,()=>{campStart({squads:true});sprcCampStart();});};
const day=d=>{G.day=d;campAttendanceDay(d);noRng(()=>sprcCampDay(d));};

test('read model is pure and RNG-free; recommendation caps42 without changing regular entry or revealing hidden potential',()=>{
  const s=JSON.stringify(G),v=noRng(()=>sprcSquadView());assert.equal(JSON.stringify(G),s);assert.equal(v.first.length,42);assert.ok(v.futures.length>0);assert.equal(v.first.length+v.futures.length,v.rows.length);const recommended=v.recommended.slice();for(const p of Object.values(G.players))p.pot=80;assert.deepEqual(noRng(()=>sprcSquadView().recommended),recommended);
  for(const key of ['site','int','focus'])for(const value of ['unknown','constructor','__proto__']){const before=JSON.stringify(G);assert.ok(noRng(()=>sprcFuturesSet(key,value)));assert.equal(JSON.stringify(G),before);}const entry=sprcSquadPlayers(G.user).map(p=>[p.id,p.e1]),q=sprcSquadPlan(G.user,true),pid=v.first[0].id;assert.equal(noRng(()=>sprcSquadSet(pid,'futures')),'');assert.equal(q.first.length,41);assert.deepEqual(sprcSquadPlayers(G.user).map(p=>[p.id,p.e1]),entry);assert.equal(noRng(()=>sprcSquadSet(v.futures[0].id,'first')),'');assert.match(noRng(()=>sprcSquadSet(pid,'first')),/42/);assert.equal(noRng(()=>sprcSquadAuto()),'');assert.equal(q.first.length,42);
});

test('actual calendar enables separate camps even when every club is small, while the legacy no-argument API stays compatible',()=>{
  const keep=new Set(G.teams.flatMap(t=>sprcSquadPlayers(t.id).slice(0,20).map(p=>p.id)));for(const [id,p] of Object.entries(G.players))if(p.team!=null&&!keep.has(p.id))delete G.players[id];G.scp=null;G.day=G.cal.camp-1;const compact=JSON.stringify(G);G.day=G.cal.camp;withRng(112410,()=>campStart());assert.equal(G.camp.squadV,undefined);G=JSON.parse(compact);worldReset();withRng(112410,()=>processDay());assert.equal(G.day,G.cal.camp);assert.equal(G.camp.squadV,1);const p=sprcSquadView().first[0];assert.equal(noRng(()=>sprcSquadSet(p.id,'futures')),'');assert.equal(sprcSquadView().futures.length,1);withRng(112411,()=>processDay());assert.ok(G.campA.spring.t[G.user][p.id].groups.futures.includes(G.day));
});

test('contracted absent players remain visible with actual ineligibility reasons; future joins and military never train',()=>{
  const ps=sprcSquadPlayers(G.user).slice(0,7);ps[0].injOut=20;ps[1].hold=true;ps[2].mil={from:G.day-1,until:G.day+100,unit:'현역'};ps[3].joinY=G.year+1;ps[4].ntFrom=G.day-1;ps[4].ntAway=G.day+10;ps[5].fLeave=G.day+10;ps[6].boy=G.day+10;
  const v=noRng(()=>sprcSquadView());for(const p of ps){const row=v.rows.find(x=>x.p.id===p.id);assert.ok(row);assert.equal(row.group,'out');assert.ok(row.why);assert.ok(noRng(()=>sprcSquadSet(p.id,'first')));}
  setup();for(const p of ps)assert.ok(!G.campA.spring.t[G.user][p.id]);
});

test('Futures booking shares funds with first-team reservations and applies the same refund, while domestic costs zero',()=>{
  const tid=G.user,t=team(tid);t.indie=true;G.spend={};/* 12-02 old->new (three budgets, 19d): camps are paid from the 운영비 left of the year's budget, not cash; the scenario sets that left */const addO=(id,v)=>{b3Of(id).D+=v;},setO=(id,v)=>addO(id,v-b3Left(id,'o'));/* 12-04: independent clubs now draw from unused signing funds too.
     Spend that pool first to keep this 200-unit operating budget isolated. */
  b3Use(tid,'s',b3Left(tid,'s'));assert.equal(b3Left(tid,'s'),0);
  setO(tid,200);assert.equal(sprcFree(tid),200);const P=sprcPlan(tid);noRng(()=>sprcCharge(tid,P,1,'gu',100));assert.equal(sprcFree(tid),100);const snapshot=JSON.stringify(G.spend);assert.match(noRng(()=>sprcFuturesSet('site','tw')),/자금이 부족/);assert.equal(JSON.stringify(G.spend),snapshot);
  addO(tid,100);assert.equal(noRng(()=>sprcFuturesSet('site','tw')),'');assert.equal(G.spend.etc,220);const after=JSON.stringify(G);assert.equal(noRng(()=>sprcFuturesSet('site','tw')),'');assert.equal(JSON.stringify(G),after);assert.equal(noRng(()=>sprcFuturesSet('site','home')),'');assert.equal(G.spend.etc,136);assert.equal(sprcSquadView().fut.c,0);
  const ai=G.teams.find(x=>x.id!==tid);setO(ai.id,50);assert.match(noRng(()=>sprcFuturesBookFor(ai.id,'tw')),/자금이 부족/);addO(ai.id,100);const cash=ai.cash,o0=opsFunds(ai.id);assert.equal(noRng(()=>sprcFuturesBookFor(ai.id,'tw')),'');assert.equal(ai.cash,cash-120);assert.equal(opsFunds(ai.id),o0-120);
});

test('all clubs use the same42-player limit; first/Futures real games and saved stats are disjoint and idempotent',()=>{
  setup();for(const t of G.teams){const v=noRng(()=>sprcSquadView(t.id));assert.ok(v.first.length<=42);assert.ok(v.futures.length);assert.ok(v.rows.every(x=>!x.why||typeof x.why==='string'));}
  const d=KD(2,9);for(const t of G.teams){const P=G.scp.t[t.id];P.pg=[{d,k:'kr2'}];P.pgR=[];}day(d);const S=G.scp,A=G.campA.spring;assert.ok(lightRows(S.pgS,G.user).length>0);assert.ok(lightRows(S.futS,G.user).length>0);const one=new Set(lightRows(S.pgS,G.user).map(x=>x.p.id)),two=new Set(lightRows(S.futS,G.user).map(x=>x.p.id));assert.ok([...one].every(id=>!two.has(id)));for(const id of one)assert.ok(A.t[G.user][id].groups.first.includes(d));for(const id of two)assert.ok(A.t[G.user][id].groups.futures.includes(d));const s=JSON.stringify(G);noRng(()=>sprcCampDay(d));assert.equal(JSON.stringify(G),s);G=JSON.parse(s);worldReset();noRng(()=>migrateDraft());const loaded=JSON.stringify(G);noRng(()=>migrateDraft());assert.equal(JSON.stringify(G),loaded);noRng(()=>sprcSquadView());assert.equal(JSON.stringify(G),loaded);noRng(()=>sprcCampDay(d));assert.equal(JSON.stringify(G),loaded);
});

test('squad moves after attendance preserve today and a player transfer cannot record double attendance or rewrite team stats',()=>{
  setup();const tid=G.user,d=KD(2,9);G.day=d;campAttendanceDay(d);const v=sprcSquadView(),p=v.first.find(p=>!p.isP),f=v.futures.find(p=>!p.isP),A=G.campA.spring,before=A.t[tid][p.id].groups.first.slice();assert.equal(noRng(()=>sprcSquadSet(p.id,'futures')),'');assert.equal(noRng(()=>sprcSquadSet(f.id,'first')),'');assert.deepEqual(A.t[tid][p.id].groups.first,before);assert.equal(sprcSquadGroup(p,tid,d),'first');assert.equal(sprcSquadGroup(f,tid,d),'futures');day(d+1);assert.ok(A.t[tid][p.id].groups.futures.includes(d+1));assert.ok(A.t[tid][f.id].groups.first.includes(d+1));
  const other=G.teams.find(t=>t.id!==tid).id,history=JSON.stringify(A.t[tid][p.id]),entry=G.scp.t[other].squad.first;p.team=other;entry.push(p.id);campAttendanceDay(d+1);assert.equal(JSON.stringify(A.t[tid][p.id]),history);assert.equal(sprcSquadGroup(p,other,d+1),'out');day(d+2);assert.ok(A.t[other][p.id].groups.first.includes(d+2));for(const T of Object.values(A.t)){const r=T[p.id];if(r)assert.ok(!r.groups||r.groups.first.every(x=>!r.groups.futures.includes(x)));}
});

test('actual attendance across both squads grants growth once, uses farm coaches and retains annual+5 cap',()=>{
  setup();const tid=G.user,p=sprcSquadView().futures.find(p=>!p.isP&&p.age<=26)||sprcSquadView().futures.find(p=>!p.isP),F=G.scp.t[tid].squad.fut;p.age=22;p.pot=80;p.e1=true;growYearBase(p);p.gy.o=ovr(p)-4.9;F.focus='skill';F.int='hard';F.eff=1.28;
  const seen=[];const old=coachDevMult;coachDevMult=q=>{if(q.id===p.id)seen.push(oneShare(q));return old(q);};try{for(let d=G.cal.camp+1;d<G.cal.campEnd;d++){G.day=d;if(d===G.cal.camp+12){const swap=sprcSquadView().first[0];assert.equal(sprcSquadSet(swap.id,'futures'),'');assert.equal(sprcSquadSet(p.id,'first'),'');}if(d===G.cal.camp+22){const to=G.teams.find(t=>t.id!==tid).id;p.team=to;const Q=G.scp.t[to].squad;Q.first=Q.first.slice(0,41).concat(p.id);}campAttendanceDay(d);}G.day=G.cal.campEnd;const o=ovr(p),out=noRng(()=>campGrowAll('spring','balance'));assert.ok(out.rows);assert.ok(seen.includes(0)&&seen.includes(1),'Each earned squad portion uses its own coaches despite entry and transfer');const attended=Object.values(G.campA.spring.t).flatMap(T=>T[p.id]?.days||[]);assert.equal(new Set(attended).size,G.cal.campEnd-G.cal.camp);assert.equal(attended.length,new Set(attended).size);assert.ok(growProj(p)<=p.gy.o+5+1e-9);assert.ok(ovr(p)>=o);const grown=JSON.stringify(G);noRng(()=>campGrowAll('spring','balance'));assert.equal(JSON.stringify(G),grown);}finally{coachDevMult=old;}
});

test('Futures focus affects only earned participant days, opening conditioning and report survives save/load',()=>{
  const absent=sprcSquadPlayers(G.user)[0];absent.injOut=999;setup();const tid=G.user,P=G.scp.t[tid],F=P.squad.fut;F.focus='fitness';G.camp.focus='game';for(let d=G.cal.camp+1;d<G.cal.campEnd;d++)day(d);G.day=G.cal.campEnd;withRng(112409,()=>{campEnd();sprcCampEnd();});const v=sprcSquadView(),first=v.first.find(p=>p.form?.b>0),fut=v.futures.find(p=>p.campFx?.inj<.9);assert.ok(first);assert.ok(fut);assert.equal(fut.form,undefined);assert.ok(first.campFx.inj>=.99);assert.ok(F.done&&Number.isFinite(F.cond));assert.ok(G.mail.some(m=>JSON.stringify(m).includes('sprcGroupOpen')));const absentCondition=absent.sf.m,s=JSON.stringify(G);G=JSON.parse(s);worldReset();noRng(()=>sprcOpenCond());assert.equal(G.players[absent.id].sf.m,absentCondition,'No camp condition or jitter for a zero-attendance rehab player');const again=JSON.stringify(G);noRng(()=>sprcOpenCond());assert.equal(JSON.stringify(G),again);assert.ok(sprcSquadCond(G.players[fut.id])!==null);
});

test('legacy active save stays explicitly unified, without retroactive charges, benefits or attendance groups',()=>{
  G.day=G.cal.camp+7;G.camp={focus:'balance',done:false,snap:campSnap()};const P=sprcPlan(G.user),money0=JSON.stringify([G.spend,G.teams.map(t=>t.cash)]);campAttendanceMigrate();const attendance=JSON.stringify(G.campA);const v=noRng(()=>sprcSquadView());assert.equal(v.legacy,true);assert.equal(v.editable,false);assert.match(noRng(()=>sprcSquadSet(v.first[0].id,'futures')),/기존 저장/);assert.match(noRng(()=>sprcFuturesSet('site','miy')),/기존 저장/);assert.equal(JSON.stringify([G.spend,G.teams.map(t=>t.cash)]),money0);assert.equal(JSON.stringify(G.campA),attendance);assert.equal(P.squad,undefined);assert.equal(G.campA.spring.squadV,undefined);G=JSON.parse(JSON.stringify(G));worldReset();noRng(()=>campAttendanceMigrate());assert.equal(sprcSquadView().legacy,true);
});
`)(assert,digest);
if(process.argv.includes('--world')){
  const baseline=process.env.CAMP_BASELINE||'/dev/shm/front-feedback-1124-evidence/baseline-e477-engine.js';
  const normal=source=>new Function('digest',source+String.raw`;DEMO.on=false;let calls=0;const random=FrontOfficeCore.createSeededRandom(4071124);FO_RNG=()=>{calls++;return random();};buildWorld();claimTeam(6);hireMgr(G.mmarket[0].id,3);const state=JSON.parse(JSON.stringify(G));delete state.amBootMs;return {calls,hash:digest(state)};`)(digest);
  const old=normal(fs.readFileSync(baseline,'utf8')),now=normal(engine);assert.deepEqual(now,old);assert.equal(now.calls,1533544);console.log('PASS normal initial world and main RNG identical '+JSON.stringify(now));
}
