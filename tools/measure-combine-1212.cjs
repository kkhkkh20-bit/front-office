// Three paired drafts with the same initial class and public combine, with and without individual tests.
const fs = require('node:fs');
const path = require('node:path');
const engine = fs.readFileSync(path.resolve(__dirname, '../dist/engine.js'), 'utf8');
const scenario = String.raw`
let calls=0;
const main=FrontOfficeCore.createSeededRandom(seed);
FO_RNG=()=>{calls++; return main();};
DEMO.on=false; newGame(6);
fdStart(); fdAdvance(false);
while(G.fd&&!G.fd.done)fdAdvance(true);
hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true;
G.day=combineDay();
const pool=draftBoardPool();
for(const p of pool)if(clubScoutFor(G.user,p))obsAdd(p,G.user,3);
combineMigrate();
const base=JSON.stringify(G), truth=new Map(pool.map(p=>[p.id,p.pot]));
const before=new Map();
for(let day=G.day;day<G.cal.draft;day++){
  G.day=day;
  combineDaily(day);
  if(!combineWindow())continue;
  const row=draftBoardRanked().find(({p,rp})=>rp.ofp!=null&&!combineTests(G.user)[p.id]);
  if(row&&!combineBook(G.user,row.p))before.set(row.p.id,row.rp);
}
const me=G.user, played=JSON.stringify(G), metrics=[];
for(const [id,pre] of before){
  const p=G.players[id], post=scoutReport(p);
  if(!combineReport(p,me))continue;
  const actual=potTier(p.pot,ovr(p)).n;
  metrics.push({sd:[pre.sd,post.sd],cur:[pre,post].map(r=>Math.abs(r.cur-ovr(p))),
    pot:[pre,post].map(r=>Math.abs(r.ofp-p.pot)),star:[pre,post].map(r=>Math.abs(potTier(potVal(r),r.cur).n-actual))});
}
const aiTests=G.teams.filter(t=>t.id!==me).reduce((n,t)=>n+Object.values(combineTests(t.id)).filter(x=>x.result).length,0);
const run=save=>{
  G=JSON.parse(save); worldReset(); G.day=G.cal.draft; startDraft(); advanceDraft(false);
  return G.draft.picks.filter(x=>x.pid>0&&x.tid!==me).map(x=>truth.get(x.pid));
};
return {seed,metrics,aiTests,before:run(base),after:run(played)};
`;
const measure = new Function('seed', engine + scenario);
function rankCorrelation(values) {
  const sorted = values.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
  const ranks = new Array(values.length);
  for (let i = 0; i < sorted.length;) {
    let end = i + 1;
    while (end < sorted.length && sorted[end].v === sorted[i].v) end++;
    for (let j = i; j < end; j++) ranks[sorted[j].i] = (i + end - 1) / 2;
    i = end;
  }
  const m = (ranks.length - 1) / 2;
  return ranks.reduce((s, v, i) => s + (v - m) * (i - m), 0) /
    Math.sqrt(ranks.reduce((s, v, i) => s + (v - m) ** 2, 0) * ranks.reduce((s, v) => s + (v - m) ** 2, 0));
}
for (const seed of [11,22,33]) {
  const r = measure(seed);
  if (!r.metrics.length || !r.aiTests || !r.before.length || !r.after.length) throw Error('Empty measurement for seed '+seed);
  const mean = key => [0,1].map(i => r.metrics.reduce((s, v) => s + v[key][i], 0) / r.metrics.length);
  console.log(JSON.stringify({seed,personal:r.metrics.length,aiTests:r.aiTests,sd:mean('sd'),
    currentMAE:mean('cur'),potentialMAE:mean('pot'),starMAE:mean('star'),picks:[r.before.length,r.after.length],
    spearman:[rankCorrelation(r.before),rankCorrelation(r.after)]}));
}
