/* ===== Finance outlook (owner 12-08: structure of a rival GM game's finance screen, our own numbers). User club only, read only, no RNG.
   Cash in this game moves on the settlement day: the season's income, expenses, owner support, loan principal and the parent's returns all land then
   (08_season_events, budget().endCash is the same sum). Between settlements cash changes only by money paid on the spot (construction, facility
   investment) and by the GM's own loans, which are not scheduled. So the month-by-month projection to the end of next April lists exactly the scheduled
   movements: the settlement (the same figure as '결산 후 예상 현금') and, right after it, the city facility programme payments (57_club_econ facDealsYear).
   A naming-sponsor instalment depends on that season's rank and attendance, so it is shown as conditional and kept out of the total.
   Budget rows reuse the three budgets (19d b3Row); the 운영비 department split reuses the 운영비 line breakdown (b3OpsLines) and the report categories (19b FIN_EC).
   Payroll outlook reuses the 향후 연봉 rows (19b payFutureRows) against the salary cap (capOf). */
/* end of the next April: this April before May, next year's April from May on */
function finOutHorizon(day){ const o=dobj(day); return dnum(o.m<=4?o.y:o.y+1,5,1)-1; }
/* money already spent this fiscal year on a running-cost line (G.spend), by the line label used in budget() */
const FOUT_SPENT={'감독 연봉':S=>S.mgr,'코치진 연봉':S=>S.coach,'부상 방지·병원':S=>(S.med||0)+(S.hosp||0),'해외 스카우트망':S=>S.intl,'전력분석원 연봉':S=>S.data,'프런트 부서 연봉':S=>S.front,'훈련 시설 유지비':S=>S.fac,
  '스카우트 운영':()=>scoutSpent(),'해외 연수':S=>S.dev,'단장 결정 지출':S=>S.etc,'팬 마케팅·구단 이벤트':S=>S.fan,'보유 현금에서 바로 낸 지출':S=>S.opsP};
/* scheduled cash movements between today and the horizon: [{d,l,v,c}] (c: conditional, not in the total) */
function finOutEvents(hz){ const t=team(G.user), b=budget(), L=[], settled=!!(G.last&&G.last.y>=G.year), sd=Math.max(G.day,finYearEnd());
  if(settled||sd>hz)return {L,set:null};
  const rows=[['올해 예상 수입',Math.round(b.I)],['모기업 지원(적자 보전)',Math.round(b.operatingSupport??b.support??0)],[t.indie?'투자사 증자(부채 정리)':'모기업 지원(부채 정리)',Math.round(b.relief||0)],['올해 예상 지출',-Math.round(b.E)],['대출 원금 상환',-Math.round(b.loanRep||0)],
    [t.indie?'투자사 흑자 배당':'모기업 흑자 조정',-Math.round(b.backEst||0)],['모기업 유보금 회수',-Math.round(b.sweepEst||0)],['투자사 배당',-Math.round(b.divEst||0)]].filter(x=>x[1]);
  const net=Math.round(b.endCash-(t.cash||0)), rest=net-sum(rows.map(x=>x[1])); if(rest)rows.push(['기타 결산 조정',rest]); /* the rows add up to endCash exactly */
  L.push({d:sd,l:`${G.year} 시즌 결산`,v:net,rows});
  const y=G.year; for(const o of t.cityOb||[]){ if(facCityActive(o,y)&&!(o.lastY>=y)&&o.prog>0)L.push({d:sd,l:`${(typeof c476GrantCity==='function'&&c476GrantCity(t,o))||'지자체'} 시설 협약 분담금`,v:-Math.round(o.prog)}); }
  const D=t.facSpon; if(D&&y>D.y0&&!(D.lastY>=y)&&D.paid!=null&&D.paid<D.help){ const a=Math.min(D.help-D.paid,y>=D.y1&&!D.miss?D.help-D.paid:Math.round(D.help/FAC_SPON.yrs)); if(a>0)L.push({d:sd,l:`${D.n} 명명권 후원금(성적·관중 조건 충족 시)`,v:Math.round(a),c:1}); }
  return {L,set:sd}; }
/* Most recent actual settlement, without changing either the ledger or an old save. */
function finOutSettlement(tid=G.user){
  const h=[G.last,...(G.history||[]).slice().reverse()].find(x=>x&&x.fins?.[tid]);
  if(!h)return null;
  const f=h.fins[tid],parent=sum((f.inc||[]).filter(x=>finCatI(x[0])==='par').map(x=>x[1]));
  return {y:h.y,income:sum((f.inc||[]).map(x=>x[1]))-parent,expense:sum((f.exp||[]).map(x=>x[1])),parent,before:Number.isFinite(f.cash0)?f.cash0:null,after:Number.isFinite(f.cash)?f.cash:null};
}
function finOutlook(){ if(!G||G.unemp||!team(G.user))return null; const t=team(G.user), hz=finOutHorizon(G.day), cash=Math.round(t.cash||0), E=finOutEvents(hz);
  const months=[]; { const a=dobj(G.day); let y=a.y, m=a.m, run=cash; for(let i=0;i<14;i++){ const s=Math.max(G.day,dnum(y,m,1)), e=Math.min(hz,dnum(m===12?y+1:y,m===12?1:m+1,1)-1); if(s>hz)break;
    const ev=E.L.filter(x=>x.d>=s&&x.d<=e); run+=sum(ev.filter(x=>!x.c).map(x=>x.v)); months.push({y,m,ev,end:run}); m++; if(m>12){ m=1; y++; } } }
  const end=months.length?months[months.length-1].end:cash, ho=dobj(hz);
  /* three budgets: 예산 / 사용 / 예약 / 남음 */
  const r3=b3Of(G.user); let bud=null, dept=null;
  if(r3){ const S=G.spend||{}; let lines=[]; try{ lines=Object.entries(b3OpsLines()); }catch(e){}
    const parts=lines.map(([l,v])=>{ const f=FOUT_SPENT[l], s0=f?Math.round(+f(S)||0):0, sp=v>0?clamp(s0,0,v):0; return {l,v:Math.round(v),sp,pl:Math.round(v)-sp,k:finCatE(l)}; });
    dept=FIN_EC.map(([k,l])=>{ const P=parts.filter(x=>x.k===k); return {k,l,sp:sum(P.map(x=>x.sp)),pl:sum(P.map(x=>x.pl)),v:sum(P.map(x=>x.v)),rows:P.map(x=>[x.l,x.v])}; }).filter(x=>x.rows.length);
    const rs=b3Row(G.user,'s'), rp=b3Row(G.user,'p'), ro=b3Row(G.user,'o'), cr=Math.round(typeof faCompReserve==='function'?faCompReserve(G.user):0), osp=sum(parts.map(x=>x.sp));
    bud=[{k:'s',l:'영입 예산',a:rs.a,u:rs.u-cr,r:cr,left:rs.left},{k:'p',l:'연봉 예산',a:rp.a,u:rp.u,r:0,left:rp.left},{k:'o',l:'운영비',a:ro.a,u:Math.min(osp,ro.u),r:Math.max(0,ro.u-osp),left:ro.left}]; }
  /* payroll outlook: committed domestic payroll for the next three seasons against the cap */
  let pay=[]; try{ const {Y,rows}=payFutureRows(G.user); pay=Y.slice(0,3).map(y=>{ const fix=Math.round(rows.reduce((a,r)=>a+(r.neg&&y!==Y[0]?0:(r.v[y]||0)),0)), neg=rows.filter(r=>r.neg||!(y in r.v)).length, cap=capOf(y); return {y,fix,neg:y===Y[0]?0:neg,cap,room:cap-fix}; }); }catch(e){}
  return {cash,hz,hy:ho.y,months,end,set:E.set,ev:E.L,bud,dept,pay}; }
