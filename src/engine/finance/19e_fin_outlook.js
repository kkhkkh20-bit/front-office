/* ===== Finance outlook (owner 12-08: structure of a rival GM game's finance screen, our own numbers). User club only, read only, no RNG.
   Cash in this game moves on the settlement day: the season's income, expenses, owner support, loan principal and the parent's returns all land then
   (08_season_events, budget().endCash is the same sum). Between settlements cash changes only by money paid on the spot (construction, facility
   investment) and by the GM's own loans, which are not scheduled. So the month-by-month projection to the end of next April lists exactly the scheduled
   movements: the settlement (the same figure as '결산 후 예상 현금') and, right after it, the city facility programme payments (57_club_econ facDealsYear).
   A naming-sponsor instalment or termination refund depends on that season's rank and attendance, so both are shown as conditional and kept out of the total.
   Budget rows reuse the three budgets (19d b3Row); the 운영비 department split reuses the 운영비 line breakdown (b3OpsLines) and the report categories (19b FIN_EC).
   Payroll outlook reuses the 향후 연봉 rows (19b payFutureRows) against the salary cap (capOf). */
/* end of the next April: this April before May, next year's April from May on */
function finOutHorizon(day){ const o=dobj(day); return dnum(o.m<=4?o.y:o.y+1,5,1)-1; }
/* money already spent this fiscal year on a running-cost line (G.spend), by the line label used in budget() */
const FOUT_SPENT={'감독 연봉':S=>S.mgr,'코치진 연봉':S=>S.coach,'스태프 운영비(평균)':S=>S.staff,'부상 방지·병원·의무 스태프':S=>(S.med||0)+(S.hosp||0),'해외 스카우트망':S=>S.intl,'전력분석원 연봉':S=>S.data,'프런트 부서 연봉':S=>S.front,'훈련 시설 유지비':S=>S.fac,
  '스카우트 운영':()=>scoutSpent(),'해외 연수':S=>S.dev,'단장 결정 지출':S=>S.etc,[INC_L]:S=>S.xinc,'팬 마케팅·구단 이벤트':S=>(S.fan||0)-(S.goods||0)-(S.merch||0),'보유 현금에서 바로 낸 지출':S=>S.opsP,
  '프로모션 데이 비용':()=>{
    const p=sponSeason()===G.year&&G.sea?.promo?.[G.user];
    return p?Math.max(0,Math.round(p.cost||0)-Math.round(p.inc||0)):0;
  }};
/* scheduled cash movements between today and the horizon: [{d,l,v,c}] (c: conditional, not in the total) */
function finOutEvents(hz){ const t=team(G.user), b=budget(), L=[], settled=!!(G.last&&G.last.y>=G.year), sd=Math.max(G.day,finYearEnd());
  // Keep the annual reconciliation available even when the monthly horizon
  // ends before the next settlement. Never book it early in L.
  const rows=[['올해 예상 수입',Math.round(b.I)],['모기업 지원(적자 보전)',Math.round(b.operatingSupport??b.support??0)],[t.indie?'투자사 증자(부채 정리)':'모기업 지원(부채 정리)',Math.round(b.relief||0)],['올해 예상 지출',-Math.round(b.E)],['대출 원금 상환',-Math.round(b.loanRep||0)],
    [t.indie?'투자사 흑자 배당':'모기업 흑자 조정',-Math.round(b.backEst||0)],['모기업 유보금 회수',-Math.round(b.sweepEst||0)],['투자사 배당',-Math.round(b.divEst||0)]].filter(x=>x[1]);
  const net=Math.round(b.endCash)-Math.round(t.cash||0), rest=net-sum(rows.map(x=>x[1])); if(rest)rows.push(['기타 결산 조정',rest]); /* the rows add up to endCash exactly */
  const closing={d:sd,l:`${sponSeason()} 시즌 결산`,v:net,rows};
  if(settled||sd>hz)return {L,set:null,closing};
  L.push(closing);
  /* 12-17 QC #1·#2: replay facDealsYear (57_club_econ) in its order on the cash left right after the settlement.
     Sponsor first: its instalment needs this season's rank and attendance, so both outcomes stay conditional (c) and out of the
     running cash; after one missed year the other outcome is the early termination and its refund. Then each city programme
     against the cash at that moment: a class that would leave cash under -20억 is not held, and the second missed year is the
     grant refund instead of the class fee. An independent club pays refunds from cash on the spot; a parent club books them to the
     next settlement (ledger etc), so for it the refund is listed apart from this month's cash. */
  const y=G.year, D=t.facSpon; let run=Math.round(b.endCash);
  if(D&&y>=D.y0&&!(D.lastY>=y)){
    const a=y>D.y0&&D.paid!=null&&D.paid<D.help?Math.min(D.help-D.paid,y>=D.y1&&!D.miss?D.help-D.paid:Math.round(D.help/FAC_SPON.yrs)):0;
    const back=D.miss>=1?Math.round((D.paid??D.help)*FAC_SPON.back):0;
    const A=G.sea&&G.sea.att&&G.sea.att[t.id], occ=A&&A.cap?A.sum/A.cap:null; let rk=null; try{ rk=rankOf(t.id); }catch(e){}
    const now=[rk?rk+'위':'',occ!=null?`관중 ${Math.round(occ*100)}%`:''].filter(Boolean).join('·'), cond=`${FAC_SPON.rk}위 안·관중 ${Math.round(FAC_SPON.occ*100)}%`;
    if(a>0)L.push({d:sd,l:`${D.n} 명명권 후원금(${cond} 충족 시)`,v:Math.round(a),c:1});
    if(back>0)L.push({d:sd,l:`${D.n} 명명권 해지 반환금(${cond} 미달 시${now?', 지금 '+now:''}${t.indie?'':', 다음 결산에서 정산'})`,v:-back,c:1});
  }
  for(const o of t.cityOb||[]){ if(!facCityActive(o,y)||o.lastY>=y)continue; const city=(typeof c476GrantCity==='function'&&c476GrantCity(t,o))||'지자체', prog=Math.round(o.prog||0);
    if(run-prog<-2000){ const back=o.miss>=1&&o.help?Math.round(o.help*FAC_SPON.back):0;
      if(back){ if(t.indie){ L.push({d:sd,l:`${city} 시설 보조금 반환(지역 야구 교실 두 해 미개최)`,v:-back}); run-=back; } else L.push({d:sd,l:`${city} 시설 보조금 반환(지역 야구 교실 두 해 미개최, 다음 결산에서 정산)`,v:-back,c:1}); }
      else L.push({d:sd,l:`${city} 지역 야구 교실 못 엶(현금 부족, 한 번 더 못 열면 보조금 ${money(Math.round((o.help||0)*FAC_SPON.back))} 반환)`,v:0,c:1});
      continue; }
    if(prog>0){ L.push({d:sd,l:`${city} 시설 협약 분담금`,v:-prog}); run-=prog; } }
  return {L,set:sd,closing}; }
/* Most recent actual settlement, without changing either the ledger or an old save. */
function finOutSettlement(tid=G.user){
  const h=[G.last,...(G.history||[]).slice().reverse()].find(x=>x&&x.fins?.[tid]);
  if(!h)return null;
  const f=h.fins[tid],parent=sum((f.inc||[]).filter(x=>finCatI(x[0])==='par').map(x=>x[1]));
  return {y:h.y,income:sum((f.inc||[]).map(x=>x[1]))-parent,expense:sum((f.exp||[]).map(x=>x[1])),parent,before:Number.isFinite(f.cash0)?f.cash0:null,after:Number.isFinite(f.cash)?f.cash:null};
}
/* Contract totals and cap space are different quantities. The active year
   uses the exact assessment. Later seasons count only known commitments,
   with today's eligibility, the designated exception and remaining charges. */
function finContractCap(tid,y,rows){
  if(y===sponSeason())return capInfo(tid).pay;
  if(y<sponSeason())return capPay(tid);
  return finCommittedPool(tid,y,rows).base;
}
function finCommittedPool(tid,y,rows,bids){
  const amounts=new Map(rows.filter(r=>!r.neg&&r.v[y]!=null).map(r=>[r.p.id,r.v[y]]));
  const pool=domPayNext(tid,y).filter(p=>amounts.has(p.id));
  for(const b of bids||[]){
    const p=G.players[b.pid];
    if(!p||milCapOut(p,y))continue;
    amounts.set(b.pid,b.charge);
    if(!pool.includes(p))pool.push(p);
  }
  const value=p=>amounts.get(p.id), fid=franFromPayroll(tid,pool,value,y);
  const counted=pool.filter(p=>p.draft?.y!==y-1).map(p=>capAmt(p,tid,value(p),fid));
  const top=counted.concat(capDeadA(tid,y)).sort((a,b)=>b-a).slice(0,40);
  return {base:sum(top),k40:top[39]||0};
}
/* Shared by the budget screen and the outlook. b3Row has already reserved
   outstanding FA compensation and projected operating costs. Split those
   amounts out of "used" exactly once and keep its official balance. */
function finBudgetUse(r3=b3Of(G.user)){
  const parts=[];
  if(!r3)return {bud:null,dept:null,parts,lines:[]};
  const S=G.spend||{}, lines=Object.entries(b3OpsLines());
  // These amounts already left the bank. budget() merges them into each
  // annual line alongside the current GM's charges and the remaining costs.
  const paid=G.hoL?.[fyNow()+':'+G.user]?.exp;
  const prior=finPredecessorOps(team(G.user),sponSeason());
  const rs=b3Row(G.user,'s'), rp=b3Row(G.user,'p'), ro=b3Row(G.user,'o');
  const cr=Math.round(faCompReserve(G.user))+(rs.held||0);
  for(const [l,v] of lines){
    const f=FOUT_SPENT[l], booked=Math.round((f?+f(S)||0:0)+(paid?.[l]||0)+(prior[l]||0));
    // A previous year's fee refunded today reduces spending to date. It
    // must never appear as negative future overhead or expand the budget twice.
    const sp=v<0?v:clamp(booked,0,v);
    parts.push({l,v,sp,pl:v-sp,k:finCatE(l)});
  }
  // Budget lines are rounded separately for display. Reconcile to the
  // authoritative total rounded just once by b3OpsNow.
  const diff=ro.u-sum(parts.map(x=>x.v));
  if(diff)parts.push({l:'반올림 차이',v:diff,sp:diff,pl:0,k:'etc'});
  const dept=FIN_EC.map(([k,l])=>{
    const P=parts.filter(x=>x.k===k);
    return {k,l,sp:sum(P.map(x=>x.sp)),pl:sum(P.map(x=>x.pl)),v:sum(P.map(x=>x.v)),rows:P.map(x=>[x.l,x.v])};
  }).filter(x=>x.rows.length);
  const osp=sum(parts.map(x=>x.sp));
  const bud=[
    {k:'s',l:'영입 예산',a:rs.a,u:rs.u-cr,r:cr,left:rs.left},
    {k:'p',l:'연봉 예산',a:rp.a,u:rp.u-(rp.held||0),r:rp.held||0,left:rp.left},
    {k:'o',l:'운영비',a:ro.a,u:osp,r:ro.u-osp,left:ro.left}
  ];
  return {bud,dept,parts,lines};
}
function finOutlook(){ if(!G||G.unemp||!team(G.user))return null; const t=team(G.user), hz=finOutHorizon(G.day), cash=Math.round(t.cash||0), E=finOutEvents(hz);
  const months=[]; { const a=dobj(G.day); let y=a.y, m=a.m, run=cash; for(let i=0;i<14;i++){ const s=Math.max(G.day,dnum(y,m,1)), e=Math.min(hz,dnum(m===12?y+1:y,m===12?1:m+1,1)-1); if(s>hz)break;
    const ev=E.L.filter(x=>x.d>=s&&x.d<=e); run+=sum(ev.filter(x=>!x.c).map(x=>x.v)); months.push({y,m,ev,end:run}); m++; if(m>12){ m=1; y++; } } }
  const end=months.length?months[months.length-1].end:cash, ho=dobj(hz);
  const {bud,dept}=finBudgetUse();
  /* payroll outlook: committed domestic payroll for the next three seasons against the cap */
  const {Y,rows}=payFutureRows(G.user);
  const pay=Y.filter(y=>y>=sponSeason()).slice(0,3).map(y=>{
    const fix=Math.round(sum(rows.map(r=>r.neg&&y!==Y[0]?0:(r.v[y]||0))));
    const neg=rows.filter(r=>r.neg||!(y in r.v)).length;
    const cap=capOf(y), counted=finContractCap(G.user,y,rows);
    return {y,fix,neg:y===Y[0]?0:neg,cap,room:cap-fix,counted,capRoom:cap-counted};
  });
  return {cash,hz,hy:ho.y,months,end,set:E.set,closing:E.closing,ev:E.L,bud,dept,pay}; }
