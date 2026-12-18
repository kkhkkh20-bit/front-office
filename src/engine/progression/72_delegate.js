/* ===== 업무 맡기기: 반복 업무를 직접 할지 비서·팀장에게 맡길지 고른다 =====
 맡기면 스태프가 '무난한' 선택을 한다. 직접 하면 더 좋은 결과를 낼 수 있다(예: 맡긴 연봉 협상은 요구액과 산정안의 중간쯤에서 합의, 맡긴 외국인 재계약은 기준선보다 4% 더 주고 잡음).
 큰 결정(드래프트·트레이드 협상·FA·단장 계약·협회 표결)은 직접 한다. */
/* cafe 12-13 특마리베라: FA bidding is a big decision; off unless the player turns it on (the 12-13 16:13 migration had forced it on in every save). */
const DELEGATE_MARKET_DEFAULTS={domfa:false, ownct:false, aitrade:false, fvac:true}; /* fvac 12-13: front departments (95), on by default like AI clubs */
const AUTO_AREAS=[
  ['domfa','국내 FA 영입','운영팀이 다른 구단과 같은 예산과 한도로 국내 FA에 입찰합니다. 등록 자리가 부족하면 방출 또는 육성 전환으로 자리를 마련합니다. 직접 낸 제안은 단장이 결정합니다.'],
  ['ownct','우리 선수 재계약·연장','운영팀이 다른 구단과 같은 기준으로 우리 FA의 잔류 조건을 제시하고 시즌 뒤 다년 연장을 협상합니다.'],
  ['aitrade','트레이드','운영팀이 다른 구단과 동일한 거래 관문을 거쳐 선수를 교환하고, 성사 소식은 소식함에 보냅니다.'],
  ['sal','국내 연봉 협상','운영팀이 산정안과 요구액의 중간쯤을 제시하고 1월 5일에 확정합니다. 직접 하면 산정안에 더 가깝게 맞출 수 있습니다.'],
  ['fre','외국인 재계약','운영팀이 지난 시즌 WAR 1.5 이상이거나 종합 능력 {55} 이상(선수 화면과 같은 척도)인 선수만 잡습니다. 제시액은 선수가 받아들이는 재계약 하한보다 4% 더(보통 수만 달러)이고, 나머지는 보류권을 쥔 채 결별합니다. 외국인 총액 한도를 넘으면 능력이 낮은 선수부터 정리합니다.'],
  ['fhire','외국인 영입·교체','운영팀이 다른 구단과 같은 기준으로 외국인과 아시아쿼터를 영입하고 부상·부진에 따른 교체를 검토합니다. 직접 진행 중인 협상은 단장이 마무리합니다.'],
  ['draft','신인 드래프트 지명','스카우트팀장이 드래프트 화면의 추천 순서(구단 필요와 스카우트 평가, 대졸 의무 지명과 연고 1차 지명 기준 포함)대로 우리 차례를 지명합니다. 직접 하면 드래프트 화면에서 고릅니다.'],
  ['mvac','감독 빈자리 보강','감독 자리가 비면 운영팀이 AI 구단과 같은 기준(선수단과 맞는 역할, 지명도, 경기 운영 능력)으로 감독 시장에서 후임을 골라 2년 계약합니다. 계약이 끝나는 감독과 재계약할지는 그대로 단장이 정합니다.'],
  ['rost','로스터 정원 정리','선수단이 정원(68명)을 넘으면 운영팀이 남길 가치가 가장 낮은 선수부터 정원까지만 정리합니다(어린 유망주는 육성선수 전환). 군 전역·신인 합류로 경기 전에 정원을 넘을 때도 바로 맞춥니다. 정원 안이면 정리하지 않고, 단장이 직접 영입·트레이드·정식 등록한 선수는 그 시즌 끝까지(최소 30일) 정리 대상에서 뺍니다. 맡기지 않으면 정원을 넘었을 때 운영팀 추천과 함께 메일로 알립니다.'],
  ['flr','연봉 하한 맞추기','운영팀이 AI 구단과 같은 기준으로 연봉 하한(2027년~)을 맞춥니다. 상위 40명 연봉이 하한에 못 미치면 주축 선수 연봉을 올리고(FA가 가까운 선수는 다년계약), 시즌 막판·겨울 계약 시작·캠프 전에 다시 확인합니다. 현금이 -30억보다 적으면 연봉을 올리지 않고 발전기금을 냅니다.'],
  ['ev','일상 결정','기강 문제·출전 기회 면담·부진 선수 면담·콜업 여론·연패 기자회견·베테랑 제안·팬 행사·은퇴 행사·기념 유니폼·응원가 제안 소식을 비서가 바로 처리합니다(스캔들 징계·더그아웃 충돌·감독 보강 요청 같은 핵심 결정은 계속 직접).'],
  ['ptalk','선수단 정기 면담','코칭스태프가 다른 구단과 같은 기준으로 매주 최대 6건의 면담에서 선수를 칭찬하거나, 분발을 권하거나, 출전 기회를 건의합니다. 이번 주 직접 면담한 항목은 반복하지 않습니다.'],
  ['mgr','감독 요청','비용 없는 요청(드래프트 기조·감독이 미는 선수)은 비서가 수락하고, 돈이나 선수 이동이 드는 요청(영입·보강·정리·외국인 교체·FA)은 단장 대신 약속하지 않고 기본안으로 답합니다(감독 관계가 조금 나빠짐). 직접 답하면 감독과의 관계를 더 잘 챙길 수 있습니다.'],
  ['inv','식사·모임 초대','다른 구단 단장이 청한 식사·통화에 비서가 답합니다. 기본은 정중히 거절(친분이 조금 식음)이고, 응하기로 바꾸면 식사 자리에 나갑니다(구단 운영비 1천만 원, 친분 상승). 일상 결정을 맡겼으면 따로 정하지 않아도 함께 맡습니다.'], /* 사용자 'ddddddd' 11-17: 일상 결정·감독 요청을 맡겼는데 단장 식사 초대가 시뮬을 멈춤 */
  ['scout','스카우트 배치','스카우트팀장이 시기에 맞게 배치하고, 매주 월요일 출장(주말리그·전국대회·학교 방문)도 정해 보냅니다. 출장 안 메일은 오지 않고 일요일 현장 보고만 옵니다.'], /* 출장도 함께(사용자 11-17) */
  ['tro','받은 트레이드 제안','부단장이 검토해 정중히 거절합니다. 모두 거절하거나, 고른 기준(우리 평가 손익·필요한 자리·지킬 선수·늘어나는 연봉·기조, 기본은 손해 1 이내)에 맞는 제안만 올립니다. 주간 요약에 남깁니다.'],
  ['cvac','코치 빈자리 보강','운영팀이 빈 코치 자리를 코치 시장에서 채웁니다. AI 구단과 같은 기준으로, 그 자리 후보 가운데 연봉 여력 안에서 종합(지도+육성)이 가장 높은 코치와 1~3년 계약합니다. 맞는 후보가 없으면 새 후보를 데려옵니다. 지금 있는 코치를 바꾸거나 다른 구단 코치를 빼 오지는 않습니다.'], /* 구단주 승인 11-17(검수 §5): AI는 빈자리를 바로 채우는데 맡기기에는 코치 영입이 없었다 */
  ['fvac','프런트 빈자리 보강','운영팀이 첫 시즌 겨울부터 빈 프런트 부서장(운영·육성·홍보·마케팅·국제업무) 자리를 AI 구단과 같은 기준으로 채우고, 계약이 끝난 부서장 가운데 능력 48 이상은 2년 재계약합니다. 연봉 여력은 구단 기조와 현금에 따라 정합니다. 팀원은 뽑지 않습니다.'],
  ['svac','스카우트 빈자리 보강','운영팀이 스카우트가 은퇴하거나 떠나 구단 형편에 맞는 인원(AI 구단과 같은 기준: 재정·시장 규모로 4~8명)에 못 미치거나 아마추어 담당이 없는 지역이 생기면 스카우트 시장에서 채웁니다. 정원이 가득하면 뽑지 않고 알립니다. 연봉 여력 안에서 능력이 가장 높은 후보를 데려와 담당이 빈 아마추어 지역, 해외, 프로 순으로 맡깁니다. 지금 있는 스카우트를 바꾸거나 전력분석원을 뽑지는 않습니다.'], /* 카페 11-19 '20시즌 넘으면 고교 황폐화': 처음 스카우트가 은퇴해도 우리는 다시 뽑히지 않았다(AI는 매달 채움). 예전 저장은 설정이 없어 꺼진 채 */
  ['raid','스태프 빼가기 대응','별 4개 이상(★★★★, 5개 만점) 스카우트·분석원은 상대 제시액에 맞춰 붙잡고, 그 아래는 보내 줍니다. 상대 제시액이 지금 연봉의 1.5배를 넘으면 붙잡기 전에 단장 승인을 받습니다.'],
  ['schg','고교 야구부 후원','고른 권역에서 올해 후원하지 않은 학교를 매주 월요일 후원합니다. 학교마다 한 해 한 번, 곳당 1,000만 원으로 직접 할 때와 같습니다. 권역은 스카우트 > 지역 정보망에서 고릅니다.'],
  ['sisv','자매구단 교류 방문단','고른 나라에서 다시 보낼 수 있는 구단에 매주 월요일 방문단을 보냅니다. 구단마다 60일에 한 번, 곳당 2,000만 원으로 직접 할 때와 같습니다. 나라는 스카우트 > 해외 네트워크에서 고릅니다.'],
  ['stalk','직원 희망 보직 면담','면담할 수 있는 우리 코치·스카우트·데이터팀 직원과 매주 월요일 업무·희망 보직 면담을 합니다. 한 사람에 14일에 한 번이고, 관계가 오르는 폭도 직접 할 때와 같습니다.'],
  ['fall','가을 교육리그 자동 신청','신청 기간(9월 1일~10월 10일)에 아직 정하지 않았으면 육성팀이 참가를 신청합니다. 쓸 수 있는 돈 안에서 효과가 큰 일본 미야자키(3억)를, 모자라면 국내 울산(6천만)을 고르고, 25세 이하 참가 선수가 없거나 돈이 모자라면 신청하지 않습니다. AI 구단과 같은 기준이고 비용은 직접 할 때와 같습니다. 직접 정한 참가·불참은 바꾸지 않습니다.'],
  ['ovsb','해외 연수 일괄 신청','고른 연수가 신청 기간이면 월요일에 기본 선택(25세 이하·더 클 여지가 큰 순, 입대 예정·상무 지원·부상 제외)으로 남은 자리를 채웁니다. 프로그램마다 한 해 한 번이고 비용은 직접 할 때와 같습니다. 프로그램은 육성 > 해외연수에서 고릅니다.']];
/* 국사왕 제안 자동화: 따로 켜야만 돈다(모두 맡기기에 넣지 않는다). 비용·횟수 제한·효과는 손으로 할 때와 같은 함수를 쓴다 */
const AUTO_OPTIN=new Set(['aitrade','schg','sisv','stalk','ovsb','fall']);
const AUTO_SCOPE={schg:()=>[...new Set(Object.values(schList()).map(S=>S.area))],sisv:()=>Object.keys(OCN),ovsb:()=>OVSK};
function autoScope(k){ const v=G&&G.auto&&G.auto[k]; return Array.isArray(v)?v.filter(x=>AUTO_SCOPE[k]().includes(x)):[]; }
function autoScopeToggle(k,x){ if(!AUTO_SCOPE[k]||!AUTO_SCOPE[k]().includes(x))return ''; const L=autoScope(k), on=!L.includes(x); G.auto=G.auto||{}; G.auto[k]=on?L.concat([x]):L.filter(y=>y!==x); const nm=k==='schg'?`${x} 고교 후원`:k==='ovsb'?`${OVS[x].l} 일괄 신청`:`${OCN[x]} 교류 방문단`;
  if(!on)return `${nm} 자동 처리를 껐습니다.`; const r=autoRoutine([k],[x]); return `${nm}을(를) 매주 월요일 자동으로 합니다.${r?' 오늘 '+r+'.':' 오늘은 처리할 곳이 없습니다.'}`; }
/* 자동 신청 완료는 구단·프로그램·연도에 귀속합니다. 옛 전역 표시는 예약으로 구단을 입증할 수 있을 때만 옮깁니다. */
function trainingDelegationMigrate(){ if(!G||!G.ovsAutoY||typeof G.ovsAutoY!=='object')return;
  for(const [k,y] of Object.entries(G.ovsAutoY)){ if(!OVS[k]||!Number.isInteger(y)||y<=0||y>G.year)continue; const clubs=new Set(), add=(tid,ids)=>{if((G.teams||[]).some(t=>t.id===+tid)&&(ids||[]).some(id=>G.players&&G.players[id]&&G.players[id].team===+tid))clubs.add(+tid);};
    for(const x of G.ovs||[])if(x.prog===k){ const p=G.players&&G.players[x.pid],tid=x.tid??(p&&p.team); if(tid!=null&&p&&p.team===+tid&&(G.teams||[]).some(t=>t.id===+tid))clubs.add(+tid); }
    for(const map of [G.ovsAi&&G.ovsAi.y===y?G.ovsAi[k]:null,G.ovsHold&&G.ovsHold.y===y?G.ovsHold[k]:null])for(const [tid,ids] of Object.entries(map||{}))add(tid,ids);
    if(clubs.size===1){ const tid=[...clubs][0],B=G.ovsAutoClubY=G.ovsAutoClubY||{},C=B[tid]=B[tid]||{}; C[k]=Math.max(C[k]||0,y); }
    else (G.ovsAutoUnknownY=G.ovsAutoUnknownY||{})[k]=y; /* 구단을 알 수 없는 옛 표시는 다른 구단의 신청을 막지 않습니다. */
  } delete G.ovsAutoY; }
function ovsAutoDone(k,tid=G.user){ return !!(G.ovsAutoClubY&&G.ovsAutoClubY[tid]&&G.ovsAutoClubY[tid][k]===G.year); }
function ovsAutoMark(k){ const B=G.ovsAutoClubY=G.ovsAutoClubY||{},C=B[G.user]=B[G.user]||{}; C[k]=G.year; }
/* 매주 월요일(또는 켠 날 바로): 실제 성공한 업무 종류와 범위를 기록합니다. */
function autoRoutine(keys,only){ if(G.unemp)return ''; trainingDelegationMigrate(); const L=[], D=[], W=[];
  if(keys.includes('schg')&&autoOn('schg'))for(const a of only||autoScope('schg')){
    const n=schGiftTargets(a).length;
    if(!n)continue;
    const cost=SCH_GIFT_COST*n, short=schOpsWhy(G.user,cost);
    // An explicit switch-on shows the shortage. A weekly retry must not
    // send a success report or repeatedly mail the same refusal.
    if(short){
      if(only?.length===1&&keys.length===1)return `${a} 후원 보류 · ${short}`;
      continue;
    }
    schGiftMany(a);
    L.push(`${a} 고교 ${n}곳 후원 ${money(cost)}`); W.push({k:'schg',x:a});
  }
  if(keys.includes('sisv')&&autoOn('sisv'))for(const c of only||autoScope('sisv')){ const T=sisVisitTargets(c); if(!T.length)continue; sisVisitMany(c); L.push(`${OCN[c]} 구단 ${T.length}곳 방문단 ${money(SIS_VIS*T.length)}`); D.push(...T.map(x=>x.n)); W.push({k:'sisv',x:c}); }
  if(keys.includes('ovsb')&&autoOn('ovsb'))for(const k of only||autoScope('ovsb')){ if(ovsAutoDone(k))continue; const V=ovsBulkView(k); const ids=V.ok?V.rows.filter(r=>r.on).map(r=>r.id):[]; if(!ids.length)continue; const r=ovsBulk(k,ids); if(r.n){ ovsAutoMark(k); L.push(`${OVS[k].l} ${r.n}명 신청 ${money(r.cost)}`); D.push(...r.names); W.push({k:'ovsb',x:k}); } } /* 단장이 뺀 자리를 그 구단에서 같은 해 다시 채우지 않습니다. */
  if(keys.includes('stalk')&&autoOn('stalk')){ const T=[...Object.values(G.coach?.[G.user]||{}),...(G.coachX||[])].filter(Boolean).map(s=>({kind:'coach',id:s.id,s})).concat((G.scouts||[]).filter(Boolean).map(s=>({kind:'scout',id:s.id,s})),(G.analysts||[]).filter(Boolean).map(s=>({kind:'analyst',id:s.id,s}))).map(t=>({...t,topic:stalkTopicFor(t.s)})).filter(t=>t.id!=null&&!staffTalkCheck(t.kind,t.id,t.topic));
    for(const tp of ['listen','coord']){ const U=T.filter(t=>t.topic===tp).map(({kind,id})=>({kind,id})); if(!U.length)continue; const r=staffTalkBulk(U,tp); if(r.success.length){ L.push(`직원 ${r.success.length}명 ${tp==='coord'?'감독과 업무 조율':'희망 보직 면담'}`); D.push(...r.success.map(x=>x.name)); W.push({k:'stalk',x:tp}); } } }
  if(keys.includes('fall')&&autoOn('fall')){ const r=fallAutoApply(); if(r){ L.push(r); D.push(...fallBest(G.user,8).map(p=>p.name)); W.push({k:'fall'}); } }
  if(!L.length)return ''; const t=L.join(' · '); autoLogAdd('정기 업무(운영팀)',t,'',W);
  const mm=mail('운영팀',`자동 처리: ${L.length===1?L[0]:L.length+'건'}`,`맡기신 정기 업무를 처리했습니다.\n${L.join('\n')}${D.length?`\n\n대상: ${D.join(', ')}`:''}\n\n비용과 횟수 제한은 직접 할 때와 같습니다. 설정 › 업무 권한 또는 스태프 화면에서 끌 수 있습니다.`,{kind:'운영',acts:[{l:'권한 설정',a:'go',v:'cfg:auth'}]});
  if(mm&&mm.id)mm.deleg=[...new Set(W.map(w=>w.k))]; /* 맡긴 업무로 처리한 소식: 소식함에서 '직접 처리로 되돌리기'(카페 11-21). 난수 없음 */
  return t; }
/* 희망 보직 면담 자동 처리의 면담 방식(국사왕 11-18): listen 단장과 대화 · coord 감독과 업무 조율 · auto 자동 판단. 효과는 직접 면담과 같다(staffTalk) */
const STALK_T=[['listen','단장과 대화'],['coord','감독과 업무 조율'],['auto','자동 판단']];
function stalkMode(){ const v=G&&G.auto&&G.auto.stalkT; return STALK_T.some(o=>o[0]===v)?v:'listen'; }
/* 자동 판단: 감독이 있고 그 직원의 감독 관계가 단장 관계보다 낮으면 감독과 업무 조율, 아니면 단장과 대화. 감독이 없으면 조율할 수 없어 단장과 대화 */
function stalkTopicFor(s){ const m=stalkMode(); if(m!=='auto')return m; if(!G.mgr||!G.mgr[G.user])return 'listen'; return staffRel(s,G.user,'mgr')<staffRel(s,G.user,'gm')?'coord':'listen'; }
function autoOn(k){ if(!G)return false; if(k==='scout')return !!G.scoutAuto; if(AUTO_SCOPE[k])return autoScope(k).length>0; if(k==='ev')return !!(G.deleg&&Object.keys(EV_NAME).every(e=>evPolOf(e)||evDelegOn(e))); /* 비서 기준을 따로 정한 종류(멘토 제안)는 그 기준을 따른다 */ if(k==='inv'){ const v=G.auto&&G.auto.inv; return v!=null?!!v:autoOn('ev'); } /* 따로 정하지 않았으면 일상 결정을 따른다 */ return !!(G.auto?.[k]??(AUTO_EASY_NEW.has(k)?G.autoMode==='easy':Object.hasOwn(DELEGATE_MARKET_DEFAULTS,k)&&DELEGATE_MARKET_DEFAULTS[k])); }
/* owner 12-13: draft, manager vacancy and roster upkeep default to on in 쉬운 진행 (also older easy saves, derived, no migration) and off in 직접 진행 */
const AUTO_EASY_NEW=new Set(['draft','mvac','rost','flr']);
function autoSet(k,v){ G.auto=G.auto||{}; if(AUTO_SCOPE[k]){ G.auto[k]=v===true?AUTO_SCOPE[k]():Array.isArray(v)?v:[]; return; } const prev=G.auto[k]; G.auto[k]=k==='tro'&&v==='good'?'good':k==='inv'&&v==='yes'?'yes':!!v; if(k==='tro'&&G.auto.tro&&prev!==G.auto.tro)for(const o of [...(G.offers||[])])try{ autoTradeOffer(o); }catch(e){} /* 새 필터는 이미 받은 제안에도 적용한다. */
  if(k==='domfa'||k==='ownct')G.auto.mdlgFix=1; if((k==='domfa'||k==='ownct')&&!v)faDelegateClean();
  if(k==='ev'){ G.deleg=G.deleg||{}; for(const e in EV_NAME)G.deleg[e]=!!v; }
  if(k==='scout'){ G.scoutAuto=!!v; G._scErr=null; if(v)try{ scoutPlanApply(true); }catch(e){ G._scErr=String(e&&e.message||e); }
    G.tripAuto=!!v; if(v)try{ const w0=tripPendNow()?G.tripPend.w0:tripWk0(G.day); tripApply(G.user,tripPlanWeek(G.user,w0),w0); delete G.tripPend; }catch(e){ console.error(e); } } } /* 출장도 함께: 맡기면 걸린 출장 안을 (바뀐 배치로 다시 짜서) 바로 보내고, 가져오면 출장 안 메일로 직접 정한다(사용자 11-17). 해시만 써서 난수 소비 없음 */
/* Delegated rookie draft (owner 12-12: a fully delegated club must not stall on draft day). Our turns use the draft screen's own
   recommendation (userAutoPick, deterministic), AI turns are the usual aiDraftPick, so the draft draws exactly what a manual draft draws. */
function draftDelegate(){ const d=G.draft; if(!d||d.done||G.unemp||!autoOn('draft'))return false; advanceDraft(false); if(!d.done)return false;
  const L=d.picks.filter(pk=>pk.tid===G.user&&pk.pid>0&&G.players[pk.pid]).map(pk=>{ const p=G.players[pk.pid]; return `${pk.terr?'1차':pk.rd+'라운드'} ${p.name}(${posLabel(p)})`; });
  const t=L.length?`${L.length}명 지명`:'지명 없음'; autoLogAdd('신인 드래프트(스카우트팀장)',t,'',[{k:'draft'}]);
  const m=mail('스카우트팀장',`신인 드래프트: 맡기신 지명을 마쳤습니다(${t})`,`드래프트 화면의 추천 순서대로 우리 차례를 지명했습니다.\n${L.join('\n')||'조건에 맞는 후보가 없어 지명하지 않았습니다.'}\n\n권한 탭에서 드래프트를 다시 가져오면 다음 드래프트부터 직접 고릅니다.`); if(m&&m.id)m.deleg=['draft']; return true; }
/* Delegated manager vacancy (owner 12-12): same market and the same pick score as aiMgrHire/aiMgrPick, on a hashed stream. */
function mgrVacDelegate(){ if(WORLD_BUILD||G.unemp||G.mgr[G.user]||!autoOn('mvac'))return null; const tid=G.user, t=team(tid);
  return withRng(rngHash('dlgMgr',tid,G.year,G.day),()=>{ if(!(G.mmarket||[]).length)refreshMgrMarket(); let M=(G.mmarket||[]).filter(m=>!m.ob&&m.preT==null);
    while(M.length){ const n=aiMgrPick(t,M); const err=hireMgr(n.id,2); if(!err&&G.mgr[tid]){ const c=`${n.name} 감독 2년 계약`; autoLogAdd('감독 빈자리 보강(운영팀)',c,'',[{k:'mvac'}]);
        const m=mail('운영팀',`감독 빈자리 보강: ${n.name} 감독 선임`,`비어 있던 감독 자리에 ${n.name} 감독과 2년 계약했습니다. 다른 구단과 같은 기준(선수단과 맞는 역할, 지명도, 경기 운영 능력)으로 골랐습니다.\n\n권한 탭에서 감독 빈자리 보강을 가져오면 감독 시장에서 직접 고릅니다.`); if(m&&m.id)m.deleg=['mvac']; return n.id; }
      M=M.filter(x=>x!==n); }
    return null; }); }
/* Delegated roster trim (owner 12-12): AI clubs trim to ROSTER_MAX with trimRoster after military returns; the user club gets the same cut instead of a blocked Continue. */
function rostDelegate(){ if(WORLD_BUILD||G.unemp||!autoOn('rost'))return null; const tid=G.user; const inc=Math.max(0,rosterN(tid,G.day+1)-rosterN(tid)), max=ROSTER_MAX-inc; /* tomorrow's military returns count, as in blocker() */ if(rosterN(tid)<=max)return null;
  const out=withRng(rngHash('dlgRost',tid,G.day),()=>trimRoster(tid,max)); if(!out.length)return null; const c=out.map(p=>`${p.name}${p.ys?'(육성 전환)':''}`).join(', ');
  autoLogAdd('로스터 정원 정리(운영팀)',`${out.length}명 정리`,'',[{k:'rost'}]);
  const m=mail('운영팀',`로스터 정원 정리: ${out.length}명`,`선수단이 정원 ${ROSTER_MAX}명을 넘어 정원까지만 정리했습니다.\n${c}\n${ROST_WHY()}\n\n위임 설정에서 로스터 정원 정리를 가져오면 직접 방출할 선수를 고릅니다.`,{kind:'운영',acts:ROST_ACTS}); if(m&&m.id)m.deleg=['rost']; return out.length; }
/* 12-18: why these players, one line (mail), and the button to the delegation settings */
const ROST_WHY=()=>`고른 이유: 남길 가치(능력·나이·잠재력·계약)가 가장 낮은 선수부터 골랐고, 최근 영입·트레이드·정식 등록한 선수(그 시즌 끝까지, 최소 ${NEW_ARR_D}일)는 후순위지만, 다른 선수만으로 정원을 맞출 수 없으면 포함될 수 있습니다.`, ROST_ACTS=[{l:'위임 설정',a:'go',v:'cfg:auth'}];
/* The same blocked attempt sends one advisory per club/day and recommendation, even after it is read. Other mail deduplication is unchanged. */
function rostAsk(){ if(WORLD_BUILD||G.unemp||autoOn('rost'))return null; const tid=G.user, inc=Math.max(0,rosterN(tid,G.day+1)-rosterN(tid)), max=ROSTER_MAX-inc; if(rosterN(tid)<=max)return null;
  const L=trimPreview(tid,max), c=L.map(p=>`${p.name}(${posLabel(p)}, ${p.age}세)`).join(', ');
  const subj='정원 초과: 정리할 선수를 고르세요', body=`선수단이 ${rosterN(tid)}명${inc?`(내일 전역 ${inc}명 포함 ${rosterN(tid)+inc}명)`:''}으로 정원 ${ROSTER_MAX}명을 넘었습니다. ${rosterN(tid)+inc-ROSTER_MAX}명을 방출·트레이드·육성 전환해야 진행할 수 있습니다.${c?`\n운영팀 추천: ${c}\n${ROST_WHY()}`:''}\n\n위임 설정에서 로스터 정원 정리를 맡기면 운영팀이 이 기준으로 정리합니다.`;
  const prev=(G.mail||[]).find(m=>m.day===G.day&&m.from==='운영팀'&&m.subj===subj&&m.body===body&&(m.rostAskTid==null||m.rostAskTid===tid)); if(prev)return prev;
  const m=mail('운영팀',subj,body,{imp:true,kind:'운영',acts:[{l:'로스터 정리',a:'tab',v:'roster'},...ROST_ACTS]}); if(m?.id)m.rostAskTid=tid; return m; }
/* Delegated defaults run inside advanceSteps before each blocker check and after each day (owner 12-12). */
function dlgStep(){ if(G.unemp||WORLD_BUILD)return; if(!G.mgr[G.user]&&autoOn('mvac'))try{ mgrVacDelegate(); }catch(e){ console.error(e); }
  if(/^(로스터가|내일 .*전역해 로스터가)/.test(blocker()||''))try{ if(autoOn('rost'))rostDelegate(); else rostAsk(); }catch(e){ console.error(e); }
  if(autoOn('rost')&&/^육성선수가/.test(blocker()||''))try{ ysDelegate(); }catch(e){ console.error(e); }
  if(G.draft&&!G.draft.done&&autoOn('draft'))try{ draftDelegate(); }catch(e){ console.error(e); } }
/* Delegated weekly roster upkeep (owner 12-12): AI clubs keep ROSTER_MAX-3 and release deadwood every week (07_daily, 13_roster aiDeadwood);
   a fully delegated user club otherwise sits at the cap with no room for imports or waivers. Same calls, hashed stream. */
/* delegated floor fix: the user club follows aiFloorFix exactly (same days, same 5% margin, same -30억 cash cutoff); own RNG stream so the main R() count is unchanged */
function flrDelegate(){ if(WORLD_BUILD||G.unemp||!autoOn('flr'))return 0; const tid=G.user, p0=capPay(tid);
  withRng(rngHash('dlgFlr',tid,G.year,G.day),()=>aiFloorFix(tid,true)); const d=Math.round(capPay(tid)-p0); if(d<=0)return 0;
  autoLogAdd('연봉 하한 맞추기(운영팀)',`연봉 ${money(d)} 인상`,'',[{k:'flr'}]); note('운영팀',`운영팀이 다른 구단과 같은 기준으로 연봉 하한을 맞췄습니다: 주축 선수 연봉 ${money(d)} 인상`); return d; }
/* dev-roster cap (YS_MAX): same rule as AI clubs after military returns (20_military): release the lowest relKeep 육성선수 until within the cap; counted like blocker() */
function ysDelegate(){ if(WORLD_BUILD||G.unemp||!autoOn('rost'))return 0; const tid=G.user, L=()=>ysList(tid).filter(p=>!(p.joinY>G.year)), out=[];
  withRng(rngHash('dlgYs',tid,G.day),()=>{ while(L().length>YS_MAX){ const p=L().sort((a,b)=>relKeep(a)-relKeep(b)||a.id-b.id)[0]; if(!p)break; out.push(p.name); toFree(p,'육성 정원 초과',0,true); if(p.team===tid)break; } });
  if(!out.length)return 0; autoLogAdd('육성선수 정원 정리(운영팀)',`${out.length}명 정리`,'',[{k:'rost'}]); note('로스터',`운영팀이 다른 구단과 같은 기준으로 육성선수를 정원 ${YS_MAX}명에 맞췄습니다: ${out.join(', ')}`); return out.length; }
/* 12-18 (cafe 6/22: a signed free agent was cut twice by this weekly trim): the AI margin (ROSTER_MAX-3) and the AI deadwood release are AI club habits, not rules;
   the user club is trimmed only above the real limit (ROSTER_MAX), lowest relKeep first, new arrivals last (13_roster newArrival). */
function rostWeek(){ if(WORLD_BUILD||G.unemp||!autoOn('rost'))return 0; const tid=G.user, ids0=new Set(playersOf(tid).filter(p=>!p.ys).map(p=>p.id));
  withRng(rngHash('dlgRostW',tid,G.day),()=>{ if(rosterN(tid)>ROSTER_MAX)trimRoster(tid,ROSTER_MAX); }); ysDelegate();
  const gone=[...ids0].map(id=>G.players[id]).filter(p=>!p||p.team!==tid||p.ys); if(!gone.length)return 0; const c=gone.filter(Boolean).map(p=>`${p.name}${p.team===tid&&p.ys?'(육성 전환)':''}`).join(', ');
  autoLogAdd('로스터 정원 정리(운영팀)',`${gone.length}명 정리`,'',[{k:'rost'}]); const m=mail('운영팀',`로스터 정원 정리: ${gone.length}명`,`선수단이 정원 ${ROSTER_MAX}명을 넘어 정원까지만 정리했습니다.\n${c}\n${ROST_WHY()}\n\n위임 설정에서 로스터 정원 정리를 가져오면 직접 방출할 선수를 고릅니다.`,{kind:'운영',acts:ROST_ACTS}); if(m&&m.id)m.deleg=['rost']; return gone.length; }
function autoAll(v){ for(const [k] of AUTO_AREAS)if(!AUTO_OPTIN.has(k)||!v)autoSet(k,v); G.autoMode=v?'easy':'self'; }
// Defaults are implicit at new-game construction to keep the initial world byte-identical.
function marketDelegationMigrate(){
  G.auto=G.auto||{};
  /* one-time undo of the forced-on default (idempotent, RNG-free). A choice made after this fix sets G.auto.mdlgFix and is kept. */
  if(!G.auto.mdlgFix){ G.auto.mdlgFix=1; for(const k of ['domfa','ownct'])if(G.auto[k]===true){ G.auto[k]=false; try{ faDelegateClean(); }catch(e){} } }
  for(const [key,value] of Object.entries(DELEGATE_MARKET_DEFAULTS))G.auto[key]??=value;
}
function marketDelegated(key){ return !!G&&!WORLD_BUILD&&!G.unemp&&autoOn(key); }
// AI price, cap and roster routines use ME() to distinguish the manual front office.
function withDelegateAiOffice(run){
  const previous=delegateAiOffice;
  delegateAiOffice=true;
  try{ return run(); }finally{ delegateAiOffice=previous; }
}
function delegatedForeign(){ return !WORLD_BUILD&&!G.unemp&&autoOn('fhire'); }
/* the GM is negotiating by hand (an offer in the last 3 days or a live deadline): delegated foreign actions wait */
function delegatedForeignManual(){ return (G.fmarket||[]).some(id=>{
    const q=G.players[id], n=q?.fneg;
    return q?.team==null&&n?.last!=null&&Math.max(n.dl??0,n.last+3)>=G.day;
  }); }
/* review 12-13: an active delegated club (no manual hold) is a club like the AI ones in every foreign contest */
function delegatedForeignActive(){ return delegatedForeign()&&foreignOpen()&&!delegatedForeignManual(); }
function delegatedForeignRun(action,run){
  if(!delegatedForeign()||!foreignOpen())return;
  const manual=delegatedForeignManual();
  if(!manual)return withRng(rngHash('delegated-foreign',action,G.year,G.day,G.user),()=>run(G.user));
}
function autoLogAdd(t,c,r,work){ (G.autoLog=G.autoLog||[]).unshift({d:G.day,t,c,r:r||'',k:'auto',tid:G.user,...(work&&work.length?{work}: {})}); if(G.autoLog.length>20)G.autoLog.length=20; }

/* 국내 연봉: 12월 5일 1차 제시(중간값), 12월 19일 남은 선수에게 다시 제시, 1월 5일 확정 */
function autoSalRound(first){ const C=G.contract; if(!C||C.done)return; salTalkInit(); let ok=0, left=0; if(first)C.salR1=G.day; else C.salR2=G.day; /* 차수별 처리일: 예약 처리와 수동 넘기기가 겹쳐 두 번 부르지 않게(검수 11-07) */
  for(const id of Object.keys(C.neg||{})){ const n=C.neg[id]; if(n.st!=='open')continue; const base=first?round5(n.off+(n.ask-n.off)*.5):(n.ask<=n.off*1.15?n.ask:round5(n.off+(n.ask-n.off)*.6)); const amt=Math.min(n.ask,Math.max(base,n.cur??0)); /* 단장이 이미 제시한 금액 아래로 다시 부르지 않는다(검수 11-07) */ salOffer(+id,amt,true); if(C.neg[id].st==='ok')ok++; else left++; }
  autoLogAdd(first?'연봉 협상 1차(운영팀)':'연봉 협상 2차(운영팀)',`${ok}명 합의${left?`, ${left}명 남음`:''}`); note('연봉',`운영팀이 연봉 협상 ${first?'1차':'2차'} 제시를 했습니다. ${ok}명 합의${left?`, ${left}명은 더 원합니다`:''}. ${first?(G.day>=dnum(C.y,12,19)?'다음 날 한 번 더 제시한 뒤 확정합니다.':'12월 19일 한 번 더 제시하고 1월 5일에 확정합니다.'):G.day>=dnum(C.y+1,1,5)?'곧 확정합니다.':'1월 5일에 확정합니다.'}`); }
/* 외국인 재계약: 12월 3일 */
function autoFre(){ const C=G.contract; if(!C||C.done)return; C.freTry=G.day; let fail=0; const L=[];
  for(const id of C.foreignEnd){ const p=G.players[id]; if(!p||C.foreignDrop.includes(id))continue; const h=seasonTotal(p,C.y,'1군'); const war=h?warOf(h,p):0;
    if(C.fre&&C.fre[id]&&C.fre[id].ok){ L.push(`${p.name}: 이미 재계약 합의${p.newSal?` ${usdT(p.newSal)}`:''}`); continue; }
    if(war>=1.5||ovr(p)>=55){ const f=foReComfort(p); const cap=p.foreign==='아시아'?asiaReCap(p):Infinity; const g0=Math.ceil(foReFloor(p)*1.04/f/USD)*USD; const g=g0>cap?Math.max(Math.ceil(foReFloor(p)/f/USD)*USD,Math.floor(cap/USD)*USD):g0; /* 가산·올림이 아시아쿼터 상한을 넘으면 상한 안으로(검수 11-07) */ const r=foReOffer(id,Math.min(g,cap),0); if(!r.ok){ fail++; C.freFail=C.freFail||{}; C.freFail[id]=(C.freFail[id]||0)+1; if(C.freFail[id]>=3){ if(!C.foreignDrop.includes(id))C.foreignDrop.push(id); L.push(`${p.name}: 세 번 제시했지만 합의하지 못해 결별(보류권 유지)`); continue; } } L.push(`${p.name}: ${r.ok?`재계약 ${usdT(Math.min(g,cap))}`:`합의 실패(${String(r.msg||'').replace(/[.。]\s*$/,'').slice(0,40)}) · 다음 날 다시 제시`}`); }
    else { C.foreignDrop.push(id); L.push(`${p.name}: 결별(보류권 유지)`); } }
  /* 총액 한도: 아직 합의 안 한 선수부터, 그래도 넘으면 합의한 선수도 결별하되 합의 상태를 풀고 따로 알린다(검수 11-06) */
  const agreed=id=>!!(C.fre&&C.fre[id]&&C.fre[id].ok); let g=0; while(fReCapInfo().over>0&&g++<4){ const k=C.foreignEnd.map(id=>G.players[id]).filter(p=>p&&p.foreign==='용병'&&!C.foreignDrop.includes(p.id)).sort((a,b)=>agreed(a.id)-agreed(b.id)||ovr(a)-ovr(b))[0]; if(!k)break; C.foreignDrop.push(k.id);
    if(agreed(k.id)){ C.fre[k.id].ok=false; C.fre[k.id].cut=G.day; L.push(`${k.name}: 이미 합의했지만 총액 한도로 결별(합의 취소)`); } else L.push(`${k.name}: 총액 한도로 결별`); }
  if(!fail)C.freAuto=G.day; /* 실패한 선수가 있으면 다음 날 다시 시도(검수 11-07) */
  if(L.length){ autoLogAdd('외국인 재계약(운영팀)',L.join(' · ')); note('연봉',`운영팀이 ${autoFreStatus()}\n${L.join('\n')}`); } }
/* 남은 외국인 재계약 결정(결별도 합의도 안 한 선수). 외국인 위임을 껐더라도 이게 없으면 국내 연봉 확정을 미루지 않는다(리뷰 2026-11-01) */
function fRePending(){ const C=G.contract; if(!C||C.done)return []; return C.foreignEnd.filter(id=>{ const p=G.players[id]; return p&&p.team===G.user&&!C.foreignDrop.includes(id)&&!(C.fre&&C.fre[id]&&C.fre[id].ok); }); }
function autoFreStatus(){
  const pending=fRePending().length;
  return pending?`외국인 재계약을 진행 중입니다. 남은 ${pending}명은 다음 날 다시 검토합니다`:'외국인 재계약을 처리했습니다';
}
function autoConfirm(){ const C=G.contract; if(!C||C.done)return; if(!autoOn('sal'))return; if(C.salR1&&!C.salR2&&C.salR1!==G.day){ try{ autoSalRound(false); }catch(e){} } /* 확정 전에 2차 제시를 빠뜨리지 않는다 */
  if((!C.salR1||!C.salR2)&&Object.values(C.neg||{}).some(n=>n.st==='open')){ C.autoWait={d:G.day,why:'연봉 협상 2차 제시를 한 뒤(다음 날) 확정합니다'}; return; } /* 오늘 1차를 했으면 2차를 건너뛰고 확정하지 않는다(검수 11-07) */
  if(autoOn('fre')&&fRePending().length&&C.freTry!==G.day)try{ autoFre(); }catch(e){} /* 외국인 위임: 실패한 선수는 다시 시도한 뒤에만 확정 */
  const pend=fRePending(); if(pend.length&&autoOn('fre')){ C.autoWait={d:G.day,f:1,why:`외국인 ${pend.length}명(${pend.map(id=>G.players[id].name).join(', ')}) 재계약 협상 중 — 합의하거나 결별이 정해지면 확정합니다`}; return; } /* 협상이 끝나기 전에 기본 산정 연봉으로 확정하지 않는다(검수 11-07) */
  if(pend.length&&!autoOn('fre')){ C.autoWait={d:G.day,f:1,why:`외국인 ${pend.length}명(${pend.map(id=>G.players[id].name).join(', ')}) 재계약 미결정으로 확정 대기 — 재계약 합의 또는 결별을 정하면 다음 날 확정합니다`}; return; }
  const r=confirmContracts(); if(r){ C.autoWait={d:G.day,why:String(r)}; return; } delete C.autoWait; C.autoDone={d:G.day,n:C.ended.filter(id=>{ const p=G.players[id]; return p&&p.team===G.user&&!p.hold; }).length,h:C.ended.filter(id=>G.players[id]&&G.players[id].hold).length,f:C.foreignEnd.filter(id=>!C.foreignDrop.includes(id)).length}; /* 결별한 선수는 빼고 센다(검수 11-07) */ autoLogAdd('연봉 계약 확정(운영팀)','국내·외국인 계약을 확정했습니다.'); }
/* 위임 업무 처리 상태(처리 예정·완료·대기와 이유). 지금은 연봉 계약 */
function delegStatus(k){ if(k==='mgr'&&autoOn('mgr')){ const L=(G.autoLog||[]).find(x=>x.why==='deleg'&&(x.k==='mreq'||x.k==='mpick')); return L?`최근 처리 ${dmd(L.d)}: ${String(L.r||L.c).split(' 직접 답하면')[0].replace(/^비서: /,'')}`:''; } if(AUTO_OPTIN.has(k)&&autoOn(k)){ if(G.unemp)return '일시 중지: 구단을 맡고 있을 때 처리합니다'; if(k==='fall')return fallAutoStatus();
    const L=(G.autoLog||[]).find(x=>x.tid===G.user&&Array.isArray(x.work)&&x.work.some(w=>w.k===k&&(!AUTO_SCOPE[k]||autoScope(k).includes(w.x))));
    const scope=AUTO_SCOPE[k]?autoScope(k).map(x=>k==='sisv'?OCN[x]:k==='ovsb'?OVS[x].l:x).join(', '):'면담할 수 있는 모든 직원';
    if(k==='stalk'&&stalkMode()==='coord'&&!G.mgr?.[G.user])return '대기: 감독을 선임하면 지정한 감독 업무 조율을 진행합니다';
    if(k==='ovsb'){ const states=autoScope(k).map(x=>`${OVS[x].l}: ${ovsAutoDone(x)?'올해 자동 신청 완료':ovsOpen(x)?'다음 월요일에 남은 자리를 확인합니다':'신청 기간이 아닙니다'}`); return `처리 범위: ${scope} · ${states.join(' · ')}${L?` · 최근 처리 ${dmd(L.d)}`:''}`; }
    return `처리 범위: ${scope}`+(L?` · 최근 처리 ${dmd(L.d)}`:' · 다음 월요일에 처리할 대상을 확인합니다'); }
 if(k!=='sal'||!autoOn('sal'))return ''; const C=G.contract; if(!C)return '';
  if(C.done)return C.autoDone?`처리 완료: ${dmd(C.autoDone.d)} 국내 ${C.autoDone.n}명·외국인 ${C.autoDone.f}명 계약 확정${C.autoDone.h?` · 미계약 ${C.autoDone.h}명`:''}`:'처리 완료: 올해 연봉 계약 확정';
  if(C.autoWait){ if(C.autoWait.f){ const pend=fRePending(); if(!pend.length||autoOn('fre'))return `처리 예정: 외국인 결정이 끝나 ${G.day<dnum(C.y+1,1,5)?'1월 5일':'다음 날'} 운영팀이 확정`; return `대기: 외국인 ${pend.length}명(${pend.map(id=>G.players[id]?G.players[id].name:'?').join(', ')}) 재계약 미결정 — 재계약 합의 또는 결별을 정하면 다음 날 확정합니다`; } return `대기: ${C.autoWait.why}`; } /* 지난 사유가 아니라 지금 남은 사유 */ return `처리 예정: ${G.day<dnum(C.y+1,1,5)?'1월 5일':'다음 날'} 운영팀이 확정`; } /* 12월에는 KD(1,5)가 지난 1월이라 '다음 날'로 나왔다(검수 11-06) */
function autoDaily(day){ if(!G.auto||G.unemp)return; if(staffOff()){}else if(autoOn('cvac'))try{ coachVacUser('코치진 공백 보강(위임)'); }catch(e){} else if(cvac2On())try{ coachVacUser2(); }catch(e){} /* owner 12-08: 2군 posts only, by the futures manager (89c) */ if(autoOn('svac'))try{ scVacUser(); }catch(e){} /* 빈자리가 생기면 다음 날까지(AI는 생기는 날 바로) */ if(dobj(day).w===1&&G.autoWk!==day){ G.autoWk=day; try{ autoRoutine(['schg','sisv','stalk','ovsb','fall']); }catch(e){} }
  if(autoOn('fre')&&G.contract&&!G.contract.done&&!G.contract.freAuto&&G.contract.freTry!==day&&(day>=KD(12,3)||dobj(day).m<=2))try{ autoFre(); }catch(e){} /* 12월 3일이 지난 뒤 맡겨도 다음 날 처리한다(검수 11-06) */
  { const C=G.contract; if(autoOn('sal')&&C&&!C.done){ const y=C.y; /* 1차 12월 5일, 2차 12월 19일. 늦게 맡겨 1차가 늦었으면 1차 7일 뒤(확정 하루 전까지)에 2차(검수 11-07) */
    if(!C.salR1&&day>=dnum(y,12,5))try{ autoSalRound(true); }catch(e){}
    else if(C.salR1&&!C.salR2&&C.salR1!==day&&(day>=dnum(y,12,19)&&day-C.salR1>=7||day>=dnum(y+1,1,4)))try{ autoSalRound(false); }catch(e){} } }
  if(dobj(day).m<=2&&day>=KD(1,5))try{ autoConfirm(); }catch(e){} } /* 확정일이 지난 뒤 위임하거나 대기 사유가 풀려도 다음 날부터 다시 확인 */
/* 받은 트레이드 제안: 맡겼으면 부단장이 바로 거절한다 */
/* 우리 평가(부단장 의견과 같은 기준)로 받는 쪽 가치 - 주는 쪽 가치 */
/* 현금은 트레이드 값 계산과 같은 식(cashVal·cashCost, 16_trade): 받는 현금(cash<0)은 체감 가치, 주는 현금은 그만큼 손해(점검 11-17: 예전 /250로 따로 셈) */
const troCash=(U,c)=>c<0?cashVal(U,-c):-cashCost(U,-c);
function troDiff(off){ const U=team(G.user); const P=id=>G.players[id]; const pk=pkNorm(off.pk); return stackIn(off.give.map(P).filter(Boolean).map(p=>tval(U,p,'in')))-sum(off.get.map(P).filter(Boolean).map(p=>tval(U,p,'out')))+troCash(U,off.cash||0)+sum(pk.get.map(k=>pkVal(U,k)))-sum(pk.give.map(k=>pkVal(U,k))); }
/* 받은 트레이드 제안 세부 필터(구단주 요청 '트레이드 제안 받기 필터 세분화'): '유망한 제안만 보고'일 때 부단장이 올릴 제안을 더 좁힌다.
   bal 우리 평가 손익 하한(기본 손해 1 이내) · pos 약한 자리(리그 6위 아래)를 메우는 선수가 있어야 · core 핵심(국내 종합 상위 6명) 내주지 않기 · pros 유망주(24세 이하, 잠재력이 지금보다 8 이상) 내주지 않기
   sal 늘어나는 연봉 상한(백만 원 단위, null 제한 없음) · dir 기조(win 당장 전력이 줄지 않게, reb 더 나이 든 선수를 받지 않게).
   우리 구단에 오는 AI 제안에만 쓴다. AI끼리 트레이드와 AI가 제안을 만드는 판단에는 쓰지 않는다 */
const TRO_F0={bal:-1,pos:false,core:false,pros:false,sal:null,dir:''};
const TRO_FOPT={bal:[-3,-1,0,2],pos:[false,true],core:[false,true],pros:[false,true],sal:[null,0,300,1000],dir:['','win','reb']};
function troF(){ const f=(G.auto&&G.auto.troF)||{}; const o={...TRO_F0}; for(const k in TRO_F0)if(k in f&&TRO_FOPT[k].includes(f[k]))o[k]=f[k]; return o; }
function troFSet(k,v){ if(!TRO_FOPT[k]||!TRO_FOPT[k].includes(v))return ''; G.auto=G.auto||{}; G.auto.troF={...troF(),[k]:v}; if(G.auto.tro==='good')for(const o of [...(G.offers||[])])try{ autoTradeOffer(o); }catch(e){} /* 바꾼 필터는 이미 받은 제안에도 적용한다(모드 바꾸기와 같게) */ return troFText(); }
function troFText(f){ f=f||troF(); const L=[f.bal<0?`손해 ${-f.bal} 이내`:f.bal===0?'공정 이상':`이득 ${f.bal} 이상`]; if(f.pos)L.push('필요한 자리만'); if(f.core&&f.pros)L.push('핵심·유망주 제외'); else if(f.core)L.push('핵심 제외'); else if(f.pros)L.push('유망주 제외');
  if(f.sal!=null)L.push(f.sal===0?'연봉 늘지 않게':`연봉 증가 ${money(f.sal)}까지`); if(f.dir)L.push(f.dir==='win'?'윈나우':'리빌딩'); return L.join(' · '); }
function troProspect(p){ return !!p&&!p.foreign&&p.age<=24&&(p.pot||0)-ovr(p)>=8; }
/* 필터에 걸리는 까닭(통과하면 ''). 우리 선수는 실제 값, 상대 선수는 제안 화면과 같은 공개 능력(ovr)으로 본다 */
function troCheck(off,f){ f=f||troF(); const P=id=>G.players[id]; const IN=(off.give||[]).map(P).filter(Boolean), OUT=(off.get||[]).map(P).filter(Boolean);
  let df=-99; try{ df=troDiff(off); }catch(e){} if(df<f.bal)return `우리 평가 ${df>=0?'+':''}${df.toFixed(1)}(기준 ${f.bal>0?'+':''}${f.bal} 이상)`;
  if(f.core){ const C=tvCore6(G.user); const x=OUT.find(p=>C.has(p.id)); if(x)return `핵심 선수 ${x.name} 포함`; }
  if(f.pros){ const x=OUT.find(troProspect); if(x)return `유망주 ${x.name} 포함`; }
  if(f.sal!=null){ const add=tradeSalChg(off.get||[],off.give||[]).d; if(add>f.sal)return `연봉 ${money(add)} 증가`; }
  if(f.pos){ let rk={}; try{ rk=slotRanks(G.user); }catch(e){} if(!IN.some(p=>{ const r=rk[pSlot(p)]; return r&&r.rank>=6; }))return '약한 자리를 메우는 선수가 없음'; }
  if(f.dir==='win'){ const b=L=>L.length?Math.max(0,...L.filter(p=>healthy(p)&&!(p.joinY>G.year)&&!milServing(p)).map(ovr)):0; if(b(IN)<b(OUT)-1)return '당장 전력이 줄어듦'; }
  if(f.dir==='reb'){ const a=L=>L.length?sum(L.map(p=>p.age))/L.length:0; if(IN.length&&OUT.length&&a(IN)>a(OUT))return '더 나이 든 선수를 받음'; if(IN.some(p=>p.age>=31)&&!OUT.some(p=>p.age>=31))return '31세 이상 선수를 받음'; }
  return ''; }
function autoTradeOffer(off){ if(!autoOn('tro'))return false; let why='';
  if(G.auto.tro==='good'){ const f=troF(); why=troCheck(off,f); if(!why){ let df=0; try{ df=troDiff(off); }catch(e){} off.asst=`부단장 1차 검토: 우리 평가로 ${df>=0?'공정 이상':`공정에 가까운(손해 ${Math.max(1,-f.bal)} 이내)`} 제안이라 직접 보시도록 올립니다.${troFText(f)!==troFText(TRO_F0)?` (필터: ${troFText(f)})`:''}`; autoLogAdd(`${tshort(off.from)} 트레이드 제안`,'부단장이 올림','유망한 제안'); return false; } } G.offers=(G.offers||[]).filter(x=>x.id!==off.id); try{ offerMailDone(off.id); }catch(e){} /* 부단장이 거절한 제안의 메일은 미결로 남기지 않는다(PR #4 검수) */ const d=`${off.give.map(id=>G.players[id]?G.players[id].name:'?').join(', ')}을(를) 주고 ${off.get.map(id=>G.players[id]?G.players[id].name:'?').join(', ')}을(를) 원한 제안`; autoLogAdd(`${tshort(off.from)} 트레이드 제안`,'부단장 거절',why?`${d} · ${why}`:d); if(!off.blk)mail('부단장',`${tshort(off.from)} 트레이드 제안: 부단장이 거절`,`${tname(off.from)}이(가) ${d}을 보냈고, 맡기신 대로 부단장이 정중히 거절했습니다.${why?` 걸린 기준: ${why}.`:''} 직접 검토하려면 설정 · 권한에서 '받은 트레이드 제안'을 가져오세요.`,{kind:'트레이드'}); /* 매물 제안은 매일 올 수 있어 메일 없이 위임 기록만 */ return true; }
/* 스태프 빼가기: 맡겼으면 바로 정한다 */
function autoRaid(){ if(!autoOn('raid'))return; for(const r of [...(G.stRaid||[])]){ const s=(r.k==='sc'?G.scouts:anaList()).find(x=>x.id===r.id); if(!s)continue;
    if(s.skill>=4&&r.sal>s.sal*1.5){ if(!r.ask){ r.ask=true; autoLogAdd(`${s.name} 영입 제안 대응`,'단장 승인 요청',`상대 제시 연 ${money(r.sal)}(지금 ${money(s.sal)}의 ${Math.round(r.sal/s.sal*100)}%)`); mail('운영팀',`${s.name} 붙잡기: 단장 승인이 필요합니다`,`${tshort(r.tid)}이(가) 연 ${money(r.sal)}을(를) 제시했습니다. 지금 연봉 ${money(s.sal)}의 1.5배를 넘어 운영팀이 바로 맞추지 않았습니다. ${dmd(r.exp)}까지 정해 주세요.`,{kind:'스태프',imp:true,acts:[{l:`맞춰서 붙잡기(연 ${money(r.sal)})`,a:'stKeep',v:s.id+':1'},{l:'조금 올려 설득(+10%)',a:'stKeep',v:s.id+':0'},{l:'보내 주기',a:'stLet',v:s.id}]}); } /* 승인 요청에도 바로 답할 버튼과 기한(검수 11-09za) */ continue; } /* 비용 한도를 넘는 인상은 단장 승인 */
    const m=(s.skill>=4?stKeep(r.id,true):stLeave(r)); const still=(r.k==='sc'?G.scouts:anaList()).some(x=>x.id===r.id), open=(G.stRaid||[]).includes(r); const res=s.skill>=4?(still&&!open?'붙잡음':'붙잡기 실패'):(!still?'보내 줌':'보내기 실패'); /* 실제 결과로 기록(검수 11-07) */ autoLogAdd(`${s.name} 영입 제안 대응`,res,m); mail('운영팀',`${tshort(r.tid)}의 ${s.name} 영입 제안: 운영팀이 ${res}`,`${m}\n맡기신 대로 운영팀이 처리했습니다. 별 4개 이상은 붙잡고, 그 아래는 보냅니다. 지금 연봉의 1.5배를 넘으면 단장 승인을 받습니다.`,{kind:'스태프'}); } }

/* ===== 비서에게 넘기기: 알림마다 '비서에게 넘기기' 버튼. 누르면 그 업무를 앞으로 비서·팀장이 맡고, 지금 걸린 일도 바로 처리한다.
   설정 · 권한 탭에서 언제든 다시 가져올 수 있다 ===== */
const AUTO_WHO={draft:'스카우트팀장',mvac:'운영팀',rost:'운영팀',flr:'운영팀',domfa:'운영팀',ownct:'운영팀',aitrade:'운영팀',cvac:'운영팀',fvac:'운영팀',svac:'운영팀',sal:'운영팀',fre:'운영팀',fhire:'운영팀',ev:'비서',ptalk:'코칭스태프',mgr:'비서',inv:'비서',scout:'스카우트팀장',tro:'부단장',raid:'운영팀',schg:'운영팀',sisv:'운영팀',stalk:'운영팀'};
function autoNow(k){ const C=G.contract; const out=[];
  if(k==='sal'&&C&&!C.done&&!C.salR1&&G.day>=dnum(C.y,12,5)){ autoSalRound(true); out.push('연봉 협상 1차 제시를 마쳤습니다'); } /* 1차는 한 번만(예약 처리와 겹치지 않게). 12월 5일 전에 맡기면 그날 제시 */ /* 맡기기를 반복해도 강제 제시는 주 1회 */
  if(k==='fre'&&C&&!C.done){ const d0=C.foreignDrop.length; if(C.freTry!==G.day)autoFre(); /* 하루 한 번만 제시(가져왔다 다시 넘겨도 같은 날 재시도를 다 쓰지 않게, 검수 11-07) */ const cut=C.foreignDrop.slice(d0).map(id=>G.players[id]).filter(Boolean); out.push(`${C.foreignEnd.length?autoFreStatus():'지금은 외국인 재계약 대상이 없습니다'}${cut.length?` (결별: ${cut.map(p=>p.name).join(', ')})`:''}`); }
  if(k==='tro'){ for(const o of [...(G.offers||[])])autoTradeOffer(o); out.push('받은 트레이드 제안을 정리했습니다'); }
  if(k==='raid'){ autoRaid(); out.push('스태프 영입 제안에 대응했습니다'); }
  if(k==='cvac'){ const L=coachVacUser('코치진 공백 보강(위임)'); out.push(L.length?`빈 코치 자리 ${L.length}곳을 채웠습니다(${L.map(c=>`${CROLE[c.role].l} ${c.name}`).join(', ')})`:'지금은 빈 코치 자리가 없습니다'); }
  if(k==='svac'){ const L=scVacUser(); out.push(L.length?`스카우트 ${L.length}명을 데려왔습니다(${L.map(c=>`${c.name} · ${SROLE[c.role||'am']} ${c.role==='intl'?IREG[c.region].l:c.region}`).join(', ')})`:scVacNeed()?'지금 시장에 연봉 여력 안의 스카우트 후보가 없어 다음 날부터 다시 찾습니다':scVacGap().length?`아마추어 담당이 없는 지역(${scVacGap().join(', ')})이 있지만 스카우트 정원이 가득 차 뽑지 않았습니다`:'지금은 스카우트 빈자리가 없습니다'); }
  if(AUTO_OPTIN.has(k)){ const r=autoRoutine([k]); out.push(r?'오늘 '+r:'오늘은 처리할 대상이 없습니다'); }
  if(k==='scout'){ out.push(G._scErr?`스카우트 배치는 맡았지만 지금 배치 조정에 실패했습니다(${G._scErr.slice(0,40)}). 다음 달 다시 시도합니다`:'스카우트 배치와 출장을 맡았습니다. 이번 주 출장은 팀장 안대로 보냈고, 다음 주부터 출장 안 메일 없이 팀장이 정합니다'); } /* 실제 결과대로 안내(검수 11-07) */
  if(k==='ev'||k==='mgr'||k==='inv'){ let nd=0,nv=0; for(const e of [...(G.evs||[])]){ if(e.done)continue; if((k==='ev'&&!EV_KEY.has(e.k)&&!evOwn(e)&&EV_NAME[e.k]&&evDelegOn(e.k))||(k==='mgr'&&(e.k==='mreq'||e.k==='mpick'))||(e.k==='gmInv'&&autoOn('inv'))){ e.deleg=true; evPick(e.id,e.k==='gmInv'&&G.auto&&G.auto.inv==='yes'?0:evAutoIdx(e),true); if(e.void)nv++; else if(e.done)nd++; } } out.push(nd?`걸려 있던 결정 ${nd}건도 처리했습니다`:''); /* 12-15: no '0건' noise in the confirmation */ if(nv)out.push(`${nv}건은 대상이 떠나 효력을 잃어 처리하지 않았습니다`); }
  if(C&&!C.done&&autoOn('sal')&&G.day>=KD(1,5)&&dobj(G.day).m<=2)autoConfirm();
  return out.filter(Boolean).join('. '); }
function handOff(k){ autoSet(k,true); const r=autoNow(k); const a=AUTO_AREAS.find(x=>x[0]===k); return `이제 ${a?a[1]:'이 업무'}은(는) ${AUTO_WHO[k]||'비서'}이(가) 처리합니다.${r?' '+r+'.':''} 설정 › 업무 권한 또는 스태프 화면에서 되돌릴 수 있습니다.`; }
function evOverrideText(){return Object.keys(EV_POL).filter(k=>evPolOf(k)&&evPolOf(k)!=='self').map(k=>`${EV_NAME[k]} ${EV_POL[k].find(x=>x[0]===evPolOf(k))[1]}`).join(' · ');}
function takeBack(k){ autoSet(k,false); const a=AUTO_AREAS.find(x=>x[0]===k),ex=k==='ev'?evOverrideText():''; return `이제 ${a?a[1]:'이 업무'}은(는) 단장이 직접 합니다.${ex?` 개별 기준은 유지됩니다: ${ex}. 결정별 비서 기준에서 직접 결정으로 바꿀 수 있습니다.`:''}`; }
/* 소식함에서 바로 위임(사용자 11-17: '수신함에서 즉석해서 위임하기 버튼', 어려운 사람은 비서를 통해 쉽게).
   소식 하나가 속한 업무 권한을 찾는다: m.auto(연봉·외국인 재계약·트레이드 제안·스태프 빼가기·스카우트 배치) + 결정 종류(감독 요청 → mgr, 일상 결정 → 그 종류만 G.deleg[k]).
   단장 계약·협회 표결(EV_GM)·드래프트·FA·외국인 영입은 넣지 않는다. 핵심 결정(EV_KEY)은 이번 건만 넘길 수 있다 */
const autoFirst=k=>{ const a=AUTO_AREAS.find(x=>x[0]===k); return a?a[2].replace('{55}',typeof dv==='function'?dv(55):'55').replace(/([.다])\s[\s\S]*$/,'$1'):''; };
function mailDelegOpts(m){ if(!m||G.unemp)return []; if(m.kind==='결정'&&(G.evs||[]).some(e=>e.mid===m.id&&!e.done&&evOwn(e)))return []; const L=[]; const acts=m.acts||[];
  for(const k of (m.auto||[])){ if(!AUTO_AREAS.some(x=>x[0]===k)||autoOn(k)||acts.some(a=>a.a==='handOff'&&a.v===k))continue; if(k==='tro'&&m.oid&&!(G.offers||[]).some(o=>o.id===m.oid))continue; const a=AUTO_AREAS.find(x=>x[0]===k); L.push({a:'handOff',v:k,l:`위임하기 · ${a[1]}`,d:(f=>f.startsWith(AUTO_WHO[k]||'비서')?`위임하면 ${f}`:`${AUTO_WHO[k]||'비서'}: ${f}`)(autoFirst(k))}); }
  if(m.kind==='결정'){ const e=(G.evs||[]).find(x=>x.mid===m.id&&!x.done); if(e&&!EV_GM.has(e.k)&&!evOwn(e)&&e.opts&&e.opts[e.def]){ const df=`"${e.opts[evAutoIdx(e)].l}"`;
      /* 권한 줄에 있는 결정(감독 요청·일상 결정 종류)은 '위임하기' 하나, 권한 줄이 없는 핵심 결정은 '비서에게 맡기기'(이번 건만)(사용자 11-17) */
      if(e.k==='mreq'||e.k==='mpick'){ if(!autoOn('mgr'))L.push({a:'handOff',v:'mgr',l:'위임하기 · 감독 요청',d:`비서: 이번 건은 ${df}(으)로 답하고, 앞으로 감독 요청도 기본안으로 답합니다`}); }
      else if(e.k==='gmInv'){ if(!autoOn('inv'))L.push({a:'handOff',v:'inv',l:'위임하기 · 식사·모임 초대',d:`비서: 이번 건은 ${df}(으)로 답하고, 앞으로 다른 단장의 식사·통화 초대도 기본안으로 답해 진행을 멈추지 않습니다(권한에서 응하기로 바꿀 수 있음)`}); }
      else if(EV_NAME[e.k]&&!EV_KEY.has(e.k)&&!evOwn(e)){ if(!evDelegOn(e.k))L.push({a:'evDeleg',v:e.id,l:`위임하기 · ${EV_NAME[e.k]}`,d:`비서: 이번 건은 ${df}(으)로 정하고, 앞으로 ${EV_NAME[e.k]}도 기본안으로 처리합니다`}); }
      if(!L.length)L.push({a:'evHand',v:e.id,l:'비서에게 맡기기',d:`비서: 이번 건만 추천안 ${df}(으)로 정합니다. 같은 종류는 앞으로도 직접 정합니다`}); } }
  return L; }
/* 결정 종류 하나를 앞으로 맡기고 이번 건도 기본안으로(권한 화면 '종류별로 넘긴 일상 결정'과 같은 G.deleg) */
function evDeleg(id){ const e=(G.evs||[]).find(x=>x.id===id); if(!e||e.done)return '이미 정한 일입니다.'; if(EV_GM.has(e.k)||EV_KEY.has(e.k)||evOwn(e)||!EV_NAME[e.k])return handOffEv(id); G.deleg=G.deleg||{}; G.deleg[e.k]=true; if(evPolOf(e.k)==='self')delete G.evPol[e.k]; const r=handOffEv(id); return `${r} 앞으로 ${EV_NAME[e.k]}은(는) 비서가 기본안으로 처리합니다. 설정 › 업무 권한 또는 스태프 화면에서 되돌릴 수 있습니다.`; }
/* 확인할 소식을 한 번에: 넘길 수 있는 결정은 이번 건만 비서가 기본안으로(단장 전용 제외). 권한 설정은 바꾸지 않는다 */
function evHandAll(mails){ let n=0; for(const m of mails||[]){ if(m.kind!=='결정')continue; const e=(G.evs||[]).find(x=>x.mid===m.id&&!x.done); if(!e||EV_GM.has(e.k)||evOwn(e))continue; handOffEv(e.id); if(e.done&&!e.void)n++; } return n; }
/* 결정 한 건만 넘기기(핵심 결정 포함): 비서가 기본안으로 처리 */
function handOffEv(id){ const e=(G.evs||[]).find(x=>x.id===id); if(!e||e.done)return '이미 정한 일입니다.'; if(EV_GM.has(e.k))return '단장 계약과 협회 표결은 단장이 직접 정합니다.'; if(evOwn(e))return '이 결정은 단장이 직접 정해야 합니다.'; e.deleg=true; const r=evPick(e.id,evAutoIdx(e),true); if(e.void||!e.done)return r||'처리하지 못했습니다.'; /* 효력을 잃은 결정은 처리했다고 하지 않는다(검수 11-07) */ return `비서가 "${evChoiceLabel(e,e.pick??e.def)}"(으)로 처리했습니다.${r?' '+r:''}`; /* 처리 중 바뀐 실제 선택으로(검수 11-09z) */ }
/* 스카우트: 맡기지 않았으면 팀장이 달마다 배치 제안을 보낸다(적용은 단장이) */
function scoutSuggest(){ if(G.scoutAuto||G.unemp)return; let P=[]; try{ P=scoutPlan().filter(x=>x.move); }catch(e){ return; } if(!P.length)return; const sig=P.map(x=>x.s.id+x.role+x.key).join('|'); if(G.scSugSig===sig||(G.scSugSig||'').replace(/^[0-9]+#/,'')===sig)return; /* 지난번과 같은 제안이면 다시 보내지 않는다(플레이 리뷰 11-12: 같은 배치 제안이 달마다 와서 시즌 10통). 바뀐 제안만 새 메일 */ G.scSugSig=sig;
  const c=scoutChief(); mail('스카우트팀',`스카우트팀장 배치 제안 ${P.length}명`,`${c?`${c.name} 팀장`:'스카우트팀장'}의 이번 달 배치 제안입니다.\n${P.map(x=>`${x.s.name}: ${scoutSlotTxt(x.role,x.key)} (${x.why})`).join('\n')}\n바꾼 스카우트는 4주 동안 적응하며 8주 뒤 다시 배정할 수 있습니다.`,{kind:'스카우트',acts:[{l:'제안대로 배치',a:'scoutPlanGo',v:P.map(x=>x.s.id+':'+x.role+':'+x.key).join('|')}]}); if(G.mail[0])G.mail[0].auto=['scout']; }
