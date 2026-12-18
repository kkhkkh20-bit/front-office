/* Batch pictures for pre-game drafts. Only the current page gets preview object
   URLs. Process chosen images serially and commit the whole set in one undo step. */
const RS_PIC_PAGE=24;
const RS_PIC_LABEL={ok:'연결',kept:'기존 유지',choose:'직접 선택',none:'대상 없음',duplicate:'중복',error:'파일 오류',skip:'제외'};
function rsePicUrl(t,n){
  const url=URL.createObjectURL(t.files[n].blob);
  t.urls.push(url); return url;
}
function rsePictureView(s,t){
  if(t.urls)for(const u of t.urls)URL.revokeObjectURL(u);
  t.urls=[];
  if(!t.step)return `<div class="rsx-columns ui-scroll">
    <section class="card rsx-entry rsx-pick"><h3 class="sec">사진·로고 고르기</h3>
      <p class="muted">여러 장을 선택하거나 구단별 폴더를 그대로 여세요. 아래 형식의 파일 이름을 사용하면 사진을 자동으로 연결합니다.</p>
      <div class="rsx-buttons">${rsxFile('사진 여러 장','data-rsp-file="files" multiple accept=".png,.jpg,.jpeg,.webp,.gif,.svg"')}
        ${rsxFile('폴더 선택','data-rsp-file="dir" multiple webkitdirectory')}
        ${rsxFile('ZIP 열기','data-rsp-file="zip" accept=".zip"')}</div>
      <p class="muted small">PNG · JPG · WebP · GIF · SVG<br>한 번에 ${PB_MAX}장 · 한 장에 20MB · ZIP 200MB까지</p><p class="small muted">저장 한도는 전체 8MB입니다. 남은 사진과 로고를 넣을 공간을 남겨 두고 큰 인물 사진부터 줄입니다.</p>
      <p class="small" role="status">${t.waiting?'사진 목록을 읽고 있습니다.':'파일은 이 기기에서 처리합니다. 공유소에 자동으로 올라가지 않습니다.'}</p>
    </section>
    <aside class="card rsx-info"><h3 class="sec">파일 이름 예시</h3>
      <b>선수 이름 또는 번호</b><p>예시준.jpg · 12.png<br>숫자만 있으면 선수 표의 ‘번호’로 찾습니다.</p>
      <b>원본 파일명을 그대로 쓰려면</b><p>‘표 가져오기’에서 선수별 ‘사진 파일명’을 연결하세요. 735001 또는 735001.jpg를 쓰면 선수 표의 번호보다 먼저 찾습니다.</p>
      <b>동명이인 구분</b><p>예시준_20010406.jpg · 17_예시준.jpg<br>이름과 생년월일 또는 등번호로 구분합니다. 구단 폴더도 함께 쓸 수 있습니다.</p>
      <b>스태프 이름과 구단명</b><p>예민호.jpg · 파도.png<br>같은 이름이 둘 이상이면 직접 선택하세요.</p>
      <b>구단별 폴더</b><p>사진/구단명/예시준.jpg<br>스태프사진/구단명/예민호.jpg<br>로고/구단명.png</p>
      <b>워드마크·심볼(선택)</b><p>로고/구단명_워드마크.png · 로고/구단명_심볼.png<br>워드마크는 유니폼 가슴, 심볼은 모자에 씁니다.</p>
      <p class="small muted">리그 로고는 정보 탭에서 넣으세요. 로고 한 장씩 넣을 때는 크기와 여백을 조정할 수 있습니다.</p>
    </aside></div><div class="rsx-foot">${rsxBack()}</div>`;
  if(t.step===2)return `<div class="card rsx-running"><h3 class="sec">사진을 줄이고 있습니다</h3><p role="status" data-rsp-progress>0 / ${t.total}</p>
    <progress max="${t.total}" value="0" data-rsp-bar></progress><p class="muted">끝나기 전에 취소하면 편집 표가 그대로 유지됩니다.</p>
    <button class="btn" data-a="rseToolBack">취소</button></div>`;
  const {counts:ct,rows}=rsPictureStatus(t.plan,t.replace);
  const filtered=rows.filter(r=>!t.filter||(t.filter==='issue'?!['ok','kept','skip'].includes(r.status):r.status===t.filter));
  t.page=Math.max(0,Math.min(t.page,Math.ceil(filtered.length/RS_PIC_PAGE)-1));
  const page=filtered.slice(t.page*RS_PIC_PAGE,(t.page+1)*RS_PIC_PAGE);
  const manual=t.manual!=null?t.plan.items[t.manual]:null;
  if(manual)return rseManualPhoto(t,manual);
  const opt=(k,o,cur,l)=>rsxSelect('data-rsp-opt="'+k+'"',o,cur||'',l);
  return `<div class="rsx-pictures">
    <div class="row rsx-controls">${opt('kind',[['','이름·폴더로 구분'],['p','선수 사진'],['f','스태프 사진'],['c','구단 로고']],t.kind,'그림 종류')}
    ${opt('club',[['','모든 구단'],...rsInClubs(s.sheets).clubs],t.club,'찾을 구단')}
    ${opt('filter',[['','전체 '+rows.length+'장'],['ok','연결 '+ct.ok+'장'],['issue','확인 필요 '+(ct.choose+ct.none+ct.duplicate+ct.error)+'장'],['kept','기존 유지 '+ct.kept+'장'],['skip','제외 '+ct.skip+'장']],t.filter,'연결 상태')}
    <label><input type="checkbox" data-rsp-opt="replace"${t.replace?' checked':''}> 기존 사진도 교체</label></div>
    <p class="small">연결 <b class="good">${ct.ok}장</b> · 기존 유지 ${ct.kept}장 · 직접 선택 ${ct.choose}장 · 대상 없음 ${ct.none}장 · 중복 ${ct.duplicate}장 · 오류 ${ct.error}장 · 제외 ${ct.skip}장</p>
    <div class="rsx-previews ui-scroll">${page.map(({it,status,target})=>{
      const choices=it.choices.map(k=>[k,t.plan.targets.get(k).label]);
      if(target&&!it.choices.includes(it.key))choices.unshift([it.key,target.label]);
      return `<div class="rsx-photo"><img src="${esc(rsePicUrl(t,it.index))}" alt="" loading="lazy">
        <div><b>${esc(it.path)}</b><span class="small ${status==='ok'?'good':['kept','skip'].includes(status)?'muted':'bad'}">${RS_PIC_LABEL[status]}${it.named?' · 사진 파일명':''}${it.error?' · '+esc(it.error):''}</span></div>
        <div class="rsx-target">${choices.length?rsxSelect('data-rsp-target="'+it.index+'"',[['','연결 안 함'],...choices],it.key,it.path+' 대상 선택'):'<span class="small muted">이름으로 찾아 주세요</span>'}
        <button class="btn small" data-a="rsePicFind" data-v="${it.index}">찾기</button>
        <button class="lnk small" data-a="rsePicSkip" data-v="${it.index}">${it.skip?'복원':'제외'}</button></div></div>`;
    }).join('')||'<p class="muted">이 조건의 사진이 없습니다.</p>'}</div>
    <div class="row rse-pg"><button class="btn small" data-a="rsePicPage" data-v="-1"${t.page?'':' disabled'}>이전</button>
      <span>${t.page+1} / ${Math.max(1,Math.ceil(filtered.length/RS_PIC_PAGE))}쪽</span><button class="btn small" data-a="rsePicPage" data-v="1"${(t.page+1)*RS_PIC_PAGE<filtered.length?'':' disabled'}>다음</button></div></div>
    <div class="rsx-foot">${rsxBack('다시 고르기')}<button class="btn primary" data-a="rsePicApply"${ct.ok&&!ct.duplicate?'':' disabled'}>연결된 ${ct.ok}장 적용</button></div>`;
}
function rseManualList(t){
  const q=exlNameKey(t.query);
  // A club search can also match a hundred players. Keep exact names and
  // abbreviations visible before cutting the preview to the first 70 results.
  const all=[];
  for(const x of t.plan.targets.values()){
    if((t.club&&x.club!==t.club)||(t.kind&&t.kind!==x.kind))continue;
    const name=exlNameKey(x.name), alias=exlNameKey(x.abbr);
    const rank=!q?0:name===q||alias===q?0:name.includes(q)||alias.includes(q)?1:exlNameKey(x.label).includes(q)?2:-1;
    if(rank>=0)all.push({x,rank});
  }
  all.sort((a,b)=>a.rank-b.rank);
  return `<p class="small muted">${all.length}명·곳 일치${all.length>70?' · 처음 70개만 표시':''}</p>${all.slice(0,70).map(({x})=>`<button class="btn" data-a="rsePicSet" data-v="${x.key}">${esc(x.label)}${x.has?' (기존 사진)':''}</button>`).join('')}`;
}
function rseManualPhoto(t,it){
  return `<div class="rsx-columns ui-scroll"><div class="card rsx-entry"><h3 class="sec">${esc(it.path)}</h3>
    <img class="rsx-large" alt="선택한 그림" src="${esc(rsePicUrl(t,it.index))}"></div>
    <div class="card rsx-entry"><h3 class="sec">연결 대상 찾기</h3>
    <input data-rsp-q aria-label="연결 대상 검색" placeholder="선수·스태프·구단명, 생년월일" autocomplete="off" value="${esc(t.query)}">
    <div class="rsx-results ui-scroll" data-rsp-results>${rseManualList(t)}</div></div></div>
    <div class="rsx-foot"><button class="btn" data-a="rsePicSet" data-v="">목록으로</button></div>`;
}
function rsePicMatch(s,t){
  t.page=0; t.error=''; t.step=1; t.filter='';
  t.plan=rsPicturePlan(s.sheets,t.files.map(f=>f.name),{club:t.club,kind:t.kind});
}
// Count encoded strings exactly as patchImageSet does. Repeated pictures share
// one slot. Protect existing uploads and club marks, then divide the remaining
// space among new portraits. Small pictures keep their original encoding.
async function rseFitPictures(s,t,valid,changes,current){
  const fixed=new Set(), groups=new Map();
  let reserve=0,blankPeople=0,blankMarks=0;
  for(const r of t.plan.targets.values()){
    const img=changes.get(r.key);
    if(!img&&r.has){
      const src=rseImg(s,r.file);
      if(src)fixed.add(src);
      if(r.kind==='c')reserve+=24000; // allowance for rebuilding a 64px thumbnail
    }else if(!img){
      if(['p','f'].includes(r.kind))blankPeople++;
      else blankMarks++;
    }else if(['m','c'].includes(r.kind)){
      fixed.add(img.large); if(img.small)fixed.add(img.small);
    }
  }
  for(const {it,target} of valid){
    const src=changes.get(it.key).large;
    if(fixed.has(src)||!['p','f'].includes(target.kind))continue;
    if(!groups.has(src))groups.set(src,[]);
    groups.get(src).push(it);
  }
  let space=PATCH_IMAGES_MAX-reserve-[...fixed].reduce((sum,x)=>sum+x.length,0);
  const all=[...groups].sort(([a],[b])=>a.length-b.length);
  // A full player batch commonly arrives before coaches and badges. Keep room
  // for those later imports, without forcing a tiny one-team batch to low quality.
  if(space>0&&all.length){
    const future=Math.min(Math.floor(space*.38),blankPeople*6000+blankMarks*56000);
    space-=future;
  }
  let reduced=0;
  for(const [i,[src,items]] of all.entries()){
    const budget=Math.floor(space/(all.length-i));
    if(src.length<=budget){ space-=src.length; continue; }
    if(budget<1200)throw Error('그림 합계가 8MB를 넘습니다. 기존 그림을 줄이거나 일부를 제외해 주세요.');
    const label=document.querySelector('[data-rsp-progress]');
    if(label)label.textContent='저장 한도에 맞추는 중 · '+(i+1)+' / '+all.length;
    const compact=await patchNormalizeImage(t.files[items[0].index].blob,false,false,false,budget);
    if(!current())return 0;
    for(const it of items)changes.get(it.key).large=compact;
    reduced+=items.length; space-=compact.length;
  }
  if(space<0)throw Error('그림 합계가 8MB를 넘습니다. 일부를 제외해 주세요.');
  return reduced;
}
async function rsePicConvert(s,t){
  const {counts,rows}=rsPictureStatus(t.plan,t.replace), valid=rows.filter(r=>r.status==='ok');
  if(!valid.length||counts.duplicate||t.busy)return;
  const current=()=>UI.title&&UI.sstep==='rsedit'&&UI.rse===s&&s.tool===t;
  t.busy=true; t.step=2; t.total=valid.length; t.error=''; render();
  const changes=new Map(), failures=[];
  try{
    for(const [n,{it,target}] of valid.entries()){
      try{
        const logo=['c','m'].includes(target.kind);
        // Re-encode external files to strip metadata. Preserve aspect ratio for marks.
        const result=await patchNormalizeImage(t.files[it.index].blob,logo,false,logo);
        changes.set(it.key,logo?result:{large:result});
      }catch(e){ it.error=e.message||'그림을 읽지 못했습니다.'; failures.push(it); }
      if(!current())return;
      const msg=document.querySelector('[data-rsp-progress]'),bar=document.querySelector('[data-rsp-bar]');
      if(msg)msg.textContent=(n+1)+' / '+valid.length;
      if(bar)bar.value=n+1;
    }
    if(failures.length)throw Error('읽을 수 없는 파일 '+failures.length+'개를 표시했습니다. 나머지 사진만 적용하려면 다시 적용을 누르세요.');
    const reduced=await rseFitPictures(s,t,valid,changes,current);
    if(!current())return;
    rseSnapMany(s,[...new Set(valid.map(r=>r.target.sheet))]);
    for(const {it,target} of valid){
      const img=changes.get(it.key), src=img.large;
      const file='roster-'+Date.now().toString(36)+'-'+(s.imgN=(s.imgN||0)+1)+(/^data:image\/png/.test(src)?'.png':'.webp');
      s.images[file]=src; s.sheets[target.sheet][target.i][rsPictureColumn(s.sheets,target)]=file;
    }
    rseTouched(s); s.missing=false; s.msg=valid.length+'장 적용 · '+(rows.length-valid.length)+'장 건너뜀. '+(reduced?reduced+'장은 8MB 한도에 맞춰 줄였습니다. ':'')+'되돌리기로 한 번에 뺄 수 있습니다.'; s.bad=false;
    rseToolClose(s); render();
  }catch(e){
    if(!current())return;
    t.error=e.message||'사진을 적용하지 못했습니다.'; t.busy=false; t.step=1;
    if(failures.length){ t.filter='issue'; t.page=0; } render();
  }
}
Object.assign(A,{
  rsePictures(){ rseNewTool('pictures'); },
  rsePicPage(v){ const t=UI.rse.tool; t.page+=+v; render(); window.scrollTo(0,0); },
  rsePicFind(v){ const t=UI.rse.tool; t.manual=+v; t.query=''; render(); document.querySelector('[data-rsp-q]')?.focus(); },
  rsePicSet(v){
    const t=UI.rse.tool, it=t.plan.items[t.manual];
    if(v&&t.plan.targets.has(v)){ it.key=v; it.skip=false; it.error=''; t.changed=true; }
    t.manual=null; render();
  },
  rsePicSkip(v){ const t=UI.rse.tool, it=t.plan.items[+v]; it.skip=!it.skip; t.changed=true; render(); },
  rsePicApply(){ return rsePicConvert(UI.rse,UI.rse.tool); }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{
    const t=UI.rse?.tool;
    if(UI.title&&UI.sstep==='rsedit'&&t?.type==='pictures'&&e.target.matches?.('[data-rsp-q]')){
      t.query=e.target.value; document.querySelector('[data-rsp-results]').innerHTML=rseManualList(t);
    }
  });
  document.addEventListener('change',async e=>{
    const el=e.target,s=UI.rse,t=s?.tool;
    if(!UI.title||UI.sstep!=='rsedit'||t?.type!=='pictures'||!el.matches||t.busy)return;
    if(el.matches('[data-rsp-file]')){
      const files=[...el.files]; el.value=''; if(!files.length||t.waiting)return;
      t.waiting=true; t.error=''; render();
      try{
        let pics=[];
        if(el.dataset.rspFile==='zip'){
          if(files[0].size>EXL_ZIP_MAX)throw Error('사진 ZIP은 200MB까지 열 수 있습니다.');
          const items=await exlUnzip(new Uint8Array(await files[0].arrayBuffer()),exlPicFile);
          pics=Object.entries(items).map(([name,b])=>{
            const type=/\.svg$/i.test(name)?'image/svg+xml':/\.jpe?g$/i.test(name)?'image/jpeg':'image/'+name.split('.').pop().toLowerCase();
            return {name,blob:new Blob([b],{type})};
          });
        }else pics=files.map(blob=>({name:blob.webkitRelativePath||blob.name,blob})).filter(f=>exlPicFile(f.name));
        if(!pics.length)throw Error('읽을 수 있는 그림 파일이 없습니다.');
        if(pics.length>PB_MAX)throw Error('한 번에 '+PB_MAX+'장까지 선택할 수 있습니다. 구단별로 나눠 주세요.');
        if(UI.rse!==s||s.tool!==t)return;
        t.files=pics; rsePicMatch(s,t);
      }catch(err){ t.error=err.message||'사진을 읽지 못했습니다.'; }
      t.waiting=false;
      if(UI.rse===s&&s.tool===t){ render(); window.scrollTo(0,0); }
      return;
    }
    if(el.matches('[data-rsp-target]')){
      const it=t.plan.items[+el.dataset.rspTarget]; it.key=el.value; it.skip=!it.key; it.error=''; t.changed=true; render(); return;
    }
    if(el.matches('[data-rsp-opt]')){
      const k=el.dataset.rspOpt;
      if(['kind','club'].includes(k)&&t.changed){
        if(!confirm('사진 종류나 구단을 바꾸면 직접 고른 연결과 제외 항목을 초기화합니다. 다시 찾을까요?')){ el.value=t[k]||''; return; }
        t.changed=false;
      }
      t[k]=el.type==='checkbox'?el.checked:el.value;
      t.page=0;
      if(['kind','club'].includes(k))rsePicMatch(s,t);
      render();
    }
  });
}
