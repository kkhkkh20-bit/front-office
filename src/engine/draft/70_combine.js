/* Public measurements use fixed hash noise. Bookings and reports belong to the club. */
const COMBINE_COST=2, COMBINE_LEAD=21, COMBINE_SD=.60;
const combineDay=()=>G.cal?.draft==null?null:G.cal.draft-COMBINE_LEAD;
const combineOf=()=>!WORLD_BUILD&&G.combine?.y===G.year?G.combine:null;
const combineTests=tid=>combineOf()?.tests[tid]||{};
const combineReport=(p,tid)=>p&&combineTests(tid)[p.id]?.result||null;
const combinePublicFactor=p=>{ const row=p&&combineOf()?.rows?.[p.id]; return row&&!row.absent ? .9 : 1; };
const combineFactor=(p,tid)=>combineReport(p,tid)?COMBINE_SD:1;
const combineLimit=tid=>{ const n=clubAmScouts(tid).length; return n?Math.min(5,n+1):0; };
const combineBusy=(tid,sid,d)=>Object.values(combineTests(tid)).some(t=>hsrSame(t.sid,sid)&&t.due===d);
const combineEligible=p=>!!(p?.prospect&&p.team==null&&(G.draftClass||[]).includes(p.id));
const combineWindow=()=>!!(combineOf()&&G.day>=combineOf().day&&G.day+1<G.cal.draft&&!G.draft);

function combineMeasure(p,y,day){
  const key='combine:'+y+':', noise=k=>hn(key+k,p.id);
  const absent=(p.amHOut||0)>=day||(p.injOut||0)>0?'부상':
    p.press>0&&p.press<=24&&noise('attendance')>.80?'참가 사양':null;
  const row={school:p.school||'',name:p.name,col:!!p.college};
  if(absent)return {...row,absent};
  const r=p.r, spd=r.spd??(42+((r.sta??45)-45)*.3);
  const max=p.isP?Math.round(clamp(veloOf(p)+noise('max')*1.2,110,162)):null;
  return {...row,max,avg:max==null?null:Math.min(max,Math.round(max-3.7+noise('avg')*.7)),
    run:Math.round(clamp(7.30-(spd-45)*.027+noise('run')*.06,6.5,9)*100)/100,
    first:Math.round(clamp(4.36-(spd-45)*.012+noise('first')*.04,3.8,5.3)*100)/100,
    arm:Math.round(clamp(119+((p.isP?r.stf:r.def)-45)*.65+noise('arm')*2,85,155)),
    exit:p.isP?null:Math.round(clamp(143+(r.pow-45)*.9+(r.con-45)*.2+noise('exit')*2,100,185)),
    ht:p.ht??null,wt:p.wt??null};
}

function combineMigrate(){
  // Seed a late legacy save once, from its remaining class. No draws or financial actions.
  const day=combineDay();
  if(WORLD_BUILD||combineOf()||day==null||G.day<day||G.draft?.done||dobj(G.day).y!==G.year)return;
  /* review9 12-12 #2: a save first opened after the combine day has no record of that day; it shows the season as "no record" (none) instead of
     measuring today's injuries and ratings as if three weeks earlier. Personal tests stay available in the window. Idempotent, no RNG */
  if(G.day>day){ G.combine={y:G.year,day,rows:{},tests:{},none:1}; return; }
  const pool=draftBoardPool();
  if(!pool.length)return;
  G.combine={y:G.year,day,rows:Object.fromEntries(pool.map(p=>[p.id,combineMeasure(p,G.year,day)])),tests:{}};
}

function combineBook(tid,p){
  if(!combineWindow()||!combineEligible(p)||!team(tid))return '개인 테스트 신청 기간이나 대상이 아닙니다.';
  const tests=combineTests(tid);
  if(tests[p.id])return '이미 개인 테스트를 신청했습니다.';
  if(Object.keys(tests).length>=combineLimit(tid))return '이번 시즌 개인 테스트 한도를 다 썼습니다.';
  const due=G.day+1;
  // QC 12-18 #2: the same day check as referral interviews (13x amScoutBusy): a scout with a confirmed interview tomorrow is skipped.
  const all=clubAmScouts(tid), why=all.map(s=>amScoutBusy(tid,s.id,due));
  const sc=all.filter((s,i)=>!why[i])
    .sort((a,b)=>Number(b.region===p.region)-Number(a.region===p.region)||(b.skill||0)-(a.skill||0))[0];
  if(!sc)return why.includes('ref')?'내일은 아마추어 스카우트가 모두 고교 추천 선수 면담이나 다른 개인 테스트 일정이 있어 맡을 사람이 없습니다.':'내일 개인 테스트를 맡을 아마추어 스카우트가 없습니다.';
  const pending=Object.values(tests).filter(t=>!t.result).length;
  if(opsFunds(tid)<COMBINE_COST*(pending+1))return '개인 테스트를 진행할 운영비가 부족합니다.';
  (combineOf().tests[tid]||=tests)[p.id]={sid:sc.id,due,nm:sc.name};
  return '';
}

function combineImpression(p,tid){
  const key='combineInterview:'+G.year+':'+tid+':';
  const keys=['pro','amb','temp'], k=keys[rngHash(key,p.id)%keys.length];
  const v=(p.pers?.[k]??11)+hn(key+k,p.id)*1.25;
  const bands={pro:['훈련 태도가 아쉬운 편','훈련 태도가 무난한 편','훈련에 성실한 편'],
    amb:['안정을 선호하는 편','성장 의지가 보통','더 큰 무대에 도전하려는 편'],
    temp:['압박에 무던한 편','압박 반응이 보통','압박에 예민한 편']};
  return {k,text:bands[k][v<8?0:v>=14?2:1]};
}

function combineFinish(day){
  const S=combineOf();
  if(!S)return;
  for(const [id,tests] of Object.entries(S.tests)){
    const tid=+id;
    for(const [pid,t] of Object.entries(tests)){
      if(t.result||t.due>day)continue;
      const p=G.players[pid], sc=clubAmScouts(tid).find(s=>hsrSame(s.id,t.sid));
      // Legacy bookings can overlap. An already finished test owns this scout's slot.
      const used=Object.values(tests).some(x=>x.result&&x.due===t.due&&hsrSame(x.sid,t.sid));
      const why=!team(tid)?null:!combineEligible(p)?'선수가 드래프트 대상에서 빠졌습니다':!sc?`담당 ${t.nm?t.nm+' ':''}스카우트가 팀을 떠났습니다`:
        day>=G.cal.draft?'드래프트가 시작됐습니다':used?'담당 스카우트가 같은 날 다른 개인 테스트를 이미 진행했습니다':opsFunds(tid)<COMBINE_COST?'운영비가 부족합니다':'';
      if(why!==''){
        delete tests[pid];
        if(why&&tid===G.user&&!G.unemp)combineCancelMail(p,why,day); /* QC 12-18 #4: the user hears why the booking was dropped */
        continue;
      }
      ledger(tid,'etc',COMBINE_COST,{ho:'드래프트 개인 테스트'});
      t.result={...combineImpression(p,tid),who:sc.name};
      traitObserve(p,tid,'combine',day);
      _dcc=null;
    }
  }
}

/* QC 12-18 #4: no fee was charged; rebooking stays open until the last booking day (window needs G.day+1<draft) */
function combineCancelMail(p,why,day){
  const last=G.cal.draft-2, nm=p?.name||'선수', open=!G.draft&&day<=last;
  mail('스카우트팀',`개인 테스트 취소: ${nm}`,`${dmd(day)} ${nm} 개인 테스트가 취소됐습니다. ${why}.\n비용은 나가지 않았습니다.`+
    (open&&!combineEligible(p)?` 이 선수는 다시 예약할 수 없습니다. 다른 후보를 신청할 수 있습니다(마감 ${dmd(last)}).`:
     open?` 신청 기간 안이라 다시 예약할 수 있습니다(마감 ${dmd(last)}). 개인 테스트 한도도 돌려받았습니다.`:' 신청 기간이 끝나 다시 예약할 수 없습니다.'),
    {kind:'업무',acts:open?[{l:'컴바인 보기',a:'dview',v:'combine'}]:[]});
}

function combineAi(day){
  const S=combineOf();
  if(!combineWindow()||(day-S.day)%3!==0)return;
  const pool=draftBoardPool();
  for(const t of G.teams){
    if(t.id===ME())continue;
    const tests=combineTests(t.id);
    if(Object.keys(tests).length>=combineLimit(t.id)||!clubAmScouts(t.id).length)continue;
    const need=draftNeed(t.id);
    const best=pool.filter(p=>!tests[p.id]).map(p=>({p,v:aiDraftScore(t.id,p,need)}))
      .sort((a,b)=>b.v-a.v)[0];
    if(best)combineBook(t.id,best.p);
  }
}

function combineDaily(day){
  if(WORLD_BUILD||combineDay()==null||day<combineDay()||day>G.cal.draft)return;
  combineMigrate();
  combineFinish(day);
  combineAi(day);
}
