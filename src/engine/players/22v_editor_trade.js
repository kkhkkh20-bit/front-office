/* ===== Editor forced trade (owner 12-16: "any club's players for any club's players") =====
 - Editor only (edrWhy: 쉬움·보통, never 어려움). Any two clubs, AI-AI included. Each side sends 0..EDTR_MAX players (1군·2군·육성);
   at least one player moves. Optional cash (a -> b positive) and next/following draft picks (pkHeldF keys, the normal pick-trade keys).
 - Forced: no consent, valuation, deadline, re-trade lock, NTC, legend/franchise protection, owner approval or negotiation slots.
   Kept (structure, same as the editor move edrMoveWhy): no imports (quota), no draft-pool players, no overseas/retiring/waiver states,
   no pre-join rookies; receiving club may not grow past ROSTER_MAX (정식) or YS_MAX (육성); a club keeps EDR_KEEP_B batters / EDR_KEEP_P pitchers.
 - Bookkeeping is the normal trade's: tradeTerms (contract transfer, 30-day re-trade lock), team change, story, leaveSweep, lineup sweep,
   tradeSnap, mvTr + mvLog('트레이드') (salary split, 1군 entry cleared -> new club re-registers by the normal entry rule, acquisition stamp,
   move log), tradeCashPay, trade record (G.trades for our club, G.lgTrades + lgTrCap for AI-AI) with ed:1 and the '에디터 트레이드' tag.
 - No side effects of a real deal: no fan backlash (frBacklash, prTrade, pick fan hit), no GM/club relation (t.rel, relTradeLog,
   season-end loss reveal: revealed:true), no player-GM relation or rivalry heat (MV_QUIET in mvLog), no manager reaction, no churn, no interview.
 - markEdited('roster') via edrCommit. Runs inside edrRun (withRng side stream): the main R() is never drawn. */
const EDTR_MAX=20, EDTR_CASH_MAX=30000; /* 300억(백만원 단위) */
const edtrUser=()=>G.unemp||G.user==null||!G.teams[G.user]?null:G.user;
function edtrMoveWhy(p,tid){ if(!p)return '선수를 찾을 수 없습니다.'; if(p.team!==tid)return `${p.name}: ${tnick(tid)} 소속이 아닙니다. 목록을 다시 확인하세요.`;
  if(p.foreign)return `${p.name}: 외국인 선수는 옮길 수 없습니다(보유 한도 규칙).`; if(p.prospect||p.fdPool)return `${p.name}: 드래프트 대상 선수는 옮길 수 없습니다.`;
  if(p.joinY>G.year)return `${p.name}: 입단 전 신인은 옮길 수 없습니다.`;
  if(p.ovsWait||p.retAsk||p.wv)return `${p.name}: 지금 상태(해외 진출·은퇴 의사·웨이버)에서는 옮길 수 없습니다.`;
  if(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id))return `${p.name}: FA 시장에 나온 선수는 옮길 수 없습니다.`; return ''; }
const edtrIds=L=>[...new Set((Array.isArray(L)?L:[]).map(Number).filter(Number.isFinite))];
function edtrNorm(spec){ const s=spec||{}; return {a:+s.a,b:+s.b,ga:edtrIds(s.ga),gb:edtrIds(s.gb),cash:Math.round(+s.cash||0),pa:[...new Set((s.pa||[]).map(String))],pb:[...new Set((s.pb||[]).map(String))]}; }
/* per club: counts before/after (정식·육성·야수·투수) and salary in/out. Read-only */
function edtrClub(tid,out,inn){ const P=id=>G.players[id], O=new Set(out), L=playersOf(tid).filter(q=>!q.ys), Lin=inn.map(P).filter(q=>q&&!q.ys);
  const after=L.filter(q=>!O.has(q.id)).concat(Lin), cnt=(arr,pit)=>arr.filter(q=>!!q.isP===pit).length;
  const n0=rosterN(tid), n1=n0-out.filter(tradeCntN).length+inn.filter(tradeCntN).length, ys0=ysN(tid), yin=inn.map(P).filter(q=>q&&q.ys&&!milServing(q)).length, yout=out.map(P).filter(q=>q&&q.ys&&!milServing(q)).length;
  const sal=ids=>sum(ids.map(id=>(P(id)&&P(id).sal)||0)), dom=ids=>ids.filter(id=>P(id)&&!P(id).foreign);
  let cap=null; try{ const ci=capInfo(tid); cap={pay:ci.pay,cap:ci.cap,after:ci.pay-sal(dom(out))+sal(dom(inn))}; }catch(e){}
  return {tid,n0,n1,ys0,ys1:ys0-yout+yin,b0:cnt(L,false),b1:cnt(after,false),p0:cnt(L,true),p1:cnt(after,true),salIn:sal(inn),salOut:sal(out),cap}; }
/* validation + summary. Never changes the game. {err} or {S, clubs:{a,b}, warn:[]} */
function edtrCheck(spec){ const why=edrWhy(); if(why)return {err:why}; const S=edtrNorm(spec), T=G.teams;
  if(!(S.a>=0&&S.b>=0)||!T[S.a]||!T[S.b])return {err:'두 구단을 골라 주세요.'}; if(S.a===S.b)return {err:'서로 다른 두 구단을 골라 주세요.'};
  if(!S.ga.length&&!S.gb.length)return {err:'옮길 선수를 한 명 이상 골라 주세요.'};
  if(S.ga.length>EDTR_MAX||S.gb.length>EDTR_MAX)return {err:`한쪽에서 ${EDTR_MAX}명까지 보낼 수 있습니다.`};
  for(const [L,t] of [[S.ga,S.a],[S.gb,S.b]])for(const id of L){ const e=edtrMoveWhy(G.players[id],t); if(e)return {err:e}; }
  if(!Number.isSafeInteger(S.cash)||Math.abs(S.cash)>EDTR_CASH_MAX)return {err:`현금은 ${money(EDTR_CASH_MAX)}까지 넣을 수 있습니다.`};
  for(const [L,t] of [[S.pa,S.a],[S.pb,S.b]]){ const H=new Set(pkHeldF(t)); for(const k of L)if(!H.has(k))return {err:`${tnick(t)}이(가) 가진 지명권이 아닙니다: ${(()=>{ try{ return pkName(k); }catch(e){ return k; } })()}`}; }
  const A=edtrClub(S.a,S.ga,S.gb), B=edtrClub(S.b,S.gb,S.ga), warn=[];
  for(const c of [A,B]){ const nk=tnick(c.tid);
    if(c.n1>ROSTER_MAX&&c.n1>c.n0)return {err:`${nk} 정식 선수가 ${ROSTER_MAX}명을 넘게 됩니다(${c.n0}명 → ${c.n1}명). 받는 선수를 줄이거나 보내는 선수를 늘려 주세요.`};
    if(c.ys1>YS_MAX&&c.ys1>c.ys0)return {err:`${nk} 육성선수가 ${YS_MAX}명을 넘게 됩니다(${c.ys0}명 → ${c.ys1}명).`};
    if(c.b1<EDR_KEEP_B&&c.b1<c.b0)return {err:`${nk}에 야수가 ${c.b1}명만 남게 됩니다. 구단마다 야수 ${EDR_KEEP_B}명·투수 ${EDR_KEEP_P}명 이상(2군 포함, 육성 제외)이 있어야 경기를 치를 수 있습니다.`};
    if(c.p1<EDR_KEEP_P&&c.p1<c.p0)return {err:`${nk}에 투수가 ${c.p1}명만 남게 됩니다. 구단마다 야수 ${EDR_KEEP_B}명·투수 ${EDR_KEEP_P}명 이상(2군 포함, 육성 제외)이 있어야 경기를 치를 수 있습니다.`};
    if(c.cap&&c.cap.after>c.cap.cap&&c.cap.after>c.cap.pay)warn.push(`${nk} 국내 선수 연봉 총액이 샐러리캡 ${money(c.cap.cap)}을(를) ${money(c.cap.after-c.cap.cap)} 넘습니다.`);
    if(c.n1>ROSTER_MAX)warn.push(`${nk} 정식 선수가 이미 ${ROSTER_MAX}명을 넘어 있습니다(${c.n1}명).`); }
  return {S,clubs:{[S.a]:A,[S.b]:B},warn}; }
/* pkSet without the fan hit of a real top-pick deal */
function edtrPkSet(k,to){ const {rd,o,y}=pkParse(k); G.pkOwn=G.pkOwn||{}; if(to===o)delete G.pkOwn[y+':'+rd+':'+o]; else G.pkOwn[y+':'+rd+':'+o]=to; }
function edtrExec(spec){ const c=edtrCheck(spec); if(c.err)return {err:c.err}; const S=c.S, A=S.a, B=S.b, P=id=>G.players[id], ids=[...S.ga,...S.gb], U=edtrUser();
  const nm=L=>L.map(id=>P(id).name), pkN=L=>L.map(pkName), na=nm(S.ga), nb=nm(S.gb), ka=pkN(S.pa), kb=pkN(S.pb);
  const side=(names,picks,cash)=>[...names,...picks.map(x=>'지명권 '+x),...(cash>0?['현금 '+money(cash)]:[])];
  const toB=side(na,ka,S.cash), toA=side(nb,kb,-S.cash);
  const txt=`에디터 트레이드: ${tnick(A)} ${toB.join(', ')||'없음'} ↔ ${tnick(B)} ${toA.join(', ')||'없음'}`;
  edrRun('edtr:'+A+':'+B+':'+ids.join('.'),()=>{ const snap=tradeSnap(ids), tr=mvTr();
    const move=(L,to)=>L.forEach(id=>{ const p=P(id); tradeTerms(p,to); p.team=to; story(p,`에디터 트레이드로 ${tname(to)} 이적`,'move'); delete p.aiListed; delete p.aiWhy; delete p.aiUrg; });
    move(S.ga,B); move(S.gb,A); try{ leaveSweep(); }catch(e){}
    if(G.lineup)for(const k in G.lineup)if(ids.includes(G.lineup[k]))delete G.lineup[k];
    if(S.cash>0)tradeCashPay(A,B,S.cash); else if(S.cash<0)tradeCashPay(B,A,-S.cash);
    S.pa.forEach(k=>edtrPkSet(k,B)); S.pb.forEach(k=>edtrPkSet(k,A));
    if(U!=null&&(A===U||B===U)){ const me=A===U, oth=me?B:A, go=me?S.ga:S.gb, gi=me?S.gb:S.ga, pg=me?S.pa:S.pb, pr=me?S.pb:S.pa, cu=me?S.cash:-S.cash;
      const T={y:G.year,d:G.day,with:oth,gw:(team(oth).gm||{}).id,give:nm(go),get:nm(gi),diff:0,revealed:true,gi:[...gi],go:[...go],snap,grade:null,me:U,own:0,ed:1,...(cu?{cash:cu}:{})};
      if(pg.length||pr.length){ T.pk={give:pkN(pg),get:pkN(pr)}; T.pkk={y:pkYear(),give:[...pg],get:[...pr]}; }
      (G.trades=G.trades||[]).push(T); }
    else (G.lgTrades=G.lgTrades||[]).unshift({y:G.year,d:G.day,a:A,b:B,ga:(team(A).gm||{}).id,gb:(team(B).gm||{}).id,ag:[...S.gb],bg:[...S.ga],an:toA,bn:toB,snap,tr,ed:1,...(S.cash>0?{cash:S.cash}:{}),...(S.pa.length?{pk:[...S.pa],pky:pkYear()}:{})});
    const ex=S.cash||S.pa.length||S.pb.length?mvTradeNote(A,B,S.cash,{give:S.pa,get:S.pb}):'', note='에디터 트레이드'+(ex?' · '+ex:'');
    MV_QUIET++; try{ S.ga.forEach(id=>mvLog('트레이드',P(id),A,B,note,0,tr)); S.gb.forEach(id=>mvLog('트레이드',P(id),B,A,note,0,tr)); } finally{ MV_QUIET--; }
    lgTrCap();
    wire('트레이드',`[에디터 트레이드] ${tshort(A)}–${tshort(B)}: ${tshort(B)}행 ${toB.join(', ')||'없음'} / ${tshort(A)}행 ${toA.join(', ')||'없음'}`,{tid:U!=null&&(A===U||B===U)?U:A,ref:ids[0]});
    if(U!=null&&(A===U||B===U))addLog(txt); });
  edrCommit('roster',txt,true); return {ok:true,txt,warn:c.warn}; }
