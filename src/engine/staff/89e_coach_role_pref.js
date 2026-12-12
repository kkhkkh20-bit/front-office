/* ===== 코치 보직 자유 제안 (cafe 11-28 뤼롱, owner-approved) =====
 Any market coach can be offered ANY coach role (CROLE). Each coach has a per-role preference, derived deterministically:
  - fit: average of his attributes the role uses (CDOM, same as coachSync) vs his best-fitting role (a strong hitting teacher likes 타격코치),
  - level: a 1군 coach dislikes moving down to a 2군/잔류군 role unless he is youth-minded (yng); moving up is welcome,
  - 수석(hc/fh): communication helps,
  - a hashed personal twist (hn, no main RNG); his 희망 보직 (staffProfile pref) is always liked.
 like  -> accepts at his asking salary; ok -> needs at least +10% (CRP_OK_PREM); dislike -> refuses whatever the money.
 The listed role (c.role) is always 'like' (the market lists him there), so existing hires behave exactly as before.
 After signing, c.role becomes the new role and coachSync recomputes 지도/육성 from that role's attributes (existing coach effects).
 Same rule for every club: hireCoach (user), cmAiMonthly (AI, cross-role only after world build: G.aiTruth && !WORLD_BUILD), cmContest scores. */
const CRP_OK_PREM=.1, CRP_L={like:'좋아함',ok:'괜찮음',dislike:'싫어함'};
function cRoleFit(c,r){ const a=cAb(c), D=CDOM[r]||['teach']; return avg(D.map(k=>a[k])); }
/* 지도력·육성력 if he worked in role r (coachSync formula, no mutation) */
function cRoleSkDv(c,r){ const a=cAb(c), D=CDOM[r]||['teach'], dom=avg(D.map(k=>a[k])); return {sk:Math.round(clamp(dom*.8+a.ana*.2,30,90)),dv:Math.round(clamp(dom*.5+a.yng*.5,30,90))}; }
const cmValAs=(c,r)=>{ if(!c)return 80; if(r===c.role)return cmVal(c); const v=cRoleSkDv(c,r); return v.sk+v.dv; };
/* perf 12-07: during one AI monthly hiring pass (cmAiMonthly) the same coach/role pair is scored for every club; the value depends only on
   the coach's id, role, 지도/육성 (sk/dv), attribute object and staff profile, so it is kept per coach while those stay the same */
let CRP_MEMO=null;
function cRolePrefV(c,r){ const M=CRP_MEMO; if(!M||!c||typeof c!=='object')return cRolePrefV0(c,r); let e=M.get(c); const k=c.id+'|'+c.role+'|'+c.sk+'|'+c.dv+'|'+r;
  if(!e||e.ab!==c.ab||e.st!==c.staff){ e={ab:c.ab,st:c.staff,m:new Map()}; M.set(c,e); } if(e.m.has(k))return e.m.get(k); const v=cRolePrefV0(c,r); e.m.set(k,v); return v; }
function cRolePrefV0(c,r){ if(!c||!CROLE[r])return -99; if(r===c.role)return 9; try{ if(staffProfile(c,'coach').pref===r)return 8; }catch(e){} /* his 희망 보직 (52_staff_profiles) is always liked */ const a=cAb(c); let best=-Infinity; for(const k of CKEYS)best=Math.max(best,cRoleFit(c,k));
  const g0=(CROLE[c.role]||{}).g||1, g1=CROLE[r].g; let v=cRoleFit(c,r)-best+hn('crp:'+r,String(c.id))*2.5;
  if(g1>g0)v-=5-((a.yng||50)-50)*.15; else if(g1<g0)v+=2; if(r==='hc'||r==='fh')v+=((a.com||50)-50)*.1;
  return v; }
function cRolePref(c,r){ const v=cRolePrefV(c,r); return v>=-3?'like':v>=-9?'ok':'dislike'; }
/* contest score adjustment for an offer of role r (cmContest): liked roles 0, ok -6, disliked out */
const cRolePrefAdj=(c,r)=>!r||!c||r===c.role?0:({like:0,ok:-6,dislike:-99})[cRolePref(c,r)];
const cRoleMinPrem=(c,r)=>!c||r===c.role?0:cRolePref(c,r)==='ok'?CRP_OK_PREM:0;
/* Why he refuses role r at premium prem ('' = acceptable) */
function cRoleWhy(c,r,prem){ if(!c||!r||r===c.role)return ''; if(!CROLE[r])return '없는 보직입니다.'; const p=cRolePref(c,r), nm=c.name||'그';
  if(p==='dislike')return `${nm} 코치는 ${CROLE[r].l} 자리를 원하지 않습니다. 연봉을 올려도 받지 않습니다.`;
  if(p==='ok'&&(prem||0)<CRP_OK_PREM)return `${nm} 코치는 ${CROLE[r].l} 자리라면 요구 연봉보다 ${Math.round(CRP_OK_PREM*100)}% 이상 더 받아야 받아들입니다.`;
  return ''; }
/* Per-role preference rows for the coach card */
const cRolePrefList=c=>CKEYS.map(k=>({k,l:CROLE[k].l,p:cRolePref(c,k),own:k===c.role}));
/* Move a signed coach into role r (both user and AI paths). The terms/action below also accept an explicit club. */
function cRoleSet(c,r){ if(!c||!CROLE[r]||r===c.role)return; c.role=r; coachSync(c); }
/* 계약 중인 우리 코치 보직 변경 제안(owner 12-01 "코치들 선호보직 만들고 다른 포지션 제안도 가능하게, 에펨 스탭처럼", 카페: 2군→1군·승격만 된다).
   같은 선호(cRolePref)를 쓴다: 좋아함 -> 연봉 그대로 옮김, 괜찮음 -> 연봉 10%(CRP_OK_PREM) 올려야 옮김, 싫어함 -> 거절.
   옮길 자리에 코치가 있으면 맞바꾼다. 그 코치도 비게 되는 자리를 싫어하면 맞바꿀 수 없다(괜찮음이면 그 코치 연봉도 10% 올린다).
   한 코치는 한 해 한 번(c.rmY, 승격 prY와 별개). 일하지 않는 코치(연수·합류 전)는 옮길 수 없다. 난수 없음. AI 구단은 시장 영입 때 같은 선호로 다른 보직을 제의한다(cmAiMonthly) */
function coachMoveTerms(role,to,tid=G.user){ const C=coachesOf(tid), c=C[role]; if(!c)return null; if(!CROLE[to]||to===role)return {c,to,why:'옮길 보직을 고르세요.'};
  const old=C[to]||null, p=cRolePref(c,to), po=old?cRolePref(old,role):null, up=x=>round5(x.sal*(1+CRP_OK_PREM));
  const why=cpFirstWhy(c,to)||cpFirstWhy(old,role)||(c.rmY===G.year?`${c.name} 코치는 올해 이미 보직을 옮겼습니다.`:old&&old.rmY===G.year?`${CROLE[to].l} ${old.name} 코치는 올해 이미 보직을 옮겨 맞바꿀 수 없습니다.`:!coachActiveNow(c)?`${c.name} 코치는 지금 팀에서 일하고 있지 않아(교육·연수 또는 합류 전) 보직을 옮길 수 없습니다.`:old&&staffPending(old)?`${CROLE[to].l}에는 합류 전인 ${old.name} 코치가 계약돼 있습니다.`:old&&!coachActiveNow(old)?`${CROLE[to].l} ${old.name} 코치가 교육·연수 중이라 맞바꿀 수 없습니다.`:
    p==='dislike'?`${c.name} 코치는 ${CROLE[to].l} 자리를 원하지 않습니다.`:po==='dislike'?`${CROLE[to].l} ${old.name} 코치가 ${CROLE[role].l} 자리로 가기를 원하지 않아 맞바꿀 수 없습니다.`:'');
  return {c,to,old,p,po,sal:p==='ok'?up(c):c.sal,osal:old?(po==='ok'?up(old):old.sal):0,why}; }
function coachMove(role,to,tid=ME()){ if(tid<0)return '구단을 맡고 있지 않습니다.'; const C=G.coach&&G.coach[tid]; if(!C||!C[role])return '그 자리에 코치가 없습니다.'; const T=coachMoveTerms(role,to,tid); if(!T)return '그 자리에 코치가 없습니다.'; if(T.why)return T.why;
  const {c,old}=T; staffAttach(c,'coach'); if(old)staffAttach(old,'coach'); c.sal=T.sal; c.rmY=G.year; c.role=to; coachSync(c); C[to]=c; C[role]=null; let note='';
  if(old){ old.sal=T.osal; old.rmY=G.year; old.role=role; coachSync(old); C[role]=old; const m=G.mgr[tid]; if(m&&!m.interim&&old.clan&&old.clan===m.id&&(CROLE[role].g||1)>(CROLE[to].g||1)){ m.rel=clamp(m.rel-4,0,100); note=` ${m.name} 감독 사단인 ${old.name} 코치가 밀려나 감독이 서운해합니다.`; } }
  staffHistory('coach',c,'보직 이동',tid,`${CROLE[role].l}에서 ${CROLE[to].l}`); if(old)staffHistory('coach',old,'보직 이동',tid,`${CROLE[to].l}에서 ${CROLE[role].l}`);
  const msg=`${c.name} 코치가 ${CROLE[to].l}(으)로 옮겼습니다${T.p==='ok'?`(연봉 10% 인상, 연 ${money(c.sal)})`:''}.${old?` 기존 ${CROLE[to].l} ${old.name} 코치는 ${CROLE[role].l}(으)로 옮겼습니다${T.po==='ok'?'(연봉 10% 인상)':''}.`:` ${CROLE[role].l} 자리는 비었습니다.`}${note}`; if(tid===ME())addLog(msg); else wire('코치',`${tshort(tid)} · ${msg}`,{tid}); return {msg}; }
