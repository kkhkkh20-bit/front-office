'use strict';
// One January search per rival on each untouched checkpoint. The next
// search always starts from the same save, even after an accepted deal.
// The outcome measure is the game's existing teamRating, separate from
// the projected wins used by the new front office. No result is forced.
// node tools/measure-club-trades-1214.cjs SAVES OLD_ENGINE [NEW_ENGINE] [--offers]
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const assert=require('node:assert/strict');
const offers=process.argv.includes('--offers');
const [dir,oldEngine,newEngine=path.join(__dirname,'../dist/engine.js')]=process.argv.slice(2).filter(a=>a!=='--offers');
assert(dir&&oldEngine,'Expected measure-longrun checkpoint directory and original engine');
function load(file){
  return new Function('raw','trialSeed','clubId',fs.readFileSync(file,'utf8')+String.raw`
DEMO.on=false;
G=JSON.parse(raw);worldReset();syncMinSal();
_achMem=achMetaFix(null);_achChamp0={};
if(G.unemp||G.user===clubId||SOFT()||!tradeOpen())throw Error('Expected a rival and open market');
const prior=new Map(G.teams.map(t=>[t.id,{rating:teamRating(t.id),pay:capPay(t.id),strapped:aiStrapped(t)}]));
const deal=withRng(trialSeed,()=>aiTradeTry(clubId));
if(!deal)return null;
const d=G.lgTrades[0];
if(d.a!==clubId||d.b===G.user||d.d!==G.day)throw Error('Unexpected transaction');
const delta=id=>teamRating(id)-prior.get(id).rating;
return {buyer:delta(d.a),seller:delta(d.b),pay:capPay(d.a)-prior.get(d.a).pay,
  strapped:prior.get(d.b).strapped,relief:prior.get(d.b).pay-capPay(d.b)};
`);
}
// In --offers mode compare valuations of the same one-for-one user
// proposals. Attach the roster *observer* to the old engine so both scores
// use the same units. Neither engine executes a trade or requests consent.
function loadOffers(file){
  let src=fs.readFileSync(file,'utf8');
  if(!src.includes('function aiRecruitBoard('))
    src+='\n'+fs.readFileSync(path.join(__dirname,'../src/engine/market/26b_club_needs.js'),'utf8');
  return new Function('raw',src+String.raw`
DEMO.on=false;
G=JSON.parse(raw);worldReset();syncMinSal();_achMem=achMetaFix(null);_achChamp0={};
if(G.unemp||SOFT()||!tradeOpen())throw Error('Expected active user');
const u=G.user, regular=startersOf(u), home=aiRecruitBoard(u), pk=pkNorm(null);
const bench=domestic(u).filter(p=>tradeEligible(p)&&!regular.has(p.id)&&ovr(p)>=43)
  .sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,12);
const change=(b,id,out,add)=>aiRoleBoard(b.squad.filter(p=>p.id!==out.id).concat(add),id).total-b.total;
const round=n=>Math.round(n*100)/100;
const result={proposals:0,preliminary:0,lopsided:0,both:0,contenderLopsided:0};
rosterMemoOn();_rosM.set('tvOK',1);
try{
  slotsHold(()=>{
    for(const t of G.teams){
      if(t.id===u)continue;
      const tid=t.id, active=startersOf(tid), prior=aiRecruitBoard(tid);
      for(const q of domestic(tid).filter(p=>tradeEligible(p)&&active.has(p.id)&&!p.aiListed))for(const p of bench){
        result.proposals++;
        const give=[p.id],get=[q.id],e=evalTrade(tid,give,get,0,pk);
        if(!e.ok||!tradeSizeOk(e)||e.capT?.hard||e.pkGate||
           !tradePreflight(tid,give,get,0,pk,true,false,false).ok||tradeOwnBlock(tid,get,0,pk))continue;
        result.preliminary++;
        const a=round(change(home,u,p,q)), loss=round(-change(prior,tid,q,p));
        if(a>.1&&loss<-.1)result.both++;
        if(a>.5&&loss>1){
          result.lopsided++;
          if(planOf(t)==='win'||t.mode==='contend')result.contenderLopsided++;
        }
      }
    }
  });
}finally{rosterMemoOff();}
return result;
`);
}
const test=offers?loadOffers:load;
const pairs=[], control=test(oldEngine), policy=test(newEngine);
for(const file of fs.readdirSync(dir).sort()){
  const m=/^seed-(\d+)-(\d{4})\.json\.gz$/.exec(file);
  if(!m)continue;
  const raw=zlib.gunzipSync(fs.readFileSync(path.join(dir,file))).toString(), save=JSON.parse(raw);
  if(save.unemp)continue;
  if(offers){
    const a=control(raw),b=policy(raw);
    assert.equal(a.proposals,b.proposals,'Different candidates for '+file);
    pairs.push({control:a,policy:b});
    continue;
  }
  for(const team of save.teams){
    if(team.id===save.user)continue;
    const seed=(100000*Number(m[1])+save.year*10+team.id)|0;
    pairs.push({control:control(raw,seed,team.id),policy:policy(raw,seed,team.id)});
  }
}
assert(pairs.length,'No saved team-seasons found');
function stats(field){
  const a=pairs.map(p=>p[field]).filter(Boolean);
  const sum=f=>+a.reduce((s,d)=>s+f(d),0).toFixed(3);
  if(offers)return Object.fromEntries(Object.keys(a[0]).map(k=>[k,sum(d=>d[k])]));
  const lost=a.filter(d=>d.seller<-.01), tight=lost.filter(d=>d.strapped);
  return {attempts:pairs.length,deals:a.length,improved:a.filter(d=>d.buyer>.01).length,
    declined:a.filter(d=>d.buyer<-.01).length,combinedImproved:a.filter(d=>d.buyer+d.seller>.01).length,
    bothImproved:a.filter(d=>d.buyer>.01&&d.seller>.01).length,
    ratingBuyer:sum(d=>d.buyer),ratingSeller:sum(d=>d.seller),ratingCombined:sum(d=>d.buyer+d.seller),
    sellerDeclined:lost.length,strappedOfDeclined:tight.length,savedOfStrapped:tight.filter(d=>d.relief>0).length,
    payrollChange:sum(d=>d.pay)};
}
console.log(JSON.stringify({control:stats('control'),policy:stats('policy')},null,2));
