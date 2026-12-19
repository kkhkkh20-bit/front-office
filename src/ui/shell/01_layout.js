/* ---------- 화면 조립 ---------- */
/* 대형 화면: 1920×1080 기준 배치를 통째로 확대한다(게임처럼 비율 고정). 확대 중에는 CSS의 vh·vw를 --z로 나누고,
   화면 좌표(getBoundingClientRect)를 스타일 px로 옮길 때도 uiZ()로 나눈다 */
/* 전체 화면(PC·태블릿): 브라우저 주소창·탭을 숨긴다. 아이폰 사파리는 지원하지 않아 버튼을 감춘다 */
function fullOk(){ if(typeof document==='undefined')return false; const e=document.documentElement; return !!(e.requestFullscreen||e.webkitRequestFullscreen)&&(document.fullscreenEnabled!==false); }
function fullOn(){ return typeof document!=='undefined'&&!!(document.fullscreenElement||document.webkitFullscreenElement); }
/* 전체 화면·주소창 숨기기 칸(카페 부올 11-19 '모바일 크롬 상단 주소창'): 휴대폰 위 줄에는 전체 화면 단추가 없어(699px 이하 숨김) 설정 › 표시와 전체 메뉴에 둔다.
   홈 화면에 추가하면(사이트판 manifest, display:standalone) 주소창 없이 열린다. 이미 그렇게 열었으면 그 사실만 알린다 */
function appAlone(){ try{ return !!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }catch(e){ return false; } }
function fullCard(){ const ok=fullOk(), al=appAlone(); return `<section class="card set-full"><h2 class="sec">전체 화면 · 주소창 숨기기</h2>${ok&&!al?`<div class="row"><button data-a="fullTg" class="btn fullset${fullOn()?' on':''}" aria-label="전체 화면 켜기·끄기">전체 화면 켜기·끄기</button></div>`:''}<p class="small keep set-full-hint">${al?'홈 화면 앱으로 열려 있어 주소창 없이 보입니다.':'주소창 없이 쓰려면: 브라우저 메뉴 › 홈 화면에 추가'}</p><p class="small muted">${al?'브라우저에서 열면 주소창이 다시 보입니다.':`홈 화면에 생긴 프런트야구 아이콘으로 열면 주소창 없이 열립니다.${ok?' 전체 화면은 이 버튼으로 켜고, 끌 때는 다시 누르거나 뒤로 가기를 씁니다.':' 이 브라우저는 전체 화면 버튼을 쓸 수 없어 홈 화면에 추가하는 방법만 됩니다.'}`}</p></section>`; }
if(typeof document!=='undefined'){ const fs=()=>{ document.querySelectorAll('[data-a="fullTg"]').forEach(b=>b.classList.toggle('on',fullOn())); }; document.addEventListener('fullscreenchange',fs); document.addEventListener('webkitfullscreenchange',fs); }
function uiZ(){ return typeof document==='undefined'?1:(+document.documentElement.dataset.z||1); }
function appZoom(){ if(typeof document==='undefined')return false; const r=document.documentElement,z=Math.min(innerWidth/1920,innerHeight/1080),v=z>1.05?Math.round(z*100)/100:1; if(uiZ()===v)return false; r.dataset.z=v; r.style.zoom=v>1?String(v):''; r.style.setProperty('--z',String(v)); return true; }
function render(){if(typeof droomClockPause==='function')droomClockPause();if(UI.advRun&&advKeepDisplay())return;if(typeof textEntryHold=='function'&&textEntryHold('render',render,true))return;if(UI.stamp&&typeof stampToInbox==='function')stampToInbox();let pagerFocus=null;try{if(typeof twPagerFocusKeep==='function')pagerFocus=twPagerFocusKeep();}catch(e){}let globalFocus=null;try{if(typeof globalSearchFocusKeep==='function')globalFocus=globalSearchFocusKeep();}catch(e){}let gpFocus=null;try{if(typeof gpFocusKeep==='function')gpFocus=gpFocusKeep();}catch(e){}const app=document.getElementById('app');try{uiSaveSync();}catch(e){}try{ if(G&&UI._msgDay!==G.day){ if(UI._msgDay!=null){ UI.deskMsg=null; UI.deskOk=null; UI.stamp=null; if(UI.trade){ UI.trade.msg=null; } /* 역제안 카드는 각자 유효 기한(7일)까지 남긴다(UI 리뷰 11-13) */ } UI._msgDay=G.day; } }catch(e){} /* 지난 날의 거래·영입 결과 안내는 날짜가 바뀌면 지운다(플레이 테스트 11-13: 1월 결과가 7월 화면에 남음) */try{spoilNews();}catch(e){}rememberReading(app);const _rv=new Set([...document.querySelectorAll('.rv-w>.rv,.rv-w>div')].map(e=>e.className.replace(/ ?still/,'')));try{ viewMemoReset(); }catch(e){} UI._rendering=(UI._rendering||0)+1;try{return mvRun(render0);}finally{ if(UI._vmOwn&&UI._vmOwn===UI._rendering){ UI._vmOwn=0; try{ viewMemoOff(); }catch(e){} } UI._rendering--;try{ document.querySelectorAll('.rv-w>.rv,.rv-w>div').forEach(e=>{ if(_rv.has(e.className))e.classList.add('still'); }); }catch(e){} /* 이미 떠 있던 창은 다시 그려도 등장 효과를 되풀이하지 않는다(사용자 11-08: 첫 화면 팝업이 두 번 뜨듯 깜박임) */restoreReading(app);workspaceRefit();try{ fitPages(); }catch(e){}try{ guideMount(); }catch(e){}try{ if(typeof accountGisMount==='function')accountGisMount(); }catch(e){}try{ homeStandFit(); }catch(e){}try{champSceneShow();}catch(e){} try{ if(dayTick._until>Date.now()){ const bt=document.querySelector('.fmtop .goset>button.continue,.top .goset>button.continue')||document.querySelector('.fmtop .goset>button:last-child,.top .goset>button:last-child'); if(bt){ bt.classList.add('fm-busy'); bt.style.setProperty('--fmdur',(dayTick._until-Date.now())+'ms'); } } }catch(e){}try{if(pagerFocus&&typeof twPagerFocusRestore==='function')twPagerFocusRestore(pagerFocus);}catch(e){}try{if(gpFocus&&typeof gpFocusRestore==='function')gpFocusRestore(gpFocus);}catch(e){}try{if(globalFocus&&typeof globalSearchFocusRestore==='function')globalSearchFocusRestore(globalFocus);}catch(e){}try{if(typeof ovfAllMark==='function')requestAnimationFrame(ovfAllMark)}catch(e){}try{if(typeof ovfMark==='function')requestAnimationFrame(ovfMark);}catch(e){}try{if(typeof fmSubFit==='function')fmSubFit()}catch(e){}try{if(typeof fmcDeclutter==='function')requestAnimationFrame(fmcDeclutter)}catch(e){}try{panelFlowSchedule();}catch(e){}}} /* 날짜 넘김 중에 결과 창이 열려 다시 그려도 진행 막대 유지(화면 점검 11-08) */
/* 카드 안 스크롤 표시(owner 12-01 디자인 점검: 스크롤바가 없어 카드 내용이 줄 중간에서 잘린 것처럼 보였다). 내용이 더 있는 칸은 아래를 흐리게, 끝까지 내리면 흐림을 뺀다 */
const OVF_SEL='#app :is(.card,.card>*,.hw-panel,.hw-panel>*,.hw-lt,.hw-sl,.dh-al,.dh-fl,.fx-b,.ws-scroll)';
/* The expand action belongs in the panel heading. Never float it on top of a data row. */
const OVF_ALL_SEL='#app main :is(.fx-b,.fmx .card,.fmsh .card,.hw-panel,.dh-al,.dh-fl,.ws-own .card)';
function ovfAllMark(){
  const pc=innerWidth>=1100;
  for(const e of document.querySelectorAll(OVF_ALL_SEL)){
    if(e.matches('.hw-win'))continue; /* The winter card has its own full list. */
    const hd=e.matches('.fx-b')?e.parentElement.querySelector(':scope>.fx-h'):e.querySelector(':scope>header,:scope>.row.between:first-child:has(h2,h3)');
    const host=hd||e, w=host.querySelector(':scope>.ovf-all-w');
    const reserved=w&&host===e?w.offsetHeight:0;
    const cut=pc&&e.clientHeight>60&&e.clientHeight<=560&&e.scrollHeight-reserved>e.clientHeight+12&&getComputedStyle(e).overflowY!=='visible'&&!e.parentElement.closest('.ovf-all-on');
    e.classList.toggle('ovf-all-on',cut);
    if(!cut){ w?.remove(); continue; }
    if(w)continue;
    const action=document.createElement('span');
    action.className='ovf-all-w'+(hd?' in-heading':'');
    action.innerHTML='<button type="button" class="ovf-all" aria-label="전체 보기" title="전체 보기">'+(hd?ICO.full:'전체 보기')+'</button>';
    action.firstChild.addEventListener('click',ev=>{ ev.stopPropagation(); ovfAllOpen(e); });
    host.appendChild(action);
  }
}
function ovfAllOpen(src){ try{ document.querySelector('.ovf-full')?.remove(); const box=src.closest('.fbox,.card')||src, h=box.querySelector('.fx-h b,.fx-h h2,.fx-h h3,h2,h3,.fmd-h'), title=h?h.textContent.trim():'';
    let inner=src.cloneNode(true); inner.querySelectorAll('.ovf-all-w').forEach(x=>x.remove()); inner.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id')); inner.removeAttribute('id'); inner.classList.add('ovf-all-src');
    for(let p=src.parentElement;p&&!p.matches('main,#app');p=p.parentElement){ const d=document.createElement('div'); d.className=p.className; d.classList.add('ovf-anc'); d.appendChild(inner); inner=d; }
    const o=document.createElement('div'); o.className='ovf-full'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label',title||'전체 보기');
    o.innerHTML=`<div class="ovf-in"><div class="ovf-hd"><b>${esc(title||'전체 보기')}</b><button type="button" class="btn small ovf-x">닫기</button></div><div class="ovf-bd"></div></div>`;
    o.querySelector('.ovf-bd').appendChild(inner); const close=()=>{ o.remove(); document.removeEventListener('keydown',key,true); }, key=ev=>{ if(ev.key==='Escape'){ ev.stopPropagation(); close(); } };
    o.addEventListener('click',ev=>{ if(ev.target===o||ev.target.closest('.ovf-x')){ close(); return; } if(ev.target.closest('[data-a]'))setTimeout(close,0); });
    document.addEventListener('keydown',key,true); document.body.appendChild(o); o.querySelector('.ovf-x').focus(); }catch(x){} }
function ovfMark(){ try{ for(const e of document.querySelectorAll(OVF_SEL)){ const more=e.scrollHeight>e.clientHeight+4&&e.clientHeight>40; if(!more){ if(e.classList.contains('ovf'))e.classList.remove('ovf','ovf-end'); continue; } const oy=getComputedStyle(e).overflowY; if(oy!=='auto'&&oy!=='scroll')continue; e.classList.add('ovf'); const upd=()=>e.classList.toggle('ovf-end',e.scrollTop+e.clientHeight>=e.scrollHeight-4); upd(); if(!e._ovf){ e._ovf=1; e.addEventListener('scroll',upd,{passive:true}); } } }catch(x){} }
function render0(){if(UI.tab==='league'&&UI.lseg==='ovs'){UI.tab='overseas';UI.lseg='stand';}appZoom();document.documentElement.classList.toggle('meeting-page-open',!!(G&&!UI.title&&UI.meet)); UI._rN=(UI._rN||0)+1;
  const app=$('#app');
  if(!G||UI.title){ UI.navH=[]; UI.navI=-1; UI._navSkip=false; UI.backExit=0; setTeamVars(null); app.innerHTML=saveStatusHost()+startScreen()+(typeof patchPopTitle==='function'?patchPopTitle():''); renderSheet(); return; } /* owner 12-04: update popup on the start screen too */
  if(saveEmbedded()&&!UI._embWarn){ UI._embWarn=1; setTimeout(()=>{ try{ toast('다른 사이트 안에서 열린 화면이라 휴대폰에서는 저장이 사라질 수 있습니다. 처음 화면의 "새 창에서 열기"로 직접 열어 주세요.'); }catch(e){} },400); } /* 카페 11-13: 끼워 연 화면 저장 유실 */
  try{ annCheck(); }catch(e){} try{ ibAutoRead(); }catch(e){}
  setTimeout(()=>{ try{ document.querySelectorAll('nav.subtabs,.itabs,.tstrip').forEach(n=>{ const ov=n.scrollWidth>n.clientWidth+2; n.classList.toggle('ovx',ov); const b=n.querySelector('button.on'); if(ov&&b)n.scrollLeft=Math.max(0,b.offsetLeft-n.clientWidth/2+b.offsetWidth/2); }); }catch(e){} },0);
  setTimeout(()=>{ try{ campAfter(); if(UI.facFocus)venueReveal(UI.facFocus); }catch(e){} try{ document.querySelectorAll('.chips').forEach(el=>el.classList.toggle('ovf',el.scrollWidth>el.clientWidth+2)); }catch(e){} try{ document.querySelectorAll('[data-snap]').forEach(w=>{ const r=w.querySelector('tr.now'); if(r&&!w.scrollTop)w.scrollTop=Math.max(0,r.offsetTop-w.clientHeight/3); }); }catch(e){} },0); /* data-snap: PC 시즌 일정 표를 다음 경기 근처로 */
  if(UI.tab==='roster'){ G.tutFlags=G.tutFlags||{}; G.tutFlags.roster=true; if(G.cal&&G.cal.open!=null&&G.day>=G.cal.open&&period()==='season')G.tutFlags.lineupS=true; /* winter-start guide: 배치 확인 after opening */ } if(UI.tab==='transfer'&&G.tut&&G.tut.win&&!G.tut.done){ G.tutFlags=G.tutFlags||{}; try{ const sb=curSub('transfer'); if(sb==='fa')G.tutFlags.fa=true; else if(sb==='foreign')G.tutFlags.foreign=true; else if(sb==='contract'&&G.contract)G.tutFlags.sal=true; }catch(e){} } /* winter-start guide steps (TUT_W) */ if(G.tut&&!G.tut.done){ try{ tutTick(); }catch(e){} }
  const t=team(G.user); setTeamVars(t);
  if(!UI._vmOwn&&UI._rendering&&!(typeof UI.vmOff!=='undefined'&&UI.vmOff)&&viewMemoOn())UI._vmOwn=UI._rendering; /* perf (11-21): one read memo per screen draw (01_rules viewMemo); turned off at the end of render() */
  const per=perShown(); const unread=ibImportantUnread(); const b=blockNow();
  /* 창단 드래프트 동안은 드래프트만: 날짜 진행·메뉴·예산 표시를 숨긴다 */
  if(((G.fd&&!G.fd.done)||G.fdWait)&&UI.tab!=='inbox'){ const F=G.fd; const pk=F&&F.picks[F.cur];
    const KS=['.fdt-w','#sheet .sheet']; const keep=KS.map(q=>{ const e=document.querySelector(q); return e?[e.scrollTop,e.scrollLeft]:null; });
    app.innerHTML=`<div class="dshell"><header class="dtop"><div class="gut"><div class="wrap dtbar">${badge(G.user,30)}<div class="dti"><b>${esc(tfull(t))}</b><span>창단 드래프트${F?(F.open===false?' · 탐색 시간':pk?` · ${pk.rd}/${FD_ROUNDS}라운드`:''):' · 준비'}</span></div>
      <button class="mailbtn" data-a="inbox" aria-label="소식함">${ICO.mail}${unread?`<i>${unread>99?'99+':unread}</i>`:''}</button><button class="btn small" data-a="toTitle">처음 화면</button></div>${F&&!G.fdWait?`<div class="wrap">${fdTicker()}</div>`:''}</div></header>
      <div class="gut"><div class="wrap"><main class="content dcontent">${G.fdWait?fdWaitView():fdView()}</main></div></div></div>${patchPop()}${updChip()}`;
    document.body.classList.toggle('help',helpOn()); markHints(app); renderSheet(); KS.forEach((q,i)=>{ const e=document.querySelector(q); if(e&&keep[i]){ e.scrollTop=keep[i][0]; e.scrollLeft=keep[i][1]; } }); const fw=document.querySelector('.fdt-w'); if(fw&&fdCompact())fw.onscroll=()=>{ if(fw.scrollTop+fw.clientHeight>=fw.scrollHeight-200&&document.querySelector('.fdmore')&&!UI._fdMoreT){ UI._fdMoreT=1; A.fdListMore(); setTimeout(()=>{ UI._fdMoreT=0; },500); } }; const pc=document.querySelector('.fpcs-m'), on=pc&&pc.querySelector('.fpc.on'); if(on){ const x=on.getBoundingClientRect().left-pc.getBoundingClientRect().left; if(x<0||x+on.offsetWidth>pc.clientWidth)pc.scrollLeft+=x-8; } /* 휴대폰: 끝까지 내리면 다음 60명 */ if(fw&&fdCompact())fdNoBounce(fw); return; }
  // Keep one route stack when a phone is unfolded or switches to desktop width.
  if(!UI.navH?.length&&navigator.userActivation?.hasBeenActive)foGuardPush();
  fmNavRec();
  if(fmOn()){ app.innerHTML=fmShell(t,per,unread,b); { const mc=app.querySelector('main.content'); if(mc){ mc.dataset.tab=UI.tab; if(UI.tab==='inbox')mc.classList.add('inbox-workspace'); } } fmHoistTabs(app); fmLiftLoneRow(app); fmDropDupHeads(app); /* perf (11-21): the inbox class (ibFit) is set before the first layout, not after it (every :has(.inbox-workspace) rule restyled the whole page once more) */ document.body.classList.toggle('help',helpOn()); document.body.classList.add('fm'); markHints(app); renderSheet(); try{ autoLink($('#app')); }catch(e){} if(UI.tab==='inbox')inboxWire(); if(UI.stamp&&!UI.stamp._t){ const st=UI.stamp; st._t=setTimeout(()=>{ if(UI.stamp===st){ UI.stamp=null; render(); } },4000); } return; }
  document.body.classList.remove('fm');
  const dk=draftTopOn(),overseas=ovgmJob();
  const nav=overseas?NAV.filter(([k])=>['inbox','home','roster','trade','transfer','overseas'].includes(k)).map(([k,l,i])=>[k,({transfer:'계약 연장',overseas:'해외 리그'})[k]||l,i]):NAV;
  const current=overseas?ovgmNavTab():UI.tab;
  const ic=navIco,inMenu=overseas?!nav.some(([k])=>k===current):!BNAV.includes(UI.tab);
  const menuAlert=!overseas&&NAV.some(([k])=>!BNAV.includes(k)&&tabAlert(k));
  app.innerHTML=`<div class="shell${draftFocusOn()?' dfocus':''}">
  <aside class="rail" aria-label="메뉴"><div class="brand" data-a="tab" data-v="home" role="button" tabindex="0" title="홈으로">${overseas?ovBadge(overseas.lg,overseas.c,38)+`<b>${esc(ovgmClubTitle(overseas))}</b>`:`${badge(G.user,38)}<b>${esc(tsplit(t)[0])}${tsplit(t)[0]?"<br>":""}${esc(tsplit(t)[1])}</b>`}</div>${nav.map(([k,l,i])=>`<button data-a="tab" data-v="${k}"${k==='league'?' data-first="1"':''} class="${current===k?'on':''}">${ic(i)}${l}${k==='inbox'&&unread?`<span class="cnt">${unread}</span>`:tabAlert(k)?'<i class="sdot"></i>':''}</button>`).join('')}<button class="railme ${UI.tab==='me'?'on':''}" data-a="tab" data-v="me">${avImg(meAv())}<span>${esc(meName()||'단장 프로필')}</span></button><button class="railset" data-a="go" data-v="cfg:set">${ICO2.cog}설정 · 권한</button></aside>
  <div class="mainc">
   <header class="top"><div class="gut"><div class="tbar wrap">
     <button type="button" class="phone-back" data-a="phoneBack" aria-label="뒤로 가기" title="뒤로 가기" ${fmPhoneBackOn()?'':'disabled'}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
     ${dk?draftTop():`<div class="club${G.unemp?'':' clubbtn'}" ${G.unemp?'':'data-a="myRos" role="button" tabindex="0" title="우리 팀 현황"'}>${ovgmJob()?`<span class="cb-logo" data-a="tab" data-v="home" role="button" tabindex="0" aria-label="내 단장실">${ovBadge(ovgmJob().lg,ovgmJob().c,30)}</span>`:G.unemp?'<span class="tdi" style="display:grid;place-items:center;flex:none;line-height:1;overflow:visible">야</span>'/* '.top .club span{display:block}' beat .tdi's grid centring on the phone header, leaving the letter top-left */:`<span class="cb-logo" data-a="tab" data-v="home" role="button" tabindex="0" title="홈으로" aria-label="홈으로">${badge(G.user,30)}</span>`}<div><b>${ovgmJob()?esc(ovgmClubTitle(ovgmJob())):G.unemp?`${G.hsDir?esc(G.hsDir.n)+' 운영 이사':'야인'} · 명성 ${gmFame()}`:(!wide()&&UI.tab!=='home'&&TITLE[UI.tab]?`${esc(clubPageOn()&&clubPageInfo()?clubPageInfo().name:fmSecTitle()||TITLE[UI.tab])}<i class="cb-v">▾</i>`:`<i class="cb-c${UI.tab==='home'?' cb-hm':''}">${esc(tsplit(t)[0])} </i>${esc(tsplit(t)[1])}<i class="cb-v">▾</i>`)}</b><span>${wide()?dstr(G.day):`<i class="cb-y">${dobj(G.day).y}.</i>${dsh(G.day)} ${WD[dobj(G.day).w]}`}<i class="cb-p"> · ${PERIOD[per]}</i></span></div></div>`}
     ${dk?'':hBud()}${globalSearchHeader()}${edrLockTopBtn()}
     ${fullOk()?`<button class="mailbtn fullbtn${fullOn()?' on':''}" data-a="fullTg" aria-label="전체 화면" title="전체 화면 켜기·끄기">${ICO.full}</button>`:''}${dk&&!UI.fromMail?`<button class="mailbtn tophelp${helpOn()?' on':''}" data-a="help" aria-pressed="${helpOn()?'true':'false'}" aria-label="설명 ${helpOn()?'숨기기':'보기'}" title="설명 ${helpOn()?'숨기기':'보기'}">${ICO.help}</button>`:''}${G.unemp?(hsMode()?`<button class="mailbtn hsdbtn" data-a="hsdGo" data-v="sq" aria-label="우리 학교 선수단" title="우리 학교 선수단">${ICO4.f_school||'학교'}</button>`:''):`<button class="mailbtn calbtn" data-a="calOpen" aria-label="캘린더" title="캘린더 · 마감과 일정">${ICO.cal}</button>`}${`<button class="mailbtn" data-a="inbox" aria-label="소식함${unread?` · 확인할 중요 소식 ${unread}건`:''}" title="소식함${unread?` · 확인할 중요 소식 ${unread}건`:''}">${ICO.mail}${unread?`<i>${unread>99?'99+':unread}</i>`:''}</button>`}${dk?draftGo():goSet(per,b)}
   </div></div>${topBlocks(b)}</header>
   <div class="gut"><div class="wrap">
     ${dk&&!UI.fromMail?'':`<div class="subhead${!wide()&&UI.tab!=='home'&&!UI.fromMail?' notitle':''}">${UI.fromMail&&UI.tab!=='inbox'?'<button class="btn small back2ib" data-a="ibReturn">◀ 소식함으로</button>':''}<h1>${draftFocusOn()?'신인 드래프트':clubPageOn()&&clubPageInfo()?esc(clubPageInfo().name):fmSecTitle()||TITLE[UI.tab]}</h1><div class="meta">${clubPageOn()?'<span class="small muted">공개 구단 자료</span>':metaChips(true)}<button class="helpbtn${helpOn()?' on':''}" data-a="help" aria-pressed="${helpOn()?'true':'false'}" aria-label="설명 ${helpOn()?'숨기기':'보기'}" title="설명 ${helpOn()?'숨기기':'보기'}">${ICO.help}</button></div></div>`}
     <main class="content">${tabBody()}</main>${patchPop()}${updChip()} <!-- 도장(합의·거래 성사)은 어느 화면에서든 맨 위에 뜬다 -->
   </div></div>
  </div>
  <nav class="bnav" aria-label="메뉴"><div class="in">${nav.filter(([k])=>overseas||BNAV.includes(k)).map(([k,l,i])=>`<button data-a="tab" data-v="${k}"${k==='league'?' data-first="1"':''} class="${current===k?'on':''}">${ic(i)}<span>${l}</span>${k==='inbox'&&unread?`<span class="bcnt">${unread>99?'99+':unread}</span>`:k!=='inbox'&&tabAlert(k)?'<span class="dot"></span>':''}</button>`).join('')}<button data-a="menu" class="${inMenu?'on':''}">${ICO2.menu}<span>메뉴</span>${menuAlert?'<span class="dot"></span>':''}</button></div></nav>
  </div>`;
  { const mc=app.querySelector('main.content'); if(mc){ mc.dataset.tab=UI.tab; if(UI.tab==='inbox')mc.classList.add('inbox-workspace'); } } fmHoistTabs(app); fmLiftLoneRow(app); fmDropDupHeads(app); /* perf (11-21): the inbox class (ibFit) is set before the first layout, not after it (every :has(.inbox-workspace) rule restyled the whole page once more) */ /* workspaceFit이 다른 탭 화면을 감싸지 않게 */
  document.body.classList.toggle('help',helpOn()); markHints(app);
  metaFit();
  renderSheet(); try{ autoLink($('#app')); }catch(e){}
  if(UI.tab==='inbox')inboxWire();
  /* 도장(거래 성사·지명)은 4초 뒤 저절로 닫혀 아래 버튼을 가리지 않는다 */
  if(UI.stamp&&!UI.stamp._t){ const st=UI.stamp; st._t=setTimeout(()=>{ if(UI.stamp===st){ UI.stamp=null; render(); } },4000); }
}
/* 휴대폰·좁은 화면: 탭 줄 오른쪽 위에 떠 있는 [여유 ○억][?] 폭만큼 탭 줄을 비워 둔다(카페 11-18: 예산 여유가 늘 보이게) */
/* CSS 변수는 값이 바뀔 때만 쓴다: 같은 값을 다시 써도 화면 전체 스타일을 다시 계산해 다음 위치 읽기가 배치를 처음부터 다시 했다(성능 11-18) */
function cssVarSet(el,k,v){ if(!el)return; if(v==null){ if(el.style.getPropertyValue(k)!=='')el.style.removeProperty(k); return; } if(el.style.getPropertyValue(k)!==v)el.style.setProperty(k,v); }
/* UI audit 12-10 item 9: on phones the budget chip sits in the top bar (two short lines) instead of its own row under it */
/* Tablet home hides its subhead until the desktop shell starts at 1100 px.
   Use the same header slot as phones. metaChips still decides full budget vs alert. */
function topBudgetSlot(){ return !wide()||(!fmOn()&&UI.tab==='home'); }
function hBud(){ if(!topBudgetSlot()||!G||G.unemp||clubPageOn())return ''; const m=metaChips(true).match(/<button class="chipn lk bud"[\s\S]*?<\/button>/); return m?m[0].replace('class="chipn lk bud"',`class="chipn lk bud hbud${moneyRealPref()?' mvreal':''}"`).replace(' title="',moneyRealPref()?` title="금액은 ${MV_BASE_Y}년 가치 기준입니다. `:' title="'):''; } /* real-value marker on phones (owner 12-11): the separate chip does not fit the phone header */
function metaFit(){ if(typeof document==='undefined')return; const app=document.getElementById('app'); if(!app)return; const m=app.querySelector('.subhead.notitle>.meta'); const w=m&&m.offsetWidth; cssVarSet(app,'--metaw',w?(w+8)+'px':null); }
if(typeof addEventListener!=='undefined'){ let t=0; addEventListener('resize',()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ metaFit(); }catch(e){} },160); }); }
/* 위 예산 여유 칩을 그 자리에서 다시 쓴다: 코치 연수·인물 카드 영입처럼 창(시트)만 다시 그리는 지출에도 바로 바뀌게(카페 11-18). 첫 호출은 방금 그린 값을 기억만 한다 */
function metaSync(){ if(typeof document==='undefined'||!G||UI.title||G.gameOver)return; const m=document.querySelector('#app .fm-meta,#app .subhead>.meta'); if(!m||clubPageOn())return; const h=metaChips(true); if(m._mh===undefined){ m._mh=h; return; } if(m._mh===h)return; m._mh=h; [...m.children].filter(e=>!e.classList.contains('helpbtn')).forEach(e=>e.remove()); const hb=m.querySelector('.helpbtn'); if(hb)hb.insertAdjacentHTML('beforebegin',h); else m.insertAdjacentHTML('beforeend',h); metaFit(); const row=document.querySelector('#app .tbar');
  if(row&&topBudgetSlot()&&!draftFocusOn()){
    const tb=row.querySelector(':scope>.hbud'),n=hBud();
    if(tb)tb.outerHTML=n;
    else if(n)row.querySelector(':scope>.club')?.insertAdjacentHTML('afterend',n);
  } }
/* 화면에 보이는 시즌 단계: 경기는 중계보다 먼저 계산돼 한국시리즈 마지막 경기 중계 중에도 엔진은 이미 시리즈 종료(스토브리그)다.
   그 중계를 보는 동안에는 결과를 먼저 알리지 않게 '포스트시즌'으로 둔다 */
function perShown(){ const P=G.ps, g=UI.cast&&G.games[UI.cast.g]; return P&&P.done&&g&&P.resD&&g.day===P.resD.ks&&G.day<(P.finDay??G.day+1)?'post':period(); }
/* 휴대폰: 진행 버튼 보조 문구는 ' · ' 앞만(플레이 테스트 11-13: '최대 7일 · …'처럼 늘 잘렸다). 전체 문구는 title로 */
const goSub=t=>typeof matchMedia==='function'&&matchMedia('(max-width:480px)').matches?String(t).split(' · ')[0].replace(/^확인할 소식 /,matchMedia('(max-width:365px)').matches?'소식 ':'확인할 소식 '):t;
// Keep the full accessible label and width when the phone shows just the count.
function goSubLabel(sub){
  const count=/^확인할 소식 (\d+)건$/.exec(sub);
  const full=esc(goSub(sub));
  if(!count)return full;
  return `<span class="go-full">${full}</span><span class="go-count" aria-hidden="true">소식 ${count[1]}건</span>`;
}
function goSet(per,b){ if(UI.advRun)return `<div class="goset"><button class="continue${UI.advRun.fast?'':' fm-busy'}" data-a="advStop" aria-label="진행 멈추기"><span class="cl"><b>진행 멈추기</b><i>${esc(dmd(G.day))} · 일정 진행 중</i></span>Ⅱ</button></div>`;if(UI.cast)return ''; if(UI.castRet&&UI.castRet.parked&&G.games[UI.castRet.g]){ const g=G.games[UI.castRet.g]; return `<div class="goset"><button class="step" data-a="castExit" aria-label="중계 끝내고 결과 보기" title="중계를 끝내고 최종 결과를 봅니다"><span class="st-l">결과</span><span class="st-x"> 보기</span></button><button class="continue need" data-a="castResume"><span class="cl"><b>중계 이어 보기</b><i>${esc(tshort(g.away))} vs ${esc(tshort(g.home))} · 멈춘 장면부터</i></span>${ICO.ff}</button></div>`; } /* 중계 도중 다른 화면에 나와 있으면 이어 보기(플레이테스트 4 #3) */ /* 중계를 보는 동안 날짜 진행 버튼은 숨긴다(중계는 '나가기'로 닫는다, 사용자 피드백 11-07) */ /* UI 2단계 2-7: 진행 버튼은 하나(FM '계속'). 큰 버튼은 기본 진행(한 시리즈·최대 7일)이고 아래 작은 글씨는 다음 멈춤(다음 경기·일정, 확인할 소식이 있으면 그 수).
     하루·다음 경기·길게·날짜 지정·중계 선택·멈춤 조건은 옆 ▾ 하나(moreMenu)에 모았다. 진행 중에는 '진행 멈추기' 하나만 */
  const hint=ovgmJob()?'최대 7일 · 중요 소식까지':G.unemp?'제의가 오거나 1주일이 지날 때까지':!G.unemp&&(per==='season'||nextGames(1).some(x=>x.d<=G.day+7))?'한 시리즈씩 · 예약한 경기만 관전':'최대 7일 · 중요한 소식까지';
  const sub=b?nextLabel():contSub(advNextStop(per)||hint);
  const tip=G.unemp?hint:per==='season'?'같은 팀과 치르는 한 시리즈(보통 3연전)를 이어서 진행합니다. 예약한 관전 경기와 설정한 멈춤 조건에서 멈추고, 확인할 소식이 있으면 먼저 엽니다':`${hint}. 확인할 소식이 있으면 먼저 엽니다`;
  const d1=G.day+1, day=G.unemp&&!ovgmJob()?'':`<button class="step advday" data-a="adv" data-v="day" ${b?'disabled':''} aria-label="하루 진행" title="${esc(dmd(d1))}(${WD[dobj(d1).w]})까지 하루만 진행합니다"><span class="st-l">하루</span><span class="st-x"> 진행</span></button>`; /* 하루 진행은 한 번에 누르게 진행하기 왼쪽에 둔다(카페 11-18). 휴대폰은 자리가 없어 ▾ 메뉴에만 */
  if(hsMode()){ const T=hsdNextM1(); return `<div class="goset"><button class="continue${!b&&ibNeedList().length?' need':''}" data-a="hsMon" ${b?'disabled':''}><span class="cl" title="${esc(`${dmd(T)}까지 진행합니다. 결정할 소식이나 중요한 소식이 오면 먼저 멈춥니다`)}"><b>다음 달 1일까지</b><i>${esc(goSub(`${dmd(T)}까지 · 소식이 오면 멈춤`))}</i></span>${ICO.ff}</button>${advMenu(per,b)}</div>`; } /* cafe 12-06h3: HS director mode advances a month at a time by default */
  return `<div class="goset">${day}<button class="continue${!b&&ibNeedList().length?' need':''}" data-a="adv" data-v="event" ${b?'disabled':''}><span class="cl" title="${esc(tip)}"><b>진행하기</b><i title="${esc(sub)}">${goSubLabel(sub)}</i></span>${ICO.ff}</button>${advMenu(per,b)}</div>`; }
/* 기본 진행이 멈출 다음 지점: 경기가 있으면 다음 경기, 없으면 7일 안의 일정이나 7일 뒤 날짜 */
function advNextStop(per){ if(ovgmJob()){const j=ovgmJob(),next=ovgmNextGames(j.lg,j.c,1)[0];return next&&next.d<=G.day+7?dsh(next.d)+' '+(next.home?'홈 ':'원정 ')+ovlNick(j.lg,next.op):'';} if(G.unemp)return ''; const g=nextGames(1)[0]; if(g&&(per==='season'||per==='post'||g.d<=G.day+7))return `${dsh(g.d)} ${g.home?'vs':'@'} ${tshort(g.op)}`;
  const u=(upcoming()||[])[0]; return u&&u[0]<=G.day+7?`${dsh(u[0])} ${u[1]}`:`${dmd(G.day+7)}까지`; }
/* 진행 ▾ 메뉴 항목: 지금 있는 진행 방법만(경기가 없으면 '다음 경기'·'중계 선택'은 빠진다) */
function advMenu(per,b){ const game=!G.unemp&&(per==='season'||per==='post')&&nextGames(1).length>0, d1=G.day+1;
  const hs=hsMode(), L=[hs&&{a:'hsMon',v:'',l:'다음 달 1일까지',s:`${dmd(hsdNextM1())}까지 · 결정할 소식이 오면 멈춤`,disabled:!!b},hs&&{a:'adv',v:'event',l:'1주일',s:'제의가 오거나 1주일이 지날 때까지',disabled:!!b},{a:'adv',v:'day',l:'하루',s:`${dmd(d1)}(${WD[dobj(d1).w]})까지`,disabled:!!b},
    ovgmJob()&&{a:'adv',v:'ovNext',l:'구단 다음 경기',s:dstr(ovgmNextDay())+'까지 · 중요 소식이 오면 멈춤',disabled:!!b},
    ovgmJob()&&{a:'adv',v:'month',l:'다음 달까지',s:'취임 제의나 평가가 오면 먼저 멈춥니다.',disabled:!!b},
    game&&{a:'adv',v:'next',l:'다음 경기',s:'한 경기만 진행',disabled:!!b},
    !G.unemp&&{a:'advPick',v:'week',l:'1주일',s:`${dmd(G.day+7)}까지 · 중요한 소식이 오면 멈춤`,disabled:!!b},
    !G.unemp&&{a:'advPick',v:'mon',l:'한 달',s:`${dmd(G.day+30)}까지 · 중요한 소식이 오면 멈춤`,disabled:!!b},
    !G.unemp&&{a:'advMore',v:'',l:'진행 속도 · 주요 일정',s:'속도 변경 또는 드래프트·FA·개막 전날까지 진행',disabled:!!b}, /* 카페 11-20: '길게' 안에 1주일·한 달을 넣어 두 번 눌러야 했다. 자주 쓰는 길이는 바로 고르게 꺼내 둔다 */
    !G.unemp&&{a:'calOpen',v:'',l:'날짜 지정',s:'캘린더에서 고른 날까지'},
    per==='season'&&game&&{a:'matchOpen',v:'',l:'중계 선택',s:'다음 경기를 중계로 볼지 고르기',disabled:!!b},
    {a:'stopCfg',v:'',l:'멈춤 조건',s:'어떤 소식에서 멈출지'}];
  return moreMenu(L,{label:'진행 방법',cls:'advmenu',bcls:'step advdrop',ico:MM_CHEV}); }
/* 휴대폰·태블릿 신인 드래프트 진행 중: 선수 프로필 화면처럼 제목 줄 없이, 상단 바 구단명·날짜 자리에 지명 순서를 굵게, 아래 작게 로스터·지명 중인 구단.
   배지는 구단 메뉴, 드래프트 정보는 더보기(건너뛰기·일괄 처리·지명 소식), '진행하기' 자리는 우리 차례면 추천 지명, 아니면 다른 구단 지명 보기 */
function draftTopOn(){ const d=G.draft; return !wide()&&!G.unemp&&!!d&&!d.done&&!!d.picks[d.cur]&&UI.tab==='transfer'&&curSub('transfer')==='draft'&&!UI.meet; }
function draftTop(){ const d=G.draft, pk=d.picks[d.cur], mine=pk.tid===G.user, op=!!UI.open?.draftMore;
  return `<div class="club dclub"><button class="dc-b" data-a="myRos" aria-label="우리 팀 현황" title="우리 팀 현황">${badge(G.user,30)}</button><button class="dc-i" data-a="draftMore" aria-expanded="${op}" title="건너뛰기·일괄 처리·지명 소식"><b>${dpkTxt(pk)}<i class="cb-v">${op?'▴':'▾'}</i></b><span>${mine?`<i class="dc-me">우리 차례</i> · <i class="dc-rl">로스터 </i>${rosterProj(G.user)}/${ROSTER_MAX}`:`${esc(tnick(pk.tid))} 지명<i class="dc-rl"> 중</i> · <i class="dc-rl">로스터 </i>${rosterProj(G.user)}/${ROSTER_MAX}`}</span></button></div>`; }
function draftGo(){ const mine=G.draft.picks[G.draft.cur].tid===G.user, on=!!(UI.dl&&UI.dl.on);
  return `<div class="goset">${mine?'<button class="continue" data-a="autoPick" title="스카우트 추천 지명"><span class="cl"><b>추천 지명</b><i>스카우트 추천</i></span></button>':`<button class="continue" data-a="advDraft" ${on?'disabled':''}><span class="cl"><b>${on?'지명 중…':'지명 보기'}</b><i>다른 구단</i></span></button>`}</div>`; }
function saveStatusBody(){
  if(G&&SAVE_CONFL){
    const m=meta(),free=SLOT_IDS.some(n=>!slotUsed(n,m));
    return `<div class="blk gut save-warning save-conflict" role="alert"><div class="wrap">
      <div><b>저장 충돌</b> 다른 탭에서 슬롯 ${curSlot()}에 먼저 저장했습니다. 이 탭의 ${esc(dstr(G.day))} 진행은 해당 슬롯에 자동 저장되지 않습니다.</div>
      <div class="row">${free?'<button class="btn small" data-a="slotCopy">빈 슬롯에 따로 저장</button>':''}<button class="btn small" data-a="expFile">파일로 내보내기</button></div>
    </div></div>`;
  }
  if(!SAVE_ERR)return '';
  const retry=G&&!UI.title?'<button class="btn small" data-a="expFile">파일로 내보내기</button><button class="btn small" data-a="saveRetry">다시 저장</button>':'';
  return `<div class="blk gut save-warning" role="alert"><div class="wrap">
    <div><b>저장 실패</b> <span>${esc(SAVE_ERR)}</span><p>공간이 부족하면 오래된 복원 지점을 정리한 뒤 다시 저장하세요.</p></div>
    <div class="row"><button class="btn small" data-a="rpClean">오래된 복원 지점 정리</button>${retry}</div>
  </div></div>`;
}
function saveStatusHost(){ return '<div id="save-status" data-save-error="'+esc(SAVE_ERR)+'">'+saveStatusBody()+'</div>'; }
function saveStatusUpdate(){
  if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
  const el=document.getElementById('save-status');
  if(!el||el.dataset.saveError===SAVE_ERR)return;
  el.dataset.saveError=SAVE_ERR;
  el.innerHTML=saveStatusBody();
  try{ if(typeof workspaceRefit==='function')workspaceRefit(); }catch(e){}
}
function topBlocks(b){ return `${saveStatusHost()}${wide()&&!fmOn()&&UI.tab!=='home'?`<div class="gut sbwrap"><div class="wrap">${stripBar()}</div></div>`:''}${b&&!(G.draft&&!G.draft.done&&UI.tab==='transfer'&&curSub('transfer')==='draft')?`<div class="blk gut${UI.blkOpen?' open':''}"><div class="wrap"><span class="blk-t" data-a="blkTg" role="button" aria-expanded="${UI.blkOpen?'true':'false'}" title="눌러서 전체 문장 보기·접기">${esc(b)}</span>${blkLink(b)}</div></div>`:''}${needBackup()?`<div class="blk bkn gut"><div class="wrap">itch처럼 다른 사이트 안에서 하면 브라우저 정리나 게임 업데이트로 저장이 지워질 수 있습니다. 가끔 파일로 내보내 두세요.<button data-a="expFile">파일로 내보내기</button><button data-a="bkLater">나중에</button></div></div>`:''}`; }
function tabBody(){
  if(UI.meet)return meetPage();
  if(UI.tab==='club'&&UI.clubInspect!=null)return teamProfile(UI.clubInspect);
  if(clubExtOn())return extClubPage(); /* overseas / school club page (owner 12-03) */
  if(G.gameOver&&(UI.tab==='inbox'||UI.tab==='home'))return gameOverView();
  if(UI.tab==='roster')G.tutFlags.roster=true;
  if(!TITLE[UI.tab])UI.tab='home';
  if(G.unemp&&UI.tab==='cfg')return unempCfg(); /* 야인이어도 저장·불러오기·내보내기는 쓸 수 있어야 한다 */
  if(ovgmJob()&&UI.tab==='cal')return ovgmCalendar(ovgmJob().lg,ovgmJob().c,G.year);
  if(ovgmJob()&&!['home','inbox','league','overseas','me'].includes(UI.tab))return ovgmDesk(ovgmJob().lg,ovgmJob().c);
  if(G.unemp&&!['home','inbox','league','overseas','me'].includes(UI.tab))return csec('야인입니다',`<p>지금은 맡은 구단이 없습니다. 리그 탭에서 판도를 보고, 제의가 오면 홈에서 답하세요. 내 경력과 재임 구단의 마지막 결산은 단장 탭에서 볼 수 있습니다.</p><div class="row"><button class="btn small" data-a="tab" data-v="me">내 경력·재임 결산</button><button class="btn small" data-a="tab" data-v="cfg">게임 설정</button></div><button class="btn primary" data-a="tab" data-v="home">홈으로</button>`);
  const view={cal:calView,home:homeView,inbox:inboxView,roster:rosterView,trade:tradeCenter,transfer:transferView,scout:scoutView,train:trainView,staff:staffView,cfg:cfgView,me:meView,league:leagueView,overseas:ovlView,club:clubView,uld:ulView}[UI.tab]; /* uld: 래더(사용자 11-17) */
  try{ return view(); }catch(e){ return tabFail(e,view); }
}
/* 화면 하나가 그리다 오류가 나면 render 전체가 멈춰 이전 화면(소식함 등)이 그대로 남고, 누른 버튼은 아무 반응이 없는 것처럼 보였다(제보 11-15).
   그 화면의 작업 상태를 비우고 한 번 더 그려 보고, 그래도 안 되면 무엇이 안 되는지와 갈 곳을 보여 준다 */
function tabUiReset(tab){ if(tab==='trade'){ UI.trade={tid:null,give:[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'}; UI.findM=null; UI.findT=null; UI._mkt=null; UI._tsug=null; UI._find=null; UI._rec=null; } }
/* cafe 12-08 (HahaaASSD): show the first function names of the stack so one-line reports point at the cause */
function tabFailWhere(e){ const fs=String(e&&e.stack||'').split(/\r?\n/).map(l=>(l.match(/at ([\w$.]+) /)||[])[1]).filter(x=>x&&x!=='Object.render').slice(0,4); return fs.length?' @ '+fs.join(' < '):''; }
function tabFail(e,view){ try{ console.error('화면 오류',UI.tab,e); }catch(x){}
  if(!tabFail._busy){ tabFail._busy=true; try{ tabUiReset(UI.tab); return view(); }catch(e2){ e=e2; }finally{ tabFail._busy=false; } }
  const nm=TITLE[UI.tab]||'이 화면'; setTimeout(()=>{ try{ toast(`${nm} 화면을 그리지 못했습니다. 다른 화면으로 갔다가 다시 열어 보세요.`); }catch(x){} throw e; },0); /* 오류는 감추지 않는다: 오류 기록·점검 도구(pageerror)에 그대로 잡히게 다시 던진다 */
  return `<section class="card tab-fail" role="alert"><h2 class="sec">${esc(nm)} 화면을 그리지 못했습니다</h2><p>진행 상황은 그대로입니다. 아래 버튼으로 다른 화면에 갔다가 다시 열어 보세요. 계속되면 아래 문구를 알려 주세요.</p><p><code>${esc(String(e&&e.message||e).slice(0,160))}${esc(tabFailWhere(e))}</code></p><div class="row"><button class="btn small primary" data-a="tab" data-v="inbox">소식함</button><button class="btn small" data-a="tab" data-v="home">홈</button></div></section>`; }
/* cafe 12-18 (마스터쉐프): this used to ignore the cfg sub-tab and stack skin card + every patch note above the slots, so a jobless GM on 저장·기기 saw only display settings (PC frame clipped the slots).
   Route by sub-tab like cfgView: 저장·기기 (and 업무 권한, which has no club) = the normal save page; 게임 설정 = display only (team settings need a club). */
function unempCfgSub(){ const s=curSub('cfg'); return s==='auth'?'save':s; }
function unempCfg(){ const s=unempCfgSub(); if(s==='traits')return subTabs('cfg')+traitBook(); if(s==='save'||s==='uld'||s==='info')return subTabs('cfg')+clubBody({save:'setsave',uld:'setuld',info:'setinfo'}[s]);
  return subTabs('cfg')+`<div class="setx panel-flow setp ws-own"><div class="setc">${foSkinCard()}</div><div class="setc"><section class="card"><div class="row between"><span class="small muted">버전 ${GAME_VER} · 진행 상황은 자동 저장됩니다. 저장 슬롯은 저장·기기 탭에 있습니다.</span><button class="btn small" data-a="sub" data-v="cfg:save">저장·기기</button><button class="btn small" data-a="toTitle">처음 화면으로</button></div></section></div></div>`; }
function anySave(){ try{ return contSlot()!=null; }catch(e){ return false; } }
/* cafe 12-16 (마스터쉐프): the real-world save time came back on each slot (the 12-16 save screen dropped it); today shows the time only */
function slotAtTxt(at){ const d=new Date(at); if(!Number.isFinite(d.getTime()))return ''; const n=new Date(), p=x=>String(x).padStart(2,'0'), hm=`${p(d.getHours())}:${p(d.getMinutes())}`; return d.toDateString()===n.toDateString()?`오늘 ${hm}`:`${d.getFullYear()!==n.getFullYear()?d.getFullYear()+'. ':''}${d.getMonth()+1}. ${d.getDate()}. ${hm}`; }
/* 12-16 owner (save screen simplified): slots are the centre. One main button per slot (이어하기, empty: 새 게임) and ⋯ with 파일로 내보내기 · 복원 지점 · 삭제 first, then the older extras. Explanations live in ? tips. */
function slotsCard(start){ const m=meta(); const used=SLOT_IDS.reduce((a,n)=>a+slotSize(n),0); const has={}; for(const n of SLOT_IDS)has[n]=slotCanOpen(n,m); const sv=n=>has[n]?(m.slots[n]||{name:'(목록 정보 없음)',y:''}):m.slots[n]?Object.assign({},m.slots[n],{nobody:1}):null; /* 목록과 본문이 어긋나도 칸은 사용 중으로 센다: 새 게임·복사가 쓰는 slotUsed와 같은 기준(검수 11-07, 11-09 #13) */
  const rpN=n=>{ try{ const a=typeof rpOf==='function'?rpOf(n):null; return Array.isArray(a)?a.length:0; }catch(e){ return 0; } };
  const shown=SLOT_IDS.filter(n=>sv(n)||n===SLOT_IDS.find(k=>!sv(k))||UI.slotAll);
  const load=slotPromptCurrent('confLoad')?.key;
  const warned=shown.find(n=>slotPromptCurrent('delAsk')?.n===n||slotPromptCurrent('overAsk')?.n===n||
    slotPromptCurrent('confDrop')?.key==='new'+n||load==='open:'+n||load==='copy:'+n);
  // Keep the warning outside the clickable Continue row and directly above its target.
  const rows=shown.map(n=>{ const s=sv(n); const cur=G&&curSlot()===n; const nRp=rpN(n); /* 이 탭이 연 슬롯만 진행 중(검수 11-07: 다른 탭이 바꾼 활성 기록을 따르면 진행 중 슬롯에 삭제 버튼) */
    const B=[['slotExp',`${s&&has[n]?`<button class="btn small" data-a="slotExp" data-v="${n}">파일로 내보내기</button>`:''}`],['slotRp',`${s||nRp?`<button class="btn small${UI.rpSlot===n?' on':''}" data-a="slotRp" data-v="${n}" aria-expanded="${UI.rpSlot===n}">복원 지점${nRp?` ${nRp}`:''}</button>`:''}`],['slotCopy',`${s&&cur?`<button class="btn small" data-a="slotCopy" title="지금 진행 상황을 빈 슬롯에 따로 저장해 둡니다. 계속 진행하는 곳은 이 슬롯입니다">빈 슬롯에 따로 저장</button>`:''}`],['slotLoad',`${s&&cur&&SAVE_CONFL&&has[n]?`<button class="btn small" data-a="slotLoad" data-v="${n}" title="다른 탭이 저장한 최신 진행을 엽니다">최신 저장 다시 열기</button>`:''}`],['slotLoad',`${s&&!cur&&has[n]&&!s.lock?`<button class="btn small primary" data-a="slotLoad" data-v="${n}" title="이 슬롯을 열고 앞으로의 자동 저장도 이 슬롯에 합니다">이어하기</button>`:''}`],['slotLoadNew',`${s&&!cur&&has[n]?`<button class="btn small${s.lock?' primary':''}" data-a="slotLoadNew" data-v="${n}" title="이 슬롯은 그대로 두고, 빈 슬롯에 사본을 만들어 그 사본으로 이어 합니다">새 슬롯에 이어하기</button>`:''}`],['slotLock',`${s&&!cur&&has[n]?`<button class="btn small" data-a="slotLock" data-v="${n}" title="보관한 슬롯은 자동 저장·덮어쓰기·삭제로 바뀌지 않습니다">${s.lock?'보관 풀기':'보관'}</button>`:''}`],['slotOver',`${s&&!cur&&!start&&G&&curSlot()!=null&&!s.lock?`<button class="btn small${slotPromptCurrent('overAsk')?.n===n?' danger':''}" data-a="slotOver" data-v="${n}" title="지금 진행을 이 슬롯에 덮어 저장합니다. 계속 진행하는 곳은 지금 슬롯입니다">${slotPromptCurrent('overAsk')?.n===n?'한 번 더 눌러 덮어쓰기':'여기에 덮어 저장'}</button>`:''}`],['slotNew',`${(start||!s)&&!s?.lock?`<button class="btn small" data-a="slotNew" data-v="${n}">${s?'덮어쓰고 새 게임':'새 게임'}</button>`:''}`],['slotMemo',`${s?`<input class="slot-memo" data-a="slotMemo" data-v="${n}" maxlength="30" placeholder="메모(예: 외국인 교체 전)" value="${esc(s.memo||'')}" aria-label="슬롯 ${n} 메모">`:''}`],['slotDel',`${s&&!cur&&!s.lock?`<button class="btn small danger" data-a="slotDel" data-v="${n}">삭제</button>`:''}`]].filter(x=>x[1]); /* 12-11 owner (UI reference mockup 10): one main action per slot, the rest under ⋯ */
    const open=start&&s&&has[n], main=start?(s?null:'slotNew'):(B.find(x=>x[0]===(cur?'slotCopy':!s?'slotNew':s.lock?'slotLoadNew':'slotLoad'))||[])[0];
    const rest=B.filter(x=>x[0]!==main&&(!open||x[0]!=='slotLoad'&&!(s.lock&&x[0]==='slotLoadNew'))), primary=open?`<button class="btn small primary" data-a="slotContinue" data-v="${n}" aria-label="슬롯 ${n} ${s.lock?'새 슬롯에 이어하기':'이어하기'}">${s.lock?'새 슬롯에 이어하기':'이어하기'}</button>`:(B.find(x=>x[0]===main)||['',''])[1], mo=!!(UI.svOpen&&UI.svOpen['s'+n])||slotPromptCurrent('overAsk')?.n===n;
    const warning=warned===n?`<div class="note" role="alert" data-slot-warning="${n}">${esc(UI.slotMsg)}</div>`:'';
    const info=s&&s.nobody?`${esc(s.name||'')} · <b class="bad">저장 본문이 사라져 불러올 수 없습니다.</b>${hq('삭제하거나 덮어 저장할 수 있습니다.','슬롯 '+n)}`:s?`${esc(s.name||'')} · ${esc(s.date||s.y+'년')}${s.at?` · <span class="slot-at">${slotAtTxt(s.at)} 저장</span>`:''}${s.lock?' · <b>보관</b>':''}${s.over?' · 경질됨':''}${s.fail?` · <b class="bad">마지막 저장 실패</b>${hq('⋯ › 파일로 내보내기로 백업하세요.','저장 실패')}`:''} · ${slotSize(n)}KB`:'비어 있음';
    const rpPanel=UI.rpSlot===n&&typeof rpSlotHtml==='function'?rpSlotHtml(n):'';
    return `${warning}<div class="slot${start?' save-slot':''} ${cur?'on':''}"${open?` data-continue-slot="${n}"`:''}><div><b>슬롯 ${n}${cur?' · 진행 중':''}</b><div class="small muted">${info}</div></div>
      <div class="row slot-act">${primary}${rest.length?`<details class="slot-more" data-sv="s${n}"${mo?' open':''}><summary aria-label="슬롯 ${n} 다른 작업" title="다른 작업">⋯</summary><div class="slot-menu">${rest.map(x=>x[1]).join('')}</div></details>`:''}</div></div>${rpPanel}`; }).join('');
  const filled=SLOT_IDS.filter(n=>sv(n)).length;
  return `<section class="card sv-slots"><div class="row between"><h2 class="sec">저장 슬롯${hq(`저장은 이 기기·이 브라우저에만 남습니다. 브라우저 데이터를 지우면 사라지니 가끔 ⋯ › 파일로 내보내기로 백업하세요. 다른 기기에서 이어 하려면 Google 로그인이나 기기 옮기기 코드를 쓰세요. 슬롯은 ${SLOTS}개까지이고, 기본 저장 공간(보통 5MB 안팎)이 차면 진행 중이 아닌 슬롯부터 브라우저의 보조 저장소(IndexedDB)로 옮겨 계속 저장합니다.`,'저장 슬롯')}</h2><span class="small muted">${filled}/${SLOTS} 사용 · 약 ${(used/1024).toFixed(1)}MB</span></div><div class="slots">${rows}</div>${filled+1<SLOTS?`<button class="btn small" data-a="slotAll">${UI.slotAll?'빈 슬롯 숨기기':'빈 슬롯 모두 보기'}</button>`:''}${UI.slotMsg&&!warned?`<div class="note">${esc(UI.slotMsg)}</div>`:''}${SAVE_ERR?`<div class="note bad">${esc(SAVE_ERR)}</div>`:''}</section>`; }
/* 12-16 owner: 고급 fold (closed by default) — file/code import, code export, restore-point mode, legacy link codes, cloud slot list, transfer code when signed in. Same action names and ids as before. Opens itself while a code or a one-time recovery code is showing. */
function saveAdvCard(){ const cl=typeof CL==='object'&&CL?CL:null, web=typeof xfAvail==='function'&&xfAvail();
  const xfHere=web&&typeof dvXfInAdv==='function'&&dvXfInAdv(), xf=typeof XF==='object'&&XF?XF:null;
  const op=!!(UI.expCode||UI.impMsg||UI.svOpen&&UI.svOpen.adv||cl&&(cl.link||cl.rec)||xfHere&&xf&&(xf.out||xf.inData||xf.msg));
  const file=`<div class="sv-adv-s"><h3 class="small"><b>파일·코드</b>${hq('내보낸 파일이나 코드로 저장을 불러옵니다. 처음 화면에서는 빈 슬롯에 넣고, 게임 중에는 지금 슬롯에 덮어씁니다. 코드 만들기는 지금 게임을 긴 글자로 바꿔 메모장 등에 보관하게 합니다.','파일·코드')}</h3>
  <div class="row"><label class="btn small">파일 불러오기<input type="file" accept=".txt,.json" data-a="impFile" style="display:none"></label>${G?'<button class="btn small" data-a="expCode">코드 만들기</button>':''}</div>
  ${UI.expCode?`<textarea class="code" id="expCodeBox" readonly>${UI.expCode}</textarea><div class="row"><button class="btn small" data-a="expCopy">코드 복사하기</button><span class="small muted">${Math.round(UI.expCode.length/1024)}KB</span></div>`:''}
  <textarea class="code" id="impCode" placeholder="코드 붙여넣기"></textarea>
  <div class="row"><button class="btn small" data-a="impPaste">붙여넣기</button><button class="btn small" data-a="impCode">코드로 불러오기</button></div>
  ${UI.impMsg?`<div class="note">${esc(UI.impMsg)}</div>`:''}</div>`;
  const rp=typeof rpModeHtml==='function'?rpModeHtml():'', cloud=web&&typeof clAdvHtml==='function'?clAdvHtml():'';
  const move=xfHere&&typeof transferCard==='function'?`<div class="sv-adv-s"><h3 class="small"><b>기기 옮기기 코드</b></h3>${transferCard()}</div>`:'';
  return `<section class="card sv-adv-card"><details class="sv-fold sv-adv" data-sv="adv"${op?' open':''}><summary>고급</summary>${file}${rp}${cloud}${move}</details></section>`; }
/* remember which save-screen folds are open across re-renders */
if(typeof document!=='undefined'&&!globalThis._svFold){ globalThis._svFold=1; document.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.matches&&d.matches('details[data-sv]')){ UI.svOpen=UI.svOpen||{}; UI.svOpen[d.dataset.sv]=d.open;
  /* Slot '⋯' menus: one open at a time (cafe 12-12 마스터쉐프: several menus stayed open) */
  if(d.open&&d.matches('.slot-more'))for(const o of document.querySelectorAll('details.slot-more[open]'))if(o!==d){ o.open=false; UI.svOpen[o.dataset.sv]=false; } } },true);
  /* Close slot menus on an outside click, and after a menu action (the overwrite confirm step stays open through UI.overAsk) */
  document.addEventListener('click',e=>{ const t=e.target, inMenu=t&&t.closest&&t.closest('details.slot-more'); for(const o of document.querySelectorAll('details.slot-more[open]')){ const act=inMenu===o&&t.closest('.slot-menu [data-a]')&&!t.closest('input'); if(inMenu!==o||act){ UI.svOpen=UI.svOpen||{}; UI.svOpen[o.dataset.sv]=false; if(inMenu!==o)o.open=false; } } },true); }
/* 가져올 세이브 검사: 게임이 바로 읽는 필수 항목이 없으면 아무것도 바꾸기 전에 거절한다(검수 11-09: 시즌 기록·사용자 구단이 빠진 백업이 정상 세이브를 덮어씀) */
function saveCalendarCheck(g){
  const y=g.year, year=d=>Number.isSafeInteger(d)?dobj(d).y:NaN, date=d=>year(d)===y;
  const extended=year(g.cal.end)===y+1&&(date(g.cal.end0)||date(g.cal.rE0));
  const pending=!!g.ps&&typeof g.ps==='object'&&!Array.isArray(g.ps)&&!(g.last&&g.last.y>=y)||extended&&((Array.isArray(g.makeup)?g.makeup:[]).some(x=>x&&x.y===y)||Object.entries(g.cal.sched).some(([d,L])=>+d>=g.day&&L.length));
  if(!Number.isInteger(y)||!(date(g.day)||year(g.day)===y+1&&pending)||g.cal.y!=null&&g.cal.y!==y||g.sea.y!=null&&g.sea.y!==y)return '날짜·시즌 연도';
  for(const k of ['open','asg','end0','rE0','draft','camp','campEnd','exh'])if(g.cal[k]!=null&&!date(g.cal[k]))return '날짜·일정';
  if(g.cal.end!=null&&!date(g.cal.end)&&!extended)return '날짜·일정';
  if(g.cal.open!=null&&g.cal.end!=null&&g.cal.open>g.cal.end)return '일정 기간';
  for(const [key,L] of Object.entries(g.cal.sched)){
    const d=Number(key); if(!/^-?\d+$/.test(key)||String(d)!==key||!(date(d)||extended&&year(d)===y+1)||g.cal.open!=null&&d<g.cal.open||g.cal.end!=null&&d>g.cal.end)return '일정 날짜';
    const clubs=new Map(), pairs=new Map();
    for(const [h,a] of L){
      if(h===a)return '자기 구단 대진';
      const p=h+':'+a, n=(pairs.get(p)||0)+1; if(n>2)return '하루 경기 수'; pairs.set(p,n);
      for(const t of [h,a]){if(clubs.has(t)&&clubs.get(t)!==p)return '같은 날 중복 대진';clubs.set(t,p);}
    }
  }
  return '';
}
function saveCheck(g){ const o=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  if(!o(g)||g.ver!==4)return '저장 형식';
  if(!Array.isArray(g.teams)||!g.teams.length||!g.teams.every((t,i)=>o(t)&&t.id===i))return '구단 정보'; /* 구단은 번호 순서로 찾는다(G.teams[id]): 순서가 바뀌면 다른 구단을 고른다(검수 11-09zr #12) */
  if(!o(g.players)||!Object.keys(g.players).length)return '선수 정보';
  if(!o(g.cal)||!Number.isFinite(g.day)||!Number.isFinite(g.year))return '날짜·일정';
  { const T=g.teams.length, S=g.cal.sched; if(!o(S)||!Object.keys(S).length||!Object.values(S).every(d=>Array.isArray(d)&&d.every(x=>Array.isArray(x)&&x.length===2&&x.every(t=>Number.isInteger(t)&&t>=0&&t<T))))return '일정표'; }
  if(!g.teams.some(t=>t.id===g.user))return '사용자 구단';
  if(!o(g.sea)||!Array.isArray(g.sea.rec)||g.sea.rec.length!==g.teams.length||!g.sea.rec.every(r=>o(r)&&Number.isFinite(r.w)&&Number.isFinite(r.l)))return '시즌 기록'; /* 상대 구단 전적이 빠져도 경기·순위 계산에서 오류(검수 11-09zr #12) */
  { const bad=saveCalendarCheck(g); if(bad)return bad; }
  if(g.games!=null&&!Array.isArray(g.games))return '경기 기록';
  try{ rdgCheck(g); }catch(e){} /* 이주 전 원본의 능력치 지문이 다르면 게임 밖에서 고친 파일: 편집됨(22d_edited). 저장을 막지는 않는다 */
  return ''; }
/* 세이브가 바뀌면(G 객체가 달라지면) 이전 게임에서 하던 화면 상태를 비운다(검수 11-09: 백업 코드·훈련 대기·드래프트 타이머·비교 목록이 다른 세이브에 남음) */
/* 슬롯 전환·백업 가져오기·새로고침의 공통 지점(render·저장 직전 prepG가 부른다): 중계 위치·경기 전 사본·경기 요약·소식함 돌아가기·확인 절차·동석 자동 열기도 이전 게임 것을 버린다(검수 11-09zzc #1·#2·#21·#28·#29·#30) */
let _uiG; function uiSaveSync(){
  if(typeof edrWindowSync==='function')edrWindowSync(_uiG!==G);
  if(_uiG===G)return; if(typeof foreign26Prepare==='function')foreign26Prepare(G,!!UI.photo26Fresh); _uiG=G; UI.globalSearch=null; UI.globalSearchEpoch=(UI.globalSearchEpoch||0)+1; UI.pEdit=null;UI.pEditD=null;UI.pEditErr=''; if(typeof pEditScope==='function')pEditScope(); UI.ovCardTrail=null; if(typeof ulGameSwitch==='function')ulGameSwitch(); /* 래더·대회 화면 상태도 게임마다(외부 검수 11-17 P1) */ UI.peopleBrowse=null;UI.expCode=null; UI.trnPend={}; UI.trnApplyMsg=''; UI.trnMsg=null; UI.pcmp=[]; if(UI.dl&&UI.dl.t)clearTimeout(UI.dl.t); UI.dl=null; UI.dlAuto=0;
  if(UI.cast||UI.castRet){ try{ CT.tok++; CT.run=false; }catch(e){} } UI.cast=null; UI.castRet=null; UI._castHold=0; UI.cwAfter=null; UI.cwAuto=null; UI.cw=null; UI.game=null; UI.sheet=null; UI.posSheet=null; UI.fromMail=null; UI._ibJumpSig=null; UI._spoilD=null; try{ SPOIL_SNAP=null; }catch(e){}
  UI.trade={tid:null,give:[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'}; UI.findM=null; UI.findT=null; UI._mkt=null; UI._tsug=null; UI._tsugK=null; UI._find=null; UI._rec=null; UI.gmRes=null; UI.deskMsg=null; UI.deskOk=null; /* 트레이드 작업안은 그 게임 것: 새 게임·다른 슬롯에서 옛 상대 구단(이제 우리 구단일 수 있음)·선수 번호가 남아 트레이드 화면이 그려지지 않았다(제보 11-15: 새로 시작 뒤 트레이드 버튼 무반응) */
  for(const k of ['obsSel','obsPos','obsPick','obsVis','tripSel','clubInspect','clubExt','clubFrom','amRet','leagueTeam','rosterTeam','faSel','scSel','amP','amSch','person','personMsg','teamSh','offer','ext','talkMsg','confirmRel','personalTarget','personalAgent','personalGmTarget','personalAt','coachStudy','mgrCandidate','entMsg','actRes','actFail','_msgDay','overAsk','delAsk','confLoad','confDrop','calSel','calYM','calTgt'])UI[k]=null; /* 달력에서 고른 날·보던 달·'이 날까지 진행' 목표일도 그 게임 것(374162b5부터 달력을 다시 열 때 고른 날을 지키므로, 다른 게임의 날짜가 남지 않게) */
  if(typeof dropPriorScreenCaches==='function')dropPriorScreenCaches();
  UI.dsCurG=UI.dsCur=UI.dsSel=UI.dsOver=UI.dsOverChart=null;
  UI.dsSaveOn=false;
  // A pending sponsorship authorization and player / game selections belong to the outgoing league.
  for(const k of ['hsal','hsrPlayer','hsrClub','hsrSkill','hsrTopic','hsrPressTopic','hsrReply','hsoAsk','hsoCount','hsoTab','hsoCoach','hsoPro','hsoStudent','hsoSeries','amPledge','amArea','amTrendArea','amTrendSpan','amKind','amPick','amMatchKind','amMatchPick','amInning','amPathYear','amPathKind','amPathPage','amDesk'])UI[k]=null;
  // Player IDs and comparison years belong to the outgoing league.
  if(UI._svCompare){ UI._svCompare=null; UI.analysisY=null; }
  for(const k of Object.keys(UI))if(/Msg2?$/.test(k)&&k!=='impMsg'&&k!=='slotMsg')UI[k]=null;
  UI.fmsg='';UI.fmsg2='';UI.staffMsgs={};UI.readingOpen={};UI.readingScroll={};UI.readingScrollX={};UI._detailStack=[];UI._detailReturn=null;UI._detailKey=null;
  UI.wkres=G&&G.wkHold?Object.assign({},G.wkHold):null; /* 확인 전의 경기 요약 창은 그 세이브 것으로 다시 연다(검수 11-09zzc #20) */
  if(G&&Array.isArray(G.stops)&&Array.isArray(G.mail)){ const M=[...G.mail,...(G._mh||[])]; G.stops=G.stops.filter(x=>!(x&&/^m\d+$/.test(x.id||''))||M.some(m=>m.id===x.id)).map(x=>x&&x.id&&M.find(m=>m.id===x.id)||x); } } /* 저장하면 정지 알림이 원본 소식의 복사본이 된다: 원본으로 다시 잇고, 지워진 소식은 뺀다(검수 11-09zzc #25·#27) */
/* to: 파일을 고른 시점의 대상({title,slot,g}). 읽는 사이 슬롯이 바뀌면 가져오지 않는다(검수 11-09: 다른 슬롯에 덮어씀) */
/* 가져오기·슬롯 확인은 게임 객체와 진행 내용 모두에 귀속한다. 조회는 상태를 바꾸지 않는다. */
/* Each warning belongs to one action, on one screen. A dismissed or
   replaced message must never authorize discarding progress on a later click. */
function slotPromptCurrent(kind){
  const ask=UI[kind];
  return ask&&ask.msg===UI.slotMsg?ask:null;
}
function slotPromptClear(){
  for(const kind of ['confLoad','confDrop','delAsk','overAsk']){
    if(slotPromptCurrent(kind))UI.slotMsg='';
    UI[kind]=null;
  }
}
function slotPrompt(kind,data,msg){
  slotPromptClear();
  const ask=UI[kind]={...data,msg};
  UI.slotMsg=msg;
  // Scroll once after the slot list is redrawn, never after a different action.
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{
    if(slotPromptCurrent(kind)===ask)document.querySelector?.('[data-slot-warning]')?.scrollIntoView({block:'center',inline:'nearest'});
  });
}
function saveActionSource(){ return {g:G,slot:curSlot(),rev:SLOT_REV,title:!!UI.title,j:G?prepG():null}; }
function saveActionSame(s,withRev=true){ return !!s&&s.g===G&&s.slot===curSlot()&&s.title===!!UI.title&&(!withRev||s.rev===SLOT_REV)&&s.j===(G?prepG():null); }
/* 복원은 동기 구간에서만 임시 G로 검증한다. 저장을 기다리는 동안 화면과 G는 원래 게임이다. */
function savePrepareGame(g){ const old=G,stage=_saveGStage; try{_saveGStage=true;G=g;migrateDraft();rdgStampSafe();return {g,data:packJ(JSON.stringify(g)),info:slotInfo()};}finally{G=old;_saveGStage=stage;try{worldReset();syncMinSal();}catch(e){}} }
function saveOpenGame(g,n,m){ const old=G;try{G=old;closeSheets();}finally{G=g;}CUR_SLOT=n;slotRevSync(n,m);delete SLOT_BAD[n];delete SLOT_BAD_AT[n];try{worldReset();syncMinSal();}catch(e){}uiSaveSync();svMark();UI.newSlot=null;UI.newSlotStamp=null;UI.overAsk=null;UI.confLoad=null;UI.title=false;UI.sstep='main';UI.tab='inbox';UI._ibFirst=true; }
async function saveCanLeave(source,key){
 if(G&&!meta().slots[source.slot]?.lock&&!(source.j!=null&&svFp(source.j)===_svJ&&_svN===source.slot&&!SAVE_CONFL)){const ok=await saveCurrentConfirmed();if(!saveActionSame(source,false)){UI.slotMsg='저장을 기다리는 사이 게임이 바뀌어 옮기지 않았습니다.';render();return false;}if(!ok&&!SAVE_CONFL){UI.slotMsg=`지금 게임을 저장하지 못해 옮기지 않았습니다. ${SAVE_ERR||''}`.trim();render();return false;}}
 if(G&&SAVE_CONFL){
   const ask=slotPromptCurrent('confLoad');
   if(!ask||ask.key!==key||!saveActionSame(ask.source)){
     slotPrompt('confLoad',{key,source:saveActionSource()},`열면 이 탭의 미저장 진행(${dstr(G.day)})이 사라집니다. 남기려면 먼저 파일로 내보내세요. 그래도 열려면 한 번 더 누르세요.`);
     render();
     return false;
   }
 }
 slotPromptClear();return true;
}
async function importText(t,to,opt={}){
 if(opt.valid&&!opt.valid())return false;
 let g=null;t=String(t||'').trim().replace(/^\uFEFF/,'');
 if(t[0]==='{'){try{g=JSON.parse(t);}catch(e){}}
 else for(const v of [t,t.replace(/[\r\n\t]/g,''),t.replace(/\s+/g,''),t.replace(/[\r\n\t]/g,'').replace(/ /g,'+')]){try{const j=LZString.decompressFromBase64(v);if(j){g=JSON.parse(j);break;}}catch(e){}}
 try{if(typeof svcOpen==='function')g=svcOpen(g);}catch(e){g=null;} /* 12-12: cloud copies carry the packed column layout (00z_save_pack) */
 const fail=msg=>{UI.impMsg=msg;try{toast(msg,{error:true});}catch(e){}render();return false;};
 if(!g||g.ver!==4||!Array.isArray(g.teams)||!g.players)return fail('저장 파일을 읽지 못했습니다. 게임에서 내보낸 .txt 또는 .json 파일인지 확인해 주세요.');
 const bad=saveCheck(g);if(bad)return fail(`백업의 ${bad}이(가) 없거나 손상돼 가져오지 않았습니다. 기존 세이브와 진행 중인 게임은 그대로입니다.`);
 if(to&&(to.title!==!!UI.title||to.g!==G||(!to.title&&to.slot!==curSlot())||to.rev!=null&&to.rev!==SLOT_REV||to.j!=null&&to.j!==prepG()))return fail('파일을 읽는 사이 슬롯(게임)이 바뀌어 가져오지 않았습니다. 가져올 곳에서 파일을 다시 골라 주세요.');
 const source=saveActionSource(),m0=meta(),pick=SLOT_IDS.includes(opt.slot)?opt.slot:null,empty=!!UI.title||!!(opt.empty||pick),slot=pick||(empty?SLOT_IDS.find(n=>!slotUsed(n,m0)):curSlot());
 if(!slot)return fail('빈 저장 슬롯이 없습니다. 보관할 저장을 내보내고 슬롯을 비운 뒤 불러와 주세요.');
 if(m0.slots[slot]?.lock)return fail(`슬롯 ${slot}은(는) 보관 슬롯이라 바꾸지 않았습니다.`);
 let exp=opt.rev??(empty?revOf(m0,slot):SLOT_REV),expected=Object.prototype.hasOwnProperty.call(opt,'body')?opt.body:sbGet(slot);
 if(revOf(m0,slot)!==exp||Object.prototype.hasOwnProperty.call(opt,'body')&&sbGet(slot)!==expected)return fail(`슬롯 ${slot}이(가) 그사이 다시 저장돼 바꾸지 않았습니다. 다시 비교해 고르세요.`);
 /* 앞서 예약된 저장은 확정까지 기다린다. 그 저장이 올린 판번호만 같은 게임의 대상으로 이어받는다. */
 if(G&&!UI.title&&!m0.slots[source.slot]?.lock){const saved=await saveCurrentConfirmed();if(opt.valid&&!opt.valid())return false;if(!saved&&!SAVE_CONFL)return fail(`지금 게임을 저장하지 못해 가져오지 않았습니다. ${SAVE_ERR||''}`.trim());if(!saveActionSame(source,false))return fail('저장을 기다리는 사이 슬롯(게임)이 바뀌어 가져오지 않았습니다. 다시 골라 주세요.');if(slot===source.slot&&saved){exp=SLOT_REV;expected=sbGet(slot);}}
 if(sbFlag(meta(),slot)&&!await sbRefresh([slot]))return fail(`슬롯 ${slot}의 최신 저장을 읽지 못해 가져오지 않았습니다.`);
 if(opt.valid&&!opt.valid())return false;
 if(!saveActionSame(source,false))return fail('슬롯(게임)이 바뀌어 가져오지 않았습니다. 다시 골라 주세요.');
 // Loading an imported game also closes the current one, even with an empty destination.
 if(G&&SAVE_CONFL&&!opt.progressKept){
   slotPromptClear();
   const accepted=await new Promise(resolve=>saveConfirm({
     subj:'미저장 진행을 닫고 가져올까요?',
     lines:[`다른 탭과 겹쳐 저장되지 않은 진행이 있습니다. · 슬롯 ${source.slot} · ${dstr(G.day)}`],
     warn:`슬롯 ${slot}에 백업을 가져오면 이 탭의 미저장 진행은 사라집니다. 남기려면 취소한 뒤 먼저 파일로 내보내세요.`,
     ok:'진행을 닫고 가져오기',noGo:()=>resolve(false)
   },()=>resolve(true)));
   if(!accepted||opt.valid&&!opt.valid())return false;
   if(!saveActionSame(source))return fail('확인하는 사이 진행이 바뀌어 가져오지 않았습니다. 다시 선택해 주세요.');
 }
 let prepared;try{prepared=savePrepareGame(g);}catch(e){return fail('저장 데이터를 복원하지 못했습니다. 기존 게임은 유지했습니다.');}
 UI.impMsg='저장소에 기록하는 중입니다. 완료될 때까지 기다려 주세요.';render();const liveBeforeWrite=JSON.stringify(G);
 const ok=await writeSlotConfirmed(slot,prepared.data,prepared.info,exp,{replace:true,body:expected,activate:true,...(opt.valid?{valid:opt.valid}:{})});
 if(opt.valid&&!opt.valid())return false;
 if(!ok)return fail(`슬롯 ${slot}에 저장하지 못해 가져오지 않았습니다. 기존 세이브와 진행 중인 게임은 그대로입니다. ${SAVE_ERR||''}`.trim());
 if(source.g!==G||source.slot!==curSlot()||source.title!==!!UI.title||JSON.stringify(G)!==liveBeforeWrite){if(meta().active===slot&&curSlot()!==slot&&slotHas(curSlot()))setActive(curSlot());return fail(`슬롯 ${slot}에는 백업을 저장했지만 진행 중인 게임이 바뀌어 자동으로 열지 않았습니다. 저장 슬롯에서 직접 열어 주세요.`);}
 saveOpenGame(g,slot,meta());UI.tab='home';UI.readingOpen={};UI.readingScroll={};UI.impMsg='불러왔습니다.';render();return true;
}

/* 새 게임 리그 만들기(창단 드래프트·단장 취임 공용). 2025 시즌 144경기를 치르는 buildWorld가 화면 스레드를 PC 11초·휴대폰(CPU 4배 느림) 38초 멈춰
   '새 게임' 뒤 버튼이 안 눌렸다(구단주 11-21). 같은 엔진 코드(worldForPick)를 Worker에서 돌리고, 화면은 그동안 구단·순번을 고를 수 있다.
   Worker를 못 쓰면(file:// 등) 예전처럼 화면 스레드에서 만든다. 만드는 코드·난수 순서는 그대로다. __wbPre/__wbDone: 점검용(같은 씨앗으로 세계 비교) */
function worldDone(W,err,fromJ){ UI.worldBusy=false; UI.worldW=null; if(err){ UI.worldErr=true; } else if(UI.rsStart){ UI.rsStart.original=W; UI.rsStart.originalJ=!!fromJ; UI.worldPct=1; /* roster mode holds UI.world: keep the normal world for the way back */ } else { UI.world=W; UI.worldJ=!!fromJ; UI.worldPct=1; }
  if(UI.sstep==='fopatch'&&UI.patchPayload){if(err)UI.patchMsg='기본 리그를 만들지 못했습니다. 파일을 다시 골라 주세요.'; else patchTitlePreview();}
  const go=UI.gpWait; UI.gpWait=false; if(UI.title){ try{ if(UI.sstep==='prof'&&document.getElementById('gp-name'))gpSync(); }catch(e){} /* 단장 소개에 적던 이름을 다시 그리기 전에 담아 둔다(다 만든 순간 지워지지 않게) */ render(); if(go&&UI.sstep==='prof'&&!err)try{ A.gpStart(); }catch(e){ console.error(e); } } }
function worldPctShow(f){ UI.worldPct=f; if(typeof document==='undefined')return; const pc=Math.max(1,Math.min(99,Math.round(f*100)));
  document.querySelectorAll('[data-wpct]').forEach(el=>{ if(el.dataset.wpct==='bar')el.style.width=pc+'%'; else el.textContent=pc+'%'; }); }
function worldSync(){ UI.worldBusy=true; setTimeout(()=>{ let W=null; try{ W=worldForPick(); }catch(e){ console.error(e); return worldDone(null,true); } worldDone(W); },60); }
function worldWorker(){ try{ if(typeof Worker==='undefined'||typeof URL==='undefined'||!URL.createObjectURL||typeof Blob==='undefined')return false;
    const el=document.getElementById('engine'); if(!el)return false; const urls=[];
    const eng=el.src?new URL(el.src,location.href).href:(()=>{ const u=URL.createObjectURL(new Blob([el.textContent],{type:'text/javascript'})); urls.push(u); return u; })();
    let tn=null; try{ tn=teamNamesPreset(); }catch(e){}
    const src=(typeof window.__wbPre==='string'?window.__wbPre+'\n':'')+'var __TN=null;function teamNamesPreset(){return __TN;}\nimportScripts('+JSON.stringify(eng)+');\n'
      +'onmessage=function(e){ __TN=e.data&&e.data.tn||null; var last=0; try{ var W=worldForPick(function(f){ var n=Date.now(); if(n-last>120){ last=n; postMessage({p:f}); } }); postMessage({j:JSON.stringify(W),nm:_nmSet?Array.from(_nmSet):null,nd:_nmDay,post:typeof __wbPost==="function"?__wbPost():null}); }catch(err){ postMessage({err:String(err&&err.stack||err)}); } };';
    const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'})); urls.push(u); const w=new Worker(u); UI.worldW=w; UI.worldBusy=true;
    const end=()=>{ try{ w.terminate(); }catch(e){} urls.forEach(x=>{ try{ URL.revokeObjectURL(x); }catch(e){} }); };
    w.onmessage=e=>{ if(UI.worldW!==w)return end(); const d=e.data||{}; if(d.p!=null)return worldPctShow(d.p);
      end(); if(d.err!=null||typeof d.j!=='string'){ console.error(d.err); UI.worldW=null; return worldSync(); } /* Worker에서 실패하면 화면 스레드에서 한 번 더 */
      let W=null; try{ W=JSON.parse(d.j); }catch(x){ UI.worldW=null; return worldSync(); } try{ worldReset(); _nmSet=d.nm?new Set(d.nm):null; _nmDay=d.nd??null; }catch(x){} /* 화면 스레드에서 만들 때와 같게: 엔진 캐시를 비우고, 그날 쓴 이름 목록(genName 중복 피하기)은 Worker 것을 이어받는다. 안 하면 취임 때 뽑는 이름·인물이 달라졌다 */
      try{ if(typeof window.__wbDone==='function')window.__wbDone(d.post); }catch(x){} worldDone(W,false,true); };
    w.onerror=ev=>{ try{ ev.preventDefault(); }catch(x){} if(UI.worldW!==w)return; end(); UI.worldW=null; worldSync(); };
    w.postMessage({tn}); return true; }catch(e){ UI.worldW=null; return false; } }
function ensureWorld(){ if(UI.world||UI.worldBusy)return; UI.worldErr=false; UI.worldPct=0; if(!worldWorker())worldSync(); }
/* 저장이 하나도 없는 처음 방문자: 처음 화면에서 미리 만들어 둔다(새 게임을 누를 때쯤이면 끝나 있다). 자동 점검 브라우저(webdriver)는 __wbTitle을 켤 때만 */
function worldEarly(){ try{ if(UI._wbE||UI.world||UI.worldBusy||typeof Worker==='undefined')return; UI._wbE=1; if(navigator.webdriver&&!window.__wbTitle)return; const m=meta(); if(SLOT_IDS.some(n=>slotUsed(n,m)))return; setTimeout(()=>{ if(UI.title&&!UI.world&&!UI.worldBusy)ensureWorld(); },1200); }catch(e){} }
const SLK={C:'포수','1B':'1루','2B':'2루','3B':'3루',SS:'유격',LF:'좌익',CF:'중견',RF:'우익',DH:'지명',SP:'선발',RP:'불펜',P:'투수'};
const G0Y=()=>2026; const eok=v=>`${Math.round(mvAdj(v)/100)}억`;
/* 창단 지명 순번 고르기(구단 고르기 전). 조건은 FD_SLOT(11_founding_draft.js) */
/* 1년차 신인 드래프트 순번(구단주 11-21: 고르게 하니 다 1순위를 골랐다). 창단: 창단 지명 순번의 역순(1순위 → 10순위, 1·2라운드 같은 자리). 취임: 지난 시즌 순위의 역순(KBO 규칙). 모든 구단 같은 규칙 */
function nTeams(){ return (UI.world&&UI.world.teams?UI.world.teams.length:TEAM_DEF.length)||10; }
function dr1Of(k){ return k?nTeams()+1-k:0; }
// Presentation only. Keep the current world, draft choices and career untouched.
let startClassic=false;
try{startClassic=localStorage.getItem('fo-start-view')==='classic';}catch{}
function startViewSwitch(){
  return `<div class="start-view sopt-seg" role="group" aria-label="새 게임 화면 스타일">${['사진형','기존형'].map((label,i)=>`<button data-a="startView" data-v="${i}" class="${startClassic===!!i?'on':''}" aria-pressed="${startClassic===!!i}">${label}</button>`).join('')}</div>`;
}
function startPhoto(id){
  return startClassic?'':`<img class="start-shot" alt="" src="${FO_WALL_ART[id][1]}">`;
}
function fdSlotPick(){ if(typeof FD_SLOT==='undefined')return ''; const cur=UI.fdPk||0, pc=d=>d<0?`${Math.round(-d*100)}% 감액`:d>0?`${Math.round(d*100)}% 증액`:'그대로';
  return `<section class="card fdpk${UI.fdNeed?' need':''}"><h2 class="sec">${startClassic?'② 창단 지명 순번':'창단 지명 순번'}</h2><p class="small">${UI.fdNeed?`<b class="bad">${UI.fdTid!=null&&TEAM_DEF[UI.fdTid]?esc(tshortD(UI.fdTid))+'을(를) 골랐습니다. 이제 ':''}지명 순번(1~10순위)을 고르세요.</b> `:''}${startClassic?`${UI.fdStr?'모든 라운드가 같은 순서입니다: 1R 1→10, 2R 1→10 … 앞 순번 이득이 쌓이므로 순번 조건이 두 배입니다. 앞 순번은 긴축, 뒤 순번은 지원 보너스':'라운드마다 순서가 뒤집힙니다: 1R 1→10, 2R 10→1, 3R 1→10 … 앞 순번은 긴축, 뒤 순번은 지원 보너스'}(${FD_AUST_Y}시즌). 첫 시즌 신인 드래프트는 반대 순서입니다: 창단 1순위 → 신인 ${nTeams()}순위, 창단 ${nTeams()}순위 → 신인 1순위(모든 구단). `:`${UI.fdStr?'매 라운드 같은 순서로 뽑습니다. 지원금 조정 폭도 두 배가 됩니다.':'짝수 라운드에는 순서가 뒤집힙니다. 10순위라면 10번과 11번을 연달아 뽑습니다.'} 앞 순번은 ${FD_AUST_Y}시즌 긴축, 뒤 순번은 추가 지원을 받습니다. 첫해 신인 지명은 창단 순번의 역순입니다. `}${hiI('1순위는 전체 1번을 갖는 대신 2라운드는 맨 끝(전체 20번)입니다. 10순위는 10번과 11번을 연달아 뽑습니다. '+'1~3순위는 구단주가 수익 우선으로 바뀌고 시설·추가 지원 승인 가능성이 낮아집니다. 독립구단(고양)은 모기업 지원이 없어 시작 현금만 달라집니다. 나머지 구단은 예산 여유가 적은 구단부터 남은 자리를 채웁니다.')}</p>
    <div class="chips optrow" role="group" aria-label="지명 방식"><button type="button" data-a="fdStr" data-v="0" class="${UI.fdStr?'':'on'}">지그재그</button><button type="button" data-a="fdStr" data-v="1" class="${UI.fdStr?'on':''}">같은 순서</button></div><div class="chips optrow" role="group">${Object.keys(FD_SLOT).map(k=>`<button type="button" data-a="fdPk" data-v="${k}" class="${+k===cur?'on':''}" aria-pressed="${+k===cur}">${k}순위${startClassic?'':`<small>2R ${UI.fdStr?k:nTeams()+1-k}번</small>`}</button>`).join('')}</div>
    ${cur&&UI.world?(()=>{ const A=fdSlotA(cur,!!UI.fdStr), s0=((UI.world.preview.find(x=>!TEAM_DEF[x.tid].indie)||{}).fin||{}).sup||0, ds=Math.round(s0*A.d), dc=A.cash-4000, sg=v=>v>0?`+${eok(v)}`:v<0?`-${eok(-v)}`:'변화 없음';
      return `<div class="fdpk-now"><b>${cur}순위 선택</b><span>모기업 지원 한도 <b>${eok(s0)} → ${eok(s0+ds)}</b> <em class="${ds<0?'bad':ds>0?'ok':''}">${sg(ds)}</em> · 해마다, ${FD_AUST_Y}시즌</span><span>시작 현금 <b>40억 → ${eok(A.cash)}</b> <em class="${dc<0?'bad':dc>0?'ok':''}">${sg(dc)}</em></span><span>${FD_AUST_Y}시즌 합계 <b class="${ds<0?'bad':ds>0?'ok':''}">${sg(ds*FD_AUST_Y+dc)}</b>${A.strict?' · 구단주 수익 우선':''}</span><span class="fdpk-dr1">1년차 신인 드래프트 <b>${dr1Of(cur)}순위</b> <em>창단 ${cur}순위의 반대 · 1·2라운드 모두</em></span><span class="fdpk-seq">우리 지명: ${[0,1,2,3,4].map(r=>{ const pos=r%2&&!UI.fdStr?11-cur:cur; return `${r+1}R <b>${pos}번째</b>(전체 ${r*10+pos})`; }).join(' · ')} …</span></div>`; })():''}<details class="frule"><summary class="small">순번별 조건 전체</summary><div class="tw"><table><thead><tr><th>순번</th><th>모기업 지원 한도(${FD_AUST_Y}시즌)</th><th>시작 현금</th><th>1년차 신인</th></tr></thead><tbody>${Object.keys(FD_SLOT).map(k=>[k,fdSlotA(k,!!UI.fdStr)]).map(([k,A])=>`<tr${+k===cur?' class="on"':''}><td>${k}순위${A.strict?' · 긴축':''}</td><td>${pc(A.d)}</td><td>${eok(A.cash)}</td><td>${dr1Of(+k)}순위</td></tr>`).join('')}</tbody></table></div></details></section>`; }
function pickTeams(){ if(UI.worldErr)return `<div class="list">${TEAM_DEF.map((d,i)=>`<button class="item wa" data-a="start" data-v="${i}">${badge(i,34,null)}<span class="nm"><b>${tfull(d)}</b></span><span class="rt small muted">선택</span></button>`).join('')}</div>`;
  if(!UI.world){ ensureWorld(); return worldWaitView(); }
  { const SW=UI.world.win&&!UI.patchStart&&!UI.rsStart?UI.world.win:UI.world; if(UI.shuffleS&&UI.shufflePreview?.world!==SW)UI.shufflePreview={world:SW,rows:newGameShufflePreview(SW)}; } /* winter start: the take-mode world */
  const P=[...(UI.shuffleS?UI.shufflePreview.rows:UI.world.previewTake||UI.world.preview)].sort(rsPickOrder); /* 단장 취임: after the real-standings rebalance (worldForPick) */ const OL={win:'성적 우선',profit:'수익 우선',pr:'홍보 우선'};
  const card=x=>{ const d=pickTeam(x.tid); const over=x.pay>x.cap; const mv=x.prev-x.proj; const tight=over||(x.room!=null&&x.room<0);
    return `<div class="tmk${UI.teamOpen?.[x.tid]?' open':''} tp-take" data-v="${x.tid}"><div class="tp-h">${badge(x.tid,38,pickWorld())}<div><b>${esc(tfull(d))}</b><span>${d.indie?'독립구단':'모기업 구단'} · ${d.region}<span class="tp-market">${gl('시장 규모','시장 규모 '+Math.round((x.market??d.market)*100))}</span></span></div>
      ${UI.weakS?`<div class="tp-r lo"><i>예상</i><b>${nTeams()}<em>위</em></b><span>난이도 어려움 · 꼴찌 시작</span></div>`:`<div class="tp-r ${x.proj<=3?'hi':x.proj<=7?'mid':'lo'}"><i>${rsRankLabel('proj')}</i><b>${x.proj}<em>위</em></b><span>난이도 ${x.proj<=3?'쉬움':x.proj<=7?'보통':'어려움'} · ${x.mode}</span></div>`}</div>
      <div class="tp-g"><span><i>${rsRankLabel('prev')}</i><b>${x.prev}위 · ${x.w}승 ${x.l}패</b>${mv?`<em class="${mv<0?'dn':'up'}">${mv>0?'▲':'▼'}${Math.abs(mv)}</em>`:''}</span><span><i>구단주</i><b>${OL[x.owner]}</b></span><span><i>시작 자금·시설</i><b>${eok(x.cash??mktCash(x.tid))} · ${(x.market??d.market)>=1.15?'개발된 구장·시설':(x.market??d.market)<=.9||d.indie?'낡은 구장·시설':'보통'}</b></span>
        <span><i>강점</i><b>${x.best.map(([k,r])=>`${SLK[k]} ${r}위`).join(' · ')}</b></span><span><i>약점</i><b class="wk">${x.worst.map(([k,r])=>`${SLK[k]} ${r}위`).join(' · ')}</b></span>
        <span><i>간판</i><b>${x.top.map(p=>`${esc(p.name)}(${p.pos} ${dv(p.o)})`).join(', ')}</b></span><span><i>연봉 총액</i><b class="${over?'wk':''}">${money(x.pay)} / 캡 ${money(x.cap)}${over?' 초과':''}</b></span><span><i>첫해 예산 여유</i><b class="${tight?'wk':''}">${x.room==null?'-':x.room<0?`지원 한도 ${money(-x.room)} 초과`:`여유 ${money(x.room)}`}</b></span></div>
      ${clubLorePreview(x.tid)}<div class="tp-t">${tight?'<span class="pill bad">재정 압박 구단</span>':''}<span class="pill" title="${rsDraftHint(x)}">1년차 신인 ${rsDraftRank(x)}순위</span>${[x.age<=27.8?'젊은 선수단':x.age>=28.8?'노장 위주':'', x.young?`24세 이하 1군급 ${x.young}명`:'', x.vets>=2?`33세 이상 주전급 ${x.vets}명`:'', x.faSoon?`FA 앞둔 주전 ${x.faSoon}명`:'', d.indie?'모기업 지원 없음':''].filter(Boolean).map(t=>`<span class="pill">${t}</span>`).join('')}</div><div class="tp-actions"><button class="lnk tp-more" data-a="tpOpen" data-v="${x.tid}" aria-expanded="${!!UI.teamOpen?.[x.tid]}">${UI.teamOpen?.[x.tid]?'접기':'자세히'}</button><button class="btn small" data-a="tpSquad" data-v="${x.tid}">선수단 보기</button><button class="btn small primary" data-a="start" data-v="${x.tid}">이 구단 선택</button></div></div>`; };
  if(UI.smode==='fd'){ const OLV={win:'성적 우선',profit:'수익 우선',pr:'홍보 우선'};
    /* 고른 지명 순번의 조건(지원 한도 증감·시작 현금)을 구단 카드 숫자에 바로 반영한다 */
    const fdAdj=x=>{ const f=x.fin||{}, A=UI.fdPk&&typeof FD_SLOT!=='undefined'?fdSlotA(UI.fdPk,!!UI.fdStr):null; if(!A)return f; const ds=TEAM_DEF[x.tid].indie?0:Math.round((f.sup||0)*A.d); return {...f,sup:(f.sup||0)+ds,avail:(f.avail||0)+ds,cash:A.cash}; };
    const P2=[...UI.world.preview].sort((a,b)=>(fdAdj(b).avail||0)-(fdAdj(a).avail||0));
    const fcard=x=>{ const d=TEAM_DEF[x.tid]; const f=fdAdj(x); const ri=P2.indexOf(x), ok=ri<3, mid=ri<7; /* 난이도는 10개 구단 안에서 자금 여유 순위로(모두 캡을 넘겨 다 '쉬움'으로 보이던 문제) */ const age=G0Y()-(STAD_BUILT[x.tid]||2000);
      return `<div class="tmk${UI.teamOpen?.[x.tid]?' open':''}${UI.fdTid===x.tid?' sel':''}" role="button" tabindex="0" data-a="start" data-v="${x.tid}">${UI.fdTid===x.tid?'<em class="tp-sel">선택한 구단</em>':''}<div class="tp-h">${badge(x.tid,38,pickWorld())}<div><b>${tfull(d)}</b><span>${d.indie?'독립구단':'모기업 구단'} · ${d.region} · ${gl('시장 규모')} ${Math.round(d.market*100)}</span></div>
        <div class="tp-r tp-rf ${ok?'hi':mid?'mid':'lo'}"><i>샐러리캡 대비 여유</i><b>${(f.avail||0)>=(f.cap||0)?'+':'-'}${eok(Math.abs((f.avail||0)-(f.cap||0)))}</b><span>연봉 예산 ${eok(Math.max(0,f.avail||0))} · 자금 ${ri+1}위</span></div></div>
        <p class="tp-sum">${(()=>{ return [ok?'자금 넉넉':mid?'자금 보통':'자금 빠듯', d.market>=1.15?'큰 시장':d.market<=.9?'작은 시장':'', d.indie?'모기업 없음':OLV[x.owner]+' 구단주'].filter(Boolean).join(' · '); })()}</p>
        <div class="tp-g"><span><i>구단주</i><b>${esc(x.ownN||'')} 구단주 · ${OLV[x.owner]}</b></span><span><i>예상 수입</i><b>${eok(f.I||0)}</b></span>
          <span><i>모기업 지원 한도</i><b class="${d.indie?'wk':''}">${d.indie?'없음':eok(f.sup||0)}</b></span><span><i>선수 연봉 외 지출</i><b>${eok(f.other||0)}</b></span>
          <span><i>보유 현금</i><b>${eok(f.cash||0)}</b></span><span><i>홈구장</i><b>${(STAD_NM&&STAD_NM[x.tid])?esc(STAD_NM[x.tid])+' · ':''}${(STAD_CAP[x.tid]||0).toLocaleString()}석 · ${age}년 된 구장</b></span></div>${typeof uniRow==='function'?`<div class="tp-uni">${uniRow(x.tid,{sz:64})}</div>`:''}
        <div class="tp-t">${d.indie?'<span class="pill">모기업 지원 없음</span>':''}<button class="lnk tp-more" data-a="tpOpen" data-v="${x.tid}" aria-expanded="${!!UI.teamOpen?.[x.tid]}">${UI.teamOpen?.[x.tid]?'접기':'자세히'}</button><button class="btn small" data-a="start" data-v="${x.tid}">${UI.fdTid===x.tid?'선택됨':'이 구단 선택'}</button></div></div>`; };
    return `${fdSetSteps()}<p class="small muted">선수는 드래프트로 새로 뽑으므로 전력은 같은 출발선입니다. 구단마다 다른 것은 시장 크기와 구장(입장·광고 수입)이고, 고양은 모기업 지원이 없습니다. 카드의 돈은 고른 순번 조건을 반영한 값입니다. 구단과 순번은 어느 쪽을 먼저 골라도 됩니다.</p>${fdSlotPick()}<details class="frule"><summary class="small">예산 여유와 지명 순서 설명</summary><p class="small muted">우리 순번은 위에서 고르고, 나머지 구단은 예산 여유가 적은 구단부터 남은 자리를 채웁니다. ${UI.fdStr?'매 라운드 같은 순서로 뽑습니다.':'라운드마다 순서가 뒤집힙니다.'} 예산 여유는 예상 수입과 모기업 지원 한도에서 선수 연봉 외 지출을 뺀 값으로, 국내 선수 연봉에 쓸 수 있는 돈입니다. 큰 숫자는 샐러리캡(${eok((P2[0]&&P2[0].fin&&P2[0].fin.cap)||0)})까지 채웠을 때 남거나 모자라는 돈입니다. 예산 여유는 모기업 지원을 한도까지 받는다고 가정한 최대치입니다. 창단 뒤 화면 위 <b>예산 여유</b>는 구단주가 정한 지원 목표 기준이라 이보다 훨씬 작게 나옵니다.</p></details>
    ${typeof clubCmpTable==='function'?clubCmpTable(P2,true,fdAdj):''}<div class="tpg cmp">${P2.map(fcard).join('')}</div><div class="row" style="margin-top:10px"><button class="btn" data-a="reroll">다른 리그로 다시 만들기</button></div>${fdGoBar()}`; }
  return `${takeSteps()}${UI.rsStart?rsPickIntro():`<p class="small muted">구단마다 전력이 달라 난이도가 다릅니다(예상 1~3위 쉬움, 4~7위 보통, 8~10위 어려움). ${UI.world&&UI.world.win&&!UI.patchStart?"지난 시즌 한국시리즈가 끝난 직후 취임해 11월 스토브리그부터 시작합니다. 감독과 외국인 선수는 그대로 이어받고, 재계약 여부는 겨울에 정합니다. ":"외국인 선수와 감독은 취임 후 새로 데려옵니다. "}${!UI.rsStart&&!UI.shuffleS&&UI.world&&UI.world.previewTake?"전력은 실제 지난 시즌 순위를 따릅니다(우승팀이 가장 강하고 최하위 팀이 가장 약하게). ":""}${hiI('예상 순위는 전력분석팀 추정치로, 비슷한 수준의 외국인 선수를 데려온다고 보고 계산했습니다.')}</p>`}
    ${UI.patchStart||UI.rsStart?'':weakPick()+freePickRow()}<button ${UI.patchStart||UI.rsStart?'hidden':''} type="button" class="btn small${UI.shuffleS?' primary':''}" data-a="shuffleS" aria-pressed="${!!UI.shuffleS}">구단 순위·시장 무작위</button>${typeof clubCmpTable==='function'?clubCmpTable(P,false,x=>x.fin||{}):''}<div class="tpg cmp">${P.map(card).join('')}</div><div ${UI.patchStart||UI.rsStart?'hidden':''} class="row" style="margin-top:10px"><button class="btn" data-a="reroll">다른 리그로 다시 만들기</button><span class="small muted">선수단은 새 게임마다 무작위로 만들어집니다.</span></div>`; }
/* 시작 순서 표시(구단주 11-21: 순번을 먼저 안 고르면 구단을 눌러도 아무 일이 없는 것 같았다). 구단·순번은 어느 쪽을 먼저 골라도 되고, 둘 다 고르면 '다음'이 켜진다 */
function tshortD(tid){ const d=TEAM_DEF[tid]; return d?tfull(d):''; }
function fdSetSteps(){ const t=UI.fdTid, k=UI.fdPk||0, S=[['① 구단',t!=null&&TEAM_DEF[t]?tshortD(t):'카드에서 고르기',t!=null],['② 지명 순번',k?`${k}순위 · 신인 ${dr1Of(k)}순위`:'1~10순위 고르기',!!k],['③ 단장 소개','이름 정하고 시작',false]];
  if(!startClassic){
    S[0][0]='② 구단'; S[1][0]='① 지명 순번';
    [S[0],S[1]]=[S[1],S[0]];
  }
  const on=S.findIndex(x=>!x[2]); return `<ol class="fdset" aria-label="창단 준비 순서">${S.map((x,i)=>`<li class="${x[2]?'done':i===on?'on':''}"><b>${x[0]}</b><span>${esc(x[1])}</span></li>`).join('')}</ol>`; }
function fdGoWhy(){ const t=UI.fdTid!=null&&TEAM_DEF[UI.fdTid], k=UI.fdPk; return !t&&!k?'구단과 지명 순번을 고르면 켜집니다':!t?'구단 카드를 눌러 고르세요':!k?'② 지명 순번(1~10순위)을 고르세요':''; }
function fdGoBar(){ const why=fdGoWhy(); return `<div class="fdgo" role="region" aria-label="다음 단계"><span class="fdgo-s">${UI.fdTid!=null&&TEAM_DEF[UI.fdTid]?`${badge(UI.fdTid,18)} <b>${esc(tshortD(UI.fdTid))}</b>`:'<b>구단 미선택</b>'} · <b>${UI.fdPk?UI.fdPk+'순위':'순번 미선택'}</b></span><button class="btn primary fdgo-b${why?' off':''}" data-a="fdGo" aria-disabled="${!!why}">다음: 단장 소개</button>${why?`<span class="fdgo-why small">${why}</span>`:''}</div>`; }
/* 꼴찌팀으로 시작(카페 건의, 구단주 11-27): 단장 취임에서만. 고른 구단이 주축을 내주고 리그 최약체로 시작한다(엔진 weakStartApply) */
function weakPick(){ const on=!!UI.weakS; return `<div class="wkpick" role="group" aria-label="출발 전력"><div class="chips optrow"><button type="button" data-a="weakS" data-v="0" class="${on?'':'on'}" aria-pressed="${!on}">지금 선수단 그대로</button><button type="button" data-a="weakS" data-v="1" class="${on?'on':''}" aria-pressed="${on}">꼴찌팀으로 시작</button></div><p class="small muted">${on?`고른 구단이 지난겨울 주축 선수를 다른 구단에 내주고 그보다 약한 선수를 받은 상태로 시작합니다. 리그 최약체(예상 ${nTeams()}위) 전력이고 구단 인기·팬 여론·시작 자금도 낮습니다. 구단주는 당장 성적보다 재건을 봅니다. 카드의 간판·강점은 정리 전 선수단 기준입니다.`:'고른 구단의 지금 전력 그대로 시작합니다. 꼴찌팀으로 시작하면 어느 구단이든 리그 최약체에서 출발합니다.'}</p></div>`; }
function takeSteps(){ return `<ol class="fdset" aria-label="취임 순서"><li class="on"><b>① 구단</b><span>선수단을 보고 구단 선택</span></li><li><b>② 단장 소개</b><span>이름 정하고 시작</span></li></ol>`; }
/* 리그를 만드는 동안(Worker): 구단 카드(.tmk-wait, 완성 카드 .tmk와 구분)는 기본 정보만 보이고 바로 누를 수 있다. 창단은 순번도 먼저 고를 수 있다. 숫자는 다 만들면 채워진다 */
function worldWaitView(){ const fd=UI.smode!=='take', pc=Math.max(1,Math.min(99,Math.round((UI.worldPct||0)*100)));
  const card=(d,i)=>`<div class="tmk-wait${fd&&UI.fdTid===i?' sel':''}${fd?'':' tp-take'}" ${fd?'role="button" tabindex="0" data-a="start"':''} data-v="${i}" >${fd&&UI.fdTid===i?'<em class="tp-sel">선택한 구단</em>':''}<div class="tp-h">${badge(i,38)}<div><b>${tfull(d)}</b><span>${d.indie?'독립구단':'모기업 구단'} · ${d.region} · ${gl('시장 규모')} ${Math.round((d.market||1)*100)}</span></div></div><p class="tp-sum muted">${fd?'예산 여유 계산 중…':'선수단·예상 순위 준비 중…'}</p>${fd?'':clubLorePreview(i)}<div class="tp-t"><button class="btn small" data-a="start" data-v="${i}">${fd&&UI.fdTid===i?'선택됨':'이 구단 선택'}</button></div></div>`;
  return `${fd?fdSetSteps():takeSteps()}<div class="worldload wl-run" role="status"><span class="spin"></span><div><p>리그를 만드는 중입니다 <b data-wpct="txt">${pc}%</b>. 기다리지 않고 ${fd?'구단과 순번을':'구단을'} 먼저 골라도 됩니다. ${fd?'예산':'전력'} 숫자는 다 만들면 나옵니다.</p><i class="wl-bar"><b data-wpct="bar" style="width:${pc}%"></b></i></div></div>
    ${fd?fdSlotPick():weakPick()}<div class="tpg cmp">${TEAM_DEF.map(card).join('')}</div>${fd?fdGoBar():''}`; }
function inFrame(){ try{ return window.self!==window.top; }catch(e){ return true; } }
/* 백업 권유: 다른 사이트 안(itch 등)에서 실행 중이면, 마지막 백업(파일·코드 내보내기)에서 게임 날짜로 60일이 지날 때마다 상단에 띄운다. '나중에'는 30일 뒤 */
function needBackup(){ try{ if(!G||!inFrame())return false; if(G.bkAt==null){ G.bkAt=G.day; return false; } return G.day-G.bkAt>=60; }catch(e){ return false; } }
/* 아이폰·아이패드(새 아이패드는 Mac으로 표시되므로 터치 여부로 구분) */
function isIOS(){ try{ const u=navigator.userAgent||''; return /iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1); }catch(e){ return false; } }
const NOT_AFFIL='이 게임은 가상의 프로야구 단장 시뮬레이션입니다. 실제 프로야구 리그·구단·선수·스폰서와 관련이 없으며 승인이나 후원을 받지 않았습니다. 구단·선수·인물은 모두 가상입니다.';
/* 서드파티 고지. 전문은 docs/licenses/*.txt — 단일 HTML은 빌드가 #lic-text 템플릿으로 싣고, 사이트판은 licenses/ 파일로 올린다(tools/build.cjs·build-site.cjs) */
const CREDITS=[['faces.js (ZenGM)','Apache License 2.0, 이 게임에 맞게 수정한 사본','선수 얼굴'],['lz-string (pieroxy)','MIT','저장 압축'],['fflate (Arjun Barrett)','MIT','저장 압축'],
  ['three.js','MIT','3D 중계'],['Claudeball (Taylor Beeston)','MIT','3D 선수·구장 모델과 애니메이션. 인체 메시·머리카락·피부 텍스처는 MakeHuman/MPFB2 에셋(CC0), 재질은 ambientCG(CC0), 애니메이션은 원작 자체 제작'],['CMU Graphics Lab Motion Capture Database','재배포 허가 불필요(CMU 안내)','번트 동작. The data used in this project was obtained from mocap.cs.cmu.edu.'],['Freesound 녹음 (martinimeniscus, craigsmith, Douglas711, ShangusBurger)','CC0','중계 타격음·미트·관중 웅성임·탄식·뜬공 반응'],
  ['meshoptimizer (Arseny Kapoulkine)','MIT','3D 모델 압축 해제'],['Basis Universal (Binomial LLC)','Apache License 2.0','3D 텍스처 변환'],['Kenney Sports Pack','CC0','카드 중계 선수 그림'],['Lucide','ISC','아이콘'],
  ['지도','통계청(KOSTAT) 행정구역경계, Natural Earth, 미국 인구조사국(공공 영역)','권역·해외 지도'],['Noto Sans KR, Black Han Sans, Barlow Condensed, Alfa Slab One','SIL Open Font License 1.1','글꼴·배지 글자'],['DejaVu Sans Condensed Bold','Bitstream Vera 라이선스','배지 글자 외곽선']];
const LIC_FILES=['data-sources.txt','facesjs.txt','fflate.txt','fonts.txt','lucide.txt','lz-string.txt','match3d.txt'];
function licBody(){ const t=document.getElementById('lic-text'), s=t&&t.content?t.content.textContent:'';
  return s.trim()?`<pre class="lic-pre">${esc(s)}</pre>`:`<p class="small">${LIC_FILES.map(f=>`<a href="licenses/${f}" target="_blank" rel="noopener">${f}</a>`).join(' · ')}</p>`; }
function creditsLine(noNote){ /* noNote: 바로 위에 비제휴 고지가 이미 보이는 곳(처음 화면 설정) */ return `<details class="credits"${UI.licOpen?' open':''}><summary class="small muted">크레딧·라이선스·개인정보</summary><div class="small muted cr-body">
  ${noNote?'':`<p>${NOT_AFFIL}</p>`}<ul class="cr-list">${CREDITS.map(([n,l,u])=>`<li><b>${n}</b> · ${l}${u?` — ${u}`:''}</li>`).join('')}</ul>
  <p>그 밖의 그림과 게임 코드는 이 게임을 위해 만들었습니다. 선수·스태프·팬 얼굴, 유니폼, 관중석 등 인물 그림은 이미지 생성 도구로 만든 가상 인물입니다.</p>
  ${TELE.ga||TELE.ph?`<p><b>개인정보</b> · ${telePrivacyTxt()}</p>`:''}
  <button class="lnk" data-a="licShow">${UI.licOpen?'라이선스 전문 닫기':'라이선스 전문 보기'}</button>${UI.licOpen?licBody():''}</div></details>`; }
function startScreen(){ const h=startScreen0(); return (UI.sstep||'main')==='main'?saveEmbedBanner()+inappBanner()+h:h; }
function startScreen0(){ const st=UI.sstep||'main'; const m=meta(); const cs=titleResumeSlot(m), live=cs!=null&&slotIsLive(cs,m); /* 다른 탭이 그사이 저장하거나 지운 슬롯은 저장소 기준으로 표시(검수 11-09zr #6) */ /* 이어하기가 실제로 여는 것과 같은 대상을 표시한다(검수 11-09 #8): 이 탭 게임, 충돌 뒤엔 이 탭 슬롯의 최신 저장, 없으면 본문이 남은 슬롯 */
  const act=live?{tid:G.user,name:slotClubName(G)||tfull(G.user),date:dstr(G.day)}:cs!=null?(m.slots[cs]||{name:`슬롯 ${cs}`}):null; const canCont=!!act;
  const abroad=ABROAD_START_ON&&st==='team'&&UI.smode==='take'&&!UI.rsStart&&!UI.patchStart&&ovgmLeague(UI.ovgmLeague);
  const rules=abroad?'해외 리그의 경기 일정, 선수 등록, 트레이드 마감, 지명 절차와 계약 규정은 게임에 맞게 단순화했습니다.':
    '일정 흐름, 샐러리캡, FA 등급과 보상, 외국인 선수 한도, 트레이드 마감, 포스트시즌 배당은 실제 한국 프로야구 규정을 단순화해 반영했습니다.';
  const foot=`<p class="small muted" style="margin-top:14px">${NOT_AFFIL} ${rules}</p>`;
  const back=(v,l)=>`<button class="lnk tsback" data-a="tsGo" data-v="${v}">← ${l}</button>`;
  if(st==='main'){ worldEarly(); const tn=act?.name||(act?.tid!=null&&TEAM_DEF[act.tid]?tfull(TEAM_DEF[act.tid]):''); /* Only legacy slots without a name need the founding club list. */
    return `<main class="fb-title fb-park" aria-label="프런트야구 시작 화면"><div class="fb-board" aria-hidden="true"></div><div class="fb-title-content">
      <div class="fb-brand"><h1 class="fb-wordmark"><span class="fb-sr">프런트야구</span></h1></div>
      <nav class="fb-menu" aria-label="시작 메뉴">
        ${typeof hubInviteButton==='function'?hubInviteButton():''}
        ${canCont?`<button class="fb-button primary" data-a="tsCont" data-v="${cs}"><b>이어하기</b><span>${tn?esc(tn):`슬롯 ${cs}`}${act&&(act.date||act.y)?` · ${esc(act.date||act.y+'년')}`:''}</span></button>`:''}
        <button class="fb-button ${canCont?'':'primary'}" data-a="tsGo" data-v="mode"><b>새 게임</b>${canCont?'':'<span>단장 취임 · 창단 드래프트</span>'}</button>
        <button class="fb-button" data-a="rsMain"><b>로스터 모드</b><span>유저 제작 로스터로 플레이</span></button>
        <button class="fb-button" data-a="tsGo" data-v="slots"><b>불러오기</b><span>이 기기 · 다른 기기</span></button>${LADDER_ON?`<button class="fb-button" data-a="ladOpen"><b>단장 대전</b><span>같은 선수 풀로 구단을 만들어 다른 단장과 겨룹니다</span></button>`:''}
        ${cupEventOn()?CUP_HOF_BTN:''}
        <button class="fb-button" data-a="tsGo" data-v="settings"><b>설정</b></button>
      </nav>${UI.slotMsg?`<div class="note" role="alert">${esc(UI.slotMsg)}</div>`:''}
      ${inFrame()&&isIOS()?`<p class="small ts-warn">Safari에서는 설정의 '파일로 내보내기'로 가끔 백업해 두세요. <a href="${esc(location.href)}" target="_blank" rel="noopener">새 탭에서 열기</a></p>`:''}
      </div><div class="fb-bottom"><footer class="fb-footer"><span>프런트야구 <i>v${GAME_VER}</i></span><button class="lnk" data-a="tsGo" data-v="patch">패치 노트</button><a class="lnk fb-cafe" href="${FEEDBACK_URL}" target="_blank" rel="noopener">공식 카페</a></footer><p class="fb-legal">가상의 리그를 다룬 게임으로, KBO 및 실제 구단·선수와 관련이 없습니다.</p></div></main>`; }
  if(st==='fopatch')return patchTitleView();
  if(st==='roster')return rsTitleView();
  if(st==='rsedit')return rseView();
  if(st==='cuphof')return `<div class="gut"><div class="wrap" style="max-width:760px">${back('main','처음 화면')}<h2 class="ts-h">프런트컵 명예의 전당</h2><section class="card"><p class="small muted">유저 대회 프런트컵의 역대 우승·준우승 팀과 로스터입니다. 참가하지 않았어도 볼 수 있습니다.</p>${cupHofBody()}</section></div></div>`;
  if(st==='account')return `<div class="gut"><div class="wrap" style="max-width:760px">${back('main','처음 화면')}${deviceCard()}${saveAdvCard()}</div></div>`;
  if(st==='settings')return `<div class="gut"><div class="wrap" style="max-width:760px">${back('main','처음 화면')}<h2 class="ts-h">설정</h2>${foSkinCard()}<section class="card"><div class="row between"><h3 class="sec">화면 설명</h3><button class="btn" data-a="help">${helpOn()?'설명 접기':'설명 펼치기'}</button></div><p class="small muted">화면마다 기능 설명을 펼칠지 정합니다. 진행 방식과 구단 설정은 게임 안의 설정에서 바꿀 수 있습니다.</p></section>${deviceCard()}${fullCard()}${teleCard()}${achStartLine()}<section class="card">${foot}${creditsLine(true)}${cupAdminLink()}</section></div></div>`;
  if(st==='cupadmin')return `<div class="gut"><div class="wrap" style="max-width:1400px">${back('settings','설정')}${cupAdminView()}</div></div>`;
  if(st==='ladder')return ladScreen(); /* 단장 대전 구단 만들기(숨김 플래그 LADDER_ON) */
  if(st==='patch')return `<div class="gut"><div class="wrap" style="max-width:760px">${back('main','처음 화면')}${patchCard()}</div></div>`;
  if(st==='slots')return `<div class="gut"><div class="wrap" style="max-width:760px">${back('main','처음 화면')}${slotsCard(true)}${deviceCard()}${saveAdvCard()}</div></div>`;
  if(st==='mode'){ ensureWorld(); const hsL=UI.sLg==='hs'; /* 12-16 league choice: 프로 리그 (default, unchanged cards) or 고교 리그 (school list, 33_hs_dir_view) */
    return `<div class="gut"><div class="wrap ${startClassic?'':'start-gallery'}${hsL?' hs-start':''}" style="max-width:${startClassic?760:940}px">${startViewSwitch()}${back('main','처음 화면')}
    <div class="slg-head"><h2 class="ts-h">${UI.newSlot?`슬롯 ${UI.newSlot} · `:''}${hsL?'어느 학교를 맡을까요':'어떻게 시작할까요'}</h2>${startLgRow()}</div>${hsL?hsStartList():`<div class="mbg mbg3 mbg4">
      <button class="mbig mfd" data-a="smode" data-v="fd">${startPhoto('glove')}<em>추천</em><b>창단 드래프트</b><span>리그 선수 전원을 10개 구단이 새로 뽑습니다. 처음부터 내 팀을 만듭니다.</span></button>
      <button class="mbig" data-a="smode" data-v="take">${startPhoto('office')}<em>바로 시작</em><b>단장 취임</b><span>${startClassic?`지난 시즌이 끝난 뒤 ${ABROAD_START_ON?'국내 또는 해외 구단':'국내 구단'}을 맡습니다. 감독과 코치진을 고르고 트레이드와 계약으로 다음 시즌을 준비합니다.`:`${ABROAD_START_ON?'국내 또는 해외 구단':'국내 구단'}을 맡아 시즌 직후부터 선수단을 꾸립니다.`}</span></button><button class="mbig mscn" data-a="scnMode">${startPhoto('park')}<em>목표가 있는 시작</em><b>시나리오로 시작</b><span>${startClassic?`꼴찌 재건, 모기업 위기, 왕조 지키기 같은 과제를 고릅니다. 정해진 구단과 조건으로 시작해 기한 안에 구단주의 목표를 이룹니다.`:`꼴찌 재건부터 왕조 지키기까지. 과제를 고르고 기한 안에 목표를 이뤄 보세요.`}</span></button>${startClassic?`<div class="mbig mrs mcw" role="group" aria-label="직접 만든 세계로 시작"><em>직접 만든 세계</em><b>파일로 시작</b><span>로스터를 고르거나 에디터 패치를 적용합니다.</span><div class="mcw-act"><button class="btn" data-a="rsOpen">로스터 모드</button><button class="btn" data-a="tsGo" data-v="fopatch">패치 파일</button></div></div>`:`<button class="mbig mrs" data-a="rsOpen">${startPhoto('dugout')}<em>공유 · 제작</em><b>로스터 모드</b><span>게시판에서 바로 시작하거나 내 로스터를 만듭니다.</span></button>`}
    </div>`}<div class="sdiff-row"><span class="sdiff-l">난이도</span><div class="sopt-seg">${[['soft','쉬움'],['norm','보통'],['hard','어려움']].map(([k,l])=>`<button data-a="sdiff" data-v="${k}" class="${(UI.diff||'norm')===k?'on':''}">${l}</button>`).join('')}</div><span class="sdiff-d">${({soft:'돈·트레이드·FA·구단주가 조금 너그럽습니다',norm:'기본 규칙',hard:'돈·트레이드·FA·구단주가 더 까다롭습니다'})[UI.diff||'norm']}</span></div><div class="sdiff-row"><span class="sdiff-l">인구 추세</span><div class="sopt-seg pop4">${['dec','flat','grow','boom'].map(k=>`<button data-a="spop" data-v="${k}" class="${(UI.popTr||'grow')===k?'on':''}">${POP_TR[k].l}</button>`).join('')}</div><span class="sdiff-d">${POP_TR[UI.popTr||'grow'].d}</span></div><div class="sdiff-row"><span class="sdiff-l">스태프 운영 ${hiI(STAFF_OFF_HELP)}</span><div class="sopt-seg">${[['on','켜짐'],['off','끔']].map(([k,l])=>`<button data-a="sstaff" data-v="${k}" class="${(UI.staffOff?'off':'on')===k?'on':''}" aria-pressed="${(UI.staffOff?'off':'on')===k}">${l}</button>`).join('')}</div></div>${foot}</div></div>`; }
  if(st==='scn')return scnPickView();
  if(st==='prof'&&UI.pickT!=null)return ovgmStartPick()?ovgmProfileStart(ovgmStartPick()):hsStartSchool()?hsProfileStart(hsStartSchool()):freeStartLv()?freeProfileStart(freeStartLv()):gpStartView();
  if(UI.smode!=='take')UI.smode='fd'; const fd=UI.smode==='fd';
  return `<div class="gut"><div class="wrap ${fd&&!startClassic?'start-draft':UI.rsStart?'rs-choose':''}" style="max-width:${fd&&!startClassic||UI.rsStart?940:760}px">${fd?startViewSwitch():''}${UI.rsStart?back('roster',UI.rs?.tab==='hub'?'로스터 공유소':'로스터 모드'):back('mode','시작 방식')}
  <h2 class="ts-h">${fd?(startClassic?'창단 드래프트 · 구단과 지명 순번을 고르세요':'창단 드래프트'):UI.rsStart?'맡을 구단을 고르세요':'단장 취임 · 맡을 구단을 고르세요'}</h2>

  ${UI.slotMsg?`<div class="note">${esc(UI.slotMsg)} <button class="lnk" data-a="tsGo" data-v="slots">저장 슬롯 보기</button></div>`:''}${!fd&&!UI.rsStart&&!UI.patchStart?ovgmPickNav():''}<section class="card">${abroad?ovgmPickClubs(UI.ovgmLeague):pickTeams()}</section>${foot}</div></div>`;
}
function gameOverView(){
  return `<div class="card hero"><div class="eyebrow">${G.gameOver.y}시즌 종료</div><h2 class="sec">경질 통보</h2><p>${esc(G.gameOver.msg)}</p>
  <p class="small muted">재임 ${G.history.filter(h=>h.user).length}시즌. 재정 탭에서 시즌별 기록을 볼 수 있습니다.</p>
  <button class="btn primary" data-a="newgame">새 구단 맡기</button></div>`;
}


/* 창단 진행 표시: 구단 선택 → 창단 드래프트 → 시즌 준비 */
function fdSteps(cur){ const S=['구단 선택','드래프트','시즌 준비']; return `<ol class="fdsteps">${S.map((l,i)=>`<li class="${i+1<cur?'done':i+1===cur?'on':''}"><b>${i+1}</b><span>${l}</span></li>`).join('')}</ol>`; }

/* ===== 구단 이름 바꾸기(설정) ===== 기본은 가상 구단. 원하면 별칭·표시 이름·약칭을 직접 바꾼다(연고지는 지역·시장 규칙용이라 고정). '새 게임에도 쓰기'를 켜면 이 브라우저에 저장해 새 게임에도 적용 */
const TN_KEY='fronttime-teamnames';
function teamNamesPreset(){ try{ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null'); return o&&o.on&&Array.isArray(o.L)?o.L:null; }catch(e){ return null; } }
/* Names stay in this game’s unsaved form across selection changes.
   Only the existing Save actions may apply them. */
const cfgNameDrafts=new WeakMap();
function cfgNames(){
  if(!cfgNameDrafts.has(G))cfgNameDrafts.set(G,{});
  return cfgNameDrafts.get(G);
}
if(typeof document!=='undefined')document.addEventListener('input',e=>{
  if(!G||!e.target?.matches?.('input[data-tn],#secNameIn'))return;
  if(e.target.id==='secNameIn')cfgNames().secretary=e.target.value;
  else tnKeep();
});
function secNameCard(){ if(!G)return ''; return `<section class="card"><h2 class="sec">비서 이름</h2><div class="row"><input id="secNameIn" value="${esc(cfgNames().secretary??G.secName??'')}" maxlength="6" placeholder="${esc(SEC_DEF)}" aria-label="비서 이름"><button class="btn" data-a="secSave">저장</button></div>${UI.secMsg?`<p class="small">${esc(UI.secMsg)}</p>`:''}</section>`; }
function teamNameCard(table=false){ if(!G||!G.teams)return '';
  const count=G.teams.length, size=10, pages=table?Math.ceil(count/size):1;
  const page=Math.min(pages-1,cfgNames().page||0);
  const picker=pages>1?`<div class="seg ptabs cfg-team-pages" role="group" aria-label="구단 목록">${Array.from({length:pages},(_,i)=>`<button type="button" data-a="cfgTeamPage" data-v="${i}" aria-pressed="${i===page}" class="${i===page?'on':''}">${i*size+1}~${Math.min((i+1)*size,count)}구단</button>`).join('')}</div>`:'';
  let pre=null; try{ pre=JSON.parse(localStorage.getItem(TN_KEY)||'null'); }catch(e){}
  return `<section class="card"><h2 class="sec">구단 이름·로고 바꾸기${picker}</h2><p class="small muted">기본은 가상 구단입니다. 별칭(10자)을 바꾸거나, 구단 표시 이름(14자, 선택)을 적으면 '연고지 별칭' 대신 그 이름이 화면에 나옵니다. 약칭(6자, 선택)은 순위표처럼 좁은 자리에 쓰고, 비우면 표시 이름의 마지막 낱말을 씁니다. 로고는 구단마다 '로고'를 눌러 상징·색·글자를 고르거나 이미지를 올립니다(색을 바꾸면 그 구단의 화면 강조색도 바뀝니다). 이미 나온 기사·기록의 이름은 바뀌지 않습니다.</p><p class="small tn-note${table?' keep':''}">연고지(도시) ${hq('표시 이름만 바뀝니다. 리그 › 도시·시장의 실제 연고(시장 규모·팬·구장·1차 지명 지역)는 그대로입니다. 실제 연고 이전은 구단이 매각되어 새 운영 주체가 정할 때만 일어납니다.','연고지')}</p>
  <div class="row wrapr"><b>모자 로고</b><div class="seg" role="group" aria-label="모든 구단의 모자 로고">
    ${KIT_CAP_MODES.map(v=>`<button type="button" data-a="lgCapMode" data-v="${v}" aria-pressed="${kitCapMode===v}" class="${kitCapMode===v?'on':''}">${{initial:'알파벳',upload:'등록 로고',auto:'자동 선택'}[v]}</button>`).join('')}
  </div><span class="small muted keep">${{initial:'구단 약칭이나 별칭의 영문 첫 글자를 씁니다.',upload:'모든 구단에서 직접 올린 로고를 우선 사용합니다.',auto:'복잡한 로고는 심벌이나 글자로 바꿉니다.'}[kitCapMode]}</span></div>
  ${table?'<div class="cfg-team-head" aria-hidden="true"><span>구단</span><span>별칭</span><span>표시 이름</span><span>약칭</span><span>로고</span></div>':''}
  <div class="tn-l">${G.teams.map((t,i)=>{ const show=pages===1||Math.floor(i/size)===page; const D=cfgNames().teams?.[t.id]||{}; /* 저장 전 입력값(로고 편집으로 다시 그려도 유지, 외부 검토 11-20) */ return `<div class="tn-r"${show?'':' hidden'}>${badge(t.id,24)}<b class="tn-c" title="기본 이름: ${TEAM_DEF[t.id]?esc(tfull(TEAM_DEF[t.id])):esc(t.city+' '+t.nick)}">${esc(t.city)}</b><input class="tn-n" data-tn="${t.id}" data-k="nick" value="${esc(D.nick??t.nick)}" maxlength="10" aria-label="별칭"><span class="tn-x"><input class="tn-d" data-tn="${t.id}" data-k="disp" value="${esc(D.disp??(t.disp||''))}" maxlength="14" placeholder="${esc(t.city+' '+t.nick)}" aria-label="구단 표시 이름(선택)" title="구단 표시 이름(선택, 14자)"><input class="tn-a" data-tn="${t.id}" data-k="abbr" value="${esc(D.abbr??(t.abbr||''))}" maxlength="6" placeholder="약칭" aria-label="약칭(선택)" title="약칭(선택, 6자): 순위표·일정처럼 좁은 자리"></span><span class="small muted">${TEAM_DEF[t.id]?esc(tfull(TEAM_DEF[t.id])):esc(tfull(t))}</span><button class="tc-i${UI.lgEdit===t.id?' on':''}" data-a="lgOpen" data-v="${t.id}">로고</button></div>${show&&UI.lgEdit===t.id?lgEditor(t):''}`; }).join('')}</div>
  <label class="chk"><input type="checkbox" data-a="tnPre" ${pre&&pre.on?'checked':''}> 새 게임에도 이 이름 쓰기(이 브라우저에 저장)</label>
  <div class="row"><button class="btn" data-a="tnSave">이름 저장</button><button class="btn" data-a="tnReset">기본 이름으로</button></div>${UI.tnMsg?`<p class="small">${esc(UI.tnMsg)}</p>`:''}</section>`; }
/* 로고 편집: 상징(원래 10개 구단 엠블럼 + 별·왕관·배트·산 + 글자), 주색·보조색·바탕색, 글자(3자), 이미지 올리기 */
// Preview the symbol even if a roster patch supplies the current badge.
function lgPrev(t,k){ return badge(t.id,30,{teams:{[t.id]:{...t,logo:{...t.logo,emb:k,img:null}}}}); }
function lgEditor(t){ const P=tpal(t); const L=t.logo||{}; const cur=L.emb||(TEAM_DEF[t.id]||t).nick;
  const kit=kitClothView(kitDomestic(t.id));
  return `<div class="lg-ed"><div class="row wrapr">${badge(t.id,56)}${kitCapArt(kit,72)}<div class="small muted keep">${kit.stitch?.initial?`<b>모자 · ${kit.stitch.letters}</b> `:''}${kit.upload?'구단 배지에 등록한 이미지를 사용합니다. 상징을 고르려면 이미지를 지우세요.':'상징과 색을 바꾸면 구단 배지에 바로 반영됩니다.'}</div></div>
    <div class="lg-emb" role="group" aria-label="상징">${LOGO_EMB.map(k=>`<button class="lg-e${cur===k&&!kit.upload?' on':''}" data-a="lgEmb" data-v="${t.id}:${esc(k)}" title="${esc(k)}">${lgPrev(t,k)}<i>${esc(k)}</i></button>`).join('')}</div>
    <div class="row wrapr lg-col"><label>주색 <input type="color" data-lg="${t.id}:c1" value="${P[0]}"></label><label>보조색 <input type="color" data-lg="${t.id}:c2" value="${P[1]}"></label><label>바탕색 <input type="color" data-lg="${t.id}:c3" value="${P[2]}"></label><label>글자 <input type="text" data-lg="${t.id}:code" value="${esc(L.code||t.code)}" maxlength="3" style="width:4.5em" aria-label="로고 글자"></label>${capTextInput(`data-lgcap="${t.id}" style="width:4.5em"`,t)}</div>${capTextHint()}
    <div class="row wrapr lg-col"><label class="btn">이미지 올리기<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" data-lgimg="${t.id}" hidden></label>${kit.upload?`<button class="btn" data-a="lgImgDel" data-v="${t.id}">이미지 지우기</button>`:''}<button class="btn" data-a="lgReset" data-v="${t.id}">기본 로고로</button></div>
    ${lgPartsRow(t)}
    ${UI.lgMsg?`<p class="small">${esc(UI.lgMsg)}</p>`:''}<p style="font-size:var(--ui-caption)">${PATCH_LOGO_HINT}</p></div>`; }
/* cafe 12-18 (김응삼): optional wordmark (uniform chest) and symbol (cap) beside the logo above, which stays the emblem everywhere else */
const LG_PART_TIP='선택 사항입니다. 위 로고(엠블럼)는 순위표 등 지금 쓰이는 곳에 그대로 씁니다. 워드마크(가로로 긴 구단 글자 로고)는 유니폼 가슴에, 심볼은 모자에 씁니다. 심볼은 모자 로고가 등록 로고·자동 선택일 때 쓰이고, 모자 글자를 적었다면 글자가 먼저입니다. 올리지 않으면 지금처럼 표시합니다. 로스터 사진 ZIP에서는 로고/구단명_워드마크.png, 로고/구단명_심볼.png로 넣습니다.';
function lgPartsRow(t){
  return `<div class="row wrapr lg-col lg-parts">${LOGO_PARTS.map(([k,l])=>{ const u=clubPartSrc(t.id,k);
    return `<span class="lg-part">${u?`<img class="lg-part-${k}" src="${esc(u)}" alt="${esc(l)}">`:''}<label class="btn">${l} 올리기<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" data-lgpart="${t.id}:${k}" hidden></label>${u?`<button class="btn" data-a="lgPartDel" data-v="${t.id}:${k}">${l} 지우기</button>`:''}</span>`; }).join('')}${hq(LG_PART_TIP,'워드마크·심볼')}</div>`; }
function lgPartApply(tid,k,src){ tnKeep(); const r=setTeamLogoPart(tid,k,src), l=logoPartOf(k)?.[1]||'로고'; UI.lgMsg=r||(src?l+'를 바꿨습니다.':l+'를 지웠습니다.'); if(!r)save(); render(); }
function lgPartFile(tid,k,file){
  if(!file)return;
  const world=G, t=G.teams[tid], l=logoPartOf(k)?.[1]||'';
  logoCrop(file,{pair:false,title:(t?tfull(t)+' ':'')+l+' 자르기',done:src=>{ logoPartTrim(src).then(v=>{ if(G===world)lgPartApply(tid,k,v); }); }});
}
/* cafe 12-18: cap lettering (t.capText). Blank = automatic. Shared by 설정, 에디터 리그·구단 이름 */
function capTextInput(attr,t){ return `<label>모자 글자 <input type="text" ${attr} value="${esc(t.capText||'')}" maxlength="2" placeholder="${esc(kitCapAutoText(t))}" autocomplete="off" spellcheck="false" aria-label="모자 글자(영문·숫자 1~2자, 비우면 자동)"></label>`; }
function capTextHint(){ return '<p style="font-size:var(--ui-caption)">모자 글자: 영문·숫자 1~2자(예: DC)를 적으면 모자 로고 방식과 상관없이 선수 사진·중계 화면의 모자에 그 글자를 수놓습니다. 비우면 자동 글자로 돌아갑니다.</p>'; }
function capApply(tid,v){ tnKeep(); const r=setTeamCap(tid,v); UI.lgMsg=r||(capTextClean(v)?'모자 글자를 바꿨습니다.':'모자 글자를 자동으로 되돌렸습니다.'); if(!r){ let on=false; try{ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null'); on=!!(o&&o.on); }catch(e){} if(on)tnStore(true); save(); } render(); }
function lgApply(tid,patch,msg){ tnKeep(); const r=setTeamLogo(tid,patch); UI.lgMsg=r||msg||''; if(!r){ if(patch===null||Object.hasOwn(patch||{},'img'))patchImageSet('club:'+tid,null); if(tid===G.user)setTeamVars(team(G.user)); let on=false; try{ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null'); on=!!(o&&o.on); }catch(e){} if(on)tnStore(true); save(); } render(); }
/* 이미지 올리기는 자르기·로고 손질 단계(logoCrop, 71b_photo_edit.js)를 거친다. 자르는 사이 다른 게임으로 바뀌면 버린다 */
function lgImgFile(tid,file){
  if(!file)return;
  const world=G, t=G.teams[tid];
  logoCrop(file,{pair:true,title:(t?tfull(t)+' ':'')+'로고 자르기',done:({large,small})=>{ if(G===world)lgApply(tid,{img:large,imgSmall:small},'로고 이미지를 바꿨습니다.'); }});
}
if(typeof document!=='undefined')document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset)return;
  if(el.dataset.lg){ const [tid,k]=el.dataset.lg.split(':'); lgApply(+tid,{[k]:el.value},k==='code'?'로고 글자를 바꿨습니다.':'로고 색을 바꿨습니다.'); }
  else if(el.dataset.lgcap){ capApply(+el.dataset.lgcap,el.value); }
  else if(el.dataset.lgimg){ lgImgFile(+el.dataset.lgimg,el.files&&el.files[0]); try{ el.value=''; }catch(x){} }
  else if(el.dataset.lgpart){ const [tid,k]=el.dataset.lgpart.split(':'); lgPartFile(+tid,k,el.files&&el.files[0]); try{ el.value=''; }catch(x){} } });
function tnKeep(){ if(typeof document==='undefined'||!document.querySelector('input[data-tn]'))return; const L=tnRead(), D={}; for(const r of L)D[r.id]=r; cfgNames().teams=D; } /* 다시 그리기 전에 저장 전 이름 입력을 기억 */
function tnRead(){ const L={}; document.querySelectorAll('input[data-tn]').forEach(el=>{ const id=+el.dataset.tn; (L[id]=L[id]||{id})[el.dataset.k]=el.value; }); return Object.values(L); }
function tnStore(on){ try{ if(on===false){ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null')||{}; o.on=false; localStorage.setItem(TN_KEY,JSON.stringify(o)); return; } localStorage.setItem(TN_KEY,JSON.stringify({on:true,L:G.teams.map(t=>({id:t.id,city:t.city,nick:t.nick,disp:t.disp||'',abbr:t.abbr||'',logo:t.logo||null,capText:t.capText||''}))})); }catch(e){} }

/* 휴대폰 창단 드래프트 표: iOS에서 끝 너머로 당기면 표가 통째로 밀려 빈칸이 드러난다(overscroll-behavior가 안 먹는 웹뷰가 있음).
   세로만 스크롤(touch-action:pan-y)하고 위·아래 끝에서 더 당기는 움직임을 막는다. 가로로 쓸면 열 묶음을 넘긴다(대각선으로 흔들리지 않게) */
function fdNoBounce(el){ let x0=0,y0=0,ax=null;
  el.addEventListener('touchstart',e=>{ const t=e.touches[0]; x0=t.clientX; y0=t.clientY; ax=null; el._sw=0; },{passive:true});
  el.addEventListener('touchmove',e=>{ if(e.touches.length>1)return; const t=e.touches[0], dx=t.clientX-x0, dy=t.clientY-y0;
    if(!ax){ if(Math.abs(dx)<6&&Math.abs(dy)<6)return; ax=Math.abs(dx)>Math.abs(dy)?'x':'y'; }
    if(ax==='x'){ if(e.cancelable)e.preventDefault(); if(!el._sw&&Math.abs(dx)>50&&el._twGo){ el._sw=1; el._twGo(dx<0?1:-1); } return; }
    const top=el.scrollTop<=0, bot=el.scrollTop+el.clientHeight>=el.scrollHeight-1; if(((dy>0&&top)||(dy<0&&bot))&&e.cancelable)e.preventDefault(); },{passive:false}); }

/* 우승 장면: 한국시리즈 우승을 확정하면 한 번, 트로피를 든 기념 장면을 띄운다(중계로 볼 마지막 경기는 중계를 마친 뒤, 사용자 11-08) */
function champSceneShow(switched=false){ const C=G&&G.champScene; let el=document.getElementById('champScene'); if(!C||C.seen||UI.cast||UI.castRet||UI._castHold||UI.wkres||(typeof spoilG==='function'&&spoilG())){ if(el)el.remove(); return; } if(el){ if(el.dataset.awaitScene!=='yes'||SCENE_OK!==true)return; el.remove(); switched=true; } /* 마지막 경기 중계·결과 창을 보는 동안은 걷어 두고, 닫으면 다시 띄운다(사용자 11-09: 우승 화면이 경기보다 먼저 뜸) */
  sceneProbe(); const t=team(G.user), m=G.mgr&&G.mgr[G.user], pal=tpal(t); const top=playersOf(G.user).filter(p=>!p.prospect).map(p=>({p,w:playerSeasonWar(p,C.y)})).sort((a,b)=>b.w-a.w||ovr(b.p)-ovr(a.p)).slice(0,5);
  el=document.createElement('div'); el.id='champScene'; el.className='champ-scene'; if(SCENE_OK==='wait')el.dataset.awaitScene='yes'; el.style.setProperty('--c1',pal[0]); el.style.setProperty('--c2',pal[3]||pal[1]);
  if(!awardClassic("champ"))el.innerHTML=champPoster(C,top,m);
  else el.innerHTML=`<div class="cs-bg"></div><div class="cs-conf">${Array.from({length:60},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i%12)*.25}s;animation-duration:${3+(i%5)*.6}s;background:${['#ffd24d',pal[0],'#fff',pal[3]||'#e8ecf2'][i%4]}"></i>`).join('')}</div>
    <div class="cs-card" role="dialog" aria-label="한국시리즈 우승"><span class="cs-eyebrow">${C.y} 한국시리즈</span>${awardSwitcher("champ")}<h1>우승</h1>
      <div class="cs-trophy">${trophyImg(220)}</div><div class="cs-team">${badge(G.user,72)}<b>${esc(tname(G.user))}</b></div>
      <p class="cs-sub">${esc(tname(C.op))}에 ${C.w}승 ${C.l}패${m&&!m.interim?` · ${esc(m.name)} 감독`:''}${meName()?` · ${esc(meName())} 단장`:''}</p>
      <div class="cs-team-photo">${top.map(x=>`<figure>${avImg(x.p,true)}<figcaption>${esc(x.p.name)}${x.w?`<i>WAR ${x.w.toFixed(1)}</i>`:''}</figcaption></figure>`).join('')}</div>
      <button class="btn primary" data-a="champSceneClose">${SCENE_OK===true?'우승 순간 보기':'기념 장면 닫기'}</button></div>`;
  document.body.appendChild(el); if(!switched)try{ sfx('cheer_big',.9); }catch(e){} }
