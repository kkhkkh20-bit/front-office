/* ---------- 스태프·육성 ---------- */
function trainView(){ /* 예전 '훈련' 메뉴: 스태프·육성 > 훈련·육성으로 옮김 */ const s=curSub('train'); UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff=s; UI.it=UI.it||{}; UI.it.mg_staff_train=s; return staffView();
  /* 아래는 쓰지 않음 */
  const H={camp:campView,dev:devPage,lead:leadCard};
  return subTabs('train')+(H[s]||campView)(); }
function staffView(){
  const s=curSub('staff'); const m=G.mgr[G.user];
  const H0={mgr:()=>csec('감독',mgrBody(),`<span class="small muted">${m?esc(m.name):'빈자리'}</span>`),
    dev:devPage,
    coach:coachView,
    scouts:scoutTeamPage,
    smkt:staffMarketView,
    front:frtView, /* 12-13 front departments (34f) */
    anl:anlView,
    tc:trainCoachView,
    camp:campView,
    sc:sprcView,
    data:dataPage,
    fac:facView,
    lead:()=>chemCard(G.user)+leadCard()+fineCard(),
    mil:milView,
    med:()=>fmOn()?medFM():injRiskCard()+(typeof injMedTable==='function'?injMedTable(G.user):'')+(typeof medDeptHtml==='function'&&medOn()?csec('의무·트레이닝 파트',medDeptHtml().replace(/<h3>[\s\S]*?<\/h3>/,'')):'')+csec('부상 방지·병원',medOvStrip(2)+medArtSummary()+(()=>{ try{ return '<div class="md-map"><div class="eyebrow">부상 부위 · 재활·만성·최근 1년</div>'+injSquadMap(G.user)+'</div>'; }catch(e){ console.error(e); return ''; } })()+medBody(),`<span class="small muted">${PREV[G.med.prev].l} · ${esc(HOSP[G.med.hosp].name)}</span>`)}; if(staffOff())for(const k of STAFF_OFF_SUBS)H0[k]=staffOffLine; /* 12-16 staff off: one line in place of the hiring screens (menu items stay) */ const h=mergedBody('staff',s,H0);
  return subTabs('staff')+h;
}
/* ---------- 코치진 ---------- */
function clanName(id){ if(!id)return ''; const m=Object.values(G.mgr).find(x=>x&&x.id===id)||(G.mmarket||[]).find(x=>x.id===id); return m?m.name:''; }
function coachTag(c){ const m=G.mgr[G.user]; if(!c||!c.clan)return ''; if(m&&c.clan===m.id)return '<span class="pill good" title="현재 지도·육성에 사단 보정 반영">감독 사단</span>'; const n=clanName(c.clan); return n?`<span class="pill">${esc(n)} 사단</span>`:''; }
function coachBaseStats(c){ if(!c)return ''; return `<div class="csl-s coach-base-stats"><span class="cst"><span>기본 지도</span>${rchip(c.sk)}</span><span class="cst"><span>기본 육성</span>${rchip(c.dv)}</span></div><p class="small muted">기본 지도·육성은 세부 능력을 종합한 값입니다. 현재 근무 값에는 감독 사단·궁합이 반영됩니다.</p>`; }
/* 세부 능력 설명은 카드·인물 상세·훈련 화면에서 같은 말을 쓴다. */
const COACH_AB_HELP={stf:'구위 집중 훈련을 지도합니다.',ctl:'제구 집중 훈련을 지도합니다.',mech:'투구 동작을 다듬어 제구 훈련을 돕습니다.',pitch:'구종 지도로 구위 훈련을 돕습니다.',con:'컨택 집중 훈련을 지도합니다.',pow:'장타 집중 훈련을 지도합니다.',eye:'선구 집중 훈련을 지도합니다.',bnt:'희생번트 성공에 작게 반영됩니다.',spd:'주루 성장과 도루·추가 진루 판단을 돕습니다.',def:'야수 수비 성장을 지도합니다.',ifd:'내야수의 수비 성장을 지도합니다.',ofd:'외야수의 수비 성장을 지도합니다.',cat:'포수 수비 성장과 볼 배합을 돕습니다.',sta:'체력 관리와 부상 예방을 돕습니다.',yng:'젊은 선수의 성장을 돕습니다.',vet:'30세 이상 선수의 성장을 돕고, 26~29세는 유망주 육성과 함께 반영됩니다.',teach:'연령에 관계없이 지도 내용을 전달해 집중 훈련을 돕습니다.',com:'선수와의 소통으로 지도·육성과 선수단 분위기를 돕습니다.',ana:'데이터를 활용해 보직 지도력을 보탭니다.',rehab:'부상 후 실전 복귀 때 후유증 회복과 부상 예방을 돕습니다.'};
/* 목록은 핵심 네 개만, 전체 기본 능력은 분야별로 펼쳐 본다. */
const COACH_MED_KEYS=['str','sta','rehab'];
const coachMedRole=k=>['cn','fn','rh'].includes(k);
const coachAbLabel=k=>k==='str'?'근력 강화':CAB[k];
const coachUiAb=c=>({...cAb(c),str:cStr(c)});
const coachAbValue=(k,v)=>COACH_MED_KEYS.includes(k)?v:dv(v);
const coachAbChip=(k,v)=>COACH_MED_KEYS.includes(k)?ratingChip(v,false):rchip(v);
const coachCoreKeys=k=>coachMedRole(k)?COACH_MED_KEYS:[...new Set([...(CDOM[k]||[]),'yng'])].slice(0,4);
const coachAbGroups=()=>CAB_GROUPS.map(([label,keys])=>[label,keys.includes('sta')?['str',...keys]:keys]);
/* cafe 12-17 부올: a proposed role (보직 변경 제안 / 후보 보직 제안) highlights the attributes that role's 지도·육성 use (cRoleUseKeys, same as the role table). Visual only */
const coachRoleHiKeys=(c,to)=>c&&to&&CROLE[to]&&to!==c.role?cRoleUseKeys(to).slice():[];
function coachRoleHiNote(to,H){ if(!H.length)return ''; return `<p class="small coach-role-hi-note"><b>${esc(CROLE[to].l)}</b> 보직이 쓰는 능력: ${H.map(k=>`<span class="coach-role-hi-k">${esc(coachAbLabel(k))}</span>`).join(' · ')}${hq('강조한 능력이 그 보직의 지도·육성 값을 주로 정합니다. 데이터 분석(지도)과 유망주 육성(육성)은 모든 보직에 공통으로 들어가 따로 강조하지 않습니다.','보직 능력')}</p>`; }
function coachAbBox(c,to){ if(!c)return ''; const a=coachUiAb(c), D=CDOM[c.role]||[], S=cStrong(c), W=cWeak(c), core=coachCoreKeys(c.role), H=coachRoleHiKeys(c,to), hi=k=>H.includes(k)?' role-hi':'';
  const groups=coachAbGroups();
  const hint=k=>typeof COACH_AB_HELP!=='undefined'?COACH_AB_HELP[k]||'':'';
  return `<div class="cab-t"><span class="small muted">세부 기본 능력(${dv20()?'20–80':'100점'})</span>${S.map(k=>`<span class="pill good" title="${esc(hint(k))}">${CAB[k]} 강점</span>`).join('')}${W.map(k=>`<span class="pill warn">${CAB[k]} 약함</span>`).join('')}</div>
  ${coachRoleHiNote(to,H)}<div class="staff-primary-grid coach-core">${core.map(k=>`<span class="${D.includes(k)?'dom':''}${hi(k)}" title="${esc(hint(k))}"><i>${coachAbLabel(k)}</i>${coachAbChip(k,a[k])}</span>`).join('')}</div><details class="cab cab-details"${H.length?` open data-k="cab-role-${esc(String(c.id))}-${to}"`:''}><summary class="small">세부 능력 ${Object.keys(CAB).length+1}개 · 분야별 보기</summary><div class="cab-groups">${groups.map(([label,keys],i)=>`<section class="cab-group" data-cab-group="${i}"><h4>${label}</h4>${keys.map(k=>`<span class="cab-r${D.includes(k)?' dom':''}${hi(k)}" data-cab="${k}" title="${esc(hint(k))}"><span>${D.includes(k)?'<em aria-hidden="true">●</em> ':''}${coachAbLabel(k)}</span>${coachAbChip(k,a[k])}</span>`).join('')}</section>`).join('')}</div><p class="small muted cab-note">● 중점은 이 보직의 지도·육성 요약에 쓰는 능력입니다. 집중 항목의 지도 능력과 지도 전달·소통, 선수 연령에 맞는 육성 능력이 훈련을 돕습니다. 세부 숫자는 사단·궁합 보정 전 기본 능력입니다.</p></details>`; }
/* 합류 전 코치(정규시즌 뒤 계약: 다음 시즌부터 일함)는 그때까지 자리를 빈자리로 계산한다. 화면에는 빈자리 값(58)을 그 코치 능력처럼
   노랗게 보이지 않고, 합류 후 일할 값(영입 화면에서 본 값과 같음)과 '합류 전 · 빈자리로 계산'이라는 말을 보인다(제보 dddddd: 코치 교체 뒤 능력치가 노랗게 바뀜) */
const coachShowV=(c,tid,k)=>effC(c,tid,k,staffPending(c));
const coachJoinNote=c=>{ if(!staffPending(c)||staffEarlyJoin(c))return ''; const s=c&&coachesOf(G.user)[c.role]===c?coachStayOf(G.user,c.role):null; return s?`마무리캠프(11월 5일)부터 합류 · 그때까지 ${s.name} 코치가 이 자리를 맡습니다`:`마무리캠프(11월 5일)부터 합류 · 그때까지 이 자리는 빈자리로 계산합니다`; }; /* 12-18 QC #1 */
function coachStats(c,tid){ const current=coachesOf(tid)[c.role]===c, away=c.sisAway>G.day, pend=current&&!away&&staffPending(c), now=current&&!pend; const e=k=>effC(c,tid,k,!now); const m=G.mgr[tid];
  const d=k=>{ if(away)return '';const raw=e(k)-c[k],v=dv(e(k))-dv(c[k]);if(!v)return '';const why=(raw>0?`${m?m.name+' ':''}감독 사단 보정`:`${m?m.name+' ':''}감독과 사단 밖 궁합 보정`)+` · 기본 ${dv(c[k])} → ${now?'현재':'합류 후'} ${dv(e(k))} (100점 척도, 이미 반영)`;return `<i class="${v>0?'up':'dn'}" title="${esc(why)}">${v>0?'+':''}${v}</i>`; };
  return `<span class="cst"><span>${now?'현재 지도':'합류 후 지도'}</span>${rchip(e('sk'))}${d('sk')}</span><span class="cst"><span>${now?'현재 육성':'합류 후 육성'}</span>${rchip(e('dv'))}${d('dv')}</span>${away?`<span class="pill warn" title="연수 중에는 이 자리가 빈자리처럼 돌아갑니다">연수 중 · ${dmd(c.sisAway)} 복귀</span>`:pend?`<span class="pill coach-join" title="능력이 떨어진 것이 아닙니다. 새 계약은 ${c.jy||c.cs}시즌부터라 그전까지 팀 지도·육성 계산에서 이 자리를 빈자리로 칩니다.">${coachJoinNote(c)}</span>`:staffPending(c)?`<span class="pill" title="합류 전까지는 그 구단에서 이 자리를 빈자리로 칩니다">${c.jy||c.cs}시즌 합류 예정</span>`:''}`; }
/* 보직 변경 제안(owner 12-01, 89e coachMoveTerms): 보직마다 그 코치의 선호를 붙여 고르고, 고른 뒤 조건을 보고 확정 */
function coachMoveRow(k,c){ if(!c||G.unemp)return ''; const cur=UI.cmv&&UI.cmv.k===k?UI.cmv.to:'', C=coachesOf(G.user);
  const opts=cRolePrefList(c).filter(x=>!x.own).map(x=>`<option value="${x.k}"${x.k===cur?' selected':''}>${esc(x.l)} · 지도 ${dv(x.sk)} 육성 ${dv(x.dv)} · ${x.wish?'희망':CRP_L[x.p]}${x.cost?' · '+x.cost:''}${C[x.k]?' (맞바꿈: '+esc(C[x.k].name)+')':' (빈자리)'}</option>`).join(''); /* owner 12-15: each role's own 지도·육성 and price, shown before the move */
  const T=cur?coachMoveTerms(k,cur):null;
  const go=T?(T.why?`<span class="small warn">${esc(T.why)}</span>`:`<button class="btn small primary" data-a="coachMove" data-v="${k}:${cur}">${esc(CROLE[cur].l)}(으)로 옮기기<i class="pc-s">${T.mp?`연봉 ${Math.round(T.mp*100)}% 인상 · 연 `+money(T.sal):'연봉 그대로'}${T.old?' · '+esc(T.old.name)+'은(는) '+esc(CROLE[k].l)+'(으)로'+(T.omp?`(${Math.round(T.omp*100)}% 인상)`:''):''}</i></button>`):'';
  return `<div class="row wrap"><label class="small">보직 변경 제안 <select data-a="coachMoveAsk" data-v="${k}" aria-label="${esc(c.name)} 보직 변경"><option value="">보직 고르기</option>${opts}</select></label>${go}</div>${cRoleGrid(c,{fold:1})}`; }
/* 우리 코치 연장·승격 */
function coachDealRow(k,c){ const E=[1,2].map(a=>coachExtTerms(k,a)).filter(T=>T&&!T.why); const P=promoteTerms(k); let h='';
  if(E.length)h+=E.map(T=>`<button class="btn small" data-a="extCoach" data-v="${k}:${T.add}">${T.add}년 연장<i class="pc-s">연 ${money(T.sal)}</i></button>`).join('');
  else { const T=coachExtTerms(k,1); if(T&&T.why)h+=`<span class="small muted">${esc(T.why)}</span>`; }
  if(P&&!P.why)h+=UI.cprom===k?`<button class="btn small primary" data-a="promoteCoach" data-v="${k}">정말 ${CROLE[P.to].l}(으)로 승격<i class="pc-s">연 ${money(P.sal)}${P.old?` · ${esc(P.old.name)}은(는) ${CROLE[k].l}(으)로`:` · ${CROLE[k].l} 자리 빔`}</i></button><button class="btn small" data-a="cpromCancel">취소</button>`:`<button class="btn small" data-a="cpromAsk" data-v="${k}">${CROLE[P.to].l}(으)로 승격</button>`;
  return h?`<div class="row">${h}</div>`:''; }
function sq3Line(tid=G.user){ let o; try{ if(!sq3Live())return ''; o=sq3Cover(tid); }catch(e){ return ''; }
  return `<p class="small sq3-line"><b>3군(잔류군)</b> ${o.run?'운영':'미운영(잔류군 코치 없음)'} · 육성 ${o.dev}명(투수 ${o.rs} · 야수 ${o.rb}) · 재활 ${o.rh}명 ${hiI('1군 밖에서 2군 출전이 거의 없는 선수(2군에 내려온 뒤 팀 2군 경기의 25% 미만, 투수는 10% 미만 출전)는 3군·육성, 14일 이상 남은 부상 선수는 3군·재활로 표시합니다. 모든 구단 같은 규칙입니다. 3군·육성 선수는 잔류군 코치(투수·타격·수비)가 2군 코치 대신 주로 키우고, 잔류군 코치가 없으면 2군 코치진이 그대로 맡습니다. 3군은 공식 경기가 없어 경기 경험 성장은 적습니다.')}</p>`; }
function coachSlot(k){ const C=coachesOf(G.user); const c=C[k]; const r=CROLE[k];
  if(!c)return `<div class="csl empty" data-role="${k}" data-selected="${UI.cslot===k}"><div class="csl-h"><b>${r.l}</b><span class="pill bad">공석</span></div><p class="small muted">${r.d}${sq3CoachTxt(k)}</p><p class="small">이 보직이 쓰는 능력: <b>${(CDOM[k]||[]).map(x=>CAB[x]||x).join(' · ')}</b></p><button class="btn small" data-a="coachFind" data-v="${k}">채용</button></div>`;
  return `<div class="csl" data-role="${k}" data-selected="${UI.cslot===k}"><div class="csl-h"><b>${r.l}</b>${coachTag(c)}</div>
    <div class="csl-n">${staffIdentity(c,{meta:ageT(c)+sq3CoachTxt(k)})}</div>
    <div class="csl-s">${coachStats(c,G.user)}</div>
    <div class="small muted">${esc(c.car)} · 연 ${money(c.sal)} · ${ctLeftTxt(c)}${coachStudySummary(c)}</div>
    ${coachAbBox(c,UI.cmv&&UI.cmv.k===k?UI.cmv.to:'')}${staffBioBox(c,'coach',G.user)}<div class="csl-acts">${coachDealRow(k,c)}${coachMoveRow(k,c)}<div class="row">${coachStudyEntry(c,k)}<button class="btn small" data-a="person" data-v="c:${k}">인물 카드</button><button class="btn small" data-a="coachFind" data-v="${k}">교체</button>${UI.cfire===k?`<button class="btn small danger" data-a="fireCoach" data-v="${k}">정말 계약 해지</button>`:`<button class="btn small danger" data-a="cfireAsk" data-v="${k}">계약 해지</button>`}</div></div></div>`; }
/* 빼 오기 카드: 승격 자리에서의 지도·육성(그 보직 값, 89e owner 12-15)과 그 자리 선호·요구, 보직별 표 */
function poachPromoNote(c,to){ const v=cRoleSkDv(c,to), cx=Object.assign({},c,{clan:null,role:to},v), p=cRolePrefV(c,to)>=8?'wish':cRolePref(c,to), cost=cRoleCostL(c,to);
  return `<p class="small keep csl-note">${esc(CROLE[to].l)}(으)로 지도 ${dv(effC(cx,G.user,'sk',1))} · 육성 ${dv(effC(cx,G.user,'dv',1))} · ${p==='wish'?'희망 보직':`<span class="${p==='dislike'?'bad':p==='ok'?'warn':''}">보직 ${CRP_L[p]}${cost?' · '+cost:''}</span>`}${hq(CRT_HELP,'보직별 지도·육성')}</p>${cRoleGrid(c,{fold:1})}`; }
/* 보직별 지도·육성 표(owner 12-15, FM식): 보직마다 그 보직 값과 선호·요구. 영입·이동 뒤 값이 이 표와 같다. act가 있으면 눌러서 그 보직으로 제안 */
const CRT_HELP='보직마다 그 코치의 세부 능력으로 계산한 지도·육성입니다. 데려오거나 옮기면 그 보직 칸의 값 그대로 일합니다. 다른 보직이 더 높을 수도 있습니다. 희망·좋아함 보직은 조건 없이 받아들이고, 괜찮음 보직은 연봉을 더 요구하며 거절할 때도 있습니다. 싫어함 보직은 대부분 거절하고, 일부 코치만 연봉을 크게 올려야 받아들입니다. 다른 구단도 같은 규칙입니다.';
function cRoleGrid(c,o={}){ const L=cRolePrefList(c), grp=g=>L.filter(x=>CROLE[x.k].g===g), to=o.to||c.role;
  const chip=x=>{ const w=x.own?(o.own||'현재 보직'):x.wish?'희망':CRP_L[x.p], t=`${esc(x.l)}<b class="cmr-v">${dv(x.sk)}/${dv(x.dv)}</b><i>${esc(w)}${x.cost?' · '+esc(x.cost):''}</i>`, cls=`cmr-c p-${x.own||x.wish?'like':x.p}${x.k===to&&o.act?' on':''}`, ti=esc(`${x.l}: 지도 ${dv(x.sk)} · 육성 ${dv(x.dv)}`);
    return o.act?`<button type="button" class="${cls}" data-a="${o.act}" data-v="${c.id}:${x.k}" aria-pressed="${x.k===to}" title="${ti}">${t}</button>`:`<span class="${cls} ro" title="${ti}">${t}</span>`; };
  const body=`<div class="cmr-g"><span class="small muted">1군</span><div class="cmr-l">${grp(1).map(chip).join('')}</div></div><div class="cmr-g"><span class="small muted">2군·잔류군</span><div class="cmr-l">${grp(2).map(chip).join('')}</div></div>`;
  return o.fold?`<details class="cmr cmr-fold"><summary class="small">보직별 지도·육성</summary>${body}</details>`:`<div class="cmr">${o.head||''}${body}</div>`; }
function chanceTxt(p){ return p>=.65?'응할 가능성 큼':p>=.45?'반반':p>=.25?'쉽지 않음':'거의 어려움'; }
function coachOther(role,srt){
  const available=poachOff()?b3Quote(G.user,()=>opsFunds(G.user)):null;
  const C=coachesOf(G.user); const SF={tot:c=>-(c.sk+c.dv),sk:c=>-c.sk,dv:c=>-c.dv,sal:c=>c.sal};
  const L=[]; for(const t of G.teams){ if(t.id===G.user)continue; const TC=G.coach&&G.coach[t.id]; if(!TC)continue; for(const k of CKEYS){ const c=TC[k]; if(c&&(role==='all'||k===role))L.push({t,k,c}); } }
  L.sort((a,b)=>SF[srt](a.c)-SF[srt](b.c));
  const card=({t,k,c})=>{ const cur=C[k]; const diff=cur?Object.fromEntries(['sk','dv'].map(k=>[k,dv(effC({...c,clan:null},G.user,k,1))-dv(effC(cur,G.user,k,1))])):null; const T1=poachTerms(t.id,k,k); const pr=PROMO[k]; const T2=pr?poachTerms(t.id,k,pr):null; const cd=G.poachCd&&G.poachCd[c.id]>G.day; const pending=staffPending(c); const why=pending?'':coachHireWhy(G.user,c,{from:t.id,to:k}); /* 계약 정리 기간 밖·올해 계약·재계약 보호·한도: 엔진과 같은 이유로 버튼을 막고 이유를 보여 준다(89d) */
    const m=G.mgr[t.id]; const clan=c.clan&&m&&c.clan===m.id;
    const b=(T,l)=>{
      if(T.why)return `<p class="small keep cmr-no csl-note">${esc(T.why)}</p>`;
      const x=available==null||why||cd||pending?null:cmBidFunds(G.user,T.toRole,T.sal,T.comp,false,available);
      const note=x?`<i class="pc-s${x.ok?'':' bad'}">${x.ok?'계약 후 운영비 '+money(x.left-x.change):esc(cmBidWhy(x))}</i>`:'';
      return `<button class="btn small ${T.promo?'':'primary'}" data-a="poach" data-v="${t.id}:${k}:${T.toRole}" ${cd||pending||why||x&&!x.ok?'disabled':''}>${T.ctr?'역제안 넘어 다시 제의':l}<i class="pc-s">연 ${money(T.sal)}${T.comp?` · 보상 ${money(T.comp)}`:''} · ${chanceTxt(T.chance)}</i>${note}</button>`;
    };
    return `<div class="csl" data-role="${k}" data-selected="${UI.cslot===k}"><div class="csl-h"><b>${badge(t.id,14)} ${esc(tfull(t))} ${CROLE[k].l}</b>${cur?`<span class="small muted">우리 ${esc(cur.name)} 대비 지도 ${diff.sk>0?'+':''}${diff.sk} · 육성 ${diff.dv>0?'+':''}${diff.dv}</span>`:'<span class="pill bad">우리 빈자리</span>'}</div>
      <div class="csl-n">${staffIdentity(c,{tid:t.id,meta:ageT(c)})}${c.star?' <span class="pill acc">스타 코치</span>':''}${obTag(c.ob)}${clan?` <span class="pill warn">${esc(m.name)} 감독 사단</span>`:''}</div><div class="csl-s">${coachStats({...c,clan:null},G.user)}</div>
      <div class="small muted">${esc(c.car)} · 현재 연 ${money(c.sal)} · ${ctLeftTxt(c)}</div>
      ${coachAbBox(c)}${staffBioBox(c,'coach',t.id)}<div class="pcb">${b(T1,'같은 자리로 영입')}${T2?b(T2,`${CROLE[pr].l}(으)로 승격 제의`)+poachPromoNote(c,pr):''}${pending?'<p class="small muted keep csl-note">아직 합류 전인 코치는 합류 시즌부터 영입을 제의할 수 있습니다.</p>':''}${why?`<p class="small muted keep csl-note">${esc(why)}</p>`:''}${cd?`<p class="small muted keep csl-note">${dmd(G.poachCd[c.id])}까지 다시 만나 주지 않습니다.</p>`:''}</div></div>`; };
  return `<p class="lim-line">코치 빼 오기 ${limChip(LIM_CNT.poach())}${poachOff()?limChip(limDl(dnum(dobj(G.day).y,12,31),{l:'제의 기간 마감'})):''}</p><p class="small muted tipme">다른 구단 코치는 연봉을 올려 주거나 한 단계 높은 자리를 주면 옮겨 옵니다. 높은 자리 제안이 더 잘 통합니다. ${poachOff()?'포스트시즌 종료일~12월 31일에는 다른 구단 코치에게 제의할 수 있습니다. 잔여 계약이 1년 이하면 보상금이 없습니다. 올해 계약한 코치는 제외됩니다.':esc(STAFF_MOVE_WHY)+' 다른 구단도 포스트시즌 종료일~12월 31일에만 우리 코치에게 제의합니다. 무소속 후보는 언제든 영입할 수 있습니다.'} 감독 사단 코치는 감독 곁을 잘 떠나지 않고, 우리 구단 출신은 잘 돌아옵니다. 빼 오면 그 구단 단장과 친분이 떨어집니다. 거절당하면 30일 동안 다시 제의할 수 없습니다.</p>
    ${(()=>{ const P=pager('cpo',L.slice(0,40),cardPageSize()); return `<div class="cgrid" data-pg="cpo">${P.items.map(card).join('')}</div>${P.bar}`; })()}`; }
/* 코치 시장 후보 목록(보직·이름·정렬). 비교 표는 이 목록을 CMK_ROWS명씩 쪽으로 나눠 보여 준다(순서는 그대로) */
const CMK_ROWS=20, CMK_SF={tot:c=>-(c.sk+c.dv),sk:c=>-c.sk,dv:c=>-c.dv,sal:c=>c.sal};
function cmkList(M,role,cq,srt){ const f=CMK_SF[srt]||CMK_SF.tot; return (M||[]).filter(c=>(role==='all'||c.role===role)).sort((a,b)=>f(a)-f(b)); }
/* 보직 제안(89e, cafe 11-28): every role with this coach's preference (좋아함/괜찮음/싫어함); picking one sets the offer role */
function cmRoleBox(c,to){ return cRoleGrid(c,{act:'cmRoleOf',to,own:'후보 보직',head:`<div class="row between"><span class="small"><b>보직 제안</b> <span class="muted">보직별 지도/육성</span>${hq(CRT_HELP,'보직별 지도·육성')}</span></div>`}); }
const cmPrefSum=c=>{ const L=cRolePrefList(c).filter(x=>!x.own), lk=L.filter(x=>x.p==='like').map(x=>x.l), no=L.filter(x=>x.p==='dislike').length; return `<p class="small muted keep cmr-sum">다른 보직: 좋아함 ${lk.length?esc(lk.slice(0,3).join(', '))+(lk.length>3?` 외 ${lk.length-3}`:''):'없음'} · 싫어함 ${no}개</p>`; };
function coachMarketTools(other){
  const C=coachesOf(G.user), role=UI.crole||'all', M=G.cmarket||[], srt=UI.csort||'tot';
  const vw=`<span class="fbar-side">${ratingGuide()}<span class="seg smk-vw"><button data-a="cmkView" data-v="t" class="${UI.cmkView!=='c'?'on':''}" aria-label="코치 비교 표 보기">표</button><button data-a="cmkView" data-v="c" class="${UI.cmkView==='c'?'on':''}">카드</button></span>${hiI(CKEYS.length+'개 보직마다 기본 후보 4~6명이 나오며, 매달 초 새 후보가 들어오고 일부는 떠납니다. 겨울에는 다른 구단에서 정리된 코치도 시장에 나옵니다.')}</span>`;
  const fb=(other,side)=>filterBar({id:'cmk',inline:true,cls:'cmk-fbar',side,groups:[{l:'후보',a:'smkSrc',cur:other?'oth':'free',def:'free',opts:[['free','자유 계약 후보'],['oth','다른 구단 소속']]},{l:'보직',a:'crole',cls:'coach-role-buttons',cur:role,def:'all',opts:[['all','전체'],...CKEYS.filter(k=>!C[k]).concat(CKEYS.filter(k=>C[k])).map(k=>[k,CROLE[k].l])].map(([k,l])=>[k,`${k!=='all'&&!C[k]?'[빈자리] ':''}${l}${other?'':` (${k==='all'?M.length:M.filter(c=>c.role===k).length}명)`}`]).concat(!other&&typeof medOn==='function'&&medOn()?[['med',`${MEDKEYS.some(k=>!medSeat(G.user,k))?'[빈자리] ':''}의무·트레이닝 (${G.medSt.mkt.length}명)`]]:[])},{l:'정렬',a:'csort',cur:srt,def:'tot',nochip:true,opts:[['tot','종합순'],['sk','지도력순'],['dv','육성력순'],['sal','연봉 낮은 순']]}]});
  return fb(other,other||role==='med'?'':vw);
}
function coachMarket(){
  const role=UI.crole||'all', C=coachesOf(G.user), mode=UI.cmode||'free', srt=UI.csort||'tot';
  const L=cmkList(G.cmarket,role,'',srt), chips=UI._smkFb?'':coachMarketTools(mode==='other');
  const joinTip=ctStartS()>G.year?`<p class="small muted keep csl-note coach-join-tip">지금 계약하면 ${ctStartS()}시즌부터 합류합니다. 지금 그 자리 코치는 바로 나가고, 합류 전까지 이 자리는 빈자리로 계산합니다. 지도·육성 숫자는 합류 후 일할 값이며 합류하면 그대로 적용됩니다.</p>`:'';
  const cmpT=(c,cur)=>{ const f=(x,k)=>dv(effC(x,G.user,k,1)); const a=f(c,'sk')-f(cur,'sk'), b=f(c,'dv')-f(cur,'dv'); const s=v=>`${v>0?'+':''}${v}`; return `현 ${esc(cur.name)} 대비 지도 ${s(a)} · 육성 ${s(b)}`; }; /* 우리 팀에 왔을 때 실효값끼리 같은 척도로 */
  const card=c=>{ const cur=C[c.role];
    const kind=c.dv-c.sk>=12?'유망주 성장에 강한 후보':c.sk-c.dv>=12?'즉시 전력(경기력) 지도에 강한 후보':c.sal<=Math.min(...(G.cmarket||[]).filter(x=>x.role===c.role).map(x=>x.sal))?'저비용 후보':'';
    return `<div class="csl"><div class="csl-h"><b>${CROLE[c.role].l}</b>${cur?`<span class="small muted">${cmpT(c,cur)}</span>`:'<span class="pill bad">빈자리</span>'}</div>
    <div class="csl-n">${staffIdentity(c,{tid:c.from!=null&&c.from!==G.user?c.from:null,meta:ageT(c)})}${c.star?' <span class="pill acc">스타 코치</span>':''}${obTag(c.ob)}${c.res===G.user?' <span class="pill warn">우선 협상</span>':''}${c.age<=41?' <span class="pill">젊은 지도자</span>':''}${c.from!=null&&c.from!==G.user&&G.teams[c.from]?` <span class="pill">전 ${esc(tshort(c.from))}</span>`:''}</div><div class="csl-s">${coachStats({...c,clan:null},G.user)}</div>
    <div class="small muted">${kind?`<p class="small muted keep csl-note">${kind}</p>`:''}${esc(c.car)} · 연 ${money(c.sal)}${cmRivTxt(c)}${cmPrefSum(c)}</div>
    ${coachAbBox(c,UI.cmRole&&UI.cmRole.id===c.id?UI.cmRole.k:'')}${staffBioBox(c,'coach',null)}<div class="row csl-hire"><button class="btn small primary" data-a="hireCoach" data-v="${c.id}:1">1년 계약(${ctSeasonsTxt(1)})</button><button class="btn small" data-a="hireCoach" data-v="${c.id}:2">2년 계약(${ctSeasonsTxt(2)})</button>${joinTip}</div></div>`; };
  /* 비교 표에서 이름을 눌러 여는 상세: 다른 인물과 같은 카드 틀(큰 사진·능력 차트·세부 능력), 그 아래 비교·계약·멘탈. 목록 줄은 그대로 간결하게 */
  const candDetail=c=>{ const to=UI.cmRole&&UI.cmRole.id===c.id&&CROLE[UI.cmRole.k]?UI.cmRole.k:c.role, cx=to===c.role?c:Object.assign({},c,{role:to},cRoleSkDv(c,to)), cur=C[to], pf=cRolePref(c,to), minP=cRoleMinPrem(c,to); const xv=to!==c.role?cRoleSkDv(c,to):null; return coachProfileView(cx,{eyebrow:`${CROLE[c.role].l} 후보${xv?` · ${CROLE[to].l} 제안`:''}`,avTeam:c.from!=null&&c.from!==G.user?c.from:null,from:xv?{r:c.role,sk:c.sk,dv:c.dv}:null})+`<div class="pcx-below pc-cand"><section class="card"><h3>계약</h3>${cmRoleBox(c,to)}<p class="small">${to!==c.role?`<b>${esc(CROLE[to].l)}</b>(으)로 일하면 지도 ${dv(effC(cx,G.user,'sk',1))} · 육성 ${dv(effC(cx,G.user,'dv',1))} · `:''}${cur?cmpT(cx,cur):'<span class="pill bad">빈자리</span>'}</p><p class="small muted">${esc(c.car)} · 연 ${money(c.sal)}${cmRivTxt(c)}</p>${joinTip}${(()=>{ if(cRoleTerms(c,to).no)return `<p class="small keep cmr-no">${esc(cRoleWhy(c,to,.3))}</p>`; const pr=Math.max(minP,CM_PREM.includes(UI.cmPrem)?UI.cmPrem:0), rv=to!==c.role?':'+to:''; return `<div class="row"><span class="small muted">연봉 얹기</span><span class="chips optrow cm-premiums" role="group">${CM_PREM.map(x=>`<button type="button" data-a="cmPrem" data-v="${x}" class="${x===pr?'on':''}" aria-pressed="${x===pr}"${x<minP?' disabled':''}>${x?`+${Math.round(x*100)}% · ${money(cmPremSal(c,x))}`:'요구 연봉'}</button>`).join('')}</span></div>${cmBidNote(c,to,pr)}<p class="small muted keep">경쟁 구단도 운영비 안에서 연봉을 올립니다. 코치는 최종 연봉과 구단 위상, 보직을 함께 봅니다.${minP?` ${esc(CROLE[to].l)} 자리는 '${CRP_L[pf]}'이라 요구 연봉보다 ${Math.round(minP*100)}% 이상 얹어야 합니다.`:''}</p>${to!==c.role?`<p class="small">원래 보직이 아닌 자리라 제안을 거절할 수 있습니다: <b>${esc(cRoleAcceptL(c,to,pr))}</b>${hiI('희망·좋아함 보직은 그대로 받아들입니다. 괜찮음·싫어함 보직 제안은 이번 달에 거절할 수 있고, 연봉을 더 얹을수록 받아들일 가능성이 커집니다. 다른 구단도 같은 규칙입니다.')}</p>`:''}<div class="row csl-hire"><button class="btn primary" data-a="hireCoach" data-v="${c.id}:1:${pr}${rv}">1년 계약(${ctSeasonsTxt(1)})</button><button class="btn" data-a="hireCoach" data-v="${c.id}:2:${pr}${rv}">2년 계약(${ctSeasonsTxt(2)})</button></div>`; })()}</section><section class="card">${staffBioBox(c,'coach',null)}</section></div>`; };
  if(role==='med'&&mode!=='other')return chips+medMktHtml('all'); /* 12-09 team doctor / trainer candidates (34e) */
  if(mode==='other')return chips+`${UI.poachMsg?`<div class="note">${esc(UI.poachMsg)}</div>`:''}`+cmkCmp(role,coachOther(role,srt));
  if(!L.length)return chips+'<p class="small muted">이 자리 후보가 없습니다 · 겨울에 새 후보</p>';
  if(UI.cmkView==='c'){ const P=pager('cmk'+role+srt,L,cardPageSize()); return chips+cmkCmp(role,`<div class="cgrid" data-pg="${'cmk'+role+srt}">${P.items.map(card).join('')}</div>${P.bar}`); }
  /* 비교 목록: 한 줄에 후보·지도·육성·연봉·계약 버튼, 아래 줄에 이 자리 핵심 능력. 이름을 누르면 그 줄 아래에 상세 카드 */
  const TP=pager('cmt'+role+srt,L,CMK_ROWS); /* 겨울 '전체' 후보는 100명이 넘는다: 한 쪽 20명씩(카페 11-17 코치 채용 렉 — 줄마다 화면 계산이 커서 누를 때마다 끊겼다) */
  const rows=TP.items.map(c=>stRow({c,face:{persona:'coach',pid:c.id,name:c.name,age:c.age,team:c.from!=null&&c.from!==G.user?c.from:null},sub:`${c.ob?obTag(c.ob).trim()+' ':''}${CROLE[c.role].l} · ${c.age}세${c.star?' · 스타':''}`,rivals:cmRivals(c) /* 은퇴 선수 출신은 이름이 잘리지 않게 둘째 줄 앞에(카페 11-09c) */,tag:C[c.role]?'':'<span class="pill bad">빈자리</span>',cur:C[c.role],open:String(UI.cmkOpen)===String(c.id),openA:'cmkOpen',
    acts:`<button class="btn small primary" data-a="hireCoach" data-v="${c.id}:1">1년 계약</button>`,detail:()=>candDetail(c)})).join('');
  return chips+cmkCmp(role,`<div class="st-list" data-pg="${'cmt'+role+srt}">${stHead()}${rows}</div>${TP.bar}`)+`<p class="small muted">줄을 누르면 능력 카드와 2년 계약이 열립니다 ${hiI((role==='all'?'보직을 고르면 지금 우리 코치 카드가 옆에 고정돼 후보와 바로 비교할 수 있습니다. ':'')+'지도·육성 옆 숫자는 지금 그 자리 코치와의 차이(우리 팀에서 일할 때 기준)입니다.')}</p>`+joinTip; }
/* 스태프 한 줄(시장·우리 코치진 공용) */
const stHead=()=>`<div class="st-r st-h"><span>코치</span><span>지도</span><span>육성</span><span>연봉</span><span title="숫자 옆의 부호는 같은 보직의 우리 코치와 비교한 차이입니다.">보직 핵심 능력</span></div>`;
function coachSpecialties(c,cur){
  const a=coachUiAb(c);
  const ca=cur&&cur!==c?coachUiAb(cur):null; /* 핵심 능력도 지금 그 자리 코치와의 차이(카페 11-08: 화면을 오가며 비교하던 불편) */
  return coachCoreKeys(c.role).map(k=>{ const v=ca&&a[k]!=null&&ca[k]!=null?coachAbValue(k,a[k])-coachAbValue(k,ca[k]):null; return `<span class="st-ab" data-cab="${k}" title="${esc(typeof COACH_AB_HELP!=='undefined'?COACH_AB_HELP[k]||'':'')}"><i>${COACH_MED_KEYS.includes(k)?coachAbLabel(k):CAB[k].replace(' 지도','').replace(' 관리','').replace('유망주 육성','유망주')}</i>${coachAbChip(k,a[k])}${v?ratingDelta(v):''}</span>`; }).join('');
}
function stRow(o){ const c=o.c, cur=o.cur;
  const dl=k=>{ if(!cur||cur===c)return ''; const v=dv(effC(c,G.user,k,1))-dv(effC(cur,G.user,k,1)); return ratingDelta(v); };
  const ab=coachSpecialties(c,cur);
  /* Keep tooltip actions outside the button that expands the candidate. */
  const rivals=o.rivals?.length?`<i class="st-rival">${tpill('경쟁 '+o.rivals.length+'팀',o.rivals.map(x=>tshort(x.tid)).join(' · ')+'에서 노리고 있습니다. 제안하면 코치가 고릅니다.','warn')}</i>`:'';
  return `<div class="st-r${o.open?' on':''}"${rowProxy()}><button class="st-n" data-rowgo data-a="${o.openA}" data-v="${o.key??c.id}" aria-expanded="${!!o.open}">${staffIdentity(c,{face:o.face,tag:o.tag,meta:o.sub})}</button>
    <span class="st-v"><i>지도</i>${rchip(effC(c,G.user,'sk',!o.current||staffPending(c)))}${dl('sk')}</span><span class="st-v"><i>육성</i>${rchip(effC(c,G.user,'dv',!o.current||staffPending(c)))}${dl('dv')}</span><span class="st-sal">${money(c.sal)}${rivals}${o.yrs!=null?`<i>${o.ct||`잔여 ${o.yrs}년`}</i>`:''}</span>
    <span class="st-act">${o.acts}</span><span class="st-abs">${ab}</span></div>${o.open?`<div class="st-x">${o.detail()}</div>`:''}`; }
/* 재계약 버튼(카페 12-12): 올해로 계약이 끝나는 사람(yrs<=1) 줄에만 붙인다. 안 되면 버튼을 끄고 이유(staffRenewWhy)를 그대로 보인다. 조건·연봉은 staffRenewOffer(1년)와 같다 */
function stRenewCell(key,s){ if(!s||G.unemp||s.yrs==null||s.yrs>1||staffPending(s))return ''; const why=staffRenewWhy(key); return why?`<span class="st-rw"><button class="btn small" disabled>재계약</button><span class="st-rw-why">${esc(why)}</span></span>`:`<span class="st-rw"><button class="btn small" data-a="stRenew" data-v="${esc(key)}">재계약 · 연 ${money(staffRenewSal(key))}</button></span>`; }
function stRenewAllBar(){ const L=staffExpList(); if(!L.length)return ''; const ok=L.filter(x=>!staffRenewWhy(x.key)); return `<div class="st-rwall"><span>올해 계약이 끝나는 스태프 ${L.length}명${ok.length<L.length?` · 지금 재계약 가능 ${ok.length}명`:''}</span><button class="btn small primary" data-a="stRenewAll" data-v="${esc(ok.map(x=>x.key).join(','))}"${ok.length?'':' disabled'}>만료 예정 전원 재계약${ok.length?` · 연 ${money(sum(ok.map(x=>staffRenewSal(x.key)||0)))}`:''}</button></div>`; }
/* 우리 코치진 표: 보직마다 한 줄, 빈자리는 후보 보기. 이름을 누르면 그 줄 아래에 능력 카드(연장·승격·해지 버튼 포함) */
function coachTable(){ const C=coachesOf(G.user); const slots=[...CKEYS.filter(k=>!C[k]),...CKEYS.filter(k=>C[k])];
  const row=k=>{ const c=C[k], r=CROLE[k];
    if(!c)return `<div class="st-r st-emp"><span class="st-n"><span class="av ini">-</span><span><b>${r.l}</b><i class="bad">공석</i></span></span><span class="st-act"><button class="btn small" data-a="coachFind" data-v="${k}">채용</button></span><span class="st-abs small muted">${r.d}${sq3CoachTxt(k)} · 쓰는 능력 ${(CDOM[k]||[]).map(x=>CAB[x]||x).join('·')}</span></div>`;
    return stRow({c,current:true,key:k,face:{persona:'coach',pid:c.id,name:c.name,age:c.age,team:G.user},sub:`${r.l} · ${c.age}세${c.sisAway>G.day?' '+tpill('연수 중','','warn'):staffPending(c)?' '+tpill((c.jy||c.cs)+'시즌 합류 전','숫자는 합류 후 값입니다.','acc'):''}${sq3CoachTxt(k)}`,tag:'',cur:null,open:UI.cslotOpen===k,openA:'cslotOpen',yrs:Math.max(0,c.yrs),ct:ctLeftTxt(c)+coachStudySummary(c),
      acts:`${stRenewCell('c:'+k+':'+c.id,c)}${coachStudyEntry(c,k)}<button class="btn small" data-a="coachFind" data-v="${k}">교체</button>`,detail:()=>coachSlot(k)}); };

  return `${stRenewAllBar()}<div class="st-list">${stHead()}${slots.map(row).join('')}</div>`; }
function coachView(){ if(fmOn()&&!UI.coachCards&&!UI._smk)return staffFM(); /* PC: FM식 스태프 개요(34b_staff_fm.js), '보직 카드 보기'로 아래 카드 화면 */ const C=coachesOf(G.user); const m=G.mgr[G.user]; const g=coachGrade(G.user); const cn=clanCount(G.user);
  const empty=CKEYS.filter(k=>!C[k]).length, groupCounts=[1,2].map(g=>`${g===1?'1군':'2군·잔류'} ${CKEYS.filter(k=>CROLE[k].g===g&&C[k]).length}/${CKEYS.filter(k=>CROLE[k].g===g).length}명`).join(' · ');
  const gc=(l,x)=>`<div class="cgg"><span>${l}</span><b class="g${x.l}">${x.l}</b></div>`;
  const sumC=`<section class="card"><div class="row between"><h2 class="sec">코치진 ${CKEYS.length-empty}/${CKEYS.length}명</h2><span class="small muted">${groupCounts} · 연봉 합계 ${money(coachSal(G.user))}${empty?` · <b style="color:var(--bad)">빈자리 ${empty}</b>`:''}</span></div>
    <div class="cgr">${gc('타격',g.bat)}${gc('투수',g.pit)}${gc('주루',g.run)}${gc('수비',g.def)}${gc('1군 육성',g.dev1)}${gc('2군 육성',g.dev2)}</div>
    <p class="small">${m?`${esc(m.name)} 감독 사단 코치 <b>${cn}명</b>${cn?' '+hiI('사단 코치는 지도·육성에 보정이 붙습니다. 감독이 바뀌면 사단 코치 '+cn+'명('+Object.values(coachesOf(G.user)).filter(c=>c&&c.clan===m.id).map(c=>c.name).join('·')+')이 함께 떠날 수 있고 보정도 사라집니다.'):''}${(m.ego||0)>=70?' '+tpill('고집 센 감독','사단 밖 코치는 궁합 보정이 낮습니다(카드 숫자에 이미 반영).','warn'):''}`:'감독이 없습니다.'}</p>
    ${coachGradeHelp()}<details class="coach-guide"><summary class="small muted">지도 효과와 육성 적용 기준</summary><p class="small muted">분야별 지도는 해당 선수 능력의 성장에 반영됩니다. 배터리코치는 포수 수비 성장·볼 배합을, 내야·외야 코치는 맡은 포지션의 수비 성장을 돕습니다. 주루코치는 주루 성장·도루·추가 진루 판단을 돕고, 번트 지도는 희생번트 성공에 작게 반영됩니다. 타격·투수코치는 각 타격·투구 항목을 지도합니다. 투구폼 교정은 제구 훈련에, 구종 지도는 구위 훈련에 반영됩니다. 지도 전달은 연령에 관계없이, 유망주 육성·베테랑 관리는 선수 연령에 맞춰 성장을 돕습니다. 재활 지도는 회복과 부상 예방을 돕습니다. 선수 성장에는 그해 1군·2군 출전 비율만큼 1군 코치와 2군 코치진의 육성력이 섞여 들어갑니다(2군에서만 뛰면 2군 코치진). 비어 있는 자리는 낮은 수준으로 계산됩니다.</p></details></section>`;
  const cs=coachesOf(G.user); const vac1=CKEYS.some(k=>CROLE[k].g===1&&!cs[k]), vac2=CKEYS.some(k=>CROLE[k].g===2&&!cs[k]);
  if(UI._smk){ UI.cmode=UI.smkSrc==='oth'?'other':'free'; return (UI.cMsg?`<div class="note">${esc(UI.cMsg)}</div>`:'')+coachMarket(); } /* 스태프 시장 */
  const slots=[...CKEYS.filter(k=>!cs[k]),...CKEYS.filter(k=>cs[k])],PG=pager('coachSlots',slots,cardPageSize());
  return (fmOn()?'<div class="ws-own sfw">':'')+(UI.cMsg?`<div class="note">${esc(UI.cMsg)}</div>`:'')+(fmOn()?'<header class="ui-bar coach-back"><h2>보직 관리</h2><div class="ui-tools"><button class="btn" data-a="sfCards">스태프 개요</button></div></header>':'')+csec('1군·2군 코치 보직',sq3Line()+cvac2Row()+coachTable(),`<span class="small muted">${slots.length}개 보직 · ${vac1||vac2?'빈 보직을 먼저 표시합니다':'전원 배치'}</span>`)+axSec()+sumC+smkLink('coach','코치 채용')+(fmOn()?'</div>':''); }
/* 스태프 시장(FM의 스태프 찾기처럼 한 곳): 감독·코치·스카우트·분석원 후보와 다른 구단 소속 스태프 */
function smkLink(k,l){ return `<div class="row" style="margin:8px 0"><button class="btn small" data-a="smkGo" data-v="${k}">${l}</button></div>`; }
/* Keep the order and tie-break used by anaRoleQuality. Do not reorder the save. */
function analystAssignment(a,rank){
  const roles=[['opp','상대 분석'],['trk','트래킹'],['vid','영상']];
  const values=roles.map(([k])=>dv(staffOfficeV(a,'analyst',k)));
  const best=Math.max(...values),current=roles.findIndex(([k])=>k===a.role);
  const pref=staffProfile(a,'analyst').pref, days=30-(G.day-(a.since??-999));
  const person=esc('an:'+a.id), name=esc(a.name), weight=['100%','60%','30%'][rank];
  const ageTip=a.age>=52?'52세부터 나이가 들수록 실력이 떨어질 수 있습니다.':'';
  const state=days>0?`<span class="an-adapt" title="${dmd(a.since+30)}까지 효과 50%">적응 ${days}일 남음</span>`:'';
  const skills=roles.map(([k,l],i)=>{
    const active=k===a.role;
    return `<div class="an-field${active?' assigned':''}" data-field="${k}"${active?' aria-current="true"':''}><span>${active?'<span aria-hidden="true">✓ </span>':''}${l}</span><b class="num" style="--ability:${ratingInk(values[i])}">${values[i]}</b></div>`;
  }).join('');
  const high=values[current]===best;
  const match=high?'최고 능력 배치':roles.filter((r,i)=>values[i]===best).map(r=>r[1]).join('·')+' 우수';
  const prefLabel=staffRoleLabel('analyst',pref);
  return `<article class="an-person" draggable="true" data-ana="${esc(a.id)}" data-staff-kind="analyst" data-staff-id="${esc(a.id)}" aria-label="${name} · ${AROLE[a.role].l}">
    <div class="an-id">
      ${avImg({persona:'staff',role:'ana',pid:a.id,name:a.name,age:a.age})}
      <div class="an-identity"><div>${staffNameLink(a,'analyst')} ${sfStars(a.skill)}</div><span${ageTip?` class="an-age" title="${ageTip}"`:''}>${a.age}세 · 연 ${money(a.sal)}</span></div>
      <div class="an-contribution">${weight?`<b title="별이 높은 순, 같으면 이 역할 능력이 높은 순으로 100·60·30% 반영합니다. 적응 중에는 별을 절반으로 봅니다.">반영 ${weight}</b>`:'<b class="warn">상위 3명 외</b>'}${state}</div>
    </div>
    <div class="an-fields" aria-label="분야별 능력">${skills}</div>
    <div class="an-fit"><span class="${high?'an-best':''}">${match}</span><span title="${esc(anlTraitTip(a))}">희망 · ${esc(prefLabel)}</span></div>
    <div class="an-actions"><span class="an-roles" title="역할을 바꾸면 30일 동안 효과가 절반으로 줄어듭니다.">${optRow('anaRole',a.role,roles,a.id)}</span>
      <button class="btn" data-a="person" data-v="${person}" aria-label="${name} 인물 카드 및 면담">카드·면담</button>
      <button class="btn danger" data-a="anaFire" data-v="${esc(a.id)}" aria-label="${name} 계약 해지" title="계약 해지">해지</button>
    </div>
  </article>`;
}
function anlView(){
  const team=anaList(), E=anaEff(G.user), available=anaMarket().length;
  const fields=[['opp','실점 억제'],['trk','평가 오차 '+effWord(1-E.sdm,.2,.1)+' 줄임'],['vid','타격 공략']];
  const longGroup=fields.some(([k])=>team.filter(a=>a.role===k).length>ANA_TOP);
  const columns=fields.map(([key,label])=>{
    const people=anaRank(team,key);
    const power=(anaPow(key)*anaRoleQuality(G.user,key)).toFixed(1);
    const count=people.length;
    return `<section class="an-group${count>ANA_TOP?' an-crowded':''}" data-role="${key}" data-anrole="${key}" tabindex="-1" aria-label="${AROLE[key].l}">
      <header class="an-heading"><h3>${AROLE[key].l}</h3><span class="an-count">${count}명</span>
        <span class="an-power">${label} <b class="num">${power}</b></span>
      </header>
      <div class="an-people">${people.map(analystAssignment).join('')||'<div class="an-empty">담당 분석원이 없습니다.</div>'}</div>
    </section>`;
  }).join('');
  return `<div class="${fmOn()?'ws-own sfw ':''}anl-fit v-mine an-board${longGroup?' an-wide':''}">
    <header class="ui-bar an-bar"><h2>우리 전력분석팀</h2><span class="an-total">${team.length}/${ANA_MAX}명 · 연 ${money(anaSal())}</span>
      <div class="ui-tools">
        <button type="button" class="btn${UI.anReport?' on':''}" data-a="anlReport" aria-pressed="${!!UI.anReport}">${UI.anReport?'배치로 돌아가기':'분석 보고'}</button>
        <details class="analyst-role-help"><summary class="ui-ctl">역할 설명</summary>
          <div class="list"><p>${anaRuleTxt()}. 순서는 자동으로 정해지며 별이 높은 순, 별이 같으면 그 역할 능력이 높은 순입니다. 새로 오거나 역할을 바꾼 분석원은 30일 동안 효과가 절반입니다. 아래의 역할 버튼을 누르거나 분석원을 다른 역할로 끌어 옮길 수 있습니다.</p>
          ${fields.map(([k])=>`<p><b>${AROLE[k].l}</b> ${esc(AROLE[k].d)}</p>`).join('')}</div>
        </details>
        <button class="btn" data-a="smkGo" data-v="an" title="분석원 자유 계약 후보 ${available}명">스태프 시장 ${available}명</button>
      </div>
    </header>
    ${UI.anReport?anlReports():`<nav class="an-jump seg" aria-label="담당 분야로 이동">${fields.map(([k])=>`<button type="button" data-a="anlJump" data-v="${k}">${AROLE[k].l} ${team.filter(a=>a.role===k).length}</button>`).join('')}</nav>
    <div class="an-columns">${columns}</div>`}
  </div>`;
}
function cpCareerView(){
  const trainees=(G.cptr||[]).slice().sort((a,b)=>(a.y+a.t)-(b.y+b.t)||a.nm.localeCompare(b.nm,'ko'));
  const cards=(name,sub,ch=[])=>`<li><strong>${esc(name)}</strong><div class="small muted">${esc(sub)}</div>${ch.length?`<ul>${ch.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}</li>`;
  const heading=(title,L,empty)=>`<section class="cp-career-section"><h3>${title} <span class="muted">${L.length}명</span></h3>${L.length?`<ul class="cp-career-list">${L.join('')}</ul>`:`<p class="small muted">${empty}</p>`}</section>`;
  const training=trainees.map(x=>{
    const from=x.track?.from!=null&&team(x.track.from)?tshort(x.track.from):x.s;
    const source=x.track?.src==='ret'?'프로 은퇴':'드래프트 미지명';
    const years=x.t===1?`${x.y+1}`:`${x.y+1}~${x.y+x.t}`;
    return cards(x.nm,[source,from&&`${from} 출신`,`${years}년 연수`].filter(Boolean).join(' · '));
  });
  const jobs=[];
  for(const S of Object.values(G.schools||{})){
    if(S.cpAssist){
      const x=S.cpAssist, when=x.y>G.year?' 부임 예정':' 부임';
      jobs.push(cards(x.nm,`${S.n} 코치 · ${x.y}년${when}`,cpHistTxt(x.ch)));
    }
    if(S.coach?.cp)jobs.push(cards(S.coach.name,`${S.n} 감독 · ${S.coach.y0||G.year}년 부임`,cpHistTxt(S.coach.ch)));
  }
  for(const t of G.teams)for(const c of Object.values(G.coach?.[t.id]||{})){
    if(c&&(c.cp||c.ch?.length))jobs.push(cards(c.name,`${tshort(t.id)} ${CROLE[c.role].g===1?'1군 ':''}${CROLE[c.role].l}${staffPending(c)?` · ${c.cs}년 합류 예정`:''}`,cpHistTxt(c.ch)));
  }
  return `<div class="cp-career">${heading('연수 중인 예비 지도자',training,'현재 연수 중인 예비 지도자가 없습니다.')}${heading('학교·프로 재직',jobs,'현재 공용 풀 출신 재직자가 없습니다.')}</div>`;
}
function staffMarketView(){ const k=UI.smkK||'mgr'; const src=UI.smkSrc||'free'; const K=[['mgr','감독 후보'],['coach','코치 후보'],['sc','스카우트 후보'],['an','분석원 후보'],...(typeof medOn==='function'&&medOn()?[['med',(MEDKEYS.some(x=>!medSeat(G.user,x))?'의료진 · 빈자리':'의료진')]]:[]),['career','연수·경력']]; /* owner 12-10: medical staff (team doctor, trainer) get their own market tab */
  const fb=k==='coach'?coachMarketTools(src==='oth'):k==='sc'?filterBar({id:'smk-sc',inline:true,groups:[{l:'후보',a:'smkSrc',cur:src,def:'free',opts:[['free','자유 계약 후보'],['oth','다른 구단 소속']]},src==='free'&&{l:'특기',a:'scF',cur:UI.scF||'all',def:'all',opts:[['all','전체'],['P','투수 감별'],['B','타자 감별'],['hi','능력 4 이상']]}]})
    :k==='med'?filterBar({id:'smk-med',inline:true,groups:[{l:'자리',a:'medF',cur:UI.medF||'all',def:'all',opts:[['all','전체'],...MEDKEYS.map(x=>[x,MEDROLE[x].l+(medSeat(G.user,x)?'':' · 빈자리')])]}]})
    :k==='an'?filterBar({id:'smk-an',inline:true,groups:[{l:'역할',a:'anF',cur:UI.anF||'all',def:'all',opts:[['all','전체'],...Object.entries(AROLE).map(([x,v])=>[x,v.l]),['hi','능력 4 이상']]}]}):'';
  const chips=`<div class="staff-market-toolbar"><nav class="seg staff-station-tabs" aria-label="스태프 시장">${K.map(([v,l])=>`<button type="button" data-a="smkK" data-v="${v}" aria-pressed="${k===v}" class="${k===v?'on':''}">${l}</button>`).join('')}</nav>${fb}</div>`;
  UI._smk=true; UI._smkFb=!!fb; let h=''; try{ h=k==='mgr'?mgrBody():k==='coach'?coachView():k==='sc'?scoutBody():k==='med'?medMktHtml(UI.medF&&MEDROLE[UI.medF]?UI.medF:'all'):k==='career'?cpCareerView():dataPage(); }finally{ UI._smk=false; UI._smkFb=false; }
  if((k==='sc'||k==='an')&&src==='free')h=`<div class="cmk-split">${stMineAside(k)}<div class="cmk-list">${h}</div></div>`; /* 여러 명인 스카우트·분석원도 지금 우리 인원을 옆에 두고 비교(사용자 11-08) */
  if(k==='coach'||k==='sc')h=smkPulse(k)+h;
  const out=csec('스태프 시장',chips+h,`<span class="small muted">${esc(stPrestigeLine().split(' · ')[0])}</span>`); return fmOn()?`<div class="ws-own sfw anl-fit smkt-fit">${out}</div>`:out; } /* PC: 자동 칸 나누기가 버튼 줄을 카드 아래로 보내던 문제. 버튼 위, 카드는 칸 안 스크롤 */
/* 감독 후보의 사단 */
function clanBox(x){ const L=x.clan||[]; if(!L.length)return '<p class="small muted">사단 없음 · 코치진은 그대로 유지됩니다.</p>';
  return `<div class="clan"><div class="eyebrow">${esc(x.name)} 사단 ${L.length}명</div><span class="clan-c hd"><b></b><span></span><em>합류 후 지도</em><i></i><em>합류 후 육성</em></span>${L.map(c=>`<span class="clan-c"><b>${CROLE[c.role].l}</b><span>${esc(c.name)}</span>${rchip(c.sk+6)}<i>/</i>${rchip(c.dv+6)}</span>`).join('')}<p class="small muted">연봉 합계 ${money(sum(L.map(c=>c.sal)))} · 함께 오면 지도·육성에 감독 사단 보정이 붙습니다. 같은 자리 기존 코치는 내보내고 남은 연봉의 절반을 줍니다.</p></div>`; }

/* 보조 코치: 시설 4단계 이상 하나마다 1자리(최대 3) */
function axSec(){ const n=axSlots(), X=G.coachX||[], PC=pcOf(G.user); const pcRows=PC.map(({p,r})=>`<div class="item row between"><span><b>${esc(p.name)}</b> <span class="pill acc">플레잉코치</span> <span class="small muted">보조 ${r.isP?'투수':'타격'}코치 · 육성 ${dv(r.dv)} · 수당 연 ${money(r.sal)}${pcIdleTxt(p,r)?' · '+pcIdleTxt(p,r):pcRegular(p)?' '+tpill('효과 감소','주전이라 효과 줄어듦','warn'):''}</span></span><button class="btn small" data-a="player" data-v="${p.id}">선수 보기</button></div>`).join(''); const rows=pcRows+X.map(c=>`<div class="item row between"><span><b>${esc(c.name)}</b> <span class="small muted">보조 ${axP(c)?'투수':'타격'}코치 · 육성 ${dv(c.dv)} · ${c.yrs}년 · 연 ${money(c.sal)}</span></span>${stRenewCell('x:'+c.id,c)}${coachStudyEntry(c,c.id)}<button class="btn small" data-a="fireAsst" data-v="${c.id}">내보내기</button></div>`).join('');
  const cand=axRoom(G.user)>0?(G.cmarket||[]).filter(c=>AX_ROLES.includes(c.role)).sort((a,b)=>b.dv-a.dv).slice(0,5).map(c=>{const years=coachContractYears(c,2);return `<div class="item row between"><span>${esc(c.name)}${obTag(c.ob)} <span class="small muted">${CROLE[c.role].l} 출신 · 육성 ${dv(c.dv)} · 연 ${money(c.sal)}</span></span><button class="btn small primary" data-a="hireAsst" data-v="${c.id}:${years}">${years}년 영입</button></div>`;}).join(''):'';
  return csec('보조 코치',`<p class="small muted">세부 훈련 시설이 4단계 이상인 곳마다 보조 코치 자리가 하나 열립니다. 최대 3자리입니다. 보조 코치는 투수나 타자 성장을 조금 돕습니다. 플레잉코치도 한 자리를 씁니다. 플레잉코치는 33세 이상 우리 선수의 선수 화면에서 '플레잉코치 제안'으로 맡깁니다(비시즌에만, 이 구단 3시즌 이상).</p>${rows||(n?'':'<p class="small muted">아직 열린 자리가 없습니다.</p>')}${cand?`<div class="eyebrow">후보</div>${cand}`:''}`,`<span class="small muted">${X.length+PC.length}/${n}자리</span>`); }

/* 코치 시장: 보직을 고르면 지금 우리 코치 카드를 옆(휴대폰은 위)에 붙여 후보와 나란히 비교(카페 11-08) */
function cmkCmp(role,inner){ if(role==='all')return inner; const c=coachesOf(G.user)[role]; return `<div class="cmk-split"><aside class="cmk-cur">${cmkFold(`지금 우리 ${CROLE[role].l}`,c?`${esc(c.name)} · ${c.age}세 · 지도 ${dv(effC(c,G.user,'sk',1))} · 육성 ${dv(effC(c,G.user,'dv',1))}`:'빈자리',coachSlot(role))}</aside><div class="cmk-list">${inner}</div></div>`; }
/* 휴대폰은 접힌 한 줄(요약)로 시작해 후보 목록 자리를 지킨다. PC는 펼친 채(사용자 11-08) */
function cmkFold(title,sum,body){ const mob=typeof matchMedia==='function'&&matchMedia('(max-width:899px)').matches; return `<details class="cmk-det"${mob&&!UI.cmkFoldOpen?'':' open'}><summary data-a="cmkFold"><b class="eyebrow">${title}</b><span class="small muted">${sum}</span></summary>${body}</details>`; }

/* Market aside: our own scouts and analysts show their age only (owner 12-16: no decline badge; ability decline stays hidden). */
const stMineAge=s=>`<span class="cmk-age"><i>나이</i><b>${s.age}세</b></span>`;
/* 스태프 시장 왼쪽: 지금 우리 스카우트·분석원 전원(능력 낮은 순 = 바꿀 후보부터). 고른 필터에 맞는 사람은 강조 */
function stMineAside(k){ const st=n=>'★'.repeat(n)+'<i class="off">'+'★'.repeat(5-n)+'</i>';
  if(k==='sc'){ const f=UI.scF||'all'; const L=[...G.scouts].sort((a,b)=>a.skill-b.skill||b.sal-a.sal); const job=s=>s.role==='intl'?`해외 ${IREG[s.region]?IREG[s.region].l:s.region}`:`${s.role==='pro'?'프로':'아마'} ${s.region||''}`;
    const row=s=>{ const hit=f==='hi'?s.skill<4:f==='P'||f==='B'?s.spec===f:false; return `<div class="cmk-mi${hit?' hit':''}">${avImg({persona:'staff',role:'sc',pid:s.id,name:s.name,age:s.age})}<span><b>${staffNameLink(s,'scout')}</b><i>${esc(job(s))}${s.spec?` · ${SC_SPEC[s.spec]}`:''}</i></span><span class="anstar">${st(s.skill)}</span><em>${money(s.sal)}</em><small class="cmk-v">${stMineAge(s)}${[['pitch','투수'],['bat','타자'],['potential','잠재력']].map(([x,l])=>`<span><i>${l}</i>${rchip(staffOfficeV(s,'scout',x))}</span>`).join('')}<button class="tc-i cmk-fire" data-a="fireScout" data-v="${s.id}">계약 해지</button></small></div>`; }; /* 그 자리에서 바로 정리(사용자 11-08, 확인창은 기존 결재 안내) */ /* 후보 카드와 같은 평가값으로 비교 */
    return `<aside class="cmk-cur">${cmkFold(`지금 우리 스카우트 ${scCount()}/${scoutMax()}명`,L.length?`가장 낮은 ${esc(L[0].name)} ★${L[0].skill}`:'없음',`${L.length?L.map(row).join(''):'<p class="small muted">스카우트가 없습니다.</p>'}<p class="small muted">능력 낮은 순. ${f==='P'||f==='B'?`${SC_SPEC[f]} 특기자 강조`:f==='hi'?'능력 4 미만 강조(교체 후보)':'필터를 고르면 그 인원을 강조해 보여 줍니다'}${stCapNote('sc')?' · '+stCapNote('sc'):''}</p>`)}</aside>`; }
  const L=anaList(); const f=UI.anF||'all'; const byR=r=>L.filter(a=>a.role===r);
  const row=a=>{ const hit=f==='hi'?a.skill<4:AROLE[f]?a.role===f:false; return `<div class="cmk-mi${hit?' hit':''}">${avImg({persona:'staff',role:'ana',pid:a.id,name:a.name,age:a.age})}<span><b>${staffNameLink(a,'analyst')}</b><i>${AROLE[a.role].l}</i></span><span class="anstar">${st(a.skill)}</span><em>${money(a.sal)}</em><small class="cmk-v">${stMineAge(a)}${[['opp','상대분석'],['trk','트래킹'],['vid','영상']].map(([x,l])=>`<span><i>${l}</i>${rchip(staffOfficeV(a,'analyst',x))}</span>`).join('')}<button class="tc-i cmk-fire" data-a="anaFire" data-v="${a.id}">계약 해지</button></small></div>`; };
  const empty=Object.keys(AROLE).filter(r=>!byR(r).length).map(r=>AROLE[r].l);
  return `<aside class="cmk-cur">${cmkFold(`지금 우리 분석원 ${L.length}/${ANA_MAX}명`,empty.length?`비어 있는 역할: ${empty.join(', ')}`:'역할 모두 채움',`${Object.keys(AROLE).map(r=>`<div class="cmk-grp"><span class="small muted">${AROLE[r].l}${byR(r).length?'':' · <b class="bad">비어 있음</b>'}</span>${byR(r).sort((a,b)=>b.skill-a.skill).map(row).join('')}</div>`).join('')}<p class="small muted">역할마다 가장 뛰어난 분석원이 가장 크게 반영됩니다(두 번째 60%, 세 번째 30%).${stCapNote('an')?' '+stCapNote('an'):''}</p>`)}</aside>`; }

/* 코치 후보를 노리는 AI 구단(다음 달 1일에 데려갈 수 있다) */
function cmRivTxt(c){ const R0=cmRivals(c); return R0.length?` ${tpill('경쟁 '+R0.slice(0,3).map(x=>tshort(x.tid)).join('·')+(R0.length>3?' 외 '+(R0.length-3)+'팀':''),'노리는 구단이 있습니다. 제안하면 코치가 고릅니다.','warn')}`:''; }
/* 스태프 시장 동향: 우리 코치에게 온 영입 제안(바로 답할 수 있게)과 최근 리그 스태프 이동 소식 */
function smkPulse(k){ const raids=k==='coach'?(G.cmRaid||[]).filter(cmOurs).map(r=>({r,c:cmMine(r)})).filter(x=>x.c):[];
  const news=(G.wire||[]).filter(w=>w.k==='코치'||w.k==='스태프').slice(0,5);
  if(!raids.length&&!news.length)return '';
  const rv=raids.map(({r,c})=>`<div class="smk-raid"><b>${badge(r.tid,14)} ${esc(tshort(r.tid))} → 우리 ${esc(CROLE[r.role].l)} ${esc(c.name)}</b><span class="small muted">${r.to!==r.role?`${esc(CROLE[r.to].l)} 승격 · `:''}연 ${money(r.sal)}(현재 ${money(c.sal)}) · ${dmd(r.exp)}까지</span><div class="row"><button class="btn small primary" data-a="cmKeep" data-v="${esc(cmRaidValue(r,'1'))}">연봉 맞춰 붙잡기</button><button class="btn small" data-a="cmKeep" data-v="${esc(cmRaidValue(r,'0'))}">+10% 설득</button><button class="btn small" data-a="cmLet" data-v="${esc(cmRaidValue(r))}">보내 주기</button></div></div>`).join('');
  const li=w=>`<li><span class="small muted">${dmd(w.d)}</span> ${esc(w.t)}</li>`, nv=news.slice(0,2).map(li).join(''), nm=news.slice(2).map(li).join(''); /* 최근 이동은 두 줄만, 나머지는 접어 목록이 더 보이게(제보 11-17) */
  return `<div class="smk-pulse">${rv?`<div class="eyebrow">우리 코치를 노리는 제안</div>${rv}`:''}${nv?`<details class="smk-news-fold"><summary>최근 스태프 이동 ${news.length}건</summary><ul class="smk-news">${nv}${nm}</ul></details>`:''}</div>`; }
