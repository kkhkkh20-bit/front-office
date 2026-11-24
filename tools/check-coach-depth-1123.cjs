/* Focused coach-depth regressions. Builds in memory and never rewrites deployment artifacts.
   node tools/check-coach-depth-1123.cjs [--engine-only | --ui-only]
   COACH_DEPTH_SHOTS may name a directory for desktop/mobile review captures. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const crypto=require('node:crypto');
const {build}=require('./build.cjs');
const root=path.resolve(__dirname,'..');

function checkEngine(engine){
  const checksum=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
  new Function('assert','checksum',engine+String.raw`
DEMO.on=false;
withRng(112326,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
G.day=G.cal.open+20;
const base=JSON.stringify(G),checks=[];
const addedRoles=['ap','ic','oc','fh','fr','fn','rd'];
const addedTools=['ifd','ofd','bnt','mech','pitch','rehab','vet','teach'];
const oldTools=['stf','ctl','sta','con','pow','eye','def','spd','cat','yng','com','ana'];
const clone=x=>JSON.parse(JSON.stringify(x));
const reset=()=>{G=JSON.parse(base);worldReset();};
const test=(name,fn)=>{reset();try{fn();}catch(e){e.message=name+': '+e.message;throw e;}checks.push(name);console.log('PASS '+name);};
const noMainRng=fn=>{const prev=FO_RNG;FO_RNG=()=>{throw Error('Main RNG consumed by a coach query/migration');};try{return fn();}finally{FO_RNG=prev;}};
const blank=tid=>{G.coach[tid]=Object.fromEntries(CKEYS.map(k=>[k,null]));G.mgr[tid]=null;};
const coach=(role,tid,id=role)=>{const c={id:'coach-depth-'+id,name:'지도 경계 '+role,age:45,role,sk:55,dv:55,sal:100,yrs:3,cs:G.year,ce:G.year+2,jy:G.year,clan:null,ab:Object.fromEntries(Object.keys(CAB).map(k=>[k,55]))};c.staff={v:1,identity:c.id,mental:{pro:50,pat:50,adapt:50},office:{},pref:role,rels:{}};G.coach[tid][role]=c;return c;};
const player=(tid,o={})=>({...clone(Object.values(G.players).find(p=>!p.isP&&p.team===tid)),team:tid,isP:false,pos:'SS',age:22,e1:true,hist:[],...o});

test('26 roles and 20 finite ability fields form four complete, disjoint groups',()=>{
  assert.equal(CKEYS.length,26);assert.equal(new Set(CKEYS).size,26);
  for(const role of addedRoles){assert.ok(CKEYS.includes(role),role);assert.ok(CDOM[role]?.length,role+' domains');}
  assert.equal(Object.keys(CAB).length,20);for(const k of addedTools)assert.ok(CAB[k],k);
  assert.equal(CAB_GROUPS.length,4);const keys=CAB_GROUPS.flatMap(g=>g[1]);
  assert.equal(keys.length,20);assert.equal(new Set(keys).size,20);assert.deepEqual([...keys].sort(),Object.keys(CAB).sort());
  withRng(112327,()=>{for(const role of CKEYS){const c=mkCoach(role),a=cAb(c);for(const k of Object.keys(CAB))assert.ok(Number.isFinite(a[k])&&a[k]>=25&&a[k]<=90,role+'.'+k+'='+a[k]);assert.ok(Number.isFinite(c.sk)&&Number.isFinite(c.dv));}});
});

test('expanded generation preserves the actual pre-expansion crew, main RNG and later names',()=>{
  /* Goldens were measured with the real pre-expansion engine on this fixed fixture.
     CI needs only these values: no old engine, git revision or temporary file. */
  const roles=['hc','pc','bp','bc','ab','cc','rc','r1','dc','cn','tc','fm','fp','fb','fd','fc','rs','rb','rh'];
  G={year:2026,day:dnum(2026,1,2),user:0,teams:[{id:0,city:'서울',nick:'기준0'},{id:1,city:'부산',nick:'기준1'}],players:{1:{id:1,name:'김기준',team:0},2:{id:2,name:'이기준',team:1}},coach:{},cmarket:[],mgr:{0:{id:'guard-m0',fame:0},1:{id:'guard-m1',fame:0}},mmarket:[],ob:[],coachX:[],orgT:{}};
  _nmSet=new Set(['김기준','이기준','기준 이름']);_nmDay=G.day;
  const random=FrontOfficeCore.createSeededRandom(112336),prior=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return random();};
  const person=c=>({id:c.id,name:c.name,age:c.age,role:c.role,sk:c.sk,dv:c.dv,sal:c.sal,yrs:c.yrs,cs:c.cs??null,ce:c.ce??null,jy:c.jy??null,car:c.car,ab:Object.fromEntries(oldTools.map(k=>[k,c.ab[k]]))});
  const snapshot=n=>({calls,crew:checksum(G.teams.map(t=>[t.id,roles.map(k=>person(G.coach[t.id][k]))])),market:checksum(G.cmarket.slice(0,n).map(person)),names:checksum([..._nmSet].sort())});
  const crew='de7b84c55af01831d9064eecc410d2a14b5505e887dd6543c8bf8e9f5ea67fb2';
  /* Native initial crew construction runs inside buildWorld's WORLD_BUILD scope.
     Prospective market wages now differ only outside that scope (tested below). */
  WORLD_BUILD++;try{
    coachInit();assert.deepEqual(snapshot(61),{calls:5197,crew,market:'c7894bcfa71cd0df253fdd92576fdddb16e2ea8e3ed7b8fff8db9c92d2e91d18',names:'7b448c937da7b3d5db5e8ab29ff239c8fa4831bdd1cbebc3fde70c16132172a1'},'legacy staff and original 61 market candidates');
    for(const t of G.teams)assert.equal(Object.values(G.coach[t.id]).filter(Boolean).length,26);
    refreshCoachMarket();assert.deepEqual(snapshot(49),{calls:7811,crew,market:'16a46f320cebda81c01bc196ae8cd20c8b4bb70d539f07c9ff349f41dcbe3632',names:'d9af3b44b0eaa2c4f58a8c949eedfb7308c1665a760319d5d3eddb011ec1678b'},'legacy market refresh and name cache');
    assert.equal(genName(),'이유찬','next ordinary person keeps the original name');assert.equal(R(),0.40313819888979197,'next main RNG draw');assert.equal(calls,7814);
    for(const populated of [true,false])for(const candidate of [false,true]){
      _nmSet=populated?new Set(['고정 이름','김기준']):null;_nmDay=populated?G.day:-1;
      const names=_nmSet,values=names?[...names].sort():null,day=_nmDay,before=calls;
      const c=coachDepthMake('ap','generation-guard:'+populated+':'+candidate,coachDepthIds(),candidate);
      assert.equal(c.role,'ap');assert.equal(calls,before,'auxiliary coach generation consumes no main RNG');assert.equal(_nmSet,names,'name cache reference restored');assert.deepEqual(_nmSet?[..._nmSet].sort():null,values,'name cache contents restored');assert.equal(_nmDay,day,'name cache date restored');
    }
  }finally{WORLD_BUILD--;FO_RNG=prior;}
});

test('prospective elite wages preserve generated people, abilities, names and every legacy draw',()=>{
  const generate=initial=>{
    G={year:2026,day:dnum(2026,1,2),user:0,teams:[{id:0,city:'서울',nick:'기준0'},{id:1,city:'부산',nick:'기준1'}],players:{1:{id:1,name:'김기준',team:0},2:{id:2,name:'이기준',team:1}},coach:{},cmarket:[],mgr:{0:{id:'guard-m0',fame:0},1:{id:'guard-m1',fame:0}},mmarket:[],ob:[],coachX:[],orgT:{}};
    _nmSet=new Set(['김기준','이기준','기준 이름']);_nmDay=G.day;
    const random=FrontOfficeCore.createSeededRandom(112336),prior=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return random();};if(initial)WORLD_BUILD++;
    const snapshot=()=>clone({calls,crew:Object.values(G.coach).flatMap(C=>Object.values(C)),market:G.cmarket,names:[..._nmSet].sort()});
    try{coachInit();const first=snapshot();refreshCoachMarket();const second=snapshot(),name=genName(),next=R();return {first,second,name,next,calls};}
    finally{if(initial)WORLD_BUILD--;FO_RNG=prior;}
  };
  const legacy=generate(true),market=generate(false);let changed=0;
  for(const phase of ['first','second']){
    assert.equal(market[phase].calls,legacy[phase].calls);assert.deepEqual(market[phase].names,legacy[phase].names);
    for(const group of ['crew','market']){assert.equal(market[phase][group].length,legacy[phase][group].length);
      for(let i=0;i<legacy[phase][group].length;i++){const old=legacy[phase][group][i],current=market[phase][group][i],withoutSalary=c=>Object.fromEntries(Object.entries(c).filter(([k])=>k!=='sal'));
        assert.deepEqual(withoutSalary(current),withoutSalary(old),'same generated identity/abilities/contract '+old.id);
        assert.equal(current.sal,staffMarketSal('coach',current,old.sal),'only the shared prospective wage floor '+old.id);if(current.sal!==old.sal)changed++;
      }
    }
  }
  assert.ok(changed>0,'fixture includes real premium wages');assert.equal(market.name,legacy.name);assert.equal(market.next,legacy.next);assert.equal(market.calls,legacy.calls);assert.equal(market.calls,7814);
});

test('clean market has 4–6 distinct candidates for every role',()=>{
  G.cmarket=[];G.ob=[];withRng(112328,()=>refreshCoachMarket());
  assert.equal(new Set(G.cmarket.map(c=>c.id)).size,G.cmarket.length,'candidate identities');
  for(const role of CKEYS){const n=G.cmarket.filter(c=>c.role===role).length;assert.ok(n>=4&&n<=6,role+' candidates='+n);}
  G.day=dnum(G.year,5,1);G.cmMonth=null;G.cmarket=G.cmarket.filter(c=>!['pc','ap'].includes(c.role));
  const reserved=G.cmarket.find(c=>c.role==='ic'),loyal=G.cmarket.find(c=>c.role==='oc');reserved.res=G.teams.find(t=>t.id!==G.user).id;loyal.gmFol={d:G.day,from:G.user};
  withRng(112335,()=>coachMarketMonth());for(const role of CKEYS)assert.ok(G.cmarket.filter(c=>c.role===role).length>=3,'monthly candidate floor '+role);
  assert.equal(G.cmarket.find(c=>c.id===reserved.id),reserved,'another club retains its reserved candidate');assert.equal(G.cmarket.find(c=>c.id===loyal.id),loyal,'loyalty-wait candidate remains in the market');
  const monthly=JSON.stringify(G.cmarket);noMainRng(()=>coachMarketMonth());assert.equal(JSON.stringify(G.cmarket),monthly,'same month does not replenish twice');
});

test('a real assistant-pitching candidate can be contracted, charged and promoted through the shared rules',()=>{
  assert.deepEqual(Object.fromEntries(addedRoles.map(k=>[k,PROMO[k]])),{ap:'pc',ic:'dc',oc:'dc',fh:'fm',fr:'r1',fn:'cn',rd:'fd'});
  const tid=G.user,c=G.cmarket.find(c=>c.role==='ap'&&c.age<64&&c.res==null);assert.ok(c,'actual generated assistant pitching candidate');
  const C=coachesOf(tid),old=C.ap;staffCt(old,2,G.year);team(tid).cash=100000;
  const before={cash:team(tid).cash,spent:G.spend.coach||0,salary:coachSal(tid),oldSalary:old.sal,severance:coachSev(old),salaryOffer:c.sal},contest=cmUserContest;
  let why;try{cmUserContest=()=>'';why=hireCoach(c.id,3);}finally{cmUserContest=contest;}
  assert.equal(why,'');assert.equal(C.ap,c);assert.ok(!G.cmarket.some(x=>x.id===c.id));assert.equal(G.cmarket.find(x=>x.id===old.id),old);
  assert.deepEqual({yrs:c.yrs,cs:c.cs,ce:c.ce,jy:c.jy,sal:c.sal},{yrs:3,cs:G.year,ce:G.year+2,jy:G.year,sal:before.salaryOffer});
  assert.equal(G.spend.coach,before.spent+before.severance,'replacement settlement accrues exactly once');
  assert.equal(team(tid).cash,before.cash,'annual staff pay follows the accrued club ledger');
  assert.equal(coachSal(tid),before.salary-before.oldSalary+c.sal,'annual coach salary replaces the old commitment');
  const terms=promoteTerms('ap'),pc=C.pc,contract={yrs:c.yrs,cs:c.cs,ce:c.ce,jy:c.jy},abilities=clone(c.ab),salary=coachSal(tid);
  assert.equal(terms.to,'pc');assert.equal(terms.why,'');const result=promoteCoach('ap');assert.ok(result?.msg);
  assert.equal(C.pc,c);assert.equal(C.ap,pc);assert.equal(c.role,'pc');assert.equal(pc.role,'ap');assert.equal(c.sal,round5(before.salaryOffer*1.15));
  assert.deepEqual({yrs:c.yrs,cs:c.cs,ce:c.ce,jy:c.jy},contract,'promotion preserves the actual contract term');assert.deepEqual(c.ab,abilities,'promotion retains individual ability fields');
  assert.equal(coachSal(tid),salary+c.sal-before.salaryOffer,'promotion adds only the agreed pay rise');assert.equal(G.spend.coach,before.spent+before.severance,'promotion does not repeat the replacement charge');
});

test('a full 26-person staff retains neutral values and the previous total bonus weights',()=>{
  const close=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-10,label+': '+a+' ≠ '+b);
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    blank(tid);if(tid===G.user)G.coachX=[];else{G.orgT=G.orgT||{};G.orgT[tid]={...(G.orgT[tid]||{}),coachX:[]};}
    for(const role of CKEYS)coach(role,tid);
    for(const value of [55,75]){
      for(const c of Object.values(coachesOf(tid))){c.sk=value;c.dv=value;for(const k of Object.keys(CAB))c.ab[k]=value;}
      for(const shape of [{isP:true,pos:'P',role:'SP'},{isP:true,pos:'P',role:'RP'},{pos:'SS'},{pos:'CF'},{pos:'C'}])for(const share of [0,.5,1]){
        const p=player(tid,{...shape,age:28,e1:share>0,hist:[{y:G.year,t:tid,lvl:'1군',pa:100*share,outs:300*share},{y:G.year,t:tid,lvl:'퓨처스',pa:100*(1-share),outs:300*(1-share)}]});
        noMainRng(()=>{
          close(coachBoost(p),(value-55)/25*(p.isP?.75:.6),'unchanged total gameplay weight');
          close(coachDevMult(p),1+(value-55)/110,'unchanged total growth weight');
          for(const k of p.isP?['stf','ctl','sta']:['con','pow','eye','def','spd','vit'])close(coachToolV(p,k),value,'normalized specialty '+k);
        });
      }
      noMainRng(()=>{close(coachRehabV(tid),value,'normalized rehab');close(coachDefenseV(tid),value,'normalized defense');close(coachBuntAdj(tid),clamp((value-55)*.0012,-.04,.04),'bounded bunt advice');});
    }
  }
});

test('legacy projections are pure; missing seats migrate deterministically with explicit vacancies intact',()=>{
  delete G.coachDepthV;
  for(const t of G.teams)for(const role of addedRoles)delete G.coach[t.id][role];
  G.cmarket=G.cmarket.filter(c=>!addedRoles.includes(c.role));
  G.coach[G.user].ap=null;
  const ai=G.teams.find(t=>t.id!==G.user).id;G.coach[ai].rd=null;
  const old=G.coach[G.user].pc;old.sk=95;old.dv=94;old.yrs=2;old.cs=G.year-1;old.jy=G.year-1;old.ce=G.year;old.clan='old-clan';
  old.ab=Object.fromEntries(oldTools.map((k,i)=>[k,40+i]));
  const raw=JSON.stringify(old),oldIdentity={...old,ab:undefined},prior=JSON.stringify(G);
  noMainRng(()=>{const a=cAb(old);assert.equal(Object.keys(a).length,20);for(const k of addedTools)assert.ok(Number.isFinite(a[k])&&a[k]>=25&&a[k]<=90,k);});
  assert.equal(JSON.stringify(old),raw,'reading an old ability chart must not rewrite the save');
  const noAb={...clone(old)};delete noAb.ab;const bare=JSON.stringify(noAb);noMainRng(()=>assert.equal(Object.keys(cAb(noAb)).length,20));assert.equal(JSON.stringify(noAb),bare,'summary-only legacy projection');
  noMainRng(()=>coachFill());
  assert.equal(G.coach[G.user].ap,null);assert.equal(G.coach[ai].rd,null);
  const migrated=G.coach[G.user].pc;assert.deepEqual({...migrated,ab:undefined},oldIdentity,'identity, contract, summaries and old metadata');
  for(const k of oldTools)assert.equal(migrated.ab[k],JSON.parse(raw).ab[k],k);
  for(const t of G.teams)for(const role of CKEYS)assert.ok(G.coach[t.id][role]===null||G.coach[t.id][role]?.role===role,t.id+':'+role);
  for(const role of addedRoles)assert.ok(G.cmarket.filter(c=>c.role===role).length>=4,role+' legacy market filled');
  const first=JSON.stringify(G);noMainRng(()=>coachFill());assert.equal(JSON.stringify(G),first,'second migration');
  G=JSON.parse(first);worldReset();noMainRng(()=>coachFill());assert.equal(JSON.stringify(G),first,'JSON reload migration');
  G=JSON.parse(prior);worldReset();noMainRng(()=>coachFill());assert.equal(JSON.stringify(G),first,'identical old save yields identical new people');
});

test('new specialty fields affect only the matching infield/outfield training context for user and AI',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    blank(tid);const ic=coach('ic',tid),oc=coach('oc',tid),i=player(tid),o=player(tid,{pos:'CF'}),cat=player(tid,{pos:'C'});
    const low=noMainRng(()=>[coachToolV(i,'def'),coachToolV(o,'def'),coachToolV(cat,'def')]);
    ic.ab.ifd=90;const hi=noMainRng(()=>[coachToolV(i,'def'),coachToolV(o,'def'),coachToolV(cat,'def')]);
    assert.ok(hi[0]>low[0],'infield coach must train infielders');assert.equal(hi[1],low[1],'IF field must not train outfielders');assert.equal(hi[2],low[2],'IF field must not replace catching');
    oc.ab.ofd=90;assert.ok(noMainRng(()=>coachToolV(o,'def'))>hi[1],'outfield coach must train outfielders');
  }
});

test('assistant pitching, farm running/conditioning and reserve defense take part in actual specialty values',()=>{
  const tid=G.user;blank(tid);
  const cases=[['ap','stf',{isP:true,role:'SP',pos:'P',e1:true},'pitch'],['fr','spd',{e1:false},'spd'],['fn','vit',{e1:false},'sta'],['rd','def',{e1:false,pos:'SS'},'ifd']];
  for(const [role,k,po,tool] of cases){const c=coach(role,tid),p=player(tid,po),lo=noMainRng(()=>coachToolV(p,k));c.ab[tool]=90;assert.ok(noMainRng(()=>coachToolV(p,k))>lo,role+' '+tool+' must affect '+k);G.coach[tid][role]=null;}
});

test('farm conditioning trains pitcher stamina in the farm context while first-team conditioning stays separate',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    reset();blank(tid);const fn=coach('fn',tid),cn=coach('cn',tid),farm=player(tid,{isP:true,pos:'P',role:'RP',e1:false}),first=player(tid,{isP:true,pos:'P',role:'RP',e1:true});
    const values=()=>noMainRng(()=>[coachToolV(first,'sta'),coachToolV(farm,'sta')]),lo=values();fn.ab.sta=90;const farmBoost=values();
    assert.equal(farmBoost[0],lo[0],'farm coach does not train first-team stamina');assert.ok(farmBoost[1]>lo[1],'farm coach trains pitcher stamina');
    cn.ab.sta=90;const firstBoost=values();assert.ok(firstBoost[0]>farmBoost[0],'first-team conditioning trains pitcher stamina');assert.equal(firstBoost[1],farmBoost[1],'first-team conditioning does not replace the farm coach');
    const p=player(tid,{isP:true,pos:'P',role:'RP',e1:false,pot:80,age:22,hold:false,prospect:false,injOut:0,joinY:G.year,mil:{done:true},ntAway:0,fLeave:0,boy:0,foreign:null});
    Object.assign(p.r,{stf:55,ctl:55,sta:35});delete p.gy;delete p.trD;delete p.trI;
    G.players={[p.id]:p};G.ovs=[];G.ovsAi=null;G.trn={};G.trnI={};G.trnIS={};const saved=JSON.stringify(G);
    const run=(active,e1)=>{G=JSON.parse(saved);worldReset();const q=G.players[p.id];q.e1=e1;if(!active)G.coach[tid].fn=null;if(tid===G.user){trnSet(q.id,'sta');G.trnI[q.id]=1;}assert.equal(trnPlan(q),'sta');let requested=0;const original=addR;try{addR=(who,k,a)=>{if(who.id===q.id&&k==='sta')requested+=a;return original(who,k,a);};withRng(112333,()=>{for(let w=0;w<32;w++)trnWeek();});}finally{addR=original;}return {sta:q.r.sta,ledger:q.trD,requested};};
    const trained=run(true,false),untrained=run(false,false);assert.ok(trained.requested>untrained.requested,'farm stamina specialty reaches actual weekly growth before stochastic rounding '+JSON.stringify({tid,trained,untrained}));assert.deepEqual(run(true,true),run(false,true),'farm conditioning does not alter first-team weekly training');
  }
});

test('farm running coach bunt instruction stays in farm games and the real futures caller supplies that context',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    blank(tid);const fr=coach('fr',tid),low=noMainRng(()=>[coachBuntAdj(tid),coachBuntAdj(tid,true)]);fr.ab.bnt=90;
    const high=noMainRng(()=>[coachBuntAdj(tid),coachBuntAdj(tid,true)]);assert.equal(high[0],low[0],'farm bunt skill must not affect first-team games');assert.ok(high[1]>low[1],'farm bunt skill reaches farm advice');
    G.coach[tid].fr=null;const empty=noMainRng(()=>coachBuntAdj(tid,true));G.coach[tid].fr=fr;fr.jy=G.year+1;assert.equal(noMainRng(()=>coachBuntAdj(tid,true)),empty);fr.jy=G.year;fr.sisAway=G.day+1;assert.equal(noMainRng(()=>coachBuntAdj(tid,true)),empty);fr.sisAway=G.day;assert.equal(noMainRng(()=>coachBuntAdj(tid,true)),high[1]);
  }
  reset();G.entryY=G.year;G.mgrDir={};G.ps=null;for(const t of G.teams)setEntry(t.id);for(const m of Object.values(G.mgr))if(m)m.small=100;
  for(const p of Object.values(G.players))if(p.team!=null){p.fat=0;p.injOut=0;p.frehab=false;p.hold=false;if(p.isP){p.lastStart=G.day-6;p.lastApp=G.day-6;p.ld=[];p.lsD=[];}}
  const d=flCalendarDays().find(d=>d>=G.day);assert.ok(Number.isFinite(d),'real futures calendar date');G.day=d;
  const F=withRng(112334,()=>flInit()),op=G.teams.find(t=>t.id!==G.user).id;F.byDay[d]={r:F.round,P:[[G.user,op]],done:{}};delete F.playedDays[d];
  const originalGame=simGame,originalBunt=coachBuntAdj,gameArgs=[],buntArgs=[];
  try{simGame=(...args)=>{gameArgs.push(args[4]?.farm);return originalGame(...args);};coachBuntAdj=(...args)=>{buntArgs.push(args[1]);return originalBunt(...args);};assert.equal(withRng(112331,()=>flPlayDay(d)),1,'real futures game completed');}
  finally{simGame=originalGame;coachBuntAdj=originalBunt;}
  assert.deepEqual(gameArgs,[true],'futures league marks the shared game engine as farm');assert.ok(buntArgs.length>0,'real farm game used bunt instruction');assert.ok(buntArgs.every(x=>x===true),'the actual bunt query receives farm context');
});

test('farm bench and farm manager growth apply each shared youth field only once',()=>{
  blank(G.user);for(const role of ['fh','fm']){const c=coach(role,G.user),before=clone(c.ab);noMainRng(()=>cGrow(c,2));assert.equal(c.ab.yng,before.yng+2,role+' youth skill grew once');for(const k of CDOM[role])assert.equal(c.ab[k],before[k]+2,role+' domain '+k);assert.equal(c.sk,57);assert.equal(c.dv,57);}
});

test('future join and away specialists equal a vacancy until the exact return/join boundary',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id])for(const role of addedRoles){
    blank(tid);const p=player(tid,{e1:CROLE[role].g===1,isP:role==='ap',role:role==='ap'?'SP':undefined,pos:role==='oc'?'CF':'SS'}),k=role==='ap'?'stf':role==='fr'?'spd':role==='fn'?'vit':role==='fh'?'con':'def';
    const missing=noMainRng(()=>({tool:coachToolV(p,k),growth:coachDevMult(p),boost:coachBoost(p)}));
    const c=coach(role,tid);for(const key of Object.keys(CAB))c.ab[key]=90;c.sk=90;c.dv=90;
    for(const kind of ['jy','cs','away']){
      delete c.jy;delete c.cs;delete c.sisAway;if(kind==='away')c.sisAway=G.day+1;else c[kind]=G.year+1;
      assert.equal(coachActiveNow(c),false,role+' '+kind);
      assert.equal(noMainRng(()=>coachToolV(p,k)),missing.tool,role+' '+kind+' specialty');
      assert.equal(noMainRng(()=>coachDevMult(p)),missing.growth,role+' '+kind+' growth');
      assert.equal(noMainRng(()=>coachBoost(p)),missing.boost,role+' '+kind+' gameplay');
    }
    delete c.jy;delete c.cs;c.sisAway=G.day;assert.equal(coachActiveNow(c),true,role+' return day');
    delete c.sisAway;c.jy=G.year;c.cs=G.year;assert.equal(coachActiveNow(c),true,role+' current join');
  }
});

test('teaching and veteran guidance change age-appropriate training without a main RNG draw',()=>{
  blank(G.user);const c=coach('pc',G.user),young=player(G.user,{age:22}),veteran=player(G.user,{age:34});
  const values=()=>noMainRng(()=>[trnCoachV(c,G.user,'ctl',young),trnCoachV(c,G.user,'ctl',veteran)]);
  c.ab.teach=25;const lo=values();c.ab.teach=90;const teach=values();assert.ok(teach[0]>lo[0]&&teach[1]>lo[1],'teaching affects instruction');
  c.ab.vet=25;const v0=values();c.ab.vet=90;const v1=values();assert.ok(v1[1]-v0[1]>v1[0]-v0[0],'veteran guidance must matter more to veterans');
});

test('real weekly training applies the infield specialty and excludes unjoined coaches for both clubs',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    reset();
    blank(tid);const p=player(tid,{e1:true,pot:80,age:22,hold:false,prospect:false,injOut:0,joinY:G.year,mil:{done:true},ntAway:0,fLeave:0,boy:0,foreign:null});
    Object.assign(p.r,{con:55,pow:55,eye:55,def:35,spd:50,vit:65});delete p.gy;delete p.trD;delete p.trI;
    G.players={[p.id]:p};G.ovs=[];G.ovsAi=null;G.trn={};G.trnI={};G.trnIS={};
    const saved=JSON.stringify(G),run=mode=>{
      G=JSON.parse(saved);worldReset();const q=G.players[p.id];
      if(mode!=='empty'){const c=coach('ic',tid);c.ab.ifd=90;if(mode==='future')c.jy=G.year+1;}
      if(tid===G.user){trnSet(q.id,'def');G.trnI[q.id]=1;}
      assert.equal(trnPlan(q),'def','same user/AI focus');
      withRng(112330,()=>{for(let w=0;w<80;w++)trnWeek();});
      return {def:q.r.def,ledger:q.trD};
    };
    const vacancy=run('empty'),future=run('future'),active=run('active');
    assert.deepEqual(future,vacancy,'pending coach cannot affect actual training');assert.ok(active.def>vacancy.def,'specialty skill must improve actual accumulated defense');
  }
});

test('rehab and bunt advice affect live values and honor pending/away coaches for user and AI',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    blank(tid);const c=coach('rh',tid),p=player(tid);c.ab.rehab=25;
    const lo=noMainRng(()=>({rehab:coachRehabV(tid),risk:injMult(p)}));c.ab.rehab=90;
    const hi=noMainRng(()=>({rehab:coachRehabV(tid),risk:injMult(p)}));assert.ok(hi.rehab>lo.rehab,'rehab skill');assert.ok(hi.risk<lo.risk,'rehab reduces actual player injury risk');
    G.coach[tid].rh=null;const vacant=noMainRng(()=>coachRehabV(tid));G.coach[tid].rh=c;c.cs=G.year+1;assert.equal(noMainRng(()=>coachRehabV(tid)),vacant);c.cs=G.year;c.sisAway=G.day+1;assert.equal(noMainRng(()=>coachRehabV(tid)),vacant);
    blank(tid);const r=coach('rc',tid);r.ab.bnt=25;const bunt=noMainRng(()=>coachBuntAdj(tid));r.ab.bnt=90;assert.ok(noMainRng(()=>coachBuntAdj(tid))>bunt,'bunt instruction');
    G.coach[tid].rc=null;const empty=noMainRng(()=>coachBuntAdj(tid));G.coach[tid].rc=r;r.jy=G.year+1;assert.equal(noMainRng(()=>coachBuntAdj(tid)),empty);r.jy=G.year;r.sisAway=G.day+1;assert.equal(noMainRng(()=>coachBuntAdj(tid)),empty);r.sisAway=G.day;assert.ok(noMainRng(()=>coachBuntAdj(tid))>empty);
  }
});

test('real aftereffect recovery applies rehab skill, caps completion and leaves military players neutral',()=>{
  for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
    blank(tid);const p=player(tid,{injOut:0,mil:{done:true}});p.r.con=45;delete p.gy;
    p.injFx=[{n:'회복 경계',y:G.year,L:{con:2},P:{},need:100,got:0,ap:{}}];
    const saved=JSON.stringify(p),run=(mode,military=false,got=0)=>{
      const q=JSON.parse(saved);if(military)q.mil={unit:'상무',from:G.day-1,until:G.day+300};q.injFx[0].got=got;
      G.coach[tid].rh=null;if(mode!=='empty'){const c=coach('rh',tid);c.ab.rehab=mode==='low'?25:90;if(mode==='future')c.cs=G.year+1;if(mode==='away')c.sisAway=G.day+1;if(mode==='return')c.sisAway=G.day;}
      noMainRng(()=>injRecover(q,10));return {got:q.injFx[0].got,r:q.r.con,fx:q.injFx[0]};
    };
    const low=run('low'),high=run('active'),empty=run('empty');assert.ok(high.got>low.got,'rehab speeds actual recovery');
    assert.equal(run('future').got,empty.got);assert.equal(run('away').got,empty.got);assert.equal(run('return').got,high.got);
    assert.equal(run('low',true).got,10);assert.equal(run('active',true).got,10,'military recovery has no home-club staff bonus');
    const complete=run('active',false,99.9);assert.equal(complete.got,100,'recovery must not pass required exposure');assert.ok(Number.isFinite(complete.r)&&complete.r<=47,'recovery cannot create extra lost skill');
  }
});

test('unjoined new staff equal vacancies in complete seeded games for the user and opponent',()=>{
  G.entryY=G.year;G.mgrDir={};G.ps=null;for(const t of G.teams)setEntry(t.id);
  for(const m of Object.values(G.mgr))if(m)m.small=100;
  for(const p of Object.values(G.players))if(p.team!=null){p.fat=0;p.injOut=0;p.frehab=false;if(p.isP){p.lastStart=G.day-6;p.lastApp=G.day-6;p.ld=[];p.lsD=[];}}
  const saved=JSON.stringify(G),op=G.teams.find(t=>t.id!==G.user).id,me=G.user;
  const run=(tid,mode)=>{
    G=JSON.parse(saved);worldReset();for(const role of addedRoles){if(mode==='empty')G.coach[tid][role]=null;else {const c=G.coach[tid][role];c.jy=G.year+1;c.cs=G.year+1;}}
    const random=FrontOfficeCore.createSeededRandom(112331),draws=[],prior=FO_RNG,calls={defense:0,bunt:0},defense=coachDefenseV,bunt=coachBuntAdj;FO_RNG=()=>{const v=random();draws.push(v);return v;};
    coachDefenseV=t=>{calls.defense++;return defense(t);};coachBuntAdj=t=>{calls.bunt++;return bunt(t);};
    try{const game=simGame(G.day,me,op,false);assert.ok(calls.defense>0&&calls.bunt>0,'live game must consult defense and bunt specialties');return {json:JSON.stringify(game,(_,v)=>v instanceof Map?[...v]:v instanceof Set?[...v]:v),draws,calls};}finally{FO_RNG=prior;coachDefenseV=defense;coachBuntAdj=bunt;}
  };
  for(const tid of [me,op])assert.deepEqual(run(tid,'future'),run(tid,'empty'),'complete game and main RNG stream for club '+tid);
});

console.log('Coach depth engine checks passed: '+checks.length);
`)(assert,checksum);
}

async function checkBrowser(html){
  const {chromium}=require('playwright');
  const server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});r.end(html);});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  let browser;
  try{
    const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
    browser=await chromium.launch(executablePath?{executablePath}:{});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
      await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const expected=await page.evaluate(()=>{
        DEMO.on=false;withRng(112329,()=>{newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);});
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;closeSheets();UI.coachCards=1;UI.cslotOpen=null;A.go('staff:coach');
        return {roles:CKEYS.length,tools:Object.keys(CAB),domains:CDOM.ic};
      });
      const capture=async label=>{if(process.env.COACH_DEPTH_SHOTS){fs.mkdirSync(process.env.COACH_DEPTH_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.COACH_DEPTH_SHOTS,'coach-depth-'+label+'-'+width+'.png')});}};
      assert.equal(expected.roles,26);
      await page.evaluate(()=>{UI.coachCards=1;UI.cslotOpen='ic';render();});
      const detail=page.locator('.csl[data-role="ic"]');await detail.waitFor();
      const headline=await detail.locator('.staff-primary-grid > span').count();assert.ok(headline>0&&headline<=4,'one to four headline fields');
      const fold=detail.locator('details.cab-details');assert.equal(await fold.count(),1);assert.equal(await fold.evaluate(e=>e.open),false,'full abilities begin folded');
      await fold.locator('summary').click();assert.equal(await fold.locator('.cab-group[data-cab-group]').count(),4);
      assert.equal(await fold.locator('.cab-r[data-cab]').count(),20);
      const abilities=await fold.locator('.cab-r[data-cab]').evaluateAll(rows=>rows.map(e=>({k:e.dataset.cab,dom:e.classList.contains('dom')})));
      assert.deepEqual(abilities.map(x=>x.k).sort(),[...expected.tools].sort());for(const k of expected.domains)assert.ok(abilities.find(x=>x.k===k)?.dom,'role-relevant '+k);
      assert.ok(!/undefined|NaN|Infinity/.test(await detail.innerText()),'finite rendered values');
      await capture('card');
      await page.evaluate(()=>{closeSheets();A.person('c:ic');});
      const profile=page.locator('.coach-attributes');await profile.waitFor();assert.equal(await profile.locator('[data-cab-group]').count(),4);assert.equal(await profile.locator('[data-cab]').count(),20);
      await capture('profile');
      await page.evaluate(()=>{closeSheets();coachesOf(G.user).ic.jy=G.year+1;coachesOf(G.user).ap.sisAway=G.day+1;coachesOf(G.user).rd=null;A.go('staff:tc');});
      for(const role of ['ap','ic','oc','fh','fr','fn','rd'])assert.ok(await page.locator('.tc-specialty[data-coach-role="'+role+'"]').count()>0,role+' training support');
      for(const [role,note] of [['ic','합류 전'],['ap','연수 중'],['rd','빈자리']]){const support=page.locator('.tc-specialty[data-coach-role="'+role+'"]').first();assert.match(await support.innerText(),new RegExp(note));assert.ok((await support.getAttribute('class')).includes('inactive'));}
      await capture('training');
      await page.evaluate(()=>{closeSheets();UI.cmkOpen=null;UI.crole='all';UI.cmkView='t';A.smkGo('coach');});
      const roles=page.locator('select[data-list-action="crole"]');assert.equal(await roles.count(),1);assert.equal(await roles.locator('option').count(),27);
      for(const role of ['ap','ic','oc','fh','fr','fn','rd'])assert.equal(await roles.locator('option[value="'+role+'"]').count(),1,role+' filter');
      await roles.selectOption('oc');await page.waitForFunction(()=>UI.crole==='oc');assert.ok(await page.locator('[data-a="cmkOpen"]').count()>=4,'new role has real market candidates');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'no horizontal overflow '+width);
      assert.deepEqual(errors,[],'browser errors '+width);
      await capture('market');
      console.log('PASS coach depth real UI '+width+'×'+height);await context.close();
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}

(async()=>{const bundle=build({root,write:false});if(!process.argv.includes('--ui-only'))checkEngine(bundle.engine);if(!process.argv.includes('--engine-only'))await checkBrowser(bundle.html);})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
