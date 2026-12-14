/* Club meetings (owner 12-07 cafe idea): season review, FA / foreign market planning, draft planning.
   Every club holds them through this code (parity). The GM of the user's club may set the direction; without a choice the staff
   recommendation (M.staff) decides, so delegation is enough. AI clubs always follow the staff recommendation. All figures come from
   recorded stats. Off while the world is built; no main RNG. */
const TEAM_MEETING_NAMES={review:'시즌 결산 회의',fa:'FA 영입 회의',foreign:'외국인 영입 회의',draft:'신인 드래프트 회의'};
const TEAM_MARKET_DIRECTIONS={power:'장타 보강',pitch:'투수층 보강',defense:'수비 보강',youth:'젊은 선수 확보'};
const TEAM_DRAFT_DIRECTIONS={need:'부족한 포지션 우선',best:'스카우트 평가 우선'};
const TEAM_MEETING_SLOTS={SP:'선발',RP:'불펜',C:'포수','1B':'1루','2B':'2루','3B':'3루',SS:'유격',LF:'좌익',CF:'중견',RF:'우익',DH:'지명타자'};
/* the type of player the manager asks for at each slot */
const TEAM_MEETING_WANT={SP:'긴 이닝을 맡을 선발 투수',RP:'뒷문을 맡을 불펜 투수',C:'수비가 되는 포수','1B':'장타력 있는 1루수','2B':'수비가 되는 2루수','3B':'장타력 있는 3루수',
  SS:'수비가 되는 유격수',LF:'장타력 있는 좌익수',CF:'수비 범위가 넓은 중견수',RF:'장타력 있는 우익수',DH:'장타력 있는 지명타자'};
const TEAM_MEETING_DEV_K=1.15; /* winter growth environment of the player the review meeting focuses on (capped by GROW_ENV_CAP like every factor) */
const TEAM_MEETING_DRAFT_K=1.5; /* positional-need weight when the draft meeting puts need first (none when it puts the board first) */

function teamMeetingDepth(tid){
  const roster=playersOf(tid).filter(p=>!p.prospect&&!isAway(p)&&(p.joinY??0)<=sponSeason());
  return Object.keys(TEAM_MEETING_SLOTS).map(slot=>{
    const players=roster.filter(p=>pSlot(p)===slot);
    return {slot,count:players.length,active:players.filter(p=>p.e1!==false).length,players};
  });
}
function teamMeetingThin(D){
  const ratio=x=>x.active/(x.slot==='SP'?5:x.slot==='RP'?7:1);
  return D.filter(x=>x.slot!=='DH').sort((a,b)=>ratio(a)-ratio(b)||a.count-b.count);
}
function teamMeetingTeams(){ return (G.teams||[]).map(t=>t.id); }
/* opening day: each club's preseason WAR expectation (weighted last three 1st-team seasons) and the analysts' predicted rank */
function teamMeetingProjection(){
  if(WORLD_BUILD)return;
  const y=G.year, teams={};
  for(const tid of teamMeetingTeams()){
    const rows={};
    for(const p of playersOf(tid)){
      if(p.prospect||p.joinY>y)continue;
      let w=0, weight=0;
      for(let i=1;i<=3;i++){
        const h=seasonTotal(p,y-i,'1군');
        if(!h)continue;
        const k=4-i;
        w+=k*warOf(h,p); weight+=k;
      }
      if(weight)rows[p.id]=Math.round(w/weight*1000)/1000;
    }
    teams[tid]={rank:(G.proj||[]).indexOf(tid)+1,rows};
  }
  G.teamPreseason={y,teams};
}
function teamMeetingPre(tid,y){ /* old saves kept one club: {tid,y,rank,rows} */
  const P=G.teamPreseason;
  if(!P||P.y!==y)return null;
  if(P.teams)return P.teams[tid]||null;
  return P.tid===tid?P:null;
}
/* meeting ids that a mail (inbox or kept minutes, G.teamMinutes) still opens with its button */
function tmMeetingRefs(){ const S=new Set(); for(const m of [...(G.mail||[]),...(G.teamMinutes||[])])for(const a of (m&&m.acts)||[])if(a&&a.a==='teamMeetingOpen'&&a.v!=null)S.add(String(a.v)); return S; }
function teamMeetingFind(kind,y,tid=G.user){
  return G.teamMeetings?.[tid+':'+y+':'+kind]||null;
}
function teamMeetingCreate(kind,y,extra={},tid=G.user){
  if(WORLD_BUILD||tid==null||teamMeetingFind(kind,y,tid))return null;
  const id=tid+':'+y+':'+kind, m=G.mgr?.[tid];
  const M={id,kind,y,tid,day:G.day,mgr:m?.id??m?.name,manager:m?.name||'감독실',...extra};
  const all=G.teamMeetings=G.teamMeetings||{};
  { const keep=tmMeetingRefs(); for(const key of Object.keys(all))if(all[key].y<y-2&&!keep.has(key))delete all[key]; } /* review9 12-12: a meeting a kept mail or minutes entry still opens stays */
  all[id]=M;
  if(tid===ME()){
    const keep=TM_MINUTE_KINDS.has(kind);
    const m=mail('운영팀',keep?'[회의록] '+TEAM_MEETING_NAMES[kind]:TEAM_MEETING_NAMES[kind],
      keep?tmMinutesBody(M):'감독실·전력분석팀·스카우트팀이 참석합니다. 방향을 정하지 않으면 스태프 추천대로 진행합니다.',{
        kind:keep?'회의록':'회의',imp:!keep,acts:[{l:keep?'회의록 열기':'회의 열기',a:'teamMeetingOpen',v:id}]
      });
    if(keep&&m.id)tmKeepMinutes(m);
  }
  return M;
}
/* the direction in force: the GM's choice, else the staff recommendation */
function teamMeetingDecision(M){ return M?(M.choice??M.staff??null):null; }
function teamMeetingReview(y,order){
  if(WORLD_BUILD)return;
  const ids=teamMeetingTeams().filter(tid=>!teamMeetingFind('review',y,tid));
  if(!ids.length)return;
  const positions=tmReviewPositions(y);
  for(const tid of ids)teamMeetingReviewFor(y,order,tid,positions[tid]);
}
function teamMeetingReviewFor(y,order,tid,positions){
  if(teamMeetingFind('review',y,tid))return;
  const pre=teamMeetingPre(tid,y);
  const rows=[];
  if(pre)for(const [id,expected] of Object.entries(pre.rows)){
    const p=G.players[id]||(G.arch?.[id]&&archP(G.arch[id]));
    if(!p)continue;
    const h=seasonTotalT(p,y,'1군',tid);
    if(!h||(h.pa||0)+(h.outs||0)===0)continue;
    const war=warOf(h,p);
    rows.push({id:p.id,name:p.name,war,expected,delta:war-expected});
  }
  rows.sort((a,b)=>b.delta-a.delta||a.id-b.id);
  const depth=teamMeetingDepth(tid).map(({slot,count,active})=>({slot,count,active}));
  const dev=playersOf(tid).filter(p=>p.age<=24&&!p.prospect&&(p.joinY??0)<=y).flatMap(p=>{
    const h=seasonTotal(p,y,'퓨처스'); /* 2nd-team lines are stored as '퓨처스' */
    return h?[{id:p.id,name:p.name,slot:pSlot(p),war:warOf(h,p)}]:[];
  }).sort((a,b)=>b.war-a.war||a.id-b.id).slice(0,5);
  const rank=order.findIndex(x=>x.tid===tid)+1, brief=tmReviewBrief(tid,y,order[rank-1],positions);
  const forecast=pre?pre.rank:(G.proj||[]).indexOf(tid)+1;
  teamMeetingCreate('review',y,{rank,forecast,depth,dev,over:rows.filter(x=>x.delta>0).slice(0,3),
    under:rows.filter(x=>x.delta<0).reverse().slice(0,3),staff:dev[0]?.id??null,brief},tid);
}
function teamMeetingStaffMarket(tid,wish){
  const t=team(tid);
  if(t&&stanceOf(t)==='rebuild')return 'youth';
  return wish==='SP'||wish==='RP'?'pitch':wish==='C'||wish==='SS'||wish==='2B'||wish==='CF'?'defense':'power';
}
function teamMeetingMarket(kind,y){
  if(WORLD_BUILD)return;
  for(const tid of teamMeetingTeams()){
    if(teamMeetingFind(kind,y,tid))continue;
    const m=G.mgr?.[tid], thin=teamMeetingThin(teamMeetingDepth(tid));
    const slots=(m?.pen??50)>=63?thin.filter(x=>x.slot==='SP'||x.slot==='RP'):thin;
    const wish=slots[0].slot;
    const end=kind==='fa'?dnum(y+1,1,25):null;
    const staff=teamMeetingStaffMarket(tid,wish);
    const extra={wish,end,staff};
    if(kind==='fa'&&G.fa)extra.brief=tmFaBrief(tid,y,wish,staff);
    teamMeetingCreate(kind,y,extra,tid);
  }
}
/* the meeting's direction is in force (any club) */
function teamMeetingLive(M){
  if(!M)return false;
  if(M.kind==='review')return M.y===G.year;
  if(M.kind==='draft')return M.y===G.year&&G.day<G.cal.draft;
  if(M.kind==='fa')return M.y===G.fa?.y0&&!G.fa.closed&&G.day<M.end;
  if(M.kind==='foreign')return M.y===sponSeason()-1&&G.day<teamMeetingForeignEnd(M.y);
  return false;
}
/* the user's GM can still change it */
function teamMeetingActive(M){ return !!M&&M.tid===ME()&&teamMeetingLive(M); }
function teamMeetingForeignEnd(y){
  return G.cal?.y===y+1?G.cal.open:dnum(y+1,3,25);
}
function teamMeetingChoose(id,value){
  const M=G.teamMeetings?.[id];
  if(!teamMeetingActive(M))return false;
  if(M.kind==='review'){
    const pid=+value;
    if(!(M.dev||[]).some(x=>x.id===pid))return false;
    M.choice=pid;
    tmWriteMinutes(M);
    return true;
  }
  const choices=M.kind==='draft'?TEAM_DRAFT_DIRECTIONS:TEAM_MARKET_DIRECTIONS;
  if(!Object.hasOwn(choices,value))return false;
  M.choice=value;
  tmWriteMinutes(M);
  return true;
}
/* shared lookup for every club (the user's former club keeps its meeting while AI runs it); unemployment only gates the user's UI */
function teamMeetingMarketPlan(kind,tid=G.user){
  const y=kind==='fa'?G.fa?.y0:sponSeason()-1, M=teamMeetingFind(kind,y,tid);
  return teamMeetingDecision(M)&&teamMeetingLive(M)?M:null;
}
function teamMeetingMarketFit(p,choice){
  if(choice==='pitch')return p.isP?6:0;
  if(choice==='youth')return clamp((30-p.age)*1.3,0,6);
  if(p.isP)return 0;
  const v=choice==='power'?p.r.pow:choice==='defense'?fieldV(p,p.pos):40;
  return clamp(((v??50)-40)*.17,0,6);
}
function teamMeetingFaIds(ids){
  const M=G.unemp?null:teamMeetingMarketPlan('fa');
  if(!M)return ids;
  const choice=teamMeetingDecision(M);
  return ids.map((id,i)=>({id,i,fit:teamMeetingMarketFit(G.players[id],choice)}))
    .sort((a,b)=>(b.fit-b.i*.12)-(a.fit-a.i*.12)||a.i-b.i).map(x=>x.id);
}
/* market targeting for every club, our delegated foreign pick included (parity): the meeting direction and the manager's wished slot
   raise interest. kind is given by the caller: 'fa' (FA bid decision, 05_fa_market, side stream) or 'foreign' (fScoreBy) */
function teamMeetingAiBonus(kind,tid,p){
  if(WORLD_BUILD||!p||tid==null)return 0;
  const M=teamMeetingMarketPlan(kind,tid);
  if(!M)return 0;
  return teamMeetingMarketFit(p,teamMeetingDecision(M))/6+(pSlot(p)===M.wish?.5:0);
}
function teamMeetingScoutMarket(M){
  const isFA=M.kind==='fa';
  const ids=isFA&&G.fa?.y0===M.y?G.fa.pool:isFA?[]:G.fmarket||[];
  const roster=teamMeetingDepth(M.tid);
  const choice=teamMeetingDecision(M);
  const candidates=ids.map(id=>G.players[id]).filter(p=>p&&p.team==null&&(isFA||fKnows(M.tid,p))&&
    (!choice||teamMeetingMarketFit(p,choice)>0));
  return candidates.map(p=>{
    const slot=pSlot(p), players=roster.find(x=>x.slot===slot)?.players||[];
    const current=players.map(q=>{ const h=seasonTotal(q,M.y,'1군'); return {q,has:!!h,war:h?warOf(h,q):0}; })
      .sort((a,b)=>Number(b.has)-Number(a.has)||b.war-a.war)[0];
    const rec=seasonTotal(p,M.y,'1군'), prior=p.prev;
    return {id:p.id,name:p.name,slot,current,war:rec?warOf(rec,p):null,
      foreignLine:prior&&(p.isP&&prior.outs?('평균자책 '+((prior.er||0)*27/prior.outs).toFixed(2)):
        !p.isP&&prior.ab?('OPS '+bRate(prior).ops.toFixed(3)):''),
      score:(scoutReport(p).cur??0)+teamMeetingMarketFit(p,choice)+(slot===M.wish?3:0)};
  }).sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,8);
}
function teamMeetingSigning(kind,p,tid){
  if(WORLD_BUILD||tid==null)return;
  const y=kind==='fa'?G.fa?.y0:sponSeason()-1, M=teamMeetingFind(kind,y,tid);
  if(M&&!M.resolved&&pSlot(p)===M.wish)M.fulfilled=true;
}
/* market over: the manager is let down when his wished slot was not filled. 12-11 post-review parity: no relation/game effect for any
   club (AI clubs read a fixed 65 in 36_relations mgrRelBoost, so a user-only drop was asymmetric); the user gets an info mail only */
function teamMeetingMarketFinish(M){
  if(!M||M.resolved)return;
  M.resolved=true;
  if(M.tid!==ME())return;
  const m=G.mgr?.[M.tid];
  if(!teamMeetingDecision(M)||M.fulfilled||!m||(m.id??m.name)!==M.mgr)return;
  mail('감독실',TEAM_MEETING_NAMES[M.kind]+' 후속 보고',
    TEAM_MEETING_SLOTS[M.wish]+' 보강 없이 시장 일정을 마쳤습니다. 감독이 아쉬움을 전했습니다.',{kind:'회의'});
}
function teamMeetingStaffDraft(tid){
  const need=draftNeed(tid);
  return Math.max(0,...Object.values(need))>=1.5?'need':'best';
}
function teamMeetingDraft(y){
  if(WORLD_BUILD)return;
  for(const tid of teamMeetingTeams())if(!teamMeetingFind('draft',y,tid)){
    const staff=teamMeetingStaffDraft(tid);
    teamMeetingCreate('draft',y,{staff,brief:tmDraftBrief(tid,y,staff)},tid);
  }
}
function teamMeetingDaily(day){
  if(WORLD_BUILD)return;
  const y=G.year, w=sponSeason()-1;
  if(day>=G.cal.draft-14&&day<G.cal.draft&&!G.draft?.done)teamMeetingDraft(y);
  if(G.last?.y===w&&day>=dnum(w,11,28)&&day<teamMeetingForeignEnd(w))teamMeetingMarket('foreign',w);
  if(G.fa?.closed||day>=dnum(w+1,1,25))for(const tid of teamMeetingTeams())teamMeetingMarketFinish(teamMeetingFind('fa',w,tid));
  if(day===G.cal.open)for(const tid of teamMeetingTeams())teamMeetingMarketFinish(teamMeetingFind('foreign',y-1,tid));
}
/* draft: positional-need weights in force for this club's picks (null = no meeting, the old rule) */
function teamMeetingDraftNeed(tid){
  if(WORLD_BUILD||tid==null)return null;
  const M=teamMeetingFind('draft',G.draft&&!G.draft.done?G.draft.y:G.year,tid), d=teamMeetingDecision(M);
  if(d==='best')return {};
  if(d!=='need')return null;
  const need=draftNeed(tid), o={};
  for(const k of Object.keys(need))o[k]=need[k]*TEAM_MEETING_DRAFT_K;
  return o;
}
function teamMeetingDraftScore(p,rp,need){
  return draftVal(rp,p)+(need[dGrp(p)]||0);
}
/* review: the player picked for focused development grows in a better environment that winter (04_growth develop) */
function teamMeetingDevMult(p){
  if(WORLD_BUILD||!p||p.team==null)return 1;
  const M=teamMeetingFind('review',G.year,p.team);
  return M&&teamMeetingDecision(M)===p.id?TEAM_MEETING_DEV_K:1;
}
