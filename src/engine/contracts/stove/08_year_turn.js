/* 저장 용량: 3시즌 전 2군 기록은 구단별 한 줄로 합치고, 프로 3년차 이상의 아마추어 연도별 기록은 지운다(1군 기록·이야기는 그대로) */
function compactPlayers(){ const y=G.year; let n=0; try{ futAggFix(); }catch(e){}
  for(const p of Object.values(G.players)){
    if(p.hist&&p.hist.length>3){ const old=p.hist.filter(h=>h.lvl==='퓨처스'&&!h.y2&&h.y<y-2); if(old.length>=2){ const by={};
        if(!WORLD_BUILD){
          const saved=G.futWar=G.futWar||{};
          for(const h of old)if(!saved[h.y])saved[h.y]=warLeague(h.y,'퓨처스');
        }
        const svK=h=>h.t+(h.milT?'|'+h.milT:''); /* cafe 12-18: a service-team line stays its own aggregate */ for(const h of old){ const k=svK(h); const m=by[k]=by[k]||Object.assign({},p.isP?ZP:ZB,{y:h.y,y2:h.y,t:h.t,lvl:'퓨처스',obsY:[]},h.milT?{milT:h.milT}:null); for(const f in (p.isP?ZP:ZB))m[f]=(m[f]||0)+(h[f]||0); m.obsY=[...new Set(m.obsY.concat(histObsYears(h)))].sort((a,b)=>a-b); m.y=Math.min(m.y,h.y); m.y2=Math.max(m.y2,h.y); m.agg=futAggAdd(m.agg||{},futAggRow(p,h)); }
        const prevAgg=p.hist.filter(h=>h.lvl==='퓨처스'&&h.y2); for(const a of prevAgg){ const m=by[svK(a)]; if(m){ for(const f in (p.isP?ZP:ZB))m[f]+=(a[f]||0); m.obsY=[...new Set(m.obsY.concat(histObsYears(a)))].sort((a,b)=>a-b); m.y=Math.min(m.y,a.y); m.y2=Math.max(m.y2,a.y2); m.agg=futAggAdd(m.agg,futAggRow(p,a)); if(a.agg&&a.agg.est)m.agg.est=1; } }
        /* 연도별 WAR·wRC+×타석을 그해 기준으로 더해 둔다(합친 줄을 한 해 기준으로 다시 재면 통산이 바뀌었다, 검수 11-17 #209·#210) */
        futLeagueCarry(p,old); /* 원본 연도 행을 없애기 전에 리그 평균의 분자·분모를 보존한다. */
        p.hist=p.hist.filter(h=>!(h.lvl==='퓨처스'&&(old.includes(h)||(h.y2&&by[svK(h)])))).concat(Object.values(by)); n++; } }
    if(!p.prospect&&(p.amR||p.amObs)){ delete p.amR; delete p.amObs; } /* 아마 경기용 능력·관찰 횟수는 지명 뒤 필요 없다 */ if(p.amY&&!p.prospect&&p.draft&&p.draft.y<y-2){ delete p.amY; n++; }
    if(p.story&&p.story.length>45)p.story.splice(1,p.story.length-45);
  }
  return n; }
/* 결산이 달력 새해로 밀렸으면 이전 시즌의 선수·회계·가을야구를 먼저 닫는다. */
function seasonYearPending(){ return !!(G.sea?.y===G.year&&!(G.last?.y>=G.year)&&(G.ps||regularSeasonNeedsClose(G.day))); }
function yearTurn(){ if(seasonYearPending())return false; newYear(); planSup(); ovrSnap(); try{ rhSnap(); rmSnap(); }catch(e){} try{ gmTenYear(); }catch(e){} try{ facAgeYear(); }catch(e){} try{ projSet(); G.projJan={y:G.year,L:G.proj.slice()}; }catch(e){} try{ myCNewYear(); }catch(e){} try{ freeYear(); }catch(e){} try{ stYear(); }catch(e){} try{ gmAgeYear(); }catch(e){} try{ awardsCompact(); }catch(e){} return true; }
/* 12-17 season turn. Salary talks (user and AI alike) open on 12/1 once last season is settled, else the day after settlement; never twice a winter. */
function contractOpenDue(day){ return day>=KD(12,1)&&G.rolled===G.year&&!!G.last&&G.last.y===G.year&&!(G.last.d>=day)&&!(G.contract&&G.contract.y>=G.year); }
function contractOpen(){ contractStart(); try{ fgnEarlySwap(); }catch(e){ console.error(e); } aiCapAll(); try{ aiDebtDump(); }catch(e){} capWarnUser(); }
/* FA close: 1/25 after the market's season. A market that opened late (settlement delayed past 11/6) keeps the normal length from its real open day, capped at 3/1. Derived, no stored state. */
function faCloseDay(F=G.fa){ if(!F||F.y0==null)return null; const o=dnum(F.y0,11,6),c=dnum(F.y0+1,1,25); if(!(F.openDay>o))return c; return Math.max(F.openDay+14,Math.min(F.openDay+(c-o),dnum(F.y0+1,3,1))); }
function faCloseDue(day){ const F=G.fa; if(!F||F.closed)return false; const c=faCloseDay(F); return c==null?day===KD(1,25):day>=c; }
function lateYearTurn(){ if(dobj(G.day).y<=G.year||seasonYearPending())return;
  if(G.last&&G.last.y===G.year){if(G.rolled!==G.year){offseason();offseasonMgr();try{stadAI();}catch(e){}}
    if(G.fa&&!G.fa.open&&!G.fa.closed){G.faAnnY=G.year;faAnnounce();}
    if(G.last.d>=G.day)return; /* 12-17: salary talks open the day after settlement; the year turn waits for them */
    if(!G.contract||G.contract.y<G.year)contractOpen();
  }
  yearTurn();try{personalMonthlyPay();}catch(e){} /* 미뤄진 1월 급여도 새 회계연도에서 한 번 지급한다. */
}
function newYear(){
  if(seasonYearPending())return false;
  const prospectEvidence=prospectSeasonEvidence();
  try{ potPerfSeason(); }catch(e){} /* 시즌 결산: 성적 보상 잠재력(65_cur_eval, 난수 없음). 시상 확정 뒤·겨울 성장 전 */
  try{ compactPlayers(); }catch(e){}
  try{ gmRelYear(); }catch(e){} try{ relsYear(); }catch(e){} try{ affMigrate(); }catch(e){} /* club affinity snapshot of the new year (84e) */ /* 인물 관계도 같은 비율로 되돌림(84b_person_rels) */
  for(const p of Object.values(G.players))p.fat=0; /* 겨울을 지나면 피로는 모두 풀린다 */
  if(!staffOff()&&G.mgr[G.user]&&G.mgr[G.user].yrs<=0&&!G.mgr[G.user].interim){ /* 12-16 staff off: the manager stays (24n) */ const m=G.mgr[G.user]; let gone=[]; try{ if(G.coach)gone=clanLeave(m,G.user,(m.age||0)>=STAFF_RET_AGE?'retire':'expire'); }catch(e){} if(gone.length)addLog(`${m.name} 감독 사단이 함께 떠났습니다: ${gone.join(', ')}`); try{ exMgrAdd(m,G.user); }catch(e){} staffHistory('mgr',m,'계약 만료',G.user); G.mgr[G.user]=null; try{ mreqCloseOld(); }catch(e){} mail('운영팀','감독 계약 종료',`${m.name} 감독과의 계약이 끝났습니다. 개막 전까지 새 감독을 선임해야 합니다.`,{imp:true,kind:'감독',acts:[{l:'감독 후보 보기',a:'goWork',v:'감독'}]}); }
  if(!staffOff()&&G.mgr[G.user]&&G.mgr[G.user].interim){ G.mgr[G.user]=null; mail('운영팀','감독대행 체제 종료','감독대행 체제가 끝났습니다. 개막 전까지 새 감독을 선임해야 합니다.',{imp:true,kind:'감독',acts:[{l:'감독 후보 보기',a:'goWork',v:'감독'}]}); }
  if(G.tut&&!G.tut.done&&!(G.tut.win&&G.year<G.tut.win))G.tut.done=true; /* winter start: the guide runs through the first winter */ /* 비서 업무 안내는 창단 첫해에만 */
  try{ warFreeze(G.year); }catch(e){} /* 능력치가 바뀌기 전에 올해 WAR을 고정 */
  const before={}; for(const p of domestic(G.user))before[p.id]=ovr(p);
  try{ trnYearNote(G.year); }catch(e){} /* 집중훈련 회고는 겨울 성장·노화 전 능력으로 */
  for(const p of Object.values(G.players)){ if(p.devY===G.year){ delete p.devY; continue; } if(p.team!=null||(!p.prospect&&!p.foreign&&!p.fdPool)){ if(p.devQ){ p.gy={y:G.year+1,o:Math.floor(ovr(p)*100+1e-6)/100,pre:1}; /* 남은 분기 몫도 새해 +5 안에 센다(04_growth develop이 이어받는다) */ for(let j=p.devQ.i;j<3;j++)devQApply(p,j); } /* 지난 시즌 남은 분기 몫 정리 */ const B={...p.r}; develop(p); prospectYearReview(p,prospectEvidence.get(p.id)); try{ devSplit(p,B); }catch(e){} } } /* 분기 성장: 겨울엔 일부, 나머지는 시즌 중 세 번(04_growth) */ /* 소속 없는 FA·무적 선수도 나이를 먹는다 */ try{ abroadDev(); }catch(e){}
  if(G.draftClass)for(const id of G.draftClass){ const p=G.players[id]; if(p&&p.prospect)dropP(id); }
  draftRefsPrune();
  G.year++; try{ chronSummarize(); }catch(e){} try{ pitchLedgerTrim(); }catch(e){} try{ popYear(G.year-1); }catch(e){ console.error(e); } /* 88c: city population drift + club market blend (withRng only) */ /* 12-04 연대기 요약: chronicle detail older than 30 seasons */ try{ ovlNewYear(); }catch(e){} /* 해외 리그 새 시즌·해외파 올해 기록 미리 만들기 */ try{ trnNewYear(); }catch(e){} try{ posYear(); }catch(e){} syncMinSal(); for(const p of Object.values(G.players))if(!p.foreign&&p.sal>0&&p.sal<MIN_SAL)p.sal=MIN_SAL; /* 군 복무·해외 등 소속이 잠시 비어 있는 선수도 함께 올린다 */
  milNewYear(); delete G.futLn; /* 지난 시즌 2군 라인업을 새 시즌에 보여 주지 않는다(검수 11-09zi) */
  for(const p of Object.values(G.players)){ if(!(p.injOut>0))delete p.injK; delete p.lastStart; delete p.lastApp; delete p.prevApp; } /* 남은 재활 기간은 새해로 그대로 넘긴다(매일 줄어 0이 되면 평소처럼 복귀·재발 위험 처리). 예전에는 45일 이하를 1월 1일에 한꺼번에 지웠다 */
  for(const t of G.teams){ if(t.id!==ME()){ try{ aiYsPrune(t.id); }catch(e){} let up=0; try{ up=Math.max(0,rosterN(t.id,dnum(G.year,9,30))-rosterN(t.id)); }catch(e){} trimRoster(t.id,ROSTER_MAX-up); fillRoster(t.id,56);} /* 우리와 같은 정원(68명): 시즌 중 전역해 돌아올 몫만 비워 둔다(예전 61명, 공략 방지·AI 동등) */ t.rot=0; }
  const added=fillRoster(G.user,ROSTER_MIN); if(added.length)addLog(`정식 선수 최소 인원(${ROSTER_MIN}명)을 맞추려고 선수 ${added.length}명을 등록했습니다.`);
  for(const k in G.lineup){ const p=G.players[G.lineup[k]]; if(!p||p.team!==G.user)delete G.lineup[k]; }
  G.cal=buildCalendar(G.year); G.ps=null; G.camp=null; G.form=null; /* 캠프 부상 효과(G.campInj)는 다른 구단처럼 다음 캠프 시작까지 */ G.draft=null;
  G.sea={y:G.year,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{},mark:null};
  refreshScoutMarket(); if(fScoutPoolCount()<4)refreshFMarket(8); updateModes();
  DR_ELITE=1; try{ makeDraftClass(); }finally{ DR_ELITE=0; } /* elite tier for classes after the first draft (10_draft eliteTail) */
  if(G.fa&&G.fa.closed)G.fa=null;
  const ch=domestic(G.user).filter(p=>before[p.id]!=null).map(p=>({p,d:ovr(p)-before[p.id]})).sort((a,b)=>b.d-a.d);
  const up=ch.filter(x=>x.d>=2.5).slice(0,3), dn=ch.filter(x=>x.d<=-2.5).slice(-3);
  { const n=rosterN(G.user); if(n>ROSTER_MAX)mail('운영팀','로스터 정원 초과',`신인 합류로 로스터가 ${n}명입니다. 개막 전까지 ${ROSTER_MAX}명 이하로 줄여야 합니다. 선수단 화면의 로스터 정리에서 방출 후보를 볼 수 있습니다.`,{imp:false,kind:'일반',acts:[{l:'로스터 정리',a:'tab',v:'roster'}]}); }
  stop('새해',`${G.year}년이 밝았습니다. 모든 선수가 한 살 먹었습니다.${up.length?` 코치진이 성장을 확인한 선수: ${up.map(x=>x.p.name).join(', ')}.`:''}${dn.length?` 기량이 떨어진 선수: ${dn.map(x=>x.p.name).join(', ')}.`:''} 신인 ${domestic(G.user).filter(isRookie).length}명이 합류했습니다.`);
}
function aiWeekly(){ return runStepsSync(aiWeekWork(false)); }
function* aiWeekWork(sliced){
  const per=period();
  if(per==='season'&&G.day<=foreignDL()){
    for(const t of G.teams)if(t.id!==ME()){
      if(sliced)yield;
      aiForeignReview(t.id);
    }
    delegatedForeignRun('review',aiForeignReview);
  }
  aiReleasedWeek();
  blockDaily();
  aiBlockWeekly();
  try{
    if(sliced)yield* marketWeekWork(true);
    else marketWeek();
  }catch(e){}
  if(sliced)yield;
  try{ fBidWeek(); }catch(e){}
  if(sliced)yield;
  try{ mlbHype(); }catch(e){} try{ fwatchWeek(); }catch(e){} try{ ovsFeedWeek(); }catch(e){} /* 해외파 소식(사용자 11-17): 해시만 써서 난수 순서 그대로 */ try{ ovqWeek(); }catch(e){} /* 해외 활성화 5: 해외 관찰 정리·AI 영입 문의(해시·씨앗 난수만) */ try{ facWeek(); }catch(e){} try{ climateWeek(); }catch(e){} try{ mreqWeek(); }catch(e){} try{ mcfWeek(); }catch(e){} try{ mgrRelWeek(); if(period()==='season'&&G.day>=G.cal.open+7)mpickPlan(); }catch(e){} try{ grantCheck(); ownerPush(); }catch(e){}
  const dl=per==='season'&&G.day>=KD(7,1)&&G.day<=tradeDL(); if(tradeOpen()&&per!=='post'&&!G.unemp){ const pr=domestic(G.user).some(p=>p.listed)?.65:dl?.7:per==='season'?.45:.25; for(let i=0;i<(dl?2:1);i++){
      if(sliced)yield;
      if(R()<pr&&(G.offers||[]).length<3)aiOffer();
    }
  }
}
