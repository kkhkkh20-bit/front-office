/* Both conditions also apply to a club's share of a co-funded project.
   A loan creates funds, not spending authority. A transfer does the reverse. */
const SPEND_TIP='시설·구장 공사, 버스, 아카데미에 쓸 수 있는 돈입니다. 보유 현금과 구단주 지원 여유에서 갚거나 남겨 둘 돈을 뺍니다. 독립구단은 자체 자금만 씁니다. 시설 예산이 확정되면 그 잔액도 넘을 수 없습니다. 시설 유지비는 운영비에서 냅니다.';
function spendHelp(need,o={}){
  if(!G||G.unemp)return '';
  const tid=G.user, t=team(tid), {funds,approved,available}=finBuildRoom(tid);
  const needed=need??1, cashShort=funds<needed, capShort=approved!=null&&approved<needed;
  const short=cashShort||capShort, limited=approved!=null&&approved<funds;
  const detail=approved!=null&&(short||limited)?`<p class="sph-w">조달 가능액 ${money(funds)} · 시설 예산 잔액 ${money(approved)} 중 적은 금액까지 쓸 수 있습니다.</p>`:'';
  const line=`<p class="sph-l">시설 공사 가용 자금 <b class="num" style="color:${available>0?'var(--good)':'var(--bad)'}">${money(available)}</b>${need!=null?` · 필요 ${money(need)}`:''} ${hiI(SPEND_TIP)}</p>`;
  if(!short)return `<div class="sph">${line}${detail}</div>`;
  const B=[], H=(o.hints||[]).filter(Boolean);
  if(capShort)B.push(`<button class="btn small" data-a="go" data-v="club:owner">시설 예산 ${t.indie?'옮기기':'전용 요청'}</button>`);
  if(cashShort){
    if(!t.indie&&typeof ownAskLeft==='function')B.push(ownAskLeft()?'<button class="btn small" data-a="go" data-v="club:owner">구단주에게 자금 요청</button>':'<span class="sph-x">지금은 구단주에게 자금을 요청할 수 없습니다.</span>');
    const LT=['bank','parent'].map(k=>{ try{ return loanTerms(tid,k); }catch(e){ return null; } }).find(x=>x&&x.ok);
    if(LT)B.push(`<button class="btn small" data-a="spendLoan">대출 · 남은 한도 ${money(LT.room)}</button>`);
  }
  return `<div class="sph short">${line}${detail}
    ${cashShort&&!o.noWhy?`<p class="sph-w">${esc(spendWhy(tid))}</p>`:''}
    ${H.length?`<p class="sph-w">다른 방법으로 ${esc(H.join(' · '))}</p>`:''}
    ${B.length?`<div class="sph-b">${B.join('')}</div>`:''}</div>`;
}
/* The simulation may move a club's budgets automatically. A user must
   request a transfer first. Check only the share the club has to pay. */
function facUserRoutes(k,c){
  const I=facRouteInfo(G.user,k);
  for(const route of ['cash','spon','city']){
    const due=route==='cash'?c:facOwnPart(route,c);
    if(I[route].ok&&!ownerCapitalOK(G.user,due))I[route]={ok:false,why:OWNER_CAPITAL_SHORT};
  }
  return I;
}
/* hints for a training facility k: other routes that are open now (facRouteInfo ok: their club share fits) */
function facSpendHints(k){ try{ const t=team(G.user), lv=facOf(k), c=FACI[k].c[lv+1], I=facUserRoutes(k,c), H=[];
  if(!t.indie&&I.cap.ok)H.push('모기업 요청(승인되면 공사비 전액을 모기업이 냄)');
  if(I.spon.ok)H.push(`명명권 후원(구단 부담 ${money(facOwnPart('spon',c))})`);
  if(I.city.ok)H.push(`지자체 보조(구단 부담 ${money(facOwnPart('city',c))})`); return H; }catch(e){ return []; } }
