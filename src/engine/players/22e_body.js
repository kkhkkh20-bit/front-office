/* ===== Body: height/weight that agree with the tools (owner 11-24: "1B are big sluggers with slow feet; lean players look lean, heavy players are slow but powerful") =====
 - bodyOf(p) is a pure read (no RNG, no writes): height is fixed per player (hashed, or stored p.ht for drafted/amateur players and sons),
   weight comes from the tools (power vs speed, position, age), so a fast 1B looks lean and a slugger looks heavy. Prospects keep their scouted p.wt.
   Old saves need no migration: every player gets a body the first time it is read, and the same input always gives the same body.
 - New players made after the world is built (draft, amateurs, foreign candidates, tryouts, FA fill) first get a body type, then their
   speed/power/range are pulled toward it with the overall kept (setOvr). Off while the new world is built and through its first preseason,
   so a new game starts identical to main (same gate as the Asia-quota cap, aqCapOn). No main R() calls: noise is hn() hashed by id. */
const BODY_POS={C:1,'1B':1.2,DH:1.2,'3B':.45,LF:.3,RF:.35,CF:-.9,'2B':-.8,SS:-1};
function bodyOn(){ return typeof G!=='undefined'&&!!G&&!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&G.user!==-1&&Array.isArray(G.teams)&&G.teams.length>0&&!(G.year===(G.startY??G.year)&&period()==='pre'); }
/* height: stored (drafted/amateur players, sons) or the same hashed formula as before 11-24, so heights already seen in old saves and the OB records of a new world stay as on main */
function bodyHt(p){ if(p.ht>0)return p.ht; const r=p.r||{}; return Math.round(clamp((p.isP?184:179)+hn('ht',p.id)*5+(p.isP?((r.stf??50)-50)*.08:((r.pow??50)-50)*.06),166,198)); }
/* stockiness in sd units: hitters from power vs speed (plus a little position and personal noise), pitchers from stuff (power arms are bigger) */
function bodyZ(p){ const r=p.r||{}, v=k=>r[k]??50;
  if(p.isP)return clamp(.8*hn('bmi',p.id)+(v('stf')-v('ctl'))/40+(v('stf')-50)/40,-2.2,2.6);
  return clamp(.8*(v('pow')-v('spd')-1)/11+.3*(BODY_POS[p.pos]||0)+.45*hn('bmi',p.id),-2.3,2.8); }
function bodyBmi(p){ const age=clamp(((p.age||27)-26)*.07,-.4,.6); return p.isP?25.3+1.8*bodyZ(p)+age:25.6+2.1*bodyZ(p)+age+(p.foreign==='용병'?.4:0); }
function bodyOf(p){ const ht=bodyHt(p), m=(ht/100)**2; const wt=p.wtE>0?p.wtE:p.wt>0&&(p.prospect||!p.r)?p.wt:Math.round(clamp(bodyBmi(p)*m,p.isP?68:65,p.isP?122:120)); return {ht,wt,bmi:wt/m}; }
const bodyTxt=p=>{ const b=bodyOf(p); return b.ht+'cm '+b.wt+'kg'; };
/* portraits: drawn face fatness (faces.js 0..1) and photo width factor, both bucketed so face caches stay small */
function bodyFat(p){ if(!p||p.persona||p.id==null||(!p.r&&!(p.wt>0)))return null; const b=bodyOf(p); return Math.round(clamp((b.bmi-21.5)/9.5,0,1)*9)/10; }
/* pull a hitter's tools toward body type z (keeps ovr when o0 given). Slugger spots (1B/DH/C) never keep elite speed */
function bodyTiltR(r,pos,z){ const d=z*3.4; r.pow=clamp(r.pow+d,20,80); r.spd=clamp(r.spd-d*1.3,20,80); if(z>.5&&pos!=='C')r.def=clamp(r.def-(z-.5)*1.5,20,80);
  const lag={'1B':6,DH:6,C:9}[pos]; if(lag){ const cap=Math.min(52,(r.con+r.pow+r.eye)/3-lag); if(r.spd>cap)r.spd=Math.max(20,cap+(r.spd-cap)*.25); } } /* 1B/DH/C: feet always behind the bat (and never elite) */
function bodyFit(p){ if(p.isP||!p.r||p.r.spd==null||!bodyOn())return; const r=p.r, o0=ovr(p);
  const z=clamp(.35*(r.pow-r.spd-1)/11+.8*(BODY_POS[p.pos]||0)+.55*hn('bz',p.id),-2.2,2.6); bodyTiltR(r,p.pos,z); setOvr(p,o0);
  const sp=p.age<=25?specRoll(p.id,p.pos):null; if(sp){ /* specialists are young: born-fast or natural-glove prospects, not veterans signed for one tool */ specTilt(r,sp,p.id); p.spec=sp; for(let i=0;i<4;i++){ const d=o0-ovr(p); for(const k in r)if(k!=='vit'&&!SPEC_LOCK[sp].includes(k))r[k]=clamp(r[k]+d*1.2,20,80); } roundR(p); } }
/* Specialists (cafe 11-24 뚜땅 + owner: born-fast runners and glove-first players should exist before the draft, so pinch runners and defensive subs have real candidates).
   A hashed share of new hitters at fitting positions get one elite tool (speed or glove, 70~80) and a weaker bat; the overall is kept by moving the other tools.
   Never on 1B/DH (and no speed specialists at C). No main RNG; same gate as bodyFit (off while the world is built) */
const SPEC_P={speed:{CF:.10,SS:.07,'2B':.08,LF:.07,RF:.05,'3B':.03},glove:{SS:.09,CF:.07,'2B':.07,C:.08,'3B':.05,RF:.03}}, SPEC_KEY={speed:'spd',glove:'def'}, SPEC_LOCK={speed:['spd'],glove:['def','spd']}; /* tools kept when the overall is rebalanced: a glove man keeps his feet too */
function specU(k,id){ let h=rngHash(k,id)>>>0; h^=h>>>16; h=Math.imul(h,0x85ebca6b)>>>0; h^=h>>>13; h=Math.imul(h,0xc2b2ae35)>>>0; h^=h>>>16; return (h>>>0)/4294967296; } /* fmix32 so sequential ids spread evenly */
function specRoll(id,pos){ const u=specU('spec1124',id); let acc=0; for(const sp of ['speed','glove']){ acc+=(SPEC_P[sp][pos]||0); if(u<acc)return sp; } return null; }
function specTilt(r,sp,id){ const t=70+10*specU('spec1124v',id), k=SPEC_KEY[sp]; r[k]=Math.max(r[k],t); if(sp==='speed'){ r.pow=clamp(r.pow-6,20,80); r.def=Math.max(r.def,48); /* a usable pinch runner has the basics in the field */ } else { r.con=clamp(r.con-3,20,80); r.pow=clamp(r.pow-4,20,80); } }
/* amateur entry (13_amateur_league amGenEntry): stored random height/weight + position build, then the graduation-year tools rS (before the
   planned growth tot is taken off) are pulled toward that body with amOvr kept, and e.r is rebuilt the same way as before (rS - tot) */
function bodyFitAm(e,rS,tot){ if(e.P||!rS||rS.spd==null||!bodyOn())return; e.wt=Math.round(clamp(e.wt+(BODY_POS[e.pos]||0)*6,55,112));
  const z=clamp((e.wt/(e.ht/100)**2-22.6)/2,-2.2,2.6), r=Object.assign({},rS), o0=amOvr(false,r); bodyTiltR(r,e.pos,z);
  for(let i=0;i<3;i++){ const d=o0-amOvr(false,r); for(const k in r)r[k]=clamp(r[k]+d,2,80); }
  const sp=specRoll(e.id,e.pos); if(sp){ specTilt(r,sp,e.id); e.spec=sp; for(let i=0;i<5;i++){ const d=o0-amOvr(false,r); for(const k in r)if(!SPEC_LOCK[sp].includes(k))r[k]=clamp(r[k]+d*1.25,2,80); } } /* born-fast / glove-first amateurs (specialists) */
  for(const k in r)e.r[k]=Math.round((r[k]-tot*(sp&&k===SPEC_KEY[sp]?.3:1))*10)/10; e.bz=1; } /* the specialist tool is mostly there already at entry (born fast / natural glove), it grows little */
/* Cafe 11-25 (뚜땅: few fast domestic runners in drafts). Amateur cohorts made while the world was built (and in saves from before 11-24) never got the
   specialist roll, so the first three draft classes of a new game had no born-fast or glove-first players. Each Jan 1 (amYearStart, after the winter growth)
   those entries get the same hashed roll as new entries, on their graduation-year tools (current + planned growth), overall kept. RNG-free, flagged (spl) so it
   runs once per entry; gated by bodyOn, so the new world and its first preseason stay as on main. */
function amSpecLate(){ if(!bodyOn())return 0; const U=amPipe(); let n=0; for(const e of Object.values(U.L)){ if(e.P||e.bz||e.spl||!e.r||e.r.spd==null)continue; e.spl=1;
    const sp=specRoll(e.id,e.pos); if(!sp)continue; const rem=(e.gp||[]).reduce((a,x)=>a+(x||0),0), r={}; for(const k in e.r)r[k]=e.r[k]+rem; const o0=amOvr(false,r); specTilt(r,sp,e.id);
    for(let i=0;i<5;i++){ const d=o0-amOvr(false,r); for(const k in r)if(!SPEC_LOCK[sp].includes(k))r[k]=clamp(r[k]+d*1.25,2,80); }
    const cut=k=>r[k]-rem*(k===SPEC_KEY[sp]?.3:1); if(Math.abs(amOvr(false,r)-o0)>1||Object.keys(r).some(k=>cut(k)<2))continue; /* too raw to carry an elite tool with the overall kept (tools at the floor): no specialist */
    for(const k in r)e.r[k]=Math.round(Math.min(80,cut(k))*10)/10; e.spec=sp; n++; } return n; }
/* Cafe 11-25 (뚜땅): foreign hitters were faster than domestic ones (20-80 speed on rosters: mean 58 vs 42, a third at 70+), because every tool follows the
   overall and import bats are better hitters. KBO imports are bought for the bat: speed is set by position, not by the overall (1B/DH/C slow, CF/2B/SS a bit
   above average), and only a hashed few (7%, never 1B/DH/C) are real speedsters (64~76, the bat a little weaker). Others are only pulled down (a slow bat stays
   slow); the overall is kept by moving the difference into power/contact/eye. RNG-free (hashed by id); same gate as bodyFit, so the new world and its first preseason are unchanged. */
const F_SPD_POS={'1B':38,DH:36,C:36,LF:44,RF:44,'3B':42,CF:52,'2B':49,SS:49};
function fSpdShape(p){ if(p.isP||!p.r||p.r.spd==null||p.foreign!=='용병'||!bodyOn())return 0; const r=p.r, o0=ovr(p), s0=r.spd;
  const fast=!['1B','DH','C'].includes(p.pos)&&specU('fspd1125',p.id)<.07, t=fast?64+12*specU('fspd1125v',p.id):(F_SPD_POS[p.pos]??44)+5*hn('fspd1125',p.id);
  if(!fast&&s0<=t)return 0; r.spd=fast?Math.max(s0,t):clamp(t+(s0-t)*.2,20,80);
  for(let i=0;i<6;i++){ const d=o0-ovr(p); if(Math.abs(d)<.01)break; r.pow=clamp(r.pow+d*1.6,20,80); r.con=clamp(r.con+d,20,80); r.eye=clamp(r.eye+d*.8,20,80); }
  roundR(p); return s0-r.spd; }
