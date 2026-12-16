/* ===== 선수별 인기(스타성)·유니폼 판매 (cafe 11-28 뤼롱, owner-approved) =====
 - plPop(p) 0~99: popularity separate from performance. Deterministic (hn/u01 hashes, no main RNG): personal appeal (hashed),
   temperament/ambition, position (SS/CF/C, closers/aces), age, local hero (player region = club region), national team, franchise years,
   highlights (major feats in the last two seasons), foreign players a little lower.
 - Club merchandise total is the existing ledger line (19b adMerch). Players only split it: share = (pop/50)^3 x recent performance x role.
   Nothing is added on top, so the club total is unchanged by the split (no double count).
 - Popular stars lift the club total through merchMul (19b, popularity term) and nudge fan sentiment at settlement (merchFanNudge).
 - Settlement (08_season_events) stores each player's season sales in p.mchH ([[year, amount]], last 3 seasons) for every club,
   and the user's top-10 in G.last.mch. Everything is gated by merchOn() (off in world build and before the first processed day). */
const MCH_KEEP=3;
function plPopParts(p){ if(!p)return null; const pe=p.pers||{}, o=[], add=(k,v)=>{ if(v)o.push([k,Math.round(v)]); return v; };
  let v=40+(u01('pop:cha',p.id)-.5)*44; /* personal appeal (looks, talk, fan service), hashed */
  v+=add('성격',((pe.temp??10.5)-10.5)*.7+((pe.amb??11)-11)*.5);
  if(!p.isP)v+=add('포지션',['SS','CF','C'].includes(p.pos)?3:p.pos==='DH'?-2:0); else v+=add('보직',p.role==='CL'?4:p.role==='SP'?1:-2);
  const a=p.age||27; v+=add('나이',a<=24?4:a<=30?2:a>=36?-3:0);
  const t=p.team; let home=false; try{ home=t!=null&&!p.foreign&&p.region&&p.region===teamScoutReg(t); }catch(e){} v+=add('연고 출신',home?6:0);
  const nt=(p.aw||[]).some(x=>/대표/.test(String(x)))||!!(G.nt&&Array.isArray(G.nt.ids)&&G.nt.ids.includes(p.id)); v+=add('국가대표',nt?7:0);
  const yrs=t==null?0:new Set((p.hist||[]).filter(h=>h.src!=='import'&&h.t===t&&h.lvl==='1군').map(h=>h.y)).size; v+=add('프랜차이즈',yrs>=8?6:yrs>=5?3:0);
  const ft=(G.feats||[]).filter(x=>x.pid===p.id&&x.maj&&x.y>=G.year-1).length; v+=add('명장면',Math.min(9,ft*3));
  if(p.foreign)v+=add('외국인',-4);
  return {v:Math.round(clamp(v,5,99)),parts:o}; }
const plPop=p=>{ const r=plPopParts(p); return r?r.v:0; };
const popWord=v=>v>=80?'슈퍼스타급':v>=68?'인기 많음':v>=52?'보통':v>=38?'조용한 편':'무명';
/* season line for the split: this season once it has some games, else last season */
function mchLine(p,y){ const h=seasonTotal(p,y,'1군'); if(h&&((h.pa||0)>=30||(h.outs||0)>=30))return h; return seasonTotal(p,y-1,'1군')||h; }
function mchWeight(p,y){ const h=mchLine(p,y); const war=h?warOf(h,p):0; let sp=0; try{ sp=starPower(p); }catch(e){}
  const perf=clamp(1+war*.12,.6,2.2)+sp/60; const x=!h?0:p.isP?Math.max((h.outs||0)/450,((h.sv||0)+(h.hld||0))/30):(h.pa||0)/450;
  const role=.08+.92*clamp(x,0,1), pop=plPop(p)/50; return pop*pop*pop*perf*role; } /* regulars and stars carry most sales; farm players sell a few */
/* players whose shirts sell: the club's players now (no unsigned rookies before they join) */
function mchPool(tid){ return playersOf(tid).filter(p=>!p.prospect&&!(p.joinY>G.year)); }
/* split a club merchandise amount among its players: [{p, w, sh, v}] sorted by v (amounts sum exactly to total) */
function merchSplit(tid,total,y){ y=y??G.year; const L=mchPool(tid).map(p=>({p,w:mchWeight(p,y)})).filter(x=>x.w>0); const W=sum(L.map(x=>x.w))||1;
  L.forEach(x=>{ x.sh=x.w/W; x.v=Math.floor((total||0)*x.sh); }); L.sort((a,b)=>b.v-a.v||b.w-a.w||String(a.p.id).localeCompare(String(b.p.id)));
  let rest=Math.round(total||0)-sum(L.map(x=>x.v)); for(let i=0;rest>0&&L.length;i=(i+1)%L.length,rest--)L[i].v++; return L; }
const mchOf=(p,y)=>{ const r=(p&&p.mchH||[]).find(x=>x[0]===y); return r?r[1]:null; };
/* team popularity (role-weighted top 3) and the league mean: merchMul popularity term and fan nudge */
/* plPop memo per player: the key holds every input that can change (so the value never depends on when it was first read) */
const _popM=new WeakMap();
function plPopM(p){ const pe=p.pers||{}, k=[G.year,G.day,p.team,p.age,p.pos,p.role,pe.temp,pe.amb,(p.aw||[]).length,(p.hist||[]).length,(G.feats||[]).length,G.nt&&G.nt.ids?G.nt.ids.length:0].join(':'); const c=_popM.get(p); if(c&&c.k===k)return c.v; const v=plPop(p); _popM.set(p,{k,v}); return v; }
function teamPop(tid){ return rosterMemo('mchPop'+tid,()=>{ const L=mchPool(tid).filter(p=>{ const h=mchLine(p,G.year); return h&&((h.pa||0)>=100||(h.outs||0)>=120); }).map(plPopM).sort((a,b)=>b-a).slice(0,3); return L.length?avg(L):45; }); }
/* 12-16: the club's most popular regular (merch synergy, 19b merchSyn) */
function teamPopTop(tid){ return rosterMemo('mchTop'+tid,()=>{ const L=mchPool(tid).filter(p=>{ const h=mchLine(p,G.year); return h&&((h.pa||0)>=100||(h.outs||0)>=120); }).map(plPopM); return L.length?Math.max(...L):45; }); }
const POP_REF=57; /* league-typical team popularity (mean of teamPop over new-game worlds); a constant keeps merchMul cheap (one teamPop per call) */
const lgPop=()=>POP_REF;
const merchPopF=tid=>clamp((teamPop(tid)-lgPop())/160,-.06,.1);
/* settlement: store every club's player sales (all clubs, same rule); returns the rows */
function merchSettle(tid,total,y){ if(!merchOn())return null; const L=merchSplit(tid,total,y); for(const x of L){ if(!(x.v>0))continue; const H=(x.p.mchH||[]).filter(r=>r[0]!==y); H.push([y,x.v]); x.p.mchH=H.slice(-MCH_KEEP); } return L; }
/* fan sentiment from star appeal (settlement, every club): popular clubs gain a little even without top stats */
function merchFanNudge(tid){ if(!merchOn())return 0; const P=prOf(tid); if(!P)return 0; const d=Math.round(clamp((teamPop(tid)-lgPop())/6,-1,2)); if(d)P.fan=clamp(P.fan+d,0,100); return d; }
/* ranking rows for the UI and G.last: top n with last season's sales and % change */
function merchRank(tid,y,n,total){ const L=total!=null?merchSplit(tid,total,y).map(x=>({p:x.p,v:x.v,sh:x.sh})):mchPool(tid).map(p=>({p,v:mchOf(p,y)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const T=total!=null?total:sum(L.map(x=>x.v))||1; return L.slice(0,n||10).map((x,i)=>{ const pv=mchOf(x.p,y-1); return {id:x.p.id,nm:x.p.name,v:x.v,sh:x.sh??x.v/T,pv,ch:pv>0?Math.round((x.v/pv-1)*100):null,rk:i+1}; }); }
