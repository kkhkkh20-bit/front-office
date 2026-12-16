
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
  const B=M.brief;
  const rows=(items,html,empty)=>list(items||[],html,empty);
  const person=x=>'<b>'+esc(x.name)+'</b>';
  const war=n=>Number.isFinite(n)?'WAR '+score(n):'1군 기록 없음';
  const signed=n=>(n>0?'+':'')+score(n);
  const position=x=>esc(slot(x.slot))+' · '+war(x.war)+' · 리그 '+x.rank+'/'+x.n+'위';
  let content='';
  if(M.kind==='review'){
    const row=x=>person(x)+' · 예상 '+score(x.expected)+' → 실제 '+score(x.war);
    const trend=x=>person(x)+' · 1군 WAR '+score(x.past)+' → '+score(x.war)+' ('+signed(x.delta)+')'+(x.missed?' · 부상 '+x.missed+'일':'');
    const result=(M.rank?M.rank+'위':'순위 미확정')+(B?.w!=null?' · '+B.w+'승 '+B.l+'패'+(B.t?' '+B.t+'무':''):'');
    content=section('감독 · 정규시즌 성적','<p><b>'+result+'</b> · 개막 예상 '+(M.forecast?M.forecast+'위':'자료 없음')+'</p>'+
      (B?rows(B.positions,position,'포지션별 1군 기록이 없습니다.'):depth(M.depth||[],'포지션 뎁스')));
    if(B)content+=section('코치 · 성장·부진과 부상',
      '<div class="team-meeting-split"><div><b>전년 대비 상승</b>'+rows(B.up,trend,'전년과 비교할 상승 선수가 없습니다.')+'</div>'+
      '<div><b>전년 대비 하락</b>'+rows(B.down,trend,'전년과 비교할 하락 선수가 없습니다.')+'</div></div>'+
      '<p>현재 선수단 정규시즌 부상 <b>'+B.injuryDays+'일</b></p>'+rows(B.injured,x=>person(x)+' · '+x.days+'일','기록된 부상 공백이 없습니다.'));
    content+=section('스카우트 · 다음 시즌 보강 우선순위',B?rows(B.positions.slice(0,3),position,'포지션별 1군 기록이 없습니다.'):depth(M.depth||[],'포지션 뎁스'));
    content+=section('코치 · 겨울 집중 육성 후보',rows(M.dev,x=>person(x)+' · '+esc(slot(x.slot))+' · 2군 WAR '+score(x.war),'2군 기록이 있는 육성 후보가 없습니다.'));
    if(M.over?.length||M.under?.length)content+=section('전력분석팀 · 개막 예상 WAR와 실제',
      '<div class="team-meeting-split"><div><b>기대 이상</b>'+rows(M.over,row,'비교할 선수가 없습니다.')+'</div><div><b>기대 미달</b>'+rows(M.under,row,'비교할 선수가 없습니다.')+'</div></div>');
  }else if(market){
    content=section('감독 · 보강 요청','<p>'+esc(M.manager)+' 감독 · '+esc(TEAM_MEETING_WANT[M.wish]||slot(M.wish))+'를 원합니다.</p>');
    if(M.kind==='fa'&&B){
      const terms=x=>'<span class="muted">선수 요구 '+x.years+'년 · 연 '+money(x.ask)+' / 회의 견적 연 '+money(x.quote)+'</span>';
      content+=section('감독·코치 · 내부 FA 잔류 의견',rows(B.own,x=>person(x)+' · '+esc(slot(x.slot))+' · '+war(x.war)+
        (x.miss?' · 부상 '+x.miss+'일':'')+'<br>감독 '+esc(x.manager)+' · 코치 '+esc(x.coach)+'<br>'+terms(x),'내부 FA 대상자가 없습니다.'));
      content+=section('스카우트 · 외부 FA 추천',rows(B.external,x=>person(x)+' · '+esc(slot(x.slot))+' · '+war(x.war)+'<br>'+terms(x),'공개된 외부 FA 후보가 없습니다.'));
    }else if(M.kind==='foreign'&&open){
      content+=depth(teamMeetingDepth(M.tid),'전력분석팀 · 포지션 뎁스')+
        section('스카우트 · 영입 후보',rows(teamMeetingScoutMarket(M),x=>person(x)+' · '+esc(slot(x.slot))+' · '+esc(x.war==null?x.foreignLine||'비교 기록 없음':war(x.war)),'방향에 맞는 공개 후보가 없습니다.'));
    }else if(!B&&M.kind==='fa'){
      content+=section('영입 후보',open?rows(teamMeetingScoutMarket(M),x=>person(x)+' · '+esc(slot(x.slot))+' · '+war(x.war),'공개 후보가 없습니다.'):'<p>이 회의의 후보별 견적은 저장되지 않았습니다.</p>');
    }
  }else if(draft){
    if(B){
      const tool=k=>({stf:'구위',ctl:'제구',sta:'체력',con:'컨택',pow:'장타',eye:'선구안',spd:'주루',def:'수비'}[k]||k);
      content=section('감독 · 포지션 수요',rows(B.positions,([k,n])=>TM_DRAFT_GROUP[k]+' · 필요도 '+signed(n),'뚜렷하게 부족한 포지션이 없습니다.'));
      content+=section('스카우트팀 · 추천 후보 5명',rows(B.rows,x=>person(x)+' · '+esc(slot(x.group==='SP'||x.group==='RP'?x.group:x.slot))+(x.school?' · '+esc(schNm(x.school)):'')+
        ' · '+TM_DRAFT_GROUP[x.group]+' 필요도 '+signed(x.need)+(x.opinions.length?'<br><span class="muted">'+x.opinions.map(o=>esc(o.name)+' '+o.score+'점'+(o.pet?' ('+esc(tool(o.pet))+' 중시)':'')).join(' / ')+'</span>':'<br><span class="muted">구단 평가</span>'),'공개 지명 후보가 없습니다.'));
    }else{
      content=depth(teamMeetingDepth(M.tid),'감독 · 포지션 뎁스');
      if(open)content+=section('스카우트팀 · 드래프트 보드',rows(draftBoardRanked().slice(0,5),x=>x.rk+'위 · '+esc(x.p.name),'지명 후보가 없습니다.'));
    }
  }
  const review=M.kind==='review';
  const options=review?Object.fromEntries((M.dev||[]).map(x=>[x.id,x.name+' · '+slot(x.slot)])):market?TEAM_MARKET_DIRECTIONS:TEAM_DRAFT_DIRECTIONS;
  const now=teamMeetingDecision(M), keys=Object.keys(options), staffTag=key=>String(key)===String(M.staff)?'<i>스태프 추천</i>':'';
  const title=review?'겨울 집중 육성':draft?'지명 기준':'영입 방향';
  const note=open?(M.choice==null?'정하지 않으면 스태프 추천대로 진행합니다.':'단장 결정으로 진행합니다.'):'';
  const choices=keys.length?'<aside class="mt-opts" aria-label="회의 선택"><span class="eyebrow">'+title+'</span>'+(open?'<p class="small">이 방향으로 진행</p>':'')+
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
