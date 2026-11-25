/* Batted-ball / fielding / baserunning calibration probe (11-24 physics BIP).
 Usage: node tools/probe-bip.cjs [seasons=1]  env SEED(7) TEAM(6) PHYS(unset=engine default, 0/1 forces CAL.phys) BPX='{json}' overrides physics knobs, FAST=N (N games on scheduled pairs, no daily advance)
   DEF=1 -> also a controlled experiment: the same games with one team's CF range/arm or runner speed shifted, runs allowed/scored compared.
 Needs dist/engine.js. Counts only 1군 regular-season games (simGame calls without sides/farm options). Prints JSON on the last line. */
const fs=require('fs'), path=require('path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js'); if(!fs.existsSync(ENGINE)){ console.error('missing dist/engine.js'); process.exit(2); }
const SEAS=+process.argv[2]||1, SEED=+process.env.SEED||7, TEAM=+process.env.TEAM||6, PHYS=process.env.PHYS, FAST=+process.env.FAST||0, DEFX=!!process.env.DEF;
{ let a=SEED; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const errs=[]; console.error=(...a)=>errs.push(a.map(String).join(' ').slice(0,200));
const run=new Function('errs','SEAS','TEAM','PHYSX','FAST','DEFX','BPX','MICRON','MVARS','DEFM','now',fs.readFileSync(ENGINE,'utf8')+`
DEMO.on=false; newGame(TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
if(PHYSX!=null&&PHYSX!=='')CAL.phys=+PHYSX; if(BPX)Object.assign(BP,JSON.parse(BPX));
const A={g:0,pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,sf:0,sb:0,cs:0,e:0,r:0,dp:0,ofa:0,bip:0,GB:0,LD:0,FB:0,PU:0,ifh:0,gbh:0,catch:{},px:0,pxn:0,ms:0};
const take=g=>{ A.g++; for(const k of ['h','a']){ const S=g.S[k]; for(const [id,x] of S.box){ if(x.pa!=null){ for(const f of ['pa','ab','h','d','tr','hr','bb','hbp','so','sf','sb','cs'])A[f]+=x[f]||0; } A.e+=x.e||0; }
    if(S.fd)for(const [id,d] of S.fd)for(const p of ['LF','CF','RF'])if(d[p])A.ofa+=d[p].a||0; }
  A.r+=g.score.h+g.score.a;
  for(const r of g.pbp||[]){ if(!Array.isArray(r)||r[1]==='PC')continue; if(r[3]==='DP')A.dp++; const z=r[19]; if(z&&r[3]!=='HR'){ A.bip++; A[z[2]]=(A[z[2]]||0)+1; if(z[2]==='GB'&&['1B','2B','3B'].includes(r[3]))A.gbh++; const th=A.th||(A.th={}); const w=th[z[2]]||(th[z[2]]=[0,0,0]); w[0]++; if(['1B','2B','3B'].includes(r[3]))w[1]++; if(['2B','3B'].includes(r[3]))w[2]++; }
    const q=r[20]; if(q){ A.pxn++; A.px+=JSON.stringify(q).length+1; if(q[7]&&r[3]!=='HR')A.catch[q[7]]=(A.catch[q[7]]||0)+1; if(q[12]===1)A.ifh++; } } };
const XD=[]; if(typeof bpExtra==='function'){ const _be=bpExtra; bpExtra=function(rec,ab,b,u,n){ const t1=bpBat1(b), bt=BP.runB-(bpRunner(b)-50)*BP.runSpd; const thr=k=>{ const d=dist2(rec.rp,BASE_XY[k]); return rec.tp+d/ab.arm+(d>BP.relay?.55:0)+.12; }; XD.push([rec.t,Math.round((thr(2)-(t1+bt+.1))*10)/10,Math.round(Math.hypot(rec.rp[0],rec.rp[1])),Math.round(rec.tp*10)/10]); return _be(rec,ab,b,u,n); }; }
const _sg=simGame; let on=false; simGame=function(day,h,a,ps,options){ const t=now(); const g=_sg(day,h,a,ps,options); if(on&&!ps&&!options)take(g),A.ms+=now()-t; return g; };
let guard0=0; const step=()=>{ G.live=null; G.res=null; G.stops=[];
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
let MI=null; const MICRO=MICRON; let left=SEAS, was=false, guard=0;
if(MICRO){ while(period()!=='season'&&guard0++<400)step(); for(let k=0;k<3;k++)step(); const P=[]; for(let d=G.day-1;d<G.day+6;d++)P.push(...(G.cal.sched[d]||[])); const sides=[]; for(const [h,a] of P.slice(0,30)){ const g=_sg(G.day,h,a,false); sides.push([g.S.h,g.S.a,h]); }
  const add=(T,t,o)=>{ const w=T[t]||(T[t]=[0,0,0,0]); w[0]++; if(o!=='OUT'){ w[1]++; if(o==='2B')w[2]++; if(o==='3B')w[3]++; } };
  const inp=[]; for(let i=0;i<MICRO;i++){ const [H,A,h]=sides[i%sides.length]; const bat=i&1?H:A, fs=i&1?A:H; const b=bat.order[(i>>1)%9], p=fs.cur;
    const qb=shrinkQ(batProbs(b,0),TWB,QCB,QOF), qp=shrinkQ(pitProbs(p,0),TWP,QCP,QOF), babip=comb(qb.babip,qp.babip,LGP.babip); inp.push([b,p,babip,qb,qp,fs,h]); }
  const st={old:{}}; for(const [b,p,babip,qb,qp,fs,h] of inp){ PARK=h; const o0=bipResolve0(b,p,babip,qb,qp,fs); add(st.old,LBIP.t,o0); add(st.old,'b'+Math.min(4,Math.max(0,Math.floor((babip-.27)/.02))),o0); }
  const REJF=()=>{ let nfb=0,rej=0,nld=0,rl=0; withRng(99,()=>{ const n=()=>{ let s=0; for(let i=0;i<4;i++)s+=R(); return (s-2)*1.732; }; for(const [b,p,babip,qb,qp,fs,h] of inp){ PARK=h; const B=bpDraw(b,p,babip,qb,qp,bipSide(b,p),null,n), t=bpType(B.la); const over=bpCarry(B.ev,B.la)>fenceAt(bpDim(),B.a)-.5; if(t==='FB'){ nfb++; if(over)rej++; } if(t==='LD'){ nld++; if(over)rl++; } } }); return (rej/nfb).toFixed(3); };
  { const S={}; for(const [H,A] of sides)for(const fs of [H,A])for(const q of ['P','C','1B','2B','3B','SS','LF','CF','RF']){ const ab=bpAb(fs,q); const w=S[q]||(S[q]=[0,0,0,0]); w[0]++; w[1]+=ab.dR; w[2]+=ab.spd; w[3]+=ab.arm; } console.log('AB',Object.entries(S).map(([q,w])=>q+' dR'+(w[1]/w[0]).toFixed(1)+' spd'+(w[2]/w[0]).toFixed(0)+' arm'+(w[3]/w[0]).toFixed(1)).join(' | ')); }
  const B0={...BP}; const DL={}; st.DL=DL; const V=MVARS?JSON.parse(MVARS):[{}]; V.forEach((v,j)=>{ Object.assign(BP,B0,v); const T={}; let i=0; for(const [b,p,babip,qb,qp,fs,h] of inp){ PARK=h; const rec=bpPlay(b,p,babip,qb,qp,fs,rngHash('micro',i++)); add(T,rec.t,rec.res); if(rec.res==='OUT'){ const E=T._e||(T._e={}); const e=E[rec.t]||(E[rec.t]=[0,0]); e[0]++; e[1]+=rec.eM||1; } if(rec.t==='GB'){ const X=T._x||(T._x={n:0,dp:0,ifh:0,h:0,dps:[]}); if(rec.res==='OUT'){ X.n++; const q=bpDP({k:rec,pos:rec.pos},null,b,fs); X.dp+=q; if(X.dps.length<3000)X.dps.push(Math.round((bpBat1(b)-0)*100)/100); } else { X.h++; if(rec.ifh){ X.ifh++; (X.L||(X.L=[])).push([rec.pos,Math.round(rec.ev*3.6),Math.round(rec.la),Math.round(Math.hypot(rec.lx,rec.ly)),rec.ct,Math.round(rec.tm*100)/100,Math.round(rec.T*100)/100]); } } } { const bk='b'+Math.min(4,Math.max(0,Math.floor((babip-.27)/.02))); add(T,bk,rec.res); } if(j===0&&rec.t!=='GB'){ const k=rec.t+(rec.res==='OUT'?'o':'h'); (DL[k]||(DL[k]=[])).push([Math.round(Math.hypot(rec.lx,rec.ly)),Math.round(rec.la),Math.round(rec.ev*3.6),rec.pos,Math.round(rec.a)]); } } st['v'+j+' rej'+REJF()+' '+JSON.stringify(v)]=T; }); Object.assign(BP,B0);
  if(DEFM){ /* controlled, ball by ball: the same batted balls (same seeds) against a +15 defender at one position, or with +15-speed batters; run value by linear weights */
    const LW={OUT:-.27,'1B':.47,'2B':.77,'3B':1.04}; const val=(fn)=>{ let v=0,h=0,i=0; for(const x of inp){ const o=fn(x,i++); v+=LW[o]; if(o!=='OUT')h++; } return [v/inp.length,h/inp.length]; };
    const cp=(fs,pos,d)=>{ const q=fielderAt(fs,pos); if(!q)return fs; const q2={...q,r:{...q.r,def:Math.min(90,q.r.def+d)}}; return {...fs,order:fs.order.map(z=>z===q?q2:z),cur:fs.cur}; };
    const bump=(b,k,d)=>({...b,r:{...b.r,[k]:Math.min(95,b.r[k]+d)}});
    const OLD=(x,i,fs,b)=>withRng(rngHash('o',i),()=>{ PARK=x[6]; return bipResolve0(b||x[0],x[1],x[2],x[3],x[4],fs||x[5]); }), PHY=(x,i,fs,b)=>{ PARK=x[6]; return bpPlay(b||x[0],x[1],x[2],x[3],x[4],fs||x[5],rngHash('micro',i)).res; };
    const R={}; for(const [nm,F] of [['old',OLD],['phy',PHY]]){ const b0=val((x,i)=>F(x,i)); R[nm]={base:b0};
      for(const pos of ['SS','2B','CF','3B','LF','RF','1B']){ const d=val((x,i)=>F(x,i,cp(x[5],pos,15))); R[nm][pos]=+((b0[0]-d[0])*27*144).toFixed(1); }
      const sp=val((x,i)=>F(x,i,null,bump(x[0],'spd',15))); R[nm].spd15=+((sp[0]-b0[0])*27*144).toFixed(1); }
    st.DEFM=R; }
  MI=st; }
if(MICRO){}
else if(FAST){ while(period()!=='season'&&guard++<400)step(); for(let k=0;k<20;k++)step(); on=true; let n=0, d=G.day; while(n<FAST&&d<G.day+400){ const P=G.cal.sched[d]||[]; for(const [h,a] of P){ if(n>=FAST)break; try{ simGame(G.day,h,a,false); }catch(e){ errs.push('fast '+e.message); } n++; } d++; } }
else while(left>0&&guard++<4000){ const s=period()==='season'; if(s&&!was)on=true; if(!s&&was){ on=false; left--; } was=s; step(); }
let D=null; if(DEFX){ /* controlled: the same N games (fixed seeds via Math.random state reset), team T fielding a +15 range/arm CF and every batter +15 speed */
  const pairs=[]; for(let d=G.day-200;pairs.length<240&&d<G.day;d++)for(const pr of (G.cal.sched[d]||[]))pairs.push(pr);
  const T=pairs[0]?pairs[0][0]:0; const L=pairs.filter(p=>p[0]===T||p[1]===T).slice(0,120);
  const sim=(mod)=>{ const st={ra:0,rs:0,n:0,ifh:0,xb:0}; const undo=mod(); try{ let i=0; for(const [h,a] of L){ for(let rep=0;rep<4;rep++){ const g=withRng(rngHash('defx',i++),()=>_sg(G.day,h,a,false)); for(const k of ['h','a']){ const S=g.S[k]; if(S.tid!==T)continue; st.n++; st.ra+=g.score[k==='h'?'a':'h']; st.rs+=g.score[k]; } } } } finally{ undo(); } return st; };
  const cfOf=()=>Object.values(G.players).filter(p=>p.team===T&&!p.isP&&p.pos==='CF');
  const base=sim(()=>()=>{});
  const cf=sim(()=>{ const sv=cfOf().map(p=>[p,p.r.def,p.dsb&&{...p.dsb}]); for(const [p] of sv){ p.r.def=Math.min(85,p.r.def+15); } return ()=>{ for(const [p,d,b] of sv){ p.r.def=d; if(b)p.dsb=b; } }; });
  const spd=sim(()=>{ const sv=Object.values(G.players).filter(p=>p.team===T&&!p.isP).map(p=>[p,p.r.spd]); for(const [p] of sv)p.r.spd=Math.min(85,p.r.spd+15); return ()=>{ for(const [p,s] of sv)p.r.spd=s; }; });
  D={team:T,base,cf,spd}; }
return {A,D,XD,MI,end:dstr(G.day)};`);
const r=run(errs,SEAS,TEAM,PHYS,FAST,DEFX,process.env.BPX||'',+process.env.MICRO||0,process.env.MV||'',!!process.env.DEFM,()=>require('perf_hooks').performance.now());
if(r.MI){ const f=T=>{ let n=0,h=0,x2=0,x3=0; const o={}; for(const k in T){ const w=T[k]; if(k[0]!=='b'){ n+=w[0]; h+=w[1]; x2+=w[2]; x3+=w[3]; } o[k]=[(w[0]).toString(),(w[1]/w[0]).toFixed(3),(w[2]/Math.max(1,w[1])).toFixed(3),(w[3]/Math.max(1,w[1])).toFixed(3)]; } o.all=[n,(h/n).toFixed(3),(x2/h).toFixed(3),(x3/h).toFixed(3)]; return o; }; if(r.MI.DEFM){ console.log('DEFM runs/season (144 g, 27 BIP/g) saved by +15 def at pos / added by +15 batter speed: '+JSON.stringify(r.MI.DEFM)); delete r.MI.DEFM; }
if(process.env.DLF)fs.writeFileSync(process.env.DLF,JSON.stringify(r.MI.DL)); delete r.MI.DL; for(const k in r.MI){ const E=r.MI[k]._e; if(E){ console.log('eM',JSON.stringify(Object.fromEntries(Object.entries(E).map(([t,e])=>[t,+(e[1]/e[0]).toFixed(3)])))); delete r.MI[k]._e; } } for(const k in r.MI){ const X=r.MI[k]._x; if(X){ console.log(k.slice(0,30),'GBout DPp',(X.dp/X.n).toFixed(3),'IFH/GBh',(X.ifh/X.h).toFixed(3)); if(process.env.IFHF&&X.L)fs.writeFileSync(process.env.IFHF,JSON.stringify(X.L)); delete r.MI[k]._x; } } for(const k in r.MI){ const o=f(r.MI[k]); console.log(k.padEnd(40).slice(0,60)+' all '+o.all.slice(1).join(' ')+' | '+['GB','LD','FB','PU','b0','b1','b2','b3','b4'].map(t=>o[t]?t+' '+(o[t][0]/o.all[0]).toFixed(3)+' '+o[t].slice(1).join(' '):'').join(' | ')); } process.exit(0); }
if(process.env.XD)fs.writeFileSync(process.env.XD,JSON.stringify(r.XD)); const A=r.A, pa=A.pa, ab=A.ab, s=A.h-A.d-A.tr-A.hr, f=(x,n=3)=>x.toFixed(n);
const babip=(A.h-A.hr)/Math.max(1,ab-A.so-A.hr+A.sf);
const out={seed:+process.env.SEED||7,games:A.g,AVG:f(A.h/ab),OBP:f((A.h+A.bb+A.hbp)/(ab+A.bb+A.hbp+A.sf)),SLG:f((s+2*A.d+3*A.tr+4*A.hr)/ab),BABIP:f(babip),
  'HR/PA':f(A.hr/pa,4),'2B/PA':f(A.d/pa,4),'3B/PA':f(A.tr/pa,4),'K/PA':f(A.so/pa),'BB/PA':f(A.bb/pa),
  'GB%':f(A.GB/A.bip),'LD%':f(A.LD/A.bip),'FB%':f(A.FB/A.bip),'PU%':f(A.PU/A.bip),
  'R/G':f(A.r/A.g/2,2),'DP/G':f(A.dp/A.g/2,3),'SB/G':f(A.sb/A.g/2,3),'CS/G':f(A.cs/A.g/2,3),'SF/G':f(A.sf/A.g/2,3),'E/G':f(A.e/A.g/2,3),'OFA/G':f(A.ofa/A.g/2,3),
  'IFH/H':f(A.ifh/Math.max(1,A.h-A.hr)),'GBH/H':f(A.gbh/Math.max(1,A.h-A.hr)),catch:A.catch,byType:Object.fromEntries(Object.entries(A.th||{}).map(([k,w])=>[k,[(w[1]/w[0]).toFixed(3),(w[2]/Math.max(1,w[1])).toFixed(3)]])),'pbpB/G':f(A.px/Math.max(1,A.g),0),'ms/G':f(A.ms/Math.max(1,A.g),1),end:r.end,errs:errs.length};
if(r.D){ const q=x=>({RA:f(x.ra/x.n,3),RS:f(x.rs/x.n,3),n:x.n}); out.def={team:r.D.team,base:q(r.D.base),cfPlus15:q(r.D.cf),spdPlus15:q(r.D.spd)}; }
if(errs.length)console.log('errors: '+errs.slice(0,5).join(' | '));
console.log(JSON.stringify(out));
