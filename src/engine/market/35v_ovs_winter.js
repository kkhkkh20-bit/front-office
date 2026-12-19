/* Winter offers compete with the existing automatic renewal. Keep the default
   contract in payroll until the deadline. Only actual expiring contracts
   that survived retirement, transfers and roster trimming enter the pool.
   One player object and one winning contract, including after a reload. */
const OVGM_BID_RATES=[105,115,130];
const ovgmListed=e=>!!G?.ovgm?.market?.pool?.[e.i];
const ovgmInMarket=(e,r)=>!!e&&!!r&&e.c===r.c&&e.lg===(r.origin||r.lg)&&e.ct?.y===r.y&&e.ct.amt===r.amt
  &&!e.dfa&&!e.fa&&!e.out&&!e.ret&&e.faK==null&&!ovgmDomesticHold(e)&&!ovrOpportunityActive(e)
  &&(r.us?e.us?.free===G.year:e.lg!=='AAA'||e.ct.mi&&!r40On40(e));
function ovgmWinterOpen(expired){
  ovxWinter(expired); /* cross-league list first: a listed Japanese player stays out of the Japan pool */
  const state=G.ovgm,deadline=Math.min(dnum(G.year,12,30),G.day+14);
  if(!state||!ovgmLive()||state.marketY===G.year||deadline<G.day+3)return;
  const pool={},final=G.ovl?.MLB?.h?.find(h=>h.y===G.year)?.post?.at(-1)?.at(-1)?.[0]??G.day;
  const jpEnd=G.ovl?.NPB?.h?.find(h=>h.y===G.year)?.post?.at(-1)?.at(-1)?.[0];
  const jpOpen=ovjpLive()&&Number.isFinite(jpEnd)?ovjpOpenDate(jpEnd):0;
  for(const e of ovgmCompact()){
    const us=e.us?.free===G.year,jp=e.lg==='NPB'&&ovjpLive();
    if(expired.get(e.i)!==e.lg+':'+e.c||!us&&!jp&&(!e.rr||e.a<24||e.a>=37)||!e.ct?.amt||e.ogLock===G.year)continue;
    if(ovxListed(e))continue;
    const row={lg:e.lg,c:e.c,y:e.ct.y,amt:e.ct.amt};
    if(us)Object.assign(row,{us:1,lg:'MLB',origin:e.lg,cut:!!e.us.cut,open:e.us.cut?G.day:final+6});
    if(us&&!ovxQO(e,row))continue; /* qualifying offer accepted: no market */
    if(jp){
      const right=ovjpRight(e);
      if(right==='구단 보유')continue;
      row.jp=right;
      if(right!=='외국인 계약')row.open=jpOpen;
    }
    if(ovgmInMarket(e,row))pool[e.i]=row;
  }
  if(!Object.keys(pool).length)return;
  state.marketY=G.year;
  state.market={start:G.day,deadline,pool,bids:{}};
  if(ovusLive())state.market.open=final+6;
  if(jpOpen&&Object.values(pool).some(p=>p.jp&&p.open)){
    state.market.jpOpen=jpOpen;
    state.market.deadline=Math.max(deadline,jpOpen+2);
  }
  const j=ovgmJob();
  if(j&&Object.values(pool).some(p=>p.lg===j.lg))
    ovgmNote(j.lg,j.c,'겨울 협상 시작',dmd(state.market.deadline-1)+'까지 단장실의 겨울 협상에서 계약 만료 선수에게 잔류 또는 영입 조건을 제시할 수 있습니다.',true);
}
function ovgmHeld(lg,c){
  const m=G?.ovgm?.market;
  let held=0,spots=0;
  if(m)for(const [id,group] of Object.entries(m.bids)){
    const p=m.pool[id],bid=group[c];
    if(!bid||p.lg!==lg)continue;
    held+=bid.amt-(p.c===c?p.amt:0);
    if(p.c!==c)spots++;
  }
  return {held,spots};
}
function ovgmWinterRoom(lg,c,players=ovgmCompact()){
  const jp=lg==='NPB'&&ovjpLive(),cap=jp?OVJP_ORG:OVR_DEEP[lg]?OVR_DN.max:34;
  const count=players.filter(p=>ovusHomeLg(p)===lg&&p.c===c&&!p.dfa&&!p.fa).length+(jp?ovjpAbroad(c):0); /* 35zl: a player the active-roster rule optioned this season still belongs to the big club */
  const room=lg==='MLB'?Math.min(cap-count,R40.max-r40Count(c,players)):cap-count;
  const {spots}=ovgmHeld(lg,c);
  return {room:room-spots,fin:ovgmFinance(lg,c,players)};
}
function ovgmWinterQuote(lg,c,id,rate,space){
  const m=G.ovgm?.market,p=m?.pool[id],e=wpsGet(id);
  if(!m||G.day>=m.deadline||!OVGM_BID_RATES.includes(rate)||p?.lg!==lg||!ovgmInMarket(e,p))return null;
  const {room,fin}=space||ovgmWinterRoom(lg,c),prior=m.bids[id]?.[c],home=p.c===c;
  const amt=Math.ceil(p.amt*rate/100),extra=amt-(prior?.amt??(home?p.amt:0));
  const why=!home&&G.day<p.open?dmd(p.open)+'부터 타 구단 협상 가능':!home&&!prior&&room<=0?'등록 자리 부족':!fin.fits(extra)?'예산 부족':'';
  return {e,p,amt,rate,home,extra,why};
}
function ovgmWinterBid(lg,c,id,rate,ai=false){
  if(!ovgmAllowed(lg,c,ai))return '담당 구단에서만 제안할 수 있습니다.';
  const m=G.ovgm?.market;
  if(!m||m.pool[id]?.lg!==lg||G.day>=m.deadline)return '협상 기간이나 선수의 소속이 달라졌습니다.';
  if(!rate){
    if(!m.bids[id]?.[c])return '철회할 제안이 없습니다.';
    delete m.bids[id][c];
    ovgmLog(ovgmSlot(lg,c),(wpsGet(id)?.n||'선수')+' 겨울 협상 제안 철회');
    return '';
  }
  const q=ovgmWinterQuote(lg,c,id,rate);
  if(!q||q.why)return q?.why||'선수의 계약과 협상 가능 여부를 확인해 주세요.';
  if(m.bids[id]?.[c]?.amt===q.amt)return '이미 같은 조건을 제시했습니다.';
  (m.bids[id]??={})[c]={amt:q.amt,rate};
  ovgmLog(ovgmSlot(lg,c),q.e.n+' '+(q.home?'잔류':'영입')+' 제안 · '+q.p.y+'년, 연 '+q.amt+'만 달러');
  return '';
}
function ovgmWinterAI(m,japan=false){
  const players=ovgmCompact();
  for(const lg of OVGM_LEAGUES){
    if(m.jpOpen&&(lg==='NPB')!==japan)continue;
    const available=Object.entries(m.pool).filter(([,p])=>p.lg===lg)
      .map(([i,p])=>({e:wpsGet(+i),p})).filter(x=>ovgmInMarket(x.e,x.p));
    for(const [c,o] of G.ovgm.clubs[lg].entries()){
      if(o.user||!available.length)continue;
      const space=ovgmWinterRoom(lg,c,players),mine=players.filter(p=>p.lg===lg&&p.c===c&&!p.dfa&&!p.fa);
      const choices=available.map(({e,p})=>{
        const need=mine.filter(x=>ovrRole(x)===ovrRole(e)&&x!==e);
        const level=need.length?Math.min(...need.map(x=>ovgmClubValue(x,o))):wpsSt(lg)-6;
        const roll=rngHash('ovgm-bid',G.year,lg,c,e.i)/4294967296;
        const value=ovgmClubValue(e,o)-level+(p.c===c?2:0)+roll*4;
        return {id:e.i,value,rate:value>10&&roll>.65?130:value>6?115:105};
      }).sort((a,b)=>b.value-a.value||a.id-b.id);
      for(const x of choices){
        if(x.value<2)break;
        const q=ovgmWinterQuote(lg,c,x.id,x.rate,space);
        if(q&&!q.why&&!ovgmWinterBid(lg,c,x.id,x.rate,true))break;
      }
    }
  }
}
function ovgmWinterClose(m){
  const players=ovgmCompact(),j=ovgmJob(),report=[];
  // Release the holds together and check real payroll and places before each
  // award in case a separate move, waiver or overseas return used a spot.
  delete G.ovgm.market;
  for(const [id,group] of Object.entries(m.bids).sort((a,b)=>Number(a[0])-Number(b[0]))){
    const p=m.pool[id],e=wpsGet(+id),lg=p.lg;
    const bids=Object.entries(group).map(([c,x])=>({c:+c,amt:x.amt}))
      .sort((a,b)=>b.amt-a.amt||(b.c===p.c)-(a.c===p.c)||
        rngHash('ovgm-tie',id,G.year,a.c)-rngHash('ovgm-tie',id,G.year,b.c));
    const interested=j?.lg===lg&&(p.c===j.c||group[j.c]);
    if(!bids.length)continue;
    let result=(e?.n||'선수')+' · 기존 조건 유지';
    if(ovgmInMarket(e,p)){
      for(const {c,amt} of bids){
        const {room,fin}=ovgmWinterRoom(lg,c,players),home=c===p.c;
        if(!home&&room<=0||!fin.fits(amt-(home?p.amt:0)))continue;
        if(!home){
          ovrSeasonMove(e,lg,c,'겨울 협상 · 계약 만료 후 이적');
          ovgmLog(ovgmSlot(lg,p.c),e.n+' 이적 · '+ovlNm(lg,c));
        }
        e.ct={...e.ct,amt};e.ogLock=G.year;e.ogEnd=G.year+e.ct.y;
        if(!home)ovxAfterSign(e,p,lg,c,players); /* QO and Japan FA compensation */
        result=e.n+' · '+ovlNm(lg,c)+(home?' 잔류':' 영입')+' · '+p.y+'년, 연 '+amt+'만 달러';
        ovgmLog(ovgmSlot(lg,c),result);
        break;
      }
    }else result=(e?.n||'선수')+' · 신분 변경으로 협상 종료';
    if(interested)report.push(result);
  }
  for(const [id,p] of Object.entries(m.pool)){
    if(p.jp&&p.jp!=='외국인 계약'){
      const e=wpsGet(+id);
      if(e?.lg==='NPB'&&e.jp)e.jp.filed=e.jp.days;
    }
    if(!p.us)continue;
    const e=wpsGet(+id);
    if(e?.us?.free!==G.year)continue;
    if(p.cut&&e.ogLock!==G.year&&ovgmInMarket(e,p)){
      ovgmUnassign(e.lg,e.c,[e.i]);
      r40Release(e,'논텐더');
      if(j?.lg==='MLB'&&j.c===p.c)report.push(e.n+' · 논텐더 후 자유계약');
    }
    delete e.us.free;delete e.us.cut;
  }
  ovgmInvalidate();
  if(j&&report.length)ovgmNote(j.lg,j.c,'겨울 협상 결과',report.join('\n'),true);
}
function ovgmWinterTick(){
  const m=G.ovgm?.market;if(!m)return;
  if(G.day>=m.deadline){ovgmWinterClose(m);return;}
  if(!m.ai&&G.day>=Math.max(m.start+2,m.open||0)){ovgmWinterAI(m);m.ai=1;}
  if(m.jpOpen&&!m.jpAI&&G.day>=Math.max(m.start+2,m.jpOpen)){ovgmWinterAI(m,true);m.jpAI=1;}
}
/* ===== Cross-league winter moves (owner 12-19, "다른 리그 디테일") =====
   Same rules for every club, the user's included; hash-based only (r40H / rngHash), never the main R(); nothing in world build.
   - Japan -> US (ovxWinter at the winter open, resolved after OVX.days by ovxTick):
     posting: a Japanese player under club control (domestic FA or 구단 보유) with OVX.postY+ registered years, age <= OVX.postAge
     and big-league ability (r40Score >= the median big-league 40-man score + OVX.postBar) who wants to go (hash OVX.postP) and whose club consents
     (AI: always for a willing player; the user's club only when it allowed it, ovxPostSet). Big-league clubs that would use him
     as a regular bid the same price (ovusVal, the US renewal/arbitration value; years by age); the best fit signs him and pays
     the old club the posting fee of our own posting rule (postFee of the contract total).
     overseas FA: a Japanese player whose contract expires with 9 registered years (ovjpRight 해외 FA), age <= OVX.ifaAge, at most
     -OVX.ifaBar below the median, who wants to go (OVX.ifaP): the same bidding without a fee. Listed players skip the Japan winter pool; an unsigned
     one keeps his renewed contract with his club.
   - US qualifying offer (ovxQO at the winter open): a free agent from his club's roster gets a one-year offer of the average of
     the top OVX.qoTop big-league salaries if his value is at least 75% of it and he never had one (AI; the user's club when it
     planned one, ovxQoSet). He accepts when his value is under 90% of it or he is 34+; otherwise he declines, and if another club
     signs him his old club gets a compensation pick after the first round of the next US draft while the signing club loses its
     second-round pick (ovxCompTick).
   - Japan FA compensation (ovxJpComp, when a domestic-FA Japanese player signs with another Japan club): grade by his salary rank
     in the old club (A top 3, B 4-10, C none). A: a player outside the new club's 28 protected plus 50% of his salary, or 75% in
     money; B: 40% with a player or 60% in money. The old club takes the best unprotected player when he is at least its median
     Japanese player, otherwise money (the same rule for the user's club). Money moves as owner budget.
   - US -> Japan: released big-leaguers sign within the foreign limit (35zi ovjpSign/ovjpRecruitAI, unchanged).
   Log: G.ovgm.xlog (last OVX.keep). */
const OVX={postY:6,postAge:31,ifaAge:34,postP:.75,ifaP:.8,postBar:0,ifaBar:-2,qoTop:125,days:14,keep:150};
function ovxLog(row){const L=G.ovgm.xlog??=[];L.push({y:G.year,d:G.day,...row});if(L.length>OVX.keep)L.splice(0,L.length-OVX.keep);}
function ovxBudget(lg,c,amt){const o=ovgmSlot(lg,c);if(o&&Number.isFinite(o.budget))o.budget+=amt;}
function ovxBar(P){const s=P.filter(e=>e.lg==='MLB'&&r40On40(e)).map(r40Score).sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:60;}
const ovxYears=a=>a<=26?6:a<=28?5:a<=30?4:a<=32?3:2;
const ovxJapanese=e=>e.na==='일본'||ovjpLocal(e);
function ovxQOAmt(){
  const c=G.ovgm.qoAmt;if(c?.y===G.year)return c.amt;
  const top=r40People().filter(ovusBig).map(e=>e.ct.amt).sort((a,b)=>b-a).slice(0,OVX.qoTop);
  const amt=top.length?Math.round(top.reduce((a,b)=>a+b,0)/top.length):1000;
  G.ovgm.qoAmt={y:G.year,amt};return amt;
}
/* User plans (the AI applies the same tests without a plan). */
function ovxPostSet(c,id,on){
  const e=wpsGet(id);
  if(!ovgmAllowed('NPB',c,false)||e?.lg!=='NPB'||e.c!==c)return '담당 구단 선수만 정할 수 있습니다.';
  e.jp??={days:ovjpPrior(e,G.year)};
  if(on)e.jp.post={c,y:G.year};else delete e.jp.post;
  ovgmLog(ovgmSlot('NPB',c),e.n+(on?' 올겨울 포스팅 허용':' 포스팅 허용 취소'));return '';
}
function ovxQoSet(c,id,on){
  const e=wpsGet(id);
  if(!ovgmAllowed('MLB',c,false)||!ovusBig(e)||e.c!==c)return '담당 구단 선수만 정할 수 있습니다.';
  if(e.qo)return '퀄리파잉 오퍼는 선수 경력에 한 번만 받을 수 있습니다.';
  if(on)e.qoPlan={c,y:G.year};else delete e.qoPlan;
  ovgmLog(ovgmSlot('MLB',c),e.n+(on?' 퀄리파잉 오퍼 예정':' 퀄리파잉 오퍼 취소'));return '';
}
function ovxBidSet(c,id,on){
  const x=G.ovgm?.xfer,row=x?.list?.find(r=>r.id===id);
  if(!ovgmAllowed('MLB',c,false)||!row||G.day>=x.close)return '협상 기간이 아닙니다.';
  row.bids??=[];row.bids=row.bids.filter(b=>b!==c);if(on)row.bids.push(c);
  ovgmLog(ovgmSlot('MLB',c),(wpsGet(id)?.n||'선수')+(on?' 영입 제안':' 영입 제안 철회'));return '';
}
function ovxWinter(expired){
  const S=G.ovgm;
  if(!S||!ovgmLive()||!r40On()||S.xY===G.year)return;
  S.xY=G.year;
  const P=r40People(),bar=ovxBar(P),list=[];
  for(const e of ovgmCompact()){
    if(e.lg!=='NPB'||!ovxJapanese(e)||ovgmDomesticHold(e)||ovrOpportunityActive(e)||G.players?.[e.i]||e.dfa||e.fa)continue;
    const right=ovjpRight(e),days=e.jp?.days??ovjpPrior(e,G.year),s=r40Score(e);
    let k=null;
    if(right==='해외 FA'){
      if(expired.get(e.i)===e.lg+':'+e.c&&e.a<=OVX.ifaAge&&s>=bar+OVX.ifaBar&&r40H('ovx-wish',G.year,e.i)<OVX.ifaP)k='ifa';
    }else if(days>=OVX.postY*OVJP_YEAR&&e.a<=OVX.postAge&&s>=bar+OVX.postBar){
      const own=ovgmOwn('NPB',e.c);
      if(own?e.jp?.post?.y===G.year&&e.jp.post.c===e.c:r40H('ovx-wish',G.year,e.i)<OVX.postP)k='post';
    }
    if(!k)continue;
    const amt=Math.max(ovusMin(),ovusVal(e)),y=ovxYears(e.a);
    list.push({id:e.i,k,from:e.c,amt,y,fee:k==='post'?postFee(amt*y):0});
  }
  if(!list.length)return;
  S.xfer={y:G.year,open:G.day,close:Math.min(dnum(G.year,12,28),G.day+OVX.days),list};
  for(const r of list){
    const e=wpsGet(r.id);
    ovxLog({k:r.k==='post'?'포스팅 신청':'해외 FA 신청',id:r.id,n:e?.n,from:r.from});
    if(ovgmSlot('NPB',r.from)?.user)ovgmLog(ovgmSlot('NPB',r.from),e.n+(r.k==='post'?' 포스팅 공시':' 해외 FA 선언'));
  }
}
const ovxListed=e=>!!G.ovgm?.xfer?.list?.some(r=>r.id===e.i);
function ovxClubs(e,r,P){
  const role=ovrRole(e),s=r40Score(e),k=role==='SP'?5:role==='RP'?8:2,out=[];
  for(let c=0;c<OVL_C.MLB.length;c++){
    if(ovgmOwn('MLB',c)&&!r.bids?.includes(c))continue;
    const mine=P.filter(x=>x.c===c&&r40On40(x)&&ovrRole(x)===role).map(r40Score).sort((a,b)=>b-a);
    const line=mine.length>=k?mine[k-1]:-Infinity;
    if(s<line+1&&!(ovgmOwn('MLB',c)&&r.bids?.includes(c)))continue;
    if(!ovgmFinance('MLB',c,P).fits(r.amt+Math.round(r.fee/r.y)))continue;
    out.push({c,v:s-(Number.isFinite(line)?line:s-6)+r40H('ovx-bid',G.year,e.i,c)*3});
  }
  return out.sort((a,b)=>b.v-a.v||a.c-b.c);
}
function ovxTick(){
  const x=G.ovgm?.xfer;
  if(!x||G.day<x.close||!ovgmLive())return;
  delete G.ovgm.xfer;
  for(const r of x.list){
    const e=wpsGet(r.id);
    if(!e||e.lg!=='NPB'||e.c!==r.from||e.ret||e.out||e.dfa||e.fa){ovxLog({k:'신분 변경',id:r.id});continue;}
    const P=r40People(),best=ovxClubs(e,r,P)[0];
    if(!best){
      ovxLog({k:r.k==='post'?'포스팅 미계약':'해외 FA 잔류',id:r.id,n:e.n,from:r.from});
      if(ovgmSlot('NPB',r.from)?.user)ovgmLog(ovgmSlot('NPB',r.from),e.n+' 미국 구단과 계약하지 못해 잔류');
      continue;
    }
    const c=best.c;
    ovrSeasonMove(e,'MLB',c,r.k==='post'?'포스팅 · 메이저 계약':'해외 FA · 메이저 계약');
    e.ct={y:r.y,amt:r.amt};e.r40=1;e.fl='MLB';e.ogLock=G.year;e.ogEnd=G.year+r.y;e.us={s:0};
    delete e.fa;delete e.rel;delete e.outr;delete e.mlbRelease;
    if(r.fee){ovxBudget('MLB',c,-r.fee);ovxBudget('NPB',r.from,r.fee);}
    r40Trim(r40People(),'해외 영입 · 40인 명단 정리',c);
    ovxLog({k:r.k==='post'?'일본→미국 포스팅':'일본→미국 해외 FA',id:e.i,n:e.n,from:r.from,c,amt:r.amt,yrs:r.y,fee:r.fee});
    r40News(e,`${e.n}, ${r.k==='post'?'포스팅으로':'해외 FA로'} ${ovlNm('NPB',r.from)}에서 ${ovlNm('MLB',c)}와 ${r.y}년 연 ${r.amt}만 달러 계약`,6);
    for(const [lg,cc] of [['MLB',c],['NPB',r.from]])if(ovgmSlot(lg,cc)?.user)
      ovgmLog(ovgmSlot(lg,cc),e.n+' · '+ovlNm('MLB',c)+' '+r.y+'년 연 '+r.amt+'만 달러'+(r.fee?' · 포스팅 비용 '+r.fee+'만 달러':''));
  }
  ovgmInvalidate();
}
/* At the winter open, for a US free-agent row of the market pool. Returns false when the player accepted (no market). */
function ovxQO(e,row){
  if(row.cut||ovusRight(e)!=='FA'||e.qo||e.a>35)return true;
  const qo=ovxQOAmt(),c=row.c,val=ovusVal(e);
  const offer=ovgmOwn('MLB',c)?e.qoPlan?.c===c&&e.qoPlan.y===G.year:val>=qo*.75;
  delete e.qoPlan;
  if(!offer)return true;
  e.qo=G.year;
  if(val<qo*.9||e.a>=34){
    e.ct={y:1,amt:qo};e.ogLock=G.year;e.ogEnd=G.year+1;delete e.us.free;delete e.us.cut;
    ovxLog({k:'퀄리파잉 오퍼 수락',id:e.i,n:e.n,c,amt:qo});
    if(ovgmSlot('MLB',c)?.user)ovgmLog(ovgmSlot('MLB',c),e.n+' 퀄리파잉 오퍼 수락 · 1년 '+qo+'만 달러');
    return false;
  }
  row.qo=qo;
  ovxLog({k:'퀄리파잉 오퍼 거절',id:e.i,n:e.n,c,amt:qo});
  if(ovgmSlot('MLB',c)?.user)ovgmLog(ovgmSlot('MLB',c),e.n+' 퀄리파잉 오퍼 거절 · 다른 구단과 계약하면 보상 지명권');
  return true;
}
/* After a winter award to another club (ovgmWinterClose). */
function ovxAfterSign(e,p,lg,c,players){
  if(lg==='MLB'&&p.qo){
    (G.ovgm.comp??=[]).push({y:G.year+1,c:p.c,to:c,id:e.i});
    ovxLog({k:'퀄리파잉 보상 지명권',id:e.i,n:e.n,from:p.c,c});
  }
  if(lg==='NPB'&&p.jp==='국내 FA')ovxJpComp(e,p,c,players);
}
function ovxJpComp(e,p,c,players){
  const mates=players.filter(x=>x!==e&&x.lg==='NPB'&&x.c===p.c&&ovxJapanese(x)&&!x.fa&&!x.dfa);
  const rank=mates.filter(x=>(x.ct?.amt||0)>p.amt).length+1,grade=rank<=3?'A':rank<=10?'B':'C';
  if(grade==='C'){ovxLog({k:'일본 FA 보상 없음',id:e.i,n:e.n,from:p.c,c,grade});return;}
  const roster=players.filter(x=>x!==e&&x.lg==='NPB'&&x.c===c&&!x.fa&&!x.dfa&&!x.ret&&!x.out).sort((a,b)=>r40Score(b)-r40Score(a)||a.i-b.i);
  const open=roster.slice(28).filter(x=>ovxJapanese(x)&&x.ogLock!==G.year&&!ovgmDomesticHold(x)&&!ovrOpportunityActive(x)&&!ovlegKeep(x)); /* 35zj: a raised star is always on the protected list */
  const best=open[0],med=mates.map(r40Score).sort((a,b)=>a-b)[Math.floor(mates.length/2)]??0;
  const take=!!best&&r40Score(best)>=med;
  const money=Math.round(p.amt*(take?(grade==='A'?.5:.4):(grade==='A'?.75:.6)));
  if(take)ovrSeasonMove(best,'NPB',p.c,'FA 보상 선수');
  ovxBudget('NPB',c,-money);ovxBudget('NPB',p.c,money);
  ovxLog({k:'일본 FA 보상',id:e.i,n:e.n,from:p.c,c,grade,money,pl:take?best.i:null});
  for(const cc of [p.c,c])if(ovgmSlot('NPB',cc)?.user)
    ovgmLog(ovgmSlot('NPB',cc),e.n+' FA 이적 보상('+grade+'등급) · '+(take?best.n+' + ':'')+money+'만 달러');
}
/* After the US draft: compensation picks and lost second-round picks. */
function ovxCompTick(){
  const L=G.ovgm?.comp;if(!L?.length||!ovgmLive())return;
  const d=ovgmDraft('MLB',G.year);
  if(!d?.done)return;
  for(const x of L){
    if(x.y!==G.year||x.done)continue;
    x.done=1;
    const taken=new Set(d.picks.map(p=>p.x)),pk=ovgmBoard(d,'MLB',x.c).find(p=>!taken.has(p.x));
    if(pk)d.picks.push({c:x.c,r:1,x:pk.x,comp:1});
    const i=d.picks.findIndex(p=>p.c===x.to&&p.r===2&&!p.id&&!p.comp);
    if(i>=0)d.picks.splice(i,1);
    if(ovgmSlot('MLB',x.c)?.user&&pk)ovgmLog(ovgmSlot('MLB',x.c),'퀄리파잉 보상 지명 · '+pk.n);
  }
  G.ovgm.comp=L.filter(x=>x.y>=G.year-1&&!(x.done&&x.y<G.year));
}
