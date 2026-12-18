/* One shared action for the career page and the original inbox offer. */
function ovcReputationCard(){
  if(!G.gmP||G.hsDir||!ABROAD_START_ON&&!ovgmJob())return ''; /* 12-18: overseas offers are off; old overseas saves still see their reputation */
  const totals=ovcTotals(),{rep,rank,years,titles,standing:k,club,world,local,japanClub:j,breakdown:b}=totals;
  const record=club?esc(club.name)+' 우승 '+club.titles+'회 · 우승 당시 최고 인기 '+club.support+'%':'우승 기록 없음';
  const badges=Object.entries(OVC_LABEL).map(([lg,label])=>`<div><dt>${label}</dt><dd class="num">${local[lg]}</dd></div>`).join('');
  const steps=OVC_STEPS.map(s=>{
    const status=s.min===rank?'재임 중':s.min<rank?'상위 리그 재임 중':ovcMeets(s,totals)?'자격 충족 · 연 '+s.chance+'%':'조건 충족 시 연 '+s.chance+'%';
    const record=s.lg==='NPB'?'국내 '+s.years+'시즌 · 한 구단 '+s.titles+'회 우승':'통산 '+s.years+'시즌 · 우승 '+s.titles+'회';
    return `<div><dt>${s.label} 제의</dt><dd>${OVC_LABEL[s.source]} ${s.min}점 · 글로벌 ${s.world}점<small>${record}</small><small>${status}</small></dd></div>`;
  }).join('');
  const r=G.ovgm?.evaluation,q=ovcCurrent(G.ovgm?.offer?.id);
  const last=r?.who===legMeK()?`<p>${r.y}년 ${OVC_LABEL[r.lg]||''} ${esc(r.reason)} · ${r.before}점 → ${r.after}점</p>`:'';
  const detail=q?`<div class="ovgm-event">
    <b>${esc(ovlNm(q.lg,q.c))} 단장 제의 · ${dstr(q.exp-1)}까지</b>
    <span>${q.end}년까지 · 연봉 ${money(q.sal)} · ${OVGM_GOAL[q.goal]}</span>
    <div class="ui-tools">${ovgmLink('ovcYes',q.id,'계약 검토','btn primary')}${ovgmLink('ovcNo',q.id,'거절')}</div></div>`:'';
  const note=!ABROAD_START_ON?'해외 구단 단장직 제의는 현재 받지 않습니다.':jobMuted()?'현재 다른 구단 단장 제의 받기가 꺼져 있습니다.':'모든 조건을 충족하면 매년 한 번 심사합니다. 제의는 11월 7일~12월 15일 사이에 도착할 수 있으며 14일 안에 답변해야 합니다.';
  const jp=j?esc(ovlNm('NPB',j.c))+' · '+j.years+'시즌 · 우승 '+j.titles+'회 · 구단 명성 '+j.prestige+'점':'일본 구단 경력 없음';
  const active=OVC_LABEL[ovgmJob()?.lg||'KBO'];
  return ovgmPanel('내 명성 · 글로벌 '+world+' / 1,000',`<div class="ovgm-rep">
    ${detail}
    <p><b>${active} · ${repLabel(rep)}</b> · 통산 ${years}시즌 · 우승 ${titles}회</p>
    <dl class="ovgm-local">${badges}</dl>
    ${last}
    <details><summary>글로벌 명성 계산 · ${world}점</summary>
      <p>가장 높은 현지 명성의 절반 ${b.local} · 경력 +${b.career} · 우승 +${b.titles} · 리그 위상 +${b.league} · 일본 명문 구단 +${b.legacy}</p>
      <p class="small">한 시즌에 5점씩 최대 150점, 우승당 20점씩 최대 200점입니다. 현지 명성은 리그마다 쌓입니다. 해외에서는 우승하면 80점, 목표 달성 시 20점을 얻고 미달하면 20점을 잃습니다. 정규시즌 절반 이상 지난 뒤 부임한 해는 해외 평가에서 제외합니다.</p>
    </details>
    <p><b>한국 야구 위상 ${k.score}점</b> · 기본 ${k.base} · 대표팀 +${k.medals} · 해외 활약 +${k.abroad} · 관중 +${k.fans}</p>
    <p>국내 ${totals.domestic}시즌 · ${record}<br>일본 ${totals.japan}시즌 · 우승 ${totals.japanTitles}회<br>${jp}</p>
    <dl class="ovgm-facts">${steps}</dl>
    <p class="small">일본 구단은 최근 ${OVC_HOME.years}년 한국 야구 위상이 ${OVC_HOME.standing}점 이상이고, 우승 당시 구단 인기가 ${OVC_HOME.support}%에 도달한 단장을 찾습니다.</p>
    <p class="small">미국 구단은 일본에서 한 구단을 명문으로 키운 경력을 봅니다. 10년 안에 같은 구단에서 ${OVC_JAPAN.seasons}시즌 이상을 맡고 ${OVC_JAPAN.titles}회 이상 우승하면서 구단 명성 ${OVC_JAPAN.prestige}점을 달성해야 합니다.</p>
    <p class="small muted">${note}${ABROAD_START_ON?' 새 게임에서는 시작 리그를 직접 선택할 수 있습니다.':''}</p>
  </div>`);
}
A.ovcYes=function(v){
  const q=ovcCurrent(v);
  if(!q)return toast('제의가 종료되었습니다.',{error:true});
  const warn=ovgmJob()?'현재 구단을 떠나며 남은 계약의 급여는 받지 못합니다.':!G.unemp?'현재 구단에서 사임합니다. 잔여 연봉을 받지 못하며 명성이 하락할 수 있습니다.':'이전 구단은 기존 단장이 운영합니다.';
  ovgmConfirm(ovlNm(q.lg,q.c)+' 단장 제의',[q.years+'시즌 · 우승 '+q.titles+'회 · 글로벌 명성 '+q.world+'점',q.end+'년까지 · 연봉 '+money(q.sal),'구단주 목표 · '+OVGM_GOAL[q.goal]],
    warn,'제의 수락',()=>ovgmChange(ovcAnswer(v,true),'해외 구단 단장으로 취임했습니다.',true));
};
A.ovcNo=function(v){
  ovgmChange(ovcAnswer(v,false),'단장직 제의를 거절했습니다.');
};
