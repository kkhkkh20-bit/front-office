/* Show the boundary applicable to this team, using the same classification
   as settlement. Only the current GM can see the live estimate. */
function finReviewLabel(q){
  if(!q)return '';
  if(q.stage==='recovered')return '관리 해제';
  if(q.stage==='replaced')return '대체 창단';
  if(q.stage==='sold')return '매각 완료';
  if(q.stage==='acquired')return '인수로 해소';
  return finReviewStage(q);
}
function finReviewOutcome(r){
  return {recovered:'관리 해제',sold:'기존 구단 매각',replaced:'운영 법인 파산·대체 창단'}[r]||'판정 대기';
}
function finReviewBadge(tid){
  const q=finClubReview(tid);
  if(!q)return '';
  const label=finReviewLabel(q); /* 12-18 QC: the same stage value as the detail record */
  const book=q.stage==='replaced'?`<small class="fin-review-mark muted" title="${esc(q.old)}">결산 · ${esc(q.old)}</small>`:'';
  return `<small class="fin-review-mark ${q.due?'warn':'muted'}">${label}</small>${book}`;
}
function finReviewAcqText(q){
  return `${q.from} → ${q.to} · 출자 ${money0(q.amount||0)} · 승계 대출 ${money0(q.debt||0)}`;
}
function finReviewNeed(q,gap){
  const need=gap-FIN_REVIEW.watch+1;
  if(need<=0)return '현재 전망을 지키면 관리를 마칠 수 있습니다.';
  const less=gap-q.limit+1;
  return (less>0?`파산을 피하려면 현금이 ${money0(less)} 더 필요합니다. `:'')+
    `매각 없이 운영을 계속하려면 지금 전망보다 ${money0(need)} 더 필요합니다.`;
}
function finReviewSummary(tid,cash,offer=false){
  if(G.unemp||tid!==G.user)return '';
  const q=finClubReview(tid);
  if(!q)return '';
  if(!q.due){
    if(offer)return '';
    const re=q.stage==='replaced';
    const change=q.stage==='recovered'?'기존 운영 주체가 계속 맡습니다.':q.stage==='acquired'?esc(finReviewAcqText(q)):
      `${re?esc(q.old)+' → '+esc(q.name)+' · ':''}${finReviewPayment(q)} · 승계 대출 ${money0(q.debt)}`;
    return `<div class="fin-review-line" data-fin-result="${q.stage}"><b>${finReviewLabel(q)}</b> · ${change} <button class="lnk" data-a="go" data-v="club:owner">경영 이력</button></div>`;
  }
  if(!offer)cash=budget().endCash;
  const gap=finGapAtClose(cash),result=finReviewResult(q,cash);
  if(!result)return '';
  const label=offer?'제안 반영 시':q.due+'년 경영 개선';
  const tone=result==='replaced'?'bad':result==='sold'?'warn':'good';
  const status=`<b class="${tone}">${label} · ${finReviewOutcome(result)} 예상</b>`;
  const detail=`<p>명목 기준 결산 후 예상 현금 <b>${money0(Math.round(cash))}</b>. ${finReviewNeed(q,gap)}</p>`;
  if(offer)return `<div class="fin-review-line" data-fin-risk="${result}">${status}${detail}</div>`;
  return `<details class="fin-review-line" data-fin-risk="${result}">
    <summary>${status} · 판정 기준</summary>
    ${detail}<p>${esc(finReviewDetail(q))}</p>
    <p>영입 예산은 지출 한도입니다. 예산을 옮겨도 현금이 늘지 않습니다. 최종 판정은 결산 때 한 번 합니다.</p>
    <button class="lnk" data-a="go" data-v="club:owner">구단주·경영 이력</button>
  </details>`;
}
function finReviewLeague(){
  const lines=[];
  for(const t of G.teams){
    const q=finClubReview(t.id);
    if(!q)continue;
    const detail=q.due?finReviewDetail(q):q.stage==='acquired'?`${q.y}년 결산으로 시작한 심사를 기한 전 인수로 마쳤습니다. ${finReviewAcqText(q)}.`:q.stage==='recovered'?`${q.y}년 결산 후 현금 부족액이 1억 원 미만으로 줄었습니다.`:
      `${q.stage==='replaced'?q.y+'년 결산은 '+q.old+'의 기록입니다. '+q.name+'이 참가권을 승계했습니다. ':''}${q.from} → ${q.to}. ${finReviewPayment(q)}, 승계 대출 ${money0(q.debt)}.`;
    lines.push(`<li><b>${esc(tname(t.id))} · ${finReviewLabel(q)}</b><p>${esc(detail)}</p></li>`);
  }
  return `<section class="card fin-inflation" data-fin-resolution>
    <header class="ui-bar"><h2>리그 경영 심사</h2></header>
    <div class="fin-pad">
      ${lines.length?`<ul class="fin-review-list">${lines.join('')}</ul>`:'<p class="fin-caption">이번 시즌에 심사 중이거나 판정이 끝난 구단이 없습니다.</p>'}
      <details><summary>적자가 나면 구단은 어떻게 되나요?</summary>
        <p>시즌 손익과 결산 후 현금은 다릅니다. 대출 원금 상환과 지원까지 반영한 기말 현금을 명목 금액으로 심사합니다.</p>
        <p>현금이 두 시즌 연속 1억 원 이상 부족하거나 한 시즌에 30억 원 이상 부족하면 다음 한 시즌 동안 경영 개선 기회를 줍니다. 7월에 인수 심사와 대체 구단 공모를 시작합니다.</p>
        <p>다음 결산에서 부족액이 1억 원 미만이면 관리가 끝납니다. 30억 원 이상이거나, 5억 원 이상이면서 관리 시작 때보다 줄지 않으면 기존 운영 법인이 파산하고 새 구단이 참가합니다. 나머지는 기존 구단을 매각합니다.</p>
        <p>새 구단은 다음 시즌부터 같은 연고에서 참가합니다. 유효한 계약과 대출, 미결 보상, 제재는 이어집니다. 과거 성적은 당시 구단 이름으로 남습니다. 구단 수와 일정, 특별지명과 샐러리캡 규칙은 바뀌지 않습니다.</p>
      </details>
    </div>
  </section>`;
}
