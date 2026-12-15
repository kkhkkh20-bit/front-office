/* Population sensitivity with identical school records. This isolates the
   enrollment policy, not a forecast of full baseball seasons.
   FULL_YEARS=7 (optional MODE=dec, SEED=12) runs a real spectator league.
   DIRECTOR=1 takes a job at a new school once those teams enter the league.
   INVITES=1 with SEED=18, 57, 91, 14 or 5 compares student choices in paired trials.
   OFFICE=1 follows every high school for twelve months on the same calendar.
   REFERRALS=1 follows actual scouting trips and school contacts, from
   a submitted player's first appearance to the private interview and follow-up.
   PIPE_YEARS=60 plays a continuous school-only league (no pro operations),
   including games and graduations with fixed high school and university exits.
   Add PIPE_EXPAND=1 to stress growth from 10 to 20 clubs on a fixed timetable.
   PIPE_DECLINE_AFTER=60 with MODE=boom switches to demographic decline in
   the 60th winter using the same settings action as in a live save.
   FINAL_DRAFT=1 runs the full AI draft on the last class with frozen pro
   rosters. Picks in earlier seasons remain fixed by the school-only setup.
   SUPPLY=1 runs 120 controlled winters, checking fresh draft classes at the
   selected population snapshots (not 120 seasons of pro transactions). */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8');
const math=Object.create(Math);
let state=Number(process.env.SEED||12),draws=0;
math.random=()=>{
  draws++;state|=0;state=state+0x6D2B79F5|0;
  let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;
  return ((t^t>>>14)>>>0)/4294967296;
};
const run=new Function('Math','assert','count','options',engine+`
DEMO.on=false;
function officeReport(){
  const schools=Object.values(G.schools), staff=new Set(), students=new Set();
  const partners=amLocalPrograms(), noClub=[], training={}, roles={}, help={}, focus={}, contacts={}, letters=new Set(), meetings=new Set();
  let members=0, conversations=0, deficit=0, camps=0, tuition=0, gifts=0, film=0;
  for(const s of schools){
    const o=s.hso, z=o?.routine;
    assert.ok(z&&z.y===G.year&&z.total>0&&z.tk<=HSQ_TALK&&z.study+z.rest+z.int<=z.total,'training '+s.n);
    assert.ok(Number.isFinite(hsoCash(s))&&Number.isFinite(s.eqc||0)&&(s.eqc||0)>=0,'accounts '+s.n);
    assert.ok(o.m.length<=HSO_CAP&&o.a.length<=Object.keys(HSO_ROLES).length,'staff limit');
    assert.equal(new Set(o.m.map(v=>v.r)).size,o.m.length,'student assignments');
    assert.equal(new Set(o.m.map(v=>v.pic)).size,o.m.length,'student portraits');
    assert.equal(new Set(o.a.map(v=>v.r)).size,o.a.length,'coaching slots');
    for(const x of o.m){
      assert.ok(!students.has(x.id)&&x.gy>=G.year&&x.pic>=0&&x.pic<HSO_FACES,'student ID '+x.id);
      students.add(x.id);roles[x.r]=(roles[x.r]||0)+1;
    }
    for(const x of o.a){
      assert.ok(!staff.has(x.id)&&!G.cpool?.some(c=>c.id===x.id),'coach ID '+x.id);
      staff.add(x.id);
    }
    const referrals=hsrRows(s);
    assert.ok(referrals.length<=HSR_LIMIT&&new Set(referrals.map(r=>r.id)).size===referrals.length,'duplicate recommendation '+s.n);
    for(const r of referrals){
      assert.ok(!letters.has(r.key)&&r.sch===s.n&&team(r.tid)&&r.sc&&r.txt,'invalid recommendation '+s.n);
      letters.add(r.key);contacts[r.state]=(contacts[r.state]||0)+1;
      if(r.ob)assert.ok(r.ob.d>=r.d&&r.ob.n&&r.ob.via,'unseen recommendation');
      if(r.second)assert.ok(r.second.d>r.at&&r.second.d<=r.until,'revisit dates');
      if(r.state==='met'){
        const slot=r.ob.sid+'/'+r.tid+'/'+r.at, order=dobj(r.at);
        assert.ok(!meetings.has(slot)&&r.consent&&r.at>r.ob.d&&!hsoExam(order)&&!hsqOffDay(r.at),'interview conflict '+s.n);
        meetings.add(slot);
      }
      if(r.outcome?.tid!=null)assert.ok(G.dlog?.[G.year]?.some(z=>z.t===r.outcome.tid&&z.id===r.outcome.id),'false prospect link');
    }
    if(o.training?.done)training[o.training.k]=(training[o.training.k]||0)+1;
    if(o.family?.k)help[o.family.k]=(help[o.family.k]||0)+1;
    if(hsoCash(s)<0)deficit++;
    if(o.wc?.y===G.year)camps++;
    if(!amHomeClub(s))noClub.push(s.n);
    if(amSupportOf(s)?.alumni?.amt)gifts++;
    if(amSupportOf(s)?.film)film++;
    members+=z.total;conversations+=z.tk;tuition+=schFeeOf(s);
    focus[z.f]=(focus[z.f]||0)+1;
  }
  for(const s of partners){
    const home=amHomeClub(s),x=amSupportOf(s);
    if(home){
      // Scout map only -> same map plus the four known expansion markets.
      const additional={'용인':'인천·경기','화성':'인천·경기','평택':'인천·경기','세종':'충청'};
      assert.ok(!(home.born>G.year),'club yet to play '+s.n);
      assert.equal(teamArea(home.id)||additional[home.city],s.area,'home area for '+s.n);
    }
    // Current partner only -> also allow a recorded partner to have left
    // after the deal, but require that club's actual same-year move history.
    const partner=home?.id??amAnnualPartner(s);
    if(!home&&partner!=null){
      const history=G.tnames?.[partner]||[];
      assert.ok(history.some((v,i)=>i>0&&v.d0!=null&&dobj(v.d0).y===G.year&&
        amCityArea(history[i-1].city)===s.area&&amCityArea(v.city)!==s.area),'lost local partner '+s.n);
    }
    for(const k of Object.keys(AM_SUPPORT)){
      if(x?.[k])assert.equal(partner,x[k].tid,'nonlocal funding '+s.n);
      const asked=x?.asks?.[k]||[];
      assert.ok(asked.length<=1&&asked.every(id=>id===partner),'fallback '+s.n);
    }
  }
  for(const t of G.teams)for(const k of Object.keys(AM_SUPPORT)){
    assert.ok(amLocalCount(t.id,k)<=AM_SUPPORT[k].limit,'annual club limit');
  }
  const leagues=hsoLeagues(), dates=new Set(), teamList=new Set(), watched=new Set();
  let games=0, cancelled=0;
  for(const l of leagues){
    assert.equal(l.teams.length,4);assert.equal(l.games.length,6);
    assert.ok(l.done&&l.days.length===3&&l.days[2]-l.days[1]>=6&&l.days[1]-l.days[0]>=6);
    for(const n of l.teams){
      assert.ok(!teamList.has(n)&&G.schools[n],'double booking '+n);
      teamList.add(n);
    }
    assert.equal(new Set(l.games.map(g=>[g.h,g.a].sort().join('/'))).size,6,'round robin');
    for(const g of l.games){
      assert.ok(l.days.includes(g.d)&&!hsqOffDay(g.d)&&!hsoExam(dobj(g.d)),'bad day');
      for(const n of [g.h,g.a]){
        const slot=n+'/'+g.d;
        assert.ok(!dates.has(slot)&&l.teams.includes(n),'fixture conflict');dates.add(slot);
      }
      if(g.off){cancelled++;continue;}
      games++;
      for(const a of ['a','h'])assert.equal(g.line[a].reduce((s,v)=>s+(+v||0),0),g[a+'s']);
      if(g.sid!=null){
        const visit=g.d+'/'+g.tid+'/'+g.sid;
        assert.ok(!watched.has(visit)&&g.scout,'double-booked scout');watched.add(visit);
      }
    }
  }
  const us=(G.hsoUS||[]).filter(r=>r.y===G.year), signed=us.filter(r=>r.state==='signed');
  assert.ok(us.length<=US_HS.max&&new Set(us.map(x=>x.id)).size===us.length&&us.every(x=>x.state!=='offer'),'high school proposals');
  for(const a of signed){
    assert.ok(!(G.dlog?.[G.year]||[]).some(k=>k.id===a.id),'already signed abroad');
    assert.ok(G.abroad.some(r=>r.id===a.id&&r.how==='고교 직행'&&!r.fee),'posting on a direct signing');
  }
  return {plans:schools.length,members,conversations,focus,letters:letters.size,contacts,staff:staff.size,students:students.size,roles,training,help,camps,deficit,
    avgFees:Math.round(tuition/schools.length),gifts,film,noClub:noClub.length,games,cancelled,observed:watched.size,offers:us.length,signed:signed.length};
}
if(options.referrals){
  // The office-only check isolates decisions and intentionally skips scouting
  // assignments. Run the actual daily amateur calendar in this separate check.
  newGame(6);schList();amPipe();G.day=dnum(G.year,9,1);amFillOpen(G.year-2);G.pop=popDefault();colEnsure();
  const y=G.year;
  assert.ok(!resignGM()&&G.unemp);G.day=dnum(y,3,1);
  const host=hsDirOpenings()[0];
  assert.equal(hsDirTake(host),'');
  const s=hsDirSchool(), schools=Object.values(G.schools);
  let errors=0, sent=0;
  const report=console.error;
  console.error=(...a)=>{if(++errors<5)report(...a);};
  try{
    for(let d=G.day;d<=dnum(y,9,2);d++){
      G.day=d;amDaily(d);
      if(d===dnum(y,4,1)||d===dnum(y,5,1)){
        const prior=JSON.stringify(G), draws=count();
        const people=hsrPeople(s), clubs=hsrClubs(s);
        assert.ok(prior===JSON.stringify(G)&&draws===count(),'reading the contact list changed the save');
        const p=people.find(v=>!v.why);
        const target=clubs.find(c=>!hsrRows(s).some(r=>r.tid===c.tid))||clubs[0];
        if(p&&target){
          const mode=target.direct&&dobj(d).m===4?'field':'letter';
          assert.equal(hsrSubmit(s,p.id,target.tid,mode,p.strengths[0].k,target.sid),'');
          assert.equal(count(),draws);
          sent++;
        }
      }
      for(const r of hsrRows(s))if(r.state==='ask'){
        const day=hsrSlot(s,r);
        if(day)assert.equal(hsrMeet(s,r.key,'review',day),'');
      }
      if(s.hso?.press?.state==='open'&&!hsoPressWhy(s,'interview'))assert.equal(hsoPress(s,'interview','team'),'');
    }
  }finally{console.error=report;}
  assert.equal(errors,0);
  assert.ok(sent>0&&hsrRows(s).length===sent,'no director referrals');
  const all=schools.flatMap(t=>hsrRows(t)), slots=new Set(), states={}, routes={}, topics={};
  let observed=0, met=0, second=0;
  for(const r of all){
    assert.ok(Number.isFinite(r.pts)&&r.txt&&!r.txt.includes('undefined'),'missing official record');
    assert.ok(['no','met','seen','miss','pass'].includes(r.state),'unresolved referral '+r.state);
    const via=r.direct?'field':'letter';
    routes[via]=(routes[via]||0)+1;
    topics[r.k]=(topics[r.k]||0)+1;
    states[r.state]=(states[r.state]||0)+1;
    if(r.ob){
      observed++;
      assert.ok(r.ob.n&&r.ob.sid!=null&&r.ob.d>=r.d&&r.ob.via,'missing observation data');
    }
    if(r.state==='met'){
      const slot=r.tid+'/'+r.ob.sid+'/'+r.at;
      assert.ok(!slots.has(slot)&&r.at>r.ob.d&&r.consent&&r.topic&&!hsqOffDay(r.at)&&!hsoExam(dobj(r.at)),'invalid meeting');
      slots.add(slot);met++;
    }
    if(r.second){
      assert.ok(r.state==='met'&&r.second.d>r.at&&r.second.d<=r.until,'invalid return visit');
      second++;
    }
  }
  assert.ok(all.length>=50&&observed>0&&met>0&&second>0&&routes.field&&routes.letter,'scouting did not progress');
  console.log('PASS school referrals',JSON.stringify({y,seed:options.seed,host,sent,all:all.length,observed,met,second,states,routes,topics}));
  return;
}
if(options.office){
  newGame(6);schList();amPipe();G.day=dnum(G.year,9,1);amFillOpen(G.year-2);G.pop=popDefault();colEnsure();
  const y=G.year, before=count(), plans=new Set(), all=Object.keys(G.schools).length;
  assert.equal(all,102);
  let rankDraws=0;
  for(let d=dnum(y,1,1);d<=dnum(y,12,31);d++){
    G.day=d;const o=dobj(d);
    hsoStart(d);hsoMonthAll(o);hsoCalendar(o);hsqDaily(o);
    if(o.m>=3&&o.m<=8)amPlayDay(amLive(),d);
    if(o.m===9&&o.d===1){
      // Existing pressRank draws one Box-Muller sample on the main stream
      // for each eligible prospect except stand-alone university admissions.
      assert.equal(count(),before);
      const ids=G.draftClass.map(id=>G.players[id]).filter(p=>p?.am&&!p.hs4Campus&&!p.hs4School);
      rankDraws=2*ids.length;
      amSeasonEnd(G.amL);
      assert.equal(count()-before,rankDraws,'pressRank draw count');
    }
    if(o.d===1){
      const teams=Object.values(G.schools).map(s=>s.hso.routine);
      const total=k=>teams.reduce((v,r)=>v+(r[k]||0),0);
      for(const r of teams){assert.ok(r.y===y&&r.m===o.m&&r.total>=1);plans.add(r.f);}
      console.log('month',o.m,JSON.stringify({schools:teams.length,players:total('total'),talks:total('tk'),
        treatment:total('rest'),intensive:total('int'),academic:total('study'),hard:total('h')}));
    }
    assert.equal(count()-rankDraws,before,'school decisions consumed the main RNG on '+d);
  }
  const report=officeReport();
  assert.ok(plans.size===4&&report.members>=all*14&&report.students>all&&report.games>=6&&report.cancelled===0);
  assert.ok(Object.keys(report.help).length>=2&&Object.keys(report.roles).length===3);
  console.log('PASS school year',JSON.stringify({...report,rankDraws,officeDraws:count()-before-rankDraws}));
  return;
}
if(options.invites){
  // Controlled pairings and a fixed selection of high school draft picks keep
  // the test focused on the college choice, with identical games in both arms.
  newGame(6);fdStart();fdAdvance(false);
  for(let guard=0;G.fd&&!G.fd.done&&guard<500;guard++)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
  schList();if(!G.amU?.yr)amBoot(G.year);
  const y=G.year;G.day=dnum(y,3,1);amCollegeOpen(y);
  let matched=0;
  for(const t of G.teams){
    const order=s=>u01('mini_'+options.seed,s.n);
    const list=amLocalPrograms().filter(s=>!s.local&&amLocalReach(s,t.id))
      .sort((a,b)=>order(a)-order(b));
    const pair=[list.find(s=>G.schools[s.n]),list.find(s=>colProg(s.n))];
    if(!pair.every(Boolean))continue;
    matched++;
    for(const school of pair)school.local={y:y-1,grant:{tid:t.id,d:dnum(y-1,10,5)}};
  }
  const S=G.amL=amNewSeason(y,true);
  // Only clubs with a participating school at each level get a pairing.
  assert.ok(matched>=8);
  assert.equal(amInviteDay(S,G.day),matched);
  for(;G.day<dnum(y,9,1);G.day++)amPlayDay(S,G.day);
  amSeasonEnd(S);
  const cls=[...G.draftClass], top=cls.map(id=>G.players[id]).filter(p=>!p.college&&!p.ovsRet&&G.schools[p.school])
    .sort((a,b)=>ovr(b)-ovr(a)).slice(0,78).map(p=>({pid:p.id}));
  const d={y,cls,picks:top}, before=count(), snapshot=JSON.stringify(G);
  const games=S.recaps.invite;
  const students=()=>{
    const result=new Map(), totals={};
    for(const [n,rows] of Object.entries(G.hs4.years[y]))for(const [id,nm,,un,,kind] of rows){
      if(kind!=='team')continue;
      const e=G.amU.L[id];
      assert.ok(e?.hs4School===n&&e.n===nm&&e.s===un&&e.gy===y+4,'admission record');
      totals[un]=(totals[un]||0)+1;
      assert.ok(totals[un]<=HS4_COL_RECRUITS,'college intake cap');
      result.set(id,un);
    }
    return result;
  };
  // Disable only the senior's familiarity with the opponent after all games.
  // Record the original high school IDs before a walk-on is assigned a permanent ID.
  const choose=hs4Program;
  const enroll=()=>{
    const offers=new Map();
    hs4Program=(offer,...args)=>{
      const un=choose(offer,...args);
      if(un&&offer.plan.varsity)offers.set(offer.e.id,un.n);
      return un;
    };
    try{hs4Finish(d,new Set());}finally{hs4Program=choose;}
    const result=students();
    assert.equal(result.size,offers.size);
    return {result,opponents:games.flatMap(g=>g.senior.filter(id=>offers.get(id)===g.h))};
  };
  delete S.recaps.invite;
  const {result:control,opponents:prior}=enroll();
  G=JSON.parse(snapshot);amNewSync();
  const {result:actual,opponents:after}=enroll();
  assert.equal(count(),before);
  assert.deepEqual([...actual.keys()].sort(),[...control.keys()].sort(),'selection order or capacity changed');
  let admitted=0,changed=0;
  for(const g of G.amL.recaps.invite)for(const p of g.admitted||[]){
    assert.equal(actual.get(p.id),g.h);
    admitted++;
    if(control.get(p.id)!==g.h)changed++;
  }
  assert.equal(admitted,after.length);
  assert.equal(changed,after.filter(id=>!prior.includes(id)).length);
  console.log('PASS invitations',JSON.stringify({seed:options.seed,games:games.length,
    seniors:games.reduce((n,g)=>n+g.senior.length,0),admitted,controlAdmitted:prior.length,
    changed,away:prior.filter(id=>!after.includes(id)).length}));
  return;
}
if(options.pipeline){
  newGame(6);fdStart();fdAdvance(false);
  for(let i=0;G.fd&&!G.fd.done&&i<500;i++)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
}else newGame(0,{real:true});
const refused=resignGM();if(refused||!G.unemp)throw Error(refused||'no spectator');
const start=G.year;
const err=console.error;let errors=0;
console.error=(...a)=>{ if(++errors<6)err(...a); };
function checkRegistry(){
  const schools=AREA.flatMap(a=>a.hs),sleep=Object.keys(G.amLife?.sleep||{});
  assert.equal(schools.length,new Set(schools).size);
  assert.deepEqual(schools.slice().sort(),Object.keys(G.schools).sort());
  assert.ok(!sleep.some(n=>G.schools[n]||Object.values(G.amU?.L||{}).some(e=>e.s===n)),'inactive program leak');
  assert.ok(Object.values(G.hsq?.tin?.m||{}).every(v=>v<=HSQ_IN_MAX),'transfer limit');
  return schools.length;
}
function checkSupply(mode,i){
  // Generate fresh cohorts from the resulting registry. The tallies here test
  // the size of the intake and of real playing squads, not prospect quality.
  // Isolate this from the identical .500 seasons, their transfers and cash.
  const keep=G;
  G=JSON.parse(JSON.stringify(keep));amNewSync();
  try{
    return withRng(rngHash('school-supply',G.year),()=>{
      const y=G.year;
      G.amU={yr:y,L:{}};G.draft=null;G.draftClass=[];
      for(const col of [false,true])for(let j=0;j<=(col?3:2);j++){
        const n=col?AM_NC():AM_NH();
        amGenCohort(y+j,col,n);
        amTopUp(y+j,col,n);
      }
      const seniors=Object.values(G.amU.L).filter(x=>x.gy===y);
      assert.ok(seniors.filter(x=>!x.c).length>=AM_NH()&&seniors.filter(x=>x.c).length>=AM_NC());
      const seats=G.teams.length*DRAFT_ROUNDS;
      makeDraftClass();
      const data=amCurrentPool();
      assert.equal(data.slots,seats);
      assert.equal(data.total,G.draftClass.length);
      assert.ok(data.total>=seats+US_HS.max&&data.hs>=AM_NH()&&data.un>=AM_NC(),'candidate supply '+JSON.stringify(data));
      const teams=amRosters(y), names=AREA.flatMap(a=>a.hs);
      const B=names.map(n=>teams[n].B.length), P=names.map(n=>teams[n].P.length);
      const minB=Math.min(...B),minP=Math.min(...P),min=Math.min(...B.map((v,j)=>v+P[j]));
      assert.ok(minB>=9&&minP>=4,'undersized roster '+JSON.stringify({minB,minP}));
      console.log('supply',mode,i,JSON.stringify({schools:names.length,minB,minP,min,...data,extra:data.total-seats}));
      return {minB,minP,min,pool:data.total};
    });
  }finally{
    G=keep;amNewSync();_amRos=null;_amFE=null;_amFYR=null;_hsqMem=null;
  }
}
if(options.pipeline){
  // Carry every annual class and every unselected senior's decision across
  // winters. Pro clubs, player sales, aid and human interventions stay out
  // of this stress test. Take 70% high school + 30% college (77+33 at ten clubs).
  const seasons=options.pipeline, summaries=[], turn=options.declineAfter;
  if(turn){
    assert.ok(Number.isInteger(turn)&&turn>0&&turn<seasons&&['grow','boom'].includes(options.mode),'invalid change of trend');
  }
  assert.equal(G.teams.length*DRAFT_ROUNDS,110,'ten-team reference league');
  G.cfg=G.cfg||{};G.cfg.popTr=options.mode;
  schList();if(!G.amU?.yr)amBoot(G.year);
  amFillOpen(G.year-1);
  hsoStart(G.day);
  assert.ok(hsoLive()&&hsiOn(),'live admissions required');
  const expected=new Map();
  for(let i=1;i<=seasons;i++){
    const y=G.year;
    G.day=dnum(y,3,1);amCollegeOpen(y);
    const n=checkRegistry(), pool=amCurrentPool(), roster=amRosters(y), unique=new Set();
    assert.equal(popTrMode(),turn&&i>turn?'dec':options.mode,'population policy at enrollment');
    const changes=G.amLife?.hist?.[0];
    assert.ok((changes?.off.length||0)<=3&&(changes?.open.length||0)<=3,'nationwide limits');
    if(summaries.length)assert.ok(n>=summaries.at(-1).n-3,'more than three school teams lost in one winter');
    const clubs=G.teams.length, base=clubs*DRAFT_ROUNDS, hsCount=Math.round(.7*base), collegeCount=base-hsCount;
    assert.equal(pool.slots,base,'base draft order size');
    const extra=(G.amNew||[]).filter(x=>!x.f&&!x.c).length;
    assert.equal(Object.values(amRegions()).reduce((k,r)=>k+r.floor,0),92+extra);
    assert.ok(n>=92+extra,'expansion commitments at risk');
    if(i>1)assert.ok(G.hsq?.qi?.y===y&&G.hsq.qi.fx.length===n,'missing annual intake '+y);
    const source=G.draftClass.map(id=>G.players[id]).filter(p=>p?.prospect&&p.team==null);
    const varsity=source.filter(p=>!p.foreign&&!p.ovsRet&&!p.hs4Campus&&(p.college?colProg(p.school):G.schools[p.school]));
    assert.equal(pool.total,source.length,'missing or duplicate draft candidate');
    assert.equal(pool.varsity,varsity.length,'varsity-only pool count');
    assert.equal(pool.pitchers,varsity.filter(p=>p.isP).length,'pitchers in pipeline');
    const roles={P:0,C:0,IF:0,OF:0};
    for(const p of varsity)roles[dplanG(p)]++;
    assert.equal(roles.P,pool.pitchers);
    assert.deepEqual(pool.roles,roles);
    assert.ok(Object.values(roles).every(v=>v>0),'missing draft position '+y+' '+JSON.stringify(roles));
    const actual=varsity.filter(p=>p.hs4Grad===y-4).map(p=>p.id);
    assert.deepEqual(actual.sort(),(expected.get(y)||[]).sort(),'missing returning college class '+y);
    let minB=99,minP=99,minN=99,high=0,uni=0;
    for(const [name,r] of Object.entries(roster)){
      const count=r.B.length+r.P.length;
      assert.ok(r.B.length>=9&&r.P.length>=4&&count<=(r.lvl==='col'?HS4_COL_ROSTER:HSQ_SQ_MAX),'invalid lineup '+y+' '+name+' '+JSON.stringify({
        B:r.B.length,P:r.P.length,limit:r.lvl==='col'?HS4_COL_ROSTER:HSQ_SQ_MAX,
        players:r.B.concat(r.P).map(u=>[u.kind,u.id,u.gr,u.src?.amFrom?.n||u.src?.ey||''])
      }));
      for(const u of r.B.concat(r.P)){
        assert.ok(!unique.has(u.id),'duplicate player '+y+' '+name+' '+u.id);unique.add(u.id);
      }
      if(G.schools[name]){
        if(i>1&&amFillY(name,y)===y)assert.ok(r.B.length>=HSI_FOUND_B&&r.P.length>=HSI_FOUND_P,'founding roster '+name);
        high++;minN=Math.min(minN,count);minB=Math.min(minB,r.B.length);minP=Math.min(minP,r.P.length);
      }else uni++;
    }
    assert.equal(high,n);assert.equal(uni,AREA.flatMap(a=>a.un).length);
    const S=G.amL=amNewSeason(y,true);
    const record=amRecord, days=new Set(), fixtures=new Set();
    // A balanced game count could still mask repeated opponents. Each group
    // member must host every other member once, and visit it once.
    for(const [g,names] of [...amGroups(),...amColGroups()]){
      for(const h of names)for(const a of names)if(a!==h)fixtures.add(JSON.stringify([g,h,a]));
    }
    amRecord=(season,game,date,meta)=>{
      if(meta.g)assert.ok(fixtures.delete(JSON.stringify([meta.g,game.h,game.a])),
        'duplicate or mismatched league game '+y+' '+meta.g+' '+game.h+' '+game.a);
      for(const name of [game.h,game.a]){
        const key=name+'/'+date;
        assert.ok(!days.has(key),'two school games on one date '+y+' '+key);
        days.add(key);
      }
      return record(season,game,date,meta);
    };
    try{
      for(;G.day<dnum(y,9,1);G.day++)amPlayDay(S,G.day);
    }finally{amRecord=record;}
    assert.equal(days.size,2*(S.tot.hs.g+S.tot.col.g),'unaccounted games '+y);
    assert.equal(fixtures.size,0,'missing league fixture '+y+' '+(fixtures.values().next().value||''));
    assert.ok(amCups().every(k=>S.tour[k.k]?.ch&&S.tour[k.k]?.ru),'incomplete tournament '+y);
    for(const [g,names] of amGroups()){
      for(const h of [1,2]){
        const rows=amStand(S,g,h);
        assert.equal(rows.length,names.length,'missing school '+g);
        assert.ok(rows.every(r=>r.w+r.l+r.d===names.length-1),'incomplete weekend league '+y+' '+g+' half '+h);
      }
    }
    for(const [g,names] of amColGroups()){
      const rows=amStand(S,g);
      assert.equal(rows.length,names.length,'missing university '+g);
      assert.ok(rows.every(r=>r.w+r.l+r.d===2*(names.length-1)),'incomplete U-league series '+y+' '+g);
    }
    amSeasonEnd(S);
    assert.ok(S.done&&S.tour.uc?.ch&&S.tot.hs.g>0&&S.tot.col.g>0,'incomplete school season');
    const results=amRankCalc(S);
    assert.equal(results.length,n,'missing school in league results');
    assert.ok(results.every(r=>r.gp>=5),'school without league games');
    const byLevel=college=>varsity.filter(p=>!!p.college===college).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id);
    const H=byLevel(false),C=byLevel(true);
    // Exclude non-playing university students and special entrants from
    // the benchmark. Even two departures must leave enough qualified names.
    assert.ok(H.length>=hsCount+US_HS.max&&C.length>=collegeCount+US_HS.max,'shortage '+y);
    const selected=H.slice(0,hsCount).concat(C.slice(0,collegeCount)), cls=G.draftClass.slice();
    const picks=selected.map(p=>({pid:p.id}));
    assert.equal(picks.length,base);
    // Optionally let the AI clubs pick the final class. No past ticket
    // sales, retirements or signings have been simulated. Hold the original
    // pro rosters constant, so this probes the *supply* in the terminal draft.
    let target=hsCount;
    if(options.finalDraft&&i===seasons){
      const hsIDs=new Set(H.map(p=>p.id)), collegeIDs=new Set(C.map(p=>p.id));
      const available=new Set(varsity.map(p=>p.id));
      const pos={P:0,C:0,IF:0,OF:0}, univ=new Set();
      const automatic=draftAutomaticPick;
      let hs=0,col=0,min=available.size,calls=0;
      G.day=G.cal.draft;
      startDraft();
      const D=G.draft;
      assert.ok(G.unemp&&D&&!D.done&&D.picks.length>=base,'unattended draft');
      draftAutomaticPick=pk=>{
        min=Math.min(min,available.size);calls++;
        const id=automatic(pk);
        if(id>0){
          const p=G.players[id];
          assert.ok(p.prospect&&p.team==null,'missing selectable prospect '+id);
          if(draftIsCol(p))univ.add(pk.tid);
          if(hsIDs.has(id))hs++;
          if(collegeIDs.has(id))col++;
          if(available.delete(id))pos[dplanG(p)]++;
        }
        return id;
      };
      try{advanceDraft(false);}finally{draftAutomaticPick=automatic;}
      const picked=D.picks.filter(p=>p.pid>0), after=amCurrentPool();
      assert.equal(calls,D.picks.length,'ran out of eligible players');
      assert.ok(D.done&&min>0&&picked.length&&univ.size===clubs,'draft did not cover the league');
      assert.equal(new Set(picked.map(p=>p.pid)).size,picked.length,'duplicate selection');
      assert.equal(after.picked,picked.length);
      assert.equal(after.slots,D.picks.length);
      assert.equal(after.varsity,pool.varsity);
      assert.deepEqual(after.roles,pool.roles);
      target=hs;
      console.log('Final draft',JSON.stringify({y,clubs,schools:n,varsity:varsity.length,total:after.total,
        slots:D.picks.length,picked:picked.length,hs,col,others:picked.length-hs-col,pos,remaining:available.size,
        collegesRequired:clubs,clubsWithCollege:univ.size,passed:D.picks.length-picked.length}));
    }else{
      // Only the graduating class needs to advance in a school-only season.
      hs4Finish({y,cls,picks},new Set());
    }
    const graduates=Object.values(G.hs4.years[y]).flat(), promoted=[];
    const taken=new Set(graduates.filter(r=>r[2]==='pro').map(r=>r[0]));
    assert.equal(taken.size,target,'graduating high school class '+y);
    for(const row of graduates){
      if(row[5]!=='team')continue;
      const e=G.amU.L[row[0]];
      assert.ok(e?.hs4School&&e.gy===y+4&&e.s===row[3],'admission lost');
      promoted.push(e.id);
    }
    assert.ok(promoted.length>0&&promoted.length<=uni*HS4_COL_RECRUITS,'university quota');
    expected.set(y+4,promoted);
    const line={i,y,n,mode:popTrMode(),clubs,base,extra,uni,minN,minB,minP,...roles,hs:H.length,un:C.length,total:pool.total,varsity:varsity.length,
      margin:varsity.length-base,hsGames:S.tot.hs.g,unGames:S.tot.col.g,enroll:promoted.length,returned:actual.length,
      off:G.amLife?.hist?.[0]?.off?.length||0,open:G.amLife?.hist?.[0]?.open?.length||0};
    summaries.push(line);
    console.log('pipeline',JSON.stringify(line));
    assert.equal(errors,0);
    if(i===seasons)break;
    for(const id of cls)delete G.players[id];
    G.draft=null;G.draftClass=[];apDirty();
    // Hold votes and domestic pro careers out of the school stress test.
    // Introduce a pair of teams every eight seasons, using the actual
    // school-opening plan and the roll-in of increased youth participation.
    if(options.expand&&[10,18,26,34,42].includes(i)){
      const cities=['울산','성남','청주','춘천','전주','목포','원주','제주','부천','포항'];
      for(let j=0;j<2;j++){
        const city=cities[G.teams.length-10], row=POP_CITY.find(r=>r[0]===city);
        assert.ok(row&&!G.teams.some(t=>t.city===city),'duplicate or absent city '+city);
        Object.assign(expInit(),{city,region:row[1],nick:'확장'+G.teams.length,market:1,parent:'모기업'});
        expAddTeam();
      }
      assert.equal(G.teams.length,clubs+2);
      amExpTopUp();
    }
    if(i===turn){
      popTrSet('dec');
      assert.equal(G.cfg.popTrNext,'dec','next winter setting');
      assert.equal(popTrMode(),options.mode,'current season must remain unchanged');
    }
    G.year++;
    G.day=dnum(G.year,1,1);popYear(y);G.cal=buildCalendar(G.year);
    DR_ELITE=1;try{makeDraftClass();}finally{DR_ELITE=0;}
    assert.equal(errors,0);
    if(G.amFill)assert.ok(Object.values(amRegions()).every(r=>r.active>=r.floor),'capacity');
  }
  if(turn){
    const before=summaries[turn-1], last=summaries.at(-1);
    console.log('Policy change',JSON.stringify({turn,atChange:before.n,end:last.n,after:summaries.slice(turn).reduce((v,r)=>v+r.off,0)}));
  }
  const sum=k=>summaries.reduce((n,r)=>n+r[k],0), low=k=>Math.min(...summaries.map(r=>r[k]));
  console.log('PASS school pipeline',options.mode,seasons,JSON.stringify({schools:low('n'),min:low('minN'),minB:low('minB'),minP:low('minP'),
    pitchers:low('P'),catchers:low('C'),infield:low('IF'),outfield:low('OF'),
    hs:low('hs'),un:low('un'),varsity:low('varsity'),margin:low('margin'),hsGames:sum('hsGames'),unGames:sum('unGames'),
    enrolled:sum('enroll'),returned:sum('returned'),open:sum('open'),off:sum('off')}));
  return;
}
if(options.full){
  G.cfg=G.cfg||{};G.cfg.popTr=options.mode;
  const first=start+Number(dobj(G.day).m>3);
  let seasons=0,director=null,requests=0;
  // Track supply in the receiving league. Domestic contracts exclude military
  // service and developmental slots. The second count is a snapshot of
  // healthy, present regulars (including imports), irrespective of first-team
  // assignment. Neither count is a request to change any roster decision.
  const rosters=[];
  function monthlySupply(d){
    if(d.d!==1||d.m<4||d.m>9)return;
    const before=count();
    for(const t of seaTeams(d.y)){
      const domestic=domPayOf(t.id).filter(p=>!p.ys);
      const active=playersOf(t.id).filter(p=>!p.ys&&healthy(p));
      const P=active.filter(p=>p.isP).length;
      rosters.push({m:d.m,club:t.id,dom:domestic.length,catchers:domestic.filter(p=>dplanG(p)==='C').length,P,B:active.length-P});
    }
    assert.equal(count(),before,'roster read used main RNG');
  }
  function reportPros(y){
    const H=G.history?.find(h=>h.y===y), gp=seasonG(), order=H?.order||[];
    const played=order.map(t=>t.w+t.l+t.t);
    assert.equal(order.length,seaTeams(y).length,'missing league standings '+y);
    assert.equal(rosters.length,6*order.length,'monthly roster samples '+y);
    const low=k=>Math.min(...rosters.map(r=>r[k]));
    console.log(y,'pro',JSON.stringify({clubs:order.length,scheduled:gp,games:played.reduce((a,b)=>a+b,0)/2,
      minGames:Math.min(...played),maxGames:Math.max(...played),samples:rosters.length,minDomestic:low('dom'),
      minCatchers:low('catchers'),minPitchers:low('P'),minFielders:low('B'),short:rosters.filter(r=>r.B<9||!r.P).length}));
    assert.ok(played.every(g=>g>=gp),'short regular season '+y);
    rosters.length=0;
  }
  // Check the January class before any international signing or withdrawal.
  // The last winter in this test belongs to the next, unplayed season.
  function returningSeniors(y){
    const schools=G.hs4?.years?.[y-HS4_COL_YEARS];
    if(!schools)return;
    const ids=new Set(G.draftClass), expected=new Set();
    for(const [hs,rows] of Object.entries(schools))for(const [id,,,un,,kind] of rows){
      if(kind!=='team')continue;
      const p=G.players[id];
      assert.ok(!expected.has(id)&&ids.has(id)&&p?.hs4School===hs&&p.school===un&&
        p.hs4Grad===y-HS4_COL_YEARS&&!p.hs4Campus,'unmatched college senior '+hs+' '+un+' '+id);
      expected.add(id);
    }
    console.log(y,'seniors',JSON.stringify({graduated:y-HS4_COL_YEARS,returned:expected.size}));
  }
  function reportPaths(y,picks){
    const through=picks.filter(r=>r.hs&&r.un&&!r.campus);
    for(const r of through){
      const row=hs4Rows(r.hs,y-HS4_COL_YEARS)?.find(x=>x[0]===r.id);
      assert.ok(row&&row[3]===r.un&&row[4]===y&&row[5]==='team','college draft link '+y+' '+r.id);
    }
    const signed=Object.values(G.schools).flatMap(s=>s.hso?.refs||[]).filter(r=>
      r.state==='met'&&r.outcome?.y===y&&r.outcome.tid===r.tid);
    const reports=signed.map(r=>{
      const pick=picks.find(p=>p.id===r.outcome.id&&p.t===r.tid);
      assert.ok(pick&&r.ob?.d<r.at,'interview to draft '+r.n);
      return {hs:r.sch,id:pick.id,n:pick.nm,t:tshort(r.tid,y),scout:r.ob.n,seen:dobj(r.ob.d),met:dobj(r.at),round:pick.rd};
    });
    const first=[];
    for(const [classYear,log] of Object.entries(G.dlog||{}))for(const p of log){
      const r=p.schoolRoute, d=r?.debut;
      if(d?.y!==y||!r.hs||!r.un||r.campus)continue;
      const gift=amSupportOf(G.schools[r.hs],y)?.debuts?.some(a=>a.id===p.id&&a.d===d.d)||false;
      first.push({hs:r.hs,un:r.un,id:p.id,n:p.nm,year:+classYear,round:p.rd,pick:tshort(p.t,+classYear),
        debuted:dobj(d.d),club:tshort(d.t,y),vs:tshort(d.opp,y),gift});
    }
    console.log(y,'paths',JSON.stringify({via:through.length,metPick:reports.length,debuts:first.length,
      credits:first.filter(r=>r.gift).length,interview:reports[0],alumnus:first.find(r=>r.gift)||first[0]}));
  }
  function runDirector(d){
    if(!director&&G.amFill&&d.d===3&&d.m<=6){
      const n=hsDirOpenings().find(n=>G.schools[n]?.fill&&G.teams.some(t=>amLocalReach(G.schools[n],t.id)));
      if(n){
        assert.equal(hsDirTake(n),'');
        director=n;
        console.log(G.year,'director',n,hsDir().bud);
      }
    }
    if(!director)return;
    const s=G.schools[director], j=hsDir();
    assert.ok(s&&j?.n===director&&Number.isFinite(j.bud)&&!amLocalRisk(director),'director school');
    if(d.d!==3||![3,9].includes(d.m))return;
    const key=d.m===3?'grant':'mentor', cost=AM_SUPPORT[key].cost;
    const t=amHomeClub(s);
    assert.equal(G.teams.filter(v=>amLocalReach(s,v.id)).length,1,'one home club only');
    if(t){
      const why=amAskWhy(director,key,t.id);
      if(why){console.log(G.year,'request',key,tshort(t.id),why);return;}
      const balance=j.bud, cash=t.cash, sales=hsdLgSum(j.lg).i.spo||0, rng=count();
      const result=amLocalAsk(director,key,t.id);
      assert.equal(count(),rng);
      const paid=amSupportOf(s)?.[key]?.tid===t.id;
      if(!result){
        requests++;
        assert.ok(amAskWhy(director,key,t.id),'duplicate request');
      }
      const credit=paid&&key==='grant'?cost:0;
      assert.ok(Math.abs(t.cash-cash+(paid?cost:0))<.01,'club debit');
      assert.ok(Math.abs(j.bud-balance-credit)<.01,'school account');
      assert.ok(Math.abs((hsdLgSum(j.lg).i.spo||0)-sales-credit)<.01,'director ledger');
      console.log(G.year,'request',key,tshort(t.id),result||(paid?'approved':'declined'),balance,j.bud);
      assert.ok(!G.teams.some(v=>v.id!==t.id&&!amAskWhy(director,key,v.id)),'fallback to another club');
    }
  }
  for(let i=0;G.year<first+options.full;i++){
    assert.ok(i<(options.full+1)*370,'season did not advance');
    const before=G.year;advance('day');const d=dobj(G.day);
    if(options.director)runDirector(d);
    monthlySupply(d);
    if(G.year!==before){
      checkRegistry();
      returningSeniors(G.year);
      const ids=new Set(),rosters=amRosters(G.year);
      for(const [n,r] of Object.entries(rosters)){
        if(amFillY(n)===G.year&&G.hsq?.fq?.[n+'#'+G.year]?.length===4)assert.ok(r.B.length>=HSI_FOUND_B&&r.P.length>=HSI_FOUND_P,'reserves '+n);
        assert.ok(r.B.length>=9&&r.P.length>=4&&r.B.length+r.P.length<=(r.lvl==='col'?44:48),'roster '+n);
        for(const u of [...r.B,...r.P]){assert.ok(!ids.has(u.id),'duplicate '+u.id);ids.add(u.id);}
      }
      console.log(G.year,'registration',JSON.stringify(G.amLife?.hist[0]||{total:Object.keys(G.schools).length}));
    }else if(d.m===12&&d.d===20&&G.amL?.y===G.year){
      const S=G.amL, T=S.tour.uc, p=amProPicks(G.year), all=amLocalPrograms();
      seasons++;
      assert.equal(S.y,first+seasons-1);
      reportPros(G.year);
      reportPaths(G.year,p);
      assert.ok(S.done&&T?.ch&&T.rd.length===3&&T.rd[0].length===4,'eight-team crown');
      assert.equal(Object.keys(colSt().P).length,AREA.flatMap(a=>a.un).length);
      for(const g of amRecaps(S))for(const k of ['a','h'])assert.equal(g.line[k].reduce((sum,v)=>sum+(+v||0),0),g[k+'s']);
      const invites=S.recaps?.invite||[];
      assert.equal(new Set(invites.map(x=>x.tid)).size,invites.length);
      for(const x of invites){
        const h=G.schools[x.a], c=colProg(x.h);
        assert.ok(h&&c&&x.senior.length<=20,'invalid invitation');
        for(const v of x.admitted||[])assert.ok(hs4Rows(x.a)?.some(r=>r[0]===v.id&&r[3]===x.h&&r[5]==='team'),'admission');
      }
      assert.equal(new Set(invites.flatMap(x=>[x.a,x.h])).size,2*invites.length);
      assert.ok(amRecaps(S).length<=2*AM_RECAP_KEEP+amCups().length+invites.length);
      const data=amCurrentPool();
      assert.ok(data&&data.y===G.year&&data.total>=data.slots&&data.picked===G.dlog?.[G.year]?.length,'draft pool '+JSON.stringify(data));
      assert.ok(data.varsity>=data.slots&&data.hs+data.un-data.campus===data.varsity&&data.varsity>data.pitchers&&data.pitchers>0,'not enough varsity prospects '+JSON.stringify(data));
      assert.ok(data.roles.P===data.pitchers&&Object.values(data.roles).reduce((v,k)=>v+k,0)===data.varsity,'role tally');
      console.log(G.year,'candidates',JSON.stringify(data));
      assert.equal(G.amKit?.y,G.year,'rookie gear');
      const gear=Object.values(G.amKit.club), schools=all.map(s=>amSupportOf(s)?.contract).filter(Boolean);
      const issued=hsoRound(schools.reduce((sum,z)=>sum+z.amt,0));
      assert.equal(issued,hsoRound(gear.reduce((sum,z)=>sum+z.hs+z.un,0)),'gear book');
      assert.ok(gear.length&&gear.every(z=>z.n>0&&z.ms>0)&&gear.some(z=>z.un>0),'no contract kits');
      console.log(G.year,'kits',JSON.stringify({issued,schools:schools.length,clubs:gear.length}));
      console.log(G.year,'office',JSON.stringify(officeReport()));
      console.log(G.year,'season',JSON.stringify({schools:checkRegistry(),games:[S.tot.hs.g,S.tot.col.g],crown:T.ch,
        invites:invites.length,admitted:invites.reduce((n,x)=>n+(x.admitted?.length||0),0),
        grants:all.filter(s=>amSupportOf(s)?.grant).length,visits:all.filter(s=>amSupportOf(s)?.mentor).length,
        picks:p.length,university:p.filter(r=>r.un&&!r.campus).length,general:p.filter(r=>r.campus).length,fromHighSchool:p.filter(r=>r.hs&&r.un&&!r.campus).length,
        debuts:Object.values(G.dlog||{}).flat().filter(k=>k.schoolRoute?.debut?.y===G.year).length,
        recaps:amRecaps(S).length,recapChars:JSON.stringify(S.recaps).length}));
    }
    assert.equal(errors,0);
  }
  assert.equal(seasons,options.full);
  if(options.director)assert.ok(director&&requests,'no director or grant applications yet');
}else{
  // A real-roster career may begin in the previous December. Start reviews in
  // the first playable season. popYear takes the season that just ended.
  if(dobj(G.day).m>3)G.year++;
  G.day=dnum(G.year,1,1);
  schList();G.amU={yr:G.year,L:{}};G.f29=null;amFillOpen(G.year-1);
  const baseline=JSON.stringify(G),result={};
  // Old -> new: demographic change no longer creates arbitrary churn in a
  // steady .500 region. Verify restoration by reversing the population trend.
  for(const mode of ['dec','flat','grow','boom','recovery']){
    G=JSON.parse(baseline);amNewSync();G.cfg=G.cfg||{};G.cfg.popTr=mode==='recovery'?'dec':mode;
    const init=checkRegistry(),begin=count(),series=[init];
    let reopened=0,opened=0,paused=0;
    for(let i=0;i<(options.supply?120:60);i++){
      G.day=dnum(G.year,9,1);
      const S=amNewSeason(G.year,true);
      // Keep the same .500 record in each region to isolate demand.
      for(const [group] of amGroups())for(const row of Object.values(S.rec[group])){
        row[0]=row[1]=7;row[3]=row[4]=65;S.tot.hs.g+=7;
      }
      amLocalReview(S);
      if(mode==='recovery'&&i===20){popTrSet('boom');assert.equal(popTrMode(),'dec');}
      G.year++;G.day=dnum(G.year,1,1);
      popYear(G.year-1);
      if(mode==='recovery'&&i>=20)assert.equal(popTrMode(),'boom');
      const row=amLocalWinter(G.year);
      assert.ok(row.open.length<=3&&row.off.length<=3,'annual cap');
      assert.equal(row.total,checkRegistry());
      assert.equal(row.total,series.at(-1)+row.open.length-row.off.length);
      reopened+=row.open.filter(x=>x.back).length;
      opened+=row.open.length;paused+=row.off.length;series.push(row.total);
      amFClean(G.year);
      const regs=Object.values(amRegions());
      assert.ok(regs.every(r=>r.active>=r.floor&&r.places>=r.floor),'regional floor '+mode);
      assert.ok(row.total>=92&&amGroups().flatMap(x=>x[1]).length===row.total,'unassigned school');
      assert.equal(new Set(amGroups().map(x=>x[0])).size,amGroups().length,'duplicate division name');
      assert.equal(amScale(false),1,'local reviews should never change the basic intake');
      if(options.supply&&[10,30,60,120].includes(i+1))checkSupply(mode,i+1);
    }
    const areas=Object.values(amRegions()), sum=k=>areas.reduce((v,r)=>v+r[k],0);
    const pop=+((sum('pop')/sum('pop0')-1)*100).toFixed(1), fans=+((sum('fans')/sum('fans0')-1)*100).toFixed(1);
    result[mode]={decades:series.filter((_,i)=>i%10===0),opened,reopened,paused,pop,fans,draws:count()-begin};
    console.log(mode,JSON.stringify(result[mode]));
    assert.equal(result[mode].draws,0,'population policy consumed the main RNG');
  }
  assert.ok(result.dec.decades.at(-1)<result.dec.decades[0],'decline must reduce enrollment');
  assert.ok(result.boom.decades.at(-1)>result.boom.decades[0],'growth must expand enrollment');
  assert.ok(result.dec.decades.at(-1)<result.flat.decades.at(-1)&&result.flat.decades.at(-1)<result.boom.decades.at(-1));
  assert.ok(Object.values(result).some(r=>r.reopened>0),'restorations');
  assert.ok(result.recovery.reopened>0&&result.recovery.decades[6]>result.recovery.decades[2],'a boom restores paused teams after decline');
  assert.ok(result.dec.decades[6]>=92&&result.grow.decades[6]>=125&&result.boom.decades[6]>result.grow.decades[6],'60 year participation range');
}
assert.equal(errors,0);
console.log('PASS regional baseball',options.full?'full seasons':'population scenarios');
`);
run(math,assert,()=>draws,{referrals:process.env.REFERRALS==='1',expand:process.env.PIPE_EXPAND==='1',pipeline:Number(process.env.PIPE_YEARS||0),declineAfter:Number(process.env.PIPE_DECLINE_AFTER||0),finalDraft:process.env.FINAL_DRAFT==='1',supply:process.env.SUPPLY==='1',office:process.env.OFFICE==='1',full:Number(process.env.FULL_YEARS||0),mode:process.env.MODE||'grow',director:process.env.DIRECTOR==='1',invites:process.env.INVITES==='1',seed:process.env.SEED||'12'});
