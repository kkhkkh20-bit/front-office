/* Local library, preview and portable sharing. Only an explicit hub publish sends
   content to the server. The original file remains available even for partial imports. */
function rsWelcome(s){
  return `<div class="rs-welcome">
    <div><h3 class="sec">나만의 리그 만들기</h3><p class="muted">‘AI로 만들기’에서 원하는 구단의 자료를 요청하고 받은 표를 확인하세요. 직접 만든 엑셀과 다른 게임에서 내보낸 표도 쓸 수 있습니다.</p></div>
    <ol class="rs-how">
      <li><b>1</b><div><strong>명단과 시즌 기록</strong><p>CSV·엑셀을 열거나 표를 붙여넣고 구단과 열을 맞춥니다. 새 선수의 능력치는 기록으로 추정할 수 있습니다.</p><button class="btn small" data-a="rsQuick" data-v="table">선수 표 가져오기</button></div></li>
      <li><b>2</b><div><strong>선수·스태프 사진과 구단 로고</strong><p>파일 이름으로 연결하고 동명이인은 직접 선택하세요. 연고지 표시와 홈·원정 유니폼 색도 바꿀 수 있습니다.</p><button class="btn small" data-a="rsQuick" data-v="pictures">사진으로 시작하기</button></div></li>
      <li><b>3</b><div><strong>저장하고 공유하기</strong><p>함께 만든 명단은 ‘구단 주고받기’로 합치세요. 미리보기에서 사진을 포함하거나 뺀 공유 파일을 만들 수 있습니다.</p></div></li>
    </ol>
    <p class="small muted">새 게임마다 이 목록에서 다시 고를 수 있습니다. 진행 중인 게임에서는 에디터의 도구 → 선수단 한꺼번에 고치기 → 파일 받기 → 내 로스터에서 사진과 구단 정보를 골라 적용하세요.</p></div>`;
}
function rsClubList(p){
  return `<details class="rs-squads"><summary>구단별 인원과 사진 확인</summary>
    <div class="ui-scroll"><table class="tbl"><thead><tr><th>구단</th><th>투수</th><th>타자</th><th>선수 사진</th><th>스태프 사진</th></tr></thead><tbody>
    ${p.summary.clubs.map(c=>`<tr><td><button class="lnk" data-a="rsInspect" data-v="${c.id}">${c.mark?`<img src="${esc(c.mark)}" alt="">`:''}${esc(c.name)}</button></td><td>${c.pitch}</td><td>${c.hit}</td><td>${c.photo} / ${c.n}</td><td>${c.staff}</td></tr>`).join('')}
    </tbody></table></div></details>`;
}
function rsTenureButton(s,p,club=''){
  if(!s.sel||p.errors.length||p.y<FRAN_Y||!(s.data?.sheets?.선수?.length>1))return '';
  return `<button class="btn small" data-a="rseLib" data-v="${esc(s.sel)}" data-rse-tenure="${esc(club)}">사본에서 구단 경력 편집</button>`;
}
function rsFranchisePreview(s,p){
  if(p.y<FRAN_Y)return '';
  const list=p.summary.clubs, n=sum(list.map(t=>t.candidates.length));
  return `<details class="rs-franchise"><summary>프랜차이즈 후보 · ${n}명</summary>
    <p>래리 버드 룰 · 현 구단 1군 ${FRAN_YRS}시즌 이상인 국내 선수 중 구단별 한 명의 보수만 50%로 계산합니다. 개막 전 재정 → 한도·캡에서 바꿀 수 있습니다.</p>
    ${rsTenureButton(s,p)}
    ${list.map(t=>{
      const pick=t.candidates.find(c=>c.picked), others=t.candidates.filter(c=>!c.picked);
      return `<div><button class="lnk" data-a="rsInspect" data-v="${t.id}" title="선수별 시즌 확인">${esc(t.short)}</button><div>${pick?`<b>${esc(pick.name)} ${pick.years}시즌</b> <span class="pill acc">자동 지정</span>`:'<span class="muted">후보 없음</span>'}
        ${others.length?`<p>${others.map(c=>esc(c.name)+' '+c.years+'시즌').join(' · ')}</p>`:''}</div></div>`;
    }).join('')}
    <p class="small muted">구단명을 누르면 선수별 시즌 수를 볼 수 있습니다. 최근 기록만 있다면 선수 → 계약·병역 → 현 구단 1군 시즌에 지난 시즌까지의 합계를 적으세요.</p></details>`;
}
function rsInspectView(s,p){
  const t=s.inspect;
  return `<div class="rs-inspect"><div class="row between"><h3 class="sec">${esc(t.name)} · ${t.members.length}명</h3><button class="btn small" data-a="rsInspect" data-v="back">요약으로</button></div>
    ${p.y>=FRAN_Y?'<p>현 구단 1군은 지난 시즌까지의 합계입니다. 직접 입력한 합계가 있으면 그 값을 씁니다.</p>':''}
    ${rsTenureButton(s,p,t.name)}
    <div class="ui-scroll"><table class="tbl"><thead><tr><th>선수</th>${p.y>=FRAN_Y?'<th>현 구단 1군</th>':''}<th>위치</th><th>생년월일</th><th>투타</th><th>등록</th></tr></thead>
    <tbody>${t.members.map(r=>`<tr><td>${r.src?`<img src="${esc(r.src)}" alt="">`:'<i>—</i>'}${esc(r.name)}</td>${p.y>=FRAN_Y?`<td>${r.seasons==null?'—':r.seasons+'시즌'+(r.manual?' <small>직접 입력</small>':'')}</td>`:''}<td>${esc(r.pos)}</td><td>${esc(r.birth)}</td><td>${esc(r.hand)}</td><td>${r.ys?'육성':'정식'}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function rsSharePanel(s,p){
  const n=p.summary.photos+p.summary.staff+p.summary.logos+(p.summary.logo?1:0);
  return `<div class="rs-share"><div class="row between"><b>공유 파일 만들기</b>${n?`<label><input type="checkbox" data-rs-include${s.include===false?'':' checked'}> 사진·로고 ${n}장 포함</label>`:''}</div>
    <p class="small muted">${p.errors.length?'건너뛴 항목이 있습니다. 원본을 내려받아 오류를 수정한 뒤 공유하세요.':'명단·기록·스태프·리그 설정을 .fopatch 하나로 묶습니다. 공유할 권한이 있는 자료만 포함하세요.'}</p>
    <div class="row"><button class="btn small" data-a="rsShare"${s.writing||p.errors.length?' disabled':''}>${s.writing?'묶는 중':'공유 파일 받기'}</button>
      <button class="btn small" data-a="rsPublish"${p.errors.length?' disabled':''}>${s.hubParent?'수정본 올리기':'공유소에 올리기'}</button>
      <button class="lnk" data-a="rsOriginal">원본 받기</button></div>
    ${s.shareMsg?`<p class="small ${s.shareBad?'bad':'good'}" role="status">${esc(s.shareMsg)}</p>`:''}
    ${p.errors.length?'':`<details class="rsa-share"><summary>공유할 때 함께 보낼 안내문</summary>${rsAssistCopy(rsShareInstructions(p),'적용 안내 복사')}</details>`}
    <p class="small muted">.fopatch로 시작하면 래더와 프런트컵에 참여할 수 없습니다.</p>
  </div>`;
}
function rsShowSelected(){
  if(window.innerWidth>=900)return;
  requestAnimationFrame(()=>document.querySelector('.rs-result')?.scrollIntoView({block:'start'}));
}
function rsFileList(s){
  const find=exlNameKey(s.q);
  const lib=s.lib.filter(r=>!find||exlNameKey([r.title,r.name,r.author,r.y].join(' ')).includes(find));
  if(!lib.length)return '<p class="small muted rs-empty">검색 결과가 없습니다.</p>';
  return `<ul class="rs-lib">${lib.map(r=>`<li class="${s.sel===r.id?'on':''}">
    <button class="rs-pick" data-a="rsPick" data-v="${esc(r.id)}" aria-pressed="${s.sel===r.id}">
      <b>${esc(r.title)}</b><span>${r.author?esc(r.author)+' · ':''}${r.ver?'v'+esc(r.ver)+' · ':''}${r.y}시즌 · ${r.players?'선수 '+r.players+'명':'사진·구단 정보'}</span>
      <span>${r.editor?'내 작업':String(r.id).startsWith('hub-')?'공유소':'가져옴'} · ${esc(r.kind.toUpperCase())} · ${hubDay(r.added)}${r.temporary?' · 임시 보관':''}</span></button>
    ${!hubClassic?`<button class="btn primary rs-play" data-a="rsLocalPlay" data-v="${esc(r.id)}"${s.localRequest?' disabled':''}>시작하기</button>`:''}
    <button class="btn small rs-ed" data-a="rseLib" data-rse-easy="1" data-v="${esc(r.id)}"${s.localRequest?.editId===r.id?' disabled':''}>${r.editor?'수정':'사본 수정'}</button>
    <button class="btn small rs-del" data-a="rsDel" data-v="${esc(r.id)}" aria-label="${esc(r.title)} 지우기">삭제</button></li>`).join('')}</ul>`;
}
async function rsLibGet(id){
  const temp=RS_MEM.find(x=>x.id===id);
  if(temp||!rsDbOk())return temp;
  return rsStore('readonly',st=>st.get(id));
}
async function rsSelectData(s,rec,data){
  rsRememberFile(data,rec);
  s.inspect=null; s.include=true; s.shareMsg=''; s.writing=false;
  s.sel=rec.id; s.hubParent=hubSource(rec); s.file=rec.title; s.data=data; s.y=rec.y||RS_Y0; s.msg=''; s.bad=false;
  s.temp=!!rec.temporary;
  const w=rsWorld(s.y);
  if(w.j)rsCompute();
  if(!s.hubUse)rsFinishLocal(s);
  if(UI.sstep==='roster'){ render(); if(!s.hubUse)rsShowSelected(); }
}
Object.assign(A,{
  rsQuick(v){ rseOpen({back:'roster',tool:v}); },
  rsInspect(v){
    const s=rsSt(), p=s.preview;
    s.inspect=v==='back'?null:hubWithPreview(p,g=>({name:tfull(+v),members:rsListed().filter(x=>x.team===+v).map(x=>({
      name:x.name,src:exlImageSrc('p:'+x.id),pos:x.pos,birth:exlBirth(x),hand:x.th&&x.bt?x.th+'투'+x.bt+'타':'—',ys:x.ys,
      seasons:x.foreign?null:franYrs(x,x.team),manual:x.rsFran?.t===x.team
    }))}));
    render(); rsShowSelected();
  },
  async rsOriginal(){
    const s=rsSt();
    try{
      const rec=await rsLibGet(s.sel); if(!rec)throw Error('원본 파일을 찾지 못했습니다.');
      exlDownload(rec.bytes,rec.name,rec.kind==='xlsx'?RSE_XLSX:'application/zip');
    }catch(e){ s.shareMsg=e.message; s.shareBad=true; render(); }
  },
  async rsShare(){
    const s=rsSt(), p=s.preview;
    if(!p||s.writing||p.errors.length)return;
    s.writing=true; s.shareMsg=''; render();
    const title=p.title||s.file||'로스터', include=s.include!==false;
    try{
      const pack=await hubPack({source:p,title,nick:p.author||'',desc:p.desc,cover:'none',include,local:true});
      if(UI.rs!==s||s.preview!==p||UI.sstep!=='roster')return;
      const name=title.replace(/[\\/:*?"<>|]/g,'_').slice(0,70)+(p.ver?'-v'+String(p.ver).replace(/[\\/:*?"<>|]/g,'_'):'')+(include?'':'-그림제외')+'.fopatch';
      exlDownload(pack.bytes,name,'application/zip');
      s.shareMsg='파일을 만들었습니다. 받은 사람은 로스터 모드에서 ‘파일 열기’를 선택하면 됩니다.'; s.shareBad=false;
    }catch(e){ if(s.preview===p){ s.shareMsg=e.message||'공유 파일을 만들지 못했습니다.'; s.shareBad=true; } }
    finally{ if(UI.rs===s&&s.preview===p){ s.writing=false; render(); } }
  },
  rsOptions(){ const s=rsSt(); s.options=!s.options; render(); },
  rsPublish(description){
    const s=rsSt();
    if(!s.preview||s.preview.errors.length)return;
    s.tab='hub'; hubPubOpen(description); window.scrollTo(0,0);
  }
});
if(typeof document!=='undefined'){
  document.addEventListener('change',e=>{
    const el=e.target;
    if(UI.title&&UI.rs?.fromMain&&el?.matches?.('[data-rs-pref]')){
      if(el.dataset.rsPref==='sdiff')A.sdiff(el.value); else if(el.dataset.rsPref==='sstaff')A.sstaff(el.value); else A.spop(el.value);
      return;
    }
    if(!UI.title||!el?.matches?.('[data-rs-year],[data-rse-season]'))return;
    const y=+el.value;
    if(!Number.isInteger(y)||y<RS_YMIN||y>RS_YMAX)return;
    if(el.matches('[data-rs-year]')&&UI.sstep==='roster'){
      const s=rsSt(); s.newYear=y; s.pct=0; rsWorld(y); render();
      return;
    }
    const s=UI.rse;
    if(UI.sstep!=='rsedit'||s?.tab!=='m'||!s.sheets)return;
    const old=rsSettings(s.sheets).y;
    el.value=String(old);
    if(y===old||s.saving)return;
    // Replacing only the year would turn all generated rows into foreign IDs,
    // leaving future seasons in the records and silently changing many players.
    if(s.dirty){
      s.msg='수정 중인 내용을 먼저 저장하세요. 다른 시즌은 새 명단으로 시작합니다.'; s.bad=true; render(); return;
    }
    if(!s.fresh&&!confirm(y+'시즌 기본 명단으로 새 작업을 시작할까요? 이전 파일은 그대로 남습니다.'))return;
    if(UI.rs)UI.rs.newYear=y;
    rseOpen({back:s.back,y});
  });
  document.addEventListener('input',e=>{
    const el=e.target,s=UI.rs;
    if(!s||!UI.title||UI.sstep!=='roster')return;
    if(el.matches?.('[data-rs-q]')){ s.q=el.value; const list=document.querySelector('[data-rs-list]'); if(list)list.innerHTML=rsFileList(s); }
    if(el.matches?.('[data-rs-include]'))s.include=el.checked;
  });
}

/* The board is the landing page. Draft setup and local files never have to load
   a public roster and only a selected file can take the player to a new game. */
function rsHome(s){
  const make=s.tab==='make', board=s.tab==='hub', tab=s.tab||'lib';
  const file=(label,direct=false)=>`<label class="btn rs-add">${label}<input type="file" data-rs-file${direct?' data-rs-direct':''} accept=".xlsx,.zip,.fopatch,.csv,.tsv,.txt" aria-label="${label}"></label>`;
  const nav=`<div class="rs-entry rbp-nav">
    <div class="seg itabs hub-tabs" role="group" aria-label="로스터 목록">
      <button class="${board?'on':''}" data-a="rsTab" data-v="hub" aria-pressed="${board}">로스터 게시판</button>
      <button class="${tab==='lib'?'on':''}" data-a="rsTab" data-v="lib" aria-pressed="${tab==='lib'}">내 로스터</button>
      <button class="${make?'on':''}" data-a="rsTab" data-v="make" aria-pressed="${make}">로스터 제작</button>
    </div>
    ${board?'':`<div class="rs-direct" role="group" aria-label="기기 파일">
      ${make?`<label class="btn rs-add">기기 파일 사본 편집<input type="file" data-rs-edit-file accept=".xlsx,.zip,.fopatch,.csv,.tsv,.txt"></label>`:file('기기 파일로 새 게임',true)}
      ${file('파일 가져오기')}
    </div>`}
  </div>`;
  const body=board?`<section class="card rs-card hub-panel ui-scroll" aria-label="공유 게시판">${hubView()}</section>`:
    make?rsMakeView(s):rsLocalView(s);
  return `<div class="gut"><div class="wrap rs-wrap rs-home${board?' hub-wrap':make?' rs-create':' rs-local'}">
    <button class="lnk tsback" data-a="tsGo" data-v="${s.fromMain?'main':'mode'}">← ${s.fromMain?'처음 화면':'시작 방식'}</button>
    <div class="row between rs-title"><h2 class="ts-h">${make?'로스터 만들기':'로스터 모드'}</h2>
    <div class="row">${s.fromMain&&!make?`<button class="lnk" data-a="rsOptions" aria-expanded="${!!s.options}">시작 설정</button>`:''}
    <button class="lnk" data-a="rsGuide">사용법</button></div></div>
    ${s.fromMain&&!make&&s.options?`<div class="row rs-main-options">
      <label>난이도 <select data-rs-pref="sdiff">${[['soft','쉬움'],['norm','보통'],['hard','어려움']].map(([k,l])=>`<option value="${k}"${k===(UI.diff||'norm')?' selected':''}>${l}</option>`).join('')}</select></label>
      <label>인구 추세 <select data-rs-pref="spop">${['dec','flat','grow','boom'].map(k=>`<option value="${k}"${k===(UI.popTr||'grow')?' selected':''}>${POP_TR[k].l}</option>`).join('')}</select></label>
      <label>스태프 운영 <select data-rs-pref="sstaff">${[['on','켜짐'],['off','끔']].map(([k,l])=>`<option value="${k}"${k===(UI.staffOff?'off':'on')?' selected':''}>${l}</option>`).join('')}</select>${hiI(STAFF_OFF_HELP)}</label>
    </div>`:''}
    ${nav}${body}
  </div></div>${rsGuideView()}`;
}
function rsMakeView(s){
  const y=rsCreateYear(), w=RS_WORLDS[y];
  const tools=[['','기본 명단으로 시작','게임의 선수와 구단을 직접 고칩니다.'],['table','선수 표 붙여넣기','복사한 표나 엑셀·CSV로 만듭니다.'],['ai','AI로 만들기','원하는 구단의 자료를 요청하고 결과를 확인합니다.'],['pictures','사진으로 시작하기','선수·코치 사진과 구단 로고를 연결합니다.']];
  return `<section class="card rs-card rs-workshop ui-scroll" aria-label="로스터 제작">
    <label class="rs-year"><b>시작 시즌</b>${rsYearPicker('data-rs-year',y,'새 명단 기준 시즌')}</label>
    <div class="row"><button class="btn primary" data-a="rseGuided">제작 도우미로 시작</button><span class="small muted">구단 선택부터 사진·기록 확인, 공유까지</span></div>
    <div class="rs-methods">${tools.map(([v,t,d])=>`<button data-a="${v?'rsQuick':'rseNew'}"${v?' data-v="'+v+'"':''}><b>${t}</b><span>${d}</span></button>`).join('')}</div>
    <div class="rs-downloads"><b>엑셀로 만들기</b>
      <div class="row rs-dl"><button class="btn small" data-a="rsSimple">양식 받기</button><button class="btn small" data-a="rsBase"${w?.j?'':' disabled'}>기본 선수 목록 받기</button><button class="btn small" data-a="rsTemplate">능력치 빈 양식</button></div>
      ${w?.busy?`<span class="small muted" role="status">${y}시즌 기본 명단 준비 중 <b data-rspct>${Math.max(1,Math.round((s.pct||0)*100))}%</b></span>`:''}
      <p class="small muted">사진 폴더가 포함된 양식에 작성한 뒤 위의 ‘파일 가져오기’로 확인하세요.</p>
    </div>
    ${s.bad&&s.msg?`<p class="small bad" role="alert">${esc(s.msg)}</p>`:''}
  </section>`;
}
function rsLocalView(s){
  const w=s.data&&!s.preview&&RS_WORLDS[s.y], pending=s.localRequest;
  const detail=s.preview||s.msg||pending;
  return `${rsLibNotice(s)}<div class="rs-grid${detail?'':' rs-only-list'}">
    <section class="card rs-card ui-scroll" aria-label="내 로스터">
      ${rsLibView(s)}
      ${s.lib?.length?'<p class="small muted">로스터 이름을 누르면 명단이 보입니다.</p>':''}
      <details class="rs-fine small muted"><summary>일부만 바꾼 패치 파일</summary><button class="lnk" data-a="tsGo" data-v="fopatch">패치 파일로 시작</button></details>
    </section>
    ${detail?`<section class="card rs-card rs-result ui-scroll" aria-label="선택한 로스터">
      ${w?.busy?`<div class="small" role="status">${s.y}시즌 리그 준비 중 <b data-rspct>${Math.max(1,Math.round((s.pct||0)*100))}%</b></div>`:''}
      ${s.msg?`<p class="small${s.bad?' bad':''}" role="status" data-rs-progress>${esc(s.msg)}</p>`:''}
      ${pending?'<button class="lnk" data-a="rsLocalCancel">취소</button>':''}
      ${s.temp?'<p class="small bad">이번 방문 동안만 보관합니다. 원본을 따로 보관해 주세요.</p>':''}
      ${s.preview?rsPreviewView(s.preview,s.file):''}
    </section>`:''}
  </div>`;
}
