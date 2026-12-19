/* ===== 감독 모드 엔진(구단주 11-24 "레더는 감독모드로, OOTP처럼"): docs/plans/2026-11-25-ladder-manager-mode.md =====
   simGame0 asks options.mgr (an MG object from mgNew) once before every step of the plate-appearance loop (mgPA -> mgAsk), cupMatch asks once
   before the game ('pre': lineup / starter). A null answer is the AI default = the exact existing code path, so a game whose answers are all null
   is byte-identical to simGame (same box, pbp and main RNG stream). The same orders work for either side (h/a): the user team and the AI follow
   the same rules; the AI simply keeps answering null (its existing policy).
   Stepping is replay: a driver re-runs the game from its seed with the decision log {d:{ask index: decision}, at: asks resolved} and throws
   MG pause at the first unresolved ask it wants to show (mgAsk). The same replay is the verification path (deterministic re-sim).
   New randomness only through MG.R(tag) = withRng(rngHash('mg1125', game key, tag, n), R): main R() call sites are only the existing ones. */
const MG_PC_MAX=140, MG_VISITS=3, MG_WARM=2; /* manual pitching safety cap (pitches), mound visits per game, asks a reliever needs to warm up */
function mgNew(log,side,stop,o){ log=log||{d:{},at:0}; if(!log.d)log.d={}; return Object.assign({log,side,stop:stop||null,n:0,sd:null,S:null,so:{pc:'a',sub:'a',run:'a'},hold:0,ap:null,warm:{},cold:{},calm:{},mv:0,mvI:{},cur:null,pre:null},o||{}); }
/* one ask. i < log.at: replay the recorded answer (null = AI). Otherwise stop() may pause (throws, the snapshot is built lazily). */
function mgAsk(MG,info,mk){ const i=MG.n++, L=MG.log; info.gi=MG.gi; if(i<(L.at|0))return mgClean(L.d[i]);
  if(MG.stop&&MG.stop(i,info)){ const e=new Error('mg pause'); e.mgPause=1; e.i=i; e.gi=MG.gi; e.snap=mk?mk():null; if(e.snap){ e.snap.i=i; e.snap.info=info; } throw e; }
  if(MG.pol){ const d=mgClean(MG.pol(info,mk)); mgLogPut(L,i,d); return d; } /* policy driver (tests, parity): answers on the spot and records the answer like a user would */
  L.at=i+1; return null; }
const mgClean=d=>d&&typeof d==='object'?d:null;
/* the driver records a decision at the paused ask and moves on */
function mgLogPut(log,i,d){ if(!log.d)log.d={}; if(d&&typeof d==='object'&&Object.keys(d).length)log.d[i]=d; else delete log.d[i]; log.at=Math.max(log.at|0,i+1); return log; }
function mgReset(){ PSG=0; SIM_NEUT=0; CLUTCH=0; RSP0=false; LBIP=null; MGQ=null; BPH=0; } /* after a pause thrown out of simGame0 */
const mgMine=(MG,s)=>!!MG&&MG.sd===s;
const mgMan=(MG,s,k)=>!!MG&&MG.sd===s&&MG.so[k]==='m';
/* manual pitching: the AI does not change our pitcher (half-start, pitch limit, blow-up, late fire) until the safety cap */
function mgPcHold(MG,fs){ if(!MG||MG.sd!==fs||MG.so.pc!=='m'||!fs.cur)return false; const x=fs.box.get(fs.cur.id); return !(x&&x.pc>=MG_PC_MAX); }
/* hold runner: fewer and less successful steals against us */
const mgHoldT=(MG,fs)=>MG.sd===fs&&MG.hold?.55:1, mgHoldS=(MG,fs)=>MG.sd===fs&&MG.hold?.05:0;
/* steal decision: f() is the AI's existing attempt check (main R() draws stay exactly where they were); an order overrides it */
function mgStOrd(MG,bs){ return !!MG&&MG.sd===bs&&!!MG.cur&&MG.cur.st!=null; } /* the user's own steal order this PA (overrides the AI decision in mgSt) */
const MG_RUNPL=new Set(['hr','rh','sac','bh','sq','ss']); /* 12-18 QC: the user's own runner/bunt play this PA also calls off the AI's steal (the AI's draws in f() are still made) */
function mgSt(MG,bs,to,f){ if(!MG||MG.sd!==bs)return f(); const ai=f(), P=MG.cur; if(P&&P.st!=null){ const s=P.st; return s==='d'?true:+s===to; } if(P&&MG_RUNPL.has(P.pl))return false; return MG.so.run==='m'?false:ai; }
/* fielding alignment from a compact order {i: infield in, dp: double-play depth, c: corners in, l: guard lines, s: shift -1..1, o: OF -1 shallow / 0 / +1 deep} */
function mgAlign(a){ if(!a||typeof a!=='object')return null; const s=clamp(+a.s||0,-1,1), o=+a.o||0, A={};
  if(a.i)A.ifIn=1; else if(a.dp)A.dp=1; if(a.c)A.cin=1; if(a.l)A.ln=1; if(s)A.shift=s; if(o)A.of=o<0?-7:6; return Object.keys(A).length?A:null; }
function mgElig(fs,p,day){
  return !!p&&p.isP&&p.team===fs.tid&&p!==fs.cur&&!fs.used.has(p.id)&&p.lastApp!==day
    &&healthyAt(p,day)&&!mcfPitchRest(p,day)&&(fs.pen.includes(p)||(fs.spAll||[]).includes(p));
}
/* bullpen for the panel/orders: the relievers of the game side plus rested starters (same pool the AI's reserve search uses) */
function mgPen(fs){ const m=new Map(); for(const p of [...(fs.pen||[]),...(fs.spAll||[])])if(p&&p.isP)m.set(p.id,p); return [...m.values()]; }
/* ---- applying orders (between plate appearances) ---- */
function mgPitch(MG,X,id){ const fs=X.fs, p=G.players[id]; if(!mgElig(fs,p,X.day))return false; const lead=-X.lead(), nr=X.base.filter(Boolean).length;
  fs.exit[fs.cur.id]=lead; fs.cur=p; fs.curIsSP=false; fs.used.add(p.id); fs.box.set(p.id,pz()); fs.entry[p.id]=lead; (fs.entryR=fs.entryR||{})[p.id]=nr; fs.pitchers.push(p.id);
  const w=MG.warm[p.id]; if(!(w!=null&&MG.n-w>MG_WARM))MG.cold[p.id]=3; delete MG.warm[p.id]; /* not warmed: first three batters with a fatigue penalty */
  if(X.ev.length<400)X.ev.push({h:X.half,t:`투수 교체: ${p.name}${MG.cold[p.id]?' (몸이 덜 풀림)':''}`}); if(X.pbp.length<1000)X.pbp.push([X.half,'PC',p.id]); return true; }
function mgWarm(MG,X,id){ const p=G.players[id]; if(!mgElig(X.fs,p,X.day)||MG.warm[id]!=null)return false; MG.warm[id]=MG.n; if(X.ev.length<400)X.ev.push({h:X.half,t:`불펜: ${p.name} 몸 풀기`}); return true; }
function mgVisit(MG,X){ const fs=X.fs, c=fs.cur; if(!c||MG.mv>=MG_VISITS||MG.mvI[c.id]===X.half)return false; MG.mv++; MG.mvI[c.id]=X.half; MG.calm[c.id]=3; const x=fs.box.get(c.id); fs.rH={id:c.id,r:x?x.r:0,h:fs.hNow}; /* the blow-up hook starts counting again */ if(X.ev.length<400)X.ev.push({h:X.half,t:`마운드 방문: ${c.name}`}); return true; }
function mgSwap(s,p,q,pos){ const i=s.order.indexOf(p); (s.outI=s.outI||{})[p.id]=i; (s.subIn=s.subIn||{})[q.id]=i; s.order[i]=q; s.posOf[q.id]=pos; s.out.push(p); s.bench.splice(s.bench.indexOf(q),1); s.box.set(q.id,bz()); s.defv=sideDefV(s); sideTraits(s); }
const mgBenchOk=(s,q)=>!!q&&!q.isP&&s.bench.includes(q)&&!s.order.includes(q)&&!s.out.includes(q)&&!(q.injOut>0);
function mgLineupMark(s,X,runner){ s.changes.push({at:X.pbp.length,half:X.half,...(runner?{runner}:{}),lineup:s.order.map((p,o)=>({id:p.id,n:p.name,o,pos:s.posOf[p.id]}))}); }
function mgDefSub(MG,X,ds){ const fs=X.fs; if(!Array.isArray(ds))return false; const p=G.players[ds[0]], q=G.players[ds[1]]; if(!p||!fs.order.includes(p)||!mgBenchOk(fs,q))return false;
  const pos=ds[2]&&ORDER.includes(ds[2])?ds[2]:fs.posOf[p.id]; if(!pos)return false; const old=fs.posOf[p.id]; if(pos!==old&&!fs.order.some(z=>z!==p&&fs.posOf[z.id]===pos))return false; fdOutsAt(fs,X.outs); if(pos!==old){ const o=fs.order.find(z=>z!==p&&fs.posOf[z.id]===pos); if(!o)return false; fs.posOf[o.id]=old; } /* the new man takes pos; whoever played pos moves to the vacated spot */
  mgSwap(fs,p,q,pos); mgLineupMark(fs,X); if(X.ev.length<400)X.ev.push({h:X.half,t:`수비 교체: ${p.name} → ${q.name}(${POSS[pos]||pos})`}); return true; }
function mgPinchHit(MG,X,id){ const bs=X.bs, i=bs.idx%bs.order.length, p=bs.order[i], q=G.players[id]; if(!p||!mgBenchOk(bs,q))return false; const pos=bs.posOf[p.id];
  mgSwap(bs,p,q,pos); bs.phN=(bs.phN||0)+1; if(DFX_GRP[pos]&&dfxOn())(bs.pinch=bs.pinch||{})[q.id]=1; /* 12-18 QC: same follow-up mark as the AI's pinch hitter (06_game dfxFollow runs only while subs are on auto) */ mgLineupMark(bs,X); if(X.ev.length<400)X.ev.push({h:X.half,t:`대타: ${p.name} → ${q.name}(${POSS[pos]||pos})`}); return true; }
function mgPinchRun(MG,X,pr){ const bs=X.bs; if(!Array.isArray(pr))return false; const k=pr[0]|0, o=X.base[k], q=G.players[pr[1]]; if(k<0||k>2||!o||!bs.order.includes(o)||!mgBenchOk(bs,q))return false;
  const pos=bs.posOf[o.id]; mgSwap(bs,o,q,pos); bs.prN=(bs.prN||0)+1; if(DFX_GRP[pos]&&dfxOn())(bs.pinch=bs.pinch||{})[q.id]=1; X.base[k]=q; const {runnerRefs,resp,ueR}=X; const ref=runnerRefs.get(o.id); if(ref){ ref.id=q.id; runnerRefs.set(q.id,ref); runnerRefs.delete(o.id); } if(resp.has(o.id)){ resp.set(q.id,resp.get(o.id)); resp.delete(o.id); } if(ueR.delete(o.id))ueR.add(q.id); /* the runner's scoring responsibility moves with the base (as prSub) */
  mgLineupMark(bs,X,[k,o.id,q.id]); if(X.ev.length<400)X.ev.push({h:X.half,t:`대주자: ${o.name} → ${q.name}`}); return true; }
/* pickoff throw ordered by the manager: separate stream; a good move (hold) and a slow runner make outs more likely, a bad throw moves him up */
function mgPickoff(MG,X){ const fs=X.fs, k=X.base[0]&&!X.base[1]?0:X.base[1]&&!X.base[2]?1:-1; if(k<0)return null; const r=X.base[k], u=MG.R('pko');
  const pO=clamp(.03+(holdOf(fs.cur)-50)*.0012-((r.r&&r.r.spd||50)-50)*.0004+(k===1?-.012:0),.008,.07), pE=.012;
  MG.pkN=(MG.pkN||0)+1;
  if(u<pO){ X.base[k]=null; X.outs++; fs.box.get(fs.cur.id).outs++; const trap=fdPickOut(fs,r,k+2,u/pO); X.earnedPlay({o:'CS',runner:X.runnerRefs.get(r.id),from:k+1,to:k+2}); if(X.pbp.length<1000){
      const x=[X.half,'CS',r.id,X.outs,X.base.map(x=>x?x.id:0),'PK'];
      if(trap)x[24]=trap;
      X.pbp.push(x);
    } if(X.ev.length<400)X.ev.push({h:X.half,t:`견제사: ${r.name}`}); return 'c'; }
  if(u<pO+pE)fdPickError(fs,r,k+2,(u-pO)/pE,X.calAdv); else if(X.ev.length<400)X.ev.push({h:X.half,t:`견제: ${r.name} 귀루`}); return null; }
/* the step at the top of the PA loop: ask, then apply standing orders and between-PA moves. Returns 'c' when the loop must start again (out made). */
function mgPA(MG,X){ const off=MG.sd===X.bs, def=MG.sd===X.fs; MG.cur=null; if(!off&&!def)return null;
  const info={pt:'pa',k:X.pbp.length,inn:X.inn,top:!X.isBot,outs:X.outs,off,risp:!!(X.base[1]||X.base[2]),on:X.base.filter(Boolean).length,lead:off?X.lead():-X.lead()};
  const d=mgAsk(MG,info,()=>mgSnap(MG,X)); if(!d)return null;
  if(d.so&&typeof d.so==='object')for(const k of ['pc','sub','run'])if(d.so[k]==='a'||d.so[k]==='m')MG.so[k]=d.so[k];
  const P={}; MG.cur=P;
  if(def){ if(d.al!==undefined){ X.fs.align=mgAlign(d.al); X.fs.alU=X.fs.align?1:0; if(!X.fs.alU)X.fs.align=X.fs.al0??null; } /* 12-06g2: the user's own alignment; none = the situational one (06_game tacAlign) */ if(d.hold!=null)MG.hold=d.hold?1:0; if(d.ap!==undefined)MG.ap=d.ap==='k'||d.ap==='c'?d.ap:null;
    if(d.mv)mgVisit(MG,X); if(d.wu)mgWarm(MG,X,d.wu); if(d.pc)mgPitch(MG,X,d.pc); if(d.ds)mgDefSub(MG,X,d.ds);
    if(d.ibb)P.ibb=1; else if(d.pa2)P.pa2=1;
    if(d.pko&&mgPickoff(MG,X)==='c'){ MG.cur=null; return 'c'; } }
  if(off){ if(d.pr)mgPinchRun(MG,X,d.pr); if(d.ph)mgPinchHit(MG,X,d.ph); if(d.st!=null)P.st=d.st; if(d.pl!=null)P.pl=d.pl; }
  return null; }
/* the plate appearance itself: outcome modifiers, IBB, bunts, squeezes, hit-and-run. Returns null for a plain AI PA. */
const MG_PLAY={hr:{k:.72,bb:.75,hr:.6,bab:1.03,la:-6},rh:{k:.9,bb:.95,hr:.9,bab:1.01,la:-2},tk:{k:1.12,bb:1.35,hr:.8,bab:.97,la:0},sw:{k:1.08,bb:.8,hr:1.15,bab:1,la:2}};
function mgPlay(MG,X,b){ const off=MG.sd===X.bs, def=MG.sd===X.fs; if(!off&&!def)return null; const P=MG.cur||{}, base=X.base, outs=X.outs, S={q:null,fp:0,pcd:0}; let q=null; const Q=()=>q||(q={k:1,bb:1,hr:1,bab:1,la:0}), mul=m=>{ const z=Q(); for(const k of ['k','bb','hr','bab'])z[k]*=m[k]; z.la+=m.la||0; };
  if(def){ if(P.ibb){ S.ibb=1; return S; } if(P.pa2)mul({k:.9,bb:2.6,hr:.45,bab:.92});
    if(MG.ap==='k'){ mul({k:1.1,bb:1.08,hr:1,bab:1.01}); S.pcd=1; } else if(MG.ap==='c'){ mul({k:.88,bb:.86,hr:1,bab:1.015}); S.pcd=-1; }
    if(MG.hold&&base[0]&&!base[1])mul({k:1,bb:1,hr:1,bab:1.02});
    const id=X.fs.cur.id; if(MG.cold[id]>0){ S.fp+=.8; MG.cold[id]--; } if(MG.calm[id]>0){ S.fp-=.5; MG.calm[id]--; } }
  if(off){ const pl=P.pl;
    if(pl===0||pl==='0'||pl==='n')S.bu=0;
    else if(pl==='sac'&&(base[0]||base[1])&&!base[2]&&outs<2||pl==='bh'&&!base[2])S.bu=pl;
    else if((pl==='sq'||pl==='ss')&&base[2]&&outs<2){ const r=base[2], pd=clamp(.74+((b.r.con||50)-50)*.004+(pl==='ss'?.05:0),.5,.92), u=MG.R('sq');
      if(u<pd)S.sq={pl,down:1,hit:MG.R('sqh')<clamp(.08+((b.r.spd||50)-50)*.004,.02,.2),safe:pl==='sq'?1:MG.R('sss')<clamp(.5+((r.r.spd||50)-50)*.012,.15,.9)?1:0};
      else if(pl==='sq'){ const pop=MG.R('sqp')<.35; S.sq=pop?{pl,pop:1,dbl:MG.R('sqx')<.5?1:0}:{pl,again:1,cs:1}; }
      else S.sq={pl,again:1}; }
    else if((pl==='hr'||pl==='rh')&&base[0]&&!base[1]&&outs<3){ const r=base[0]; S.go=r.id; S.pl=pl; S.ord=1; mul(MG_PLAY[pl]); S.alT={hrun:1};
      S.dbl=MG.R('dbl')<.45; S.ksb=MG.R('ksb')<clamp(.65+((r.r.spd||50)-50)*.007+coachRunAdj(X.bs.tid)+stealAdj(r,X.fs)-(pl==='hr'?.12:0),.3,.9); }
    else if(pl==='tk'||pl==='sw'){ mul(MG_PLAY[pl]); S.ord=1; }
    else if(MG.so.run==='m')S.bu=0; }
  S.q=q; return S.q||S.ibb||S.bu!==undefined||S.sq||S.go||S.fp||S.pcd?S:null; }
/* bunt decision: aiTry is the AI's existing attempt (its R() draw already made); returns null | 'sac' | 'bh' */
/* 12-18 QC: an applied swing order of the user (hit-and-run, run-and-hit, take, swing away) beats the AI's bunt on the same PA; the AI's draw was already made, so main R() is unchanged */
function mgBunt(S,aiTry){ if(!S||S.bu===undefined)return aiTry&&!(S&&S.ord)?'sac':null; return S.bu||null; }
/* ---- snapshots for the manager screen (plain data: the game world is gone after the pause) ---- */
function mgPl(p){ if(!p)return null; const r=p.r||{}, o={id:p.id,n:p.name,pos:p.pos,isP:p.isP?1:0,bt:p.bt||'',th:p.th||'',ovr:Math.round(ovr(p)),fat:Math.round(p.fat||0),inj:p.injOut>0?1:0};
  o.r=p.isP?{stf:Math.round(r.stf||0),ctl:Math.round(r.ctl||0),sta:Math.round(r.sta||0)}:{con:Math.round(r.con||0),pow:Math.round(r.pow||0),eye:Math.round(r.eye||0),spd:Math.round(r.spd||0),def:Math.round(r.def||0)}; return o; }
function mgSide(MG,s,day){ const box={}; for(const [id,x] of s.box)box[id]=Object.assign({},x); const pen=mgPen(s).filter(p=>p!==s.cur).map(p=>({id:p.id,ok:mgElig(s,p,day)?1:0,used:s.used.has(p.id)?1:0,warm:MG&&MG.sd===s&&MG.warm[p.id]!=null?(MG.n-MG.warm[p.id]>MG_WARM?2:1):0,sp:(s.spAll||[]).includes(p)?1:0}));
  return {tid:s.tid,name:(team(s.tid)||{}).nick||'',order:s.order.map(p=>p.id),pos:Object.fromEntries(s.order.map(p=>[p.id,s.posOf[p.id]])),idx:s.idx|0,bench:s.bench.filter(q=>!q.isP&&!s.order.includes(q)&&!s.out.includes(q)&&!(q.injOut>0)).map(q=>q.id),out:s.out.map(p=>p.id),cur:s.cur?s.cur.id:null,sp:s.sp?s.sp.id:null,pitchers:s.pitchers.slice(),pen,box,al:s.align||null}; }
function mgSnap(MG,X){ const S=MG.S, P={}, add=p=>{ if(p&&!P[p.id])P[p.id]=mgPl(p); };
  for(const k of ['h','a']){ const s=S[k]; for(const p of [...s.order,...s.bench,...s.out,...mgPen(s),s.cur])add(p); for(const id of s.pitchers)add(G.players[id]); }
  for(const r of X.base)add(r); const bs=X.bs, b=bs.order[bs.idx%bs.order.length], od=bs.order[(bs.idx+1)%bs.order.length];
  return {pt:'pa',me:MG.side,off:MG.sd===bs,inn:X.inn,top:!X.isBot,half:X.half,outs:X.outs,score:{h:X.score.h,a:X.score.a},line:{h:X.line.h.slice(),a:X.line.a.slice()},hits:{h:X.hits.h.slice(),a:X.hits.a.slice()},runs:X.runs,base:X.base.map(r=>r?r.id:0),bat:b?b.id:null,od:od?od.id:null,pit:X.fs.cur?X.fs.cur.id:null,
    sides:{h:mgSide(MG,S.h,X.day),a:mgSide(MG,S.a,X.day)},P,dim:bpDim(),fpos:mgFpos(X.fs,b),pbp:X.pbp.slice(),ev:X.ev.slice(-40),mg:{so:Object.assign({},MG.so),hold:MG.hold,ap:MG.ap,mv:MG_VISITS-MG.mv,mvNow:MG.sd===X.fs&&X.fs.cur?MG.mvI[X.fs.cur.id]===X.half:false,cold:Object.assign({},MG.cold),pcMax:MG_PC_MAX}}; }
/* ---- pre-game: lineup (nine players, positions, order) and starter for the managed side ---- */
function mgPreSnap(MG,C,s,o){ const P={}, add=p=>{ if(p&&!P[p.id])P[p.id]=mgPl(p); }; for(const p of [...C.lineup.map(x=>x[0]),...C.bench,...C.rot,...C.pen,...o.order,o.sp])add(p);
  return {pt:'pre',me:MG.side,P,mine:{order:s.order.map(p=>p.id),pos:Object.fromEntries(s.order.map(p=>[p.id,s.posOf[p.id]])),sp:s.sp.id,bench:s.bench.map(p=>p.id),rot:C.rot.map(p=>p.id),pen:C.pen.map(p=>p.id),name:(team(s.tid)||{}).nick||''},opp:{order:o.order.map(p=>p.id),pos:Object.fromEntries(o.order.map(p=>[p.id,o.posOf[p.id]])),sp:o.sp.id,name:(team(o.tid)||{}).nick||''}}; }
/* apply {ln:[[id,pos] x9], sp:id}. Invalid orders are ignored as a whole (AI lineup stays). No RNG. */
function mgLineup(s,C,d){ if(!d)return false; const ok=p=>p&&!(p.injOut>0); let done=false;
  if(Array.isArray(d.ln)&&d.ln.length===9){ const pool=new Map([...C.lineup.map(x=>x[0]),...C.bench].filter(p=>p&&!p.isP&&ok(p)).map(p=>[p.id,p])), seen=new Set(), poss=new Set(), L=[];
    for(const x of d.ln){ const p=pool.get(Array.isArray(x)?x[0]:null), pos=Array.isArray(x)?x[1]:null; if(!p||seen.has(p.id)||!ORDER.includes(pos)||poss.has(pos)){ L.length=0; break; } seen.add(p.id); poss.add(pos); L.push([p,pos]); }
    if(L.length===9){ const ln={}; for(const [p,pos] of L)ln[pos]=p; s.order=L.map(x=>x[0]); s.posOf={}; for(const [p,pos] of L)s.posOf[p.id]=pos; s.bench=[...pool.values()].filter(p=>!seen.has(p.id)); s.defv=teamDefV(ln); s.start=s.order.map((p,o)=>({id:p.id,n:p.name,o,pos:s.posOf[p.id]})); done=true; } }
  if(d.sp!=null){ const p=[...C.rot,...C.pen].find(x=>x&&x.id===d.sp); if(ok(p)&&p!==s.sp){ s.sp=s.cur=p; s.used=new Set([p.id]); s.pitchers=[p.id]; s.pen=C.pen.filter(x=>x!==p&&ok(x)); done=true; } }
  if(done){ s.box=new Map(); s.box.set(s.sp.id,pz()); s.order.forEach(p=>s.box.set(p.bk||p.id,bz())); sideTraits(s); } return done; }
/* bunt for a hit: cut points on the existing bunt roll r -> [hit below, sacrifice below, batter out below, else force]. Bases empty: hit or out */
function mgBhCut(b,base){ const ph=clamp(.18+((b.r.spd||50)-50)*.008+((b.r.con||50)-50)*.002,.05,.45); return base[0]||base[1]?[ph,ph+.5,ph+.8]:[ph,ph,Infinity]; }
/* where the nine fielders stand for this batter (default depth + alignment), physics coordinates in m (x right, y to CF) */
function mgFpos(fs,b){ const D=bpDim(), side=b&&fs.cur?bipSide(b,fs.cur):'R', o={}; for(const pos of ['P','C','1B','2B','3B','SS','LF','CF','RF'])o[pos]=bpStart(fs,pos,D,side).map(v=>Math.round(v*10)/10); return o; }
