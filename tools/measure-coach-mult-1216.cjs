/* Ratings S2 (12-16): coachToolMult (52_staff_profiles) as players see it. Spectator mode (all 10 clubs AI); records every winter develop()
   (player x ability) and a 1 July in-season snapshot, plus coach seats that are empty / 합류 전 (staffPending) / away on study.
   Usage: bash build.sh --engine-out dist/engine.js; for s in 11 22 33; do SEED=$s YEARS=3 OUT=/tmp/ctm-$s.json node tools/measure-coach-mult-1216.cjs; done
          node tools/measure-coach-mult-1216.cjs --report /tmp/ctm-11.json /tmp/ctm-22.json /tmp/ctm-33.json
   Result 12-16 (main dce5da14): docs/claude/RATINGS-PLAN-1213.md S2. Measurement only: no file in the repo changes. */
const fs=require('fs');
const path=require('path');
if(process.argv[2]==='--report'){ process.argv.splice(2,1); require('./lib/coach-mult-report-1216.cjs')(process.argv.slice(2)); return; }
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js'), SEED=+process.env.SEED||7, YEARS=+process.env.YEARS||4, OUT=process.env.OUT;
{ let a=SEED; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const errs=[]; console.error=(...a)=>errs.push(a.map(String).join(' ').slice(0,200));
const SRC=fs.readFileSync(ENGINE,'utf8');
const run=new Function('errs','YEARS','log',SRC+`
DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
try{ firedFlow(G.year,'measure','resign'); }catch(e){ errs.push('resign '+e.message); }
const D={dev:[],teams:[],jul:[]}; const END=G.year+YEARS; let lastDevDay=-1;
const coachState=()=>{ for(const t of G.teams){ const C=G.coach[t.id]||{}; let n=0,nul=0,pend=0,away=0; for(const k of CKEYS){ const c=C[k]; n++; if(!c){nul++;continue;} if(staffPending(c))pend++; if(c.sisAway>G.day)away++; } D.teams.push([G.year,dstr(G.day),t.id,n,nul,pend,away]); } };
const _dv=develop; develop=function(p){ let r=null; try{ if(G.day!==lastDevDay){ lastDevDay=G.day; coachState(); } if(p.team!=null&&G.coach&&!p.foreign){ const ks=Object.keys(p.r); const m=ks.map(k=>coachToolMult(p,k)); const raw=ks.map(k=>1+(coachToolV(p,k)-55)/200); r=[p.team,p.age,+ovr(p).toFixed(2),m.map(x=>+x.toFixed(4)),raw.some(x=>x<.85||x>1.18)?1:0]; } }catch(e){ errs.push('m '+e.message); }
  const o=_dv.apply(this,arguments); if(r){ r.push(+ovr(p).toFixed(2)); D.dev.push(r); } return o; };
const step=()=>{ G.live=null; G.res=null; G.stops=[];
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(e){}
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(e){}
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.tid,false,true); }catch(e){}
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); }
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(e){} });
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(e){}
  try{ const o=dobj(G.day); if(o.m===7&&o.d===1&&G.coach){ coachState(); for(const p of Object.values(G.players)){ if(p.team==null||p.foreign||p.retired)continue; const m=Object.keys(p.r).map(k=>+coachToolMult(p,k).toFixed(4)); D.jul.push([p.team,p.age,m]); } } }catch(e){ errs.push('jul '+e.message); }
  try{ advance('day'); }catch(e){ errs.push('advance '+e.message); G.day++; } };
let g=0,ly=G.year,lastD=G.day,same=0; const T0=Date.now();
while(G.year<END&&g++<90000){ step(); if(G.year!==ly){ ly=G.year; log(G.year+' '+((Date.now()-T0)/1000|0)+'s'); } if(G.day===lastD){ if(++same>=40)break; } else { lastD=G.day; same=0; } }
return D;`);
const D=run(errs,YEARS,s=>process.stderr.write('seed '+SEED+' '+s+'\n'));
D.errs=errs.slice(0,20); fs.writeFileSync(OUT,JSON.stringify(D)); process.stderr.write('done '+D.dev.length+' errs '+errs.length+'\n');
