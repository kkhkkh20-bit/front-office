function faDeclEligible(p){ return p.svc>=faSvc(p)&&(p.lastFA==null||G.year>=faRqY(p)||p.ctFree===G.year||p.faHold!=null)&&!ovsRetLock(p,G.year); }
function offseason(){ try{ if(G.startY&&G.year>=G.startY+2&&!G.fdRev&&!G.unemp)fdReview(); }catch(e){} for(const t of G.teams){ if(t.id!==ME()&&t.cash<-5000)try{ aiPlanSet(t,'tight','빚 누적'); }catch(e){ t.mode='rebuild'; } }
  const retired=[], declared=[], obs=[];
  for(const p of Object.values(G.players)){
    const foreignRet=retForeignOK(p);
    /* 외국인 선수도 나이가 들면 은퇴한다(40세, 또는 37세 이상에 기량이 떨어지면) */
    if(p.foreign&&!foreignRet&&p.team!=null&&retForeignAge(p)){ retired.push({name:p.name,team:p.team,age:p.age}); try{ story(p,`${p.age}세로 은퇴`,'move'); }catch(e){} try{ retireRecord(p); }catch(e){} try{ fobRetire(p); }catch(e){} /* foreign OB record, home-league job (35n) */ /* 국내 선수와 같이 은퇴 기록·명예의 전당 심사(검수 11-09zp) */ for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; p.team=null; p.fleft=true; p.retY=G.year; continue; }
    if(p.team==null||(p.foreign&&!foreignRet)||p.joinY>G.year)continue;
    const o=ovr(p);
    const vf=lastSeason(p)?'ret':!retDelayOk(p)&&!retireRule(p,o)&&vetFarmLong(p,G.year)?vetFarmPick(p):null; /* 은퇴 예고 선수는 시즌 뒤 은퇴 */
    const PN=retPlanOn(); let out=PN?retPlanRetire(p):((((foreignRet&&retForeignAge(p))||retireRule(p,o))&&!retDelayOk(p))||vf==='ret'); if(!out&&injRetGo(p))out=true; /* 12-18 injury-driven early retirement (45e) */ if(!out&&!staffOff()&&stfAiPick(p))out=true; /* AI club keeps its franchise veteran as staff (01c_staff_offer) */ /* 은퇴 예고 제도(09r): 예고하고 만류되지 않은 선수와 나이 한계만 은퇴. 예고 없는 2군 장기 체류 노장은 은퇴하지 않고 트레이드를 요청한다 */
    const vfa=PN?(out?(retNoticed(p)&&p.retN.k==='farm'?'ret':null):(vf==='treq'||vf==='ret')?'treq':null):vf;
    if(vfa==='treq')vetFarmTreq(p); /* 노장 2군 장기 체류 */
    if(out){ /* 은퇴 면담으로 한 해 더 뛰기로 한 선수는 올해 은퇴하지 않는다(45세 전까지) */ if(vfa==='ret'&&!lastSeason(p)&&!retireRule(p,o))withRng(rngHash('vetFarmMsg',G.year,p.id),()=>{ try{ story(p,`${G.year} 출전 기회가 줄어 스스로 은퇴`,'move'); }catch(e){} }); try{ legendRetire(p); }catch(e){} retired.push({name:p.name,team:p.team,age:p.age,...(p.retInj===G.year?{inj:1}:{})}); const rec=retireRecord(p); try{ obs.push(foreignRet?withRng(rngHash('retForeignOb',G.year,p.id),()=>fobFromOb(obFromPlayer(p,rec),p)):obFromPlayer(p,rec)); /* fobFromOb: home or stay (35n), no RNG */ }catch(e){} for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; dropP(p.id); }
  }
  const all=Object.values(G.players).filter(p=>p.team!=null&&!(p.joinY>G.year));
  /* FA 등록일수(실제는 시즌 145일 이상 1군 등록): 게임에서는 1군에서 시즌 대부분을 보낸 해를 인정(야수 85경기·260타석, 투수 40경기·90이닝·선발 16경기 중 하나). 팀당 한 해 16명 안팎이 채운다 */
  const manualExt=new Set();
  all.forEach(p=>{ svcCredit(p); if(p.team===G.user&&(p.extTried||p.extOk||p.extNg||p.extCounter))manualExt.add(p.id); delete p.extTried; delete p.extOk; delete p.extNg; });
  for(const p of Object.values(G.players))if(isFree(p)&&regN(p)>0)svcCredit(p); /* 시즌 중 방출돼 무적으로 넘어가도 그해 등록일수는 FA 연차에 든다(KBO 등록일수 기준, 검수 11-09zz) */
  for(const p of all){ if(p.foreign)continue; p.salH=(p.salH||[]).filter(x=>x.y!==G.year); p.salH.push({y:G.year,s:p.sal}); if(p.salH.length>4)p.salH.shift(); }
  try{ aiExtensions(all); }catch(e){}
  const delegatedExt=delegatedExtensions(all,manualExt);
  /* FA 등급은 선언 전 소속과 계약 상태로 고정한다. 다년계약의 마지막 해 여부는 연차를 줄이기 전 gradeYrs로 보아 시즌 중 예상과 맞춘다. */
  const gSnap=new Map(all.map(q=>{ if(q.extNext)return [q.id,{team:q.team,faC:true,ext:true,yrs:q.extNext.years,gradeYrs:q.extNext.years}]; if(milOn(q,faAssessDay()))return [q.id,{team:q.team,faC:q.faC,ext:q.ext,yrs:q.yrs,gradeYrs:q.yrs}]; const ox=ctOn(q)&&q.cOpt&&!q.cOpt.used&&(q.yrs||0)===1&&(q.cOpt.dec??cOptAI(q)), oo=ctOn(q)&&q.pOut&&!q.pOut.used&&q.pOut.y<=G.year&&(q.yrs||0)>1&&pOutDecide(q); /* 구단 옵션 실행·옵트아웃 결과를 순위에 먼저 반영(검수 11-09zzb) */ const end=q.faC&&(((q.yrs||0)<=1&&!ox)||oo); return [q.id,{team:q.team,faC:q.faC&&!end,ext:q.ext&&!end,gradeYrs:q.yrs,yrs:q.faC?Math.max(0,(q.yrs||0)-1+(ox?q.cOpt.y:0)):q.yrs}]; }));
  const declCtx=faDeclPrep(all); const pool=[];
  for(const p of all){
    if(p.foreign)continue;
    if(delegatedExt.has(p.id)){
      // The old declaration drew on the main stream for this player before a delegate could retain him.
      if(!milOn(p,faAssessDay())&&faDeclEligible(p)&&p.faRq==null&&p.ctFree!==G.year&&p.faHold==null)R();
      mail('운영팀',`${p.name} 다년계약 연장`,`다른 구단과 같은 조건을 검토해 ${p.name}와(과) ${p.extNext.years}년 연 ${money(p.extNext.annual)}에 합의했습니다.`,{kind:'계약',ref:p.id});
    }
    if(p.extNext){ extNextApply(p,G.year+1); continue; } /* 군 복무 중이어도 합의한 다음 시즌 다년계약은 이때 시작한다(제보 11-16: 상무 복무로 건너뛰어 옛 계약 마지막 해·옛 연봉이 남고 FA 예정으로 보였다). 계약 연차는 그다음 해부터 복무 동안 멈춘다 */
    if(milOn(p,faAssessDay())){ if(p.faC&&(p.yrs||0)>0)ctMilPause(p); continue; } /* 군 복무 중(군보류)은 계약 기간·FA 자격이 멈춘다: 복무 중 FA 신청·이적 불가(플레이 테스트 11-13: 상무 복무 중 FA 이적) */
    let ctEnd0=false; /* FA 계약이 그냥 끝난 선수(옵트아웃·구단 옵션 포기 아님) */
    if(p.faC){
      if(ctOn(p)&&p.pOut&&!p.pOut.used&&p.pOut.y<=G.year&&(p.yrs||0)>1){ p.pOut.used=true; if(pOutDecide(p)){ p.yrs=1; p.ctFree=G.year; story(p,'옵트아웃: 남은 계약을 포기하고 FA 시장으로','move'); if(p.team===ME())mail('운영팀',`${p.name} 옵트아웃`,`${p.name}이(가) 계약의 옵트아웃 조항을 써서 남은 계약을 포기하고 FA 시장에 나갑니다. 우리 구단도 FA 협상으로 다시 잡을 수 있습니다.`,{kind:'연봉',ref:p.id}); } else story(p,'옵트아웃 하지 않고 계약 유지','move'); }
      if((p.yrs||0)===1&&ctOn(p)&&p.cOpt&&!p.cOpt.used&&p.ctFree!==G.year){ p.cOpt.used=true; const ex=p.cOpt.dec??cOptAI(p); /* 단장이 확정한 결정은 이직·사임 뒤 후임도 따른다(검수 11-09zzb) */ if(ex){ p.yrs+=p.cOpt.y; p.cyrs=(p.cyrs||0)+p.cOpt.y; p.sal=p.cOpt.a; p.cOptAdd={y:p.cOpt.y,a:p.cOpt.a}; story(p,`구단 연장 옵션 실행(${p.cOpt.y}년 연 ${money(p.cOpt.a)})`,'move'); } else { p.ctFree=G.year; story(p,(p.svc||0)>=faSvc(p)?'구단 연장 옵션 포기 → FA':'구단 연장 옵션 포기 → 보류 선수(연봉 협상)','move'); } }
      p.yrs--; if(p.yrs>0)continue; if(!p.ext){ if(p.ctFree!==G.year&&faRqWait(p,G.year)){ const rq=faRqY(p); p.faRq=rq; story(p,`FA 계약 만료: FA 재자격(${rq} 시즌 뒤) 전이라 보류 선수로 남음(연봉 협상)`,'move'); if(p.team===ME()&&!G.unemp)mail('운영팀',`${p.name} FA 계약 만료 → 보류 선수`,`${p.name}의 FA 계약이 끝났지만 FA 재자격(직전 FA 뒤 4시즌, ${rq} 시즌 뒤)을 아직 채우지 못해 FA가 아닙니다. 우리 구단 보류 선수로 남아 12월 연봉 협상(조정 신청 가능)을 하며, 원하지 않으면 방출할 수 있습니다.`,{kind:'연봉',ref:p.id}); } else { ctEnd0=p.ctFree!==G.year; p.ctFree=G.year; } } /* owner 12-04 (KBO rule, cafe): an FA deal that ends before re-qualification (faRqY: last FA + 4 registered seasons) leaves the player a reserve on salary renewal, not a free agent. Opt-out / declined club option still -> FA (ctFree above). Off in buildWorld (faRqOn). Non-FA multi-year (ext) keeps the old rule. */ p.faC=false; p.ext=false; p.ctEnd=G.year; /* 첫 연봉은 시장가로 다시(salReset) */ delete p.cyrs; delete p.ntc; /* 보장 계약이 끝나면 거부권도 끝(검수 11-09s) */ }
    const elig=faDeclEligible(p); /* posting returnee: FA only after 4 seasons back (cafe 12-03, 35_abroad) */ /* faHold: FA 계약이 끝났지만 신청하지 않은 선수는 자격이 다음 해로 이어진다(구단주 11-27) */ /* KBO는 FA 나이 제한이 없다(신청 여부는 아래 선수 판단). 옵트아웃·구단 옵션 포기로 나온 선수는 재자격 기간과 상관없이 FA */
    /* 자격이 있어도 신청은 선수 몫: 시장 가치가 낮거나 나이가 많으면 신청하지 않고 남는다 */
    const dp=faDeclP(p,declCtx);
    /* 구단주 11-27 신청 포기: 계약이 끝난 1군 언저리 선수·지난해 신청하지 않고 자격을 이어 온 선수는 씨앗 난수로 정한다(본게임 R() 수는 그대로) */
    const hs=elig&&!WORLD_BUILD&&(p.faHold!=null||ctEnd0&&p.ctFree===G.year);
    const rqS=elig&&!hs&&p.faRq!=null&&p.ctFree!==G.year&&p.faHold==null; /* owner 12-04: reserve re-qualifying after a short FA deal decides on a seeded roll (main R() count unchanged) */ if(elig&&p.faRq!=null)delete p.faRq;
    if(hs?withRng(rngHash('faFringe',G.year,p.id),()=>R())>=(p.faHold!=null?dp:faCtEndP(p)):rqS?withRng(rngHash('faRq',G.year,p.id),()=>R())>=dp:elig&&p.ctFree!==G.year&&p.faHold==null&&R()>=dp){ p.faSkip=G.year; if(hs)p.faHold=G.year; if(p.team===ME()){ const w=faSkipWhy(p,declCtx); (G._faSkip=G._faSkip||[]).push(p.name+(w.length?`(${w.join(', ')})`:'')); } continue; }
    if(elig){ delete p.faSkip; delete p.faHold; const grade=faGradeOf(p,all,gSnap);
      p.faFrom=p.team; p.faGrade=grade; p.faPrevSal=faCompBase(p); delete p.salCompCap; /* 보상 기준 연봉: 요구액을 넘긴 인상분은 빼고 */ faMktFix(G.year); termsClear(p); /* 끝난 계약의 계약금 상한 반영·옵션은 FA가 되면 정리(AI FA도 계약금이 생겼다) */ p.team=null; pool.push(p.id); try{ scoutDeparture(p,p.faFrom,null); }catch(e){} /* FA가 된 우리 선수: 방출·트레이드처럼 떠날 때 구단 평가를 보관(카페 11-21 뚜땅: 2군 출신 FA가 '-'·'?') */
      for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k];
      if(p.faFrom===ME())declared.push(p.id); }
  }
  try{ ovsFA(pool); }catch(e){}
  G.fa={pool,offers:{},ai:{},open:false,openDay:KD(11,6),closed:false,results:[],cap:pool.length<=20?2:3,outN:{},y0:G.year}; try{ faRzInit(); }catch(e){} /* owner 11-26 raise market (42c), off in buildWorld */ try{ agSeasonTick(); }catch(e){ console.error(e); } /* 에이전트: 은퇴·새 대리인·고객 얻고 잃기·정원(42_agents) */ try{ aiPlanOff(); }catch(e){} /* 시즌 결과를 보고 운영 전략을 다시 정한 뒤 FA 시장을 연다 */ try{ allInPick(); }catch(e){}
  if(G._faSkip&&G._faSkip.length){ note('FA',`FA 자격을 얻었지만 신청하지 않은 우리 선수: ${G._faSkip.join(', ')}. 구단 보류 선수로 남아 연봉 협상을 하고(방출도 가능), 내년에도 자격은 유지됩니다.`); if(!WORLD_BUILD)G.fa.skipMine=G._faSkip.map(x=>x.replace(/\(.*$/,'')); } G._faSkip=null;
  if(!WORLD_BUILD)G.fa.skipN=all.filter(q=>q.faSkip===G.year&&q.team!=null).length; /* 자격을 얻고도 신청하지 않은 선수 수(공시 때 알림) */
  G.retired=retired; G.rolled=G.year; try{ obRetireEvents(obs); }catch(e){} try{ ovlSeasonEnd(true); }catch(e){} /* 해외 리그 시즌 마감(35a_ovs_league) */ try{ abroadYear(); }catch(e){} if(!ovgmAwaitTitle()){try{ wpsSeasonEnd(); }catch(e){} try{ r40Winter(); }catch(e){}} /* 40-man winter: options, protection (35l) */ /* 세계 주목 선수 시즌 마감(세계척도 P2, 씨앗 난수) */ try{ if(!ovgmAwaitTitle())ovlChampWire(); }catch(e){} try{ fOverseas(); }catch(e){} try{ postingSeason(); }catch(e){}
  try{ leaveSweep(); }catch(e){} /* 은퇴·FA·해외 진출로 떠난 선수에게 남은 출전 약속·매물 표시를 바로 정리(다음 날 처리 첫머리를 기다리지 않게) */
  /* 요구액은 FA 명단·해외 진출이 다 정리된 뒤에 한 번에 매긴다: 하나씩 매기면 먼저 나온 FA가 아직 원소속 구단 주전으로 남아 뒤 FA의 수요·시장가가 처리 순서에 따라 달라진다 */
  _mkD.k=null; _mkP.k=null; for(const id of G.fa.pool){ const p=G.players[id]; if(p&&p.team==null){ p.ask=faAsk(p); p.ask0=p.ask.annual; } } G.fa.askV=2;
  teamMeetingMarket('fa',G.year);
  const mine=retired.filter(r=>r.team===ME()), un=!!G.unemp; /* 야인에게는 '우리' 숫자를 말하지 않는다 */
  stop('스토브리그',`스토브리그가 시작되었습니다. 은퇴 ${retired.length}명${un?'':`(우리 ${mine.length}명)`}, FA 자격 ${pool.length}명${un?'':`(우리 ${declared.length}명)`}. 11월 2일 FA 공시, 6일부터 협상, 12월 1일 연봉 협상이 시작됩니다.`);
}
function faAnnounce(){ if(!G.fa)return; G.fa.open=true; G.fa.annDay=G.day; if(G.day>=G.fa.openDay)G.fa.openDay=G.day+1; /* 결산이 늦어 공시가 협상 시작일을 넘기면 다음 날부터: 우선 제안 기한·개장일 보고가 사라지지 않게(검수 11-08) */ try{ agYear(); agPitch(); }catch(e){} const mine=G.fa.pool.filter(id=>G.players[id]&&G.players[id].faFrom===ME()).length;
  const sk=G.fa.skipN?` 자격을 얻고도 신청하지 않은 선수 ${G.fa.skipN}명은 원소속 구단에 남습니다.`:'', skm=!G.unemp&&(G.fa.skipMine||[]).length?` 우리 구단 ${G.fa.skipMine.join(', ')}은(는) FA 자격을 얻었지만 신청하지 않았습니다.`:'';
  stop('FA',`FA 승인 선수 ${G.fa.pool.length}명이 공시되었습니다.${G.unemp?'':` 우리 구단 ${mine}명.`}${sk}${skm} 다른 구단 FA는 구단마다 ${faCapN()}명까지 영입할 수 있습니다(${ASSOC.s} 규약 제173조). ${dmd(G.fa.openDay)}부터 모든 구단과 협상합니다. 영입·계약 → FA 시장에서 조건을 제시하세요.`); }
