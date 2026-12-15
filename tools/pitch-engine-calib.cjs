/* Pitch engine calibration harness (docs/claude/PITCH-ENGINE.md, stage 1).
   Sims N regular seasons per mode on dist/engine.js with the pitch engine off and on (same seeds, same pre-season world),
   and prints the calibration table: PA-level rates from the box score and pitch-level rates from the stored pitch records (pbp r[15]).
   Selective mode mixes simulated pitches and reconstructed sequences. Full mode simulates every ordinary PA.
   Usage (after `bash build.sh --engine-out dist/engine.js`):
     node tools/pitch-engine-calib.cjs [seasons=1] [seed0=11]     env MODE=both|off|on (default both), TEAM (6), JSON=1 (raw json lines)
   Counts committed 1군 regular-season games, including resumed games. Time = wall time of the regular-season days. */
const fs=require('fs'), path=require('path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js'); if(!fs.existsSync(ENGINE)){ console.error('missing dist/engine.js (bash build.sh --engine-out dist/engine.js)'); process.exit(2); }
const N=+process.argv[2]||1, SEED0=+process.argv[3]||11, TEAM=+process.env.TEAM||6, MODE=process.env.MODE||'both';
const SRC=fs.readFileSync(ENGINE,'utf8');
const BODY=`
DEMO.on=false; newGame(TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
const A={g:0,pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,sf:0,r:0, rpa:0,pit:0,sw:0,wh:0,zn:0,zsw:0,osw:0,ct:0,foul:0,fps:0,fpN:0,c30:0,c32:0,first:0,nK:0,pK:0,nBB:0,pBB:0,nIP:0,pIP:0,lk:0,kAll:0,ms:0,zwh:0,owh:0,hbH:0,hbN:0,hpH:0,hpN:0,hrH:0,hrP:0,aN:0,aBB:0,aK:0,aHR:0};
if(PEF&&typeof PESET==='string'&&PESET)Object.assign(PE,JSON.parse(PESET)); /* env PESET: PE overrides for experiments */
const _pr=peResolve; peResolve=function(b,p,fs,T,x,pcd){ const result=_pr.apply(this,arguments),S_=A; if(on&&!fs?.farm&&!fs?.fest&&!PSG){ S_.aN++; S_.aBB+=T.bb; S_.aK+=T.k; S_.aHR+=T.hrA; } return result; }; /* post-trait anchors, after the pitch solver receives the matchup */
const SW=/헛스윙|파울|타격/, WH=/헛스윙/;
const take=g=>{ A.g++; for(const k of ['h','a']){ const S=g.S[k]; for(const [id,x] of S.box){ if(x.pa!=null){ for(const f of ['pa','ab','h','d','tr','hr','bb','hbp','so','sf'])A[f]+=x[f]||0; } } }
  A.r+=g.score.h+g.score.a;
  for(const r of g.pbp||[]){ if(!Array.isArray(r)||r[1]==='PC')continue; const q=r[15]&&r[15].pitches; if(!q||!q.length||q.some(x=>x.res==='번트'))continue;
    A.rpa++; A.pit+=q.length; let s30=0,s32=0;
    q.forEach((x,i)=>{ const z=x.x>=0&&x.x<=1&&x.y>=0&&x.y<=1, sw=SW.test(x.res); if(x.res==='몸에 맞는 공')return; if(z)A.zn++; if(sw){ A.sw++; if(z)A.zsw++; else A.osw++; if(WH.test(x.res)){ A.wh++; if(z)A.zwh++; else A.owh++; } else { A.ct++; if(x.res==='파울')A.foul++; } }
      if(i===0){ A.fpN++; if(x.res!=='볼'&&x.res!=='볼넷')A.fps++; if(x.res==='타격')A.first++; } if(x.b===3&&x.s===0)s30=1; if(x.b===3&&x.s===2)s32=1; });
    A.c30+=s30; A.c32+=s32; const L=q[q.length-1].res;
    if(/삼진/.test(L)){ A.nK++; A.pK+=q.length; A.kAll++; if(L==='루킹 삼진')A.lk++; } else if(L==='볼넷'){ A.nBB++; A.pBB+=q.length; } else if(L==='타격'){ A.nIP++; A.pIP+=q.length; const l=q[q.length-1], hit=/^(1B|2B|3B|HR)$/.test(r[3]), hr=r[3]==='HR';
      if(l.b>l.s){ A.hbN++; A.hbH+=hit; A.hrH+=hr; } else if(l.s>l.b){ A.hpN++; A.hpH+=hit; A.hrP+=hr; } } } }; /* contact by count: hitter's counts (balls>strikes) vs pitcher's counts */
const _apply=applyGame; let on=false;
applyGame=function(day,h,a,g,ps){ const result=_apply.apply(this,arguments); if(on&&!ps&&day>=G.cal.open)take(g); return result; };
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
  advance('day'); };
while(left>0&&guard++<4000){ const s=period()==='season'; if(s&&!was){ on=true; PITCH_ENGINE=PEF; t0=Date.now(); } if(!s&&was){ on=false; PITCH_ENGINE=0; A.ms+=Date.now()-t0; left--; } was=s; step(); }
if(left||!A.g||!A.rpa)throw Error('Incomplete season');
return A;`;
function runOne(seed,pe){ let a=seed; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const errs=[], ce=console.error; console.error=(...x)=>errs.push(x.map(String).join(' ').slice(0,200));
  try{ return Object.assign(new Function('errs','TEAM','PEF','PESET',SRC+BODY)(errs,TEAM,pe,process.env.PESET||''),{errs:errs.length}); } finally{ console.error=ce; } }
const add=(T,A)=>{ for(const k in A)T[k]=(T[k]||0)+A[k]; return T; };
const modes=MODE==='both'?[0,1]:[MODE==='on'?1:0], tot={};
for(const m of modes){ tot[m]={}; for(let i=0;i<N;i++){ const A=runOne(SEED0+11*i,m); add(tot[m],A); if(process.env.JSON)console.log(JSON.stringify({seed:SEED0+11*i,pe:m,...A})); console.error(`seed ${SEED0+11*i} pe=${m}: ${A.g} games, ${(A.ms/1000).toFixed(1)} s`); } }
const f=(x,n=3)=>Number.isFinite(x)?+x.toFixed(n):'-';
const row=A=>{ const s1=A.h-A.d-A.tr-A.hr; return {
  'K%':f(100*A.so/A.pa,1),'BB%':f(100*A.bb/A.pa,1),'HBP%':f(100*A.hbp/A.pa,2),'HR%':f(100*A.hr/A.pa,2),BABIP:f((A.h-A.hr)/(A.ab-A.so-A.hr+A.sf)),AVG:f(A.h/A.ab),OBP:f((A.h+A.bb+A.hbp)/(A.ab+A.bb+A.hbp+A.sf)),SLG:f((s1+2*A.d+3*A.tr+4*A.hr)/A.ab),'R/G':f(A.r/A.g/2,2),
  'P/PA':f(A.pit/A.rpa,2),'P/PA K':f(A.pK/A.nK,2),'P/PA BB':f(A.pBB/A.nBB,2),'P/PA BIP':f(A.pIP/A.nIP,2),'Zone%':f(100*A.zn/A.pit,1),'Swing%':f(100*A.sw/A.pit,1),'Z-Swing%':f(100*A.zsw/A.zn,1),'O-Swing%':f(100*A.osw/(A.pit-A.zn),1),
  'Whiff%/swing':f(100*A.wh/A.sw,1),'Z-Contact%':f(100-100*A.zwh/A.zsw,1),'O-Contact%':f(100-100*A.owh/A.osw,1),'SwStr%':f(100*A.wh/A.pit,1),'Foul%/contact':f(100*A.foul/A.ct,1),'F-Strike%':f(100*A.fps/A.fpN,1),'1st-pitch BIP%':f(100*A.first/A.fpN,1),'3-0 reached%':f(100*A.c30/A.rpa,1),'3-2 reached%':f(100*A.c32/A.rpa,1),'looking K share%':f(100*A.lk/A.kAll,1),'anchor K/BB/HR% (1군)':A.aN?f(100*A.aK/A.aN,1)+' / '+f(100*A.aBB/A.aN,1)+' / '+f(100*A.aHR/A.aN,2):'-','H/BIP ahead/behind':f(A.hbH/A.hbN)+' / '+f(A.hpH/A.hpN),'HR/BIP% ahead/behind':f(100*A.hrH/A.hbN,2)+' / '+f(100*A.hrP/A.hpN,2),
  games:A.g,'season s':f(A.ms/1000/N,1)}; };
const R={}; for(const m of modes)R[m]=row(tot[m]);
const keys=Object.keys(R[modes[0]]); console.log('| stat | '+modes.map(m=>m?'engine on':'engine off').join(' | ')+' |'); console.log('|---|'+modes.map(()=>'---|').join(''));
for(const k of keys)console.log(`| ${k} | ${modes.map(m=>R[m][k]).join(' | ')} |`);
if(modes.length===2)console.log(`season time on/off: ${f(tot[1].ms/tot[0].ms,3)}x`);
