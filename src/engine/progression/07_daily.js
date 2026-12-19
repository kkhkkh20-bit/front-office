/* ===== 하루 진행 ===== */
function blocker(){const fa=faDecisionBlock();if(fa)return fa;
  if(!G.unemp){ const ox=(G.offers||[]).find(o=>o&&o.exp!=null&&o.exp<=G.day); if(ox)return `${tname(ox.from)}의 트레이드 제안이 오늘 마감입니다. 수락하거나 거절해야 진행할 수 있습니다.`; } /* owner 12-07: an unanswered trade offer must be decided on its last day instead of lapsing while advancing */
  if(G.demoEnd)return '체험판은 여기까지입니다.';
  if(G.gameOver)return '경질되었습니다.';
  if(G.live&&!G.unemp)return '경기를 먼저 끝까지 보세요.';
  if(G.res&&!G.unemp)return '방금 끝난 경기 결과를 확인하세요.'; /* 옛 저장에 남은 전 구단 결과도 야인 진행을 막지 않는다. */
  if(ovgmDraftDue())return '해외 단장실에서 신인 지명을 마쳐 주세요.';
  if(G.fdWait)return '창단 드래프트를 시작하세요.';
  if(G.fd&&!G.fd.done)return '창단 드래프트를 먼저 마치세요.';
  if(G.draft&&!G.draft.done&&!(autoOn('draft')&&!G.unemp))return '신인 드래프트를 먼저 마치세요.'; /* delegated: not a blocker, advanceSteps' dlgStep finishes it (a save loaded mid-draft kept both progress buttons disabled, 12-13) */
  const cp=(G.comp||[]).find(c=>((c.stage==='protect'&&c.to===ME())||(c.stage==='pick'&&c.from===ME()))&&G.day>c.exp); /* 기한 전에는 진행할 수 있고, 기한 날 자동 처리(compDaily)된다 */
  if(cp)return cp.stage==='protect'?`${cp.name} 영입 보상: 보호선수 명단을 먼저 제출하세요.`:`${cp.name} 이적 보상: 보상선수(또는 보상금)를 먼저 고르세요.`;
  { const sa=typeof stAccBlock==='function'?stAccBlock():''; if(sa)return sa; } /* 정원이 찬 상태에서 수락한 스태프 후보: 바로 정한다 */
  {const n=ysList(G.user).filter(p=>!(p.joinY>G.year)).length;if(!G.unemp&&n>YS_MAX)return `육성선수가 ${n}명입니다. ${YS_MAX}명 이하로 줄여야 진행할 수 있습니다(방출하거나, 한도를 넘은 동안은 5월 전이라도 정식 선수로 등록할 수 있습니다).`;} /* 다음 해 합류 선수의 예약 자리는 계약 한도에만 반영하고, 올해 경기 진행을 막지 않는다. */
  const per=period();
  if(per==='pre'&&!G.unemp&&G.day>=G.cal.open-1&&!G.mgr[G.user])return '감독이 없습니다. 스태프·육성 → 감독에서 감독을 선임해야 개막할 수 있습니다.';
  if(per==='season'||(per==='pre'&&G.day>=G.cal.open-1)||(per==='post'&&G.ps&&!G.ps.done&&((G.ps.seeds||[]).includes(G.user)||(G.ps.cur&&G.ps.cur.round==='tb'&&(G.ps.cur.hi===G.user||G.ps.cur.lo===G.user))||(G.ps.tbq||[]).some(q=>q[1]===G.user||q[2]===G.user))&&!Object.values(G.ps.res||{}).some(r=>r&&r[1]===G.user))){ const n=rosterN(G.user); /* 포스트시즌은 아직 남은 경기가 있는 팀만(탈락한 팀 정원 때문에 한국시리즈가 막히지 않게, 검수 11-07) */ /* 포스트시즌도 같은 등록 규정 */
    if(n>ROSTER_MAX){ const L=milReturns(7); return `로스터가 ${n}명입니다. ${ROSTER_MAX}명 이하로 줄여야 진행할 수 있습니다.${L.length?` 7일 안에 군 복귀 ${L.length}명(${milRetTxt(L)})이 더 있어, 복귀까지 고려하면 ${n+L.length-ROSTER_MAX}자리를 비워야 다시 막히지 않습니다.`:''}`; }
    const playable=per==='post'?ourGameOn(G.day+1):!G.unemp&&rainGames(G.day+1).some(x=>!x.overflow&&(x.h===G.user||x.a===G.user)&&!rainOut(x.h,G.day+1));
    if(playable){ const L1=milReturns(1), n1=rosterN(G.user,G.day+1); if(L1.length&&n1>ROSTER_MAX)return `내일 ${milRetTxt(L1)}이(가) 전역해 로스터가 ${n1}명이 됩니다. 경기 전에 ${ROSTER_MAX}명 이하로 맞춰야 진행할 수 있습니다.`; } /* 같은 날 입대자도 실제 병역 처리 기준(milOn)으로 빼고 센다(검수 11-09zk) */ /* 전역일 경기도 등록 규정 안에서(검수 11-08) */
    if(!playable)return ''; /* 내일 우리 경기가 없거나 확정 우천 취소면 날짜는 넘긴다. 날씨 조회는 저장·난수를 바꾸지 않는다. */ const d1=G.day+1, NT=G.nt&&G.nt.y===G.year&&NT_EV[G.nt.k]&&KD(...NT_EV[G.nt.k].from)===d1?ntCallIds(G.nt,d1):null, lv=p=>(p.mil&&p.mil.from===d1)||!!(NT&&NT.has(p.id)), rt=p=>(p.ntAway===d1&&p.ntFrom<=G.day)||(milServing(p)&&p.mil.until===d1);
    const can=Object.values(G.players).filter(p=>p.team===G.user&&!lv(p)&&(rt(p)||!isAway(p))&&entryEligible(p,d1)); /* 실제 콜업과 같은 자격으로 내일 부상·대표 복귀까지 한 번씩만 센다(검수 11-18 #450~451). */
    if(can.filter(p=>!p.isP).length<9)return '건강한 야수가 9명이 안 됩니다.'; if(can.filter(p=>p.isP).length<8)return '건강한 투수가 부족합니다.'; }
  return '';
}
/* 그날 엔진(playDay)이 치를 정규시즌 경기 쌍을 같은 순서로: 미룬 경기 먼저, 정규 편성 다음. 미룬 경기는 다음 진행일(내일)에 열린다. 캘린더·다음 경기·예고 선발·직관·관중 전망이 같은 목록을 읽는다(검수 11-09zo) */
function dayGames(day){ return rainGames(day).filter(x=>!x.overflow).map(x=>[x.h,x.a]); }
function ourGameOn(day){return !G.unemp&&(dayGames(day).some(pair=>pair.includes(G.user))||psOursOn(day));} /* 내일 열릴 우리 연기 경기도 경기일: 휴식일이어도 경기 전 선수단 검사(검수 11-09k) */
/* 화면은 하루마다 제어권을 돌려받는다. 엔진 호출은 같은 절차를 끝까지 동기 실행한다. */
// A slice is an input opportunity inside a day. Only the date yields of
// advanceSteps represent complete days eligible for display and saving.
const DAY_SLICE=Symbol('day in progress');
function runStepsSync(it){
  let r;
  do{ r=it.next(); }while(!r.done);
  return r.value;
}
function advance(mode,options={}){ return runStepsSync(advanceSteps(mode,options)); }
function* advanceSteps(mode,options={}){
  if(ovgmDraftDue())return {days:0,from:G.day,to:G.day,w:0,l:0};
  G.matchAwait=null; // 이전 버전에서 모든 경기마다 남긴 대기는 이어받지 않는다.
  playStyleFill(); /* traits 12-12: players created since the last advance (draft, signings, editor) get theirs once */
  const start=G.day; const o=dobj(start);
  const essential=!!options.essential, untilFA=mode==='fa';
  let target=options.target??(mode==='day'?start+1:mode==='week'?start+7:mode==='month'?dnum(o.m===12?o.y+1:o.y,o.m===12?1:o.m+1,1):start+400);
  if(mode==='ovNext')target=ovgmJob()?ovgmNextDay():start;
  if(mode==='month'&&target-start<2&&!ovgmJob())target=start+30;
  if(mode==='next'&&!G.unemp&&(period()==='off'||period()==='pre'))target=Math.min(target,start+(typeof easyStopsOff==='function'&&easyStopsOff()?21:7)); /* 비시즌·시즌 준비: 한 번에 최대 7일 */
  G.stops=[]; const r0=G.sea.rec[G.user]; const w0=r0.w,l0=r0.l, sea0=G.sea.y; let days=0;
  const weekly=mode==='event'||mode==='week';
  const gameBatch=mode==='event'&&!G.unemp&&(period()==='season'||Array.from({length:7},(_,i)=>start+i+1).some(ourGameOn));
  /* 기본 계속은 3경기. 휴식일은 세지 않고, 경기 없는 비시즌과 명시한 1주일 진행은 7일이다. */
  if(weekly){ G.dig={from:start+1,to:start,games:[],snap:digSnap(),rk:raceRankU(),ev0:(G.evs||[]).filter(e=>!e.done).length}; target=start+(gameBatch?21:7); } else if(mode!=='watch')G.dig=null; /* 예약한 중계로 넘어갈 때는 앞 경기 진행 요약을 남긴다(검수 11-06) */
  try{ while(G.day<target){
    if(untilFA&&G.fa?.y0===G.year&&!G.fa.closed&&G.day>=G.fa.openDay-1)break;
    if(essential)G.stops=[];
    try{ psCatchUp(G.day+1); }catch(e){} /* 지난 포스트시즌 차전도 경기 전 확인·중계 대기를 거친다(검수 11-09zo) */
    if(G.unemp)unempAuto();
    if(/^건강한/.test(blocker()))try{ entryManage(G.user,false); }catch(e){} /* 부족하면 감독이 먼저 2군에서 채운다 */
    dlgStep(); /* delegated manager vacancy / roster cap / draft (owner 12-12, 72_delegate) */
    if(blocker())break;
    /* 포스트시즌: 다른 팀 경기를 넘기다가 우리 경기까지 한 번에 지나치지 않게, 우리 경기 전날에 멈춘다(바로 다음 날이 우리 경기면 그 경기를 진행) */
    if(!essential&&days>0&&(!weekly||period()==='post')&&mode!=='day'&&mode!=='watch'&&psOursOn(G.day+1)){ if(!G.ps?.cur?.gi||psOursAt(G.day+1)?.label)stop(psOursAt(G.day+1)?.label?'일정':'포스트시즌',`내일 ${psOursTxt()}입니다. 라인업과 선발을 확인한 뒤 진행하세요.`); break; }
    const planned=gmPlanAt(G.day+1); if(G.simPlanned&&G.simPlanned.day<=G.day)G.simPlanned=null;
    if(!options.skipMatchStop&&mode!=='watch'&&ourGameOn(G.day+1)&&(G.watchPlanned?.day===G.day+1||G.simPlanned?.day===G.day+1||(planned?.k==='attend'&&!planned.done&&gmPlanLive(G.day+1,planned)&&!gmAbroadOn(G.day+1))||(!essential&&(options.interactive||typeof document!=='undefined')&&!G.unemp&&!(G.cfg&&G.cfg.psNoCast)&&psOursOn(G.day+1)))){G.matchAwait={day:G.day+1,mode,ps:psOursOn(G.day+1)};break;}
    if(evLastWarn())break; /* 관전 포함(검수 11-09z). 날짜를 넘기기 전에: 경기일이 겹쳐도 핵심 결정 마감 전 재알림이 빠지지 않게(검수 11-08) */
    if(options.sliced)yield* processDaySteps(true);
    else processDay();
    days=G.day-start; dlgStep(); /* a draft or vacancy that opens today is handled before the step ends, so Continue never stops on it */
    if(ovgmDraftDue())break;
    if(essential){
      G.res=null;
      G.stops=G.stops.filter(m=>(G.evs||[]).some(e=>!e.done&&e.mid===m.id&&(e.key||EV_KEY.has(e.k)||EV_GM.has(e.k))));
      if(G.stops.length||G.live||G.gameOver||G.demoEnd||evLastWarn())break;
      if(G.day<target)yield G.day;
      continue;
    }
    if(G.unemp){ unempAuto(); G.res=null; G.stops=G.stops.filter(x=>x.kind==='경력'||x.calNote!=null||x.kind==='드래프트'&&hsDir()); } /* cafe 12-16: an HS director stops when the pro draft opens to watch his seniors get picked */
    if(weekly){ const D=G.dig; D.to=G.day;
      if(G.res){ const n=G.games.filter(g=>g.day===G.day&&(g.home===G.user||g.away===G.user)).length; for(let i=0;i<Math.max(1,n);i++)D.games.push(G.day); G.res=null; } /* 더블헤더는 2경기로 센다(검수 11-09k) */
      if(period()==='season'&&D.games.length&&seriesEnd(G.day)){ try{ seriesNews(G.day); }catch(e){} }
      if(gameBatch&&D.games.length&&(period()==='post'||(G.ps&&G.ps.done&&G.ps.finDay>=G.day)||D.games.length>=3||seriesEnd(G.day)))break; /* 포스트시즌은 우리 경기마다 멈춘다(라인업·선발 확인). 정규시즌은 같은 상대와의 한 시리즈가 끝나면 멈춘다(검수 11-08: 다음 상대 경기까지 넘김) */
      if(G.stops.length||G.live||(G.draft&&!G.draft.done)||G.gameOver)break;
      { const op=(G.evs||[]).filter(e=>!e.done&&evStops(e)); if(op.some(e=>EV_KEY.has(e.k)&&e.day>start))break; /* 핵심 결정은 기한 하루 전에 한 번 더 멈춘다 */ if(evLastWarn())break; if(stopOn({kind:'트레이드'})&&(G.offers||[]).some(o=>o.day!=null?o.day>start:false))break; }
      if(D.games.length===0&&days>=(typeof easyStopsOff==='function'&&easyStopsOff()?21:7)&&period()!=='season')break; /* 비시즌: 한 번에 최대 7일(쉬운 진행은 21일, Codex play review 12-02) */
      if(G.unemp&&days>=14)break;
      if(G.day<target)yield G.day; continue; }
    if(G.stops.length||G.live||G.res||(G.draft&&!G.draft.done)||G.gameOver)break;
    if(evLastWarn())break; /* 한 달 진행 등 다른 버튼도 핵심 결정 기한 하루 전에 멈춘다(검수 11-06) */
    if(G.day<target)yield G.day;
  }}finally{
  if(weekly&&G.dig&&!G.dig.games.length)G.dig=null;
  const r1=G.sea.rec[G.user];
  G.lastAdv={days,from:start,to:G.day,w:r1.w-(G.sea.y===sea0?w0:0),l:r1.l-(G.sea.y===sea0?l0:0)};
  }return G.lastAdv;
}
/* 주간 요약용: 우리 선수 시즌 누적 기록 스냅숏 */
const DIGK=['pa','ab','h','bb','hr','rbi','d','tr','sb','outs','er','so','w','l','sv','hld','g','gs','sf','hbp'];
function injReturnVelText(p){ const h=injEpisode(p), F=p.injFx||[], f=F.find(x=>h&&x.injId===h.id)||[...F].reverse().find(x=>x.k===p.injK); if(!f)return ''; let txt=''; if(Number.isFinite(f.preVel)){ f.returnVel=veloOf(p); f.v=f.returnVel-f.preVel; txt=` 복귀 후 측정한 직구 구속은 ${f.returnVel}km/h로 수술·부상 전 ${f.preVel}km/h${f.v>0?'보다 '+f.v+'km/h 빨라졌습니다':f.v<0?'보다 '+(-f.v)+'km/h 느려졌습니다':'와 같습니다'}.`; if(f.need&&f.got<f.need&&Number.isFinite(f.finalVel))txt+=` 실전 회복을 마친 뒤 예상 구속은 ${f.finalVel}km/h입니다.`; } return txt+(f.fail?' 의무팀은 예전 구위를 완전히 되찾기는 어렵다고 봅니다.':''); }
function digSnap(){ const o={}; for(const p of playersOf(G.user)){ const h=seasonTotal(p,G.year,'1군'); o[p.id]=h?DIGK.map(k=>h[k]||0):DIGK.map(()=>0); } return o; }
/* 오늘 치른 우리 경기가 이 상대와의 시리즈 마지막인가: 다음 우리 경기 상대가 다르거나(휴식일 넘어도) 시즌이 끝나면 */
function seriesGame(g){const d=g.day??g.d,k=g.kind??g.k??'';return (g.home??g.h)===G.user||(g.away??g.a)===G.user?d>=G.cal.open&&d<=G.cal.end&&!/차전|결정전|시범|친선|연습|올스타/.test(k):false;}
function seriesGames(d){const L=[],ids=new Set(),legacy=new Set(),key=g=>[g.day,g.home,g.away,g.hs,g.as,g.res].join(':');for(const x of [...(G.games||[])].reverse()){const g={...x};if(!seriesGame(g)||g.day>d)continue;L.push(g);if(g.gid!=null)ids.add(g.gid);else legacy.add(key(g));}for(const x of G.sea?.ulog||[]){const g={day:x.d,home:x.h,away:x.a,hs:x.hs,as:x.as,res:x.res,kind:x.k,gid:x.gid};if(!seriesGame(g)||g.day>d||(g.gid!=null?ids.has(g.gid):legacy.has(key(g))))continue;L.push(g);if(g.gid!=null)ids.add(g.gid);}return L.sort((a,b)=>a.day-b.day||(a.gid??0)-(b.gid??0));}
function seriesEnd(d){const L=seriesGames(d),g=L.at(-1);let cur=g&&g.day>=d-1?[g.home,g.away]:null;for(let k=d;k>=d-1&&!cur;k--)cur=dayGames(k).find(x=>x.includes(G.user))||null;if(!cur)return true;for(let k=d+1;k<=d+5;k++){const m=dayGames(k).find(x=>x.includes(G.user));if(m)return m[0]!==cur[0]||m[1]!==cur[1];}return true;}
function userRank(){ try{ return rankOf(G.user); }catch(e){ return 0; } }
/* 공식 순위: 공동 순위, 순위 결정전을 치른 뒤에는 그 결과(결정전 전에는 공동 그대로, 검수 11-09zn) */
function rankOf(tid){ const P=G.ps; if(P&&P.order){ const i=P.order.findIndex(x=>x.tid===tid); if(i>=0){ if(P.regularTieOrder&&!P.cur?.regularTie||P.lg2)return i+1; for(const x of P.tbRes||[]){ if(P.lg2Pend&&x.group)continue; /* two leagues: a league tie game's pos is a league place; rankOf stays the overall rank, so read the list position (plan stage 0) */ if(x.w===tid)return x.pos; if(x.l===tid)return x.pos+1; } const r=tieRank(P.order,tid); return (r===1||r===5)&&P.order.filter(x=>tieRank(P.order,x.tid)===r).length===2?r:i+1; } } return tieRank(standingsNow(),tid); } /* 정규시즌이 끝나면 공식 순위(KBO: 1·5위 동률은 결정전, 그 외는 상대 전적 → 다득점 → 전년 순위 = 결산 order와 같음). 시즌 중과 결정전(1·5위 두 팀 동률)을 치르기 전에는 공동 순위(검수 11-09zzd) */ /* 공동 순위 기준(검수 11-08: 같은 순위인데 3위 → 1위로 보임) */
/* 시즌 제한(현재 꺼 둠): 켜면 첫 시즌을 마치고 스토브리그 직전에서 멈춘다 */
const GAME_VER='0.9'; const DEMO={on:false,seasons:1}; /* 무료 정식 공개: 시즌 제한 없음 */
function demoOver(){ return DEMO.on&&G.year>=(G.startY||2026)+DEMO.seasons-1&&!G.unemp; }
function injReturnMail(p,I){
  const fx=injFxNow(p), hd=(injEpisode(p)||{}).days||0;
  const t=`${p.name}이(가) ${I?I.n+'에서':'부상에서'} 돌아왔습니다.${fx.length?' 실전 감각과 몸 상태는 경기를 뛰면서 되찾아야 합니다.':''}${injReturnVelText(p)}${I&&I.re?` 복귀 후 ${I.re[1]}일 동안은 재발 위험이 높습니다.`:''}`;
  if(injDelegOn())return note('복귀',t,p.id,`${p.name} · ${I?I.n:'부상'}에서 복귀`);
  /* Pause only for regulars out at least 10 days, or any player out at least 45 days. */
  const important=(hd>=10&&p.e1&&(()=>{ try{ return isRegular(p); }catch(e){ return false; } })())||hd>=45;
  return important?mail(FROM.복귀,headline(t),t,{ref:p.id,kind:'복귀',acts:kindActs('복귀',p.id),imp:true}):note('복귀',t,p.id);
}
function processDay(){ return runStepsSync(processDaySteps(false)); }
function* processDaySteps(sliced){
  // Close the previous manager's tenure before the day (a user decision)
  // and again before play (an AI dismissal can happen earlier in the day).
  try{ legTrack(); legPresSync(); }catch(e){}
  const parts=dayWork(sliced), cache=sliced?{}:null;
  // Release the player-list cache at every boundary. No roster scope,
  // alternative random stream or unfinished match crosses an input yield.
  const next=()=>parts.next();
  try{ while(!apHold(next,cache).done)yield DAY_SLICE; }
  finally{ parts.return(); }
  // A new signing can fill a 40-man slot between weekly waiver checks.
  if(G.ovgm&&ovgmLive()&&G.ovr?.fm)r40Trim();
}
function* dayWork(sliced){ if(faDecisionBlock())return; if(!G.aiTruth&&!WORLD_BUILD)G.aiTruth=1; if(!WORLD_BUILD&&period()==='pre'&&G.cal&&G.day<G.cal.camp&&G.fat0Y!==G.year){ G.fat0Y=G.year; for(const p of Object.values(G.players))p.fat=0; } /* review 12-05: a new game starts in January with 2025 fatigue still on players (newYear clears it only from the second season). RNG-free, once per year */ try{ finPlanSnap(); }catch(e){} /* budget-by-category snapshot per budget lock (19b, owner 11-26) */ /* owner 11-26: AI sees true potential from the first played day (16_trade potSeenD) */ syncMinSal(); try{ leaveSweep(); }catch(e){} if(G.day%7===0&&G.agV===2)try{ agCapFix(); }catch(e){ console.error(e); } /* 에이전트 정원(15명·구단당 3명): 트레이드·FA 이적 뒤 넘친 고객을 한 주에 한 번 정리(난수 안 씀) */
  if(G.demoEnd)return;
  try{ plogDaily(); }catch(e){} /* 날짜를 넘기기 전에: 오늘 단장이 바꾼 감독·코치 자리를 오늘 날짜로 인물 이력에 적는다(검수 11-17 #201) */
  // Preserve final-day live bids before advancing the market or expiring offers.
  if(!WORLD_BUILD&&G.galTips)try{ for(const q of galTips())galTipRemember(q); }catch(e){ console.error(e); }
  G.day++; const day=G.day, o=dobj(day);
  try{ bdMigrate(); }catch(e){} /* 생년월일: 새로 생긴 선수의 월일을 번호가 정해진 뒤 채운다(번호 해시, 난수 없음, 04b_birth) */
  try{ staffOffDaily(); }catch(e){ console.error(e); } /* 12-16 staff off (24n): tick markers, managerless clubs */
  if(!staffOff())try{ asstCapacityDaily(); }catch(e){} /* 시설 축소로 사라진 보조 코치 자리는 그날 계약·정산에 반영한다. */
  try{ ownerTrustWatch(); }catch(e){}
  if(day===KD(11,1)&&demoOver()){ G.day--; G.demoEnd=true; stop('체험판',`${G.year}시즌을 모두 마쳤습니다. 체험판은 여기까지입니다. 홈 화면에서 한 시즌 기록을 확인하세요.`); return; }
  if((o.m===9||o.m===10)&&o.d===1&&period()==='season'&&!staffOff()){ try{ staffExpNote(); }catch(e){} } /* 8월 1일(coachMarketMonth)에 이어, 그 뒤 새로 생긴 만료 대상만 */
  if(o.d===1&&o.m!==1)try{ rmSnap(); }catch(e){} /* 우리 선수 월별 능력치 기록(1월은 겨울 성장 뒤에) */
  if(o.m===1&&o.d===1){ if(contractOpenDue(day))contractOpen(); yearTurn(); } /* 12-17: salary talks opened the day after a Dec 31 settlement still come before the year turn. */ /* 미결산 시즌이 있으면 새해 처리는 결산 뒤로 미룬다(검수 11-18 #566). */
  else if(o.d===1&&foreignOpen())refreshFMarket(12,3);
  calNotesDaily();
  if(o.d===1||o.d===15)try{ faLeftAi(); }catch(e){} /* owner 11-26: 미계약 FA market */
  try{ b3Daily(); }catch(e){} /* owner 12-02: three budgets for the new fiscal year (19d), off in world build */
  if(G.scn)try{ scnDaily(o); }catch(e){ console.error(e); } /* scenarios 12-12: milestones (no RNG); before pcEvYear so the crisis club's second-season cut is set first */
  if(o.m===11&&o.d===12)try{ pcEvYear(); }catch(e){} /* owner 11-26: parent-company finance events (19_budget) */
  if(o.d===1)try{ freeAiMonthly(); sponMonthly(); }catch(e){}
  if(sliced)yield;
  if(o.d===1&&scRulesOn())scNetTick();
  if(o.d===1)try{ scoutAutoMonthly(); }catch(e){}
  scWorldWatchDaily();
  if(o.d===1)try{ stAiStaff(); }catch(e){}
  if(o.d===1)try{ relsMonth(); }catch(e){} /* AI 단장끼리 식사·연락, 다른 구단 단장의 초대(84b_person_rels) */
  if(o.d===1)try{ posReqMonth(); }catch(e){}
  if(o.d===1)try{ fAdaptMonthly(); }catch(e){} /* 외국인 선수 적응 곡선(73_foreign_drama) */
  if(o.w===1)try{ fDramaWeekly(); }catch(e){} /* 외국인 선수 향수병·불화·태업·꾀병 */
  try{ slDaily(); }catch(e){} /* 선수 스토리라인(31_storylines) */
  if(o.d===1)try{ misbehaveMonth(); }catch(e){}
  if(o.d===1)try{ rSnapAll(); starCheck(); }catch(e){}
  if(o.d===1)try{ fanMonthly(); }catch(e){} if(o.d===1)try{ fanAwayMonthly(); }catch(e){} /* 팬 마케팅 운영비·채널 수입 */
  if(o.d===15)try{ smNews(); }catch(e){} /* 스타 마케팅 캠페인 기사 */ /* 능력치 변화 표시(약 6개월 전과 비교) */
  if(o.d===1&&o.m>=6&&o.m<=9&&period()==='season')try{ titleRaceNews(); }catch(e){}
  try{ awRaceDaily(); }catch(e){ console.error(e); } /* MVP 레이스·신인왕 경쟁 기사(93_award_race) */
  try{campAttendanceDay(day);}catch(e){}
  if(day===KD(11,1))try{ mlbScoutMail(); }catch(e){} /* owner 11-28: MLB scout grades */ try{ pgoDaily(day); }catch(e){} /* 12-19 club posting offers by AI clubs (61q) */
  if(day===KD(11,5))try{ fcampStart(); }catch(e){} if(day===KD(11,25))try{ fcampEnd(); }catch(e){}
  try{ combineDaily(day); }catch(e){ console.error(e); }
  try{ amDaily(day); }catch(e){ console.error(e); } try{ famDaily(); }catch(e){ console.error(e); } /* family ties: one boot pass on the first played day (84d) */ /* 고교·대학 경기(13_amateur_league): 단장 관전(gmPlanDaily)보다 먼저 */ try{ draftPressNews(day); }catch(e){} try{ dmDaily(day); }catch(e){ console.error(e); } try{ ovsStoryDaily(); }catch(e){}
  try{ sponDaily(); if(o.w===1)mvWeekly(); }catch(e){}
  if(o.w===1)try{ tbWeek(); }catch(e){} if(G.cal&&day===G.cal.end+1)try{ tbWeek(true); }catch(e){}
  ownershipDaily();
  try{ stDaily(); }catch(e){} try{ cmDaily(); }catch(e){}
  try{ ivDaily(); }catch(e){}
  if(sliced)yield;
  try{ galDeskDaily(); galTipDaily(); }catch(e){ console.error(e); }
  try{ fan30Daily(); }catch(e){} /* active-fan snapshots, 37c */ try{ fanLeakDaily(); }catch(e){} try{ fanPulseDaily(); }catch(e){} try{ truckWeekly(); }catch(e){} try{ legendDaily(); }catch(e){} /* club legends (22d) */
  try{ cwDaily(); }catch(e){} try{ aiPlanDaily(); }catch(e){} try{ gmAiFieldDaily(); }catch(e){} try{ achFirstDaily(); }catch(e){} try{ gmPlanDaily(); }catch(e){} try{ champDaily(); }catch(e){} if(!staffOff())try{ mgrVisit(); }catch(e){} try{ fdEvalDaily(); }catch(e){}
  try{ awPredDaily(); }catch(e){} /* 시상식 전날 예상 기사(93_award_race) */
  try{ awardsDaily(); }catch(e){} /* 미결 시상은 발표 연도와 실제 날짜로 처리한다. 연말에 정한 작년 시상도 다음 해에 이어진다. */
  dailyCost(); try{ stadDaily(); newStadDaily(); }catch(e){} try{ promoDaily(); }catch(e){} try{evDaily();}catch(e){} try{ extNgDaily(); }catch(e){ console.error(e); } /* 12-18: expired extension windows fold (42_agents ctExpire) */ try{ tpDaily(); }catch(e){} try{ twDaily(); }catch(e){ console.error(e); } try{ cvDaily(); }catch(e){ console.error(e); } /* 투타 전향 요청·AI 권유(47c_convert) */ try{ fPubDaily(); }catch(e){} try{ ovsDaily(); }catch(e){} try{ compDaily(); }catch(e){} try{ wvDaily(); }catch(e){} try{ sd2Daily(day); }catch(e){} try{ tryDaily(day); }catch(e){ console.error(e); } /* 미지명 육성 계약·공개 트라이아웃(94_tryout) */ try{ proStaleFix(); }catch(e){ console.error(e); } /* 어떤 길로 계약했든 신인 후보 표시가 남지 않게(카페 11-17, 난수 없음) */ try{ gameRulesMail(day); }catch(e){} try{ marketDaily(); }catch(e){}
  milDaily();
  recoverAll(1);
  if(o.w===0)for(const p of Object.values(G.players)){ if(p.sf&&p.sf.y===G.year)p.sf.m=clamp((p.sf.m||0)*.65+N(0,(p.foreign?.75:.55)*volF(p)),-2.5,2.5); /* 기복이 큰 선수는 슬럼프·상승세 폭도 크다 */ }
  for(const p of Object.values(G.players)) if(p.pain)try{ injPainTick(p); }catch(e){ console.error(e); } /* 12-06i: deferred layoff after 진통제 투혼 */
  for(const p of Object.values(G.players)) if(p.injOut>0){ if(injRecoveryTick(p)){ const I=INJ[p.injK]; if(I&&I.re)p.reInj={k:p.injK,left:I.re[1],m:I.re[0],d:G.day}; if(p.team===G.user)injReturnMail(p,I); delete p.injK; } }
  if(day!==G.cal.open)try{ fTmpDaily(); }catch(e){} /* 재활이 끝난 날 바로 외국인 복귀 결정(검수 11-09t: 하루 늦게 떴다) */
  if(sliced)yield;
  if(!staffOff())try{ medDaily(); }catch(e){ console.error(e); } /* 12-09 medical department (24m) */
  if(!staffOff())try{ frtDaily(); }catch(e){ console.error(e); } /* 12-13 front-office departments (95) */
  try{ injDaily(); loadDaily(); if(o.w===1&&G.day>G.cal.open)loadWeekly(); }catch(e){}
  const c=G.cal;
  if(day===KD(2,1)||day===KD(6,1))try{ posPlanAll(); }catch(e){}
  if(day===KD(2,1)){
    for(const t of G.teams)if(t.id!==ME())aiForeignFillAll(t.id);
    delegatedForeignRun('fill',aiForeignFillAll);
  }
  if(day===KD(1,10))faUnsignedNote();
  if(faCloseDue(day))faClose(); /* 12-17: close once the close day has passed (late markets keep their length, 08_year_turn faCloseDay) */
  if(day===KD(1,31)&&G.contract&&!G.contract.done){ { let g=0; while(fReCapInfo().over>0&&g++<4){ const C=G.contract; const k=C.foreignEnd.map(id=>G.players[id]).filter(p=>p&&p.foreign==='용병'&&!C.foreignDrop.includes(p.id)).sort((a,b)=>b.newSal-a.newSal)[0]; if(!k)break; C.foreignDrop.push(k.id); (G._fDropAuto=G._fDropAuto||[]).push(k.name); } } confirmContracts(true); { const L=G._fDropAuto||[]; delete G._fDropAuto; if(L.length)mail('운영팀','연봉 마감: 외국인 총액 한도로 결별',`외국인 재계약 합계가 총액 한도를 넘어 연봉이 가장 높은 선수부터 결별했습니다: ${L.join(', ')}. 나머지 선수는 합의한 조건으로 계약했습니다.`,{imp:true,kind:'연봉'}); } { const h=Object.values(G.players).filter(p=>p.hold&&p.team===G.user).length; stop('연봉',`연봉 계약 마감일입니다. 남은 선수는 제시안대로 계약했습니다.${h?` 요구액과 차이가 큰 ${h}명은 사인하지 않아 미계약입니다.`:''}`); } }
  if(day===c.camp)campStart({squads:true});
  if(day===c.campEnd)campEnd();
  try{ fineDaily(day); }catch(e){ console.error(e); } /* 구단 내규 벌금(93b_fines) */
  try{ sprcDaily(day); }catch(e){ console.error(e); } try{ sisDaily(day); }catch(e){ console.error(e); } /* 해외 자매결연(98_sister_club.js) */ /* 스프링캠프 장소 예약·캠프 부상·연습경기·시범경기(97_spring_camp.js) */
  if(sliced)yield;
  if(day===c.open-1){ G.entryY=G.year; for(const t of G.teams){ setEntry(t.id); t.rot=0; } for(const p of Object.values(G.players))if(p.isP)delete p.lastStart; stop('일정',`내일(${dmd(c.open)}) ${G.year} 시즌이 개막합니다. 개막 엔트리가 정해졌습니다. 선수단 구성은 오늘까지 점검하세요.`); }
  if(day===c.exh&&c.exh<c.open)try{ goalsPreseason(); }catch(e){ console.error(e); }
  ownerSeasonStart(day,true);
  if(day===c.exh+1&&c.exh<c.open)try{ mcfPlan(); }catch(e){ console.error(e); } /* 시범경기 둘째 날: 감독 시즌 구상 */
  if(day===c.open){ openingDay(); try{ fTmpDaily(); }catch(e){} G.fut0={y:G.year,m:Object.fromEntries(playersOf(G.user).map(p=>[p.id,ovr(p)]))}; }
  if(day===KD(7,17)&&!G.unemp&&G.sea&&G.sea.y===G.year){ try{ deadlineDecision(); }catch(e){} }
  if(day===KD(7,24)||day===KD(7,28)){ try{ deadlineRumors(day===KD(7,28)); }catch(e){} }
  if(day===KD(7,24))stop('일정','트레이드 마감까지 7일 남았습니다. 7월 31일 이후 포스트시즌이 끝날 때까지 트레이드할 수 없습니다. 다른 구단 제안이 몰리는 시기입니다.');
  if(day===tradeDL())stop('일정','오늘 자정 트레이드가 마감됩니다. 남은 제안과 협상을 오늘 안에 정리하세요.');
  if(day===KD(6,1))try{ declApply(); }catch(e){} if(day===KD(8,8)){ const n=foreignOf(G.user).filter(p=>p.foreign==='용병'&&!p.ftmp&&healthy(p)).length; (n<fMaxYB(G.user,G.year)?stop:note)('일정',`외국인 선수 포스트시즌 등록 마감(8월 15일)까지 7일 남았습니다. 건강한 외국인 선수 ${n}명.`); }
  if(o.d===1&&o.m>=5&&o.m<=9&&period()==='season'){ try{ futuresReport(); }catch(e){} }
  if(sliced)yield;
  aiPersonalDaily();
  if(o.d===1){ try{ if(o.y===G.year)personalMonthlyPay(); }catch(e){} try{ personalMonth(); }catch(e){ console.error(e); } try{ growSnap(); }catch(e){} } /* 미결산으로 새해가 늦으면 1월 급여도 새해 처리 뒤 지급한다. */
  allStarDaily(); ggVotingDaily();
  if(day===KD(3,1)&&day<c.draft)try{ draftSeasonMail(); }catch(e){}
  if(day===c.draft-14&&!G.unemp&&!(G.scouts||[]).some(s=>(s.role||'am')==='am'))try{ mail('스카우트팀','신인 드래프트 2주 전: 아마추어 스카우트가 없습니다','지금은 아마추어 담당 스카우트가 한 명도 없어 드래프트 후보의 잠재력이 모두 \'?\'로 나옵니다. 지역 아마추어 담당을 배치하면 그 지역 후보부터 잠재력 추정이 보입니다. 배치하지 않으면 자동 지명은 스카우트·언론 순위로만 고릅니다.',{kind:'스카우트',imp:true,acts:[{l:'스카우트 배치',a:'go',v:'staff:scouts'}]}); }catch(e){} /* 플레이 테스트 11-13: 드래프트 당일에야 스카우트가 없다는 걸 알았다 */
  if(day===c.draft-1)try{ draftRosterWarn(); }catch(e){} /* cafe 11-28: room for our picks */
  if(day===c.draft)startDraft();
  if(entryOn()&&(period()==='season'||period()==='post')){ const wk=o.w===1&&period()==='season'; pofHold(()=>{ for(const t of G.teams)entryManage(t.id,wk&&(t.id!==ME()||R()<.7)); }); /* perf review3: entry moves change e1 only, never membership */ if(wk)for(const t of G.teams)try{ aiYsUp(t.id); }catch(e){ console.error(e); } } try{ cpromStDay(); ctwPendDaily(); }catch(e){} /* contract window promises (61b) */ { const memo=!_rosM; if(memo)rosterMemoOn(); try{ for(const t of G.teams)try{ roleSync(t.id); }catch(e){} } finally{ if(memo)rosterMemoOff(); } } /* perf 11-21: role sync only sets p.role, never roster membership, so roster lists are read once */ /* 하루 한 번 보직 확정(뎁스 조회는 보직을 바꾸지 않는다, 검수 11-09zh) */ try{ regDaily(); }catch(e){} /* 포스트시즌에 들어가면 확장 엔트리(33명)를 기본 한도로 줄인다 */
  try{ gpSubDaily(); }catch(e){ console.error(e); } /* cafe 12-18: a regular back from injury retakes the slot his stand-in held in the agreed plan (47d_game_plan, no main RNG) */
  try{ rainDay(day); }catch(e){ console.error(e); } /* 우천 취소·재편성(93_rain): 그날 경기를 치르기 직전 */
  if(c.sched[day]||((G.makeup||[]).length||(G.suspG||[]).length&&suspDue(day).length)&&period()==='season'){
    if(sliced)yield* playDayWork(day);
    else playDay(day);
  } /* 93b_incidents: suspended games resume on an off day */
  try{ mcfDaily(); }catch(e){} try{ kbnDaily(day); }catch(e){ console.error(e); } try{ incDaily(day); }catch(e){ console.error(e); } try{ lcalDaily(day); }catch(e){ console.error(e); } /* league calendar news (95c_league_cal) */ /* 리그 뉴스·해외 뉴스(95_kbo_news): 그날 경기 뒤 */ /* 감독 경질 조건부 승인: 그날 경기를 치른 뒤 판정(검수 11-17 #248: 마지막 날 경기로 채운 조건) */
  if(period()==='season'&&!G.unemp&&seriesGames(day).some(g=>g.day===day)&&seriesEnd(day)){ try{ seriesNews(day); }catch(e){} } /* 재처리 경기만 열린 날도 실제 경기 기록으로 시리즈를 마감한다(검수 11-18 #546). */
  if(sliced)yield;
  try{ if(sliced)yield* flDayWork(day); else flPlayDay(day); }catch(e){ console.error(e); } /* 퓨처스리그(2군) 경기 */ try{ gmPlanFarmDaily(); }catch(e){} /* 단장 2군 관전·방문은 그날 2군 경기 뒤 */
  if(day===KD(9,1)){ for(const t of G.teams)if(t.id!==ME())try{ aiFloorFix(t.id); }catch(e){} try{ flrDelegate(); }catch(e){ console.error(e); } } /* 정규시즌이 끝난 뒤 올린 연봉은 그해 지급이 없어 하한 제재만 피했다: 시즌 뒤 보정은 하지 않는다(검수 11-09zzb) */ /* AI 구단은 시즌 막판 하한을 다시 확인해 주축과 연장계약으로 맞춘다 */
  if(sliced)yield;
  closeRegularSeason(day);
  if(G.ps&&!G.ps.done)try{ psDay(day); }catch(e){ console.error('포스트시즌 경기 처리 실패',e); } /* 다음 날 psDay가 밀린 차전부터 다시 잡는다(검수 11-09k) */
  try{ if(cwOn()&&G.cal)cwOrdDaily(); }catch(e){}
  try{ scFsFix(); }catch(e){} /* 스카우트 지역 이해도 근무일(35h) */
  try{ rfDaily(); }catch(e){} /* 영입 집중 주간 추천(35i) */
  broadcastRenew();
  try{ agcMonthly(); }catch(e){} /* 해외 에이전시 월간 소개(35j) */
  try{ finAdviceDaily(o); }catch(e){ console.error(e); } /* 12-18 finance-head advice before the reserve sweep (19i); replaces the 10/1 notice of 11-13 */ /* 구단주 지시 판정은 그날 경기를 치른 뒤: 기한 당일 경기 결과·관중·타석까지 넣는다(검수 11-09zzd) */
  try{ cheerDaily(); }catch(e){} /* 응원단 휴식은 그날 경기(무대)를 다 치른 뒤(검수 11-09zza) */
  if(G.ps&&G.ps.done&&G.ps.finDay<=day&&!(G.last&&G.last.y===G.year)){ settlement(); try{ fineSeasonEnd(); }catch(e){ console.error(e); } try{ relsSeason(G.last&&G.last.y||G.year); }catch(e){} try{ cpromSeason(G.last&&G.last.y||G.year); }catch(e){} /* 계약 약속 확인(계약 2단계). 늦게 복구한 가을 저장도 원래 결산일을 유지하며 한 번 결산(검수 11-18 #548). 지난 결산일의 저장도 한 번 마친다(검수 11-18 #566). */ try{ stadSeasonNote(); }catch(e){} try{ draftRetro(); }catch(e){} }
  /* 스토브리그는 결산이 끝난 뒤에만 연다(포스트시즌이 길어져 결산이 11월로 밀려도 순서가 뒤집히지 않게) */
  if(day>=KD(11,1)&&dobj(day).m>=11&&G.rolled!==G.year&&G.last&&G.last.y===G.year){ offseason(); offseasonMgr(); try{ stadAI(); }catch(e){} }
  if(day>=KD(11,2)&&G.rolled===G.year&&G.fa&&!G.fa.open&&!G.fa.closed&&G.faAnnY!==G.year){ G.faAnnY=G.year; faAnnounce(); } /* 결산(스토브리그 시작)이 11월 2일보다 늦어도 공시한다 */
  if(sliced)yield;
  teamMeetingDaily(day);
  if(G.fa&&G.fa.open&&!G.fa.closed&&day>=G.fa.openDay)faDay(day);
  if(contractOpenDue(day))contractOpen(); /* 12-17: 12/1, or the day after a late settlement (08_year_turn contractOpenDue) */
  try{ salTalkDaily(day); }catch(e){} try{ holdDaily(day); }catch(e){}
  if(day===KD(12,10)){ try{ capCouncil(); }catch(e){} }
  try{ assocDaily(day); }catch(e){} try{ kpaDaily(day); }catch(e){} /* players' association (68b_kpa) */ try{ lgbDaily(); }catch(e){} /* 12-19 league bodies abroad and school bodies (68d) */ try{ obcSync(); }catch(e){} /* retired-player careers (33c) */ try{ ovlnDaily(); }catch(e){} /* overseas league news (95d) */ try{ lgrDaily(day); }catch(e){} try{ plogDaily(); }catch(e){} try{ uidSync(); }catch(e){} /* 12-19 unified ids c1: people hired or created today get a number (96u_uid) */ try{ expDaily(day); }catch(e){} try{ pwatchDaily(); }catch(e){} try{ devQDaily(); }catch(e){} try{ devRemindDaily(); }catch(e){} try{ limDaily(); }catch(e){ console.error(e); } /* deadline alerts D-7/D-1 (07l_limits) */ try{ gmHofDaily(day); }catch(e){} { const od=dobj(day); if(od.m===9&&od.d===1)try{ retireNotice(); }catch(e){} if(od.m===2&&od.d===1)try{ lastSeasonDecl(); }catch(e){} try{ retConsiderDaily(day); }catch(e){} try{ injRetDaily(day); }catch(e){ console.error(e); } } try{ tabDaily(day); }catch(e){} try{ ppDaily(); }catch(e){} try{ aiPressDaily(); }catch(e){} { const od=dobj(day); if(od.d===1&&od.m>=6&&od.m<=8&&!staffOff())try{ mgrMidSeason(); }catch(e){} if(od.d===1)try{ unempStaff(); }catch(e){} if(od.d===1)try{ mplMonth(); }catch(e){} } try{ autoDaily(day); }catch(e){} /* 업무 맡기기 */ /* 협회: 협회장 선거 후보 발표(11/10)·실행위원회 소집(12/3)·이사회 선거(12/15) */
  if(day===KD(12,15)){ try{ milWarn(); }catch(e){} }
  if(day===G.cal.open-7&&aiWinOn())for(const t of G.teams)aiSpringKeep(t);
  if((day===KD(7,1)||day===KD(9,1))&&aiWinOn())for(const t of G.teams)aiPreFaKeep(t);
  if(day===KD(1,31)||day===G.cal.open-2)aiCapAll();
  if(sliced)yield;
  if(o.w===0){ try{ pwrWeek(); }catch(e){} } /* 주간 파워랭킹 */
  if(o.w===1&&!WORLD_BUILD){ try{ injRiskWeekly(); }catch(e){ console.error(e); } try{ injRiskAiRest(); }catch(e){ console.error(e); } } /* 12-11 weekly 의무팀 risk report (46e), user club, no RNG */
  if(o.w===0){ for(const t of G.teams){ if(t.id!==ME()&&rosterN(t.id)>ROSTER_MAX-3)trimRoster(t.id,ROSTER_MAX-3,true); /* 12-18: the AI margin trim skips new arrivals (newArrival) */ if(t.id!==ME())try{ aiDeadwood(t.id); }catch(e){} } try{ rostWeek(); }catch(e){ console.error(e); } /* delegated roster upkeep: the same weekly rule for the user club (owner 12-12) */ try{ scgdWeek(); }catch(e){} /* 국내 스카우트 센터(owner 11-30) */ /* AI는 군 제대·부상 대체 자리를 남기려고 한도보다 3명 적게 운영한다 */ for(const m of G.mail){ if(m.imp&&m.kind==='일정'&&G.day-m.day>=3)m.imp=false; } /* 날짜가 지난 일정 안내는 '중요'만 내린다. 소식을 저절로 읽음 처리하지 않는다(단장이 읽거나 '모두 읽음'을 눌러야 읽음) */ futuresWeek();
    if(sliced){ yield; yield* aiWeekWork(true); yield; }
    else aiWeekly();
    moraleWeek();
    if(sliced)yield;
    try{ aiTalkWeek(); aiChemWeek(); }catch(e){} try{ aiPressWeek(); }catch(e){} /* 다른 구단 면담·분위기 관리(99b_ai_people) */ try{ pdWeek(); }catch(e){} try{roleWeek();}catch(e){} try{ rpWeek(); }catch(e){} try{ gpWeek(); }catch(e){} /* 12-06g game plan review (47d_game_plan) */ try{ posWeek(); }catch(e){}
    if(sliced)yield;
    try{ callWishWeek(); }catch(e){} try{relSnap();}catch(e){} if(G.coach&&!staffOff())try{coachMarketMonth();}catch(e){} try{evWeek();}catch(e){} try{treqWeek();}catch(e){}
    if(sliced)yield;
    devWeek(); try{ tpWeek(); }catch(e){} /* weekly team plan + special requests (76b) */ try{ trnBase(); }catch(e){} try{ trnWeek(); }catch(e){} if(period()==='season')updateLg(G.year); }
  tutTick();
  const nx=dobj(day+1); if(nx.d===1&&day>=c.open&&day<=c.end+1)monthReport(o.m); if(nx.d===1){ try{ finMonth(o.m); }catch(e){} }
  if(day===c.end){ const S=G.sea, r=S.rec[G.user], mk=S.mark||{w:0,l:0,t:0}; if(r&&r.w+r.l+(r.t||0)>mk.w+mk.l+(mk.t||0)){ S.months.push({m:dobj(c.end).m+'월',w:r.w-mk.w,l:r.l-mk.l,t:(r.t||0)-(mk.t||0)}); S.mark={w:r.w,l:r.l,t:r.t}; } } /* 정규시즌 마지막 날 남은 달을 바로 마감 */
  offerDropCool(); G.offers=(G.offers||[]).filter(x=>{ if(x.exp<day||!tradeOpen()){ addLog(`${tname(x.from)}의 트레이드 제안이 ${x.exp<day?'만료':'트레이드 마감으로 무효가'}되었습니다.`); offerMailDone(x.id); return false;}
    const why=offerBlockMsg(x); if(why){ note('트레이드',`${tname(x.from)}이(가) 트레이드 제안을 철회했습니다. ${why}`); offerMailDone(x.id); return false; } /* 그사이 성사될 수 없게 된 제안은 자동 철회 */ return true; });
  playPromiseTick(); /* 그날 실제 출전을 반영한 약속은 소속 구단·연도와 함께 즉시 이행한다(#746·747·749). */
  if(o.w===0)injWeekMail();
  if(sliced)yield;
  lateYearTurn();
  obsWatchFix(); /* 하루 중 채용·이직·은퇴로 줄어든 집중 관찰 정원도 즉시 반영(#654) */
  try{ fgnDaily(); }catch(e){ console.error(e); } /* fgn-guide 12-12: early agent offers, inbox alerts (73b, no main RNG) */
  try{ gpPrepMail(); }catch(e){ console.error(e); }
  try{ watchListPrune(); }catch(e){} /* 12-06y 관찰명단: retired/deleted/signed ids leave the watch lists (RNG-free) */
}
function specialKind(day,hid,aid){
  if(hid!==G.user&&aid!==G.user)return null;
  const rec=G.sea&&G.sea.rec&&G.sea.rec[G.user];if(day>=G.cal.open&&rec&&rec.w+rec.l+(rec.t||0)===0)return '개막전'; /* 우천 뒤 실제 첫 경기만 개막전이다. DH 두 번째는 이미 경기 수가 있다(검수 11-18 #541). */
  const o=dobj(day);
  if(o.m>=9){ const st=standingsNow(); const ia=st.findIndex(x=>x.tid===hid), ib=st.findIndex(x=>x.tid===aid); const gb=(a,b)=>Math.abs((a.w-a.l)-(b.w-b.l))/2;
    if(raceOn()){ if(ia<0||ib<0||lg2Of(hid)!==lg2Of(aid))return null; const ra=raceEq(hid,ia+1), rb=raceEq(aid,ib+1); if(Math.max(ra,rb)<=7&&gb(st[ia],st[ib])<=1.5&&Math.min(ra,rb)<=5)return '순위 경쟁'; return null; } /* two leagues (plan stage 4): a race inside one league, places on the 10-club scale */
    if(Math.max(ia,ib)<=6&&gb(st[ia],st[ib])<=1.5&&Math.min(ia,ib)<=4)return '순위 경쟁'; }
  return null;
}
/* 중계로 볼 우리 경기 직전 선수 기록(저장하지 않는 메모리 사본): 중계 중 선수 화면에서 그 경기 결과(투구 수·세이브·좌우·타구 분포)가 먼저 보이지 않게(검수 11-08) */
let SPOIL_SNAP=null; const SPOIL_K=['gl','ld','armw','loadWarnDay','lastApp','lastPc','lastStart','prevApp','lsD','lsS','spl','spr','splP','sprP','fat','fatPlayed','fatStart','l10','hist','psY','r','velo','pot','injOut','injK','injB','injC','injHist','injId','injTick','injFx','inj','ucl','reInj','rush','rushRet','rushId','fPlayInj']; /* 부상·실전 회복으로 바뀐 구속·능력과 누적 팔 부하도 경기 직전 값으로 표시한다(검수 11-18 #463). 같은 목록을 중계 저장에도 쓴다. */
function spoilYear(g){return g.season??(/차전/.test(g.kind||'')?(G.ps?.y??G.sea?.y??G.year):dobj(g.day).y);}
const spoilLite=k=>!['gl','hist','l10'].includes(k); /* 좌우·타구 분포는 박스에서 역산할 수 없어 경기 전 사본을 함께 저장한다. 시즌·경기 로그는 박스로 빼 준다. */
function spoilSnapTake(day,tids){ const P={}; for(const t of tids)for(const p of (entryOn()?actOf(t):playersOf(t))){ /* 성능: 경기에 나올 수 있는 1군만 사본을 뜬다(2군 선수는 그 경기로 바뀌지 않고, 사본이 없으면 화면은 박스 기준으로 가린다) */ const o={}; for(const k of SPOIL_K)o[k]=p[k]===undefined?undefined:JSON.parse(JSON.stringify(p[k])); P[p.id]=o; } SPOIL_SNAP={day,y:G.year,P}; }
function playDay(day){ return runStepsSync(playDayWork(day)); }
function* playDayWork(day){
  try{ legTrack(); }catch(e){}
  try{ if(posOnlyOn(G.user)&&dayGames(day).some(x=>x.includes(G.user)))posOnlyDaily(day); }catch(e){} /* cafe 12-15 주 포지션만: the manager reports an unfilled spot before the game (03a) */
  yield* playDayGames(day);
  // Check on the same date, including debuts in the final regular game.
  try{ achFirstDaily(); }catch(e){}
}
function* playDayGames(day){ if(!G.cal.sched[day]&&!(G.makeup||[]).length&&!((G.suspG||[]).length&&suspDue(day).length))return;
  G.makeup=(G.makeup||[]).filter(x=>x.y===G.year);
  // Legacy retries need stable identities before any are removed from today's queue.
  if(G.makeup.some(retry=>retry.rid==null)){
    G.retrySeq=G.makeup.reduce((max,retry)=>Math.max(max,Number(retry.rid)||0),G.retrySeq||0);
    for(const retry of G.makeup)if(retry.rid==null)retry.rid=++G.retrySeq;
  }
  let userRec=null; const others=[], matches=rainGames(day,true); if((G.suspG||[]).length)for(const e of suspDue(day))matches.unshift({h:e.h,a:e.a,origin:'susp',susp:e,ordinal:1,schedOrdinal:0}); /* 93b_incidents: resume first (before that day's own games) */ /* 타구장 소식(중계): 같은 날 다른 경기의 이닝별 득점 */
  const done=G.cal.gameDone=G.cal.gameDone||{}, doneDay=done[day]=done[day]||{};
  const dhSeen={}, dhRes={}; /* 같은 날 같은 대진 몇 번째 경기인가(더블헤더, 93_rain) */
  for(const match of matches){
    yield;
    const {h,a}=match, gk=h+':'+a, gi=match.ordinal||((dhSeen[gk]||0)+1); dhSeen[gk]=gi;
    const key=gk+':'+(match.susp?'u:'+match.susp.id:match.origin==='retry'?'r:'+(match.retry.rid??match.retry.sourceDay??match.retry.d)+':'+(match.retry.sourceOrdinal??gi):'s:'+match.schedOrdinal);
    const removeRetry=()=>{ if(match.retry){ const i=G.makeup.indexOf(match.retry); if(i>=0)G.makeup.splice(i,1); } };
    const SU=match.susp||null, dropSusp=()=>{ if(SU)G.suspG=(G.suspG||[]).filter(x=>x!==SU); };
    if(doneDay[key]){ removeRetry(); dropSusp(); continue; }
    const kind=specialKind(day,h,a), rgi={dh:match.doubleheader?gi:0,mk:match.from??null}; RAIN_GI={day,h,a,i:gi,dh:rgi.dh>0}; if((h===G.user||a===G.user)&&!(SPOIL_SNAP&&SPOIL_SNAP.day===day&&SPOIL_SNAP.y===G.year))try{ spoilSnapTake(day,[h,a]); }catch(e){} /* 같은 날 두 경기: 관전하는 첫 경기 직전 사본을 지킨다(검수 11-09zzc #14) */
    const later=e=>{ if(seasonForcedDue(match)){ seasonForcedResult(day,h,a,e); doneDay[key]='played'; removeRetry(); return; } const retry={...(match.retry||{}),tries:(match.retry?.tries||0)+1,y:G.year,h,a,d:day,rid:match.retry?.rid??(G.retrySeq=(G.retrySeq||0)+1),sourceDay:match.retry?.sourceDay??day,sourceOrdinal:match.retry?.sourceOrdinal??gi}; if(rgi.mk!=null)retry.rmk=rgi.mk; removeRetry(); G.makeup.push(retry); doneDay[key]='later'; if(G.cal.end0==null)G.cal.end0=G.cal.end; if(day>=G.cal.end)G.cal.end=day+1; /* 마지막 날 미처리 경기를 남긴 채 시즌을 닫지 않는다. */ try{ const target=rainGames(day+1).find(x=>x.retry===retry); if(typeof gamePlansInsert==='function')gamePlansInsert(day+1,h,a,target?.ordinal??1,retry); gamePlansMove(day,day+1,h,a,{...match,sourcePairN:matches.filter(x=>x.h===h&&x.a===a).length,targetOrdinal:target?.ordinal??1,reason:e==='하루 두 경기 한도'?'하루 두 경기 한도로 순연':e==='야수 9명 미만'?'건강한 야수 부족으로 순연':'경기 처리 오류로 재처리 순연'}); }catch(x){ console.error(x); } try{ console.error('경기 처리 실패, 다음 경기일로 미룸',dmd(day),h,a,e); }catch(x){} };
    if(match.overflow&&!SU){ later('하루 두 경기 한도'); continue; }
    const short=()=>[h,a].some(t=>t!==G.user&&actOf(t).filter(p=>!p.isP&&healthy(p)).length<9); /* AI 구단 건강한 야수 9명 미만이면 2군에서 채우고, 그래도 안 되면 미룬다(검수 11-09zn) */
    if(!SU&&short()){ for(const t of [h,a])if(t!==G.user)try{ entryManage(t,false,true); }catch(e){} if(short())emgRescue(h,a,day); /* editor-safe 12-13: league emergency registration (07e) before postponing */ if(short()){ later('야수 9명 미만'); continue; } }
    const pen1=t=>actOf(t).filter(p=>p.isP&&healthy(p)).length<EMG_P, thin=()=>[h,a].some(t=>emgShort(t).p>0||(t!==G.user&&pen1(t))); /* sched-pitch 12-14: a club short of healthy pitchers is topped up before the game (own 2군 call-up for AI clubs, then league emergency registration for any club, 07e); never postponed for it */
    if(!SU&&!(WORLD_BUILD>0)&&thin()){ for(const t of [h,a])if(t!==G.user&&pen1(t))try{ entryManage(t,false,true); }catch(e){} if(thin())emgRescue(h,a,day); }
    const HP=SU?null:incHaltPlan(day,h,a), GO=SU?{resume:SU.snap}:HP?{halt:HP}:undefined; /* 93b_incidents: rain halt plan (hash, no main R) */
    let g; try{ g=simGame(day,h,a,false,GO); }catch(e){ if(SU){ console.error('서스펜디드 재개 실패, 다음 날 다시',dmd(day),h,a,e); { const bat=e.resumeBatTid!=null, tid=bat?e.resumeBatTid:e.resumePitchTid, warn=bat?'batWarn':'pitchWarn'; if(!G.unemp&&(h===G.user||a===G.user)&&tid!=null&&SU[warn]!==tid){ SU[warn]=tid; note('일정',e.message+(tid===G.user?(bat?' 건강한 야수를 1군에 등록해 주세요.':' 건강한 투수를 1군에 등록해 주세요.'):' 상대 엔트리가 보충되면 다시 시도합니다.')); } } suspRetry(SU,day); continue; } try{ for(const t of [h,a])entryManage(t,false); g=simGame(day,h,a,false,GO); }catch(e2){ let e3=e2; if(emgRescue(h,a,day))try{ g=simGame(day,h,a,false,GO); e3=null; }catch(x){ e3=x; } if(e3){ simFailNote(day,h,a,e3); later(e3); continue; } } } /* editor-safe 12-13: emergency registration, then the cause is kept (07e simFailNote) */
    if(g&&g.susp){ let SE=null; try{ SE=suspPark(day,h,a,g,match.retry?.sourceDay??day); }catch(e){ console.error(e); } doneDay[key]='susp'; removeRetry(); try{ cheerGame(day,h); }catch(e){} try{ fanPlansGame(h,day,a); }catch(e){} let st0=null, pe0=null; try{ pe0=promoPre(day,h,a); }catch(e){} try{ st0=stadGame(day,h,a); }catch(e){} try{ promoGame(day,h,a,st0,{e:pe0,susp:SE||{id:null,to:null}}); }catch(e){} continue; } /* QC 12-17 #1: post-game events wait for the resumed game */ /* fans came that day: gate, cheer squad and promotion stay on the stoppage day */ /* 한 경기 오류로 같은 날 다른 경기·날짜만 반영되고 이 경기가 사라지지 않게: 등록을 다시 맞춰 한 번 더, 그래도 안 되면 다음 경기일에 치른다(검수 11-08) */
    { const r=G.sea.rec, n=t=>r[t].w+r[t].l+(r[t].t||0), n0=n(h), n1=n(a), l0=(G.sea.tl?.[h]||[]).length, l1=(G.sea.tl?.[a]||[]).length; let back; try{ back=boxSnap(g); applyGame(day,h,a,g,false); }catch(e){ const committed=n(h)===n0+1&&n(a)===n1+1&&(G.sea.tl?.[h]||[]).length===l0+1&&(G.sea.tl?.[a]||[]).length===l1+1; if(!committed){ back?.(); if(SU){ suspRetry(SU,day); continue; } later(e); continue; } console.error(e); } } /* 양쪽 승패와 경기 로그까지 완료한 뒤 생긴 부가 오류는 완료 경기를 보존한다. 부분 반영은 모두 되돌린다. */
    doneDay[key]='played'; removeRetry(); dropSusp(); try{ kpaGameLoad(day,g); }catch(e){ console.error(e); } try{ incGameEv(day,h,a,g); incCalled(day,h,a,g); }catch(e){ console.error(e); } const played=G.cal.playedDh=G.cal.playedDh||{}, today=played[day]=played[day]||{}; today[gk]=(today[gk]||0)+1;
    if(rgi.dh)(dhRes[gk]=dhRes[gk]||[]).push([g.score.h,g.score.a]);
    if(h!==G.user&&a!==G.user)try{ others.push({h,a,lh:(g.line&&g.line.h||[]).slice(),la:(g.line&&g.line.a||[]).slice()}); }catch(e){}
    try{ gtAdd(gameMin(g)); }catch(e){} try{ rivalAfterGame(day,h,a,g,false); }catch(e){ console.error(e); } let st=null; if(!SU){ try{ cheerGame(day,h); }catch(e){} try{ fanPlansGame(h,day,a); }catch(e){} /* 실제로 열린 홈경기마다 응원단 무대(관중 계산 전, 검수 11-09zza) */ let pe=null; try{ pe=promoPre(day,h,a); }catch(e){} /* QC 12-17 #2: event effect from the state attendance uses */ try{ st=stadGame(day,h,a); }catch(e){} try{ promoGame(day,h,a,st,{e:pe}); }catch(e){} } else { try{ promoResume(day,h,a,SU); }catch(e){} } /* a resumed suspended game had its crowd on the stoppage day */ /* 프로모션 데이 결과·원정 스타 효과(38_promotions) */
    if(h===G.user||a===G.user)try{ if(userRec){ keepGame(userRec); ulog(userRec); try{ prAfterGame(userRec); }catch(e){} try{ campPitchHit(userRec); }catch(e){} try{ gmAttendResult(userRec); }catch(e){} } /* 더블헤더 첫 경기도 캠프 구종 활약 검사(검수 11-09zt) */ /* 직관 예약이 앞 경기 상대면 그 경기로(검수 11-09zo) */ /* 미룬 경기와 같은 날: 앞 경기도 기록 */ userRec=gameRecord(day,h,a,g,kind); if(SU)userRec.susp={d0:SU.d0,inn:SU.inn}; if(g.halt)userRec.halt=g.halt; if(rgi.dh)userRec.dh=rgi.dh; if(rgi.mk!=null)userRec.rmk=rgi.mk; try{ gmTenTick(); }catch(e){} if(st){ userRec.att=st.att; userRec.so=st.so; userRec.cap=st.cap; } /* 경기 당시 좌석 수(뒤에 공사로 좌석이 바뀌어도 지난 점유율 그대로, 검수 11-09zzd) */ milestones(g,h===G.user?'h':'a'); }catch(e){ console.error(e); } /* 우리 경기 기록 오류도 같은 날 남은 경기를 막지 않는다(검수 11-09zn) */ try{ kbnGame(day,h,a,g); }catch(e){ console.error(e); } /* 리그 뉴스: 모든 구단 같은 규칙(95_kbo_news) */
  }
  RAIN_GI=null; try{ rainDhWire(day,dhRes); }catch(e){}
  try{ _saC={k:null,v:{}}; _promoVC={k:null}; _promoSC={k:null}; }catch(e){} /* 하루 한 번 재던 스타·원정 스타 관중 값은 그날 경기를 치른 뒤 다시 잰다: 경기 뒤 같은 날 본 전망이 불러온 뒤와 같게(안정화 점검) */
  if(userRec&&others.length)userRec.others=others;
  if(userRec){
    const me=userRec.home===G.user?'h':'a', op=me==='h'?'a':'h';
    // 노히트 도전: 7회까지 상대 무안타
    if(!userRec.kind&&userRec.hits[op].slice(0,7).reduce((s,x)=>s+x,0)===0&&userRec.hits[op].length>=7){ userRec.kind='노히트 도전'; userRec.from=14; }
    keepGame(userRec); ulog(userRec); G.res={i:0}; prAfterGame(userRec); try{ campPitchHit(userRec); }catch(e){} try{ gmAttendResult(userRec); }catch(e){}
  }
  rankSnap(day);
}
function milestones(g,me){
  const s=g.S[me];
  for(const [id,x] of s.box){ const p=G.players[id]; if(!p)continue;
    if(!p.isP&&x.hr>=3){ note('기록',`${p.name}이(가) 한 경기 홈런 ${x.hr}개를 쳤습니다.`,id); if(G.S_me===s.tid||s.tid===G.user)news('선수',`${p.name}, 한 경기 ${x.hr}홈런 폭발`,`${p.name}이(가) 한 경기에 홈런 ${x.hr}개를 몰아쳤습니다.`,1,{ref:id}); }
    if(p.isP&&x.so>=12)note('기록',`${p.name}이(가) 탈삼진 ${x.so}개를 잡았습니다.`,id);
    if(p.isP&&id===s.sp?.id&&x.outs>=27&&x.h===0&&g.score[me==='h'?'a':'h']===0&&sum((s.pitchers||[...s.box.keys()].filter(pid=>G.players[pid]?.isP)).map(pid=>s.box.get(pid)?.h||0))===0&&[...s.box].filter(([pid,b])=>pid!==id&&G.players[pid]?.isP&&((b.outs||0)+(b.bf||0)+(b.h||0))>0).length===0){ /* 노히트노런: 혼자 끝까지 던지고(완투) 팀이 안타·실점을 하나도 내주지 않아야. 연장에 구원이 안타를 맞으면 아님(검수 11-08). 우리 투수가 내준 안타만 센다: 우리 타자의 안타는 무관(game-qc 12-17 #1) */ stop('기록',`${p.name}이(가) 노히트노런을 달성했습니다.`,id); if(s.tid===G.user)news('선수',`${p.name} 노히트노런 대기록`,`${p.name}이(가) 9이닝 동안 안타를 하나도 내주지 않았습니다.`,4,{ref:id,fanW:2}); } }
}
function futuresWeek(){
  if(period()!=='season')return; const FLX=typeof flLive==='function'&&flLive()&&!G.flPast; /* 새 게임 과거 시즌 기록 만들기(G.flPast; was G.flHist, which now holds the futures season archive)는 빠른 주간 기록 그대로 */
  G.futLn=G.futLn||{};
  for(const t of G.teams){ const d=depth(t.id); const B=d.futB.filter(p=>healthy(p)&&!futUpToday(p)); /* 오늘 말소·1군 출전 선수는 경기 처리에서 빠지므로 명단을 짜기 전에 뺀다(검수 11-09zi) */ const ln=futLineupE(t.id,B); const st=new Set(Object.values(ln).map(p=>p.id));
    if(!FLX)for(const k in ln)futBat(ln[k],t.id,k,3); if(!FLX)for(const p of B)if(!st.has(p.id))futBat(p,t.id,null,1); /* 퓨처스리그가 열리면 기록은 실제 2군 경기가 만든다 */
    const FP=d.futP.filter(p=>healthy(p)&&!futUpToday(p)); /* 오늘 말소·등판한 투수는 퓨처스에 나가지 않으므로 로테이션에서도 뺀다(검수 11-09zx) */ const rot=FP.slice().sort((a,b)=>(t.id===G.user||!WORLD_BUILD?futReqOn(b)-futReqOn(a):0) /* owner 12-05: AI core prospects too (same as the live Futures game side, flSide) */||(rpPlanOf(t.id,b)==='sp2')-(rpPlanOf(t.id,a)==='sp2')||(spV(b)+roleBias(t.id,b)+futYBP(b)+fmAskB(t.id,b,'SP'))-(spV(a)+roleBias(t.id,a)+futYBP(a)+fmAskB(t.id,a,'SP'))).slice(0,Math.max(5,FP.filter(p=>rpPlanOf(t.id,p)==='sp2'||((t.id===G.user||!WORLD_BUILD)&&futReqOn(p))).length)); /* 선발 수업 투수는 모두 2군 로테이션에 든다: 수업 표기인데 구원만 나가지 않게(검수 11-09zi) */ for(const p of FP)p.role=rot.includes(p)?'SP':'RP'; /* 2군도 선발 5명(2군 선발 수업 투수 먼저)과 불펜으로 나눈다 */ if(!WORLD_BUILD)for(const p of d.futP)if(!FP.includes(p)&&rpPlanOf(t.id,p)==='sp2')p.role='SP'; /* 11-25: a starter-lesson pitcher sent down today skips today's Futures game but is still a Futures starter, not left with his old bullpen role */
    G.futLn[t.id]={d:G.day,ln:Object.fromEntries(Object.entries(ln).map(([k,p])=>[k,p.id])),rot:rot.map(p=>p.id)}; /* 2군 화면은 실제 배정을 읽는다(검수 11-09zi) */
    if(!FLX)for(const p of FP)futPit(p,t.id); /* 로테이션을 정한 실제 가용 명단과 기록 생성 명단을 같게 유지한다. */
  }
  /* 상무 복무 선수: 상무 야구단으로 퓨처스리그에 나간다(기록은 원소속 구단 퓨처스 기록에 합쳐 남는다). 현역은 야구를 못 한다 */
  if(!FLX)for(const p of Object.values(G.players)){ if(p.team==null||!milServing(p)||p.mil.unit!=='상무'||!healthy(p)||(p.ntAway>G.day&&p.ntFrom<=G.day))continue; /* 대표팀 소집 중이면 상무 경기에 나가지 않는다(검수 11-07) */ if(p.isP)futPit(p,p.team); else futBat(p,p.team,p.pos,3); }
}
/* 월간 재정 보고: 한 달 사이 올해 예산 여유가 왜 바뀌었는지 항목별로 알려 준다 */
function finSnapNow(){ const b=budget(); const rows={}; for(const [l,v] of b.exp)rows['지출:'+l]=v; for(const [l,v] of b.inc)rows['수입:'+l]=v; rows['지원:구단주 지원 목표']=b.goalSup; return {d:G.day,y:G.year,tid:G.user,st:!!(G.last&&G.last.y>=G.year),room:b.roomGoal,cash:b.cash,rows}; }
function finDiff(a,b){ const keys=new Set([...Object.keys(a.rows),...Object.keys(b.rows)]); const out=[];
  for(const k of keys){ const v0=a.rows[k]||0, v1=b.rows[k]||0; const d=v1-v0; if(Math.abs(d)<50)continue; const [kind,l]=k.split(':'); const eff=kind==='지출'?-d:d; out.push({kind,l,v0,v1,d,eff}); }
  return out.sort((x,y)=>Math.abs(y.eff)-Math.abs(x.eff)); }
function finMonth(m){ if(G.unemp||G.gameOver||(G.fd&&!G.fd.done))return; const now=finSnapNow(); const p=G.finSnap; G.finSnap=now;
  if(!p||p.y!==now.y||p.st!==now.st||(p.tid??now.tid)!==now.tid){ return; } /* 이직하면 다른 구단이라 비교하지 않는다(검수 11-08) */ /* 결산을 사이에 두면 다른 시즌 예산이라 비교하지 않는다 */
  const D=finDiff(p,now); const dr=now.room-p.room; G.finLog=(G.finLog||[]).concat([{m,y:now.y,tid:now.tid,room0:p.room,room1:now.room,cash0:p.cash,cash1:now.cash,top:D.slice(0,6)}]).slice(-14);
  if(!D.length&&Math.abs(dr)<50&&Math.abs(now.cash-p.cash)<50)return;
  const ln=D.slice(0,5).map(x=>`${x.kind==='지출'?'지출':x.kind==='수입'?'수입':'지원'} · ${x.l}: ${money(x.v0)} → ${money(x.v1)} (전망 ${x.eff>=0?'+':''}${money(x.eff)})`); /* 항목 전망 변화: 확정 예산(잠긴 수입)과 다를 수 있어 '예산 여유'로 부르지 않는다(검수 11-08) */
  const flat=Math.abs(dr)<50; mail('재무팀',`${m}월 재정 보고: 예산 여유 ${money(now.room)} · ${flat?'전월과 같음':`전월 대비 ${money(Math.abs(dr))} ${dr>=0?'증가':'감소'}`}`,`${flat?`올해 예산 여유는 지난달과 같은 ${money(now.room)}입니다.`:`지난달 대비 올해 예산 여유가 ${money(p.room)}에서 ${money(now.room)}(으)로 ${dr>=0?'늘었':'줄었'}습니다.`} 보유 현금은 ${money(p.cash)} → ${money(now.cash)}입니다(올해 수입·지출은 시즌 결산 때 현금에 반영됩니다).\n\n${ln.length?'바뀐 항목\n'+ln.join('\n'):'항목별 변화는 크지 않습니다.'}\n\n항목별 숫자는 전망 변화이고, 확정된 수입은 예산 여유에 바로 더해지지 않을 수 있습니다. 예산 여유는 올해 예상 수입과 구단주 지원 목표에서 올해 예상 지출을 뺀 값입니다. 선수 영입·코치 고용·시설 공사가 지출 예상을 늘리고, 성적과 관중이 수입 예상을 바꿉니다.`,{kind:'재정',acts:[{l:'재정 보기',a:'go',v:'club:fin'}]}); }
function monthReport(m){
  const S=G.sea; const r=S.rec[G.user]; const prev=S.mark||{w:0,l:0,t:0};
  try{ pactMonth(m); }catch(e){} try{ rolePromCheck(m); }catch(e){}
  try{ dataReport(m); }catch(e){}
  const mw=r.w-prev.w, ml=r.l-prev.l; S.months.push({m:m+'월',w:mw,l:ml,t:(r.t||0)-(prev.t||0)}); S.mark={w:r.w,l:r.l,t:r.t};
  const best=domestic(G.user).concat(foreignOf(G.user)).map(p=>({p,h:seasonTotal(p,G.year,'1군')})).filter(x=>x.h).sort((a,b)=>warOf(b.h,b.p)-warOf(a.h,a.p))[0];
  prMonth(m);
  try{ const mg=G.mgr[G.user]; if(mg&&!mg.interim&&!G.unemp){ const w0=G.mgrTalkW; G.mgrTalkW=Math.floor(G.day/7); const a1=mgrTalk('now').a, a2=mgrTalk('need').a; G.mgrTalkW=w0;
    mail(`${mg.name} 감독`,`${m}월 감독 면담`,`${a1.replace(/^.*?감독: /,'')}\n\n급한 자리: ${a2.replace(/^.*?감독: /,'')}`,{kind:'감독',acts:[{l:'감독실로',a:'goWork',v:'감독'}]}); } }catch(e){}
  const mt=(r.t||0)-(prev.t||0), st=standingsNow(), rk=tieRank(st,G.user), co=st.some(x=>x.tid!==G.user&&tieRank(st,x.tid)===rk); /* 공동 순위·무승부 포함(검수 11-09zn) */ const nm=note('월간',`${m}월 ${mw}승 ${ml}패${mt?` ${mt}무`:''}. 시즌 ${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''} ${co?'공동 ':''}${rk}위.${best?` 팀 내 WAR 1위 ${best.p.name}.`:''}${fineMonthTxt(G.user,m)}`); if(nm&&nm.id&&!nm.rep)try{ nm.rep=trpSnap(nm.day); }catch(e){}
}
/* 순위(KBO): 승률(무승부 제외) → 같으면 상대 전적 → 다득점 → 전년도 순위. 1위·5위 동률은 시즌 뒤 결정전(seasonEnd) */
function h2hPct(a,b){ const L=((G.sea&&G.sea.tl)||[])[a]||[]; let w=0,l=0; for(const x of L)if(x[4]===b){ if(x[0]>0)w++; else if(x[0]<0)l++; } return w+l?w/(w+l):.5; }
function rsOf(a){ const L=((G.sea&&G.sea.tl)||[])[a]||[]; let s=0; for(const x of L)s+=x[1]||0; return s; }
/* 동률이면 같은 순위(공동 n위): 홈·일정·카드·리그 화면과 구단주 목표가 같은 기준을 쓴다 */
const tieOf=(a,b)=>a&&b&&a.w*Math.max(1,b.w+b.l)===b.w*Math.max(1,a.w+a.l); /* KBO 순위는 승률(무승부 제외)이 같으면 공동: 결정전 판정과 같은 기준(검수 11-07) */
function tieRank(order,tid){ const i=order.findIndex(o=>(o.tid??o)===tid); if(i<0)return 0; let j=i; while(j>0&&tieOf(order[j-1],order[i]))j--; return j+1; }
function seasonStandingsOrder(rows,heads,losses,runs,prev=[],prepare){ const pct=x=>x.w/Math.max(1,x.w+x.l); const pr=t=>{ const i=prev.findIndex(x=>(x.tid??x)===t); return i<0?99:i; };
  const L=rows.slice().sort((a,b)=>pct(b)-pct(a)), out=[];
  /* 같은 승률 묶음은 묶음 안 상대 전적 합계로(3팀 이상 순환 우세에도 팀 배열 순서와 무관, 검수 11-07) → 맞대결 득점 → 지난 순위 */
  for(let i=0;i<L.length;){
    let j=i+1;
    while(j<L.length&&Math.abs(pct(L[j])-pct(L[i]))<1e-12)j++;
    if(j===i+1){ out.push(L[i++]); continue; }
    const grp=L.slice(i,j), ids=new Set(grp.map(x=>x.tid));
    if(prepare)for(const id of ids)prepare(id);
    const gp=x=>{ let w=0,l=0; for(const id of ids)if(id!==x.tid){ w+=(heads[x.tid]||[])[id]||0; l+=(losses[x.tid]||[])[id]||0; } return w+l?w/(w+l):.5; };
    const gr=x=>{ let r=0; for(const id of ids)if(id!==x.tid)r+=(runs[x.tid]||[])[id]||0; return r; }; /* KBO: 상대 경기 다득점(맞대결에서 낸 점수, 검수 11-08) */
    out.push(...grp.sort((a,b)=>(gp(b)-gp(a))||(gr(b)-gr(a))||(pr(a.tid)-pr(b.tid))||(a.tid-b.tid))); i=j; }
  return out; }
/* Pools ranked among their own clubs (QC 12-17): with two leagues each league (a league's tiebreak never reads the other league's clubs), else the calendar's postseasonGroups. Single league: none */
function standingsPools(){ if(typeof lg2Split==='function'&&lg2Split())return [0,1].map(i=>({teams:lg2Teams(i).map(t=>t.id)})); return WORLD_BUILD?[]:G.cal?.postseasonGroups||[]; }
/* Re-sort each pool's clubs by their own pool order in the slots they already hold in the overall order (the combined table keeps each league's own order) */
function standingsGrouped(ordered,heads,losses,runs,prev,prepare,pools){
  for(const group of pools||[]){
    const teams=new Set(group.teams);
    const inGroup=ordered.filter(o=>teams.has(o.tid));
    const sorted=seasonStandingsOrder(inGroup,heads,losses,runs,prev,prepare);
    let i=0;
    for(let j=0;j<ordered.length;j++)if(teams.has(ordered[j].tid))ordered[j]=sorted[i++];
  }
  return ordered;
}
/* Official standings order of rows {tid,w,l,t} from this season's game logs */
function standingsSort(rows,pools){
  const heads=[], losses=[], runs=[];
  // Only tied clubs need their game logs. Reuse the same rows for group standings.
  function headToHead(tid){
    if(heads[tid])return;
    const wins=heads[tid]=[], lost=losses[tid]=[], scored=runs[tid]=[];
    for(const x of G.sea.tl?.[tid]||[]){
      const opp=x[4];
      if(x[0]>0)wins[opp]=(wins[opp]||0)+1;
      else if(x[0]<0)lost[opp]=(lost[opp]||0)+1;
      scored[opp]=(scored[opp]||0)+(x[1]||0);
    }
  }
  const prev=G.last?.order||[];
  return standingsGrouped(seasonStandingsOrder(rows,heads,losses,runs,prev,headToHead),heads,losses,runs,prev,headToHead,pools);
}
function standingsNow(){
  const r=G.sea.rec;
  return standingsSort(seaTeams().map(t=>({tid:t.id,w:r[t.id].w,l:r[t.id].l,t:r[t.id].t||0})),standingsPools());
} /* 실제 순위와 진출 확률이 같은 동률 규칙을 쓴다(검수 11-18 #552). 11월 신생 구단은 다음 시즌부터(검수 11-17 #161) */
const pctEq=(a,b)=>Math.abs(a.w/Math.max(1,a.w+a.l)-b.w/Math.max(1,b.w+b.l))<1e-12;


/* 핵심 결정 기한 하루 전 한 번 더 알림: 알렸으면 true(진행을 멈춘다) */
function evLastWarn(){ const last=(G.evs||[]).filter(e=>!e.done&&evStops(e)&&EV_KEY.has(e.k)&&!e.warn&&e.exp>=G.day&&e.exp-G.day<=1) /* 기한이 이미 지난 결정은 재알림하지 않는다: 다음 처리에서 기본안으로 정리된다 */.sort((a,b)=>a.exp-b.exp)[0]; /* 마감이 이른 것부터(검수 11-09z) */ if(!last)return false; last.warn=true; const wt=`${last.exp<=G.day?'오늘':'내일'}까지 정하지 않으면 "${last.opts[last.def].l}"(으)로 처리됩니다.`; /* 마감 당일이면 '오늘'(검수 11-08) */ const em=G.mail.find(m=>m.id===last.mid)||G.mail.find(m=>(m.acts||[]).some(a=>a.a==='evPick'&&String(a.v).split(':')[0]===String(last.id))); if(em)mailBump(em,wt); else stop('결정',`${wt.slice(0,-1)}: ${last.title}`); return true; }

/* 우리 시리즈가 끝난 날: 스윕·위닝·루징 뉴스(커뮤니티 11-12). 같은 날 두 번 쓰지 않는다 */
function seriesNews(d){ if(G.unemp||G._serN===d)return;const L=seriesGames(d),last=L.at(-1);if(!last||last.day<d-1)return;const gs=[];let prev=last.day;for(let i=L.length-1;i>=0;i--){const g=L[i];if(g.home!==last.home||g.away!==last.away||prev-g.day>5)break;gs.unshift(g);prev=g.day;}if(gs.length<2)return;const token=[G.year,last.home,last.away,gs[0].gid??gs[0].day,last.gid??last.day,gs.length].join(':');if(G._serKey===token)return;const cur=last.home===G.user?last.away:last.home;
  const w=gs.filter(g=>g.res==='승').length, l=gs.filter(g=>g.res==='패').length, n=gs.length, me=tshort(G.user), them=tshort(cur);
  const t=w===n&&n>=3?`${me}, ${them}에 ${n}연전 스윕. 위닝 시리즈로 기세를 올렸습니다.`:l===n&&n>=3?`${me}, ${them}에 ${n}연전 스윕패. 분위기 반전이 필요합니다.`:w>l?`${me}, ${them}과(와)의 ${n}연전 ${w}승 ${l}패 위닝 시리즈.`:l>w?`${me}, ${them}과(와)의 ${n}연전 ${w}승 ${l}패 루징 시리즈.`:null;
  if(t){G._serN=d;G._serKey=token;wire('경기',t,{tid:G.user});} }

/* cafe 12-13 네마리: a game that fails to play every day (roster or sim error) was postponed forever, so the season never ended.
   After 3 failed retries the league decides it like the postseason (08 psForcedResult): a club that cannot field 9 healthy position
   players and a pitcher forfeits 9-0; otherwise a tie. Same rule for user and AI, no randomness. Rain postponements are not counted. */
const SEASON_FORCED_TRIES=3;
function seasonForcedDue(m){ return !!(m&&m.retry&&(m.retry.tries||0)>=SEASON_FORCED_TRIES); }
function seasonCanField(t){ const E=playersOf(t).filter(p=>healthy(p)&&!isAway(p)); return E.filter(p=>!p.isP).length>=9&&E.some(p=>p.isP); } /* whole club incl. futures: they can be called up */
function seasonForcedResult(day,h,a,why){ const ch=seasonCanField(h), ca=seasonCanField(a), ff=ch!==ca, win=ff?(ch?h:a):null, los=win==null?null:win===h?a:h;
  const r=G.sea.rec, tl=G.sea.tl||(G.sea.tl=G.teams.map(()=>[])), sc=win==null?{h:0,a:0}:win===h?{h:9,a:0}:{h:0,a:9};
  if(win==null){ r[h].t=(r[h].t||0)+1; r[a].t=(r[a].t||0)+1; tl[h].push([0,0,0,1,a,day,0,0]); tl[a].push([0,0,0,0,h,day,0,0]); }
  else{ const sign=win===h?1:-1; r[win].w++; r[los].l++; tl[h].push([sign,sc.h,sc.a,1,a,day,0,0]); tl[a].push([-sign,sc.a,sc.h,0,h,day,0,0]); }
  (G.sea.forced=G.sea.forced||[]).push({d:day,h,a,w:win,ff});
  const t=ff?`${tshort(los)}이(가) 경기에 나설 선수를 채우지 못해 ${tshort(win)}의 몰수승(9-0)`:`${tshort(h)}-${tshort(a)} 경기를 계속 치르지 못해 리그 판정으로 무승부`;
  try{ wire('리그',t,{}); }catch(e){} if(!G.unemp&&(h===G.user||a===G.user))try{ note('일정',t+'. 연기가 계속돼 일정을 더 미루지 않고 결과를 확정했습니다.'); }catch(e){}
  try{ console.error('정규시즌 경기 판정 처리',dmd(day),h,a,why); }catch(e){} }
