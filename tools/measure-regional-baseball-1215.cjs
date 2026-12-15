/* Population sensitivity with identical school records. This isolates the
   enrollment policy, not a forecast of full baseball seasons.
   FULL_YEARS=7 (optional MODE=dec, SEED=12) runs a real spectator league.
   DIRECTOR=1 takes a job at a new school once those teams enter the league.
   INVITES=1 with SEED=18, 57, 91, 14 or 5 compares student choices in paired trials.
   OFFICE=1 follows every high school for twelve months on the same calendar. */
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
  const partners=amLocalPrograms(), noClub=[], training={}, roles={}, help={}, focus={};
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
    if(home)assert.equal(teamArea(home.id),s.area,'home area for '+s.n);
    for(const k of Object.keys(AM_SUPPORT)){
      if(x?.[k])assert.equal(home?.id,x[k].tid,'nonlocal funding '+s.n);
      const asked=x?.asks?.[k]||[];
      assert.ok(asked.length<=1&&asked.every(id=>id===home?.id),'fallback '+s.n);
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
  return {plans:schools.length,members,conversations,focus,staff:staff.size,students:students.size,roles,training,help,camps,deficit,
    avgFees:Math.round(tuition/schools.length),gifts,film,noClub:noClub.length,games,cancelled,observed:watched.size,offers:us.length,signed:signed.length};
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
newGame(0,{real:true});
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
if(options.full){
  G.cfg=G.cfg||{};G.cfg.popTr=options.mode;
  const first=start+Number(dobj(G.day).m>3);
  let seasons=0,director=null,requests=0;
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
    if(G.year!==before){
      checkRegistry();
      const ids=new Set(),rosters=amRosters(G.year);
      for(const [n,r] of Object.entries(rosters)){
        assert.ok(r.B.length>=9&&r.P.length>=4&&r.B.length+r.P.length<=(r.lvl==='col'?44:48),'roster '+n);
        for(const u of [...r.B,...r.P]){assert.ok(!ids.has(u.id),'duplicate '+u.id);ids.add(u.id);}
      }
      console.log(G.year,'registration',JSON.stringify(G.amLife?.hist[0]||{total:Object.keys(G.schools).length}));
    }else if(d.m===12&&d.d===20&&G.amL?.y===G.year){
      const S=G.amL, T=S.tour.uc, p=amProPicks(G.year), all=amLocalPrograms();
      seasons++;
      assert.equal(S.y,first+seasons-1);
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
  for(const mode of ['dec','flat','grow','boom']){
    G=JSON.parse(baseline);amNewSync();G.cfg=G.cfg||{};G.cfg.popTr=mode;
    const init=checkRegistry(),begin=count(),series=[init];
    let reopened=0,opened=0,paused=0;
    for(let i=0;i<60;i++){
      G.day=dnum(G.year,9,1);
      const S=amNewSeason(G.year,true);
      // Keep the same .500 record in each region to isolate demand.
      for(const [group] of amGroups())for(const row of Object.values(S.rec[group])){
        row[0]=row[1]=7;row[3]=row[4]=65;S.tot.hs.g+=7;
      }
      amLocalReview(S);G.year++;G.day=dnum(G.year,1,1);
      popYear(G.year-1);
      const row=amLocalWinter(G.year);
      assert.ok(row.open.length<=3&&row.off.length<=3,'annual cap');
      assert.equal(row.total,checkRegistry());
      assert.equal(row.total,series.at(-1)+row.open.length-row.off.length);
      reopened+=row.open.filter(x=>x.back).length;
      opened+=row.open.length;paused+=row.off.length;series.push(row.total);
      amFClean(G.year);
    }
    result[mode]={decades:series.filter((_,i)=>i%10===0),opened,reopened,paused,draws:count()-begin};
    console.log(mode,JSON.stringify(result[mode]));
    assert.equal(result[mode].draws,0,'population policy consumed the main RNG');
  }
  assert.ok(result.dec.decades.at(-1)<result.dec.decades[0],'decline must reduce enrollment');
  assert.ok(result.boom.decades.at(-1)>result.boom.decades[0],'growth must expand enrollment');
  assert.ok(result.dec.decades.at(-1)<result.flat.decades.at(-1)&&result.flat.decades.at(-1)<result.boom.decades.at(-1));
  assert.ok(Object.values(result).some(r=>r.reopened>0),'restorations');
}
assert.equal(errors,0);
console.log('PASS regional baseball',options.full?'full seasons':'population scenarios');
`);
run(math,assert,()=>draws,{office:process.env.OFFICE==='1',full:Number(process.env.FULL_YEARS||0),mode:process.env.MODE||'grow',director:process.env.DIRECTOR==='1',invites:process.env.INVITES==='1',seed:process.env.SEED||'12'});
