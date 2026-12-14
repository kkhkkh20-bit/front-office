/* ===== 코치 보직 자유 제안 (cafe 11-28 뤼롱, owner-approved) =====
 Any market coach can be offered ANY coach role (CROLE). Each coach has a per-role preference, derived deterministically:
  - fit: average of his attributes the role uses (CDOM, same as coachSync) vs his best-fitting role (a strong hitting teacher likes 타격코치),
  - level: a 1군 coach dislikes moving down to a 2군/잔류군 role unless he is youth-minded (yng); moving up is welcome,
  - 수석(hc/fh): communication helps,
  - a hashed personal twist (hn, no main RNG); his 희망 보직 (staffProfile pref) is always liked.
 like  -> accepts at his asking salary; ok -> needs at least +10% (CRP_OK_PREM); dislike -> refuses whatever the money.
 The listed role (c.role) is always 'like' (the market lists him there), so existing hires behave exactly as before.
 After signing, c.role becomes the new role and 지도/육성 become the home-role values x the role fit ratio (cRoleSet, owner 12-14).
 Same rule for every club: hireCoach (user), cmAiMonthly (AI, cross-role only after world build: G.aiTruth && !WORLD_BUILD), cmContest scores. */
const CRP_OK_PREM=.1, CRP_L={like:'좋아함',ok:'괜찮음',dislike:'싫어함'};
function cRoleFit(c,r){ const a=cAb(c), D=CDOM[r]||['teach']; return avg(D.map(k=>a[k])); }
/* 지도력·육성력 if he worked in role r, old rule (coachSync formula from his attributes, no mutation). Kept for world build. */
function cRoleSkDv0(c,r){ const a=cAb(c), D=CDOM[r]||['teach'], dom=avg(D.map(k=>a[k])); return {sk:Math.round(clamp(dom*.8+a.ana*.2,30,90)),dv:Math.round(clamp(dom*.5+a.yng*.5,30,90))}; }
/* ===== Role fit ratio (cafe 12-14 뤼롱, owner 12-14) =====
 A coach moved to another role keeps his visible 지도/육성 scaled by how close the two roles are, instead of a recompute from the
 new role's attributes (a 95/80 수비코치 became a 58/55 수석코치). New 지도·육성 = home-role value × ratio, rounded, clamped 30..90.
 Families: P pitching (pc fp bp rs ap), C catching (cc fc), B hitting (bc ab fb rb), R running (rc r1 fr), D defence (dc ic oc rd fd),
 N conditioning (cn fn rh), L leadership (hc fh fm tc).
  identical CDOM set (same job, other level, e.g. 2군 투수코치 -> 투수코치)      1.00
  same family (수비 -> 내야 수비, 타격 -> 보조 타격)                              0.95
  neighbouring family (P-C, P-N, C-D, B-R, R-D, R-N)                             0.88
  far (타격 <-> 투수 and the rest)                                                0.80
  into leadership (L) from another family: 0.85 + 0.10 x clamp((avg(com,ana)-45)/30, 0, 1), i.e. 0.85..0.95 by breadth
 Attribute nudge (CAB) for non-leadership targets that are not identical: if his average in the new role's attributes is at least his
 home role's, +0.04; otherwise up to -0.03 (0.002 per point below). Final ratio clamped 0.77..1.00 (never above home value).
 Home values are kept on c.hm={r,sk,dv,f} while he works away from his home role, so later moves (and a move back) start from them.
 During world build (WORLD_BUILD) the old recompute is kept so the new-game world is unchanged. */
const CRF_FAM={pc:'P',fp:'P',bp:'P',rs:'P',ap:'P',cc:'C',fc:'C',bc:'B',ab:'B',fb:'B',rb:'B',rc:'R',r1:'R',fr:'R',dc:'D',ic:'D',oc:'D',rd:'D',fd:'D',cn:'N',fn:'N',rh:'N',hc:'L',fh:'L',fm:'L',tc:'L'};
const CRF_NEAR=new Set(['PC','PN','CD','BR','RD','RN']);
const crfNear=(a,b)=>CRF_NEAR.has(a+b)||CRF_NEAR.has(b+a);
function cRoleRatio(c,from,to){ if(!from||!to||from===to||!CROLE[from]||!CROLE[to])return 1; const A=CDOM[from]||[], B=CDOM[to]||[];
  if(A.length===B.length&&A.every(k=>B.includes(k)))return 1; const fa=CRF_FAM[from]||'L', fb=CRF_FAM[to]||'L', a=c?cAb(c):null;
  if(fb==='L'&&fa!=='L'){ const br=a?avg([a.com||50,a.ana||50]):50; return clamp(.85+.1*clamp((br-45)/30,0,1),.77,1); }
  const base=fa===fb?.95:crfNear(fa,fb)?.88:.8; if(!a)return base; const g=cRoleFit(c,to)-cRoleFit(c,from);
  return clamp(base+(g>=0?.04:Math.max(-.03,g*.002)),.77,1); }
/* the role his visible values belong to, and those values (home role; undoes the ratio of a coach already moved) */
function cRoleBase(c){ const h=c&&c.hm; if(!h||!CROLE[h.r]||h.r===c.role||!(h.f>0))return {r:c.role,sk:c.sk,dv:c.dv};
  const e=v=>Math.round(clamp(v*h.f,30,90)), b=(v,x)=>Math.round(clamp(v+(x-e(v))/h.f,30,90)); return {r:h.r,sk:b(h.sk,c.sk),dv:b(h.dv,c.dv)}; }
/* 지도력·육성력 if he worked in role r (no mutation): home value x ratio; f = the ratio used */
function cRoleSkDv(c,r){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return cRoleSkDv0(c,r); const b=cRoleBase(c); if(r===b.r)return {sk:b.sk,dv:b.dv,f:1,hr:b.r};
  const f=cRoleRatio(c,b.r,r); return {sk:Math.round(clamp(b.sk*f,30,90)),dv:Math.round(clamp(b.dv*f,30,90)),f,hr:b.r}; }
/* step word for the ratio (screens never show the exact percent) */
const cRoleDropL=f=>f>=.995?'그대로':f>=.93?'약간 낮아짐':f>=.86?'조금 낮아짐':'꽤 낮아짐';
const cmValAs=(c,r)=>{ if(!c)return 80; if(r===c.role)return cmVal(c); const v=cRoleSkDv(c,r); return v.sk+v.dv; }; /* cmVal is sk+dv */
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
/* Market offers for another role (owner 12-14: he prefers his own role, so he is reluctant to sign elsewhere). Same for every club.
  contest adjustment (cmContest): his 희망 보직 0, liked -3, ok -8, disliked out.
  minimum premium on the asking salary: liked 0, ok +20% (CRP_MKT_OK_PREM; internal moves keep CRP_OK_PREM +10%).
  acceptance chance of an offer: his listed role and his 희망 보직 always; liked .75, ok .40, disliked 0; each +10% above the minimum
  premium adds .15 (max .95). The answer is fixed per coach, role, club and month (withRng(rngHash(...)), no main R()). */
const CRP_MKT_OK_PREM=.2;
const cRolePrefAdj=(c,r)=>!r||!c||r===c.role?0:cRolePrefV(c,r)>=8?0:({like:-3,ok:-8,dislike:-99})[cRolePref(c,r)];
const cRoleMinPrem=(c,r)=>!c||r===c.role?0:cRolePref(c,r)==='ok'?CRP_MKT_OK_PREM:0;
function cRoleAcceptP(c,r,prem){ if(!c||!r||r===c.role)return 1; if(!CROLE[r])return 0; if(cRolePrefV(c,r)>=8)return 1; const p=cRolePref(c,r); if(p==='dislike')return 0;
  const mp=cRoleMinPrem(c,r); if((prem||0)<mp-1e-9)return 0; return Math.min(.95,(p==='like'?.75:.4)+((prem||0)-mp)*1.5); }
const cRoleAcceptL=(c,r,prem)=>{ const p=cRoleAcceptP(c,r,prem); return p>=1?'틀림없이 받아들임':p>=.7?'받아들일 가능성 높음':p>=.5?'받아들일 가능성 보통':p>0?'받아들일 가능성 낮음':'거절'; };
function cRoleAccepts(c,r,prem,tid){ const p=cRoleAcceptP(c,r,prem); if(p>=1)return true; if(p<=0)return false;
  return withRng(rngHash('crpAccept',c.id,r,tid,G.year*100+dobj(G.day).m),()=>R())<p; }
/* Poaching into the promoted seat (owner 12-15 "빼오기 수락에 선호 반영"): his preference for that seat (same cRolePref as the market rule
  above) lowers his acceptance: 희망/liked 0, ok -0.10, disliked -0.25. Same seat (r===c.role) unaffected. Same for every club:
  poachTerms (ours, subtracted from chance) and the AI poach in cmAiMonthly0 (refuses with that chance, side roll, off during world build). */
const CRP_POACH_PEN={like:0,ok:.1,dislike:.25};
const cRolePoachPen=(c,r)=>!c||!r||r===c.role||!CROLE[r]||cRolePrefV(c,r)>=8?0:CRP_POACH_PEN[cRolePref(c,r)]||0;
function cRolePoachNo(c,r,tid){ const p=cRolePoachPen(c,r); return p>0&&withRng(rngHash('crpPoach',c.id,r,tid,G.year*100+dobj(G.day).m),()=>R())<p; }
/* Why he refuses role r at premium prem ('' = acceptable) */
function cRoleWhy(c,r,prem){ if(!c||!r||r===c.role)return ''; if(!CROLE[r])return '없는 보직입니다.'; const p=cRolePref(c,r), nm=c.name||'그', mp=cRoleMinPrem(c,r);
  if(p==='dislike')return `${nm} 코치는 ${CROLE[r].l} 자리를 원하지 않습니다. 연봉을 올려도 받지 않습니다.`;
  if(mp&&(prem||0)<mp)return `${nm} 코치는 ${CROLE[r].l} 자리라면 요구 연봉보다 ${Math.round(mp*100)}% 이상 더 받아야 받아들입니다.`;
  return ''; }
/* his answer this month to an offer of role r (after cRoleWhy passed): '' = accepts */
const cRoleNo=(c,r,prem,tid)=>!c||!r||r===c.role||cRoleAccepts(c,r,prem,tid)?'':`${c.name||'그'} 코치가 ${CROLE[r].l} 자리 제안을 이번 달에는 거절했습니다. 원래 보직을 더 원합니다. 연봉을 더 얹거나 다음 달에 다시 제안할 수 있습니다.`;
/* Per-role preference rows for the coach card */
const cRolePrefList=c=>CKEYS.map(k=>({k,l:CROLE[k].l,p:cRolePref(c,k),own:k===c.role}));
/* Move a signed coach into role r (both user and AI paths). The terms/action below also accept an explicit club. */
function cRoleSet(c,r){ if(!c||!CROLE[r]||r===c.role)return; if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD){ c.role=r; coachSync(c); return; } /* world build: old recompute */
  const b=cRoleBase(c), v=cRoleSkDv(c,r); c.role=r; c.sk=v.sk; c.dv=v.dv; if(r===b.r)delete c.hm; else c.hm={r:b.r,sk:b.sk,dv:b.dv,f:v.f}; }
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
  const {c,old}=T; staffAttach(c,'coach'); if(old)staffAttach(old,'coach'); c.sal=T.sal; c.rmY=G.year; cRoleSet(c,to); C[to]=c; C[role]=null; let note='';
  if(old){ old.sal=T.osal; old.rmY=G.year; cRoleSet(old,role); C[role]=old; const m=G.mgr[tid]; if(m&&!m.interim&&old.clan&&old.clan===m.id&&(CROLE[role].g||1)>(CROLE[to].g||1)){ m.rel=clamp(m.rel-4,0,100); note=` ${m.name} 감독 사단인 ${old.name} 코치가 밀려나 감독이 서운해합니다.`; } }
  staffHistory('coach',c,'보직 이동',tid,`${CROLE[role].l}에서 ${CROLE[to].l}`); if(old)staffHistory('coach',old,'보직 이동',tid,`${CROLE[to].l}에서 ${CROLE[role].l}`);
  const msg=`${c.name} 코치가 ${CROLE[to].l}(으)로 옮겼습니다${T.p==='ok'?`(연봉 10% 인상, 연 ${money(c.sal)})`:''}.${old?` 기존 ${CROLE[to].l} ${old.name} 코치는 ${CROLE[role].l}(으)로 옮겼습니다${T.po==='ok'?'(연봉 10% 인상)':''}.`:` ${CROLE[role].l} 자리는 비었습니다.`}${note}`; if(tid===ME())addLog(msg); else wire('코치',`${tshort(tid)} · ${msg}`,{tid}); return {msg}; }
