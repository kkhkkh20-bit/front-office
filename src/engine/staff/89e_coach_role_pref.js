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
function cRolePrefV(c,r){ if(!c||!CROLE[r])return -99; if(r===c.role)return 9; try{ if(staffProfile(c,'coach').pref===r)return 8; }catch(e){} /* his 희망 보직 (52_staff_profiles) is always liked */ const a=cAb(c); let best=-Infinity; for(const k of CKEYS)best=Math.max(best,cRoleFit(c,k));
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
/* Move a signed coach into role r (both user and AI paths) */
function cRoleSet(c,r){ if(!c||!CROLE[r]||r===c.role)return; c.role=r; coachSync(c); }
