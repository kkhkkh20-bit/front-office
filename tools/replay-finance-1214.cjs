/* Pair the pre-close checkpoints from observe-finance-1214.js.
   node tools/replay-finance-1214.cjs PRE OLD_ENGINE NEW_ENGINE BEFORE_JSON OUT_JSON
   The third pass opts in to the media rider for sensitivity analysis ONLY.
   The existing contract is left untouched during the actual compatibility test. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),z=require('node:zlib'),path=require('node:path');
const [dir,oldFile,newFile,reportFile,outFile]=process.argv.slice(2);
const report=JSON.parse(fs.readFileSync(reportFile,'utf8'));
const body=String.raw`
G=sample.game;
let calls=sample.calls,state=(seed+Math.imul(calls,0x6D2B79F5))|0;
FO_RNG=()=>{calls++;state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const tid=G.unemp?null:G.user,y=G.year;
if(rider)G.broadcast={...broadcastDeal(y),balance:1};
const sim=typeof finOfferBase==='function';
let estimate=null;
const initial=sim?JSON.stringify(G):null;
const deal=sim?broadcastDeal(y):null, distribution=sim?finRightsBalance(y,deal):null;
const gateIncome=rows=>sum(rows.filter(([l])=>/^(포스트시즌 배당금|모기업 우승 보너스)/.test(l)).map(x=>x[1]));
const predicted=sim?G.teams.map(t=>{
  const cash=t.cash-(G.hoL?.[y+':'+t.id]?.net||0),ci=capInfo(t.id),L=capLevies(t.id,ci,y,cash);
  const shift=distribution?.byTeam[t.id]?.delta||0;
  if(distribution)assert.ok(shift>=-distribution.maxOut&&shift<=distribution.maxIn,'rights safeguard');
  return {id:t.id,tax:L.tax,fee:L.fee,post:postFundEar(t,y),pay:ci.pay,shift,
    baseRights:broadcastShare(t.id,y,deal,null)};
}):null;
if(sim&&tid!=null){
  const B=finOfferBase();
  if(B){
    const P=finOfferPlan(B,{annual:743,bonus:1185,years:4,comp:1400});
    assert.equal(P.pay,capPayWith(tid,null,P.amount,y).tot);
    assert.equal(P.approvalPay,faSupportCap({id:null},P.amount,tid).pay);
    assert.equal(B.current.base,B.b.ci.pay);
    assert.equal(finLeagueRows().length,G.teams.length);
    assert.equal(sum(P.schedule.map(x=>x.out)),P.total+P.comp,'future outlays');
    const use=finBudgetUse(),outlook=finOutlook();
    assert.deepEqual(use.bud,outlook.bud,'balance and outlook');
    for(const x of use.bud){
      const r=b3Row(tid,x.k);
      assert.equal(x.u+x.r,r.u,'used plus held '+x.k);
      assert.equal(x.u+x.r+x.left,r.a,'budget total '+x.k);
      assert.equal(x.left,r.left,'available '+x.k);
    }
    const ops=use.bud.find(x=>x.k==='o');
    for(const rows of [use.parts,use.dept]){
      assert.ok(rows.every(x=>x.sp+x.pl===x.v&&x.pl>=0),'line balance');
      assert.equal(sum(rows.map(x=>x.sp)),ops.u,'operating costs to date');
      assert.equal(sum(rows.map(x=>x.pl)),ops.r,'operating costs held');
    }
    assert.equal(B.sign,signFunds(tid),'actual signing capacity');
    // Strict equality distinguishes -0 and 0. A negative sub-unit balance
    // can round to -0 while summing the ledger rows produces ordinary 0.
    // Compare canonical displayed units and bound the raw error separately.
    const shown=outlook.cash+outlook.closing.v;
    assert.equal(shown+0,Math.round(B.b.endCash)+0,'closing bridge');
    assert.ok(Math.abs(shown-B.b.endCash)<=.5,'rounded within half a million');
    assert.equal(sum(outlook.closing.rows.map(x=>x[1]))+0,outlook.closing.v+0,'closing rows');
    const top=finAnnualLimit(B);
    if(top>=minSalOf(y)){
      const test=v=>capPayWith(tid,null,v,y).tot<=B.current.cap&&faSupportCap({id:null},v,tid).pay<=B.limit;
      assert.ok(test(top)&&!test(top+1),'top 40 and approved salary limit');
    }
    // Do not peek at future draws in the game. In this replay only, change
    // just the two attendance-based postseason receipts to their final
    // amounts from the recorded books. Recalculate tax-independent returns,
    // relief, support and cash before settlement changes the club.
    const b=B.b,expected=gateIncome(b.inc);
    const actual=gateIncome(books.find(x=>x.id===tid).book.inc);
    if(b.postseason){
      assert.equal(b.postseason.total,expected,'postseason rows');
      assert.ok(b.postseason.min<=actual&&actual<=b.postseason.max,'gate outside forecast');
    }
    const adjusted=finProjectedClose(team(tid),y,{I:b.I+actual-expected,E:b.E,capital:b.capital,cash:b.cashBase,
      cap:b.cap,ear:b.ear,loanRep:b.loanRep,levies:b.levies,pay:b.ci.pay}).returns.endCash;
    estimate={tid,cash:b.endCash,tax:b.levies.tax,fee:b.levies.fee,gate:b.ticketLeft,post:b.postEar,expected,actual,adjusted};
  }
}
if(sim)assert.ok(JSON.stringify(G)===initial,'planner mutated game '+seed+' '+y);
assert.equal(calls,sample.calls,'read used the game RNG');
const pool=G.broadcast?.pool;
settlement();
const rows=G.teams.map(t=>{
  const f=G.last.fins[t.id];
  const fee=sum(f.exp.filter(x=>x[0].startsWith('하한 미달')).map(x=>x[1]));
  const rights=sum(f.inc.filter(x=>x[0]==='중계권 배분').map(x=>x[1]));
  let shift=0;
  if(predicted){
    const x=predicted.find(r=>r.id===t.id);
    shift=x.shift;
    assert.equal(x.baseRights+shift,rights,'individual rights '+seed+' '+y+' '+t.id);
    assert.equal(x.tax,f.tax,'tax '+seed+' '+y+' '+t.id);
    assert.equal(x.fee,fee,'floor levy '+seed+' '+y+' '+t.id);
    assert.equal(x.post,f.postEar||0,'posting reserve '+seed+' '+y+' '+t.id);
    if(t.b3last?.y===y)assert.equal(Math.round(x.pay),t.b3last.p.u,'top 40');
  }
  if(estimate&&estimate.tid===t.id){
    assert.equal(estimate.tax,f.tax);assert.equal(estimate.fee,fee);
    assert.equal(gateIncome(f.inc),estimate.actual,'replayed playoff receipts');
    estimate.error=estimate.cash-f.cash;
    estimate.residual=estimate.adjusted-f.cash;
  }
  return {id:t.id,cash:f.cash,debt:f.debt,tax:f.tax,fee,support:f.support,rights,shift,post:f.postEar||0,
    income:sum(f.inc.map(x=>x[1])),expense:sum(f.exp.map(x=>x[1])),cut:t.supCut?.amt||0,pen:f.capPen||0};
});
if(pool!=null)assert.equal(sum(rows.map(x=>x.rights)),pool,'broadcast pool');
assert.equal(sum(rows.map(x=>x.shift)),0,'rights transfers must balance');
const transferred=sum(rows.map(x=>Math.max(0,x.shift)));
assert.equal(transferred,distribution?.pool||0,'redistribution size');
// Use the new season's just-closed books for the NEXT vote. This is the
// permitted increase, not a claim the committee actually convened.
const limits=sim&&y>=2028?cmtLimits(y+1):null;
return {calls:calls-sample.calls,estimate,rows,limits,transferred};`;
const load=file=>new Function('sample','seed','assert','rider','books',fs.readFileSync(file,'utf8')+'\n'+body);
const old=load(oldFile),updated=load(newFile),results=[];
for(const run of report.runs){
  if(!run.complete)continue;
  const seed=run.seed;
  for(const row of run.rows){
    const y=row.year;
    const game=z.gunzipSync(fs.readFileSync(path.join(dir,'seed-'+seed+'-pre-'+y+'.json.gz'))).toString();
    const books=row.extension.books;
    const before=old(JSON.parse(game),seed,assert,false,books);
    const now=updated(JSON.parse(game),seed,assert,false,books);
    assert.equal(now.calls,before.calls,'RNG '+seed+' '+y);
    const rider=y>=2029?updated(JSON.parse(game),seed,assert,true,books):null;
    for(const r of before.rows){
      const f=row.extension.books.find(b=>b.id===r.id).book;
      assert.ok(Math.abs(r.cash-f.cash)<.0001,'replay drift '+seed+' '+y+' '+r.id);
      assert.equal(r.income,f.inc.reduce((s,x)=>s+x[1],0),'income drift '+seed+' '+y+' '+r.id);
      assert.equal(r.expense,f.exp.reduce((s,x)=>s+x[1],0),'expense drift '+seed+' '+y+' '+r.id);
      const same=now.rows.find(x=>x.id===r.id);
      assert.deepEqual([same.rights,same.tax,same.fee],[r.rights,r.tax,r.fee],'retroactive change');
    }
    if(rider)assert.equal(rider.rows.reduce((s,x)=>s+x.rights,0),now.rows.reduce((s,x)=>s+x.rights,0),'rider balance');
    const n=now.rows.filter(r=>r.pen).length;
    console.log('PASS',seed,y,'teams',now.rows.length,'calls',now.calls,'AI cap penalties',n,'forecast error',now.estimate?.error,'after gate',now.estimate?.residual);
    results.push({seed,y,before,now,rider});
  }
}
assert.ok(results.length,'No completed seeds');
fs.writeFileSync(outFile,JSON.stringify(results,null,2)+'\n');
const forecasts=results.map(x=>x.now.estimate).filter(Boolean);
const matched=forecasts.filter(r=>Math.abs(r.residual)<.0001);
console.log('Cash reconciled with actual postseason receipts',matched.length,'of',forecasts.length);
console.log('PASS',results.length,'paired settlements');
