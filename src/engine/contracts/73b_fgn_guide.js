/* fgn-guide 12-12 (owner played the November start: agent offers came late, no deadline was visible, the 3-per-window inquiry limit was hidden).
   Rules here are the ones the game already enforces (docs/claude/fgn-guide-1212.md table):
     market opens Dec 1 (foreignOpen) · re-sign talks Dec 1 ~ Jan 31 (contractStart / confirmContracts) · spring camp starts Jan 25 (G.cal.camp;
     a later signing gets camp growth only for the days he attends, campAttendanceFraction) · in-season registration/replacement until Aug 15 (foreignDL,
     F_REPL_MAX 2 regular + ASIA_REPL_MAX 1) · overseas inquiries OVQ.per (3) per window (ovqKey: winter market / in-season window).
   1) fgnCal(): the calendar the foreign screen draws. Pure.
   2) Early agent offers: Nov 15 / 22 / 29 each bring FGE.n agency candidates (same fCandNew generator as the Dec 1 fill, seeded withRng, no main R).
      They are flagged fge until the market opens: refreshFMarket and scoutFindWeek do not count them, so every main draw is as before. On Dec 1, after
      contractStart's refill, the same number of freshly drawn candidates goes back to the overseas pool (fgnEarlySwap): the market count after Dec 1 and the
      winter total stay those of main, only part of the Dec 1 batch is seen two weeks earlier. Nobody can sign before Dec 1 (market closed for every club).
   3) Inbox alerts for the user club, each once per cycle (G.fgAl): market open, weekly agent-offer bundle (Nov 15 ~ Mar 1), camp -14 days with an empty
      slot, replacement deadline -7 days. Mail only, no RNG.
   Never during world build. */
const FGE={m:11,d:15,n:6,wk:3}, FGE_ID0=7000000; /* early offers use their own id range (like AM_DEP_ID0) so G.nextId, and every id-keyed draw after them, stays as in main */
/* foreign cycle = the season the winter prepares for: Nov~Mar before season cy, then the season itself until Aug 15 */
function fgnCy(){ const per=period(); return per==='off'||per==='post'?G.year+1:G.year; }
function fgnCal(){ const cy=fgnCy(), w=cy-1, C=G.cal&&G.cal.y===cy?G.cal:null;
  return [
    {k:'eo',d:dnum(w,FGE.m,FGE.d),l:'에이전트 제안',s:'제안',fut:'에이전트 제안 후보가 매주 시장에 나옵니다. 12월 1일 전에는 보고 관찰 명단에 올릴 수 있습니다.',now:'에이전트 제안 후보가 매주 시장에 나옵니다. 지금은 보고 관찰 명단에 올릴 수 있고, 계약 협상은 12월 1일부터입니다.'},
    {k:'open',d:dnum(w,12,1),l:'시장 개장',s:'개장',fut:'외국인 재계약 협상과 새 영입 협상이 시작됩니다. 해외 영입 문의는 겨울 시장 동안 3번까지입니다.',now:'외국인 재계약 협상과 새 영입 협상을 할 수 있습니다. 해외 영입 문의는 이번 겨울 시장 동안 3번까지입니다.'},
    {k:'camp',d:C?C.camp:dnum(cy,1,25),l:'캠프 합류',s:'캠프',fut:'스프링캠프가 시작됩니다. 그 전에 계약한 선수는 캠프 효과를 모두 받고, 늦게 계약하면 남은 캠프 일수만큼만 받습니다.',now:'스프링캠프가 시작됐습니다. 이제 계약하는 선수는 남은 캠프 일수만큼만 캠프 효과를 받습니다.'},
    {k:'re',d:dnum(cy,1,31),l:'재계약 마감',s:'재계약 마감',fut:'이날까지 재계약을 마쳐야 합니다. 재계약 선수까지 합친 외국인 총액이 한도를 넘으면 연봉이 높은 선수부터 재계약에서 빠집니다.',now:'재계약 마감이 지났습니다. 빈자리는 개막 전까지 새 영입으로, 개막 뒤에는 시즌 중 교체(일반 2회·아시아쿼터 1회)로 채웁니다.'},
    (()=>{ const d=dnum(cy,8,15), last=G.day<=d; /* 12-17 QC #5: signing stays open through the deadline day (foreignOpen: G.day<=foreignDL()) */
      return {k:'dl',d,l:'교체 마감',s:'교체 마감',tag:last?'오늘 마감':'마감 종료',fut:'이날까지 시즌 중 외국인 선수를 등록·교체할 수 있습니다. 교체는 시즌마다 일반 2회·아시아쿼터 1회까지입니다.',now:last?'오늘까지 시즌 중 외국인 선수를 등록·교체할 수 있습니다. 내일부터는 이번 시즌에 새로 등록할 수 없습니다.':'8월 15일이 지나 이번 시즌에는 외국인 선수를 새로 등록할 수 없습니다. 다음 겨울 시장은 12월 1일에 열립니다.'}; })()]; }
/* where today sits: seg -1 = before the first date; frac = progress inside the segment (last segment: 0) */
function fgnNow(L=fgnCal()){ const d=G.day; let i=-1; for(let k=0;k<L.length;k++)if(d>=L[k].d)i=k; const nx=L[i+1]; const frac=i<0?0:nx?clamp((d-L[i].d)/Math.max(1,nx.d-L[i].d),0,1):1; return {i,frac}; }
/* inquiry count shown next to the button (display only: OVQ.per and ovqKey decide) */
function ovqLimitInfo(tid=G.user){ const sea=period()==='season', left=Math.max(0,OVQ.per-ovqUsed(tid));
  const reset=sea?'12월 1일 겨울 시장':period()==='pre'&&G.cal?`${dmd(G.cal.open)} 개막`:'다음 시즌 개막';
  return {left,max:OVQ.per,reset,win:sea?'시즌 교체 기간':'겨울 시장'}; }
const fgeOn=()=>!WORLD_BUILD&&period()==='off';
/* early agent offers (seeded per winter/day/index, so the same people whoever looks) */
function fgnEarlyWeek(){ if(!fgeOn())return 0; const w=G.year, d0=dnum(w,FGE.m,FGE.d), k=(G.day-d0)/7; if(!(k>=0&&k<FGE.wk&&Number.isInteger(k)))return 0;
  const E=G.fgE&&G.fgE.y===w?G.fgE:(G.fgE={y:w,d:[]}); if(E.d.includes(G.day))return 0; E.d.push(G.day); G.fmarket=G.fmarket||[]; let n=0;
  const n0=G.nextId, k0=G.nmK; G.nextId=Math.max(G.fgId||FGE_ID0,FGE_ID0); /* name counter too (nameBig keys names by G.nmK) */
  try{ for(let i=0;i<FGE.n;i++){ const p=withRng(rngHash('fgEarly',w,G.day,i),()=>{ const x=R(); return newForeign(x<.2?'아시아':'용병',x<.2?{market:true}:{market:true,isP:x<.62}); }); if(!p)continue; p.fge=1; if(p.fday==null)p.fday=G.day; G.fmarket.push(p.id); n++; } } /* newForeign, not fCandNew: the overseas pool (G.ovp) stays as in main */
  finally{ G.fgId=G.nextId; G.nextId=n0; if(k0===undefined)delete G.nmK; else G.nmK=k0; }
  return n; }
/* Dec 1, right after contractStart's refill: as many fresh draws as early offers on the market go back to the pool; the early ones become ordinary agency candidates */
function fgnEarlySwap(){ const M=G.fmarket||[]; const E=M.filter(id=>{ const q=G.players[id]; return q&&q.fge; }); if(!E.length)return 0;
  const W=new Set((G.fwatch||[]).concat(...Object.values(G.fwatchT||{})).map(w=>String(w&&w.id))); for(const w of G.ovw||[])W.add(String(w.id));
  const fresh=M.filter(id=>{ const q=G.players[id]; return q&&q.fday===G.day&&+id<FGE_ID0&&q.team==null&&q.fsrc!=='scout'&&!q.fpt&&!q.fge&&!q.fneg&&!q.inq&&!W.has(String(id)); }).sort((a,b)=>(!!G.players[a].ovp-!!G.players[b].ovp)||b-a); const K=Math.min(E.length,fresh.length);
  for(const id of fresh.slice(0,K)){ G.fmarket=G.fmarket.filter(x=>x!==id); dropP(id); } /* not ovpBack: the overseas pool stays as in main (generator-made draws go first) */
  for(const id of E)delete G.players[id].fge; return K; }
/* safety: once the market is open nothing stays flagged (e.g. a save that skipped contractStart) */
function fgeClear(){ if(!foreignOpen())return; for(const id of G.fmarket||[]){ const q=G.players[id]; if(q&&q.fge)delete q.fge; } }
/* ---------- inbox alerts (user club, once per cycle) ---------- */
function fgnAl(){ const cy=fgnCy(); if(!G.fgAl||G.fgAl.cy!==cy)G.fgAl={cy,wk:{}}; return G.fgAl; }
const fgnAgIds=()=>(G.fmarket||[]).filter(id=>{ const q=G.players[id]; return q&&q.team==null&&q.fsrc!=='scout'&&fKnows(G.user,q); }).map(String);
// The pending winter roster already includes the raises, cuts, drops and
// next year's renewal allowance that foreignCheck will use. Do not cap it
// a second time at last year's room. Keep the signed amount for overruns.
function fgnSlots(tid=G.user){
  const fs=fStayOf(tid),yb=fs.filter(p=>p.foreign==='용병');
  const C=G.contract;
  const re=tid===G.user&&C&&!C.done&&C.y!=null?fReCapInfo():null;
  const cap=re?.cap??fCap(tid),tot=re?.tot??sum(yb.map(fCommit));
  return {yb:re?.n??yb.length,ybMax:re?.max??fMaxYB(tid),as:fs.filter(p=>p.foreign==='아시아').length,asMax:asiaMax(),
    room:Math.max(0,cap-tot),cap,tot,renewing:!!re};
}
const fgnUsd=v=>`${Math.round(mvAdj(v)/USD)}만 달러`;
function fgnMail(k,from,subj,body){ const m=mail(from,subj,body,{kind:'외국인',acts:[{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); if(m&&m.subj===subj)m.fgA=k; return m; }
function fgnAlertDaily(){ if(WORLD_BUILD||G.unemp||G.user==null||!G.cal)return 0; const A=fgnAl(), L=fgnCal(), at=k=>L.find(x=>x.k===k).d, d=G.day, per=period(); let n=0;
  if(!A.seen){ A.seen=fgnAgIds(); A.seenD=d; }
  /* market open */
  if(!A.open&&(per==='off'||per==='pre')&&foreignOpen()&&d>=at('open')){ A.open=d; const S=fgnSlots();
    fgnMail('open','운영팀','외국인 선수 시장이 열렸습니다',`오늘부터 외국인 선수 재계약 협상과 새 영입 협상을 할 수 있습니다.\n\n· 지금 자리: 외국인 ${S.yb}/${S.ybMax} · 아시아쿼터 ${S.as}/${S.asMax} · 남은 총액 한도 ${fgnUsd(S.room)}\n· 재계약 마감 ${dmd(at('re'))} · 캠프 합류 ${dmd(at('camp'))}(뒤에 계약하면 남은 캠프 일수만큼만 캠프 효과)\n· 해외 영입 문의는 이번 겨울 시장 동안 ${OVQ.per}번까지\n\n외국인 시장 맨 위 일정 막대에서 단계마다 할 수 있는 일을 볼 수 있습니다.`); n++; }
  /* weekly agent-offer bundle, Nov 15 ~ Mar 1 */
  const b0=at('eo'), bEnd=dnum(fgnCy(),3,1);
  if(d>=b0&&d<=bEnd&&(d-b0)%7===0&&!A.wk[d]){ A.wk[d]=1; const seen=new Set(A.seen), cur=fgnAgIds(), nw=cur.filter(id=>!seen.has(id)).map(id=>G.players[id]).filter(Boolean); A.seen=cur; A.seenD=d;
    if(nw.length){ const top=nw.slice().sort((a,b)=>(b.ask||0)-(a.ask||0)).slice(0,5), open=foreignOpen();
      fgnMail('wk','스카우트팀',`이번 주 에이전트 제안 ${nw.length}명`,`지난 한 주 에이전트가 제안한 외국인 후보 ${nw.length}명이 시장에 나왔습니다(일반 ${nw.filter(q=>q.foreign==='용병').length} · 아시아쿼터 ${nw.filter(q=>q.foreign==='아시아').length}).${open?'':` 계약 협상은 ${dmd(at('open'))}부터이고, 지금은 보고 관찰 명단에 올릴 수 있습니다.`}\n\n${top.map(q=>`· ${q.name}(${posLabel(q)}, ${q.age}세 · ${q.prevLvl||'-'} · 요구 ${Math.round(q.ask/USD)}만 달러)`).join('\n')}${nw.length>top.length?`\n· 외 ${nw.length-top.length}명`:''}`); n++; } }
  /* camp -14 days with an empty slot (sent once; waits while every slot is filled) */
  const cp=at('camp'); if(!A.camp&&per==='pre'&&d>=cp-14&&d<cp){ const S=fgnSlots(), e=[]; if(S.yb<S.ybMax)e.push(`외국인 ${S.ybMax-S.yb}자리`); if(S.as<S.asMax)e.push(`아시아쿼터 ${S.asMax-S.as}자리`);
    if(e.length){ A.camp=d; fgnMail('camp','운영팀',`캠프 합류까지 ${cp-d}일 · 외국인 자리가 비어 있습니다`,`스프링캠프가 ${dmd(cp)}에 시작합니다. 아직 비어 있는 자리: ${e.join(' · ')}.\n\n캠프 시작 뒤에 계약한 선수는 남은 캠프 일수만큼만 캠프 효과를 받습니다. 남은 총액 한도 ${fgnUsd(S.room)}.`); n++; } }
  /* replacement deadline -7 days */
  const dl=at('dl'); if(!A.repl&&per==='season'&&d>=dl-7&&d<=dl){ A.repl=d; const a=fReplLeft(G.user,'용병'), b=fReplLeft(G.user,'아시아');
    fgnMail('repl','운영팀',`외국인 교체 마감 ${dl-d}일 전`,`${dmd(dl)}이 지나면 이번 시즌에는 외국인 선수를 새로 등록하거나 바꿀 수 없습니다.\n\n남은 교체: 일반 외국인 ${a}/${fReplMax('용병')}회 · 아시아쿼터 ${b}/${fReplMax('아시아')}회. 다쳤거나 부진한 선수가 있으면 마감 전에 정하세요.`); n++; }
  return n; }
function fgnDaily(){ if(WORLD_BUILD)return; try{ fgnEarlyWeek(); }catch(e){ console.error(e); } fgeClear(); fgnAlertDaily(); }
/* the weekly bundle replaces fNewWeek's per-week "새 외국인 후보" mail in the winter window (same candidates, one mail) */
