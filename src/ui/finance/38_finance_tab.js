/* ---------- 재정 탭 ---------- */
function moneyView(){
  const t=team(G.user); const ci=capInfo(G.user);
  const lme=G.last?(G.last.tid??G.user):G.user; /* 시즌 결산 화면과 같은 구단(결산한 구단, 검수 11-09y) */ const f=G.last&&G.last.fins?G.last.fins[lme]:null; const hs=G.history.filter(h=>h.user);
  const it=inTabs('fin',[['bud','올해 예산'],['plan','영입 계산기'],['out','재정 전망'],['rep','재정 보고서'],['clubs','구단별 재정'],['flow','수입·지출'],['tv','중계권'],['lim','한도·캡'],['fut','향후 연봉'],['cmt','약정 지출'],['loan','대출'],['last','지난 결산'],...(fmOn()?[['star','선수 홍보']]:[])]); /* PC 구단주 화면은 FM식 한 화면이라 선수 홍보 카드는 재정 쪽 탭으로 */
  if(it.cur==='plan')return it.bar+finOfferView();
  if(it.cur==='clubs')return it.bar+finLeagueView();
  if(it.cur==='tv')return it.bar+finRightsView();
  if(it.cur==='star')return it.bar+starPanel();
  if(it.cur==='fut')return it.bar+payFutureView(); if(it.cur==='out')return it.bar+finOutView(); /* owner 12-08 (38c) */
  if(it.cur==='rep')return it.bar+finRepView(); if(it.cur==='loan')return it.bar+finLoanView(); if(it.cur==='cmt')return it.bar+finCmtView(); /* owner 11-26 (38b_fin_report) */
  const bsp=`<section class="card bsp-sec"><h2 class="sec">올해 예산</h2>${bspCards()}</section>`; /* 세 칸 요약을 맨 위에(피드백 11-09q) */
  if(it.cur==='bud'&&fmOn())return it.bar+finDash(bsp); /* 한 화면에(UI 3단계 3-0): 예산 세 칸도 대시보드 칸 안에 */
  if(it.cur==='flow'||it.cur==='lim'){
    const parts=budgetCards().split('<section class="card'), limits=it.cur==='lim';
    const pick=parts.find(x=>x.includes(limits?'용도별 한도':'어디에 쓰고 어디서 버나'));
    const card=pick?'<section class="card'+pick:'';
    // Keep the designation next to the cap on two-column screens. The
    // workspace otherwise moves the third card to an unopened page.
    return it.bar+(limits?'<div class="fin-stack">'+card+capCard(ci)+'</div>'+franCard():card);
  }
  if(it.cur==='last')return it.bar+(f?`<section class="card"><h2 class="sec">${G.last.y} 결산${lme!==G.user?` · ${esc(tname(lme))}`:''}</h2>${finTable(f)}</section>`:'<section class="card"><p class="small muted">첫 시즌을 마치면 결산이 올라옵니다.</p></section>')+`<section class="card"><h2 class="sec">재임 기록</h2>${hs.length?`<div class="tw"><table><thead><tr><th>시즌</th><th>성적</th><th>순위</th><th>순이익</th><th>신뢰</th></tr></thead><tbody>${hs.map(h=>`<tr><td>${h.y}</td><td>${h.user.w}-${h.user.l}${h.user.t?'-'+h.user.t:''}</td><td>${h.user.rank}</td><td>${moneyY(h.user.net,h.y)}</td><td>${h.user.trust}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">첫 시즌을 마치면 기록이 쌓입니다.</p>'}</section>`;
  { const parts=budgetCards().split('<section class="card'); return it.bar+'<div class="fin-stack">'+bsp+finMonthCard()+parts.filter(x=>x&&!x.includes('어디에 쓰고 어디서 버나')&&!x.includes('용도별 한도')).map(x=>'<section class="card'+x).join('')+csec('마케팅 예산',period()==='pre'?marketingBody():`<p>올 시즌 마케팅 예산 <b class="num">${money(G.marketing)}</b></p><p class="small muted">마케팅 예산은 개막 전(스프링캠프 기간)에만 바꿀 수 있습니다.</p>`)+'</div>'; } /* 휴대폰: 카드마다 칩으로 나누지 않고 한 화면에 이어서 스크롤(사용자 요청 11-09) */
}
/* Both surfaces show spendable balances after annual commitments. */
function bspCards(home){
  const r3=b3Of(G.user);
  if(!r3)return bspCardsOld(home);
  const t=team(G.user);
  if(home){
    const ops=finOpsAccess(t,b3Left(t.id,'o')),work=finBuildRoom(t.id);
    const rows=[['남은 이적자금',b3Left(t.id,'s'),'기존 연봉 차감 · 첫해 연봉과 계약금·보상금·이적료에 사용'],['추가 운영비',ops.own,'남은 급여·유지비 등을 뺀 금액'],['시설 투자',work.available,'조달 가능액과 시설 예산 중 적은 금액']]
      .map(([l,v,tip])=>`<tr title="${tip}"><th scope="row">${l}</th><td class="num ${v<0?'bad':'good'}"><b>${v<0?money(-v)+' 부족':money(v)}</b></td></tr>`).join('');
    return `<div class="b3 b3-home"><table class="b3t"><thead><tr><th>사용처</th><th>지금 남은 금액</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  const usage=finBudgetUse(r3);
  const L=t.b3last&&t.b3last.y===r3.fy-1?t.b3last:null, extra=[r3.carry?`작년 남은 운영비에서 영입 +${money(r3.carry)}`:'',r3.lean>0?`작년에 아낀 영입·연봉 예산 ${money(r3.leanU||0)}의 ${Math.round(100*(r3.lean0||0)/Math.max(1,r3.leanU||0))}%를 영입 +${money(r3.lean)}${r3.lean<(r3.lean0||0)?`(상한: 영입 기본 예산의 ${Math.round(B3_LEAN_CAP*100)}%)`:''}`:'',r3.cutS||r3.cutP||r3.cutO?`작년 초과로 ${[r3.cutS?`영입 -${money(r3.cutS)}`:'',r3.cutP?`연봉 -${money(r3.cutP)}`:'',r3.cutO?`운영 -${money(r3.cutO)}`:''].filter(Boolean).join(' · ')}`:'',r3.gS+r3.gO>0?`영입·운영 예산 추가분 ${money(r3.gS+r3.gO)}`:r3.gS+r3.gO<0?`영입·운영 예산 조정 ${money(r3.gS+r3.gO)}`:'',r3.gain?`선수 판매 몫 +${money(r3.gain)}`:'',L&&L.cov?`작년 초과 ${money(L.cov)}는 남은 예산·현금으로 메워 깎지 않음(독립구단)`:'',L&&L.covO?`작년 운영비 초과 ${money(L.covO)}은 결산에 반영해 올해 다시 빼지 않음`:(r3.cutO0?`작년 운영비 초과 ${money(r3.cutO0)}는 모기업이 메워 돌려받음`:''),t.indie&&(r3.mo||0)>0?`영입 → 운영 ${money(r3.mo)}`:''].filter(Boolean); void L;
  return `<div class="b3 fin-by-use">${finSpendView(t,r3,usage)}${finReviewSummary(t.id)}
    <div class="fin-how">
      <details class="mfold fin-ledger"><summary>예산 사용 내역</summary>
        ${finBudgetTable(usage)}${extra.length?`<p class="small b3-n keep">${extra.join(' · ')}</p>`:''}
      </details>
      ${b3OpsDetail(r3,t,usage)}${finBudgetGuide(t,r3)}
    </div></div>`;
}
/* owner 12-04 (FM 예산 조정, 100분위): '예산 조정 ▾' opens an anchored panel. The bar is ONE pool = the three budgets' unspent money (b3Split), split 연봉 | 영입 | 운영
   by two handles in 1% steps. Dragging only previews; 확인 applies through b3SplitSet, 취소/Esc/outside discards. The owner cap on the net move into 운영 is drawn as shaded no-go zones.
   Wiring (drag, keys, open/close, apply) is in 41_guard_boot (b3Pop*). Positions are % of the pool from the bar's left edge */
function b3BarData(){ const u=G.user, S=b3Split(u); if(!S)return null; const r=b3Of(u), A=b3Allow(u,r), L={p:Math.round(b3Left(u,'p')),s:Math.round(b3Left(u,'s')),o:Math.round(b3Left(u,'o'))};
  return Object.assign({},S,{A:{p:Math.round(A.p),s:Math.round(A.s),o:Math.round(A.o)},L}); }
/* allowed share range of one handle given the other one's pending amount. cafe 12-07: the 운영 handle is not stopped by the 연봉 handle (that left 운영 stuck when
   영입 had nothing left or 연봉 took it all): it takes 영입 money first, then pushes the 연봉 handle (b3BarMove), up to the owner cap, as b3SplitFit allows */
function b3BarRange(d,k,p,o){ return k==='l'?[0,b3SplitPayHi(d,o)]:[d.oLo,Math.max(d.oLo,Math.min(d.oHi,d.pool))]; }
/* move handle k to the wanted share v: returns the pending split {p,o} inside the rule and the limit hit. Pure (drag and keys preview with it) */
function b3BarMove(d,k,p,o,v){ v=Math.round(v); const [lo,hi]=b3BarRange(d,k,p,o), hit=v>=hi?k+'hi':v<=lo?k+'lo':null; v=clamp(v,lo,hi);
  return k==='l'?{p:v,o,hit}:{p:Math.min(p,b3SplitPayHi(d,v)),o:v,hit}; }
function b3BarState(d,p,o,hit){ const s=d.pool-p-o, D={p:p-d.p,s:s-d.s,o:o-d.o}, T=Math.max(1,d.pool), m=v=>v<0?'-'+money(-v):money(v), sg=v=>(v>0?'+':'-')+money(Math.abs(v)), pc=v=>Math.round(v/T*100);
  const mo=d.mo+D.o;
  let cap=d.free?'독립구단: 세 예산을 자유롭게 나눕니다(구단 자체 돈이라 승인·횟수 제한 없음)':d.cx?(d.cx.lock?`신뢰 ${OWNER_MOVE_TRUST} 미만: 운영비 전용 불가`:`운영비 한 번에 최대 ${money(d.cx.mc)}`):d.no?`신뢰 ${B3_MO_TR} 미만: 운영비 전용 불가`:`구단주 승인 한도 ${money(d.cap)} · 운영비로 돌림 ${money(Math.max(0,mo))}`+(d.L.o<0&&!d.no?` · 운영 초과 ${money(-d.L.o)}부터 메움`:'');
  const H={lhi:'영입 남은 돈을 다 옮김'+(o<d.oHi?' · 운영은 오른쪽 손잡이를 왼쪽으로':''),llo:'연봉 남은 돈을 다 옮김',rhi:d.free?'운영 최대':d.cx&&!d.cx.lock&&o>=d.oHi&&d.oHi<d.pool?`한 번에 최대 ${money(d.cx.mc)}`:d.no||d.cx&&d.cx.lock?'':o>=d.oHi&&d.oHi<d.pool?`구단주 승인 한도 ${money(d.cap)}`:'연봉·영입 남은 돈을 다 옮김',rlo:!d.free&&d.oLo>0?'운영비 → 영입은 돌린 만큼만':'운영비 남은 돈을 다 옮김'};
  if(d.sGap>0&&d.oHi===d.pool-d.sGap){
    if(!d.no&&!d.cx?.lock)cap=`영입 부족분 ${money(d.sGap)}을 먼저 채우면 운영비로 최대 ${money(d.oHi-d.o)} 옮길 수 있습니다.`;
    H.rhi=`영입 부족분 ${money(d.sGap)}부터 확보`;
    if(o>d.o)H.lhi=H.rhi;
  }
  let hint=hit?H[hit]||'':''; if(hint&&cap.startsWith(hint))hint='';
  const chg=[['연봉','p'],['영입','s'],['운영','o']].filter(([,k])=>D[k]).map(([l,k])=>`${l} ${sg(D[k])}`).join(' · ')||'변경 없음';
  // Round the handle positions once so the three segments total 100%.
  const pp=pc(p), right=pc(p+s), ps=right-pp, po=d.pool?100-right:0;
  return {x1:p/T*100,x2:(p+s)/T*100,pp,ps,po,a:{p:m(d.A.p+D.p),s:m(d.A.s+D.s),o:m(d.A.o+D.o)},l:{p:m(d.L.p+D.p),s:m(d.L.s+D.s),o:m(d.L.o+D.o)},hint,chg,cap,
    lt:`연봉 ${pp}% (${money(p)}) · 영입 ${ps}%`, rt:`운영 ${po}% (${money(o)}) · 영입 ${ps}%`}; }
function b3PopBtn(){ return b3On()&&b3Of(G.user)?`<button type="button" class="btn small b3adj" data-a="b3pop" aria-haspopup="dialog" aria-expanded="false">예산 조정 ▾</button>`:''; }
/* The sliders step by 1% of the original positive balances. A deficit
   can fall between those steps. Offer the exact amount covered by the
   same allowable split. No changes to the ledger until confirmation. */
function b3BarGap(d,p,o){
  const deficit=(k,next)=>Math.max(0,-(d.L[k]+next-d[k]));
  return deficit('o',o)+deficit('p',p)+deficit('s',d.pool-p-o);
}
function b3CoverSplit(d){
  const L={...d.L};
  const move=(from,to,max=Infinity)=>{
    const amount=Math.max(0,Math.min(L[from],-L[to],max));
    L[from]-=amount; L[to]+=amount;
    return amount;
  };
  // The operating range already excludes any shortfall in signing
  // capacity. Only use uncommitted room and respect the owner's limit.
  const limit=d.oHi-d.o, fromS=move('s','o',limit);
  move('p','o',limit-fromS);
  move('s','p'); move('p','s');
  const back=d.o-d.oLo, toP=move('o','p',back);
  move('o','s',back-toP);
  const fit=b3SplitFit(d,d.p+L.p-d.L.p,d.o+L.o-d.L.o);
  if(fit.p===d.p&&fit.o===d.o)return null;
  return {...fit,rest:b3BarGap(d,fit.p,fit.o)};
}
/* panel body; numbers, handle positions and zones are painted by b3BarPaint right after it is placed */
function b3PopHtml(d=b3BarData(),forOffer=false){ if(!d)return '';
  const short=b3BarGap(d,d.p,d.o), fill=short&&!forOffer?b3CoverSplit(d):null;
  const help=forOffer?'확인하면 실제 예산만 조정합니다. 선수에게 조건을 제시하지 않습니다.':
    '확인을 눌러야 바뀝니다. 쓴 돈·계약한 연봉 아래로는 못 줄입니다.';
  const tip=`세 예산의 남은 돈을 한 덩어리로 보고 막대의 두 손잡이로 1%씩 나눕니다(FM 급료·영입 예산 조정처럼). 이미 쓰거나 계약한 돈 아래로는 줄일 수 없습니다. 연봉과 영입은 자유롭게 오갑니다. ${d.free?'독립구단은 세 예산이 모두 구단 자체 돈이라 운영비도 승인·횟수 제한 없이 나눕니다.':`${d.cx?`운영비를 늘리거나 줄이려면 구단주 승인이 필요합니다(횟수 제한 없음, 한 번에 최대 ${money(d.cx.mc)}). `:''}운영비로 더 돌리는 돈(연봉에서 오든 영입에서 오든)은 구단주 승인이 필요하고 영입 예산 기준의 ${Math.round(B3_MO_R*100)}%(${money(d.cap)})까지만 됩니다. 구단주 신뢰가 ${B3_MO_TR} 미만이면 거절되고, 돌려 쓰면 결산 때 구단주 신뢰가 조금 떨어집니다. 운영비에서 영입·연봉으로는 돌린 만큼만 되돌릴 수 있습니다. 빗금 친 곳은 오른쪽 손잡이가 갈 수 없는 곳입니다.`} 결산 때 남은 운영비의 ${Math.round(B3_CARRY*100)}%는 다음 해 영입 예산으로 넘어가고, 넘겨 쓴 영입·연봉 예산은 다음 해 같은 예산에서 깎이며 구단주 신뢰가 떨어집니다. 모기업 구단의 운영비 초과는 실제 프로야구처럼 결산 때 모기업이 메워 주고 다음 해에 깎지 않습니다(단장 재량분보다 크게 넘기면 구단주 신뢰는 떨어집니다).`;
  const h=(k,lab)=>`<div class="b3h b3h-${k}" role="slider" tabindex="0" data-b3h="${k}" aria-label="${lab}"></div>`, row=(k,l)=>`<tr><th scope="row"><i class="b3sw b3sw-${k}"></i>${l}</th><td class="num" data-b3="a${k}"></td><td class="num" data-b3="l${k}"></td></tr>`;
  return `<div class="b3pop" role="dialog" aria-label="예산 조정"><div class="b3pop-h"><b>예산 조정</b><span class="small muted">조정 전 여유분 ${money(d.pool)}${moneyRealOn()?' · 2026년 가치':''}</span><button type="button" class="hi-i" data-tip="${esc(tip)}" aria-label="예산 나누기 규칙">i</button></div>
    <div class="b3bar" data-b3bar="${esc(JSON.stringify(d))}"><div class="b3bl"><span class="b3l b3l-p"><i></i>연봉 <b class="num" data-b3="pp"></b></span><span class="b3l b3l-s"><i></i>영입 <b class="num" data-b3="ps"></b></span><span class="b3l b3l-o"><i></i>운영 <b class="num" data-b3="po"></b></span></div>
    <div class="b3track"><div class="b3seg b3-p"></div><div class="b3seg b3-s"></div><div class="b3seg b3-o"></div><i class="b3no b3no-a"></i><i class="b3no b3no-b"></i>${h('l','연봉과 영입 경계')}${h('r','영입과 운영 경계')}</div>
    <table class="b3pt"><thead><tr><th></th><th>총예산</th><th>조정 후 남음</th></tr></thead><tbody>${row('p','연봉')}${row('s','영입')}${row('o','운영')}</tbody></table>
    ${short&&!forOffer?`<div class="fin-cover">${fill?'<button type="button" class="btn small" data-b3pop="fill">부족분 맞추기</button>':''}
      <span role="status" data-b3="gap"></span></div>`:''}
    <p class="small b3chg" aria-live="polite"><b data-b3="chg"></b> <span class="b3hint" data-b3="hint"></span></p><p class="small b3cap" data-b3="cap"></p>
    <p class="small muted b3rule keep">${help}</p></div>
    <div class="b3pop-b"><button type="button" class="btn small" data-b3pop="cancel">취소</button><button type="button" class="btn small primary" data-b3pop="ok">확인</button></div></div>`; }
/* 12-06o 운영비 내역: why 운영비 is short. Budget = running costs projected when the year's budget was set + discretionary money (+ owner grant, 영입→운영 move);
   used = the same lines now. Per line: at budget time / now / change, this season and last season (b3last.oL). Income never enters 운영비 (it goes to settlement cash) */
function b3OpsDetail(r3,t,usage){ if(!b3MeRun(G.user))return ''; const now=Object.fromEntries(usage.lines);
  const m=v=>v<0?'-'+money(-v):money(v), dm=v=>!v?'-':(v>0?'+':'-')+money(Math.abs(v));
  const tbl=(L0,L1,P,used,cap)=>{ const ks=[...new Set([...Object.keys(L1||{}),...Object.keys(L0||{})])].sort((a,b)=>Math.abs((L1[b]||0)-(L0?L0[b]||0:0))-Math.abs((L1[a]||0)-(L0?L0[a]||0:0))||(L1[b]||0)-(L1[a]||0));
    const rows=ks.map(k=>{ const a=L0?L0[k]||0:null, b=L1[k]||0, d=a==null?null:b-a; return `<tr><th scope="row">${esc(k)}</th><td class="num">${a==null?'-':m(a)}</td><td class="num">${m(b)}</td><td class="num ${d>0?'bad':d<0?'good':''}">${d==null?'-':dm(d)}</td></tr>`; }).join('');
    const add=[['재량 여유',P.D],['추가 수입 반영',P.rev],['구단주 추가 지원',P.gO],['영입 예산에서 옮김',P.mo],['작년 초과 삭감',-(P.cutO||0)]].filter(x=>x[1]).map(([l,v])=>`<tr><th scope="row">${l}</th><td class="num" colspan="3">${dm(v)}</td></tr>`).join('');
    const a=Math.round(P.base+P.D+(P.rev||0)+(P.gO||0)+(P.mo||0)-(P.cutO||0)), left=a-used;
    return `<table class="b3t b3ot"><caption class="small muted">${cap}</caption><thead><tr><th>항목</th><th>편성 때</th><th>지금</th><th>차이</th></tr></thead><tbody>${rows}</tbody><tbody class="b3o-sum"><tr><th scope="row">편성 때 예상 운영비</th><td class="num" colspan="3">${m(P.base)}</td></tr>${add}<tr><th scope="row">운영비 예산</th><td class="num" colspan="3">${m(a)}</td></tr><tr><th scope="row">사용</th><td class="num" colspan="3">${m(used)}</td></tr><tr><th scope="row">남음</th><td class="num ${left<0?'bad':'good'}" colspan="3"><b>${m(left)}</b></td></tr></tbody></table>`; };
  const o=b3Row(G.user,'o'); const cur=tbl(r3.oL||null,now,{base:b3OpsBase(G.user,r3),D:r3.D,rev:b3Revenue(G.user,r3)?.credit,gO:r3.gO,mo:r3.mo,cutO:r3.cutO},o.u,`${r3.fy}시즌 · 지금은 이미 쓴 돈 + 결산까지 남은 고정비`);
  const L=t.b3last&&t.b3last.y===r3.fy-1&&t.b3last.oL&&t.b3last.oP?t.b3last:null; const last=L?tbl(L.oL0||null,L.oL,L.oP,L.o.u,`${L.y}시즌 결산 · ${L.o.left<0?`초과 ${money(-L.o.left)}${L.covO?'(모기업이 메움)':''}`:`남음 ${money(L.o.left)}(${L.cvX>0?`쓰지 않은 코치 빈자리 예산 ${money(L.cvX)}을 뺀 나머지의 `:''}40%는 다음 해 영입 예산으로)`}`):'';
  return `<details class="mfold b3od"><summary>운영비 내역</summary>
    <div class="fin-ops-body">
      ${finChoices('finOpsMode',[['spent','사용·예정'],['compare','편성 때와 비교']],'spent','운영비 내역 기준')}
      <div class="b3od-in">
        <div data-fin-ops="spent">${finOpsBreakdown(usage)}</div>
        <div data-fin-ops="compare" hidden>
          <p class="fin-caption">운영비 예산은 편성할 때 예상한 고정비와 추가로 쓸 수 있는 돈을 합친 금액입니다. 새 코치 계약, 행사, 연수로 비용이 늘면 여유가 줄어듭니다. 입장 수입과 스폰서 수입은 결산에 반영합니다.</p>
          ${cur}${last}
        </div>
      </div>
    </div>
  </details>`;
}
function bspCardsOld(home){ const s=budgetSplit(), B=s.buy, P=s.pay, O=s.ops;
  const bar=(v,mx,bad,mk)=>`<i class="bsp-bar"><em class="${bad?'bad':''}" style="width:${clamp(v/Math.max(1,mx)*100,0,100).toFixed(1)}%"></em>${mk!=null?`<u style="left:${clamp(mk/Math.max(1,mx)*100,0,100).toFixed(1)}%"></u>`:''}</i>`;
  const card=(h,big,bad,rows,b,note)=>`<div class="bsp-c"><span class="bsp-h">${h}</span><b class="bsp-big ${bad?'bad':''}">${big}</b>${b}<div class="bsp-rs">${rows.slice(0,home?1:9).map(([k,v])=>`<div class="bsp-r"><span>${k}</span><b>${v}</b></div>`).join('')}</div>${home||!note?'':`<p class="small muted">${note}</p>`}</div>`;
  const c1=card('영입 가능액',money(B.avail),false,[['이번 시즌 지출',money(B.spent)],...(s.indie?[['자금원','보유 현금만']]:[['보유 현금',money(B.cash)],['구단주 지원 여유',money(B.room)]])],bar(B.spent,B.spent+B.avail),
    `트레이드 현금, FA 계약금·보상금, 2차 드래프트 양도금처럼 한 번에 나가는 돈입니다. ${s.indie?'독립구단은 모기업 지원이 없어 보유 현금만 씁니다(트레이드 약정분·결산 때 낼 신구장 분담금 제외).':'모기업 구단은 보유 현금에 구단주 지원 목표 안의 여유를 더합니다. 목표를 넘겨 쓴 돈과 결산 때 구단 현금으로 메울 적자는 미리 뺍니다(계약금·보상금처럼 결산 때 나가는 돈도 쓰는 즉시 줄어듭니다).'} 시설 공사·구단 버스도 이 돈에서 나갑니다.`);
  const c2=card('연봉 상한까지',P.capLeft>=0?money(P.capLeft):`상한 초과 ${money(-P.capLeft)}`,P.capLeft<0,[['예산 여유',`<span class="${P.room<0?'bad':''}">${P.room<0?'-'+money(-P.room):money(P.room)}</span>`],['이번 시즌 연봉 지출',money(P.spent)],...(P.floor?[['하한까지 부족',P.floorGap?`<span class="bad">${money(P.floorGap)}</span>`:'없음']]:[]),['외국인 배정 남음',money(P.fRoom)]],bar(P.pay,P.cap,P.capLeft<0,P.floor||null),
    `큰 숫자는 규정상 한도입니다. 국내 선수 연봉 총액(상위 40명) ${money(P.pay)}이 경쟁균형세 상한 ${money(P.cap)}까지 남은 금액입니다${P.floor?`. 하한 ${money(P.floor)}에 못 미치면 발전기금을 냅니다`:''}. 돈이 있다는 뜻은 아닙니다. 예산 여유는 ${s.indie?'적자 없이 더 쓸 수 있는 연봉입니다(독립구단은 연봉도 보유 현금에서 나갑니다)':'구단주 지원 목표 안에서 더 쓸 수 있는 연봉입니다'}. 외국인 연봉은 국내 연봉 상한에서 제외합니다. 배정액은 연봉 예상액이며 등록 한도와 별개입니다.`);
  const c3=card('운영 예산',money(O.left),O.left<0,[['이번 시즌 지출',money(O.spent)],['올해 예산',money(O.budget)]],bar(O.spent,O.budget,O.spent>O.budget),
    '감독·코치·스카우트·의료·시설 유지·마케팅·팬 이벤트 비용입니다. 올해 예상 지출에 이미 포함돼 있습니다.');
  const bw=(()=>{ try{ const B0=budget(); return B0.sweepEst>0&&(period()!=='off'||!(G.last&&G.last.y>=G.year))?B0.sweepEst:0; }catch(e){ return 0; } })(); /* owner 11-26: projected season-end reserve sweep, warned before it happens (cafe 카르텔: 83억 swept by surprise) */
  const swN=bw?`<p class="note warn small bsp-sw" role="status"><b>결산 회수 예정 ${money(bw)}</b> · 지금 그대로면 시즌 결산 때 쓰지 않고 쌓인 현금 중 이만큼을 모기업이 회수합니다(유보금 상한을 넘은 몫의 ${Math.round(RES_RATE*100)}%, 상한의 두 배를 넘은 몫은 ${Math.round((RES_RATE+RES_HI_R)*100)}%). 결산 전에 영입·시설 공사 등에 쓰면 회수액이 줄어듭니다.</p>`:'';
  return `<div class="bsp ${home?'bsp-home':''}">${c1}${c2}${c3}</div>${home?'':swN}<p class="small muted bsp-n">${s.indie?'영입 가능액과 예산 여유는 같은 현금을 씁니다. 한쪽을 쓰면 다른 쪽도 줄어듭니다. 연봉 상한의 잔여액은 보유 현금이 아닙니다.':'예산 여유 = 올해 예상 수입 + 구단주 지원 목표 - 올해 예상 지출. 0보다 크면 영입 가능액에 더해지고, 0보다 작으면 예산 목표를 넘긴 상태라 넘긴 만큼 영입 가능액(보유 현금 몫)에서 빠집니다. 연봉 상한의 잔여액은 쓸 수 있는 돈과 다릅니다.'}</p>`; }
function finMonthCard(){ const L=(G.finLog||[]).filter(x=>x.y===G.year&&(x.tid??G.user)===G.user); const x=L[L.length-1]; const p=G.finSnap; const now=p&&p.y===G.year&&(p.tid??G.user)===G.user&&p.st===!!(G.last&&G.last.y>=G.year)?finSnapNow():null; /* 결산을 사이에 두면 다른 시즌 예산이라 비교하지 않는다(월간 메일과 같게, 검수 11-09y) */ /* 이직하면 전 구단 월간 기록은 쓰지 않는다(검수 11-09h) */ const dr=now?now.room-p.room:null;
  const lk=!!(G.bLocks&&G.bLocks[G.user]&&G.bLocks[G.user].fy===sponSeason()); /* 확정 예산: 수입 전망이 늘어도 예산 여유는 그대로(검수 11-08) */
  const row=z=>{ const neu=lk&&z.kind==='수입'; return `<div class="tsb-r"><span>${z.kind} · ${esc(z.l)}${neu?' <i class="muted">전망</i>':''}</span><span>${money(z.v0)} → ${money(z.v1)} <b class="${neu?'muted':z.eff>=0?'good':'bad'}">${z.eff>=0?'+':''}${money(z.eff)}</b></span></div>`; };
  if(!x&&dr==null)return '';
  const xr=x?x.room1-x.room0:0;
  return `<section class="card"><div class="row between"><h2 class="sec">예산 여유가 바뀐 이유</h2><span class="small muted">재무팀 월간 보고</span></div>
    ${x?`<p><b>${x.m}월</b> ${money(x.room0)} → <b class="${xr>=0?'good':'bad'}">${money(x.room1)}</b> (${xr>=0?'+':''}${money(xr)})</p>${x.top.length?`<div class="tsbox">${x.top.slice(0,5).map(row).join('')}</div>`:'<p class="small muted">크게 바뀐 항목이 없었습니다.</p>'}`:''}
    ${dr!=null&&Math.abs(dr)>=50?`<p class="small muted">${dsh(p.d)} 이후 ${dr>=0?'+':''}${money(dr)} 더 바뀌었습니다.</p>`:''}
    </section>`; }
/* 예산 여유 계산식: 화면에 보이는 항목을 더하면 정확히 예산 여유가 되게(플레이 테스트 3차: 표시 -16.25억 vs 손으로 계산 -1.8억) */
function roomFormula(b){ const IL=Math.round(b.lockI), G2=b.indie?0:Math.round(b.goalSup), C=Math.round(b.selfCL||0), E=Math.round(b.E), R=IL+G2+C-E;
  return `예산 여유 = ${b.indie?'올해 예상 수입':'확정 예상 수입'} ${money(IL)}${b.indie?'':` + 구단주 지원 목표 ${money(G2)}`}${C?` + 보유 현금 보전 ${money(C)}`:''} - 올해 예상 지출 ${money(E)} = <b>${money(R)}</b>${!b.indie&&Math.round(b.extra)?` (시즌 중 늘거나 준 수입 ${b.extra>0?'+':''}${money(b.extra)}은 넣지 않음)`:''}`; }
function finReturnRows(b){const ind=!!(team(G.user)||{}).indie;return [[ind?'투자사 흑자 배당 예상':'모기업 흑자 조정 예상',b.backEst],['모기업 유보금 회수 예상',b.sweepEst],[ind?'투자사 배당 예상(운영 준비금을 넘는 현금의 일부)':'투자사 추가 배당 예상',b.divEst]].filter(x=>x[1]>0);}
function budgetCards(){ const b=budget(); const t=team(G.user); const m=G.mgr[G.user];
  const total=Math.max(b.E,b.I+b.cap+Math.max(0,b.cash))*1.04; const w=v=>Math.max(0,v/total*100).toFixed(2)+'%';
  const segs=[['in',b.I,'예상 수입'],['sup',Math.min(b.goalSup,b.cap),'지원(목표 안)'],['sup2',Math.max(0,b.cap-b.goalSup),'지원(목표 초과)'],['cash',Math.max(0,b.cash),'보유 현금']];
  const big=b.roomGoal>=0?`<b class="ok">${money(b.roomGoal)}</b>`:`<b class="bad">목표 초과 ${money(-b.roomGoal)}</b>`;
  const supTxt=b.indie?'독립구단이라 모기업 지원이 없습니다. 수입 안에서 운영해야 하고, 모자라면 보유 현금이 줄어듭니다.'
    :`모기업이 적자를 <b>${money(b.cap)}</b>까지 메워 줍니다(구단주 신뢰 ${ownerTrustText(b.trust)}에 비례). 구단주 목표는 ${b.grant?`기본 한도의 ${Math.round((b.goalFrac??.5)*100)}%에 추가 지원 ${money(b.grant)}을 더한 <b>${money(b.goalSup)}</b>`:`한도의 <b>${Math.round((b.goalFrac??.5)*100)}%(${money(b.goalSup)})</b>`} 이하만 쓰는 것입니다. 많이 받을수록 구단주 평가가 깎입니다.`;
  const yb=fStayOf(G.user).filter(p=>p.foreign==='용병'); const as=fStayOf(G.user).filter(p=>p.foreign==='아시아');
  const mm=(G.mmarket||[]).map(x=>x.sal); const pay=m&&!m.interim&&!mgrDone(m)?mgrSevPay(m).pay:0;
  const row=(l,v,max,cls)=>`<div class="bud-r"><span>${l}</span><i><em class="${cls||''}" style="width:${Math.min(100,v/max*100).toFixed(1)}%"></em></i><b>${money(v)}</b></div>`;
  const hqUp=FACI.hq.up[facXLv(G.user,'hq')];
  const emax=Math.max(...b.exp.map(x=>x[1]),1), imax=Math.max(...b.inc.map(x=>x[1]),1);
  return `<section class="card budc"><div class="row between"><span class="eyebrow">${G.last&&G.last.y>=G.year?G.year+1:G.year} 예산 · ${dmd(finYearEnd())} 결산까지 연간 예상</span><span class="small muted">보유 현금 ${money(b.cash)}</span></div>
    <div class="bud-big"><span>${b.indie?'적자까지의 여유':'구단주 목표 대비 여유'}</span>${big}</div>
    <div class="bud-bar">${segs.map(([k,v,l])=>v>0?`<span class="sg ${k}" style="width:${w(v)}" title="${l} ${money(v)}"></span>`:'').join('')}<span class="mk" style="left:${w(b.E)}"><i>예상 지출 ${money(b.E)}</i></span></div>
    <div class="bud-lg">${segs.map(([k,v,l])=>v>0?`<span><i class="${k}"></i>${l} ${money(v)}</span>`:'').join('')}</div>
    <div class="bud-t"><div><span>예상 수입</span><b>${money(b.I)}</b></div><div><span>예상 지출</span><b>${money(b.E)}</b></div><div><span>모기업 지원 예상${finSupZeroTip(b)?' '+hiI(finSupZeroTip(b)):''}</span><b class="${!b.indie&&b.support>b.goalSup?'bad':''}">${b.indie?'없음':money(b.support)}</b>${b.indie?'':`<em>한도 ${money(b.cap)}${(()=>{ const a=austOn(team(G.user)); return a&&a.d?` · ${austTxt(a)}(${a.y1}년까지)`:''; })()}</em>`}</div><div><span>결산 후 예상 현금</span><b class="${b.endCash<0?'bad':''}">${money(b.endCash)}</b></div></div>
    ${finReturnRows(b).length?`<div class="bud-t">${finReturnRows(b).map(([l,v])=>`<div><span>${l}</span><b>${money(v)}</b></div>`).join('')}</div><p class="small muted">${FIN_RET_NOTE}</p>`:''}
    ${finAidNote(b)}
    ${b.postEar?`<p class="small keep">포스팅 보강 자금 ${money(b.postEar)}만큼 유보금 상한이 늘어납니다.</p>`:''}
    <p class="small expl">${roomFormula(b)}</p>
    ${b.exp.some(r=>r[0]==='계약 옵션(예상)')?'<p class="small muted">계약 옵션(예상)은 계약 적용 시즌에 조건을 달성할 경우를 대비한 예산입니다. 계약 즉시 현금으로 지급한 금액이 아니며, 이전 시즌 기록으로 새 계약의 옵션을 지급하지 않습니다.</p>':''}
    <p class="small expl">${supTxt}</p>
    <p class="small expl"><b>추가 운영비</b> · ${finRevenueText(b3Revenue(G.user,t.b3,b))||'편성된 예산에서 올해 지출을 뺀 금액입니다.'} 모기업 지원 목표는 별도로 정합니다.</p>
    <p class="small muted">자금이 마이너스가 되면 구단주 신뢰가 크게 떨어집니다. 올해 예산의 ‘남음’에서 항목별로 쓸 수 있는 돈을 확인하세요. 결산 전망은 실제 수입과 지출에 따라 달라집니다.</p></section>
  <section class="card"><h2 class="sec">용도별 한도</h2><div class="bud-u">
    <div><span class="eyebrow">외국인 선수 (${fStayOf(G.user).filter(p=>p.foreign==='용병').length}명)</span><b>${b.fUsed?`${foTotalSummary(b.fUsed,b.fCap)}`:`계약 없음 · 한도 ${usdT(b.fCap)}`}</b><i class="bar"><em style="width:${Math.min(100,b.fUsed/b.fCap*100)}%"></em></i><span class="small muted">${b.fUsed>b.fCap?'한도 초과':'남은 총액'} ${usdT(Math.abs(b.fCap-b.fUsed))}(${money(Math.abs(b.fCap-b.fUsed))}) · 새 계약 1명당 ${usdT(fNewCap())} 이하 · ${yb.length}/${fMaxYB(G.user)}명</span></div>
    <div><span class="eyebrow">아시아쿼터 (${asiaMax()}명)</span><b>${as.length?`${usdT(b.aUsed)}`:'비어 있음'}</b><span class="small muted">1명당 ${Math.round(mvAdj(asiaCap())/USD)}만 달러 이하</span></div>
    <div><span class="eyebrow">감독</span><b>${m?`${esc(m.name)} 연 ${money(m.sal)}`:'빈자리'}</b><span class="small muted">${m&&!m.interim?`잔여 ${Math.max(0,m.yrs)}년 · 경질하면 정산금 ${money(pay)}`:'감독대행 체제'}${mm.length?` · 후보 연봉 ${money(Math.min(...mm))}~${money(Math.max(...mm))}`:''}</span></div>
    <div><span class="eyebrow">상위 40명 산정액 · 샐러리캡${finCapPending(sponSeason())?'(잠정)':''}</span><b>${money(b.ci.pay)} / ${money(b.ci.cap)}</b><i class="bar"><em class="${b.ci.over?'bad':''}" style="width:${Math.min(100,b.ci.pay/b.ci.cap*100)}%"></em></i><span class="small muted">${esc(capStateTxt(b.ci.pay))} ${hiI(capRuleTxt())}</span>${sponSeason()>=2027?`<span class="small keep">${finFloorText(b.levies,b.ci.floor)}</span>`:''}</div>
  </div><p class="small muted">한도는 계약 규정입니다. 국내 FA는 첫해 연봉·계약금·보상금을 이적자금에서 뺍니다. 연봉 한도는 상위 40명 산정액을 기준으로 확인합니다. 상한을 넘기면 별도 제재가 있습니다.</p></section>
  <section class="card"><h2 class="sec">어디에 쓰고 어디서 버나</h2><div class="eyebrow">연간 예상 지출</div>${[...b.exp].sort((x,y)=>y[1]-x[1]).map(x=>row(x[0],x[1],emax,'ex')).join('')}${hqUp?`<p class="small muted">훈련 시설 유지비에 스카우트 본부 포함 · 연 ${money(hqUp)}</p>`:''}
    <div class="eyebrow">수입 (연간 예상${b.inc.some(x=>/포스트시즌 배당/.test(x[0]))?', 포스트시즌 배당 포함':', 포스트시즌 배당 제외'})</div>${b.inc.map(x=>row(x[0],x[1],imax,'in')).join('')}${(()=>{ const S=G.spend||{}, v=(S.stad||0)+(S.facB||0), o=S.opsP||0, gi=typeof grantCashIn==='function'?grantCashIn():0; return (gi>0?`<p class="small">구단주 적자 보전금(재정 적자 메우기 승인, 보유 현금에 바로 들어감, 위 수입과 결산 수입에는 넣지 않음): <b class="num good">+${money(Math.round(gi))}</b></p>`:'')+(v>0?`<p class="small muted">시설·구장 공사비(보유 현금에서 낸 투자, 위 지출과 결산 비용에는 넣지 않음): <b class="num">${money(Math.round(v))}</b></p>`:'')+(o>0?`<p class="small muted">보유 현금에서 바로 낸 지출(보조금 반환·지역 야구 교실·거부권 포기 대가 등, 위 지출과 결산 비용에는 넣지 않음): <b class="num">${money(Math.round(o))}</b></p>`:''); })()}</section>`; /* 검수 11-08: 배당 포함 여부, 현금 공사비 추적 */
}
/* PC 그래프: 0을 기준선으로 한 면적 그래프(인라인 SVG). p:1인 끝 점들은 예상이라 점선 */
/* 추이 선 그래프: 면을 채우지 않고 선과 점만. 세로 범위는 값 주변으로(0을 지나면 0선 표시), 점선은 결산까지 예상 */
function fmArea(P,col,fmt=money,Q,col2,o){ /* o.nodot: 점 없이 선만(마지막 값 표시는 남김) */ if(P.length<2){ P=[P[0],{...P[0],l:''}]; if(Q)Q=[Q[0],Q[0]]; } const V=[...P,...(Q||[])].map(p=>p.v), n=P.length;
  let hi=Math.max(...V), lo=Math.min(...V); const pad=Math.max((hi-lo)*.15,Math.abs(hi)*.05,1); hi+=pad; lo-=pad; if(lo>0&&lo<hi*.35)lo=0; if(o&&o.lo!=null)lo=o.lo; if(o&&o.hi!=null)hi=o.hi; /* 순위 그래프처럼 범위가 정해진 값(0위·11위 눈금이 생기지 않게) */ const rg=hi-lo||1;
  const dX=!Q&&P.every((p,i)=>Number.isFinite(p.d)&&(!i||p.d>P[i-1].d)) /* owner 12-11 (cafe): place points by date when every point has one, so a year of months and today/settlement do not bunch */, X=i=>dX?(P[i].d-P[0].d)/(P[n-1].d-P[0].d)*100:i/(n-1)*100, Y=v=>(hi-v)/rg*100, k=P.filter(p=>!p.p).length||1;
  const pts=(L,o)=>L.map((p,i)=>`${X(i+o).toFixed(2)},${Y(p.v).toFixed(2)}`).join(' ');
  const grid=[0,1,2,3].map(i=>lo+rg*i/3), zero=lo<0&&hi>0;
  return `<div class="fmc"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${grid.map(v=>`<line x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}" stroke="var(--line)" stroke-opacity=".6" vector-effect="non-scaling-stroke"/>`).join('')}${zero?`<line x1="0" x2="100" y1="${Y(0).toFixed(2)}" y2="${Y(0).toFixed(2)}" stroke="var(--muted)" vector-effect="non-scaling-stroke"/>`:''}<polyline points="${pts(P.slice(0,k),0)}" fill="none" stroke="${col}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${k<n?`<polyline points="${pts(P.slice(k-1),k-1)}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`:''}${Q?`<polyline points="${pts(Q,0)}" fill="none" stroke="${col2}" stroke-width="2" vector-effect="non-scaling-stroke"/>`:''}</svg>${o&&o.nodot?'':P.map((p,i)=>`<i class="fmc-p${p.p?' est':''}" style="left:${X(i).toFixed(1)}%;top:${Y(p.v).toFixed(1)}%;--c:${col}" title="${esc(p.l||'')} ${fmt(p.v)}"></i>`).join('')}${(()=>{ const p=P[k-1]; return `<span class="fmc-v" style="left:${X(k-1).toFixed(1)}%;top:${Y(p.v).toFixed(1)}%">${fmt(p.v)}</span>`; })()}${[grid[3],grid[0]].map(v=>`<span class="fmc-y" style="top:${Y(v).toFixed(1)}%">${fmt(v)}</span>`).join('')}${zero?`<span class="fmc-y" style="top:${Y(0).toFixed(1)}%">${fmt(0)}</span>`:''}${(()=>{ /* review 12-05: x labels that sit too close (오늘 + 결산 date) printed on top of each other; walk from the right and drop a label that would touch the one kept after it */ const keep=[]; let nx=1e9; for(let i=n-1;i>=0;i--){ const p=P[i]; if(!(p.l&&(n<=9||i%2===0||i===n-1)))continue; const w=String(p.l).length*2.2, last=i===n-1, L0=last?X(i)-w:X(i)-w/2, R0=last?X(i):X(i)+w/2; if(!last&&R0>nx)continue; keep.unshift(i); nx=L0-1; } return keep.map(i=>`<span class="fmc-x" style="left:${X(i).toFixed(1)}%">${esc(P[i].l)}</span>`).join(''); })()}</div>`; }
/* UI audit 12-10 #3: fmArea places labels by a character-count guess that only fits wide charts (league rank, finance, owner, data
   analysis charts printed "3/284/44/11"). After each render, measure: x labels are kept right to left (the newest one wins), y labels top
   to bottom; a label that would touch a kept one is hidden. Display only. */
function fmcDeclutter(){ try{ for(const c of document.querySelectorAll('.fmc')){ const X=[...c.querySelectorAll(':scope>.fmc-x')]; let prev=null;
    for(let i=X.length-1;i>=0;i--){ const e=X[i]; e.style.visibility=''; const r=e.getBoundingClientRect(); if(!r.width)continue; if(prev&&r.right>prev.left-4){ e.style.visibility='hidden'; continue; } prev=r; }
    const kept=[]; for(const e of c.querySelectorAll(':scope>.fmc-y,:scope>.fmc-v')){ e.style.visibility=''; const r=e.getBoundingClientRect(); if(!r.width)continue; if(e.classList.contains('fmc-y')&&kept.some(k=>r.top<k.bottom+1&&r.bottom>k.top-1&&r.left<k.right&&r.right>k.left)){ e.style.visibility='hidden'; continue; } kept.push(r); } } }catch(e){} }
function fmBar(v,mx,bad){ return `<svg class="fmd-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="6" fill="var(--panel2)"/><rect width="${clamp(v/Math.max(1,mx)*100,0,100).toFixed(1)}" height="6" fill="var(${bad?'--bad':'--good'})"/></svg>`; }
function fmBox(cls,h,big,stats,body){ return `<section class="card ${cls}"><div class="fmd-top"><div><h3 class="fmd-h">${h}</h3><b class="fmd-big">${big}</b></div>${stats.map(([k,v])=>`<div class="fmd-st"><span>${k}</span><b>${v}</b></div>`).join('')}</div>${body}</section>`; }
/* owner 12-11 (cafe, season 2040 after settlement): the cash trend drew every kept month report (G.finLog keeps 14, across seasons and
   settlements) one slot apart, so last season's flat months and this season's points bunched together. A month report (m,y) is written on
   the 1st of the next month; keep only the reports written after the latest settlement (budget year of today), one per month, in date order. */
function finLogDay(x){ return x.m===12?dnum(x.y+1,1,1):dnum(x.y,x.m+1,1); }
function finLogLen(x){ return finLogDay(x)-dnum(x.y,x.m,1); }
function finSegStart(st){ return dnum(st?G.year:G.year-1,11,1); } /* settlement is on or after 11/1's report in its season; a report written on 11/1 still belongs to the old budget */
function finSnapCur(s,st){ return !!s&&s.y===G.year&&s.st===st&&s.d>finSegStart(st)&&s.d<G.day; }
function finCashSeg(L,s,st){ const a=finSegStart(st), seen=new Map(); for(const x of L){ if(!x||!Number.isFinite(x.m)||!Number.isFinite(x.y)||!Number.isFinite(x.cash0)||!Number.isFinite(x.cash1))continue; const d=finLogDay(x); if(d<=a||d>G.day)continue; seen.set(d,x); }
  return [...seen.entries()].sort((p,q)=>p[0]-q[0]).map(e=>e[1]); }
/* PC 재정(FM 재정 화면처럼): 위 예산 세 칸, 가운데 보유 현금 추이 · 예산 여유 추이, 오른쪽 예산 칸, 아래 규정 준수 띠. 한 화면에 맞추려고 수입·지출 목록은 '수입·지출' 탭에만 둔다(UI 3단계 3-0).
   추이는 월말 재무팀 기록(G.finLog·G.finSnap)과 오늘 값, 결산 예상 현금(점선)으로 그린다 */
function finDash(sum){ const b=budget(), t=team(G.user), ci=b.ci, L=(G.finLog||[]).filter(x=>(x.tid??G.user)===G.user), s=G.finSnap&&(G.finSnap.tid??G.user)===G.user?G.finSnap:null, /* 전 구단 월간 기록은 추이에 넣지 않는다(검수 11-09h) */ last=L[L.length-1], st=!!(G.last&&G.last.y>=G.year);
  const f=G.last&&G.last.fins?G.last.fins[G.user]:null, ml=m=>((m+10)%12+1)+'월', same=!!(s&&last&&s.cash===last.cash1&&s.room===last.room1);
  const sg=v=>`<span class="${v>=0?'good':'bad'}">${v>=0?'+':''}${money(v)}</span>`;
  const C=finCashSeg(L,s,st), cash=[...(C.length?[{l:ml(C[0].m),v:C[0].cash0,d:finLogDay(C[0])-finLogLen(C[0])}]:[]),...C.map(x=>({l:x.m+'월',v:x.cash1,d:finLogDay(x)})),...(s&&!same&&finSnapCur(s,st)?[{l:dsh(s.d),v:s.cash,d:s.d}]:[]),{l:'오늘',v:t.cash,d:G.day},{l:dsh(finYearEnd())+' 결산',v:b.endCash,p:1,d:Math.max(G.day+1,finYearEnd())}];
  const room=[]; if(s&&s.y===G.year&&s.st===st){ let v=s.room,k=L.length-1; if(same){ while(k>=0&&L[k].y===s.y&&L[k].room1===v){ room.unshift({l:L[k].m+'월',v,d:finLogDay(L[k])}); v=L[k].room0; k--; } room.unshift({l:ml(L[k+1].m),v,d:finLogDay(L[k+1])-finLogLen(L[k+1])}); } else room.push({l:dsh(s.d),v,d:s.d}); } /* 결산을 사이에 두면 다른 해 예산이라 이어 그리지 않는다 */
  room.push({l:'오늘',v:b.roomGoal,d:G.day});
  const chg=last&&last.y===G.year?last.top.slice(0,5):[];
  const li=(A,c)=>{ const mx=Math.max(1,...A.map(x=>x[1])); return A.map(x=>`<div class="fmd-li"><span>${esc(x[0])}</span>${`<svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${(x[1]/mx*100).toFixed(1)}" height="8" fill="var(${c})"/></svg>`}<b>${money(x[1])}</b></div>`).join(''); };
  const R=[[finCapPending(sponSeason())?'샐러리캡(잠정)':'샐러리캡',!ci.over,ci.over?esc(capStateTxt(ci.pay)):`산정액 ${money(ci.pay)} / 상한 ${money(ci.cap)}`],
    ...(sponSeason()>=2027?[['샐러리캡 하한',!b.levies.under,finFloorText(b.levies,ci.floor)]]:[]),
    ['외국인 선수 총액',b.fUsed<=b.fCap,`${foTotalSummary(b.fUsed,b.fCap)} ${hiI(`외국인 선수 ${fStayOf(G.user).filter(p=>p.foreign==='용병').length}명 총액`)}`] /* player count restored as a tooltip (text tidy dropped it) */,
    ...(b.indie?[]:[['구단주 지원 목표',b.support<=b.goalSup,`지원 ${money(b.support)} / 목표 ${money(b.goalSup)}`]])];
  const bud=`<section class="card fmd-bud"><h3 class="fmd-h">예산</h3>
    <div class="fmd-s"><span class="fmd-k">${b.indie?'올해 예상 수지':'모기업 지원 예상'+(finSupZeroTip(b)?' '+hiI(finSupZeroTip(b)):'')}</span><b class="fmd-big ${(b.indie?b.I<b.E:b.support>b.goalSup)?'bad':''}">${money(b.indie?b.I-b.E:b.support)}</b>${b.indie?'<p>독립구단 · 모기업 지원 없음</p>':`<p>목표 ${money(b.goalSup)} · 한도 ${money(b.cap)} ${hiI(`모기업 지원 한도 ${money(b.cap)}. 목표 = ${b.grant?`기본 한도의 ${Math.round(b.goalFrac*100)}% + 추가 지원 ${money(b.grant)}`:`한도의 ${Math.round(b.goalFrac*100)}%`}`)}</p>${fmBar(b.support,b.cap,b.support>b.goalSup)}`}<p>${b.lockD!=null?dsh(b.lockD)+' 확정':'시즌 시작 때 확정'}${b.extra?` · 수입 ${b.extra>0?'+':''}${money(b.extra)}`:''} ${hiI('시즌 예산은 이 날짜 기준으로 확정됩니다. 수입 숫자는 예상보다 더 들어온(또는 덜 들어온) 금액입니다.')}</p></div>
    <div class="fmd-s"><span class="fmd-k">상위 40명 산정액 (${finCapPending(sponSeason())?'잠정 ':''}샐러리캡)</span><b>${money(ci.pay)} / ${money(ci.cap)}</b>${fmBar(ci.pay,ci.cap,ci.over)}<p>${esc(capStateTxt(ci.pay))} ${hiI(capRuleTxt())}</p>${franLine()}</div>
    <div class="fmd-s"><span class="fmd-k">외국인 선수 (${fStayOf(G.user).filter(p=>p.foreign==='용병').length}명)</span><b>${b.fUsed?`${foTotalSummary(b.fUsed,b.fCap)}`:`계약 없음 · 한도 ${usdT(b.fCap)}`}</b>${fmBar(b.fUsed,b.fCap,b.fUsed>b.fCap)}<p>${b.fUsed>b.fCap?'총액 초과':'총액 여유'} ${money(Math.abs(b.fCap-b.fUsed))}${b.aUsed?` · 아시아쿼터 ${usdT(b.aUsed)}`:''}</p></div>
    <div class="fmd-s"><span class="fmd-k">마케팅 예산</span>${period()==='pre'?marketingBody():`<b>${money(G.marketing)}</b><p>개막 전에만 변경 가능</p>`}</div>
    <div class="fmd-s"><span class="fmd-k">재정 관리</span><div class="fmd-acts"><button class="btn small" data-a="go" data-v="club:owner">구단주 요청</button><button class="btn small" data-a="itab" data-v="fin:flow">수입·지출</button><button class="btn small" data-a="itab" data-v="fin:lim">한도·캡</button><button class="btn small" data-a="itab" data-v="fin:star">선수 홍보</button></div></div></section>`;
  return `<div class="fmd fin-d">${sum?sum.replace('class="card bsp-sec"','class="card bsp-sec fmd-sum"'):''}${fmBox('fmd-cash','보유 현금',`<span class="${t.cash<0?'bad':''}">${money(t.cash)}</span>`,[['결산 후 예상 현금',money(b.endCash)],...(loanDebt(G.user)>0?[['대출 잔액',money(loanDebt(G.user))]]:[]),...finReturnRows(b).map(([l,v])=>[l,money(v)]),...(b.postEar?[['포스팅 보호액',money(b.postEar)]]:[]),['결산일',dmd(finYearEnd())],['지난 결산 후 현금',Number.isFinite(f?.cash)?money(f.cash):'기록 없음']],fmArea(cash,'var(--team-hi)')+'<p class="fmd-note">점선: 결산까지 예상</p>')}
    ${fmBox('fmd-room',b.indie?'적자까지의 여유':'구단주 목표 대비 여유',`<span class="${b.roomGoal<0?'bad':''}">${money(b.roomGoal)}</span>`,[['올해 예상 수지',sg(b.I-b.E)],['모기업 지원 예상',b.indie?'없음':money(b.support)],...(b.relief>0?[[b.indie?'투자사 증자':'지원 중 부채 정리',money(b.relief)]]:[]),['지난 시즌 순이익',Number.isFinite(f?.net)?sg(f.net):'기록 없음']],`<p class="fmd-note tipme">${roomFormula(b)}</p><div class="fmd-row">${fmArea(room,'var(--warn)')}<div class="fmd-chg"><span class="fmd-k">${chg.length?last.m+'월에 바뀐 항목':'바뀐 항목'}</span>${chg.map(z=>`<div class="fmd-li2"><span>${z.kind} · ${esc(z.l)}</span>${sg(z.eff)}</div>`).join('')||'<p class="fmd-note">월말 재무팀 보고가 오면 예산 여유를 바꾼 항목이 여기에 쌓입니다.</p>'}</div></div>`)}
    ${bud}<section class="card fmd-rule"><h3 class="fmd-h">규정 준수</h3><div class="fmd-rl">${R.map(([l,ok,d])=>`<div class="${ok?'ok':'ng'}"><b>${l} <span class="pill ${ok?'good':'bad'}">${ok?'준수':/하한/.test(l)?'미달':'초과'}</span></b><p>${d}</p></div>`).join('')}</div></section></div>`; }
function fBudgetTag(cost){
  const b=budget();
  if(!b.fR)return `<span class="pill" title="요구액을 남은 경기 비율로 계산합니다. 실제 보장액은 협상에서 정합니다.">잔여분 ${money(cost)}</span>`;
  const extra=Math.max(0,cost-b.fRoom);
  return `<span class="pill ${extra?'warn':'good'}" title="${esc('요구액 기준입니다. '+foBudgetExplain())}">${extra?'배정 초과 '+money(extra):'배정 예산 안'}</span>`;
}
function budgetTag(cost){ const b=budget(); if(b.roomGoal>=cost)return `<span class="pill good">올해 부담 ${money(cost)} · 예산 안</span>`; if(b.roomCap>=cost||b.roomMax>=cost)return `<span class="pill warn">올해 부담 ${money(cost)} · 구단주 목표 초과</span>`; return `<span class="pill bad">올해 부담 ${money(cost)} · 자금 부족</span>`; }


/* ===== 향후 연봉표(OOTP Salaries 참고): 우리 국내 선수의 시즌별 계약 연봉. FA·다년계약은 남은 기간 동안 같은 연봉(+계약금 안분),
   다년계약 연장(extNext)은 지금 계약이 끝난 다음 시즌부터, 매년 협상하는 보류 선수는 '협상'으로 따로 센다. 상한(경쟁균형세) 대비 보장액 막대 */
/* payFutureRows moved to the engine (19b_fin_report) so commitments and tests share it */
function payFutureView(){ const tid=G.user; const {Y,rows}=payFutureRows(tid); const cap=y=>capOf(y), sumY=y=>rows.reduce((t,r)=>t+(r.neg&&y!==Y[0]?0:(r.v[y]||0)),0) /* 올(첫) 시즌은 전원 연봉이 정해져 있다 */, negN=y=>rows.filter(r=>r.neg&&!(y in r.v)).length, expN=y=>rows.filter(r=>!r.neg&&!(y in r.v)&&r.lastY<y).length;
  const bars=Y.map(y=>{ const g=sumY(y), c=cap(y); return `<div class="pf-bar"><span>${y}</span><p class="fx-bar"><i style="width:${(Number.isFinite(c)&&c>0?Math.min(100,g/c*100):0).toFixed(1)}%"></i></p><b class="num">${money(g)}</b><em class="small muted">${Number.isFinite(c)&&c>0?'상한 '+money(c):'상한 정보 없음'}</em></div>`; }).join('');
  const eligible=rows.filter(r=>!r.neg||r.p.sal>=100),shown=eligible.slice(0,40);
  const tr=shown.map(r=>`<tr class="${r.neg?'':'me'}"><td class="stk"><div class="fr-line">${avImg(r.p)}<span class="fr-nm"><button class="lnk" data-a="player" data-v="${r.p.id}">${esc(r.p.name)}</button> <span class="small muted">${posLabel(r.p)} · ${r.p.age}세</span></span></div></td>${Y.map(y=>`<td class="num">${r.v[y]!=null?moneyY(r.v[y],y):r.neg&&y>Y[0]?'<span class="small muted">협상</span>':!r.neg&&y===r.lastY+1?'<span class="small muted">만료</span>':''}</td>`).join('')}<td>${r.neg?'매년 협상':r.lastY+'년까지'}</td></tr>`).join('');
  return csec('향후 연봉',`<p class="small muted">${Y[0]}~${Y[4]} 시즌 국내 선수 연봉입니다. FA·다년계약(계약금 안분 포함)은 확정 금액이고, 그 밖의 선수는 해마다 연봉 협상으로 정해져 '협상'으로 표시합니다. 막대는 확정 금액 합계(첫 시즌은 전원 연봉)와 그해 경쟁균형세 상한입니다. 실제 상한 판정은 연봉 상위 40명 기준이라 이 막대와 다를 수 있습니다.</p><div class="pf-bars">${bars}</div><div class="tw"><table class="sqt"><thead><tr><th class="stk">선수</th>${Y.map(y=>`<th>${y}</th>`).join('')}<th>계약</th></tr></thead><tbody>${tr||`<tr><td colspan="${Y.length+2}">표시할 계약 선수가 없습니다.</td></tr>`}</tbody></table></div><p class="small muted">다음 시즌 연봉 협상 ${negN(Y[1])}명 · 계약 만료 ${expN(Y[1])}명${eligible.length>shown.length?` · 표시 ${shown.length}/${eligible.length}명`:''} · 연봉 1억 미만 협상 선수는 목록에서 뺐습니다.</p>`); }

/* ---------- 프랜차이즈 예외(래리 버드 룰) 지정: 한도·캡 탭 카드, 예산 칸 한 줄, 선수 화면 태그(카페 11-17 수딧) ---------- */
const franAmt=(q,y,nx)=>nx?salNext(q)+capBAt(q,y):q.sal+(q.capB&&q.ctT===q.team&&q.capB.until>=G.year?q.capB.a:0);
function franRuleTxt(){ return `리그 규정(2025년 9월 이사회 의결, ${FRAN_Y}시즌부터): 구단마다 한 해 1명, 그 구단 소속으로 ${FRAN_YRS}시즌 이상 등록한 국내 선수를 예외 선수로 지정하면 그 선수 보수(연봉·계약금 반영액)의 50%만 샐러리캡(경쟁균형세 상한) 산정에 넣습니다. 지정하지 않으면 가장 많이 받는 대상자로 봅니다. 지정은 개막 전과 결산 뒤 겨울에만 바꿀 수 있고, 정하면 다음 시즌에도 이어집니다. 다른 구단은 가장 많이 받는 대상자를 지정합니다.`; }
function franLine(){ if(G.unemp||Math.max(sponSeason(),G.year)<FRAN_Y)return ''; const y=sponSeason(), id=franNow(G.user), p=id!=null&&G.players[id], sel=franSelOf(G.user,y); return `<p>프랜차이즈 지정: ${p?`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button> (${money(franAmt(p,y,preSeason(y)))} 중 절반만 반영${sel&&sel.pid===p.id?'':' · 자동'})`:'대상 없음'} <button class="tc-i" data-a="go" data-v="club:cap">지정</button></p>`; }
function franCard(){ if(G.unemp)return ''; const y=sponSeason(); if(Math.max(y,G.year)<FRAN_Y)return ''; const tid=G.user, nx=preSeason(y), id=franNow(tid), cur=id!=null&&G.players[id], sel=franSelOf(tid,y), selOn=!!(sel&&cur&&sel.pid===cur.id), C=franCands(tid), lock=franLockWhy(tid);
  const rows=C.map(q=>{ const on=q.id===id, a=franAmt(q,y,nx); return `<li class="${on?'fran-on':''} fr-li">${avImg(q)}<div><b><button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button></b> <small class="muted">${posLabel(q)} · ${q.age}세</small>${on?' <span class="pill acc fran-tag">프랜차이즈 지정</span>':''}<small class="muted fran-sub">우리 구단 ${franYrs(q,tid)}시즌 · 보수 ${money(a)} → 상한 반영 <b class="num">${money(on?a*.5:a)}</b></small></div>${on&&selOn?(lock?'':'<button class="btn small" data-a="franSet" data-v="">자동으로</button>'):lock?'':`<button class="btn small${on?'':' primary'}" data-a="franSet" data-v="${q.id}">${on?'직접 지정':'지정'}</button>`}</li>`; }).join('');
  const others=G.teams.filter(t=>t.id!==tid).map(t=>{ const o=franNow(t.id), q=o!=null&&G.players[o]; return `<li><b>${esc(tshort(t.id))}</b> ${q?`<button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button> <span class="muted">${money(franAmt(q,y,nx))}</span>`:'<span class="muted">대상 없음</span>'}</li>`; }).join('');
  const edit=G.rosterSet?.y&&nx&&!lock&&typeof edrLockWhy==='function'&&!edrLockWhy();
  return `<section class="card fran-card"><div class="row between wrapr"><h2 class="sec">프랜차이즈 지정 ${hiI(franRuleTxt())}</h2>${edit?'<button class="btn small" data-a="edtFran">구단 경력 편집</button>':''}<span class="pill ${cur?'acc':''}">${y}시즌 · ${cur?`${esc(cur.name)} · ${selOn?'직접 지정':'자동'}`:'대상 없음'}</span></div>
    <p class="fran-guide"><b>래리 버드 룰</b> · 우리 구단 1군에 ${FRAN_YRS}시즌 이상 등록한 국내 선수 한 명은 보수의 50%만 샐러리캡에 반영합니다. 직접 고르지 않으면 대상자 중 보수가 가장 높은 선수를 지정합니다.</p>
    ${cur?`<p class="fran-guide">${esc(cur.name)} · 보수 ${money(franAmt(cur,y,nx))} 중 <b>${money(franAmt(cur,y,nx)*.5)}</b>을 샐러리캡에 반영합니다.</p>`:''}${lock?`<p class="fran-guide">${esc(lock)}</p>`:''}
    ${C.length?`<ul class="fran-l">${rows}</ul>`:`<p class="fran-guide">현재 지정할 수 있는 국내 선수가 없습니다.${edit?` 구단 경력 편집에서 ${G.rosterSet.y-1}년까지의 1군 시즌 수를 확인하세요.`:G.rosterSet?` 새 게임용 로스터에서 1군 연도별 기록의 그해 구단을 확인하세요. 일부 연도만 있다면 선수 → 계약·병역 → 현 구단 1군 시즌에 합계를 적을 수 있습니다.`:''}</p>`}
    <details class="fran-oth"><summary class="small">다른 구단 지정</summary><ul class="small fran-ul">${others}</ul></details></section>`; }
/* 선수 화면 태그와 설명(같은 판정 franNow) */
function franTag(p){ if(!p||p.team==null||p.foreign||Math.max(sponSeason(),G.year)<FRAN_Y)return ''; return franNow(p.team)===p.id?`<span class="pill acc fran-tag" title="${esc(`프랜차이즈 예외 선수: 보수의 절반만 ${tshort(p.team)} 샐러리캡에 들어갑니다`)}">프랜차이즈 지정</span>`:''; }
function franCapTxt(p){ if(!p||p.team==null||p.foreign)return ''; if(isRookie(p))return '신인이라 제외'; { const mt=milCapTxt(p); if(mt)return esc(mt); } /* cafe 12-17 78원: service = out of the cap, as capInfo counts */ if(Math.max(sponSeason(),G.year)<FRAN_Y)return '포함'; const tid=p.team, on=franNow(tid)===p.id, ok=franOk(p,tid), mine=tid===G.user&&!G.unemp, lock=mine?franLockWhy(tid):'x';
  return on?`포함 · <b>프랜차이즈 지정</b>(절반만 반영)${mine&&!lock&&franSelOf(tid,sponSeason())?' <button class="tc-i" data-a="franSet" data-v="">자동으로</button>':''}`:`포함${ok?` · 프랜차이즈 예외 대상(소속 ${franYrs(p,tid)}시즌)${mine&&!lock?` <button class="tc-i" data-a="franSet" data-v="${p.id}">프랜차이즈 지정</button>`:''}`:''}`; }
