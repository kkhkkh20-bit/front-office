/* Roster hub (owner 12-13): publish and download .fopatch rosters inside the app.
 - Server: worker/v1/rosterhub.js (/api/v1/rosters). Author = the v1 anonymous player's nickname (same account as the ladder/cloud save).
 - Publish packs with the existing exporter (patchPayload + workbook copy + patchWriteFile): editor = the current save
   (same as '패치 파일로 저장' with 엑셀 사본), new-game screen = the roster previewed in roster mode (rosterSetWorkbook ids, like the roster editor).
   Photos are already stored at the custom-photo size, so the packed file is what a file export would give.
 - Download: title screen -> the roster-mode library (rsAddFile) and its preview -> new game; editor -> patchOpenFile -> 패치 적용 on this save.
 - Any network failure only shows a message; file export/import never depends on the hub. */
const HUB_MAX=20*1024*1024, HUB_COVER_MAX=160*1024;
const HUB_TAGS=[]; /* owner 12-16: no classification at all (가상·판타지 too): uploads send no tag, old tags are not shown */
const HUB_REASONS=[['photo','사진 문제'],['name','이름 문제'],['offensive','불쾌한 내용'],['broken','파일 오류'],['other','기타']];
const HUB_NOTICE='누구나 받을 수 있는 공개 파일입니다. 직접 만들었거나 공유할 권리를 가진 이름·기록·사진·로고만 올려 주세요. 게임은 실제 선수 자료를 제공하지 않습니다.';
const HUB_HELP='로스터 공유소: 다른 유저가 만든 로스터(.fopatch)를 받아 새 게임을 시작하거나 지금 게임에 적용합니다. 받기 수가 많은 순(인기순)이나 올린 순(새 로스터)으로 보고, 제목이나 공유 코드로 찾습니다. 링크 복사로 전달하면 받은 사람이 시작 화면에서 ‘공유 로스터 보기’를 눌러 찾습니다. 코드 복사로도 전달할 수 있습니다. 공유소에 올리기는 에디터 › 파일 받기 또는 새 게임 › 로스터 모드에서 고른 로스터로 합니다. 파일은 20MB까지, 하루 5개까지 올릴 수 있습니다. 올린 사람은 닉네임만 보입니다. 신고가 3번 모이면 운영자가 확인할 때까지 목록에서 숨깁니다.\n\n'+HUB_NOTICE;
function hubSt(){ return UI.hub??={sort:UI.title?'new':'pop',q:'',page:0,items:null,more:false,busy:false,msg:'',bad:false,view:'list',mine:null,form:null,rep:null,req:0}; }
function hubDraw(){
  try{
    if(!UI.title){ edrRedraw(); return; }
    if(UI.sstep==='roster'&&UI.rs?.tab==='hub')render();
  }catch(e){}
}
function hubSay(msg,bad){ const s=hubSt(); s.msg=msg||''; s.bad=!!bad; hubDraw(); }
function hubOk(){ return typeof xfAvail==='function'&&xfAvail()&&typeof fetch==='function'; }
const HUB_OFFLINE='로스터 공유소에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요. 내 로스터와 파일 열기는 그대로 쓸 수 있습니다.';
function hubErr(r,what){
  if(r.status===409&&r.data?.error==='hub_stale')return '파일이 변경되었습니다. 게시글을 다시 열어 주세요.';
  if(r.offline)return HUB_OFFLINE;
  if(r.status===503)return '로스터 공유소가 아직 준비되지 않았습니다. 파일로 저장·불러오기를 써 주세요.';
  return (r.data&&r.data.message)||what+' 못했습니다. 잠시 뒤 다시 시도해 주세요.';
}
/* never throws -> {ok,status,data,res,offline} */
async function hubReq(method,path,o){ o=o||{};
  const h={}; let tok=''; try{ tok=ulNet().account().token||''; }catch(e){}
  if(o.auth&&tok)h.Authorization='Bearer '+tok;
  if(o.json!=null)h['Content-Type']='application/json';
  let r; try{ r=await fetch('/api/v1'+path,{method,headers:h,body:o.json!=null?JSON.stringify(o.json):o.body,signal:o.signal,cache:'no-store',credentials:'same-origin'}); }
  catch(e){ return {ok:false,status:0,offline:true,data:null}; }
  if(o.raw&&r.ok)return {ok:true,status:r.status,res:r};
  let data=null; try{ data=await r.json(); }catch(e){}
  return {ok:r.ok,status:r.status,data};
}
async function hubSignIn(){ try{ if(ulNet().signedIn())return true; return await clPlayer(); }catch(e){ return false; } }
const hubMB=b=>(b/1048576).toFixed(b<10485760?1:0)+'MB';
const hubDay=t=>{ const d=new Date(t); return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate(); };
/* 내 로스터 copies that share a title (cafe 12-18 다다고): the save time and the newest copy are shown so the right one is picked */
function rsLibWhen(r,rows){
  const same=(rows||[]).filter(x=>x.title===r.title&&x.y===r.y);
  if(same.length<2)return hubDay(r.added);
  const d=new Date(r.added), hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  return hubDay(r.added)+' '+hm+(same.every(x=>x.added<=r.added)?' · 최신':'');
}
const hubTag=k=>(HUB_TAGS.find(x=>x[0]===k)||['',''])[1];
const hubLocalKey=it=>'hub-'+it.id+(it.revision?'-'+it.revision:'');
const hubMineIds=()=>new Set((hubSt().mine||[]).map(x=>x.id));

// The fragment only carries a public share code. A visit opens no file.
// The recipient must request the listing, then choose whether to download it.
function hubInviteId(hash){
  return /^#roster=FO-(r[0-9a-f]{12})$/i.exec(hash||'')?.[1].toLowerCase()||'';
}
function hubInviteButton(){
  return hubOk()&&hubInviteId(location.hash)?'<button class="fb-button" data-a="hubOpenLink"><b>공유 로스터 보기</b></button>':'';
}
function hubInviteAddress(id){
  return hubOk()&&/^r[0-9a-f]{12}$/.test(id)?location.origin+location.pathname+'#roster=FO-'+id:'';
}
/* ---------- list ---------- */
async function hubLoad(more){
  const s=hubSt();
  if(!hubOk()){ s.items=s.items||[]; hubSay('로스터 공유소는 웹 게임 주소에서 열립니다. 내 로스터와 파일 열기는 그대로 쓸 수 있습니다.',true); return; }
  const token=++s.req, page=more?s.page+1:0;
  s.busy=true; if(!more){ s.msg=''; s.items=[]; s.more=false; hubResetMenu(s); } hubDraw();
  const q=new URLSearchParams({sort:s.sort,page:String(page)}); if(s.q)q.set('q',s.q);
  const code=/^(?:fo-)?(r[0-9a-f]{12})$/i.exec(s.q.trim())?.[1].toLowerCase();
  const r=await hubReq('GET',code?'/rosters/'+code:'/rosters?'+q);
  if(code&&r.ok&&r.data?.item)r.data={items:[r.data.item],more:false};
  if(s!==UI.hub||token!==s.req)return;
  s.busy=false;
  if(r.ok&&r.data&&Array.isArray(r.data.items)){ s.items=more&&s.items?s.items.concat(r.data.items):r.data.items; s.more=!!r.data.more; s.page=page; s.msg=''; s.bad=false; }
  else { if(!more){ s.items=[]; s.more=false; } s.msg=code&&r.status===404?'공개된 로스터가 없습니다. 코드를 확인해 주세요.':hubErr(r,'목록을 받지'); s.bad=true; }
  hubDraw();
  if(s.mine==null&&r.ok)hubMine();
}
async function hubMine(){
  const s=hubSt(); let signed=false; try{ signed=ulNet().signedIn(); }catch(e){}
  if(!signed||!hubOk()){ s.mine=[]; return; }
  const req=s.mineReq={}, r=await hubReq('GET','/rosters/mine',{auth:true});
  if(s!==UI.hub||req!==s.mineReq)return;
  if(s.sort==='mine'&&!r.ok){ s.msg=hubErr(r,'내 목록을 받지'); s.bad=true; }
  s.mine=r.ok&&r.data&&Array.isArray(r.data.items)?r.data.items:s.mine||[];
  if(s.view==='list')hubDraw();
}
function hubCover(it){
  return it.cover?`<img class="hub-cvi" loading="lazy" alt="" src="/api/v1/rosters/${esc(it.id)}/cover">`:`<span class="hub-cv0" aria-hidden="true">${esc([...String(it.title||'?')][0]||'?')}</span>`;
}
/* roster balance (22j_roster_bal): download preview block and hub card badge. b/b0 are raw rosterBal results; shown on the display scale */
function rbDv(v){ try{ return dv(v); }catch(e){ return Math.round(v); } }
function rbSpread(b){ return Math.max(0,Math.round(rbDv(b.avg+b.spread/2)-rbDv(b.avg-b.spread/2))); }
function rbBadge(t){ return t?`<span class="rb-tag rb-${t}">${esc(RB_TAG[t]||'')}</span>`:''; }
function rbView(b,b0,o){
  if(!b||typeof rosterBal!=='function')return '';
  o=o||{}; const ref=b0||RB_REF, lbl=b0?(o.base||'기본 리그'):'기본 리그 평균', sg=x=>x>0?'+'+x:String(x);
  const a=rbDv(b.avg), a0=rbDv(ref.avg), sp=rbSpread(b), sp0=rbSpread(ref);
  const cell=(k,v,w)=>`<span><i>${k}</i><b>${v}</b><em>${lbl} ${w}</em></span>`;
  return `<div class="rb"><div class="rb-h"><b>전력 비교${b.clubs?' · '+b.clubs+'구단':''}</b>${rbBadge(rosterBalTag(b,b0))}<button type="button" class="hi-i" data-tip="${esc('모든 구단에서 복무 중이거나 육성 등록된 선수를 제외합니다. 구단마다 종합이 높은 '+RB_TOP+'명의 평균을 다시 리그 평균으로 냅니다. 특급 선수는 종합 '+rbDv(RB_STAR)+' 이상입니다. 구단 전력 차는 가장 강한 구단과 가장 약한 구단의 차이입니다. 표준 균형·강화됨·판타지는 이 세 값을 '+lbl+'와 비교해 자동으로 정합니다.')}" aria-label="전력 비교 설명">?</button></div>
    <div class="rb-row">${cell('평균 종합',a,`${a0} (${sg(a-a0)})`)}${cell('특급 선수',b.stars+'명',ref.stars+'명')}${cell('구단 전력 차',sp,String(sp0))}</div>
    ${o.patch?`<p class="rb-note">${esc(EDITED_PATCH_MSG)}</p>`:''}</div>`;
}
function hubBalBadge(it){ const b=it&&it.bal; if(!b||typeof rosterBalTag!=='function')return ''; return rbBadge(rosterBalTag({avg:b.a,stars:b.s,spread:b.d})); }
/* Two destinations, one validate-before-use path. The editor always goes to its patch
   preview. A fresh game may skip the file screen, never the club / GM / slot screens. */
let hubClassic=false;
try{ hubClassic=localStorage.getItem('fo-hub-view')==='classic'; }catch(e){}
function hubViewSwitch(){
  return `<button class="lnk hub-switch" data-a="hubViewMode" data-v="${hubClassic?'easy':'classic'}">${hubClassic?'간편 보기':'기존 보기'}</button>`;
}
function hubBusyText(s,id){
  if(s.getting===id)return '받는 중…';
  const r=UI.title&&UI.rs;
  if(r?.hubUse?.id!==id)return '';
  return r.data&&RS_WORLDS[r.y]?.busy?'리그 준비 중…':'확인 중…';
}
function hubEasyItem(it,mine,state,report){
  const s=hubSt(), id=esc(it.id), shown=!it.state||it.state==='shown', open=s.extra===it.id||s.rep===it.id;
  const local=UI.title&&UI.rs?.lib?.some(r=>r.id===hubLocalKey(it));
  const busy=hubBusyText(s,it.id), disabled=s.getting||UI.title&&UI.rs?.hubUse?' disabled':'';
  const action=UI.title?(local?'시작하기':'받고 시작'):'적용 전 확인';
  return `<li class="hub-it hub-quick hb-row${open?' expanded':''}">
    <div class="hb-main">${hubPostTitle(it)}${state}${local?'<span class="hub-saved">보관 중</span>':''}${it.revision?'<span class="hub-saved">업데이트</span>':''}</div>
    <div class="hb-data"><span>${esc(it.author)}</span><span>${hubDay(it.updated||it.created)}</span><span aria-label="다운로드 ${it.downloads|0}회">${it.downloads|0}회</span></div>
    <div class="hub-act">${shown?`<button class="btn primary" data-a="${UI.title?'hubPlay':'hubGet'}" data-v="${id}"${disabled}>${busy||action}</button>`:''}
      ${shown&&UI.title?`<button class="btn" data-a="hubQuickEdit" data-v="${id}"${disabled}>사본 수정</button>`:''}
      <button class="btn hub-options" data-a="hubExtra" data-v="${id}" aria-expanded="${!!open}" aria-label="${esc(it.title)} ${open?'접기':'더보기'}">${open?'접기':'더보기'}</button></div>
    ${open?`<div class="hub-extra">
      <span class="hub-m">${esc([hubDay(it.created),'구단 '+it.clubs+'개',hubMB(it.bytes),'받기 '+it.downloads+'회'].join(' · '))} ${hubBalBadge(it)}</span>
      ${shown?`${UI.title?`<button class="btn" data-a="hubGet" data-v="${id}"${disabled}>${local?'미리보기':'받기 · 미리보기'}</button>
        <button class="btn" data-a="hubFile" data-v="${id}"${disabled}>파일만 받기</button>`:''}
        ${hubInviteAddress(it.id)?`<button class="btn" data-a="hubLink" data-v="${id}">링크 복사</button>`:''}
        <button class="btn" data-a="hubCopy" data-v="${id}">코드 복사</button>`:''}
      ${mine?`<button class="btn" data-a="hubDel" data-v="${id}">${s.delAsk===it.id?'정말 지우기':'지우기'}</button>`:`<button class="btn" data-a="hubRepAsk" data-v="${id}">신고</button>`}
    </div>${report}`:''}
  </li>`;
}
const HUB_ORDER=[['pop','인기순'],['new','최근 업데이트순'],['mine','내가 올린 글']];
// Title board: each visible row opens a post. File operations live in the thread.
function hubBoard(s,rows,empty){
  if(s.compose){
    const r=UI.rs;
    return `<div><button class="lnk" data-a="hubCompose">← 게시판 목록</button>
      <h3 class="ts-h">글쓰기</h3>${hubComposeFiles(r)}</div>`;
  }
  const filters=[['new','최신순'],['pop','인기순'],['mine','내 글']];
  const list=rows.map(it=>{
    const id=esc(it.id),hidden=it.state&&it.state!=='shown';
    const date=new Date(it.updated||it.created);
    const stamp=[String(date.getFullYear()).slice(-2),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('.');
    return `<li class="rbp-row">
      <span class="rbp-season">${it.season?esc(String(it.season)):'기타'}</span>
      <div class="rbp-topic">${hidden?`<b>${esc(it.title)}</b> · ${it.state==='review'?'검토 중':'비공개'}
        <button class="lnk" data-a="hubDel" data-v="${id}">${s.delAsk===it.id?'정말 삭제':'삭제'}</button>`:
        `<button class="hub-post-title rbp-title" data-a="hubPost" data-v="${id}">${esc(it.title)}</button>
        ${it.comments?`<button class="hub-talk-link" data-a="hubTalk" data-v="${id}" aria-label="댓글 ${it.comments|0}개">댓글 ${it.comments|0}</button>`:''}
        ${it.revision?'<small>업데이트</small>':it.derived?'<small>수정본</small>':''}`}</div>
      <span class="rbp-who">${esc(it.author)}</span><span class="rbp-date">${stamp}</span>
      <span class="rbp-count" aria-label="다운로드 ${it.downloads|0}회">${it.downloads|0}</span>
    </li>`;
  }).join('');
  return `<div class="rbp-filter" role="group" aria-label="게시글 필터">${filters.map(([v,l])=>`<button data-a="hubSort" data-v="${v}" aria-pressed="${s.sort===v}">${l}</button>`).join('')}</div>
    ${s.msg?`<p class="hub-msg${s.bad?' bad':''}" role="status">${esc(s.msg)}${s.bad?' <button class="lnk" data-a="hubRetry">다시 조회</button>':''}</p>`:''}
    <div class="rbp-head" aria-hidden="true"><span>시즌</span><span>제목</span><span>작성자</span><span>등록·수정일</span><span>다운로드</span></div>
    <div class="hub-list rbp-posts ui-scroll">
      <details class="hb-pin rbp-pin"><summary><b>공지</b>유저 로스터 게시판 이용 안내</summary>
      <p>직접 만든 로스터를 자유롭게 올리고 서로의 로스터를 받아 즐겨 주세요. 공유 권한이 있는 자료만 올려 주세요.</p>
      <p>제목을 누르면 자세한 설명과 댓글을 보고 다운로드하거나 새 게임을 시작할 수 있습니다.</p></details>
      ${rows.length?`<ul>${list}</ul>`:s.bad?'':`<p class="hub-empty">${esc(empty)}</p>`}
      ${s.sort!=='mine'&&s.more?`<button class="btn hub-more" data-a="hubMore"${s.busy?' disabled':''}>게시글 더 보기</button>`:''}
    </div>
    <div class="rbp-bottom"><div class="hub-find"><input type="search" data-hub-q value="${esc(s.q)}" placeholder="제목 · 공유 코드 · 링크" aria-label="게시글 검색" maxlength="512">
      <button class="btn" data-a="hubFind">검색</button>${s.q?'<button class="lnk" data-a="hubClear">초기화</button>':''}</div>
      <button class="btn" data-a="hubCompose">글쓰기</button></div>`;
}

function hubComposeFiles(r){ return `<div class="hub-replace">
    <b>게시할 로스터를 선택하세요</b>
    ${r.lib?.length?`<select data-hub-compose aria-label="게시할 내 로스터"><option value="">내 로스터에서 선택</option>${r.lib.map(o=>`<option value="${esc(o.id)}">${esc(o.title||o.name)} · ${esc(o.y)}시즌</option>`).join('')}</select>`:''}
    <label class="btn rs-add">기기에서 파일 선택<input type="file" data-hub-compose-file accept=".fopatch,.xlsx,.zip"></label>
    <span class="small muted">검사가 끝나면 글 작성 화면이 열립니다. 기존 글을 업데이트하려면 해당 글에서 ‘파일 교체’를 누르세요.</span></div>`; }
function hubEasyBar(s,tabs){
  return `<div class="hub-bar"><div class="seg itabs" role="group" aria-label="정렬">${tabs}</div>
    <span class="hub-find"><input type="search" data-hub-q value="${esc(s.q)}" placeholder="제목·코드·링크" aria-label="제목 또는 공유 코드 검색" maxlength="512">
      <button class="btn" data-a="hubFind">찾기</button>${s.q?'<button class="lnk" data-a="hubClear">전체 보기</button>':''}</span>
    <button class="btn" data-a="hubPubOpen">공유소에 올리기</button>
  </div><div class="hub-help"><span>먼저 변경 내용을 확인합니다. 적용을 누르기 전까지 지금 게임은 그대로입니다.</span>${hubViewSwitch()}</div>`;
}
function hubResetMenu(s){ s.extra=null; s.rep=null; s.delAsk=null; }
function hubCancelUse(r){
  if(!r?.hubUse)return;
  r.req?.abortWrite?.(); r.req?.abortWarm?.();
  r.req=null; r.hubUse=null; r.msg='';
  if(UI.hub){ UI.hub.getReq?.controller?.abort(); UI.hub.getting=null; UI.hub.getReq=null; UI.hub.msg=''; UI.hub.bad=false; }
}
/* Cache each public file revision separately. Local edits are separate copies.
   Re-selecting one never creates another library row or adds another download. */
async function hubUseTitle(id,quick,edit=false){
  const r=UI.rs, s=hubSt(), item=hubById(s,id);
  if(!UI.title||UI.sstep!=='roster'||r?.tab!=='hub'||!item||item.state&&item.state!=='shown'||s.getting||r.hubUse)return;
  const key=hubLocalKey(item), use=r.hubUse={id,quick,edit,key};
  const current=()=>UI.title&&UI.sstep==='roster'&&UI.rs===r&&r.tab==='hub'&&r.hubUse===use&&UI.hub===s;
  s.msg=''; s.bad=false; hubResetMenu(s); hubDraw();
  try{
    let saved=null;
    try{ saved=await rsLibGet(key); }catch(e){}
    if(!current())return;
    if(saved&&r.sel===key&&r.preview&&rsSameFile(r.data,saved)){ r.hubParent=hubSource(saved); r.inspect=null; use.loaded=true; rsFinishHub(r); return; }
    const file=saved?new File([saved.bytes],saved.name):await hubGetFile(id);
    if(!current())return;
    if(!file){ r.hubUse=null; hubDraw(); return; }
    s.msg=''; use.loaded=true;
    if(saved)await rsChoose(key);
    else await rsAddFile(file,null,key);
    if(current())rsFinishHub(r);
  }catch(e){ if(current()){ hubCancelUse(r); hubSay(e.message||'로스터를 열지 못했습니다.',true); } }
}

function hubItem(it,mine){
  const s=hubSt(), state=mine&&it.state&&it.state!=='shown'?`<span class="hub-st">${it.state==='review'?'신고로 숨김 · 검토 대기':'운영자가 내림'}</span>`:'';
  const meta=[esc(it.author),it.season?it.season+'시즌':'',`구단 ${it.clubs}`,`선수 ${it.players}`,`사진 ${it.photos}`,`받기 ${it.downloads}`,hubDay(it.created),hubMB(it.bytes)].filter(Boolean).join(' · ');
  const rep=s.rep===it.id?`<div class="hub-rep" role="group" aria-label="신고 이유">${HUB_REASONS.map(([k,l])=>`<button class="btn" data-a="hubReport" data-v="${esc(it.id)}:${k}">${l}</button>`).join('')}<button class="btn" data-a="hubRepAsk" data-v="">취소</button></div>`:'';
  if(!hubClassic)return hubEasyItem(it,mine,state,rep);
  return `<li class="hub-it"><span class="hub-cv">${hubCover(it)}</span><div class="hub-tx">${hubPostTitle(it)}${hubBalBadge(it)}${state}
    <span class="hub-m">${meta}</span>${it.desc?`<span class="hub-d">${esc(it.desc)}</span>`:''}</div>
    <div class="hub-act">${!it.state||it.state==='shown'?`<button class="btn primary" data-a="hubGet" data-v="${esc(it.id)}"${s.getting?' disabled':''}>${s.getting===it.id?'받는 중':'받기'}</button><button class="btn" data-a="hubCopy" data-v="${esc(it.id)}">코드 복사</button>${hubInviteAddress(it.id)?`<button class="btn" data-a="hubLink" data-v="${esc(it.id)}">링크 복사</button>`:''}`:''}${mine?`<button class="btn" data-a="hubDel" data-v="${esc(it.id)}">${s.delAsk===it.id?'정말 지우기':'지우기'}</button>`:`<button class="btn" data-a="hubRepAsk" data-v="${esc(it.id)}">신고</button>`}</div>${rep}</li>`;
}
function hubListView(){
  const s=hubSt();
  if(s.sort!=='mine'&&s.items==null&&!s.busy)setTimeout(()=>{ if(UI.hub===s&&s.sort!=='mine'&&s.items==null&&!s.busy)hubLoad(false); },0);
  const mineTab=s.sort==='mine', mineIds=hubMineIds();
  const rows=mineTab?(s.mine||[]):(s.items||[]);
  const tabs=HUB_ORDER.map(([k,l])=>`<button class="${s.sort===k?'on':''}" data-a="hubSort" data-v="${k}" aria-pressed="${s.sort===k}">${l}</button>`).join('');
  const empty=(s.busy||mineTab&&s.mine==null)&&!rows.length?'목록을 받는 중입니다.':mineTab?'아직 공유소에 올린 로스터가 없습니다.':s.q?'찾는 제목의 로스터가 없습니다.':'아직 올라온 로스터가 없습니다.';
  if(UI.title&&!hubClassic)return hubBoard(s,rows,empty);
  const bar=hubClassic?`<div class="hub-bar"><div class="seg itabs" role="group" aria-label="정렬">${tabs}</div><button type="button" class="hi-i" data-tip="${esc(HUB_HELP)}" aria-label="로스터 공유소 설명">?</button>
      <span class="hub-find"><input type="search" data-hub-q value="${esc(s.q)}" placeholder="제목·코드·링크" aria-label="제목 또는 공유 코드 검색" maxlength="512"><button class="btn" data-a="hubFind">찾기</button></span>
      <button class="btn" data-a="hubPubOpen">공유소에 올리기</button>${hubViewSwitch()}</div>`:hubEasyBar(s,tabs);
  return `<div class="hb-pin"><b>공지</b><span>유저 로스터 게시판입니다. 직접 만든 로스터를 자유롭게 올리고 서로의 로스터를 받아 즐겨 주세요. 공유 권한이 있는 자료만 올려 주세요.</span></div>
    ${bar}
    ${!hubClassic&&rows.length?'<div class="hb-head" aria-hidden="true"><b>제목 · 댓글</b><div class="hb-data"><span>작성자</span><span>등록·수정일</span><span>다운로드</span></div><span>바로가기</span></div>':''}
    ${s.msg&&!(UI.title&&UI.rs?.hubUse)?`<p class="hub-msg${s.bad?' bad':''}" role="status">${esc(s.msg)}${s.bad?' <button class="lnk" data-a="hubRetry">다시 조회</button>':''}</p>`:''}
    ${rows.length?`<ul class="hub-list">${rows.map(it=>hubItem(it,mineTab||mineIds.has(it.id))).join('')}</ul>`:s.bad?'':`<p class="hub-empty">${esc(empty)}</p>`}
    ${!mineTab&&s.more?`<button class="btn hub-more" data-a="hubMore"${s.busy?' disabled':''}>더 보기</button>`:''}`;
}
function hubView(){ const s=hubSt(); return `<div class="hub${hubClassic?'':' hub-easy'}">${s.view==='pub'&&s.form?hubFormView(s.form):s.view==='thread'&&s.talk?hubThreadView(s,s.talk):hubListView()}</div>`; }

/* ---------- download ---------- */
async function hubGetFile(id){
  const s=hubSt(), it=hubById(s,id);
  const req=s.getReq={controller:typeof AbortController==='function'?new AbortController():null};
  s.getting=id; hubSay('로스터 파일을 받는 중입니다.');
  const r=await hubReq('GET','/rosters/'+encodeURIComponent(id)+'/file'+(it?.revision?'?rev='+encodeURIComponent(it.revision):''),{raw:true,signal:req.controller?.signal});
  let bytes=null;
  if(r.ok){ try{ bytes=new Uint8Array(await r.res.arrayBuffer()); }catch(e){ r.offline=true; } }
  if(UI.hub!==s||s.getReq!==req)return null;
  s.getting=null; s.getReq=null;
  if(!bytes){ hubSay(hubErr(r,'파일을 받지'),true); return null; }
  if(it)it.downloads=(it.downloads|0)+1;
  return new File([bytes],String(it&&it.title||'로스터').replace(/[\\/:*?"<>|]/g,'_').slice(0,60)+'.fopatch');
}

/* ---------- publish ---------- */
/* every club can be the cover: an uploaded logo, else the drawn badge (img src or inline svg) */
function hubBadgeSrc(tid,g){
  const t=g&&g.teams[tid]; if(!t)return '';
  const up=patchImage('club:'+tid,g)||t.logo&&t.logo.img; if(up)return up;
  let h=''; try{ h=badge(tid,128,g)||''; }catch(e){ return ''; }
  const m=h.match(/<img[^>]*\ssrc="([^"]+)"/); if(m)return m[1].replace(/&amp;/g,'&');
  const v=h.match(/<svg[\s\S]*<\/svg>/); if(!v)return '';
  const svg=v[0].includes('xmlns=')?v[0]:v[0].replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function hubCoverClubs(g){ return (g&&g.teams||[]).map(t=>['club:'+t.id,tfull(t)+' 로고']); }
function hubPubCtx(){
  if(!UI.title){ if(typeof edrWhy==='function'&&edrWhy())return {err:edrWhy()}; return {g:G,title:edrSt().patchTitle||'',season:G.year}; }
  const p=UI.rs&&UI.rs.preview;
  if(!p||!p.j)return {err:'‘내 로스터’에서 이름을 눌러 미리보기를 연 다음 ‘공유소에 올리기’를 선택하세요.'};
  if(p.errors?.length)return {err:'건너뛴 항목을 수정한 뒤 올려 주세요.'};
  return {preview:p,title:p.title||UI.rs.file||'',season:p.y};
}
/* run fn with G = the roster-mode preview world (same swap as rsApplyData) */
function hubWithPreview(p,fn){
  const base=G, ns=_nmSet, nd=_nmDay;
  try{ G=JSON.parse(p.j); worldReset(); _nmSet=p.nm?new Set(p.nm):null; _nmDay=p.nd??null; return fn(G); }
  finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
}
function hubNick(){ try{ const p=ulNet().player(); if(p&&p.nickname)return p.nickname; }catch(e){} try{ if(G&&typeof ulNick==='function')return ulNick(); }catch(e){} return ''; }
function hubPubOpen(description){
  const s=hubSt(), c=hubPubCtx();
  if(c.err){ hubSay(c.err,true); return; }
  if(!hubOk()){ hubSay('로스터 공유소는 웹 게임 주소에서 열립니다. 내 로스터와 파일 열기는 그대로 쓸 수 있습니다.',true); return; }
  const covers=c.preview?hubWithPreview(c.preview,g=>hubCoverClubs(g)):hubCoverClubs(G);
  const mine=!UI.title&&G.user!=null?covers.find(x=>x[0]==='club:'+G.user):null;
  const parent=c.preview?UI.rs.hubParent:null;
  hubKeepDraft(s); s.talk=null;
  s.form={source:c.preview||c.g,parent,include:!c.preview||UI.rs.include!==false,title:[...String(c.title||'')].slice(0,40).join(''),desc:String(c.preview&&typeof description==='string'&&description?description:parent?'':c.preview?.desc||'').slice(0,3000),season:c.season||'',tag:parent?.tag||'',covers,cover:(mine||covers[0]||['none'])[0],coverSrc:null,nick:hubNick(),ack:false,busy:false,msg:'',bad:false};
  s.view='pub'; s.msg=''; hubDraw(); hubScrollStart();
}
function hubFormView(f){
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  const cov=f.cover==='file'&&f.coverSrc?f.coverSrc:'';
  return `<div class="hub-form"><div class="hub-fh"><b>${f.parent?'수정본 올리기':'공유소에 올리기'}</b><button type="button" class="hi-i" data-tip="${esc('지금 '+(UI.title?'고른 로스터':'게임의 선수·구단·스태프 편집과 사진·로고')+'를 .fopatch 파일로 묶어 올립니다. 엑셀 사본이 함께 들어가 받은 사람이 새 게임을 시작할 수 있습니다. 사진은 게임에 저장된 크기 그대로 들어갑니다. 파일은 20MB까지입니다.')}" aria-label="올리기 설명">?</button><button class="btn" data-a="hubPubClose"${f.busy?' disabled':''}>목록으로</button></div>
    ${f.parent?`<div class="hub-lineage">원본 · <b>${esc(f.parent.title)}</b> · ${esc(f.parent.author||'FO-'+f.parent.id)}<br>원본에 연결된 새 글로 올립니다. 수정과 재공유 허용 여부를 확인해 주세요.</div>`:''}
    <div class="hub-grid">
      <label>제목<input data-hub-f="title" maxlength="40" value="${esc(f.title)}" placeholder="2~40자"></label>
      <label>닉네임<input data-hub-f="nick" maxlength="12" value="${esc(f.nick)}" placeholder="올린 사람으로 보일 이름"></label>
      <label class="hub-wide">${f.parent?'수정한 내용':'로스터 소개'} (선택)<textarea rows="5" data-hub-f="desc" placeholder="${f.parent?'어떤 선수나 기록을 왜 바꿨는지 알려 주세요.':'시즌 기준과 특징, 적용할 때 알아둘 점을 적어 주세요.'}">${esc(f.desc)}</textarea>
        <span class="hub-meter"><span>첫 200자가 목록에 보입니다.</span>${hubCount(f.desc,3000)}</span></label>
      <label>시즌<input data-hub-f="season" type="number" min="1982" max="2200" value="${esc(String(f.season))}"></label>
      
      ${f.include?`<label>표지<select data-hub-f="cover">${f.covers.map(([v,l])=>opt(v,l,f.cover)).join('')}${opt('file','그림 직접 고르기',f.cover)}${opt('none','표지 없음',f.cover)}</select></label>`:''}
      ${f.include&&f.cover==='file'?`<label class="btn hub-pick">${cov?'다른 그림':'그림 고르기'}<input type="file" hidden data-hub-cover accept="image/png,image/jpeg,image/webp"></label>${cov?`<img class="hub-cvi hub-cvp" alt="" src="${esc(cov)}">`:''}`:''}
    </div>
    <label class="hub-ack"><input type="checkbox" data-hub-f="include"${f.include?' checked':''}> 사진·로고·표지 포함</label>
    <p class="hub-notice">${esc(HUB_NOTICE)}</p>
    <label class="hub-ack"><input type="checkbox" data-hub-f="ack"${f.ack?' checked':''}> 내용을 확인했으며 포함한 자료를 공개할 권한이 있습니다.</label>
    ${f.msg?`<p class="hub-msg${f.bad?' bad':''}" role="status">${esc(f.msg)}</p>`:''}
    <div class="hub-fa"><button class="btn primary" data-a="hubPublish"${f.busy?' disabled':''}>${f.busy?'올리는 중':'올리기'}</button></div></div>`;
}
function hubFormSay(msg,bad){ const f=hubSt().form; if(!f)return; f.msg=msg||''; f.bad=!!bad; hubDraw(); }
async function hubCoverBytes(src,logo){
  if(!src)return null;
  const norm=logo?await patchNormalizeImage(await (await fetch(src)).blob(),true):src;
  const bytes=patchFileBytes(norm).bytes;
  return bytes.length<=HUB_COVER_MAX?bytes:null;
}
/* the existing exporter. Returns {bytes, clubs, players, cover:{src}} or throws */
async function hubPack(f,preview=null){
  const c=preview?{preview}:hubPubCtx(); if(c.err)throw Error(c.err);
  if(f.source&&f.source!==(c.preview||c.g))throw Error('선택한 로스터가 바뀌었습니다. 다시 열어 주세요.');
  const take=g=>{
    const payload=patchPayload(f.title,f.nick,GAME_VER);
    const book=c.preview?rosterSetWorkbook(f.title,f.nick,g.year,{ids:true,studio:true,seasonOnly:c.preview.seasonOnly}):rsPatchBook(f.title,f.nick); /* roster-mode workbook either way (22i rsPatchBook) */
    if(c.preview){
      payload.manifest.roster=true;
      const meta=book[RS_SHEET];
      if(!meta.some(r=>r[0]===RS_KEYS.origin))meta.push([RS_KEYS.origin,'Y']);
      if(f.desc!=null)meta.find(r=>r[0]===RS_KEYS.desc)[1]=[...String(f.desc)].slice(0,300).join('');
    }
    if(f.include===false)rsOmitPictures(payload,book);
    const coverSrc=f.include!==false&&f.cover.startsWith('club:')?hubBadgeSrc(+f.cover.slice(5),g):'';
    return {payload,book,clubs:g.teams.length,players:typeof rsListed==='function'?rsListed().length:0,coverSrc,bal:typeof rosterBal==='function'?rosterBal(g):null};
  };
  const x=c.preview?hubWithPreview(c.preview,take):take(G);
  const codec=await exlLoad();
  if(!codec||!globalThis.fflate)throw Error('엑셀 도구를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
  const bytes=await patchWriteFile(x.payload,x.book);
  if(!f.local&&bytes.length>HUB_MAX)throw Error('로스터 파일이 '+hubMB(bytes.length)+'입니다. 공유소에는 20MB까지 올릴 수 있습니다. 사진 포함을 끄고 다시 올려 주세요.');
  return {bytes,clubs:x.clubs,players:x.players,coverSrc:x.coverSrc,bal:x.bal};
}
async function hubPublish(){
  const s=hubSt(), f=s.form; if(!f||f.busy)return;
  const title=String(f.title||'').trim();
  if([...title].length<2)return hubFormSay('제목을 2자 이상 적어 주세요.',true);
  if([...f.desc].length>3000)return hubFormSay('본문은 3,000자까지 입력할 수 있습니다.',true);
  
  if(!f.ack)return hubFormSay('올리기 전에 안내를 확인하고 체크해 주세요.',true);
  f.busy=true; hubFormSay('로스터 파일을 묶는 중입니다.');
  try{
    const settings={...f};
    const pack=await hubPack(settings);
    if(s!==UI.hub||f!==s.form||settings.source!==(UI.title?UI.rs?.preview:G))throw Error('올릴 로스터가 바뀌었습니다.');
    hubFormSay('공유소에 올리는 중입니다. ('+hubMB(pack.bytes.length)+')');
    if(!(await hubSignIn()))throw Error(HUB_OFFLINE);
    const nick=String(settings.nick||'').trim();
    if(nick&&nick!==hubNick()){ const r=await ulNet().rename(nick); if(!r.ok)throw Error(hubErr(r,'닉네임을 바꾸지')); }
    let cover=null;
    try{ if(settings.include)cover=settings.cover==='file'?await hubCoverBytes(settings.coverSrc,false):await hubCoverBytes(pack.coverSrc,true); }catch(e){ cover=null; }
    if(s!==UI.hub||f!==s.form||settings.source!==(UI.title?UI.rs?.preview:G))throw Error('공유를 취소했습니다.');
    const fd=new FormData();
    fd.set('meta',JSON.stringify({title,desc:[...settings.desc].slice(0,200).join(''),body:settings.desc,parentId:settings.parent?.id,season:+settings.season||null,tag:settings.tag,clubs:pack.clubs,players:pack.players,ver:String(GAME_VER),bal:pack.bal?{a:pack.bal.avg,s:pack.bal.stars,d:pack.bal.spread}:null}));
    fd.set('file',new Blob([pack.bytes],{type:'application/zip'}),'roster.fopatch');
    if(cover)fd.set('cover',new Blob([cover]),'cover');
    const r=await hubReq('POST','/rosters',{body:fd,auth:true});
    if(UI.hub!==s||s.form!==f)return;
    if(!r.ok||!r.data||!r.data.item)throw Error(hubErr(r,'올리지'));
    f.busy=false; s.form=null; s.view='list'; s.sort='mine'; s.mineReq=null; s.q=''; hubResetMenu(s);
    s.mine=[r.data.item].concat((s.mine||[]).filter(x=>x.id!==r.data.item.id)); s.items=null;
    hubSay('공유소에 올렸습니다. 공유 코드 FO-'+r.data.item.id+'를 전달하세요.'); hubScrollStart();
  }catch(e){ f.busy=false; if(s===UI.hub&&f===s.form)hubFormSay(e.message||'올리지 못했습니다.',true); }
}

/* ---------- admin review (ladder admin page, CUP_ADMIN) ---------- */
const RHA={st:'',items:null,msg:''};
function rhAdminHtml(){
  if(typeof ldaApi!=='function')return '';
  if(!RHA.st){
    RHA.st='loading';
    Promise.all([ldaApi('/api/v1/admin/rosters?state=review'),ldaApi('/api/v1/admin/rosters/comments')]).then(([posts,comments])=>{
      RHA.st=posts.r.ok&&comments.r.ok?'ok':'err';
      RHA.items=posts.r.ok?posts.j.items||[]:[];
      RHA.comments=comments.r.ok?comments.j.items||[]:[];
      RHA.msg=RHA.st==='ok'?'':'일부 신고를 받지 못했습니다. 새로고침해 주세요.';
    },()=>{ RHA.st='err'; RHA.items=[]; RHA.comments=[]; RHA.msg='서버에 연결하지 못했습니다.'; }).then(()=>{ try{ render(); }catch(e){} });
  }
  const L=RHA.items||[];
  return `<section class="card rha"><div class="row between"><h2 class="sec">로스터 공유소 검토</h2><button class="btn" data-a="rhaLoad">새로고침</button></div>
    ${RHA.msg?`<p class="bad">${esc(RHA.msg)}</p>`:''}${RHA.st==='loading'?'<p>받는 중입니다.</p>':!L.length?'<p>신고된 로스터가 없습니다.</p>':`<ul class="hub-list">${L.map(it=>`<li class="hub-it"><div class="hub-tx"><b class="hub-t">${esc(it.title)}</b><span class="hub-st">${it.state==='review'?'숨김 · 검토 대기':it.state==='removed'?'운영자가 내림':'공개'}</span>
      <span class="hub-m">${esc(it.author)} · 신고 ${it.reports} (${Object.entries(it.reasons||{}).map(([k,n])=>esc((HUB_REASONS.find(x=>x[0]===k)||[k,k])[1])+' '+n).join(', ')}) · ${hubDay(it.created)}</span><span class="hub-prose">${esc(it.body||it.desc)}</span></div>
      <div class="hub-act"><a class="btn" href="/api/v1/rosters/${esc(it.id)}/cover" target="_blank" rel="noopener">표지</a><button class="btn" data-a="rhaHide" data-v="${esc(it.id)}:0">다시 공개</button><button class="btn" data-a="rhaHide" data-v="${esc(it.id)}:1">내림</button><button class="btn" data-a="rhaDel" data-v="${esc(it.id)}">삭제</button></div></li>`).join('')}</ul>`}${rhCommentsHtml(RHA.comments||[])}</section>`;
}

Object.assign(A,{
  hubViewMode(v){
    if(UI.title)hubCancelUse(UI.rs);
    UI.rsGuide=false; hubClassic=v==='classic'; try{ localStorage.setItem('fo-hub-view',hubClassic?'classic':'easy'); }catch(e){}
    if(UI.title&&hubClassic)rsWorld(rsCreateYear());
    hubResetMenu(hubSt()); hubDraw();
  },
  hubExtra(v){ const s=hubSt(), open=s.extra!==v; hubResetMenu(s); if(open)s.extra=v; hubDraw(); },
  hubPlay(v){ return hubUseTitle(v,true); },
  hubQuickEdit(v){ return hubUseTitle(v,false,'quick'); },
  async hubFile(v){
    // The board also offers a portable copy without selecting a world or opening an editor.
    const r=UI.rs, s=hubSt(), it=hubById(s,v);
    if(!UI.title||UI.sstep!=='roster'||r?.tab!=='hub'||!it||it.state&&it.state!=='shown'||s.getting||r.hubUse)return;
    const use=r.hubUse={id:v,fileOnly:true};
    const active=()=>UI.title&&UI.sstep==='roster'&&UI.rs===r&&r.tab==='hub'&&r.hubUse===use&&UI.hub===s;
    try{
      hubDraw();
      let rec=null;
      try{ rec=await rsLibGet(hubLocalKey(it)); }catch(e){}
      if(!active())return;
      const f=rec?new File([rec.bytes],rec.name):await hubGetFile(v);
      if(!active()||!f)return;
      await patchReadFile(f,rsImageProgress(r,use));
      const bytes=new Uint8Array(await f.arrayBuffer());
      if(!active())return;
      exlDownload(bytes,f.name,'application/octet-stream');
      s.bad=false; s.msg='파일을 저장했습니다. 다른 기기에서는 ‘파일 열기’로 열어 주세요.';
    }catch(e){ if(active()){ s.bad=true; s.msg=e.message||'파일을 저장하지 못했습니다.'; } }
    finally{ if(active()){ r.hubUse=null; hubDraw(); } }
  },
  hubCompose(){ const s=hubSt(); s.compose=!s.compose; hubDraw(); hubScrollStart(); },
  hubCancel(){ hubCancelUse(UI.rs); hubDraw(); },
  hubRetry(){ if(hubSt().sort==='mine')A.hubSort('mine'); else hubLoad(false); },
  hubClear(){ const s=hubSt(); s.q=''; A.hubSort(s.sort==='mine'?'new':s.sort); },
  hubSort(v){ if(UI.title)hubCancelUse(UI.rs); const s=hubSt(); s.sort=v; hubResetMenu(s); if(v==='mine'){ s.req++; s.busy=false; s.bad=false; s.msg=''; s.q=''; s.mine=null; hubMine(); hubDraw(); } else hubLoad(false); },
  hubMore(){ hubLoad(true); },
  hubFind(){
    if(UI.title)hubCancelUse(UI.rs);
    const s=hubSt(), q=document.querySelector('[data-hub-q]')?.value.trim()||'';
    if(/^https?:\/\//i.test(q)){
      let code='';
      try{ const url=new URL(q); if(url.origin===location.origin)code=hubInviteId(url.hash); }catch(e){}
      if(!code)return hubSay('공유소에서 복사한 링크 또는 FO-로 시작하는 공유 코드를 입력하세요.',true);
      s.q='FO-'+code;
    }else s.q=q.slice(0,40);
    if(s.sort==='mine')s.sort='new';
    hubLoad(false); hubScrollStart();
  },
  hubRepAsk(v){ const s=hubSt(); s.rep=v||null; hubDraw(); },
  async hubReport(v){ const [id,reason]=String(v).split(':'), s=hubSt(); s.rep=null;
    if(!(await hubSignIn()))return hubSay(HUB_OFFLINE,true);
    const r=await hubReq('POST','/rosters/'+encodeURIComponent(id)+'/report',{json:{reason},auth:true});
    hubSay(r.ok?'신고했습니다. 신고가 모이면 운영자가 확인할 때까지 목록에서 숨깁니다.':hubErr(r,'신고하지'),!r.ok); },
  async hubDel(v){ const s=hubSt(); if(s.delAsk!==v){ s.delAsk=v; hubDraw(); return; } s.delAsk=null;
    const r=await hubReq('DELETE','/rosters/'+encodeURIComponent(v),{auth:true});
    if(r.ok){ if(s.talk?.id===v){ s.talk=null; s.view='list'; } s.mine=(s.mine||[]).filter(x=>x.id!==v); s.items=(s.items||[]).filter(x=>x.id!==v); }
    hubSay(r.ok?'공유소에서 지웠습니다.':hubErr(r,'지우지'),!r.ok); },
  hubOpenLink(){
    if(!UI.title||(UI.sstep||'main')!=='main'||!hubOk())return;
    const id=hubInviteId(location.hash); if(!id)return;
    UI.hub=null; hubSt().q='FO-'+id;
    A.hubOpenTitle(true);
  },
  async hubLink(v){
    const link=hubInviteAddress(v), s=hubSt();
    if(!link)return;
    try{
      await navigator.clipboard.writeText(link);
      if(UI.hub===s)hubSay('링크를 복사했습니다. 받은 분은 시작 화면에서 ‘공유 로스터 보기’를 누르세요.');
    }catch(e){ if(UI.hub===s)hubSay('이 주소를 복사해 주세요. '+link); }
  },
  async hubCopy(v){
    if(!/^r[0-9a-f]{12}$/.test(v))return;
    const code='FO-'+v;
    try{ await navigator.clipboard.writeText(code); hubSay('공유 코드 '+code+'를 복사했습니다. 받는 분은 공유소 검색창에 붙여넣으세요.'); }
    catch(e){ hubSay('공유소 검색창에 이 코드를 입력하세요. '+code); }
  },
  async hubGet(v){
    if(UI.title)return hubUseTitle(v,false);
    if(hubSt().getting)return;
    const src=UI.edr, g=G;
    const file=await hubGetFile(v);
    if(!file||UI.title||src!==UI.edr||g!==G||src?.hubTab!=='hub')return;
    const S=edrSt(); S.hubTab='file'; hubSay(''); await patchOpenFile(file);
  },
  hubPubOpen(){ if(UI.title)hubCancelUse(UI.rs); hubPubOpen(); },
  hubPubClose(){ const s=hubSt(); if(s.form?.busy)return; s.view='list'; s.form=null; hubDraw(); },
  hubPublish(){ hubPublish(); },
  /* editor tab switch (파일 / 로스터 공유소) and the editor's '공유소에 올리기' */
  edrHubTab(v){
    const S=edrSt(); S.hubTab=['hub','lib'].includes(v)?v:'file'; S.msg=''; UI.patchRequest=null;
    if(UI.hub?.form&&UI.hub.form.source!==G){ UI.hub.form=null; UI.hub.view='list'; }
    edrRedraw();
  },
  edrHubPub(){ const S=edrSt(); S.hubTab='hub'; hubPubOpen(); edrRedraw(); },
  /* title screen: roster mode tabs, and the link from 패치로 새 게임 */
  rsTab(v){
    const s=rsSt(), next=v==='hub'?'hub':v==='make'&&(!hubClassic||s.fromMain)?'make':'lib';
    if(next!==s.tab){
      if(UI.hub)UI.hub.compose=false;
      hubCancelUse(s); rsCancelLocal(s); s.tab=next; s.inspect=null;
      if(s.tab==='make'||hubClassic)rsWorld(rsCreateYear());
      if(UI.hub?.form&&UI.hub.form.source!==s.preview){ UI.hub.form=null; UI.hub.view='list'; }
      render(); window.scrollTo(0,0);
    }
  },
  rsMain(){
    if(!UI.title||(UI.sstep||'main')!=='main')return;
    if(G&&SAVE_CONFL&&!confDrop('title-new'))return;
    slotPromptClear();
    UI.newSlot=null; UI.newSlotStamp=null; UI.scn=null; UI.hub=null;
    A.hubOpenTitle(true);
  },
  hubOpenTitle(fromMain=false){ rsClear(); UI.sstep='roster'; const s=hubSt(); s.form=null; s.talk=null; s.view='list'; rsSt().tab='hub'; rsSt().fromMain=fromMain; if(hubClassic&&!fromMain)rsWorld(RS_Y0); render(); window.scrollTo(0,0); },
  rhaLoad(){ RHA.st=''; render(); },
  async rhaHide(v){ const [id,h]=String(v).split(':'); const {r,j}=await ldaApi('/api/v1/admin/rosters/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify({hide:h==='1'})}).catch(()=>({r:{ok:false},j:{}})); RHA.msg=r.ok?'':j.message||'바꾸지 못했습니다.'; RHA.st=''; render(); },
  async rhaDel(v){ if(!confirm('이 로스터를 공유소에서 지웁니다.'))return; const {r,j}=await ldaApi('/api/v1/admin/rosters/'+encodeURIComponent(v),{method:'DELETE'}).catch(()=>({r:{ok:false},j:{}})); RHA.msg=r.ok?'':j.message||'지우지 못했습니다.'; RHA.st=''; render(); },
});
if(typeof document!=='undefined'){
  window.addEventListener('hashchange',()=>{
    if(UI.title&&(UI.sstep||'main')==='main'&&(hubInviteId(location.hash)||document.querySelector('#app [data-a="hubOpenLink"]')))render();
  });
  document.addEventListener('input',e=>{ const el=e.target, f=UI.hub&&UI.hub.form, k=el&&el.dataset&&el.dataset.hubF; if(!f||!k||k==='cover'||k==='tag'||k==='ack'||k==='include'||f.busy)return; f[k]=el.value; });
  document.addEventListener('change',async e=>{
    if(UI.title&&UI.rs?.tab==='hub'&&UI.hub?.compose){
      const el=e.target;
      if(el.matches?.('[data-hub-compose]')&&el.value){ UI.hub.compose=false; hubCancelUse(UI.rs); return rsChoose(el.value,false,true); }
      if(el.matches?.('[data-hub-compose-file]')&&el.files?.[0]){ UI.hub.compose=false; return rsAddFile(el.files[0],null,'','post'); }
    }
    if(e.target?.matches?.('[data-hub-sort]')){ A.hubSort(e.target.value); return; }
    const el=e.target, s=UI.hub, f=s&&s.form; if(!f||!el||!el.dataset)return;
    const k=el.dataset.hubF;
    if(f.busy)return;
    if(k==='include'){ f.include=el.checked; f.ack=false; hubDraw(); return; }
    if(k==='tag'||k==='ack'){ if(k==='tag')f.tag=el.value; else f.ack=el.checked; if(f.bad&&f.msg){ f.msg=''; f.bad=false; hubDraw(); } return; }
    if(k==='cover'){ f.cover=el.value; hubDraw(); return; }
    if(el.hasAttribute('data-hub-cover')&&el.files&&el.files[0]){
      try{ f.coverSrc=await patchNormalizeImage(el.files[0],false); f.msg=''; }catch(err){ f.msg=err.message||'그림을 읽지 못했습니다.'; f.bad=true; }
      try{ el.value=''; }catch(x){} hubDraw();
    }
  });
  document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target&&e.target.matches&&e.target.matches('[data-hub-q]')&&!e.isComposing){ e.preventDefault(); A.hubFind(); } });
}
