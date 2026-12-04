/* ---------- 재정 탭 ---------- */
function moneyView(){
  const t=team(G.user); const ci=capInfo(G.user);
  const lme=G.last?(G.last.tid??G.user):G.user; /* 시즌 결산 화면과 같은 구단(결산한 구단, 검수 11-09y) */ const f=G.last&&G.last.fins?G.last.fins[lme]:null; const hs=G.history.filter(h=>h.user);
  const it=inTabs('fin',[['bud','올해 예산'],['rep','재정 보고서'],['flow','수입·지출'],['lim','한도·캡'],['fut','향후 연봉'],['cmt','약정 지출'],['loan','대출'],['last','지난 결산'],...(fmOn()?[['star','선수 홍보']]:[])]); /* PC 구단주 화면은 FM식 한 화면이라 선수 홍보 카드는 재정 쪽 탭으로 */
  if(it.cur==='star')return it.bar+starPanel();
  if(it.cur==='fut')return it.bar+payFutureView();
  if(it.cur==='rep')return it.bar+finRepView(); if(it.cur==='loan')return it.bar+finLoanView(); if(it.cur==='cmt')return it.bar+finCmtView(); /* owner 11-26 (38b_fin_report) */
  const bsp=`<section class="card bsp-sec"><h2 class="sec">올해 예산</h2>${bspCards()}</section>`; /* 세 칸 요약을 맨 위에(피드백 11-09q) */
  if(it.cur==='bud'&&fmOn())return it.bar+finDash(bsp); /* 한 화면에(UI 3단계 3-0): 예산 세 칸도 대시보드 칸 안에 */
  if(it.cur==='flow'||it.cur==='lim'){ const parts=budgetCards().split('<section class="card'); const pick=it.cur==='flow'?parts.find(x=>x.includes('어디에 쓰고 어디서 버나')):parts.find(x=>x.includes('용도별 한도')); return it.bar+(pick?'<section class="card'+pick:'')+(it.cur==='lim'?capCard(ci)+franCard():''); }
  if(it.cur==='last')return it.bar+(f?`<section class="card"><h2 class="sec">${G.last.y} 결산${lme!==G.user?` · ${esc(tname(lme))}`:''}</h2>${finTable(f)}</section>`:'<section class="card"><p class="small muted">첫 시즌을 마치면 결산이 올라옵니다.</p></section>')+`<section class="card"><h2 class="sec">재임 기록</h2>${hs.length?`<div class="tw"><table><thead><tr><th>시즌</th><th>성적</th><th>순위</th><th>순이익</th><th>신뢰</th></tr></thead><tbody>${hs.map(h=>`<tr><td>${h.y}</td><td>${h.user.w}-${h.user.l}${h.user.t?'-'+h.user.t:''}</td><td>${h.user.rank}</td><td>${money(h.user.net)}</td><td>${h.user.trust}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">첫 시즌을 마치면 기록이 쌓입니다.</p>'}</section>`;
  { const parts=budgetCards().split('<section class="card'); return it.bar+'<div class="fin-stack">'+bsp+finMonthCard()+parts.filter(x=>x&&!x.includes('어디에 쓰고 어디서 버나')&&!x.includes('용도별 한도')).map(x=>'<section class="card'+x).join('')+csec('마케팅 예산',period()==='pre'?marketingBody():`<p>올 시즌 마케팅 예산 <b class="num">${money(G.marketing)}</b></p><p class="small muted">마케팅 예산은 개막 전(스프링캠프 기간)에만 바꿀 수 있습니다.</p>`)+'</div>'; } /* 휴대폰: 카드마다 칩으로 나누지 않고 한 화면에 이어서 스크롤(사용자 요청 11-09) */
}
/* 예산 세 칸(피드백 11-09q): 홈과 재정 화면이 같이 쓴다. 숫자는 budgetSplit()에서만 */
/* 올해 예산(owner 12-02, 19d): 영입·연봉·운영 세 줄(예산/사용/남음) + 영입↔연봉 슬라이더 + 결산 한 줄. 홈은 표만 */
function bspCards(home){ const r3=b3Of(G.user); if(!r3)return bspCardsOld(home); const m=v=>v<0?'-'+money(-v):money(v), t=team(G.user);
  const rows=[['영입 예산','s','FA 계약금·보상금, 트레이드 현금, 2차 드래프트 양도금'],['연봉 예산','p','선수 연봉 총액(사용 = 지금 연봉 총액)'],['운영비','o','직원·캠프·연수·의료·팬 행사 등 1년 운영 비용(사용 = 이미 쓴 돈 + 남은 기간 고정비)']].map(([l,k,tip])=>{ const x=b3Row(G.user,k); return `<tr title="${tip}"><th scope="row">${l}</th><td class="num">${m(x.a)}</td><td class="num">${m(x.u)}</td><td class="num ${x.left<0?'bad':'good'}"><b>${m(x.left)}</b></td></tr>`; }).join('');
  const tbl=`<table class="b3t"><thead><tr><th></th><th>예산</th><th>사용</th><th>남음</th></tr></thead><tbody>${rows}</tbody></table>`;
  if(home)return `<div class="b3 b3-home">${tbl}</div>`;
  const bar=fmOn()?'':`<div class="b3adj-row">${b3PopBtn()}</div>`; /* phone: 예산 조정 ▾ under the table (PC: right 예산 column) */
  const L=t.b3last&&t.b3last.y===r3.fy-1?t.b3last:null, extra=[r3.carry?`작년 남은 운영비에서 영입 +${money(r3.carry)}`:'',r3.cutS||r3.cutP||r3.cutO?`작년 초과로 ${[r3.cutS?`영입 -${money(r3.cutS)}`:'',r3.cutP?`연봉 -${money(r3.cutP)}`:'',r3.cutO?`운영 -${money(r3.cutO)}`:''].filter(Boolean).join(' · ')}`:'',r3.gS||r3.gO?`구단주 추가 지원 ${money(r3.gS+r3.gO)}`:'',r3.gain?`선수 판매 몫 +${money(r3.gain)}`:''].filter(Boolean); void L;
  return `<div class="b3">${tbl}${bar}${extra.length?`<p class="small b3-n keep">${extra.join(' · ')}</p>`:''}<p class="small b3-n">보유 현금 ${m(Math.round(t.cash||0))} · 시설 공사 가용 ${money(Math.max(0,Math.round(spendable(G.user))))}</p></div>`; }
/* owner 12-04 (FM 예산 조정): the '예산 조정 ▾' button opens an anchored panel with one relative bar 연봉 | 영입 | 운영 and two handles.
   Left handle = 연봉↔영입 (r.mv, b3Set), right handle = 영입↔운영 (r.mo, b3OpsSet). Dragging only previews; 확인 applies through the same setters, 취소/Esc/outside discards.
   UI only: limits mirror b3MoveRange / b3OpsRange; both handles take from 영입, so the preview applies the joint limit and 확인 gives exactly the previewed amounts.
   Wiring (drag, keys, open/close, apply) is in 41_guard_boot (b3Pop*). Positions are money from the bar's left edge */
function b3BarData(r3){ const u=G.user, A=b3Allow(u,r3), R=b3MoveRange(u), RO=b3OpsRange(u), r=v=>Math.round(v);
  const P=r(A.p), S=r(A.s), O=r(A.o), rg=(l,h,v)=>{ let a=Math.ceil(l/100)*100, b=Math.floor(h/100)*100; if(b<a)a=b=v; return [Math.min(a,v),Math.max(b,v)]; };
  const [lo,hi]=rg(R.lo,R.hi,R.mv), [olo,ohi]=rg(RO.lo,RO.hi,RO.mo), ls=r(b3Left(u,'s')), lp=r(b3Left(u,'p')), lO=r(b3Left(u,'o')), room=r(r3.room||0), cap=r(RO.cap||0);
  const capHit=!RO.free&&!RO.no&&cap<=RO.mo+Math.max(0,ls);
  return {t:Math.max(1,Math.max(0,P)+Math.max(0,S)+Math.max(0,O)),p0:P-R.mv,s0:S,o0:O,mv:R.mv,mo:RO.mo,lo,hi,olo,ohi,ls,lp,lO,cap,no:RO.no?1:0,free:RO.free?1:0,
    why:{lhi:'영입 예산 남은 돈까지',llo:-room>=R.mv-Math.max(0,lp)?`연봉 → 영입은 현금 여유 ${money(Math.max(0,room))}까지`:'연봉 예산 남은 돈까지',
      rhi:RO.no?`신뢰 ${B3_MO_TR} 미만: 운영비 전용 불가`:capHit?`구단주 승인 한도 ${money(cap)}`:'영입 예산 남은 돈까지',rlo:RO.free||RO.mo-Math.max(0,lO)>0?'운영비 남은 돈까지':'운영비 → 영입은 돌린 만큼만'}}; }
/* preview range of one handle given the other handle's pending value. Same formulas as b3MoveRange / b3OpsRange after the other move is applied
   (확인 applies the move that gives money back to 영입 first) */
function b3BarRange(d,k,mv,mo){ const f=v=>Math.floor(v/100)*100;
  if(k==='l'){ const hi=Math.max(d.mv,f(d.mv+Math.max(0,d.ls-(mo-d.mo)))); return [d.lo,Math.max(d.lo,hi)]; }
  const top=d.mo+Math.max(0,d.ls-(mv-d.mv)), hi=d.no?d.mo:Math.max(d.mo,f(d.free?top:Math.min(top,d.cap))); return [d.olo,Math.max(d.olo,hi)]; }
/* live numbers for a pending (mv, mo) pair (no page render while previewing). hint only when a limit is hit */
function b3BarState(d,mv,mo,hit){ const dv=mv-d.mv, dm=mo-d.mo, P=d.p0+mv, S=d.s0-dv-dm, O=d.o0+dm, m=v=>v<0?'-'+money(-v):money(v), T=d.t, c=v=>clamp(v,0,T)/T*100;
  const x1=c(Math.max(0,P)), x2=c(Math.max(0,P)+Math.max(0,S));
  let hint=hit?d.why[hit]||'':''; if(d.no&&(hit==='rhi'||hit==='rlo'))hint=d.why.rhi;
  const chg=[dv>0?`영입 → 연봉 ${money(dv)}`:dv<0?`연봉 → 영입 ${money(-dv)}`:'',dm>0?`영입 → 운영 ${money(dm)}`:dm<0?`운영 → 영입 ${money(-dm)}`:''].filter(Boolean).join(' · ')||'변경 없음';
  const cap=d.free?'독립구단: 영입 예산과 운영비를 자유롭게 옮깁니다':d.no?d.why.rhi:`구단주 승인 한도 ${money(d.cap)} · 운영비로 돌림 ${money(Math.max(0,mo))}`;
  if(hint&&cap.startsWith(hint))hint=''; /* said once on the cap line */
  return {x1,x2,p:m(P),s:m(S),o:m(O),left:`연봉 ${m(d.lp+dv)} · 영입 ${m(d.ls-dv-dm)} · 운영 ${m(d.lO+dm)}`,hint,chg,cap,
    lt:mv>0?`연봉으로 ${money(mv)} 옮김`:mv<0?`영입으로 ${money(-mv)} 옮김`:'조정 없음', rt:mo>0?`운영비로 ${money(mo)} 옮김`:mo<0?`영입으로 ${money(-mo)} 옮김`:'조정 없음'}; }
function b3PopBtn(){ return b3On()&&b3Of(G.user)?`<button type="button" class="btn small b3adj" data-a="b3pop" aria-haspopup="dialog" aria-expanded="false">예산 조정 ▾</button>`:''; }
/* panel body; numbers, handle positions and ticks are painted by b3BarPaint right after it is placed */
function b3PopHtml(){ const r3=b3Of(G.user); if(!r3)return ''; const d=b3BarData(r3);
  const tip=`막대의 두 손잡이를 끌어 올해 예산을 나눕니다. 왼쪽 손잡이는 연봉↔영입, 오른쪽 손잡이는 영입↔운영이며 연봉과 운영비는 서로 바로 옮기지 못합니다. 확인을 눌러야 바뀝니다. 연봉 → 영입은 현금으로 받은 연봉 예산(구단주 연봉 한도 밖 여유)까지만 돌릴 수 있습니다. ${d.free?'독립구단은 세 예산이 모두 보유 현금이라 영입 예산과 운영비를 자유롭게 옮길 수 있습니다.':`영입 예산을 운영비로 돌리려면 구단주 승인이 필요하고 영입 예산의 ${Math.round(B3_MO_R*100)}%(${money(d.cap)})까지만 됩니다. 구단주 신뢰가 ${B3_MO_TR} 미만이면 거절되고, 돌려 쓰면 결산 때 구단주 신뢰가 조금 떨어집니다.`} 결산 때 남은 운영비의 ${Math.round(B3_CARRY*100)}%는 다음 해 영입 예산으로 넘어가고, 넘겨 쓴 예산은 다음 해 같은 예산에서 깎이며 구단주 신뢰가 떨어집니다.`;
  const h=(k,lab)=>`<div class="b3h b3h-${k}" role="slider" tabindex="0" data-b3h="${k}" aria-label="${lab}"></div>`;
  return `<div class="b3pop" role="dialog" aria-label="예산 조정"><div class="b3pop-h"><b>예산 조정</b><button type="button" class="hi-i" data-tip="${esc(tip)}" aria-label="예산 나누기 규칙">i</button></div>
    <div class="b3bar" data-b3bar="${esc(JSON.stringify(d))}"><div class="b3bl"><span class="b3l b3l-p"><i></i>연봉 <b class="num" data-b3="p"></b></span><span class="b3l b3l-s"><i></i>영입 <b class="num" data-b3="s"></b></span><span class="b3l b3l-o"><i></i>운영 <b class="num" data-b3="o"></b></span></div>
    <div class="b3track"><div class="b3seg b3-p"></div><div class="b3seg b3-s"></div><div class="b3seg b3-o"></div><i class="b3k k1 k1a"></i><i class="b3k k1 k1b"></i><i class="b3k k2 k2a"></i><i class="b3k k2 k2b"></i>${h('l','연봉 예산과 영입 예산 경계')}${h('r','영입 예산과 운영비 경계')}</div>
    <p class="small b3chg"><b data-b3="chg"></b></p><p class="small b3left keep"><span>남음 <span class="num" data-b3="left"></span></span><span class="b3hint" data-b3="hint"></span></p><p class="small b3cap" data-b3="cap"></p>
    <p class="small muted b3rule keep">확인을 눌러야 바뀝니다.${d.free?'':' 운영비로 돌리면 결산 때 구단주 신뢰 -1.'}</p></div>
    <div class="b3pop-b"><button type="button" class="btn small" data-b3pop="cancel">취소</button><button type="button" class="btn small primary" data-b3pop="ok">확인</button></div></div>`; }
function bspCardsOld(home){ const s=budgetSplit(), B=s.buy, P=s.pay, O=s.ops;
  const bar=(v,mx,bad,mk)=>`<i class="bsp-bar"><em class="${bad?'bad':''}" style="width:${clamp(v/Math.max(1,mx)*100,0,100).toFixed(1)}%"></em>${mk!=null?`<u style="left:${clamp(mk/Math.max(1,mx)*100,0,100).toFixed(1)}%"></u>`:''}</i>`;
  const card=(h,big,bad,rows,b,note)=>`<div class="bsp-c"><span class="bsp-h">${h}</span><b class="bsp-big ${bad?'bad':''}">${big}</b>${b}<div class="bsp-rs">${rows.slice(0,home?1:9).map(([k,v])=>`<div class="bsp-r"><span>${k}</span><b>${v}</b></div>`).join('')}</div>${home||!note?'':`<p class="small muted">${note}</p>`}</div>`;
  const c1=card('영입 가능액',money(B.avail),false,[['이번 시즌 지출',money(B.spent)],...(s.indie?[['자금원','보유 현금만']]:[['보유 현금',money(B.cash)],['구단주 지원 여유',money(B.room)]])],bar(B.spent,B.spent+B.avail),
    `트레이드 현금, FA 계약금·보상금, 2차 드래프트 양도금처럼 한 번에 나가는 돈입니다. ${s.indie?'독립구단은 모기업 지원이 없어 보유 현금만 씁니다(트레이드 약정분·결산 때 낼 신구장 분담금 제외).':'모기업 구단은 보유 현금에 구단주 지원 목표 안의 여유를 더합니다. 목표를 넘겨 쓴 돈과 결산 때 구단 현금으로 메울 적자는 미리 뺍니다(계약금·보상금처럼 결산 때 나가는 돈도 쓰는 즉시 줄어듭니다).'} 시설 공사·구단 버스도 이 돈에서 나갑니다.`);
  const c2=card('연봉 상한까지',P.capLeft>=0?money(P.capLeft):`상한 초과 ${money(-P.capLeft)}`,P.capLeft<0,[['예산 여유',`<span class="${P.room<0?'bad':''}">${P.room<0?'-'+money(-P.room):money(P.room)}</span>`],['이번 시즌 연봉 지출',money(P.spent)],...(P.floor?[['하한까지 부족',P.floorGap?`<span class="bad">${money(P.floorGap)}</span>`:'없음']]:[]),['외국인 배정 남음',money(P.fRoom)]],bar(P.pay,P.cap,P.capLeft<0,P.floor||null),
    `큰 숫자는 규정상 한도입니다. 국내 선수 연봉 총액(상위 40명) ${money(P.pay)}이 경쟁균형세 상한 ${money(P.cap)}까지 남은 금액입니다${P.floor?`. 하한 ${money(P.floor)}에 못 미치면 발전기금을 냅니다`:''}. 돈이 있다는 뜻은 아닙니다. 예산 여유는 ${s.indie?'적자 없이 더 쓸 수 있는 연봉입니다(독립구단은 연봉도 보유 현금에서 나갑니다)':'구단주 지원 목표 안에서 더 쓸 수 있는 연봉입니다'}. 외국인 계약금·연봉은 외국인 배정 예산에서 먼저 씁니다.`);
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
function finReturnRows(b){return [[b.indie?'투자사 흑자 배당 예상':'모기업 흑자 조정 예상',b.backEst],['모기업 유보금 회수 예상',b.sweepEst],['투자사 추가 배당 예상',b.divEst]].filter(x=>x[1]>0);}
function budgetCards(){ const b=budget(); const t=team(G.user); const m=G.mgr[G.user];
  const total=Math.max(b.E,b.I+b.cap+Math.max(0,b.cash))*1.04; const w=v=>Math.max(0,v/total*100).toFixed(2)+'%';
  const segs=[['in',b.I,'예상 수입'],['sup',Math.min(b.goalSup,b.cap),'지원(목표 안)'],['sup2',Math.max(0,b.cap-b.goalSup),'지원(목표 초과)'],['cash',Math.max(0,b.cash),'보유 현금']];
  const big=b.roomGoal>=0?`<b class="ok">${money(b.roomGoal)}</b>`:`<b class="bad">목표 초과 ${money(-b.roomGoal)}</b>`;
  const supTxt=b.indie?'독립구단이라 모기업 지원이 없습니다. 수입 안에서 운영해야 하고, 모자라면 보유 현금이 줄어듭니다.'
    :`모기업이 적자를 <b>${money(b.cap)}</b>까지 메워 줍니다(구단주 신뢰 ${b.trust}에 비례). 구단주 목표는 ${b.grant?`기본 한도의 ${Math.round((b.goalFrac??.5)*100)}%에 추가 지원 ${money(b.grant)}을 더한 <b>${money(b.goalSup)}</b>`:`한도의 <b>${Math.round((b.goalFrac??.5)*100)}%(${money(b.goalSup)})</b>`} 이하만 쓰는 것입니다. 많이 받을수록 구단주 평가가 깎입니다.`;
  const yb=fStayOf(G.user).filter(p=>p.foreign==='용병'); const as=fStayOf(G.user).filter(p=>p.foreign==='아시아');
  const mm=(G.mmarket||[]).map(x=>x.sal); const pay=m&&!m.interim&&!mgrDone(m)?mgrSevPay(m).pay:0;
  const row=(l,v,max,cls)=>`<div class="bud-r"><span>${l}</span><i><em class="${cls||''}" style="width:${Math.min(100,v/max*100).toFixed(1)}%"></em></i><b>${money(v)}</b></div>`;
  const emax=Math.max(...b.exp.map(x=>x[1]),1), imax=Math.max(...b.inc.map(x=>x[1]),1);
  return `<section class="card budc"><div class="row between"><span class="eyebrow">${G.last&&G.last.y>=G.year?G.year+1:G.year} 예산 · ${dmd(finYearEnd())} 결산까지 연간 예상</span><span class="small muted">보유 현금 ${money(b.cash)}</span></div>
    <div class="bud-big"><span>${b.indie?'적자 없이':'구단주 목표 안에서'} 예산 여유</span>${big}</div>
    <div class="bud-bar">${segs.map(([k,v,l])=>v>0?`<span class="sg ${k}" style="width:${w(v)}" title="${l} ${money(v)}"></span>`:'').join('')}<span class="mk" style="left:${w(b.E)}"><i>예상 지출 ${money(b.E)}</i></span></div>
    <div class="bud-lg">${segs.map(([k,v,l])=>v>0?`<span><i class="${k}"></i>${l} ${money(v)}</span>`:'').join('')}</div>
    <div class="bud-t"><div><span>예상 수입</span><b>${money(b.I)}</b></div><div><span>예상 지출</span><b>${money(b.E)}</b></div><div><span>모기업 지원 예상</span><b class="${!b.indie&&b.support>b.goalSup?'bad':''}">${b.indie?'없음':money(b.support)}</b>${b.indie?'':`<em>한도 ${money(b.cap)}${(()=>{ const a=austOn(team(G.user)); return a&&a.d?` · ${austTxt(a)}(${a.y1}년까지)`:''; })()}</em>`}</div><div><span>결산 후 예상 현금</span><b class="${b.endCash<0?'bad':''}">${money(b.endCash)}</b></div></div>
    ${finReturnRows(b).length?`<div class="bud-t">${finReturnRows(b).map(([l,v])=>`<div><span>${l}</span><b>${money(v)}</b></div>`).join('')}</div><p class="small muted">${FIN_RET_NOTE}</p>`:''}
    <p class="small expl">${roomFormula(b)}</p>
    ${b.exp.some(r=>r[0]==='계약 옵션(예상)')?'<p class="small muted">계약 옵션(예상)은 계약 적용 시즌에 조건을 달성할 경우를 대비한 예산입니다. 계약 즉시 현금으로 지급한 금액이 아니며, 이전 시즌 기록으로 새 계약의 옵션을 지급하지 않습니다.</p>':''}
    <p class="small expl">${supTxt}</p>
    <p class="small expl"><b>시즌 예산은 ${b.lockD!=null?dsh(b.lockD):'시즌 시작 때'} 확정됐습니다.</b> 구단주 지원과 예상 수입(입장·중계·광고·스폰서)을 그때 기준으로 정해 두고, 시즌 중에 성적이 좋아 신뢰나 수입이 늘어도 예산 여유는 늘지 않습니다. 더 쓰려면 구단주에게 추가 지원을 받아야 합니다(구단 → 구단주).${b.extra>0?` 지금까지 예상보다 수입이 <b class="ok">${money(b.extra)}</b> 더 들어왔습니다. 이 돈은 구단 몫이고, 구단주에게 요청할 때 근거가 됩니다(승인 가능성이 오릅니다).`:b.extra<0?` 수입이 예상보다 ${money(-b.extra)} 덜 들어오고 있습니다(결산 때 적자 보전이 그만큼 늘어납니다).`:''}</p>
    <p class="small muted">자금이 마이너스가 되면 구단주 신뢰가 크게 떨어집니다. 지원 한도와 보유 현금까지 모두 쓰면 최대 ${money(b.roomMax)}까지 더 쓸 수 있습니다. 새로 맺는 계약은 올해 남은 기간(${Math.round(b.rem*100)}%)만큼만 올해 예산에 잡힙니다.</p></section>
  <section class="card"><h2 class="sec">용도별 한도</h2><div class="bud-u">
    <div><span class="eyebrow">외국인 선수 (${fStayOf(G.user).filter(p=>p.foreign==='용병').length}명)</span><b>${b.fUsed?`${Math.round(b.fUsed/USD)}만 / ${Math.round(b.fCap/USD)}만 달러`:`계약 없음 · 한도 ${Math.round(b.fCap/USD)}만 달러`}</b><i class="bar"><em style="width:${Math.min(100,b.fUsed/b.fCap*100)}%"></em></i><span class="small muted">남은 총액 ${Math.round((b.fCap-b.fUsed)/USD)}만 달러(약 ${money(b.fCap-b.fUsed)}) · 새 계약 1명당 ${Math.round(F_NEW_CAP*fEcoK()/USD)}만 달러 이하 · ${yb.length}/3명</span></div>
    <div><span class="eyebrow">아시아쿼터 (1명)</span><b>${as.length?`${Math.round(b.aUsed/USD)}만 달러`:'비어 있음'}</b><span class="small muted">1명당 ${Math.round(asiaCap()/USD)}만 달러 이하</span></div>
    <div><span class="eyebrow">감독</span><b>${m?`${esc(m.name)} 연 ${money(m.sal)}`:'빈자리'}</b><span class="small muted">${m&&!m.interim?`잔여 ${Math.max(0,m.yrs)}년 · 경질하면 정산금 ${money(pay)}`:'감독대행 체제'}${mm.length?` · 후보 연봉 ${money(Math.min(...mm))}~${money(Math.max(...mm))}`:''}</span></div>
    <div><span class="eyebrow">국내 선수 연봉 · 샐러리캡</span><b>${money(b.ci.pay)} / ${money(b.ci.cap)}</b><i class="bar"><em class="${b.ci.over?'bad':''}" style="width:${Math.min(100,b.ci.pay/b.ci.cap*100)}%"></em></i><span class="small muted">${esc(capStateTxt(b.ci.pay))} ${hiI(capRuleTxt())}</span></div>
  </div><p class="small muted">한도는 계약 규정입니다. 실제로 쓸 수 있는지는 위의 "예산 여유"로 판단하세요.</p></section>
  <section class="card"><h2 class="sec">어디에 쓰고 어디서 버나</h2><div class="eyebrow">연간 예상 지출</div>${[...b.exp].sort((x,y)=>y[1]-x[1]).map(x=>row(x[0],x[1],emax,'ex')).join('')}
    <div class="eyebrow">수입 (연간 예상${b.inc.some(x=>/포스트시즌 배당/.test(x[0]))?', 포스트시즌 배당 포함':', 포스트시즌 배당 제외'})</div>${b.inc.map(x=>row(x[0],x[1],imax,'in')).join('')}${(()=>{ const S=G.spend||{}, v=(S.stad||0)+(S.facB||0), o=S.opsP||0; return (v>0?`<p class="small muted">시설·구장 공사비(보유 현금에서 낸 투자, 위 지출과 결산 비용에는 넣지 않음): <b class="num">${money(Math.round(v))}</b></p>`:'')+(o>0?`<p class="small muted">보유 현금에서 바로 낸 지출(보조금 반환·지역 야구 교실·거부권 포기 대가 등, 위 지출과 결산 비용에는 넣지 않음): <b class="num">${money(Math.round(o))}</b></p>`:''); })()}</section>`; /* 검수 11-08: 배당 포함 여부, 현금 공사비 추적 */
}
/* PC 그래프: 0을 기준선으로 한 면적 그래프(인라인 SVG). p:1인 끝 점들은 예상이라 점선 */
/* 추이 선 그래프: 면을 채우지 않고 선과 점만. 세로 범위는 값 주변으로(0을 지나면 0선 표시), 점선은 결산까지 예상 */
function fmArea(P,col,fmt=money,Q,col2,o){ /* o.nodot: 점 없이 선만(마지막 값 표시는 남김) */ if(P.length<2){ P=[P[0],{...P[0],l:''}]; if(Q)Q=[Q[0],Q[0]]; } const V=[...P,...(Q||[])].map(p=>p.v), n=P.length;
  let hi=Math.max(...V), lo=Math.min(...V); const pad=Math.max((hi-lo)*.15,Math.abs(hi)*.05,1); hi+=pad; lo-=pad; if(lo>0&&lo<hi*.35)lo=0; if(o&&o.lo!=null)lo=o.lo; if(o&&o.hi!=null)hi=o.hi; /* 순위 그래프처럼 범위가 정해진 값(0위·11위 눈금이 생기지 않게) */ const rg=hi-lo||1;
  const X=i=>i/(n-1)*100, Y=v=>(hi-v)/rg*100, k=P.filter(p=>!p.p).length||1;
  const pts=(L,o)=>L.map((p,i)=>`${X(i+o).toFixed(2)},${Y(p.v).toFixed(2)}`).join(' ');
  const grid=[0,1,2,3].map(i=>lo+rg*i/3), zero=lo<0&&hi>0;
  return `<div class="fmc"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${grid.map(v=>`<line x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}" stroke="var(--line)" stroke-opacity=".6" vector-effect="non-scaling-stroke"/>`).join('')}${zero?`<line x1="0" x2="100" y1="${Y(0).toFixed(2)}" y2="${Y(0).toFixed(2)}" stroke="var(--muted)" vector-effect="non-scaling-stroke"/>`:''}<polyline points="${pts(P.slice(0,k),0)}" fill="none" stroke="${col}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${k<n?`<polyline points="${pts(P.slice(k-1),k-1)}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`:''}${Q?`<polyline points="${pts(Q,0)}" fill="none" stroke="${col2}" stroke-width="2" vector-effect="non-scaling-stroke"/>`:''}</svg>${o&&o.nodot?'':P.map((p,i)=>`<i class="fmc-p${p.p?' est':''}" style="left:${X(i).toFixed(1)}%;top:${Y(p.v).toFixed(1)}%;--c:${col}" title="${esc(p.l||'')} ${fmt(p.v)}"></i>`).join('')}${(()=>{ const p=P[k-1]; return `<span class="fmc-v" style="left:${X(k-1).toFixed(1)}%;top:${Y(p.v).toFixed(1)}%">${fmt(p.v)}</span>`; })()}${[grid[3],grid[0]].map(v=>`<span class="fmc-y" style="top:${Y(v).toFixed(1)}%">${fmt(v)}</span>`).join('')}${zero?`<span class="fmc-y" style="top:${Y(0).toFixed(1)}%">${fmt(0)}</span>`:''}${P.map((p,i)=>p.l&&(n<=9||i%2===0||i===n-1)?`<span class="fmc-x" style="left:${X(i).toFixed(1)}%">${esc(p.l)}</span>`:'').join('')}</div>`; }
function fmBar(v,mx,bad){ return `<svg class="fmd-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="6" fill="var(--panel2)"/><rect width="${clamp(v/Math.max(1,mx)*100,0,100).toFixed(1)}" height="6" fill="var(${bad?'--bad':'--good'})"/></svg>`; }
function fmBox(cls,h,big,stats,body){ return `<section class="card ${cls}"><div class="fmd-top"><div><h3 class="fmd-h">${h}</h3><b class="fmd-big">${big}</b></div>${stats.map(([k,v])=>`<div class="fmd-st"><span>${k}</span><b>${v}</b></div>`).join('')}</div>${body}</section>`; }
/* PC 재정(FM 재정 화면처럼): 위 예산 세 칸, 가운데 보유 현금 추이 · 예산 여유 추이, 오른쪽 예산 칸, 아래 규정 준수 띠. 한 화면에 맞추려고 수입·지출 목록은 '수입·지출' 탭에만 둔다(UI 3단계 3-0).
   추이는 월말 재무팀 기록(G.finLog·G.finSnap)과 오늘 값, 결산 예상 현금(점선)으로 그린다 */
function finDash(sum){ const b=budget(), t=team(G.user), ci=b.ci, L=(G.finLog||[]).filter(x=>(x.tid??G.user)===G.user), s=G.finSnap&&(G.finSnap.tid??G.user)===G.user?G.finSnap:null, /* 전 구단 월간 기록은 추이에 넣지 않는다(검수 11-09h) */ last=L[L.length-1], st=!!(G.last&&G.last.y>=G.year);
  const f=G.last&&G.last.fins?G.last.fins[G.user]:null, ml=m=>((m+10)%12+1)+'월', same=!!(s&&last&&s.cash===last.cash1&&s.room===last.room1);
  const sg=v=>`<span class="${v>=0?'good':'bad'}">${v>=0?'+':''}${money(v)}</span>`;
  const cash=[...(L.length?[{l:ml(L[0].m),v:L[0].cash0}]:[]),...L.map(x=>({l:x.m+'월',v:x.cash1})),...(s&&!same?[{l:dsh(s.d),v:s.cash}]:[]),{l:'오늘',v:t.cash},{l:dsh(finYearEnd())+' 결산',v:b.endCash,p:1}];
  const room=[]; if(s&&s.y===G.year&&s.st===st){ let v=s.room,k=L.length-1; if(same){ while(k>=0&&L[k].y===s.y&&L[k].room1===v){ room.unshift({l:L[k].m+'월',v}); v=L[k].room0; k--; } room.unshift({l:ml(L[k+1].m),v}); } else room.push({l:dsh(s.d),v}); } /* 결산을 사이에 두면 다른 해 예산이라 이어 그리지 않는다 */
  room.push({l:'오늘',v:b.roomGoal});
  const chg=last&&last.y===G.year?last.top.slice(0,5):[];
  const li=(A,c)=>{ const mx=Math.max(1,...A.map(x=>x[1])); return A.map(x=>`<div class="fmd-li"><span>${esc(x[0])}</span>${`<svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${(x[1]/mx*100).toFixed(1)}" height="8" fill="var(${c})"/></svg>`}<b>${money(x[1])}</b></div>`).join(''); };
  const R=[['샐러리캡',!ci.over,ci.over?`상한을 ${money(ci.over)} 넘었습니다. 결산 때 세금 약 ${money(capTaxEst(ci.over).tax)}를 냅니다.`:`연봉 ${money(ci.pay)} / 상한 ${money(ci.cap)}`],
    ...(sponSeason()>=2027?[['샐러리캡 하한',ci.pay>=ci.floor,ci.pay>=ci.floor?`하한 ${money(ci.floor)} 이상`:`하한 ${money(ci.floor)}에 ${money(ci.floor-ci.pay)} 모자랍니다. 발전기금을 냅니다.`]]:[]),
    ['외국인 선수 총액',b.fUsed<=b.fCap,`${Math.round(b.fUsed/USD)}만 / 한도 ${Math.round(b.fCap/USD)}만 달러 ${hiI(`외국인 선수 ${fStayOf(G.user).filter(p=>p.foreign==='용병').length}명 총액`)}`] /* player count restored as a tooltip (text tidy dropped it) */,
    ...(b.indie?[]:[['구단주 지원 목표',b.support<=b.goalSup,`지원 ${money(b.support)} / 목표 ${money(b.goalSup)}`]])];
  const bud=`<section class="card fmd-bud"><h3 class="fmd-h">예산</h3>
    <div class="fmd-s"><span class="fmd-k">구단주 목표 안 예산 여유</span><b class="fmd-big ${b.roomGoal<0?'bad':''}">${money(b.roomGoal)}</b>${b.indie?'<p>독립구단(지원 없음)</p>':`<p>지원 예상 ${money(b.support)} · 목표 ${money(b.goalSup)} ${hiI(`모기업 지원 한도 ${money(b.cap)}. 목표 = ${b.grant?`기본 한도의 ${Math.round(b.goalFrac*100)}% + 추가 지원 ${money(b.grant)}`:`한도의 ${Math.round(b.goalFrac*100)}%`}`)}</p>${fmBar(b.support,b.cap,b.support>b.goalSup)}`}<p>${b.lockD!=null?dsh(b.lockD)+' 확정':'시즌 시작 때 확정'}${b.extra?` · 수입 ${b.extra>0?'+':''}${money(b.extra)}`:''} ${hiI('시즌 예산은 이 날짜 기준으로 확정됩니다. 수입 숫자는 예상보다 더 들어온(또는 덜 들어온) 금액입니다.')}</p></div>
    <div class="fmd-s"><span class="fmd-k">국내 선수 연봉 (샐러리캡)</span><b>${money(ci.pay)} / ${money(ci.cap)}</b>${fmBar(ci.pay,ci.cap,ci.over)}<p>${esc(capStateTxt(ci.pay))} ${hiI(capRuleTxt())}</p>${franLine()}</div>
    <div class="fmd-s"><span class="fmd-k">외국인 선수 (${fStayOf(G.user).filter(p=>p.foreign==='용병').length}명)</span><b>${b.fUsed?`${Math.round(b.fUsed/USD)}만 / ${Math.round(b.fCap/USD)}만 달러`:`계약 없음 · 한도 ${Math.round(b.fCap/USD)}만 달러`}</b>${fmBar(b.fUsed,b.fCap,b.fUsed>b.fCap)}<p>배정 예산 남음 ${money(b.fRoom)}${b.aUsed?` · 아시아쿼터 ${Math.round(b.aUsed/USD)}만 달러`:''}</p></div>
    <div class="fmd-s"><span class="fmd-k">마케팅 예산</span>${period()==='pre'?marketingBody():`<b>${money(G.marketing)}</b><p>개막 전에만 변경 가능</p>`}</div>
    <div class="fmd-s"><span class="fmd-k">예산 조정</span><div class="fmd-acts">${b3PopBtn()}<button class="btn small" data-a="go" data-v="club:owner">구단주 요청</button><button class="btn small" data-a="itab" data-v="fin:flow">수입·지출</button><button class="btn small" data-a="itab" data-v="fin:lim">한도·캡</button><button class="btn small" data-a="itab" data-v="fin:star">선수 홍보</button></div></div></section>`;
  return `<div class="fmd fin-d">${sum?sum.replace('class="card bsp-sec"','class="card bsp-sec fmd-sum"'):''}${fmBox('fmd-cash','보유 현금',`<span class="${t.cash<0?'bad':''}">${money(t.cash)}</span>`,[['결산 후 예상 현금',money(b.endCash)],...(loanDebt(G.user)>0?[['대출 잔액',money(loanDebt(G.user))]]:[]),...finReturnRows(b).map(([l,v])=>[l,money(v)]),['결산일',dmd(finYearEnd())],['지난 결산 후 현금',f?money(f.cash):'기록 없음']],fmArea(cash,'var(--team-hi)')+'<p class="fmd-note">점선: 결산까지 예상</p>')}
    ${fmBox('fmd-room','예산 여유',`<span class="${b.roomGoal<0?'bad':''}">${money(b.roomGoal)}</span>`,[['올해 예상 수지',sg(b.I-b.E)],['모기업 지원 예상',b.indie?'없음':money(b.support)],['지난 시즌 순이익',f?sg(f.net):'기록 없음']],`<p class="fmd-note tipme">${roomFormula(b)}</p><div class="fmd-row">${fmArea(room,'var(--warn)')}<div class="fmd-chg"><span class="fmd-k">${chg.length?last.m+'월에 바뀐 항목':'바뀐 항목'}</span>${chg.map(z=>`<div class="fmd-li2"><span>${z.kind} · ${esc(z.l)}</span>${sg(z.eff)}</div>`).join('')||'<p class="fmd-note">월말 재무팀 보고가 오면 예산 여유를 바꾼 항목이 여기에 쌓입니다.</p>'}</div></div>`)}
    ${bud}<section class="card fmd-rule"><h3 class="fmd-h">규정 준수</h3><div class="fmd-rl">${R.map(([l,ok,d])=>`<div class="${ok?'ok':'ng'}"><b>${l} <span class="pill ${ok?'good':'bad'}">${ok?'준수':/하한/.test(l)?'미달':'초과'}</span></b><p>${d}</p></div>`).join('')}</div></section></div>`; }
function fBudgetTag(cost){ const b=budget(); if(cost<=b.fRoom)return '<span class="pill good" title="보장액(계약금+연봉)은 외국인 배정 예산(시즌 전에 따로 떼어 둔 돈) 안에서 씁니다. 인센티브는 달성할 것으로 보고 일반 예산의 계약 옵션(예상) 항목에 잡혀서, 계약하면 연봉 여유(예산 기준)가 그만큼 줄어듭니다">배정 예산 안</span>'; const ex=cost-b.fRoom; return b.roomGoal>=ex?`<span class="pill warn" title="외국인 배정 예산을 넘는 ${money(ex)}은 연봉 여유(예산 기준)에서 씁니다">배정 예산 초과 ${money(ex)} · 연봉 여유 사용</span>`:b.roomMax>=ex?`<span class="pill warn">예산 초과 ${money(ex)}</span>`:'<span class="pill bad">자금 부족</span>'; }
function budgetTag(cost){ const b=budget(); if(b.roomGoal>=cost)return `<span class="pill good">올해 부담 ${money(cost)} · 예산 안</span>`; if(b.roomCap>=cost||b.roomMax>=cost)return `<span class="pill warn">올해 부담 ${money(cost)} · 구단주 목표 초과</span>`; return `<span class="pill bad">올해 부담 ${money(cost)} · 자금 부족</span>`; }


/* ===== 향후 연봉표(OOTP Salaries 참고): 우리 국내 선수의 시즌별 계약 연봉. FA·다년계약은 남은 기간 동안 같은 연봉(+계약금 안분),
   다년계약 연장(extNext)은 지금 계약이 끝난 다음 시즌부터, 매년 협상하는 보류 선수는 '협상'으로 따로 센다. 상한(경쟁균형세) 대비 보장액 막대 */
/* payFutureRows moved to the engine (19b_fin_report) so commitments and tests share it */
function payFutureView(){ const tid=G.user; const {Y,rows}=payFutureRows(tid); const cap=y=>capOf(y), sumY=y=>rows.reduce((t,r)=>t+(r.neg&&y!==Y[0]?0:(r.v[y]||0)),0) /* 올(첫) 시즌은 전원 연봉이 정해져 있다 */, negN=y=>rows.filter(r=>r.neg||!(y in r.v)).length;
  const bars=Y.map(y=>{ const g=sumY(y), c=cap(y); return `<div class="pf-bar"><span>${y}</span><p class="fx-bar"><i style="width:${Math.min(100,g/c*100).toFixed(1)}%"></i></p><b class="num">${money(g)}</b><em class="small muted">상한 ${money(c)}</em></div>`; }).join('');
  const shown=rows.filter(r=>!r.neg||r.p.sal>=100).slice(0,40);
  const tr=shown.map(r=>`<tr class="${r.neg?'':'me'}"><td class="stk"><button class="lnk" data-a="player" data-v="${r.p.id}">${esc(r.p.name)}</button> <span class="small muted">${posLabel(r.p)} · ${r.p.age}세</span></td>${Y.map(y=>`<td class="num">${r.v[y]!=null?money(r.v[y]):r.neg&&y>Y[0]?'<span class="small muted">협상</span>':''}</td>`).join('')}<td>${r.neg?'매년 협상':r.lastY+'년까지'}</td></tr>`).join('');
  return csec('향후 연봉',`<p class="small muted">${Y[0]}~${Y[4]} 시즌 국내 선수 연봉입니다. FA·다년계약(계약금 안분 포함)은 확정 금액이고, 그 밖의 선수는 해마다 연봉 협상으로 정해져 '협상'으로 표시합니다. 막대는 확정 금액 합계(첫 시즌은 전원 연봉)와 그해 경쟁균형세 상한입니다. 실제 상한 판정은 연봉 상위 40명 기준이라 이 막대와 다를 수 있습니다.</p><div class="pf-bars">${bars}</div><div class="tw"><table class="sqt"><thead><tr><th class="stk">선수</th>${Y.map(y=>`<th>${y}</th>`).join('')}<th>계약</th></tr></thead><tbody>${tr}</tbody></table></div><p class="small muted">협상 대상 ${negN(Y[1])}명(다음 시즌 기준) · 연봉 1억 미만 협상 선수는 목록에서 뺐습니다.</p>`); }

/* ---------- 프랜차이즈 예외(래리 버드 룰) 지정: 한도·캡 탭 카드, 예산 칸 한 줄, 선수 화면 태그(카페 11-17 수딧) ---------- */
const franAmt=(q,y,nx)=>nx?salNext(q)+capBAt(q,y):q.sal+(q.capB&&q.ctT===q.team&&q.capB.until>=G.year?q.capB.a:0);
function franRuleTxt(){ return `리그 규정(2025년 9월 이사회 의결, ${FRAN_Y}시즌부터): 구단마다 한 해 1명, 그 구단 소속으로 ${FRAN_YRS}시즌 이상 등록한 국내 선수를 예외 선수로 지정하면 그 선수 보수(연봉·계약금 반영액)의 50%만 샐러리캡(경쟁균형세 상한) 산정에 넣습니다. 지정하지 않으면 가장 많이 받는 대상자로 봅니다. 지정은 개막 전과 결산 뒤 겨울에만 바꿀 수 있고, 정하면 다음 시즌에도 이어집니다. 다른 구단은 가장 많이 받는 대상자를 지정합니다.`; }
function franLine(){ if(G.unemp||Math.max(sponSeason(),G.year)<FRAN_Y)return ''; const y=sponSeason(), id=franNow(G.user), p=id!=null&&G.players[id], sel=franSelOf(G.user,y); return `<p>프랜차이즈 지정: ${p?`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button> (${money(franAmt(p,y,preSeason(y)))} 중 절반만 반영${sel&&sel.pid===p.id?'':' · 자동'})`:'대상 없음'} <button class="tc-i" data-a="go" data-v="club:cap">지정</button></p>`; }
function franCard(){ if(G.unemp)return ''; const y=sponSeason(); if(Math.max(y,G.year)<FRAN_Y)return ''; const tid=G.user, nx=preSeason(y), id=franNow(tid), cur=id!=null&&G.players[id], sel=franSelOf(tid,y), selOn=!!(sel&&cur&&sel.pid===cur.id), C=franCands(tid), lock=franLockWhy(tid);
  const rows=C.map(q=>{ const on=q.id===id, a=franAmt(q,y,nx); return `<li class="${on?'fran-on':''}"><div><b><button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button></b> <small class="muted">${posLabel(q)} · ${q.age}세</small>${on?' <span class="pill acc fran-tag">프랜차이즈 지정</span>':''}<small class="muted fran-sub">우리 구단 ${franYrs(q,tid)}시즌 · 보수 ${money(a)} → 상한 반영 <b class="num">${money(on?a*.5:a)}</b></small></div>${on&&selOn?(lock?'':'<button class="btn small" data-a="franSet" data-v="">자동으로</button>'):lock?'':`<button class="btn small${on?'':' primary'}" data-a="franSet" data-v="${q.id}">${on?'직접 지정':'지정'}</button>`}</li>`; }).join('');
  const others=G.teams.filter(t=>t.id!==tid).map(t=>{ const o=franNow(t.id), q=o!=null&&G.players[o]; return `<li><b>${esc(tshort(t.id))}</b> ${q?`<button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button> <span class="muted">${money(franAmt(q,y,nx))}</span>`:'<span class="muted">대상 없음</span>'}</li>`; }).join('');
  return `<section class="card fran-card"><div class="row between wrapr"><h2 class="sec">프랜차이즈 지정</h2><span class="pill ${cur?'acc':''}">${y}시즌 · ${cur?`${esc(cur.name)} · ${selOn?'직접 지정':'자동'}`:'대상 없음'}</span></div>
    <p class="small">${esc(franRuleTxt())}</p>${cur?`<p class="small">상한 산정에서 <b>${money(franAmt(cur,y,nx)*.5)}</b>을(를) 덜 셉니다. 위 샐러리캡 합계에 이미 반영된 금액입니다.</p>`:''}${lock?`<p class="small muted">${esc(lock)}</p>`:''}
    ${C.length?`<ul class="fran-l">${rows}</ul>`:`<p class="small muted">아직 우리 구단 소속 ${FRAN_YRS}시즌 이상인 국내 선수가 없습니다.</p>`}
    <details class="fran-oth"><summary class="small">다른 구단 지정</summary><ul class="small fran-ul">${others}</ul></details></section>`; }
/* 선수 화면 태그와 설명(같은 판정 franNow) */
function franTag(p){ if(!p||p.team==null||p.foreign||Math.max(sponSeason(),G.year)<FRAN_Y)return ''; return franNow(p.team)===p.id?`<span class="pill acc fran-tag" title="${esc(`프랜차이즈 예외 선수: 보수의 절반만 ${tshort(p.team)} 샐러리캡에 들어갑니다`)}">프랜차이즈 지정</span>`:''; }
function franCapTxt(p){ if(!p||p.team==null||p.foreign)return ''; if(isRookie(p))return '신인이라 제외'; if(Math.max(sponSeason(),G.year)<FRAN_Y)return '포함'; const tid=p.team, on=franNow(tid)===p.id, ok=franOk(p,tid), mine=tid===G.user&&!G.unemp, lock=mine?franLockWhy(tid):'x';
  return on?`포함 · <b>프랜차이즈 지정</b>(절반만 반영)${mine&&!lock&&franSelOf(tid,sponSeason())?' <button class="tc-i" data-a="franSet" data-v="">자동으로</button>':''}`:`포함${ok?` · 프랜차이즈 예외 대상(소속 ${franYrs(p,tid)}시즌)${mine&&!lock?` <button class="tc-i" data-a="franSet" data-v="${p.id}">프랜차이즈 지정</button>`:''}`:''}`; }
