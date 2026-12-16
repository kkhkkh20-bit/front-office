const OVGM_DRAFT_RULES={
  MLB:'1라운드 상위 6순위는 직전 시즌 포스트시즌에 오르지 못한 구단 중 추첨합니다. 2라운드부터는 포스트시즌 진출 여부와 결승 성적, 승률의 역순입니다.',
  NPB:'1라운드는 동시에 입찰합니다. 중복 지명은 추첨으로 정하고, 놓친 구단끼리 다시 지명합니다. 2라운드는 승률 역순, 3라운드부터는 매번 순서를 뒤집습니다.',
  CPBL:'전년 정규시즌 승률이 낮은 구단부터 지명합니다. 각 라운드의 순서는 같습니다.'
};
function ovgmDraftIntro(lg,c,d,due){
  const round=ovgmDraftRound(d),r=ovgmDraftOrder(d,round),key=ovgmClubKey(lg,c)+':'+ovgmDraftToken(d)+':';
  const title=d.done?'지명 완료':due?'지명 차례':d.twoDays&&round>4?dmd(d.day+1)+' 5라운드'+(d.delegate?' · 위임':''):dmd(d.day)+' 예정';
  const mine=d.picks.filter(p=>p.c===c).length,verb=lg==='AAA'?'추천':'지명';
  const where=d.provisional&&!due?'순서 미확정':round===1&&d.lg==='NPB'?(d.wave?'재지명 '+d.wave+'차':'동시 지명'):(r.indexOf(c)+1)+'번째';
  const actions=due?ovgmLink('ovgmPickAmateur',key+'-1','이번만 위임')+ovgmLink('ovgmPickAmateur',key+'-2','남은 지명 위임'):'';
  const info=lg==='AAA'?ovlNm('MLB',c)+'의 지명을 공유합니다. 추천한 선수를 상위 구단이 지명해 우리 육성 명단에 배정합니다.':lg==='MLB'?'신인은 산하 '+ovlNm('AAA',c)+'에서 시작합니다.':'';
  const lost=d.lots?.filter(l=>l.clubs.includes(c)).map(l=>{
    const n=ovgmClass(d)[l.x].n;
    return `<p class="${l.win===c?'good':'warn'}">${esc(n)} · ${l.clubs.length}개 구단 경합 · ${l.win===c?'우리 구단 당첨':esc(ovlNm(lg,l.win))+' 지명'}</p>`;
  }).join('');
  const line=d.done?'육성 명단에서 선수단 등록과 우선 등록을 정할 수 있습니다.':
    round+'라운드 · '+where+(due?' · 후보를 '+verb+'하면 다음 순번까지 진행합니다.':' · 위임하면 관심 선수부터 지명합니다.');
  return ovgmPanel(d.y+' 신인 드래프트 · '+title,`<p><b>우리 구단 ${mine}/${d.rounds}명</b> · ${line}</p>
    ${d.twoDays?`<p>${dmd(d.day)} 1~4라운드 · ${dmd(d.day+1)} 5~20라운드</p>`:''}
    ${lost||''}${info?`<p>${esc(info)}</p>`:''}
    <details class="ovgm-rules"><summary>지명 방식과 육성 기간</summary>
    <p>${OVGM_DRAFT_RULES[d.lg]} 총 ${d.rounds}라운드입니다.</p>
    <p>지명한 선수는 그해부터 4년 뒤 연말까지 육성할 수 있습니다. 정식 등록 전까지 연봉을 쓰지 않습니다. 지명 순위는 각 구단이 뽑은 순서입니다.</p></details>`,actions);
}
function ovgmCandidateList(lg,c,d,due){
  const key=ovgmClubKey(lg,c),watch=d.watch?.[c]||[],taken=new Set(d.picks.map(p=>p.x));
  const view=UI.ovgmDFilter||'all',sort=UI.ovgmDSort||'score',staff=ovgmCoach(lg,c,'sc');
  let people=ovgmBoard(d,lg,c).filter(p=>!taken.has(p.x));
  const count=people.filter(p=>watch.includes(p.x)).length;
  const items=[['all','전체'],['watch','관심 '+count+'명'],['arms','투수'],['bats','야수'],
    ...['SP','RP','C','1B','2B','3B','SS','LF','CF','RF'].map(x=>[x,x])];
  people=people.filter(p=>view==='all'||view==='watch'&&watch.includes(p.x)||view==='arms'&&p.P||view==='bats'&&!p.P||view===p.pos);
  if(sort==='now'||sort==='future')people.sort((a,b)=>b[sort]-a[sort]||b.score-a.score);
  if(view==='watch')people.sort((a,b)=>watch.indexOf(a.x)-watch.indexOf(b.x));
  const page=pager('ogdraft'+lg+c+view+sort+d.y,people,10);
  const filters=ovgmSelector('후보','ovgmDFilter',items,view)+ovgmSelector('정렬','ovgmDSort',[['score','추천순'],['now','현재'],['future','잠재력']],sort)+page.bar;
  const rows=page.items.map(p=>{
    const k=watch.indexOf(p.x),on=k>=0;
    return `<div class="ovgm-dir${on?' me':''}">
      <span><b>${esc(p.n)}</b> · ${p.a}세<small>${p.pos} · ${p.hand}투${p.bat}타 · ${p.a<=19?'고교':'대학'} 출신</small></span>
      <span class="num">현재 ${ratingChip(dv(p.now))}<small>잠재력 ${ratingChip(dv(p.future))}</small></span>
      <div class="ui-tools">${ovgmLink('ovgmWatch',key+':'+d.y+':'+p.x,on?'★ 관심 '+(k+1):'☆ 관심',on?'btn on':'btn')}
      ${due?ovgmLink('ovgmPickAmateur',key+':'+ovgmDraftToken(d)+':'+p.x,lg==='AAA'?'추천':'지명','btn primary'):''}</div>
    </div>`;
  }).join('');
  return ovgmPanel('후보 '+people.length+'명',`<p>${esc(staff.n)} 스카우트 · 평가 ${ratingChip(dv(staff.skill))} · 현재와 잠재력은 ${dv20()?'20~80':'100점'} 기준 추정치입니다.</p>
    <small>관심 순서대로 최대 30명까지 우선 지명합니다. 순서가 오기 전에 다른 팀이 뽑으면 다음 후보로 넘어갑니다.</small>
    ${rows||emptyState('조건에 맞는 후보가 없습니다. 후보 필터를 전체로 바꿔 보세요.')}`,filters);
}
function ovgmDraftResults(lg,c,current,full){
  const history=[current,...ovgmDrafts(lg).filter(row=>row.y<current.y&&row.done)];
  const d=history.find(row=>row.y===UI.ovgmDHistory)||current;
  const menu=history.length>1?ovgmSelector('지명 연도','ovgmDHistory',history.map(row=>[row.y,row.y+'년']),d.y):'';
  const pool=ovgmClass(d),mine=d.picks.filter(p=>p.c===c);
  const round=clamp(+UI.ovgmDRound||ovgmDraftRound(d),1,d.rounds);
  const order=ovgmDraftOrder(d,round);
  const list=full?order.map(team=>d.picks.find(p=>p.c===team&&p.r===round)||{c:team,r:round}):mine;
  const rows=list.map((pick,i)=>{
    const p=pool[pick.x],e=pick.id&&wpsGet(pick.id),team=OVL_C[d.lg][pick.c][1],owner=pick.c===c;
    const seq=d.provisional&&!d.done||round===1&&d.lg==='NPB'?'':(i+1)+'. ';
    const title=full?seq+team:pick.r+'라운드';
    const result=p?esc(p.pos)+' · '+p.a+'세':'';
    return `<div class="ovgm-dir${full&&owner?' me':''}">
      <span class="ovgm-emblem">${full?ovBadge(d.lg,pick.c,20):''}${esc(title)}</span>
      <span>${e?ovgmLink('ovlPlayer',e.i,e.n,'lnk'):p?esc(p.n):'대기'}<small>${result}</small></span>
      <small>${pick.join?pick.join+'년 등록':owner&&pick.manual?'직접 지명':p?'지명':'—'}</small></div>`;
  }).join('');
  const select=full?ovgmSelector('순번','ovgmDRound',ovgmSeq(d.rounds).map(i=>[i+1,(i+1)+'라운드']),round):'';
  const note=full&&d.provisional&&!d.done?'<p class="muted">지난 시즌 결산 후 지명 순서가 정해집니다. 지금 관심 후보를 지정해 둘 수 있습니다.</p>':'';
  return ovgmPanel(full?'구단별 순번과 지명 결과':'우리 구단 지명',note+(rows||emptyState('지명한 선수가 여기에 표시됩니다.')),menu+select);
}
function ovgmProspectPanel(lg,c){
  const dest=ovgmAcademy(lg),key=ovgmClubKey(lg,c),space=ovgmWinterRoom(dest,c);
  const list=ovgmProspects(lg,c),page=pager('ogr'+lg+c,list,10);
  const reports=new Map();
  const rows=page.items.map(q=>{
    const {pick,d,player:p}=q,k=key+':'+d.y+':'+p.x;
    if(!reports.has(d.y))reports.set(d.y,new Map(ovgmBoard(d,lg,c).map(row=>[row.x,row])));
    const report=reports.get(d.y).get(p.x),now=Math.min(report.future,Math.round(report.now+q.progress));
    const why=!ovgmWindow(dest)?'등록 기한 종료':space.room<=0?'정원 마감':!space.fin.fits(q.amount)?'예산 부족':'';
    return `<div class="ovgm-dir${pick.first?' me':''}"><span><b>${esc(p.n)}</b> · ${p.pos}
      <small>${d.y}년 ${pick.r}순위 · ${p.a+G.year-d.y}세</small>
      <small>현재 ${ratingChip(dv(now))} · 잠재력 ${ratingChip(dv(report.future))}</small></span>
      <span>${ovgmDollars(q.amount)}<small>${d.y+4}년까지 육성</small></span>
      <div class="ui-tools">${ovgmLink('ovgmPriority',k,pick.first?'우선 해제':'우선 등록')}
      ${why?`<small>${why}</small>`:ovgmLink('ovgmEnroll',k,'3년 계약','btn primary')}</div>
    </div>`;
  }).join('');
  return ovgmPanel('육성 명단 · '+list.length+'명',`<p>${esc(ovlNm(dest,c))} · 등록 여유 ${Math.max(0,space.room)}명 · 남은 예산 ${ovgmDollars(space.fin.left)}</p>
    <p class="muted">3년 계약을 맺으면 즉시 선수단에 등록합니다. 우선 등록은 한 명까지 지정할 수 있습니다. 겨울에 빈 보직을 채우거나 연초에 자리가 나면 예산 안에서 우선 계약합니다.</p>
    ${rows||emptyState('지명한 신인 중 선수단에 등록하지 않은 선수가 없습니다.')}`,page.bar);
}
function ovgmDraftPanel(lg,c){
  const d=ovgmDraftView(lg),due=ovgmDraftDue()===d;
  const choices=[...(!d.done?[['board','후보 명단']]:[]),['mine','우리 지명'],['all','전체 결과'],['farm','육성 명단']];
  const tab=choices.some(k=>k[0]===UI.ovgmDTab)?UI.ovgmDTab:d.done?'farm':'board';
  const nav=`<nav class="ovgm-nav" aria-label="신인 지명"><div class="seg">${choices.map(([k,l])=>
    `<button type="button" data-a="ovgmDTab" data-v="${k}" aria-pressed="${k===tab}" class="${k===tab?'on':''}">${l}</button>`).join('')}</div></nav>`;
  const body=tab==='mine'?ovgmDraftResults(lg,c,d,false):tab==='all'?ovgmDraftResults(lg,c,d,true):
    tab==='farm'?ovgmProspectPanel(lg,c):ovgmCandidateList(lg,c,d,due);
  return ovgmDraftIntro(lg,c,d,due)+nav+body;
}
Object.assign(A,{
  ovgmDTab(v){UI.ovgmDTab=v;render();},
  ovgmDFilter(v){UI.ovgmDFilter=v;render();},
  ovgmDSort(v){UI.ovgmDSort=v;render();},
  ovgmDRound(v){UI.ovgmDRound=+v;render();},
  ovgmDHistory(v){UI.ovgmDHistory=+v;UI.ovgmDRound=null;render();},
  ovgmWatch(v){
    const [lg,c,y,x]=ovgmParseKey(v),err=ovgmScoutMark(lg,c,+y,+x);
    ovgmChange(err,'관심 명단을 변경했습니다.');
  },
  ovgmPickAmateur(v){
    const [lg,c,token,value]=ovgmParseKey(v),d=ovgmDraftDue(),x=+value;
    if(!d||!ovgmOwn(lg,c)||token!==ovgmDraftToken(d))return toast('지명 순번을 다시 확인해 주세요.',{error:true});
    const p=ovgmBoard(d,lg,c).find(q=>q.x===x),verb=lg==='AAA'?'추천':'지명';
    if(!p&&x!==-1&&x!==-2)return;
    const title=p?p.n+' '+verb:x===-1?'이번 지명 위임':'남은 지명 위임';
    const line=p?[p.a+'세 · '+p.pos+' · '+p.hand+'투'+p.bat+'타','평가 '+dv(p.now)+' · 잠재력 '+dv(p.future)]:
      ['관심 명단의 남은 선수, 스카우트 추천 순서대로 지명합니다.'];
    const notice=x===-2?d.twoDays&&G.day===d.day?'오늘 4라운드까지, 내일 20라운드까지 자동 지명합니다.':'마지막 라운드까지 진행합니다.':d.lg==='NPB'&&ovgmDraftRound(d)===1?
      '다른 구단도 지명하면 추첨합니다. 당첨되지 않으면 다시 고릅니다.':'확정하면 다음 순번까지 진행합니다.';
    ovgmConfirm(title,line,notice,p?verb+' 확정':'위임하기',()=>{
      const err=ovgmDraftPick(lg,c,token,x);
      if(!err){
        UI.ovgmDTab=d.done?'farm':'board';UI.ovgmDRound=null;UI.ovgmDHistory=null;
        if(d.done||UI.ovgmDFilter==='watch'&&!d.watch?.[c]?.some(x=>!d.picks.some(p=>p.x===x)))UI.ovgmDFilter='all';
      }
      ovgmChange(err,d.done?'신인 지명을 마쳤습니다.':'다음 지명 차례입니다.');
    });
  },
  ovgmPriority(v){
    const [lg,c,y,x]=ovgmParseKey(v);
    ovgmChange(ovgmRookiePriority(lg,c,+y,+x),'우선 등록 지시를 반영했습니다.');
  },
  ovgmEnroll(v){
    const [lg,c,y,x]=ovgmParseKey(v),q=ovgmOwn(lg,c)&&ovgmRookieQuote(lg,c,+y,+x);
    if(!q||q.why)return toast(q?.why||'선수단 정원과 지명 결과를 확인해 주세요.',{error:true});
    ovgmConfirm(q.player.n+' 신인 계약',[
      ovlNm(q.lg,c)+' · '+q.player.pos,'3년 계약 · 연봉 '+ovgmDollars(q.amount)
    ],'선수단에 등록하고 연봉 예산에 반영합니다.','계약 확정',
      ()=>ovgmChange(ovgmRookieSign(lg,c,+y,+x),'신인 계약을 마쳤습니다.'));
  }
});
