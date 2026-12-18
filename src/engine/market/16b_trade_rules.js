/* ===== 트레이드 자격·적법성 공통 규칙 =====
 다섯 경로가 선수 자격(tradeEligible)과 거래 적법성(tradeLegal)을 여기서 함께 쓴다.
  우리 제안·역제안·추천(16_trade tradePreflight, tradeCtrOk), 받은 제안 수락·AI 제안 만들기(09_stoveleague offerBlockMsg, 21_block_agents 매물 제안),
  AI끼리 거래(27_other_gms aiTradePackage), 후보·매물 고르기(26_trade_ai, 21_block_agents, 27_other_gms).
 경로마다 쓰는 검사 목록은 TRADE_RULES에 모아 둔다.
 AI끼리 거래(ai)도 우리 구단과 같은 관문을 같은 함수로 지난다(AI 규칙 동등 11-19): 지명권 적법성(pkCheck)·거래 간격과 같은 구단 한도(tradeCool)·거부권 동의(ntcFor, 동의는 ntcAskAI)·
 구단주 예산 승인(tradeOwnerCheck)·연봉 상한 결재(tradeCapCheck). 결재는 사는 쪽·파는 쪽 모두 자기 구단주에게 받는다(우리 구단도 제안할 때·받은 제안을 수락할 때 모두 받는다). */

/* 선수 자격. ctx로 경로가 지금 쓰는 검사만 켠다(생략하면 켬).
 tid: 그 구단 소속이어야 한다 / foreign·ys(육성)·joinY(입단 예정)·healthy·faLock(FA 잠금): 개별 검사
 ntc: true(거부권이 있으면 안 됨, 기본) · 구단 번호(그 구단행 동의가 없을 때만 안 됨) · false
 recent: 'tr'(이번 시즌 재트레이드 불가, 기본) · 'mv'(이동 뒤 120일) · false. 검사는 모두 난수를 쓰지 않는다 */
// A club policy, not a contract clause. Use completed first-team seasons,
// including imported records. A stale AI listing cannot waive protection.
/* owner 12-16: protection holds unless a rare forced exit applies to an AI club (29f legOutOk: deep debt or the player asked out; hash gate, no main RNG). Fan backlash (29f) always reads the raw rule. */
function tradeClubProtected(p){ if(!tradeClubProtected0(p))return false; return !(p.team!==G.user&&legOutOk(p,p.team)); }
function tradeClubProtected0(p){
  if(!p||p.team==null)return false;
  if(p.noTrade)return true;
  if(p.foreign||p.team===G.user&&!G.unemp&&p.listed)return false;
  if(p.fr?.tid===p.team||clubLegend(p))return true; /* club legend (29f): one step above the franchise rule */
  if(leagueFace(p))return true; /* league face (29h, owner 12-18): no club shops or asks for one */
  const loyal=(p.pers?.loy??0)>=18;
  if(!loyal&&(p.hist?.length||0)<5)return false;
  if(loyal&&franYrs(p,p.team,G.year)>=7){
    let games=0,outs=0;
    const rows=p.hist||[], history=rsClubHistory(rows);
    for(const h of history||rows){
      if(!h||h.t!==p.team||h.lvl!=='1군'||h.y>=G.year||h.y2||h.agg||(!history&&h.src==='import'))continue;
      games+=h.g||0; outs+=h.outs||0;
    }
    if(p.isP?games>=400||outs>=2700:games>=1000)return true;
  }
  return (p.hist?.length||0)>=5&&isFranchise(p);
}
/* 12-17 (cafe: a rebuilding AI club traded the star FA it had just signed, and 37-38 year-old fan favourites, in one January day).
   The protections above are tenure rules at the current club (franchise: 5+ first-team seasons and WAR 12 there, or 7 and 8; legend: 8+ seasons and
   club score 80, or 12 and 60; loyal personality: 7 seasons and 1000 games / 400 pitching games), so a star who just arrived as a free agent, or a
   long-contract regular with four seasons at the club, has no protection at all. "Face" adds a small fan/club-image cost instead (no veto):
   - a big free-agent signing (salary x contract years >= 30억) the club made this winter or last (stoveY), recorded as p.faT={t,y} at signing
     (06_fa_signing, roster files 22i rsFaLockMark); older saves and start-world contracts have no faT and count by p.lastFA if never traded;
   - a fan favourite: popularity (19c plPop) >= 72 and a first-team regular this or last season (PA 250+ / 80+ innings, imported lines included).
   One level each (max 2). Same rule for every club: evalTrade (16_trade) asks for the cost when a club gives such a player away, the AI build/tight
   block (86_ai_plan aiPlanList) and salary dumps (09_salary_dump) skip him, and the trade itself costs that club fan mood (29f legBacklash, small).
   Deterministic, no RNG, off while the world is built. */
const FACE_POP=72, FACE_BIG=3000;
/* the club and winter of a player's current FA contract: p.faT, or for contracts without it (start world, older saves) his club now and p.lastFA
   if he was never traded (trDay===G.day: this very trade, 29f legBacklash runs after tradeTerms) */
function faSignOf(p){ if(!p||p.foreign||!p.faC||p.team==null)return null; const T=p.faT; if(T&&typeof T==='object')return T;
  if(p.lastFA==null||(p.trDay!=null&&p.trDay!==G.day))return null; return {t:p.team,y:p.lastFA}; }
function tradeFaceNewFA(p,tid){ const S=faSignOf(p); if(!S||tid==null||S.t!==tid)return false;
  const sy=stoveY(); if(S.y>sy||sy-S.y>1)return false; return (p.sal||0)*Math.max(1,p.cyrs||p.yrs||1)>=FACE_BIG; }
function tradeFacePop(p){ if(!p||p.foreign||plPopM(p)<FACE_POP)return false; for(const y of [G.year,G.year-1]){ const h=seasonTotal(p,y,'1군',true); if(h&&((h.pa||0)>=250||(h.outs||0)>=240))return true; } return false; }
function tradeFaceLv(p,tid){ if(!p||p.foreign||tid==null||WORLD_BUILD)return 0; return (tradeFaceNewFA(p,tid)?1:0)+(tradeFacePop(p)?1:0); }
/* 12-18 (cafe: with a real-based roster AI clubs swapped long-time franchise players, an ace and a young star all winter).
   The hard protection above counts only seasons played in this save (teamTenure skips imported lines), so a roster file's
   franchise players had none. "Club star" (간판) uses the club seasons franYrs counts (imported seasons and the file's
   tenure column included), the club's own ranks and fan popularity:
   - lv 2: 10+ club seasons and a top-6 player or top-3 salary, or 7+ club seasons and a top-3 player;
   - lv 1: 7+ seasons and top-6 / top-3 salary, 5+ seasons and top-3 / top-3 salary, the club's best two players (overall 60+),
     or a fan favourite (popularity 72+) among its top six.
   evalTrade (16_trade) asks a large premium when a club gives such a player away. Realistic exits lower it: the player asked
   out (29e, no premium), a rebuilding club selling a player of 30+ (x0.7), the last controlled season (x0.7).
   Same rule for every club, our club included when it is the one asked. Deterministic, no RNG, off while the world is built. */
const STAR_YRS=7;
function tradeStarRanks(tid){ const f=()=>{ const ds=domestic(tid).filter(q=>!q.ys), ov=new Map(), sal=new Map();
    [...ds].sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).forEach((q,i)=>ov.set(q.id,i)); [...ds].sort((a,b)=>(b.sal||0)-(a.sal||0)||a.id-b.id).forEach((q,i)=>sal.set(q.id,i)); return {ov,sal}; };
  const H=typeof tradeHoldState==='function'?tradeHoldState():null; if(!H)return f(); const M=H.star||(H.star=new Map()); let v=M.get(tid); if(!v){ v=f(); M.set(tid,v); } return v; }
function tradeStarLv(p,tid){ if(!p||p.foreign||p.ys||tid==null||p.team!==tid||WORLD_BUILD)return 0;
  const R=tradeStarRanks(tid), ro=R.ov.get(p.id)??99, rs=R.sal.get(p.id)??99, y=franYrs(p,tid);
  if(y>=10&&(ro<6||rs<3)||y>=STAR_YRS&&ro<3)return 2;
  if(y>=STAR_YRS&&(ro<6||rs<3)||y>=5&&(ro<3||rs<3)||ro<2&&ovr(p)>=60||ro<6&&plPopM(p)>=FACE_POP)return 1;
  return 0; }
/* the refusal reason shown on our trade screens (proposeTrade, three-way trades) */
function tradeStarWhy(name){ return name+' 선수는 구단 간판 선수라 내주기 어렵습니다. '; }
/* the share of the premium a club still asks: 0 when the player asked out, x0.7 for a rebuilding club's 30+ player, x0.7 in his last controlled season */
const STAR_REB=.7, STAR_LAST=.7;
function tradeStarK(p,t){ if(!p||!t)return 0; if(woActive(p,t.id))return 0; let k=1; if((planOf(t,true)==='build'||t.mode==='rebuild')&&p.age>=30)k*=STAR_REB; if(!p.extNext&&ctrlYears(p)<=1)k*=STAR_LAST; return k; }
/* Whether a club discusses a star at all this season (sponSeason: one answer for a winter and the season after it). Realistic exits open
   him more often: base 20% (lv 2: 8%), +25 for a rebuilding club's 30+ player, +25 in his last controlled season; always when he asked out.
   A shut star is not for sale at any price (evalTrade parts.starNo). One hash per season, club and player, no main RNG, like legOutOk (29f). */
function tradeStarShut(p,t){ if(!p||!t)return false; const lv=tradeStarLv(p,t.id); if(!lv||woActive(p,t.id))return false;
  let pct=lv>=2?8:20; if((planOf(t,true)==='build'||t.mode==='rebuild')&&p.age>=30)pct+=25; if(!p.extNext&&ctrlYears(p)<=1)pct+=25;
  return rngHash('starOpen',sponSeason(),t.id,p.id)%100>=pct; }
/* AI candidate order (06_ai_trades): a star his club would charge for goes after the other candidates, so a limited search is not spent on him */
function tradeStarLast(p,t){ return p&&t&&tradeStarLv(p,t.id)&&tradeStarK(p,t)>0?1:0; }
/* AI candidate searches skip a star his club will not discuss this season (no package can pass evalTrade) */
function tradeStarOff(p,t){ return !!p&&!!t&&tradeStarShut(p,t); }
/* the premium club t asks for sending star q away (0 for other players); v: his value to t ('out'), when the caller has it */
function tradeStarPrem(t,q,v){ if(!t||!q)return 0; const lv=tradeStarLv(q,t.id); if(!lv)return 0; const k=tradeStarK(q,t); if(!(k>0))return 0;
  return Math.max(2,v??tval(t,q,'out'),seasonWorth(projO(q,0)+seenDelta(t,q)))*(lv>=2?1.2:.7)*k; }
function tradeClubVeto(p){
  return {ok:false,msg:p.noTrade?('트레이드 불가로 지정된 선수입니다. '+p.name):clubLegend(p)?p.name+' 선수는 구단 레전드라 소속 구단이 트레이드하지 않습니다.':p.name+(leagueFace(p)?' 선수는 리그를 대표하는 구단 상징 선수라 문의조차 어렵습니다.':' 선수는 구단을 대표하는 선수라 소속 구단이 트레이드 대상에서 제외했습니다.')};
}
function tradeEligible(p,ctx){ const c=ctx||{}; if(!p)return false;
  if(c.tid!=null&&p.team!==c.tid)return false;
  if(c.foreign!==false&&p.foreign)return false;
  if(c.ys!==false&&p.ys)return false;
  if(c.joinY!==false&&p.joinY>G.year)return false;
  if(c.healthy!==false&&!healthy(p))return false;
  const nt=c.ntc===undefined?true:c.ntc; if(nt===true?hasNtc(p):nt!==false&&ntcFor(p,nt))return false;
  if(c.faLock!==false&&faLock(p))return false;
  if(tradeClubProtected(p)||p.stfOf)return false; /* 은퇴 후 스태프로 남기로 합의한 선수(01c_staff_offer) */
  if(sdLock(p))return false; /* 2차 드래프트 의무 미달: 규약상 트레이드 금지, 모든 경로 공통(카페 11-21) */
  const rc=c.recent===undefined?'tr':c.recent; if(rc==='tr'?recentTr(p):rc==='legacy'?recentTr(p,30):rc==='mv'&&mvRecent(p))return false;
  return true; }
/* 거래 뒤 정식 인원이 정원 안인지(evalTrade의 theirN). 이미 정원을 넘었거나(군 전역·드래프트 합류 등) 모자란 구단은 그 차이를 더 키우지만 않으면 된다: 71명인 구단이 4명을 받고 6명을 보내 69명이 되는 거래는 막지 않는다(카페 11-21 마스터쉐프). 모든 구단 같은 규칙 */
function tradeSizeOk(e){ const n0=e.theirN0??e.theirN; return (e.theirN>=ROSTER_MIN||e.theirN>=n0)&&(e.theirN<=ROSTER_MAX||e.theirN<=n0); }
/* 선수 nOut명을 보내고 nIn명을 받은 뒤 정원(ROSTER_MAX)을 넘지 않는지 */
function tradeRosterFits(tid,nOut,nIn){ return rosterN(tid)-nOut+nIn<=ROSTER_MAX; }

/* 거래 적법성. deal: {from, to, give(from이 보냄), get(to가 보냄), cash(from이 to에게, 음수면 반대), pk}
 ctx.path: 'user'(우리 제안: from=우리 구단, ctx.budget이면 구단주·상한 결재까지) · 'offer'(받은 제안: from=우리 구단, to=제안 구단, ctx.strict) · 'ai'(AI끼리: from=사는 구단 A, to=파는 구단 B)
 돌려주는 값은 경로가 예전에 돌려주던 모양 그대로다(user: {ok,msg,...}, offer: {ok,msg}, ai: {ok,a,b}) */
const TRADE_RULES={
  user:['recent','sd2','open','empty','faLock','own','ys','ntcOut','ntcIn','cashMax','cashInNoGive','cashTheirs','cashOutNoGet','cashMine','foreign','pk','cool','budget','owner','cap'],
  offer:['recentOffer','sd2','coolOffer','faLock','ntcOut','ntcIn','exists','own','ys','cashParse','cashInt','cashMine','cashTheirs','pk','eval','size','capHard','value'],
  ai:['distinct','eligible','cashMax','cashAi','pkAi','coolAi','ntcAi','evalTo','ownerAi','capAi','evalFrom'],
  /* AI offer to our club (09 outgoingOfferAccepted): the same gates as an AI-AI deal, but our side is a person who answers the offer, so it has to look fair
     by our club value (evalToFair, the .97 band aiOfferFrom searches) instead of clearing the AI negotiating premium (evalTo need), which no offer in that band could */
  aiOffer:['distinct','eligible','cashMax','cashAi','pkAi','coolAi','ntcAi','evalToFair','ownerAi','capAi','evalFrom']
};
const TRADE_RULE={
  recent:d=>{ const msg=tradeRecentMsg([...d.give,...d.get]); if(msg)return {ok:false,msg}; },
  recentOffer:(d,c)=>{ const msg=tradeRecentMsg([...(d.get||[]),...(d.give||[])],c.search?30:undefined); if(msg)return {ok:false,msg}; },
  sd2:d=>{ const msg=sdLockMsg([...(d.give||[]),...(d.get||[])]); if(msg)return {ok:false,msg}; },
  open:()=>{ if(!tradeOpen())return {ok:false,msg:'트레이드 마감(7월 31일)이 지났습니다. 포스트시즌이 끝난 뒤 다시 할 수 있습니다.'}; },
  empty:d=>{ if(!d.give.length&&!d.get.length)return {ok:false,msg:'주고받을 선수를 골라 주세요.'}; },
  faLock:d=>{ const m=faLockMsg([...(d.give||[]),...(d.get||[])]); if(m)return {ok:false,msg:m}; },
  exists:d=>{ if([...d.get,...d.give].some(id=>!G.players[id]))return {ok:false,msg:'선수 상황이 바뀌어 성사되지 않았습니다.'}; },
  own:(d,c)=>{ const off=c.path==='offer', bad=(ids,tid)=>ids.some(id=>!G.players[id]||G.players[id].team!==tid);
    if(off?bad(d.get,d.to)||bad(d.give,d.from):bad(d.give,d.from)||bad(d.get,d.to))return {ok:false,msg:off?'선수 상황이 바뀌어 성사되지 않았습니다.':'선수 소속이 바뀌었습니다. 목록을 다시 확인하세요.'}; }, /* 우리 선수만 보내고 그 구단 선수만 받는다 */
  ntcOut:(d,c)=>{ const nt=ntcOfFor(d.give,d.to); if(!nt)return; if(c.path==='offer')return {ok:false,msg:`${nt.name}은(는) 트레이드 거부권이 있어 보낼 수 없습니다. 선수에게 ${tshort(d.to)}행 동의를 구할 수 있습니다.`};
    return {ok:false,ntc:nt.id,msg:`${nt.name}은(는) 계약서에 트레이드 거부권이 있어 동의 없이 보낼 수 없습니다(${nt.ntc}년까지). 선수에게 ${tshort(d.to)}행 동의를 구할 수 있습니다.`}; },
  ntcIn:(d,c)=>{ const ask=c.path==='user'&&c.ntcAsk!==false; const nt=d.get.map(id=>G.players[id]).find(p=>p&&(ask?!ntcAskable(p,d.from):ntcFor(p,d.from))); if(!nt)return; if(ask)return {ok:false,msg:`${tname(d.to)} ${nt.name}은(는) 트레이드 거부권으로 ${dmd(nt.ntcAsk[d.from])}에 ${tshort(d.from)}행을 거절했습니다. 30일 뒤 다시 물을 수 있습니다.`};
    return {ok:false,msg:c.path==='offer'?`${tname(d.to)} ${nt.name}은(는) 트레이드 거부권이 있어 데려올 수 없습니다.`:`${tname(d.to)} ${nt.name}은(는) 계약서에 트레이드 거부권이 있어 선수 동의 없이 데려올 수 없습니다(${nt.ntc}년까지).`}; }, /* AI 구단끼리처럼(27 aiTradeFinal) 우리 제안도 상대 구단이 자기 선수에게 우리 구단행 동의를 묻는다: 제안 단계는 물어볼 수 있는 선수까지, 동의는 proposeTrade가 묻는다(조항 감사 11-25 동등) */
  cashMax:(d,c,x)=>{ if(Math.abs(x.cash)>3000)return c.path==='ai'?{ok:false}:{ok:false,msg:'현금은 한 번에 30억 원까지 주고받을 수 있습니다.'}; },
  cashInNoGive:(d,c,x)=>{ if(x.cash<0&&!d.give.length)return {ok:false,msg:'선수를 보내지 않고 현금만 받는 거래는 할 수 없습니다.'}; },
  cashOutNoGet:(d,c,x)=>{ if(x.cash>0&&!d.get.length)return {ok:false,msg:'현금만 주고 선수를 받지 않는 거래는 할 수 없습니다.'}; },
  cashTheirs:(d,c,x)=>{ const t=team(d.to);
    const short=tradeFundsShort(d.to,d.get,d.give,-(x.cash||0)); if(short)return {ok:false,msg:`${tshort(d.to)}의 이적자금이 부족합니다.`};
    if(x.cash<0&&(t.cash||0)<-x.cash) /* 19d: the paying club needs the cash on hand and the 영입 예산 */return {ok:false,msg:c.path==='offer'?'상대 구단의 트레이드 현금 여유가 부족합니다.':`${tname(d.to)}은(는) 그만한 현금 여유가 없습니다(보유 ${money(Math.max(0,t.cash||0))}).`}; },
  cashMine:(d,c,x)=>{ if(b3Of(G.user))return tradeFundsShort(G.user,d.give,d.get,x.cash||0); if(!(x.cash>0))return; const myC=signFunds(G.user); /* 19d: trade cash comes out of the 영입 예산 */ if(myC>=x.cash)return;
    return {ok:false,msg:c.path==='offer'?'우리 구단의 트레이드 현금 여유가 부족합니다.':`우리 구단 영입 예산 남은 돈(앞선 거래 약정분 제외) ${money(Math.max(0,myC))}이 얹을 현금 ${money(x.cash)}보다 적습니다.`}; },
  cashParse:(d,c,x)=>{ x.cash=d.cash==null?0:+d.cash; x.pk=pkNorm(d.pk); }, /* 받은 제안은 저장된 조건을 여기서 읽는다(간격 검사는 저장된 값 그대로) */
  cashInt:(d,c,x)=>{ if(!Number.isSafeInteger(x.cash)||Math.abs(x.cash)>3000)return {ok:false,msg:'현금 조건이 올바르지 않습니다(최대 30억 원).'}; },
  cashAi:(d,c,x)=>{ const A=team(d.from), B=team(d.to); /* ownerAi checks this year's combined payroll and cash for each side. */ if((x.cash>0&&(!d.get.length||x.cash>(A.cash||0)-aiCashBuf(A,B)))||(x.cash<0&&(!d.give.length||-x.cash>(B.cash||0)-aiCashBuf(B,A))))return {ok:false}; },
  ys:(d,c,x)=>{ const me=ysRoomPlan(d.from,d.give,d.get), th=ysRoomPlan(d.to,d.get,d.give); /* development players may be traded within the receiver's limit (cafe 11-22). Cafe 11-25: the receiver makes room (register/release its own lowest-value development players, ysRoomPlan) - the AI does it as part of accepting, the user only after confirming (c.ysMine). Same plan for both */
    if(me.need){ if(!(c.ysMine&&me.ok))return {ok:false,ysRoom:me.ok?me:null,msg:ysBlockMsg(me,d.from,c)}; x.ysMe=me; }
    if(th.need){ if(!th.ok)return {ok:false,msg:ysBlockMsg(th,d.from,c)}; x.ysTh=th; } },
  foreign:d=>{ if([...d.give,...d.get].some(id=>G.players[id].foreign))return {ok:false,msg:'외국인 선수는 트레이드할 수 없습니다.'}; },
  pk:(d,c,x)=>{ const pe=pkCheck(d.to,d.give,d.get,x.pk); if(pe)return {ok:false,msg:pe}; },
  cool:(d,c,x)=>{ const t=team(d.to), gmn=`${tfull(t)} ${gmOf(d.to).name} 단장`; const cd=tradeCool(d.to,d.get,x.cash,x.pk); if(cd)return {ok:false,cool:true,msg:cd.cap?`${gmn}: 올해 귀 구단과는 벌써 ${cd.n}번 거래했습니다. 팬 여론도 있고, 받은 선수들이 적응하는 것부터 봐야 합니다. 내년에 다시 이야기합시다.`:`${gmn}: 지난번 거래(${dsh(cd.d)}) 뒤 여론과 받은 선수들이 자리 잡는 걸 먼저 보겠습니다. ${dsh(cd.until)}부터 다시 이야기합시다.`}; },
  coolOffer:d=>{ const cd=tradeCool(d.to,d.get,d.cash||0,d.pk); if(cd)return {ok:false,msg:'최근 거래 횟수 또는 거래 간격 제한으로 지금은 거래할 수 없습니다.'}; },
  budget:(d,c)=>{ if(!c.budget)return {ok:true}; },
  owner:(d,c,x)=>{ const oc0=tradeOwnerCheck(d.give,d.get,x.cash); x.oc0=oc0; if(oc0&&!oc0.ok)return {ok:false,owner:true,msg:oc0.msg}; },
  cap:(d,c,x)=>{ const cc0=tradeCapCheck(d.give,d.get); x.cc0=cc0; if(cc0&&!cc0.ok)return {ok:false,owner:true,msg:cc0.msg}; x.res={ok:true,oc0:x.oc0,cc0}; },
  eval:(d,c,x)=>{ x.ev=evalTrade(d.to,d.give,d.get,x.cash,x.pk); },
  size:(d,c,x)=>{ if(!tradeSizeOk(x.ev))return {ok:false,msg:`${tfull(team(d.to))} 로스터 사정이 바뀌어 성사되지 않았습니다(정식 ${x.ev.theirN}명).`}; },
  capHard:(d,c,x)=>{ if(x.ev.capT&&x.ev.capT.hard)return {ok:false,msg:`${tfull(team(d.to))} 단장: 그사이 연봉 사정이 바뀌어 구단주가 허락하는 한도를 넘게 됐습니다. 이 제안을 지킬 수 없습니다.`}; }, /* 소프트캡(13_roster aiCapTake): 한도 안이면 세금만큼 값으로 따진다(evalTrade) */
  value:(d,c,x)=>{ if(c.keep)return; /* 카페 11-20: 보낸 제안은 오가는 선수가 실제로 바뀌지 않으면 기한까지 지킨다(09_stoveleague offerMoved) */ const ev=x.ev, tol=c.strict?0:Math.max(1.5,ev.outV)*.15; if(!ev.ok&&((ev.dom&&ev.dom.refuse)||ev.gain<ev.need-tol))return {ok:false,msg:`${tfull(team(d.to))} 단장: 다시 따져 보니 이 조건으로는 어렵겠습니다.`}; }, /* 공략 방지: AI 제안도 직접 협상과 같은 값(evalTrade)으로 판정. strict: 제안을 만들 때는 evalTrade가 받아들이는 조건만, 수락할 때는 역제안과 같은 여유(.15) */
  distinct:d=>{ if(d.from===d.to||new Set(d.give).size!==d.give.length||new Set(d.get).size!==d.get.length)return {ok:false}; },
  eligible:(d,c)=>{ const ok=(ids,tid)=>ids.every(id=>tradeEligible(G.players[id],{tid,ntc:false,recent:c?.legacyRecent?'legacy':'tr'})); if(!ok(d.give,d.from)||!ok(d.get,d.to))return {ok:false}; }, /* 거부권은 아래 ntcAi(우리와 같은 동의 절차) */
  pkAi:(d,c,x)=>{ if(pkCheck(d.to,d.give,d.get,x.pk,d.from))return {ok:false}; },
  coolAi:(d,c,x)=>{ if(tradeCool(d.to,d.get,x.cash,x.pk,d.from))return {ok:false}; }, /* 거래 간격·같은 구단 한도: 우리 구단과 같은 함수(사는 쪽 기준, 급매 예외·맞대결 예외도 같게) */
  ntcAi:(d,c)=>{ const bad=(ids,to)=>ids.some(id=>{ const p=G.players[id]; return c.ntcAsk?!ntcAskable(p,to):ntcFor(p,to); }); if(bad(d.give,d.to)||bad(d.get,d.from))return {ok:false}; }, /* 후보를 고를 때(ntcAsk)는 물어볼 수 있는 선수까지, 최종 확인은 동의가 있어야 */
  ownerAi:(d,c,x)=>{ const oA=tradeOwnerCheck(d.give,d.get,x.cash,false,d.from), oB=tradeOwnerCheck(d.get,d.give,-x.cash,false,d.to); if((oA&&!oA.ok)||(oB&&!oB.ok))return {ok:false,b:x.b}; x.ocA=oA; x.ocB=oB; },
  capAi:(d,c,x)=>{ const cA=tradeCapCheck(d.give,d.get,d.from), cB=tradeCapCheck(d.get,d.give,d.to); if((cA&&!cA.ok)||(cB&&!cB.ok))return {ok:false,b:x.b}; x.ccA=cA; x.ccB=cB; },
  evalToFair:(d,c,x)=>{ const b=evalTrade(d.to,d.give,d.get,x.cash,x.pk,d.from); x.b=b; if(!tradeSizeOk(b)||(b.dom&&b.dom.refuse)||!(b.inV>=Math.max(0,b.outV)*.97))return {ok:false,b}; },
  evalTo:(d,c,x)=>{ const b=evalTrade(d.to,d.give,d.get,x.cash,x.pk,d.from); x.b=b; if(!b.ok||!tradeSizeOk(b))return {ok:false,b}; },
  evalFrom:(d,c,x)=>{ const a=evalTrade(d.from,d.get,d.give,-x.cash,{y:x.pk.y,give:x.pk.get,get:x.pk.give},d.to); return {ok:!!(a.ok&&tradeSizeOk(a)),a,b:x.b,ocA:x.ocA,ocB:x.ocB,ccA:x.ccA,ccB:x.ccB}; }
};
/* AI끼리 거래가 성사되면 결재 대가를 우리 구단과 같게(예산 초과 승인 신뢰 -2, 상한 초과 결재 신뢰 -1~3) */
function tradeApproveAI(e,A,B){ if(!e)return; if(e.ocA&&e.ocA.ok&&e.ocA.over>0)tradeOwnerOk(e.ocA,A); if(e.ocB&&e.ocB.ok&&e.ocB.over>0)tradeOwnerOk(e.ocB,B); if(e.ccA&&e.ccA.ok)capOwnerOk(e.ccA,'트레이드',A); if(e.ccB&&e.ccB.ok)capOwnerOk(e.ccB,'트레이드',B); }
function tradeLegal(deal,ctx){ const c=ctx||{}, x={cash:deal.cash,pk:deal.pk,res:{ok:true}};
  // A GM can proactively offer their own icon. Incoming and AI deals protect both sides.
  for(const id of [...(deal.give||[]),...(deal.get||[])]){
    const p=G.players[id];
    if(p&&(c.path!=='user'||p.team!==G.user)&&tradeClubProtected(p))return tradeClubVeto(p);
  }
  for(const k of TRADE_RULES[c.path]){ const r=TRADE_RULE[k](deal,c,x); if(r)return ysRoomAttach(r,x); }
  return ysRoomAttach(x.res,x); }
const ysRoomAttach=(r,x)=>r&&r.ok&&(x.ysMe||x.ysTh)?{...r,ysMe:x.ysMe,ysTh:x.ysTh}:r; /* 거래가 성사될 때 실행할 육성 자리 만들기 계획(proposeTrade·answerOffer) */

/* ===== 육성선수 자리 만들기(카페 11-25 마스터쉐프) =====
 KBO처럼 육성선수를 받는 구단은 자리가 있거나 자리를 만든다. 받는 쪽(tid)이 out을 보내고 in을 받은 뒤 육성선수가 한도(이미 넘었으면 지금 인원)를 넘으면,
 자기 육성선수(보내는 선수·입단 전 신인·외국인 제외) 중 가치(keepScore)가 높은 선수부터 정식 등록(fromYS와 같은 시기·정원 조건)하고, 모자라면 가치가 낮은 선수부터 방출한다.
 YS_ROOM_MAX명까지만 정리한다(그보다 많으면 거래를 막고 무엇을 바꿀지 알려 준다). 사람·AI 같은 계획, 난수 없음. AI는 받아들이면서 바로 하고, 우리 구단은 확인한 뒤에만 한다 */
const YS_ROOM_MAX=2;
const ysInL=ids=>(ids||[]).map(id=>G.players[id]).filter(q=>q&&q.ys&&!milServing(q));
function ysRegOpen(){ return !(period()==='season'&&G.day<KD(5,1))&&period()!=='post'&&!preSettle(); }
function ysRoomPlan(tid,out,inn){ out=out||[]; inn=inn||[]; const yo=ysInL(out).length, inY=ysInL(inn), n0=ysN(tid), after=n0-yo+inY.length;
  const need=inY.length>yo?Math.max(0,after-Math.max(YS_MAX,n0)):0; const P={tid,n0,after,need,inYs:inY.map(p=>p.id),outYs:ysInL(out).map(p=>p.id),reg:[],rel:[],ok:true}; if(!need)return P;
  const C=ysList(tid).filter(p=>!p.foreign&&!out.includes(p.id)&&!(p.joinY>G.year)).sort((a,b)=>keepScore(b)-keepScore(a)||a.id-b.id);
  const cnt=ids=>ids.filter(id=>{ const q=G.players[id]; return q&&tradeCntN(id); }).length; const regRoom=ysRegOpen()?Math.max(0,ROSTER_MAX-(rosterN(tid)-cnt(out)+cnt(inn))):0;
  const nReg=Math.min(need,regRoom,C.length); P.reg=C.slice(0,nReg).map(p=>p.id); P.rel=C.slice(nReg).reverse().slice(0,need-nReg).map(p=>p.id);
  P.ok=need<=YS_ROOM_MAX&&P.reg.length+P.rel.length===need; return P; }
/* 계획 설명: "KIA이(가) 육성선수 1명을 정리하고 받습니다(홍길동 방출)" */
function ysRoomTxt(P){ if(!P||!P.need)return ''; const nm=ids=>ids.map(id=>G.players[id]?G.players[id].name:'?').join(', ');
  const how=[P.reg.length?`${nm(P.reg)} 정식 등록`:'',P.rel.length?`${nm(P.rel)} 방출`:''].filter(Boolean).join(', ');
  return `${P.tid===G.user?'우리 구단':tshort(P.tid)}이(가) 육성선수 ${P.need}명을 정리하고 받습니다(${how}).`; }
/* 막힐 때: 어느 선수가 육성선수인지, 지금 몇 명인지, 무엇을 바꾸면 되는지 */
function ysBlockMsg(P,from,c){ const nm=ids=>ids.map(id=>G.players[id]?G.players[id].name:'?').join(', '), mine=P.tid===from;
  const head=`${mine?'우리':tshort(P.tid)} 육성선수가 ${YS_MAX}명을 넘게 됩니다(지금 ${P.n0}/${YS_MAX}명 → ${P.after}명).`;
  if(mine)return `${head} 받는 ${nm(P.inYs)}은(는) 육성선수입니다 — 빼거나, 우리 육성선수 ${P.need}명을 먼저 정리(정식 등록·방출)하세요.${P.ok&&c&&c.path==='user'?' 트레이드 화면에서 정리하고 제안할 수도 있습니다.':''}`;
  return `${head} 보내는 ${nm(P.inYs)}은(는) 육성선수입니다 — 정식 등록 후 보내거나 빼세요.${P.need>YS_ROOM_MAX?` (${tshort(P.tid)}은(는) 한 번에 ${YS_ROOM_MAX}명까지만 정리합니다)`:''}`; }
/* 거래가 성사될 때 계획대로 정리한다. 우리 구단은 일반 방출(releasePlayer: 정산·웨이버)과 정식 등록 기록, AI는 겨울 정리(aiYsPrune·trimRoster)와 같은 방출 */
function ysRoomApply(P){ if(!P||!P.need||!P.ok)return; withRng(rngHash('ysRoom',G.year,G.day,P.tid,...P.reg,...P.rel),()=>ysRoomApply0(P)); } /* 방출 경로(웨이버·소식)가 쓰는 난수는 따로: 본게임 난수 흐름은 그대로 */
function ysRoomApply0(P){ const me=P.tid===G.user;
  for(const id of P.reg){ const p=G.players[id]; if(!p||p.team!==P.tid||!p.ys)continue; ysUnset(p); story(p,`${tname(P.tid)} 정식 선수 등록(트레이드로 육성선수 자리 정리)`,'move'); if(me)addLog(`${p.name}을(를) 정식 선수로 등록했습니다(트레이드로 받는 육성선수 자리).`); }
  for(const id of P.rel){ const p=G.players[id]; if(!p||p.team!==P.tid||!p.ys)continue; if(me){ releasePlayer(id); continue; }
    const cst=relCost(p).tot; if(cst>0)ledger(P.tid,'rel',cst); if(relGoFree(p))toFree(p,`${tname(P.tid)}에서 방출(트레이드로 육성선수 자리 정리)`,cst); else retireOut(p,`${tname(P.tid)}에서 방출된 뒤 은퇴`); } }
