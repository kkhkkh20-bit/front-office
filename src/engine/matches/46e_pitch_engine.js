/* Pitch-by-pitch engine, stage 1 (owner 12-07: OOTP-style, built in stages, released once). Design: docs/claude/PITCH-ENGINE.md.
   Off by default (PITCH_ENGINE=0): nothing here runs, the main R() stream and every output stay as they were.
   On (calibration harness tools/pitch-engine-calib.cjs, later the release switch): outcome() still draws its one main x=R(),
   then the plate appearance is played pitch by pitch on a side stream seeded from x (withRng), so the main call count per PA
   is unchanged. The per-PA rates that outcome() already computes from ratings, park, coaching, clutch and fatigue (bb, k, hbp, hr)
   anchor the chain: two knobs (zone shift dz, whiff shift mw) and the per-pitch HBP rate are solved so the exact count Markov
   chain gives those rates. Ratings shape how the PA gets there (control -> zone, eye -> chase, contact -> whiff/foul, stuff and
   each pitch's grade -> whiff, pitch mix by count). Never on while the new-game world is built. */
let PITCH_ENGINE=0; /* harness/dev switch only; not saved */
let PE_SEQ=null; /* pitch list of the PA outcome() just resolved (flag on only); simGame0 takes it and clears it */
const peOn=()=>!!PITCH_ENGINE&&!(WORLD_BUILD>0);
/* counts are indexed c=b*3+s (b 0..3, s 0..2) */
const PE_ZL=[.10,-.15,-.90, .20,0,-.70, .35,.20,-.35, .35,.05,-.15]; /* zone logit by count: behind in the count -> more strikes, two strikes -> waste/chase pitches */
const PE_SZ=[.46,.76,.93, .70,.79,.93, .70,.80,.94, .15,.72,.95]; /* swing at a zone pitch (Z-swing) */
const PE_SO=[.17,.27,.30, .20,.28,.30, .19,.28,.33, .03,.22,.38]; /* swing at a ball (O-swing, chase) */
const PE_WZ=.15, PE_WO=.42; /* whiff per swing in / out of the zone before pitch and rating factors (Z-contact ~85%, O-contact ~58%) */
const PE_FOUL=[.57,.57,.62]; /* share of contact that goes foul, by strikes. Count tables tuned with the micro run in PITCH-ENGINE.md (P/PA ~4.0 at league K/BB) */
const PE_L0=-.04; /* logit(.49): league zone rate before count and pitch factors */
const PE_T={'직구':[.25,.80],'투심':[.25,.70],'싱커':[.25,.70],'커터':[.10,.95],'슬라이더':[-.15,1.30],'스위퍼':[-.20,1.35],'체인지업':[-.30,1.20],'포크':[-.45,1.40],'커브':[-.25,1.20]}; /* [zone logit, whiff factor] */
const PE_VOFF={'직구':0,'투심':-3,'커터':-5,'슬라이더':-12,'스위퍼':-14,'체인지업':-15,'포크':-13,'커브':-22}; /* same velocity offsets as core/pitches.mjs */
const PE_FBK=/직구|투심|커터|싱커/;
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
    for(let t=0;t<T;t++){ const v=Math.max(.15,(P[t].value??50)/50), fb=PE_FBK.test(P[t].name); w[t]=Math.pow(v,1.6)*(fb?(behind||bb===3?1.7:first?1.3:two?.75:1):(two?1.5:ahead?1.2:behind?.55:1)); sum+=w[t]; } /* same count mix as core/pitches.mjs pickPitch */
    for(let t=0;t<T;t++)w[t]/=sum; W.push(w); }
  return W; }
/* per-PA static setup: pitch weights by count and per-type zone/whiff factors from the ratings */
function peSetup(b,p,prof){ const P=prof.pitches, T=P.length, r=p.r, br=b.r;
  const zl=new Float64Array(T), wf=new Float64Array(T), W=prof.W||(prof.W=peMix(P));
  const zCtl=((r.ctl??50)-50)*.012, chase=Math.exp(-((br.eye??50)-50)*.015), zsw=Math.exp(((br.pow??50)-50)*.004-((br.eye??50)-50)*.002), con=Math.exp(-((br.con??50)-50)*.015), foulC=((br.con??50)-50)*.002;
  for(let t=0;t<T;t++){ const q=PE_T[P[t].name]||[0,1]; zl[t]=q[0]+zCtl; wf[t]=q[1]*con*Math.exp(((P[t].value??50)-50)*.012); }
  return {T,zl,wf,W,chase,zsw,foulC};
}
/* one pitch's event probabilities: [ball, called strike, whiff, foul, in play] given no HBP, and zone/swing parts for sampling */
function pePitch(S,c,t,dz,mw){ const s=c%3, z=peSig(PE_L0+PE_ZL[c]+S.zl[t]+dz), sz=Math.min(.97,PE_SZ[c]*S.zsw), so=Math.min(.9,PE_SO[c]*S.chase), m=S.wf[t]*Math.exp(mw), wz=Math.min(.75,PE_WZ*m), wo=Math.min(.9,PE_WO*m), f=clamp(PE_FOUL[s]+S.foulC,.25,.75);
  return {z,sz,so,wz,wo,f}; }
/* exact absorption of the count chain: P(BB), P(K), P(HBP), P(in play) and pitches per PA */
function peChain(S,dz,mw,h){ const V=new Array(12); /* V[c]=[bb,k,hbp,ip,n] */
  for(let bb=3;bb>=0;bb--)for(let s=2;s>=0;s--){ const c=bb*3+s; let pB=0,pS=0,pF=0,pI=0;
    for(let t=0;t<S.T;t++){ const w=S.W[c][t]; if(!w)continue; const q=pePitch(S,c,t,dz,mw);
      pB+=w*(1-q.z)*(1-q.so); pS+=w*(q.z*(1-q.sz)+q.z*q.sz*q.wz+(1-q.z)*q.so*q.wo); const ct=q.z*q.sz*(1-q.wz)+(1-q.z)*q.so*(1-q.wo); pF+=w*ct*q.f; pI+=w*ct*(1-q.f); }
    const g=1-h; pB*=g; pS*=g; pF*=g; pI*=g;
    const nb=bb===3?[1,0,0,0,0]:V[c+3], ns=s===2?[0,1,0,0,0]:V[c+1], loop=s===2?pF:0, d=1-loop, nf=s===2?null:V[c+1];
    const o=[0,0,0,0,0]; for(let i=0;i<5;i++)o[i]=(pB*nb[i]+pS*ns[i]+(nf?pF*nf[i]:0)+(i===2?h:0)+(i===3?pI:0))/d;
    o[4]=(1+pB*nb[4]+pS*ns[4]+(nf?pF*nf[4]:0))/d; V[c]=o; }
  return V[0]; }
/* solve dz, mw (and h) so the chain gives the target bb, k, hbp. 2-D Newton with a numeric Jacobian; a few steps from 0 */
function peSolve(S,bb,k,hbp){ let dz=0,mw=0,h=hbp/3.9;
  for(let it=0;it<8;it++){ const v=peChain(S,dz,mw,h), e1=v[0]-bb, e2=v[1]-k; h=clamp(h*hbp/Math.max(1e-6,v[2]),0,.05);
    if(Math.abs(e1)<2e-4&&Math.abs(e2)<2e-4&&Math.abs(v[2]-hbp)<2e-4)break;
    const ez=.02, a=peChain(S,dz+ez,mw,h), m=peChain(S,dz,mw+ez,h), j11=(a[0]-v[0])/ez, j12=(m[0]-v[0])/ez, j21=(a[1]-v[1])/ez, j22=(m[1]-v[1])/ez, det=j11*j22-j12*j21;
    if(!(Math.abs(det)>1e-9))break; dz=clamp(dz-(j22*e1-j12*e2)/det,-3,3); mw=clamp(mw-(-j21*e1+j11*e2)/det,-3,3); }
  return {dz,mw,h}; }
/* play the PA on the current stream (the caller wraps it in withRng). Returns {o:'BB'|'K'|'HBP'|'IP', seq} */
function pePA(b,p,prof,S,K){ const P=prof.pitches, seq=[], hand=b.bt==='양'?(p.th==='좌'?'우':'좌'):b.bt; let bb=0,s=0,o=null;
  for(let guard=0;guard<40&&!o;guard++){ const c=bb*3+s, w=S.W[c]; let u=R(), t=0; for(;t<S.T-1;t++){ u-=w[t]; if(u<=0)break; }
    const name=P[t].name, v=Math.min(prof.max,Math.round(prof.velo+(PE_VOFF[name]??-10)+(R()-.5)*4)), q=pePitch(S,c,t,K.dz,K.mw);
    let res, inZ;
    if(R()<K.h){ res='몸에 맞는 공'; o='HBP'; seq.push({t:name,v,x:hand==='좌'?2.699:-1.699,y:.268,res,b:bb,s}); break; }
    inZ=R()<q.z; const sw=R()<(inZ?q.sz:q.so);
    if(!sw){ if(inZ){ res=s===2?'루킹 삼진':'스트라이크'; } else { res=bb===3?'볼넷':'볼'; } }
    else if(R()<(inZ?q.wz:q.wo))res=s===2?'헛스윙 삼진':'헛스윙';
    else if(R()<q.f)res='파울';
    else res='타격';
    let x=.04+R()*.92, y=.04+R()*.92; if(!inZ){ const side=Math.floor(R()*4), e=-.08-R()*.16; if(side===0)x=e; else if(side===1)x=1-e; else if(side===2)y=e; else y=1-e; }
    seq.push({t:name,v,x:+x.toFixed(3),y:+y.toFixed(3),res,b:bb,s});
    if(res==='볼넷')o='BB'; else if(res==='루킹 삼진'||res==='헛스윙 삼진')o='K'; else if(res==='타격')o='IP';
    else if(res==='볼')bb++; else if(res==='파울'){ if(s<2)s++; } else s++; }
  if(!o){ o='IP'; const l=seq[seq.length-1]; if(l)l.res='타격'; } /* 40-pitch guard (never reached in practice) */
  return {o,seq}; }
/* entry from outcome(): A={bb,k,hbp,hrA,wall} target rates, x the PA's main draw. Returns 'BB'|'K'|'HBP'|'HR'|'WALL'|'BIP' and sets PE_SEQ */
function peResolve(b,p,fs,A,x){ const prof=peProfile(p,fs);
  return withRng(rngHash('pe1211',x,b.id,p.id),()=>{ const S=peSetup(b,p,prof), K=peSolve(S,A.bb,A.k,A.hbp), r=pePA(b,p,prof,S,K); PE_SEQ=r.seq;
    if(r.o!=='IP')return r.o; const ip=Math.max(1e-6,1-A.bb-A.k-A.hbp), u=R();
    return u<A.hrA/ip?'HR':u<(A.hrA+A.wall)/ip?'WALL':'BIP'; }); }
