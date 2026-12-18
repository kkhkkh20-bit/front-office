/* ===== Club finances, FM style (owner 11-26) =====
   - Report categories: every ledger line (budget()/settlement inc·exp) maps to exactly one category, so category totals always equal the ledger totals.
   - Merchandise: the old '광고·상품' line is split into '광고 수입' (65%) and '유니폼·상품 판매' (35% x merch multiplier from stars, fans, results).
     Off in world build and before the first processed day (G.aiTruth): multiplier 1 and the two lines sum exactly to the old line.
   - Parent-company strength (재력 등급 S~D) from the parent's health plus a fixed per-parent offset (hash, no RNG). It scales the owner support cap
     (deficit cover) from the club's second fiscal year (the first season's budget was agreed at the start). pcEv (19_budget) still multiplies on top for its season.
   - Loans (대출): bank or parent company, interest on the balance (accrued by days), equal principal instalments at each settlement.
     Same rules for every club. AI clubs borrow only to lift negative cash after settlement and prepay when cash is plentiful.
   - Commitments (약정 지출): what is already promised per future fiscal year.
   No main R() calls anywhere in this file. */

/* ---------- categories ---------- */
const FIN_IC=[['tkt','입장 수입'],['bc','중계권'],['spon','스폰서'],['merch','유니폼·상품 판매'],['ad','광고·마케팅 수입'],['stad','구장 부대 수입'],['ps','포스트시즌'],['xfer','이적·보상금 수입'],['par','모기업 지원·출자'],['etc','기타 수입']];
const FIN_EC=[['pay','선수 연봉·계약금'],['staff','감독·코치·스태프'],['fac','시설 유지·구장'],['scout','스카우트·육성·의료'],['mkt','마케팅·팬 행사'],['xfer','이적·보상금 지출'],['tax','세금·기금'],['int','대출 이자'],['ops','구단 운영비'],['ret','모기업 흑자 조정·배당'],['etc','기타 지출']];
function finCatI(l){ l=String(l); if(/^모기업/.test(l))return 'par'; /* 12-06x econ review: '모기업 우승 보너스' is parent money, not postseason own revenue */
  if(/^입장 수입/.test(l))return 'tkt'; if(/중계권/.test(l))return 'bc'; if(/스폰서|명명권/.test(l))return 'spon'; if(/유니폼|상품 판매/.test(l))return 'merch';
  if(/^광고|스타 마케팅/.test(l))return 'ad'; if(/구장 부대|대관|프로모션|매점/.test(l))return 'stad'; if(/포스트시즌|우승 보너스/.test(l))return 'ps';
  if(/보상금|양도금|트레이드|포스팅|이적/.test(l))return 'xfer'; if(/모기업|투자사|출자|증자/.test(l))return 'par'; return 'etc'; }
function finCatE(l){ l=String(l);
  if(/대출 이자/.test(l))return 'int'; if(/^모기업|투자사 배당/.test(l))return 'ret'; if(/보상금·양도금|트레이드/.test(l))return 'xfer'; if(/단장 결정/.test(l))return 'etc';
  if(/선수 연봉|계약금|계약 옵션|방출 정산금/.test(l))return 'pay'; if(/경쟁균형세|발전기금/.test(l))return 'tax';
  if(/감독|코치|단장|전력분석/.test(l))return 'staff'; if(/스카우트|연수|부상 방지|병원|육성|아카데미/.test(l))return 'scout';
  if(/시설|구장|분담금|버스/.test(l))return 'fac'; if(/마케팅|팬|이벤트|응원|프로모션|치어/.test(l))return 'mkt'; if(/운영비/.test(l))return 'ops'; return 'etc'; }
/* inc/exp: [[label, amount],...] as in budget() or a settlement fins. Returns category rows whose totals equal the ledger totals */
function finBreak(inc,exp){ const mk=(L,C,f)=>{ const M=Object.fromEntries(C.map(([k,l])=>[k,{k,l,v:0,rows:[]}])); for(const r of L||[]){ const k=f(r[0]); M[k].v+=r[1]; M[k].rows.push([r[0],r[1]]); } return C.map(([k])=>M[k]); };
  const I=mk(inc,FIN_IC,finCatI), E=mk(exp,FIN_EC,finCatE); return {inc:I,exp:E,I:sum(I.map(x=>x.v)),E:sum(E.map(x=>x.v))}; }
/* Season-ticket share of the ticket line (display split, the sum is the ticket line): fan sentiment, popularity and last season's results */
function finTicketShare(tid){ const t=team(tid), P=prOf(tid), fan=P?P.fan:50; const h=(G.history||[]).slice(-1)[0], o=h&&h.order&&h.order.find(x=>(x.tid??x)===tid), wp=o&&o.w!=null?o.w/Math.max(1,o.w+o.l):.5;
  return clamp(.25+(fan-50)/250+((t.pop||1)-1)*.25+(wp-.5)*.3,.1,.45); }
function finTicketSplit(tid,ticket,share){ const s=share??finTicketShare(tid), a=Math.round(ticket*s); return {season:a,gate:ticket-a,share:s}; }

/* ---------- merchandise ---------- */
const MERCH_SH=.35;
function merchOn(){ return !WORLD_BUILD&&!!G&&!!G.aiTruth; }
/* o: {wp, champ, runner, ps} — season results. Same function for budget() and settlement, user and AI */
function merchMul(tid,o){ o=o||{}; if(!merchOn())return {m:1,star:0,fan:0,res:0,v:0};
  const v=teamStar(tid).v, P=prOf(tid), fan=P?P.fan:50, wp=o.wp??.5;
  const star=clamp((v-70)/250,-.15,.35), fanF=clamp((fan-50)/120,-.3,.3), res=clamp((wp-.5)*1.4,-.2,.2)+(o.champ?.2:o.runner?.1:o.ps?.04:0); /* centred on the measured league average (top-3 star power ~70, seed 11, 5 seasons) */
  const pop=merchPopF(tid); /* cafe 11-28: popular players (스타성, 19c) sell shirts even without top stats */
  const fo=FRT_CAP.mkt.merch*frtShare(tid,'mkt'); /* 12-13 마케팅팀 (95_front_office); 0 when the department is empty */
  return {m:Math.round(clamp(1+star+fanF+res+pop+fo,.55,1.8)*1000)/1000,star,fan:fanF,res,pop,fo,v}; }
/* base: the old '광고·상품' amount (unrounded). Returns the two ledger lines */
function adMerch(tid,base,o){ const all=Math.round(base), ad=Math.round(base*(1-MERCH_SH)), M=merchMul(tid,o); const merch=merchOn()?Math.round(base*MERCH_SH*M.m):all-ad; return {ad,merch,M}; }
function merchResOf(tid,P){ /* season results for merch from a postseason record (G.ps or settlement ps) */ if(!P)return {}; const res=P.res||{}; const made=[P.champ,P.runner,res.po&&res.po[1],res.spo&&res.spo[1],res.wc&&res.wc[1],P.poLose,P.spoLose,P.wcLose,...['cs1','cs1b','cs2','cs2b','dw1','dw2','dw3','dw4','lc0','lc1'].map(k=>res[k]&&res[k][1]),...(P.cs2Lose||[]),...(P.cs1Lose||[])].filter(x=>x!=null).includes(tid); return {champ:P.champ===tid,runner:P.runner===tid,ps:made}; }

/* ---------- parent-company strength (재력 등급) ---------- */
const PC_STR={S:{m:1.2,bank:.45,rate:.04,t:'최상위'},A:{m:1.1,bank:.4,rate:.045,t:'우량'},B:{m:1,bank:.35,rate:.05,t:'보통'},C:{m:.85,bank:.28,rate:.06,t:'약함'},D:{m:.7,bank:.2,rate:.075,t:'위기'}};
function pcStrOf(t){ t=typeof t==='object'?t:team(t); const s=G.ownership&&G.ownership.clubs&&G.ownership.clubs[t.id], par=s&&s.parent;
  const h=par&&Number.isFinite(par.health)?par.health:70, pid=par&&par.id||('parent:'+t.id+':0'), off=(rngHash('pcStr',pid)%1000)/1000;
  const score=Math.round(h+(off-.5)*30), g=score>=88?'S':score>=76?'A':score>=64?'B':score>=52?'C':'D', ev=pcEvOf(t);
  return {g,score,health:Math.round(h),name:par&&par.name||'',...PC_STR[g],ev:ev?{k:ev.k,y:ev.y,m:PC_EV[ev.k].m,t:PC_EV[ev.k].t}:null,on:pcStrOn(t)}; }
/* Applies from the club's second fiscal year (owner support for the first season was agreed at the start). Off in world build and before the first processed day */
function pcStrOn(t){ return !WORLD_BUILD&&!!G&&!!G.aiTruth&&!t.indie; } /* owner 11-27: from the first season (after the first processed day, so the start world is unchanged) */
function pcStrMul(t){ return pcStrOn(t)?PC_STR[pcStrOf(t).g].m:1; }

/* ---------- loans (대출) ---------- */
const LOAN_MIN=500, LOAN_PAR_RATE=.025, LOAN_YRS=[1,2,3,5];
function loanList(tid){ return team(tid).loans||[]; }
function loanDebt(tid,src){ return sum(loanList(tid).filter(l=>!src||l.src===src).map(l=>l.bal||0)); }
/* own revenue (no parent support, capital or relief): last settlement of this club, else an estimate */
function loanRevBase(tid){ const f=G.last&&G.last.fins&&G.last.fins[tid]||(()=>{ const h=[...(G.history||[])].reverse().find(h=>h.fins&&h.fins[tid]); return h&&h.fins[tid]; })();
  if(f)return Math.max(0,Math.round(sum((f.inc||[]).filter(x=>finCatI(x[0])!=='par').map(x=>x[1]))));
  return Math.round(26000*ecoIdx(sponSeason())*(team(tid).market||1)); }
function loanRatio(tid){ const r=loanRevBase(tid); return r>0?loanDebt(tid)/r:0; }
/* Terms a lender offers today. src 'bank' | 'parent' */
function loanTerms(tid,src){ const t=team(tid), P=pcStrOf(t), rev=loanRevBase(tid), debt=loanDebt(tid);
  if(!t.indie&&!(WORLD_BUILD>0))return {ok:false,why:'모기업 구단은 대출을 받지 않습니다. 구단주가 정한 올해 예산(영입·연봉·운영) 안에서 운영합니다.',limit:0,room:0,rate:0}; /* owner 12-02: only independent clubs borrow; existing loans of parent clubs run to repayment */
  if(src==='parent'){ if(t.indie)return {ok:false,why:'독립구단은 모기업이 없습니다.',limit:0,room:0,rate:0};
    const ev=pcEvOf(t), lim=Math.round(supportCap(t)*.3*(ev&&PC_EV[ev.k].m<1?.5:1)*(P.m||1)/100)*100, room=Math.max(0,lim-loanDebt(tid,'parent'));
    if(t.trust<40)return {ok:false,why:`구단주 신뢰가 40 이상이어야 모기업이 빌려줍니다(지금 ${Math.round(t.trust)}).`,limit:lim,room:0,rate:LOAN_PAR_RATE};
    return {ok:room>=LOAN_MIN,why:room>=LOAN_MIN?'':'모기업 차입 한도를 모두 썼습니다.',limit:lim,room,rate:LOAN_PAR_RATE}; }
  const k=t.indie?.25:P.bank, lim=Math.round(rev*k/100)*100, room=Math.max(0,lim-debt), rate=Math.round(((t.indie?.065:P.rate)+(rev>0&&debt/rev>.25?.01:0))*1000)/1000;
  return {ok:room>=LOAN_MIN,why:room>=LOAN_MIN?'':'은행 대출 한도(지난 시즌 자체 수입 기준)를 모두 썼습니다.',limit:lim,room,rate}; }
/* settlement day estimate for a fiscal year (Nov 5) */
const loanSetDay=y=>dnum(y,11,5);
/* 12-18 QC #2: the first principal is due at the first settlement at least 120 days away, by the real settlement day (finYearEnd), not Nov 5 */
function loanFirstRepayYear(){ return sponSeason()===G.year&&finYearEnd()-G.day>=120?G.year:G.year+1; }
function loanFirstInterest(amount,rate,year){
  const fiscal=sponSeason(), first=finYearEnd();
  const start=year>fiscal?first:G.day, end=year>fiscal?loanSetDay(year):first;
  return Math.round(amount*rate*Math.max(0,end-start)/365);
}
/* 12-18 QC #4: what a new loan costs before and at its first principal, by the settlement's own rows (loanDueRow). now: this fiscal year's
   settlement (interest from today, principal only when it is also the first principal year); first: the first principal year, its principal and interest. Pure */
function loanPreview(amount,rate,yrs){ const fy=sponSeason(), y1=loanFirstRepayYear(), l={amt:amount,bal:amount,rate,n:yrs,y1,from:G.day,accI:0};
  const now=loanDueRow(l,fy,finYearEnd()), rep1=y1===fy?now.rep:loanDueRow(l,y1,loanSetDay(y1)).rep;
  return {fy,now:{int:now.int,rep:now.rep},first:{y:y1,rep:rep1,int:y1===fy?now.int:loanFirstInterest(amount,rate,y1)}}; }
/* Take a loan. First instalment at the first settlement at least 120 days away. Returns the loan or an error string */
function loanTake(tid,src,amt,yrs,o){ const t=team(tid); amt=Math.round(+amt||0); yrs=+yrs||3; if(G.unemp&&tid===G.user)return '구단을 맡고 있지 않습니다.';
  if(!LOAN_YRS.includes(yrs))return '상환 기간은 1·2·3·5년 중에서 고릅니다.'; const T=loanTerms(tid,src); if(!T.ok)return T.why;
  if(amt<LOAN_MIN)return `최소 ${money(LOAN_MIN)}부터 빌릴 수 있습니다.`; if(amt>T.room)return `한도를 넘습니다(남은 한도 ${money(T.room)}).`;
  const y1=loanFirstRepayYear(); const L=t.loans=t.loans||[]; G.loanSeq=(G.loanSeq||0)+1;
  const l={id:G.loanSeq,src,amt,bal:amt,rate:T.rate,n:yrs,y1,from:G.day,d:G.day,y:G.year,accI:0}; L.push(l); t.cash=(t.cash||0)+amt; try{ b3Grant(tid,amt,'s'); const r3=b3Of(tid); if(r3){ l.gS=amt; l.gFy=r3.fy; } }catch(e){} /* gS/gFy: the 영입 예산 this loan added this fiscal year, taken back by an early repayment (loanRepay) */ /* 19d: loan money goes to the 영입 예산; repayments are held from next year's pool */
  if(tid===G.user&&!G.unemp){ try{ chron('finance',`${src==='parent'?'모기업 차입':'은행 대출'} ${money(amt)} · 연 ${(T.rate*100).toFixed(1)}% · ${yrs}년 분할 상환`,null,tid,{source:'loan:'+l.id}); }catch(e){} }
  else if(!(o&&o.quiet)){ try{ wire('구단',`${tshort(tid)}, ${src==='parent'?'모기업에서':'은행에서'} ${money(amt)} 차입`,{tid}); }catch(e){} }
  return l; }
/* Protect the same commitments as other cash payments. Only this loan's released fiscal principal can fund its own payoff. */
function loanRepayCash(tid,l,amt){
  const t=team(tid),fy=sponSeason(),day=loanSetDay(fy),released=loanDueRow(l,fy,day).rep-loanDueRow({...l,bal:l.bal-amt},fy,day).rep;
  return Math.max(0,Math.min(t.cash||0,sdCash(tid)-(t.indie?newStadDue(tid):0)+released));
}
function loanRepayWhy(tid,l,amt){ const free=loanRepayCash(tid,l,amt); return free<amt?`약정 지출을 남기면 조기 상환에 쓸 현금이 모자랍니다(가용 현금 ${money(free)}).`:''; }
/* Early repayment (all or part). Interest so far stays on the loan and is charged at the next settlement */
function loanRepay(tid,id,amt){ const t=team(tid), l=loanList(tid).find(x=>x.id===+id); if(!l)return '대출을 찾지 못했습니다.'; amt=Math.min(l.bal,Math.round(+amt||l.bal));
  if(amt<=0)return '갚을 금액이 없습니다.'; const why=loanRepayWhy(tid,l,amt); if(why)return why;
  l.accI=Math.round((l.accI||0)+l.bal*l.rate*Math.max(0,G.day-l.from)/365); l.from=G.day; l.bal-=amt; t.cash-=amt; loanRepayB3(tid,l,amt); return l; }
/* review 12-05 #64 (loan exploit: borrow 10억 and repay it the same day, three times = cash and debt unchanged, 영입 예산 +30억). An early repayment in the fiscal year
   of the loan takes back the 영입 예산 that loan added, up to what is still unspent (money already spent stays spent: no negative budget, no double charge with the
   next settlement's principal hold, which follows the lower balance). Cross-year: the grant already went through settlement, nothing to take back. Every club the same; no RNG */
function loanRepayB3(tid,l,amt){ if(!(l.gS>0))return 0; const r=b3Of(tid); if(!r||r.fy!==l.gFy){ delete l.gS; delete l.gFy; return 0; } const left=b3Left(tid,'s'), back=Math.max(0,Math.min(amt,l.gS,left==null?0:Math.floor(left))); l.gS-=back; if(back)b3Grant(tid,-back,'s'); if(!(l.gS>0)||l.bal<=0){ delete l.gS; delete l.gFy; } return back; }
/* What the next settlement of fiscal year y (on day) charges: interest (expense line) and principal (cash out). Pure */
function loanDueRow(l,y,day){
  const int=Math.round((l.accI||0)+l.bal*l.rate*Math.max(0,day-l.from)/365);
  const rep=y>=l.y1?(y>=l.y1+l.n-1?l.bal:Math.min(l.bal,Math.round(l.amt/l.n))):0;
  return {id:l.id,int,rep};
}
function loanDue(tid,y,day){
  const rows=loanList(tid).map(l=>loanDueRow(l,y,day));
  return {int:sum(rows.map(r=>r.int)),rep:sum(rows.map(r=>r.rep)),rows};
}
/* principal the next settlement takes from cash: reserved like the FA bonus due */
function loanHold(tid){ try{ const L=loanList(tid); if(!L.length)return 0; return loanDue(tid,sponSeason(),loanSetDay(sponSeason())).rep; }catch(e){ return 0; } }
/* Settlement: charge interest (already in exp), take principal, roll the accrual date, drop finished loans */
function loanSettle(t,y,day,D=loanDue(t.id,y,day)){
  loanList(t.id).forEach((l,i)=>{ l.bal-=D.rows[i].rep; l.accI=0; l.from=day; });
  if(t.loans){ t.loans=t.loans.filter(l=>l.bal>0); if(!t.loans.length)delete t.loans; }
  return D;
}
/* Owner trust hit for heavy debt (same for every club): debt over 35% of own revenue -2, over 60% -4 */
function loanTrustPen(debt,rev){ const r=rev>0?debt/rev:(debt>0?1:0); return r>.6?-4:r>.35?-2:0; }
/* AI clubs after settlement: borrow only to lift cash that is still below -20억 (parent first, then bank, 3 years), never to fund spending;
   prepay when cash is well above the club's buffer. Returns {take, pre} */
function aiLoanYear(t){ if(t.id===ME()||WORLD_BUILD||!G.aiTruth)return {take:0,pre:0}; const EI=ecoIdx(sponSeason()); let take=0,pre=0;
  if((t.cash||0)<-2000*EI&&loanRatio(t.id)<.5){ for(const src of ['parent','bank']){ const need=Math.ceil(-(t.cash||0)/100)*100; if(need<LOAN_MIN)break; const T=loanTerms(t.id,src); if(!T.ok)continue; const a=Math.min(need,Math.floor(T.room/100)*100); if(a<LOAN_MIN)continue; const l=loanTake(t.id,src,a,3); if(l&&typeof l==='object')take+=a; } }
  else if(loanList(t.id).length){ const spare=(t.cash||0)-aiBuffer(t)-3000*EI; for(const l of [...loanList(t.id)].sort((a,b)=>b.rate-a.rate)){ const a=Math.min(l.bal,Math.floor((spare-pre)/100)*100); if(a<LOAN_MIN)break; const r=loanRepay(t.id,l.id,a); if(r&&typeof r==='object')pre+=a; } }
  return {take,pre}; }

/* ---------- commitments (약정 지출) ---------- */
/* Future salary table (was in the finance tab UI; engine so commitments and tests share it) */
function payFutureRows(tid,includeCap=true,years=5){ const y0=ctSeason(), Y=Array.from({length:years},(_,i)=>y0+i);
  const cap=(p,year)=>includeCap?(capBAt(p,year)||0):0;
  // A national-team call-up is still on the club's payroll.
  const pre=preSeason(y0),pool=pre?domPayNext(tid,y0):domPayOf(tid);
  const rows=pool.map(p=>{ const v={}; let guar=0; const left=p.faC?Math.max(1,p.yrs||1):(p.ext?Math.max(1,p.yrs||1):1);
    for(let i=0;i<left&&i<years;i++){ if(p.faC||p.ext||i===0){ v[Y[i]]=(i===0&&pre?salNext(p):p.sal)+cap(p,Y[i]); if(p.faC||p.ext)guar+=v[Y[i]]; } }
    const x=p.extNext; if(x){ const st=y0+((p.faC||p.ext)?left:1); for(let i=0;i<(x.years||1);i++){ const yy=st+i; if(yy>Y[years-1])break; v[yy]=x.annual+cap(p,yy); guar+=v[yy]; } }
    const lastY=Math.max(...Object.keys(v).map(Number)); return {p,v,guar,lastY,neg:!(p.faC||p.ext||x)}; });
  return {Y,rows:rows.sort((a,b)=>b.guar-a.guar||b.p.sal-a.p.sal)}; }
/* stadium instalments from the current account: same rule as newStadDue (thirds, last one takes the rest) */
function stadDueSched(tid,n){ const N=newStadAcct(tid), out=[]; if(!N){ for(let i=0;i<n;i++)out.push(0); return out; } let left=newStadLeft(N); const k=Math.round(N.cost/3); for(let i=0;i<n;i++){ const d=left<=0?0:left<=k*1.5?left:k; out.push(d); left-=d; } return out; }
/* loan schedule per fiscal year: principal and interest (first year exact as loanDue, later years on the remaining balance) */
function loanSched(tid,Y){
  const rep=Y.map(()=>0), int=Y.map(()=>0);
  for(const loan of loanList(tid)){
    const l={...loan};
    Y.forEach((y,i)=>{
      const day=y===sponSeason()?finYearEnd():loanSetDay(y), due=loanDueRow(l,y,day);
      rep[i]+=due.rep; int[i]+=due.int;
      l.bal-=due.rep; l.accI=0; l.from=Math.max(l.from,day);
    });
  }
  return {rep,int};
}
/* Explicit start/end seasons survive the December accounting cutoff; remaining years alone are for older terms. */
function staffCmtOn(c,y0,i){ if(Number.isFinite(c.cs)&&Number.isFinite(c.ce))return y0+i>=c.cs&&y0+i<=c.ce; const off=c.cs!=null&&c.cs>y0?c.cs-y0:0; return i>=off&&i<off+(c.yrs??1); }
/* Rows [label, [per fiscal year...]] for fiscal years Y (first = the next settlement) */
function commitView(tid){ tid=tid??G.user; const t=team(tid), y0=sponSeason(), Y=[0,1,2,3,4].map(i=>y0+i), me=tid===ME(), S=me?(G.spend||{}):{};
  const PF=payFutureRows(tid,false), pay=Y.map(y=>Math.round(PF.rows.reduce((a,r)=>a+(r.neg&&y!==PF.Y[0]?0:(r.v[y]||0)),0)));
  const imports=playersOf(tid).filter(p=>p.foreign);
  const fsal=Y.map(y=>Math.round(sum(imports.map(p=>foreignCommitSalary(p,y)??0))));
  const coaches=Object.values((G.coach&&G.coach[tid])||{}).concat(axOf(tid));
  const current=Y.includes(G.year)&&G.coachStay?.[tid]?Object.values(coachesWork(tid)).concat(axOf(tid)):coaches;
  /* A playing-coach allowance is current payroll, not a guaranteed future contract. Read the records without refreshing their positions. */
  const pcPay=Y[0]===G.year?Object.entries(G.pcoach||{}).reduce((v,[id,r])=>{const p=G.players[id];return v+(r?.tid===tid&&p?.team===tid&&pcWorking(p,r)?r.sal||0:0);},0):0;
  const staff=Y.map((y,i)=>{ let v=y===G.year?pcPay:0; const m=G.mgr&&G.mgr[tid]; if(m&&!m.interim&&staffCmtOn(m,y0,i))v+=m.sal||0; for(const c of (y===G.year?current:coaches))if(c&&staffCmtOn(c,y0,i))v+=c.sal||0; return Math.round(v); });
  const bonus=Y.map((y,i)=>i===0?Math.round((S.faB||0)+(t.faBDue||0)):0), trade=Y.map((y,i)=>i===0?Math.round(S.trC||0):0);
  const stad=stadDueSched(tid,Y.length), L=loanSched(tid,Y);
  const rows=[['국내 선수 연봉(계약 확정)',pay,'pay'],['외국인 선수 연봉',fsal,'pay'],['감독·코치 연봉(계약 기간)',staff,'staff'],['FA·다년 계약금(결산 때 지급)',bonus,'pay'],['트레이드 약정 현금',trade,'xfer'],['신구장 분담금',stad,'fac'],['대출 원금 상환',L.rep,'loan'],['대출 이자(예상)',L.int,'int']];
  return {Y,rows,tot:Y.map((y,i)=>sum(rows.map(r=>r[1][i]))),salY:PF.Y}; }

/* ---------- budget plan snapshot (for "projection vs budget") ---------- */
/* Taken once per budget lock (lock date), from the first processed day: never at new game, so the start world is unchanged */
function finPlanSnap(){ if(WORLD_BUILD||!G||G.unemp||!G.aiTruth)return; const lk=G.bLocks&&G.bLocks[G.user]; const fy=sponSeason(); const P=G.finPlan;
  if(!lk||lk.fy!==fy)return; /* only read an existing lock: budget() would create one (that must stay where the game makes it) */ if(P&&P.tid===G.user&&P.fy===fy&&P.ld===lk.d)return; let b; try{ b=budget(); }catch(e){ return; } const B=finBreak(b.inc,b.exp);
  G.finPlan={tid:G.user,fy,d:G.day,ld:lk.d,inc:Object.fromEntries(B.inc.map(x=>[x.k,Math.round(x.v)])),exp:Object.fromEntries(B.exp.map(x=>[x.k,Math.round(x.v)]))}; }
/* Monthly matchday income of the current season (from stadGame) */
function finMonthly(tid){ const A=G.sea&&G.sea.att&&G.sea.att[tid]; const M=(A&&A.mo)||{}; return Object.keys(M).map(Number).sort((a,b)=>a-b).map(m=>({m,...M[m],tk:Math.round(M[m].tk),fb:Math.round(M[m].fb)})); }

/* ---------- old saves ---------- */
/* Idempotent, RNG-free: drop malformed loans, fill missing fields, keep the loan id counter above every id */
function loanMigrate(){
  if(!G||!G.teams)return 0;
  let n=0;
  const savedId=id=>Number.isSafeInteger(+id)&&+id>0?+id:0;
  let mx=savedId(G.loanSeq);
  const loans=[];
  for(const t of G.teams){
    if(t.loans==null)continue;
    if(!Array.isArray(t.loans)){ delete t.loans; n++; continue; }
    // An early repayment may leave unpaid interest on a zero balance.
    const valid=t.loans.filter(l=>l&&Number.isFinite(l.bal)&&(l.bal>0||l.bal===0&&l.accI>0)&&Number.isFinite(l.rate));
    if(valid.length!==t.loans.length){ t.loans=valid; n++; }
    if(!valid.length){ delete t.loans; n++; }
    for(const l of valid){ loans.push(l); mx=Math.max(mx,savedId(l.id)); }
  }
  // Reserve all existing ids before allocating replacements, including later clubs' loans.
  const used=new Set();
  for(const l of loans){
    const id=savedId(l.id);
    const next=id&&!used.has(id)?id:++mx;
    if(l.id!==next){ l.id=next; n++; }
    used.add(next);
    if(l.accI==null){ l.accI=0; n++; }
    if(l.from==null){ l.from=l.d??G.day; n++; }
    if(!(l.n>=1)){ l.n=1; n++; }
    if(l.amt==null){ l.amt=l.bal; n++; }
    if(l.y1==null){ l.y1=sponSeason(); n++; }
  }
  if(mx!==G.loanSeq&&(mx>0||G.loanSeq!=null)){ G.loanSeq=mx; n++; }
  return n;
}
