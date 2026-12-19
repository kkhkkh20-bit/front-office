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
  const state=G.ovgm,deadline=Math.min(dnum(G.year,12,30),G.day+14);
  if(!state||!ovgmLive()||state.marketY===G.year||deadline<G.day+3)return;
  const pool={},final=G.ovl?.MLB?.h?.find(h=>h.y===G.year)?.post?.at(-1)?.at(-1)?.[0]??G.day;
  const jpEnd=G.ovl?.NPB?.h?.find(h=>h.y===G.year)?.post?.at(-1)?.at(-1)?.[0];
  const jpOpen=ovjpLive()&&Number.isFinite(jpEnd)?ovjpOpenDate(jpEnd):0;
  for(const e of ovgmCompact()){
    const us=e.us?.free===G.year,jp=e.lg==='NPB'&&ovjpLive();
    if(expired.get(e.i)!==e.lg+':'+e.c||!us&&!jp&&(!e.rr||e.a<24||e.a>=37)||!e.ct?.amt||e.ogLock===G.year)continue;
    const row={lg:e.lg,c:e.c,y:e.ct.y,amt:e.ct.amt};
    if(us)Object.assign(row,{us:1,lg:'MLB',origin:e.lg,cut:!!e.us.cut,open:e.us.cut?G.day:final+6});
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
