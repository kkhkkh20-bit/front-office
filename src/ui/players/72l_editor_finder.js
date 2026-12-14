/* Session-only editor launcher. Keep game writes in the existing editor transactions. */
const edrFinder=(()=>{
  const kinds={all:'전체',p:'선수',c:'구단',s:'스태프',recent:'최근'};
  const presets={fat:['피로 해소','0'],mor:['사기 최대','100'],injClear:['부상 회복','1']};
  let recent=[], pinned=false;
  const state=()=>UI.edrMenu?.finder;
  const allowed=()=>G&&!UI.title&&!G.unemp&&!edrLockWhy();
  const initials=s=>String(s).replace(/[가-힣]/g,ch=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0)-44032)/588)]);
  const clean=s=>String(s).normalize('NFC').replace(/\s/g,'').toLowerCase();
  const host=()=>document.getElementById('edr-menu');
  // The shell freezes its viewport while typing. Track only the open editor above a soft keyboard.
  function fit(){
    const v=window.visualViewport;
    if(!v)return;
    const focused=document.activeElement, keyboard=v.height<innerHeight*.8&&Math.abs(v.scale-1)<.01;
    for(const el of document.querySelectorAll('#edr-menu.ef-panel,.edr-fw>.edr-pp')){
      const h=keyboard?v.height:innerHeight;
      el.style.setProperty('--edr-view',Math.round(h/uiZ())+'px');
      el.style.setProperty('--edr-gap',Math.max(0,Math.round((innerHeight-h-(keyboard?v.offsetTop:0))/uiZ()))+'px');
      el.classList.toggle('edr-keyboard',keyboard&&edrFlPhone());
      if(keyboard&&el.contains(focused)&&focused.matches('input,select,textarea'))focused.scrollIntoView({block:'nearest'});
    }
  }
  if(typeof window!=='undefined'&&window.visualViewport){
    window.visualViewport.addEventListener('resize',fit);
    window.visualViewport.addEventListener('scroll',fit);
  }
  function sync(changed){
    if(changed){ recent=[]; pinned=false; }
    let b=document.getElementById('edr-pin');
    if(!pinned||!allowed()||!edrAcked()){ b?.remove(); return; }
    if(b)return;
    b=document.createElement('button');
    b.id='edr-pin'; b.className='btn primary'; b.dataset.a='edrFind';
    b.title='편집 대상 찾기 (Shift+F2) · 끌어서 이동'; b.textContent='✎ 편집';
    let drag=null, moved=false;
    b.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      const box=b.getBoundingClientRect();
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left,top:box.top};
      moved=false; b.setPointerCapture(e.pointerId);
    };
    b.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!moved&&Math.hypot(dx,dy)<6)return;
      moved=true;
      const z=uiZ(), x=clamp((drag.left+dx)/z,4,innerWidth/z-b.offsetWidth-4);
      const y=clamp((drag.top+dy)/z,4,innerHeight/z-b.offsetHeight-4);
      b.style.left='clamp(4px,'+100*x/innerWidth+'vw,calc(100vw / var(--z,1) - '+(b.offsetWidth+4)+'px))';
      b.style.top='clamp(4px,'+100*y/innerHeight+'dvh,calc(100dvh / var(--z,1) - '+(b.offsetHeight+4)+'px))';
      b.style.right=b.style.bottom='auto';
    };
    b.onlostpointercapture=()=>{ drag=null; };
    b.onclick=e=>{ if(moved&&e.detail){ e.stopPropagation(); e.preventDefault(); } moved=false; };
    document.body.appendChild(b);
  }
  function open(){
    if(!allowed())return;
    if(UI.menu){ UI.menu=false; renderSheet(); }
    UI.edrMenu={at:Date.now(),finder:{kind:'all',team:'',q:'',ret:document.activeElement}};
    edrMenuDraw();
  }
  function close(){
    const ret=state()?.ret;
    A.edrMenuClose();
    if(ret?.isConnected)ret.focus({preventScroll:true});
  }
  function index(){
    const rows=[], teams=new Map(G.teams.map(t=>[t.id,tfull(t)]));
    function add(ref,name,team,info,avatar,extra=''){
      const label=teams.get(team)||'소속 없음';
      rows.push({ref,name,team,info,avatar,key:clean([name,initials(name),label,info,extra].join(' '))});
    }
    for(const t of G.teams)add('c:'+t.id,teams.get(t.id),t.id,'선수단 · 재정 · 시설',null,tnick(t.id));
    for(const p of Object.values(G.players)){
      if(!p?.r||p.retired)continue;
      const label=teams.get(p.team)||(p.prospect?'드래프트 대상':'소속 없음');
      const info=[label,posLabel(p),p.age+'세','#'+p.id].join(' · ');
      add('p:'+p.id,p.name,p.team,info,p,[p.pos,p.role,p.isP?'투수':'타자'].join(' '));
    }
    for(const r of patchStaffRows()){
      const face={persona:r.kind,pid:r.p.id,name:r.p.name,age:r.p.age,team:r.club};
      add('s:'+r.club+':'+r.p.id,r.p.name,r.club,teams.get(r.club)+' · '+r.role,face,'스태프');
    }
    const current=edrLockEnt(), own='c:'+G.user;
    const rank=r=>r.ref===current?0:r.ref===own?1:r.team===G.user?2:3;
    return rows.sort((a,b)=>rank(a)-rank(b));
  }
  function resultButton(r){
    const avatar=r.avatar?avImg(r.avatar):badge(r.team,28);
    const tag=r.ref==='c:'+G.user?'우리 구단':kinds[r.ref[0]];
    return `<button type="button" class="edr-dd-i" data-a="efPick" data-v="${esc(r.ref)}">
      <span class="ef-portrait" aria-hidden="true">${avatar}</span>
      <span class="ef-person"><b>${esc(r.name)}</b><span>${esc(r.info)}</span></span>
      <span class="ef-tag">${tag}</span></button>`;
  }
  function results(F){
    const words=F.q.trim().toLowerCase().normalize('NFC').split(/\s+/);
    const list=F.kind==='recent'?recent.map(ref=>F.rows.find(r=>r.ref===ref)).filter(Boolean):F.rows;
    const hits=list.filter(r=>(F.team===''||String(r.team??'fa')===F.team)&&
      (F.kind==='all'||F.kind==='recent'||F.kind===r.ref[0])&&
      words.every(w=>/^#\d+$/.test(w)?r.ref==='p:'+w.slice(1):r.key.includes(w)));
    const query=clean(F.q);
    if(query){
      const exact=r=>clean(r.name)===query||r.ref==='p:'+query;
      hits.sort((a,b)=>Number(exact(b))-Number(exact(a)));
    }
    const page=24, start=F.page*page;
    const box=host().querySelector('.ef-list');
    box.innerHTML=hits.slice(start,start+page).map(resultButton).join('')||
      `<p>${F.kind==='recent'&&!recent.length?'검색에서 연 대상이 여기에 표시됩니다.':'조건에 맞는 대상이 없습니다.'}</p>
      <button type="button" class="btn" data-a="efReset">전체 목록 보기</button>`;
    box.scrollTop=0;
    host().querySelector('.ef-pages').innerHTML=`<span role="status">${hits.length?start+1:0}–${Math.min(start+page,hits.length)} / ${hits.length}</span>
      <button class="btn" data-a="efPage" data-v="-1" ${start?'':'disabled'}>이전</button><button class="btn" data-a="efPage" data-v="1" ${start+page<hits.length?'':'disabled'}>다음</button>`;
  }
  function draw(el,F){
    el.setAttribute('role','dialog'); el.setAttribute('aria-label','편집 대상 찾기');
    el.style.cssText='';
    F.rows??=index(); F.page??=0;
    el.innerHTML=`<header class="ui-bar"><strong>편집 대상 찾기</strong>
      <button class="btn" data-a="efTools" title="숨은 값 보기 · 일괄 편집 · 편집 기록">도구</button>
      <button class="btn" data-a="efPin" aria-pressed="${pinned}" title="다른 화면에서도 편집 버튼을 표시합니다. 끌어서 옮길 수 있습니다.">${pinned?'고정 해제':'버튼 고정'}</button>
      <button class="btn" data-a="efClose" aria-label="닫기">×</button></header>
      <div class="ef-query"><input type="search" aria-label="편집 대상 검색" placeholder="이름·초성·포지션·#ID" value="${esc(F.q)}">
      <select aria-label="소속 구단"><option value="">모든 구단</option>${G.teams.map(t=>`<option value="${t.id}">${t.id===G.user?'우리 · ':''}${esc(tfull(t))}</option>`).join('')}<option value="fa">소속 없음</option></select></div>
      <nav class="subtabs" aria-label="대상 유형">${Object.entries(kinds).map(([k,l])=>`<button data-a="efKind" data-v="${k}" class="${k===F.kind?'on':''}" aria-pressed="${k===F.kind}">${l}</button>`).join('')}</nav>
      <div class="ef-list"></div><footer class="ef-pages"></footer>`;
    const input=el.querySelector('input'), select=el.querySelector('select');
    select.value=F.team;
    input.oninput=select.onchange=()=>{ F.q=input.value; F.team=select.value; F.page=0; results(F); };
    input.onkeydown=e=>{
      if(e.isComposing)return;
      const first=el.querySelector('.ef-list button');
      if(e.key==='Enter'){ e.preventDefault(); first?.click(); }
      if(e.key==='ArrowDown'){ e.preventDefault(); first?.focus(); }
    };
    el.querySelector('.ef-list').onkeydown=e=>{
      if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
      const b=e.target.closest('button');
      if(!b)return;
      e.preventDefault(); e.stopPropagation();
      const next=e.key==='ArrowDown'?b.nextElementSibling:b.previousElementSibling||input;
      next?.focus();
    };
    results(F);
    const focus=edrFlPhone()?el.querySelector('[data-a="efClose"]'):input;
    focus.focus({preventScroll:true}); fit();
  }
  function preview(tid,k){
    const pend={};
    for(const p of playersOf(tid))if(!p.prospect)edtSet(pend,p.id,k,presets[k][1]);
    return pend;
  }
  function snapshot(pend){
    return JSON.stringify(edtDiff(pend).map(d=>[d.id,d.name,d.from,G.players[d.id].injOut]));
  }
  const selected=()=>[...document.querySelectorAll('#edr-fl [data-ef-id]:checked')].map(e=>Number(e.dataset.efId));
  function refreshCount(){
    const button=flQ('[data-a="efApply"]'), n=selected().length;
    button.textContent=n+'명 적용'; button.disabled=!n;
  }
  if(typeof document!=='undefined')document.addEventListener('change',e=>{
    if(e.target.matches?.('#edr-fl [data-ef-id]'))refreshCount();
  });
  function controls(F){
    const op=F.batch;
    if(!op)return `<div class="row ef-batch"><strong>선수단</strong>${Object.entries(presets).map(([k,[label]])=>`<button class="btn" data-a="efPreview" data-v="${k}">${label}</button>`).join('')}</div>`;
    const diff=edtDiff(op.pend);
    return `<div class="ef-batch"><strong>${esc(tnick(F.tid))} · ${presets[op.k][0]} · ${diff.length}명</strong>
      <p>적용하면 이 저장에 편집 표시가 남습니다.</p>
      ${diff.length?`<div class="row"><button class="btn" data-a="efAll" data-v="all">전체 선택</button><button class="btn" data-a="efAll" data-v="none">선택 해제</button></div>`:''}
      <div class="ef-diff">${diff.map(d=>`<label><input type="checkbox" checked data-ef-id="${d.id}"><span>${esc(d.name)} #${d.id}</span><b>${op.k==='injClear'?G.players[d.id].injOut+'일':esc(d.from)} → ${esc(d.to)}</b></label>`).join('')||'변경할 선수가 없습니다.'}</div>
      <div class="row"><button class="btn" data-a="efCancel">취소</button><button class="btn primary" data-a="efApply" ${diff.length?'':'disabled'}>${diff.length}명 적용</button></div></div>`;
  }
  Object.assign(A,{
    edrFind:open,efClose:close,
    efPin(){
      const button=host()?.querySelector('[data-a="efPin"]');
      if(!button||!state()||!allowed())return;
      pinned=!pinned; sync(false);
      button.textContent=pinned?'고정 해제':'버튼 고정';
      button.setAttribute('aria-pressed',String(pinned));
      if(pinned)toast('편집 버튼을 끌어 원하는 위치로 옮기세요.');
    },
    efReset(){ const F=state(); if(F){ Object.assign(F,{q:'',kind:'all',team:'',page:0}); edrMenuDraw(); } },
    efKind(k){ const F=state(); if(!F||!Object.hasOwn(kinds,k))return;
      F.kind=k; F.page=0;
      for(const b of host().querySelectorAll('nav button')){
        b.classList.toggle('on',b.dataset.v===k);
        b.setAttribute('aria-pressed',String(b.dataset.v===k));
      }
      results(F); },
    efPage(v){ const F=state(); if(F){ F.page+=Number(v); results(F); } },
    efPick(ref){
      const F=state(); if(!F||!allowed()||!edrAcked()||!F.rows.some(r=>r.ref===ref))return;
      if(edrEntOpen(ref))recent=[ref,...recent.filter(r=>r!==ref)].slice(0,12);
    },
    efAll(v){
      if(!UI.edrFl?.batch)return;
      for(const box of document.querySelectorAll('#edr-fl [data-ef-id]'))box.checked=v==='all';
      refreshCount();
    },
    efPreview(k){
      const F=UI.edrFl; if(F?.k!=='club'||!allowed()||!edrAcked()||!Object.hasOwn(presets,k))return;
      if(edrDraftDirty()){ toast('구단 변경을 먼저 적용해 주세요.'); return; }
      const pend=preview(F.tid,k);
      F.msg=''; F.batch={k,pend,before:snapshot(pend),day:G.day,year:G.year}; flDraw();
    },
    efCancel(){ const F=UI.edrFl; if(F){ F.batch=null; flDraw(); } },
    efApply(){
      const F=UI.edrFl, op=F?.batch;
      if(!op||F.k!=='club'||!allowed()||!edrAcked())return;
      const ids=selected().filter(id=>Object.hasOwn(op.pend,id));
      F.batch=null;
      if(!ids.length||op.day!==G.day||op.year!==G.year||op.before!==snapshot(preview(F.tid,op.k))){
        flSay({err:'선수단 상태를 다시 확인해 주세요.'}); return;
      }
      const label=tnick(F.tid)+' '+presets[op.k][0];
      const pend=Object.fromEntries(ids.map(id=>[id,op.pend[id]]));
      const r=edrWithUndo(label,ids,[],()=>edtApply(F.tid,pend),{keys:['patchEdits']});
      flSay(r,label+' · '+ids.length+'명에게 적용했습니다.');
    }
  });
  if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat)return;
    if(state()&&e.key==='Escape'){ e.stopPropagation(); e.preventDefault(); close(); return; }
    if(!e.ctrlKey&&!e.metaKey&&e.shiftKey&&!e.altKey&&e.key==='F2'&&allowed()){
      e.preventDefault(); e.stopPropagation(); if(state())close(); else open();
    }
  },true);
  return {sync,draw,controls,fit};
})();
