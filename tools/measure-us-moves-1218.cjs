'use strict';
/* US-style affiliate traffic per season (owner 12-19, league parity stage 4 baseline): seeded games, SEASONS seasons each.
   Counts, per MLB season (opening to season end of the overseas calendar):
     up/down  = MLB<->AAA moves inside one organization (option, recall, 40-man promotion),
     dfa      = designations for assignment, and how many name the option limit,
     claims   = DFA players claimed by another MLB club,
     over40   = club-days with more than R40.max players on the 40-man roster (sampled daily),
     maxActive= the largest MLB club roster seen (active limit ovgmLimits('MLB').active; injured players included),
     used     = distinct people on each MLB club roster during the season (avg / min / max per club),
     il       = distinct injured-list players per club; noOpt = out-of-options people in US organizations at the season's end;
     maxHealthy = the largest healthy MLB club roster inside the regular season (ovgmBounds).
   Measurement only: it wraps engine functions for counting and never draws random numbers.
   Usage (after bash build.sh --engine-out dist/engine.js): SEEDS=11,22,33 SEASONS=1 node tools/measure-us-moves-1218.cjs */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const SEEDS=(process.env.SEEDS||'11,22,33').split(',').map(Number),SEASONS=+(process.env.SEASONS||1);
const HEADLESS=require('./lib/headless-season.cjs');
const BODY=String.raw`
${HEADLESS.measure}
const S=[];let cur=null;
const _move=ovrCommitMove;
ovrCommitMove=function(e,lg,c,why){ const from=e.lg,fc=e.c,ok=_move.apply(this,arguments);
  if(ok&&cur&&fc===c){ if(from==='AAA'&&lg==='MLB')cur.up++; else if(from==='MLB'&&lg==='AAA'&&!/DFA|웨이버/.test(why||''))cur.down++; }
  return ok; };
const _dfa=r40Dfa;
r40Dfa=function(e,why){ const ok=_dfa.apply(this,arguments); if(ok&&cur){ cur.dfa++; if(/옵션/.test(why||''))cur.dfaOpt++; } return ok; };
const _rel=typeof r40Relocate==='function'?r40Relocate:null;
if(_rel)r40Relocate=function(e,lg,c,why){ const fc=e.c,ok=_rel.apply(this,arguments); if(ok!==false&&cur&&/클레임|claim/i.test(why||'')&&c!==fc)cur.claims++; return ok; };
const live=()=>{ try{ return ovgmSeason('MLB'); }catch(x){ return false; } };
let guard=0;const yEnd=G.year+SEASONS;
while(G.year<yEnd&&guard++<SEASONS*420){
  if(live()){
    if(!cur||cur.y!==G.year){ cur={y:G.year,days:0,up:0,down:0,dfa:0,dfaOpt:0,claims:0,over40:0,maxActive:0,clubs:OVL_C.MLB.length,seen:OVL_C.MLB.map(()=>new Set()),ilS:new Set(),maxHealthy:0}; S.push(cur); }
    cur.days++;
    const P=r40People();
    for(let c=0;c<OVL_C.MLB.length;c++){ if(r40Count(c,P)>R40.max)cur.over40++; const A=P.filter(e=>e.lg==='MLB'&&e.c===c&&!e.dfa&&!e.ret&&!e.out); for(const e of A)cur.seen[c].add(e.i); if(A.length>cur.maxActive)cur.maxActive=A.length;
      const [a0,b0]=ovgmBounds('MLB'),il=A.filter(e=>typeof ovusOnIl==='function'&&ovusOnIl(e)); for(const e of il)cur.ilS.add(e.i); if(G.day>=a0&&G.day<=b0&&A.length-il.length>cur.maxHealthy)cur.maxHealthy=A.length-il.length; }
    cur.noOpt=P.filter(e=>(e.opy||[]).length>=R40.opt).length;
  }
  if(!step())throw new Error('stuck '+dmd(G.day));
}
return S.map(x=>{ const u=x.seen.map(s=>s.size); const ilN=x.ilS.size; delete x.seen; delete x.ilS; return {...x,ilPerClub:+(ilN/x.clubs).toFixed(1),usedAvg:+(u.reduce((a,b)=>a+b,0)/u.length).toFixed(1),usedMin:Math.min(...u),usedMax:Math.max(...u)}; });`;
const src=fs.readFileSync(ENGINE,'utf8');
for(const s of SEEDS){const t=Date.now();const r=new Function('SEED','SEASONS',src+'\n'+BODY)(s,SEASONS);
  for(const x of r)console.log(JSON.stringify({seed:s,sec:Math.round((Date.now()-t)/1000),...x,upPerClub:+(x.up/x.clubs).toFixed(1),downPerClub:+(x.down/x.clubs).toFixed(1),dfaPerClub:+(x.dfa/x.clubs).toFixed(1)}));}
