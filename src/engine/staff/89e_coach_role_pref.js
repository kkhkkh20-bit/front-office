/* ===== 코치 보직 자유 제안 (cafe 11-28 뤼롱, owner-approved) =====
 Any market coach can be offered ANY coach role (CROLE). Each coach has a per-role preference, derived deterministically:
  - fit: average of his attributes the role uses (CDOM, same as coachSync) vs his best-fitting role (a strong hitting teacher likes 타격코치),
  - level: a 1군 coach dislikes moving down to a 2군/잔류군 role unless he is youth-minded (yng); moving up is welcome,
  - 수석(hc/fh): communication helps,
  - a hashed personal twist (hn, no main RNG); his 희망 보직 (staffProfile pref) is always liked.
 Price of a role he does not prefer: cRoleTerms below (owner 12-15). A 희망/liked role costs nothing; 괜찮음 needs a premium; 싫어함 is
 mostly refused.
 After signing, c.role becomes the new role and 지도/육성 are that role's own values (coachSync), exactly the values shown before signing.
 Same rule for every club: hireCoach (user), cmAiMonthly (AI, cross-role only after world build: G.aiTruth && !WORLD_BUILD), cmContest scores. */
const CRP_L={like:'좋아함',ok:'괜찮음',dislike:'싫어함'};
/* attributes a role uses for its 지도·육성 (cRoleSkDv0/coachSync): the role's own fields (CDOM) + 데이터 분석 (지도 20%) + 유망주 육성 (육성 50%).
   cafe 12-17 부올: the coach screens highlight these when a role is proposed. */
function cRoleUseKeys(r){ return CDOM[r]||['teach']; }
const CROLE_COMMON=['ana','yng'];
function cRoleFit(c,r){ const a=cAb(c), D=cRoleUseKeys(r); return avg(D.map(k=>a[k])); }
/* 지도력·육성력 if he worked in role r, old rule (coachSync formula from his attributes, no mutation). Kept for world build. */
function cRoleSkDv0(c,r){ const a=cAb(c), D=cRoleUseKeys(r), dom=avg(D.map(k=>a[k])); return {sk:Math.round(clamp(dom*.8+a.ana*.2,30,90)),dv:Math.round(clamp(dom*.5+a.yng*.5,30,90))}; }
/* ===== Role values (owner 12-15, FM style; replaces the 12-14 role fit ratio) =====
 His 지도/육성 in any role are that role's own values from his attributes (coachSync formula, cRoleSkDv0); his current role shows his
 current values. Moving never scales anything down: if another role suits his attributes better, he is better there (cafe 재밌게하는중).
 Screens show the per-role table before signing (cRoleTable rows), and cRoleSet applies exactly that value (cafe 뤼롱: no surprise). */
function cRoleSkDv(c,r){ if(!c)return {sk:30,dv:30}; if(r===c.role)return {sk:c.sk,dv:c.dv}; return cRoleSkDv0(c,r); }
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
/* ===== Price of a role he does not prefer (owner 12-15) =====
 One rule for every offer of role r to coach c, every club: market hire (hireCoach, cmAiMonthly0, cmContest), promotion (promoteTerms,
 89c vacancy promotion), role move (coachMoveTerms), poaching (poachTerms, AI poach in cmAiMonthly0) and AI offers to our coaches (cmRaid).
  his role / 희망 보직: no premium, always accepts. 좋아함: no premium, accepts .75 (+.15 per 10% added, max .95).
  괜찮음: asks +20% (CRP_MKT_OK_PREM) over his asking salary; accepts .60 at that premium, +.15 per extra 10% (max .95).
  싫어함: most refuse whatever the money; a hashed minority (about 30% of coaches, CRP_DIS_Z, hn per coach, no RNG) takes it only for +30%
          (CRP_DIS_PREM, the top market premium), accepting .50 at that premium.
 Monthly yes/no rolls use withRng(rngHash(...)), never main R(). Contest score adjustment: 희망·좋아함 0, 괜찮음 -8, 싫어함 -14, refused out.
 Contracted coaches moved by their own club (coachMoveTerms, promotions) take the premium without a roll; a refused role cannot be given. */
const CRP_MKT_OK_PREM=.2, CRP_DIS_PREM=.3, CRP_DIS_Z=-.52;
const cRoleDisWill=c=>!!c&&hn('crpDisW',String(c.id))<CRP_DIS_Z; /* hn is N(0,1): z<-0.52 is about 30% of coaches */
function cRoleTerms(c,r){ if(!c||!r||r===c.role)return {p:'own',mp:0,acc:1,no:false}; if(!CROLE[r])return {p:'dislike',mp:0,acc:0,no:true};
  if(cRolePrefV(c,r)>=8)return {p:'wish',mp:0,acc:1,no:false}; const p=cRolePref(c,r);
  if(p==='like')return {p,mp:0,acc:.75,no:false}; /* tune 12-15: liked roles accept .75 (no premium); 희망 stays 1 */ if(p==='ok')return {p,mp:CRP_MKT_OK_PREM,acc:.6,no:false};
  return cRoleDisWill(c)?{p,mp:CRP_DIS_PREM,acc:.5,no:false}:{p,mp:0,acc:0,no:true}; }
const cRolePrefAdj=(c,r)=>{ const T=cRoleTerms(c,r); return T.no?-99:({ok:-8,dislike:-14})[T.p]||0; };
const cRoleMinPrem=(c,r)=>cRoleTerms(c,r).mp;
/* salary multiplier for a promotion/poach/raid that already pays base (e.g. 1.15): at least his premium for that role */
const cRolePayMul=(c,r,base)=>Math.max(base,1+cRoleMinPrem(c,r));
function cRoleAcceptP(c,r,prem){ const T=cRoleTerms(c,r); if(T.no)return 0; if(T.acc>=1)return 1; if((prem||0)<T.mp-1e-9)return 0; return Math.min(.95,T.acc+((prem||0)-T.mp)*1.5); }
const cRoleAcceptL=(c,r,prem)=>{ const p=cRoleAcceptP(c,r,prem); return p>=1?'틀림없이 받아들임':p>=.7?'받아들일 가능성 높음':p>=.5?'받아들일 가능성 보통':p>0?'받아들일 가능성 낮음':'거절'; };
function cRoleAccepts(c,r,prem,tid){ const p=cRoleAcceptP(c,r,prem); if(p>=1)return true; if(p<=0)return false;
  return withRng(rngHash('crpAccept',c.id,r,tid,G.year*100+dobj(G.day).m),()=>R())<p; }
/* Poaching into another seat (ours: poachTerms chance; AI: side roll in cmAiMonthly0): 괜찮음 -0.10, 싫어함(willing) -0.20, refused 1 */
const cRolePoachPen=(c,r)=>{ const T=cRoleTerms(c,r); return T.no?1:T.p==='ok'?.1:T.p==='dislike'?.2:0; };
function cRolePoachNo(c,r,tid){ const p=cRolePoachPen(c,r); return p>0&&(p>=1||withRng(rngHash('crpPoach',c.id,r,tid,G.year*100+dobj(G.day).m),()=>R())<p); }
/* Why he refuses role r at premium prem ('' = acceptable) */
function cRoleWhy(c,r,prem){ if(!c||!r||r===c.role)return ''; if(!CROLE[r])return '없는 보직입니다.'; const T=cRoleTerms(c,r), nm=c.name||'그';
  if(T.no)return `${nm} 코치는 ${CROLE[r].l} 자리를 원하지 않습니다. 연봉을 올려도 받지 않습니다.`;
  if(T.mp&&(prem||0)<T.mp-1e-9)return `${nm} 코치는 ${CROLE[r].l} 자리${T.p==='dislike'?'를 싫어해':'라면'} 요구 연봉보다 ${Math.round(T.mp*100)}% 이상 더 받아야 받아들입니다.`;
  return ''; }
/* his answer this month to an offer of role r (after cRoleWhy passed): '' = accepts */
const cRoleNo=(c,r,prem,tid)=>!c||!r||r===c.role||cRoleAccepts(c,r,prem,tid)?'':`${c.name||'그'} 코치가 ${CROLE[r].l} 자리 제안을 이번 달에는 거절했습니다. 원래 보직을 더 원합니다. 연봉을 더 얹거나 다음 달에 다시 제안할 수 있습니다.`;
/* short reason/price word for a role (screens): '' for no cost */
const cRoleCostL=(c,r)=>{ const T=cRoleTerms(c,r); return T.no?'거절':T.mp?`연봉 +${Math.round(T.mp*100)}% 요구`:''; };
/* Per-role preference rows for the coach card */
const cRolePrefList=c=>CKEYS.map(k=>({k,l:CROLE[k].l,p:cRolePref(c,k),own:k===c.role,wish:k!==c.role&&cRolePrefV(c,k)>=8,...cRoleSkDv(c,k),cost:cRoleCostL(c,k)})); /* + that role's 지도/육성 and price (owner 12-15) */
/* Move a signed coach into role r (both user and AI paths). The terms/action below also accept an explicit club. */
function cRoleSet(c,r){ if(!c||!CROLE[r]||r===c.role)return; c.role=r; coachSync(c); delete c.hm; } /* = cRoleSkDv(c,r) shown before the move */
/* 계약 중인 우리 코치 보직 변경 제안(owner 12-01 "코치들 선호보직 만들고 다른 포지션 제안도 가능하게, 에펨 스탭처럼", 카페: 2군→1군·승격만 된다).
   같은 조건(cRoleTerms, owner 12-15)을 쓴다: 희망·좋아함 -> 연봉 그대로, 괜찮음 -> 연봉 20% 올려야 옮김, 싫어함 -> 대부분 거절(일부는 30% 올려야).
   옮길 자리에 코치가 있으면 맞바꾼다. 그 코치도 비게 되는 자리를 거절하면 맞바꿀 수 없다(값을 요구하면 그 코치 연봉도 올린다).
   한 코치는 한 해 한 번(c.rmY, 승격 prY와 별개). 일하지 않는 코치(연수·합류 전)는 옮길 수 없다. 난수 없음. AI 구단은 시장 영입 때 같은 선호로 다른 보직을 제의한다(cmAiMonthly) */
function coachMoveTerms(role,to,tid=G.user){ const C=coachesOf(tid), c=C[role]; if(!c)return null; if(!CROLE[to]||to===role)return {c,to,why:'옮길 보직을 고르세요.'};
  const old=C[to]||null, T=cRoleTerms(c,to), To=old?cRoleTerms(old,role):null, p=T.p, po=To?To.p:null, up=(x,Q)=>Q.mp?round5(x.sal*(1+Q.mp)):x.sal;
  const why=cpFirstWhy(c,to)||cpFirstWhy(old,role)||(c.rmY===G.year?`${c.name} 코치는 올해 이미 보직을 옮겼습니다.`:old&&old.rmY===G.year?`${CROLE[to].l} ${old.name} 코치는 올해 이미 보직을 옮겨 맞바꿀 수 없습니다.`:!coachActiveNow(c)?`${c.name} 코치는 지금 팀에서 일하고 있지 않아(교육·연수 또는 합류 전) 보직을 옮길 수 없습니다.`:old&&staffPending(old)?`${CROLE[to].l}에는 합류 전인 ${old.name} 코치가 계약돼 있습니다.`:old&&!coachActiveNow(old)?`${CROLE[to].l} ${old.name} 코치가 교육·연수 중이라 맞바꿀 수 없습니다.`:
    T.no?`${c.name} 코치는 ${CROLE[to].l} 자리를 원하지 않습니다.`:To&&To.no?`${CROLE[to].l} ${old.name} 코치가 ${CROLE[role].l} 자리로 가기를 원하지 않아 맞바꿀 수 없습니다.`:'');
  return {c,to,old,p,po,mp:T.mp,omp:To?To.mp:0,sal:up(c,T),osal:old?up(old,To):0,why}; }
function coachMove(role,to,tid=ME()){ if(tid<0)return '구단을 맡고 있지 않습니다.'; const C=G.coach&&G.coach[tid]; if(!C||!C[role])return '그 자리에 코치가 없습니다.'; const T=coachMoveTerms(role,to,tid); if(!T)return '그 자리에 코치가 없습니다.'; if(T.why)return T.why;
  const {c,old}=T; staffAttach(c,'coach'); if(old)staffAttach(old,'coach'); c.sal=T.sal; c.rmY=G.year; cRoleSet(c,to); C[to]=c; C[role]=null; let note='';
  if(old){ old.sal=T.osal; old.rmY=G.year; cRoleSet(old,role); C[role]=old; const m=G.mgr[tid]; if(m&&!m.interim&&old.clan&&old.clan===m.id&&(CROLE[role].g||1)>(CROLE[to].g||1)){ m.rel=clamp(m.rel-4,0,100); note=` ${m.name} 감독 사단인 ${old.name} 코치가 밀려나 감독이 서운해합니다.`; } }
  staffHistory('coach',c,'보직 이동',tid,`${CROLE[role].l}에서 ${CROLE[to].l}`); if(old)staffHistory('coach',old,'보직 이동',tid,`${CROLE[to].l}에서 ${CROLE[role].l}`);
  const msg=`${c.name} 코치가 ${CROLE[to].l}(으)로 옮겼습니다${T.mp?`(연봉 ${Math.round(T.mp*100)}% 인상, 연 ${money(c.sal)})`:''}.${old?` 기존 ${CROLE[to].l} ${old.name} 코치는 ${CROLE[role].l}(으)로 옮겼습니다${T.omp?`(연봉 ${Math.round(T.omp*100)}% 인상)`:''}.`:` ${CROLE[role].l} 자리는 비었습니다.`}${note}`; if(tid===ME())addLog(msg); else wire('코치',`${tshort(tid)} · ${msg}`,{tid}); return {msg}; }
