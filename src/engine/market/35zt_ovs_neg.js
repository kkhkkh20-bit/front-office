/* ===== Overseas contract talks (owner 12-19, "해외 연봉 협상") =====
   A club talks with its own player whose deal has one season left (the players ovgmExtendOffer quotes): years added,
   annual salary, an option and clauses. One shared answer rule (ovnAsk) for every club:
   - Base: the standard quote (ovgmExtendOffer amt) is what he takes for his wanted length W.
     W = quote years + 2 (age <= 28), + 1 (<= 31), else the quote; at most ovnYmax (AAA 2, age 35+ 2, else 5).
   - Shorter than W: +OVN.short a year short. Longer: age 31+ -OVN.vet a year (security, floor OVN.floor), else +OVN.long a
     year (he gives up free agency).
   - Club option (one more season at the same salary, the club decides; buyout OVN.buy of a season): +OVN.cOpt.
     Player option (he may leave before the last season, 2+ years): -OVN.pOpt.
   - Performance bonus (OVN.bonus of the salary when he is on the club's top roster on October 1): -OVN.bonusD.
     Minor-league refusal (US only: the club cannot option him down): -OVN.noMin.
   - A per-player, per-year mood (rngHash, +-3%).
   - Answer: offer >= ask agrees; >= OVN.near of the ask brings a counter at the ask; else no. OVN.tries refusals close the
     talks until next year.
   An agreed deal applies like ovgmExtend (US off-season: from next season). AI clubs keep the standard quote (ovgmExtend),
   which this rule always accepts, so the AI world is unchanged.
   Options are decided from October 1 before the season closes (ovnTick from ovgmDaily): the user's club by its plan
   (ovnPlanSet), otherwise a club keeps a regular-level player under 37; a player leaves when he is 33 or younger and clearly
   above the league standard (US: market value 10% over the salary). A declined/used option ends the deal at this season
   (ct.y 2 -> 1), so the normal season-end expiry and markets take over. Hash only, never the main R(); off in world build. */
const OVN={short:.05,long:.06,vet:.03,floor:.91,cOpt:.06,pOpt:.05,bonus:.1,bonusD:.04,noMin:.03,near:.94,tries:3,buy:.1,mood:.03};
const OVN_OPT={'':'없음',club:'구단 옵션 +1년',player:'선수 옵트아웃'};
function ovnState(){ return G.ovn??={talk:{},plan:{}}; }
function ovnYmax(lg,e){ return lg==='AAA'||e.a>=35?2:5; }
function ovnWant(lg,e,q){ return Math.min(ovnYmax(lg,e),q.extra+(e.a<=28?2:e.a<=31?1:0)); }
function ovnClean(lg,e,t){
  const y=clamp(Math.round(+t?.y||1),1,ovnYmax(lg,e)),opt=t?.opt==='club'||t?.opt==='player'&&y>=2?t.opt:'';
  return {y,amt:Math.max(1,Math.round(+t?.amt||0)),opt,bonus:t?.bonus?1:0,nomin:lg==='MLB'&&t?.nomin?1:0};
}
/* What the player asks per season for terms t (amt ignored). */
function ovnAsk(lg,c,e,t){
  const q=ovgmExtendOffer(lg,c,e,{fits:()=>true});
  if(!q)return null;
  const W=ovnWant(lg,e,q),T=ovnClean(lg,e,t);
  let f=1+(rngHash('ovn-mood',e.i,G.year)/4294967296-.5)*2*OVN.mood;
  if(T.y<W)f*=1+OVN.short*(W-T.y);
  else if(T.y>W)f*=e.a>=31?Math.max(OVN.floor,1-OVN.vet*(T.y-W)):1+OVN.long*(T.y-W);
  if(T.opt==='club')f*=1+OVN.cOpt;
  if(T.opt==='player')f*=1-OVN.pOpt;
  if(T.bonus)f*=1-OVN.bonusD;
  if(T.nomin)f*=1-OVN.noMin;
  return {amt:Math.max(e.ct.amt+1,Math.round(q.amt*f)),W,q,T};
}
function ovnTalkOf(id){ const s=ovnState().talk[id]; return s?.y===G.year?s:null; }
function ovnTerms(t,lg){
  return t.y+'년'+(t.opt==='club'?'+1년(구단 옵션)':'')+' · 연 '+t.amt.toLocaleString('ko-KR')+'만 달러'+
    (t.opt==='player'?' · 선수 옵트아웃':'')+(t.bonus?' · 성적 보너스':'')+(t.nomin?' · 마이너 거부권':'')+(lg&&ovlegNtcFor(lg,t.amt)?' · 트레이드 거부권':''); /* 35zj: a top-salary US deal carries a no-trade clause */
}
/* The club proposes; same rule for every club. Returns {st,msg,ask}. st: ok | counter | no | closed | err */
function ovnTalk(lg,c,id,t,ai=false){
  if(!ovgmAllowed(lg,c,ai))return {st:'err',msg:'맡은 구단의 계약만 협상할 수 있습니다.'};
  const e=wpsGet(id),A=e&&ovnAsk(lg,c,e,t);
  if(!A)return {st:'err',msg:'계약이 1년 남은 선수만 협상할 수 있습니다.'};
  const T={...A.T,amt:ovnClean(lg,e,t).amt},s=ovnState(),talk=ovnTalkOf(id);
  if(talk?.n>=OVN.tries)return {st:'closed',msg:'선수가 올해 협상을 끝냈습니다. 내년에 다시 협상할 수 있습니다.'};
  const total=T.y+(T.opt==='club'?1:0),reserve=T.bonus?Math.round(T.amt*OVN.bonus):0;
  if(!ovgmFinance(lg,c).fits(T.amt+reserve-e.ct.amt))return {st:'err',msg:'구단주가 정한 연봉 예산이 부족합니다.'};
  if(T.amt<A.amt){
    const row=s.talk[id]={y:G.year,n:(talk?.n||0)+1};
    if(T.amt>=Math.floor(A.amt*OVN.near)){row.ctr={...T,amt:A.amt};return {st:'counter',ask:A.amt,msg:'연 '+A.amt.toLocaleString('ko-KR')+'만 달러면 계약하겠다고 역제안했습니다.'};}
    return {st:row.n>=OVN.tries?'closed':'no',ask:A.amt,msg:row.n>=OVN.tries?'제안이 요구와 너무 멀어 선수가 올해 협상을 끝냈습니다.':'선수가 거절했습니다. 요구에 크게 못 미칩니다.'};
  }
  const deferred=lg==='MLB'&&ovusLive()&&G.ovr.y<G.year;
  e.ct={...e.ct,y:e.ct.y+total,[deferred?'next':'amt']:T.amt};
  delete e.ct.opt;delete e.ct.cl;
  e.ogLock=G.year;
  if(e.us)delete e.us.choice;
  e.ogEnd=G.year+e.ct.y-(G.ovr.y>=G.year?0:1);
  if(T.opt)e.ct.opt={k:T.opt,y:e.ogEnd}; /* decided in October of the season before it */
  if(T.bonus||T.nomin)e.ct.cl={...(T.bonus?{bonus:1}:{}),...(T.nomin?{nomin:1}:{})};
  delete s.talk[id];
  ovgmLog(ovgmSlot(lg,c),e.n+' 계약 합의 · '+ovnTerms(T,lg));
  return {st:'ok',msg:e.n+' · '+ovnTerms(T,lg)+(deferred?' · 다음 시즌부터 적용':'')};
}
function ovnCounterOk(lg,c,id){
  const ctr=ovnTalkOf(id)?.ctr;
  if(!ctr)return {st:'err',msg:'남은 역제안이 없습니다.'};
  delete ovnState().talk[id];
  return ovnTalk(lg,c,id,ctr);
}
/* The user's club decides its club options in advance: keep | drop | auto. */
function ovnPlanSet(lg,c,id,mode){
  const e=wpsGet(id);
  if(!ovgmAllowed(lg,c,false)||!e||e.c!==c||e.ct?.opt?.k!=='club')return '구단 옵션이 있는 우리 선수만 정할 수 있습니다.';
  if(!['keep','drop','auto'].includes(mode))return '옵션 결정을 다시 골라 주세요.';
  const P=ovnState().plan;
  if(mode==='auto')delete P[id];else P[id]={y:e.ct.opt.y,mode};
  return '';
}
function ovnClubKeeps(e){
  const plan=ovnState().plan[e.i],o=ovgmSlot(e.lg,e.c);
  if(o?.user&&plan?.y===e.ct.opt.y)return plan.mode==='keep';
  return e.a<37&&wpsOvr(e)>=wpsSt(e.lg)-2;
}
function ovnPlayerLeaves(e){
  if(e.a>33)return false;
  if(e.lg==='MLB'&&ovusLive())return ovusVal(e)>e.ct.amt*1.1;
  return wpsOvr(e)>=wpsSt(e.lg)+4;
}
function ovnDue(e){ return e.ct?.opt&&e.ct.opt.y===G.year+1&&e.ct.opt.done!==G.year; }
/* Daily (ovgmDaily): options and bonuses on October 1, before the overseas season closes. */
function ovnTick(){
  if(!G.ovn||!ovgmLive()||!G.ovr||G.ovr.y>=G.year||G.day<dnum(G.year,10,1))return 0;
  let n=0;
  for(const e of ovgmCompact()){
    const o=e.ct&&ovgmSlot(e.lg,e.c);
    if(!o||e.ret||e.out)continue;
    if(e.ct.cl?.bonus&&e.ct.cl.paid!==G.year){
      e.ct.cl.paid=G.year;
      if(e.lg!=='AAA'&&(e.lg!=='MLB'||!ovusLive()||r40Active(e.c).has(String(e.i)))){
        const pay=Math.round(e.ct.amt*OVN.bonus);
        if(Number.isFinite(o.budget))o.budget-=pay;
        ovgmLog(o,e.n+' 성적 보너스 '+pay.toLocaleString('ko-KR')+'만 달러 지급');n++;
      }
    }
    if(!ovnDue(e))continue;
    const k=e.ct.opt.k;e.ct.opt.done=G.year;
    if(k==='club'?ovnClubKeeps(e):!ovnPlayerLeaves(e)){
      ovgmLog(o,e.n+' '+(k==='club'?'구단 옵션 실행':'선수 옵션 잔류'));delete e.ct.opt;continue;
    }
    if(k==='club'){
      const buy=Math.round(e.ct.amt*OVN.buy);
      if(Number.isFinite(o.budget))o.budget-=buy;
      ovgmLog(o,e.n+' 구단 옵션 포기 · 바이아웃 '+buy.toLocaleString('ko-KR')+'만 달러');
    }else ovgmLog(o,e.n+' 옵트아웃 · 시즌 뒤 FA');
    e.ct.y=Math.max(1,e.ct.y-1);e.ogEnd=G.year;delete e.ct.opt;delete ovnState().plan[e.i];n++;
  }
  return n;
}
const ovnNoMinors=e=>!!e?.ct?.cl?.nomin;
