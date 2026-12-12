
function teamMeetingPage(){
  const M=G.teamMeetings?.[UI.meet.id];
  if(!M||M.tid!==ME())return '<section class="card"><p>이 회의는 해당 구단에서 열 수 있습니다.</p><button class="btn" data-a="meetClose">닫기</button></section>';
  const market=M.kind==='fa'||M.kind==='foreign', draft=M.kind==='draft', open=teamMeetingActive(M);
  const score=n=>Number.isFinite(n)?n.toFixed(2):'기록 없음';
  const slot=k=>TEAM_MEETING_SLOTS[k]||POSS[k]||k;
  const section=(title,content)=>'<section class="team-meeting-section"><h3>'+title+'</h3>'+content+'</section>';
  const list=(rows,view,empty)=>rows.length?'<ul>'+rows.map(x=>'<li>'+view(x)+'</li>').join('')+'</ul>':'<p class="muted">'+empty+'</p>';
  const depth=(D,label)=>{
    const order=teamMeetingThin(D), thin=order.slice(0,3), thick=order.slice(3).reverse().slice(0,3);
    const line=x=>esc(slot(x.slot))+' · 1군 '+x.active+'명 / 전체 '+x.count+'명';
    return section(label,'<div class="team-meeting-split"><div><b>얇은 포지션</b>'+list(thin,line,'자료 없음')+'</div><div><b>두터운 포지션</b>'+list(thick,line,'자료 없음')+'</div></div>');
  };
  let content='';
  if(M.kind==='review'){
    const row=x=>esc(x.name)+' · 예상 '+score(x.expected)+' → 실제 '+score(x.war);
    content=section('전력분석팀 · 정규시즌 순위','<p>개막 예상 '+(M.forecast?M.forecast+'위':'자료 없음')+' · 실제 '+M.rank+'위</p>')
      +section('전력분석팀 · 1군 WAR 예상과 실제','<div class="team-meeting-split"><div><b>기대 이상</b>'+list(M.over,row,'비교할 선수가 없습니다.')+'</div><div><b>기대 미달</b>'+list(M.under,row,'비교할 선수가 없습니다.')+'</div></div>')
      +depth(M.depth,'감독실 · 포지션 뎁스')
      +section('스카우트팀 · 육성 후보',list(M.dev||[],x=>esc(x.name)+' · '+esc(slot(x.slot))+' · 2군 WAR '+score(x.war),'2군 기록이 있는 육성 후보가 없습니다.'));
  }else if(market){
    content=section('감독실 · 영입 희망','<p>'+esc(M.manager)+' 감독 · '+esc(TEAM_MEETING_WANT[M.wish]||slot(M.wish))+'를 원합니다.</p>')
      +depth(teamMeetingDepth(M.tid),'전력분석팀 · 포지션 뎁스')
      +(open?section('스카우트팀 · 영입 후보',list(teamMeetingScoutMarket(M),x=>{
        const rec=x.war!=null?'1군 WAR '+score(x.war):x.foreignLine||'비교 기록 없음';
        const p=x.current;
        return '<b>'+esc(x.name)+'</b> · '+esc(slot(x.slot))+' · '+esc(rec)+(p?' <span class="muted">/ 우리 구단 '+esc(p.q.name)+(p.has?' · 1군 WAR '+score(p.war):' · 1군 기록 없음')+'</span>':' <span class="muted">/ 같은 포지션의 우리 선수가 없습니다.</span>');
      },teamMeetingDecision(M)?'이 영입 방향에 맞는 공개 후보가 없습니다.':'현재 공개된 후보가 없습니다.')):'');
  }else if(draft){
    content=depth(teamMeetingDepth(M.tid),'감독실 · 포지션 뎁스');
    if(open)content+=section('스카우트팀 · 드래프트 보드',list(draftBoardRanked().slice(0,8),x=>
      x.rk+'위 · '+esc(x.p.name)+' · '+esc(slot(pSlot(x.p)))+(x.p.school?' · '+esc(x.p.school):''),'지명 후보가 없습니다.'));
  }
  const review=M.kind==='review';
  const options=review?Object.fromEntries((M.dev||[]).map(x=>[x.id,x.name+' · '+slot(x.slot)])):market?TEAM_MARKET_DIRECTIONS:TEAM_DRAFT_DIRECTIONS;
  const now=teamMeetingDecision(M), keys=Object.keys(options), staffTag=key=>String(key)===String(M.staff)?'<i>스태프 추천</i>':'';
  const title=review?'겨울 집중 육성':draft?'지명 기준':'영입 방향';
  const note=open?(M.choice==null?'정하지 않으면 스태프 추천대로 진행합니다.':'단장 결정으로 진행합니다.'):'';
  const choices=keys.length?'<aside class="mt-opts" aria-label="회의 선택"><span class="eyebrow">'+title+'</span>'+
    (open?keys.map(key=>{ const on=String(key)===String(M.choice); return '<button class="mt-o'+(on?' selected':'')+'" data-a="teamMeetingPick" data-v="'+esc(key)+'" aria-pressed="'+on+'"><b>'+esc(options[key])+'</b>'+staffTag(key)+'</button>'; }).join('')+'<p class="small muted">'+note+'</p>':
      '<p>'+esc(now!=null&&options[now]?options[now]+(M.choice==null?' (스태프 추천)':''):'결정 없이 종료')+'</p>')+'</aside>':'';
  return '<section class="meet-page team-meeting" aria-label="'+TEAM_MEETING_NAMES[M.kind]+'"><header class="meet-heading">'+
    '<div><span class="small muted">'+M.y+' 시즌 · '+dmd(M.day)+'</span><h2 class="sec">'+TEAM_MEETING_NAMES[M.kind]+'</h2></div>'+
    '<button class="btn small" data-a="meetClose">회의 닫기</button></header>'+
    '<div class="meet-workspace'+(choices?'':' team-meeting-full')+'"><div class="team-meeting-content">'+content+'</div>'+choices+'</div></section>';
}
Object.assign(A,{
  teamMeetingOpen(id){
    const M=G.teamMeetings?.[id];
    if(!M||M.tid!==ME()){toast('현재 맡은 구단의 회의만 열 수 있습니다.');return;}
    UI.meet={k:'team',id,log:[],returnY:scrollY}; render();
  },
  teamMeetingPick(key){
    if(!teamMeetingChoose(UI.meet?.id,key))return;
    save(); render();
  }
});
