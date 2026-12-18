/* ===== 스카우트 배치판(owner 11-30: "스카우터들이 어느 지역의 누구를 조사할지 한번에 모여야") =====
   스카우트 한 명마다 임무(아마추어 · 타구단 · 해외)와 대상(권역 · 구단 · 리그)을 정한다. 예전 배치(role·region)는 그대로 두고 그 위에 얹는다.
   - 해외: 리그 단위(s.lg). 같은 나라 다른 리그는 절반만 본다(wkIn). s.lg가 없던 예전 저장은 그 나라 첫 리그(미국은 MLB).
   - 타구단: 구단 단위(s.club, 선택). 그 구단 선수는 담당 스카우트 능력 +1로 본다(coverOf). 권역(region)은 그 구단의 권역으로 맞춘다.
   - 현지 이해도(scFam 0~100): 나라마다. 현지인 스카우트 85, 나머지는 해시 0~20에서 시작해 그 나라에 머문 날 3일마다 +1(지난 파견은 s.famD에 쌓는다).
     해외 조사(리그 지식 %·외국인 후보 오차)의 스카우트 몫에 0.55~1배로 곱한다.
   - 현지인 스카우트(s.nat): 그 나라 출신. 처음부터 이해도 85, 대신 국내 임무(아마추어·타구단)는 능력 -1(effSkill).
   난수: 본게임 R() 없음. 현지인 스카우트 생성은 withRng(rngHash)로 따로. 새 게임 세계는 그대로(배치 화면을 열거나 고용해야 바뀐다).
   AI 구단: 스카우트진을 한 값(scoutSd·fScoutLv)으로 쓰는 예전 모형 그대로(배치 개념 없음) */
const SB_LG={us:['MLB','AAA'],jp:['NPB'],tw:['CPBL'],la:['LMB'],au:[]};
const SB_SAL=.8; /* 현지 계약 스카우트 연봉 배수(owner 12-01: 정원 밖 보조 인력이라 싸게, 대신 능력 2~3) */
const SB_FLIP=SC_ADAPT_DAYS; /* Apply the reassignment adaptation window to East/West coverage too. */
const SB_LOC_MAX=3; /* 현지 계약 스카우트: 일반 스카우트 정원(scoutMax)과 따로, 나라마다 1명·모두 3명까지. 그 나라에 상주해 그 나라 리그만 본다 */
/* 지역 이해도(owner 12-01 "해당 지역에 오래 근무하면 이해도가 높아지고 능력치로"): 국내 3지역(REG)과 해외 나라(IREG) 모두.
   국내: 고향 지역(scHomeReg) 55, 다른 지역 15~30(해시)에서 시작해 그 지역 근무 3일에 1씩. 75 이상이면 그 지역 업무(아마추어·타구단) 능력 +1(effSkill, 최대 5).
   해외: 위 설명 그대로(현지인 85, 나머지 0~20 + 3일에 1). 같은 지역을 맡을 스카우트를 고를 때 능력이 같으면 이해도가 높은 사람을 쓴다(scoutOf). 세계 생성 중에는 보너스를 끈다 */
const SC_FAM_HI=75;
const scFamTxt=s=>REG.map(r=>`${r} ${scFam(s,r)}`).join(' · '); /* 국내 3지역 이해도 한 줄(영입 시장 카드) */
const scBestReg=s=>REG.slice().sort((a,b)=>scFam(s,b)-scFam(s,a))[0];
function sbLg(s){ if(!s||s.role!=='intl')return null; const L=SB_LG[s.region]||[]; return s.lg&&L.includes(s.lg)?s.lg:(L[0]||null); }
function scStint(s){ return s.since==null||s.since<0?Math.max(0,G.day-(s.fs??G.day-60)):Math.max(0,G.day-s.since); } /* 예전 저장·처음부터 있던 스카우트의 '적응 끝'(-999)은 첫 확인 날 60일로 보고 그 뒤로 쌓는다(s.fs, scFsFix) */
/* 처음부터 있던 스카우트(since -999)의 근무 시작일 기록: 매일(세계 생성 밖), 난수 없음, 한 번만 */
function scFsFix(){ if(WORLD_BUILD>0)return; for(const L of [G.scouts,...Object.values(G.lgStaff||{}).map(o=>o?.sc)])for(const s of L||[])if(s&&(s.since==null||s.since<0)&&s.fs==null)s.fs=G.day-60; }
/* owner 12-04 ("해외시장을 아는 스카우터가 없는데"): 스카우트 열에 셋은 해외 한 나라 시장 경험이 있다. id에서 정하는 값이라 난수·저장 필드 없음, 우리·AI·예전 저장 같은 규칙 */
const scMix=k=>{ let x=rngHash(k)>>>0; x^=x>>>16; x=Math.imul(x,0x45d9f3b)>>>0; x^=x>>>16; x=Math.imul(x,0x45d9f3b)>>>0; x^=x>>>16; return (x>>>0)/4294967296; };
function scOvHome(s){ if(!s||s.nat)return null; if(scMix("scov:"+s.id)>=.3)return null; const K=Object.keys(IREG); return K[Math.floor(scMix("scovk:"+s.id)*K.length)]; }
function scFam(s,r){ if(!s||!r)return 0; const dom=REG.includes(r); let home=null; if(dom)try{ home=scHomeReg(s); }catch(e){}
  const base=s.nat===r?85:!dom&&scOvHome(s)===r?60:dom?(home===r?55:15+Math.floor(u01('scfam',String(s.id)+':'+r)*16)):Math.floor(u01('scfam',String(s.id)+':'+r)*21), past=(s.famD&&s.famD[r])||0, now=s.region===r&&(dom?(s.role||'am')!=='intl':s.role==='intl')&&((G.scouts||[]).includes(s)||(!WORLD_BUILD&&Object.values(G.lgStaff||{}).some(x=>x?.sc?.includes(s))))?scStint(s):0; /* 시장 후보는 근무일 없음 */
  return Math.min(100,Math.round(base+(past+now)/3)); }
const scFamF=(s,r)=>.55+.45*scFam(s,r)/100;
/* 배치를 바꿀 때 지난 해외 파견 날을 이해도로 남긴다(assignScout가 부른다) */
function scFamBank(s){ if(!s||!s.region)return; const d=scStint(s); if(d>0){ s.famD=s.famD||{}; s.famD[s.region]=(s.famD[s.region]||0)+d; } }
/* 리그를 보는 우리 스카우트: 그 리그 담당이 먼저, 없으면 같은 나라 다른 리그 담당(절반) */
function sbLgScout(lg,half,tid=G.user){ const r=WK.reg[lg]; let best=null;
  for(const s of scClubScouts(tid)){ if(s.role!=='intl'||s.region!==r)continue; const own=sbLg(s)===lg, hf=!half||!WK_HALF[lg]||s.half==null||(s.half===half&&!(s.hd!=null&&G.day>=s.hd&&G.day-s.hd<SB_FLIP))?1:.5, v=effSkill(s)*scFamF(s,r)*(own?1:.5)*hf; if(!best||v>best.v)best={s,v,own,hf}; } /* hf: 미국 동부·서부(35f WK_HALF), 맡은 쪽 1 · 반대쪽 .5 · 예전 배치(half 없음) 1 */
  return best; }
/* 배치: 임무·대상 한 번에. key는 권역(아마추어·타구단), 'c:구단id'(타구단 구단 지정), 리그 키(해외) */
function sbAssign(id,role,key){ const s=(G.scouts||[]).find(x=>x.id===id); if(!s)return '스카우트를 찾을 수 없습니다.'; let half=null; if(role==='intl'){ const m=/^(MLB|AAA):(E|W)$/.exec(String(key)); if(m){ key=m[1]; half=m[2]; } }
  if(s.nat&&(role!=='intl'||!((SB_LG[s.nat]||[]).includes(key)||key===s.nat)))return `${s.name}은(는) ${FN[s.nat]?FN[s.nat].nat:''} 현지 계약 스카우트라 그 나라 리그만 맡습니다.`;
  if(role==='intl'){ const lg=WK.reg[key]?key:null, r=lg?WK.reg[lg]:(IREG[key]?key:null); if(!r)return '지원하지 않는 배치입니다.'; const same=(s.role||'am')==='intl'&&s.region===r, h0=same?s.half:null;
    if(same&&(s.lg??null)===(lg??null)&&(s.half??null)===(half??null))return '';
    const why=scMoveWhy(s); if(why)return why;
    const e=same?null:assignScout(id,'intl',r); if(e)return e;
    if(same&&scRulesOn())scMoveMark(s,G.user);
    if(lg)s.lg=lg; else delete s.lg; if(half&&lg&&WK_HALF[lg])s.half=half; else delete s.half;
    if(!s.half||!same){ delete s.hd; delete s.hp; } else if(h0&&h0!==s.half){ if(s.hp===s.half&&s.hd!=null&&G.day-s.hd<SB_FLIP){ delete s.hd; delete s.hp; } else { s.hp=h0; s.hd=G.day; } } /* 동부↔서부를 날마다 바꿔 양쪽을 다 보는 길을 막는다(s.hd 바꾼 날 · s.hp 전에 맡던 쪽) */
    delete s.club; return ''; } /* 미국 리그는 'MLB:E'처럼 동부·서부까지(35f WK_HALF). 리그 키만 주면 양쪽(예전 방식·테스트) */
  if(String(key).startsWith('c:')){ const tid=+String(key).slice(2), t=G.teams.find(x=>x.id===tid); if(!t||tid===G.user)return '지원하지 않는 배치입니다.'; const reg=teamScoutReg(tid), same=s.role==='pro'&&s.region===reg;
    if(same&&s.club===tid)return '';
    const why=scMoveWhy(s); if(why)return why;
    const e=assignScout(id,'pro',reg); if(e)return e;
    if(same&&scRulesOn())scMoveMark(s,G.user);
    s.club=tid; delete s.lg; return ''; }
  if(!REG.includes(key))return '지원하지 않는 배치입니다.';
  const same=(s.role||'am')===role&&s.region===key;
  if(same&&s.club==null)return '';
  const why=scMoveWhy(s); if(why)return why;
  const e=assignScout(id,role,key); if(e)return e;
  if(same&&scRulesOn())scMoveMark(s,G.user);
  delete s.club; delete s.lg; return ''; }
/* 현지인 스카우트 고용: 그 나라 이름·능력 2~4(해시 흐름), 바로 그 나라 첫 리그 담당 */
function sbLocalCost(r){ return Math.round(SCOUT_SAL[2]*SB_SAL); }
function sbLocalHire(r){ if(!IREG[r]||!FN[r])return '지원하지 않는 나라입니다.'; if(G.unemp)return '구단이 없습니다.'; const loc=(G.scouts||[]).filter(s=>s.nat); if(loc.length>=SB_LOC_MAX)return `현지 계약 스카우트는 모두 ${SB_LOC_MAX}명까지입니다.`;
  if(loc.some(s=>s.nat===r))return '현지 계약 스카우트는 나라마다 한 명입니다.';
  const s=withRng(rngHash('sbLocal',G.year,G.day,r,(G.scouts||[]).length),()=>{ const sk=2+Math.floor(R()*2), x=mkScout(sk); x.name=genFName(r); x.age=ri(29,58); return x; });
  s.nat=r; s.sal=Math.round(SCOUT_SAL[s.skill]*SB_SAL); s.role='intl'; s.region=r; s.since=G.day; const L=SB_LG[r]||[]; if(L[0])s.lg=L[0]; if(L[0]&&WK_HALF[L[0]])s.half='E'; /* 미국 현지 스카우트도 동부·서부 중 한쪽(배치판에서 바꿈) */ s.car=`${FN[r].nat} 현지 스카우트`;
  G.scouts.push(s); try{ stAttr&&stAttr(s); }catch(e){} addLog(`${FN[r].nat} 현지 스카우트 ${s.name}(${'★'.repeat(s.skill)})을(를) 연봉 ${money(s.sal)}에 고용했습니다.`); return ''; }
