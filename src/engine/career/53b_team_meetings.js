/* Meetings are scoped to the club and the relevant market or draft year. */
const TEAM_MEETING_NAMES={review:'시즌 결산 회의',fa:'FA 영입 회의',foreign:'외국인 영입 회의',draft:'신인 드래프트 회의'};
const TEAM_MARKET_DIRECTIONS={power:'장타 보강',pitch:'투수층 보강',defense:'수비 보강',youth:'젊은 선수 확보'};
const TEAM_DRAFT_DIRECTIONS={need:'부족한 포지션 우선',best:'스카우트 평가 우선'};
const TEAM_MEETING_SLOTS={SP:'선발',RP:'불펜',C:'포수','1B':'1루','2B':'2루','3B':'3루',SS:'유격',LF:'좌익',CF:'중견',RF:'우익',DH:'지명타자'};

function teamMeetingDepth(tid){
  const roster=playersOf(tid).filter(p=>!p.prospect&&!isAway(p)&&(p.joinY??0)<=sponSeason());
  return Object.keys(TEAM_MEETING_SLOTS).map(slot=>{
    const players=roster.filter(p=>pSlot(p)===slot);
    return {slot,count:players.length,active:players.filter(p=>p.e1!==false).length,players};
  });
}
function teamMeetingProjection(){
  if(WORLD_BUILD||G.unemp)return;
  const tid=G.user,y=G.year, rows={};
  for(const p of playersOf(tid)){
    if(p.prospect||p.joinY>y)continue;
    let w=0, weight=0;
    for(let i=1;i<=3;i++){
      const h=seasonTotal(p,y-i,'1군');
      if(!h)continue;
      const k=4-i;
      w+=k*warOf(h,p); weight+=k;
    }
    if(weight)rows[p.id]=w/weight;
  }
  G.teamPreseason={tid,y,rank:G.proj.indexOf(tid)+1,rows};
}
function teamMeetingFind(kind,y,tid=G.user){
  return G.teamMeetings?.[tid+':'+y+':'+kind]||null;
}
function teamMeetingCreate(kind,y,extra={}){
  if(WORLD_BUILD||G.unemp||teamMeetingFind(kind,y))return null;
  const tid=G.user, id=tid+':'+y+':'+kind, m=G.mgr?.[tid];
  const M={id,kind,y,tid,day:G.day,mgr:m?.id??m?.name,manager:m?.name||'감독실',...extra};
  const all=G.teamMeetings=G.teamMeetings||{};
  for(const key of Object.keys(all))if(all[key].y<y-2)delete all[key];
  all[id]=M;
  mail('운영팀',TEAM_MEETING_NAMES[kind],'감독실·전력분석팀·스카우트팀이 참석합니다.',{
    kind:'회의',imp:true,acts:[{l:'회의 열기',a:'teamMeetingOpen',v:id}]
  });
  return M;
}
function teamMeetingReview(y,order){
  if(WORLD_BUILD||G.unemp)return;
  const tid=G.user, pre=G.teamPreseason, has=pre?.y===y&&pre.tid===tid;
  const rows=[];
  if(has)for(const [id,expected] of Object.entries(pre.rows)){
    const p=G.players[id]||(G.arch?.[id]&&archP(G.arch[id]));
    if(!p)continue;
    const h=seasonTotal(p,y,'1군');
    if(!h||(h.pa||0)+(h.outs||0)===0)continue;
    const war=warOf(h,p);
    rows.push({id:p.id,name:p.name,war,expected,delta:war-expected});
  }
  rows.sort((a,b)=>b.delta-a.delta||a.id-b.id);
  const depth=teamMeetingDepth(tid).map(({slot,count,active})=>({slot,count,active}));
  const dev=playersOf(tid).filter(p=>p.age<=24&&!p.prospect&&(p.joinY??0)<=y).flatMap(p=>{
    const h=seasonTotal(p,y,'2군');
    return h?[{id:p.id,name:p.name,slot:pSlot(p),war:warOf(h,p)}]:[];
  }).sort((a,b)=>b.war-a.war||a.id-b.id).slice(0,4);
  const rank=order.findIndex(x=>x.tid===tid)+1;
  const forecast=has?pre.rank:(G.proj||[]).indexOf(tid)+1;
  teamMeetingCreate('review',y,{rank,forecast,depth,dev,over:rows.filter(x=>x.delta>0).slice(0,3),
    under:rows.filter(x=>x.delta<0).reverse().slice(0,3)});
}
function teamMeetingMarket(kind,y){
  if(WORLD_BUILD||G.unemp||teamMeetingFind(kind,y))return;
  const D=teamMeetingDepth(G.user), m=G.mgr?.[G.user];
  const ratio=x=>x.active/(x.slot==='SP'?5:x.slot==='RP'?7:1);
  const eligible=D.filter(x=>x.slot!=='DH');
  const slots=(m?.pen??50)>=63?eligible.filter(x=>x.slot==='SP'||x.slot==='RP'):eligible;
  const wish=slots.sort((a,b)=>ratio(a)-ratio(b)||a.count-b.count)[0].slot;
  const end=kind==='fa'?dnum(y+1,1,25):null;
  teamMeetingCreate(kind,y,{wish,end});
}
function teamMeetingActive(M){
  if(!M||M.tid!==ME())return false;
  if(M.kind==='draft')return M.y===G.year&&G.day<G.cal.draft;
  if(M.kind==='fa')return M.y===G.fa?.y0&&!G.fa.closed&&G.day<M.end;
  if(M.kind==='foreign')return M.y===sponSeason()-1&&G.day<teamMeetingForeignEnd(M.y);
  return false;
}
function teamMeetingForeignEnd(y){
  return G.cal?.y===y+1?G.cal.open:dnum(y+1,3,25);
}
function teamMeetingChoose(id,value){
  const M=G.teamMeetings?.[id];
  if(!teamMeetingActive(M))return false;
  const choices=M.kind==='draft'?TEAM_DRAFT_DIRECTIONS:TEAM_MARKET_DIRECTIONS;
  if(!Object.hasOwn(choices,value))return false;
  M.choice=value;
  return true;
}
function teamMeetingMarketPlan(kind){
  if(G.unemp)return null;
  const y=kind==='fa'?G.fa?.y0:sponSeason()-1, M=teamMeetingFind(kind,y);
  return M?.choice&&teamMeetingActive(M)?M:null;
}
function teamMeetingMarketFit(p,choice){
  if(choice==='pitch')return p.isP?6:0;
  if(choice==='youth')return clamp((30-p.age)*1.3,0,6);
  if(p.isP)return 0;
  const v=choice==='power'?p.r.pow:choice==='defense'?fieldV(p,p.pos):40;
  return clamp(((v??50)-40)*.17,0,6);
}
function teamMeetingFaIds(ids){
  const M=teamMeetingMarketPlan('fa');
  if(!M)return ids;
  return ids.map((id,i)=>({id,i,fit:teamMeetingMarketFit(G.players[id],M.choice)}))
    .sort((a,b)=>(b.fit-b.i*.12)-(a.fit-a.i*.12)||a.i-b.i).map(x=>x.id);
}
function teamMeetingScoutMarket(M){
  const isFA=M.kind==='fa';
  const ids=isFA&&G.fa?.y0===M.y?G.fa.pool:isFA?[]:G.fmarket||[];
  const roster=teamMeetingDepth(M.tid);
  const choice=M.choice;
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
  if(WORLD_BUILD||tid!==ME())return;
  const y=kind==='fa'?G.fa?.y0:sponSeason()-1, M=teamMeetingFind(kind,y,tid);
  if(M&&!M.resolved&&pSlot(p)===M.wish)M.fulfilled=true;
}
function teamMeetingMarketFinish(M){
  if(!M||M.resolved||M.tid!==ME())return;
  M.resolved=true;
  const m=G.mgr?.[M.tid];
  if(!M.choice||M.fulfilled||!m||(m.id??m.name)!==M.mgr)return;
  m.rel=clamp((m.rel??65)-2,0,100);
  mail('감독실',TEAM_MEETING_NAMES[M.kind]+' 후속 보고',
    TEAM_MEETING_SLOTS[M.wish]+' 보강 없이 시장 일정을 마쳤습니다. 감독이 아쉬움을 전했습니다.',{kind:'회의'});
}
function teamMeetingDaily(day){
  if(WORLD_BUILD||G.unemp)return;
  const y=G.year, w=sponSeason()-1;
  if(day===G.cal.draft-7)teamMeetingCreate('draft',y);
  if(G.last?.y===w&&day>=dnum(w,11,28)&&day<teamMeetingForeignEnd(w))teamMeetingMarket('foreign',w);
  if(G.fa?.closed||day>=dnum(w+1,1,25))teamMeetingMarketFinish(teamMeetingFind('fa',w));
  if(day===G.cal.open)teamMeetingMarketFinish(teamMeetingFind('foreign',y-1));
}
function teamMeetingDraftNeed(tid){
  if(WORLD_BUILD||tid!==ME())return null;
  const M=teamMeetingFind('draft',G.draft&&!G.draft.done?G.draft.y:G.year,tid);
  return M?.choice==='need'?draftNeed(tid):M?.choice==='best'?{}:null;
}
function teamMeetingDraftScore(p,rp,need){
  return draftVal(rp,p)+(need[dGrp(p)]||0);
}
