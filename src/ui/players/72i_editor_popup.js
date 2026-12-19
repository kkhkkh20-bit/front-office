/* The pencil opens a contextual editor or the session finder. Tools keeps the full editor,
   bulk import, history and hidden-value controls available on any game screen.
   The player popup stages changes in UI.edrPP, checked through the same edtApply as table edits. */
/* ---------- pencil dropdown ---------- */
function edrMenuItems(){ const t=edrLockTarget(), v=t.v, L=[];
  const pid=v.startsWith('pp:')?+v.slice(3):null, p=pid!=null?G.players[pid]:null;
  const shownT=UI.tab==='roster'&&G.teams[UI.rosterTeam]?UI.rosterTeam:G.user;
  if(p)L.push(['main',`${p.name} 편집`,'능력·성격·몸·부상·특성·계약·기본 정보']);
  else if(v==='team')L.push(['main','구단 편집','자금·예산·빚·스폰서·모기업·시설·인기·영구결번']);
  else if(v==='identity')L.push(['main','리그·구단 이름 편집','구단 이름·약칭·색']);
  else if(v==='staff')L.push(['main','스태프 편집','감독·코치·스카우트 능력·나이·연봉·계약']);
  const target=UI.edrPP?G.players[UI.edrPP.id]:p;
  if(target&&(target.team!=null||isFree(target)))L.push(['tbl:'+target.id,`${target.name} 표에서 편집`,'같은 구단 선수와 비교하고 여러 칸을 한꺼번에 수정합니다.']);
  if(v!=='team')L.push([`team:${shownT}`,`${tnick(shownT)} 구단 편집`,'자금·예산·빚·스폰서·모기업·시설·인기·영구결번']);
  L.push(['home','선수단 한꺼번에 고치기','표 · 엑셀 · 패치 파일']);
  if(G.rosterSet)L.push(['rs','새 게임용 로스터 저장','현재 명단과 에디터 수정 사항을 함께 저장']);
  L.push(['log','편집 기록','이 저장에서 고친 내용']);
  return L; }
function edrMenuHtml(){ const ack=!!(G.cfg&&G.cfg.edrAck);
  if(!ack)return `<div class="edr-dd-ack"><b>에디터를 사용하기 전에</b>
    <p>검색하거나 살펴보는 것만으로는 편집 표시가 붙지 않습니다.</p>
    <p>능력·계약·재정 등을 바꾸거나 숨은 값 보기를 켜면 이 저장으로 <b>래더와 프런트컵에 참가할 수 없습니다.</b></p>
    <p>되돌려도 편집 표시는 남습니다. 게임을 다시 불러오기 전까지 최근 편집을 최대 ${EDR_UNDO_MAX}건 되돌릴 수 있습니다. 원본은 아래에서 백업하세요.</p>
    <div class="row"><button class="btn primary" data-a="edrMenuAck">확인하고 열기</button><button class="btn" data-a="edrMenuClose">닫기</button></div>
    <button class="btn block edr-backup" data-a="edrBackup">현재 저장 파일 백업</button><div role="status" data-edr-backup></div></div>`;
  const rev=edrRevealOn(), ask=UI.edrMenu&&UI.edrMenu.rev;
  const items=edrMenuItems().map(([v,l,d])=>`<button role="menuitem" class="edr-dd-i" data-a="edrMenuPick" data-v="${esc(v)}"><b>${esc(l)}</b><span>${esc(d)}</span></button>`).join('');
  const revH=ask&&!rev?`<div class="edr-dd-ask"><p>숨은 값 보기를 켜면 이 저장에 편집 표시가 붙습니다(꺼도 남습니다).</p><div class="row"><button class="btn primary" data-a="edrMenuRev" data-v="on">켜기</button><button class="btn" data-a="edrMenuRev" data-v="no">취소</button></div></div>`
    :`<button role="menuitemcheckbox" aria-checked="${rev}" class="edr-dd-i" data-a="edrMenuRev" data-v="${rev?'off':'ask'}"><b>숨은 값 보기 <span class="pill${rev?' good':''}">${rev?'켜짐':'꺼짐'}</span></b><span>실제 능력·잠재력·성격·부상 체질·특성을 모든 화면에 보여 줍니다</span></button>`;
  return `<div class="edr-dd-h">에디터${UI.edrPP||UI.edrFl?'<button class="btn small" data-a="edrMenuClose">← 편집으로</button>':''}</div>${A.edrFind?`<button role="menuitem" class="edr-dd-i" data-a="edrFind"><b>편집 대상 찾기 · Shift+F2</b><span>선수 · 구단 · 스태프 검색 및 편집 버튼 고정</span></button>`:''}${items}${revH}
    <button role="menuitem" class="edr-dd-i" data-a="edrBackup"><b>현재 저장 파일 백업</b><span>적용한 내용까지 파일로 받습니다. 불러오기에서 가져올 수 있습니다.</span></button>
    <div role="status" data-edr-backup></div>`; }
function edrMenuAnchor(){ const L=[...document.querySelectorAll('.fmtop .edr-lock, .edr-lock-m, .edr-lock')].filter(b=>{ const r=b.getBoundingClientRect(); return r.width&&r.height; }); return L[0]||null; }
function edrMenuDraw(){ if(typeof document==='undefined')return; let el=document.getElementById('edr-menu');
  // Keep the draft DOM (values, selection and scroll) mounted while the picker occupies its place.
  const showing=!!UI.edrMenu&&!edrLockWhy();
  for(const id of ['edr-pp','edr-fl']){
    const editor=document.getElementById(id);
    if(editor&&editor.hidden!==showing){
      editor.hidden=showing;
      if(!showing&&typeof edrFlPlace==='function')edrFlPlace(editor);
    }
  }
  if(!showing){ if(el)el.remove(); UI.edrMenu=null; return; }
  if(!el){ el=document.createElement('div'); el.id='edr-menu'; el.className='edr-dd'; el.setAttribute('role','menu'); el.setAttribute('aria-label','에디터 메뉴'); document.body.appendChild(el); }
  const finder=UI.edrMenu.finder&&edrAcked()?UI.edrMenu.finder:null;
  el.classList.toggle('ef-panel',!!finder);
  if(finder)return edrFinder.draw(el,finder);
  el.setAttribute('role',edrAcked()?'menu':'dialog'); el.setAttribute('aria-label','에디터 메뉴');
  el.style.cssText=''; el.innerHTML=edrMenuHtml(); edrMenuPlace(el);
  const f=el.querySelector('button'); if(f)try{ f.focus({preventScroll:true}); }catch(e){} }
function edrMenuPlace(el){
  // A pending finder can still be showing consent. Reposition the visible panel without replacing its contents.
  if(el.classList.contains('ef-panel'))return edrFinder.place(el);
  const b=edrMenuAnchor(), z=uiZ(), W=innerWidth/z, H=innerHeight/z;
  const edge=edrToolbarEdge(), w=Math.min(edge&&H<420?440:320,W-16);
  el.style.width=w+'px';
  if(b){ const r=b.getBoundingClientRect(); el.style.top=(edge||Math.round(Math.min(r.bottom/z+4,Math.max(8,H-420))))+'px'; el.style.left=Math.round(clamp(r.right/z-w,8,W-w-8))+'px'; }
  else { el.style.top='64px'; el.style.left=Math.round((W-w)/2)+'px'; }
  el.style.maxHeight=Math.max(100,H-parseInt(el.style.top)-12)+'px';
}
if(typeof document!=='undefined'){
  document.addEventListener('pointerdown',e=>{ if(!UI.edrMenu)return; if(e.target.closest('#edr-menu,.edr-lock,.edr-lock-m'))return; UI.edrMenu=null; edrMenuDraw(); },true);
  document.addEventListener('keydown',e=>{ if(UI.edrMenu&&e.key==='Escape'){ e.stopImmediatePropagation(); UI.edrMenu=null; edrMenuDraw(); const b=edrMenuAnchor(); if(b)b.focus(); } },true);
  addEventListener('resize',()=>{ const el=document.getElementById('edr-menu'); if(el)edrMenuPlace(el); }); }
/* ---------- player window ---------- */
const PP_TABS=[['basic','요약'],['abil','능력'],['det','세부'],['pers','성격·멘탈'],['body','몸·부상'],['sty','특성'],['pos','포지션'],['pit','구종'],['tw','겸업'],['ct','계약']]; /* tw (cafe 12-15): a two-way player's other side - ratings, potential and traits */
const PP_KEYS={basic:p=>['name','age','no','hand','school','home','edu','nat','team','pop','clrStats'],abil:p=>[...EDT_RK[p.isP?'P':'B'].map(k=>'r.'+k),'pot'],tw:p=>p.tw&&p.tw.r?[...EDT_RK[p.isP?'B':'P'].filter(k=>p.tw.r[k]!=null).map(k=>'twr.'+k),'twpot']:[],det:p=>rt2EdKeys(!!p.isP).filter(k=>rt2Applies(p,k.slice(3))),
  pers:p=>['mor',...(p.foreign?[]:['mlbInterest']),...Object.keys(EDR_PERS).map(k=>'pers.'+k)],body:p=>['injNow','injDays','injClear','inj','fat'],
  pos:p=>p.isP?[]:['pos',...FIELDK.filter(k=>k!==p.pos).map(k=>'px.'+k)],ct:p=>['sal','yrs','multi','copt','svc',...(p.team!=null&&!p.foreign?['leg','joinYr','icon']:[]),...(G?.rosterSet?.y&&p.team!=null&&!p.foreign?['rsTenure']:[]),'rsy','fEnd','mil','milY']};
function ppClone(p,pend){ const q={...p,r:{...p.r},pers:{...edrPersOf(p)}};
  for(const [k,v] of Object.entries(pend||{})){ const n=k==='pot'||k.startsWith('r.')?edtUnDv(v):+v; if(!Number.isFinite(n))continue;
    if(k.startsWith('r.'))q.r[k.slice(2)]=clamp(n,20,80); else if(k==='pot')q.pot=clamp(n,20,80); else if(k.startsWith('pers.'))q.pers[k.slice(5)]=n; }
  return q; }
function ppNums(P){ const p=G.players[P.id], q=ppClone(p,P.pend[p.id]); const o=Math.round(ovr(q));
  return {ovr:dv(o),pot:dv(Math.round(q.pot??o)),men:mentalRt(q),con:consRt(q)}; }
const PP_RANGE=k=>k.startsWith('r.')||k.startsWith('rx.')||k.startsWith('twr.')||k==='pot'||k==='twpot'?[dv(20),dv(80)]:k.startsWith('pers.')?[EDR_PERS[k.slice(5)][2],EDR_PERS[k.slice(5)][3]]:{mor:[0,100],fat:[0,100],pop:[0,100],inj:[EDR_INJ_MIN,EDR_INJ_MAX],age:[16,45],no:[0,99],svc:[0,20],rsy:[0,20],copt:[0,3]}[k]||(k.startsWith('px.')?[0,100]:null);
function ppRow(P,p,k){ const l=edtLabel(k), h=k==='rsTenure'?edrFranWhy(p)||edtHint(k):edtHint(k), R=PP_RANGE(k); let inp=edtInput(P,p,k,l);
  if(R)inp=inp.replace('<input class="edt-c',`<input type="number" min="${R[0]}" max="${R[1]}" class="edt-c`);
  if(k.startsWith('px.')){ const pv=P.pend[p.id]&&Object.hasOwn(P.pend[p.id],k)?+P.pend[p.id][k]:+edtCell(p,k)||0, on=pv>=50; /* 12-13: secondary position add/remove = experience 60 / 0 (same field) */
    inp=`<span class="pp-arsv">${inp}<button class="btn small" data-a="ppPx" data-v="${esc(k)}|${on?0:60}" aria-label="${esc(POSK[k.slice(3)]||'')} 서브 포지션 ${on?'빼기':'추가'}">${on?'빼기':'추가'}</button></span>`; }
  return `<div class="pp-row" data-hint="${esc(h)}"><span title="${esc(h)}">${esc(l)}</span>${inp}</div>`; }
/* Trait chips (owner 12-13): every trait on one screen in groups; the popup stages changes until Apply. Also used by the roster editor. */
function styPickHtml(o){ const on=new Set(o.on||[]), fx=new Set(o.fixed||[]), n=on.size+fx.size, full=n>=PLAY_STYLE_MAX;
  return `<div class="sty-pick"><p class="sty-cnt">${n}/${PLAY_STYLE_MAX}개 골랐습니다${full?' · 가득 찼습니다. 하나를 빼야 다른 특성을 고를 수 있습니다.':''}</p>${EDR_STY_GROUPS.map(([g,L])=>`<div class="sty-g"><div class="sty-gh">${esc(g)}${EDR_STY_NOTE[g]?` <span class="sty-gn">${esc(EDR_STY_NOTE[g])}</span>`:''}</div><div class="sty-cs">${L.filter(k=>PLAY_STYLE[k]).map(k=>{ const f=fx.has(k), a=on.has(k), role=o.isP==null||!!PS_PIT[k]===!!o.isP, dis=f||!role||(!a&&full);
    return `<button type="button" class="sty-c${a||f?' on':''}${f?' fx':''}" data-a="${o.act}" data-v="${k}" aria-pressed="${a||f}"${dis?' disabled':''} title="${esc((f?'고정 특성 · ':!role?(PS_PIT[k]?'투수 특성 · ':'타자 특성 · '):'')+(PLAY_STYLE[k].d||''))}">${esc(PLAY_STYLE[k].l)}${f?' · 고정':''}</button>`; }).join('')}</div></div>`).join('')}</div>`; }
const ppStyOn=p=>{ const fixed=edrStyFixed(p); return edrStyValues(p).filter(k=>PLAY_STYLE[k]&&!fixed.includes(k)); };
function ppDraftStyles(P,p){
  const value=P.pend[p.id]?.sty;
  return value==null?ppStyOn(p):edrStyParse(p,value).keys;
}
/* cafe 12-15: two-way other side (batting for a pitcher): ratings, potential, traits; same pending/apply path (twr./twpot/twsty) */
function ppTwDraft(P,p){ const v=P.pend[p.id]?.twsty; return v==null?edrTwStyKeys(p):edrTwStyParse(p,v).keys; }
function ppTwHtml(P,p){ if(!(p.tw&&p.tw.r))return '<div class="pp-g">투타겸업 선수가 아닙니다.</div>'; const q=edrTwSide(p), fixed=q.isP?[]:playStyleFixed(q);
  return `<div class="pp-g">${p.isP?'타자':'투수'}로 뛸 때 쓰는 값입니다.</div>${PP_KEYS.tw(p).map(k=>ppRow(P,p,k)).join('')}<div class="pp-g">${p.isP?'타자':'투수'} 특성</div>${styPickHtml({on:ppTwDraft(P,p),fixed,isP:q.isP,act:'ppTwSty'})}`; }
function ppStyHtml(P,p){ const fixed=edrStyFixed(p);
  return `<div class="pp-g">특성을 고른 뒤 적용을 누르세요. 다시 누르면 선택을 취소합니다.${fixed.length?' 고정 특성은 바꿀 수 없습니다.':''}</div>${styPickHtml({on:ppDraftStyles(P,p),fixed,isP:p.isP,act:'ppSty'})}`; }
/* 구종 tab: draft {velo,fbU,list:[{k,g,u}]} in display grades; applied with edrArsenal on 확인 */
/* UI grades are rounded on both display scales. A usage-only change must
   keep the pitch's unrounded offset. Validate against the pending stuff too. */
function ppArsCell(p,k,q,u){
  const shown=dv(edrR1(p.r.stf+q));
  return {k,g:shown,shown,q,u};
}
function ppArsDraft(P,p){
  if(!P.ars){
    const a=edrArsenalOf(p);
    P.ars={velo:a.velo,fbU:a.fbU,list:a.list.map(x=>ppArsCell(p,x.k,p.ars?.find(z=>z.k===x.k)?.q??x.q,x.u))};
  }
  return P.ars;
}
function ppArsReal(P,p){
  const A=P.ars, stf=ppDraftStf(P,p);
  return {velo:edrNum(A.velo),fbU:edrNum(A.fbU),list:A.list.map(x=>{
    const g=edrNum(x.g);
    const q=!Number.isFinite(g)?NaN:g===x.shown?x.q:edrR1(edtUnDv(g)-stf);
    return {k:x.k,q,u:edrNum(x.u)};
  })};
}
function ppArsHtml(P,p){ if(!p.isP)return '<div class="pp-g">타자는 구종이 없습니다.</div>'; const A=ppArsDraft(P,p), err=P.arsChg?edrArsenalErr(p,ppArsReal(P,p)):'', tot=(+A.fbU||0)+A.list.reduce((a,x)=>a+(+x.u||0),0);
  const H={velo:'직구 평균 구속. 빠를수록 직구가 좋아지고 다른 구종 구속도 같이 오릅니다.',g:'구종 완성도. 높을수록 헛스윙이 늘고 많이 던집니다.',u:'던지는 비율. 확인하면 합이 100이 되도록 맞춥니다. 볼카운트에 따라 조금씩 달라집니다.'};
  const row=(i,x)=>`<div class="pp-row pp-ars" data-hint="${esc(H.g)}"><span>${esc(x.k)}${i<2?'':''}</span><span class="pp-arsv"><input type="number" class="edt-c num" min="${dv(Math.max(20,p.r.stf-EDR_ARS_Q))}" max="${dv(Math.min(80,p.r.stf+EDR_ARS_Q))}" data-ars="${i}|g" value="${esc(x.g)}" aria-label="${esc(x.k)} 완성도"><input type="number" class="edt-c num" min="0" max="100" data-ars="${i}|u" value="${esc(x.u)}" aria-label="${esc(x.k)} 비율"><button class="btn small" data-a="ppArsUp" data-v="${i}" aria-label="${esc(x.k)} 위로"${i?'':' disabled'}>↑</button><button class="btn small" data-a="ppArsDel" data-v="${i}" aria-label="${esc(x.k)} 빼기">빼기</button></span></div>`;
  const left=PITCHES_ALL.filter(k=>!A.list.some(x=>x.k===k));
  const limit=A.list.length>EDR_ARS_MAX
    ?`기존 변화구 ${A.list.length}개는 그대로 저장할 수 있습니다. 새 구종을 추가하려면 ${EDR_ARS_MAX-1}개 이하로 줄여 주세요.`
    :`변화구는 최대 ${EDR_ARS_MAX}개입니다.`;
  return `<div class="pp-g">위에 있는 구종부터 씁니다(계투는 앞의 1~2개). 완성도는 ${dv20()?'20-80':'100점'} 표기, 비율 합 ${tot}%(확인 때 100으로 맞춤).</div>
    <div class="pp-row" data-hint="${esc(H.velo)}"><span>평균 구속(km/h)</span><input type="number" class="edt-c num" min="${EDR_VELO[0]}" max="${EDR_VELO[1]}" data-ars="velo" value="${esc(A.velo)}" aria-label="평균 구속"></div>
    <div class="pp-row" data-hint="${esc(H.u)}"><span>직구 비율(%)</span><input type="number" class="edt-c num" min="0" max="100" data-ars="fbU" value="${esc(A.fbU)}" aria-label="직구 비율"></div>
    <div class="pp-row pp-arsh"><span>구종</span><span class="pp-g">완성도 · 비율(%)</span></div>${A.list.map((x,i)=>row(i,x)).join('')}
    ${A.list.length<EDR_ARS_MAX&&left.length?`<div class="pp-row"><span>구종 추가</span><span class="pp-arsv"><select data-ars="add" aria-label="추가할 구종">${left.map(k=>`<option>${esc(k)}</option>`).join('')}</select><button class="btn small" data-a="ppArsAdd">추가</button></span></div>`:`<div class="pp-g">${limit}</div>`}
    <div class="pp-g bad" id="pp-arserr">${esc(err)}</div>`; }
const ppSubPos=(P,p)=>{ const d=P.pend[p.id]||{}; return FIELDK.filter(k=>k!==p.pos).map(k=>[k,Object.hasOwn(d,'px.'+k)?+d['px.'+k]:+(pexpOf(p)[k]||0)]).filter(([,v])=>v>=50).map(([k])=>POSK[k]).join('·'); };
const ppArsN=P=>P&&P.arsChg?1:0;
function ppHtml(){ const P=UI.edrPP, p=P&&G.players[P.id]; if(!p)return ''; if(P.review)return ppReviewHtml(P,p); const n=ppNums(P), tab=P.tab||'basic', last=edrStack()[0], c=edtCount(P.pend)+ppArsN(P);
  const D=edtDiff(P.pend).filter(d=>d.err||P.cell[d.id+'|'+d.k]);
  const body=tab==='pit'?ppArsHtml(P,p):tab==='sty'?ppStyHtml(P,p):tab==='tw'?ppTwHtml(P,p):tab==='pos'&&p.isP?'<div class="pp-g">투수는 포지션 경험이 없습니다. 보직은 선수단 화면에서 정합니다.</div>':tab==='pos'?`<div class="pp-g">서브 포지션: <b>${esc(ppSubPos(P,p)||'없음')}</b> · 경험 50 이상인 자리를 맡을 수 있습니다. 추가는 60, 빼기는 0으로 맞춥니다.</div>${PP_KEYS.pos(p).map(k=>ppRow(P,p,k)).join('')}`
    :`${tab==='basic'?ppOverview(P,p):''}${PP_KEYS[tab](p).map(k=>ppRow(P,p,k)).join('')}${tab==='pers'?`<div class="pp-row"><span>멘탈(계산)</span><b class="pp-ro" id="pp-men">${n.men}</b></div><div class="pp-row"><span>꾸준함(계산)</span><b class="pp-ro" id="pp-con">${n.con}</b></div>`:''}`;
  return `<div class="edr-ppw edr-fw"><div class="edr-pp" role="dialog" aria-modal="false" aria-label="${esc(p.name)} 편집" data-stop="1">
    <header class="pp-h" data-drag="1"><div><div class="eyebrow">에디터 · 선수 값 편집${uidTag('P',p.id)} <span class="pill edr-badge">숨은 값</span></div><h2 class="sec">${esc(p.name)} <span class="pp-g">${p.age}세 · ${esc(p.isP?(p.role||'투수'):(POSK[p.pos]||p.pos))} · ${esc(p.team!=null?tnick(p.team):'자유계약')}</span></h2></div>
      <div class="pp-big"><span>종합 <b id="pp-ovr">${n.ovr}</b></span><span>잠재력 <b id="pp-pot">${n.pot}</b></span></div><button class="btn small pp-more" data-a="edrMenuOpen" aria-label="에디터 메뉴(숨은 값 보기·선수단 한꺼번에 고치기·편집 기록)" title="에디터 메뉴">⋯</button><button class="x" data-a="ppClose" aria-label="닫기">×</button></header>
    <div class="row pp-pre">${A.edrFind?`<button class="btn small" data-a="edrFind">대상 찾기</button>`:''}${ppFinanceLink(p)}</div>
    <nav class="subtabs pp-tabs" aria-label="항목">${PP_TABS.filter(([k])=>k!==(p.isP?'pos':'pit')&&(k!=='tw'||!!(p.tw&&p.tw.r))).map(([k,l])=>`<button data-a="ppTab" data-v="${k}" class="${tab===k?'on':''}"${tab===k?' aria-current="page"':''}>${k==='tw'?(p.isP?'타자(겸업)':'투수(겸업)'):l}</button>`).join('')}</nav>
    ${Object.entries(EDT_LISTS).map(([k,a])=>`<datalist id="edt-l-${k}">${a.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`).join('')}
    <div class="pp-body">${body}</div>
    ${P.msg?`<div class="pp-msg${P.bad?' bad':''}" role="status">${esc(P.msg)}</div>`:''}${D.length?`<ul class="pp-err">${D.map(d=>`<li>${esc(d.label)}: ${esc(P.cell[d.id+'|'+d.k]||d.err)}</li>`).join('')}</ul>`:''}
    <div class="pp-hint"><span id="pp-hint" aria-live="polite">${esc(P.hint||'칸을 누르면 그 값이 게임에 주는 영향이 여기 나옵니다.')}</span>
      <button class="btn" data-a="ppReview"${c?'':' hidden'}>변경 보기</button></div>
    <footer class="pp-f"><button class="btn" data-a="ppRevert"${c||last?'':' disabled'}>${c?'바꾼 칸 되돌리기':last?'되돌리기: '+esc(last.label):'되돌리기'}</button><span class="pp-sp"></span><button class="btn" data-a="ppClose">닫기</button><button class="btn primary" data-a="ppApply" id="pp-apply"${c?'':' disabled'}>적용${c?`(${c}칸)`:''}</button></footer></div></div>`; }
function ppDraw(focusKey){ if(typeof document==='undefined')return; let el=document.getElementById('edr-pp');
  if(!UI.edrPP){ if(el)el.remove(); return; } if(!el){ el=document.createElement('div'); el.id='edr-pp'; document.body.appendChild(el); }
  const a=document.activeElement, k=focusKey||(a&&el.contains(a)&&a.dataset&&a.dataset.tc); const sc=el.querySelector('.pp-body'), y=sc&&UI.edrPP&&sc.dataset.tab===(UI.edrPP.tab||'basic')?sc.scrollTop:0; el.innerHTML=ppHtml(); { const b=el.querySelector('.pp-body'); if(b){ b.dataset.tab=UI.edrPP.review?'review':UI.edrPP.tab||'basic'; b.scrollTop=y; } } if(typeof edrFlPlace==='function')edrFlPlace(el); /* 12-13 floating window (72k) */
  const tabs=el.querySelector('.pp-tabs'), current=tabs?.querySelector('.on');
  if(current&&tabs.scrollWidth>tabs.clientWidth)tabs.scrollLeft=current.offsetLeft-tabs.offsetLeft-(tabs.clientWidth-current.offsetWidth)/2;
  const f=k&&el.querySelector(`[data-tc="${CSS.escape(k)}"]`)||el.querySelector('.pp-tabs .on,[data-a=ppReviewCancel]');
  if(f)try{ f.focus({preventScroll:true}); if(focusKey)f.scrollIntoView({block:'nearest'}); }catch(e){} }
function ppTyped(el){ const P=UI.edrPP; if(!P)return; const [id,k]=el.dataset.tc.split('|'), p=G.players[+id]; if(!p)return;
  if(P.msg){ P.msg=''; P.bad=false; document.querySelector('#edr-pp .pp-msg')?.remove(); }
  edtSet(P.pend,+id,k,el.type==='checkbox'?(el.checked?'1':''):el.value); delete P.cell[el.dataset.tc];
  const has=!!(P.pend[+id]&&Object.hasOwn(P.pend[+id],k)), e=has?edtErr(p,k,P.pend[+id][k]):'', box=el.type==='checkbox'?el.parentElement:el;
  box.classList.toggle('chg',has); box.classList.toggle('bad',!!e); if(e){ el.title=e; el.setAttribute('aria-invalid','true'); } else { el.removeAttribute('title'); el.removeAttribute('aria-invalid'); }
  const row=el.closest('.pp-row'); if(row)row.classList.toggle('chg',has);
  if(!e&&!edtDiff(P.pend).some(d=>d.err||P.cell[d.id+'|'+d.k]))document.querySelector('#edr-pp .pp-err')?.remove(); const hint=document.getElementById('pp-hint'); if(hint)hint.textContent=e||row&&row.dataset.hint||'';
  ppLive(); }
function ppLive(){ const P=UI.edrPP; if(!P)return; const n=ppNums(P); for(const [i,k] of [['pp-ovr','ovr'],['pp-pot','pot'],['pp-ovr2','ovr'],['pp-pot2','pot'],['pp-men','men'],['pp-con','con']]){ const el=document.getElementById(i); if(el)el.textContent=n[k]; }
  const c=edtCount(P.pend)+ppArsN(P), b=document.getElementById('pp-apply'); if(b){ b.disabled=!c; b.textContent=c?`적용(${c}칸)`:'적용'; }
  const preview=document.querySelector('#edr-pp [data-a="ppReview"]');
  if(preview)preview.hidden=!c;
  const undo=document.querySelector('#edr-pp [data-a="ppRevert"]'), last=edrStack()[0];
  if(undo){ undo.disabled=!c&&!last; undo.textContent=c?'바꾼 칸 되돌리기':last?'되돌리기: '+last.label:'되돌리기'; }
}
function ppClose(){ const r=UI.edrPP&&UI.edrPP.ret; UI.edrPP=null; ppDraw(); try{ renderSheet(); }catch(e){} if(r&&r.isConnected)try{ r.focus(); }catch(e){} }
if(typeof document!=='undefined'){
  /* 12-13: no dimmed backdrop any more (floating window, 72k); the page underneath stays usable */
  document.addEventListener('input',e=>{ const el=e.target; if(!el||!el.dataset||el.dataset.ars==null||el.dataset.ars==='add'||!UI.edrPP)return; const P=UI.edrPP, p=G.players[P.id], A=ppArsDraft(P,p), [i,f]=el.dataset.ars.split('|');
    if(i==='velo'||i==='fbU')A[i]=el.value; else if(A.list[+i])A.list[+i][f]=el.value; P.arsChg=true; el.classList.add('chg');
    const er=document.getElementById('pp-arserr'); if(er)er.textContent=edrArsenalErr(p,ppArsReal(P,p)); ppLive(); });
  document.addEventListener('focusin',e=>{ const row=e.target.closest&&e.target.closest('#edr-pp .pp-row'); if(!row)return; const h=document.getElementById('pp-hint'); if(h&&!e.target.getAttribute('aria-invalid'))h.textContent=row.dataset.hint||''; });
  document.addEventListener('keydown',e=>{ if(UI.edrPP&&e.key==='Escape'&&!UI.edrMenu&&!UI.edrCx){ e.stopImmediatePropagation(); e.preventDefault(); A.ppClose(); } },true); }
Object.assign(A,{
  edrMenuClose(){ UI.edrMenu=null; edrMenuDraw(); },
  edrMenuOpen(){ if(edrLockWhy())return; UI.edrMenu=UI.edrMenu?null:{at:Date.now()}; edrMenuDraw(); },
  async edrBackup(){
    const el=document.querySelector('#edr-menu [data-a="edrBackup"]');
    if(!el||el.disabled||!G||UI.title||edrLockWhy())return;
    const status=document.querySelector('#edr-menu [data-edr-backup]'), game=G;
    el.disabled=true; status.textContent='저장 파일을 준비하고 있습니다.';
    let message='저장 파일을 만들지 못했습니다. 설정에서 저장 상태를 확인하세요.';
    try{ await A.expFile(); message=UI.impMsg||message; }
    catch(e){ /* Leave consent and all editor drafts untouched if export fails. */ }
    if(!el.isConnected||G!==game)return;
    el.disabled=false; status.textContent=message;
  },
  edrMenuAck(){
    if(!UI.edrMenu||edrLockWhy())return;
    const {ref,roster}=UI.edrMenu;
    G.cfg=G.cfg||{}; G.cfg.edrAck=true; save();
    if(roster){ A.edrMenuClose(); A.edrRosTog(); }
    else if(ref){ A.edrMenuClose(); edrEntOpen(ref); } else edrMenuDraw();
  },
  efTools(){ if(UI.edrMenu&&!edrLockWhy()){ UI.edrMenu={at:Date.now()}; edrMenuDraw(); } },
  edrMenuPick(v){ v=String(v); if(v.startsWith('team:')){ const tid=+v.slice(5); A.edrMenuGo('team'); if(UI.edr){ UI.edr.tid=G.teams[tid]?tid:G.user; renderSheet(); } return; } A.edrMenuGo(v==='main'?'main':v); },
  edrMenuRev(v){ if(v==='ask'){ UI.edrMenu={...UI.edrMenu,rev:true}; }
    else if(v==='on'){ const r=edrRevealSet(true); toast(r.err||'숨은 값 보기를 켰습니다. 이 저장에 편집 표시가 붙었습니다.'); UI.edrMenu={...UI.edrMenu,rev:false}; if(!r.err){ save(); render(); try{ renderSheet(); }catch(e){} } }
    else if(v==='off'){ edrRevealSet(false); toast('숨은 값 보기를 껐습니다.'); save(); render(); try{ renderSheet(); }catch(e){} }
    else UI.edrMenu={...UI.edrMenu,rev:false};
    edrMenuDraw(); },
  edrPP(id){
    if(edrLockWhy()){ toast(edrLockWhy()); return false; }
    const p=G.players[id]; if(!p)return false;
    if(!edrAcked()){ UI.edrMenu={at:Date.now(),ref:'p:'+id}; edrMenuDraw(); return false; }
    if(UI.edrPP?.id===id){ A.edrMenuClose(); return true; }
    if(!edrMayLeave())return false;
    if(UI.edrFl&&typeof flClose==='function')flClose(); UI.edrMenu=null; edrMenuDraw();
    const tab=UI.edrPP?.tab, keep=tab==='pos'&&p.isP||tab==='pit'&&!p.isP?null:tab; /* switching player keeps the open tab */
    UI.edrPP={id,pend:{},cell:{},row:{},tab:keep||'basic',ret:UI.edrPP?UI.edrPP.ret:document.activeElement}; ppDraw(); return true; },
  ppClose(){ if(UI.edrPP?.review)A.ppReviewCancel(); else if(edrMayLeave())ppClose(); },
  ppTab(v){ const P=UI.edrPP; if(!P||!PP_TABS.some(([k])=>k===v))return; P.tab=v; P.hint=''; ppDraw(); const t=document.querySelector('#edr-pp .pp-tabs .on'); if(t)try{ t.scrollIntoView({block:'nearest',inline:'center'}); }catch(e){} },
  ppArsAdd(){ const P=UI.edrPP; if(!P)return; const p=G.players[P.id], A=ppArsDraft(P,p), sel=document.querySelector('#edr-pp [data-ars="add"]'); const k=sel&&sel.value; if(!k||A.list.some(x=>x.k===k)||A.list.length>=EDR_ARS_MAX)return;
    A.list.push(ppArsCell(p,k,0,Math.round(100/(A.list.length+2)))); P.arsChg=true; P.hint='새 구종은 구위만큼의 완성도로 들어갑니다. 비율을 정해 주세요.'; ppDraw(); },
  ppArsDel(i){ const P=UI.edrPP; if(!P||!P.ars)return; P.ars.list.splice(+i,1); P.arsChg=true; ppDraw(); },
  ppArsUp(i){ const P=UI.edrPP; if(!P||!P.ars||!(+i>0))return; const L=P.ars.list, x=L.splice(+i,1)[0]; L.splice(+i-1,0,x); P.arsChg=true; ppDraw(); },
  ppPx(v){ const P=UI.edrPP; if(!P)return; const [k,n]=String(v).split('|'), p=G.players[P.id]; if(!p||!k.startsWith('px.'))return; edtSet(P.pend,p.id,k,String(+n)); delete P.cell[p.id+'|'+k]; P.hint=edtHint(k); ppDraw(); },
  ppSty(k){ const P=UI.edrPP; if(!P||!PLAY_STYLE[k])return; const p=G.players[P.id]; if(!p)return; const fixed=edrStyFixed(p), cur=ppDraftStyles(P,p), had=cur.includes(k);
    const L=had?cur.filter(x=>x!==k):[...cur,k];
    if(L.length+fixed.length>PLAY_STYLE_MAX){ P.msg=`특성은 고정 특성 포함 ${PLAY_STYLE_MAX}개까지입니다. 하나를 빼고 고르세요.`; P.bad=true; ppDraw(); return; }
    const value=L.length?L.map(x=>PLAY_STYLE[x].l).join(', '):'없음';
    const error=edrStyParse(p,value).err;
    if(!error){ edtSet(P.pend,p.id,'sty',value); delete P.cell[p.id+'|sty']; }
    P.msg=error||''; P.bad=!!error; P.hint=PLAY_STYLE[k].d||''; ppDraw(); },
  ppTwSty(k){ const P=UI.edrPP; if(!P||!PLAY_STYLE[k])return; const p=G.players[P.id]; if(!p||!(p.tw&&p.tw.r))return; const q=edrTwSide(p), fixed=q.isP?[]:playStyleFixed(q), cur=ppTwDraft(P,p), had=cur.includes(k);
    const L=had?cur.filter(x=>x!==k):[...cur,k];
    if(L.length+fixed.length>PLAY_STYLE_MAX){ P.msg=`특성은 고정 특성 포함 ${PLAY_STYLE_MAX}개까지입니다. 하나를 빼고 고르세요.`; P.bad=true; ppDraw(); return; }
    const value=L.length?L.map(x=>PLAY_STYLE[x].l).join(', '):'없음', error=edrTwStyParse(p,value).err;
    if(!error){ edtSet(P.pend,p.id,'twsty',value); delete P.cell[p.id+'|twsty']; }
    P.msg=error||''; P.bad=!!error; P.hint=PLAY_STYLE[k].d||''; ppDraw(); },
  ppRevert(){ const P=UI.edrPP; if(!P)return; if(edtCount(P.pend)||P.arsChg){ P.pend={}; P.cell={}; P.ars=null; P.arsChg=false; P.msg='바꾼 칸을 모두 되돌렸습니다.'; P.bad=false; ppDraw(); return; }
    const r=edrUndoLast(); P.ars=null; P.hint=''; P.msg=r.err||`되돌렸습니다: ${r.label}`; P.bad=!!r.err; if(!r.err){ save(); render(); try{ renderSheet(); }catch(e){} } ppDraw(); },
  ppPreset(k){
    const P=UI.edrPP; if(!P||!Object.hasOwn(EDR_PRESETS,k)&&!Object.hasOwn(EDR_QUICK,k))return;
    if(edtCount(P.pend)||P.arsChg){ P.msg='입력한 값을 먼저 적용하거나 되돌려 주세요.'; P.bad=true; ppDraw(); return; }
    P.msg=''; P.bad=false; ppShowReview(P,k);
  },
  ppApply(){
    const P=UI.edrPP; if(!P||edrLockWhy()||!edrAcked())return;
    const p=G.players[P.id]; if(!p||!(edtCount(P.pend)||P.arsChg))return;
    const fields=P.pend[p.id]||{};
    if(!P.review&&['clrStats','team','mil','rsTenure'].some(k=>Object.hasOwn(fields,k))){ ppShowReview(P); return; }
    P.review=null;
    const ars=P.arsChg?ppArsReal(P,p):null;
    if(ars){ const e=edrArsenalErr(p,ars); if(e){ P.tab='pit'; P.msg=e; P.bad=true; ppDraw(); return; } }
    const r=ppCommit(P,p,ars);
    if(r.err){ P.cell=r.cell||{}; P.msg=r.err; P.bad=true; ppDraw(); return; }
    /* 12-13: the window stays open (FM editor); the screen underneath re-renders in place */
    P.pend={}; P.cell={}; P.ars=null; P.arsChg=false; P.msg=['적용했습니다.',...(r.warn||[])].join(' '); P.bad=false; P.hint='';
    save(); render(); try{ renderSheet(); }catch(e){} ppDraw(); }
});
