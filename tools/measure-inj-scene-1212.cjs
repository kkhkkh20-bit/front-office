/* 12-12 in-game contact injuries: contact injuries per club over one regular season, per seed.
   node tools/measure-inj-scene-1212.cjs <engine.js> [seeds=11,22,33]
   Same auto-managed run as check-same-output (new game -> founding draft -> manager -> foreign -> auto days), until the regular season ends.
   Counts first-team injury records (injHist) that started in the season, by cause h.cz. Prints one JSON line per seed. */
const fs=require('node:fs');
const file=process.argv[2], seeds=(process.argv[3]||'11,22,33').split(',').map(Number);
const src=fs.readFileSync(file,'utf8');
const RUN=String.raw`
let value=SEED|0;FO_RNG=()=>{value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const y=G.year+(period()==='season'?0:0); let n=0, seen=false;
while(n++<600){ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null; const per=period(); if(per==='season')seen=true; if(seen&&per!=='season')break;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)try{ ivAnswer(0); }catch(x){ break; } }
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){}
  try{ advance('day'); }catch(e){ return JSON.stringify({err:e.message,n}); } }
const C=['hbp','slide','foul','tip','coll','liner'], by={}, all={n:0}; let contact=0, scenes=0;
for(const p of Object.values(G.players))for(const h of p.injHist||[]){ if(!h||h.farm||h.y!==G.year&&!(h.d!=null&&dobj(h.d).y===G.year))continue; if(h.d==null||dobj(h.d).y!==G.year)continue; all.n++; if(C.includes(h.cz)){ contact++; by[h.cz]=(by[h.cz]||0)+1; } }
for(const x of G.games||[])scenes+=(x.injS||[]).length;
return JSON.stringify({seed:SEED,year:G.year,day:G.day,clubs:G.teams.length,contact,perClub:+(contact/G.teams.length).toFixed(2),by,allInj:all.n,allPerClub:+(all.n/G.teams.length).toFixed(2),userGameScenes:scenes});`;
for(const s of seeds)console.log(new Function('SEED',src+RUN)(s));
