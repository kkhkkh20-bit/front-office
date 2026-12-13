/* Ratings stage-1 balance harness (ratings-1213): league batting/pitching totals over N continuous seasons per seed, 1군 regular season only.
   node tools/ratings-balance-1213.cjs [seasons=3] [seed0=11] [seeds=3]   env ENGINE=<engine.js> (default dist/engine.js), JSON=1.
   Same driver as tools/pitch-engine-calib.cjs (engine flag off). Compare two builds by running it twice with ENGINE set. */
const fs=require('fs'), path=require('path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js');
const N=+process.argv[2]||3, SEED0=+process.argv[3]||11, NS=+process.argv[4]||3, TEAM=+process.env.TEAM||6;
const SRC=fs.readFileSync(ENGINE,'utf8');
const BODY=`
DEMO.on=false; newGame(TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
const A={g:0,pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,sf:0,sb:0,cs:0,e:0,r:0,outs:0,er:0,ms:0};
const take=g=>{ A.g++; for(const k of ['h','a']){ const S=g.S[k]; for(const [id,x] of S.box){ if(x.pa!=null){ for(const f of ['pa','ab','h','d','tr','hr','bb','hbp','so','sf','sb','cs','e'])A[f]+=x[f]||0; } else if(x.outs!=null){ A.outs+=x.outs||0; A.er+=x.er||0; A.e+=x.e||0; } } }
  A.r+=g.score.h+g.score.a; };
const _sg=simGame; let on=false; simGame=function(day,h,a,ps,options){ const g=_sg(day,h,a,ps,options); if(on&&!ps&&!options)take(g); return g; };
const PEF=0;
let guard=0, was=false, left=1, t0=0; const step=()=>{ G.live=null; G.res=null; G.stops=[];
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(e){}
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(e){}
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.tid,false,true); }catch(e){}
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); }
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(e){} });
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(e){}
  try{ const n=rosterN(G.user), up=Math.max(0,rosterN(G.user,G.day+1)-n); if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up); }catch(e){}
  try{ if(!G.unemp&&!G.mgr[G.user]){ if(!G.mmarket||!G.mmarket.length)refreshMgrMarket(); hireMgr(G.mmarket[0].id,2); } }catch(e){}
  try{ advance('day'); }catch(e){ errs.push('advance '+e.message); G.day++; } };
left=NSEAS; while(left>0&&guard++<4000){ const s=period()==='season'; if(s&&!was){ on=true; t0=Date.now(); } if(!s&&was){ on=false; A.ms+=Date.now()-t0; left--; } was=s; step(); }
return A;`;
function runOne(seed){ let a=seed; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const errs=[], ce=console.error; console.error=(...x)=>errs.push(x.map(String).join(' ').slice(0,200));
  try{ return Object.assign(new Function('errs','TEAM','NSEAS',SRC+BODY)(errs,TEAM,N),{errs:errs.length}); } finally{ console.error=ce; } }
const tot={}; for(let i=0;i<NS;i++){ const A=runOne(SEED0+11*i); for(const k in A)tot[k]=(tot[k]||0)+A[k]; console.log(JSON.stringify({seed:SEED0+11*i,...A})); }
const A=tot, s1=A.h-A.d-A.tr-A.hr, f=(x,n=3)=>+x.toFixed(n);
console.log(JSON.stringify({total:1,AVG:f(A.h/A.ab),OBP:f((A.h+A.bb+A.hbp)/(A.ab+A.bb+A.hbp+A.sf)),SLG:f((s1+2*A.d+3*A.tr+4*A.hr)/A.ab),ERA:f(27*A.er/A.outs,2),'K%':f(100*A.so/A.pa,2),'BB%':f(100*A.bb/A.pa,2),'HR/G':f(A.hr/A.g/2,3),'SB/G':f(A.sb/A.g/2,3),'E/G':f(A.e/A.g/2,3),'R/G':f(A.r/A.g/2,3),games:A.g}));
