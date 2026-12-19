/* Trades are between two clubs in one league. Validate both complete sides
   before starting any stint. The quick suggestions, custom offers and the
   weekly AI use the same status, club, roster and affordability checks. */
const OVGM_TRADE_GAP=28;
const ovgmTradeReady=(e,lg)=>e.lg===lg&&ovgmReady(e)&&(!e.ogMoved||G.day-e.ogMoved>=OVGM_TRADE_GAP)
  &&(lg!=='AAA'||e.ct.mi&&!r40On40(e));
// A partnership and the players involved cool down. Other clubs can
// still negotiate, including on deadline day. A GM change keeps the dates.
const ovgmTradeWait=(o,other)=>Math.max(0,((other==null||!o.partners?o.deal:o.partners[other])??-Infinity)+OVGM_TRADE_GAP-G.day);
function ovgmTradeRoom(lg,c,give,get,players){
  const plus=get.length-give.length;
  if(plus>0&&ovgmWinterRoom(lg,c,players).room<plus)return '선수단 정원이나 등록 한도를 넘습니다.';
  const club=players.filter(e=>e.lg===lg&&e.c===c&&!e.fa&&!e.dfa&&e.ct?.y>0);
  const next=club.filter(e=>!give.includes(e)).concat(get);
  const checks=[['야수',e=>!e.P,11],['투수',e=>!!e.P,10],['선발',e=>ovrRole(e)==='SP',4],['구원',e=>ovrRole(e)==='RP',5]];
  for(const pos of ['C','SS','2B','CF','1B','LF','RF','3B'])checks.push([pos,e=>ovrRole(e)===pos,1]);
  for(const [role,filter,n] of checks){
    if(next.filter(filter).length<Math.min(n,club.filter(filter).length))return role+' 선수가 부족해집니다.';
  }
  if(lg==='CPBL'||lg==='NPB'){
    const limit=ovgmLimits(lg);
    const quota=(people,pitching)=>{
      const rows=people.filter(e=>!!e.P===pitching),home=rows.filter(e=>!ovgmImport({e,id:e.i},limit)).length;
      return Math.min(rows.length,home+(limit.oneSide||limit.foreign));
    };
    if(quota(next,false)<Math.min(9,quota(club,false))||quota(next,true)<Math.min(7,quota(club,true)))
      return '외국인 출전 한도 안에서 경기 명단을 구성하기 어렵습니다.';
  }
  return '';
}
function ovgmTradeQuote(lg,c,other,outIds,inIds,players=ovgmCompact()){
  const o=ovgmSlot(lg,c),b=ovgmSlot(lg,other);
  if(!ovgmValid(lg,c)||!ovgmValid(lg,other)||c===other||!o||!b)return {why:'상대 구단을 선택해 주세요.'};
  if(!ovgmWindow(lg))return {why:'트레이드 기한이 지났습니다.'};
  const wait=Math.max(ovgmTradeWait(o,other),ovgmTradeWait(b,c));
  if(wait)return {why:ovlNm(lg,other)+'와 다시 거래할 수 있을 때까지 '+wait+'일 남았습니다.'};
  if(![outIds,inIds].every(a=>Array.isArray(a)&&a.length>0&&a.length<=3))return {why:'양쪽에서 1~3명씩 선택해 주세요.'};
  const ids=outIds.concat(inIds);
  if(new Set(ids).size!==ids.length)return {why:'같은 선수를 두 번 고를 수 없습니다.'};
  const resolve=id=>players.find(e=>e.i===id);
  const give=outIds.map(resolve),get=inIds.map(resolve);
  for(const [side,from,to] of [[give,c,other],[get,other,c]]){
    if(!side.every(e=>e&&e.c===from&&ovgmTradeReady(e,lg)&&ovrCanMove(e,lg,to)))
      return {why:'소속, 부상, 최근 이동 또는 계약 변경으로 거래할 수 없는 선수가 있습니다.'};
    for(const e of side){ const no=ovlegTradeWhy(e,to); if(no)return {why:e.n+' · '+no+'.'}; } /* 35zj league-style protection */
  }
  const total=(list,fn)=>list.reduce((s,e)=>s+fn(e),0);
  const pay=list=>total(list,e=>e.ct.amt),delta=pay(get)-pay(give);
  const q={give,get,delta,why:''};
  for(const [club,send,receive,cost] of [[c,give,get,delta],[other,get,give,-delta]]){
    const why=ovgmTradeRoom(lg,club,send,receive,players);
    if(why){q.why=ovlNm(lg,club)+' · '+why;return q;}
    if(!ovgmFinance(lg,club,players).fits(cost)){
      q.why=ovlNm(lg,club)+' · 연봉 예산을 넘습니다.';return q;
    }
  }
  // Preserve the established same-role exchange scale. For packages, each
  // player contributes marginal value above a replaceable depth signing.
  const one=give.length===1&&get.length===1&&ovrRole(give[0])===ovrRole(get[0]);
  const value=(list,gm)=>total(list,e=>one?ovgmClubValue(e,gm):Math.max(1,ovgmClubValue(e,gm)-wpsSt(lg)+9));
  q.gain=value(get,o)-value(give,o);
  q.back=value(give,b)-value(get,b);
  const margin=one?1.5:Math.max(2,Math.max(give.length,get.length)*1.25);
  if(q.back< -margin)q.why=ovlNm(lg,other)+' 단장이 전력 손실을 이유로 거절했습니다. 보내는 선수를 보강해 보세요.';
  else if(q.gain< -margin)q.why='우리 구단의 전력 손실이 커서 구단주가 거절했습니다. 받는 선수를 조정해 보세요.';
  return q;
}
function ovgmUnassign(lg,c,ids){
  const o=ovgmSlot(lg,c);
  if(!o)return;
  for(const flags of [o.focus,o.reserve])for(const key of Object.keys(flags||{})){
    if(ids.includes(flags[key]))delete flags[key];
  }
  for(const list of Object.values(o.depth||{})){
    for(let i=0;i<list.length;i++)if(ids.includes(list[i]))list[i]=0;
  }
}
function ovgmTradePackage(lg,c,other,outIds,inIds,ai=false){
  if(!ovgmAllowed(lg,c,ai)||!ovgmAllowed(lg,other,true))return '맡은 구단에서만 거래를 제안할 수 있습니다.';
  if(lgbFrozen(lg))return lgbFrozen(lg); /* 12-19 US lockout (68d) */
  const q=ovgmTradeQuote(lg,c,other,outIds,inIds);
  if(q.why)return q.why;
  const {give,get}=q,why='단장 간 트레이드 · 계약 승계';
  for(const [list,dest] of [[give,other],[get,c]])for(const e of list){
    if(G.ovl[lg].cur)ovrMove(e,lg,dest,why);
    else ovrSeasonMove(e,lg,dest,why);
    e.ogMoved=G.day;
  }
  const names=list=>list.map(e=>e.n).join(', ');
  for(const [club,op,send,receive] of [[c,other,give,get],[other,c,get,give]]){
    const o=ovgmSlot(lg,club);o.deal=G.day;
    (o.partners??={})[op]=G.day;
    for(const k of Object.keys(o.partners))if(G.day-o.partners[k]>=OVGM_TRADE_GAP)delete o.partners[k];
    ovgmLog(o,ovlNm(lg,op)+'와 트레이드 · '+names(receive)+' 영입, '+names(send)+' 이적');
    if(o.incoming?.other===op)ovgmEndTradeOffer(o,'협상 종료','트레이드가 체결되어 협상을 마쳤습니다.');
  }
  if(lg==='MLB'||lg==='AAA')r40Sync([...give,...get]);
  ovgmTradePending();
  ovgmInvalidate();return '';
}
function ovgmEndTradeOffer(o,label,body){
  ovgmCloseNote(o.incoming?.mid,label,body);delete o.incoming;
}
function ovgmTradeInvite(lg,c,o,players=ovgmCompact()){
  if(!ovgmOwn(lg,c)||o.incoming||!ovgmWindow(lg))return;
  const key=G.year*12+dobj(G.day).m;
  if(o.approach===key)return;
  const target=ovgmTradeOptions(lg,c,players).filter(q=>q.back>=0)
    .sort((a,b)=>b.back-a.back||b.gain-a.gain)[0];
  if(!target)return;
  const {a,b}=target,from=ovlNm(lg,b.c),end=Math.min(G.day+7,ovgmDeadline(lg));
  if(end<=G.day)return;
  o.approach=key;
  const msg=from+' 구단에서 '+b.n+' 선수를 보내고 '+a.n+' 선수를 받길 원합니다. '+dmd(end)+'까지 단장실에서 검토할 수 있습니다.';
  const mail=ovgmNote(lg,c,'트레이드 제안 · '+from,msg);
  o.incoming={other:b.c,give:a.i,get:b.i,end,mid:mail?.id};
  ovgmLog(o,from+'의 트레이드 제안 · '+dmd(end)+'까지');
}
function ovgmTradePending(){
  const j=ovgmJob();
  if(!j)return;
  const {lg,c}=j,o=ovgmSlot(lg,c),p=o.incoming;
  if(!p)return;
  if(G.day>p.end||ovgmTradeQuote(lg,c,p.other,[p.give],[p.get]).why)
    ovgmEndTradeOffer(o,'제안 종료','기한이 지났거나 거래 조건이 달라졌습니다.');
}
function ovgmTradeAnswer(lg,c,a,b,accept){
  const o=ovgmSlot(lg,c),p=o?.incoming;
  if(!ovgmAllowed(lg,c,false)||!p||p.give!==a||p.get!==b||G.day>p.end)return '이미 종료된 제안입니다.';
  if(accept)return ovgmTradePackage(lg,c,p.other,[a],[b]);
  ovgmEndTradeOffer(o,'제안 거절','트레이드 제안을 거절했습니다.');
  ovgmLog(o,ovlNm(lg,p.other)+'의 트레이드 제안 거절');return '';
}
