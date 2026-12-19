/* ===== 12-16 staff management off (cafe suggestion; OOTP-style "coaching off" switch, owner 12-16) =====
   G.cfg.staffOff=1 is a league setting: every club (user and AI) is run as if it had the same average staff.
   Effects: every staff effect reads a neutral value. Coaches 55 (STAFF_AVG) = the value each coach formula already uses when a club
   has no coach system (coachToolV0/coachRehabV/coachDefenseV/medSncV return 55, coachBuntAdj/coachRunAdj 0) and the point where
   coachDevMult/coachToolMult = 1 and coachBoost = 0. Medical staff 55 (medAb's value before the department exists). Front office:
   share 0 (frtLv 0 = the old value of every hook). Manager (mgrFx): tendencies and abilities 50, the midpoint every formula centres on.
   No vacancy penalty (a vacant coach seat reads 45 when on; off, every seat reads 55).
   Management: the people stay where they are; contract clocks, AI hiring/firing/renewals, markets and staff mail stop, and turning it
   back on resumes the same contracts (years left as they were when it was turned off). Staff ages freeze too; the yearly/monthly
   tick markers keep moving so nothing catches up later. The high-school coach pipeline (shared with scouts) still lists new people.
   Pay: every club pays the same fixed amount (G.cfg.staffPay: the league average of manager + coaches + medical + front office pay
   when it was turned off), charged where staff pay was charged.
   Scouts and analysts stay on (separate switch candidates). RNG: no main R(); missing field = on (old saves). */
const STAFF_AVG=55;
function staffOff(){ return typeof G!=='undefined'&&!!G&&!!G.cfg&&!!G.cfg.staffOff&&!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0); }
const STAFF_OFF_MSG='스태프 운영이 꺼져 있습니다.';
/* the average manager the effect code reads (keeps the real manager's id/name/interim so GM directives keyed on him still match) */
const MGR_AVG0={small:50,pen:50,youth:50,disc:50,tac:50,rest:50,arm:50,dfn:50,eye:50,ego:50,fame:50,rel:60};
let _mgrFxC={g:null,m:{}};
function mgrFx(tid){ const real=mgrOf(tid); if(!staffOff())return real&&real.ovm?ovmAdaptFx(tid,real):real; /* 12-19: an overseas manager's adaptation season (89f) */ if(_mgrFxC.g!==G)_mgrFxC={g:G,m:{}};
  const key=tid+':'+(real&&real.id||'-')+':'+(real&&real.interim?1:0), c=_mgrFxC.m[tid]; if(c&&c.k===key)return c.v;
  const v=Object.assign({},MGR_AVG0,{id:real&&real.id,name:real&&real.name,interim:!!(real&&real.interim),avg:1}); _mgrFxC.m[tid]={k:key,v}; return v; }
/* one club's staff pay as charged today: mc = manager + coach seats (an AI club pays these inside its flat 구단 운영비),
   rest = assistant/playing coaches + medical + front office (charged to AI clubs by aiOpsCost) */
function staffPayParts(tid){ let mc=0, rest=0; const now=c=>c&&!(c.cs!=null&&c.cs>G.year); const m=G.mgr&&G.mgr[tid]; if(now(m))mc+=m.sal||0;
  for(const c of Object.values((G.coach&&G.coach[tid])||{}))if(now(c))mc+=c.sal||0;
  try{ rest+=sum(axOf(tid).filter(now).map(c=>c.sal||0))+pcSalOf(tid,true); }catch(e){} try{ rest+=medSal(tid); }catch(e){} try{ rest+=frtSal(tid); }catch(e){} return {mc,rest}; }
function staffPayAvg(){ const L=(G.teams||[]).map(t=>staffPayParts(t.id)), n=Math.max(1,L.length); return {all:round5(L.reduce((a,x)=>a+x.mc+x.rest,0)/n),mc:round5(L.reduce((a,x)=>a+x.mc,0)/n)}; }
/* the fixed yearly amount every club pays while off */
function staffPayFix(){ const c=typeof G!=='undefined'&&G&&G.cfg; return c&&c.staffOff?(c.staffPay||0):0; }
/* the average manager+coach part, taken out of an AI club's flat 구단 운영비 while off (so it is not paid twice) */
function staffPayAiMC(){ const c=typeof G!=='undefined'&&G&&G.cfg; return c&&c.staffOff?(c.staffPayMC||0):0; }
/* switch: RNG-free. Turning off stores the average pay and the day; turning on keeps every contract as it was */
function staffOffSet(on){ G.cfg=G.cfg||{}; const off=!on; if(off===!!G.cfg.staffOff)return off?'이미 스태프 운영이 꺼져 있습니다.':'이미 스태프 운영이 켜져 있습니다.';
  if(off){ const A=staffPayAvg(); G.cfg.staffPay=A.all; G.cfg.staffPayMC=A.mc; G.cfg.staffOff=1; G.cfg.staffOffD=G.day; G.cfg.staffOffY=G.year; _mgrFxC={g:null,m:{}}; staffOffDaily();
    return `스태프 운영을 껐습니다. 모든 구단이 같은 평균 스태프로 운영되고, 스태프 운영비는 구단마다 연 ${money(G.cfg.staffPay)}입니다.`; }
  delete G.cfg.staffOff; delete G.cfg.staffOffD; delete G.cfg.staffOffY; delete G.cfg.staffPay; delete G.cfg.staffPayMC; _mgrFxC={g:null,m:{}};
  return '스태프 운영을 켰습니다. 감독·코치·프런트·의료진이 원래 계약 그대로 다시 일합니다.'; }
/* while off, the yearly/monthly tick markers of the staff systems keep moving without doing their work, so turning it back on does not
   replay a skipped contract year or market month (the clock stays frozen, it does not catch up) */
function staffOffMark(){ if(!staffOff())return; const o=dobj(G.day);
  const mk=o.y*100+o.m, S=G.medSt; if(S){ S.mon=mk; S.ageY=o.y; if(o.m>=11)S.ctY=o.y; }
  const F=G.frt; if(F){ F.mon=mk; F.ageY=o.y; if(o.m>=11)F.ctY=o.y; if(F.fillY!=null||o.m>=11)F.fillM=mk; }
  G.cmMonth=o.y*100+o.m; }
/* daily while off: keep the tick markers moving and seat a manager where a club has none (a new 창단 드래프트 game starts the user
   without one; off, there is no hiring screen). User: the strongest free candidate on the manager market (tac+disc, then id), signed for
   2 seasons (frozen while off). AI (no seat is normally empty): an acting manager from its own coaches (mkInterim). RNG-free. */
function staffOffAppoint(tid){ const L=(G.mmarket||[]).filter(m=>m&&!m.cm&&m.preT==null&&!m._ipFrom&&m.exT==null&&(m.age||0)<STAFF_RET_AGE)
    .sort((a,b)=>((b.tac||0)+(b.disc||0))-((a.tac||0)+(a.disc||0))||String(a.id).localeCompare(String(b.id)));
  const m=tid===G.user?L[0]:null;
  if(!m){ const n=G.mgr[tid]=mkInterim(tid); try{ staffHistory('mgr',n,'감독대행 선임',tid,'스태프 운영 꺼짐'); }catch(e){} return n; }
  G.mmarket=G.mmarket.filter(x=>x!==m); staffCt(m,2,G.year); m.hD=G.day; if(m.rel==null)m.rel=60; try{ mgrAttr(m); }catch(e){} G.mgr[tid]=m;
  try{ obTaken(m.ob,m); }catch(e){} try{ staffHistory('mgr',m,'선임',tid,'스태프 운영 꺼짐 · 평균 스태프'); }catch(e){} try{ addLog(`스태프 운영이 꺼져 있어 ${m.name} 감독이 지휘를 맡습니다.`); }catch(e){} return m; }
function staffOffDaily(){ if(!staffOff())return; staffOffMark(); if(!G.mgr)return;
  for(const t of G.teams||[]){ if(G.mgr[t.id])continue; if(t.id===G.user&&G.unemp)continue; staffOffAppoint(t.id); } }
