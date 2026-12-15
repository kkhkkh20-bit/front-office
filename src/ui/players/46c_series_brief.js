/* The inbox keeps the advance snapshot. The meeting always rechecks
   the next game and roster, including rotation and handedness changes. */
function gpSeriesPill(s){
  const tabs=[['series','상대 전력·선발'],['opinions','감독·코치 의견']];
  return `<div class="gpx-tabs seg" role="group" aria-label="시리즈 회의">${tabs.map(([v,l])=>gpToolButton('view',v,l,v===s.panel?'on':'',false,`aria-pressed="${v===s.panel}"`)).join('')}</div>`;
}
function gpStarterPicked(D,r){
  return r&&D.situ.find(q=>!q.off&&gpSitEqual(q,r));
}
function gpSeriesDirty(s){
  return ['situ','lnR','lnL'].some(k=>!gpSame(k,s.D,s.next));
}
function gpSeriesOrderRow(s,q){
  if(!s||!q.hand)return '';
  const a=s.orders[q.hand];
  if(!a)return '';
  const same=gpSame('ln'+q.hand,s.next,{['ln'+q.hand]:a.line});
  const disabled=gpSame('ln'+q.hand,s.D,{['ln'+q.hand]:a.line});
  const label=disabled?'현재안':same?'타순 되돌리기':'추천 타순 반영';
  return `<div class="gpx-order">
    <div><b>${esc(a.title)}</b><span>${esc(a.note)}</span></div>
    ${gpToolButton('order',q.hand,label,'small'+(same?' on':''),disabled,`aria-pressed="${same}"`)}
  </div>`;
}
function gpSeriesPanel(series,s=null,m=null){
  const cards=series.starts.map((q,i)=>{
    const chosen=s&&gpStarterPicked(s.next,q.rule);
    const locked=!!chosen&&chosen.via!=='series';
    const fields=[q.mix?'주무기 '+q.mix:'',q.line,q.vs].filter(Boolean);
    const actions=s&&q.hand?`<div class="gpx-actions">
      ${gpToolButton('line',q.hand,(gpSeriesDirty(s)?'담고 ':'')+gpHandText(q.hand)+' 타순 보기','small')}
      ${q.rule?gpToolButton('starter',i,locked?'기존 지시 적용 중':(chosen?'✓ ':'＋ ')+GP_TAC.st[0]+' '+GP_SIT_ACT.st[q.rule.a],chosen?'on':'',locked,`aria-pressed="${!!chosen}"`):''}
      </div>`:'';
    const picked=q.rule&&s?`<span class="gpx-when">${esc(gpSitLabel(q.rule))}</span>`:'';
    return `<article class="gpx-starter">
      <b>${esc(gpSeriesStarterTitle(q,i))}</b>
      ${q.change?`<strong class="warn">선발 변경 · ${esc(q.change)}</strong>`:''}
      ${fields.map(t=>`<span>${esc(t)}</span>`).join('')}
      <p>${esc(q.read)}</p>${gpSeriesOrderRow(s,q)}${picked}${actions}
    </article>`;
  }).join('');
  const team=series.team.map(([name,value])=>`<div><b>${esc(name)}</b><span>${esc(value)}</span></div>`).join('');
  const current=m&&gpSeriesContains(m.gpBrief)&&!spoilG();
  const enter=current?`<button type="button" class="btn" data-a="gpMatchup" data-v="${esc(m.id)}">남은 일정과 선발별 지시 열기</button>`:'';
  const label=series.single?'이번 경기 예상 선발':s&&gpSeriesLive()?.ids.length?'남은 경기 예상 선발':'예상 선발';
  const warn=!series.single&&series.round&&series.round!=='tie'?'시리즈가 끝나면 남은 경기는 열리지 않습니다. ':'';
  return `<div class="gpx-report">
    <h3>${esc(tshort(series.op))} 전력 분석</h3>
    <div class="gpx-team">${team}</div>
    <div class="gps-cap"><h3>${label}</h3>${enter}</div>
    <span class="gps-note">${warn}${s?'현재 로테이션 기준입니다. 상대 선발이 바뀌면 그 투수에게 내린 지시는 건너뜁니다.':'회의 당시 로테이션과 휴식을 반영한 예상입니다. 등판 당일 바뀔 수 있습니다.'}</span>
    ${cards}
  </div>`;
}
function gpSeriesView(s){
  const disabled=!gpSeriesDirty(s);
  return gpSeriesPill(s)+gpSeriesPanel(s.series,s)+gpToolError(s)+gpToolFoot(
    gpToolButton('view','opinions','코치 의견 보기')+gpToolButton('apply','','초안에 담기','primary',disabled),
    '타순은 좌·우투별로 공유합니다. 여기서 고른 도루 지시는 이번 시리즈의 지정 선발에게만 적용합니다.');
}
function gpSeriesAction(s,a,v){
  if(a==='view'){
    s.panel=v;
    return 'top';
  }
  if(a==='order'){
    const row=s.orders[v], k='ln'+v;
    if(!row)return;
    const same=gpSame(k,s.next,{[k]:row.line});
    s.next=same?{...s.next,[k]:s.D[k]}:gpPrepPatch(s.next,[row]);
    return;
  }
  if(a==='line'){
    if(gpSeriesDirty(s))gpTakeDraft(s.D,s.next);
    else listSheetClose();
    UI.gpH=v==='L'?'L':'R';
    A.gpPanel('line');
    return false;
  }
  if(a==='starter'){
    const rule=s.series.starts[+v]?.rule;
    if(!rule)return;
    const picked=gpStarterPicked(s.next,rule);
    if(picked&&picked.via!=='series')return;
    const rest=s.next.situ.filter(q=>!(q.via==='series'&&q.op===rule.op&&q.vs===rule.vs));
    if(!picked&&rest.filter(q=>q.k==='st').length>=GP_SIT_MAX){
      s.err='도루 지시가 가득 찼습니다. 팀 작전에서 한 자리를 비워 주세요.';return;
    }
    s.next={...s.next,situ:gpSitFix(picked?rest:[rule,...rest])};
  }
}
/* The stored review contains a per-game snapshot even after the box
   scores expire. A replay or box link can resolve only a member of the
   selected mail's series. Live games stay hidden as a unit. */
function gpSeriesMail(id){
  const [key,gid]=String(id).split('~'), m=mailById(key);
  if(gid==null)return m;
  if(!m?.gpBrief||G.unemp||m.ctx?.tid!==G.user||spoilG()||ibSpoiled(m))return null;
  const item=gpMailGames(m).find(q=>q.gid===Number(gid));
  return item?{...m,id,sgid:item.gid,gpBrief:item.detail,part:true}:null;
}
function gpMailGames(m){
  if(!m?.gpBrief||G.unemp||m.ctx?.tid!==G.user||ibSpoiled(m)||spoilG())return [];
  const report=m.gpBrief;
  if(report.type==='post')return report.series?.games||[];
  const x=gpSeriesLive();
  if(!gpSeriesContains(report)||!x||x.mode!=='series')return [];
  return x.ids.map(id=>G.games.find(g=>g.gid===id)).filter(g=>g?.gpReview).map(g=>gpSeriesGame(g,x));
}
function gpMailForGame(gid){
  const own=m=>m.gpBrief&&m.ctx?.tid===G.user&&!ibSpoiled(m);
  const single=G.mail.find(m=>own(m)&&m.gpBrief.type==='post'&&!m.gpBrief.series&&m.sgid===gid);
  if(single)return single.id;
  const set=G.mail.find(m=>own(m)&&gpMailGames(m).some(g=>g.gid===gid));
  return set?set.id+'~'+gid:'';
}
function gpSeriesDetails(m){
  const games=gpMailGames(m);
  if(!games.length)return '';
  const parts=games.map((q,i)=>{
    const id=m.id+'~'+q.gid, part={...m,id,sgid:q.gid,gpBrief:q.detail,part:true};
    const box=G.games.some(g=>g.gid===q.gid)?`<button type="button" class="btn small" data-a="gpReviewBox" data-v="${esc(id)}">박스스코어</button>`:'<span class="muted">박스스코어 보관 종료</span>';
    return `<details data-k="gp-series:${esc(id)}"${UI.gpPart===id?' open':''}>
      <summary><b>${i+1}차전 · ${esc(q.title)}</b><span>${esc(q.starter)}</span>${q.change?`<strong class="warn">${esc(q.change)}</strong>`:''}</summary>
      <div>${box}${gpBriefHTML(q.detail,part)}</div></details>`;
  }).join('');
  const title=m.gpBrief.type==='post'?'경기별 작전과 상대 선발':'진행 중인 시리즈 복기';
  return `<section class="gpx-games"><h3>${title} · ${games.length}경기</h3>${parts}</section>`;
}
function gpDeliveryControls(){
  const mode=gpMailMode(), set=gpSeriesLive();
  const text=(set?.mode&&set.mode!=='playoff'&&set.mode!==mode?'다음 시리즈부터 바뀝니다. ':'')+'가을야구는 우리 팀 경기마다 준비와 복기를 받습니다.';
  return `<div class="gpx-delivery"><span>정규시즌 전술 소식</span><div class="seg" role="group" aria-label="전술 소식 받기">
      ${[['series','시리즈별'],['game','매 경기']].map(([v,l])=>`<button type="button" data-a="gpDelivery" data-v="${v}" class="${mode===v?'on':''}" aria-pressed="${mode===v}">${l}</button>`).join('')}
    </div><small>${text}</small></div>`;
}
A.gpDelivery=v=>{
  if(!['series','game'].includes(v)||G.unemp||spoilG()||UI.advRun||v===gpMailMode())return;
  G.gpMailMode=v;save();render();
  toast('정규시즌'+(gpSeriesLive()?.mode==='playoff'?'에는 ':gpSeriesLive()?' 다음 시리즈부터 ':'에 ')+(v==='game'?'매 경기':'시리즈별로')+' 전술 소식을 받습니다.');
};

/* Only attach our own, already public game reports to the shared playoff
   card. Neither the hidden score nor an opponent from a future round can
   be inferred from the presence or text of these links. */
function gpFallLinks(game,round){
  if(game.hidden||G.unemp||!gpFallRound({round})||![game.h,game.a].includes(G.user)||spoilG())return '';
  const op=game.h===G.user?game.a:game.h, no=game.i+1, last=game.p?no:no-1;
  const own=G.mail.filter(m=>{
    const q=m.gpBrief;
    if(m.ctx?.tid!==G.user||q?.op!==op||q.d>game.d||ibSpoiled(m))return false;
    /* Older saves have ordinary game mail. Reuse the existing message
       only for this public fixture, without modifying historical data. */
    return q.playoff?q.playoff.round===round&&q.playoff.year===G.year:!q.series&&q.d>G.cal.end;
  });
  const next=!game.p&&own.find(({gpBrief:q})=>q.type==='pre'&&q.d===game.d&&gpSeriesContains(q));
  const prev=last>0&&own.find(({gpBrief:q,sgid})=>q.type==='post'&&(q.playoff?q.playoff.no===last:
    G.games.some(g=>g.gid===sgid&&g.day===q.d&&g.kind===`${ROUNDK[round]} ${last}차전`)));
  const link=(m,n,l)=>m?`<button class="btn small" type="button" data-a="gpBriefInbox" data-v="${esc(m.id)}">${n}차전 ${l}</button>`:'';
  return next||prev?`<div class="gpx-fall-links">${link(next,no,'준비')}${link(prev,last,'복기')}</div>`:'';
}
function gpFallHeader(report){
  const p=report.playoff;
  if(!p)return '';
  return `<section class="gpx-fall-head"><b>${esc(p.label)} · ${esc(p.standing)}</b><strong>${esc(p.focus)}</strong>
    ${p.starter?`<span>상대 선발 · ${esc(p.starter)}</span>`:''}</section>`;
}
function gpFallTotals(report,m,extra){
  const x=report.roundup;
  if(!x)return '';
  const links=extra?x.earlier.map((q,i)=>{
    const id=`gp-post-${G.user}-${q.gid}`, prior=mailById(id);
    const label=`${(x.firstNo||1)+i}차전 · ${q.title}`;
    if(!prior?.gpBrief?.playoff||prior.ctx?.tid!==G.user||ibSpoiled(prior))return `<div>${esc(label)} · ${esc(q.starter)}</div>`;
    return `<button class="btn small" data-a="gpBriefInbox" data-v="${esc(id)}">${esc(label)} 복기</button>`;
  }).join(''):'';
  return `<details class="gpx-fall-total" data-k="gp-round:${esc(m?.id||'')}">
    <summary>시리즈 총평 · ${esc(x.keyStats[0][1])}</summary>
    <p>${esc(x.head)}</p><dl>${x.rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    ${links?`<div class="gpx-fall-prior">${links}</div>`:''}</details>`;
}
