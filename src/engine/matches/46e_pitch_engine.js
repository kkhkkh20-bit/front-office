/* Pitch-by-pitch engine (owner 12-07: OOTP-style, built in stages, released once). Design: docs/claude/PITCH-ENGINE.md.
   The global switch is off by default. Batters with a plate preference use the pitch engine selectively.
   When enabled, outcome() still draws its one main x=R(),
   then the plate appearance is played pitch by pitch on a side stream seeded from x (withRng), so the main call count per PA
   is unchanged. The per-PA rates that outcome() already computes from ratings, park, coaching, clutch and fatigue (bb, k, hbp, hr)
   anchor the chain: two knobs (zone shift dz, whiff shift mw) and the per-pitch HBP rate are solved so the exact count Markov
   chain gives those rates. Ratings shape how the PA gets there (control -> zone, eye -> chase, contact -> whiff/foul, stuff and
   each pitch's grade -> whiff, pitch mix by count). Never on while the new-game world is built.
   Stage 2: count tables calibrated to pitch-level league references (PE below), contact quality of balls in play from count,
   location and pitch type (mean-preserving per PA against the anchor), per-game solve cache with warm start, trait hook points (PE_HOOKS).
   Review 12-11: outcome() always runs the legacy resolution on the main stream (same R() calls as flag off); an outcome the engine changes is
   drawn on a side stream. A solve that misses PE.tol falls back to the legacy PA. The manager's batting approach (pcd) moves early-count swing rates. */
let PITCH_ENGINE=0; /* force-on switch for harnesses; not saved */
let PE_SEQ=null; /* pitch list of the PA outcome() just resolved through the pitch engine; simGame0 takes it and clears it */
let PE_BAB=0; /* BABIP shift of the ball in play outcome() is about to resolve (contact quality) */
const peOn=()=>!!PITCH_ENGINE&&!(WORLD_BUILD>0);
/* Calibration constants (one object so tools/pitch-engine-micro.cjs can tune them in place). Counts are indexed c=b*3+s (b 0..3, s 0..2).
   Stage-2 values tuned with the micro run to the reference table in PITCH-ENGINE.md section 5 (zone ~50, swing ~47, whiff/swing ~23, P/PA by outcome). */
const PE={
  l0:-.04, /* league zone logit before count, pitch and rating terms */
  zl:[-.16,-.38,-.69,-.18,-.26,-.45,.05,-.10,-.15,.28,.20,.28], /* zone logit by count: behind in the count -> more strikes, two strikes -> waste/chase pitches */
  sz:[.38,.71,.82,.54,.77,.96,.54,.68,.96,.14,.61,.90], /* swing at a zone pitch (Z-swing) */
  so:[.20,.27,.29,.24,.25,.26,.19,.35,.27,.03,.38,.49], /* swing at a ball (O-swing, chase) */
  wz:.153, wo:.424, /* whiff per swing in / out of the zone before pitch and rating factors */
  foul:[.52,.50,.51], /* share of contact that goes foul, by strikes */
  T:{'직구':[.25,.80],'투심':[.25,.70],'싱커':[.25,.70],'커터':[.10,.95],'슬라이더':[-.15,1.30],'스위퍼':[-.20,1.35],'체인지업':[-.30,1.20],'포크':[-.45,1.40],'커브':[-.25,1.20],'스플리터':[-.40,1.35],'너클커브':[-.25,1.30],'너클볼':[-.05,1.15]}, /* [zone logit, whiff factor] (12-14 splitter: a little less chase/whiff than the fork; knuckle curve above the curve; knuckleball near the zone, its walks come from the anchor) */
  /* contact quality of a ball in play: count term + location (out of the zone, or distance from the heart inside it) + pitch class.
     Normalized per PA over the chain's own in-play distribution, so the PA's HR and BABIP expectations stay on the anchor */
  cq:{c:[0,-.10,-.30, .12,0,-.20, .25,.12,-.10, .35,.25,.05], o:-.35, heart:.45, fb:.05, br:-.05, bab:.06, hr:1.0},
  pcd:.7, /* manager batting approach (mgS.pcd +1 patient / -1 aggressive): zone-swing and chase rates x exp(-pcd*this); the solve keeps BB/K on the anchor, so mostly pitches per PA move */
  tol:1e-3 /* largest |chain - target| of BB, K or HBP the solve may leave; above it the PA falls back to the legacy resolution */
};
/* Full-engine calibration only. Keep the global-off/selective-preference path exact.
   More ball chases and count-dependent contact (full swing with no strikes, protection with two)
   raise observed misses while the existing BB/K/HBP solve keeps the PA anchors. No new draws. */
const PE_CALIB={chase:1.10,whiff:[1.25,1,.80]};
const PE_VOFF={'직구':0,'투심':-3,'커터':-5,'슬라이더':-12,'스위퍼':-14,'체인지업':-15,'포크':-13,'커브':-22,'싱커':-2,'스플리터':-10,'너클커브':-20,'너클볼':-28}; /* same velocity offsets as core/pitches.mjs */
/* Recorded pitch speed calibration: 2024 KBO review, with the 2022 MLB sweeper reference.
   Apply after rounding and capping so the same pitch keeps its velocity gap between pitchers. */
const PE_VELO_CORRECTION={'직구':6,'투심':4,'커터':8,'슬라이더':6,'스위퍼':5,'체인지업':6,'포크':6,'커브':8,'싱커':4,'스플리터':6,'너클커브':8,'너클볼':4};
/* Spin is sampled at delivery. Pitcher/pitch and delivery variation use a hash stream
   so the existing sequence and its outcome retain the same random draws. */
const PE_SPIN={'직구':2260,'투심':2110,'싱커':2090,'커터':2340,'슬라이더':2460,'스위퍼':2520,'체인지업':1760,'포크':1450,'커브':2530,'스플리터':1500,'너클커브':2680,'너클볼':260};
function peSpin(p,name,v,seed,n){
  const unit=(...key)=>(rngHash(...key)>>>0)/4294967296-.5;
  const sc=name==='너클볼'?.25:1; /* a knuckleball barely spins */
  return Math.max(40,Math.round((PE_SPIN[name]??2100)+sc*(360*unit('peSpinPlayer',p.id,name)+
    8*(v-(145+(PE_VOFF[name]??-10)))+240*unit('peSpinPitch',seed,n))));
}
const PE_FBK=/직구|투심|커터|싱커/;
/* Additional trait hooks for calibration and extensions. The built-in batter preferences run before these hooks.
   setup(S,b,p,prof): once per batter-pitcher pair per game, before peCompile. May change S.zlC[c] (zone logit add by count, pitcher approach),
     S.szM[c] / S.soM[c] (zone-swing / chase multipliers by count, batter approach), S.wf[t] (whiff factor of pitch t), S.foulC (foul share add),
     S.cqC[c] (contact-quality add by count) and the pitch mix via peOwnMix(S) then S.W[c][t] (renormalized by peCompile).
   anchor(A,b,p,fs): every PA before the solve. May change the per-PA targets A.bb/A.k/A.hbp/A.hrA/A.wall (outcome effects of a trait).
   The solve re-anchors to A, so setup hooks change how a PA gets to its result; anchor hooks change the result itself. Same for user and AI clubs. */
const PE_HOOKS={setup:[],anchor:[]};
const peSig=x=>1/(1+Math.exp(-x));
/* pitch profile per game side (the fielding side object lives for one game), so arsenal() runs once per pitcher per game */
const _peProf=new WeakMap();
function peProfile(p,fs){ let M=fs&&_peProf.get(fs); if(fs&&!M){ M=new Map(); _peProf.set(fs,M); } let v=M&&M.get(p.id); if(v)return v;
  const pr=p.isP?pitchProfile(p):null, list=pr?pr.pitches.filter(x=>x.active!==false):[];
  v=list.length?{velo:pr.velo,max:pr.max,pitches:list}:{velo:Math.min(140,veloOf(p)),max:Math.min(143,veloOf(p)+3),pitches:[{name:'직구',value:p.r.stf||30}]};
  if(M)M.set(p.id,v); return v; }
/* pitch mix by count (pitcher only, kept on the per-game profile) */
function peMix(P){ const T=P.length, W=[];
  for(let c=0;c<12;c++){ const bb=(c/3)|0, s=c%3, behind=bb>s, ahead=s>bb, two=s===2, first=c===0; let sum=0; const w=new Float64Array(T);
    for(let t=0;t<T;t++){ const v=Math.max(.15,(P[t].value??50)/50), fb=PE_FBK.test(P[t].name); w[t]=(P[t].use!=null?Math.max(.5,P[t].use)/20:1)*Math.pow(v,1.6)*(fb?(behind||bb===3?1.7:first?1.3:two?.75:1):(two?1.5:ahead?1.2:behind?.55:1)); sum+=w[t]; } /* same count mix as core/pitches.mjs pickPitch */
    for(let t=0;t<T;t++)w[t]/=sum; W.push(w); }
  return W; }
function peOwnMix(S){ if(S.W===S.W0)S.W=S.W0.map(w=>Float64Array.from(w)); return S.W; } /* a setup hook copies the shared per-pitcher mix before changing it */
/* per-pair static setup: rating shape (+ trait hooks), then compiled per-count/per-pitch constants for the chain */
function peSetup(b,p,prof,pcd=0,preference=0,fs=null){ const P=prof.pitches, T=P.length, r=p.r, br=b.r, W0=prof.W||(prof.W=peMix(P));
  const zCtl=((r.ctl??50)-50)*.012, chase=Math.exp(-((br.eye??50)-50)*.015), zsw=Math.exp(((br.pow??50)-50)*.004-((br.eye??50)-50)*.002), con=Math.exp(-((br.con??50)-50)*.015);
  const S={T,W0,W:W0,tz:new Float64Array(T),wf:new Float64Array(T),fb:new Uint8Array(T),zlC:new Float64Array(12),szM:new Float64Array(12).fill(zsw),soM:new Float64Array(12).fill(chase),cqC:new Float64Array(12),foulC:((br.con??50)-50)*.002};
  for(let t=0;t<T;t++){ const q=PE.T[P[t].name]||[0,1]; S.tz[t]=q[0]+zCtl; S.wf[t]=q[1]*con*Math.exp(((P[t].value??50)-50)*.012); S.fb[t]=PE_FBK.test(P[t].name)?1:0; }
  if(preference<0){
    S.szM[0]*=1.4;
    S.soM[0]*=1.25;
  }else if(preference>0){
    S.szM[0]*=.9;
    S.soM[0]*=.85;
    S.foulC+=.06;
  }
  playStylePESetup(S,b,p,fs); /* traits 12-12 (48b) */
  rt2PESetup(S,b,p,prof); /* ratings-1213 (48r): pitch-family skill -> whiff, contact quality and a leaned mix; avoid-K -> two-strike whiffs */
  for(const f of PE_HOOKS.setup)f(S,b,p,prof);
  if(pcd){
    const compliance=pcd*preference<0?clamp(.55+mentalOf(b)*.15,.25,.9):1;
    const m=Math.exp(-PE.pcd*pcd*compliance); for(let c=0;c<12;c++)if(c%3<2){ S.szM[c]*=m; S.soM[c]*=m; } } /* before two strikes only: take (or attack) early pitches */
  return peCompile(S); }
function peCompile(S){ const T=S.T, calibrated=peOn(); S.wc=calibrated?PE_CALIB.whiff:null; if(S.wc2!=null&&S.wc2!==1)S.wc=[...(S.wc||[1,1,1])].map((x,i)=>i===2?x*S.wc2:x); S.zb=new Float64Array(12*T); S.sz=new Float64Array(12); S.so=new Float64Array(12); S.f=new Float64Array(3);
  if(S.W!==S.W0)for(const w of S.W){ let s=0; for(let t=0;t<T;t++)s+=w[t]=Math.max(0,w[t]); for(let t=0;t<T;t++)w[t]=s>0?w[t]/s:1/T; }
  for(let c=0;c<12;c++){ S.sz[c]=Math.min(.97,PE.sz[c]*S.szM[c]); S.so[c]=Math.min(.9,PE.so[c]*S.soM[c]*(calibrated?PE_CALIB.chase:1)); for(let t=0;t<T;t++)S.zb[c*T+t]=PE.l0+PE.zl[c]+S.zlC[c]+S.tz[t]; }
  for(let s=0;s<3;s++)S.f[s]=clamp(PE.foul[s]+S.foulC,.25,.75);
  return S; }
/* one pitch's event probabilities: zone, zone swing, chase, whiff in/out, foul share (em = exp(mw)) */
function pePitch(S,c,t,dz,mw,em){ const m=S.wf[t]*(em??Math.exp(mw))*(S.wc?.[c%3]??1);
  return {z:peSig(S.zb[c*S.T+t]+dz),sz:S.sz[c],so:S.so[c],wz:Math.min(.75,PE.wz*m),wo:Math.min(.9,PE.wo*m),f:S.f[c%3]}; }
/* per-count transition probabilities (no HBP): ball, strike (taken or whiffed), foul, in play */
function peStep(S,c,dz,em,out){ let pB=0,pS=0,pF=0,pI=0; const T=S.T, w=S.W[c], sz=S.sz[c], so=S.so[c], f=S.f[c%3];
  for(let t=0;t<T;t++){ const wt=w[t]; if(!wt)continue; const z=1/(1+Math.exp(-(S.zb[c*T+t]+dz))), m=S.wf[t]*em*(S.wc?.[c%3]??1), wz=Math.min(.75,PE.wz*m), wo=Math.min(.9,PE.wo*m);
    pB+=wt*(1-z)*(1-so); pS+=wt*(z*(1-sz)+z*sz*wz+(1-z)*so*wo); const ct=z*sz*(1-wz)+(1-z)*so*(1-wo); pF+=wt*ct*f; pI+=wt*ct*(1-f); }
  out[0]=pB; out[1]=pS; out[2]=pF; out[3]=pI; return out; }
const _peT=new Float64Array(4);
/* exact absorption of the count chain: P(BB), P(K), P(HBP), P(in play) and pitches per PA */
function peChain(S,dz,mw,h){ const V=new Array(12), em=Math.exp(mw), g=1-h; /* V[c]=[bb,k,hbp,ip,n] */
  for(let bb=3;bb>=0;bb--)for(let s=2;s>=0;s--){ const c=bb*3+s, q=peStep(S,c,dz,em,_peT), pB=q[0]*g, pS=q[1]*g, pF=q[2]*g, pI=q[3]*g;
    const nb=bb===3?[1,0,0,0,0]:V[c+3], ns=s===2?[0,1,0,0,0]:V[c+1], loop=s===2?pF:0, d=1-loop, nf=s===2?null:V[c+1];
    const o=[0,0,0,0,0]; for(let i=0;i<5;i++)o[i]=(pB*nb[i]+pS*ns[i]+(nf?pF*nf[i]:0)+(i===2?h:0)+(i===3?pI:0))/d;
    o[4]=(1+pB*nb[4]+pS*ns[4]+(nf?pF*nf[4]:0))/d; V[c]=o; }
  return V[0]; }
/* solve dz, mw (and h) so the chain gives the target bb, k, hbp. 2-D Newton with a numeric Jacobian, from K0 (warm start) or 0.
   Each iteration updates h first, then takes the base point and both differences at that same h. A Newton step (halved up to 4 times)
   is kept only if it lowers the largest error; K.ok is false when the final error is above PE.tol (the caller then uses the legacy PA) */
const peErr=(v,bb,k,hbp)=>Math.max(Math.abs(v[0]-bb),Math.abs(v[1]-k),Math.abs(v[2]-hbp));
function peSolve(S,bb,k,hbp,K0){ let dz=K0?K0.dz:0,mw=K0?K0.mw:0,h=K0?K0.h:hbp/3.9,v=peChain(S,dz,mw,h),err=peErr(v,bb,k,hbp);
  for(let it=0;it<12&&err>=2e-4;it++){ const h1=clamp(h*hbp/Math.max(1e-6,v[2]),0,.05); if(h1!==h){ h=h1; v=peChain(S,dz,mw,h); err=peErr(v,bb,k,hbp); if(err<2e-4)break; }
    const ez=.02, a=peChain(S,dz+ez,mw,h), m=peChain(S,dz,mw+ez,h), j11=(a[0]-v[0])/ez, j12=(m[0]-v[0])/ez, j21=(a[1]-v[1])/ez, j22=(m[1]-v[1])/ez, det=j11*j22-j12*j21;
    if(!(Math.abs(det)>1e-12))break; const e1=v[0]-bb, e2=v[1]-k, sz=-(j22*e1-j12*e2)/det, sm=-(-j21*e1+j11*e2)/det; let acc=false;
    for(let l=1;l>.05;l/=2){ const dz1=clamp(dz+l*sz,-3,3), mw1=clamp(mw+l*sm,-3,3), v1=peChain(S,dz1,mw1,h), e=peErr(v1,bb,k,hbp); if(e<err){ dz=dz1; mw=mw1; v=v1; err=e; acc=true; break; } }
    if(!acc)break; }
  return {dz,mw,h,err,ok:err<=PE.tol}; }
/* contact quality: count + pitch class + location (out of the zone, or Chebyshev distance d of the zone point from the heart, d in [0,1], E[d]=2/3 for a uniform zone point) */
const peCQ=(S,c,t,inZ,d)=>PE.cq.c[c]+S.cqC[c]+(S.cqT?S.cqT[t]:0)+(S.fb[t]?PE.cq.fb:PE.cq.br)+(inZ?PE.cq.heart*(2/3-d):PE.cq.o);
const peEH=a=>{ const k=a*PE.cq.heart; if(Math.abs(k)<1e-9)return 1; /* E[exp(k(2/3-d))], density 2d on [0,1] */ return 2*Math.exp(2*k/3)*((1-Math.exp(-k)*(1+k))/(k*k)); };
/* expectations of cq and exp(a*cq) over the PA's in-play distribution (forward pass over the count chain) */
function peCQNorm(S,K,a){ const T=S.T, em=Math.exp(K.mw), g=1-K.h, vis=new Float64Array(12), eh=peEH(a), ehd=(peEH(a+1e-4)-peEH(a-1e-4))/2e-4; let P=0,E1=0,E2=0,E3=0; vis[0]=1;
  for(let bb=0;bb<4;bb++)for(let s=0;s<3;s++){ const c=bb*3+s, w=S.W[c], f=S.f[s], sz=S.sz[c], so=S.so[c]; let pB=0,pS=0,pF=0,p1=0,e1=0,e2=0,e3=0;
    for(let t=0;t<T;t++){ const wt=w[t]; if(!wt)continue; const z=1/(1+Math.exp(-(S.zb[c*T+t]+K.dz))), m=S.wf[t]*em*(S.wc?.[c%3]??1), wz=Math.min(.75,PE.wz*m), wo=Math.min(.9,PE.wo*m);
      const iz=wt*z*sz*(1-wz), io=wt*(1-z)*so*(1-wo), qz=peCQ(S,c,t,true,2/3), qo=peCQ(S,c,t,false,0); /* the in-zone location term has mean 0 */
      pB+=wt*(1-z)*(1-so); pS+=wt*(z*(1-sz)+z*sz*wz+(1-z)*so*wo); pF+=(iz+io)*f; p1+=(iz+io)*(1-f); e1+=(1-f)*(iz*qz+io*qo); e2+=(1-f)*(iz*Math.exp(a*qz)*eh+io*Math.exp(a*qo)); e3+=(1-f)*(iz*Math.exp(a*qz)*(qz*eh+ehd)+io*Math.exp(a*qo)*qo); } /* e3: cq*exp(a*cq); in the zone E[q e^(aq)]=e^(a qz)(qz*EH+dEH/da) */
    const v=(s===2?vis[c]/(1-pF*g):vis[c])*g; /* expected pitches thrown in this count (two-strike fouls repeat it); g: not a hit-by-pitch */
    P+=v*p1; E1+=v*e1; E2+=v*e2; E3+=v*e3; if(bb<3)vis[c+3]+=v*pB; if(s<2)vis[c+1]+=v*(pS+pF); }
  return {P,E1,E2,E3}; }
/* play the PA on the current stream (the caller wraps it in withRng). Returns {o:'BB'|'K'|'HBP'|'IP', seq, cq} */
function pePA(b,p,prof,S,K,seed=0){ const P=prof.pitches, seq=[], hand=b.bt==='양'?(p.th==='좌'?'우':'좌'):b.bt, em=Math.exp(K.mw); let bb=0,s=0,o=null,cq=0;
  for(let guard=0;guard<40&&!o;guard++){ const c=bb*3+s, w=S.W[c]; let u=R(), t=0; for(;t<S.T-1;t++){ u-=w[t]; if(u<=0)break; }
    const name=P[t].name, rawV=Math.min(prof.max,Math.round(prof.velo+(PE_VOFF[name]??-10)+(R()-.5)*4)), q=pePitch(S,c,t,K.dz,K.mw,em);
    const rpm=peSpin(p,name,rawV,seed,guard);
    const v=rawV-(PE_VELO_CORRECTION[name]??0);
    let res, inZ;
    if(R()<K.h){ res='몸에 맞는 공'; o='HBP'; seq.push({t:name,v,rpm,x:hand==='좌'?2.699:-1.699,y:.268,res,b:bb,s}); break; }
    inZ=R()<q.z; const sw=R()<(inZ?q.sz:q.so);
    if(!sw){ if(inZ){ res=s===2?'루킹 삼진':'스트라이크'; } else { res=bb===3?'볼넷':'볼'; } }
    else if(R()<(inZ?q.wz:q.wo))res=s===2?'헛스윙 삼진':'헛스윙';
    else if(R()<q.f)res='파울';
    else res='타격';
    let x=.04+R()*.92, y=.04+R()*.92; if(!inZ){ const side=Math.floor(R()*4), e=-.08-R()*.16; if(side===0)x=e; else if(side===1)x=1-e; else if(side===2)y=e; else y=1-e; }
    seq.push({t:name,v,rpm,x:+x.toFixed(3),y:+y.toFixed(3),res,b:bb,s});
    if(res==='볼넷')o='BB'; else if(res==='루킹 삼진'||res==='헛스윙 삼진')o='K'; else if(res==='타격'){ o='IP'; cq=peCQ(S,c,t,inZ,Math.min(1,Math.max(Math.abs(x-.5),Math.abs(y-.5))/.46)); }
    else if(res==='볼')bb++; else if(res==='파울'){ if(s<2)s++; } else s++; }
  if(!o){ o='IP'; const l=seq[seq.length-1]; if(l)l.res='타격'; } /* 40-pitch guard (never reached in practice) */
  return {o,seq,cq}; }
/* per-game cache of the pair setup and the last solution (warm start); WeakMap on the fielding side object, never saved */
const _peCache=new WeakMap();
function pePair(b,p,fs,prof,pcd=0,preference=0){ if(!fs||PE_HOOKS.setup.length&&PE_HOOKS.nocache)return {S:peSetup(b,p,prof,pcd,preference),K:null}; let M=_peCache.get(fs); if(!M){ M=new Map(); _peCache.set(fs,M); }
  const key=b.id+'|'+p.id+'|'+pcd+'|'+preference+'|'+(+peOn())+playStylePEKey(fs); let e=M.get(key); if(!e){ e={S:peSetup(b,p,prof,pcd,preference,fs),K:null}; M.set(key,e); } return e; }
/* entry from outcome(): A={bb,k,hbp,hrA,wall} target rates, x the PA's main draw, pcd the manager's batting approach.
   Returns 'BB'|'K'|'HBP'|'HR'|'WALL'|'BIP' (or null when the solve misses PE.tol: legacy PA), sets PE_SEQ and PE_BAB */
function peResolve(b,p,fs,A,x,pcd=0,preference=0){ const prof=peProfile(p,fs); PE_BAB=0; PE_SEQ=null;
  if(preference<0){
    A.bb*=.95;
    A.hrA*=1.025;
  }else if(preference>0){
    A.bb*=1.05;
    A.k*=.98;
  }
  playStylePEAnchor(A,b,p,fs);
  for(const f of PE_HOOKS.anchor)f(A,b,p,fs);
  const seed=rngHash('pe1211',x,b.id,p.id);
  return withRng(seed,()=>{ const e=pePair(b,p,fs,prof,pcd||0,preference), S=e.S, K=peSolve(S,A.bb,A.k,A.hbp,e.K); if(!K.ok)return null; e.K=K; const r=pePA(b,p,prof,S,K,seed); PE_SEQ=r.seq;
    if(r.o!=='IP')return r.o; const ip=Math.max(1e-6,1-A.bb-A.k-A.hbp), a=PE.cq.hr, N=peCQNorm(S,K,a), ex=N.P>1e-9?N.E2/N.P:1, cw=(A.hrA+A.wall)/ip;
    const mult=Math.exp(a*r.cq)/Math.max(1e-9,ex), u=R(); /* E[mult]=1 over the PA's in-play distribution: HR and wall shares stay on the anchor */
    const o=u<Math.min(.9,A.hrA/ip*mult)?'HR':u<Math.min(.95,cw*mult)?'WALL':'BIP';
    if(o==='BIP'){ const wP=N.P-cw*N.E2/ex, mq=wP>1e-9?(N.E1-cw*N.E3/ex)/wP:N.P>1e-9?N.E1/N.P:0; PE_BAB=PE.cq.bab*(r.cq-mq); } /* centre on the balls in play that pass the HR/wall draw (weight 1-cw*mult), so the BABIP shift has mean 0 there */
    return o; }); }
