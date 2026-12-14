/* Roster mode start screen (owner 12-09): choose a roster file -> preview -> pick a club (the 단장 취임 pick screen) -> start.
   The world for the file's season is built once per season in a Worker and kept for this page (RS_WORLDS). The normal
   new-game world (UI.world) is set aside while the roster world is in use and restored on the way back (rsRestore). */
const RS_WORLDS={};
function rsSt(){ return UI.rs??={}; }
function rsClear(){ UI.rs=null; }
function rsRestore(){ const s=UI.rsStart; if(!s)return; UI.world=s.original; UI.worldJ=s.originalJ; UI.rsStart=null; }
/* names used while building the roster world (genName avoids repeats), as the normal world does at its start */
function rsNameSet(){ const s=UI.rsStart; if(!s)return; worldReset(); _nmSet=s.nm?new Set(s.nm):null; _nmDay=s.nd??null; }
function rsPctShow(f){ const s=rsSt(); s.pct=f; if(typeof document==='undefined')return; const pc=Math.max(1,Math.min(99,Math.round(f*100)));
  document.querySelectorAll('[data-rspct]').forEach(el=>{ if(el.dataset.rspct==='bar')el.style.width=pc+'%'; else el.textContent=pc+'%'; }); }
function rsWorldDone(y,w){ RS_WORLDS[y]=w; const s=UI.rs; if(UI.title&&UI.sstep==='rsedit'&&typeof rseWorldReady==='function')rseWorldReady(y); if(!s||s.y!==y){ if(UI.title&&UI.sstep==='roster')render(); return; } if(w.err){ s.msg='리그를 만들지 못했습니다. 파일을 다시 골라 주세요.'; s.bad=true; } else rsCompute(); if(UI.title&&UI.sstep==='roster')render(); }
/* the roster world is built with a fixed seed per season (worker or not, same world): the default player list's ids stay valid */
const rsSeed=y=>rngHash('rosterWorld',y);
function rsWorldSync(y){ RS_WORLDS[y]={busy:true}; setTimeout(()=>{ let w; try{ _nmSet=null; _nmDay=null; worldReset(); const W=withRng(rsSeed(y),()=>worldForPick(null,y)); w={j:JSON.stringify(W),nm:_nmSet?[..._nmSet]:null,nd:_nmDay}; }catch(e){ console.error(e); w={err:true}; } rsWorldDone(y,w); },60); }
function rsWorld(y){
  const have=RS_WORLDS[y];
  if(have&&(have.j||have.busy))return have;
  try{
    if(typeof Worker==='undefined'||typeof URL==='undefined'||!URL.createObjectURL||typeof Blob==='undefined')throw 0;
    const el=document.getElementById('engine'); if(!el)throw 0; const urls=[];
    const eng=el.src?new URL(el.src,location.href).href:(()=>{ const u=URL.createObjectURL(new Blob([el.textContent],{type:'text/javascript'})); urls.push(u); return u; })();
    let tn=null; try{ tn=teamNamesPreset(); }catch(e){}
    const src='var __TN=null;function teamNamesPreset(){return __TN;}\nimportScripts('+JSON.stringify(eng)+');\n'
      +'onmessage=function(e){ __TN=e.data&&e.data.tn||null; var last=0; try{ var W=withRng(e.data.seed,function(){ return worldForPick(function(f){ var n=Date.now(); if(n-last>120){ last=n; postMessage({p:f}); } },e.data.y); }); postMessage({j:JSON.stringify(W),nm:_nmSet?Array.from(_nmSet):null,nd:_nmDay}); }catch(err){ postMessage({err:String(err&&err.stack||err)}); } };';
    const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'})); urls.push(u); const w=new Worker(u);
    RS_WORLDS[y]={busy:true};
    const end=()=>{ try{ w.terminate(); }catch(e){} urls.forEach(x=>{ try{ URL.revokeObjectURL(x); }catch(e){} }); };
    w.onmessage=e=>{ const d=e.data||{}; if(d.p!=null)return rsPctShow(d.p); end(); if(d.err!=null||typeof d.j!=='string'){ console.error(d.err); return rsWorldSync(y); } rsWorldDone(y,{j:d.j,nm:d.nm,nd:d.nd}); };
    w.onerror=ev=>{ try{ ev.preventDefault(); }catch(x){} end(); rsWorldSync(y); };
    w.postMessage({tn,y,seed:rsSeed(y)});
  }catch(e){ rsWorldSync(y); }
  return RS_WORLDS[y];
}
/* Apply a roster file to a fresh copy of the season's world (sandbox: G is restored afterwards, nothing is saved). */
function rsApplyData(data,w){
  const base=G, ns=_nmSet, nd=_nmDay;
  try{
    G=JSON.parse(w.j); worldReset(); _nmSet=ns; _nmDay=nd;
    delete G.realSw; delete G.previewTake; delete G.win;
    const {sheets,patch}=data, errors=[], notes=[];
    G.rosterSet={y:G.year,title:'',author:'',clubs:[]};
    const bal0=typeof rosterBal==='function'?rosterBal(G):null;
    if(patch){
      const sameVersion=String(patch.manifest.gameVersion)===String(GAME_VER);
      const p=patchPreview({...patch,players:sheets?[]:patch.players,staff:[]},COSM_F,{starting:true,sameVersion});
      const r=patchApply(p);
      if(r.err)errors.push(r.err);
      errors.push(...p.errors.filter(e=>!e.includes('일치하는 선수가 없습니다')));
      if(patch.staff.length)notes.push('스태프 편집은 로스터 모드에서 쓰지 않습니다.');
    }
    const r=sheets?rosterSetApply(sheets,data.images||null):{clubs:[],players:0,removed:0,stats:0,errors:[],notes:[],set:{}};
    const photo=data.photos?rsPhotosOnly(data.photos):data.photoReport?{...data.photoReport,ambiguous:[...data.photoReport.ambiguous],unknown:[...data.photoReport.unknown],dupes:[...data.photoReport.dupes]}:null;
    if(photo&&data.staffPhotos&&data.staffPhotos.length)rsStaffPhotos(data.staffPhotos,photo);
    if(photo&&photo.errors)errors.push(...photo.errors);
    if(data.imageErrors&&data.imageErrors.length)errors.push(...data.imageErrors);
    if(patch){ G.rosterSet.title||=String(patch.manifest.title||''); G.rosterSet.author||=String(patch.manifest.author||''); markEdited('patch',G); } /* owner 12-13: .fopatch start is not ladder/cup eligible */
    G.previewTake=rosterSetPreview(G);
    return {...r,errors:[...errors,...r.errors],notes:[...notes,...r.notes],title:G.rosterSet.title,author:G.rosterSet.author,y:G.year,
      photo,champ:G.rosterSet.champ!=null?tfull(G.rosterSet.champ):'',order:G.rosterSet.order||null,titleN:Object.values((r.set&&r.set.season&&r.set.season.titles)||{}).flat().length,bal:typeof rosterBal==='function'?rosterBal(G):null,bal0,patch:!!patch,j:JSON.stringify(G),nm:w.nm,nd:w.nd};
  }
  finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
}
function rsCompute(){
  const s=UI.rs, w=s&&RS_WORLDS[s.y];
  if(!s||!s.data||!w||!w.j)return;
  try{ s.preview=rsApplyData(s.data,w); s.msg=''; s.bad=false; }
  catch(e){ console.error(e); s.msg='로스터를 적용하지 못했습니다. '+(e.message||''); s.bad=true; s.preview=null; }
}
async function rsReadFile(file){
  if(file.size>(/\.zip$/i.test(file.name)?EXL_ZIP_MAX:24*1024*1024))throw Error('파일은 '+(/\.zip$/i.test(file.name)?'200':'24')+'MB까지 불러올 수 있습니다.');
  const codec=await exlLoad();
  if(/\.xlsx$/i.test(file.name)){
    if(!codec)throw Error('엑셀 도구를 불러오지 못했습니다. 잠시 뒤 다시 골라 주세요.');
    return {sheets:codec.read(new Uint8Array(await file.arrayBuffer()))};
  }
  if(/\.zip$/i.test(file.name))return exlReadBundle(file,{photosOnly:true});
  if(/\.fopatch$/i.test(file.name)){
    let patch;
    try{ patch=await patchReadFile(file); }catch(e){ throw Error(String(e.message||'').replace(/패치/g,'로스터')); }
    let sheets=null, img=null;
    const zip=await exlUnzip(new Uint8Array(await file.arrayBuffer()),n=>n==='data.xlsx'||EXL_IMG_RE.test(n)||/^(players|identity|staff)\.json$/.test(n));
    if(zip&&zip['data.xlsx']&&codec){ sheets=codec.read(zip['data.xlsx']); img=await exlBundleImages(sheets,zip,exlPatchAlias(zip)); }
    return {patch,sheets,images:img?img.map:null,imageErrors:img?img.errors:[]};
  }
  throw Error('.xlsx, .zip 또는 .fopatch 로스터 파일을 골라 주세요.');
}
/* 로스터 만드는 법 · 등록하는 법 (owner 12-11): the same steps as docs/claude/roster-guide-1211.md and 사용법.txt in the 양식 zip */
const RS_GUIDE_STEPS=[
  ['양식 받기','새 게임 → 로스터 모드에서 ‘양식 받기’를 누릅니다. 엑셀 양식, 구단별 빈 사진 폴더, 로고 폴더, 사용법.txt가 든 zip 파일을 받습니다. 압축을 풉니다.'],
  ['엑셀 채우기','엑셀의 선수 시트에 선수를 한 줄씩 적고, 기록 시트에 지난 기록을 적습니다. 능력치는 비워 두면 게임이 기록으로 정합니다. 잠재력은 넣기를 권장합니다. 비우면 나이·능력치·최근 성적으로 추정합니다. 외국인 선수는 국적, 국내 선수는 출신 학교와 학력(고졸·대졸)을 적을 수 있습니다. 특성 열에 도루 선호, 선구안처럼 특성 이름을 쉼표로 적으면 그 특성으로 시작합니다(비우면 게임이 정합니다). 구단 시트에는 지난 시즌 순위와 승·무·패를 적습니다. 번호 열은 사진을 붙일 때 쓰므로 그대로 둡니다.'],
  ['사진 넣기','선수 사진을 사진 폴더 안 그 선수 구단 폴더에 넣습니다. 파일 이름은 선수 이름(김하늘.jpg)이나 선수 시트의 번호(12.jpg)로 짓습니다. 이름이 같은 선수가 있으면 꼭 구단 폴더에 넣거나 번호로 짓습니다. 감독·코치 사진은 스태프사진 폴더의 구단 폴더에 이름으로 넣습니다. 구단 로고는 로고 폴더에 구단명으로 넣습니다(로고/구단명.png). 사진 크기는 상관없고 게임이 줄여서 넣습니다.'],
  ['zip 올리기','엑셀 파일과 사진·로고 폴더를 함께 골라 zip 하나로 압축합니다. 로스터 모드에서 ‘추가’를 눌러 이 zip을 올립니다. 엑셀 없이 사진만 담은 zip을 올리면 기본 선수들에게 이름으로 사진만 붙입니다.'],
  ['결과 확인','오른쪽에 사진이 몇 장 붙었는지, 이름이 겹쳐 못 붙인 사진과 맞는 선수가 없는 사진, 사진이 없는 선수 수가 나옵니다. 못 붙인 사진은 안내대로 폴더나 파일 이름을 고쳐 다시 올립니다.'],
  ['로스터로 시작','‘이 로스터로 구단 고르기’를 누르고 맡을 구단을 골라 새 게임을 시작합니다. 올린 파일은 이 브라우저에 남아 다음 새 게임에서도 고를 수 있습니다.']];
function rsGuideView(){
  if(!UI.rsGuide)return '';
  return `<div class="rs-guide-ov" role="dialog" aria-modal="true" aria-label="로스터 만드는 법 · 등록하는 법"><div class="rs-guide card"><div class="row between"><h3 class="sec">로스터 만드는 법 · 등록하는 법</h3><button class="btn small" data-a="rsGuide">닫기</button></div>
    <ol>${RS_GUIDE_STEPS.map(([h,t])=>`<li><b>${esc(h)}</b><p class="small">${esc(t)}</p></li>`).join('')}</ol>
    <p class="small muted">실제 인물의 사진과 기록은 직접 만든 파일로만 쓰입니다. 게임은 파일을 올리거나 나누지 않습니다.</p></div></div>`;
}
const RS_HOWTO_TXT=()=>['프런트야구 로스터 만드는 법','',...RS_GUIDE_STEPS.map(([h,t],i)=>(i+1)+'. '+h+' - '+t),''].join('\r\n');
/* bulk photo result (owner 12-11): what attached, what could not and how to fix it. Never silent. */
function rsPhotoView(r){
  if(!r)return '';
  const bad=r.ambiguous.length+r.unknown.length+r.dupes.length+r.kept.length+r.staff.length;
  if(!r.linked&&!r.logos&&!r.staffLinked&&!bad)return '';
  const li=items=>`<ul>${items.slice(0,100).map(t=>`<li>${esc(t)}</li>`).join('')}${items.length>100?`<li>… 외 ${items.length-100}개</li>`:''}</ul>`;
  return `<div class="rs-photo" data-rs-photo><p class="small"><b>사진 ${r.linked}장 연결</b>${r.logos?` · 로고 ${r.logos}개`:''}${r.staffLinked?` · 스태프 사진 ${r.staffLinked}장`:''}${r.rows?` · 사진 없는 선수 ${r.noPhoto}명`:''}</p>
    ${r.ambiguous.length?`<details class="bad" open><summary>이름이 겹쳐 못 붙인 사진 ${r.ambiguous.length}장</summary><p class="small muted">같은 이름 선수가 여럿입니다. 사진을 그 선수 구단 폴더에 넣거나(예: 사진/구단명/이름.jpg), 선수 시트 번호로 파일 이름을 바꿔 주세요(예: 12.jpg).</p>${li(r.ambiguous.map(a=>a.f+' → '+a.names.join(', ')))}</details>`:''}
    ${r.unknown.length?`<details class="bad"><summary>맞는 선수·구단이 없는 사진 ${r.unknown.length}장</summary><p class="small muted">파일 이름이 선수 이름(또는 번호), 로고는 구단명과 같아야 합니다.</p>${li(r.unknown)}</details>`:''}
    ${r.dupes.length?`<details><summary>같은 선수에 사진이 여러 장 ${r.dupes.length}장</summary><p class="small muted">번호 → 구단 폴더 → 이름 순으로 먼저 맞는 사진 하나만 씁니다.</p>${li(r.dupes.map(d=>d.f+' → '+d.name))}</details>`:''}
    ${r.kept.length?`<details><summary>사진 칸에 이미 다른 사진이 적혀 쓰지 않은 사진 ${r.kept.length}장</summary>${li(r.kept)}</details>`:''}
    ${r.staff.length?`<details><summary>스태프 사진 ${r.staff.length}장(아직 쓰지 않음)</summary>${li(r.staff)}</details>`:''}</div>`;
}
function rsSteps(cur){ return `<ol class="fdsteps">${['로스터 파일','확인','구단 선택'].map((l,i)=>`<li class="${i+1<cur?'done':i+1===cur?'on':''}"><b>${i+1}</b><span>${l}</span></li>`).join('')}</ol>`; }
function rsPreviewView(p,file){
  const list=items=>`<ul>${items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
  const champ=p.champ||'';
  return `<div class="rs-prev"><h3 class="sec">${esc(p.title||file||'로스터')}</h3>
    <p class="small muted">${p.author?`만든 사람 ${esc(p.author)} · `:''}${p.y}시즌 시작</p>
    ${p.ids?`<p class="small rs-bulk">기본 선수 목록에서 고친 파일입니다 · 수정 <b>${p.edit}</b>명 · 추가 <b>${p.players}</b>명 · 삭제 <b>${p.removed}</b>명</p>`:''}
    <div class="rs-num"><span><b>${p.players}</b>명<i>${p.ids?'추가 선수':'선수'}</i></span><span><b>${p.clubs.length}</b>곳<i>바뀌는 구단</i></span><span><b>${p.stats}</b>명<i>시작 전 기록</i></span></div>
    ${typeof rbView==='function'?rbView(p.bal,p.bal0,{base:'기본 리그',patch:p.patch}):''}
    ${p.auto?`<p class="small">능력치를 비운 선수 ${p.auto}명은 게임이 정했습니다(기록으로 추정 ${p.autoEst}명, 나머지는 나이·포지션 기준).</p>`:''}
    ${p.clubs.length?`<p class="rs-clubs">${p.clubs.map(c=>`<span class="pill">${esc(c.name)} ${c.n}명</span>`).join('')}</p>`:''}
    <p class="small">${champ?`지난 시즌 우승 ${esc(champ)} · `:''}지난 시즌 순위: ${p.set&&p.set.season&&p.set.season.rank?'파일에 적힌 순위':'게임이 치른 순위'} · 첫 신인 드래프트 순서: ${p.order?'파일에 적힌 순서':'지난 시즌 순위의 역순'}${p.titleN?` · 우승 연도 ${p.titleN}개`:''}</p>
    ${p.warnings&&p.warnings.length?`<details><summary>확인할 점 ${p.warnings.length}건 (시작은 할 수 있습니다)</summary>${list(p.warnings)}</details>`:''}
    ${p.errors.length?`<details class="bad"><summary>건너뛴 항목 ${p.errors.length}건</summary>${list(p.errors.slice(0,200))}</details>`:''}
    ${p.notes.length?`<details><summary>참고</summary>${list(p.notes)}</details>`:''}
    ${rsPhotoView(p.photo)}
    <button class="btn primary" data-a="rsGo"${p.players||p.clubs.length||p.title||p.ids||(p.photo&&(p.photo.linked||p.photo.logos||p.photo.staffLinked))?'':' disabled'}>이 로스터로 구단 고르기</button></div>`;
}
/* Roster library (owner 12-09, like picking editor data files before a new game): files the user added stay in this
   browser (IndexedDB; memory only when it is unavailable) with their name, season and counts, so a new game just picks one. */
const RS_MEM=[]; let RS_DBP=null;
function rsDbOk(){ try{ return typeof indexedDB==='object'&&!!indexedDB&&typeof indexedDB.open==='function'; }catch(e){ return false; } }
function rsDb(){ if(RS_DBP)return RS_DBP; RS_DBP=new Promise((res,rej)=>{ try{ const r=indexedDB.open('fronttime-rosters',1); r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('files',{keyPath:'id'}); }catch(e){} }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }catch(e){ rej(e); } }); RS_DBP.catch(()=>{ RS_DBP=null; }); return RS_DBP; }
async function rsStore(mode,fn){ const db=await rsDb(); return new Promise((res,rej)=>{ const t=db.transaction('files',mode), q=fn(t.objectStore('files')); t.oncomplete=()=>res(q&&q.result); t.onerror=t.onabort=()=>rej(t.error||Error('저장소 오류')); }); }
async function rsLibAll(){ if(!rsDbOk())return RS_MEM.slice(); try{ return await rsStore('readonly',st=>st.getAll()); }catch(e){ return RS_MEM.slice(); } }
async function rsLibPut(rec){ if(rsDbOk())try{ await rsStore('readwrite',st=>st.put(rec)); return true; }catch(e){ if(/quota/i.test(String(e&&e.name||e)))throw Error('브라우저 저장 공간이 부족합니다. 쓰지 않는 로스터 파일을 지워 주세요.'); } const k=RS_MEM.findIndex(r=>r.id===rec.id); if(k>=0)RS_MEM.splice(k,1); RS_MEM.push(rec); return false; }
async function rsLibDel(id){ const i=RS_MEM.findIndex(r=>r.id===id); if(i>=0)RS_MEM.splice(i,1); if(rsDbOk())try{ await rsStore('readwrite',st=>st.delete(id)); }catch(e){} }
async function rsLibLoad(){ const s=rsSt(); try{ const all=await rsLibAll(); s.lib=all.map(({bytes,...r})=>r).sort((a,b)=>b.added-a.added); }catch(e){ s.lib=[]; } if(UI.title&&UI.sstep==='roster')render(); }
/* what the list shows, read from the file without building a world */
function rsFileMeta(data,file){
  const set=data.sheets?rsSettings(data.sheets):{title:'',author:'',y:RS_Y0};
  const rows=data.sheets&&data.sheets['선수']||[], head=(rows[0]||[]).map(exlText), ti=head.indexOf('구단'), ni=head.indexOf('이름');
  const body=rows.slice(1).filter(r=>ni>=0&&exlText(r?.[ni]));
  const clubs=new Set(body.map(r=>ti>=0?exlText(r[ti]):'').filter(c=>c&&c!=='소속 없음'));
  return {name:file.name,title:set.title||String(data.patch?.manifest?.title||'')||file.name.replace(/\.[^.]+$/,''),
    author:set.author||String(data.patch?.manifest?.author||''),ver:set.ver||'',desc:set.desc||'',y:set.y,clubs:clubs.size,players:body.length,kind:data.patch?'fopatch':/\.zip$/i.test(file.name)?'zip':'xlsx'};
}
async function rsChoose(id){
  const s=rsSt(), token={};
  s.req=token; s.sel=id; s.preview=null; s.data=null; s.msg='파일을 확인하고 있습니다.'; s.bad=false; render();
  const current=()=>UI.rs===s&&s.req===token&&UI.title&&UI.sstep==='roster';
  try{
    const rec=(await rsLibAll()).find(r=>r.id===id);
    if(!rec)throw Error('로스터 파일을 찾을 수 없습니다.');
    const data=await rsReadFile(new File([rec.bytes],rec.name));
    if(!current())return;
    s.file=rec.title; s.data=data; s.y=rec.y||RS_Y0; s.msg='';
    const w=rsWorld(s.y);
    if(w.j)rsCompute();
    render();
  }catch(err){ if(current()){ s.msg=err.message||'파일을 읽을 수 없습니다.'; s.bad=true; render(); } }
}
function rsLibView(s){
  const lib=s.lib;
  if(!lib)return '<p class="small muted">목록을 불러오는 중입니다.</p>';
  if(!lib.length)return '<p class="small muted rs-empty">아직 추가한 로스터 파일이 없습니다. ‘추가’로 다른 유저가 만든 로스터 파일(.xlsx, 사진을 묶은 .zip, .fopatch)을 넣으세요.</p>';
  const day=t=>{ const d=new Date(t); return (d.getMonth()+1)+'월 '+d.getDate()+'일'; };
  return `<ul class="rs-lib">${lib.map(r=>`<li class="${s.sel===r.id?'on':''}"><button class="rs-pick" data-a="rsPick" data-v="${esc(r.id)}" aria-pressed="${s.sel===r.id}"><b>${esc(r.title)}</b><span>${r.author?esc(r.author)+' · ':''}${r.ver?'v'+esc(r.ver)+' · ':''}${r.y}시즌 · 구단 ${r.clubs}곳 · 선수 ${r.players}명 · ${day(r.added)} 추가</span></button>${r.kind==='xlsx'?`<button class="btn small rs-ed" data-a="rseLib" data-v="${esc(r.id)}">수정</button>`:''}<button class="btn small rs-del" data-a="rsDel" data-v="${esc(r.id)}" aria-label="${esc(r.title)} 지우기">삭제</button></li>`).join('')}</ul>`;
}
function rsTitleView(){
  const s=rsSt(), wy=s.y||RS_Y0, w=RS_WORLDS[wy], busy=w&&w.busy&&!w.j;
  if(!s.lib&&!s.libReq){ s.libReq=true; rsLibLoad(); }
  return `<div class="gut"><div class="wrap rs-wrap"><button class="lnk tsback" data-a="tsGo" data-v="mode">← 시작 방식</button>
    <h2 class="ts-h">로스터 모드</h2>${rsSteps(s.preview?2:1)}
    <div class="rs-grid"><section class="card rs-card"><div class="seg itabs hub-tabs" role="group" aria-label="로스터 파일"><button class="${s.tab==='hub'?'':'on'}" data-a="rsTab" data-v="lib">내 로스터 파일</button><button class="${s.tab==='hub'?'on':''}" data-a="rsTab" data-v="hub">로스터 공유소</button></div>${s.tab==='hub'&&typeof hubView==='function'?hubView():`<div class="row between"><span class="rs-top"><button class="btn small" data-a="rseNew">새 로스터 만들기</button><label class="btn small rs-add">추가<input type="file" data-rs-file accept=".xlsx,.zip,.fopatch" aria-label="로스터 파일 추가"></label></span></div>
    ${rsLibView(s)}
    <p class="small muted">한 게임에 로스터 파일 하나를 씁니다. 추가한 파일은 이 브라우저에 남아 다음 새 게임에도 고를 수 있습니다.</p>
    <div class="row rs-dl"><button class="btn small primary" data-a="rsBase"${RS_WORLDS[RS_Y0]&&RS_WORLDS[RS_Y0].j?'':' disabled'}>기본 선수 목록 받기</button><button class="btn small" data-a="rsSimple">양식 받기</button><button class="btn small" data-a="rsGuide">만드는 법</button><button class="btn small" data-a="rsTemplate">능력치 빈 양식</button></div>
    <p class="small muted"><b>기본 선수 목록</b>은 모든 구단·선수를 지금 값 그대로 담은 엑셀입니다. 이름·능력치·병역·계약을 한꺼번에 고치고, 새 선수는 id를 비운 행으로 넣고, 뺄 선수는 행을 지운 뒤 ‘추가’로 넣으세요. id는 지우지 마세요. <b>양식</b>은 엑셀과 구단별 사진 폴더를 묶은 zip입니다. 이름과 기본 기록만 적으면 게임이 능력치를 정하고, 사진은 선수 이름이나 번호로 지어 폴더에 넣으면 붙습니다. 첫 시트 ‘AI에게 줄 설명’을 AI 챗봇에 함께 주면 양식대로 채우기 쉽습니다. 양식에는 가상 예시 행만 있습니다.</p>
    <p class="small muted"><b>파일 나누는 법</b> · 로스터 에디터의 ‘내보내기’로 받은 파일(사진·로고를 넣었으면 .zip)을 카페나 드라이브에 올리면, 받은 사람은 여기서 ‘추가’로 넣습니다. 게임은 파일을 올리거나 링크하지 않습니다.</p>
    <p class="small muted">진행 중인 저장에 쓰는 패치 파일(.fopatch)로 새 게임을 시작하려면 <button class="lnk" data-a="tsGo" data-v="fopatch">패치로 새 게임</button>.</p>`}</section>
    <section class="card rs-card">${s.preview?'':`<p class="small muted">목록에서 로스터 파일을 고르면 파일 속 선수단으로 구단들의 선수단을 바꿔 새 게임을 시작합니다. 파일에 없는 구단은 기본 선수단 그대로입니다. 시작 시즌은 파일에 적힌 시즌(기본 ${RS_Y0})입니다.</p>`}
    ${busy?`<div class="small" role="status">${wy}시즌 리그를 만드는 중입니다 <b data-rspct>${Math.max(1,Math.round((s.pct||0)*100))}%</b></div>`:''}
    ${s.msg?`<p class="small${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}
    ${s.preview?rsPreviewView(s.preview,s.file):''}</section></div></div></div>${rsGuideView()}`;
}
Object.assign(A,{
  rsOpen(){ UI.rs=null; UI.sstep='roster'; rsWorld(RS_Y0); render(); window.scrollTo(0,0); },
  rsPick(v){ rsChoose(v); },
  async rsDel(v){ const s=rsSt(); await rsLibDel(v); if(s.sel===v){ s.sel=null; s.preview=null; s.data=null; s.msg=''; } await rsLibLoad(); },
  rsGuide(){ UI.rsGuide=!UI.rsGuide; render(); },
  /* 양식 받기 (owner 12-11): the Excel form, an empty 사진/<club>/ folder per club, 로고/ and 사용법.txt in one zip */
  async rsSimple(){ const codec=await exlLoad(); const s=rsSt(); if(!codec||!globalThis.fflate){ s.msg='엑셀 도구를 불러오지 못했습니다.'; s.bad=true; render(); return; }
    try{ const book=rosterSetSimpleTemplate(), {zipSync,strToU8}=globalThis.fflate, files={'로스터-양식.xlsx':codec.write(book),'로고/':new Uint8Array(0),'사용법.txt':strToU8('\uFEFF'+RS_HOWTO_TXT())};
      for(const r of (book['구단']||[]).slice(1)){ const n=exlText(r[1]).replace(/[\\/:*?"<>|]/g,'_'); if(n){ files['사진/'+n+'/']=new Uint8Array(0); files['스태프사진/'+n+'/']=new Uint8Array(0); } }
      exlDownload(zipSync(files,{level:6}),'로스터-양식.zip','application/zip'); }
    catch(e){ s.msg='양식을 만들지 못했습니다. '+(e.message||''); s.bad=true; render(); } },
  async rsTemplate(){ const codec=await exlLoad(); if(!codec){ const s=rsSt(); s.msg='엑셀 도구를 불러오지 못했습니다.'; s.bad=true; render(); return; } exlDownload(codec.write(rosterSetTemplate()),'로스터-양식.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); },
  async rsBase(){ const w=RS_WORLDS[RS_Y0]; if(!w||!w.j)return; const codec=await exlLoad(); const s=rsSt(); if(!codec){ s.msg='엑셀 도구를 불러오지 못했습니다.'; s.bad=true; render(); return; }
    const base=G, ns=_nmSet, nd=_nmDay; let book=null; try{ G=JSON.parse(w.j); worldReset(); book=rosterSetWorkbook('기본 선수 목록','',G.year,{ids:true}); }catch(e){ console.error(e); s.msg='파일을 만들지 못했습니다. '+(e.message||''); s.bad=true; }finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
    if(book)exlDownload(codec.write(book),'기본-선수-목록-'+RS_Y0+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); render(); },
  rsGo(){
    const s=UI.rs, p=s&&s.preview;
    if(!p)return;
    if(p.ids&&typeof confirm==='function'&&!confirm(`기본 선수 목록을 이렇게 바꿉니다.
수정 ${p.edit}명 · 추가 ${p.players}명 · 삭제 ${p.removed}명
이 로스터로 시작할까요?`))return;
    if(!UI.rsStart)UI.rsStart={original:UI.world,originalJ:UI.worldJ};
    UI.rsStart.nm=p.nm; UI.rsStart.nd=p.nd;
    UI.world=JSON.parse(p.j); UI.worldJ=true;
    UI.smode='take'; UI.weakS=false; UI.shuffleS=false; UI.shufflePreview=null; UI.fdTid=null; UI.sstep='team';
    render(); window.scrollTo(0,0);
  },
  async rsExport(){
    if(edrWhy())return;
    const S=edrSt(), g=G;
    try{
      const codec=await exlLoad();
      if(G!==g||UI.edr!==S||edrWhy())return;
      if(!codec){ exlMessage(S,EXL_FALLBACK,true); return; }
      const title=String(S.rsTitle||'').trim().slice(0,40);
      const data=codec.write(rosterSetWorkbook(title,''));
      exlDownload(data,(title.replace(/[\\/:*?"<>|]/g,'_')||'로스터')+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }catch(e){ exlMessage(S,'파일을 만들지 못했습니다. '+e.message,true); }
  }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{ const el=e.target; if(el&&el.matches&&el.matches('[data-rs-title]')&&UI.edr)UI.edr.rsTitle=el.value; });
  /* 추가: check the file once, store it, then select it */
  document.addEventListener('change',async e=>{
    const el=e.target, file=el&&el.matches&&el.matches('[data-rs-file]')&&el.files&&el.files[0];
    if(!file)return;
    try{ await rsAddFile(file); }
    finally{ try{ el.value=''; }catch(x){} }
  });
}
/* check a roster file once, keep it in the library, then select it (추가 and the roster hub's 받기) */
async function rsAddFile(file){
    const s=rsSt();
    s.msg='파일을 확인하고 있습니다.'; s.bad=false; render();
    try{
      const data=await rsReadFile(file);
      if(!data.patch&&!(data.photos&&data.photos.length)&&!['선수','구단','기록'].some(n=>(data.sheets?.[n]||[]).length))throw Error('로스터 파일에 선수·구단·기록 시트가 없습니다.');
      const rec={id:'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta(data,file),added:Date.now(),bytes:new Uint8Array(await file.arrayBuffer())};
      const kept=await rsLibPut(rec);
      s.msg=kept?'':'이 브라우저에는 저장하지 못해 이번 방문 동안만 목록에 남습니다.';
      await rsLibLoad();
      await rsChoose(rec.id);
    }catch(err){ s.msg=err.message||'파일을 읽을 수 없습니다.'; s.bad=true; render(); }
}
