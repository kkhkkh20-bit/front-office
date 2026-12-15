/* Shared links for the market, news and gallery. An inquiry never edits the
   active package or spends a negotiation. The same draft remains available. */
function galDeskBack(n){
  if(G.unemp||n.ref==null||!n.clubs.includes(G.user))return '';
  const tr=UI.trade;
  const table=tr&&n.clubs.includes(tr.tid)&&(tr.get?.includes(n.ref)||tr.give?.includes(n.ref));
  if(table||UI.tri?.legs?.some(l=>l.pid===n.ref))return '<button type="button" class="tc-i" data-a="go" data-v="trade:table">협상안으로</button>';
  if(UI.findT===n.ref)return '<button type="button" class="tc-i" data-a="go" data-v="trade:find">선수 찾기로</button>';
  return '';
}
function galDeskNewsNav(n,open){
  const links=n.related||[], first=links[0], show=open?links:first?[first]:[];
  const list=show.map(x=>`<button type="button" class="tc-i" data-a="galArticle" data-v="${esc(x.articleId)}">${dsh(x.d)} ${esc(x.label)} ›</button>`).join('');
  const talk=G.unemp?'':`<button type="button" class="tc-i" data-a="galHub" data-v="${esc(n.postId)}">갤러리 논쟁</button>`;
  return talk+list+galDeskBack(n);
}
function galDeskRelated(p){
  const articles=(p.related||[]).slice().reverse().map(x=>
    `<button type="button" class="btn ui-multi" data-a="galHub" data-v="${esc(x.id)}" title="${esc(x.title)}">${dsh(x.d)} ${esc(x.label)} ›</button>`).join('');
  return `<nav class="gal-related" aria-label="관련 기사와 논쟁">
    <button type="button" class="btn ui-multi" data-a="galArticle" data-v="${esc(p.articleId)}">${esc(GAL_DESK_STAGES[p.desk])} 기사와 댓글 ›</button>${articles}${galDeskBack(p)}</nav>`;
}
function galDeskOpenArticle(id){
  const list=fanLeagueFeed({c:'desk'}), i=list.findIndex(n=>n.id===id);
  if(i<0){toast('이제 기사 목록에 남아 있지 않습니다.');return;}
  UI.wk='desk';(UI.pg||={}).kbndesk=Math.floor(i/15);(UI.nco||={})[id]=true;
  A.go('league:wire');
  const b=[...document.querySelectorAll('main .kbn-l [data-a="nco"]')].find(x=>x.dataset.v===id);
  if(b){
    b.focus({preventScroll:true}); b.closest('.kbn-it').scrollIntoView({block:'start'});
  }
}
function galDeskInquiryBox(tid,ids){
  if(tid==null||!ids?.length||G.unemp||G.day>=fanBefore())return '';
  const players=ids.filter(id=>galDeskCanAsk(tid,id));
  if(!players.length)return '';
  const rows=players.map(id=>{
    const q=galDeskLive(G.user,tid,id), player=esc(G.players[id].name);
    if(!q)return `<button type="button" class="btn ui-multi" data-a="galInquire" data-v="${tid}:${id}">${player} 영입 문의</button>`;
    const stories=galDeskFeed(fanBefore()).filter(({article})=>article.links.includes(q.id));
    const pick=[...new Set([stories[0],stories.find(x=>x.article.desk==='voice'),stories.at(-1)])].filter(Boolean);
    return `<div class="gal-approach-live"><b>${esc(stories[0]?.article.t||player)}</b>
      <div class="gal-related">${pick.reverse().map(({article:n})=>`<button type="button" class="btn ui-multi" data-a="galArticle" data-v="${esc(n.id)}">${esc(GAL_DESK_STAGES[n.desk])} ›</button>`).join('')}</div></div>`;
  }).join('');
  const note=players.some(id=>!galDeskLive(G.user,tid,id))?'<span>먼저 문의하면 뉴스에 관심설과 선수 인터뷰가 나옵니다. 협상 횟수는 그대로입니다.</span>':'';
  return `<div class="gal-approach" aria-live="polite">${rows}${note}</div>`;
}
A.galInquire=function(v){
  const [tid,pid]=String(v).split(':').map(Number);
  const table=UI.trade?.tid===tid&&UI.trade.get?.includes(pid);
  if((!table&&UI.findT!==pid&&!UI.tri?.legs?.some(l=>l.to===G.user&&l.pid===pid))||G.day>=fanBefore())return;
  if(!galDeskAsk(tid,pid)){ toast('지금은 이 선수의 영입을 문의할 수 없습니다.'); return; }
  save();render();
  const el=[...document.querySelectorAll('main .gal-approach [data-a="galArticle"]')].find(b=>b.dataset.v.endsWith(':'+pid+':ask'));
  if(el){el.focus({preventScroll:true});el.closest('.gal-approach-live').scrollIntoView({block:'nearest'});}
};

/* The scorecard only knows public verdicts. Keep a writer's blind tip,
   clarification and correction together without counting three predictions. */
function galTipSummary(z){
  return [`적중 ${z.hit}`,`빗나감 ${z.miss}`,z.unproven?`미확인 ${z.unproven}`:'',z.wait?`검증 전 ${z.wait}`:''].filter(Boolean).join(' · ');
}
function galTipByline(p){
  if(!p.tip)return '';
  const L=galTipTable(fanBefore()), tip=p.tip;
  const people=[tip.by,tip.rival].map(i=>L.find(x=>x.i===i)).filter(Boolean);
  const first=tip.first?`<span class="gal-new">${tip.old!=null?'새 얼굴 · '+esc(galTipName(tip.old))+'의 두 번 연속 오보 뒤 등장':'첫 제보'}</span>`:'';
  const rows=people.map((z,i)=>`<button type="button" class="tc-i" data-a="galWriter" data-v="${z.i}">${i?tip.rivalFirst?'첫 반박':'반박':'원글'} · ${esc(z.nick)} 글 모아 보기 ›</button>`);
  const prior=tip.past&&galDeskFeed(fanBefore()).find(e=>e.thread.tip?.n===tip.past&&['hit','debunk','hold'].includes(e.thread.desk))?.thread;
  const link=prior?`<button type="button" class="tc-i" data-a="galHub" data-v="${esc(prior.id)}">이전에 쓴 썰 검증 ›</button>`:'';
  const guess=galReaderTalk.get(G)?.get('duel:tip:'+tip.n+':blind')?.[0]?.guess;
  const revealed=guess&&!p.blind&&galTips(fanBefore()).find(q=>q.n===tip.n);
  const answer=revealed?`<div class="gal-my-guess"><b>${guess===revealed.nm?'초성 정답':'아쉬운 초성 풀이'}</b> · 내 예상 ${esc(guess)} · 글쓴이가 밝힌 선수 ${esc(revealed.nm)}</div>`:'';
  return `<div class="gal-tip-by">${answer}${first}${rows.join('')}${link}</div>`;
}
function galTipReputation(z){
  if(!z.streak.length)return '검증 대기';
  if(z.streak[0]!==z.streak[1])return '';
  return z.streak[0]==='miss'?'두 번 연속 오보 · 썰자이 논란':z.streak[0]==='hit'?'연속 적중':'연속 미확인';
}
function galTipScorecard(writer){
  const L=galTipTable(fanBefore());
  if(!L.length)return '';
  const rows=L.map(z=>`<button type="button" class="btn ui-multi" data-a="galWriter" data-v="${z.i}">
    <b>${esc(z.nick)}</b><span>${galTipSummary(z)}</span>${galTipReputation(z)?`<span class="gal-new">${galTipReputation(z)}</span>`:''}</button>`).join('');
  const selected=writer?`<button type="button" class="tc-i" data-a="galWriter" data-v="">${esc(writer.nick)} · ${galTipSummary(writer)} ✕</button>`:'';
  return `<div class="gal-sources">${selected}<details class="gal-write">
    <summary>썰쟁이 성적표 · ${L.length}명</summary>
    <div class="gal-reply"><span>최근 45일간 최대 18건입니다. 영입 검토, 직접 문의, 기한 내 이적 발표를 구분해 판정합니다. 닉네임을 고르면 원글과 검증 글이 함께 뜹니다.</span>
      <div class="gal-choices">${rows}</div></div></details></div>`;
}
A.galWriter=function(v,el){
  if(v!==''&&!galTipTable(fanBefore()).some(z=>z.i===+v))return;
  el?.closest('details')?.removeAttribute('open');
  UI.galB='lg';UI.galT='duel';UI.galH='썰쟁이';UI.galWriter=v===''?null:+v;
  UI.galP=0;UI.galO=null;UI.fbo=null;UI.fbf='all';
  render();galFocus('start');
};
