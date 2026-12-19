'use strict';
/* 12-19 league-style franchise protection: one run per seed, SEASONS seasons (owner 12-16/12-18/12-19).
   Stars at each opening: Japan = the engine's own club-symbol rule (ovlegKeep, read with the switch on even in OFF runs);
   US = 5+ seasons at the club and a top-25% rating; domestic as in measure-legend-league-1218. A Japan star on his club's farm
   (35zo 'JF') has not left.
   Adds: how each tracked Japan star left (trade / posting / overseas FA / domestic FA / FA compensation / active draft / release),
   US veto holders at each opening (10-5, no-trade clause; clause holders by remaining years), and veto use: distinct
   (season, player, club) consent checks a trade path asked, refused vs agreed, and trades of veto holders.
   Usage (after bash build.sh --engine-out dist/engine.js): SEEDS=11,22,33 SEASONS=3 node tools/measure-legend-league-1219.cjs
   ENGINE=<file> measures another engine; OFF=1 turns the protection off (OVLEG_OFF) for a no-protection baseline. */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const SEEDS=(process.env.SEEDS||'11,22,33').split(',').map(Number),SEASONS=+(process.env.SEASONS||3),OFF=+(process.env.OFF||0);
const HEADLESS=require('./lib/headless-season.cjs');
const BODY=String.raw`
${HEADLESS.measure}
if(OFF)OVLEG_OFF=1;
const top=(a,q)=>{a=a.slice().sort((x,y)=>y-x);return a.length?a[Math.max(0,Math.floor(a.length*q)-1)]:Infinity;};
const comp=()=>{const m=new Map();for(const e of [...(G.wps?.L||[]),...(G.ovr?ovrAll():[]),...(typeof ovjfAll==='function'?ovjfAll():[])])if(e&&!e.ret&&!e.out)m.set(e.i,e);return m;};
const keep=e=>{const o=OVLEG_OFF;OVLEG_OFF=0;try{return !!ovlegKeep(e);}catch(x){return false;}finally{OVLEG_OFF=o;}};
const info=e=>{try{return ovlegInfo(e);}catch(x){return {veto:''};}};
const joinY=e=>{try{const j=ovlegJoin(e);return j==null?(e.ogDraft?G.year-e.ogDraft.y:99):G.year-j;}catch(x){return 0;}};
const R0={NPB:{n:0,t:0},DOM:{n:0,t:0},MLB:{n:0,t:0},MLBV:{n:0,t:0}};
const JP={},V={open:0,v105:0,ntc:0,ntc1:0,ntcN:0},U={ask:0,no:0,yes:0,who:new Set(),trades:0};
const asked=new Map();
if(typeof ovlegTradeWhy==='function'){const orig=ovlegTradeWhy;ovlegTradeWhy=function(e,to){const r=orig(e,to);const v=info(e).veto;
  if(v){const k=G.year+':'+e.i+':'+to;if(!asked.has(k)){asked.set(k,1);U.ask++;if(r){U.no++;U.who.add(G.year+':'+e.i);}else U.yes++;}}return r;};}
const path=why=>/트레이드/.test(why)?'trade':/포스팅/.test(why)?'posting':/해외 FA/.test(why)?'ovsFA':/FA 보상/.test(why)?'comp':/현역 드래프트/.test(why)?'draft':/계약 만료|FA/.test(why)?'domFA':'other:'+String(why).slice(0,20);
let track=null,vhold=null;
function snapshot(){
  const M=comp(),T={};vhold=new Map();
  const npbAll=[...M.values()].filter(e=>e.lg==='NPB'),mlbAll=[...M.values()].filter(e=>e.lg==='MLB');
  const npbLine=top(npbAll.map(wpsOvr),.25),mlbLine=top(mlbAll.map(wpsOvr),.25);
  for(const e of npbAll){
    if(keep(e))T['o'+e.i]={k:'NPB',c:e.c,lg:'NPB',open:typeof ovlegJpOpen==='function'&&ovlegJpOpen(e)?1:0};}
  V.open++;
  for(const e of mlbAll){if(!(e.ct?.y>0&&!e.ct.mi))continue;const v=info(e).veto;
    if(v){vhold.set(e.i,{c:e.c});if(v==='105')V.v105++;else{V.ntc++;if(e.ct.y>1)V.ntcN++;else V.ntc1++;}}
    if(joinY(e)>=5&&wpsOvr(e)>=mlbLine)T['o'+e.i]={k:v?'MLBV':'MLB',c:e.c,lg:'MLB'};}
  const dom=Object.values(G.players).filter(p=>p.team!=null&&!p.foreign&&!p.ret),dLine=top(dom.map(p=>ovr(p)),.25);
  for(const p of dom){if(franYrs(p,p.team)>=5&&ovr(p)>=dLine)T['d'+p.id]={k:'DOM',c:p.team};}
  return T;
}
function check(){
  if(!track)return; const M=comp();
  for(const k in track){const t=track[k];if(t.done)continue;
    if(k[0]==='o'){const e=M.get(+k.slice(1));
      if(!e){t.done=1;if(t.k==='NPB'){let g=null;try{g=wpsGet(+k.slice(1));}catch(x){}const w='gone:'+(g?.ret?'retired':g?.out?'out':'other');JP[w]=(JP[w]||0)+1;}continue;}
      const home=t.lg==='NPB'?(e.lg==='NPB'||e.lg==='JF'):e.lg===t.lg;
      if(e.c!==t.c||!home){t.done=1;const m=(e.moves||[]).slice(-1)[0];const w=m?.why||(e.rel||e.dfa?'방출':'?');
        if(/트레이드/.test(w))t.tr=1; if(t.k==='NPB'){const p=e.lg==='NPB'||e.lg==='MLB'||e.lg==='AAA'?path(w):'other:'+e.lg;JP[p]=(JP[p]||0)+1;if(p==='trade')JP[t.open?'tradeOpenYear':'tradeClosedYear']=(JP[t.open?'tradeOpenYear':'tradeClosedYear']||0)+1;if(p.startsWith('other'))(JP.otherWhy=JP.otherWhy||[]).push(e.lg+':'+w+':'+(e.rel?'rel':'')+(e.dfa?'dfa':''));}}}
    else{const p=G.players[k.slice(1)];if(!p)continue;if(p.team!==t.c){t.done=1;const s=(p.story||[]).slice(-1)[0];if(/트레이드/.test(JSON.stringify(s||'')))t.tr=1;}}
  }
  if(vhold)for(const [i,h] of vhold){const e=M.get(i);if(!e){vhold.delete(i);continue;}if(e.c!==h.c){vhold.delete(i);const m=(e.moves||[]).slice(-1)[0];if(/트레이드/.test(m?.why||''))U.trades++;}}
}
function close(){ if(!track)return; for(const k in track){const t=track[k];R0[t.k].n++;if(t.tr)R0[t.k].t++;} }
let openY=null,guard=0,ys=0;const yEnd=G.year+SEASONS;
while(G.year<yEnd&&guard++<SEASONS*420){
  if(period()==='season'&&G.day>=G.cal.open&&openY!==G.year){close();track=snapshot();openY=G.year;ys++;}
  if(!step())throw new Error('stuck '+dmd(G.day));
  check();
}
close();
return {seasons:ys,R:R0,JP,V,U:{ask:U.ask,no:U.no,yes:U.yes,who:U.who.size,trades:U.trades}};`;
const src=fs.readFileSync(ENGINE,'utf8');const tot={R:{},JP:{},V:{},U:{}};
const add=(a,b)=>{for(const k in b){if(Array.isArray(b[k]))a[k]=(a[k]||[]).concat(b[k]);else if(typeof b[k]==='object'){a[k]=a[k]||{};add(a[k],b[k]);}else a[k]=(a[k]||0)+b[k];}};
for(const s of SEEDS){const t=Date.now();const r=new Function('SEED','SEASONS','OFF',src+'\n'+BODY)(s,SEASONS,OFF);
  console.log(JSON.stringify({seed:s,sec:Math.round((Date.now()-t)/1000),...r}));add(tot,{R:r.R,JP:r.JP,V:r.V,U:r.U});}
console.log('TOTAL '+JSON.stringify(tot));
