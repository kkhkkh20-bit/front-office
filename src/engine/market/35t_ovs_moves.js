/* Shared transaction checks. Dollar amounts below use the existing compact
   contract unit ($10,000). A budget is an owner's limit on new spending.
   Existing guarantees are honored even when they exceed it. */
const OVGM_BASE={MLB:15000,AAA:650,NPB:6100,CPBL:650};
const OVGM_DEADLINE={MLB:[7,31],AAA:[7,31],NPB:[7,31],CPBL:[8,31]};
const ovgmCompact=()=>[...(G.wps?.L||[]),...ovrAll()].filter(e=>!e.ret&&!e.out&&ovgmLeague(e.lg));
const ovgmEmployer=e=>e.lg==='AAA'&&!e.ct?.mi?'MLB':e.lg;
function ovgmPayroll(lg,c,players=ovgmCompact()){
  let amt=0;
  for(const e of players)if(e.c===c&&ovgmEmployer(e)===lg&&!r40Free(e))amt+=e.ct?.amt||0;
  for(const a of G.abroad||[])if(!a.back&&a.end==null&&ovlKey(a.lg)===lg&&a.ci===c)amt+=a.amt||0;
  return amt;
}
function ovgmTax(pay,streak=0){
  const over=Math.max(0,pay-24400);
  return Math.round(over*[.2,.3,.5][Math.min(streak,2)]
    +clamp(over-2000,0,2000)*.12+clamp(over-4000,0,2000)*(streak?.45:.425)+Math.max(0,over-6000)*.6);
}
function ovgmFinance(lg,c,players=ovgmCompact()){
  const o=ovgmOffice(lg,c),pay=ovgmPayroll(lg,c,players);
  const taxAt=value=>lg!=='MLB'?0:o.taxYear===G.year?o.taxPaid:ovgmTax(value,o.streak);
  const tax=taxAt(pay),budget=o.budget??Math.max(OVGM_BASE[lg],Math.round((pay+tax)*1.08));
  let {held}=ovgmHeld(lg,c);
  // Current payroll excludes raises that begin next year. Reserve only
  // the additional guarantee until winter rolls it into actual payroll.
  if(lg==='MLB'&&ovusLive())for(const e of players)
    if(e.c===c&&e.ct?.next&&ovusBig(e))held+=e.ct.next-e.ct.amt;
  const reserved=held+taxAt(pay+held)-tax;
  const fits=extra=>extra<=0||pay+held+extra+taxAt(pay+held+extra)<=budget;
  return {pay,tax,budget,reserved,left:budget-pay-tax-reserved,fits};
}
function ovgmBudgetYear(lg,c,o,players){
  if(o.budgetYear===G.year)return;
  const {pay,tax}=ovgmFinance(lg,c,players);
  o.budget=Math.max(OVGM_BASE[lg],Math.round((pay+tax)*(o.goal==='post'?1.12:1.08)));
  o.budgetYear=G.year;
}
function ovgmNotice(j,date){
  const {lg,c}=j,gm=G.ovl?.[lg]?.cur?.gm;
  if(gm?.rules!==1||gm.ps?.ch!=null)return;
  if(date.d===1&&date.m>=5&&date.m<=10){
    const r=ovlTeamRec(lg,c,G.year),o=ovgmSlot(lg,c),fin=ovgmFinance(lg,c);
    if(r)ovgmNote(lg,c,date.m+'월 단장 보고',
      r.dn+' '+r.rk+'위 · '+r.w+'승 '+r.l+'패'+(r.t?' '+r.t+'무':'')+' · 구단주 목표 '+OVGM_GOAL[o.goal]+
      (lg==='AAA'?' · 승격 '+o.promoted+'명':'')+' · 남은 연봉 예산 '+fin.left+'만 달러');
  }
  if(G.day===ovgmDeadline(lg)-3)
    ovgmNote(lg,c,'트레이드 마감 3일 전','이번 시즌 트레이드는 '+dmd(G.day+3)+'까지 가능합니다. 단장실에서 양 구단이 합의할 수 있는 거래를 확인하세요.');
}
function ovgmDaily(){
  const state=G.ovgm;
  if(!state||state.last===G.day)return;
  state.last=G.day;
  if(state.job&&(!ovgmJob()||G.hsDir))ovgmLeave('이직');
  if(state.year!==G.year){
    const players=ovgmCompact();
    for(const lg of OVGM_LEAGUES)for(const [c,o] of state.clubs[lg].entries()){
      ovgmBudgetYear(lg,c,o,players);
      ovgmCoachYear(lg,c,o);
      ovdYear(lg,c,o); /* 35zn: department contracts */
    }
    state.year=G.year;
    if(ovgmRosterMode('MLB')){r40Init();r40Trim();}
  }
  ovgmDraftTick();
  ovgmRookieSpring();
  ovgmWaiversDue();
  ovgmWinterTick();
  r5Draft(); /* 35zr: US Rule 5 draft in December */
  ovxTick(); /* 35v: Japan -> US postings and overseas FAs */
  ovxCompTick(); /* 35v: qualifying-offer compensation picks after the US draft */
  ovnTick(); /* 35zt: contract options and bonuses on October 1 */
  ovgmTradePending();
  ovcTick();
  ovusRosterDay(); /* 35zl: US active roster and injured list */
  if(state.job)ovgmNotice(state.job,dobj(G.day));
}
// A retained scouting snapshot is a reference to this same player. Only an
// active release window or an actual domestic signing prevents a new move.
function ovgmDomesticHold(e){
  const p=G.players?.[e.i];
  return !!p&&(!p.ovRecruit||p.team!=null||!!p.ovRecruit.joined||ovrOpportunityActive(e));
}
function ovgmMovable(e){
  return !!e&&!!e.r&&!e.ret&&!e.out&&!e.dfa&&!e.fa&&e.faK==null&&e.ct?.y>0&&!ovrOpportunityActive(e)
    &&!ovgmDomesticHold(e)&&e.ogLock!==G.year&&e.us?.free!==G.year&&!ovgmListed(e);
}
const ovgmAllowed=(lg,c,ai)=>ovgmLive()&&ovgmValid(lg,c)&&!!ovgmSlot(lg,c)&&(ai?!ovgmSlot(lg,c).user:ovgmOwn(lg,c));
function ovgmWindow(lg){
  const L=G.ovl?.[lg],deadline=OVGM_DEADLINE[lg];
  if(!deadline||!L)return false;
  return !L.cur||L.cur.gm?.ps?.ch!=null||G.day<=ovgmDeadline(lg);
}
// Automatic winter depth trimming must honor the term the GM just guaranteed.
// Explicit releases, completed transfers and the normal end of the deal still apply.
const ovgmKeepDeal=e=>(e.ogEnd>G.year||e.us?.free===G.year)&&e.ct?.y>0&&!e.fa&&!e.rel;
function ovgmExtendOffer(lg,c,e,financial=ovgmFinance(lg,c)){
  if(!ovgmMovable(e)||e.lg!==lg||e.c!==c||e.ct.y!==1||e.a>=38)return null;
  if(lg==='AAA'&&(!e.ct.mi||r40On40(e)))return null;
  const extra=lg==='AAA'||e.a>=33?1:2;
  const amt=Math.max(e.ct.amt+1,Math.round(e.ct.amt*(e.a<=26?1.25:1.12)));
  const deferred=lg==='MLB'&&ovusLive()&&G.ovr.y<G.year;
  return {extra,amt,delta:amt-e.ct.amt,deferred,ok:financial.fits(amt-e.ct.amt)};
}
function ovgmExtend(lg,c,id,ai=false){
  if(!ovgmAllowed(lg,c,ai))return '맡은 구단의 계약만 결정할 수 있습니다.';
  const e=wpsGet(id),offer=ovgmExtendOffer(lg,c,e);
  if(!offer)return '계약이 끝나는 선수의 신분과 이적 진행 상황을 다시 확인해 주세요.';
  if(!offer.ok)return '구단주가 정한 연봉 예산이 부족합니다.';
  e.ct={...e.ct,y:e.ct.y+offer.extra,[offer.deferred?'next':'amt']:offer.amt};e.ogLock=G.year;
  if(e.us)delete e.us.choice;
  e.ogEnd=G.year+e.ct.y-(G.ovr.y>=G.year?0:1);
  ovgmLog(ovgmSlot(lg,c),e.n+' 계약 '+offer.extra+'년 연장 · 연 '+offer.amt+'만 달러');
  return '';
}
/* Players under an active offer, waiver, injury or a previous agreement are
   unavailable. Moves use the original stint writer so earlier games stay put. */
function ovgmReady(e){
  if(!ovgmMovable(e))return false;
  const [a,b]=ovgmBounds(e.lg),start=a+Math.round((e.ij?.f||0)*(b-a));
  return !(e.ij?.y===G.year&&G.day>=start&&G.day<start+e.ij.d);
}
function ovgmClubValue(e,o){
  return ovgmValue({e,p:!!e.P,r:e.r,k:0},o.policy);
}
function ovgmCallOptions(lg,c,players=ovgmCompact()){
  if(!['MLB','AAA'].includes(lg)||!ovgmSeason('MLB')||G.day>ovgmBounds('MLB')[1])return [];
  const parent=ovgmSlot('MLB',c),farm=ovgmSlot('AAA',c);
  if(!parent||!farm)return [];
  const pool=players.filter(e=>e.c===c&&ovgmReady(e)&&(!e.ogMoved||G.day-e.ogMoved>=(e.P?15:10)));
  const major=pool.filter(e=>e.lg==='MLB'),minors=pool.filter(e=>e.lg==='AAA');
  const on=r40Count(c,players),fin=ovgmFinance('MLB',c,players),list=[];
  for(const up of minors)for(const down of major){
    if(ovrRole(down)!==ovrRole(up)||ovnNoMinors(down))continue; /* 35zt: minor-league refusal clause */
    const dfa=(down.opy||[]).length>=R40.opt&&!down.opy.includes(r40OptY())||
      down.ogOptions?.y===G.year&&down.ogOptions.n>=5;
    if(on>=R40.max&&!r40On40(up)&&!dfa)continue;
    if(up.ct.mi&&!fin.fits(Math.max(ovusMin(),up.ct.amt)))continue;
    const gain=ovgmClubValue(up,parent)-ovgmClubValue(down,parent);
    if(lg==='AAA'&&(gain< -2||dfa))continue;
    list.push({up,down,dfa,gain});
  }
  return list.sort((a,b)=>b.gain-a.gain||a.up.i-b.up.i||a.down.i-b.down.i);
}
function ovgmCall(lg,c,upId,downId,ai=false){
  if(!ovgmAllowed(lg,c,ai))return '담당 구단만 승격·강등을 정할 수 있습니다.';
  if(lg==='AAA'&&ovgmSlot('MLB',c)?.user)return '상위 구단 단장의 결정이 필요합니다.';
  const pair=ovgmCallOptions(lg,c).find(x=>x.up.i===upId&&x.down.i===downId);
  if(!pair)return '산하 구단, 계약, 옵션과 40인 명단을 다시 확인해 주세요.';
  const {up,down,dfa}=pair;
  if(!ovrSwap(down,up,'산하 구단 승격·강등'))return '이미 소속이 바뀐 선수입니다.';
  up.ogMoved=down.ogMoved=G.day;
  r40Sync([up,down]);
  if(dfa&&!down.dfa)r40Dfa(down,'이번 시즌 옵션 강등 5회 사용');
  if(!dfa)down.ogOptions={y:G.year,n:1+(down.ogOptions?.y===G.year?down.ogOptions.n:0)};
  ovgmInvalidate();
  const farm=ovgmSlot('AAA',c);farm.promoted++;
  const text=up.n+' 승격 · '+down.n+(dfa?' 양도 지명(DFA)':' 옵션 강등');
  for(const key of ['MLB','AAA'])ovgmLog(ovgmSlot(key,c),text);
  if(ai&&ovgmOwn('AAA',c))ovgmNote('AAA',c,'상위 구단 인사',text);
  return '';
}
function ovgmTradeOptions(lg,c,players=ovgmCompact()){
  const o=ovgmSlot(lg,c);
  if(!o||!ovgmWindow(lg))return [];
  const free=players.filter(e=>ovgmTradeReady(e,lg));
  // Equal roles preserve every depth minimum. In the two import-limited
  // leagues an exchange can still reduce the number of eligible players.
  const quotas=lg==='NPB'||lg==='CPBL',groups=new Map();
  const squad=k=>{
    if(!groups.has(k))groups.set(k,players.filter(p=>p.lg===lg&&p.c===k));
    return groups.get(k);
  };
  const mine=free.filter(e=>e.c===c),list=[],fin=ovgmFinance(lg,c,players),otherFin=new Map();
  for(const b of free){
    if(b.c===c)continue;
    const other=ovgmSlot(lg,b.c);
    if(!other||other.user||ovgmTradeWait(o,b.c)||ovgmTradeWait(other,c))continue;
    for(const a of mine){
      if(ovrRole(a)!==ovrRole(b)||!ovrCanMove(a,lg,b.c)||!ovrCanMove(b,lg,c)||ovlegTradeWhy(a,b.c)||ovlegTradeWhy(b,c))continue;
      const gain=ovgmClubValue(b,o)-ovgmClubValue(a,o),back=ovgmClubValue(a,other)-ovgmClubValue(b,other);
      if(gain< -1.5||back< -1.5)continue;
      const delta=b.ct.amt-a.ct.amt;
      if(!fin.fits(delta))continue;
      if(!otherFin.has(b.c))otherFin.set(b.c,ovgmFinance(lg,b.c,players));
      if(!otherFin.get(b.c).fits(-delta))continue;
      if(quotas&&a.na!==b.na&&(ovgmTradeRoom(lg,c,[a],[b],squad(c))||ovgmTradeRoom(lg,b.c,[b],[a],squad(b.c))))continue;
      list.push({a,b,delta,gain,back});
    }
  }
  return list.sort((x,z)=>z.gain-x.gain||z.back-x.back||x.a.i-z.a.i||x.b.i-z.b.i);
}
function ovgmTrade(lg,c,outId,inId,ai=false){
  const a=wpsGet(outId),b=wpsGet(inId);
  if(!a||!b||ovrRole(a)!==ovrRole(b))return '같은 보직의 추천 교환안을 확인해 주세요.';
  return ovgmTradePackage(lg,c,b.c,[outId],[inId],ai);
}

/* US-style deadline sale (35zj, 12-18): seller c offers one of its three best 28+ veterans to a top-third AI club for a younger
   player of the same role; the normal quote decides (window, consent, roster room, budget and both clubs' value). 1 when done. */
function ovgmDeadlineSale(lg,c,rows,players){
  const n=Math.ceil(rows.length/3),pct=r=>r.w/Math.max(1,r.w+r.l);
  const buyers=rows.filter(r=>r.i!==c&&!ovgmSlot(lg,r.i)?.user).sort((a,b)=>pct(b)-pct(a)||a.i-b.i).slice(0,n).map(r=>r.i)
    .sort((x,y)=>rngHash('ovgm-sell',c,x,G.day)-rngHash('ovgm-sell',c,y,G.day)||x-y);
  const vets=players.filter(e=>e.lg===lg&&e.c===c&&e.a>=28&&ovgmTradeReady(e,lg)).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i).slice(0,3);
  for(const v of vets)for(const k of buyers){
    if(ovlegTradeWhy(v,k))continue;
    const o=ovgmSlot(lg,c),backs=players.filter(e=>e.lg===lg&&e.c===k&&e.a<v.a&&ovrRole(e)===ovrRole(v)&&ovgmTradeReady(e,lg))
      .sort((a,b)=>ovgmClubValue(b,o)-ovgmClubValue(a,o)||a.i-b.i).slice(0,4);
    for(const b of backs)if(!ovgmTradeQuote(lg,c,k,[v.i],[b.i],players).why&&!ovgmTradePackage(lg,c,k,[v.i],[b.i],true))return 1;
  }
  return 0;
}
function ovgmWeek(){
  const state=G.ovgm,week=Math.floor(G.day/7);
  if(!ovgmLive()||!state||state.week===week)return 0;
  state.week=week;
  const players=ovgmCompact(),date=dobj(G.day),month=date.y*12+date.m;
  let actions=0;
  for(const lg of OVGM_LEAGUES){
    if(!ovgmSeason(lg))continue;
    const table=ovlTable(lg,G.year);
    const clubs=table.div.flatMap(d=>d.L).sort((a,b)=>a.i-b.i);
    const overseas=lg==='NPB'?ovjpCandidates():null;
    for(const row of clubs){
      const c=row.i,o=ovgmSlot(lg,c);
      if(o.user){
        if(date.m>=5&&date.d<=14&&table.gp>=12&&table.gp<OVL_G[lg])ovgmTradeInvite(lg,c,o,players);
        continue;
      }
      if(overseas&&ovjpRecruitAI(c,o,players,overseas))actions++;
      const roll=k=>rngHash('ovgm-week',k,o.id,week)/4294967296;
      const pct=row.w/Math.max(1,row.w+row.l);
      if(o.month!==month){
        o.month=month;
        const policy=table.gp<30?o.style:pct>=.53?'win':pct<.46?'youth':o.style;
        ovgmPolicy(lg,c,policy,true);
        ovgmCoachAI(lg,c,o,row,date);
        ovdAI(lg,c,o,date); /* 35zn: departments, same rule as the user's desk */
        if(date.m>=4&&date.m<=9){
          const fin=ovgmFinance(lg,c,players);
          const extend=players.filter(e=>e.lg===lg&&e.c===c&&ovgmExtendOffer(lg,c,e,fin)?.ok)
            .sort((a,b)=>ovlegKeep(b)-ovlegKeep(a)||ovgmClubValue(b,o)-ovgmClubValue(a,o)||a.i-b.i)[0]; /* 35zj: a Japan-style club symbol is extended first */
          if(extend&&(ovlegKeep(extend)||ovgmClubValue(extend,o)>=wpsSt(lg)-2)&&!ovgmExtend(lg,c,extend.i,true))actions++;
        }
      }
      if(table.gp<12||table.gp>=OVL_G[lg])continue;
      /* 35zl (12-19): with the US active roster rule a club reviews its call-ups every week, up to two swaps */
      const usRoster=lg==='MLB'&&ovusRosterOn();
      if(lg==='MLB'&&(usRoster||roll('call')<.5))for(let k=0;k<(usRoster?2:1);k++){
        const farm=ovgmSlot('AAA',c),best=ovgmCallOptions(lg,c,players)[0];
        if(!(best&&best.gain>=(farm.policy==='youth'?-.5:1)&&!ovgmCall(lg,c,best.up.i,best.down.i,true)))break;
        actions++;
      }
      if(date.m>=5&&ovgmWindow(lg)&&roll('trade')<(date.m===7?.12:.04)){
        const pair=ovgmTradeOptions(lg,c,players)[0];
        if(pair&&pair.gain>=.5&&!ovgmTrade(lg,c,pair.a.i,pair.b.i,true))actions++;
      }
      /* 35zj US style (12-18): a losing club sells a veteran to a contender before the deadline; consent rules still apply */
      if(lg==='MLB'&&date.m>=6&&ovgmWindow(lg)&&pct<.46&&roll('sell')<OVLEG.usSell&&ovgmDeadlineSale(lg,c,clubs,players))actions++;
    }
  }
  return actions;
}
