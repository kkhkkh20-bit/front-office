/* Inbox levels are independent of the existing stop flag and pending-decision rules. */
const MAIL_IMPORTANCE={important:'중요',normal:'보통',reference:'참고'};
const MAIL_PRIORITY_RULES=[
  {level:'important', kind:/^(결정|계약 요구|연봉 요구|선수 불만|단장직 제의|트레이드 제안)$/},
  {level:'important', kind:/^(구단주|재정|결재|업무)$/, subject:/경고|경질|신뢰.*(?:하락|부족)|최후|지시 미달|승인 필요/},
  {level:'important', from:/^(구단주실|구단주)$/, subject:/경고|경질|최후|신뢰 하락/},
  {level:'important', kind:/^(FA|fa|연봉|면담|선수|외국인|트레이드|경력)$/, subject:/제안|재계약 요구|계약 요구|연봉 요구|연봉조정|미계약|불만|이적 요청|약속은 어디|제의/, unless:/거절했습니다|거절$|성사|요청 처리/},
  {level:'reference', kind:/^(리그|해외|분석|전력분석|경기|기록|월간|회의록|복귀|회복|부하|분석 보고|뉴스)$/},
  {level:'reference', subject:/^다른 구단|^리그 (?:소식|뉴스)|^월간 |^주간 |^이번 주 .*요약|^스태프 연간 변동/},
  {level:'reference', from:/^(스카우트팀|스카우트팀장|전력분석팀|비서 .+)$/, subject:/보고|스카우팅 소식|정기 요약/},
];
const MAIL_DECISION_ACTION=/^(evPick|ivOpen|ivSkip|faOpen|faMatch|faLL|agPitchOk|faInt|faRaise|faQuit|renewMgr|pactKeep|pactEnd|stKeep|stLet|cmKeep|cmLet|jobYes|jobNo|sntYes|sntNo|holdPay|holdMid|posReqOk|posReqNo|expGmCancel|tripPlanGo|medRest|sponAccept|scoutPlanGo|retNo|fdBegin|fcampSet|stRenew|stRenewAll|keepP|listP)$/;
const MAIL_DEADLINE_TITLE=/마감(?:일| 임박|까지| [D0-9오늘내일])?|기한(?:이| 임박|까지)|결정 필요|승인 필요|답변 필요/;
const MAIL_COMPLETED_DELEGATION=/\[결정\][^\n]*\((?:비서가 맡은 일|팀닥터에게 위임)\)/;
const MAIL_LEGACY_DELEGATION=/(?:^|감독입니다\. )맡기신 대로 |^맡기신 정기 업무|^운영팀이 (?:연봉 협상 [12]차 제시|외국인 재계약을 (?:처리|진행 중))|^운영팀이 .*계약을 확정|부단장이 거절했|맡기신 대로 운영팀이 처리했습니다/;

function mailSetPresentation(m,o){
  if(o.delegated===true)m.delegated=true;
  if(Number.isFinite(o.deadline))m.deadline=o.deadline;
  if(Object.hasOwn(MAIL_IMPORTANCE,o.importance))m.importance=o.importance;
}

function mailWasDelegated(m){
  return m.delegated===true||m.kind==='위임'||m.deleg===true||!!m.deleg?.length||
    MAIL_COMPLETED_DELEGATION.test(m.body||'')||MAIL_LEGACY_DELEGATION.test(m.body||'');
}
function mailImportance(m){
  const k=m.kind||'', from=m.from||'', title=m.subj||'';
  const delegated=mailWasDelegated(m);
  if(m.importance==='important'||m.oid!=null||m.warn||Number.isFinite(m.deadline)||
    (MAIL_DEADLINE_TITLE.test(title)&&!/(마감됐|마감 결과|이미 마감|마감 완료)/.test(title))||
    (m.acts||[]).some(a=>MAIL_DECISION_ACTION.test(a.a))||/^\[인터뷰 요청\]/.test(title))return 'important';
  if(k==='부상'||m.injR){
    const p=G.players?.[m.ref??m.face];
    if(m.imp||/핵심 선수|주전 선수/.test(m.body||'')||p?.r&&p.team===(m.ctx?.tid??G.user)&&ovr(p)>=55)return 'important';
  }
  for(const r of MAIL_PRIORITY_RULES){
    if(r.kind&&!r.kind.test(k)||r.from&&!r.from.test(from)||r.subject&&!r.subject.test(title)||r.unless?.test(title))continue;
    if(delegated&&k==='결정'&&r.kind?.test('결정'))continue;
    return r.level;
  }
  if(delegated&&!m.imp)return 'reference';
  if(Object.hasOwn(MAIL_IMPORTANCE,m.importance))return m.importance;
  return m.imp?'important':'normal';
}
function mailImportanceMigrate(){
  if(!G)return;
  for(const list of [G.mail,G.injKept,G.teamMinutes]){
    if(!Array.isArray(list))continue;
    for(const m of list)if(m&&typeof m==='object'&&!Object.hasOwn(MAIL_IMPORTANCE,m.importance))m.importance=mailImportance(m);
  }
}

/* Keep originals and IDs intact so stops, action history, and save output use the same records. */
function mailDailyRows(mails,dates=new Map()){
  const byDay=new Map(), rows=[];
  for(const m of mails){
    if(!mailWasDelegated(m)||mailImportance(m)==='important'){ rows.push(m); continue; }
    const day=dates.get(m.id)??m.day;
    if(!byDay.has(day)){
      const summary={id:'mail-summary-'+day,day,from:'운영팀',kind:'위임',importance:'reference',body:'',acts:[],read:true,items:[]};
      byDay.set(day,summary);
      rows.push(summary);
    }
    const summary=byDay.get(day);
    summary.items.push(m);
    if(!m.read)summary.read=false;
  }
  for(const m of byDay.values())m.subj=`오늘 위임 처리 ${m.items.length}건`;
  return dates.size?rows.sort((a,b)=>b.day-a.day):rows;
}
