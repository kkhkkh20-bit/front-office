/* ---------- 휴대폰 표: 가로 스크롤 대신 버튼으로 열 묶음을 넘긴다 ----------
   세로는 표·목록 패널 안에서 스크롤하고, 첫 열(이름)은 늘 보인다.
   열 폭을 재서 화면에 들어가는 만큼씩 묶고 '◀ 1/3 ▶'로 넘긴다. 넓은 화면도 표가 넘칠 때만 같은 방식 */
const TWP_W=600;
/* 휴대폰(한 칸): 여러 카드를 한 칸에 세로로 이어 붙인다. 칸마다 묶음 버튼 줄이 생기지 않게(UI 3단계 3-9). PC는 칸 그대로 */
function wsStack(h){ return typeof innerWidth!=='undefined'&&innerWidth<700?`<div class="ws-stack">${h}</div>`:h; }
/* 긴 화면 바로 가기(UI 3단계 3-9): 휴대폰에서 칸 맨 위에 붙어 있는 한 줄. 누르면 그 구역으로 내려간다. PC에서는 숨긴다(CSS) */
function jumpBar(L){ L=L.filter(Boolean); return L.length>1?`<nav class="jump-bar" aria-label="바로 가기">${L.map(([id,l])=>`<button type="button" data-a="jumpTo" data-v="${id}">${l}</button>`).join('')}</nav>`:''; }
function workspaceCompact(){return matchMedia('(max-width:699px), (max-height:599px), (max-width:1099px) and (pointer:coarse)').matches;}
/* 12-04 (check-touch small-portrait "상세에서 이전 명단 위치 복원 91 → 0"): opening a player re-renders the list before the sheet exists; the new
   list is briefly unconstrained, its restored scrollTop clamps to 0 and that 0 was remembered. Do not remember while a sheet/detail is open or opening,
   and re-apply a restored position once layout settles (only if nothing moved it since). */
function wsKeepPos(){ return UI.sheet==null&&!UI.posSheet&&!document.querySelector('#sheet .sheet')&&!document.documentElement.classList.contains('detail-page-open'); }
// An explicit destination wins over retrying an old scroll offset after layout.
function wsTarget(scroll,item){
  if(!scroll)return;
  scroll._wsRestore=null;
  const z=typeof uiZ==='function'?uiZ():1;
  scroll.scrollTop=item?Math.max(0,scroll.scrollTop+(item.getBoundingClientRect().top-scroll.getBoundingClientRect().top)/(z||1)):0;
}
function wsPosRetry(scroll,pos){ scroll._wsRestore=pos; let n=0; const go=()=>{ if(!scroll.isConnected||scroll._wsRestore!==pos||n++>6)return; if(Math.abs(scroll.scrollTop-pos[0])>2&&scroll.scrollTop<2&&scroll.scrollHeight-scroll.clientHeight>=pos[0]-2){ scroll.scrollTop=pos[0]; scroll.scrollLeft=pos[1]; return; } if(scroll.scrollTop<2)requestAnimationFrame(go); }; requestAnimationFrame(go); }
/* Phone jump chip (12-06, flaky "did not bring its card into view"): the old chip handler left a re-aim timer aimed at ITS card; a second chip
   tapped within ~150ms was pulled back to the previous card. One jump per deck: a new tap (or the user's own touch/wheel/key) cancels the old one.
   While the jump lives (~1.2s) it re-anchors on every size change of the stack (photos, fonts, charts or late cards above it growing). */
function wsStackJump(deck,panel){ if(deck._wsJ)deck._wsJ.stop(true); let live=true, ro=null, tEnd=0, tRe=0;
  const aim=()=>{ if(!live)return; if(!panel.isConnected||!deck.isConnected)return J.stop(); deck._wsJump=true; deck._wsJumpUntil=Date.now()+900; /* merge 12-06: keep the slow-phone guard from the roster-start chip fix */ const y=Math.max(0,Math.round(deck.scrollTop+panel.getBoundingClientRect().top-deck.getBoundingClientRect().top-4)); if(Math.abs(deck.scrollTop-y)>1)deck.scrollTop=y; deck._wsLast=deck.scrollTop; };
  const user=()=>J.stop(true);
  const J={ stop(now){ if(!live)return; live=false; ro&&ro.disconnect(); clearTimeout(tEnd); clearTimeout(tRe); ['touchstart','wheel','keydown','pointerdown'].forEach(t=>removeEventListener(t,user,true)); if(deck._wsJ===J)deck._wsJ=null;
    clearTimeout(deck._wsJt); if(now){ deck._wsJump=false; deck._wsJumpUntil=0; } else deck._wsJt=setTimeout(()=>{ if(!deck._wsJ)deck._wsJump=false; },150); } }; /* the last programmatic scroll event lands a frame later: keep the header-slide handler off until then */
  deck._wsJ=J; aim(); requestAnimationFrame(aim); tRe=setTimeout(aim,150);
  if(typeof ResizeObserver!=='undefined'){ ro=new ResizeObserver(()=>aim()); ro.observe(deck); [...deck.children].forEach(c=>ro.observe(c)); }
  ['touchstart','wheel','keydown','pointerdown'].forEach(t=>addEventListener(t,user,{capture:true,passive:true}));
  tEnd=setTimeout(()=>{ aim(); J.stop(); },1200); }
// A pinned strip is a table of contents. Track the card that owns the
// top of the deck even on a direct link or a manual swipe. Keep all cards in the DOM.
function wsStackLocation(deck,nav,links){
  let current,queued=false;
  nav.classList.add('stk-track');
  function update(){
    queued=false;
    if(!deck.isConnected||!deck.clientHeight)return;
    const top=deck.getBoundingClientRect().top+8;
    const end=deck.scrollTop>0&&deck.scrollHeight-deck.clientHeight-deck.scrollTop<2;
    let index=end?links.length-1:0;
    while(index+1<links.length&&links[index+1][0].getBoundingClientRect().top<=top)index++;
    const button=links[index][1];
    if(button===current)return;
    if(current)current.removeAttribute('aria-current');
    current=button;
    button.setAttribute('aria-current','location');
    if(nav.scrollWidth>nav.clientWidth){
      const rect=button.getBoundingClientRect(),view=nav.getBoundingClientRect();
      const distance=Math.min(0,rect.left-view.left)+Math.max(0,rect.right-view.right);
      if(distance)nav.scrollLeft+=distance*(nav.clientWidth/view.width);
    }
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
  deck.addEventListener('scroll',schedule,{passive:true});
  schedule();
}
function wsStackOn(host,root,main){ return !host&&root===main&&matchMedia('(max-width:699px)').matches; } /* phone stacked cards (owner 12-04) */
function twPager(){ if(typeof document==='undefined')return; const focus=twPagerFocusKeep(),narrow=innerWidth<=TWP_W; UI.twPg=UI.twPg||{};
  const TL=[]; /* 성능(11-18): 먼저 모든 표를 원래대로 되돌리고(쓰기), 넘치는지 한꺼번에 잰 뒤(읽기 한 번), 넘치는 표만 나눈다. 표마다 쓰기·읽기를 번갈아 화면 배치를 여러 번 다시 계산했다 */
  document.querySelectorAll('.tw,.fdt-w').forEach((tw,ix)=>{ if(tw.closest('.cs-bg,.pf-season-table,[data-tw-scroll]'))return; /* 선수 상황판 시즌 통계는 열을 넘기지 않고 옆으로 스크롤 */ const tb=tw.querySelector(':scope > table'); if(!tb||!tb.tHead)return;
    tw.querySelectorAll(':scope > .twpg').forEach(x=>x.remove()); tw.closest('.roster-list')?.querySelectorAll('.roster-tools>.twpg,.roster-pager-slot>.twpg').forEach(x=>x.remove()); if(tw.previousElementSibling&&tw.previousElementSibling.classList.contains('twpg'))tw.previousElementSibling.remove(); tb.querySelectorAll('.twh').forEach(c=>c.classList.remove('twh')); tb.querySelectorAll('[data-cs0]').forEach(c=>{ c.colSpan=+c.dataset.cs0; c.classList.remove('twspan'); delete c.dataset.cs0; }); tw.classList.remove('twp');
    if(!narrow&&tw.closest('.roster-list,.candidate-list,.fdl-main'))return; TL.push([tw,ix,tb]); });
  const TO=TL.map(([tw,,tb])=>tb.scrollWidth>tw.clientWidth+1); /* owner 12-13 (mobile-fix 12): a 3px overflow still cut the last column (box score 자책 at 390) */
  TL.forEach(([tw,ix,tb],j)=>{ if(!TO[j])return; void narrow; /* 넓은 화면도 표가 넘치면 같은 방식으로 넘긴다 */
    const hr=tb.tHead.rows[tb.tHead.rows.length-1]; const H=[...hr.cells]; const n=H.length; if(n<3||H.some(c=>c.colSpan>1))return;
    tw.classList.add('twp'); /* 줄인 이름 칸 기준으로 폭을 잰다 */
    const rows=[...tb.rows].filter(r=>r.cells.length===n); /* 그룹 제목처럼 칸이 합쳐진 줄은 그대로 둔다 */
    const w=H.map(c=>c.getBoundingClientRect().width), off=H.map(c=>getComputedStyle(c).display==='none'), f0=off[0]?off.findIndex(x=>!x):0; /* first shown column stays on every page (box score '#' is phone-hidden, the name is next) */ /* owner 12-13 (mobile-fix 12): columns a phone rule hides take no page (a page labelled '~ 현재 시즌 ERA' showed no ERA) */ const marked=H.findIndex(c=>c.hasAttribute('data-tw-pin')),pin=marked>0?marked:H[n-1].textContent.trim()==='행동'?n-1:-1; /* 지명 같은 행동 버튼 열은 어느 쪽을 넘겨도 보이게 */ let avail=tw.clientWidth-w[0]-(f0>0?w[f0]:0)-2-(pin>0?w[pin]:0), pages, key, pg;
    /* 열을 숨기면 남은 열이 넓어져 표가 칸보다 넓어질 수 있다(옆으로 밀림). 넘친 만큼 묶음을 다시 나눈다 */
    /* named column groups (th data-twg, e.g. the phone roster 기본 · 추이 · 상태): one page per group, the pager shows the group's name */
    const GN=H.map(c=>c.dataset.twg||''), gnames=narrow&&GN.slice(1).some(Boolean)?[...new Set(GN.slice(1).filter(Boolean))]:null; let gl=null;
    if(gnames){ pages=[]; gl=[]; for(const g of gnames){ const L=GN.map((x,i)=>i>0&&x===g&&!off[i]&&i!==f0?i:-1).filter(i=>i>0); const parts=[]; let cur=[],sum=0; for(const i of L){ if(cur.length&&sum+w[i]>avail){ parts.push(cur); cur=[]; sum=0; } cur.push(i); sum+=w[i]; } if(cur.length)parts.push(cur); parts.forEach((c,k)=>{ pages.push(c); gl.push(parts.length>1?g+' '+(k+1):g); }); } /* a group wider than the screen splits into 기록 1, 기록 2 … */ key=(UI.sheet!=null&&tw.closest('#sheet')?'s':UI.tab)+':'+ix+':'+n+':g'; pg=Math.min(UI.twPg[key]||0,pages.length-1);
      const show=new Set([0,...(f0>0?[f0]:[]),...pages[pg],...(pin>0?[pin]:[])]); for(const r of rows)[...r.cells].forEach((c,i)=>{ if(!show.has(i))c.classList.add('twh'); });
      for(const r of tb.rows){ const c=r.cells; if(c.length===2&&c[0].colSpan===1&&c[1].colSpan===n-1){ c[1].dataset.cs0=c[1].colSpan; c[1].colSpan=pages[pg].length+(pin>0?1:0); c[1].classList.add('twspan'); } } }
    else for(let k=0;k<=n;k++){ pages=[]; let cur=[],sum=0;
    for(let i=1;i<n;i++){ if(i===pin||off[i]||i===f0)continue; if(cur.length&&sum+w[i]>avail){ pages.push(cur); cur=[]; sum=0; } cur.push(i); sum+=w[i]; } if(cur.length)pages.push(cur);
    if(pages.length<2){ tw.classList.remove('twp'); return; }
    key=(UI.sheet!=null&&tw.closest('#sheet')?'s':UI.tab)+':'+ix+':'+n; pg=Math.min(UI.twPg[key]||0,pages.length-1);
    const show=new Set([0,...(f0>0?[f0]:[]),...pages[pg],...(pin>0?[pin]:[])]);
    tb.querySelectorAll('.twh').forEach(c=>c.classList.remove('twh')); tb.querySelectorAll('[data-cs0]').forEach(c=>{ c.colSpan=+c.dataset.cs0; c.classList.remove('twspan'); delete c.dataset.cs0; });
    for(const r of rows)[...r.cells].forEach((c,i)=>{ if(!show.has(i))c.classList.add('twh'); });
    /* '빈자리'처럼 이름 칸 뒤를 한 칸으로 합친 줄: 지금 보이는 열 수만큼만 차지하고 줄바꿈한다(표 밖으로 삐져나가지 않게) */
    for(const r of tb.rows){ const c=r.cells; if(c.length===2&&c[0].colSpan===1&&c[1].colSpan===n-1){ c[1].dataset.cs0=c[1].colSpan; c[1].colSpan=pages[pg].length+(pin>0?1:0); c[1].classList.add('twspan'); } }
    const over=tb.getBoundingClientRect().width-tw.clientWidth; if(over<=2||pages[pg].length<2)break;
    /* 열을 숨긴 뒤 행동 버튼·고정 이름 열이 넓어진 실제 폭으로 다시 묶는다. 세 번의 추측만으로는 휴대폰에서 마지막 버튼이 잘렸다. */
    for(const i of show)w[i]=Math.max(w[i],H[i].getBoundingClientRect().width);
    avail=Math.min(avail-over,tw.clientWidth-w[0]-(f0>0?w[f0]:0)-2-(pin>0?w[pin]:0)); }
    tw.classList.add('twp');
    const hn0=c=>{ const e=c.querySelector('button')||c; const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(); return (t||e.innerText.split('\n')[0]).replace(/[▲▼]/g,'').trim(); };
    const lab=i=>{ if(gl)return gl[i]; const a=hn0(H[pages[i][0]]), b=hn0(H[pages[i][pages[i].length-1]]); return a===b||!b?a:`${a} ~ ${b}`; };
    const bar=document.createElement('div'); bar.className='twpg';
    if(G&&tw.closest('.roster-list'))bar._pagerContext={game:G,view:twPagerView(),key};
    bar.innerHTML=`<button type="button" ${pg>0?'':'disabled'} aria-label="앞 열">◀</button><span>${gl?`<b>${esc(gl[pg])}</b><span class="twpg-range"> ${pg+1}/${pages.length}</span>`:`<b>${pg+1}/${pages.length}</b><span class="twpg-range"> ${esc(lab(pg))}</span>`}</span><button type="button" ${pg<pages.length-1?'':'disabled'} aria-label="다음 열">▶</button>`;
    const [bp,bn]=bar.querySelectorAll('button'); tw._twpg=bar; const go=d=>{ const had=bar.contains(document.activeElement); UI.twPg[key]=pg+d; twPager(); if(had)twPagerFocus(tw,d); }; /* 버튼을 다시 만들어도 키보드 초점은 같은 쪽 버튼에(검수 11-17 #7) */
    bp.onclick=()=>go(-1); bn.onclick=()=>go(1); const rtools=matchMedia('(max-width:699px) and (min-height:600px)').matches?tw.closest('.roster-list')?.querySelector('.roster-pager-slot,.roster-tools'):null; /* 세로 휴대폰은 명단 제목 줄을 재사용한다. 다른 표와 낮은 가로 화면은 기존 위치를 유지한다. */ if(tw.matches('.fdl-main .fdt-w')&&fdCompact())tw.before(bar); else if(rtools)rtools.append(bar); else tw.insertBefore(bar,tb); tw._twGo=d=>{ if(pg+d>=0&&pg+d<pages.length)go(d); }; });
  cssVarSet(document.documentElement,'--toph',(document.querySelector('.top')?.offsetHeight||56)+'px'); try{ tabRowHints(); }catch(e){} twPagerFocusRestore(focus); }
function twPagerFocus(tw,d){ const bar=tw._twpg; if(!bar||!bar.isConnected)return; const B=[...bar.querySelectorAll('button')]; const t=B[d<0?0:1]; const f=t&&!t.disabled?t:B.find(b=>!b.disabled); if(f)try{ f.focus({preventScroll:true}); }catch(e){} }
/* Keep roster paging usable when late assets or a resize rebuild its controls.
   Context lives only on the DOM; it cannot cross saves, views, days or overlays. */
function twPagerView(){const seg=UI.seg||'bat';return JSON.stringify([UI.tab,UI.it?.roster||'list',seg,UI.rosterTeam??G.user,G.user,G.day,UI.rscope||'one',UI.rsea||'cur',UI.rlayout||'table',UI.rpos?.[seg]||'all',UI.rview?.[seg]||'base']);}
function twPagerFocusKeep(){
 if(!G||UI.title||UI.tab!=='roster'||UI.sheet!=null||UI.person||UI.meet||UI.cfm)return null;
 const el=document.activeElement,bar=el?.closest('.twpg'),m=bar?._pagerContext;
 if(!el?.matches('.twpg>button')||!m||m.game!==G||m.view!==twPagerView())return null;
 return {...m,el,dir:el.getAttribute('aria-label')==='앞 열'?-1:1};
}
function twPagerFocusRestore(m){
 if(!m||!G||m.game!==G||UI.title||UI.tab!=='roster'||UI.sheet!=null||UI.person||UI.meet||UI.cfm||m.view!==twPagerView())return;
 const active=document.activeElement;
 if(active&&active!==document.body&&active!==document.documentElement&&active!==m.el&&active.isConnected)return;
 const tw=[...document.querySelectorAll('.roster-list .tw')].find(t=>{const p=t._twpg?._pagerContext;return p&&p.game===G&&p.view===m.view&&p.key===m.key;});
 if(tw)twPagerFocus(tw,m.dir);
}
if(typeof addEventListener!=='undefined'){ let t=0; addEventListener('resize',()=>{ clearTimeout(t); t=setTimeout(()=>{ if(textEntryHold('twPager',()=>{ try{ twPager(); }catch(e){} }))return; try{ twPager(); }catch(e){} },150); }); }

/* 가로로 넘치는 탭·버튼 줄 전부(플레이 테스트 11-13: 휴대폰에서 넘침 표시가 없고, 연 탭이 화면 밖에 있어 '협상'을 눌러도 반응이 없는 것처럼 보였다):
   고른 탭을 보이는 자리로 옮기고, 옆에 더 있으면 가장자리를 흐린다 */
function tabRowHints(){
  if(typeof document==='undefined')return;
  for(const row of document.querySelectorAll('.seg,.itabs,.ptabs,nav.subtabs,nav.sec-row2,.tstrip,.ws-tab-row,.tabs,.chips,.pf-toolbar .qacts-all,.pf-toolbar .ps-actions')){
    if(row.scrollWidth<=row.clientWidth+2){
      if(row.classList.contains('hrow'))row.classList.remove('hrow','more-l','more-r');
      continue;
    }
    const ox=getComputedStyle(row).overflowX;
    if(ox!=='auto'&&ox!=='scroll')continue;
    row.classList.add('hrow');
    // An active setting in an action row is not a selected navigation tab.
    // Keep the first command in view and show which way the row can scroll.
    wsRowHint(row,!row.matches('.qacts-all,.ps-actions'));
  }
}
/* 한 줄 버튼 줄: 지금 고른 버튼을 보이는 자리로 옮기고, 옆에 더 있으면 가장자리를 흐리게 표시한다 */
function wsRowHint(row,revealSelection=true){ if(!row||!row.isConnected)return; const on=revealSelection&&row.querySelector('button.on,button[aria-current="true"]');
  if(on&&row.scrollWidth>row.clientWidth+2){const r=row.getBoundingClientRect(),b=on.getBoundingClientRect();if(b.left<r.left||b.right>r.right)row.scrollLeft+=b.left-r.left-(r.width-b.width)/2;}
  const upd=()=>{row.classList.toggle('more-l',row.scrollLeft>2);row.classList.toggle('more-r',row.scrollLeft+row.clientWidth<row.scrollWidth-2);};
  upd(); if(!row._hint){row._hint=1;row.addEventListener('scroll',upd,{passive:true});} }

/* 전체 화면 대신 표·목록 내부를 스크롤하는 공통 작업 틀. */
function fitWorkspaceTables(){
  // The phone prospect list goes into one full-width scrolling stack. Measuring
  // its 100 rows before that move only creates a pager the final pass destroys.
  // Reopening a sheet or reusing an existing workspace still takes both passes.
  const stack=matchMedia('(max-width:699px)').matches&&
    document.querySelector('#app main.content:not([data-workspace-ready]) .am-ply');
  if(!stack)twPager();
  workspaceFit();
  workspaceDetail();
  twPager();
  fitPages();
}
function workspaceFit(host){
  const main=host||document.querySelector('#app main.content');
  if(!main||UI.title||(!host&&(UI.meet||['home','inbox'].includes(UI.tab)||main.classList.contains('dcontent')))||main.dataset.workspaceReady)return;
  if(!host&&(main.dataset.tab!==UI.tab||main.classList.contains('inbox-workspace')))return; /* 탭을 바꾼 직후(closeSheets→renderSheet)에는 아직 이전 탭 화면이다. 그 화면을 새 탭 기준으로 감싸면 소식함이 '보고·보고' 두 칸으로 나뉘고 목록 칸이 숨었다(제보 11-15) */
  main.dataset.workspaceReady='1';main.classList.add('ws-frame');
  const own=!!main.querySelector(':scope > .ws-own,:scope > .fmd'); /* 직접 높이를 나누는 화면은 패널 재포장을 생략한다(탭 줄 접기는 한다: 11-17 가로 휴대폰 568×320에서 리그 역사 트로피·영구결번·올스타 칸이 탭 세 줄에 밀려 26px만 남았다) */
  const root=own?main:main.querySelector(':scope > .roster-page,:scope > .trade-workspace')||main;
  if(root!==main)root.classList.add('ws-page');
  // 좁거나 낮은 화면에서는 여러 줄 탭을 한 줄 버튼 줄로 접는다. 넘치면 옆으로 밀고(선택 상자처럼 아래 창을 가리지 않음) 지금 화면 버튼을 가운데로.
  const filters=root.querySelector('.roster-filter-body'); // 열 묶음·열 설정도 접힌 필터 안으로(PC·휴대폰 같은 구조)
  if(filters)root.querySelectorAll('.roster-list>.rcp-bar,.roster-list>.rcp').forEach(el=>filters.append(el));
  if(workspaceCompact()){
    root.querySelectorAll(own?':scope > :is(.seg.itabs,nav.subtabs,.trade-modes)':'.seg.itabs,nav.subtabs,.trade-modes').forEach(tabs=>{ /* 직접 나누는 화면은 맨 위 탭 줄만 */
      if([...tabs.querySelectorAll('button[data-a]')].some(b=>['itab','go','sub','tab','lseg'].includes(b.dataset.a)))tabs.classList.add('ws-tab-row');
    });
    const rows=[...root.querySelectorAll(':scope > .ws-tab-row')];
    if(rows.length){const nav=document.createElement('nav');nav.className='ws-navigation';nav.setAttribute('aria-label','업무 화면 선택');rows[0].before(nav);rows.forEach(row=>nav.append(row));}
    root.querySelector(':scope > .roster-navigation')?.classList.add('ws-navigation');
  }
  if(own)return;
  const fixed='.sc-draft,.diag-lv,.ls-strip,.fahero,.rcnt,.dlb,.vsb,.seg,.subtabs,.sec-row2,.ws-tab-select,.ws-navigation,.roster-heading,.roster-navigation,.note,.hi-i,.fabtn,.pgr,.trade-modes,.trade-back,.trade-partner,.trade-steps,.trade-basket,.trade-extra,button[data-a=tradePick]';
  const panels=[];
  for(const node of [...root.children]){
    if(node.matches(fixed)||node.matches('p')||getComputedStyle(node).position==='fixed')continue;
    if(node.matches('.fmcols,.tlay')){panels.push(...node.children);node.replaceWith(...node.children);}
    else panels.push(node);
  }
  if(!panels.length){
    const body=document.createElement('div');body.className='ws-scroll';
    while(root.firstChild)body.append(root.firstChild);root.append(body);return;
  }
  const deck=document.createElement('div');deck.className='ws-panels';root.insertBefore(deck,panels[0]);
  const innerTabs=[...root.querySelectorAll('.itabs button.on')].map(b=>b.dataset.v).join('|');
  // Distinct views inside one route may have unrelated lists or forms.
  const viewKey=panels.length===1&&panels[0].dataset.wsKey;
  const key=(host?'detail:'+UI.sheet+':'+UI.ptab:fmKey())+':'+innerTabs+(viewKey?'|'+viewKey:'');
  const positions=UI.workspaceScroll=UI.workspaceScroll||{};
  const scrollSelectors='.tw,.fdt-w,.tgrid,.cgrid,.cgr,.fl,.trh-list,.feed,.dealg,.sched,.stop-l,.tn-l,.slots,.bud-t,.cpwrap,.ltiles,.covm';
  const label=el=>{if(el.dataset&&el.dataset.wsl)return el.dataset.wsl; /* 칸이 직접 짧은 이름을 주면 그것으로(전력 구성 묶음 탭, 11-17) */const h=el.querySelector('h2,h3,.sec,.eyebrow,summary');if(!h)return '보고';const c=h.cloneNode(true);c.querySelectorAll('.hi-i,button,.tc-i').forEach(x=>x.remove());return c.textContent.replace(/\s+/g,' ').trim()||'보고';};
  /* owner 12-04 (cafe "하위 항목을 목차 눌러서 가야 해서 불편, 스크롤이 훨씬 편했다"): on phones (<=699px) the cards of one page are never
     switched one at a time. They are stacked and the page area scrolls as one; more than four cards get a jump-chip row (scroll only, nothing hidden).
     Tool screens with their own list layout (roster, trade) and the player sheet keep the workspace. PC is unchanged. */
  if(wsStackOn(host,root,main)){
    panels.forEach(panel=>{deck.append(panel);panel.classList.add('ws-panel');});
    // The stack itself receives scroll events. Forward the page's fixed-controls opt-in.
    if(panels.some(panel=>panel.hasAttribute('data-ws-fixed')))deck.setAttribute('data-ws-fixed','');
    deck.classList.add('ws-stack','ws-scroll');deck.tabIndex=0;deck.setAttribute('role','region');deck.setAttribute('aria-label','화면 내용');
    { const pk=key+':stack', pos=positions[pk]; if(pos){ deck.scrollTop=pos[0]; wsPosRetry(deck,pos); } deck.addEventListener('scroll',()=>{ if(wsKeepPos())positions[pk]=[deck.scrollTop,deck.scrollLeft]; },{passive:true}); } /* back from a player/detail returns to the same place */
    // On short phones a pinned second toolbar, deadline and jump strip
    // can leave less than a single row. Keep them inside the same scroller.
    const foldTools=innerHeight<500&&panels.some(p=>p.dataset.wsFixed==='short');
    if(foldTools){
      const head=[...root.querySelectorAll(':scope > :is(.seg.itabs,.lim-line,.ws-navigation)')];
      for(const item of head)item.classList.add('ws-stack-head');
      deck.prepend(...head);
    }
    if(panels.length>4){ const nav=document.createElement('nav');nav.className='stk-jump';nav.setAttribute('aria-label','카드로 이동'); const seen=new Set(),links=[];
      panels.forEach(panel=>{ const l=label(panel); if(!l||l==='보고'||seen.has(l))return; seen.add(l); const b=document.createElement('button');b.type='button';b.textContent=l;b.onclick=()=>wsStackJump(deck,panel);nav.append(b);links.push([panel,b]); });
      if(nav.children.length>1){
        if(foldTools)panels[0].before(nav);
        else deck.before(nav);
        if(deck.hasAttribute('data-ws-fixed'))wsStackLocation(deck,nav,links);
      } }
    return; }
  panels.forEach((panel,index)=>{
    deck.append(panel);panel.classList.add('ws-panel');
    if(innerHeight<500){const heading=panel.querySelector(':scope > .row:first-child:has(h2,h3)'),pager=panel.querySelector(':scope > .pgr');if(heading&&pager){heading.append(pager);heading.classList.add('ws-panel-heading');pager.classList.add('ws-inline-pager');}}
    const children=[...panel.children],regions=children.filter(el=>el.matches(scrollSelectors));
    let scroller;
    if(regions.length===1){
      const region=regions[0],tail=children.slice(children.indexOf(region)+1);
      // Identity blocks, illustrations and explanatory text belong to the content, even before their images load.
      const pre=children.slice(0,children.indexOf(region)), isHead=el=>el.matches('h1,h2,h3,header,.row,.seg,.chips,.fbar,.roster-caption,.roster-filters,.roster-tools,.trade-search-main,.trade-pool-options,label:has(input,select),input,select');
      const lastH=pre.reduce((k,el,i)=>isHead(el)?i:k,-1); /* 12-04: content before the last header control (e.g. a lifted tool row above the filter bar) stays in the header, so the filter bar is never pushed below the list */
      const leading=pre.slice(lastH+1).filter(el=>!isHead(el));
      if(matchMedia('(max-width:699px), (max-height:599px)').matches&&region.matches('.tw,.fdt-w'))tail.filter(el=>el.matches('p.small')).forEach(el=>region.append(el));
      const extra=tail.filter(el=>!el.matches('.pgr,.row,.btn,p.small'));
      const shortRoster=innerHeight<600&&innerWidth<1100&&panel.matches('.roster-list');
      if(extra.length||leading.length||shortRoster){
        scroller=document.createElement('div');panel.insertBefore(scroller,leading[0]||region);scroller.append(...leading,region);region.classList.add('ws-flow');
        /* The compact landscape toolbar fits beside the roster title. Keep
           secondary actions at the end of the list so the first rows are visible. */
        tail.filter(el=>!el.matches('.pgr,.row,.btn')||innerHeight<600&&el.matches('.rh-foot')||shortRoster&&el.matches('.r2link')).forEach(el=>scroller.append(el));
      }else scroller=region;
    }
    else{
      scroller=document.createElement('div');
      const first=regions[0]||children.find(el=>!el.matches('h1,h2,h3,header,.row:first-child,.seg,.chips,.fbar,.roster-caption,.roster-filters,.roster-tools'));
      if(first){panel.insertBefore(scroller,first);let el=first;while(el){const next=el.nextSibling;scroller.append(el);el=next;}}
      else panel.append(scroller);
    }
    scroller.classList.add('ws-scroll');scroller.tabIndex=0;scroller.setAttribute('role','region');scroller.setAttribute('aria-label',label(panel)+' 내용');
    scroller.addEventListener('scroll',()=>{if(!panel.hidden&&wsKeepPos())positions[key+':'+index]=[scroller.scrollTop,scroller.scrollLeft];},{passive:true}); /* 상세 창이 떠 있는 동안 뒤 목록이 다시 그려지며 생긴 스크롤(0으로 줄어듦)은 기억하지 않는다: 뒤로 오면 보던 자리로(터치 점검 큰 태블릿 가로) */
    if(workspaceCompact()&&!panel.matches('.roster-list')){
      const before=[...panel.children].slice(0,[...panel.children].indexOf(scroller));
      const controls=before.filter(el=>!el.matches('h1,h2,h3,header,.row:first-child,.itabs,.ws-tab-row,nav,.staff-market-modes')&&el.matches('.chips,.seg,.row:has(input,select,button),label:has(input,select),input,select,.rcp,.trade-search-main,.trade-pool-options'));
      if(controls.length){const disclosure=document.createElement('details'),summary=document.createElement('summary'),options=document.createElement('div');disclosure.className='ws-filter-controls';disclosure.dataset.k='workspace-filter:'+key+':'+index;disclosure.open=!!UI.open[disclosure.dataset.k];summary.textContent='검색·필터 설정';options.className='ws-filter-options';controls[0].before(disclosure);controls.forEach(el=>options.append(el));disclosure.append(summary,options);}
    }
  });
  if(innerHeight<500){const panel=panels[0],scroll=panel?.querySelector(':scope > .ws-scroll'),notes=[...root.querySelectorAll(':scope > .note')];if(scroll&&notes.length){const body=document.createElement('div');body.className='ws-scroll';body.tabIndex=0;body.setAttribute('role','region');body.setAttribute('aria-label',label(panel)+' 내용');scroll.before(body);scroll.classList.remove('ws-scroll');scroll.classList.add('ws-flow');body.append(...notes,scroll);body.addEventListener('scroll',()=>{positions[key+':0']=[body.scrollTop,body.scrollLeft];},{passive:true});}}
  const gmBar=!host&&UI.tab==='me'&&!UI.meet&&!UI.cast&&fmOn()?document.querySelector('#app .fm-sub'):null;
  const columns=Math.min(panels.length,innerWidth>=1600||gmBar&&main.clientWidth>=1140?3:innerWidth>=700?2:1) /* 넓은 PC는 세 칸까지 한 화면에 */;
  /* 넓은 칸(data-wsw="2", 예: 선수 기록 탭 연도별 기록 표 — 국사왕 11-17): 칸 몇 개를 함께 쓴다. 쪽 나눔은 칸 너비를 더해 채운다 */
  const pageOf=[];{ let pg=0,used=0; panels.forEach((panel,i)=>{ const w=Math.max(1,Math.min(columns,+(panel.dataset&&panel.dataset.wsw)||1)); if(used&&used+w>columns){ pg++; used=0; } pageOf[i]=pg; used+=w; panel._wsPage=pg; panel._wsW=w; panel.style.gridColumn=w>1?`span ${w}`:''; }); }
  /* 넓은 칸이 쪽에 남는 칸이 있으면 그 칸까지 넓힌다(연도별 기록 표가 혼자 남은 쪽에서 가로 스크롤 없이 — 카페 11-18) */
  { const used={}; panels.forEach((panel,i)=>{ used[pageOf[i]]=(used[pageOf[i]]||0)+panel._wsW; }); panels.forEach((panel,i)=>{ const left=columns-used[pageOf[i]]; if(panel._wsW>1&&left>0){ panel.style.gridColumn=`span ${panel._wsW+left}`; used[pageOf[i]]=columns; } }); }
  const pages=(pageOf.length?pageOf[pageOf.length-1]:0)+1;
  deck.style.setProperty('--ws-columns',columns);
  UI.workspacePages=UI.workspacePages||{};
  let page=clamp(UI.workspacePages[key]||0,0,pages-1);
  // 패널을 넘길 때도 다시 측정한다. 처음 숨겨진 보고는 크기가 0이라 미리 판단할 수 없다.
  function fitPanel(panel,index){
    const scroll=panel.querySelector(':scope > .ws-scroll'),need=wsMobile()?panel.clientHeight*.75:Math.min(160,panel.clientHeight*.55);
    if(!scroll||scroll.clientHeight>=need||panel.clientHeight<60||panel.matches('.roster-list'))return; /* 휴대폰은 큰 필터·설명을 목록과 함께 읽어 실제 후보 공간을 확보한다. */
    const footer=[...panel.children].filter(el=>el.matches('.pgr')).reduce((n,el)=>n+el.offsetHeight,0);
    const headerRoom=panel.clientHeight-footer-16-Math.min(120,panel.clientHeight*.5);
    const keep=el=>el.matches('.pgr')||(el.matches('h1,h2,h3,header')||el===panel.firstElementChild&&el.querySelector('h2,h3,.sec'))&&el.offsetHeight<=headerRoom;
    const content=[...panel.children].filter(el=>el!==scroll&&!keep(el));if(!content.length)return;
    const body=document.createElement('div');body.className='ws-scroll';body.tabIndex=0;body.setAttribute('role','region');body.setAttribute('aria-label',label(panel)+' 내용');
    const ordered=[...panel.children].filter(el=>el===scroll||content.includes(el));ordered[0].before(body);
    scroll.classList.remove('ws-scroll');scroll.classList.add('ws-flow');ordered.forEach(el=>body.append(el));
    body.addEventListener('scroll',()=>{if(wsKeepPos())positions[key+':'+index]=[body.scrollTop,body.scrollLeft];},{passive:true});
  }
  panels.forEach((panel,index)=>panel._workspaceFit=()=>fitPanel(panel,index));
  const show=()=>{panels.forEach((panel,i)=>{panel.hidden=pageOf[i]!==page;if(panel.hidden)return;fitPanel(panel,i);if(UI.wsTop&&label(panel)===UI.wsTop)positions[key+':'+i]=[0,0]; /* cafe 12-07d: a link that opens this card starts at its top */const pos=positions[key+':'+i],scroll=panel.querySelector('.ws-scroll');if(pos){scroll.scrollTop=pos[0];scroll.scrollLeft=pos[1];wsPosRetry(scroll,pos);}});UI.workspacePages[key]=page;};show();

  if(pages>1){
    /* 표·보고 묶음도 버튼 줄로: 묶음마다 제목 버튼 하나(한 번 눌러 바로 이동) */
    const bar=document.createElement('nav');bar.className='ws-pages ws-tab-row';bar.setAttribute('aria-label','표·보고 묶음');
    const buttons=[...Array(pages)].map((_,i)=>{const b=document.createElement('button');b.type='button';b.className='ws-page';b.dataset.wsPage=i;b.textContent=panels.filter((_,k)=>pageOf[k]===i).map(label).join(' · ');b.onclick=()=>{page=i;sync();try{ fitPages(); }catch(e){}};return b;}); /* 새로 보인 칸의 목록도 쪽으로 나눈다(UI 3단계 3-0) */
    const sync=()=>{show();buttons.forEach((b,i)=>{b.classList.toggle('on',i===page);b.setAttribute('aria-current',i===page?'true':'false');});wsRowHint(bar);};
    bar.append(...buttons);const navigation=root.querySelector(':scope > .ws-navigation');
    /* owner 12-04 (탭 정리): the group switch is a compact select at the right end of the shown card's header, never a row of tabs (in the page or the shell row).
       The hidden button bar stays for workspaceReveal; the select drives the same buttons */
    if(gmBar){
      // The old native picker repeated all three long headings and displaced
      // only the first card. The header has room for the actual destinations.
      bar.classList.add('subtabs','gm-pages');
      bar.setAttribute('aria-label','단장 프로필');
      buttons.forEach((b,i)=>{
        b.title=b.textContent;
        b.textContent=i?panels.filter((_,k)=>pageOf[k]===i).map(p=>{
          const t=label(p);
          if(t.startsWith('단장 카드'))return '실적';
          if(t.startsWith('개인 생활'))return '생활';
          if(t.startsWith('세대 교체'))return '계보';
          if(t==='단장 레거시')return '레거시';
          return t;
        }).join(' · '):'개요';
      });
      gmBar.replaceChildren(bar);
      sync();
    }else if(root.closest('#sheet')){ root.insertBefore(bar,deck);sync(); } else { /* player/person cards keep their own group buttons */
    const sel=document.createElement('select');sel.className='in-ctl ws-sel';sel.setAttribute('aria-label','표·보고 묶음');
    buttons.forEach((b,i)=>{const o=document.createElement('option');o.value=i;o.textContent=b.textContent;sel.append(o);});
    sel.onchange=()=>{buttons[+sel.value]&&buttons[+sel.value].click();};
    bar.hidden=true;root.insertBefore(bar,deck);
    const place=()=>{sel.value=page;const pn=panels.find(x=>!x.hidden),hd=pn&&[...pn.children].find(c=>c.matches('h1,h2,h3,.row,header'));
      if(hd){ if(hd.matches('.row,header'))hd.append(sel); else { let w=hd.parentElement.matches('.in-hd')?hd.parentElement:null; if(!w){ hd.insertAdjacentHTML('beforebegin','<div class="row between in-hd"></div>'); w=hd.previousElementSibling; w.append(hd); } w.append(sel); } }
      else if(pn)pn.prepend(sel);
      panels.forEach(x=>x.querySelectorAll('.ws-dup-h').forEach(h=>{h.classList.remove('ws-dup-h');h.style.display='';})); const ht=pn&&pn.querySelector('h1,h2,h3'), t=ht&&[...ht.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(); if(ht&&t&&sel.selectedOptions[0]&&sel.selectedOptions[0].textContent.split(' · ').includes(t)){ ht.classList.add('ws-dup-h'); ht.style.display='none'; } }; /* the select names the card: its repeated title is hidden (say it once) */
    const sync0=sync;buttons.forEach(b=>b.addEventListener('click',()=>setTimeout(place,0)));sync0();place(); }
  }
  root.querySelectorAll('.ws-tab-row').forEach(wsRowHint);
  workspaceObserve();
}

/* 휴대폰 세로: 목록 칸(작업 공간의 ws-scroll·스스로 스크롤하는 ws-own, 소식함 목록·본문)을 내려 보면 위쪽 제목·탭 줄이 밀려 올라간다(아래 wsSet).
   접으면 칸이 커져 스크롤 범위가 줄어든다. 실제로 접어 본 뒤(같은 이벤트 안이라 깜박임 없음) 스크롤할 거리가 조금(6px 넘게)이라도 남을 때만 유지한다(남아야 맨 위로 올려 다시 펼 수 있다)(접기·펴기 반복, 펼 수 없는 상태 방지). render가 main을 새로 만들면 저절로 풀린다 */
/* 휴대폰: 목록을 내리면 위쪽 제목·탭이 손가락이 움직인 만큼 부드럽게 밀려 올라가고, 맨 위에서 아래로 끌면 다시 내려온다(사용자 11-07: 갑자기 사라지지 않게).
   목록 안 스크롤 양을 위쪽 머리가 밀려 올라가는 양으로 옮겨 쓴다(내용은 손가락만큼만 움직인다). 다 접히면 그때부터 목록이 스크롤된다 */
// Keep the roster heading and filters fixed. Sliding the workspace steals the
// first mobile swipe and can exhaust the scroll range of a short first team.
const wsMain=el=>el&&el.classList&&!el.closest('[data-ws-fixed]')&&(el.matches('.ws-scroll,.ws-own')&&el.closest('#app main.ws-frame')||el.matches('.ibx-list,article.ibm')&&el.closest('#app main.inbox-workspace'));
const wsMobile=()=>matchMedia('(max-width:699px) and (min-height:600px)').matches;
function wsMax(main,el){ const w=main.parentElement; if(!w)return 0; const y=main._wsy||0, pan=el.closest('.ws-panel')||el; const top=w.getBoundingClientRect().top; return Math.max(0,Math.round(pan.getBoundingClientRect().top+y-top)); }
/* owner 12-13 (mobile-fix 11): when the finger and the fling stop, a half-slid header settles to shown or hidden (past halfway) in a short eased rAF step;
   the list content keeps its place (scrollTop takes the difference). Never while a finger is down. */
function wsSettleLater(main,el){ clearTimeout(main._wsT); main._wsT=setTimeout(()=>wsSettle(main,el),160); }
function wsSettle(main,el){ if(window._wsFinger||!main.isConnected||!el.isConnected)return; const y=main._wsy||0, mx=main._wsMx||0; if(!mx||y<=0||y>=mx)return; const to=y>mx/2?mx:0; if(to===mx&&el.scrollHeight-el.clientHeight<=0)return; const y0=y, t0=performance.now(), dur=150;
  const step=t=>{ if(window._wsFinger||!main.isConnected)return; const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3), ny=Math.round(y0+(to-y0)*e), d=ny-(main._wsy||0); wsSet(main,ny); el._wsJumpUntil=Date.now()+60; if(d)el.scrollTop=Math.max(0,el.scrollTop-d); el._wsLast=el.scrollTop; if(k<1)requestAnimationFrame(step); };
  requestAnimationFrame(step); }
function wsSet(main,y){ main._wsy=y; main.style.marginTop=y?(-y)+'px':''; main.style.height=y?`calc(100% + ${y}px)`:''; /* 위로 밀린 만큼 아래도 늘려 바닥에 빈칸이 생기지 않게(사용자 11-08 소식함) */ main.classList.toggle('ws-slid',y>0); if(y===0||y>=(main._wsMx||1e9))main._wsHold=false; }
if(typeof addEventListener!=='undefined'){
  addEventListener('scroll',e=>{ const el=e.target, main=wsMain(el); if(!main||!wsMobile())return; if(el._wsJump||Date.now()<(el._wsJumpUntil||0)||!(Date.now()-(window._wsTouchAt||0)<2500)){ el._wsLast=el.scrollTop; return; } /* only a finger (drag or its fling) slides the header; programmatic scrolls (jump chips, restoring a remembered position) do not, so the tab row and chips stay reachable */ /* a jump-chip scroll is not a finger drag: do not turn it into header slide (it ate the jump, cafe 12-04) */ const st=el.scrollTop, last=el._wsLast??st; el._wsLast=st; let y=main._wsy||0;
    if(!y)main._wsMx=wsMax(main,el); const mx=main._wsMx||0;
    const dlt=st-last; if(dlt>0&&st>0&&y<mx){ const d=Math.min(mx-y,dlt); y+=d; wsSet(main,y); el.scrollTop=Math.max(0,st-d); el._wsLast=el.scrollTop; } /* 이번에 움직인 만큼만(누적 위치가 아니라 변화량): 휴대폰이 스크롤 위치 되돌리기를 무시해도 손가락 속도와 같게(사용자 11-08: 너무 빨리 밀려 들어감) */
    else if(dlt<0&&y>0){ const d=Math.min(y,-dlt); wsSet(main,y-d); if(st>0)el.scrollTop=st+d; el._wsLast=el.scrollTop; } /* owner 12-13 (mobile-fix 11): scrolling back up brings the rows down with the finger anywhere in the list, not only at the top */
    else if(st<=0&&st<last&&y>0){ wsSet(main,0); }
    wsSettleLater(main,el);  /* 목록 맨 위에 닿으면 위 줄을 모두 펼친다: 올라온 거리만큼만 내리면 짧은 목록·관성 스크롤에서 반쯤 접힌 채 남았다(검수 11-11) */ },{capture:true,passive:true});
  let tY=null, tEl=null;
  addEventListener('touchstart',e=>{ if(e.touches.length!==1)return; const chip=e.target.closest&&e.target.closest('.stk-jump'); if(chip){ window._wsTouchAt=0; tEl=null; return; } /* a tap on a jump chip is not a drag */ /* a finger on the page cancels a pending jump: wsStackJump listens for touchstart itself */ window._wsTouchAt=Date.now(); const el=e.target.closest&&e.target.closest('.ws-scroll,.ws-own,.ibx-list,article.ibm'); tEl=el&&wsMain(el)?el:null; if(tEl)window._wsFinger=true; tY=e.touches[0].clientY; },{passive:true});
  const finishTouch=e=>{
    if(e.touches.length)return;
    const el=tEl; tEl=null; tY=null; window._wsFinger=false;
    const main=wsMain(el); if(main)wsSettleLater(main,el);
  };
  addEventListener('touchend',finishTouch,{passive:true});
  addEventListener('touchcancel',finishTouch,{passive:true});
  addEventListener('touchmove',e=>{ window._wsFinger=true;  if(e.target.closest&&e.target.closest('.stk-jump'))return; window._wsTouchAt=Date.now(); if(!tEl||tY==null||!wsMobile())return; const cy=e.touches[0].clientY, dy=cy-tY; tY=cy; const main=wsMain(tEl); if(!main)return; const y=main._wsy||0;
    if(tEl.dataset.rosterPan!=='x'&&dy>0&&tEl.scrollTop<=0&&y>0)wsSet(main,Math.max(0,y-dy)); },{passive:true}); }

// Refit after a filter opens or browser chrome changes height, without replacing the reading DOM.
let _workspaceObserver=null;
function workspaceRefit(){wsViewport();document.querySelectorAll('.ws-panel:not([hidden])').forEach(panel=>panel._workspaceFit?.());workspaceObserve();}
/* 휴대폰 작업 화면 높이는 실제로 보이는 높이(--app-h)와 실제 하단 탭 높이(--bnav-real)로 잡는다(30_mobile_workspace.css).
   안드로이드 3버튼 내비·주소창·삼성 인터넷 아래 도구 막대에서는 100vh·100dvh가 보이는 영역보다 커져 목록 끝과 페이지 넘김 버튼이
   하단 탭 밑에 깔려 끝까지 내려도 안 보였다(카페 11-16 낙하산·마스터쉐프). 글자 입력 중(키보드)·확대 중에는 바꾸지 않는다 */
function wsViewport(){ if(typeof document==='undefined')return; const r=document.documentElement,v=window.visualViewport,ae=document.activeElement;
  if(ae&&ae.matches&&ae.matches('input:not([type=button],[type=checkbox],[type=radio],[type=range]),textarea,select,[contenteditable=true]')&&(!v||v.height<innerHeight*.8))return; /* 12-06: skip only while the soft keyboard is really up; a focused search box with no keyboard must not freeze a stale height (black band above the bottom nav) */
  const zoomed=v&&Math.abs((v.scale||1)-1)>.01, h=Math.round(v&&!zoomed?Math.min(innerHeight,v.offsetTop+v.height):innerHeight), gap=Math.max(0,innerHeight-h);
  const set=(k,val)=>{ if(r.style.getPropertyValue(k)!==val)r.style.setProperty(k,val); };
  /* h is the bottom of the visible viewport, not its height. Reserve its
     top offset too when a phone toolbar or the keyboard moves the view. */
  const top=v&&!zoomed?Math.max(0,Math.round(Math.min(v.offsetTop,innerHeight-v.height))):0;
  set('--app-h',h+'px'); set('--vv-gap',gap+'px'); set('--vv-top',top+'px');
  const nav=document.querySelector('#app .bnav'), bh=nav&&nav.offsetHeight; if(bh)set('--bnav-real',bh+'px'); }
if(typeof addEventListener!=='undefined'){ const sync=()=>requestAnimationFrame(wsViewport); addEventListener('resize',sync); addEventListener('orientationchange',sync); addEventListener('focusout',()=>setTimeout(sync,350)); window.visualViewport?.addEventListener('resize',sync); window.visualViewport?.addEventListener('scroll',sync);
  /* 12-06 (cafe "밑에 검은화면으로 짤려요", Samsung Internet): the toolbar can show/hide without a resize event, leaving --app-h / --vv-gap stale and a black strip between the content and the bottom nav. Re-measure on scroll/touch/visibility and on a slow timer (two reads, writes only when the value changed) */
  let st=0; const soon=()=>{ if(st)return; st=setTimeout(()=>{ st=0; wsViewport(); },120); }; addEventListener('scroll',soon,{capture:true,passive:true}); addEventListener('touchend',soon,{passive:true}); addEventListener('pageshow',sync); document.addEventListener('visibilitychange',()=>{ if(!document.hidden)sync(); }); setInterval(()=>{ if(!document.hidden)wsViewport(); },1000); }
function workspaceObserve(){if(typeof ResizeObserver==='undefined')return;
 if(!_workspaceObserver)_workspaceObserver=new ResizeObserver(entries=>{requestAnimationFrame(()=>entries.forEach(({target})=>{if(!target.isConnected)return;const panel=target.parentElement;if(!panel.matches('.ws-panel')||panel.hidden)return;panel._workspaceFit?.();const next=panel.querySelector(':scope > .ws-scroll');if(next!==target){_workspaceObserver.unobserve(target);if(next)_workspaceObserver.observe(next);}}));});
 _workspaceObserver.disconnect();document.querySelectorAll('.ws-panel > .ws-scroll').forEach(scroll=>_workspaceObserver.observe(scroll));
}

function workspaceReveal(selector){
  const panel=document.querySelector(selector)?.closest('.ws-panel');
  if(panel&&panel.hidden){ const deck=panel.parentElement,bar=deck.parentElement.querySelector(':scope > .ws-pages,:scope > .ws-navigation > .ws-pages,:scope > .roster-heading .ws-pages')||document.querySelector('#app .fm-sub>.ws-pages')||document.querySelector('#app main.content nav.subtabs>.ws-pages');
    const columns=+deck.style.getPropertyValue('--ws-columns')||1;
    bar?.querySelector(`[data-ws-page="${panel._wsPage??Math.floor([...deck.children].indexOf(panel)/columns)}"]`)?.click(); }
  const fb=document.querySelector(selector)?.closest('.fbar-p[hidden]')?.closest('[data-fbar]'); if(fb)A.fbarTog(fb.dataset.fbar); /* 필터 바 칸 안의 조건이면 칸을 연다 */
  try{ fitPagesReveal(document.querySelector(selector)); }catch(e){} /* PC 목록 쪽 나눔의 다른 쪽에 있으면 그 쪽으로(UI 3단계 3-0) */
}

function workspaceDetail(){
  const sheet=document.querySelector('#sheet .psh'),nav=sheet?.querySelector(':scope > .pf-topnav');
  if(!nav||UI.ptab!=='rec'||sheet.classList.contains('ws-detail'))return;
  if(matchMedia('(max-width:699px) and (min-height:600px)').matches)return; /* 휴대폰 세로: 프로필·버튼 아래 고정 칸에 기록이 2~3줄만 보였다. 다른 탭처럼 창 전체를 스크롤한다 */
  sheet.classList.add('ws-detail');
  const body=document.createElement('div');body.className='ws-detail-body';
  let node=nav.nextSibling;while(node){const next=node.nextSibling;body.append(node);node=next;}
  sheet.append(body);workspaceFit(body);
}
