/* 프로모션 데이 화면: 캘린더 날짜 상세(예약·결과), 팬 마케팅 화면 목록, 캘린더 칸 표시. 엔진은 38_promotions */
const promoN=x=>Math.round(x).toLocaleString('ko-KR');
const promoSign=v=>(v>=0?'+':'')+money(v);
function promoTip(t){ return `<button type="button" class="hi-i" aria-label="설명 보기" data-tip="${esc(t)}">i</button>`; }
const PROMO_HELP=`홈경기마다 행사 하나, 시즌 ${PROMO_MAX}번까지. 행사비는 경기 날 들고, 경기가 열리지 않으면 들지 않습니다.\n\n효과는 평일·주말, 달(추위·더위·방학), 상대, 팀 성적, 팬 여론에 따라 달라집니다. 매진이면 더 들어올 자리가 없고, 같은 행사를 자주 하면 효과가 줄어듭니다.\n\n늘어난 관중 표값은 입장 수입에, 행사 매출은 '프로모션 부대 수입'에 잡힙니다. 다른 구단도 같은 규칙으로 행사를 엽니다.`;
/* 캘린더 칸·일정 목록: 잡힌 행사와 치른 행사 */
function promoCalEv(d){ if(G.unemp||!G.sea||!G.sea.promo)return []; const P=G.sea.promo[G.user]; if(!P)return []; const B=P.bk[d]; if(B&&!B.done&&(B.sus||+d<=G.day||promoScheduledGame(G.user,+d,B.a,B.gk)))return [{k:'me',t:`프로모션: ${PROMO_EV[B.k]?.l||"이전 행사"}`}];
  const L=P.log.find(x=>x.d===d); return L?[{k:'me',t:`프로모션: ${PROMO_EV[L.k]?.l||"이전 행사"} +${promoN(L.xa)}명`}]:[]; }
const promoResultTip=L=>PROMO_EV[L.k]?promoTip(promoReport(L)):'';
function promoEstLine(e){ return `예상 +${promoN(e.xa)}명 · ${promoSign(e.net)}${e.fan?` · 여론 +${Math.round(e.fan*10)/10}`:''}`; }
/* 날짜 상세(27_calendar calDetail): 홈경기 날 행사 예약·결과 */
function promoBox(d){ if(G.unemp||!G.sea||G.sea.y!==G.year)return ''; const booked=G.sea.promo?.[G.user]?.bk?.[d],a=booked?.a??promoHomeOpp(G.user,d); const P=promoOf(G.user); if(!P)return '';
  const L=P.log.find(x=>x.d===d);
  if(L)return `<div class="gpl promo"><div class="row between"><span class="eyebrow">프로모션 결과</span>${promoResultTip(L)}</div><div class="small"><b>${esc(PROMO_EV[L.k]?.l||"이전 행사")}</b> · 관중 ${promoN(L.att)}명${L.so?'(매진)':''} · 효과 +${promoN(L.xa)}명 · 손익 ${promoSign(L.net)}</div></div>`;
  const B=P.bk[d];
  if(B?.sus&&!B.done){
    const to=(G.suspG||[]).find(x=>x.id===B.sus.id)?.to;
    return `<div class="gpl promo"><span class="small muted">${esc(PROMO_EV[B.k]?.l||'이전 행사')} · ${to!=null?dmd(to)+' ':''}재개 경기 뒤 개최</span><button class="btn small" data-a="promoCancel" data-v="${d}">취소</button></div>`;
  }
  if(!(d>G.day)||a==null)return '';
  const used=promoUsed(G.user), full=!B&&used>=PROMO_MAX;
  const ks=Object.keys(PROMO_EV).filter(k=>!promoWhyNot(G.user,d,k)); const fv=PROMO_FANV*ecoIdx();
  const E=ks.map(k=>promoEst(G.user,d,k,a,B?.gk)).filter(Boolean).sort((x,y)=>(y.net+y.fan*fv)-(x.net+x.fan*fv));
  if(B&&!E.length)return `<div class="gpl promo"><span class="small muted">예약 경기 없음 · 예상 비용 0</span><button class="btn small" data-a="promoCancel" data-v="${d}">취소</button></div>`;
  const cur=B?E.find(e=>e.k===B.k):null,reason=B&&!cur?(promoKeepWhy(G.user,B.k)||'기존 행사는 현재 이 경기에서 열 수 없습니다.'):'';
  const chip=e=>`<button class="btn small${B&&B.k===e.k?' primary':''}" data-a="promoBook" data-v="${d}:${e.k}" title="${esc(PROMO_EV[e.k].d)}"${full?' disabled':''}>${esc(PROMO_EV[e.k].l)} <i class="muted">${promoSign(e.net)}</i></button>`;
  const top=E.slice(0,4), rest=E.slice(4);
  return `<div class="gpl promo"><div class="row between"><span class="eyebrow">프로모션 데이 ${limChip(LIM_CNT.promo())}</span>${promoTip(PROMO_HELP)}</div>
    ${cur?`<div class="row between"><span class="small"><span class="pill acc">${esc(PROMO_EV[cur.k].l)}</span> ${promoEstLine(cur)}</span><span class="row">${cur.why.length?promoTip(cur.why.join('\n')):''}<button class="btn small" data-a="promoCancel" data-v="${d}">취소</button></span></div>`:reason?`<div class="row between"><span class="small muted">${esc(reason)}</span><button class="btn small" data-a="promoCancel" data-v="${d}">취소</button></div>`:''}
    <div class="gpl-r">${top.map(chip).join('')}</div>${rest.length?`<details class="mfold"><summary class="small">다른 행사 ${rest.length}개</summary><div class="gpl-r">${rest.map(chip).join('')}</div></details>`:''}
    ${full?limWhy(LIM_CNT.promo()):''}</div>`; }
/* 팬 마케팅 화면 목록 */
function promoCard(){ if(G.unemp||!G.sea||!G.cal)return ''; const P=promoOf(G.user); if(!P)return ''; const used=promoUsed(G.user);
  const bk=Object.keys(P.bk).map(Number).filter(d=>!P.bk[d].done).sort((x,y)=>x-y);
  const row=(d,k,txt,btn)=>`<div class="promo-r"><span class="promo-d">${dmd(d)} ${WD[dobj(d).w]}</span><b>${esc(PROMO_EV[k]?.l||'이전 행사')}</b><span class="small muted">${txt}</span>${btn||''}</div>`;
  const bkH=bk.map(d=>{ const B=P.bk[d], cx=`<button class="btn small" data-a="promoCancel" data-v="${d}">취소</button>`;
    if(B.sus){ const to=(G.suspG||[]).find(x=>x.id===B.sus.id)?.to; return row(d,B.k,`${tshort(B.a)}전 서스펜디드 · ${to!=null?dmd(to)+' ':''}재개 경기 뒤 개최 · ${PROMO_EV[B.k]?'비용 '+money(PROMO_EV[B.k].c*ecoIdx()):'비용 정보 없음'}`,cx); }
    const w=promoKeepWhy(G.user,B.k); if(w)return row(d,B.k,`취소 예정 · 비용 0 · ${esc(w)}`,cx);
    const e=promoEst(G.user,d,B.k,B.a,B.gk); return row(d,B.k,e?tshort(e.a)+'전 · '+promoEstLine(e):'예약 경기 없음 · 예상 비용 0',cx); }).join('');
  const lgH=P.log.slice().reverse().slice(0,6).map(L=>row(L.d,L.k,`${tshort(L.a)}전 · +${promoN(L.xa)}명 · ${promoSign(L.net)}`,promoResultTip(L))).join('');
  const net=P.xtk+P.inc-P.cost; const left=PROMO_MAX-used;
  const per=period(), can=(per==='season'||per==='pre')&&G.day<G.cal.end;
  return csec(`프로모션 데이 ${promoTip(PROMO_HELP)}`,`<div class="fo-sum small"><span>올해 ${limChip(LIM_CNT.promo())}</span>${P.log.length?`<span>추가 관중 <b>${promoN(P.xatt)}명</b></span><span>손익 <b>${promoSign(net)}</b></span>`:''}</div>
    ${bkH?`<div class="eyebrow">잡아 둔 행사</div>${bkH}`:`<p class="small muted keep">캘린더의 홈경기 날을 눌러 행사 지정</p>`}
    ${can&&left>0?`<div class="row"><button class="btn small primary" data-a="promoAuto">추천대로 ${left}개 채우기</button><span class="small muted">남은 홈경기에서 예상 손익·여론이 좋은 날로 잡습니다.</span></div>`:''}
    ${lgH?`<details class="mfold"${bkH?'':' open'}><summary class="small">치른 행사 ${P.log.length}번${P.log.length>6?' · 최근 6번 표시':''}</summary>${lgH}</details>`:''}`).replace('<section class="card"','<section class="card promo-card"'); }
/* 구장 화면: 스타가 부르는 관중 */
function starDrawTxt(tid){ const L=starDrawLines(tid); return L.length?`<p class="small sdesc">${L.map(esc).join(' · ')}</p>`:''; }
Object.assign(A,{
  promoBook(v){ const [d,k]=String(v).split(':'); toast(promoBook(G.user,+d,k)); save(); render(); },
  promoCancel(v){ toast(promoCancel(G.user,+v)); save(); render(); },
  promoAuto(){ const n=promoAuto(G.user); toast(n?`프로모션 ${n}개를 잡았습니다. 캘린더에서 바꿀 수 있습니다.`:'더 잡을 만한 홈경기가 없습니다.'); save(); render(); }
});
