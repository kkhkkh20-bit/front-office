'use strict';
// One January search per rival on each untouched checkpoint. The next
// search always starts from the same save, even after an accepted deal.
// The outcome measure is the game's existing teamRating, separate from
// the projected wins used by the new front office. No result is forced.
// node tools/measure-club-trades-1214.cjs SAVES OLD_ENGINE [NEW_ENGINE]
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const assert=require('node:assert/strict');
const [dir,oldEngine,newEngine=path.join(__dirname,'../dist/engine.js')]=process.argv.slice(2);
assert(dir&&oldEngine,'Expected measure-longrun checkpoint directory and original engine');
function load(file){
  return new Function('raw','trialSeed','clubId',fs.readFileSync(file,'utf8')+String.raw`
DEMO.on=false;
G=JSON.parse(raw);worldReset();syncMinSal();
_achMem=achMetaFix(null);_achChamp0={};
if(G.unemp||G.user===clubId||SOFT()||!tradeOpen())throw Error('Expected a rival and open market');
const prior=new Map(G.teams.map(t=>[t.id,{rating:teamRating(t.id),pay:capPay(t.id)}]));
const deal=withRng(trialSeed,()=>aiTradeTry(clubId));
if(!deal)return null;
const d=G.lgTrades[0];
if(d.a!==clubId||d.b===G.user||d.d!==G.day)throw Error('Unexpected transaction');
const delta=id=>teamRating(id)-prior.get(id).rating;
return {buyer:delta(d.a),seller:delta(d.b),pay:capPay(d.a)-prior.get(d.a).pay};
`);
}
const pairs=[], control=load(oldEngine), policy=load(newEngine);
for(const file of fs.readdirSync(dir).sort()){
  const m=/^seed-(\d+)-(\d{4})\.json\.gz$/.exec(file);
  if(!m)continue;
  const raw=zlib.gunzipSync(fs.readFileSync(path.join(dir,file))).toString(), save=JSON.parse(raw);
  if(save.unemp)continue;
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
  return {attempts:pairs.length,deals:a.length,improved:a.filter(d=>d.buyer>.01).length,
    declined:a.filter(d=>d.buyer<-.01).length,combinedImproved:a.filter(d=>d.buyer+d.seller>.01).length,
    bothImproved:a.filter(d=>d.buyer>.01&&d.seller>.01).length,
    ratingBuyer:sum(d=>d.buyer),ratingSeller:sum(d=>d.seller),ratingCombined:sum(d=>d.buyer+d.seller),
    payrollChange:sum(d=>d.pay)};
}
console.log(JSON.stringify({control:stats('control'),policy:stats('policy')},null,2));
