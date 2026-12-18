/* Roster mode start screen (owner 12-09): choose a roster file -> preview -> pick a club (the 단장 취임 pick screen) -> start.
   The world for the file's season is built once per season in a Worker and kept for this page (RS_WORLDS). The normal
   new-game world (UI.world) is set aside while the roster world is in use and restored on the way back (rsRestore). */
const RS_WORLDS={};
function rsSt(){ return UI.rs??={}; }
// A selected file owns its season. The creation picker affects only new drafts and templates.
const rsCreateYear=()=>UI.rs?.newYear||RS_Y0;
const rsYearPicker=(attr,y,label)=>rsxSelect(attr,Array.from({length:RS_YMAX-RS_YMIN+1},(_,i)=>[String(i+RS_YMIN),(i+RS_YMIN)+'시즌']),String(y),label);
function rsClear(){ if(UI.rs?.hubUse)hubCancelUse(UI.rs); if(UI.rs?.localRequest)rsCancelLocal(UI.rs); UI.rs=null; }
function rsRestore(){ const s=UI.rsStart; if(!s)return; UI.world=s.original; UI.worldJ=s.originalJ; UI.rsStart=null; }
/* names used while building the roster world (genName avoids repeats), as the normal world does at its start */
function rsNameSet(){ const s=UI.rsStart; if(!s)return; worldReset(); _nmSet=s.nm?new Set(s.nm):null; _nmDay=s.nd??null; }
function rsPctShow(f){ const s=rsSt(); s.pct=f; if(typeof document==='undefined')return; const pc=Math.max(1,Math.min(99,Math.round(f*100)));
  document.querySelectorAll('[data-rspct]').forEach(el=>{ if(el.dataset.rspct==='bar')el.style.width=pc+'%'; else el.textContent=pc+'%'; }); }
function rsWorldDone(y,w){ RS_WORLDS[y]=w; const s=UI.rs; if(UI.title&&UI.sstep==='rsedit'&&typeof rseWorldReady==='function')rseWorldReady(y); if(!s||s.y!==y){ if(UI.title&&UI.sstep==='roster')render(); return; } if(w.err){ s.msg='리그를 만들지 못했습니다. 파일을 다시 골라 주세요.'; s.bad=true; } else rsCompute(); if(s.hubUse&&s.data)rsFinishHub(s); else rsFinishLocal(s); if(UI.title&&UI.sstep==='roster')render(); }
/* the roster world is built with a fixed seed per season (worker or not, same world): the default player list's ids stay valid */
const rsSeed=y=>rngHash('rosterWorld',y);
function rsWorldSync(y){ RS_WORLDS[y]={busy:true}; setTimeout(()=>{ let w; try{ _nmSet=null; _nmDay=null; worldReset(); const W=withRng(rsSeed(y),()=>worldForPick(null,y)); w={j:JSON.stringify(W),nm:_nmSet?[..._nmSet]:null,nd:_nmDay}; }catch(e){ console.error(e); w={err:true}; } rsWorldDone(y,w); },60); }
function rsWorld(y,early=null){
  const have=RS_WORLDS[y];
  if(have&&(have.j||have.busy)){
    // A real selection takes ownership of the worker started while reading.
    if(!early&&have.early){ delete have.early.abortWarm; delete have.early; }
    return have;
  }
  const job=RS_WORLDS[y]={busy:true}, urls=[];
  let w;
  const finish=result=>{
    if(RS_WORLDS[y]!==job)return;
    if(w){ w.onmessage=w.onerror=null; try{ w.terminate(); }catch(e){} }
    urls.forEach(x=>{ try{ URL.revokeObjectURL(x); }catch(e){} });
    if(job.early){
      // A speculative read must never apply data, advance the UI or start a
      // synchronous build. The file may have failed or been cancelled.
      delete job.early.abortWarm;
      if(result)RS_WORLDS[y]=result;
      else delete RS_WORLDS[y];
    }else if(result)rsWorldDone(y,result);
    else rsWorldSync(y);
  };
  if(early){ job.early=early; early.abortWarm=()=>finish(null); }
  try{
    if(typeof Worker==='undefined'||typeof URL==='undefined'||!URL.createObjectURL||typeof Blob==='undefined')throw 0;
    const el=document.getElementById('engine'); if(!el)throw 0;
    const eng=el.src?new URL(el.src,location.href).href:(()=>{ const u=URL.createObjectURL(new Blob([el.textContent],{type:'text/javascript'})); urls.push(u); return u; })();
    let tn=null; try{ tn=teamNamesPreset(); }catch(e){}
    const src='var __TN=null;function teamNamesPreset(){return __TN;}\nimportScripts('+JSON.stringify(eng)+');\n'
      +'onmessage=function(e){ __TN=e.data&&e.data.tn||null; var last=0; try{ var W=withRng(e.data.seed,function(){ return worldForPick(function(f){ var n=Date.now(); if(n-last>120){ last=n; postMessage({p:f}); } },e.data.y); }); postMessage({j:JSON.stringify(W),nm:_nmSet?Array.from(_nmSet):null,nd:_nmDay}); }catch(err){ postMessage({err:String(err&&err.stack||err)}); } };';
    const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'})); urls.push(u); w=new Worker(u);
    w.onmessage=e=>{
      const d=e.data||{};
      if(d.p!=null){
        if(!job.early&&(UI.sstep==='rsedit'?UI.rse?.y:UI.rs?.data&&!UI.rs?.preview?UI.rs.y:rsCreateYear())===y)rsPctShow(d.p);
        return;
      }
      if(d.err!=null||typeof d.j!=='string'){ console.error(d.err); finish(null); }
      else finish({j:d.j,nm:d.nm,nd:d.nd});
    };
    w.onerror=ev=>{ ev?.preventDefault?.(); finish(null); };
    w.postMessage({tn,y,seed:rsSeed(y)});
  }catch(e){ finish(null); }
  return RS_WORLDS[y];
}
/* Apply a roster file to a fresh copy of the season's world (sandbox: G is restored afterwards, nothing is saved). */
function rsApplyData(data,w){
  return withRng(rngHash('roster-file',data.sheets?rsSettings(data.sheets).y:RS_Y0),()=>rsApplyCopy(data,w));
}
function rsApplyCopy(data,w){
  const base=G, ns=_nmSet, nd=_nmDay;
  try{
    G=JSON.parse(w.j); worldReset(); _nmSet=ns; _nmDay=nd;
    delete G.realSw; delete G.previewTake; delete G.win;
    const {sheets,patch}=data, errors=[], notes=[];
    patchStartingStaff();
    G.rosterSet={y:G.year,title:'',author:'',clubs:[]};
    const bal0=typeof rosterBal==='function'?rosterBal(G):null;
    if(patch){
      const sameVersion=String(patch.manifest.gameVersion)===String(GAME_VER);
      const p=patchPreview({...patch,players:sheets?[]:patch.players,staff:sheets?.['스태프']?.[0]?.includes(RS_SLOT)?[]:patch.staff},COSM_F,{starting:true,sameVersion});
      const r=patchApply(p);
      if(r.err)errors.push(r.err);
      errors.push(...p.errors.filter(e=>!e.includes('일치하는 선수가 없습니다')));
      if(patch.imageErrors)errors.push(...patch.imageErrors);
    }
    const r=sheets?rosterSetApply(sheets,data.images||null):{clubs:[],players:0,removed:0,stats:0,errors:[],notes:[],set:{}};
    try{ rsFaLockMark(); G.rsFaLk=1; }catch(e){ console.error(e); } /* 12-17: this winter's FA moves in the file get the in-game FA trade lock (22i), sheets and .fopatch alike */
    const photo=data.photos?rsPhotosOnly(data.photos):data.photoReport?{...data.photoReport,ambiguous:[...data.photoReport.ambiguous],unknown:[...data.photoReport.unknown],dupes:[...data.photoReport.dupes]}:null;
    if(photo&&data.staffPhotos&&data.staffPhotos.length)rsStaffPhotos(data.staffPhotos,photo);
    if(photo&&photo.errors)errors.push(...photo.errors);
    if(data.imageErrors&&data.imageErrors.length)errors.push(...data.imageErrors);
    if(patch){
      if(!rsWasPatch(G))markEdited('patch',G);
      G.rosterSet.origin=true;
      G.rosterSet.title||=String(patch.manifest.title||''); G.rosterSet.author||=String(patch.manifest.author||'');
    } /* owner 12-13: .fopatch start is not ladder/cup eligible */
    rsBindStaff();
    terrHomeSet(G); /* 12-17: club home city from the file (키움 -> 서울), before the user picks a club */
    G.previewTake=rosterSetPreview(G);
    edSealSet(G); /* owner 12-16: edits the file applied end here; later editor use still blocks the ladder (22d_edited) */
    return {...r,errors:[...errors,...r.errors],notes:[...notes,...r.notes],title:G.rosterSet.title,author:G.rosterSet.author,y:G.year,
      photo,summary:rsClubSummary(),ver:G.rosterSet.ver||'',desc:G.rosterSet.desc||'',edited:!!G.edited,champ:G.rosterSet.champ!=null?tfull(G.rosterSet.champ):'',runner:G.rosterSet.runner!=null?tfull(G.rosterSet.runner):'',order:G.rosterSet.order||null,titleN:Object.values((r.set&&r.set.season&&r.set.season.titles)||{}).flat().length,bal:typeof rosterBal==='function'?rosterBal(G):null,bal0,patch:!!patch,j:JSON.stringify(G),nm:w.nm,nd:w.nd};
  }
  finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
}
function rsAutoSummary(p){
  const parts=[];
  if(p.auto)parts.push('능력치 자동 설정 '+p.auto+'명','기록 참고 '+p.autoEst+'명');
  if(p.autoMatch)parts.push('좌우 성적 반영 '+p.autoMatch+'명');
  if(p.autoMix)parts.push('시즌 구종 반영 '+p.autoMix+'명');
  return parts.length?`<p class="small">${parts.join(' · ')} ${hiI('빈 능력치만 계산합니다. 시작 직전 3년을 최신순 50%·30%·20%로 두고 출전량에 따라 조정합니다. 2군 기록은 같은 해 1군의 42%로 봅니다. 타자는 경기와 타석, 선발은 선발 등판과 이닝, 불펜은 등판과 상대 타자 수도 봅니다. 같은 시즌에 좌우를 모두 상대한 기록이 적으면 차이를 줄입니다.')}</p>`:'';
}
// Keep at most one byte snapshot per live selection. A title, id and
// timestamp alone do not detect a replaced file in a second tab.
const RS_FILE_SOURCE=new WeakMap();
function rsRememberFile(data,rec){
  if(!(data.sheets?.선수?.length>1)||RS_FILE_SOURCE.has(data))return;
  const bytes=rec.bytes instanceof Uint8Array&&rec.bytes.length<=PATCH_FILE_MAX?rec.bytes.slice():null;
  RS_FILE_SOURCE.set(data,{id:rec.id,name:rec.name,added:rec.added,bytes});
}
function rsSameFile(data,rec){
  const f=RS_FILE_SOURCE.get(data), a=f?.bytes, b=rec?.bytes;
  if(!f?.preview||!a||!(b instanceof Uint8Array)||a.length!==b.length||
    rec.id!==f.id||rec.name!==f.name||rec.added!==f.added)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function rsReadyFile(data,w){
  const f=RS_FILE_SOURCE.get(data);
  return w?.j&&f?.world===w?f.preview:null;
}
function rsCompute(){
  const s=UI.rs, w=s&&RS_WORLDS[s.y];
  if(!s||!s.data||!w||!w.j)return;
  try{
    s.preview=rsReadyFile(s.data,w)||rsApplyData(s.data,w);
    const file=RS_FILE_SOURCE.get(s.data);
    if(file&&s.preview.j&&!s.preview.errors.length){ file.world=w; file.preview=s.preview; }
    s.msg=''; s.bad=false;
  }
  catch(e){ console.error(e); s.msg='로스터를 적용하지 못했습니다. '+(e.message||''); s.bad=true; s.preview=null; }
}
function rsImageProgress(s,use){
  return (i,n,sheet)=>{
    if(UI.rs!==s||!UI.title||UI.sstep!=='roster'||(s.req!==use&&s.hubUse!==use))return false;
    // Use the actual workbook season, never a filename or a board label.
    if(sheet?.name===RS_SHEET&&sheet.rows&&s.req===use&&!use.editId&&!use.fileOnly&&!use.warmed){
      const set=rsSettings({[RS_SHEET]:sheet.rows});
      if(!set.errors.length&&set.kv?.get(RS_KEYS.y)&&!RS_WORLDS[set.y]&&!Object.values(RS_WORLDS).some(w=>w?.busy)){
        use.warmed=true;
        rsWorld(set.y,use);
      }
    }
    if(n<25)return;
    const el=document.querySelector('[data-rs-progress]');
    if(!el)return;
    if(sheet)el.textContent=i<n?sheet.name+' 시트 읽는 중 '+(i+1)+' / '+n+'행':'명단 확인 중';
    else el.textContent=i<n?'사진·로고 확인 중 '+(i+1)+' / '+n:use.fileOnly?'파일 준비 중':'명단 확인 중';
  };
}
async function rsReadFile(file,parsed=null,onRead=null){
  if(file.size>(/\.zip$/i.test(file.name)?EXL_ZIP_MAX:24*1024*1024))throw Error('파일은 '+(/\.zip$/i.test(file.name)?'200':'24')+'MB까지 불러올 수 있습니다.');
  const codec=await exlLoad();
  if(/\.xlsx$/i.test(file.name)){
    if(!codec)throw Error('엑셀 도구를 불러오지 못했습니다. 잠시 뒤 다시 골라 주세요.');
    return {sheets:await exlReadWorkbook(codec,new Uint8Array(await file.arrayBuffer()),onRead)};
  }
  if(/\.zip$/i.test(file.name))return exlReadBundle(file,{photosOnly:true,onRead});
  if(/\.fopatch$/i.test(file.name)){
    let patch;
    try{ patch=parsed||await patchReadFile(file,onRead); }catch(e){ throw Error(String(e.message||'').replace(/패치/g,'로스터')); }
    let sheets=null, img=null;
    const zip=await exlUnzip(new Uint8Array(await file.arrayBuffer()),n=>n==='data.xlsx'||EXL_IMG_RE.test(n)||/^(players|identity|staff)\.json$/.test(n));
    if(patch.manifest.roster===true&&!zip?.['data.xlsx'])throw Error('공유 파일 안에 선수단 명단이 없습니다. 원본을 다시 받아 주세요.');
    if(zip?.['data.xlsx']&&!codec)throw Error('선수단을 읽을 엑셀 도구를 불러오지 못했습니다. 다시 시도해 주세요.');
    if(zip&&zip['data.xlsx']&&codec){
      sheets=await exlReadWorkbook(codec,zip['data.xlsx'],onRead);
      img=await exlBundleImages(sheets,zip,exlPatchAlias(zip),parsed?null:patch.images,onRead);
    }
    return {patch,sheets,images:img?img.map:null,imageErrors:img?img.errors:[]};
  }
  throw Error('.xlsx, .zip 또는 .fopatch 로스터 파일을 골라 주세요.');
}
/* 로스터 만드는 법 · 등록하는 법 (owner 12-11): the same steps as docs/claude/roster-guide-1211.md and 사용법.txt in the 양식 zip */
const RS_GUIDE_STEPS=[
  ['두 가지 만드는 방식','새 로스터는 두 길 중 하나로 만듭니다. ‘능력치로 만들기’는 모든 구단·선수가 채워진 기본 리그에서 시작해 이름과 능력치를 직접 고칩니다. 적은 능력치가 그대로 들어가고 기록으로 다시 계산하지 않습니다. ‘성적으로 만들기’는 선수 표와 시즌 기록을 채우면 최근 3시즌 기록으로 능력치를 계산합니다(가까운 해부터 50·30·20%). 숫자를 적은 칸은 계산값 대신 그 값을 씁니다. 에디터 위쪽 ‘만드는 방식’에서 언제든 바꿀 수 있고 고친 내용은 남습니다.'],
  ['바로 시작하기','공유소에서는 원하는 글의 ‘받고 시작’을 누르세요. 이미 받은 파일은 ‘파일로 시작’에서 고릅니다. 완성한 로스터는 엑셀, ZIP, .fopatch 중 한 개만 열면 됩니다. 사진은 ZIP이나 .fopatch에 담아 주세요.'],
  ['원본을 두고 수정하기','공유소의 ‘사본 수정’이나 ‘파일 수정’으로 간편 수정을 엽니다. 구단과 선수를 찾아 고친 뒤 ‘저장하고 시작’을 누르세요. 여러 줄을 고치거나 자료를 합칠 때는 ‘표 편집·도구’를 엽니다.'],
  ['양식 받기','새 게임 → 로스터 모드에서 기준 시즌을 고르세요. ‘새 로스터 만들기’에서 두 방식 중 하나로 시작하거나 ‘양식 받기’에서 가상 예시 엑셀, 연습용 CSV, AI 요청문, 사진 폴더와 사용법을 받으세요. 받은 로스터에는 파일의 시즌을 사용합니다.'],
  ['AI로 만들기','새 명단은 ‘로스터 만들기 → AI로 만들기’, 기존 로스터는 미리보기에서 ‘AI로 사본 보충’을 누릅니다. 할 일과 찾을 자료를 정하고 ‘AI 요청문 복사’를 눌러 외부 AI에 붙여넣으세요. 답변이 길면 ‘명단만 먼저 받기’를 켜세요. 검색이 안 되면 이용이 허용된 원본을 첨부하세요. 게임은 AI에 자료를 전송하지 않습니다.'],
  ['대상 선수만 엑셀로 받기','‘시즌·통산 기록만 채우기’, ‘현 구단 1군 시즌만 채우기’, ‘등록·병역만 채우기’ 중 하나를 고르고 구단을 정하세요. ‘시즌 기록은 있고 통산만 빈 선수’처럼 범위를 좁힐 수 있습니다. 이름·구단·생년월일을 포함한 뒤 ‘작업 엑셀 받기’를 누르세요. 직접 쓰거나 AI에 첨부한 뒤 이 화면에서 다시 여세요.'],
  ['AI 답변 확인','AI 결과 파일 열기에서 CSV·엑셀을 고르거나 표를 붙여넣으세요. 열과 구단을 맞추고 출처·인원·날짜를 확인합니다. 오류가 나면 ‘수정 요청 복사’로 다시 요청하세요. 이미 만든 명단은 ‘시즌·통산 기록만 채우기’에서 ‘통산 미입력 선수만’을 골라 20명씩 보충할 수 있습니다.'],
  ['명단과 기록 채우기','기본 명단을 고치거나 ‘표 가져오기’로 연습용-선수표.csv 또는 내 표를 여세요. 이름·생년월일·포지션을 연결하고 구단을 고릅니다. 같은 구단·이름·생년월일은 갱신됩니다. 시즌 기록은 연도와 경기 수, 타자는 타석, 투수는 이닝을 포함하세요. 능력치를 비우면 시작 연도 직전 3시즌의 성적으로 추정합니다. 선수 상세의 ‘최근 3년 성적으로 계산’에서 직접 입력한 값과 비교하고 바꿀 항목을 고를 수 있습니다.'],
  ['선수 특성 추천','선수 탭에서 구단을 고르거나 선수를 체크하고 ‘특성 추천’을 누르세요. 최근 3시즌의 1군 또는 2군 성적과 플레이 메모를 바탕으로 추천합니다. 기존 특성을 바꾸려면 해당 선수를 체크하세요. 플레이 메모와 출처는 공유 파일에 남지 않습니다.'],
  ['특성을 엑셀로 정하기','선수 시트의 ‘특성 적용’을 직접으로 정하면 특성1~4에 적은 특성만 반영합니다. 추천으로 두면 빈칸을 기록으로 채웁니다. 근거가 부족하면 특성이 붙지 않습니다. 특성 적용을 비우면 예전 방식으로 정합니다.'],
  ['기존 선수에 더하기','표 가져오기 → 작업용 엑셀 받기에는 이름·구단·생년월일이 미리 들어갑니다. 고칠 칸만 입력하고 표 파일 열기 → 작업한 시트 모두 → 변경 확인을 선택하세요. 통산만 넣을 때는 이름·경기와 타석 또는 이닝을 붙여넣어도 됩니다. 동명이인은 구단이나 생년월일로 구분하세요.'],
  ['한 선수의 통산·시즌 기록','선수 옆 열기 → 기록 붙여넣기에서 첫 줄에 열 이름을 포함한 한 선수의 표를 넣으세요. 이름·생년월일은 반복해서 적지 않아도 됩니다. 구단은 그해 구단으로 연결됩니다.'],
  ['구단 호감','로스터의 연도별 1군 출전과 함께한 우승도 선수의 구단 호감에 반영됩니다. 통산 한 줄이나 현 구단 1군 시즌만 적으면 어느 해에 뛰었는지 알 수 없어 이 계산에는 쓰지 않습니다. 충성심은 선수 → 성격에서 별도로 고칩니다.'],
  ['프랜차이즈 예외','기록 탭의 연도별 1군 경기를 그해 구단별로 셉니다. 그해 구단이 비면 현재 소속으로 봅니다. 통산이나 최근 3년 기록만 있다면 선수 → 계약·병역 → 현 구단 1군 시즌에 지난 시즌까지의 합계를 적으세요. 미리보기의 프랜차이즈 후보에서 확인하고 개막 전 재정 → 한도·캡 → 프랜차이즈 지정에서 고르세요.'],
  ['시즌 기록과 병역','작업용 엑셀의 기록 시트에서 구분이 빈칸이면 1군 통산입니다. 연도별로 입력할 때는 구분에 시즌 연도를 쓰세요. 통산에는 이미 적은 1군 시즌도 포함됩니다. 등록은 정식·육성 중 고릅니다. 복무 중이면 상무·현역·사회복무 중 해당 항목을 고르고 전역 연도와 월을 적으세요. 월을 비우면 6월로 봅니다.'],
  ['게임 안에서 보완하기','선수 탭의 구종·성격·세부에서 구속, 변화구와 비율, 프로의식 등을 고치세요. 로스터로 시작한 게임에서는 PC의 Shift+F2 또는 휴대폰 홈의 에디터 연필로 ‘편집 대상 찾기’를 여세요. 도구 → 새 게임용 로스터 저장 → 내 로스터에 사본 저장을 누릅니다. 다른 기기에서 쓰려면 ‘로스터 파일 저장’으로 받으세요.'],
  ['따로 작업한 파일 합치기','기준이 될 명단을 편집하면서 표 가져오기 → 내 로스터에서 게임 저장으로 만든 사본을 고르세요. 선수 시트에서 구종·성격·세부만 가져오면 연봉·기록·사진은 그대로입니다. 사기도 옮기려면 ‘선수 사기도 가져오기’를 선택하세요. 일부만 옮기려면 변경 확인에서 이름을 검색하고 ‘검색 결과만 선택’을 누르세요. 다른 기기의 로스터 ZIP도 표 파일 열기로 읽을 수 있습니다.'],
  ['지난 우승팀 정하기','2027시즌을 시작할 때 2026년 우승팀은 정보 → 지난 시즌 우승에 넣습니다. 엑셀은 로스터 시트의 지난 시즌 우승·준우승을 쓰세요. 구단 시트의 지난 시즌 순위는 정규시즌 순위입니다.'],
  ['선수 이력과 성격','선수의 지명 연도·구단·순번은 FA 연수에 더해지지 않습니다. 메이저 선호도는 0~100입니다. 새 선수의 프로의식·야망·충성심·다혈질을 비우면 보통으로 시작합니다.'],
  ['지난 수상 기록','수상 탭에 시작 시즌 이전 MVP와 골든글러브를 적으세요. 선수에게도 표시하려면 생년월일을 넣으세요. 동명이인이 있으면 이름과 생일을 함께 확인하세요.'],
  ['리그 꾸미기','정보 탭에서 리그 이름·로고와 지명 순서를 정하세요. 구단 탭에서 구장·유니폼 색·지난 성적, 스태프 탭에서 이름·사진과 보직별 능력치를 바꿀 수 있습니다.'],
  ['홈구장 사진과 구단 역사','구단 탭에서 구장 전경에 가로 사진을 한 장 넣으세요. 엑셀에서는 구단 시트의 구장 전경에 파일명을 적고 photos 폴더와 함께 ZIP으로 묶습니다. 구단명과 이 구단 선택을 차례로 누르면 두 화면에서 사진을 볼 수 있습니다. 구단 연혁에 역대 우승을, 레전드·영구결번에 인물과 번호를 적으세요.'],
  ['구단별로 합치기','같은 시즌의 기본 명단에서 각자 담당 구단을 편집하세요. ‘구단 주고받기 → 담당 구단 파일 받기’로 담당한 구단만 전달할 수 있습니다. 받는 분은 ‘파일에서 열기’에서 여러 파일을 고르고 구단별로 확인하세요. 사진·스태프·구단 정보도 선택할 수 있습니다. 순위와 지명 순서는 작업 중인 로스터에 맞춥니다.'],
  ['사진 넣기','‘사진 한꺼번에’에서 사진 여러 장이나 폴더, ZIP을 여세요. 이름.jpg 또는 선수 시트 번호(12.jpg)로 연결됩니다. 사진 파일명이 다르면 작업용 엑셀의 사진 연결 시트에 그 파일명을 적고 먼저 반영하세요. 동명이인은 예시준_20010406.jpg처럼 생년월일을 붙이거나 사진/구단명/이름.jpg로 구분하세요. 스태프는 스태프사진/구단명/이름.jpg, 로고는 로고/구단명.png로 구분합니다. 워드마크(유니폼 가슴)와 심볼(모자)은 선택이며 로고/구단명_워드마크.png, 로고/구단명_심볼.png로 넣습니다.'],
  ['검사하고 시작하기','저장 후 미리보기에서 인원과 사진을 확인하고 ‘이 로스터로 구단 고르기’를 누르세요. 받은 로스터는 ‘내 로스터’에서 다음 새 게임에도 쓸 수 있습니다.'],
  ['수정본 올리기','공유소에서 글 제목을 누르면 소개와 댓글을 봅니다. ‘사본 수정’으로 고친 뒤 ‘수정본 올리기’에서 달라진 점을 적으세요. 새 글에 원본이 연결됩니다. 수정과 재배포가 허용된 자료만 사용하세요.'],
  ['공유하기','미리보기에서 ‘공유 파일 받기’로 .fopatch를 만들거나 로스터 공유소에 직접 올리세요. ‘적용 안내 복사’로 파일 사용법을 함께 전하세요. 공유소의 ‘링크 복사’로 전달하면 시작 화면 → 공유 로스터 보기 → 받기로 열립니다. 공유 코드로도 찾을 수 있습니다. 사진과 로고를 뺄 수 있습니다. 직접 만들었거나 공유할 권리가 있는 자료만 사용하세요.']];
function rsGuideView(){
  if(!UI.rsGuide)return '';
  return `<div class="rs-guide-ov" role="dialog" aria-modal="true" aria-label="로스터 만드는 법 · 등록하는 법"><div class="rs-guide card"><div class="row between"><h3 class="sec">로스터 만드는 법 · 등록하는 법</h3><button class="btn small" data-a="rsGuide">닫기</button></div>
    <div class="ui-scroll" tabindex="0" aria-label="로스터 안내 단계"><ol>${RS_GUIDE_STEPS.map(([h,t])=>`<li><b>${esc(h)}</b><p class="small">${esc(t)}</p></li>`).join('')}</ol>
    <p class="small">내 로스터에서 기기 파일로 새 게임을 시작하거나 파일을 가져올 수 있습니다. 사본 편집은 로스터 제작에서 시작하세요.</p>
    ${UI.sstep==='roster'&&UI.rs?.tab==='hub'?hubViewSwitch():''}
    <p class="small muted">게임은 가상 예시만 제공합니다. 파일을 열거나 저장하는 작업은 이 브라우저에서 처리하며, 공유소의 올리기를 눌러야 공개됩니다.</p></div></div></div>`;
}
const RS_HOWTO_TXT=()=>['프런트야구 로스터 만드는 법','',...RS_GUIDE_STEPS.map(([h,t],i)=>(i+1)+'. '+h+' - '+t),''].join('\r\n');
/* bulk photo result (owner 12-11): what attached, what could not and how to fix it. Never silent. */
function rsPhotoView(r){
  if(!r)return '';
  const bad=r.ambiguous.length+r.unknown.length+r.dupes.length+r.kept.length+r.staff.length;
  if(!r.linked&&!r.logos&&!r.parts&&!r.staffLinked&&!bad)return '';
  const li=items=>`<ul>${items.slice(0,100).map(t=>`<li>${esc(t)}</li>`).join('')}${items.length>100?`<li>… 외 ${items.length-100}개</li>`:''}</ul>`;
  return `<div class="rs-photo" data-rs-photo><p class="small"><b>사진 ${r.linked}장 연결</b>${r.logos?` · 로고 ${r.logos}개`:''}${r.parts?` · 워드마크·심볼 ${r.parts}개`:''}${r.staffLinked?` · 스태프 사진 ${r.staffLinked}장`:''}${r.rows?` · 사진 없는 선수 ${r.noPhoto}명`:''}</p>
    ${r.ambiguous.length?`<details class="bad" open><summary>이름이 겹쳐 못 붙인 사진 ${r.ambiguous.length}장</summary><p class="small muted">같은 이름 선수가 여럿입니다. 생년월일(예시준_20010406.jpg), 구단 폴더(사진/구단명/이름.jpg) 또는 선수 시트 번호(12.jpg)로 구분해 주세요.</p>${li(r.ambiguous.map(a=>a.f+' → '+a.names.join(', ')))}</details>`:''}
    ${r.unknown.length?`<details class="bad"><summary>맞는 선수·구단이 없는 사진 ${r.unknown.length}장</summary><p class="small muted">파일 이름이 선수 이름(또는 번호), 로고는 구단명과 같아야 합니다.</p>${li(r.unknown)}</details>`:''}
    ${r.dupes.length?`<details><summary>같은 선수에 사진이 여러 장 ${r.dupes.length}장</summary><p class="small muted">번호 → 구단 폴더 → 이름 순으로 먼저 맞는 사진 하나만 씁니다.</p>${li(r.dupes.map(d=>d.f+' → '+d.name))}</details>`:''}
    ${r.kept.length?`<details><summary>사진 칸에 이미 다른 사진이 적혀 쓰지 않은 사진 ${r.kept.length}장</summary>${li(r.kept)}</details>`:''}
    ${r.staff.length?`<details><summary>스태프 사진 ${r.staff.length}장(아직 쓰지 않음)</summary>${li(r.staff)}</details>`:''}</div>`;
}
function rsSteps(cur){ return `<ol class="fdsteps">${['로스터 파일','확인','구단 선택'].map((l,i)=>`<li class="${i+1<cur?'done':i+1===cur?'on':''}"><b>${i+1}</b><span>${l}</span></li>`).join('')}</ol>`; }
function rsCanStart(p){ return !!(p.aliasN||p.ovLogoN||p.schoolN||p.abroadN||p.abroadStats||p.twoWay||p.players||p.clubs.length||p.title||p.ids||(p.photo&&(p.photo.linked||p.photo.logos||p.photo.parts||p.photo.staffLinked))); }
function rsLaunch(p){
  if(UI.rs?.localRequest)rsCancelLocal(UI.rs);
  if(!UI.rsStart)UI.rsStart={original:UI.world,originalJ:UI.worldJ};
  UI.rsStart.nm=p.nm; UI.rsStart.nd=p.nd; UI.rsStart.fileRanks=!!p.set?.season?.rank;
  UI.world=JSON.parse(p.j); UI.worldJ=true;
  UI.smode='take'; UI.weakS=false; UI.shuffleS=false; UI.shufflePreview=null; UI.fdTid=null; UI.sstep='team';
  render(); window.scrollTo(0,0);
}
function rsFinishHub(s){
  const use=s.hubUse, p=s.preview;
  if(!use?.loaded||s!==UI.rs||s.tab!=='hub'||!UI.title||UI.sstep!=='roster')return;
  if(!p&&!s.bad)return; // waiting for the season worker
  s.hubUse=null;
  if(!p){ hubSay(s.msg||'파일을 다시 확인해 주세요.',true); return; }
  if(s.sel!==(use.key||'hub-'+use.id))return;
  if(use.edit){
    if(p.errors?.length){ s.tab='lib'; s.bad=true; s.msg='일부 항목을 읽지 못했습니다. 사본을 만들기 전에 확인해 주세요.'; render(); rsShowSelected(); return; }
    rseOpen({back:'roster',data:s.data,parent:s.hubParent,simple:use.edit==='quick'}); return;
  }
  if(use.quick&&rsCleanStart(s,p)){
    rsLaunch(p); return;
  }
  s.tab='lib'; if(use.quick)s.msg='시작 전에 아래 내용을 확인해 주세요.';
  if(hubClassic)rsWorld(rsCreateYear()); render(); rsShowSelected();
}
function rsPreviewView(p,file){
  const s=rsSt(), a=p.summary;
  if(s.inspect)return rsInspectView(s,p);
  const start=rsCanStart(p);
  const local=s.lib?.find(r=>r.id===s.sel);
  const edit=s.sel?`<button class="btn" data-a="rseLib" data-v="${esc(s.sel)}" data-rse-easy="1">${local?.editor?'수정':'사본 수정'}</button>`:'';
  const launch=`<div class="rs-launch"><button class="btn primary" data-a="rsGo"${start?'':' disabled'}>${hubClassic?'이 로스터로 구단 고르기':'이 로스터로 시작'}</button>${hubClassic?'':edit}</div>`;
  return `<div class="rs-prev">
    <div class="rs-heading">${a.logo?`<img src="${esc(a.logo)}" alt="">`:''}<div><h3 class="sec">${esc(p.title||file||'로스터')}</h3>
      <p class="small muted">${[a.league,p.y+'시즌',p.author,p.ver&&'v'+p.ver].filter(Boolean).map(esc).join(' · ')}</p></div>
      ${hubClassic?edit:''}
    </div>
    ${p.desc?`<p class="rs-desc">${esc(p.desc)}</p>`:''}
    <div class="rs-num"><span><b>${a.players}</b><i>전체 선수</i></span><span><b>${a.photos}</b><i>선수 사진</i></span><span><b>${a.staff}</b><i>스태프 사진</i></span><span><b>${a.logos} / ${a.clubs.length}</b><i>구단 로고</i></span></div>
    ${rsWorldSummary(p)}
    ${p.ids?`<p class="small rs-bulk">기본 명단에서 수정 <b>${p.edit}</b>명 · 추가 <b>${p.players}</b>명 · 삭제 <b>${p.removed}</b>명 · 기록 반영 ${p.stats}명</p>`:''}
    ${p.errors.length?`<details class="bad" open><summary>건너뛴 항목 ${p.errors.length}건</summary>${rseErrors(p.errors)}</details>`:''}
    ${p.warnings?.length?`<details${s.msg?' open':''}><summary>확인할 점 ${p.warnings.length}건 (시작할 수 있습니다)</summary>${rseErrors(p.warnings)}</details>`:''}
    ${!hubClassic?launch:''}
    ${rsPhotoView(p.photo)}${rsClubList(p)}${rsFranchisePreview(s,p)}
    ${typeof rbView==='function'?rbView(p.bal,p.bal0,{base:'기본 리그',patch:p.patch||p.set?.origin}):''}
    ${rsAutoSummary(p)}
    <p class="small muted">${p.champ?`<b>${p.y-1}년 우승 ${esc(p.champ)}</b>${p.runner?' · 준우승 '+esc(p.runner):''}<br>`:''}지난 순위는 ${p.set?.season?.rank?'파일 기준':'게임 기준'} · 첫 지명은 ${p.order?'지정 순서':'지난 순위의 역순'}${p.titleN?' · 우승 연도 '+p.titleN+'개':''}</p>
    ${p.notes.length?`<details><summary>참고 ${p.notes.length}건</summary>${rseErrors(p.notes)}</details>`:''}
    ${s.sel&&!p.errors.length&&s.data?.sheets?.선수?.length>1?`<button class="btn small" data-a="rseLib" data-v="${esc(s.sel)}" data-rse-assist="1">AI로 사본 보충</button>`:''}
    ${rsSharePanel(s,p)}
    ${hubClassic?launch:''}</div>`;
}
/* Roster library (owner 12-09, like picking editor data files before a new game): files the user added stay in this
   browser (IndexedDB; memory only when it is unavailable) with their name, season and counts, so a new game just picks one. */
const RS_MEM=[]; let RS_DBP=null;
function rsDbOk(){ try{ return typeof indexedDB==='object'&&!!indexedDB&&typeof indexedDB.open==='function'; }catch(e){ return false; } }
function rsDb(){ if(RS_DBP)return RS_DBP; RS_DBP=new Promise((res,rej)=>{ try{ const r=indexedDB.open('fronttime-rosters',1); r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('files',{keyPath:'id'}); }catch(e){} }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }catch(e){ rej(e); } }); RS_DBP.catch(()=>{ RS_DBP=null; }); return RS_DBP; }
async function rsStore(mode,fn){
  const db=await rsDb();
  return new Promise((res,rej)=>{
    let t;
    try{ t=db.transaction('files',mode); }
    catch(e){ if(e.name==='InvalidStateError')RS_DBP=null; throw e; } // Reopen a closed handle on retry.
    const q=fn(t.objectStore('files'));
    t.oncomplete=()=>res(q&&q.result);
    t.onerror=t.onabort=()=>rej(t.error||Error('저장소 오류'));
  });
}
async function rsLibAll(state){
  const all=new Map();
  if(rsDbOk()){
    try{ for(const rec of await rsStore('readonly',st=>st.getAll()))all.set(rec.id,rec); }
    catch(e){ if(state)state.failed=true; }
  }else if(state)state.failed=true;
  for(const rec of RS_MEM)all.set(rec.id,rec);
  return [...all.values()];
}
async function rsLibPut(rec,current=()=>true,token=null){
  if(rsDbOk())try{
    await rsStore('readwrite',st=>{
      if(!current())return;
      const q=st.put(rec);
      if(token)token.abortWrite=()=>{ try{ st.transaction.abort(); }catch(e){ /* already committed */ } };
      return q;
    });
    if(!current())return false;
    const old=RS_MEM.findIndex(r=>r.id===rec.id);
    if(old>=0)RS_MEM.splice(old,1);
    return true;
  }catch(e){
    if(/quota/i.test(String(e&&e.name||e)))throw Error('브라우저 저장 공간이 부족합니다. 쓰지 않는 로스터 파일을 지워 주세요.');
  }finally{ if(token)delete token.abortWrite; }
  // Cancelling an IndexedDB transaction must never create a temporary copy.
  if(!current())return false;
  const k=RS_MEM.findIndex(r=>r.id===rec.id);
  if(k>=0)RS_MEM.splice(k,1);
  rec.temporary=true; RS_MEM.push(rec);
  return false;
}
async function rsLibDel(id){
  const temp=RS_MEM.find(r=>r.id===id);
  if(rsDbOk()){
    try{ await rsStore('readwrite',st=>st.delete(id)); }
    catch(e){ if(!temp)throw e; } // A temporary copy can be discarded with the database offline.
  }else if(!temp)throw Error('저장소를 열지 못했습니다.');
  const i=RS_MEM.indexOf(temp);
  if(i>=0)RS_MEM.splice(i,1);
}
async function rsLibRows(previous,token){
  const all=await rsLibAll(token);
  // A failed read cannot establish that the library is empty. Keep the last
  // confirmed file metadata, overlaid with this visit's temporary files.
  const rows=new Map();
  if(token.failed)for(const r of previous||[])if(!r.temporary)rows.set(r.id,r);
  for(const {bytes,...r} of all)rows.set(r.id,r);
  return [...rows.values()].sort((a,b)=>b.added-a.added);
}
async function rsLibLoad(){
  const s=rsSt(), token={};
  s.libToken=token;
  const rows=await rsLibRows(s.lib,token);
  if(s!==UI.rs||s.libToken!==token)return;
  s.libFailed=!!token.failed;
  s.lib=rows;
  if(UI.title&&UI.sstep==='roster')render();
}
/* what the list shows, read from the file without building a world */
function rsFileMeta(data,file){
  const set=data.sheets?rsSettings(data.sheets):{title:'',author:'',y:RS_Y0};
  const rows=data.sheets&&data.sheets['선수']||[], head=(rows[0]||[]).map(exlText), ti=head.indexOf('구단'), ni=head.indexOf('이름');
  const body=rows.slice(1).filter(r=>ni>=0&&exlText(r?.[ni]));
  const clubs=new Set(body.map(r=>ti>=0?exlText(r[ti]):'').filter(c=>c&&c!=='소속 없음'));
  return {name:file.name,title:set.title||String(data.patch?.manifest?.title||'')||file.name.replace(/\.[^.]+$/,''),
    author:set.author||String(data.patch?.manifest?.author||''),ver:set.ver||'',desc:set.desc||'',y:set.y,clubs:clubs.size,players:body.length,kind:data.patch?'fopatch':/\.zip$/i.test(file.name)?'zip':'xlsx'};
}
// Only a deliberate start may advance without visiting the local preview.
function rsCleanStart(s,p){ return !!p&&!s.temp&&!p.errors.length&&!p.warnings?.length&&rsCanStart(p); }
function rsCancelLocal(s){
  if(!s.localRequest)return;
  s.req?.abortWrite?.(); s.req?.abortWarm?.();
  s.req=null; s.localRequest=null; s.msg=''; s.bad=false;
  if(!s.preview){ s.data=null; s.sel=null; }
}
function rsFinishLocal(s){
  const use=s?.localRequest, p=s?.preview;
  if(!use||use.editId||s.req!==use||UI.rs!==s||s.tab!=='lib'||!UI.title||UI.sstep!=='roster')return;
  if(!p&&!s.bad)return;
  s.localRequest=null;
  if(p&&use.compose){
    if(!p.errors.length&&p.j)A.rsPublish();
    else{ s.bad=true; s.msg='검사 오류를 고친 뒤 다시 올려 주세요.'; render(); rsShowSelected(); }
    return;
  }
  if(p&&use.editFile){
    if(!p.errors.length&&s.data){ rseOpen({back:'roster',data:s.data,simple:true}); return; }
    s.msg='일부 항목을 읽지 못했습니다. 수정 전에 아래 내용을 확인해 주세요.'; s.bad=true;
    render(); rsShowSelected(); return;
  }
  if(p&&use.quick){
    if(rsCleanStart(s,p))rsLaunch(p);
    else{ s.msg='시작 전에 아래 내용을 확인해 주세요.'; render(); rsShowSelected(); }
  }
}
async function rsChoose(id,quick=false,compose=false){
  const s=rsSt(), token={}, previous=s.sel===id?s.data:null;
  if(s.deleting?.has(id))return;
  s.deleteError='';
  if(!s.hubUse){ rsCancelLocal(s); s.tab='lib'; s.localRequest=token; token.quick=quick; token.compose=compose; }
  s.req=token; s.temp=false; s.inspect=null; s.sel=id; s.preview=null; s.data=null; s.msg='파일을 확인하고 있습니다.'; s.bad=false; render();
  const current=()=>UI.rs===s&&s.req===token&&UI.title&&UI.sstep==='roster';
  try{
    const rec=await rsLibGet(id);
    if(!current())return;
    if(!rec)throw Error('로스터 파일을 찾을 수 없습니다.');
    const data=rsSameFile(previous,rec)?previous:await rsReadFile(new File([rec.bytes],rec.name),null,rsImageProgress(s,token));
    if(!current())return;
    await rsSelectData(s,rec,data);
  }catch(err){ if(current()){ s.localRequest=null; s.msg=err.message||'파일을 읽을 수 없습니다.'; s.bad=true; render(); } }
  finally{ token.abortWarm?.(); }
}
function rsLibNotice(s,retry='rsLibRetry'){
  if(!s.libFailed&&!s.deleteError)return '';
  return `<div class="rs-lib-notice" role="alert">
    ${s.libFailed?`<span>저장된 로스터 목록을 불러오지 못했습니다.</span><button class="btn small" data-a="${retry}">다시 읽기</button>`:''}
    ${s.deleteError?`<span>${esc(s.deleteError)}</span>`:''}
  </div>`;
}
function rsLibView(s){
  const lib=s.lib;
  if(!lib)return '<p class="small muted">목록을 불러오는 중입니다.</p>';
  const notice=hubClassic?rsLibNotice(s):'';
  if(!lib.length&&(s.libFailed||s.deleteError))return notice;
  if(!lib.length&&!hubClassic)return '<div class="rs-empty"><b>이 기기에 저장된 로스터가 없습니다.</b><p class="small muted">공유소에서 받은 로스터와 직접 만든 로스터가 여기에 모입니다. 기기에 저장한 파일은 ‘파일 열기’로 선택하세요.</p></div>';
  if(!lib.length)return '<div class="rs-empty"><b>아직 저장한 로스터가 없습니다</b><p class="small muted">다른 사람이 만든 .fopatch, .xlsx, .zip 파일은 ‘파일 열기’로 엽니다. 일반 엑셀·CSV·TSV는 선수 표 가져오기로 연결됩니다. 저장한 로스터는 이 브라우저에 보관됩니다.</p></div>';
  return notice+`<div class="row between rs-search"><b>보관함 ${lib.length}</b><input type="search" data-rs-q aria-label="내 로스터 검색" placeholder="제목·제작자·시즌" value="${esc(s.q||'')}"></div><div data-rs-list>${rsFileList(s)}</div>`;
}
function rsTitleView(){
  const s=rsSt(), year=rsCreateYear(), wy=s.data&&!s.preview?s.y:year, w=RS_WORLDS[wy], busy=w&&w.busy&&!w.j;
  if(!s.lib&&!s.libReq){ s.libReq=true; rsLibLoad(); }
  if(!hubClassic||s.fromMain)return rsHome(s);
  return `<div class="gut"><div class="wrap rs-wrap"><button class="lnk tsback" data-a="tsGo" data-v="mode">← 시작 방식</button>
    <div class="row rs-title"><h2 class="ts-h">로스터 모드</h2>${rsSteps(s.preview?2:1)}</div>
    <div class="rs-grid"><section class="card rs-card ui-scroll"><div class="seg itabs hub-tabs" role="group" aria-label="로스터 파일"><button class="${s.tab==='hub'?'':'on'}" data-a="rsTab" data-v="lib">내 로스터</button><button class="${s.tab==='hub'?'on':''}" data-a="rsTab" data-v="hub">로스터 공유소</button></div>
    ${s.tab==='hub'&&typeof hubView==='function'?hubView():`<label class="rs-year"><b>새 명단 기준 시즌</b>${rsYearPicker('data-rs-year',year,'새 명단 기준 시즌')}</label>
    <div class="rs-top"><button class="btn primary" data-a="rseNew">새 로스터 만들기</button>
    <button class="btn" data-a="rsQuick" data-v="ai">AI로 만들기</button>
    <label class="btn rs-add">파일 열기<input type="file" data-rs-file accept=".xlsx,.zip,.fopatch,.csv,.tsv,.txt" aria-label="로스터 파일 열기"></label></div>
    ${rsLibView(s)}
    <div class="rs-downloads"><div class="row between"><b>엑셀로 만들기</b><button class="lnk" data-a="rsGuide">만드는 법</button></div>
    <div class="row rs-dl"><button class="btn small" data-a="rsBase"${RS_WORLDS[year]?.j?'':' disabled'}>기본 선수 목록 받기</button><button class="btn small" data-a="rsSimple">양식 받기</button><button class="btn small" data-a="rsTemplate">능력치 빈 양식</button></div>
    <p class="small muted">기본 선수 목록에는 ${year}시즌 선수와 스태프가 모두 들어 있습니다. 양식은 가상 예시와 사진 폴더가 든 ZIP입니다.</p></div>
    <p class="small muted">일부 편집만 담은 패치라면 <button class="lnk" data-a="tsGo" data-v="fopatch">패치로 새 게임</button>을 선택하세요.</p>`}</section>
    <section class="card rs-card rs-result ui-scroll">
    ${busy?`<div class="small" role="status">${wy}시즌 리그를 만드는 중입니다 <b data-rspct>${Math.max(1,Math.round((s.pct||0)*100))}%</b></div>`:''}
    ${s.msg?`<p class="small${s.bad?' bad':''}" role="status" data-rs-progress>${esc(s.msg)}</p>`:''}
    ${s.localRequest?'<button class="lnk" data-a="rsLocalCancel">취소</button>':''}
    ${s.temp?'<p class="small bad">저장소를 사용할 수 없어 이번 방문 동안만 보관합니다. 원본을 따로 보관해 주세요.</p>':''}
    ${s.preview?rsPreviewView(s.preview,s.file):rsWelcome(s)}</section></div></div></div>${rsGuideView()}`;
}
Object.assign(A,{
  rsRankSort(v){
    if(!UI.rsStart||!['prev','proj'].includes(v))return;
    rsRankPref=v; try{ localStorage.setItem('fo-roster-rank',v); }catch(e){}
    render();
  },
  rsRankMore(){ if(!UI.rsStart)return; UI.rsStart.allCols=!UI.rsStart.allCols; render(); },
  rsOpen(){
    if(!hubClassic){ UI.hub=null; return A.hubOpenTitle(); }
    rsClear(); UI.sstep='roster'; rsSt().tab='lib'; rsWorld(RS_Y0); render(); window.scrollTo(0,0);
  },
  rsLocalPlay(v){
    const s=rsSt();
    if(s.tab!=='lib'||s.localRequest||s.deleting?.has(v))return;
    return rsChoose(v,true);
  },
  rsLocalCancel(){ rsCancelLocal(rsSt()); render(); },
  rsPick(v){ rsChoose(v); },
  rsLibRetry(){ return rsLibLoad(); },
  async rsDel(v){
    const s=rsSt(), rec=s.lib?.find(r=>r.id===v);
    if(!rec||s.deleting?.has(v)||!confirm('‘'+rec.title+'’을 이 브라우저의 목록에서 지울까요? 진행 중인 게임에는 영향을 주지 않습니다.'))return;
    (s.deleting??=new Set()).add(v);
    s.deleteError='';
    if(s.sel===v||s.localRequest?.editId===v)rsCancelLocal(s);
    try{
      await rsLibDel(v);
    }catch(e){
      if(s===UI.rs){
        s.deleteError='로스터를 지우지 못했습니다. 잠시 후 다시 시도해 주세요.';
        if(UI.title&&UI.sstep==='roster'){
          render();
          document.querySelector('.rs-lib-notice')?.scrollIntoView({block:'nearest'});
        }
      }
      return;
    }finally{ s.deleting.delete(v); }
    if(s!==UI.rs)return;
    if(s.sel===v){ s.req=null; s.sel=null; s.inspect=null; s.preview=null; s.data=null; s.msg=''; s.temp=false; }
    if(s.lib)s.lib=s.lib.filter(r=>r.id!==v);
    await rsLibLoad();
  },
  rsGuide(){ UI.rsGuide=!UI.rsGuide; render(); },
  /* 양식 받기 (owner 12-11): the Excel form, an empty 사진/<club>/ folder per club, 로고/ and 사용법.txt in one zip */
  async rsSimple(){ const codec=await exlLoad(); const s=rsSt(); if(!codec||!globalThis.fflate){ s.msg='엑셀 도구를 불러오지 못했습니다.'; s.bad=true; render(); return; }
    try{ const year=rsCreateYear(), book=rosterSetSimpleTemplate(year), {zipSync,strToU8}=globalThis.fflate, files={'로스터-양식.xlsx':codec.write(book),'로고/':new Uint8Array(0),'연습용-선수표.csv':strToU8(exlCsv(rsExampleTable(year,book['구단'][1][1]))),'사용법.txt':strToU8('\uFEFF'+RS_HOWTO_TXT()),'AI-요청문.txt':strToU8('\uFEFF'+rsAiPrompt({y:year}))};
      for(const r of (book['구단']||[]).slice(1)){ const n=exlText(r[1]).replace(/[\\/:*?"<>|]/g,'_'); if(n){ files['사진/'+n+'/']=new Uint8Array(0); files['스태프사진/'+n+'/']=new Uint8Array(0); } }
      exlDownload(zipSync(files,{level:6}),'로스터-양식.zip','application/zip'); }
    catch(e){ s.msg='양식을 만들지 못했습니다. '+(e.message||''); s.bad=true; render(); } },
  async rsTemplate(){ const codec=await exlLoad(); if(!codec){ const s=rsSt(); s.msg='엑셀 도구를 불러오지 못했습니다.'; s.bad=true; render(); return; } exlDownload(codec.write(rosterSetTemplate(rsCreateYear())),'로스터-양식.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); },
  async rsBase(){ const year=rsCreateYear(), w=RS_WORLDS[year]; if(!w||!w.j)return; const codec=await exlLoad(); const s=rsSt(); if(!codec){ s.msg='엑셀 도구를 불러오지 못했습니다.'; s.bad=true; render(); return; }
    const base=G, ns=_nmSet, nd=_nmDay; let book=null; try{ G=JSON.parse(w.j); worldReset(); patchStartingStaff(); book=rosterSetWorkbook('기본 선수 목록','',G.year,{ids:true,studio:true}); }catch(e){ console.error(e); s.msg='파일을 만들지 못했습니다. '+(e.message||''); s.bad=true; }finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
    if(book)exlDownload(codec.write(book),'기본-선수-목록-'+year+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); render(); },
  rsGo(){
    const s=UI.rs, p=s&&s.preview;
    if(!p||!rsCanStart(p))return;
    if(p.errors.length&&!confirm('읽지 못한 '+p.errors.length+'개 항목을 건너뛰고 시작할까요?'))return;
    if(p.ids&&typeof confirm==='function'&&!confirm(`기본 선수 목록을 이렇게 바꿉니다.
수정 ${p.edit}명 · 추가 ${p.players}명 · 삭제 ${p.removed}명
이 로스터로 시작할까요?`))return;
    rsLaunch(p);
  },
  rsSaveLocal(){ return A.rsExport('local'); },
  async rsExport(mode){
    if(edrWhy())return;
    const S=edrSt(), g=G;
    if(S.rsWriting)return;
    const status=(msg,bad=false)=>{
      if(UI.edr!==S||G!==g||!['home','excel','rs'].includes(S.v))return;
      S.msg=msg; S.bad=bad;
    };
    S.rsWriting=true; status('로스터를 만들고 있습니다.'); edrRedraw();
    try{
      const codec=await exlLoad();
      if(G!==g||UI.edr!==S||edrWhy())return;
      if(!codec){ status(EXL_FALLBACK,true); return; }
      const title=String(S.rsTitle||G.rosterSet?.title||'').trim().slice(0,40)||rsPatchYear()+'시즌 로스터';
      const book=rsPatchBook(title,''), images=exlImageFiles();
      const used=rsBookImages(book,images), zip=Object.keys(used).length>0;
      const data=zip?await exlZip(book,used,'로스터.xlsx'):codec.write(book);
      if(G!==g||UI.edr!==S)return;
      const name=title.replace(/[\\/:*?"<>|]/g,'_')+(zip?'.zip':'.xlsx');
      if(mode==='local'){
        const rec={id:'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta({sheets:book},{name}),added:Date.now(),bytes:data};
        const stored=await rsLibPut(rec);
        if(UI.rs){ UI.rs.lib=null; UI.rs.libReq=false; }
        if(G!==g||UI.edr!==S)return;
        status(stored?'‘'+title+'’ 사본을 저장했습니다. 새 게임 → 로스터 모드에서 열 수 있습니다.':'이 브라우저에는 이번 방문 동안만 보관됩니다. 로스터 파일도 따로 받아 주세요.',!stored);
      }else{
        exlDownload(data,name,zip?'application/zip':RSE_XLSX);
        status('‘'+name+'’ 파일을 만들었습니다. 새 게임 → 로스터 모드 → 파일로 시작에서 여세요.');
      }
    }catch(e){ if(G===g&&UI.edr===S)status('파일을 만들지 못했습니다. '+e.message,true); }
    finally{ S.rsWriting=false; if(UI.edr===S&&G===g)edrRedraw(); }
  }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{ const el=e.target; if(el&&el.matches&&el.matches('[data-rs-title]')&&UI.edr)UI.edr.rsTitle=el.value; });
  /* 추가: check the file once, store it, then select it */
  document.addEventListener('change',async e=>{
    const el=e.target, file=el&&el.matches&&el.matches('[data-rs-file],[data-rs-edit-file]')&&el.files&&el.files[0];
    if(!file)return;
    try{ await rsAddFile(file,null,'',el.hasAttribute('data-rs-edit-file')?'edit':el.hasAttribute('data-rs-direct')); }
    finally{ try{ el.value=''; }catch(x){} }
  });
}
// Plain worksheets are interpreted only after the creator confirms column links.
function rsOtherWorkbook(data,name){
  if(!/\.xlsx$/i.test(name))return false;
  const b=data.sheets||{};
  const h=b.선수?.[0]?.map(exlText)||[];
  // A normal editor export contains out-of-contract players and a read-only
  // history. Offer column mapping instead of treating that as a new league.
  if(!b[RS_SHEET]?.length&&h.includes('id')&&h.includes('삭제'))return true;
  if([RS_SHEET,'구단','기록','스태프'].some(k=>b[k]?.length))return false;
  return !['이름','생년월일','포지션','구단'].every(x=>h.includes(x));
}
/* check a roster file once, keep it in the library, then select it (추가 and the roster hub's 받기) */
async function rsAddFile(file,parsed=null,hubKey='',direct=false){
    const s=rsSt(), token={};
    if(!hubKey){
      const from=s.tab; hubCancelUse(s); rsCancelLocal(s); s.deleteError=''; s.tab='lib'; s.localRequest=token; token.from=from;
    }
    s.req=token; s.sel=null; s.inspect=null; s.preview=null; s.data=null; s.temp=false;
    s.msg='파일을 확인하고 있습니다.'; s.bad=false; render();
    const current=()=>UI.rs===s&&s.req===token&&UI.title&&UI.sstep==='roster';
    try{
      const table=/\.(csv|tsv|txt)$/i.test(file.name);
      const data=table?null:await rsReadFile(file,parsed,rsImageProgress(s,token));
      if(!current())return;
      if(table||rsOtherWorkbook(data,file.name)){
        s.msg=''; s.localRequest=null; if(!hubClassic)s.tab=token.from==='lib'?'lib':'make';
        rseOpen({back:'roster',tool:'table',tableFile:file});
        return;
      }
      if(!data.patch&&!data.photos?.length&&!['선수','구단','기록','스태프','로스터'].some(n=>(data.sheets?.[n]||[]).length))throw Error('로스터 시트를 찾지 못했습니다. 다른 게임의 표는 ‘선수 표 가져오기’로 여세요.');
      token.compose=direct==='post';
      token.editFile=direct==='edit';
      const rec={id:hubKey||'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta(data,file),added:Date.now(),bytes:new Uint8Array(await file.arrayBuffer())};
      if(!current())return;
      // A complete workbook from the editor (on its own or in a ZIP) can
      // take the same route as a shared file. Partial tables stay in preview.
      token.quick=direct===true&&(data.patch?data.patch.manifest?.roster===true:
        rec.players>0&&rec.clubs>0&&data.sheets?.[RS_SHEET]?.length>1&&data.sheets?.구단?.length>1);
      if(hubKey)rec.hubParent=hubSource(rec);
      await rsLibPut(rec,current,token);
      if(UI.rs!==s)return;
      await rsLibLoad();
      if(current()){ s.q=''; await rsSelectData(s,rec,data); }
    }catch(err){ if(current()){ s.localRequest=null; s.msg=err.message||'파일을 읽을 수 없습니다.'; s.bad=true; render(); } }
    finally{ token.abortWarm?.(); }
}
