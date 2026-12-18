/* ===== Three budgets (owner 12-02): 영입 예산 · 연봉 예산 · 운영비 =====
   Real clubs: the owner sets the year's budget, the GM splits it (FM transfer/wage budgets with a slider, OOTP owner budget).
   At the first day of each fiscal year (right after settlement; old saves on load) every club, user and AI alike, gets one record t.b3:
     T  = what the old model allowed then (spendable: cash + owner budget room - holds; AI and independent clubs: cash - holds)
     D  = discretionary operating money: 12% of T, at least 15억 and at most 60억 (economy index); never more than T or free cash
     the rest of T is split into sign (영입) and room (연봉 여유) by the club's share (user 60%, AI by plan)
   영입 예산 = sign + carry - cutS + owner grants + 50% of player-sale cash received - slider move; used by FA bonus/compensation, trade cash, second-draft fees, posting/school promises, NTC waivers
   연봉 예산 = max(payroll at that day, owner's payroll line) + room + slider move - cutP (+ gP: editor grant, 22f); used = current payroll (capInfo pay). The line keeps the old rule that payroll up to the cap needs no extra money pool
   운영비   = yearly running costs at that day + D + owner ops grants - cutO; used = running costs committed now (user: the budget() projection; AI: base + tracked spends)
   Settlement (b3Settle): 40% of unused 운영비 goes to next year's 영입 예산; any overspent budget is cut from next year's same budget and costs owner trust (-2 each).
   Capex (stadium, facility construction) stays on spendable() (owner-approved capex). Same rules for every club; no main RNG; off while the world is built. */
const B3_OPS_R=.12, B3_OPS_MIN=1500, B3_OPS_MAX=6000, B3_SIGN=.8, B3_CARRY=.4, B3_SALE=.5, B3_PEN=-2;
const B3_PLAN_SH={win:.75,next:.8,star:.8,build:.85,tight:.7};
/* owner 12-12 (player suggestion, 긴축 이월): a parent-company club that leaves its 영입 money and its money-backed 연봉 room (r.room+mv, not the owner's payroll line)
   unspent keeps a share of it as next year's 영입 예산 (r.lean), so a lean year can fund next winter's FA. Share by owner type (a profit-minded owner keeps more of it),
   halved below trust B3_MO_TR; capped at B3_LEAN_CAP of next year's 영입 base (sign + FA backing). Independent clubs: their budgets are their own cash, which already
   carries over in full, so none. Same rule for every club (AI spending reads it through signFunds/b3Allow). No RNG; old records read lean as 0 */
const B3_LEAN_SH={win:.6,pr:.5,profit:.4}, B3_LEAN_CAP=.2;
function b3LeanOf(t,x,r){ if(t.indie||!x)return {u:0,sh:0,v:0}; const s=Math.max(0,x.s.left), p=Math.min(Math.max(0,x.p.left),Math.max(0,r?(r.room||0)+(r.mv||0):0)), u=Math.round(s+p);
  const sh=(B3_LEAN_SH[t.owner]??.5)*((t.trust??50)<B3_MO_TR?.5:1); return {u,sh,v:Math.round(u*sh)}; }
function b3LeanCap(r){ return Math.round(Math.max(0,(r.sign||0)+(r.fab||0))*B3_LEAN_CAP); }
/* owner's payroll line: the payroll the parent company funds without asking (share of the salary cap by owner type and trust, parent-company events). Independent clubs have none: payroll comes from cash */
function b3PayLine(t,fy){ if(t.indie)return 0; const m=(t.owner==='profit'?.92:t.owner==='pr'?.96:1)+((t.trust??50)>=70?.03:(t.trust??50)<35?-.03:0)+capOwnerLim(t); const L=Math.round(capOf(fy)*m*pcCapMul(t)); return Math.min(L,b3PayAfford(t,fy)); } /* + the overrun the owner already allows over the cap (capOwnerLim; the tax and the cap approval still apply) */
/* longrun 12-12 (창원 16/20 seasons of negative settlement cash): the owner's payroll line ignored what the club earns, so the smallest market paid like the richest and the parent's
   capped deficit support could never close the gap. The line now stops at what the last two played seasons can carry (2:1): recurring revenue + 90% of the support cap - running costs (everything except
   player salaries, signing bonuses, options and one-offs: surplus sweep, floor levy, luxury tax, firing/release settlements) - foreign salaries - a 10% cap allowance for bonuses; never below 70% of the cap. Every parent-company club (user and AI alike),
   only after a played settlement (G.startY), so new worlds and the first season are unchanged. Read only, no RNG */
const B3_AFF_SUP=.9, B3_AFF_BON=.1, B3_AFF_MIN=.7, B3_AFF_PAY={'국내 선수 연봉':1,'외국인 선수 연봉':1,'FA·다년 계약금':1,'계약 옵션 지급':1}, B3_AFF_ONE=/^모기업 광고·후원 조정|^하한 미달|^경쟁균형세|경질 정산금$|^방출 정산금/; /* one-offs and lines that follow the payroll itself */
/* Settlement debt relief (08_season_events, longrun 12-12): payroll is within the affordable line from the last settlement. False before the first played settlement, for independent clubs and in grace seasons (b3PayAfford is Infinity there) */
function b3Restrained(t,y,pay){ try{ const A=b3PayAfford(t,y); return Number.isFinite(A)&&(pay??capPay(t.id))<=A; }catch(e){ return false; } }
function b3PayAfford(t,fy){
  const base=finPayrollBase(t,fy);
  if(base==null)return Infinity;
  return b3AffordableLine(base,supportCap(t),capOf(fy));
}
function b3AffordableLine(base,support,cap){
  return Math.round(Math.max(cap*B3_AFF_MIN,base+support*B3_AFF_SUP-cap*B3_AFF_BON));
}
/* owner's normal FA backing (owner 12-02 follow-up: real winters have big FA deals funded by the parent company): a share of the support cap on top of the pool, by owner type. Spent money still lands in the season's books and the owner covers it only up to the support cap at settlement */
const B3_FA_BACK={win:.3,pr:.25,profit:.2};
function b3FaBack(t){ if(t.indie)return 0; return Math.round(supportCap(t)*(B3_FA_BACK[t.owner]??.25)); }
let _b3Busy=0;
function b3On(){ return !(WORLD_BUILD>0)&&!!G&&Array.isArray(G.teams); }
function b3MeRun(tid){ return tid===G.user&&!G.unemp; }
function b3ShareOf(t){ return t.id===G.user&&!G.unemp?B3_SIGN:(B3_PLAN_SH[planOf(t)]??B3_SIGN); }
/* user's running costs committed for the fiscal year (spent + scheduled), from the same projection as the finance screen. Trade cash and capex overflow booked in 'etc' are not running costs */
let _b3In=0; /* budget() must never call back into the 운영비 query (a planned-cost projection that checks funds would recurse) */
function b3OpsNow(tid,b){ if(_b3In&&!_fanNoPlan)throw new Error('b3OpsNow re-entered'); /* fanPlanFree reads 운영비 left from inside budget(); with _fanNoPlan the nested budget() has no auto-event outlook, so it cannot loop */ _b3In++; try{ return b3OpsNow0(tid,b); }finally{ _b3In--; } }
/* 12-06o: the new-stadium contribution (신구장 분담금, 37_stadium newStadDue) is capex paid from cash with the parent's 70% (19d rule: capex stays on spendable).
   It was tagged as a running cost, so the user's 운영비 carried it (AI 운영비 never did) and a project started after the year's budget showed a 30~93억 운영비 deficit.
   Loan interest (대출 이자, 19b loanDue) is a financing cost, not a running cost: same treatment (AI 운영비 never carried it). Both stay in cash, the forecast and settlement */
const B3_CAPEX_L={'신구장 분담금':1,'대출 이자':1};
/* 12-06o: promotion-day revenue pays back its own cost in 운영비 (same as the 12-04 merchandise offset), up to that cost; profit beyond it reaches the club at settlement.
   AI promotion costs are booked at settlement only (38_promotions promoSettle), never in the AI 운영비 ledger, so the rule is the same for every club */
function b3PromoBack(b){ const c=(b.exp.find(x=>x[0]==='프로모션 데이 비용')||[])[1]||0, i=(b.inc.find(x=>x[0]==='프로모션 부대 수입')||[])[1]||0; return Math.max(0,Math.min(c,i)); }
function b3OpsNow0(tid,b=budget()){ const S=G.spend||{}, tag=k=>sum(b.exp.filter(x=>x[2]===k&&!B3_CAPEX_L[x[0]]).map(x=>x[1])); return Math.round(tag('ops')+tag('mgr')-Math.min(S.trC||0,S.etc||0)-Math.min(S.etcCx||0,Math.max(0,(S.etc||0)-(S.trC||0)))+(S.opsP||0)-(S.sgnX||0)-(S.devRef||0)-Math.min((S.goods||0)+(S.merch||0),S.fan||0)-b3PromoBack(b)); } /* devRef: refunded running costs (fall league) come back to 운영비. Cafe 12-04 (리아네트): uniform/merch sales (S.goods/S.merch) pay back their making cost in 운영비 right away, capped at the marketing spend; profit beyond that reaches the club at settlement */
/* 12-06o: the same running costs line by line (finance screen breakdown). The adjustments of b3OpsNow0 are folded into the line they belong to, so the parts add up to b3OpsNow (±1 rounding). Read only, no RNG */
function b3OpsParts(){ const b=budget(), S=G.spend||{}, M=new Map(), add=(l,v)=>{ if(v)M.set(l,(M.get(l)||0)+v); };
  for(const x of b.exp)if((x[2]==='ops'||x[2]==='mgr')&&!B3_CAPEX_L[x[0]])add(x[0],x[1]);
  const tr=Math.min(S.trC||0,S.etc||0), cx=Math.min(S.etcCx||0,Math.max(0,(S.etc||0)-(S.trC||0))); add('단장 결정 지출',-tr-cx);
  add('보유 현금에서 바로 낸 지출',(S.opsP||0)-(S.sgnX||0)); add('해외 연수',-(S.devRef||0)); add('팬 마케팅·구단 이벤트',-Math.min((S.goods||0)+(S.merch||0),S.fan||0)); add('프로모션 데이 비용',-b3PromoBack(b));
  return [...M].map(([l,v])=>[l,Math.round(v)]).filter(x=>x[1]); }
/* {line: amount} kept on the year's record (start) and on b3last (settlement) for the breakdown */
function b3OpsLines(){ if(_b3In)throw new Error('b3OpsLines re-entered'); _b3In++; try{ return Object.fromEntries(b3OpsParts()); }finally{ _b3In--; } }
/* cafe 12-16 (냐옹지마): the user's 운영비 base is fixed on the fiscal year's first day from the budget() projection (b3OpsNow). Winter coach contracts end at settlement
   (coachYear) the day before, so a core coach slot left empty counted 0 and the coach hired for it later ate the discretionary money (D). The base now reserves each empty
   core slot (CKEYS) at its expected pay: the salary of the coach who left that slot last winter (c.from/c.fromY, still in the market or at another club), else the league
   median for that role, else the league median of all core coaches; times the share of the fiscal year left (rem, the same factor as the coach line). Line '코치 빈자리 예상 연봉'.
   The part of the reserve not spent on coach pay (coach line growth over r.cvB) is kept out of the 40% carry at settlement. AI 운영비 is the fixed R0 and coach pay never
   enters the AI ledger (B3_OPS_KEYS), so AI clubs need no reserve. Only for records made from now on (no migration: an old record cannot tell which slots were empty then).
   Fields only when there is a reserve, so a fully staffed club's record is unchanged. Read only, no RNG */
const B3_CVAC_L='코치 빈자리 예상 연봉';
function b3Med(a){ if(!a.length)return 0; const s=[...a].sort((x,y)=>x-y), m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2; }
function b3CoachVacK(tid,fy){ const out={}; if(!G.coach)return out; const C=coachesOf(tid), all=[], byR={};
  for(const t of G.teams){ const X=G.coach[t.id]||{}; for(const k of CKEYS){ const c=X[k]; if(c&&c.sal>0){ all.push(c.sal); (byR[k]=byR[k]||[]).push(c.sal); } } }
  let prev=null;
  for(const k of CKEYS){ if(C[k])continue;
    if(!prev){ prev=(G.cmarket||[]).slice(); for(const t of G.teams)prev.push(...Object.values(G.coach[t.id]||{})); }
    const p=prev.find(c=>c&&c.role===k&&c.from===tid&&c.fromY===fy-1&&c.sal>0), v=p?p.sal:(b3Med(byR[k]||[])||b3Med(all));
    if(v>0)out[k]=Math.round(v); }
  return out; }
function b3CoachLine(b){ return Math.round(sum(b.exp.filter(x=>x[0]==='코치진 연봉').map(x=>x[1]))); }
function b3CoachVacSet(tid,r){ if(!b3MeRun(tid)||r.oMe==null||r.cv!=null)return; const K=b3CoachVacK(tid,r.fy), rem=Math.max(0,finYearEnd()-G.day)/365, cv=Math.round(sum(Object.values(K))*rem); if(!(cv>0))return;
  r.cv=cv; r.cvK=K; r.cvB=b3CoachLine(budget()); r.oMe=Math.round(r.oMe+cv); if(r.oL)r.oL[B3_CVAC_L]=cv; }
/* settlement: the reserve the year's coach pay did not use (stays out of the carry) */
function b3CoachVacLeft(r,b){ if(!r||!(r.cv>0))return 0; return Math.max(0,r.cv-Math.max(0,b3CoachLine(b)-(r.cvB||0))); }
function b3Hold(t){ return (t.faBDue||0)+(typeof faCompReserve==='function'?faCompReserve(t.id):0)+champFundReserve(t.id)+loanHold(t.id); }
/* T: user = spendable (cash + owner goal room - holds); AI parent club = the same sum from its own books (cash - holds - self-cover + aiTradeRoom); independent = cash - holds */
// A legacy save can already have open compensation at budget creation.
// spendable() has withheld it from cash. Build the gross allowance here,
// then reserve it once in the signing row, just as for a later signing.
function b3Pool(t){ const sp=spendable(t.id)+faCompReserve(t.id)-Math.max(0,champFundEarmark(t.id)-champFundReserve(t.id)); /* the unspent title FA fund comes in through b3GiftNext, not twice */ if(b3MeRun(t.id)||t.indie)return sp; const P=aiTradeParts(t.id); return sp-P.selfC+P.room; }
/* The annual plan already relies on ordinary receipts. Only a rise over
   that plan may increase discretionary spending. Keep one base per club
   and fiscal year, even through price changes, a new GM or a reload.
   Bonuses, posting fees, loans, support and event reimbursements either
   have separate rules or are too uncertain to pledge. */
const B3_FORECAST_SHARE=.10;
const B3_RECEIPTS=new Set(['입장 수입','구장 부대 수입','중계권 배분','광고 수입','유니폼·상품 판매','스폰서 계약','스폰서','메인 스폰서']);
function b3Receipts(inc){
  return Math.round(sum(inc.filter(([name])=>B3_RECEIPTS.has(name)).map(x=>x[1])));
}
function b3RevenuePlan(base,estimate){
  const limit=Math.floor(base*B3_FORECAST_SHARE);
  return {base,estimate,limit,credit:clamp(estimate-base,0,limit)};
}
/* AI clubs review their operating plans on the same weekly tick as
   staffing decisions. No daily simulation of every remaining fixture. */
function b3AiReceipts(t,y){
  const id=t.id,next=y>G.year,gate=stadProj(id,next);
  const mk=G.mktT?.[id],ad=finMarketingSales(mk?.fy===y?mk.v:2000,y,next,id);
  const sp=sponPay(id,y,{est:true});
  return Math.round(gate.ticket+Math.max(0,gate.fnb)+gate.ad+gate.prem+broadcastShare(id,y)+ad.ad+ad.merch+sp.base+sp.ai+sp.main);
}
/* A takeover begins in the preceding autumn. Only a founding draft
   sets startY. Never use the synthetic season as a played year. */
function finFirstYear(){ return G?.startY??G?.winS?.y; }
function b3RevenueStart(t,r,refresh=false){
  if(!r||WORLD_BUILD||!G.cal?.sched||!Number.isFinite(finFirstYear())||G.fd&&!G.fd.done)return;
  const me=b3MeRun(t.id);
  if(r.rev&&(me||!refresh))return;
  const estimate=me?b3Receipts(budget().inc):b3AiReceipts(t,r.fy);
  if(!Number.isSafeInteger(estimate)||estimate<=0)return;
  if(!r.rev){
    const mk=G.mktT?.[t.id];
    r.rev={base:estimate,estimate,marketing:me?G.marketing:mk?.fy===r.fy?mk.v:2000};
  }
  else r.rev.estimate=estimate;
}
function b3Revenue(tid,r,b){
  if(!r?.rev||WORLD_BUILD||r.fy!==sponSeason())return null;
  const now=b3MeRun(tid)?b3Receipts((b||budget()).inc):r.rev.estimate;
  return {...b3RevenuePlan(r.rev.base,now),booked:r.rev.booked||0};
}
/* Remember only the spent or transferred part on real actions. Reading
   the screen, or briefly raising a price, cannot create a carried claim.
   A later loss of projected receipts waits for the season accounts. */
function b3RevenueDraw(tid){
  const t=team(tid),r=t?.b3;
  if(!r?.rev||WORLD_BUILD||_b3Busy||_b3In||r.fy!==sponSeason())return;
  const p=b3Revenue(tid,r);
  if(!p||!p.credit&&!p.booked)return;
  const need=Math.max(0,p.credit-b3Left(tid,'o'));
  const booked=Math.min(need,Math.max(p.credit,p.booked));
  if(booked)r.rev.booked=booked;
  else if(p.booked)delete r.rev.booked;
}
function b3RevenueGap(tid,left){
  const r=team(tid)?.b3;
  if(!(left<0)||!r?.rev?.booked)return 0;
  const p=b3Revenue(tid,r);
  return p?Math.min(-left,Math.max(0,p.booked-p.credit)):0;
}
/* No extra cash posting. Settlement has already collected every line in
   inc and paid every charge in exp. Reconcile only the operating limit.
   Unused forecast headroom cannot become next winter's signing carry. */
function b3CloseRevenue(x,inc){
  if(!x?.rev||!x.o)return null;
  if(x.opsClose)return x.opsClose;
  const {base,estimate,credit,limit}=x.rev,actual=b3Receipts(inc);
  const funded=x.o.a-credit;
  const used=Math.min(Math.max(0,x.o.u-funded),Math.max(credit,x.rev.booked||0));
  const earned=Math.min(used,b3RevenuePlan(base,actual).credit);
  x.o={...x.o,a:funded+earned,left:funded+earned-x.o.u};
  if(x.oP)x.oP.rev=earned;
  x.opsClose={base,estimate,actual,limit,credit,used,earned,short:Math.max(0,used-earned)};
  return x.opsClose;
}
/* The opening budget is already net of the existing roster. From
   then on reserve only the change in actual domestic payroll, including
   players below the top 40. A cap bonus share is never a second payment.
   On legacy saves the roster on load is already funded. */
function b3WageStart(t,r){
  if(!r||r.wage0!=null||WORLD_BUILD||G.fd&&!G.fd.done||G.unemp?.k==='world')return;
  if(!Number.isFinite(finFirstYear())&&G.user==null)return;
  r.wage0=payYear(t.id,r.fy);
}
function b3WageChange(tid,r){
  return r.wage0==null?0:payYear(tid,r.fy)-r.wage0;
}
function b3RenewChange(p,annual,year){
  if(year!==sponSeason()||p.foreign||p.joinY>year)return 0;
  const fraction=payFrac(p,year);
  if(!fraction)return 0;
  // Whole-season integer raises need no roster scan, including AI offer searches.
  // For partial pay, compare the two rounded club totals used by b3WageChange.
  const delta=annual-(preSeason(year)?salNext(p):p.sal);
  if(fraction===1&&Number.isInteger(delta)&&!(p.tLog||[]).some(x=>x.y===year))return delta;
  const tid=p.team;
  return payYear0(tid,year,undefined,{id:p.id,annual})-payYear(tid,year);
}
function b3TransferLimit(tid,r){
  return Math.round(b3SigningLimit(r)-b3WageChange(tid,r));
}
function b3WinterStart(){
  if(!G.winS||G.winS.y!==G.year+1||WORLD_BUILD)return;
  for(const t of G.teams){
    const r=b3Of(t.id);
    if(!r)continue;
    b3WageStart(t,r);
    b3RevenueStart(t,r);
    if(b3MeRun(t.id)&&r.oMe==null){
      b3OpsBase(t.id,r);
      r.oL=b3OpsLines();
      if(r.cv>0)r.oL[B3_CVAC_L]=r.cv;
    }
  }
}
function b3Make(t,fy,src){ const tid=t.id, EI=ecoIdx(fy), T=Math.max(0,Math.round(b3Pool(t))), free=Math.max(0,Math.round((t.cash||0)-b3Hold(t)));
  const D=T>0?Math.min(clamp(Math.round(T*B3_OPS_R),Math.round(B3_OPS_MIN*EI),Math.round(B3_OPS_MAX*EI)),Math.round(T*.3)):Math.min(Math.round(B3_OPS_MIN*EI),Math.round(free*.3)); /* at most 30% of the pool: a small (independent) club keeps most of it for signings */
  const rest=Math.max(0,T-D), sh=b3ShareOf(t), sign=Math.round(rest*sh), N=t.b3n&&t.b3n.fy===fy?t.b3n:null;
  const r={fy,src,d:G.day,T,D,sign,room:rest-sign,pay0:Math.round(capInfo(tid).pay),line:b3PayLine(t,fy),fab:b3FaBack(t),sh,mv:0,uS:0,uO:0,gS:0,gO:0,gain:0,
    carry:N?N.carry||0:0,cutS:N?N.cutS||0:0,cutP:N?N.cutP||0:0,cutO:N?N.cutO||0:0,R0:Math.round(((t.indie?19000:24000)+3000)*EI),oMe:null,nsx:0,lix:0};
  if(N&&N.lean>0){ r.lean0=N.lean; r.leanU=N.leanU||0; r.lean=Math.min(r.lean0,b3LeanCap(r)); } if(N)delete t.b3n; { const Q=t.b3pre&&t.b3pre.fy===fy?t.b3pre:null; if(Q){ r.gS+=Q.s||0; r.gO+=Q.o||0; } if(t.b3pre&&t.b3pre.fy<=fy)delete t.b3pre; } t.b3=r; if(b3MeRun(tid)){ r.oMe=b3OpsNow(tid); try{ r.oL=b3OpsLines(); }catch(e){} b3CoachVacSet(tid,r); }
  b3WageStart(t,r);
  b3RevenueStart(t,r);
  return r; }
/* the record for the current fiscal year; made on first use (daily tick right after settlement, or on load for old saves) */
function b3Of(tid){ if(!b3On()||_b3Busy)return null; const t=team(tid); if(!t)return null; const fy=sponSeason(); if(t.b3&&t.b3.fy===fy)return t.b3;
  return b3Create(t,fy); }
function b3Create(t,fy){
  _b3Busy=1;
  try{return b3Make(t,fy,t.b3?'new':'mig');}
  catch(e){return null;}
  finally{_b3Busy=0;}
}
/* A quote may precede the first daily tick, including on a legacy save.
   Let b3Of calculate the real limits, but do not start a new fiscal record,
   consume a pending grant or install an opening cost on a rejected quote.
   With an active record this is just the supplied read. */
function b3Quote(tid,read){
  if(!b3On()||_b3Busy)return read();
  const t=team(tid),r=t?.b3,fy=sponSeason();
  if(!t||(r?.fy===fy&&(!b3MeRun(tid)||r.oMe!=null)))return read();
  // Make consumes b3n and b3pre. Build on a copy so even the property
  // order of the original save and the two pending objects stays intact.
  const had=Object.hasOwn(t,'b3');
  const quote=r?.fy===fy?{...r}:b3Create({...t},fy);
  if(!quote)return read();
  t.b3=quote;
  try{return read();}finally{if(had)t.b3=r;else delete t.b3;}
}
/* owner 12-05 old saves: a 운영비 cut already applied to this year by the old rule is given back once for parent clubs (the parent covered it). Idempotent (r.cutO0 marks it), RNG-free */
function b3OpsCutMig(t){ if(t.indie)return; const r=t.b3; if(r&&r.cutO>0&&r.cutO0==null){ r.cutO0=r.cutO; r.cutO=0; } const N=t.b3n; if(N&&N.cutO>0&&N.cutO0==null){ N.cutO0=N.cutO; N.cutO=0; } }
/* 12-06o old saves: a user record made before the fix counted this year's new-stadium due in its 운영비 base (oMe). Take it out once (r.nsx marks it).
   The due was in the base when the project was already paying at the last settlement (N.paid>0) or the record was made on load ('mig'). Idempotent, RNG-free */
function b3NsMig(t){ const r=t.b3; if(!r||r.oMe==null)return; if(r.nsx==null){ let due=0; try{ const N=newStadAcct(t.id); if(N&&((N.paid||0)>0||r.src==='mig'))due=Math.round(newStadDue(t.id)||0); }catch(e){} r.nsx=due; if(due)r.oMe=Math.round(r.oMe-due); }
  /* same for loan interest (r.lix): the interest the base projected for loans that already existed when the record was made (taken on or before r.d) */
  if(r.lix==null){ let li=0; try{ const L=loanList(t.id).filter(l=>(l.d??0)<=r.d), end=finYearEnd(); for(const l of L)li+=(l.accI||0)+l.bal*l.rate*Math.max(0,end-l.from)/365; }catch(e){} li=Math.round(li); r.lix=li; if(li)r.oMe=Math.round(r.oMe-li); } }
function b3Daily(migrate=false){
  if(!b3On())return;
  for(const t of G.teams){
    const r=b3Of(t.id);
    b3WageStart(t,r);
    if(r)ownerCapitalInit(t,r);
    b3RevenueStart(t,r,!migrate&&G.day%7===0);
    b3OpsCutMig(t); b3NsMig(t);
    if(migrate&&r?.cx)continue;
    if(!migrate&&(b3MeRun(t.id)||G.day%7===0))b3RevenueDraw(t.id);
    if(t.indie)try{ b3IndieCover(t.id); }catch(e){}
    if(G.day%7===0){
      try{ b3AiOps(t,migrate); }catch(e){}
      if(!migrate)b3AiPayroll(t);
    }
  }
}
/* After opening day an injury return, call-up, or trade can put payroll
   above its budget. Use only uncommitted acquisition room and the same
   split as the human GM. Never transfer on load or in a user's own office.
   This pays no cash, changes no contract, and cannot eliminate a cap tax. */
function b3AiSeason(t){
  const r=finActiveBudget(t);
  return r&&r.fy===G.year&&G.day>=G.cal?.open?r:null;
}
function b3AiPayroll(t){
  const tid=t.id, r=b3AiSeason(t);
  if(!r||b3MeRun(tid))return;
  const need=Math.round(capPay(tid))-Math.round(b3PayrollLimit(r));
  if(need<0){
    // A newly pending award can turn the signing balance negative.
    // Restore its hold from spare payroll without paying it in advance.
    const short=-b3Left(tid,'s');
    if(short>0)b3SplitSet(tid,{p:Math.max(0,-need-short)});
    return;
  }
  if(!need)return;
  const S=b3Split(tid);
  if(S&&S.s>0)b3SplitSet(tid,{p:Math.min(need,S.s),o:S.o});
}
/* Old saves: budget projections may first open the new club's sponsor book after a transfer. */
function b3Migrate(){
  if(!b3On()||!G.teams.length)return;
  const restore=()=>{ b3Daily(true); ownerSeasonStart(G.day); };
  try{
    if(!G.spon||G.spon.initPending)withRng(rngHash('legacy-budget-sponsors',G.user,sponSeason()),restore);
    else restore();
  }catch(e){}
}
function b3OpsBase(tid,r){ if(b3MeRun(tid)){ if(r.oMe==null){ r.oMe=b3OpsNow(tid)-r.uO; r.nsx=0; r.lix=0; b3CoachVacSet(tid,r); } return r.oMe; } return r.R0; }
function b3OpsUsed(tid,r,b){ return b3MeRun(tid)?b3OpsNow(tid,b):r.R0+r.uO; }
function b3SigningLimit(r){ return r.sign+(r.fab||0)+r.carry+(r.lean||0)-r.cutS+r.gS+r.gain-r.mv-(r.mo||0)-(r.cx?r.cx.base+r.cx.net:0); }
function b3PayrollLimit(r){ return Math.max(r.pay0,r.line||0)+r.room+r.mv-r.cutP+(r.gP||0); }
function b3Allow(tid,r,b){
  r=r||b3Of(tid); if(!r)return null;
  const credit=b3Revenue(tid,r,b)?.credit||0;
  return {s:b3TransferLimit(tid,r), p:b3PayrollLimit(r), o:b3OpsBase(tid,r)+r.D+r.gO-r.cutO+(r.mo||0)+credit};
}
/* allowance / used / left for 's' (영입), 'p' (연봉), 'o' (운영) */
function b3Row(tid,k,except){
  const r=b3Of(tid);if(!r)return null;
  const b=k==='o'&&b3MeRun(tid)?budget():undefined;
  const a=Math.round(k==='s'?b3TransferLimit(tid,r):k==='p'?b3PayrollLimit(r):b3Allow(tid,r,b).o);
  let used,held=0;
  if(k==='s'){
    used=r.uS+(typeof faCompReserve==='function'?faCompReserve(tid):0);
    held=faTransferHeld(tid,except);
  }else if(k==='p'){
    used=capInfo(tid).pay;
    const pending=faOpenBids(tid,except);
    if(pending.length)held=Math.max(0,Math.round(capPayWith(tid,null,null,r.fy,null,pending).tot)-Math.round(used));
  }else used=b3OpsUsed(tid,r,b);
  const u=Math.round(used)+held;
  return held?{a,u,left:a-u,held}:{a,u,left:a-u};
}
function b3Left(tid,k,except){const x=b3Row(tid,k,except);return x?x.left:null;}
function b3Use(tid,k,amt){ if(!amt)return; const r=b3Of(tid); if(!r)return; if(k==='s')r.uS=Math.round(r.uS+amt); else r.uO=Math.round(r.uO+amt); }
/* a running cost paid in cash earlier (e.g. by the previous GM) comes back as cash: give the 운영비 back too */
function b3OpsBack(tid,amt){ const r=b3Of(tid); if(!r||!amt)return; if(b3MeRun(tid)){ b3OpsBase(tid,r); r.oMe=Math.round(r.oMe+amt); } else r.uO=Math.round(r.uO-amt); }
function b3Gain(tid,amt){ if(!(amt>0))return; const r=b3Of(tid); if(r)r.gain=Math.round(r.gain+amt*B3_SALE); }
/* owner grants: k 's' signing, 'o' running costs, 'x' capex (stays on spendable) */
function b3Grant(tid,amt,k){ if(!amt||k==='x')return; const r=b3Of(tid); if(!r)return; if(k==='o')r.gO=Math.round(r.gO+amt); else r.gS=Math.round(r.gS+amt); }
/* title gifts (58_champion): money for the coming year. Before settlement it waits for next year's record (t.b3pre) */
function b3GiftNext(t,amt,k){ if(!b3On()||!t||!amt)return; const fy=G.last&&G.last.y>=G.year?sponSeason():G.year+1; if(t.b3&&t.b3.fy===fy){ b3Grant(t.id,amt,k); return; } const Q=t.b3pre&&t.b3pre.fy===fy?t.b3pre:(t.b3pre={fy,s:0,o:0}); if(k==='o')Q.o+=amt; else Q.s+=amt; }
function b3GrantKind(pur,why){ const k=(pur&&pur.k)||null; if(k==='fac'||why==='fac')return 'x'; if(k==='fa'||k==='frep'||k==='boost'||k==='keep'||why==='fa'||why==='frep'||why==='push'||why==='keep')return 's'; /* 12-18 keep: re-signs spend the 영입 예산 */ return 'o'; }
/* ledger hook (19_budget ledger): FA bonus and compensation/second-draft fees are signing spends; compensation received returns a share */
const B3_OPS_KEYS={etc:1,dev:1,fan:1,opsP:1}; /* AI one-off running spends (camps, study, fall league, events). Staff pay and severance are fixed costs; the user's are in the budget() projection */ let _b3NoOps=0;
function b3Led(tid,key,amt,inc){
  if(!b3On()||!amt)return false;
  if(!inc&&(key==='faB'||key==='comp'))b3Use(tid,'s',amt);
  else if(!inc&&B3_OPS_KEYS[key]&&!_b3NoOps){
    b3Use(tid,'o',amt);
    return amt>0&&!_b3Busy&&!_b3In&&!!team(tid)?.indie;
  }else if(inc&&key==='compIn'&&amt>0)b3Gain(tid,amt);
  return false;
}
/* a signing spend paid from cash through the operating ledger (NTC waiver, school-player promise): counts on 영입, kept out of 운영비 */
function b3SignPay(tid,cost,me){ if(!cost)return 0; try{ b3Use(tid,'s',cost); }catch(e){} if(me&&G.spend)G.spend.sgnX=(G.spend.sgnX||0)+cost; _b3NoOps++; try{ return ledgerPay(tid,'opsP',cost,{me}); }finally{ _b3NoOps--; } }
/* gates used by the spend sites. Before the record exists (world build) they fall back to the old pools */
function signFunds(tid,except){const x=b3Left(tid,'s',except);return x==null?spendable(tid)-faCashHeld(tid,except):x;}
function payLeft(tid){ const x=b3Left(tid,'p'); return x==null?Infinity:x; }
/* FM-style slider: amt>0 moves 영입 → 연봉 (1억 for 1억), amt<0 back. Bounded by what is left on the giving side */
function b3MoveRange(tid){ const r=b3Of(tid); if(!r)return null; const s=Math.max(0,b3Left(tid,'s')), p=Math.max(0,b3Left(tid,'p')); return {lo:Math.min(r.mv,Math.max(r.mv-p,-r.room)),hi:r.mv+s,mv:r.mv}; } /* 연봉 → 영입 only gives back money-backed room (the owner's payroll line is not cash) */
function b3Set(tid,v){ const R0=b3MoveRange(tid); if(!R0)return '올해 예산이 아직 없습니다.'; const r=b3Of(tid); r.mv=clamp(Math.round(+v||0),R0.lo,R0.hi); return r; }
/* cafe 12-03 다다고 (owner option 1): 영입 → 운영 move (r.mo). Independent clubs: every budget is their own cash, so the move is free both ways.
   Parent-company clubs: up to B3_MO_R of the year's 영입 base with the owner's OK (refused below trust B3_MO_TR); any net move costs owner trust B3_MO_PEN at settlement. AI clubs cover an ops shortfall the same way (b3AiOps). No RNG */
const B3_MO_R=.2, B3_MO_TR=35, B3_MO_PEN=-1;
function b3MoBase(r){ return Math.max(0,r.sign+(r.fab||0)+r.carry+(r.lean||0)-r.cutS+r.gS+r.gain); }
function b3OpsRange(tid){ const r=b3Of(tid); if(!r)return null; const t=team(tid), mo=r.mo||0, s=Math.max(0,b3Left(tid,'s')), o=Math.max(0,b3Left(tid,'o'));
  if(t.indie)return {lo:mo-o,hi:mo+s,mo,free:true};
  if(r.cx){ const mc=ownerMoveCap(r), used=false, no=(t.trust??55)<OWNER_MOVE_TRUST; return {lo:no?mo:Math.max(mo-o,mo-mc),hi:no?mo:Math.min(mo+s,mo+mc),mo,cap:mc,no,why:used?'올해 예산 전용 승인 횟수를 모두 사용했습니다.':''}; } /* cafe 12-13: range stops at the owner's per-move cap and count, so neither the screen nor AI asks for a move the owner rule refuses */
  const cap=Math.round(b3MoBase(r)*B3_MO_R), no=(t.trust??50)<B3_MO_TR; return {lo:Math.min(mo,Math.max(0,mo-o)),hi:no?mo:Math.max(mo,Math.min(mo+s,cap)),mo,cap,no}; }
function b3OpsSet(tid,v){ const R0=b3OpsRange(tid); if(!R0)return '올해 예산이 아직 없습니다.'; if(R0.no&&(+v||0)>R0.mo)return R0.why||'구단주 신뢰가 낮아 영입 예산을 운영비로 돌리는 것을 승인받지 못했습니다.'; const r=b3Of(tid), next=clamp(Math.round(+v||0),R0.lo,R0.hi); if(r.cx){ if(+v===R0.mo)return r; const why=ownerOpsMove(tid,next-R0.mo); if(why)return why; } else r.mo=next; return r; }
function b3AiOps(t,migrate=false){
  const tid=t.id;
  if(b3MeRun(tid))return;
  const left=b3Left(tid,'o');
  if(left==null||left>=0)return;
  const o=left+b3RevenueGap(tid,left);
  if(o>=0)return;
  if(!migrate&&!t.indie&&b3AiSeason(t)){
    // After opening day use the same split as the GM. Use uncommitted
    // acquisition money first, then spare payroll. A fine still costs
    // cash, a refusal still stands, and the signing holds stay intact.
    const S=b3Split(tid), move=S?Math.min(-o,S.oHi-S.o):0;
    if(move>0)b3SplitSet(tid,{p:S.p-Math.max(0,move-S.s),o:S.o+move});
    return;
  }
  const R0=b3OpsRange(tid);
  if(!R0||R0.hi<=R0.mo)return;
  b3OpsSet(tid,R0.mo-o);
}
/* cafe 12-04 (고양): an independent club's three budgets are all its own cash, so a 운영비 shortfall is covered from the 영입 money left (r.mo, the same move the
   예산 조정 panel makes). Every independent club, user and AI, every day and as soon as an operating expense is booked; parent clubs keep the owner's limit. Returns the amount moved. No RNG */
function b3IndieCover(tid,need=0){ const t=team(tid); if(!t||!t.indie)return 0; const r=b3Of(tid); if(!r)return 0; const o=b3Left(tid,'o'); if(o==null)return 0;
  // Use the same whole millions as the adjustment preview. A smaller
  // expense cannot tie up a full 1억, or strand the last part of a budget.
  const short=Math.max(0,Math.ceil((+need||0)-o-b3RevenueGap(tid,o)));
  if(!short)return 0;
  const mv=Math.min(short,Math.max(0,b3Left(tid,'s')));
  if(!mv)return 0;
  if(r.cx)return ownerTransfer(tid,'s','o',mv)?0:mv; r.mo=Math.round((r.mo||0)+mv); return mv; }
/* 운영비 an independent club can still spend: 운영비 left + 영입 money left (fungible). Others: 운영비 left */
function b3OpsFungible(tid){ const o=b3Left(tid,'o'); if(o==null)return null; const t=team(tid); if(!t?.indie)return o; const s=Math.max(0,b3Left(tid,'s')); if(t.b3?.cx&&s&&ownerTransferCheck(tid,'s','o',s))return o; return o+s; } /* cafe 12-13: independent moves need no approval (19f ownerTransferCheck) */
function b3Move(tid,amt){ const r=b3Of(tid); if(!r)return '올해 예산이 아직 없습니다.'; return b3Set(tid,r.mv+(+amt||0)); }
/* owner 12-04 (FM 100분위): the unspent money of the three budgets (each line's 남음, floored at 0) is ONE pool the GM splits 연봉 | 영입 | 운영 (FM wage/transfer adjuster).
   연봉 ↔ 영입 is free (no cash-room / 영입-left limit beyond the pool). No line can go below what it already spent or committed (share >= 0; 연봉 used = committed payroll, winter = agreed next-season payroll).
   운영 keeps the 12-03 owner rule as the only extra limit, on the net move into 운영 (r.mo, whatever line it came from): parent clubs 0..cap (cap = B3_MO_R of the 영입 base, trust < B3_MO_TR = no new move;
   settlement trust B3_MO_PEN), independent clubs free. Shares change r.mv (연봉) and r.mo (운영); 영입 takes the rest, so the pool is conserved exactly. Same rule for every club; AI keeps
   its own decisions (b3AiOps, which stays inside this range). The screen moves the handles in 1% steps of the pool (b3SplitPct). No RNG */
function b3Split(tid){ const r=b3Of(tid); if(!r)return null; const t=team(tid), z=k=>Math.max(0,Math.round(b3Left(tid,k)));
  const signing=b3Left(tid,'s'), sGap=Math.max(0,-signing);
  const p=z('p'), s=Math.max(0,signing), o=z('o'), pool=p+s+o, mo=r.mo||0, cap=Math.round(b3MoBase(r)*B3_MO_R), no=!t.indie&&(t.trust??50)<B3_MO_TR;
  let oLo=t.indie?0:Math.min(o,Math.max(0,o-mo)), oHi=t.indie?pool:Math.max(o,Math.min(pool,o+(no?0:Math.max(0,cap-mo)))); /* parent: net move into 운영 stays in 0..cap; never forced off where it already is */
  let cx=null; if(r.cx&&!t.indie){ const mc=ownerMoveCap(r), left=1, lock=(t.trust??55)<OWNER_MOVE_TRUST; cx={mc,left,lock}; oLo=lock?o:Math.max(oLo,o-mc); oHi=lock?o:Math.max(oLo,Math.min(oHi,o+mc)); } /* cafe 12-13: each confirmed 운영 change is one owner approval (19f ownerOpsMove): the handle stops at the per-move cap and locks when the year's approvals are used, so a refused move is never offered */
  // Payroll reaches operations through signing capacity. Never offer
  // earmarked compensation as transferable money, even if the signing
  // balance is already negative. An unchanged split remains valid.
  oHi=Math.max(o,Math.min(oHi,pool-sGap));
  return {pool,p,s,o,mo,mv:r.mv,oLo,oHi,sGap,cap:t.indie?0:cap,no,free:!!t.indie,cx}; }
function b3SplitPayHi(S,o){
  return Math.max(0,S.pool-o-(o>S.o?S.sGap||0:0));
}
/* clamp a wanted split {p,o} (amounts of the pool; 영입 = the rest) to the rule. Pure: the screen previews with it, b3SplitSet applies it */
function b3SplitFit(S,p,o){ o=clamp(Math.round(+o||0),S.oLo,S.oHi); p=clamp(Math.round(+p||0),0,b3SplitPayHi(S,o)); return {p,s:S.pool-p-o,o}; }
/* 1% steps: a = left handle (연봉 | 영입), b = right handle (영입 | 운영), in % of the pool, 0 <= a <= b <= 100 */
function b3SplitPct(S,a,b){ return b3SplitFit(S,Math.round(S.pool*clamp(Math.round(a),0,100)/100),S.pool-Math.round(S.pool*clamp(Math.round(b),0,100)/100)); }
function b3SplitSet(tid,w){ const S=b3Split(tid); if(!S)return '올해 예산이 아직 없습니다.'; const r=b3Of(tid), x=b3SplitFit(S,w&&w.p!=null?w.p:S.p,w&&w.o!=null?w.o:S.o);
  if(S.no&&x.o>S.o)return `구단주 신뢰가 낮아 영입 예산을 운영비로 돌리는 것을 승인받지 못했습니다.`;
  const old=r.mv;
  r.mv=Math.round(old+x.p-S.p);
  if(r.cx){ const why=ownerOpsMove(tid,x.o-S.o); if(why){ r.mv=old; return why; } }
  else {r.mo=Math.round((r.mo||0)+(x.o-S.o));b3RevenueDraw(tid);}
  return r;
}
/* parent-company event (Nov 12) after the record was made: scale the owner's money the same way */
function b3PcEv(t,m,cm){ const r=t.b3; if(!r||r.fy!==sponSeason()||!(m>0))return false; r.sign=Math.round(r.sign*m); if(r.fab)r.fab=Math.round(r.fab*m); r.room=Math.round(r.room*m); r.D=Math.round(r.D*m); if(cm>0&&r.line)r.line=Math.round(r.line*cm); r.pcm=m; return true; }
/* settlement: snapshot every club before the books move, then carry/cut into next year */
function b3Snap(){ const o={}; if(!b3On())return o; for(const t of G.teams){ const r=t.b3; if(!r||r.fy!==G.year)continue; try{ o[t.id]={s:b3Row(t.id,'s'),p:b3Row(t.id,'p'),o:b3Row(t.id,'o'),rev:b3Revenue(t.id,r),mo:t.indie?0:Math.max(0,r.mo||0)}; if(b3MeRun(t.id))try{ o[t.id].oL=b3OpsLines(); o[t.id].oL0=r.oL||null; o[t.id].oP={base:Math.round(b3OpsBase(t.id,r)),D:r.D,gO:r.gO||0,mo:r.mo||0,cutO:r.cutO||0}; const cvU=r.cv>0?b3CoachVacLeft(r,budget()):0; if(cvU>0)o[t.id].cvU=cvU; }catch(e){} }catch(e){} } return o; }
function b3Settle(t,y,snap){ const x=snap&&snap[t.id]; if(!x||!x.s||!x.p||!x.o)return null; const over=v=>v<-100?-v:0;
  const cvX=Math.min(Math.max(0,x.o.left),Math.max(0,x.cvU||0)); /* 12-16: unused coach-vacancy reserve is not carried */ const n={fy:y+1,carry:Math.round(Math.max(0,x.o.left-cvX)*B3_CARRY),cutS:over(x.s.left),cutP:over(x.p.left),cutO:over(x.o.left)}; if(cvX>0)n.cvX=Math.round(cvX);
  { const r0=t.b3&&t.b3.fy===y?t.b3:null, LN=b3LeanOf(t,x,r0); if(LN.v>0){ n.lean=LN.v; n.leanU=LN.u; n.leanSh=LN.sh; } }
  if(t.indie){ /* cafe 12-04: independent money is one pool. An overspend that the other budgets' money left or the cash after settlement paid for is not cut again
       next year (next year's budgets already come from that cash: cutting would count it twice and spiral). Only an uncovered overspend is cut, from 영입 (never 운영비) */
    // An anticipated receipt that never arrived is already reflected in
    // cash. Do not deduct that amount a second time from winter signings.
    if(x.opsClose)n.cutO=Math.max(0,n.cutO-x.opsClose.short);
    const pos=['s','p','o'].reduce((a,k)=>a+Math.max(0,x[k].left),0), neg=n.cutS+n.cutP+n.cutO, unc=Math.round(Math.max(0,neg-pos-Math.max(0,t.cash||0)));
    n.cutS=unc>100?unc:0; n.cutP=0; n.cutO=0; if(neg>0&&!n.cutS)n.cov=Math.round(neg); } else if(n.cutO>0){ /* owner 12-05 (KBO-like): a parent company covers its club's running-cost overspend at settlement (the support it pays every year), so 운영비 is not cut next year and no deficit spiral. Only an overspend beyond the year's discretionary money costs owner trust */ const D0=t.b3&&t.b3.fy===y?t.b3.D||0:0; n.covO=n.cutO; n.cutO=0; if(n.covO>Math.max(1500,D0))n.penO=1; } n.pen=B3_PEN*([n.cutS,n.cutP,n.cutO].filter(v=>v>0).length+(n.penO?1:0)); if(x.mo>0){ n.mo=x.mo; n.pen+=B3_MO_PEN; } /* 영입 → 운영 move with the owner's OK */
  t.b3last={y,s:x.s,p:x.p,o:x.o,...n,...(x.oL?{oL:x.oL,oL0:x.oL0,oP:x.oP}:{})}; const cur=t.b3&&t.b3.fy===y+1?t.b3:null;
  if(cur){ for(const k of ['carry','cutS','cutP','cutO'])cur[k]=(cur[k]||0)+n[k]; if(n.lean){ cur.lean0=(cur.lean0||0)+n.lean; cur.leanU=(cur.leanU||0)+n.leanU; cur.lean=Math.min(cur.lean0,b3LeanCap(cur)); } } else t.b3n=n;
  if(n.pen&&!(t.id===G.user&&!G.unemp))t.trust=clamp((t.trust??50)+n.pen,0,100); /* user: added to the settlement trust lines */
  return n; }
function b3TrustLine(tid,y){ const L=team(tid).b3last; if(!L||L.y!==y||!L.pen)return null; const nm=[L.cutS?'영입':'',L.cutP?'연봉':'',L.cutO||L.penO?'운영':''].filter(Boolean).join('·'); if(!nm&&L.mo)return ['영입 예산 운영비 전용',L.pen]; if(L.mo)return [`예산 초과(${nm}) · 영입 예산 운영비 전용`,L.pen]; return [`예산 초과(${nm})`,L.pen]; }
/* header and finance texts */
function b3Txt(tid=G.user){ const s=b3Left(tid,'s'), p=b3Left(tid,'p'), o=b3Left(tid,'o'); if(s==null)return `가용 자금 ${money(Math.max(0,spendable(tid)))}`; const m=v=>v<0?'-'+money(-v):money(v); return `영입 예산 ${m(s)} 남음 · 연봉 예산 ${m(p)} 남음 · 운영비 ${m(o)} 남음`; }
/* Existing cash projects check both spendable() and ownerCapitalOK().
   Do not count an unapproved transfer or a future loan as available now. */
function finBuildRoom(tid=G.user){
  const funds=Math.max(0,Math.floor(spendable(tid)));
  const left=WORLD_BUILD?null:ownerCapitalLeft(tid);
  const approved=left==null?null:Math.max(0,Math.floor(left));
  return {funds,approved,available:Math.min(funds,approved??funds)};
}
function capexTxt(tid=G.user){ const t=team(tid); return `시설 공사 가용 자금 ${money(finBuildRoom(tid).available)}${t.indie&&newStadDue(tid)?'(신구장 분담금 제외)':''} · 보유 현금 ${(t.cash||0)<0?'-'+money(-(t.cash||0)):money(t.cash||0)}`; } /* cash-display 12-12: negative cash shown as is (was clamped to 0원) */
