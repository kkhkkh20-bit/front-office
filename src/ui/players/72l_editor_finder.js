/* Session-only editor launcher. Keep game writes in the existing editor transactions. */
const edrFinder=(()=>{
  const kinds={all:'전체',p:'선수',c:'구단',s:'스태프',f:'용병',ov:'해외',hs:'고교',recent:'최근'};
  const presets={calm:['불만 해소'],fat:['피로 해소','0'],mor:['사기 최대','100'],injClear:['부상 회복','1']};
  let recent=[], pinned=false;
  const state=()=>UI.edrMenu?.finder;
  const allowed=()=>G&&!UI.title&&(!G.unemp||G.hsDir)&&!edrLockWhy();
  const initials=s=>String(s).replace(/[가-힣]/g,ch=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0)-44032)/588)]);
  const clean=s=>String(s).normalize('NFC').replace(/\s/g,'').toLowerCase();
  const host=()=>document.getElementById('edr-menu');
  // The shell freezes its viewport while typing. Track only the open editor above a soft keyboard.
  function fit(){
    const v=window.visualViewport;
    if(!v)return;
    const focused=document.activeElement, keyboard=v.height<innerHeight*.8&&Math.abs(v.scale-1)<.01;
    const panels=document.querySelectorAll('#edr-menu.ef-panel,.edr-fw>.edr-pp');
    if(!panels.length)return;
    const edge=keyboard?0:edrToolbarEdge();
    for(const el of panels){
      const h=keyboard?v.height:innerHeight;
      el.classList.toggle('edr-docked',edge>0);
      el.style.setProperty('--edr-edge',edge+'px');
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
  const deferred=new WeakMap(), PAGE=24;
  function finishIndex(F){
    const append=deferred.get(F);
    if(!append)return;
    deferred.delete(F); append();
  }
  function index(F){
    const rows=[], teams=new Map(G.teams.map(t=>[t.id,tfull(t)]));
    function add(ref,name,team,info,avatar,extra='',opts={}){
      const label=teams.get(team)||'';
      rows.push({ref,name,team,info,avatar,kind:ref[0],...opts,
        key:clean([name,initials(name),label,info,opts.tag,extra].join(' '))});
    }
    for(const t of G.teams)add('c:'+t.id,teams.get(t.id),t.id,'재정 · 선수단 불만 해소 · 시설',null,tnick(t.id));
    for(const p of Object.values(G.players)){
      if(!p?.r||p.retired||p.ovRecruit&&!p.ovRecruit.joined&&p.team==null&&edrWorld.playerRef(p.id)!=='p:'+p.id)continue;
      const school=edrWorld.senior(p), foreign=!!p.foreign, tag=school?'고교 선수':foreign?(p.foreign==='아시아'?'아시아쿼터':'용병'):'선수';
      const label=teams.get(p.team)||(school?p.school+' · 3학년':p.prospect?'드래프트 대상':foreign?'외국인 시장':'소속 없음');
      const issues=edrCalmRows(p), info=[label,posLabel(p),p.age+'세',p.nat,'#'+p.id].filter(Boolean).join(' · ');
      const terms=[p.pos,p.role,p.isP?'투수':'타자',foreign?'외국인 용병':'',issues.length?'불만':'',...issues.map(d=>d.label),edrQuickMil(p)];
      add('p:'+p.id,p.name,school?'hs:'+p.school:p.team,info,p,terms.join(' '),{tag,foreign,school,id:p.id,issues:!!issues.length});
    }
    for(const r of patchStaffRows()){
      const face={persona:r.kind,pid:r.p.id,name:r.p.name,age:r.p.age,team:r.club};
      add('s:'+r.club+':'+r.p.id,r.p.name,r.club,teams.get(r.club)+' · '+r.role,face,'스태프');
    }
    const current=edrLockEnt(), own=G.hsDir?'hs:'+G.hsDir.n:'c:'+G.user;
    const rank=r=>r.ref===current?0:r.ref===own?1:r.team===G.user?2:r.kind==='c'?3:4;
    const sort=()=>rows.sort((a,b)=>rank(a)-rank(b));
    const world=()=>{
      edrWorld.entries((ref,name,team,info,tag,group,id)=>{
        const school=ref[0]==='h', kind=/^(oc|hs):/.test(ref)?'c':'p';
        const foreign=ref.startsWith('of:')||tag==='해외 용병';
        const extra=[group,foreign?'외국인 용병':'',school?'고교 고등학교':'해외',kind==='p'?'선수':'구단'].join(' ');
        add(ref,name,team,info+(id!=null?' · #'+id:''),null,extra,{kind,school,foreign,ov:!school,id,tag,group,world:true});
      });
      sort();
    };
    // A full first page from our club is final even when the overseas and school
    // rows arrive. Paint it immediately. A search or tab switch always finishes
    // the same fresh index synchronously, even before the idle callback runs.
    if(F?.kind==='all'&&!F.q&&!F.team&&!G.hsDir&&(!current||/^[cps]:/.test(current))&&
        rows.filter(r=>r.team===G.user).length>PAGE){
      deferred.set(F,world);
      requestAnimationFrame(()=>{
        const finish=()=>{
          if(F!==state()||!deferred.has(F)||!allowed()||!edrAcked())return;
          finishIndex(F);
          const status=host()?.querySelector('.ef-pages [role="status"]');
          if(status)status.textContent=`1–${PAGE} / ${F.rows.length}`;
        };
        if(window.requestIdleCallback)window.requestIdleCallback(finish,{timeout:400}); else setTimeout(finish,0);
      });
      sort();
    }else world();
    return rows;
  }
  function options(F){
    if(F.kind==='ov'||F.kind==='hs')finishIndex(F);
    const opts=[['',F.kind==='hs'?'모든 학교':F.kind==='ov'?'모든 리그':'모든 소속']];
    if(!['ov','hs'].includes(F.kind)){
      if(['all','p','f'].includes(F.kind))opts.push(['issues','불만 있는 선수']);
      for(const t of G.teams)opts.push([t.id,(t.id===G.user&&!G.unemp?'우리 · ':'')+tfull(t)]);
      if(!['s','c'].includes(F.kind))opts.push(['fa',F.kind==='f'?'외국인 시장':'소속 없음']);
    }
    if(['ov','f'].includes(F.kind)){
      if(F.kind==='ov')for(const lg of OVL_LGS)opts.push(['lg:'+lg,OVL_LBL[lg]+' 전체']);
      opts.push(['pool','영입 후보']);
    }
    if(['hs','ov'].includes(F.kind)){
      const clubs=F.rows.filter(r=>r.kind==='c'&&r[F.kind==='hs'?'school':'ov']);
      if(F.kind==='hs')clubs.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
      for(const r of clubs)opts.push([r.ref,(F.kind==='ov'?OVL_LBL[r.group]+' · ':'')+r.name]);
    }
    if(!opts.some(([k])=>String(k)===F.team))F.team='';
    return opts.map(([v,l])=>`<option value="${esc(String(v))}">${esc(l)}</option>`).join('');
  }
  function mark(r){
    if(r.avatar)return `<span class="ef-mark">${esc(String(r.name||'?').slice(0,1))}</span>`;
    if(!r.world)return badge(r.team,28);
    const [kind,id,c]=String(r.team).split(':');
    const crest=kind==='oc'?ovBadge(id,+c,28):kind==='hs'?schBadge(id,28):'';
    return crest||`<span class="ef-mark">${esc(r.kind==='c'?r.name.slice(0,2):r.school?'고교':r.foreign?'용병':'해외')}</span>`;
  }
  // A cold portrait may need a canvas crop. Keep name matching, scrolling and
  // keyboard navigation independent of photo work. Only paint the current list.
  function portraits(box,rows){
    const pending=new Map();
    rows.forEach((r,i)=>{
      if(r.avatar)pending.set(box.children[i].querySelector('.ef-portrait'),r.avatar);
    });
    let busy=false;
    function schedule(){
      if(busy||!pending.size)return;
      busy=true;
      if(window.requestIdleCallback)window.requestIdleCallback(draw,{timeout:150});
      else requestAnimationFrame(draw);
    }
    function draw(){
      busy=false;
      if(!box.isConnected||box.onscroll!==schedule)return;
      const bounds=box.getBoundingClientRect();
      const visible=[...pending.keys()].filter(slot=>{
        const b=slot.getBoundingClientRect();
        return b.height&&b.top<bounds.bottom&&b.bottom>bounds.top;
      });
      const start=performance.now();
      for(const slot of visible){
        slot.innerHTML=avImg(pending.get(slot));
        pending.delete(slot);
        if(performance.now()-start>6){ schedule(); break; }
      }
      if(!pending.size)box.onscroll=null;
    }
    box.onscroll=pending.size?schedule:null;
    schedule();
  }
  function resultButton(r){
    const avatar=mark(r);
    const tag=r.ref==='c:'+G.user&&!G.unemp?'우리 구단':r.ref==='hs:'+G.hsDir?.n?'우리 학교':r.tag||kinds[r.kind];
    return `<button type="button" class="edr-dd-i" data-a="efPick" data-v="${esc(r.ref)}">
      <span class="ef-portrait" aria-hidden="true">${avatar}</span>
      <span class="ef-person"><b>${esc(r.name)}</b><span>${esc(r.info)}</span></span>
      <span class="ef-tag">${esc(tag)}</span></button>`;
  }
  function results(F){
    if(F.kind!=='all'||F.team!==''||F.q||F.page)finishIndex(F);
    const words=F.q.trim().toLowerCase().normalize('NFC').split(/\s+/);
    const list=F.kind==='recent'?recent.map(ref=>F.rows.find(r=>r.ref===ref)).filter(Boolean):F.rows;
    const filter={f:'foreign',hs:'school',ov:'ov'}[F.kind];
    const matches=r=>F.team===''||(F.team==='issues'?r.issues:F.team.startsWith('lg:')?r.group===F.team.slice(3):String(r.team??'fa')===F.team);
    const hits=list.filter(r=>(!F.playersOnly||r.kind==='p')&&matches(r)&&(F.kind==='all'||F.kind==='recent'||(filter?r[filter]:F.kind===r.kind))&&
      words.every(w=>/^#\d+$/.test(w)?String(r.id)===w.slice(1):r.key.includes(w)));
    const query=clean(F.q);
    if(query){
      const exact=r=>clean(r.name)===query||String(r.id)===query;
      hits.sort((a,b)=>Number(exact(b))-Number(exact(a)));
    }
    const page=PAGE;
    F.page=clamp(F.page,0,Math.max(0,Math.ceil(hits.length/page)-1));
    const start=F.page*page;
    const box=host().querySelector('.ef-list');
    const visible=hits.slice(start,start+page);
    if(box.childElementCount)box.scrollTop=0;
    if(!visible.length||box.childElementCount!==visible.length||visible.some((r,i)=>box.children[i].dataset.v!==r.ref)){
      box.innerHTML=visible.map(resultButton).join('')||
      `<p>${F.kind==='recent'&&!recent.length?'검색에서 연 대상이 여기에 표시됩니다.':'조건에 맞는 대상이 없습니다.'}</p>
      <button type="button" class="btn" data-a="efReset">전체 목록 보기</button>`;
      portraits(box,visible);
    }
    host().querySelector('.ef-pages').innerHTML=`<span role="status">${hits.length?start+1:0}–${Math.min(start+page,hits.length)}${deferred.has(F)?'':' / '+hits.length}</span>
      <button class="btn" data-a="efPage" data-v="-1" ${start?'':'disabled'}>이전</button><button class="btn" data-a="efPage" data-v="1" ${start+page<hits.length?'':'disabled'}>다음</button>`;
  }
  function draw(el,F){
    el.setAttribute('role','dialog'); el.setAttribute('aria-label','편집 대상 찾기');
    el.style.cssText='';
    F.rows??=index(F); F.page??=0;
    const returning=UI.edrPP||UI.edrFl;
    el.innerHTML=`<header class="ui-bar">${returning?'<button class="btn ef-back" data-a="efClose">← 편집으로</button>':'<strong>편집 대상 찾기</strong>'}
      ${!G.unemp&&G.teams[G.user]?'<button class="btn" data-a="efFinance">구단 재정</button>':''}
      <button class="btn" data-a="efTools" title="숨은 값 보기 · 일괄 편집 · 편집 기록">도구</button>
      <button class="btn" data-a="efPin" aria-pressed="${pinned}" title="다른 화면에서도 편집 버튼을 표시합니다. 끌어서 옮길 수 있습니다.">${pinned?'고정 해제':'버튼 고정'}</button>
      ${returning?'':'<button class="btn" data-a="efClose" aria-label="닫기">×</button>'}</header>
      <div class="ef-query"><input type="search" aria-label="편집 대상 검색" placeholder="이름·초성·포지션·#ID" value="${esc(F.q)}">
      <select aria-label="소속 구단 또는 학교">${options(F)}</select></div>
      <nav class="subtabs" aria-label="대상 유형">${Object.entries(kinds).map(([k,l])=>`<button data-a="efKind" data-v="${k}" class="${k===F.kind?'on':''}" aria-pressed="${k===F.kind}">${l}</button>`).join('')}</nav>
      <div class="ef-list"></div><footer class="ef-pages"></footer>`;
    const input=el.querySelector('input'), select=el.querySelector('select');
    select.value=F.team;
    input.oninput=select.onchange=()=>{ F.q=input.value; F.team=select.value; if(F.team==='')F.playersOnly=false; F.page=0; results(F); };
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
    // A landscape phone can use the wide layout. Do not raise its keyboard on open.
    const touch=edrFlPhone()||(!fmOn()&&matchMedia('(pointer:coarse)').matches);
    const focus=touch?el.querySelector('[data-a="efClose"]'):input;
    focus.focus({preventScroll:true}); fit(); place(el);
  }
  function place(el){
    if(!el)return;
    el.querySelector('.ef-list')?.onscroll?.();
    el.style.left=el.style.top='';
    if(!edrFlPhone()&&UI.edrFlPos&&(UI.edrPP||UI.edrFl)){
      el.style.left=clamp(UI.edrFlPos.x,8,Math.max(8,innerWidth/uiZ()-el.offsetWidth-8))+'px';
      el.style.top=clamp(UI.edrFlPos.y,8,Math.max(8,innerHeight/uiZ()-el.offsetHeight-8))+'px';
    }
  }
  if(typeof window!=='undefined')window.addEventListener('resize',()=>{ if(state())place(host()); });
  function preview(tid,k){
    const pend={};
    for(const p of playersOf(tid))if(!p.prospect){
      if(k==='calm'){
        const rows=edrCalmRows(p);
        if(rows.length)pend[p.id]={id:p.id,name:p.name,rows,key:edrCalmKey(p)};
      }else edtSet(pend,p.id,k,presets[k][1]);
    }
    return pend;
  }
  function snapshot(pend,k){
    if(k==='calm')return JSON.stringify(Object.values(pend).map(d=>d.key));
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
    const diff=op.k==='calm'?Object.values(op.pend).map(d=>({...d,from:d.rows.map(r=>r.label).join(' · '),to:'해소'})):edtDiff(op.pend);
    return `<div class="ef-batch"><strong>${esc(tnick(F.tid))} · ${presets[op.k][0]} · ${diff.length}명</strong>
      <p>${op.k==='calm'?'선택한 선수의 미결 불만 요청을 끝내고, 사기가 50 미만이면 55로 올립니다. 약속과 트레이드 등록은 유지됩니다. ':''}적용하면 이 저장에 편집 표시가 남습니다.</p>
      ${diff.length?`<div class="row"><button class="btn" data-a="efAll" data-v="all">전체 선택</button><button class="btn" data-a="efAll" data-v="none">선택 해제</button></div>`:''}
      <div class="ef-diff${op.k==='calm'?' ef-calm':''}">${diff.map(d=>`<label><input type="checkbox" checked data-ef-id="${d.id}"><span>${esc(d.name)} #${d.id}</span><b>${op.k==='injClear'?G.players[d.id].injOut+'일':esc(d.from)} → ${esc(d.to)}</b></label>`).join('')||'변경할 선수가 없습니다.'}</div>
      <div class="row"><button class="btn" data-a="efCancel">취소</button><button class="btn primary" data-a="efApply" ${diff.length?'':'disabled'}>${diff.length}명 적용</button></div></div>`;
  }
  Object.assign(A,{
    edrFind:open,efClose:close,
    efFinance(){ if(!G.unemp)A.efPick('c:'+G.user); },
    efRoster(){
      const F=UI.edrFl;
      if(!F||!allowed()||!edrAcked())return;
      const kind=F.k==='club'?'p':F.k==='world'?edrWorld.view(F.ref)?.group:null;
      if(!kind)return;
      UI.edrMenu={at:Date.now(),finder:{kind,playersOnly:true,team:F.ref||String(F.tid),q:'',ret:document.activeElement}};
      edrMenuDraw();
    },
    efPin(){
      const button=host()?.querySelector('[data-a="efPin"]');
      if(!button||!state()||!allowed())return;
      pinned=!pinned; sync(false);
      button.textContent=pinned?'고정 해제':'버튼 고정';
      button.setAttribute('aria-pressed',String(pinned));
      if(pinned)toast('편집 버튼을 끌어 원하는 위치로 옮기세요.');
    },
    efReset(){ const F=state(); if(F){ Object.assign(F,{q:'',kind:'all',team:'',playersOnly:false,page:0}); edrMenuDraw(); } },
    efKind(k){ const F=state(); if(!F||!Object.hasOwn(kinds,k))return;
      F.kind=k; F.page=0; F.playersOnly=false;
      const sel=host().querySelector('.ef-query select');
      sel.innerHTML=options(F); sel.value=F.team;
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
      F.msg=''; F.batch={k,pend,before:snapshot(pend,k),day:G.day,year:G.year}; flDraw();
    },
    efCancel(){ const F=UI.edrFl; if(F){ F.batch=null; flDraw(); } },
    efApply(){
      const F=UI.edrFl, op=F?.batch;
      if(!op||F.k!=='club'||!allowed()||!edrAcked())return;
      const ids=selected().filter(id=>Object.hasOwn(op.pend,id));
      F.batch=null;
      if(!ids.length||op.day!==G.day||op.year!==G.year||op.before!==snapshot(preview(F.tid,op.k),op.k)){
        flSay({err:'선수단 상태를 다시 확인해 주세요.'}); return;
      }
      const label=tnick(F.tid)+' '+presets[op.k][0];
      const pend=Object.fromEntries(ids.map(id=>[id,op.pend[id]]));
      const r=op.k==='calm'?edrCalm(ids,F.tid):edrWithUndo(label,ids,[],()=>edtApply(F.tid,pend),{keys:['patchEdits']});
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
