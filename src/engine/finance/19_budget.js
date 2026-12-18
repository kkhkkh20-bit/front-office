/* ===== 재정 장부 공통 창구 =====
 우리 구단은 결산 장부 G.spend[key]에 쌓았다가 결산 때 반영하고, AI 구단은 현금 t.cash를 바로 바꾼다. 이 분기는 여기서만 한다.
 amt: 지출이면 양수(환급·취소는 음수). o.inc: 수입 항목(우리 G.spend[key]+=amt, AI 현금 +amt)
 o.me: 우리 장부 판정을 호출부가 정할 때(기본 tid===ME()). 장부 회차·이직 여부까지 보는 곳은 그 판정을 넘긴다
 o.ho: AI 구단 연간 장부(hoBook) 항목. 이름이면 지출(o.inc면 수입)로 amt를 적고, [수입목록, 지출목록]이면 그대로 넘긴다
 돌려주는 값: 우리 장부에 적었으면 true */
function ledger(tid,key,amt,o){
  const me=o&&o.me!=null?!!o.me:tid===ME(),inc=!!(o&&o.inc);
  let cover=false;
  try{ cover=b3Led(tid,key,amt,inc); }catch(e){}
  if(me){
    G.spend=G.spend||{};
    G.spend[key]=(G.spend[key]||0)+amt;
  }else{
    if(inc)team(tid).cash+=amt; else team(tid).cash-=amt;
    const ho=o&&o.ho;
    if(ho){ if(Array.isArray(ho))hoBook(tid,ho[0],ho[1]); else if(inc)hoBook(tid,[[ho,amt]],[]); else hoBook(tid,[],[[ho,amt]]); }
  }
  // Read the actual shortfall only after the charge reaches the books.
  // The same signing money cannot finance another action before tomorrow.
  if(!inc&&B3_OPS_KEYS[key]&&!_b3NoOps&&!WORLD_BUILD)b3RevenueDraw(tid);
  if(cover)b3IndieCover(tid);
  return me;
}
/* 지금 단장이 맡은 구단의 결산 장부에만 적는 일회성 지출·수입(이벤트 비용 등). 호출부가 이미 우리 구단 일로 정한 곳 */
function ledgerMe(key,amt){ return ledger(G.user,key,amt,{me:true}); }
/* owner 12-17 (cafe 부올, 운영비 always short): costs the GM cannot control (league fines on the club for a bench-clearing brawl or doping, sponsor loss after a
   player scandal, outside-specialist injury treatment) used to land in 'etc'/'hosp' and ate the small discretionary part of 운영비 (D, usually 15억).
   They now go to their own ledger key 'xinc' (budget line INC_L): not a running cost, so 운영비 is untouched; the user's club pays it from cash at settlement
   (shown on the settlement statement, so the year's result and next year's owner support still see it); an AI club pays it from cash as before, but it no longer
   counts in its 운영비 ledger (b3Led: 'xinc' is not in B3_OPS_KEYS). Same function for every club. While the world is built the old key is kept, so a new world is
   unchanged. The first booking marks the save (G.xincMig) so the old-save migration (incidentMig) never moves a booking made by this rule. No RNG */
const INC_L='돌발 비용(결산 정산)';
function incidentCost(tid,amt,o,old='etc'){ if(!amt)return false; if(WORLD_BUILD>0)return ledger(tid,old,amt,o); if(G)G.xincMig=1; return ledger(tid,'xinc',amt,o); }
/* old saves: this fiscal year's fines and scandal sponsor losses already booked in 'etc' move to 'xinc' (user) or out of the 운영비 ledger r.uO (AI), once.
   Found from the incident log (bench-clearing level 2 and doping club fines) and the kept scandal decisions (sponsor loss, minus the half already won back).
   Never more than the user's 'etc' still holds beyond trade cash and capex overflow. Specialist treatment fees cannot be told apart from the hospital fee in an
   old save, so they stay where they are. Idempotent (G.xincMig), no RNG */
function incidentMig(){
  if(!G||WORLD_BUILD>0||G.xincMig||!Array.isArray(G.teams))return;
  G.xincMig=1;
  const L=(G.inc&&G.inc.L)||[], fine=(tid,from)=>sum(L.filter(x=>x&&x.tid===tid&&x.d>=from&&(x.k==='bc'&&x.lv===2||x.k==='dp')).map(x=>x.k==='dp'?INC.dope.club:KBN_BC.club));
  for(const t of G.teams){ const r=t.b3; if(!r||t.id===G.user&&!G.unemp||r.fy!==sponSeason())continue; const v=Math.min(Math.max(0,r.uO||0),fine(t.id,r.d??-Infinity)); if(v>0)r.uO=Math.round(r.uO-v); }
  if(G.unemp||!G.spend)return;
  const S=G.spend, from=G.last&&G.last.d!=null?G.last.d+1:-Infinity;
  const pend=(G.evf||[]).filter(f=>f&&f.k==='scandal');
  let v=fine(G.user,from);
  for(const e of G.evs||[]){ if(!e||e.k!=='scandal'||!(e.day>=from)||!(e.data&&e.data.sp>0))continue; const sp=e.data.sp; let i=e.pick; if(e.data.v==null&&i>=2)i+=2;
    const back=e.done&&i>=4&&!pend.some(f=>f.data&&f.data.sp===sp&&f.data.c>=2)?Math.round(sp*.5):0; v+=Math.max(0,sp-back); }
  const etc=S.etc||0, tr=Math.min(S.trC||0,etc), cx=Math.min(S.etcCx||0,Math.max(0,etc-tr)), mv=Math.round(Math.min(v,Math.max(0,etc-tr-cx)));
  if(mv>0){ S.etc=etc-mv; S.xinc=(S.xinc||0)+mv; }
}
/* 공사·보수처럼 그 자리에서 치르는 지출: 우리 구단은 현금에서 낼 수 있는 만큼(spendPay)만 그 항목에 적고 모자란 몫은 spendPay가 기타 지출로 넘긴다.
 AI 구단은 현금에서 전액. 돌려주는 값: 현금에서 낸 몫(AI는 전액)
 key는 이미 낸 돈 항목(SPEND_PAID)만: 결산·이직 정산(spendHandOff)이 다시 빼지 않고 예산표에 따로 보인다. 결산 때 낼 항목(fac·etc 등)에 적으면 두 번 빠진다(원장 검수 11-19) */
const SPEND_PAID={stad:'구장 공사비',facB:'시설 투자',opsP:'보유 현금에서 바로 낸 지출'}; /* opsP: 보조금·후원금 반환, 지역 야구 교실, 거부권 포기 대가처럼 현금에서 바로 낸 운영 지출 */
function ledgerPay(tid,key,amt,o){ if(key==='stad'||key==='facB')ownerCapitalUse(tid,amt); const me=o&&o.me!=null?!!o.me:tid===ME(); if(me){ const k0=spendPay(amt,key!=='opsP'); ledger(tid,key,k0,{me:true}); return k0; } ledger(tid,key,amt,Object.assign({},o,{me:false})); return amt; }
/* 트레이드 현금(from이 to에게 amt): 낸 구단은 기타 지출(우리 구단이면 트레이드 약정 현금 trC에도), 받은 구단은 트레이드 수입(tradeIn).
 우리 구단 거래·받은 제안 수락·AI끼리 거래가 같은 함수를 쓴다 */
function tradeCashPay(from,to,amt){ if(!amt)return; try{ b3Use(from,'s',amt); if(amt>0)b3Gain(to,amt); }catch(e){} /* 19d: trade cash is a signing spend; half of cash received returns to the signing budget */ _b3NoOps++; try{ if(ledger(from,'etc',amt))ledgerMe('trC',amt); }finally{ _b3NoOps--; } ledger(to,'tradeIn',amt,{inc:true}); try{ aiRoomCash(from,amt); aiRoomCash(to,-amt); }catch(e){} } /* AI 구단 예산 여유(16_trade aiTradeRoom)에도 */
/* 흑자 조정·유보금 회수 안내(구단주 11-19): 회수되는 돈은 연봉을 줄이는 돈이 아니다 */
const FIN_RET_NOTE='선수 연봉은 구단주 지원이 포함된 예산에서 나가며, 회수되는 것은 쓰지 않고 쌓인 현금입니다.';
/* ===== 올해 예산(다음 결산까지 연간 예상) ===== */
function finYearEnd(){ const y=(G.last&&G.last.y>=G.year)?G.year+1:G.year; if(y===G.year&&G.ps&&G.ps.finDay!=null)return G.ps.finDay; if(y===G.year&&G.cal&&G.cal.end)return Math.min(dnum(y,11,5),G.cal.end+30); return dnum(y,11,5); } /* 결산은 한국시리즈 이틀 뒤: 알면 그날, 모르면 정규시즌 끝 +30일로 어림 */
/* 이미 현금에 반영한 인수 출자는 영업 흑자·지원 필요액과 구분한다. 결산과 예산 전망이 같은 회수 식을 쓴다. */
function financeCapitalYear(tid,y){ return sum(((G.ownership||{}).capital||[]).filter(x=>x.tid===tid&&(x.fy??x.y)===y).map(x=>x.amount||0)); }
function financeReserveLimit(tid,y,ear=0){const base=Math.round(RES_CAP*ecoIdx(y));return {base,ear,total:base+ear};}
/* 재정 성과 증액(구단주 11-23: 재정적으로 플러스를 많이 내면 모기업이 지원을 더 해 줘야 단장이 구장을 키우고 마케팅을 한다. 신뢰는 성적으로 오르니 기준이 아니다).
   결산 영업 흑자(포스팅 수입 포함, 모기업 지원·부채 정리·자본금 제외)의 30%를 다음 시즌 모기업 지원 한도에 더한다. 상한 40억(경제 지수). 신뢰 배수와 무관.
   현금을 쌓아 두면 기존 지원 축소(finSupCutCalc)가 그대로 걸려, 번 돈을 다시 쓰는 쪽이 유리하다. 독립구단은 수입이 곧 쓸 돈이라 해당 없음. 우리·AI 같은 규칙, 난수 없음, 세계 만들기 중 없음 */
const SUPB_K=.3, SUPB_CAP=4000;
function supBoostCalc(t,y,inc,exp,capital,support){ if(t.indie||WORLD_BUILD>0)return 0; const op=sum(inc.map(x=>x[1]))-sum(exp.map(x=>x[1]))-(capital||0)-(support||0)+(t.postIn||0); /* AI 포스팅 수입은 바로 현금으로 들어가 장부에 없다: 따로 더한다 */ return Math.round(Math.min(SUPB_CAP*ecoIdx(y+1),Math.max(0,op)*SUPB_K)); }
/* Long-run cash sinks (cafe tomseaver 11-27: after ~20 seasons money piles up). Only large surpluses and cash piles: early seasons and clubs near break-even are unchanged. Same rule for every parent club, none while the world is built */
const SURP_HI=4000, SURP_HI_R=.2, RES_HI_R=.25;
/* 포스팅 보강 예산(카페 12-01 pjunon: "포스팅비 200억을 못 쓰고 구단주가 50억을 가져간다"). 포스팅 수입은 흑자 조정(광고·후원 축소) 대상에서 빼고,
   받은 시즌 결산에는 전액, 다음 시즌 결산에는 절반을 유보금 상한에 얹어 회수하지 않는다. 그 사이 영입·시설에 쓰라는 돈. 모든 모기업 구단 같은 규칙(AI 포스팅비는 바로 현금이라 흑자 조정에 원래 들어가지 않는다). 세계 생성 중에는 끈다 */
/* Posting fees received under an AI office are already in cash. Only fees in
   the closing income ledger are in this year's surplus. G.spend is cleared
   before the surplus calculation, and a handoff may have moved fees to hoL. */
function postLedgerIn(t,y,inc){
  if(WORLD_BUILD>0||!t||t.indie)return 0;
  if(inc)return sum(inc.filter(x=>x[0]==='포스팅 수입').map(x=>x[1]));
  const prior=G.hoL?.[y+':'+t.id]?.inc?.['포스팅 수입']||0;
  return prior+(t.id===G.user?(G.spend?.postIn||0):0);
}
function postInOf(t,y=sponSeason(),inc){
  return !t||t.indie||WORLD_BUILD>0?0:postLedgerIn(t,y,inc)+(t.postIn||0);
}
function postFundEar(t,y,inc){
  if(WORLD_BUILD>0||!t||t.indie)return 0;
  const prev=t.postF?.y===y-1?Math.round((t.postF.amt||0)/2):0;
  return postInOf(t,y,inc)+prev;
}
function postFundRoll(t,y,inc){
  if(WORLD_BUILD>0||!t)return;
  const a=postInOf(t,y,inc);
  if(a>0)t.postF={y,amt:a};
  else if(t.postF&&t.postF.y<y)delete t.postF;
}
// Gross investment stays outside profit. Cash applied to the old deficit
// is no longer an unspent reserve. Protect only the balance that remains.
function financeCashReturns(tid,y,cash,net,o={}){ const t=team(tid),capital=o.capital||0,reserve=capital-(o.covered||0),post=postLedgerIn(t,y,o.inc),pe=postFundEar(t,y,o.inc),rate=(t.indie?.5:(o.owner||t.owner)==='profit'?.6:(o.owner||t.owner)==='pr'?.5:.4)+(tid===ME()&&HARD()?.1:tid===ME()&&SOFT()?-.05:0),operating=net-capital-(o.relief||0)-post,available=cash+net-reserve;
  const EI=ecoIdx(y),big=t.indie||WORLD_BUILD>0?0:Math.max(0,operating-Math.round(SURP_HI*EI))*SURP_HI_R; /* cafe tomseaver 11-27: progressive tier, a parent club's surplus above 40억 is returned at +20%p */
  const ID=t.indie&&!(WORLD_BUILD>0)?indieDivCalc(t,y,available,operating,o.owner):null; /* independent club (cafe 12-04): one bounded dividend, no profit-share line */
  const back=ID?0:operating>0?Math.min(Math.round(operating*rate+big),Math.max(0,Math.round(available))):0,after=available-back;
  const lim=financeReserveLimit(tid,y,(o.ear||0)+pe).total, div=ID?ID.div:t.indie?Math.round(Math.max(0,after-Math.round(INDIE_DIV_T*EI))*INDIE_DIV_R):0,sweep=t.indie?0:Math.round(Math.max(0,after-lim)*RES_RATE+(WORLD_BUILD>0?0:Math.max(0,after-lim-Math.round(RES_CAP*EI))*RES_HI_R)); /* cash above twice the reserve cap: +25%p (80% swept) */
  return {rate,rateEff:big>0&&operating>0?back/operating:rate,back,div,sweep,postEar:pe,endCash:after-div-sweep+reserve,...(ID?{divI:ID}:{})}; }
/* Independent club investor dividend (cafe 12-04). The old rule took 50% of the season profit and then 50% of cash above 40억, so a 400억-profit club kept
   little cash while its 운영비 budget ran short and camps could not be booked. Now (every independent club, user and AI; no RNG; old rule while the world is built):
     reserve = next season's operating reserve: INDIE_RES_K of the base 운영비 (INDIE_RES_OPS, paid before in-season income comes in) + camp costs (INDIE_RES_CAMP), economy index of next season, + money already owed (b3Hold)
     excess  = cash after settlement (before the dividend) - reserve
     dividend = excess x rate (investor type: win 50%, pr 55%, profit 60%; hard +10%p, easy -5%p; at most INDIE_DIV_MAX), and never more than this season's operating profit.
   The club always keeps at least the reserve (or what it had, if less): no dividend can leave it unable to run next season */
function indieDivCalc(t,y,available,operating,owner){ const EN=ecoIdx(y+1); let hold=0; try{ hold=Math.max(0,Math.round(b3Hold(t)||0)); }catch(e){}
  const ops=Math.round(INDIE_RES_OPS*INDIE_RES_K*EN), camp=Math.round(INDIE_RES_CAMP*EN), res=ops+camp+hold, own=owner||t.owner;
  const rate=Math.max(0,Math.min(INDIE_DIV_MAX,(INDIE_DIV_RATE[own]??INDIE_DIV_RATE.pr)+(t.id===ME()&&HARD()?.1:t.id===ME()&&SOFT()?-.05:0)));
  const avail=Math.round(available), ex=Math.max(0,avail-res), prof=Math.max(0,Math.round(operating)), raw=Math.round(ex*rate), div=Math.min(raw,prof);
  return {div,res,ops,camp,hold,avail,ex,rate,prof,capped:div<raw}; }
/* 적자 자체 충당(결산·예산 전망 공통): 보유 현금 30억 초과분의 절반까지. 아직 쓰지 않은 우승 포상 FA 특별 자금(ear)은 보유 현금에서 뺀다(11-20) */
/* longrun-fix 12-13: the user club follows the AI owner rules (in-season emergency support, debt relief) while its floor is delegated (flr) */
function finDlg(t){ return !!t&&t.id===ME()&&!G.unemp&&typeof autoOn==='function'&&autoOn('flr'); }
/* Owner emergency-support season: cash below -30억(x eco index) at settlement, or the parent cleared negative cash in season (aiOwnerBail debt part).
   AI clubs and a delegated user club alike; the floor fee is waived and the deficit cover is not capped, so the club cannot sink season after season. Off in buildWorld. */
/* same -30억 cutoff at which aiFloorFix stops raising pay (13_roster): below it a club can neither fix the floor nor pay its fee */
function finDistress(t,y,cash=t?.cash){ if(!t||t.indie||WORLD_BUILD>0||(t.id===ME()&&!finDlg(t)))return false; return (cash||0)< -3000||!!(t.bail&&t.bail.y===y&&t.bail.debt>0); }
/* Debt recovery uses the same settlement inputs for every club. The founding world keeps its legacy path. */
function financeDebtRelief(t,y,cash,net,support,cap,capital=0,pay){
  if(WORLD_BUILD>0&&t.id===ME())return 0;
  const debt=Math.max(0,-(cash+net-capital));
  if(!debt)return 0;
  return t.indie?Math.round(Math.min(debt*.45,6000)):finDebtCredit(debt,Math.max(0,cap-support),b3Restrained(t,y,pay));
}
// Compatibility entry point for the merged debt-relief rules.
function finDebtRelief(t,y,pre,support,supCap){return financeDebtRelief(t,y,pre,0,support,supCap);}
function finSelfCover(gap,cash,ear=0){ return gap>0?Math.min(gap,Math.max(0,cash-(ear||0)-3000)*.5):0; }
/* 다음 시즌 모기업 지원 한도 축소(결산): 현금(특별 자금 제외)이 50억(경제 지수)을 넘는 부분의 35~60%. 그해 구단 현금으로 적자를 메웠으면 그만큼 덜 줄인다(구단주 11-20 ①) */
function finSupCutCalc(t,y,cash,ear=0,self=0){ const EI=ecoIdx(y),th=Math.round(5000*EI),basis=cash-(ear||0); if(t.indie||basis<=th)return {amt:0,raw:0,self:0,th,ear:ear||0,basis};
  const r=t.owner==='profit'?.6:t.owner==='pr'?.45:.35, raw=Math.min(Math.round((basis-th)*r),Math.round(16000*EI*.8)), off=Math.min(raw,Math.round(self||0));
  return {amt:raw-off,raw,self:off,th,ear:ear||0,basis}; }
function goalSupportBase(t,g,fy){ if(g.baseSup==null){const lock=G.bLocks&&G.bLocks[t.id]&&G.bLocks[t.id].fy===fy?G.bLocks[t.id]:G.bLock&&G.bLock.tid===t.id&&G.bLock.fy===fy?G.bLock:null,cap=supportCap(t),grant=t.grant&&t.grant.y===fy?t.grant.amt:0;g.baseSup=lock?lock.gf:cap>grant?clamp((g.sup*cap-grant)/(cap-grant),0,1.5):g.sup;}return g.baseSup; }
/* 목표 생성·저장 복원에서 기본 지원율을 확정한다. 예산 조회의 구형 저장 폴백도 같은 계산을 쓴다. */
function goalSupportFix(){ if(!G)return; const fix=(tid,g)=>{ const t=(G.teams||[]).find(x=>x.id===tid); if(t&&g&&g.y===G.year&&g.baseSup==null&&Number.isFinite(g.sup))goalSupportBase(t,g,g.y); }; fix(G.user,G.goals); for(const [tid,c] of Object.entries(G.clubT||{}))if(c)fix(+tid,c.goals); }
const MARKETING_REVENUE_M=1.6;
/* Compare the same two rounded revenue lines as the season projection.
   The spending limit and the cash projection both use these sales. */
function finMarketingSales(amount,EY=sponSeason(),settled=G.last&&G.last.y>=G.year,tid=G.user){
  const t=team(tid),P=prOf(tid),me=tid===ME();
  const r=!settled&&G.sea?.rec?.[tid],wp=r&&r.w+r.l>=10?r.w/(r.w+r.l):.5;
  const base=(2200*ecoIdx(EY)+amount*MARKETING_REVENUE_M)*t.market*t.pop;
  const appeal=P?(0.85+P.fan/333)*(0.95+P.press/1000):1;
  return adMerch(tid,base*appeal*(me&&HARD()?.9:me&&SOFT()?1.05:1),
    {wp,...(!settled&&G.ps?.champ!=null?merchResOf(tid,G.ps):{})});
}
let _fanNoPlan=0; /* 56_fan_ops fanPlanFree: budget without the auto-event outlook */
function budget(){ return viewMemo('B'+G.user+':'+G.day+':'+(G.unemp?1:0)+(_fanNoPlan?':np':''),budget0); }
/* The AI's operating accruals through the day before appointment are paid
   at settlement, separately from the previous human GM's cash hand-off.
   Match the current budget's labels so those costs count once as spent. */
function finPredecessorOps(t,y){
  const prior={};
  if(WORLD_BUILD>0||G.unemp||t.opsA?.fy!==y)return prior;
  const groups={
    '부상 방지 프로그램':'부상 방지·병원·의무 스태프',
    '병원 제휴':'부상 방지·병원·의무 스태프',
    '의무·트레이닝 스태프 연봉':'부상 방지·병원·의무 스태프',
    '특수 아카데미 제휴비':'훈련 시설 유지비',
    '보조 코치 연봉':'코치진 연봉'
  };
  for(const [l,v] of aiOpsDue(t,y)){
    const label=groups[l]||l;
    prior[label]=(prior[label]||0)+v;
  }
  return prior;
}
function budget0(){ const EY=sponSeason(); /* 예산표 전체를 그 시즌 경제 지수로(검수 11-08) */ const t=team(G.user); const ci=capInfo(G.user); const S=G.spend||{}; const m=G.mgr[G.user]; prInit();
  const rem=Math.max(0,finYearEnd()-G.day)/365; const acc=(spent,annual)=>Math.round((spent||0)+annual*rem);
  const settled=G.last&&G.last.y>=G.year; const HO=G.hoL&&G.hoL[fyNow()+':'+G.user], cash=t.cash-(HO?HO.net:0); /* 같은 해 떠났다 돌아온 구단: 이직 때 정산한 수입·지출도 결산처럼 올해 예산표에(현금은 그 정산 전 기준으로, 검수 11-09x) */ const SPj=stadProj(G.user,settled); const CT=G.contract, fRe=p=>CT&&!CT.done&&(CT.foreignEnd||[]).includes(p.id)&&p.newSal!=null; /* 재계약 협상 중인 외국인은 합의(제시) 연봉으로(재계약 한도 화면과 같게, 검수 11-09x) */ const fsNow=sum(forPayOf(G.user).filter(p=>!p.ftmp&&!fDropIds(G.user).includes(p.id)).map(p=>fRe(p)?p.newSal:p.sal))+fDeadOf(G.user,sponSeason())+(G.sea?.ftmpPreSpend?.[G.user]||0); /* 개막 전 방출 선수의 보장 연봉 포함 */
  const fs=!settled&&G.sea&&G.sea.fspend&&G.sea.fspend[G.user]!=null?G.sea.fspend[G.user]:fsNow;
  const fR=settled?fNextReserve(fRe):(G.cal&&G.day>=G.cal.open&&G.sea&&G.sea.y===G.year)?0:fReserve(); const fsB=Math.max(fs,fR);
  const intlA=intlCost(); /* 투자 단계 기준(파견 스카우트 몫은 비용 없음) */
  const levies=capLevies(G.user,ci,EY,cash), {tax,fee:flo}=levies;
  const exp=[['국내 선수 연봉',ci.all,'pay'],[fR>fs?'외국인 선수 연봉(배정 예산)':'외국인 선수 연봉',fsB,'for'],['감독 연봉',settled&&m&&(m.interim||(G.rolled===G.year&&m.yrs<=0))?Math.round((S.mgr||0)+(m.sal||0)*Math.max(0,dnum(G.year+1,1,1)-G.day)/365):acc(S.mgr,m&&!staffOff()&&!(m.cs!=null&&m.cs>EY)?m.sal:0),'mgr'] /* 다음 시즌부터 일하는 감독은 올해 전망에 넣지 않는다(검수 11-08). 계약이 끝난 감독·대행은 연말까지만(검수 11-09x) */,['코치진 연봉',acc(S.coach,G.coach&&!staffOff()?coachSal(G.user,!settled):0),'mgr'],['스태프 운영비(평균)',acc(S.staff,staffPayFix()),'mgr'] /* 결산 전에는 다음 시즌부터인 코치를 빼고(검수 11-09x) */,['단장 연봉',(()=>{ const C=G.unemp?null:myCInit(); return (myCSalaryAt(C,EY)?myCYearSal(C,EY):0)+gmSeasonAIPay(G.user,EY); })(),'mgr'], /* 결산 때 한 해 치를 낸다(myCPay) */
    ['구단 운영비',Math.round((t.indie?19000:24000)*ecoIdx(EY))-gmSeasonAIPay(G.user,EY),'ops'],['스카우트 운영',Math.round(scoutSpent()+sum(G.scouts.map(s=>s.sal))*rem)+600,'ops'] /* 이미 쌓인 몫 + 남은 기간 */,['마케팅',G.marketing,'ops'],
    ['부상 방지·병원·의무 스태프',acc((S.med||0)+(S.hosp||0),PREV[G.med.prev].c+HOSP[G.med.hosp].c+(staffOff()?0:medSal(G.user))),'ops'],['해외 스카우트망',scNetSeasonCost(G.user,EY)??acc(S.intl,intlA),'ops'],['국내 스카우트망',scNetSeasonCost(G.user,EY,true)??0,'ops'],['전력분석원 연봉',acc(S.data,anaSal()),'ops'],['프런트 부서 연봉',acc(S.front,staffOff()?0:frtSal(G.user)),'ops'],['훈련 시설 유지비',acc(S.fac,facUpkeep()+acadFee(G.user)),'ops'],
    ['해외 연수',S.dev||0,'ops'],['구장 시설 유지비',SPj.up,'ops'],['신인 계약금',settled?0:((G.sea.bonus&&G.sea.bonus[G.user])||0),'pay'],['신구장 분담금',newStadDue(G.user),'ops'],['단장 결정 지출',S.etc||0,'ops'],[INC_L,S.xinc||0,'xinc'] /* 12-17: paid at settlement, outside 운영비 */,['팬 마케팅·구단 이벤트',Math.round((S.fan||0)+fanMonthCost()*Math.max(0,Math.round(rem*12))+fanPeakExtra()+fanPlanCost()),'ops'] /* 응원단·채널 월 운영비는 남은 달만큼(검수 11-08) */,['FA 보상금·양도금',S.comp||0,'pay'],['FA·다년 계약금',(S.faB||0)+(t.faBDue||0),'pay'],['계약 옵션 지급(수상)',t.optDue||0,'pay'],['계약 옵션(예상)',optProj(G.user,settled?G.year+1:G.year),'pay'],['방출 정산금',S.rel||0,'pay'],['경쟁균형세',tax,'pay'],['하한 미달 발전기금',flo,'pay']].filter(x=>x[1]>0||x[0]==='팬 마케팅·구단 이벤트'&&x[1]<0);
  const att=SPj.att;
  const inc=[['입장 수입',SPj.ticket],['중계권 배분',broadcastShare(G.user,EY)],]; const AM=finMarketingSales(G.marketing,EY,settled); inc.push(['광고 수입',AM.ad],['유니폼·상품 판매',AM.merch]); /* owner 11-26: the old '광고·상품' line split; merchandise follows stars, fans and results (19b adMerch, same as settlement) */ /* 하드 모드 광고·상품 -10%도 결산과 같게(검수 11-17 #278) */ { const sx=Math.max(0,SPj.fnb)+SPj.prem+SPj.ad; /* 결산처럼 매점 손실은 0으로(검수 11-08) */ if(sx>0)inc.push(['구장 부대 수입',sx]); }
  { sponInit(); const sp=sponIncome(); if(sp>0)inc.push(['스폰서 계약',sp]); } { const si=starIncome(G.user); if(si>0)inc.push(['스타 마케팅',si]); } { for(const r of fanInRows(G.spend))if(r[1]>0)inc.push(r); } /* 기념 유니폼 수입은 fanIn 안에서 따로 보인다 */ { const due=newStadDue(G.user); if(due&&!team(G.user).indie)inc.push(['모기업 신구장 출자',Math.round(due*.7)]); } if((S.compIn||0)>0)inc.push(['보상금·양도금 수령',Math.round(S.compIn)]); if((S.coachCompIn||0)>0)inc.push(['코치 보상금',Math.round(S.coachCompIn)]); if((S.tradeIn||0)>0)inc.push(['트레이드 현금 수령',Math.round(S.tradeIn)]); if((S.postIn||0)>0)inc.push(['포스팅 수입',Math.round(S.postIn)]); if((S.devRef||0)>0)inc.push(['연수비 환급',Math.round(S.devRef)]); /* 결산과 같은 항목 */
  let postseason=null;
  { const P=G.ps; if(!settled&&P&&P.champ!=null&&P.res){ try{
    const ord=P.order||[];
    postseason=finPsPreview(t,P,financeSeasonOwner(G.user,EY).owner);
    if(postseason.share)inc.push(['포스트시즌 배당금(예상)',postseason.share]);
    if(postseason.bonus)inc.push(['모기업 우승 보너스(예상)',postseason.bonus]);
    const gb=myCBonus({champ:P.champ,runner:P.runner},ord,true); if(gb>0)exp.push(['단장 성과급(예상)',gb,'mgr']); /* 결산 때 낼 성과급도 전망에(검수 11-09x) */ }catch(e){} } if(!settled)try{ const sb=sponBonusEst(G.year,P&&P.champ); if(sb)inc.push(['스폰서 성과 보너스',sb]); }catch(e){} } /* 가을야구 확정·진출만으로도 진출 보너스는 전망에(우승팀 확정 전에도, 검수 11-09i) */ { const ct=!settled&&G.sea&&G.sea.cut&&G.sea.cut[G.user]; if(ct>0)inc.push(['연봉 감액(고액 연봉 선수 2군 체류)',Math.round(ct)]); } /* 이미 생긴 감액은 결산 때 돌려받는다 */ /* 결산과 같은 항목 */
  try{ promoBudget(inc,exp); }catch(e){} /* 프로모션 데이(38_promotions) */
  const LD=loanDue(G.user,EY,finYearEnd()); if(LD.int>0)exp.push(['대출 이자',LD.int,'ops']); /* loans (19b): interest is an expense, principal leaves cash at settlement */
  const priorOps=finPredecessorOps(t,EY);
  for(const [l,v] of Object.entries(priorOps)){
    const row=exp.find(x=>x[0]===l);
    if(row)row[1]+=v; else exp.push([l,v,l==='코치진 연봉'?'mgr':'ops']);
  }
  if(HO){ const add=(A,o)=>{ for(const [l,v] of Object.entries(o)){ const r=A.find(x=>x[0]===l); if(r)r[1]+=v; else A.push([l,v,'ops']); } }; add(inc,HO.inc); add(exp,HO.exp); }
  const E=sum(exp.map(x=>x[1])), I=sum(inc.map(x=>x[1])),capital=financeCapitalYear(G.user,EY); const gap=E-I+capital; const cap=supportCap(t);
  const g=G.goals&&G.goals.y===G.year&&!settled?G.goals:null; const plan=!g&&!settled&&G.supPlan&&G.supPlan.y===G.year?G.supPlan.gf:null; const gf=g?goalSupportBase(t,g,EY):plan!=null?plan:settled?(G.goals&&(G.goals.baseSup??G.goals.sup)!=null?(G.goals.baseSup??G.goals.sup):.6):clamp((cap?Math.max(0,gap)/cap:0)*(t.owner==='profit'?.85:t.owner==='pr'?1:1.15)+.05,.2,1); const fy=sponSeason(); const gfW=(settled&&!g&&plan==null&&!t.indie&&cap>0&&fy>G.year)?(()=>{ try{ const g0=clamp(Math.max(0,gap)/cap*(t.owner==='profit'?.85:t.owner==='pr'?1:1.15)+.05,.2,1); return Math.round(clamp(Math.max(g0,(gap+foundReserve().tot)/cap),.2,1)*100)/100; }catch(e){ return gf; } })():gf; /* 카페 11-20 리아네트: 결산 뒤 겨울(다음 시즌 예산)은 1월 1일 지원 계획(planSup) 전이라 지난 시즌 목표율로 셌다. 그 사이 예산 여유가 -73억으로 보여 트레이드가 구단주 승인에 걸리고, 1월 1일 +100억으로 뛰었다. 겨울에도 1월 1일과 같은 식(예상 적자 + 재량 여유분)으로 미리 본다 */ const grantNow=t.grant&&t.grant.y===fy?t.grant.amt:0; const goalSup=t.indie?0:Math.round(gfW*(cap-grantNow))+grantNow; /* 추가 승인분을 기본 목표율에 다시 섞지 않는다(검수 11-18 #487). */
  const ear=champFundEarmark(G.user);
  const {selfC,operatingSupport,relief,support,returns}=finProjectedClose(t,EY,{I,E,capital,cash,cap,ear,loanRep:LD.rep,levies,pay:ci.pay});
  /* 시즌 예산 확정: 구단주 지원(신뢰에 따른 한도·목표)과 예상 수입(입장·중계·광고·스폰서)은 시즌을 시작할 때(목표 확정·1월 1일 계획·결산 직후) 그해 몫으로 정한다.
     시즌 중에 신뢰가 오르거나 수입이 늘어도 단장이 쓸 수 있는 돈(예산 여유)은 늘지 않는다. 늘어난 수입은 구단(모기업) 몫이고, 구단주에게 추가 지원을 요청할 근거가 된다.
     예산을 늘리는 길은 구단주 승인(추가 지원)뿐이다. 실제 결산(적자 보전)은 실제 수입·지출로 한다 */
  // Funds used to cover the predecessor are never available for new offers.
  const currentI=I-levies.covered,freeCash=cash+levies.covered;
  const LK=G.bLocks=G.bLocks||{}; if(G.bLock){ if(!LK[G.bLock.tid])LK[G.bLock.tid]=G.bLock; delete G.bLock; } /* 확정 기준은 구단별로 보관한다: 다른 구단을 거쳐 돌아와도 그 시즌 기준이 바뀌지 않게(검수 11-06) */ let lock=LK[G.user]&&LK[G.user].fy===fy?LK[G.user]:null; if(!lock&&!G.unemp)lock=LK[G.user]={fy,tid:G.user,I:currentI,capB:cap-grantNow,gf:gfW,d:G.day,eco:ecoIdx(fy),...(gfW!==gf?{wp:1}:{})}; if(lock&&lock.eco&&lock.eco!==ecoIdx(fy)){ lock.capB=Math.round(lock.capB*ecoIdx(fy)/lock.eco); lock.eco=ecoIdx(fy); } /* 12월 이사회가 상한을 정하면 확정 한도도 그 경제 지수로 맞춘다(검수 11-09y) */
  if(lock&&!lock.wp&&settled&&fy>G.year&&!(G.supPlan&&G.supPlan.y===fy)){ lock.gf=gfW; lock.wp=1; } /* 겨울 기준은 처음 한 번만 정한다(이미 잡힌 옛 저장도 한 번). 그 뒤 지출은 예산 여유를 줄인다: 지출마다 다시 정하면 늘어난 적자를 구단주 몫으로 다시 채워 지출이 공짜가 됐다(CI 11-20 외국인·FA). 1월 1일 planSup이 다시 정한다 */
  /* 독립구단은 모기업이 없어 늘어난 수입이 곧 쓸 수 있는 돈이다: 스폰서 계약·관중 증가가 예산 여유에 바로 들어간다(플레이 테스트 11-13: 연 77억 스폰서 뒤에도 두 달 그대로) */
  const IL=t.indie?currentI:(lock?lock.I:currentI), capL=lock?lock.capB+grantNow:cap, goalL=t.indie?0:(lock?Math.round(lock.gf*lock.capB)+grantNow:goalSup);
  const gapL=E-IL, selfCL=finSelfCover(gapL,freeCash,ear), needL=gapL-selfCL;
  const registered=fgnSlots(G.user);
  return {exp,inc,E,I,gap,cap,levies,postseason,cashBase:cash,ticketLeft:SPj.ticketLeft??SPj.ticket,support,operatingSupport,relief,selfC,goalSup:goalL,goalFrac:lock?lock.gf:gfW,grant:t.indie?0:grantNow,cash:t.cash,endCash:returns.endCash,loanRep:LD.rep,loanInt:LD.int,ear,divEst:returns.div,sweepEst:returns.sweep,backEst:returns.back,postEar:returns.postEar,capital, /* 결산과 같은 흑자 조정·유보금·배당을 거친 기말 현금이다. */
    lockI:IL, selfCL, extra:Math.round(currentI-IL), lockD:lock?lock.d:null, capLock:capL, goalLive:goalSup,
    roomGoal:goalL-needL, roomCap:capL-needL, roomMax:capL-gapL+Math.max(0,freeCash), rem, indie:!!t.indie, trust:t.trust,
    fR,fRoom:Math.max(0,fR-fs),fUsed:registered.tot, fCap:registered.cap, aUsed:sum(fStayOf(G.user).filter(p=>p.foreign==='아시아').map(p=>fRe(p)?p.newSal:p.sal)), ci}; }
/* 외국인 선수 연봉은 어느 구단이나 미리 잡아 두는 돈이다. 단장 첫 시즌은 규정 한도(신규 외국인 3명 각 100만 달러 + 아시아쿼터 20만 달러)까지 배정하고, 이후에는 지난 시즌 리그 평균 외국인 지출을 배정한다 */
/* 결산 뒤 다음 시즌 외국인 배정: 리그 평균 대신 우리 계약(재계약·새 계약·남은 계약) + 빈자리만 신규 상한으로(플레이 테스트 3차: 예상 65.72억 · 실제 30.94억) */
function fNextReserve(fRe){ const ny=G.year+1, d=fDropIds(G.user); const L=Object.values(G.players).filter(p=>p.team===G.user&&p.foreign&&!p.frehab&&!d.includes(p.id));
  const c=p=>fRe&&fRe(p)?(p.newSal||p.sal||0)+(p.fInc||0):fCommit(p,ny); const yb=L.filter(p=>p.foreign==='용병'), as=L.filter(p=>p.foreign==='아시아');
  const vac=Math.max(0,fMaxYB(G.user,ny)-yb.length)*fNewCap()+Math.max(0,asiaMax(ny)-as.length)*asiaCap(ny); return Math.round(sum(L.map(c))+vac); }
function fReserve(){ if(G.gmSince===G.year)return 3*fNewCap()+asiaMax()*asiaCap(); const L=G.lgFor&&G.lgFor[G.year-1]; return L||3200; }
/* 개막 전 구단주 지원 목표는 시즌 시작 때 한 번 정해 둔다(지출할수록 여유가 줄어들도록) */
/* 창단 첫해 예비비: 비어 있는 코치 자리를 채울 연봉 + 운영 여유분. 드래프트 한도와 지원 목표에서 미리 떼어 둔다 */
function foundReserve(tid){ tid=tid??G.user; const C=G.coach&&G.coach[tid]; let vac=0;
  if(C){ for(const k of CKEYS){ if(C[k])continue; const L=(G.cmarket||[]).filter(c=>c.role===k).map(c=>c.sal).sort((a,b)=>a-b); vac+=L.length?L[Math.floor(L.length/2)]:150; } }
  if(!G.mgr[tid]||G.mgr[tid].interim){ const L=(G.mmarket||[]).map(m=>m.sal).sort((a,b)=>a-b); vac+=L.length?L[Math.floor(L.length/2)]:300; }
  const rem=Math.max(0,finYearEnd()-G.day)/365; const cap=supportCap(team(tid)); const cush=Math.max(1500,Math.round(cap*.08));
  return {vac:Math.round(vac*rem),cush,tot:Math.round(vac*rem)+cush}; } /* vac: 감독·코치 빈자리 채용비 */
function planSup(){ delete G.supPlan; delete G.bLock; if(G.bLocks)delete G.bLocks[G.user]; try{ const b=budget(); let gf=b.goalFrac; if(b.cap){ const want=(b.gap+foundReserve().tot)/b.cap; gf=Math.round(clamp(Math.max(gf,want),.2,1)*100)/100; } G.supPlan={y:G.year,gf}; delete G.bLock; if(G.bLocks)delete G.bLocks[G.user]; /* 위 budget()이 계획 전 목표율로 확정해 둔 기준을 지운다(안 지우면 개막 목표 전까지 계획이 무시됨) */ }catch(e){} } /* 해마다 지원 목표에 단장 재량 여유분(빈 스태프 자리 + 15억 또는 한도의 8%)을 둔다. 창단 첫해에만 두면 목표가 '예상 적자 + 한도의 5%'라 2년차부터 예산 여유가 늘 1억 안팎에 묶였다(피드백 11-09i) */
function projSupport(){ const b=budget(); if(b.indie||!b.cap)return 0; return clamp((b.gap-(b.selfC||0))/b.cap,0,2); }
/* 코치진 정기 보고: 단장이 처리할 일을 골라 버튼과 함께 보낸다 */
function staffReport(when){ if(G.unemp||!G.mgr[G.user])return; const tid=G.user; const ps=playersOf(tid); const items=[], acts=[];
  const top=ps.filter(p=>!p.foreign).sort((a,b)=>ovr(b)-ovr(a)).slice(0,10);
  G.srSeen=G.srSeen||{}; for(const p of top.filter(p=>ctrlYears(p)<=1&&canExtend(p)&&p.age<=34&&G.srSeen[p.id]!==G.year).slice(0,2)){ G.srSeen[p.id]=G.year; items.push(`[계약] ${p.name}(${posLabel(p)}, ${p.age}세)은(는) 이번 시즌 뒤 FA가 됩니다. 팀 상위 10명 안의 선수라 다년계약을 검토할 만합니다.`); acts.push({l:`${p.name} 계약`,a:'pmgmt',v:p.id}); }
  const d=depth(tid); const y=G.year;
  { const wb=[...d.start].sort((a,b)=>ovr(a)-ovr(b))[0]; const fb=d.futB.filter(p=>!p.ys&&healthy(p)).map(p=>({p,h:seasonTotal(p,y,'퓨처스')})).filter(x=>x.h&&x.h.pa>=60&&bRate(x.h).ops>=.800).sort((a,b)=>ovr(b.p)-ovr(a.p))[0];
    if(wb&&fb&&ovr(fb.p)>=ovr(wb)-1){ items.push(`[콜업] 2군 ${fb.p.name}(${posLabel(fb.p)})이(가) OPS ${fmt3(bRate(fb.h).ops)}로 좋습니다. 1군 ${wb.name}과(와) 비교해 볼 만합니다.`); acts.push({l:`${fb.p.name} 보기`,a:'player',v:fb.p.id}); } }
  { const fp=d.futP.filter(p=>!p.ys&&healthy(p)).map(p=>({p,h:seasonTotal(p,y,'퓨처스')})).filter(x=>x.h&&x.h.outs>=60&&pRate(x.h).era<=3.2).sort((a,b)=>ovr(b.p)-ovr(a.p))[0];
    const wp=[...d.pen].sort((a,b)=>ovr(a)-ovr(b))[0]; if(fp&&wp&&ovr(fp.p)>=ovr(wp)-1&&acts.length<3){ items.push(`[콜업] 2군 투수 ${fp.p.name}이(가) 평균자책점 ${pRate(fp.h).era.toFixed(2)}입니다. 1군 불펜 보강 후보입니다.`); acts.push({l:`${fp.p.name} 보기`,a:'player',v:fp.p.id}); } }
  { const slump=[...d.start,...d.sp].map(p=>({p,h:seasonTotal(p,y,'1군')})).filter(x=>x.h&&(x.p.isP?(x.h.outs>=90&&pRate(x.h).era>=6.3):(x.h.pa>=120&&bRate(x.h).ops<.600))).slice(0,2);
    slump.forEach(x=>items.push(`[부진] ${x.p.name}: ${statLine(x.h,x.p)}. 감독은 계속 기용하고 있습니다. 대체 자원이 있는지 보세요.`)); }
  { const nx=PSLOTS.filter(k=>{ if(k==='SP'||k==='RP')return false; const p=d.ln[k]; return p&&!p.foreign&&ctrlYears(p)<=1; }); if(nx.length)items.push(`[내년] 주전 중 ${nx.map(k=>SLOTK[k]).join(', ')} 자리 선수가 이번 시즌 뒤 FA입니다. 선수단 화면의 선수단 계획에서 내년 공백을 확인하세요.`); }
  if(!items.length)return; if(acts.length<3)acts.push({l:'선수단 계획',a:'go',v:'roster:plan'});
  mail('코치진',`${when} 코치진 보고: 단장 확인 ${items.length}건`,`${items.join('\n\n')}\n\n버튼을 누르면 그 화면으로 바로 갑니다.`,{kind:'업무',acts:acts.slice(0,3)}); }
/* 구단주 신뢰 경고(플레이 테스트 3차: 경고 없이 신뢰가 무너져 경질): 35·20·10 이하로 처음 내려갈 때마다 진행을 멈추는 중요 메일을 보낸다.
   한 단계 위(기준 +5)로 회복해야 그 단계 경고가 다시 켜진다(기준선 근처에서 오르내릴 때 매일 울리지 않게) */
const TRUST_WARN=[35,20,10];
function ownerTrustWatch(){ if(G.unemp||G.gameOver||(G.fd&&!G.fd.done))return; const t=team(G.user); if(!t||t.trust==null)return; const tr=t.trust, fire=ownerFireFloor(t);
  const ownerId=opOwnerId(G.user), W=G.trW&&G.trW.tid===G.user&&G.trW.ownerId===ownerId?G.trW:(G.trW={tid:G.user,ownerId,lv:0}); const cur=TRUST_WARN.filter(v=>tr<=v).length;
  { const o=dobj(G.day); if(period()==='season'&&o.d===1&&o.m>=7&&W.fy!==G.year&&!(expYr(G.user)&&!expFinDisaster(G.user))){ /* 창단 유예 중에는 성적으로 경질되지 않는다 */ let L=null; try{ L=ownerTrustOutlook(); }catch(e){} if(L&&L.end<fire){ W.fy=G.year; /* 결산 때 한꺼번에 깎여 경고 없이 경질되지 않게: 지금 흐름이면 결산 뒤 신뢰가 경질선 아래라는 예고 */
    mail('구단주실',`[경고] 이대로면 시즌 결산 때 경질됩니다`,`지금 구단주 신뢰는 ${ownerTrustText(tr)}입니다. 현재 성적·순위·수지·여론이 시즌 끝까지 이어지면 결산 때 신뢰가 약 ${L.d>=0?'+':''}${L.d} 바뀌어 ${ownerTrustText(L.end)} 안팎이 됩니다. 결산 때 ${fire} 미만이면 경질됩니다.\n\n크게 움직이는 항목: ${L.why}\n남은 경기 성적, 구단주 목표(${ownerGoalNames(team(G.user))}) 달성 여부가 결과를 바꿉니다.`,{imp:true,kind:'구단주',cat:'must',acts:[{l:'구단주 보기',a:'go',v:'club:owner'},{l:'재정 보기',a:'go',v:'club:fin'}]}); } } }
  if(cur<W.lv){ while(W.lv>cur&&tr>TRUST_WARN[W.lv-1]+5)W.lv--; return; } if(cur===W.lv)return; W.lv=cur;
  const lim=TRUST_WARN[cur-1]; const last=(G.ownerLog||[]).find(x=>(x.tid==null||x.tid===G.user)&&opBindOwner(G.user,x).ownerId===opOwnerId(G.user));
  const why=last&&last.txt?`\n최근 구단주 보고: ${last.txt}`:'';
  const grace=expYr(G.user)&&!expFinDisaster(G.user), late=gmJoinedAfterSeason(G.user);
  const head=late?`구단주 신뢰가 ${ownerTrustText(tr)}입니다.`:grace&&cur>=2?`구단주 신뢰가 ${ownerTrustText(tr)}까지 내려갔습니다. 창단 유예 중이라 당장 자리를 걱정할 단계는 아니지만, 구단주가 눈여겨보고 있습니다.`:cur===1?`구단주 신뢰가 ${ownerTrustText(tr)}까지 내려갔습니다(경고 기준 ${lim}).`:cur===2?`구단주 신뢰가 ${ownerTrustText(tr)}입니다. 구단주실에서 단장 교체를 검토하기 시작했습니다.`:`구단주 신뢰가 ${ownerTrustText(tr)}입니다. 이대로면 시즌 결산 때 경질됩니다.`;
  const tail=`\n\n${ownerFireNotice(t)}`+(late?'':grace?' 신뢰는 유예가 끝난 뒤 평가의 출발점이 됩니다.':` 신뢰를 올리는 길: 시즌 목표(${ownerGoalNames(t)}) 달성, 월간 보고 만족, 구단주 면담에서 약속을 지키기. 반려된 요청과 목표 초과 지출은 신뢰를 깎습니다.`);
  mail('구단주실',cur===3?`[최종 경고] 구단주 신뢰 ${ownerTrustText(tr)}`:`[경고] 구단주 신뢰 ${ownerTrustText(tr)}`,head+why+tail,{imp:true,kind:'구단주',cat:'must',acts:[{l:'구단주 보기',a:'go',v:'club:owner'},{l:'목표 확인',a:'go',v:'club:fin'}]}); }
/* 시즌 결산 때 신뢰 변화 예상(08_season_events 결산식을 지금 값으로 어림): 성적·포스트시즌·수지·구단주 목표·언론 */
function ownerTrustOutlook(){ const u=team(G.user); const r=G.sea&&G.sea.rec&&G.sea.rec[G.user]; if(!u||!r||r.w+r.l<40)return null; const y=G.year, wp=r.w/(r.w+r.l);
  const w=OWNER[(G.goals&&G.goals.y===y&&G.goals.owner)||u.owner].w; const rk=rankOf(G.user); let perf=(wp-(u.expW??.5))*150*w[0]; if(G.goals&&G.goals.y===y&&goalPlace(G.user,G.goals.lg,rk)<=G.goals.rank)perf=Math.max(perf,0); if(G.startY===y)perf=clamp(perf,-3,6); if(expYr(G.user))perf=clamp(perf,-2,6); /* 결산식과 같게(08_season_events) */
  const ps=(raceEq(G.user,rk)<=5?2:expYr(G.user)?0:-1)*w[1]; /* two leagues: inside the league's postseason line (plan stage 2) */ let b=null; try{ b=budget(); }catch(e){} const fin=b?(clamp((b.I+b.support-b.E)/2500,-8,5)-(b.cap?(b.support/b.cap-.5)*4:0))*w[2]:0;
  let gy=0, goals=null;
  try{
    const projection=b?(u.ownerPlan?.v===2?b.I-b.E-(b.capital||0):u.indie?b.I-b.E:projSupport()):null;
    goals=ownerSeasonStatus(u.id,rk,null,null,projection);
    gy=goals?OWNER_GOAL_DELTA[ownerGoalsMet(goals)]:goalYearEnd(rk,b?{support:b.support,supCap:b.cap}:null).d;
  }catch(e){}
  const pz=G.pr?(G.pr.press-50)/10:0;
  let d=perf+ps+fin+gy+pz; if(HARD()&&d<0)d*=1.3; if(SOFT()&&d<0)d*=.8; d=Math.round(d);
  if(goals&&u.ownerPlan.v===2)d=ownerRatingDelta(ownerGoalsMet(goals),d);
  else if(goals&&d>0)d=ownerGoalTrust(Math.round(d*trustResDim(u.trust)));
  const parts=[['성적',perf],['포스트시즌',ps],['수지',fin],['구단주 목표',gy],['언론',pz]].filter(x=>Math.abs(x[1])>=1).sort((a,b)=>a[1]-b[1]).map(([l,v])=>`${l} ${v>=0?'+':''}${Math.round(v)}`).join(' · ');
  return {d,end:clamp(u.trust+d,0,100),why:parts||'없음'}; }
function ownerMonth(m,rk){ const t=team(G.user); const g=G.goals; if(!g)return; rk=goalPlace(G.user,g.lg,rk); const gT=r=>goalTxt(g.lg,G.user,r); /* lg:1 goal: this month's league rank (plan stage 2) */ const ow=g.owner||t.owner; const w=OWNER[ow].w;
  /* 경기 수가 적을 때는 순위로 판단하지 않는다: 30경기 전에는 평가 보류, 70경기까지 순위 비중을 서서히 올린다 */
  const rr=G.sea&&G.sea.rec&&G.sea.rec[G.user]; const days=G.cal&&G.cal.open!=null?G.day-G.cal.open:999; const gp=Math.min(rr?rr.w+rr.l+(rr.t||0):0,Math.max(0,Math.round(days*.85))); const early=gp<30; const rkW=clamp((gp-30)/40,0,1);
  let s=0; s+=(g.rank-rk)*.6*w[0]*rkW; s+=(G.pr.press-50)/14*(w[3]*.6+.4); s+=(G.pr.fan-g.fan)/12*(w[3]*.7+.3); const ps=projSupport(); s+=(g.sup-ps)*4*w[2];
  if(early)s=clamp(s,-1,1);
  const fy=g.fd&&G.year===G.startY; if(fy&&s<0)s*=.6; /* 창단 첫해: 구단주도 참을성이 있다 */
  const ex=expYr(G.user); if(ex&&s<0)s*=.35; /* 신생 구단 유예(89_league_expansion): 성적이 나빠도 크게 나무라지 않는다 */
  const d=gp<10?0:clamp(Math.round(s),early||ex?(ex&&!early?-1:0):fy?-2:-4,early?1:3); /* 평가 보류면 신뢰도 그대로(검수 11-09zzd) */ const dv=trustUp(t,(HARD()&&d<0?Math.round(d*1.3):SOFT()&&d<0?Math.round(d*.8):d),'month'), capd=d>0&&!(dv>0); /* cafe 12-07: show what was applied, not the score (monthly gains stop at the season cap) */ /* owner 12-03: monthly gains capped 4 a season and diminishing; drops unchanged */ /* 하드 모드: 신뢰 하락 1.3배 */
  const mood=s>=2?'만족':s>=-1?'관망':s>=-4?'불만':'격노';
  const demands=[]; if(!early&&!ex&&rkW>=.5&&rk>g.rank+1)demands.push(`순위를 ${gT(g.rank)} 안으로 끌어올리라`); if(ps>g.sup+.15)demands.push('적자 폭을 줄이라'); if(G.pr.press<38)demands.push('언론 보도를 관리하라'); if(G.pr.fan<g.fan-8)demands.push('팬심을 돌려 놓으라');
  const txt=mood==='만족'?`구단주께서 ${m}월 보고를 받고 만족해하셨습니다. 지금 방향을 유지하라는 말씀입니다.`:mood==='관망'?(early?`구단주께서 ${m}월 보고를 받으셨습니다. 아직 ${gp}경기라 성적은 더 지켜보겠다고 하셨습니다.`:`구단주께서 ${m}월 보고를 받으셨습니다. 아직 판단을 미루고 지켜보겠다고 하셨습니다.`):`구단주께서 ${m}월 보고에 ${mood==='격노'?'크게 화를 내셨습니다':'불만을 표하셨습니다'}. ${demands.length?demands.join(', ')+'고 하셨습니다.':''}${ex?` 창단 ${ex}년차라 성적보다 기반을 보겠다고 덧붙이셨습니다.`:t.trust<25?' 단장 교체 이야기가 그룹 안에서 나오고 있습니다.':''}`;
  if(gp<10){ G.ownerLog.unshift({tid:G.user,ownerId:opOwnerId(G.user),d:G.day,m,mood:'관망',delta:d,trust:t.trust,txt:`개막 ${gp}경기: 평가 보류`}); if(G.ownerLog.length>20)G.ownerLog.length=20; return; }
  const txt2=capd?txt+' 이번 시즌 월간 보고로 오를 수 있는 신뢰는 이미 다 채웠습니다. 남은 평가는 시즌 결산(성적·목표 달성)에서 이루어집니다.':txt; G.ownerLog.unshift({tid:G.user,ownerId:opOwnerId(G.user),d:G.day,m,mood,delta:Math.round((dv||0)*10)/10,trust:t.trust,txt:txt2}); if(G.ownerLog.length>20)G.ownerLog.length=20;
  mail('구단주실',`${m}월 구단주 보고: ${mood}`,`${txt2}\n\n현재 ${gT(rk)}(목표 ${g.rank}위 이내) · 팬 여론 ${Math.round(G.pr.fan)}(목표 ${g.fan}) · 언론 논조 ${Math.round(G.pr.press)} · 예상 적자 보전 ${Math.round(ps*100)}%(목표 ${Math.round(g.sup*100)}% 이하)\n구단주 신뢰 ${ownerTrustText(t.trust)} (${dv>=0?'+':''}${Math.round((dv||0)*10)/10})`,{imp:mood==='격노',kind:'구단주',acts:[{l:'목표 보기',a:'go',v:'club:owner'}]});
}
function goalYearEnd(rank,fin){ const s=goalStatus(); if(!s)return {d:0,lines:[]}; rank=goalPlace(G.user,G.goals.lg,rank); /* arrives as the overall rank */ s.rank.cur=rank; s.rank.ok=rank<=s.rank.t; if(fin&&fin.supCap){ s.sup.cur=fin.support/fin.supCap; s.sup.ok=s.sup.cur<=s.sup.t; } const w=OWNER[(G.goals&&G.goals.owner)||team(G.user).owner].w; let d=0; const lines=[];
  const ex=expYr(G.user); const f=(ok,label,wt)=>{ const v=Math.round((ok?3:ex?-1.5:-4)*wt); d+=v; /* 창단 유예: 미달 벌점을 크게 줄인다 */ lines.push(`${label} ${ok?'달성':'미달'} (${v>=0?'+':''}${v})`); };
  f(s.rank.ok,`순위 목표(${s.rank.pre}${s.rank.t}위 이내)`,w[0]); f(s.sup.ok,'재정 목표',w[2]); f(s.fan.ok,`여론 목표(${s.fan.t})`,w[3]); if(s.youth)f(s.youth.ok,'육성 목표',.8);
  return {d,lines}; }


/* 예상보다 더 들어온 수입(시즌 예산을 정한 뒤 늘어난 입장·광고·스폰서 수입). 쓸 수 있는 돈이 아니라 구단주에게 추가 지원을 요청할 근거 */
function budgetExtra(){ try{ return Math.max(0,budget().extra||0); }catch(e){ return 0; } }
/* 예산 세 칸(FM의 이적 예산·급료 예산처럼, 피드백 11-09q). 새 계산 없이 판정 함수(spendable·budget·capInfo)의 값을 그대로 나눠 보인다.
   올해 예상 지출(b.E)은 세 칸에 한 번씩만 들어간다: 영입(트레이드 현금·보상금·양도금·계약금) + 연봉('pay'·'for' 항목에서 영입분을 뺀 몫) + 운영(나머지, 단장 결정 지출 안의 트레이드 현금은 뺀다) */
function budgetSplit(){ const b=budget(), t=team(G.user), ci=b.ci, S=G.spend||{}, P=k=>Math.round(S[k]||0), tag=k=>sum(b.exp.filter(x=>x[2]===k).map(x=>x[1]));
  const trC=Math.min(P('trC'),P('etc')), bSp=trC+P('comp')+P('faB'); /* 영입 지출: 이미 낸 일시금(장부) */
  const pY=tag('pay')+tag('for')-P('comp')-P('faB'), oY=tag('ops')+tag('mgr')-trC;
  const oSp=Math.round(['mgr','coach','med','hosp','intl','data','fac','dev','fan'].reduce((a,k)=>a+(S[k]||0),0)+scoutSpent()+Math.max(0,(S.etc||0)-trC)); /* 운영 지출: 지금까지 쌓인 장부 */
  return {indie:b.indie,E:b.E,
    buy:{avail:Math.max(0,Math.round(spendable(G.user))),cash:Math.max(0,Math.round(t.cash||0)),room:Math.round(spendRoom()),spent:bSp,yr:bSp},
    pay:{capLeft:ci.cap-ci.pay,floorGap:Math.max(0,ci.floor-ci.pay),pay:ci.pay,cap:ci.cap,floor:ci.floor,room:Math.round(b.roomGoal),fRoom:Math.round(b.fRoom||0),spent:Math.round(pY),yr:Math.round(pY)},
    ops:{budget:Math.round(oY),spent:oSp,left:Math.round(oY)-oSp,yr:Math.round(oY)}}; }

/* ===== Parent-company events (owner 11-26): a club's backer can suddenly tighten or loosen its purse =====
   Every Nov 12 (after the Nov 5 settlement, before the FA market) each non-independent club rolls once, seeded per club/year (never the main R()):
   cut 9%  (parent-company results worsen: next season's owner support x0.7, AI clubs spend to 92% of their usual cap line),
   freeze 3% (group restructuring: support x0.45, AI clubs to 85%), boost 7% (parent business booming: support x1.2, AI clubs to 105%).
   Same rules for the user's club and AI clubs. The user gets a mail, AI clubs a wire line. Off in world build. */
const PC_EV={cut:{p:.09,m:.7,cap:.92,t:'모기업 실적 악화',txt:'모기업 실적이 나빠져 다음 시즌 구단 지원이 줄어듭니다'},freeze:{p:.03,m:.45,cap:.85,t:'그룹 구조조정',txt:'그룹 구조조정으로 다음 시즌 구단 지원이 크게 줄어듭니다'},boost:{p:.07,m:1.2,cap:1.05,t:'모기업 투자 확대',txt:'모기업 사업이 잘돼 다음 시즌 구단 지원이 늘어납니다'}};
function pcEvOf(t,y){ const e=t&&t.pcEv; return e&&e.y===(y??sponSeason())?e:null; }
function pcSupMul(t){ const e=pcEvOf(t); return e?PC_EV[e.k].m:1; }
function pcCapMul(t){ const e=pcEvOf(t); return e?PC_EV[e.k].cap:1; }
/* review9 12-12: one way to put a parent-company event on a club (the yearly draw below and the crisis scenario, 28c): the event, then the cut
   or raise on the budget already made for that season (b3PcEv). b3 marks that the budget took it; a scenario event set before the budget was
   made gets it on Nov 12 (pcEvYear) instead, once */
function pcEvApply(t,y,k){ t.pcEv={y,k,d:G.day}; const E=PC_EV[k]; try{ return !!b3PcEv(t,E.m,E.cap); }catch(e){ return false; } }
function pcEvYear(){ if(WORLD_BUILD||!G||!G.teams)return; const y=G.year+1;
  for(const t of G.teams){ if(t.indie||(t.pcEv&&t.pcEv.y===y)){ const e=!t.indie&&t.pcEv; if(e&&e.y===y&&e.sc&&!e.b3){ try{ if(b3PcEv(t,PC_EV[e.k].m,PC_EV[e.k].cap))e.b3=1; }catch(x){} } continue; } const r=withRng(rngHash('pcEv',y,t.id),()=>R()); let acc=0,k=null; for(const [kk,v] of Object.entries(PC_EV)){ acc+=v.p; if(r<acc){ k=kk; break; } } if(!k)continue;
    pcEvApply(t,y,k); const E=PC_EV[k];
    if(t.id===G.user&&!G.unemp){ try{ mail('구단주',`${E.t}: ${y}시즌 지원 ${E.m<1?'축소':'확대'}`,`${E.txt}(구단주 지원 한도 약 ${Math.round((E.m-1)*100)}%).\n\n이 변화는 ${y}시즌 한 해 동안 적용됩니다. 영입 예산과 구단주 지원 요청에 그대로 반영되니 FA·연장 계획을 다시 점검하세요.`,{kind:'재정',imp:true}); }catch(e){} }
    else { try{ wire('구단',`${tshort(t.id)}, ${E.t}로 ${y}시즌 ${E.m<1?'씀씀이를 줄일 듯':'지갑을 열 듯'}`,{tid:t.id}); }catch(e){} } } }

/* Three-year central rights, with a fixed nominal league pool during the term. */
function broadcastDeal(y,index=ecoIdx){
  const saved=G.broadcast;
  if(saved&&saved.from<=y&&y<=saved.to)return saved;
  const from=saved&&y>saved.to?saved.from+Math.floor((y-saved.from)/3)*3:y;
  // Do not change a signed agreement or backdate a rider in a legacy season.
  const balance=!WORLD_BUILD&&from>=2029&&(saved||from>G.year||G.day<=G.cal?.open);
  return {from,to:from+2,pool:Math.round(9000*G.teams.length*fEcoK(from,index)*asRev()),...(balance?{balance:1}:{})};
}
function broadcastShare(tid,y,deal,balance){
  if(WORLD_BUILD||(!deal&&!G.broadcast&&G.day<G.cal?.open))return Math.round(9000*ecoIdx(y)*asRev());
  deal=deal||broadcastDeal(y);
  const clubs=G.teams, n=clubs.length;
  const prior=(G.history||[]).findLast(h=>h.y<y&&h.order);
  const weights=clubs.map(t=>{
    const i=prior?.order.findIndex(r=>r.tid===t.id)??-1;
    return clamp(prior?.fanSeason?.[t.id]?.fans!=null
      ?prior.fanSeason[t.id].fans/Math.max(1,...Object.values(prior.fanSeason).map(r=>r.fans||0))+.5
      :t.mkt0||t.market||1,.5,1.5)+(i<0?.5:1-i/n);
  });
  const w=sum(weights);
  const shares=weights.map(v=>Math.floor(deal.pool*(.9/n+.1*v/w)));
  const remainder=deal.pool-sum(shares);
  const i=clubs.findIndex(t=>t.id===tid);
  if(i<0)return 0;
  const B=balance===undefined?finRightsBalance(y,deal):balance;
  return shares[i]+(i<remainder?1:0)+(B?.byTeam[tid]?.delta||0);
}
function broadcastRenew(){
  if(WORLD_BUILD||!Number.isFinite(G.cal?.open)||G.day<G.cal.open||G.last?.y===G.year)return;
  if(G.broadcast?.from<=G.year&&G.year<=G.broadcast.to)return;
  const deal=G.broadcast=broadcastDeal(G.year);
  wire('리그',`리그 중계권 ${deal.from}~${deal.to}년 계약 · 연 ${money(deal.pool)}${deal.balance?` · 구단 간 수입 격차의 최대 ${Math.round(FIN_SHARE.rate*100)}%를 배분에 반영합니다.`:''}`);
}
