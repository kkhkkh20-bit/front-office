/* Report completed seasons measured with observe-finance-1214.js. All money
   in millions of won. Use the actual payroll snapshot at settlement, before
   the roster changes in winter. FA contracts are the winter AFTER that year,
   so deflate annual guarantees against the year in which they count.
   node tools/report-finance-1214.cjs BEFORE.json [AFTER.json] > comparison.json */
'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict');
const files=process.argv.slice(2);
assert.ok(files.length===1||files.length===2,'expected 1 or 2 longrun reports');
const input=files.map(file=>JSON.parse(fs.readFileSync(file,'utf8')));
if(input.length===2){
  for(const k of ['seeds','seasons','team'])assert.deepEqual(input[0][k],input[1][k],'different '+k);
}
const round=n=>Math.round(n*100)/100;
const sum=a=>a.reduce((n,x)=>n+x,0);
const pick=(rows,f)=>rows.map(f).filter(Number.isFinite);
const mean=(rows,f)=>{const a=pick(rows,f);return a.length?round(sum(a)/a.length):null;};
const q=(rows,f,p=.5)=>{
  const a=pick(rows,f).sort((a,b)=>a-b);
  if(!a.length)return null;
  const i=(a.length-1)*p, t=i%1;
  return round(a[Math.floor(i)]*(1-t)+a[Math.ceil(i)]*t);
};
const group=(rows,key,fn)=>Object.fromEntries([...new Set(rows.map(key))].map(k=>[k,fn(rows.filter(x=>key(x)===k))]));
const count=(rows,f)=>rows.filter(f).length;
const amount=(entries,re)=>sum(entries.filter(([l])=>re.test(l)).map(x=>x[1]));
function clubStats(rows){
  const pay=rows.filter(x=>x.used);
  return {
    observations:rows.length,withBudget:pay.length,delegated:count(rows,x=>x.user),
    // The game displays whole millions. Keep raw negatives too, including
    // fractional carry-over from sharing and loan instalments.
    negative:count(rows,x=>x.cash<0),negativeRaw:count(rows,x=>x.rawCash<0),
    roundsToZero:count(rows,x=>x.rawCash<0&&x.cash===0),belowMinus30:count(rows,x=>x.cash< -3000),shortfall:sum(rows.map(x=>Math.max(0,-x.cash))),
    consecutive:count(rows,x=>x.streak>1),longest:Math.max(0,...rows.map(x=>x.streak)),
    cashMin:q(rows,x=>x.cash,0),cashMedian:q(rows,x=>x.cash),cashP90:q(rows,x=>x.cash,.9),
    hasLoans:count(rows,x=>x.debt>0),debtMean:mean(rows,x=>x.debt),revenueMean:mean(rows,x=>x.own),outlayMean:mean(rows,x=>x.outlay),
    incomeMedian:q(rows,x=>x.own),highDebt:count(rows,x=>x.debt>x.own*.35),titles:count(rows,x=>x.won),
    penalized:count(rows,x=>x.penalty),cashZero:count(rows,x=>x.cash===0),supportAtLimit:count(rows,x=>x.limit>0&&x.support>=x.limit),
    supportMean:mean(rows,x=>x.support),almostAllSupport:count(rows,x=>x.limit>0&&x.support>=.9*x.limit),
    rightsMean:mean(rows,x=>x.rights),rightsMin:q(rows,x=>x.rights,0),rightsMax:q(rows,x=>x.rights,1),
    payMeanPct:mean(pay,x=>100*x.ratio),payMedianPct:q(pay,x=>100*x.ratio),payMinPct:q(pay,x=>100*x.ratio,0),
    openingDomesticMean:mean(rows,x=>x.domestic),openingDomesticReal:mean(rows,x=>x.realDomestic),
    openingRealTotal:mean(rows,x=>x.realPayroll),openingRoster:mean(rows,x=>x.roster),
    openingTotalPerPlayer:mean(rows,x=>x.realPayroll/x.roster),rankMean:mean(rows,x=>x.rank),
    near90:count(pay,x=>x.ratio>=.9),below50:count(pay,x=>x.ratio<.5),overCap:count(pay,x=>x.ratio>1),
    taxed:count(rows,x=>x.tax>0),tax:sum(rows.map(x=>x.tax)),floorFees:count(rows,x=>x.fee>0),fee:sum(rows.map(x=>x.fee)),
    // Settlement's cut/cover threshold is strict (< -100). Report every
    // smaller shortfall and the full amount as separate diagnostics.
    exceeded:count(pay,x=>x.over.length),byBudget:Object.fromEntries(['s','p','o'].map(k=>[k,count(pay,x=>x.over.includes(k))])),
    anyOver:count(pay,x=>x.overValue>0),overValue:sum(pay.map(x=>x.overValue)),
    anyByBudget:Object.fromEntries(['s','p','o'].map(k=>[k,count(pay,x=>x.deficit[k]>0)])),
    totalByBudget:Object.fromEntries(['s','p','o'].map(k=>[k,sum(pay.map(x=>x.deficit[k]))]))
  };
}
function deals(rows){
  return {contracts:rows.length,moves:count(rows,x=>x.to!==x.from),average:mean(rows,x=>x.aav),median:q(rows,x=>x.aav),
    p90:q(rows,x=>x.aav,.9),max:q(rows,x=>x.aav,1),realMean:mean(rows,x=>x.real),realMedian:q(rows,x=>x.real),realP90:q(rows,x=>x.real,.9),
    shareOfCapMeanPct:mean(rows,x=>100*x.aav/x.cap),shareOfCapMaxPct:q(rows,x=>100*x.aav/x.cap,1)};
}
// The winter observer can already see the frozen price base for 2029+.
// ecoCap still uses the applicable year's own fixed cap through 2028.
// Apply the same rule to opening pay and the next year's FA contracts.
const priceIndex=(year,cap,frozen)=>Math.max(1,(year<=2028?cap:(frozen??15873))/14397);
function summarize(report){
  const teams=[],markets=[],seasons=[],warnings=[];
  for(const run of report.runs){
    assert.ok(run.complete&&run.rows.length===report.seasons,'incomplete run '+run.seed);
    const prev=new Map(),seed=run.seed;
    warnings.push(...(run.engineWarnings||[]));
    for(const season of run.rows){
      const {year,finance,extension:{books,decision,eco},fa}=season, cap=finance.teams[0].cap;
      const price=priceIndex(year,cap,eco);
      assert.ok(fa?.closed&&Number.isFinite(price)&&price>0&&books.length>0,'missing data '+seed+' '+year);
      const d=decision?.y===year+1?decision:null;
      const following=run.rows.find(r=>r.year===year+1);
      const contractCap=following?.finance.teams[0].cap??(year===2026?15117:year===2027?15873:Math.round(cap*(1+(d?.fin||0))));
      const contractPrice=priceIndex(year+1,contractCap,eco);
      // Opening salaries are independent of winter FA eligibility or the
      // top-40 rules. Track real payroll and roster size together. Measure
      // differences within each actual season before pooling different seeds.
      const opening=season.opening.teams, regular=season.regular.teams;
      const shares=opening.map(t=>100*t.capPayroll/cap);
      const wins=regular.filter(t=>t.w+t.l).map(t=>100*t.w/(t.w+t.l));
      assert.ok(shares.length&&wins.length&&shares.every(Number.isFinite),'opening and standings');
      const spread=a=>Math.max(...a)-Math.min(...a);
      seasons.push({seed,year,cap,price,paySpread:spread(shares),winSpread:spread(wins),held:!!d?.held,raise:d?.fin||0,brake:d?.brake?.reason??(d?.brake?'legacy':null),
        entrants:fa.players,champion:season.champion});
      for(const {id,user,book:f,spent} of books){
        const club=finance.teams.find(t=>t.id===id), used=spent?.y===year?spent:null;
        assert.ok(club&&club.cap===cap&&Number.isFinite(f.cash)&&Number.isFinite(f.ownRev),'missing ledger');
        const cash=Math.round(f.cash), prevRow=prev.get(id);
        const streak=cash>=0?0:prevRow?.year===year-1?prevRow.streak+1:1;
        const over=used?['s','p','o'].filter(k=>used[k].left< -100):[];
        const ratio=used?used.p.u/cap:null;
        assert.ok(!used||Number.isFinite(ratio),'invalid payroll');
        if(used)for(const k of ['s','p','o'])assert.equal(used[k].a,used[k].u+used[k].left,'budget drift '+[seed,year,id,k]);
        const deficit=used?Object.fromEntries(['s','p','o'].map(k=>[k,Math.max(0,-used[k].left)])):{};
        const start=opening.find(t=>t.id===id),rank=regular.find(t=>t.tid===id)?.rank;
        assert.ok(start?.roster>0&&Number.isFinite(start.domesticPayroll)&&Number.isFinite(start.payroll)&&rank>0,'missing roster or standings');
        const row={seed,year,id,user,name:club.name,rank,roster:start.roster,domestic:start.domesticPayroll,
          realDomestic:start.domesticPayroll/price,realPayroll:start.payroll/price,cash,rawCash:f.cash,streak,over,ratio,used:!!used,debt:f.debt||0,
          deficit,overValue:sum(Object.values(deficit)),
          won:season.champion===id,penalty:(used?.pen||0)<0,
          own:f.ownRev,outlay:sum(f.exp.map(x=>x[1])),support:f.support,limit:f.supCap,tax:f.tax||0,
          rights:amount(f.inc,/^중계권 배분$/),fee:amount(f.exp,/^하한 미달/)};
        teams.push(row);prev.set(id,row);
      }
      for(const deal of fa.contracts){
        const aav=deal.total/deal.years;
        assert.ok(Number.isFinite(aav)&&aav>=0&&deal.years>0,'invalid FA contract');
        markets.push({...deal,seed,year,cap:contractCap,aav,real:aav/contractPrice});
      }
    }
  }
  assert.ok(seasons.length,'no seasons');
  const first=seasons[0].year, last=first+report.seasons-1;
  function period(start,end){
    const within=x=>x.year>=start&&x.year<=end, t=teams.filter(within), d=markets.filter(within), s=seasons.filter(within);
    return {from:start,to:end,clubs:clubStats(t),fa:deals(d),byGrade:group(d,x=>x.grade,deals),
      byKind:group(d,x=>x.kind,deals),entrants:sum(s.map(x=>x.entrants)),meetings:count(s,x=>x.held),
      raises:count(s,x=>x.raise>0),brakes:count(s,x=>x.brake),capMin:q(s,x=>x.cap,0),capMax:q(s,x=>x.cap,1),
      openingCapRangePP:mean(s,x=>x.paySpread),winRateRangePP:mean(s,x=>x.winSpread),
      priceMin:q(s,x=>x.price,0),priceMax:q(s,x=>x.price,1),titleClubs:new Set(s.map(x=>x.champion).filter(Number.isFinite)).size};
  }
  return {engine:report.engineSha256,seeds:report.runs.map(r=>r.seed),seasons:seasons.length,warnings,
    all:period(first,last),early:period(first,first+2),late:period(last-2,last),since2029:period(2029,last),
    byClub:group(teams,x=>x.id,a=>({names:[...new Set(a.map(x=>x.name))],...clubStats(a)})),bySeed:group(teams,x=>x.seed,clubStats),
    byYear:group(teams,x=>x.year,a=>{
      const d=markets.filter(x=>x.year===a[0].year),s=seasons.filter(x=>x.year===a[0].year);
      return {clubs:clubStats(a),fa:deals(d),byGrade:group(d,x=>x.grade,deals),
        cap:mean(s,x=>x.cap),capMin:q(s,x=>x.cap,0),capMax:q(s,x=>x.cap,1),economicBase:mean(s,x=>x.price*14397)};
    }),
    negative:teams.filter(x=>x.cash<0),voting:seasons.filter(s=>s.held)};
}
const output=input.map(summarize);
if(output.length===2)assert.deepEqual(output[0].seeds,output[1].seeds,'unpaired seeds');
// Holding grade shares at the initial baseline mix helps separate a
// rising count of C-grade signings from changes in same-grade prices.
// It cannot control for age, playing ability or years within a grade.
const mix=Object.fromEntries(Object.entries(output[0].early.byGrade).map(([g,d])=>[g,d.contracts]));
for(const report of output){
  report.referenceGradeCounts=mix;
  for(const period of [report.all,report.early,report.late,report.since2029,...Object.values(report.byYear)]){
    const pairs=Object.entries(mix);
    period.fixedMixReal=pairs.length&&pairs.every(([g])=>period.byGrade[g]?.contracts>0)
      ?round(sum(pairs.map(([g,n])=>period.byGrade[g].realMean*n))/sum(Object.values(mix))):null;
  }
}
console.log(JSON.stringify({before:output[0],after:output[1]},null,2));
