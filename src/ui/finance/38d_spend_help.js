/* cash-display 12-12 (cafe: top bar said 운영 75억 left, construction said 쓸 수 있는 돈 0원). Shared line for construction screens and finance:
   시설 공사 가용 자금 (= spendable) with its parts (spendableParts/spendWhy, 94) and, when short, the real ways out on this save:
   구단주 자금 요청 (parent clubs, raises the support goal and cap by the grant), 대출 (independent clubs only: loanTerms), and caller hints (모기업 요청·지자체). Display only */
const SPEND_TIP='예산(영입·연봉·운영)은 올해 쓰기로 정한 한도이고, 보유 현금은 실제 잔고입니다. 시설·구장 공사, 버스, 아카데미는 시설 공사 가용 자금(보유 현금 + 예산 여유 - 유보금, 독립구단은 현금 - 유보금)으로 냅니다. FA·트레이드 현금은 영입 예산에서 나갑니다.';
function spendHelp(need,o){ if(!G||G.unemp)return ''; o=o||{}; const tid=G.user, t=team(tid), av=spendable(tid), short=need!=null?av<need:av<=0;
  const line=`<p class="sph-l">시설 공사 가용 자금 <b class="num" style="color:${av>0?'var(--good)':'var(--bad)'}">${money(Math.max(0,av))}</b>${need!=null?` · 필요 ${money(need)}`:''} ${hiI(SPEND_TIP)}</p>`;
  if(!short)return `<div class="sph">${line}</div>`;
  const B=[], H=(o.hints||[]).filter(Boolean);
  if(short){ if(!t.indie&&typeof ownAskLeft==='function')B.push(ownAskLeft()?'<button class="btn small" data-a="go" data-v="club:owner">구단주에게 자금 요청</button>':`<span class="sph-x">구단주 자금 요청: 지금은 할 수 없습니다</span>`);
    const LT=['bank','parent'].map(k=>{ try{ return loanTerms(tid,k); }catch(e){ return null; } }).find(x=>x&&x.ok); if(LT)B.push(`<button class="btn small" data-a="spendLoan">대출 · 남은 한도 ${money(LT.room)}</button>`); }
  return `<div class="sph${short?' short':''}">${line}${o.noWhy?'':`<p class="sph-w">${esc(spendWhy(tid))}</p>`}${short&&H.length?`<p class="sph-w">다른 방법: ${esc(H.join(' · '))}</p>`:''}${B.length?`<div class="sph-b">${B.join('')}</div>`:''}</div>`; }
/* hints for a training facility k: other routes that are open now (facRouteInfo ok: their club share fits) */
function facSpendHints(k){ try{ const t=team(G.user), lv=facOf(k), c=FACI[k].c[lv+1], I=facRouteInfo(G.user,k), H=[];
  if(!t.indie&&I.cap.ok)H.push('모기업 요청(승인되면 공사비 전액을 모기업이 냄)');
  if(I.spon.ok)H.push(`명명권 후원(구단 부담 ${money(facOwnPart('spon',c))})`);
  if(I.city.ok)H.push(`지자체 보조(구단 부담 ${money(facOwnPart('city',c))})`); return H; }catch(e){ return []; } }
