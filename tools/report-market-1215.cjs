/* Audit either matched winter replays (replay-market-1215.cjs), or
   completed delegated campaigns with the optional bids observer.
   node tools/report-market-1215.cjs before.json after.json
   node tools/report-market-1215.cjs run1.json run2.json run3.json */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const files=process.argv.slice(2);
assert.ok(files.length,'supply replay or campaign JSON');
const inputs=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
const sum=(list,get)=>list.reduce((n,x)=>n+get(x),0);
const count=(list,f)=>list.filter(f).length;
const mean=(list,get)=>list.length?Math.round(100*sum(list,get)/list.length)/100:null;
const star=p=>p.age<=33&&(p.o>=60||p.o>=54&&p.war>=3||p.war>=4);
const unique=rows=>rows.map(r=>r.seed+'-'+r.year);
const key=(r,p)=>[r.seed,r.year,p.id,p.home,p.age].join('/');
function winter(rows){
  const ext=rows.flatMap(r=>r.ext).filter(star);
  const fa=rows.flatMap(r=>r.market).filter(star);
  const bids=rows.flatMap(r=>r.exposure);
  const deals=fa.filter(x=>x.signed);
  return {
    winters:rows.length,extensionPool:ext.length,extensions:count(ext,x=>x.years>1),
    earlyExtensions:count(ext,x=>x.years>1&&!x.lastYear&&x.service===1),
    stars:fa.length,withOffer:count(fa,x=>x.bidders>0),multipleBidders:count(fa,x=>x.bidders>=2),
    bidAgain:count(fa,x=>x.raised),raises:sum(fa,x=>x.raised),
    signed:deals.length,annualMean:mean(deals,x=>x.value),
    clubDays:bids.length,withMultiple:count(bids,x=>x.count>1),over:count(bids,x=>x.over),
    overCash:count(bids,x=>x.need>0&&x.need>x.cash),overPayroll:count(bids,x=>x.limit!=null&&x.pay>x.limit),
    overCapPolicy:count(bids,x=>x.cap)
  };
}
function compare(){
  const ids=unique(inputs[0]);
  assert.ok(ids.length&&ids.length===new Set(ids).size,'missing or duplicate snapshots');
  for(const data of inputs)assert.deepEqual(unique(data),ids,'match the same winter inputs in the same order');
  const index=inputs.map(data=>new Map(data.flatMap(r=>r.market.filter(star).map(p=>[key(r,p),p]))));
  const common=[...index[0].keys()].filter(k=>index.every(m=>m.has(k)));
  const paired=common.filter(k=>index.every(m=>m.get(k).signed));
  return inputs.map((data,i)=>{
    const same=common.map(k=>index[i].get(k));
    return {...winter(data),commonStars:same.length,commonWithCompetition:count(same,x=>x.bidders>=2),
      commonRaises:sum(same,x=>x.raised),commonSignings:paired.length,commonAnnualMean:mean(paired,k=>index[i].get(k).value)};
  });
}
function races(rows){
  const wins=rows.map(x=>x.offers.find(o=>o.tid===x.tid));
  assert(wins.every(Boolean),'missing winning bid');
  return {
    signed:rows.length,contested:count(rows,x=>x.offers.length>=2),
    crossedRoles:count(rows,x=>new Set(x.offers.map(o=>o.role)).size>1),
    withRaise:count(rows,x=>x.offers.some(o=>o.raises>0)),
    raises:sum(rows,x=>sum(x.offers,o=>o.raises)),winnerRaised:count(wins,x=>x.raises>0),
    changedPlayer:count(wins,x=>x.up!=null),offers:sum(rows,x=>x.offers.length),
    smallestRemaining:rows.reduce((v,x)=>x.offers.reduce((v,o)=>{
      if(o.manual)return v;
      assert.ok(o.need<=o.left,'offer exceeds remaining budget');
      return v==null?o.left-o.need:Math.min(v,o.left-o.need);
    },v),null)
  };
}
function campaign(){
  const data=[];
  for(const file of inputs){
    assert.ok(file.complete&&file.runs.length===file.seeds.length,'incomplete campaign');
    for(const run of file.runs){
      assert.ok(run.complete&&run.rows.length===file.seasons,'incomplete seed');
      for(const r of run.rows){
        const b=r.extension.bids;
        assert.ok(b,'add observe-bids-1215.js after observe-finance-1214.js');
        assert.deepEqual(b.errors,[],'terms, limits or observed raises did not reconcile');
        data.push(b);
      }
    }
  }
  const imports=data.flatMap(r=>r.imports);
  return {seasons:data.length,coaches:races(data.flatMap(r=>r.coaches)),imports:races(imports),
    regularImports:races(imports.filter(x=>x.kind==='용병')),asia:races(imports.filter(x=>x.kind==='아시아')),
    outsideRaces:sum(data,x=>x.unmatched.length)};
}
assert(inputs.every(x=>Array.isArray(x)===Array.isArray(inputs[0])),'do not mix careers with replays');
console.log(JSON.stringify(Array.isArray(inputs[0])?compare():campaign(),null,2));
