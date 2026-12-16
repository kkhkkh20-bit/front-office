/* Extra adapters for the floating editor. These functions also resolve links on the
   real overseas and school screens, not just items from the editor's own search. */
function edrInline(ref){
  if(!ref||edrLockWhy())return '';
  return `<button type="button" class="btn small eq-inline" data-a="edrEnt" data-v="${esc(ref)}">✎ 편집</button>`;
}
function edrWorldHere(){
  if(UI.person?.startsWith?.('ovp:'))return edrWorld.playerRef(UI.person.slice(4));
  if(UI.tab==='club'&&UI.clubInspect==null&&UI.clubExt){
    const [kind,id,c]=UI.clubExt.split(':');
    if(kind==='ovs')return edrWorld.clubRef(id,+c)||null;
    if(kind==='sch'&&edrWorld.isSchool(id))return 'hs:'+id;
  }
  if(UI.tab==='league'&&UI.lseg==='am'||!fmOn()&&UI.tab==='staff'&&UI.it?.scoutpg==='am'&&curSub('staff')==='scouts'){
    if(UI.amP!=null)return edrWorld.amateurRef(UI.amP);
    if(UI.amSch&&edrWorld.isSchool(UI.amSch))return 'hs:'+UI.amSch;
    if(G.hsDir&&UI.it?.amhub==='dir')return 'hs:'+G.hsDir.n;
  }
  if(G.hsDir&&G.unemp&&UI.tab==='home')return 'hs:'+G.hsDir.n;
  // An overseas GM's home screen is that club's desk.
  const job=typeof ovgmJob==='function'&&ovgmJob();
  if(job&&UI.tab==='home')return edrWorld.clubRef(job.lg,job.c)||null;
  return null;
}
function edrWorldLink(a,v){
  if(a==='ovlPlayer'||a==='ovlWp')return edrWorld.playerRef(v);
  if(a==='ovlPerson'&&v?.startsWith('abr:'))return edrWorld.playerRef(v.slice(4));
  if(a==='ovlClub'||a==='ovlTeam'){
    const [lg,c]=String(v).split(':');
    return edrWorld.clubRef(lg,+c)||null;
  }
  if(a==='amP')return edrWorld.amateurRef(v);
  if(a==='amSch'&&edrWorld.isSchool(v))return 'hs:'+v;
  return null;
}
function flWorldOpen(ref){
  const d=edrWorld.view(ref);
  if(!d){ toast('대상의 소속이나 등록 상태가 바뀌었습니다. 다시 검색해 주세요.'); return false; }
  if(UI.edrFl?.ref===ref){ A.edrMenuClose(); return true; }
  if(!edrMayLeave())return false;
  if(UI.edrPP)ppClose();
  A.edrMenuClose(); UI.edrFl={k:'world',ref}; flDraw();
  flQ('.pp-tabs button')?.focus({preventScroll:true});
  return true;
}
function flWorldHtml(F){
  const d=edrWorld.view(F.ref), last=edrStack()[0];
  if(!d)return '<div class="edr-ppw edr-fw"><div class="edr-pp"><p>대상이 이동했습니다.</p><button class="btn" data-a="edrFind">다시 찾기</button><button class="btn" data-a="flClose">닫기</button></div></div>';
  F.stamp=d.stamp;
  const field=f=>{
    const range=f.min==null?'':f.min+'~'+f.max;
    const attrs=f.min==null?'maxlength="24"':`inputmode="${f.step===1&&f.min>=0?'numeric':'decimal'}" placeholder="${range}"`;
    const help=range?`<small>${range}</small>`:'';
    const money=['acct','bud'].includes(f.k)?`<span class="eq-amount" aria-live="polite">${flMan(f.v)}</span>`:'';
    return `<label>${esc(f.l)}<input data-edr="${f.k}" data-o="${esc(f.v)}" value="${esc(f.v)}" ${attrs} autocomplete="off">${money||help}</label>`;
  };
  const school=d.group==='hs'?`<div class="eq-funds">
    <button class="btn" data-a="flSchoolFunds" data-v="10">+1,000만</button>
    <button class="btn" data-a="flSchoolFunds" data-v="100">+1억</button>
    ${d.fields.some(f=>f.k==='dis')?'<button class="btn" data-a="flSchoolFunds" data-v="dis">학부모 불만 해소</button>':''}</div>`:'';
  const stats=d.fields.filter(f=>f.k.startsWith('r.'));
  const section=(title,list)=>list.length?`<h3 class="eq-title">${title}</h3><div class="edr-grid2">${list.map(field).join('')}</div>`:'';
  const main=d.fields.filter(f=>!stats.includes(f)&&!['salary','years'].includes(f.k));
  const ct=d.fields.filter(f=>['salary','years'].includes(f.k));
  return `<div class="edr-ppw edr-fw"><div class="edr-pp edr-flw eq-world" role="dialog" aria-label="${esc(d.name)} 편집" aria-modal="false" data-stop="1">
    <header class="pp-h" data-drag="1"><div><div class="eyebrow">에디터 · ${d.label}</div><h2 class="sec">${esc(d.name)}</h2><span class="pp-g">${esc(d.meta)}</span></div><button class="x" data-a="flClose" aria-label="닫기">×</button></header>
    <nav class="subtabs pp-tabs" aria-label="편집 대상"><button data-a="edrFind">대상 찾기</button><button class="on" aria-current="page" disabled>${d.label}</button>
      ${d.group?'<button data-a="efRoster">선수단 보기</button>':d.parent?`<button data-a="edrEnt" data-v="${esc(d.parent)}">${d.parent.startsWith('hs:')?'학교':'소속 구단'}</button>`:''}</nav>
    <div class="pp-body edr-fl-body"><div class="edr-bar pp-g">${esc(d.hint)}</div>${school}
      ${section(d.group==='ov'?'구단 전력':d.group==='hs'?'야구부 운영':'기본 정보',main)}
      ${section('실제 능력',stats)}${section('계약',ct)}</div>
    ${F.msg?`<div class="pp-msg${F.bad?' bad':''}" role="status">${esc(F.msg)}</div>`:''}
    <footer class="pp-f"><button class="btn" data-a="flUndo"${last?'':' disabled'}>${last?'되돌리기: '+esc(last.label):'되돌리기'}</button><span class="pp-sp"></span>
      <button class="btn" data-a="flReview" hidden>변경 보기</button><button class="btn" data-a="flClose">닫기</button><button class="btn primary" data-a="flApply">적용</button></footer>
  </div></div>`;
}
A.flSchoolFunds=v=>{
  if(edrLockWhy()||!edrAcked()||!UI.edrFl?.ref?.startsWith('hs:')||flQ('.fl-review'))return;
  const el=v==='dis'?flQ('[data-edr="dis"]'):flQ(':is([data-edr="bud"],[data-edr="acct"])');
  if(!el||!['dis','10','100'].includes(v))return;
  const n=v==='dis'?0:flMoneyValue(el)+Number(v);
  if(!Number.isFinite(n)||Math.abs(n)>EDR_CASH_MAX){ flSay({err:'야구부 잔액을 확인해 주세요.'}); return; }
  el.value=String(Number(n.toFixed(6))); el.dispatchEvent(new Event('input',{bubbles:true}));
};
function flWorldApply(F){
  const patch=Object.fromEntries(flFormChanges().map(el=>[el.dataset.edr,['acct','bud'].includes(el.dataset.edr)?flMoneyValue(el):el.value]));
  if(!flQ('.fl-review')&&(patch.hitters!=null||patch.pitchers!=null)){ flInputReview(); return; }
  if(flQ('.fl-review'))A.flReview();
  const result=edrWorld.apply(F.ref,patch,F.stamp);
  flSay(result,result.err?'':result.n+'개 항목을 적용했습니다.');
}
