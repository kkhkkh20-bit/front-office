/* ===== Salary-dump trades for draft picks (owner 11-26) =====
   A contending club squeezed against the cap (win/next plan, payroll >= 93% of the cap) sends an overpaid veteran (salary >= 5억, age >= 29, under contract,
   overpay x years >= 5억) plus its own next-draft pick to a rebuilding club with room (build plan, payroll + salary <= 88% of the cap, cash covers half the
   overpay) for a cheap depth player. Overpay x years >= 15억 brings a 1st-round pick, otherwise a 2nd. One dump per club per season, three per league
   season, weekly chance 20% per pair, seeded per club/day (never the main R()). Normal/hard only, never in world build; the user's club is not involved. */
function aiSalaryDump(){ if(WORLD_BUILD||SOFT()||!G.aiTruth)return 0; const y=G.year, cap=capOf(sponSeason()), L=G.lgTrades=G.lgTrades||[];
  if(L.filter(t=>t.y===y&&t.dump).length>=3)return 0; const done=new Set(L.filter(t=>t.y===y&&t.dump).flatMap(t=>[t.a,t.b])); let n=0;
  const AI=G.teams.filter(t=>t.id!==ME()&&!t.indie&&!done.has(t.id));
  for(const A of AI){ const pa=planOf(A); if(!(pa==='win'||pa==='next')||capPay(A.id)<cap*.93)continue;
    const Q=domestic(A.id).filter(q=>!q.ys&&!q.foreign&&!hasNtc(q)&&!tradeClubProtected(q)&&!faLock(q)&&!tradeFaceLv(q,A.id)&&!(tradeStarLv(q,A.id)&&tradeStarK(q,A)>0)&& /* 12-18: nor a club star (16b), unless he asked out */ /* 12-17: this path skips tradeLegal, so the FA lock (faSignLock) and the face rule are checked here */!mvRecent(q)&&!recentTr(q)&&q.sal>=500&&q.age>=29&&(q.yrs||0)>=1&&!(q.injOut>30)).map(q=>({q,over:Math.round((q.sal-marketSal(ovr(q)+pvShift(q)))*(q.yrs||1))})).filter(x=>x.over>=500).sort((a,b)=>b.over-a.over);
    if(!Q.length)continue; const {q,over}=Q[0], rd=over>=1500?1:2, pk=pkKey(rd,A.id,pkYear()); if(pkOwner(pkYear(),rd,A.id)!==A.id)continue;
    for(const B of AI){ if(B.id===A.id||done.has(B.id)||planOf(B)!=='build'||capPay(B.id)+q.sal>cap*.88||B.cash<over*.5)continue;
      if(!withRng(rngHash('salDump',G.day,A.id,B.id),()=>R()<.2))continue;
      const back=domestic(B.id).filter(r=>!r.ys&&!r.foreign&&!hasNtc(r)&&!tradeClubProtected(r)&&!faLock(r)&&!mvRecent(r)&&!recentTr(r)&&r.sal<=150&&r.age>=24&&!r.prospect&&ovr(r)<52).sort((a,b)=>ovr(a)-ovr(b))[0]; if(!back)continue;
      tradeTerms(q,B.id); q.team=B.id; story(q,`트레이드로 ${tname(B.id)} 이적`,'move'); tradeTerms(back,A.id); back.team=A.id; story(back,`트레이드로 ${tname(A.id)} 이적`,'move'); delete q.aiListed; delete back.aiListed;
      pkSet(pk,B.id); const tr=mvTr(); mvLog('트레이드',q,A.id,B.id,'',0,tr); mvLog('트레이드',back,B.id,A.id,'',0,tr);
      L.unshift({y,d:G.day,a:B.id,b:A.id,ga:(B.gm||{}).id,gb:(A.gm||{}).id,ag:[q.id],bg:[back.id],an:[q.name,pkName(pk)+' 지명권'],bn:[back.name],dump:1}); lgTrCap(); try{ relTradeLog(L[0]); }catch(e){}
      wire('트레이드',`${tshort(B.id)}, ${tshort(A.id)}의 ${q.name}(연봉 ${money(q.sal)}, ${q.yrs}년 남음)을 받고 ${pkName(pk)} 지명권까지 얻었습니다. ${tshort(A.id)}은(는) ${back.name}을(를) 받고 연봉 부담을 덜었습니다.`,{tid:B.id,ref:q.id});
      done.add(A.id); done.add(B.id); n++; break; }
    if(L.filter(t=>t.y===y&&t.dump).length>=3)break; }
  return n; }
