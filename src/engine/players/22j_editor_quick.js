/* Player shortcuts. Reading a preview must not initialize the player's personality,
   a decision, or the mailbox. Resolve only live grievances for the selected player. */
const EDR_QUICK={calm:'불만 해소',milDone:'군필 처리',milExempt:'병역 면제',mor:'사기 최대',fat:'피로 해소'};
const EDR_GRV_EVENTS=new Set(['sqmt','treq','pmed','pdem','pboy']);
function edrCalmEvents(p){
  return (G.evs||[]).filter(e=>!e.done&&EDR_GRV_EVENTS.has(e.k)&&e.data?.pid===p.id&&(e.pt==null||e.pt===p.team));
}
function edrCalmFollowups(p){
  // Disciplinary decisions can schedule a boycott even after the grievance is gone.
  // Leave existing playing-time and farm-team promises on their normal schedule.
  return (G.evf||[]).filter(f=>(f.k==='pdem'||f.k==='pmed')&&f.data?.pid===p.id&&(f.tid??G.user)===p.team);
}
function edrCalmRows(p){
  if(!p||p.team==null||p.prospect)return [];
  const rows=[], add=(label,from,to)=>rows.push({label,from,to});
  for(const [k,v] of Object.entries(p.grv||{}))if(v>0)add(GRV_L[k]||'누적 불만',v,0);
  if(p.sqD>0)add('위상 불만',p.sqD,0);
  if(sqPubOn(p))add('공개 불만','진행 중','해소');
  if(p.pd?.st>0)add('불만 단계',p.pd.st,0);
  if(p.treq&&!p.treq.done)add('트레이드 요청','진행 중','종료');
  if(p.wantOut?.tid===p.team)add('이적 의사','이적 희망','철회');
  if(p.boy>G.day)add('훈련 불참',(p.boy-G.day)+'일 남음','복귀');
  const events=edrCalmEvents(p), followups=edrCalmFollowups(p);
  // Low morale alone only counts when it reaches the game's first discontent grade.
  if((p.mor??60)<50&&(rows.length||events.length||followups.length||sqGradeS({mor:p.mor})>=SQ_TH[0]))add('사기',p.mor,55);
  if(events.length)add('미결 면담·요구',events.length+'건','답변 없이 종료');
  if(followups.length)add('예정된 불만 후속 조치',followups.length+'건','종료');
  return rows;
}
function edrCalmKey(p){
  return [p.id,p.team,p.name,p.grv,p.sqD,p.sqPub,p.pd,p.treq,p.wantOut,p.boy,p.mor,p.sqAsk,edrCalmEvents(p).map(e=>[e.id,e.mid,e.k]),edrCalmFollowups(p)];
}
function edrCalm(ids,tid){
  const why=edrWhy(); if(why)return {err:why};
  const list=[...new Set(ids)].map(id=>G.players[id]);
  if(!list.length||list.some(p=>!p||p.team!==tid||!edrCalmRows(p).length))return {err:'불만이 있는 소속 선수를 다시 선택해 주세요.'};
  const events=list.flatMap(edrCalmEvents), followups=new Set(list.flatMap(edrCalmFollowups)), track=[];
  const trackRow=(key,row)=>track.push({path:[key,String(G[key].indexOf(row))],by:'id',row});
  const messages=new Set();
  for(const e of events){
    trackRow('evs',e);
    if(e.mid==null)continue;
    const m=mailById(e.mid);
    if(m&&!messages.has(m))for(const key of ['mail','injKept','teamMinutes'])if(G[key]?.includes(m)){
      trackRow(key,m); messages.add(m); break;
    }
  }
  const label=(list.length===1?list[0].name:tnick(tid)+' '+list.length+'명')+' 불만 해소';
  return edrWithUndo(label,ids,[],()=>{
    for(const p of list){
      if(p.grv)for(const k in p.grv)if(p.grv[k]>0)p.grv[k]=0;
      if(p.sqD>0)p.sqD=0;
      if(sqPubOn(p))delete p.sqPub;
      if(p.pd?.st>0)p.pd.st=0;
      if(p.treq&&!p.treq.done)p.treq.done=true;
      if(p.wantOut?.tid===p.team)delete p.wantOut;
      if(p.boy>G.day)delete p.boy;
      if((p.mor??60)<50)p.mor=55;
      if(p.sqAsk&&events.some(e=>e.id===p.sqAsk.ev))delete p.sqAsk;
    }
    if(followups.size)G.evf=G.evf.filter(f=>!followups.has(f));
    const reason='에디터에서 불만을 해소해 이 요청을 종료했습니다.';
    for(const e of events){ e.done=true; e.void=true; e.res=reason; }
    for(const m of messages){ m.acts=[]; m.read=true; m.imp=false; m.body=(m.body||'')+'\n\n'+reason; }
    edrCommit('player',label,true);
    return {ok:true,label};
  },{track,keys:followups.size?['evf']:[]});
}
function edrQuickFields(k){
  if(k==='milDone'||k==='milExempt')return {mil:k==='milDone'?'군필':'면제'};
  if(k==='mor')return {mor:100};
  if(k==='fat')return {fat:0};
  return null;
}
function edrQuickMil(p,detail=false){
  const m=p.mil;
  if(m?.app&&!m.until)return detail?milText(p):'상무 지원 중';
  if(m?.until>G.day&&m.from>G.day)return detail&&m.unit?milText(p):m.unit?m.unit+' 입대 예정':'입대 예정';
  if(milServing(p))return detail&&m.unit?milText(p):m.unit?m.unit+' 복무 중':'복무 중';
  return edrMilLabel(p);
}
function edrQuickRows(p,k){
  if(k==='calm')return edrCalmRows(p);
  const values=edrQuickFields(k);
  if(!values||values.mil&&(p.foreign||p.prospect))return [];
  const [key,to]=Object.entries(values)[0], from=key==='mil'?edrQuickMil(p,true):key==='mor'?Math.round(p.mor??50):Math.round(p.fat||0);
  return from===to?[]:[{label:key==='mil'?'병역':key==='mor'?'사기':'피로',from:from||'미등록',to}];
}
function edrQuickApply(id,k){
  const why=edrWhy(); if(why)return {err:why};
  const p=G.players[id];
  if(!p||!edrQuickRows(p,k).length)return {err:'적용할 변경이 없습니다.'};
  if(k==='calm')return edrCalm([id],p.team);
  const label=p.name+' '+EDR_QUICK[k];
  return edrWithUndo(label,[id],[],()=>edrPlayer(id,edrQuickFields(k)),{keys:['patchEdits']});
}
