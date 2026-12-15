/* Population sensitivity with identical school records. This isolates the
   enrollment policy, not a forecast of full baseball seasons.
   FULL_YEARS=7 (optional MODE=dec, SEED=12) runs a real spectator league.
   DIRECTOR=1 takes a job at a new school once those teams enter the league.
   INVITES=1 with SEED=18, 57, 91, 14 or 5 compares student choices in paired trials. */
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
if(options.invites){
  // Controlled pairings and a fixed selection of high school draft picks keep
  // the test focused on the college choice, with identical games in both arms.
  newGame(6);fdStart();fdAdvance(false);
  for(let guard=0;G.fd&&!G.fd.done&&guard<500;guard++)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
  schList();if(!G.amU?.yr)amBoot(G.year);
  const y=G.year;G.day=dnum(y,3,1);amCollegeOpen(y);
  for(const t of G.teams){
    const order=s=>u01('mini_'+options.seed,s.n);
    const list=amLocalPrograms().filter(s=>!s.local&&amLocalReach(s,t.id))
      .sort((a,b)=>amLocalReach(b,t.id)-amLocalReach(a,t.id)||order(a)-order(b));
    const pair=[list.find(s=>G.schools[s.n]),list.find(s=>colProg(s.n))];
    assert.ok(pair.every(Boolean));
    for(const school of pair)school.local={y:y-1,grant:{tid:t.id,d:dnum(y-1,10,5)}};
  }
  const S=G.amL=amNewSeason(y,true);
  assert.equal(amInviteDay(S,G.day),G.teams.length);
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
  delete S.recaps.invite;
  hs4Finish(d,new Set());
  const control=students();
  G=JSON.parse(snapshot);amNewSync();
  hs4Finish(d,new Set());
  const actual=students();
  assert.equal(count(),before);
  assert.deepEqual([...actual.keys()].sort(),[...control.keys()].sort(),'selection order or capacity changed');
  let admitted=0,changed=0;
  for(const g of G.amL.recaps.invite)for(const p of g.admitted||[]){
    assert.equal(actual.get(p.id),g.h);
    admitted++;
    if(control.get(p.id)!==g.h)changed++;
  }
  console.log('PASS invitations',JSON.stringify({seed:options.seed,games:games.length,
    seniors:games.reduce((n,g)=>n+g.senior.length,0),admitted,changed}));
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
    const clubs=G.teams.filter(t=>amLocalReach(s,t.id)).sort((a,b)=>amLocalReach(s,b.id)-amLocalReach(s,a.id));
    for(const t of clubs){
      if(amAskWhy(director,key,t.id))continue;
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
      if(paid)break;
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
run(math,assert,()=>draws,{full:Number(process.env.FULL_YEARS||0),mode:process.env.MODE||'grow',director:process.env.DIRECTOR==='1',invites:process.env.INVITES==='1',seed:process.env.SEED||'12'});
