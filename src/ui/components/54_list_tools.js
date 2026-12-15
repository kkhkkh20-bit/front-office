/* ---------- 목록 공통(UI 2단계 2-3·2-4): 줄 누르기와 필터 바 ----------
   줄 누르기: 줄 전체가 상세(보통 선수 화면)를 연다. 줄 안의 버튼·링크는 자기 동작이 먼저다(클릭 처리기가 가장 가까운 data-a를 고른다).
   키보드: 줄에 초점이 가고 Enter·Space로 연다. 줄마다 남기는 버튼은 그 목록의 대표 동작 하나만.
   필터 바: [검색][필터 n] 한 줄 + 고른 조건 칩(하나씩 지우기). 나머지 조건은 '필터'를 누르면 열리는 칸(PC 펼침, 휴대폰 바텀시트) 안에 둔다.
   조건 버튼은 화면이 쓰던 그대로(optRow의 opt, 화면별 data-a, select)라 UI 상태 이름과 저장된 값이 바뀌지 않는다. */
function rowTap(a,v,label){ return ` data-rowtap data-a="${esc(a)}" data-v="${esc(String(v??''))}" tabindex="0" role="button"${label?` aria-label="${esc(label)}"`:''}`; }
/* 줄 안의 선수 이름 버튼(pMini 등)은 줄과 같은 동작이면 겉모양만 남긴다: 버튼 안에 버튼이 겹치지 않게 */
function rowQuiet(html){ return String(html).replace(/^<button class="([^"]*)" data-a="player" data-v="[^"]*">([\s\S]*)<\/button>$/,'<span class="$1">$2</span>'); }
/* 줄 안에 대표 버튼(data-rowgo)이 있는 줄: 줄의 빈 곳을 눌러도 그 버튼을 누른 것과 같다. 키보드 초점은 그 버튼 하나(줄마다 한 번) */
function rowProxy(){ return ' data-rowtap="proxy"'; }
document.addEventListener('click',e=>{ const t=e.target; if(!t||!t.closest)return; const row=t.closest('[data-rowtap="proxy"]'); if(!row)return; const c=t.closest('button,a,input,select,textarea,label,summary,details,[data-a],[data-tip],[tabindex]'); if(c&&row.contains(c)&&c!==row)return; const go=row.querySelector('[data-rowgo]'); if(!go||go.disabled)return; e.preventDefault(); e.stopPropagation(); go.click(); },true);
document.addEventListener('keydown',e=>{ if(e.key!=='Enter'&&e.key!==' ')return; const t=e.target; if(!t||!t.matches||!t.matches('[data-rowtap]:not([data-rowtap="proxy"])'))return; e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat)t.click(); },true);

/* o: {id, q:{k|a, v, ph, label, html}, groups:[{l, k(optRow)|a(data-a), x, vp, cur, def, opts:[[v,l]], html, chip:{l, a, k, v, x}}], side, extra, reset:{a,v}, cls}
   그룹 cur!==def면 적용 중: 칩으로 보이고 칩을 누르면 def로 돌아간다. html 그룹은 chip을 직접 준다(없으면 칩 없음) */
function filterBar(o){ const id=o.id, open=UI.fbarOpen===id, G0=(o.groups||[]).filter(Boolean);
  const dropdown=o.dropdown!==false;
  const lab=(g,v)=>{ const x=(g.opts||[]).find(([k])=>String(k)===String(v)); return x?String(x[1]).replace(/<i class="cnt">[^<]*<\/i>/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim():String(v); };
  /* owner 12-05: phones hide the group label, so a select showing only "전체"/"숨김" said nothing; generic option texts carry the group name ("포지션 전체") */
const fbOptL=(g,l)=>{ const t=String(l).replace(/<[^>]*>/g,'').trim(); return !g.short&&/^(전체|모두|숨김|표시|없음|기본|모든 [^ ]+)$/.test(t)&&g.l&&!t.includes(g.l)?`${String(g.l).replace(/<[^>]*>/g,'')} ${t}`:t; };
const ctl=g=>g.html!=null?g.html:dropdown?`<select data-list-action="${esc(g.k||g.a)}"${g.k?' data-list-key="1"':''}${g.x!=null?` data-list-x="${esc(String(g.x))}"`:''} aria-label="${esc(g.l)}">${g.opts.map(([v,l])=>`<option value="${esc((g.vp||'')+v)}"${String(g.cur)===String(v)?' selected':''}>${esc(fbOptL(g,l))}</option>`).join('')}</select>`:g.k?optRow(g.k,g.cur,g.opts,g.x):`<span class="chips optrow${g.cls?' '+g.cls:''}" role="group">${g.opts.map(([v,l])=>{ const on=String(g.cur)===String(v); return `<button type="button" data-a="${g.a}" data-v="${esc((g.vp||'')+v)}" class="${on?'on':''}" aria-pressed="${on}">${l}</button>`; }).join('')}</span>`;
  const clr=c=>c.k?`data-a="opt" data-k="${esc(c.k)}"${c.x!=null?` data-x="${esc(String(c.x))}"`:''} data-v="${esc(String(c.v??''))}"`:`data-a="${esc(c.a)}" data-v="${esc(String(c.v??''))}"`;
  const chips=[]; const q=null;
  if(q&&q.v)chips.push({l:`‘${q.v}’`,c:q.clear||(q.a?{k:q.a,v:''}:{a:'fbqClear',v:q.k})});
  for(const g of G0){ if(g.chip){ chips.push({l:g.chip.l,c:g.chip}); continue; } if(g.html!=null||g.nochip||String(g.cur)===String(g.def))continue; chips.push({l:`${g.l} ${lab(g,g.cur)}`,c:g.k?{k:g.k,x:g.x,v:g.def}:{a:g.a,v:(g.vp||'')+g.def}}); }
  const n=chips.length-(q&&q.v?1:0); (UI._fbar=UI._fbar||{})[id]=chips.map(x=>x.c);
  const search=!q?'':q.html!=null?q.html:`<input type="search" class="fbar-q" ${q.a?`data-a="${esc(q.a)}"`:`data-fbq="${esc(q.k)}"`} value="${esc(q.v||'')}" placeholder="${esc(q.ph||'이름 검색')}" aria-label="${esc(q.label||q.ph||'이름 검색')}" enterkeyhint="search" autocomplete="off">`;
  const pos=UI._fbPos&&UI._fbPos[id]; const st=open&&pos&&innerWidth>700?` style="top:${pos.t}px;left:${pos.l}px"`:'';
  if(open)setTimeout(()=>fbarPlace(id),0);
  /* inline: 넓은 화면에서는 조건을 버튼 안에 숨기지 않고 바로 펼쳐 둔다(제보 11-16 '선수단 필터를 일일이 눌러야 해서 귀찮다'). 휴대폰은 그대로 버튼+바텀시트 */
  // Keep quick selects on the toolbar. The remaining selects use the existing
  // anchored dialog / phone sheet, with one instance of each control.
  const compact=o.quick!=null;
  const quick=compact?o.quick:0;
  // 자주 쓰는 조건만 펼쳐도 접은 조건은 필터 수와 초기화에 포함한다.
  const inl=compact?'':o.inline||dropdown?`<div class="fbar-inl" role="group" aria-label="조건">${G0.slice(0,o.inlineLimit).map(g=>`<div class="fbar-ig"><span class="fbar-gl">${g.l}</span>${ctl(g)}</div>`).join('')}${o.extra||''}${dropdown&&(chips.length||o.reset)&&o.reset!==false?`<button type="button" class="tc-i" ${o.reset?clr(o.reset):`data-a="fbarReset" data-v="${esc(id)}"`}>초기화</button>`:''}</div>`:'';
  return `<div class="fbar${o.cls?' '+o.cls:''}${compact?' fbar-compact':o.inline?' fbar-inline':''}${dropdown&&!compact?' fbar-selects':''}" data-fbar="${esc(id)}"><div class="fbar-row">${search}${G0.slice(0,quick).map(ctl).join('')}<button type="button" class="btn small fbar-b${n?' on':''}" data-a="fbarTog" data-v="${esc(id)}" aria-haspopup="dialog" aria-expanded="${open}" aria-controls="fbp-${esc(id)}">필터${n?` <b class="fbar-n">${n}</b>`:''}</button>${o.side||''}${!compact&&chips.length?`<span class="fbar-chips" role="group" aria-label="적용 중인 조건">${chips.map(x=>`<button type="button" class="fbar-chip" ${clr(x.c)} aria-label="${esc(x.l)} 조건 지우기" title="조건 지우기">${esc(x.l)}<i aria-hidden="true">✕</i></button>`).join('')}</span>`:''}</div>${inl}
    ${dropdown&&!compact?'':`<div class="fbar-p" id="fbp-${esc(id)}" role="dialog" aria-label="필터"${open?'':' hidden'}${st}><div class="fbar-ph"><b>필터</b>${(chips.length||o.reset)&&o.reset!==false?`<button type="button" class="fbar-clr" ${o.reset?clr(o.reset):`data-a="fbarReset" data-v="${esc(id)}"`}>모두 지우기</button>`:''}<button type="button" class="btn small fbar-x" data-a="fbarTog" data-v="${esc(id)}">닫기</button></div><div class="fbar-body">${G0.slice(quick).map(g=>`<div class="fbar-g"><span class="fbar-gl">${g.l}</span>${ctl(g)}</div>`).join('')}${o.extra||''}</div></div>`}</div>`; }
document.addEventListener('change',e=>{const el=e.target;if(!el?.matches?.('select[data-list-action]'))return;const a=el.dataset.listAction;const foc=document.activeElement===el,lx=el.dataset.listX;queueMicrotask(()=>{if(!foc||el.isConnected)return;const n=[...document.querySelectorAll('select[data-list-action]')].find(x=>x.dataset.listAction===a&&x.dataset.listX===lx);if(n)try{n.focus({preventScroll:true});}catch(_){}}); /* cafe 12-02: keep focus on a filter select that re-renders, so arrow keys step through it (coach roles) */if(el.dataset.listKey)selApply({dataset:{a,v:el.dataset.listX},value:el.value,tagName:'SELECT'},e);else if(typeof A[a]==='function')A[a](el.value,el,e);else selApply({dataset:{a},value:el.value,tagName:'SELECT'},e);});
/* One read-only search. Results are rebuilt from the current save, never cached by name. */
function globalSearchRows(query){
  if(!G)return [];const q=String(query||'').trim().normalize('NFKC').toLocaleLowerCase('ko');if(!q)return [];
  const rows=[],seen=new Set(),add=(key,name,label,a,v)=>{if(!name||seen.has(key)||!String(name).normalize('NFKC').toLocaleLowerCase('ko').includes(q))return;seen.add(key);rows.push({key,name:String(name),label,a,v:String(v)});};
  for(const p of Object.values(G.players||{}))if(!p.persona)add('player:'+p.id,p.name,`${p.prospect?'드래프트 후보':p.team!=null&&team(p.team)?tname(p.team):'무적 선수'} · ${p.isP?'투수':POSK[p.pos]||'야수'}`,'player',p.id);
  for(const p of Object.values(G.arch||{}))if(p&&p.id!=null&&!G.players[p.id])add('player:'+p.id,p.name,'은퇴 선수','player',p.id);
  for(const e of G.ovp?.L||[])add('overseas:'+e.i,e.n,`${e.l||'해외'} · 해외 선수`,'ovlPlayer',e.i);
  for(const e of [...(G.wps?.L||[]),...(typeof ovrAll==='function'?ovrAll():[]),...(G.ovr?.A||[])])add('overseas:'+e.i,e.n,`${OVL_LBL[e.lg]||e.lg} · ${ovlNm(e.lg,e.c)} · ${e.ret?'은퇴 선수':e.out?'이전 소속 선수':'해외 선수'}`,'ovlPlayer',e.i);
  for(const lg of (typeof WPS_LGS==='undefined'?[]:WPS_LGS))for(let c=0;c<(OVL_C[lg]||[]).length;c++)add('overseas-club:'+lg+':'+c,ovlNm(lg,c),`${OVL_LBL[lg]} · 해외 구단`,'ovlClub',lg+':'+c);
  for(const t of G.teams||[]){add('club:'+t.id,tname(t.id),'구단','lteamGo',t.id);const m=G.mgr?.[t.id];if(m)add('manager:'+t.id,m.name,`${tname(t.id)} · 감독`,'person',t.id===G.user?'mgr':'omgr:'+t.id);
    for(const [role,c]of Object.entries(G.coach?.[t.id]||{}))if(c&&typeof c==='object')add('coach:'+t.id+':'+role,c.name,`${tname(t.id)} · ${CROLE[role]?.l||'코치'}`,'person',t.id===G.user?'c:'+role:'oc:'+t.id+':'+role);
    for(const [kind,list]of Object.entries(G.lgStaff?.[t.id]||{}))if(['sc','an'].includes(kind)&&Array.isArray(list))for(const s of list)add('staff:'+kind+':'+s.id,s.name,`${tname(t.id)} · ${kind==='sc'?'스카우트':'분석원'}`,'person',`ost:${kind}:${t.id}:${s.id}`);
  }
  for(const [kind,list]of [['sc',G.scouts],['an',G.analysts]])for(const s of list||[])add('staff:'+kind+':'+s.id,s.name,kind==='sc'?'우리 스카우트':'우리 분석원','person',kind+':'+s.id);
  for(const [kind,list,label]of [['mgr',G.mmarket,'감독'],['coach',G.cmarket,'코치'],['sc',G.scoutMarket,'스카우트'],['an',G.amarket,'분석원']])for(const s of list||[])add('candidate:'+kind+':'+s.id,s.name,label+' 채용 후보','globalSearchCandidate',kind+':'+s.id);
  /* owner 12-05: pages ('화면': every tab, folder and sub-page) come first; they replace the old side-menu-only '메뉴' rows */
  const scr=typeof screenRows==='function'?screenRows(query):[];
  return [...scr,...rows.sort((a,b)=>(a.name===query?-1:0)-(b.name===query?-1:0)||a.name.localeCompare(b.name,'ko')||a.key.localeCompare(b.key)).slice(0,60)];
}
function globalSearchResults(query){const rows=globalSearchRows(query);return !String(query||'').trim()?'<p class="small muted">선수·스태프·구단 이름이나 화면 이름(예: 대출, 순위)을 입력하세요.</p>':rows.length?rows.map(x=>`<button type="button" data-a="globalSearchOpen" data-v="${esc(x.key)}"${x.screen?' class="gs-screen"':''}><b>${esc(x.name)}</b><span>${esc(x.label)}</span></button>`).join(''):'<p class="small muted">검색 결과가 없습니다.</p>';}
function globalSearchHeader(){const s=UI.globalSearch||{},icon='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="2"/></svg>';return `<div class="gsearch"><button type="button" class="gsearch-toggle" data-global-search-toggle data-a="globalSearchToggle" aria-label="통합검색" aria-expanded="${!!s.open}">${icon}<span>선수·구단·화면 검색</span><kbd>/</kbd></button><section class="gsearch-panel" data-global-search-panel role="search" aria-label="통합검색"${s.open?'':' hidden'}><div class="gsearch-field"><label><span class="sr-only">통합검색</span><input type="search" data-global-search-input data-search-epoch="${UI.globalSearchEpoch||0}" maxlength="50" value="${esc(s.q||'')}" placeholder="선수·스태프·구단·화면" autocomplete="off" enterkeyhint="search"></label><button type="button" class="btn gsearch-all" data-a="go" data-v="league:players">전체 선수 <span aria-hidden="true">›</span></button></div><button type="button" class="gsearch-close" data-a="globalSearchClose" aria-label="통합검색 닫기">×</button><div class="gsearch-results" data-global-search-results>${s.open?globalSearchResults(s.q):''}</div></section></div>`;}
function globalSearchClose(focus){UI.globalSearch={q:UI.globalSearch?.q||'',open:false};const p=document.querySelector('[data-global-search-panel]');if(p)p.hidden=true;const b=document.querySelector('[data-global-search-toggle]');if(b){b.setAttribute('aria-expanded','false');if(focus)b.focus();}}
Object.assign(A,{
 globalSearchToggle(){const panel=document.querySelector('[data-global-search-panel]');if(!panel)return;if(!panel.hidden){globalSearchClose(true);return;}UI.globalSearch={q:UI.globalSearch?.q||'',open:true};panel.hidden=false;document.querySelector('[data-global-search-toggle]')?.setAttribute('aria-expanded','true');panel.querySelector('[data-global-search-input]').focus();},
 globalSearchClose(){globalSearchClose(true);},
 globalSearchOpen(key){const row=globalSearchRows(UI.globalSearch?.q).find(x=>x.key===key);if(!row)return;globalSearchClose(false);A[row.a](row.v);}
});
 A.globalSearchCandidate=value=>{const i=value.indexOf(':'),kind=value.slice(0,i),id=value.slice(i+1),list=kind==='mgr'?G.mmarket:kind==='coach'?G.cmarket:kind==='sc'?G.scoutMarket:G.amarket,c=(list||[]).find(x=>String(x.id)===id);if(!c)return;
  if(kind==='mgr'){A.mgrCandidate(c.id);return;}UI.pg=UI.pg||{};
  if(kind==='coach'){UI.crole=c.role;UI.csort='tot';UI.cmode='free';UI.cmkView='t';UI.cmkOpen=c.id;const L=cmkList(G.cmarket,c.role,'','tot');UI.pg['cmt'+c.role+'tot']=Math.floor(L.findIndex(x=>x.id===c.id)/CMK_ROWS);}
  else if(kind==='sc'){UI.scF='all';const L=(G.scoutMarket||[]).slice().sort((a,b)=>b.skill-a.skill||a.sal-b.sal);UI.pg.scmall=Math.floor(L.findIndex(x=>x.id===c.id)/cardPageSize());}else UI.anF='all';
  A.smkGo(kind);const selector='[data-staff-id="'+CSS.escape(id)+'"]';if(typeof workspaceReveal==='function')workspaceReveal(selector);document.querySelector(selector)?.scrollIntoView({block:'nearest'});
 };
function globalSearchFocusKeep(){const el=document.activeElement;if(!G||!UI.globalSearch?.open||!el?.matches?.('[data-global-search-input]')||el.dataset.searchEpoch!==String(UI.globalSearchEpoch||0))return null;UI.globalSearch={q:el.value,open:true};return {g:G,epoch:UI.globalSearchEpoch||0,tab:UI.tab,title:UI.title,sheet:UI.sheet,person:UI.person,meet:UI.meet,el,start:el.selectionStart,end:el.selectionEnd,direction:el.selectionDirection};}
function globalSearchFocusRestore(m){if(!m||m.g!==G||m.epoch!==(UI.globalSearchEpoch||0)||m.tab!==UI.tab||m.title!==UI.title||m.sheet!==UI.sheet||m.person!==UI.person||m.meet!==UI.meet||!UI.globalSearch?.open)return;const el=document.querySelector('[data-global-search-input]');if(!el||el.closest('[data-global-search-panel]')?.hidden)return;const active=document.activeElement;if(active&&active!==document.body&&active!==document.documentElement&&active!==m.el&&active!==el&&active.isConnected)return;el.focus({preventScroll:true});if(m.start!=null&&m.end!=null)el.setSelectionRange(m.start,m.end,m.direction||'none');}
function globalSearchInput(el){if(!UI.globalSearch?.open||el.dataset.searchEpoch!==String(UI.globalSearchEpoch||0))return;UI.globalSearch={q:el.value,open:true};const live=document.querySelector('[data-global-search-input]');if(live&&live!==el)live.value=el.value;const results=document.querySelector('[data-global-search-results]');if(results)results.innerHTML=globalSearchResults(el.value);}
document.addEventListener('input',e=>{if(e.target?.matches?.('[data-global-search-input]')&&!e.isComposing)globalSearchInput(e.target);});
document.addEventListener('compositionend',e=>{if(e.target?.matches?.('[data-global-search-input]'))globalSearchInput(e.target);});
document.addEventListener('pointerdown',e=>{if(UI.globalSearch?.open&&!e.target?.closest?.('.gsearch'))globalSearchClose(false);});
document.addEventListener('keydown',e=>{if(e.isComposing)return;const panel=document.querySelector('[data-global-search-panel]');if(panel&&!panel.hidden){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();globalSearchClose(true);return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){const b=[...panel.querySelectorAll('[data-a="globalSearchOpen"]')];if(b.length){e.preventDefault();const i=b.indexOf(document.activeElement);b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length].focus();}}if(e.key==='Enter'&&e.target?.matches?.('[data-global-search-input]')){e.preventDefault();panel.querySelector('[data-a="globalSearchOpen"]')?.click();}return;}if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.closest?.('input,textarea,select,[contenteditable="true"]')){const b=document.querySelector('[data-global-search-toggle]');if(b){e.preventDefault();b.click();}}},true);
/* cafe 12-05: big screens zoom the page (appZoom); fixed popups are placed in zoomed px, so the anchor rect (device px) is divided by the zoom */
function zRect(el){ const Z=uiZ()||1, q=el.getBoundingClientRect(); return {left:q.left/Z,right:q.right/Z,top:q.top/Z,bottom:q.bottom/Z}; }
function fbarPlace(id){ const b=document.querySelector(`[data-fbar="${CSS.escape(id)}"] .fbar-b`), p=b&&b.closest('.fbar').querySelector('.fbar-p'); if(!p||p.hidden)return;
  if(innerWidth<=700){ p.style.top=''; p.style.left=''; document.documentElement.classList.add('fbar-sheet-open'); return; }
  const Z=uiZ()||1, r=zRect(b), w=p.offsetWidth||320, t=Math.round(r.bottom+4), l=Math.round(Math.max(8,Math.min(r.left,innerWidth/Z-w-8)));
  p.style.top=t+'px'; p.style.left=l+'px'; p.style.maxHeight=Math.max(160,innerHeight/Z-t-12)+'px'; (UI._fbPos=UI._fbPos||{})[id]={t,l}; }
function fbarClose(focus){ const id=UI.fbarOpen; if(id==null)return; UI.fbarOpen=null; document.documentElement.classList.remove('fbar-sheet-open');
  const f=document.querySelector(`[data-fbar="${CSS.escape(id)}"]`); if(!f)return; const p=f.querySelector('.fbar-p'), b=f.querySelector('.fbar-b'); if(p)p.hidden=true; if(b){ b.setAttribute('aria-expanded','false'); if(focus)b.focus({preventScroll:true}); } }
A.fbarTog=id=>{ if(UI.fbarOpen===id){ fbarClose(true); return; } fbarClose(); UI.fbarOpen=id; const f=document.querySelector(`[data-fbar="${CSS.escape(id)}"]`); if(!f){ render(); return; }
  const p=f.querySelector('.fbar-p'), b=f.querySelector('.fbar-b'); p.hidden=false; b.setAttribute('aria-expanded','true'); fbarPlace(id); const x=p.querySelector('button.on,select,input,button:not(.fbar-x)'); if(x)x.focus({preventScroll:true}); };
/* 모두 지우기: 칩마다 지우기 동작을 차례로(화면은 마지막에 한 번 다시 그린다) */
A.fbarReset=id=>{ const L=(UI._fbar||{})[id]||[]; const r0=render; let n=0; render=()=>{ n++; }; try{ for(const c of L){ if(c.k)selApply({dataset:{a:c.k,v:c.x},value:c.v,tagName:'SELECT',files:null}); else if(A[c.a])A[c.a](c.v,{dataset:{v:c.v}}); } }finally{ render=r0; } render(); };
A.fbqClear=k=>{ UI[k]=''; render(); }; /* 검색어 칩 */
document.addEventListener('change',e=>{ const el=e.target.closest&&e.target.closest('[data-fbq]'); if(!el)return; UI[el.dataset.fbq]=el.value.trim(); render(); });
document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.matches&&e.target.matches('.fbar-q')&&!e.target.form){ e.preventDefault(); e.target.blur(); } });
/* 바깥을 누르면 닫는다(그 누름은 원래 대상에 그대로 간다). 휴대폰 바텀시트 바깥(어두운 바탕)은 닫기만 */
window.addEventListener('pointerdown',e=>{ if(UI.fbarOpen==null)return; if(!document.querySelector('[data-fbar="'+CSS.escape(UI.fbarOpen)+'"] .fbar-p:not([hidden])')){ UI.fbarOpen=null; document.documentElement.classList.remove('fbar-sheet-open'); return; } /* 다른 화면으로 옮겨 칸이 없어졌으면 상태만 정리 */ const t=e.target; if(t&&t.closest&&(t.closest('.fbar-p')||t.closest('.fbar-b')))return;
  const sheet=innerWidth<=700; fbarClose();
  if(sheet){ e.preventDefault(); const stop=ev=>{ ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click',stop,{capture:true,once:true}); setTimeout(()=>window.removeEventListener('click',stop,{capture:true}),500); } },true);
window.addEventListener('keydown',e=>{ if(UI.fbarOpen==null||e.key!=='Escape')return; if(!document.querySelector(`[data-fbar="${CSS.escape(UI.fbarOpen)}"] .fbar-p:not([hidden])`))return; e.preventDefault(); e.stopImmediatePropagation(); fbarClose(true); },true);
window.addEventListener('scroll',()=>{ if(UI.fbarOpen!=null&&innerWidth>700)fbarPlace(UI.fbarOpen); },{capture:true,passive:true});
/* 목록 안 ⋯(mm-fixed): 칸(ws-panel)이 넘침을 잘라 PC 펼침이 가려지지 않게 화면 기준으로 띄운다 */
document.addEventListener('click',e=>{ const b=e.target&&e.target.closest&&e.target.closest('.mm-fixed>[data-mmenu]'); if(!b||innerWidth<=700)return; const m=b.closest('.mmenu'), p=m.querySelector('.mmenu-p'); if(!m.classList.contains('open')||!p)return;
  const Z=uiZ()||1, r=zRect(b), w=p.offsetWidth, h=p.offsetHeight, up=r.bottom+h+8>innerHeight/Z; p.style.position='fixed'; p.style.top=Math.round(up?Math.max(8,r.top-h-4):r.bottom+4)+'px'; p.style.bottom='auto'; p.style.left=Math.round(Math.max(8,Math.min(r.right-w,innerWidth/Z-w-8)))+'px'; p.style.right='auto'; });

/* Shared list settings dialog: native modal focus containment, body scrolling and focus return. */
let LIST_SHEET=null;
function listSheetClose(){
  const state=LIST_SHEET; if(!state)return; LIST_SHEET=null;
  state.dialog.close(); state.dialog.remove(); document.documentElement.classList.remove('list-sheet-open');
  const target=state.returnTo?.(); if(target)target.focus({preventScroll:true});
}
function listSheetBody(html){
  const dialog=LIST_SHEET?.dialog; if(!dialog)return;
  const body=dialog.querySelector('.list-sheet-body'), scroll=body.scrollTop, focus=document.activeElement;
  const action=focus?.dataset?.cpick, value=focus?.dataset?.v;
  body.innerHTML=html; body.scrollTop=scroll;
  if(action){ const target=[...body.querySelectorAll('[data-cpick]')].find(e=>e.dataset.cpick===action&&e.dataset.v===value&&!e.disabled); (target||body.querySelector('input,button'))?.focus({preventScroll:true}); }
}
function listSheetOpen(title,html,onAction,returnTo){
  listSheetClose(); if(typeof fbarClose==='function')fbarClose();
  const dialog=document.createElement('dialog'); dialog.className='list-sheet'; dialog.setAttribute('aria-label',title); dialog.setAttribute('aria-modal','true');
  dialog.innerHTML=`<header class="list-sheet-head"><h2>${esc(title)}</h2><button type="button" class="btn" data-list-sheet-close>닫기</button></header><div class="list-sheet-body"></div>`;
  LIST_SHEET={dialog,onAction,returnTo,phone:innerWidth<=TWP_W}; document.body.append(dialog); listSheetBody(html);
  dialog.addEventListener('cancel',e=>{e.preventDefault();listSheetClose();});
  dialog.addEventListener('click',e=>{
    if(e.target.closest('[data-list-sheet-close]'))return listSheetClose();
    if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return listSheetClose();}
    const button=e.target.closest('button[data-cpick]'); if(button)onAction(button.dataset.cpick,button.dataset.v);
  });
  dialog.addEventListener('change',e=>{if(e.target.matches('input[data-cpick]'))onAction(e.target.dataset.cpick,e.target.dataset.v);});
  document.documentElement.classList.add('list-sheet-open'); dialog.showModal(); dialog.querySelector('[data-list-sheet-close]').focus();
}
window.addEventListener('keydown',e=>{if(!LIST_SHEET||e.key!=='Escape')return;e.preventDefault();e.stopImmediatePropagation();listSheetClose();},true);
window.addEventListener('resize',()=>{if(LIST_SHEET&&LIST_SHEET.phone!==(innerWidth<=TWP_W))listSheetClose();});
