'use strict';
// Run measure-longrun-1212.cjs with --extension tools/lib/club-ai-season-1214.js
// once per engine on the same seeds. Pass the two reports to this script.
// For a paired test within each league, use the current engine twice with
// CLUB_AI_GROUP=odd and CLUB_AI_GROUP=even, then pass --mixed odd.json even.json.
// Use --user with two runs of --extension tools/lib/club-ai-user-1214.js
// for the active user scenario. Match employers on opening day and also
// show all opening seats so job changes cannot silently bias the comparison.
// The group override is confined to the test extension. No edits to ratings,
// funds, standings, calendar, roster eligibility or the game simulation.
const fs=require('node:fs'), assert=require('node:assert/strict');
const mixed=process.argv.includes('--mixed'), user=process.argv.includes('--user');
assert(!(mixed&&user),'Specify one mode');
const files=process.argv.slice(2).filter(x=>x!=='--mixed'&&x!=='--user');
assert.equal(files.length,2,'Expected two completed season reports');
const sum=a=>a.reduce((s,v)=>s+v,0);
const round=x=>Number.isFinite(x)?+x.toFixed(3):null;
const mean=(a,f)=>round(sum(a.map(f))/a.length);
const key=t=>[t.seed,t.year,t.tid].join('/');
const core=c=>[...Object.values(c.bat),...c.sp,...c.rp.slice(0,4)];
function read(file){
  const result=JSON.parse(fs.readFileSync(file,'utf8'));
  assert(result.complete,'Incomplete report '+file);
  const seasons=[], years=[], pools=[];
  if(result.seeds)assert.deepEqual(result.runs.map(r=>r.seed),result.seeds,'Missing or reordered seeds');
  let noEmployer=0;
  for(const run of result.runs||[result]){
    assert(run.complete&&run.rows.length,'Missing seed '+run.seed);
    assert.equal(run.engineWarnings?.length||0,0,'Inspect engine warnings for seed '+run.seed);
    if(result.seasons)assert.equal(run.rows.length,result.seasons,'Incomplete career for seed '+run.seed);
    for(const [i,r] of run.rows.entries()){
      assert.equal(r.year,run.initialYear+i,'Nonconsecutive seasons');
      assert.equal(Object.keys(r.warnings||{}).length,0,'Inspect warnings for '+run.seed+'/'+r.year);
      years.push(run.seed+'/'+r.year);
    }
    if(user){
      assert(run.rows[0].extension?.draft>0,'User did not choose founding picks');
      for(const r of run.rows){
        const s=r.extension;
        if(s?.opening==null){ noEmployer++; continue; }
        assert.equal(s.soft,false);
        const record=r.regular.teams.find(t=>t.tid===s.opening);
        seasons.push({seed:run.seed,year:r.year,tid:s.opening,group:'all',hard:s.hard,
          yearOne:r.year===run.initialYear,wins:record.w,losses:record.l,first:record.rank===1,
          topFive:record.rank<=5,champion:r.champion===s.opening,rank:record.rank,stats:s});
      }
      continue;
    }
    const snapshots=run.rows.flatMap(r=>r.extension.snap);
    assert(snapshots.every((s,i)=>!i||s.day>snapshots[i-1].day),'Unordered snapshots');
    for(const r of run.rows){
      const {group='all',snap,moves,pool,actions}=r.extension;
      if(pool)pools.push({pool,actions,contracts:r.fa.contracts});
      assert(snap.length&&snap.every(s=>!s.soft&&s.hard===snap[0].hard),'Expected non-easy season snapshots');
      const users=new Set([...snap,...moves].map(s=>s.user));
      for(const record of r.regular.teams){
        const tid=record.tid;
        if(users.has(tid))continue;
        const clubs=snap.map(s=>s.clubs.find(c=>c.tid===tid));
        if(clubs.some(c=>!c))continue;
        const fin=r.finance.teams.find(t=>t.id===tid);
        const recruits=[];
        for(const m of moves){
          if(m.to!==tid||m.from===tid||!['FA','트레이드','무적 영입','외국인'].includes(m.type))continue;
          const next=snapshots.find(s=>s.day>m.day);
          const c=next?.clubs.find(t=>t.tid===tid);
          if(!c||next.user===tid)continue;
          recruits.push({type:m.type,regular:core(c).some(p=>p[0]===m.id),
            veteran:m.age>=27&&(c.pl==='win'||c.lv===2)});
        }
        // Count only same-day, consecutive release/sign pairs of known regular
        // imports in season. A drop in raw rating can include an injury cover.
        const imports=new Set(clubs.flatMap(c=>c.foreign.filter(q=>q[4]==='용병').map(q=>q[0])));
        const swaps=[],healthySwaps=[];
        let healthKnown=true;
        for(let i=1;i<moves.length;i++){
          const old=moves[i-1], next=moves[i];
          if(old.type==='방출'&&old.from===tid&&imports.has(old.id)&&next.to===tid&&
            next.type==='외국인'&&old.day===next.day&&old.day>=snap[0].day&&old.day<=snap.at(-1).day){
            swaps.push(next.o-old.o);
            if(typeof old.injured!=='boolean'||typeof old.temporary!=='boolean'||
               typeof next.temporary!=='boolean')healthKnown=false;
            if(old.injured===false&&!old.temporary&&!next.temporary&&next.foreign==='용병')healthySwaps.push(next.o-old.o);
          }
        }
        seasons.push({seed:run.seed,year:r.year,tid,group,hard:snap[0].hard,
          yearOne:r.year===run.initialYear,wins:record.w,losses:record.l,first:record.rank===1,
          topFive:record.rank<=5,champion:r.champion===tid,cash:fin.cash,cap:fin.capRatio,
          debt:fin.debt,net:fin.settlement?.net,tax:fin.settlement?.tax,
          opening:clubs[0].rating,rating:mean(clubs,c=>c.rating),plan:clubs[0].pl,
          openingCap:clubs[0].cap/fin.cap,winNow:clubs[0].lv===2||clubs[0].pl==='win',
          underused:clubs[0].cash>=3000&&clubs[0].cap<.8*fin.cap,
          starters:mean(clubs,c=>c.sp.filter(p=>p[4]).length),
          bats:mean(clubs,c=>sum(Object.values(c.bat).map(p=>p[3]))/9),
          rotation:mean(clubs,c=>sum(c.sp.map(p=>p[3]))/Math.max(5,c.sp.length)),
          bullpen:mean(clubs,c=>sum(c.rp.slice(0,4).map(p=>p[3]))/4),
          actions:r.extension.actions?.filter(x=>x.tid===tid).map(x=>({...x,
            market:[run.seed,r.year,x.id].join('/'),
            won:x.kind==='raise'&&r.fa.contracts.some(c=>c.id===x.id&&c.to===tid&&c.day>=x.day)})),
          recruits,swaps,healthySwaps:healthKnown?healthySwaps:null});
      }
    }
  }
  assert.equal(new Set(seasons.map(key)).size,seasons.length,'Duplicate team-seasons');
  return {seasons,years:years.sort(),noEmployer,engine:result.engineSha256,team:result.team,pools};
}
function payroll(g){
  return {n:g.length,opening:mean(g,t=>t.openingCap),closing:mean(g,t=>t.cap),
    under70:g.filter(t=>t.cap<.7).length,under80:g.filter(t=>t.cap<.8).length,
    aboveCap:g.filter(t=>t.cap>1).length,negativeCash:g.filter(t=>t.cash<0).length};
}
// The whole market has a different denominator from matched team-seasons.
// Freeze the class at opening, count one player per winter and exclude offers
// from a human employer at the time of the bid. Retain every other club.
function auction(run){
  if(!run.pools.length||run.pools.length!==run.years.length)return;
  const players=run.pools.flatMap(({pool,actions,contracts})=>pool.map(p=>{
    const raises=actions.filter(x=>x.kind==='raise'&&x.id===p.id);
    const repeat=raises.filter(x=>x.again);
    const won=repeat.some(x=>contracts.some(c=>c.id===p.id&&c.to===x.tid&&c.day>=x.day));
    return {...p,raises,repeat,won};
  }));
  function counts(group){
    const events=group.flatMap(p=>p.raises);
    const count=via=>events.filter(x=>x.via===via).length;
    return {available:group.length,raised:group.filter(p=>p.raises.length).length,
      raisedAgain:group.filter(p=>p.repeat.length).length,wonAfterRepeat:group.filter(p=>p.won).length,
      daily:count('daily'),report:count('report'),final:count('final')};
  }
  return {all:counts(players),impact:counts(players.filter(p=>p.impact)),elite:counts(players.filter(p=>p.elite))};
}
function activity(a){
  if(!a.length||!a.every(t=>t.actions))return;
  const events=a.flatMap(t=>t.actions);
  const all=kind=>events.filter(x=>x.kind===kind);
  const count=(items,p)=>items.filter(p).length;
  const distinct=items=>new Set(items.map(x=>x.market)).size;
  const raised=all('raise'), impact=raised.filter(x=>x.impact), reBid=impact.filter(x=>x.again);
  const kept=all('retain'), added=all('young'), opportunities=all('upgrade');
  return {
    allocations:all('allocate').length,payrollMoved:sum(all('allocate').map(x=>x.moved)),
    springSigned:sum(all('spring').map(x=>x.signed)),
    auditedPayments:all('paid').length,bonusAdjusted:count(all('paid'),x=>x.shift>0),
    shiftedToSalary:sum(all('paid').map(x=>x.shift)),
    international:all('inquiry').length,fullRosterInquiries:count(all('inquiry'),x=>x.full),
    targetedUpgrades:opportunities.length,immediateSwaps:count(opportunities,x=>x.signed),
    inSeasonSwaps:count(opportunities,x=>x.signed&&x.season),
    earlyTalks:kept.length,earlySigned:count(kept,x=>x.signed),
    raises:raised.length,impactRaises:impact.length,impactPlayers:distinct(impact),
    dailyRaises:count(impact,x=>x.via==='daily'),reportRaises:count(impact,x=>x.via==='report'),
    finalRaises:count(impact,x=>x.via==='final'),
    matchedLonger:count(impact,x=>x.via==='daily'&&x.longer),
    wonAfterLonger:distinct(impact.filter(x=>x.via==='daily'&&x.longer&&x.won)),
    eliteRaises:count(impact,x=>x.elite),elitePlayers:distinct(impact.filter(x=>x.elite)),
    repeatBids:reBid.length,impactWonAfterRepeat:distinct(reBid.filter(x=>x.won)),
    youngReleased:added.length,belowBarClaims:count(added,x=>x.claim&&x.prospect),
    weeklyFreeSignings:count(added,x=>!x.claim&&x.prospect)
  };
}
function report(a){
  const wins=sum(a.map(t=>t.wins)), losses=sum(a.map(t=>t.losses));
  const stats={teamSeasons:a.length,wins,losses,winRate:round(wins/(wins+losses)),
    topFive:a.filter(t=>t.topFive).length,first:a.filter(t=>t.first).length,titles:a.filter(t=>t.champion).length,
  };
  if(user)return {...stats,rank:mean(a,t=>t.rank),draft:sum(a.map(t=>t.stats.draft)),
    imports:sum(a.map(t=>t.stats.imports)),won:sum(a.map(t=>t.stats.won)),faBids:sum(a.map(t=>t.stats.offers)),
    tradeBids:sum(a.map(t=>t.stats.tradeBids||0)),trades:sum(a.map(t=>t.stats.trades||0))};
  const hires=a.flatMap(t=>t.recruits), swaps=a.flatMap(t=>t.swaps);
  Object.assign(stats,{opening:mean(a,t=>t.opening),rating:mean(a,t=>t.rating),bat:mean(a,t=>t.bats),
    rotation:mean(a,t=>t.rotation),bullpen:mean(a,t=>t.bullpen),
    importStarters:mean(a,t=>t.starters),capRatio:mean(a,t=>t.cap),
    aboveCap:a.filter(t=>t.cap>1).length,negativeCash:a.filter(t=>t.cash<0).length,
    openingCap:mean(a,t=>t.openingCap),under70:a.filter(t=>t.cap<.7).length,
    under80:a.filter(t=>t.cap<.8).length,atLeast90:a.filter(t=>t.cap>=.9).length,
    swaps:swaps.length,down5:swaps.filter(x=>x<=-5).length,swapGain:mean(swaps,x=>x)});
  // End-of-season cash is a balance, distinct from this season's profit/loss.
  const settled=a.filter(t=>Number.isFinite(t.net)&&Number.isFinite(t.tax));
  stats.finance={settled:settled.length,net:mean(settled,t=>t.net),
    losses:settled.filter(t=>t.net<0).length,tax:sum(settled.map(t=>t.tax)),
    inDebt:a.filter(t=>t.debt>0).length};
  stats.activity=activity(a);
  stats.winNow=payroll(a.filter(t=>t.winNow));
  stats.next=payroll(a.filter(t=>t.plan==='next'));
  stats.roomAtOpening=payroll(a.filter(t=>t.underused));
  if(a.length&&a.every(t=>t.healthySwaps)){
    const healthy=a.flatMap(t=>t.healthySwaps);
    stats.healthySwaps={count:healthy.length,down5:healthy.filter(x=>x<=-5).length,gain:mean(healthy,x=>x)};
  }
  for(const key of ['FA','트레이드','무적 영입','외국인']){
    const group=hires.filter(m=>m.type===key), winVets=group.filter(m=>m.veteran);
    stats[key]={count:group.length,regulars:group.filter(m=>m.regular).length,
      share:mean(group,m=>+m.regular),winVets:winVets.length,winVetShare:mean(winVets,m=>+m.regular)};
  }
  return stats;
}
const [aRun,bRun]=files.map(read);
assert.deepEqual(aRun.years,bRun.years,'Use identical seeds and years in both reports');
assert.equal(aRun.team,bRun.team,'Different initial user clubs');
if(mixed)assert.equal(aRun.engine,bRun.engine,'Use the same engine and extension on both sides');
const left=aRun.seasons, right=bRun.seasons, control=[], policy=[];
const index=new Map(right.map(t=>[key(t),t]));
for(const a of left){
  const b=index.get(key(a));
  if(!b)continue; // Exclude clubs run by the human in either assignment.
  assert.equal(a.hard,b.hard,'Unmatched difficulty');
  if(user)assert.equal(a.stats.trades!=null,b.stats.trades!=null,'Unmatched user strategy');
  if(mixed){
    assert.deepEqual([a.group,b.group].sort(),['even','odd']);
    const enabled=a.tid%2===(a.group==='odd'?1:0);
    policy.push(enabled?a:b);
    control.push(enabled?b:a);
  }else{
    assert(a.group==='all'&&b.group==='all','Pass --mixed for split leagues');
    control.push(a); policy.push(b);
  }
}
assert(control.length,'No matching team-seasons');
const bySeed=[...new Set(control.map(t=>t.seed))].map(seed=>{
  const group=l=>l.filter(t=>t.seed===seed), a=report(group(control)), b=report(group(policy));
  return {seed,n:a.teamSeasons,controlWins:a.wins,policyWins:b.wins,controlTitles:a.titles,
    policyTitles:b.titles,...(user?{}:{deltaRating:round(b.rating-a.rating)})};
});
const later=a=>a.filter(t=>!t.yearOne);
const afterWinter=l=>{const r=report(later(l));return {n:r.teamSeasons,winRate:r.winRate,titles:r.titles,rating:r.rating,capRatio:r.capRatio};};
// A club can change direction after a good year. For an additional
// like-for-like payroll comparison, show only pairs sharing the stated aim.
// These are descriptive subgroups, never the basis of the standings test.
function sharedAim(test){
  const keep=control.map((t,i)=>test(t)&&test(policy[i]));
  const summaries=list=>payroll(list.filter((t,i)=>keep[i]));
  return {control:summaries(control),policy:summaries(policy)};
}
console.log(JSON.stringify({mixed,user,seasonsPerRun:aRun.years.length,matched:control.length,
  ...(user?{}:{sharedAim:{winNow:sharedAim(t=>t.winNow),next:sharedAim(t=>t.plan==='next')}}),
  excluded:[left.length+aRun.noEmployer-control.length,right.length+bRun.noEmployer-policy.length],
  control:report(control),policy:report(policy),bySeed,
  ...(!mixed&&!user&&aRun.pools.length&&bRun.pools.length?{auctions:{control:auction(aRun),policy:auction(bRun)}}:{}),
  ...(user?{allEmployers:{control:report(left),policy:report(right),unemployed:[aRun.noEmployer,bRun.noEmployer]}}:{}),
  afterFirstWinter:{control:afterWinter(control),policy:afterWinter(policy)}},null,2));
