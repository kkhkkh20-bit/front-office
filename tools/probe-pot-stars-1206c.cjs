/* 12-06c cafe ("잠재력 별이 4개였다가 2개였다가 다시 바뀐다"): how often the displayed potential stars move, and why.
   Runs the engine headless (dist/engine.js) on autopilot like perf-long-save-1204, samples every SAMPLE days (default 7) the stars the
   player page / roster / draft list show (potTierP(scoutReport(p),p).st) for our players and the draft class, and classifies each move:
     source  - the estimate's source changed (drafted/traded/scout who/prospect flag)
     reroll  - same true potential, same error width, same source, but the estimate moved (re-drawn noise)
     sd      - error width (rp.sd) changed (scout skill/familiarity, analysts, spring camp, GM watch, seasons observed)
     true    - true potential (p.pot) moved (development)
     cur     - only the current ability moved (estimate floors at current ability)
   Usage: bash build.sh --engine-out dist/engine.js; SEASONS=2 node tools/probe-pot-stars-1206c.cjs */
const fs=require('fs'),path=require('path');
const ENGINE=path.join(__dirname,'..','dist','engine.js');
const SEED=+process.env.SEED||7, TEAM=+process.env.TEAM||6, SEASONS=+process.env.SEASONS||2, SAMPLE=+process.env.SAMPLE||7;
{ let a=SEED; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const errs=[]; console.error=(...a)=>errs.push(a.map(String).join(' ').slice(0,200));
const H={log:(...a)=>process.stdout.write(a.join(' ')+'\n'),SEASONS,TEAM,SAMPLE,errs};
new Function('H','require',fs.readFileSync(ENGINE,'utf8')+String.raw`
const log=H.log;
const setup=()=>{ G.tut={done:true,step:99}; G.medSet=true; G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){} };
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); }
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.id||j.tid,false,true); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(x){}
  try{ const n=rosterN(G.user), up=Math.max(0,rosterN(G.user,G.day+1)-n); if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up); }catch(x){}
  try{ if(!G.mgr[G.user]){ if(!G.mmarket||!G.mmarket.length)refreshMgrMarket(); hireMgr(G.mmarket[0].id,2); } }catch(x){}
  try{ for(let i=0;i<40;i++){ const x=faFinalWait(); if(!x)break; faFinalAnswer(x.p.id,'drop'); } }catch(x){}
  try{ const L=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)); for(let i=0;i<L.length-YS_MAX;i++)releasePlayer(L[i].id); }catch(x){}
  const d0=G.day; try{ advance('day'); }catch(e){ H.errs.push('advance '+dstr(G.day)+' '+e.message); G.day++; } return G.day!==d0; };
DEMO.on=false; newGame(H.TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); setup();
/* sample: our players + this year's draft class (prospects in the pool) */
const S={}; const watch=()=>Object.values(G.players).filter(p=>p&&!p.retired&&(p.team===G.user||(p.prospect&&p.team==null&&(p.age>=17))));
const snap=p=>{ let rp; try{ rp=withRng(rngHash('probe',p.id),()=>scoutReport(p)); }catch(e){ return null; } const T=rp?potTierP(rp,p):null; if(!T)return null;
  return {d:G.day,y:G.year,st:T.st,pot:Math.round(p.pot*10)/10,cur:rp.cur,ofp:rp.ofp,sd:Math.round((rp.sd||0)*100)/100,src:(p.prospect?'P':'K')+':'+(p.team??'-')+':'+String(rp.who||'').replace(/ · 관찰 \d+주|\d+시즌 관찰/g,'')}; };
const end=G.year+H.SEASONS; let n=0, ns=0;
while(G.year<end&&n++<1000){ step(); if(G.day%H.SAMPLE)continue; ns++;
  for(const p of watch()){ const s=snap(p); if(!s)continue; (S[p.id]=S[p.id]||[]).push(s); } }
const C={source:0,reroll:0,sd:0,true:0,cur:0}, C2={source:0,reroll:0,sd:0,true:0,cur:0}, ex={}; let pairs=0, range2=0, players=0;
const why=(a,b)=>a.src!==b.src?'source':a.pot!==b.pot&&Math.abs(a.pot-b.pot)>=.5?'true':a.sd!==b.sd?'sd':a.ofp!==b.ofp&&a.pot===b.pot?'reroll':a.cur!==b.cur?'cur':'true';
for(const id in S){ const L=S[id]; if(L.length<2)continue; players++;
  const byY={}; for(const s of L)(byY[s.y]=byY[s.y]||[]).push(s); for(const y in byY){ const Y=byY[y], v=Y.map(s=>s.st); if(Math.max(...v)-Math.min(...v)>=2)range2++; }
  for(let i=1;i<L.length;i++){ const a=L[i-1], b=L[i]; pairs++; const dd=Math.abs(b.st-a.st); if(!dd)continue; const w=why(a,b); C[w]++; if(dd>=2){ C2[w]++; if(!ex[w]||ex[w].length<4)(ex[w]=ex[w]||[]).push({id:+id,name:G.players[id]&&G.players[id].name,from:a,to:b}); } } }
log('samples '+ns+' · players '+players+' · sample pairs '+pairs+' · players whose stars spanned >=2 within one season: '+range2);
log('moves of any size by cause: '+JSON.stringify(C));
log('moves of 2+ stars between two samples by cause: '+JSON.stringify(C2));
for(const k in ex)for(const e of ex[k])log('  '+k+' '+e.name+' '+dstr(e.from.d)+'->'+dstr(e.to.d)+' st '+e.from.st+'->'+e.to.st+' pot '+e.from.pot+'->'+e.to.pot+' ofp '+e.from.ofp+'->'+e.to.ofp+' sd '+e.from.sd+'->'+e.to.sd+' cur '+e.from.cur+'->'+e.to.cur+' | '+e.from.src+' => '+e.to.src);
if(H.errs.length)log('errors: '+H.errs.slice(0,5).join(' | '));
`)(H,require);
