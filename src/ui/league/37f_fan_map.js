/* ===== 관중·팬 현황 > 지역별 팬 (12-16): regional fan map of one club (88d fmView). Read only, no RNG.
   Club select (our club by default), 시·도 tile map with brightness steps by share of the club's fans, 시·도 ranking, and the cities of the selected 시·도
   (default: home 시·도). 지난 시즌 대비 from G.fmap.q once a season end has applied. No sex/age split: the game does not simulate them. */
const FM_LV=[[.25,5],[.08,4],[.03,3],[.01,2],[0,1]];
const fmLvOf=p=>(FM_LV.find(([x])=>p>=x)||[0,1])[1];
function fmNum(v){ return Math.round(v||0).toLocaleString('ko-KR'); }
/* Compare the whole-person counts shown in each season. */
const fmChange=(v,p)=>Math.round(v)-Math.round(p||0);
function fmMapView(seg){
  const tids=G.teams.map(t=>t.id), tid=tids.includes(UI.fanMapT)?UI.fanMapT:tids.includes(G.user)?G.user:tids[0], t=team(tid);
  const V=fmView(tid), tot=V.tot||1, home=fmSido(t.city), has=V.prev!=null;
  const sel=Object.hasOwn(FM_TILE,UI.fanMapR)||V.sido.some(x=>x.k===UI.fanMapR)?UI.fanMapR:home;
  const fmt=v=>Math.round(v).toLocaleString('ko-KR'), pc=v=>v>0&&v<.0005?'&lt;0.1%':(v*100).toFixed(v<.1?1:0)+'%', sg=v=>{ v=Math.round(v); return (v>0?'+':v<0?'−':'')+Math.abs(v).toLocaleString('ko-KR'); }, cl=v=>Math.round(v)>0?'pos':Math.round(v)<0?'neg':'';
  const pick=`<select data-a="fanMapT" aria-label="구단">${G.teams.map(x=>`<option value="${x.id}"${x.id===tid?' selected':''}>${esc(tshort(x.id))}${!G.unemp&&x.id===G.user?' (우리)':''}</option>`).join('')}</select>`;
  const help=hiI('구단 팬은 도시마다 정해진 야구 팬(인구 × 야구 팬 비율)을 여러 구단이 나눠 가진 값입니다. 팬이 새로 생기지 않고 다른 구단 팬이나 응원팀 없는 팬이 옮겨 옵니다. 시즌이 끝날 때 한 번 바뀝니다. 여러 시즌 이어진 좋은 성적(가을야구·우승)과 스타 선수가 있으면 가까운 시·도부터 전국으로 조금씩 넓어지고, 오랜 부진이나 연고 이전이면 줄어듭니다. 연고 도시의 기본 팬은 남습니다. 합계는 팬 현황의 추정 팬과 같고 관중과 광고·상품 수입에 반영됩니다. 모든 구단에 같은 규칙을 씁니다. 지도 밝기는 이 구단 전체 팬 중 그 시·도의 비중입니다.');
  const compared=x=>x.p==null?'<td>–</td>':`<td class="${cl(fmChange(x.v,x.p))}">${sg(fmChange(x.v,x.p))}</td>`;
  const S=Object.fromEntries(V.sido.map(x=>[x.k,x]));
  const tiles=Object.entries(FM_TILE).map(([k,[c,r]])=>{ const x=S[k], p=x?x.v/tot:0, lv=p>0?fmLvOf(p):0;
    return `<button type="button" class="fm-tile lv${lv}${k===sel?' on':''}" data-a="fanMapR" data-v="${k}" style="grid-column:${c+1};grid-row:${r+1}" aria-pressed="${k===sel}" title="${k} ${x?fmt(x.v)+'명 · '+pc(p):'팬 없음'}"><b>${k}</b><span>${x?pc(p):'–'}</span></button>`; }).join('');
  const key=`<div class="fm-key" aria-hidden="true">${[[5,'25%+'],[4,'8%+'],[3,'3%+'],[2,'1%+'],[1,'1% 미만']].map(([l,s])=>`<span><i class="fm-tile lv${l}"></i>${s}</span>`).join('')}</div>`;
  const rk=V.sido.map((x,i)=>`<tr class="${x.k===sel?'on':''}${x.k===home?' fan-own':''}" data-a="fanMapR" data-v="${x.k}"><td>${i+1}</td><th scope="row"><button type="button" class="lnk" data-a="fanMapR" data-v="${x.k}" aria-pressed="${x.k===sel}">${x.k}</button></th><td>${fmNum(x.v)}</td><td>${pc(x.v/tot)}</td>${has?compared(x):''}</tr>`).join('');
  const rkT=`<div class="tw"><table class="sqt fm-rank"><thead><tr><th>순위</th><th data-tw-pin>시·도</th><th>팬</th><th>비중</th>${has?'<th>전년 대비</th>':''}</tr></thead><tbody>${rk}</tbody></table></div>`;
  const C=Object.entries(V.city).filter(([c,x])=>x.sido===sel).sort((a,b)=>b[1].v-a[1].v||(a[0]<b[0]?-1:1)), sT=S[sel]?S[sel].v:0;
  const cityT=C.length?`<div class="tw"><table class="sqt fm-city"><thead><tr><th>순위</th><th data-tw-pin>도시</th><th>팬</th><th>비중</th><th title="그 도시 야구 팬 중 이 구단 팬">점유</th>${has?'<th>전년 대비</th>':''}</tr></thead><tbody>${C.map(([c,x],i)=>`<tr${c===t.city?' class="fan-own"':''}><td>${i+1}</td><th scope="row">${esc(c)}</th><td>${fmNum(x.v)}</td><td>${pc(sT?x.v/sT:0)}</td><td>${pc(x.s||0)}</td>${has?compared(x):''}</tr>`).join('')}</tbody></table></div>`:'<p class="muted">도시 자료가 없습니다.</p>';
  const sum=`<div class="fm-sum"><span>전체 팬 <b>${fmt(V.tot)}명</b></span><span>연고 ${home} <b>${pc((S[home]?S[home].v:0)/tot)}</b></span><span>전년 대비 <b class="${has?cl(fmChange(V.tot,V.prev)):''}">${has?sg(fmChange(V.tot,V.prev))+'명':'–'}</b></span></div>`;
  return `<div class="row wrapr">${seg||""}${pick}</div><h3>지역별 팬 · ${esc(tshort(tid))} ${help}</h3>${sum}<div class="fm-grid"><div class="fm-mapw"><div class="fm-map" role="group" aria-label="시·도별 팬 지도">${tiles}</div>${key}</div><div class="fm-col"><h4>시·도 순위</h4>${rkT}</div><div class="fm-col"><h4>${sel} 도시별</h4>${cityT}</div></div>`;
}

// Report buttons are recreated on selection. Keep keyboard navigation on
// the same button. The report and its cumulative view both use "total".
// Native pickers use the existing desktop and touch behavior in selApply.
function fanReportRender(el,event){
  const keep=event?.detail===0&&el===document.activeElement&&el?.matches('.fan-league button');
  render();
  if(!keep||document.activeElement!==document.body)return;
  const controls=document.querySelectorAll('#app main .fan-league button[data-a]');
  const next=[...controls].find(q=>q.dataset.a===el.dataset.a&&q.dataset.v===el.dataset.v&&q.textContent===el.textContent);
  if(next)next.focus({preventScroll:true});
}
