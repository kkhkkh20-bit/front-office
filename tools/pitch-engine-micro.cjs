/* Pitch engine micro run (docs/claude/PITCH-ENGINE.md, stage 2 calibration).
   Sims first-team regular-season days with the engine on until N plate appearances are collected (real batter/pitcher pairs and the per-PA
   anchor targets outcome() computed), then replays those PAs through the chain with the current PE constants and prints the
   pitch-level table in seconds, so count tables can be tuned without full seasons.
   Usage (after `bash build.sh --engine-out dist/engine.js`):
     node tools/pitch-engine-micro.cjs [N=30000] [seed=11]      env SET='{"wz":0.2,"sz":[...]}' (PE overrides), JSON=1
   As a module: const M=require('./pitch-engine-micro.cjs').load(N,seed); M.PE (live constants), M.replay() -> stats row. */
const fs=require('fs'), path=require('path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js');
const BODY=`
DEMO.on=false; newGame(TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
/* Capture the applied approach, battery, fatigue and post-trait targets.
   Replay from this setup so a later lineup change cannot change the sample. */
const L=[], _pr=peResolve, _play=pePA;
let collecting=false, last=null;
pePA=function(b,p,prof,S,K,seed,arm){
  if(collecting&&L.length<NPA)last={prof,S,seed,arm};
  return _play.apply(this,arguments);
};
peResolve=function(b,p,fs,A,x){
  last=null;
  const result=_pr.apply(this,arguments);
  if(last&&!fs?.farm&&!PSG)L.push({b,p,A:{...A},x,...last});
  return result;
};
const step=()=>{ G.live=null; G.res=null; G.stops=[];
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(e){}
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(e){}
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.tid,false,true); }catch(e){}
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); }
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(e){} });
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(e){}
  try{ const n=rosterN(G.user), up=Math.max(0,rosterN(G.user,G.day+1)-n); if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up); }catch(e){}
  try{ if(!G.unemp&&!G.mgr[G.user]){ if(!G.mmarket||!G.mmarket.length)refreshMgrMarket(); hireMgr(G.mmarket[0].id,2); } }catch(e){}
  try{ advance('day'); }catch(e){ G.day++; } };
PITCH_ENGINE=1; let guard=0; while(L.length<NPA&&guard++<4000){ collecting=period()==='season'; step(); } collecting=false;
const SW=/헛스윙|파울|타격/;
function replay(){ const A={pa:0,bb:0,k:0,hbp:0,ip:0,tbb:0,tk:0,pit:0,sw:0,wh:0,zn:0,zsw:0,osw:0,ct:0,foul:0,fps:0,first:0,c30:0,c32:0,nK:0,pK:0,nBB:0,pBB:0,nIP:0,pIP:0,lk:0,clamp:0,err:0,cqm:0,cq2:0,hrM:0,nP:0,cqC:new Array(12).fill(0),nC:new Array(12).fill(0)};
  L.forEach(e=>{ const P=e.prof, S=peCompile({...e.S,W0:e.S.W});
    const fit=peSolve(S,e.A.bb,e.A.k,e.A.hbp);
    if(Math.abs(fit.dz)>2.99||Math.abs(fit.mw)>2.99)A.clamp++;
    const K=fit.ok?fit:peReweight(S,e.A.bb,e.A.k,e.A.hbp);
    if(!K)throw Error('No pitch solution');
    if(!K.byCount){ const v=peChain(S,K.dz,K.mw,K.h); A.err+=Math.abs(v[1]-e.A.k)+Math.abs(v[0]-e.A.bb); }
    A.tbb+=e.A.bb; A.tk+=e.A.k;
    const r=withRng(e.seed,()=>_play(e.b,e.p,P,S,K,e.seed,e.arm)); const q=r.seq; A.pa++; A.pit+=q.length; let s30=0,s32=0;
    q.forEach((x,j)=>{ const z=x.x>=0&&x.x<=1&&x.y>=0&&x.y<=1, sw=SW.test(x.res); if(x.res==='몸에 맞는 공')return; if(z)A.zn++; if(sw){ A.sw++; if(z)A.zsw++; else A.osw++; if(/헛스윙/.test(x.res))A.wh++; else { A.ct++; if(x.res==='파울')A.foul++; } }
      if(j===0){ if(x.res!=='볼'&&x.res!=='볼넷')A.fps++; if(x.res==='타격')A.first++; } if(x.b===3&&x.s===0)s30=1; if(x.b===3&&x.s===2)s32=1; });
    A.c30+=s30; A.c32+=s32; const Lr=q[q.length-1].res;
    if(r.o==='K'){ A.k++; A.nK++; A.pK+=q.length; if(Lr==='루킹 삼진')A.lk++; } else if(r.o==='BB'){ A.bb++; A.nBB++; A.pBB+=q.length; } else if(r.o==='HBP')A.hbp++;
    else { A.ip++; A.nIP++; A.pIP+=q.length; const N=peCQNorm(S,K,PE.cq.hr), mq=N.E1/N.P, l=q[q.length-1], c=l.b*3+l.s; A.cqm+=r.cq-mq; A.cq2+=(r.cq-mq)**2; A.hrM+=Math.exp(PE.cq.hr*r.cq)/(N.E2/N.P); if(!K.byCount)A.nP+=Math.abs(N.P-(1-e.A.bb-e.A.k-e.A.hbp)); A.cqC[c]+=r.cq-mq; A.nC[c]++; } });
  const f=(x,n=1)=>+x.toFixed(n);
  return {PA:A.pa,'K% (target)':f(100*A.k/A.pa)+' ('+f(100*A.tk/A.pa)+')','BB% (target)':f(100*A.bb/A.pa)+' ('+f(100*A.tbb/A.pa)+')','P/PA':f(A.pit/A.pa,2),'P/PA K':f(A.pK/A.nK,2),'P/PA BB':f(A.pBB/A.nBB,2),'P/PA BIP':f(A.pIP/A.nIP,2),
    'Zone%':f(100*A.zn/A.pit),'Swing%':f(100*A.sw/A.pit),'Z-Swing%':f(100*A.zsw/A.zn),'O-Swing%':f(100*A.osw/(A.pit-A.zn)),'Whiff%/swing':f(100*A.wh/A.sw),'SwStr%':f(100*A.wh/A.pit),'Foul%/contact':f(100*A.foul/A.ct),
    'F-Strike%':f(100*A.fps/A.pa),'1st-pitch BIP%':f(100*A.first/A.pa),'3-0 reached%':f(100*A.c30/A.pa),'3-2 reached%':f(100*A.c32/A.pa),'looking K share%':f(100*A.lk/A.nK),
    'solve clamped%':f(100*A.clamp/A.pa,2),'chain |err| mean':f(A.err/A.pa,5),'cq mean (0)':f(A.cqm/A.nIP,3),'cq sd':f(Math.sqrt(A.cq2/A.nIP),3),'HR mult mean (1)':f(A.hrM/A.nIP,3),'in-play prob |err|':f(A.nP/A.nIP,5),
    'cq by count 0-0/0-2/3-0/3-1':[0,2,9,10].map(c=>A.nC[c]?f(A.cqC[c]/A.nC[c],2):'-').join('/')}; }
return {PE,replay,n:L.length,L,fn:{peSetup,peSolve,peStep,peProfile,peCompile,peChain}};`;
function load(N=30000,seed=11){ const SRC=fs.readFileSync(ENGINE,'utf8'); let a=seed; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const ce=console.error; console.error=()=>{}; try{ return new Function('TEAM','NPA',SRC+BODY)(6,N); } finally{ console.error=ce; } }
module.exports={load};
if(require.main===module){ const M=load(+process.argv[2]||30000,+process.argv[3]||11); if(process.env.SET)Object.assign(M.PE,JSON.parse(process.env.SET));
  const t0=Date.now(), r=M.replay(); if(process.env.JSON)console.log(JSON.stringify(r)); else for(const k in r)console.log(`${k}: ${r[k]}`); console.error(`replay ${Date.now()-t0} ms`); }
