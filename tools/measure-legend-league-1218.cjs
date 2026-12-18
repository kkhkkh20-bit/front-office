'use strict';
/* Franchise-star trade rate by league style (owner 12-16/12-18): seeded games, SEASONS seasons each.
   A franchise star at a season opening: 5+ seasons at his current club and a top-25% rating in his league
   (Japan: raised there, never joined from another club). Counted until the next opening: trades only
   (overseas: a move whose reason names a trade; domestic: a club change whose latest story is a trade).
   Usage (after bash build.sh --engine-out dist/engine.js): SEEDS=11,22,33 SEASONS=5 node tools/measure-legend-league-1218.cjs
   ENGINE=<file> measures another engine (e.g. main) the same way. Prints one JSON line per seed and a total. */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const SEEDS=(process.env.SEEDS||'11,22,33').split(',').map(Number),SEASONS=+(process.env.SEASONS||5);
const HEADLESS=require('./lib/headless-season.cjs');
const BODY=String.raw`
${HEADLESS.measure}
const top=(a,q)=>{a=a.slice().sort((x,y)=>y-x);return a.length?a[Math.max(0,Math.floor(a.length*q)-1)]:Infinity;};
const comp=()=>{const m=new Map();for(const e of [...(G.wps?.L||[]),...(G.ovr?ovrAll():[])])if(e&&!e.ret&&!e.out)m.set(e.i,e);return m;};
const cyOf=e=>{try{return ovlegInfo(e).cy;}catch(x){return 0;}};
const joinY=e=>{try{const j=ovlegJoin(e);return j==null?(e.ogDraft?G.year-e.ogDraft.y:99):G.year-j;}catch(x){return 0;}};
const R0={NPB:{n:0,t:0},DOM:{n:0,t:0},DOMP:{n:0,t:0},MLB:{n:0,t:0},MLBV:{n:0,t:0}};
let track=null,ys=0;
function snapshot(){
  const M=comp(),T={};
  const npbAll=[...M.values()].filter(e=>e.lg==='NPB'),mlbAll=[...M.values()].filter(e=>e.lg==='MLB');
  const npbLine=top(npbAll.map(wpsOvr),.25),mlbLine=top(mlbAll.map(wpsOvr),.25);
  for(const e of npbAll){const home=e.na==='일본'||e.ogDraft?.lg==='NPB',ys=e.ogDraft?G.year-e.ogDraft.y:Math.floor((e.jp?.days??ovjpPrior(e,G.year))/OVJP_YEAR);
    if(home&&ovlegJoin(e)==null&&ys>=5&&wpsOvr(e)>=npbLine)T['o'+e.i]={k:'NPB',c:e.c};}
  for(const e of mlbAll){if(!(e.ct?.y>0&&!e.ct.mi))continue;const y=joinY(e);if(y>=5&&wpsOvr(e)>=mlbLine){const v=typeof ovlegInfo==='function'?ovlegInfo(e).veto:'';T['o'+e.i]={k:v?'MLBV':'MLB',c:e.c};}}
  const dom=Object.values(G.players).filter(p=>p.team!=null&&!p.foreign&&!p.ret),dLine=top(dom.map(p=>ovr(p)),.25);
  for(const p of dom){if(franYrs(p,p.team)>=5&&ovr(p)>=dLine)T['d'+p.id]={k:'DOM',c:p.team,prot:tradeClubProtected(p)};}
  return T;
}
function check(){
  if(!track)return; const M=comp();
  for(const k in track){const t=track[k];if(t.done)continue;
    if(k[0]==='o'){const e=M.get(+k.slice(1));if(!e)continue;if(e.c!==t.c||e.lg!==(t.k==='NPB'?'NPB':'MLB')){t.done=1;const m=(e.moves||[]).slice(-1)[0];if(m&&/트레이드/.test(m.why||''))t.tr=1;}}
    else{const p=G.players[k.slice(1)];if(!p)continue;if(p.team!==t.c){t.done=1;const s=(p.story||[]).slice(-1)[0];if(/트레이드/.test(JSON.stringify(s||'')))t.tr=1;}}
  }
}
function close(){ if(!track)return; for(const k in track){const t=track[k];R0[t.k].n++;if(t.tr)R0[t.k].t++;if(t.k==='DOM'&&t.prot){R0.DOMP.n++;if(t.tr)R0.DOMP.t++;}} }
let openY=null,guard=0;const yEnd=G.year+SEASONS;
while(G.year<yEnd&&guard++<SEASONS*420){
  if(period()==='season'&&G.day>=G.cal.open&&openY!==G.year){close();track=snapshot();openY=G.year;ys++;}
  if(!step())throw new Error('stuck '+dmd(G.day));
  check();
}
close();
return {seasons:ys,R:R0};`;
const src=fs.readFileSync(ENGINE,'utf8');const tot={};
for(const s of SEEDS){const t=Date.now();const r=new Function('SEED','SEASONS',src+'\n'+BODY)(s,SEASONS);
  console.log(JSON.stringify({seed:s,sec:Math.round((Date.now()-t)/1000),...r}));
  for(const k in r.R){tot[k]=tot[k]||{n:0,t:0};tot[k].n+=r.R[k].n;tot[k].t+=r.R[k].t;}}
const rate=k=>tot[k]&&tot[k].n?(tot[k].t/tot[k].n*100).toFixed(2)+'% ('+tot[k].t+'/'+tot[k].n+')':'-';
console.log('TOTAL star-seasons traded: 일본 '+rate('NPB')+' · 국내 '+rate('DOM')+' (보호 대상 '+rate('DOMP')+') · 미국 '+rate('MLB')+' · 미국 거부권 보유 '+rate('MLBV'));
