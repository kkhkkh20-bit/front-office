/* 12-09 medical department season measurement (not a test): node tools/med-staff-measure.cjs <seed> <mode: natural|good|bad>
   Runs a seeded new game through the first postseason on dist/engine.js (auto-managed like check-same-output) and prints per-club
   staff quality, injury days, episodes, recurrences (same diagnosed part within 365 days) and early catches as JSON. */
const fs=require('node:fs'),path=require('node:path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist/engine.js'), SEED=+(process.argv[2]||11), MODE=process.argv[3]||'natural';
const RUNNER=String.raw`

let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const snap=()=>{ const keep=G.amBootMs; G.amBootMs=0; const s=JSON.stringify(G); G.amBootMs=keep; return s; };
const out=[]; const mark=name=>{ const s=snap(); out.push({stage:name,day:G.day,year:G.year,calls,hash:HASH(s),bytes:s.length}); };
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
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} } /* the GM's own decision when the manager slot is empty (a blocker otherwise) */
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };

const y0=G.year;
const runTo=(cond,max)=>{ let n=0; while(!cond()&&n++<max){ if(!step())throw new Error('stuck '+dmd(G.day)); } };
runTo(()=>period()==='season'&&G.day>=G.cal.open,400);
const force=MODE==='good'?75:MODE==='bad'?35:null;
if(force!=null){ for(const t of G.teams){ const X=G.medSt.t[t.id]; for(const k of MEDKEYS){ if(!X[k])medAiTeam(t.id,false); for(const a in X[k].ab)X[k].ab[a]=force; X[k].sgY=G.year; X[k].yrs=3; } } }
const startQ=G.teams.map(t=>({tid:t.id,md:medDom(G.medSt.t[t.id].md),at:medDom(G.medSt.t[t.id].at)}));
runTo(()=>G.ps&&G.ps.done,500);
const Y=y0, clubs=[];
for(const t of G.teams){ let days=0,n=0,rec=0,early=0,eD=0; const X=G.medSt.t[t.id]||{};
  for(const p of Object.values(G.players))for(const h of p.injHist||[]){ if(!h||h.y!==Y||h.d==null||(h.t??p.team)!==t.id)continue; n++; days+=h.days||0; if(h.early){early++; eD+=h.eD||0;}
    const pt=h.part; if(pt&&!h.partI&&(p.injHist||[]).some(q=>q!==h&&q.d!=null&&q.d<h.d&&h.d-q.d<=365&&q.part===pt&&!q.partI))rec++; }
  const cn=coachesOf(t.id).cn;
  clubs.push({tid:t.id,user:t.id===G.user,md:X.md?medDom(X.md):45,at:X.at?medDom(X.at):45,mdSal:X.md?X.md.sal:0,atSal:X.at?X.at.sal:0,cnStr:cn?cStr(cn):45,prev:medOf(t.id).prev,days,n,rec,early,eD,ups:Object.values(G.medSt.t[t.id]||{}).filter(c=>c&&c.upY===Y).length}); }
return {mode:MODE,startQ,clubs};`;

const src=fs.readFileSync(ENGINE,'utf8'); const t0=Date.now();
const res=new Function('SEED','HASH','FULL','MODE',src+RUNNER)(SEED,()=>'',false,MODE);
res.seed=SEED; res.sec=Math.round((Date.now()-t0)/1000); console.log(JSON.stringify(res));
