/* Usage: node tools/audit-achievements.cjs [seed=11] [seasons=2 or 3]
   Reports unlocks earned through normal day advancement in a fresh account. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const HEADLESS = require('./lib/headless-season.cjs');

const seed = Number(process.argv[2] ?? 11);
const seasons = Number(process.argv[3] ?? 2);
if (!Number.isSafeInteger(seed) || ![2, 3].includes(seasons)) {
  throw new Error('Usage: node tools/audit-achievements.cjs [integer seed] [2|3]');
}
const engine = fs.readFileSync(process.env.ENGINE || path.join(__dirname, '../dist/engine.js'), 'utf8');
const run = new Function('SEED', 'SEASONS', 'report', engine + String.raw`
${HEADLESS.rng}
const NEW_GAME_ONLY=false, mark=()=>{};
${HEADLESS.play}
const firstYear=G.year, seen=new Set();
for(let i=0;i<SEASONS;i++){
  const year=firstYear+i;
  let days=0;
  while(G.year<=year){
    if(++days>400)throw new Error('season did not advance: '+year);
    if(G.edited)throw new Error('An edited save cannot audit achievements');
    if(!step())throw new Error('stuck at '+dmd(G.day)+' · '+String(blocker()||''));
  }
  if(!(G.history||[]).some(h=>h.y===year))throw new Error('season never settled: '+year);
  const unlocked=ACH.filter(a=>achHas(a.id)&&!seen.has(a.id)).map(a=>{
    seen.add(a.id);
    return {id:a.id,name:a.n,date:dmd(G.ach[a.id].d)};
  });
  report({year,unlocked,total:seen.size,catalogue:ACH.length,mainDraws:calls});
}
`);
run(seed, seasons, result => console.log(JSON.stringify(result)));
