/* Usage: node run.cjs <engine.js> <seed> <out.json>  (DRS 12-12 calibration: full game, one 1군 season; raw DRS parts per player-position + WAR) */
const fs=require('fs');
const [,,ENG,SEED,OUT]=process.argv;
const RUNNER=String.raw`
let value=SEED|0;FO_RNG=()=>{value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false; newGame(6);
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){}
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} }
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const runTo=(name,cond,max)=>{ let n=0; while(!cond()&&n++<max){ if(!step())throw new Error('stuck '+name); } if(!cond())throw new Error(name+' not reached'); LOG(name+' '+G.year+' '+G.day); };
const y0=G.year; const out={y0,seasons:[]};
const dump=y=>{ const P=[]; const rpw=warLeague(y,'1군').rpw; for(const p of Object.values(G.players)){ if(p.isP)continue; const h=seasonTotal(p,y,'1군'); if(!h||!(h.dz||h.fd&&h.fd.C))continue;
  const raw=dzSeason(h,true), shown=dzSeason(h); if(!raw)continue; let war=null; try{ war=warOf(h,p); }catch(e){}
  const rows=raw.rows.map((r,i)=>({pos:r.pos,ch:r.ch,ex:r.dm+r.e-r.xo-r.xe,oaaRaw:r.oaa,oaa:shown.rows[i].oaa,e:r.e,xe:r.xe,dpo:r.dpo,dpm:r.dpm,dpr1:r.dpo?r.dpr/BX_DPV:0,arm:r.arm,cr:r.cr,sb:r.sb,cs:r.cs,runs:r.runs}));
  P.push({id:p.id,name:p.name,t:p.team,pa:h.pa||0,g:h.g||0,war,fieldRaw:raw.runs,drsT:shown.drs,pos:shown.pos,rows,def:p.r&&p.r.def}); }
  out.seasons.push({y,rpw,P}); };
runTo('season1',()=>G.ps&&G.ps.done,600); dump(y0);
return out;`;
const src=fs.readFileSync(ENG,'utf8');
const t=Date.now();
const out=new Function('SEED','LOG',src+RUNNER)(+SEED,m=>console.log(m,((Date.now()-t)/1000).toFixed(0)+'s'));
fs.writeFileSync(OUT,JSON.stringify(out));
