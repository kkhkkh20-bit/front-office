
/* Team meetings (owner 12-07): a short scene. Staff speak with their faces and real numbers (left), the user makes 2-4 decisions (right).
   Every decision says where it takes effect ("이 결정은 ○○에 반영됩니다"). Closing the meeting = skipping it: the defaults stated in the header apply. */
function teamMeetingFace(s,tid){ return avImg({persona:s.p,...(s.r?{role:s.r}:{}),pid:s.pid,name:s.name,age:s.age,team:tid}); }
function teamMeetingSpeaker(s,tid,body){
  return '<article class="tm-spk">'+teamMeetingFace(s,tid)+'<div class="tm-spk-b"><div class="tm-spk-n"><b>'+esc(s.name)+'</b> <span class="small muted">'+esc(s.role)+'</span></div>'+body+'</div></article>';
}
const teamMeetingGB=(g,b)=>(g?'<p class="tm-g"><span aria-hidden="true">▲</span> '+esc(g)+'</p>':'')+(b?'<p class="tm-b"><span aria-hidden="true">▼</span> '+esc(b)+'</p>':'');
function teamMeetingDecision(title,opts,cur,prefix,fx,open,note){
  const body=open?'<div class="tm-dec-o">'+opts.map(([k,l,sub])=>'<button class="mt-o'+(k===cur?' selected':'')+'" data-a="teamMeetingPick" data-v="'+prefix+k+'" aria-pressed="'+(k===cur)+'"><b>'+esc(l)+'</b>'+(sub?'<i>'+esc(sub)+'</i>':'')+'</button>').join('')+'</div>':
    '<p class="tm-dec-done">'+esc((opts.find(x=>x[0]===cur)||[])[1]||'선택 없이 종료')+'</p>';
  return '<div class="tm-dec"><span class="eyebrow">'+esc(title)+'</span>'+(note?'<p class="small muted tm-note">'+esc(note)+'</p>':'')+body+'<p class="tm-fx">이 결정은 '+esc(fx)+'에 반영됩니다.</p></div>';
}
function teamMeetingPage(){
  const M=G.teamMeetings?.[UI.meet.id];
  if(!M||M.tid!==ME())return '<section class="card"><p>이 회의는 해당 구단에서 열 수 있습니다.</p><button class="btn" data-a="meetClose">닫기</button></section>';
  const market=M.kind==='fa'||M.kind==='foreign', draft=M.kind==='draft', open=teamMeetingActive(M);
  const score=n=>Number.isFinite(n)?n.toFixed(2):'기록 없음';
  const slot=k=>TEAM_MEETING_SLOTS[k]||POSS[k]||k;
  const section=(title,content)=>'<section class="team-meeting-section"><h3>'+title+'</h3>'+content+'</section>';
  const list=(rows,view,empty)=>rows.length?'<ul>'+rows.map(x=>'<li>'+view(x)+'</li>').join('')+'</ul>':'<p class="muted">'+empty+'</p>';
  const ratio=x=>x.active/(x.slot==='SP'?5:x.slot==='RP'?7:1);
  const thinOf=D=>[...D.filter(x=>x.slot!=='DH')].sort((a,b)=>ratio(a)-ratio(b)||a.count-b.count);
  const depth=(D,label)=>{
    const groups=D.filter(x=>x.slot!=='DH');
    const thin=thinOf(D).slice(0,3);
    const thick=groups.filter(x=>!thin.includes(x)).sort((a,b)=>ratio(b)-ratio(a)||b.count-a.count).slice(0,3);
    const line=x=>esc(slot(x.slot))+' · 1군 '+x.active+'명 / 전체 '+x.count+'명';
    return section(label,'<div class="team-meeting-split"><div><b>얇은 포지션</b>'+list(thin,line,'자료 없음')+'</div><div><b>두터운 포지션</b>'+list(thick,line,'자료 없음')+'</div></div>');
  };
  const staff=teamMeetingStaff(M.tid);
  let content='', decide='', skip='';
  if(M.kind==='review'&&Array.isArray(M.say)){
    content=section('참석자 보고 · '+M.y+' 시즌','<div class="tm-spks">'+M.say.map(s=>teamMeetingSpeaker(s,M.tid,teamMeetingGB(s.good,s.bad))).join('')+'</div>');
    const P=(M.pri||M.rec).slice(0,2), recTxt=M.rec.map(k=>TEAM_PRIORITIES[k].l).join('·');
    const opts=Object.entries(TEAM_PRIORITIES).map(([k,v])=>[k,v.l]);
    const fx=k=>TEAM_PRIORITIES[k]?.fx||'';
    decide=teamMeetingDecision('첫째 우선순위',opts,P[0],'p1:','FA 목록 순서·추천 트레이드·주간 훈련 기본안',open,'참모 추천: '+recTxt+(P[0]?' · '+fx(P[0]):''))
      +teamMeetingDecision('둘째 우선순위',opts.filter(x=>x[0]!==P[0]),P[1],'p2:','FA 목록 순서·추천 트레이드(첫째보다 약하게)',open,P[1]?fx(P[1]):'')
      +teamMeetingDecision('다음 시즌 육성 방침',Object.entries(TRNPOL).map(([k,v])=>[k,v.l,v.d]),M.pol||trnPol(),'pol:','훈련 › 육성 방침(선수별 훈련 강도)',open,M.pol?'':'지금 방침: '+TRNPOL[trnPol()].l)
      +(P.includes('youth')?'<p class="tm-fx">유망주 육성을 직접 고르면 다음 시즌 구단주 목표에 육성 목표가 들어갑니다.</p>':'');
    skip='고르지 않으면 참모 추천('+recTxt+')대로 반영하고 육성 방침은 그대로 둡니다.';
  }else if(M.kind==='review'){
    const row=x=>esc(x.name)+' · 예상 '+score(x.expected)+' → 실제 '+score(x.war);
    content=section('전력분석팀 · 정규시즌 순위','<p>개막 예상 '+(M.forecast?M.forecast+'위':'자료 없음')+' · 실제 '+M.rank+'위</p>')
      +section('전력분석팀 · 1군 WAR 예상과 실제','<div class="team-meeting-split"><div><b>기대 이상</b>'+list(M.over,row,'비교할 선수가 없습니다.')+'</div><div><b>기대 미달</b>'+list(M.under,row,'비교할 선수가 없습니다.')+'</div></div>')
      +depth(M.depth,'감독실 · 포지션 뎁스')
      +section('스카우트팀 · 육성 후보',list(M.dev,x=>esc(x.name)+' · '+esc(slot(x.slot))+' · 2군 WAR '+score(x.war),'2군 기록이 있는 육성 후보가 없습니다.'));
  }else if(M.kind==='fa'){
    const B=teamMeetingFaBudget(M.tid), m=v=>v==null?'-':v<0?'-'+money(-v):money(v), S=M.short||{}, nS=Object.keys(S).length;
    const P=teamMeetingPriorities(M.tid).map(k=>TEAM_PRIORITIES[k].l);
    const mg=staff.mgr?teamMeetingSpeaker(staff.mgr,M.tid,teamMeetingGB(slot(M.wish)+' 보강을 가장 원합니다.'+(P.length?' 시즌 결산 우선순위는 '+P.join('·')+'입니다.':''),'')):'';
    const an=staff.an||{p:'staff',pid:'st:운영팀:'+M.tid,name:'운영팀',age:41,role:'예산·연봉'};
    const bud=teamMeetingSpeaker(an,M.tid,'<p class="tm-g">영입 예산 '+m(B.sign)+' 남음 · 연봉 예산 '+m(B.pay)+' 남음</p><p class="tm-b">샐러리캡 여유 '+m(B.cap)+' · 외부 FA '+B.used+(B.lim!=null?'/'+B.lim:'')+'명 영입</p>');
    const T=open?teamMeetingScoutMarket(M):[];
    const extra=Object.keys(S).map(Number).filter(id=>!T.some(x=>x.id===id)&&G.players[id]&&G.players[id].team==null).map(id=>({id,name:G.players[id].name,slot:pSlot(G.players[id]),age:G.players[id].age,grade:G.players[id].faGrade,ask:G.players[id].ask,comp:0}));
    const row=x=>{
      const s=S[x.id], fit=x.ask&&B.pay!=null&&x.ask.annual>B.pay?' <span class="warn">연봉 예산 초과</span>':'';
      const mx=s?'<div class="tm-max" role="group" aria-label="'+esc(x.name)+' 최대 연봉">'+TEAM_FA_MAX_LV.map(lv=>'<button class="tm-chip'+(s.lv===lv?' on':'')+'" data-a="teamMeetingPick" data-v="max:'+x.id+':'+lv+'" aria-pressed="'+(s.lv===lv)+'">'+(lv?'+'+lv+'%':'요구액')+' '+money(lv===s.lv?s.max:round5(s.base*(1+lv/100)))+'</button>').join('')+'</div>':'';
      return '<li class="tm-tg'+(s?' on':'')+'"><div class="tm-tg-h"><span><b>'+esc(x.name)+'</b> · '+esc(slot(x.slot))+' · '+x.age+'세'+(x.grade?' · '+x.grade+'등급':'')+'</span>'+(open?'<button class="btn small'+(s?' primary':'')+'" data-a="teamMeetingPick" data-v="sl:'+x.id+'" aria-pressed="'+!!s+'"'+(!s&&nS>=TEAM_FA_SHORT_MAX?' disabled':'')+'>'+(s?'명단 승인됨':'명단 승인')+'</button>':'')+'</div>'+
        '<span class="small muted">요구 '+(x.ask?x.ask.years+'년 연 '+money(x.ask.annual):'-')+(x.comp?' · 보상금 '+money(x.comp):'')+(x.war!=null?' · 1군 WAR '+score(x.war):'')+(x.current?' · 우리 '+esc(x.current.q.name)+(x.current.has?' '+score(x.current.war):''):'')+'</span>'+fit+mx+'</li>';
    };
    const sc=staff.sc||{p:'staff',pid:'st:스카우트팀:'+M.tid,name:'스카우트팀',age:45,role:'FA 후보 순위'};
    content=section('참석자 보고','<div class="tm-spks">'+mg+bud+'</div>')
      +section('스카우트 팀장 · FA 후보 순위',teamMeetingSpeaker(sc,M.tid,'<p class="small muted">필요한 자리·우선순위·스카우트 평가 순입니다. '+TEAM_FA_SHORT_MAX+'명까지 승인할 수 있습니다.</p>')+
        (T.length||extra.length?'<ul class="tm-tgs">'+[...T,...extra].map(row).join('')+'</ul>':'<p class="muted">'+(open?M.choice?'이 영입 방향에 맞는 후보가 없습니다.':'현재 FA 후보가 없습니다.':'FA 시장이 끝났습니다.')+'</p>'));
    decide=teamMeetingDecision('영입 방향',Object.entries(TEAM_MARKET_DIRECTIONS),M.choice,'','FA 목록 순서와 회의 후보 순위',open,'')
      +'<div class="tm-dec"><span class="eyebrow">승인 명단 '+nS+'/'+TEAM_FA_SHORT_MAX+'</span>'+(nS?'<ul class="tm-sum">'+Object.entries(S).map(([id,s])=>'<li>'+esc(G.players[id]?.name||'-')+' · 최대 연 '+money(s.max)+'</li>').join('')+'</ul>':'<p class="small muted">왼쪽 후보에서 승인합니다.</p>')+
        '<p class="tm-fx">이 결정은 FA 관심 등록과 제시 상한에 반영됩니다. 상한을 넘는 제시·조건 올리기는 막히고, FA 목록 맨 위에 보입니다.</p></div>';
    skip='고르지 않으면 FA 목록은 시즌 결산 우선순위대로 정렬하고, 제시 상한은 두지 않습니다.';
  }else if(M.kind==='foreign'){
    content=section('감독실 · 영입 희망','<p>'+esc(M.manager)+' · '+esc(slot(M.wish))+' 보강을 원합니다.</p>')
      +depth(teamMeetingDepth(M.tid),'전력분석팀 · 포지션 뎁스')
      +(open?section('스카우트팀 · 영입 후보',list(teamMeetingScoutMarket(M),x=>{
        const rec=x.war!=null?'1군 WAR '+score(x.war):x.foreignLine||'비교 기록 없음';
        const p=x.current;
        return '<b>'+esc(x.name)+'</b> · '+esc(slot(x.slot))+' · '+esc(rec)+(p?' <span class="muted">/ 우리 구단 '+esc(p.q.name)+(p.has?' · 1군 WAR '+score(p.war):' · 1군 기록 없음')+'</span>':' <span class="muted">/ 같은 포지션의 우리 선수가 없습니다.</span>');
      },M.choice?'이 영입 방향에 맞는 공개 후보가 없습니다.':'현재 공개된 후보가 없습니다.')):'');
    decide=teamMeetingDecision('영입 방향',Object.entries(TEAM_MARKET_DIRECTIONS),M.choice,'','회의 후보 목록과 감독의 시장 평가',open,'');
  }else if(draft){
    const D=teamMeetingDepth(M.tid), th=thinOf(D)[0];
    const mg=staff.mgr?teamMeetingSpeaker(staff.mgr,M.tid,teamMeetingGB('',th?slot(th.slot)+' 자리가 가장 얇습니다(1군 '+th.active+'명 · 전체 '+th.count+'명).':'')):'';
    let boards='';
    if(open){
      const Bd=teamMeetingDraftBoards(M.tid), G0={C:'포수',IF:'내야',OF:'외야',SP:'선발',RP:'불펜'};
      const one=x=>esc(x.p.name)+' · '+esc(slot(pSlot(x.p)))+(x.p.school?' · '+esc(x.p.school):'')+(x.p.college?' · 대졸':'');
      const sc=staff.sc||{p:'staff',pid:'st:스카우트팀:'+M.tid,name:'스카우트팀',age:45,role:'드래프트 보드'};
      boards=teamMeetingSpeaker(sc,M.tid,'<p class="tm-g">'+(Bd.gaps.length?'26세 이하 '+Bd.gaps.map(k=>G0[k]).join('·')+' 자원이 부족합니다.':'포지션별 유망주 수는 고른 편입니다.')+'</p>'+
        '<div class="team-meeting-split"><div><b>필요 포지션 기준</b>'+list(Bd.need,one,'지명 후보가 없습니다.')+'</div><div><b>최고 평가 기준</b>'+list(Bd.best,one,'지명 후보가 없습니다.')+'</div></div>');
    }
    content=section('참석자 보고','<div class="tm-spks">'+mg+boards+'</div>');
    decide=teamMeetingDecision('지명 기준',Object.entries(TEAM_DRAFT_DIRECTIONS),M.choice,'','드래프트 보드 순서·자동 지명(맡기기·추천)',open,'')
      +teamMeetingDecision('선호 유형',Object.entries(TEAM_DRAFT_PROFILES),M.prof||(M.choice?'any':null),'prof:','드래프트 보드 순서·자동 지명',open,'');
    skip='고르지 않으면 지금까지처럼 스카우트 보드 순서대로 지명합니다.';
  }
  return '<section class="meet-page team-meeting" aria-label="'+TEAM_MEETING_NAMES[M.kind]+'"><header class="meet-heading">'+
    '<div><span class="small muted">'+M.y+' 시즌 · '+dmd(M.day)+(skip&&open?' · '+esc(skip):'')+'</span><h2 class="sec">'+TEAM_MEETING_NAMES[M.kind]+'</h2></div>'+
    '<button class="btn small" data-a="meetClose">'+(open&&decide?'회의 마치기':'회의 닫기')+'</button></header>'+
    '<div class="meet-workspace'+(decide?'':' team-meeting-full')+'"><div class="team-meeting-content">'+content+'</div>'+(decide?'<aside class="mt-opts tm-decs" aria-label="회의 결정">'+decide+'</aside>':'')+'</div></section>';
}
Object.assign(A,{
  teamMeetingOpen(id){
    const M=G.teamMeetings?.[id];
    if(!M||M.tid!==ME()){toast('현재 맡은 구단의 회의만 열 수 있습니다.');return;}
    UI.meet={k:'team',id,log:[],returnY:scrollY}; render();
  },
  teamMeetingPick(key){
    const M=G.teamMeetings?.[UI.meet?.id];
    if(!teamMeetingChoose(UI.meet?.id,key)){ if(M?.kind==='fa'&&String(key).startsWith('sl:'))toast('승인 명단은 '+TEAM_FA_SHORT_MAX+'명까지입니다.'); return; }
    const c=document.querySelector('.team-meeting-content'), y=c?c.scrollTop:0;
    save(); render();
    const n=document.querySelector('.team-meeting-content'); if(n)n.scrollTop=y;
  }
});
