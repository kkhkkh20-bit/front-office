/* Presentation preferences are device-local. Switching a ceremony must not acknowledge it. */
const awardStyles=Object.create(null);
function awardClassic(k){
  if(awardStyles[k]==null){
    try{awardStyles[k]=localStorage.getItem('fo_award_'+k)==='classic';}catch(e){awardStyles[k]=false;}
  }
  return awardStyles[k];
}
function awardSwitcher(k){
  const old=awardClassic(k);
  return `<button type="button" class="btn small award-switch" data-a="awardStyle" data-v="${k}">${old?'새 보기':'이전 보기'}</button>`;
}
A.awardStyle=function(k){
  if(!['gg','ggList','asg','champ'].includes(k))return;
  const old=awardStyles[k]=!awardClassic(k);
  try{localStorage.setItem('fo_award_'+k,old?'classic':'new');}catch(e){}
  if(k==='champ'){
    if(UI.cm)champMomentDraw();
    else{document.getElementById('champScene')?.remove();champSceneShow(true);}
  }else render();
};
/* The subtle warning track, foul lines and bases are drawn below the live HTML, so a
   long name can grow its own row without moving a button on top of another player. */
function awardDiamond(){
  return `<svg class="award-markings" viewBox="0 0 600 460" preserveAspectRatio="none" aria-hidden="true">
    <path d="M300 414 10 126Q300 -108 590 126Z" fill="#fff" opacity=".045"/>
    <path d="M-20 137Q300 -136 620 137M-20 124Q300 -149 620 124" fill="none" stroke="currentColor" opacity=".23"/>
    <path d="M300 414 124 239Q300 61 476 239Z M300 389 180 270 300 151 420 270Z" fill-rule="evenodd" fill="currentColor" fill-opacity=".11" stroke="currentColor" stroke-opacity=".23"/>
    <path d="M0 116 300 414 600 116M300 389 180 270 300 151 420 270Z" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".54"/>
    <circle cx="300" cy="270" r="21" fill="currentColor" opacity=".17"/>
    <path d="M300 142l9 9-9 9-9-9zm-120 119 9 9-9 9-9-9zm240 0 9 9-9 9-9-9zm-127 121h14v9l-7 5-7-5z" fill="currentColor" opacity=".95"/>
  </svg>`;
}
function awardSpot(k,c,y,gg,votes,relief=false){
  const label=relief?asgSlotName(c.slot):gg?ggPosName(k.startsWith('OF')?'OF':k):ASG_SPOT[k][2];
  if(!c)return `<div class="award-vacant" data-slot="${k}"><i>${label}</i><span>공석</span></div>`;
  const active=gg?!!awP(c.id):asgHas(c.id);
  const team=c.t!=null&&G.teams[c.t], club=team?tshort(c.t,y):'무소속';
  const tag=active?'button':'div', own=!G.unemp&&c.t===G.user;
  const extra=votes&&c.v!=null?c.v+'표':'';
  return `<${tag} class="award-player${own?' own':''}${gg||relief?'':' asf-p'}" data-slot="${k}"${active?` type="button" data-a="player" data-v="${c.id}"`:''} title="${label} ${esc(c.name)} · ${esc(club)}${extra?' · '+extra:''}">
    <span class="award-portrait">${cerFace(c)}${team?`<span class="award-logo">${badge(c.t,20)}</span>`:''}</span>
    <span class="award-caption"><b>${esc(c.name)}</b><span><i>${label}</i><em>${esc(club)}</em>${extra?`<span class="award-count">${extra}</span>`:''}</span></span>
  </${tag}>`;
}
function awardPitch({kind,side,y,slots,stage,votes,pen=[],total}){
  const gg=kind==='gg', title=gg?'골든글러브 수상자':asgSideName(side,y)+' 올스타 선발 라인업';
  const names=gg?['OF0','OF1','OF2']:['LF','CF','RF'];
  const roster=[...names,'SS','2B','3B','P','1B','DH','C'];
  const label=gg?'골든글러브':side==='드림'?'드림':'나눔';
  const meta=gg?awardSwitcher('gg'):`<span>베스트12 · ${total}명 선정</span>`;
  const bullpen=pen.length?`<div class="asf-pen award-pen"><strong>불펜</strong>${pen.map(c=>awardSpot(c.slot,c,y,false,false,true)).join('')}</div>`:'';
  return `<section class="award-pitch ${gg?'ggf':'card asf-card'}" data-side="${label}"${stage?` style="--ggf-bg:url(${stage})"`:''}>
    <header><div>${y?`<span class="award-year">${y}</span>`:''}<h2>${esc(title)}</h2></div>${meta}</header>
    <div class="award-diamond">${awardDiamond()}
      ${roster.map(k=>awardSpot(k,slots[k],y,gg,votes)).join('')}
      <span class="award-emblem" aria-hidden="true">${gg?ggTrophyImg(96):'<svg viewBox="0 0 100 100" fill="none"><path d="M50 6 62 35 94 38 69 59 77 91 50 73 23 91 31 59 6 38 38 35Z" stroke="currentColor" stroke-width="3"/><path d="M50 23 57 42 77 43 62 55 67 75 50 64 33 75 38 55 23 43 43 42Z" fill="currentColor"/></svg>'}</span>
    </div>${bullpen}</section>`;
}

/* Reuse the existing championship photos and series totals, never look up a future result. */
function champPoster(c,top,m){
  const banner=SCENE_OK===true?champPic('banner',c.y):'';
  const office=[m&&!m.interim?esc(m.name)+' 감독':'',meName()?esc(meName())+' 단장':''].filter(Boolean).join(' · ');
  const side=t=>`<span>${badge(t,36)}<b>${esc(tshort(t,c.y))}</b></span>`;
  const people=top.map(({p,w})=>`<li>${avImg(p,true)}<b>${esc(p.name)}</b><span>WAR ${w.toFixed(1)}</span></li>`).join('');
  return `<div class="victory" role="dialog" aria-modal="true" aria-label="${c.y} 한국시리즈 우승">
    <div class="victory-sky">
      ${banner?`<span class="victory-photo" aria-hidden="true" style="background-image:url('${banner}')"></span>`:''}
      <div class="victory-top"><span>${c.y} 한국시리즈</span>${awardSwitcher('champ')}</div>
      <div class="victory-title">${trophyImg(112)}<div><h1>${esc(tname(G.user))}</h1><strong>한국시리즈 우승</strong></div></div>
      ${office?`<p>${office}</p>`:''}
    </div>
    <div class="victory-score">${side(G.user)}<div><span>시리즈 전적</span><strong aria-label="${c.w}승 ${c.l}패">${c.w} <i>–</i> ${c.l}</strong></div>${side(c.op)}</div>
    ${people?`<div class="victory-stars"><h2>우승의 주역 <span>정규시즌 WAR 상위 ${top.length}명</span></h2><ul>${people}</ul></div>`:''}
    <footer><button type="button" class="btn primary" data-a="champSceneClose">${banner?'우승 순간 보기':'기념 장면 닫기'}</button></footer>
  </div>`;
}
function champGallery(M,g,h,cap,last){
  const marks=CM_STEP.map((s,i)=>`<button type="button" class="btn" data-a="champMomPick" data-v="${i}"${M.i===i?' aria-current="step"':''}>${i===0&&champWo(M.y)?CM_WO[1]:s[1]}</button>`).join('');
  return `<div class="victory-gallery">
    <header><b>${M.y} 한국시리즈 우승 · ${esc(tname(G.user))}</b>${awardSwitcher('champ')}</header>
    <img src="${champPic(g,M.y)}" width="1600" height="900" alt="${esc(h)}" decoding="async">
    <nav aria-label="우승 순간">${marks}</nav>
    <div class="victory-caption"><strong>${esc(h)}</strong><p>${esc(cap)}</p></div>
    <footer><span>${M.i+1} / ${CM_STEP.length}</span><button type="button" class="btn" data-a="champMomClose">닫기</button>
      <button type="button" class="btn primary" data-a="champMomNext">${last?'마치기':'다음'}</button></footer>
  </div>`;
}
