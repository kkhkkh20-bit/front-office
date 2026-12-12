/* ===== Shared count / D-day chip (limits-ui-1212) =====
   One component for every count limit and deadline: limChip(info) renders "남은 2/3 · 초기화 12월 14일" or "마감 7월 31일 (D-12)".
   info comes from the engine registry (07l_limits: limCnt / limDl / LIM_CNT.x() / limDlById). State color: out or past -> bad, D-3 or less / last one -> warn.
   limBtnAttr(info) gives the disabled attribute plus title for the button next to it; limWhy(info) the one-line reason shown under it.
   Display only: reads state, writes nothing. */
function limChip(x,o){ if(!x||!x.txt)return ''; o=o||{};
  const st=x.out||x.past?'bad':(x.left!=null?x.left<=1&&x.max>1:(x.d!=null&&x.d<=3))?'warn':'';
  return `<span class="lim-chip${st?' lim-'+st:''}${o.cls?' '+o.cls:''}" role="note">${esc(x.txt)}</span>`; }
function limBlocked(x){ return !!(x&&(x.out||x.past||x.why)); }
function limBtnAttr(x){ return limBlocked(x)?` disabled aria-disabled="true" title="${esc(x.why||x.txt)}"`:''; }
function limWhy(x){ const w=x&&(x.why||(x.past?`${x.l||'마감'}이 지났습니다`:x.out?'이번 기간 횟수를 다 썼습니다':'')); return w?`<p class="lim-why" role="status">${esc(w)}</p>`:''; }
/* chip + reason in one block, for a button row */
function limLine(x,o){ return x?`<span class="lim-line">${limChip(x,o)}${limBlocked(x)?limWhy(x):''}</span>`:''; }
/* "다가오는 마감" card on the schedule screen: next 30 days, sorted by date, each row opens its screen */
function limUpcomingCard(days){ const L=limUpcoming(days??30);
  return `<section class="card lim-up"><h2 class="sec">다가오는 마감 <span class="lim-sub">${days??30}일 안</span></h2>${L.length?`<div class="lim-list">${L.map(x=>`<button class="lim-row" data-a="go" data-v="${esc(x.go)}">${limChip(x)}<b>${esc(x.l)}</b><span class="lim-go">화면으로 ›</span></button>`).join('')}</div>`:'<p class="lim-none">30일 안에 다가오는 마감이 없습니다.</p>'}</section>`; }
/* one registry deadline as a line above a screen's action area ('' when it does not apply now) */
function limDlLine(id){ const x=limDlById(id); return x?`<p class="lim-line">${limChip(x)}</p>`:''; }
