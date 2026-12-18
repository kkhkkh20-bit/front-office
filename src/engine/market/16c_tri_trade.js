/* ===== Three-way trade (삼각 트레이드): our club + two AI clubs in one atomic deal (owner decision 11-23) =====
 Each player moves ONCE, straight from his current club to his final club, so the normal 30-day re-trade lock (recentTr, set by tradeTerms)
 stays intact: no same-day re-trade is needed and AI-to-AI flipping stays closed.
 Each AI club judges its part with evalTrade exactly as in a two-club deal with us (actor = our club): what it receives from BOTH other clubs
 vs what it gives (to anyone), plus our cash to it. Both must accept, or nothing moves.
 spec: {a, b, legs:[{pid,to}], cash:{[a]:n,[b]:n}} (cash: ours to that club, >= 0). Players and optional cash only, no draft picks.
 User-initiated only (no AI-only three-way deals). Evaluation never touches the main RNG. */
const TRI_MAX_LEGS=8;
function triNorm(spec){ const s=spec||{}, a=+s.a, b=+s.b, c=s.cash||{}; return {a,b,legs:(s.legs||[]).map(l=>({pid:+l.pid,to:+l.to})),cash:{[a]:Math.round(+c[a]||0),[b]:Math.round(+c[b]||0)}}; }
/* per club: players in (receives) and out (sends) */
function triSides(S){ const U=G.user, side={[U]:{in:[],out:[]},[S.a]:{in:[],out:[]},[S.b]:{in:[],out:[]}}; for(const l of S.legs){ const p=G.players[l.pid]; if(!p||!side[p.team]||!side[l.to])continue; side[p.team].out.push(l.pid); side[l.to].in.push(l.pid); } return side; }
/* leg validity (no valuation): ownership, destination, locks, NTC, cash, trade window, cooldowns, negotiation slots */
function triLegal(S){ const U=G.user, P=id=>G.players[id], gmn=t=>`${tfull(team(t))} ${gmOf(t).name} 단장`; { const ob=G.unemp?'':(tradeOwnN()>=tradeOwnMax()?tradeOwnBlock(-1,[],0,null):''); if(ob)return {ok:false,msg:ob,ownCap:true}; } /* owner 11-26: a three-way deal is always one we propose */
  if(G.unemp||!team(U))return {ok:false,msg:'지금은 트레이드를 할 수 없습니다.'};
  if(!tradeOpen())return {ok:false,msg:'트레이드 마감(7월 31일)이 지났습니다. 포스트시즌이 끝난 뒤 다시 할 수 있습니다.'};
  if(!(S.a>=0&&S.b>=0)||!team(S.a)||!team(S.b)||S.a===S.b||S.a===U||S.b===U)return {ok:false,msg:'서로 다른 상대 구단 두 곳을 골라 주세요.'};
  const clubs=[U,S.a,S.b], ids=S.legs.map(l=>l.pid);
  if(!ids.length)return {ok:false,msg:'오갈 선수를 골라 주세요.'};
  if(ids.length>TRI_MAX_LEGS)return {ok:false,msg:`삼각 트레이드는 한 번에 ${TRI_MAX_LEGS}명까지 오갈 수 있습니다.`};
  if(new Set(ids).size!==ids.length)return {ok:false,msg:'같은 선수를 두 번 넣을 수 없습니다.'};
  for(const l of S.legs){ const p=P(l.pid); if(!p)return {ok:false,msg:'선수 상황이 바뀌었습니다. 목록을 다시 확인하세요.'};
    if(p.team!==U&&tradeClubProtected(p))return tradeClubVeto(p);
    if(!clubs.includes(p.team))return {ok:false,msg:`${p.name}: 세 구단 소속 선수만 오갈 수 있습니다.`};
    if(!clubs.includes(l.to))return {ok:false,msg:`${p.name}: 받는 구단은 세 구단 가운데 하나여야 합니다.`};
    if(l.to===p.team)return {ok:false,msg:`${p.name}: 지금 소속 구단으로는 보낼 수 없습니다. 다른 구단을 고르세요.`};
    if(p.foreign)return {ok:false,msg:'외국인 선수는 트레이드할 수 없습니다.'};
    if(p.ys)return {ok:false,msg:`${p.name}: 육성선수는 삼각 트레이드에 넣을 수 없습니다.`};
    if(p.joinY>G.year)return {ok:false,msg:`${p.name}: 입단 전 신인은 트레이드할 수 없습니다.`}; }
  { const m=tradeRecentMsg(ids)||sdLockMsg(ids)||faLockMsg(ids); if(m)return {ok:false,msg:m}; }
  for(const l of S.legs){ const p=P(l.pid); /* consent for the actual destination, as ntcOut/ntcIn (ntcFor: existing valid consent to l.to counts) */
    if(ntcFor(p,l.to))return {ok:false,ntc:p.team===U?p.id:undefined,msg:p.team===U?`${p.name}은(는) 계약서에 트레이드 거부권이 있어 동의 없이 보낼 수 없습니다(${p.ntc}년까지). 선수에게 ${tshort(l.to)}행 동의를 구할 수 있습니다.`:`${tname(p.team)} ${p.name}은(는) 계약서에 트레이드 거부권이 있어 옮길 수 없습니다(${p.ntc}년까지).`}; }
  const side=triSides(S);
  if(!side[U].in.length&&!side[U].out.length)return {ok:false,msg:'우리 구단도 선수를 한 명 이상 보내거나 받아야 합니다.'}; /* no brokering of AI-only deals */
  for(const t of [S.a,S.b]){ if(!side[t].out.length)return {ok:false,msg:`${tshort(t)}도 선수를 한 명 이상 내줘야 삼각 트레이드가 됩니다.`}; if(!side[t].in.length&&!(S.cash[t]>0))return {ok:false,msg:`${tshort(t)}이(가) 받는 것이 없습니다. 선수나 현금을 보내 주세요.`}; }
  const cs=[S.cash[S.a],S.cash[S.b]], tot=cs[0]+cs[1];
  if(cs.some(c=>!Number.isSafeInteger(c)||c<0||c>3000))return {ok:false,msg:'현금은 구단마다 30억 원까지, 우리가 주는 쪽만 얹을 수 있습니다.'};
  if(tot>0&&!side[U].in.length)return {ok:false,msg:'현금만 주고 선수를 받지 않는 거래는 할 수 없습니다.'};
  for(const tid of [U,S.a,S.b]){
    const short=tradeFundsShort(tid,side[tid].out,side[tid].in,tid===U?tot:-S.cash[tid]);
    if(short)return tid===U?short:{ok:false,msg:`${tshort(tid)}의 이적자금이 부족합니다.`};
  }
  for(const t of [S.a,S.b]){ const cd=tradeCool(t,side[t].out,S.cash[t]); if(cd)return {ok:false,cool:true,msg:cd.cap?`${gmn(t)}: 올해 귀 구단과는 벌써 ${cd.n}번 거래했습니다. 내년에 다시 이야기합시다.`:`${gmn(t)}: 지난번 거래(${dsh(cd.d)}) 뒤 받은 선수들이 자리 잡는 걸 먼저 보겠습니다. ${dsh(cd.until)}부터 다시 이야기합시다.`};
    const ni=negInfo(t); if(!ni.left)return {ok:false,closed:true,msg:`${gmn(t)}: 이번 달은 더 시간을 내기 어렵습니다. ${ni.next}에 다시 연락 주십시오.`}; }
  { const ab=S.legs.filter(l=>P(l.pid).team===S.b&&l.to===S.a).map(l=>l.pid), ba=S.legs.filter(l=>P(l.pid).team===S.a&&l.to===S.b).map(l=>l.pid); /* the two AI clubs also deal with each other: same interval/yearly cap as any AI pair */
    /* QC 12-17: fire-sale exception by the actual sending club, either direction, so the a/b pick order cannot change the verdict */
    if((ab.length||ba.length)&&tradeCool(S.b,ab,0,null,S.a)&&tradeCool(S.a,ba,0,null,S.b))return {ok:false,cool:true,msg:`${tshort(S.a)}와(과) ${tshort(S.b)}는 최근 서로 거래해 지금은 선수를 주고받을 수 없습니다.`}; }
  return {ok:true,side}; }
/* one AI club's verdict, with the same evalTrade as a two-club deal with us */
function triClubVerdict(t,side,cash){ const T=team(t), gmn=`${tfull(T)} ${gmOf(t).name} 단장`, inn=side[t].in, out=side[t].out; const e=evalTrade(t,inn,out,cash,null,G.user);
  if(!tradeSizeOk(e))return {ok:false,e,msg:e.theirN>ROSTER_MAX?`${tfull(T)} 로스터가 ${ROSTER_MAX}명을 넘게 됩니다(지금 ${e.theirN0}명 → ${e.theirN}명).`:`${tfull(T)} 로스터가 ${ROSTER_MIN}명 아래로 내려갑니다(지금 ${e.theirN0}명 → ${e.theirN}명).`};
  if(e.capT&&e.capT.hard)return {ok:false,e,msg:aiCapMsg(T,e.capT)};
  if(e.dom&&e.dom.refuse)return {ok:false,e,msg:`${gmn}: 우승 경쟁팀을 도와줄 수는 없습니다. 주전은 시즌이 끝날 때까지 내주지 않겠습니다.`};
  if(!e.ok){ const why=((e.parts&&e.parts.starN?tradeStarWhy(e.parts.starN):'')+(e.capT?`이 연봉을 받으면 상한을 넘겨 경쟁균형세(약 ${money(e.capT.tax)})를 내야 해 그만큼 더 받아야 합니다. `:'')+tradeWhyNot(T,inn,out,null)+' '+tradeGapNote(e)).trim(); return {ok:false,e,msg:`${gmn}: 이대로는 어렵습니다.${why?' '+why:''}`}; }
  return {ok:true,e,msg:`${gmn}: 저희 쪽은 좋습니다.${e.capT?` 상한을 넘겨 경쟁균형세 약 ${money(e.capT.tax)}를 감수합니다.`:''}`}; }
/* coarse live read of one AI club's verdict (cafe 11-27 랄프111112): accept / a little short / far short / a non-value condition.
   Same knowledge as the two-club reaction bar (trMoodRead: one read error per club per year, scaled by relation): no numbers, and an
   accepted part always reads 수락 가능 because the screen already shows the club's actual answer. Hash noise only, no main RNG. */
const TRI_MOOD={ok:'수락 가능',near:'조금 모자람',far:'많이 모자람',cond:'조건 문제'};
function triMood(t,c){ if(!c)return null; const m=k=>({k,l:TRI_MOOD[k]}); if(c.ok)return m('ok'); const e=c.e;
  if(!e||!tradeSizeOk(e)||(e.capT&&e.capT.hard)||(e.dom&&e.dom.refuse))return m('cond');
  return m(trMoodRead(t,e).x>=-4?'near':'far'); }
/* full judgement: legality, both AI verdicts, then our owner/cap approval. Never moves anything. */
/* Previewing a three-way trade must not initialize persistent player or manager caches. */
let triReading=false;
function triPreview(fn){
  const before=triReading;
  triReading=true;
  try{ return fn(); } finally { triReading=before; }
}
function triTradeEval(spec){ return triPreview(()=>triTradeEvalCore(spec)); }
function triTradeEvalCore(spec){ const S=triNorm(spec), U=G.user; const L=triLegal(S); if(!L.ok)return {...L,invalid:true,clubs:{}};
  const side=L.side, clubs={}; slotsHold(()=>{ for(const t of [S.a,S.b])clubs[t]=triClubVerdict(t,side,S.cash[t]); });
  const both=clubs[S.a].ok&&clubs[S.b].ok, tot=S.cash[S.a]+S.cash[S.b];
  let oc0=null,cc0=null; if(both){ oc0=tradeOwnerCheck(side[U].out,side[U].in,tot); if(oc0&&!oc0.ok)return {ok:false,owner:true,msg:oc0.msg,clubs,side}; cc0=tradeCapCheck(side[U].out,side[U].in); if(cc0&&!cc0.ok)return {ok:false,owner:true,msg:cc0.msg,clubs,side}; }
  const no=[S.a,S.b].filter(t=>!clubs[t].ok);
  return {ok:both,clubs,side,oc0,cc0,S,msg:both?'두 구단 모두 이 조건을 받아들입니다.':`${no.map(t=>tshort(t)).join('·')}이(가) 거절해 성사되지 않습니다. 아무 선수도 움직이지 않았습니다.`}; }
/* execute: judge everything first, then move every player once (atomic) */
function triTradeExec(spec){ const r=triTradeEval(spec);
  // Only the submitted legs into the user's club are sources of interest reports.
  if(r.S&&r.side)for(const tid of [r.S.a,r.S.b]){
    const get=r.side[G.user].in.filter(id=>G.players[id]?.team===tid);
    if(get.length){ const lead=galDeskAttempt(tid,[],get); if(!r.ok)galDeskReply(lead,'pass'); }
  }
  if(!r.ok)return r; const S=r.S, U=G.user, side=r.side, A=team(S.a), B=team(S.b), P=id=>G.players[id];
  const uGive=[...side[U].out], uGet=[...side[U].in], ids=S.legs.map(l=>l.pid), from={}; for(const l of S.legs)from[l.pid]=P(l.pid).team;
  const tot=S.cash[S.a]+S.cash[S.b]; let mv=null; try{ mv=mgrTradeView(S.a,uGive,uGet); }catch(e){} const grade=tradeGrade(S.a,uGive,uGet,tot,null), snap=tradeSnap(ids);
  for(const l of S.legs){ const p=P(l.pid); tradeTerms(p,l.to); p.team=l.to; story(p,`삼각 트레이드로 ${tname(l.to)} 이적`,'move'); }
  try{ leaveSweep(); }catch(e){} for(const k in G.lineup)if(uGive.includes(G.lineup[k]))delete G.lineup[k];
  const diff=sum(uGet.map(id=>trueVal(P(id))))-sum(uGive.map(id=>trueVal(P(id))))+sum([S.a,S.b].map(t=>-cashVal(team(t),S.cash[t])+cashCost(team(t),S.cash[t])));
  try{ frBacklash(uGive); }catch(e){}
  const ab=S.legs.some(l=>from[l.pid]!==U&&l.to!==U), to={}; for(const id of uGive)to[id]=S.legs.find(l=>l.pid===id).to;
  G.trades.push({own:1,y:G.year,d:G.day,with:S.a,gw:(A.gm||{}).id,give:uGive.map(id=>P(id).name),get:uGet.map(id=>P(id).name),diff,revealed:false,gi:uGet,go:uGive,to,snap,grade,me:U,
    tri:{b:S.b,gwb:(B.gm||{}).id,ab:ab?1:0,legs:S.legs.map(l=>({id:l.pid,n:P(l.pid).name,f:from[l.pid],t:l.to})),cash:{[S.a]:S.cash[S.a],[S.b]:S.cash[S.b]}},...(tot?{cash:tot}:{})}); /* one record: with = club a, tri.b = club b; to: where each of our players went (trClub/tradeReport) */
  for(const t of [A,B]){ t.rel=clamp(t.rel+2,0,100); negTurn(t.id).chain=null; }
  prTrade(uGive,uGet,S.a,S.b);
  const tr=mvTr(), note=`삼각 트레이드(${tshort(U)}·${tshort(S.a)}·${tshort(S.b)})`+[S.a,S.b].filter(t=>S.cash[t]>0).map(t=>' · '+mvTradeNote(U,t,S.cash[t])).join('');
  for(const l of S.legs)mvLog('트레이드',P(l.pid),from[l.pid],l.to,note,0,tr);
  try{ if(uGive.some(id=>ovr(P(id))>=55))ivRequest('trade',{}); }catch(e){}
  for(const t of [S.a,S.b])if(S.cash[t]>0)tradeCashPay(U,t,S.cash[t]);
  const legTxt=S.legs.map(l=>`${P(l.pid).name}(${tshort(from[l.pid])}→${tshort(l.to)})`).join(', '), cashTxt=[S.a,S.b].filter(t=>S.cash[t]>0).map(t=>` + 현금 ${money(S.cash[t])} → ${tshort(t)}`).join('');
  addLog(`${tname(S.a)}·${tname(S.b)}와(과) 삼각 트레이드: ${legTxt}${cashTxt}`);
  wire('트레이드',`${tshort(U)}·${tshort(S.a)}·${tshort(S.b)} 삼각 트레이드. ${legTxt}${cashTxt}`,{tid:S.a});
  if(r.cc0&&r.cc0.ok)capOwnerOk(r.cc0,`${tname(S.a)}·${tname(S.b)}와(과) 삼각 트레이드`);
  if(r.oc0&&r.oc0.ok&&r.oc0.over>0)tradeOwnerOk(r.oc0);
  offerDropMoved(ids); offerDropCool(); mgrTradeApply(mv); churnCheck(); mpickTraded(uGive);
  return {ok:true,grade,clubs:r.clubs,msg:`삼각 트레이드 성사: ${tfull(A)}·${tfull(B)} 단장이 모두 받아들였습니다.${mv&&mv.r?` ${mv.r>0?'감독은 반깁니다':'감독은 못마땅해합니다'}.`:''}`}; }
