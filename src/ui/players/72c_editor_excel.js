/* The standalone build carries the codec. On the site load it on first use, with a retry on failure. */
let exlLoader;
function exlLoad(){
  if(!exlLoader)exlLoader=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='./assets/vendor/frontoffice-xlsx-v3.js?v=1216c';
    const done=()=>{ const c=globalThis.fflate?globalThis.FrontOfficeXlsx||null:null;
      /* 12-13: 특성 becomes 특성1~4 with dropdown lists on write; read joins them back (old one-column files still work) */
      if(c&&!c.foSty){
        const w=c.write, rd=c.read;
        c.write=(s,o)=>{
          const rules=exlXlsxRules();
          rules.roster=!!s?.[RS_SHEET];
          if(s?.['구단']?.length>1){
            const {clubs}=rsInClubs(s);
            if(clubs.length){ rules.lists['구단']=[...clubs,'소속 없음']; rules.lists['그해 구단']=clubs; }
          }
          return w(exlStySplit(s),{...rules,...(o||{})});
        };
        c.read=(b,o)=>o?.names?rd(b,o):exlStyJoin(rd(b,o));
        c.foSty=1;
      }
      if(!c)exlLoader=null;
      resolve(c);
    };
    if(globalThis.FrontOfficeXlsx&&globalThis.fflate){ done(); return; }
    script.onload=done;
    script.onerror=done;
    document.head.append(script);
  });
  return exlLoader;
}
function exlDownload(data,name,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const a=document.createElement('a');
  a.href=url;
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exlCsv(rows){
  return '\uFEFF'+rows.map(row=>row.map(exlCsvCell).join(',')).join('\r\n');
}
function exlCsvCell(value){
  // CSV consumers can treat text as formulas. Prefix dangerous text with an apostrophe.
  const v=String(value??'');
  return cosmCell(typeof value==='string'&&/^[\s]*[=+\-@]/.test(v)?"'"+v:v);
}
function exlParseCsv(text,separator=','){
  const rows=[];
  let row=[], value='', quoted=false, closed=false;
  const cell=()=>{row.push(value.replace(/^'(?=\s*[=+\-@])/,''));value='';closed=false;};
  const line=()=>{
    cell();
    rows.push(row);
    if(rows.length>20000)throw Error('CSV는 20,000행까지 불러올 수 있습니다.');
    row=[];
  };
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'&&text[i+1]==='"'){value+='"';i++;}
      else if(c==='"'){quoted=false;closed=true;}
      else value+=c;
    }else if(c===separator)cell();
    else if(c==='\r'||c==='\n'){
      if(c==='\r'&&text[i+1]==='\n')i++;
      line();
    }else if(c==='"'&&!value&&!closed)quoted=true;
    else if(closed||c==='"')throw Error(`CSV ${rows.length+1}행의 따옴표를 확인해 주세요.`);
    else value+=c;
  }
  if(quoted)throw Error(`CSV ${rows.length+1}행의 따옴표가 닫히지 않았습니다.`);
  if(row.length||value||closed)line();
  return rows;
}
/* Image zips (owner 12-11): one .xlsx or .csv (a .fopatch uses its data.xlsx) plus picture files anywhere inside. The 사진
   (선수) and 로고 (구단) cells name the pictures; only named pictures are decoded, each downscaled like an uploaded one. */
const EXL_IMG_RE=/\.(png|jpe?g|webp|svg|gif)$/i;
// Keep the file picker responsive on full-league books. Older cached codecs
// and the in-game editor can still use the synchronous reader.
function exlProgress(report,i,n,sheet){
  if(report&&report(i,n,sheet)===false)throw Error('파일 확인을 취소했습니다.');
}
async function exlReadWorkbook(codec,bytes,report){
  if(!report||!codec.readSteps)return codec.read(bytes);
  const steps=codec.readSteps(bytes);
  let start=performance.now();
  try{
    for(;;){
      const step=steps.next();
      if(step.done)return exlStyJoin(step.value);
      const {name,n,total,rows}=step.value;
      exlProgress(report,n,total,{name,rows});
      if(performance.now()-start<48)continue;
      await new Promise(resolve=>setTimeout(resolve,0));
      exlProgress(report,n,total,{name});
      start=performance.now();
    }
  }finally{ steps.return(); }
}
async function exlSheetsOf(name,bytes,report){
  if(/\.csv$/i.test(name)){
    let text;
    try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
    catch(e){text=new TextDecoder('euc-kr').decode(bytes);}
    return {'선수':exlParseCsv(text)};
  }
  const codec=await exlLoad();
  if(!codec)throw Error(EXL_FALLBACK);
  return exlReadWorkbook(codec,bytes,report);
}
async function exlUnzip(bytes,keep){
  if(!globalThis.fflate)await exlLoad();
  if(!globalThis.fflate)throw Error('압축 도구를 불러오지 못했습니다.');
  let count=0,sum=0;
  return globalThis.fflate.unzipSync(bytes,{filter:({name,originalSize})=>{
    if(++count>6000)throw Error('압축 파일 안에 파일이 너무 많습니다.');
    if(/(^|\/)(__MACOSX|\.)/.test(name)||!keep(name))return false;
    if(originalSize>EXL_ZIP_MAX||(sum+=originalSize)>EXL_ZIP_MAX*2)throw Error('압축 파일 안 파일 용량이 너무 큽니다.');
    return true;
  }});
}
/* a .fopatch names its own picture files: p<id> / club-<id> -> the paths in players.json / identity.json */
function exlPatchAlias(files){
  const alias={}, read=n=>{ try{ return files[n]?JSON.parse(new TextDecoder().decode(files[n])):null; }catch(e){ return null; } };
  for(const r of read('players.json')||[])if(r?.values?.image&&r.key?.id!=null)alias['p'+r.key.id]=r.values.image;
  for(const c of read('identity.json')?.clubs||[])if(c?.image&&c.id!=null)alias['club-'+c.id]=c.image;
  for(const r of read('staff.json')||[])if(r?.values?.image&&r.key?.id!=null)alias['staff-'+r.key.id]=r.values.image;
  return alias;
}
async function exlBundleImages(sheets,files,alias={},portraits=null,report=null){
  const want=new Map(), parks=new Set(), trims=new Set(); /* trims: wordmark/symbol cells (cafe 12-18), cut to their drawn area */
  const league=exlText(rsLeagueLogo(sheets)?.[1]);
  if(league&&!EXL_IMAGE_OFF.includes(league))want.set(league,true);
  for(const [sheet,label,key,logo] of [['선수','사진','photo',false],['구단','로고','logo',true],...LOGO_PARTS.map(x=>['구단',x[1],'logoPart',true]),['구단','구단주 사진','ownerPhoto',false],['구단','구장 전경','parkPhoto',false],['스태프','사진','photo',false],['해외선수','사진','photo',false],['해외구단','로고','logo',true],...LOGO_PARTS.map(x=>['해외구단',x[1],'logoPart',true]),['학교','로고','logo',true]]){
    const rows=sheets?.[sheet];
    if(!Array.isArray(rows)||!rows.length)continue;
    const i=(rows[0]||[]).map(exlText).findIndex(h=>h===label||h.toLowerCase()===key);
    if(i<0)continue;
    for(const r of rows.slice(1)){ const v=exlText(r?.[i]); if(v&&!EXL_IMAGE_OFF.includes(v)){
      want.set(v,logo);if(key==='parkPhoto')parks.add(exlImageRef(v));if(key==='logoPart')trims.add(exlImageRef(v));
    } }
  }
  const {pick,errors}=exlImagePick([...want].map(([v,logo])=>({v,logo})),Object.keys(files||{}),alias);
  const map=Object.create(null), done=new Map(), unique=new Set();
  const charge=src=>{ if(!src||unique.has(src))return 0; unique.add(src); return src.length; };
  let size=0;
  const logos=new Set([...want].filter(([,logo])=>logo).map(([v])=>exlImageRef(v)));
  let at=0;
  for(const [k,n] of pick){
    if(!(at%25))exlProgress(report,at,pick.size);
    at++;
    const logo=logos.has(k),park=parks.has(k),dk=n+'|'+logo+'|'+park+'|'+trims.has(k);
    if(done.has(dk)){ const v=done.get(dk); map[k]=v.src; if(v.small)map[k+':small']=v.small; continue; }
    const ext=EXL_IMG_RE.exec(n)[1].toLowerCase();
    const type=ext==='svg'?'image/svg+xml':ext==='jpg'||ext==='jpeg'?'image/jpeg':'image/'+ext;
    try{
      // Exact photo paths already decoded by patchReadFile for this archive.
      // Keep separate logo processing, matching and the workbook size limit.
      const hit=!logo&&!park&&n.startsWith('photos/')&&portraits&&Object.hasOwn(portraits,n)&&portraits[n];
      const img=hit||await patchNormalizeImage(patchArchiveImage(files[n],type),logo,true,logo,PATCH_IMAGE_MAX,park);
      let src=logo?img.large:img, small=logo&&img.small!==src?img.small:null;
      if(trims.has(k)){ src=await logoPartTrim(src); small=null; }
      if((size+=charge(src)+charge(small))>PATCH_IMAGES_MAX){errors.push('그림 용량 합계가 '+PATCH_IMAGES_MAX/1e6+'MB를 넘어 나머지 그림은 건너뜁니다.');break;}
      map[k]=src; if(small)map[k+':small']=small; done.set(dk,{src,small});
    }catch(e){errors.push(n+' · '+(e.message||'그림을 읽지 못했습니다.'));}
  }
  if(at)exlProgress(report,at,pick.size);
  return {map,errors,size};
}
/* bulk photo zips (owner 12-11) may hold hundreds of phone photos: the zip may be large, every picture is resized */
const EXL_ZIP_MAX=200*1024*1024;
/* opts.photosOnly: a zip with pictures and no workbook returns {photos:[{path,src}]} for name matching (roster mode) */
async function exlReadBundle(file,opts={}){
  if(file.size>(/\.zip$/i.test(file.name)?EXL_ZIP_MAX:24*1024*1024))throw Error('파일은 '+(/\.zip$/i.test(file.name)?'200':'24')+'MB까지 불러올 수 있습니다.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(/\.(xlsx|csv)$/i.test(file.name))return {sheets:await exlSheetsOf(file.name,bytes,opts.onRead),images:null,imageErrors:[]};
  if(!/\.(zip|fopatch)$/i.test(file.name))throw Error('.xlsx, .csv 또는 엑셀과 그림을 묶은 .zip 파일을 골라 주세요.');
  const files=await exlUnzip(bytes,n=>/\.(xlsx|csv)$/i.test(n)||EXL_IMG_RE.test(n)||/^(players|identity|staff)\.json$/.test(n));
  const names=Object.keys(files);
  const book=names.find(n=>/(^|\/)data\.xlsx$/i.test(n))||names.find(n=>/\.xlsx$/i.test(n))||names.find(n=>/\.csv$/i.test(n));
  if(!book){
    const pics=names.filter(exlPicFile);
    if(!opts.photosOnly||!pics.length)throw Error('압축 파일 안에 엑셀(.xlsx) 또는 CSV 파일이 없습니다.');
    const photos=[], errors=[]; let size=0;
    let at=0;
    for(const n of pics.slice(0,3000)){
      if(!(at%25))exlProgress(opts.onRead,at,Math.min(3000,pics.length));
      at++;
      const ext=EXL_IMG_RE.exec(n)[1].toLowerCase(), type=ext==='svg'?'image/svg+xml':ext==='jpg'||ext==='jpeg'?'image/jpeg':'image/'+ext;
      try{ const fp=exlFileParts(n), logo=fp.dirs.some(d=>EXL_LOGO_DIR.test(d)), part=logo&&exlLogoFile(fp.base).part;
        const img=await patchNormalizeImage(patchArchiveImage(files[n],type),logo,true,logo&&!part);
        const src=part?await logoPartTrim(img):logo?img.large:img, small=logo&&!part&&img.small!==src?img.small:null;
        if((size+=src.length+(small?.length||0))>PATCH_IMAGES_MAX){ errors.push('그림 용량 합계가 '+PATCH_IMAGES_MAX/1e6+'MB를 넘어 나머지 그림은 건너뜁니다.'); break; }
        photos.push({path:n,src,small}); }
      catch(e){ errors.push(n+' · '+(e.message||'그림을 읽지 못했습니다.')); }
    }
    if(at)exlProgress(opts.onRead,at,at);
    if(pics.length>3000)errors.push('그림은 한 번에 3000장까지 읽습니다.');
    return {sheets:null,photos,images:null,imageErrors:errors};
  }
  let sheets=await exlSheetsOf(book,files[book],opts.onRead);
  const auto=exlAutoPhotos(sheets,names); sheets=auto.sheets;
  const img=await exlBundleImages(sheets,files,exlPatchAlias(files),null,opts.onRead);
  /* staff pictures with no 스태프 sheet: roster mode matches them to the world's staff after the file is applied */
  const staffPhotos=[];
  let at=0;
  for(const n of auto.rep.staff.slice(0,500)){
    if(!(at%25))exlProgress(opts.onRead,at,Math.min(500,auto.rep.staff.length));
    at++;
    const ext=EXL_IMG_RE.exec(n)[1].toLowerCase(), type=ext==='svg'?'image/svg+xml':ext==='jpg'||ext==='jpeg'?'image/jpeg':'image/'+ext;
    try{ staffPhotos.push({path:n,src:await patchNormalizeImage(patchArchiveImage(files[n],type),false,true)}); }catch(e){ img.errors.push(n+' · '+(e.message||'그림을 읽지 못했습니다.')); } }
  if(at)exlProgress(opts.onRead,at,at);
  return {sheets,images:img.map,imageErrors:img.errors,photoReport:auto.rep,staffPhotos};
}
const exlDataBytes=src=>Uint8Array.from(atob(String(src).split(',')[1]||''),c=>c.charCodeAt(0));
/* workbook + the pictures its cells name, as one zip the import above reads back */
async function exlZip(book,images,bookName){
  if(!globalThis.fflate)await exlLoad();
  if(!globalThis.fflate)throw Error('압축 도구를 불러오지 못했습니다.');
  const codec=await exlLoad();
  if(!codec)throw Error(EXL_FALLBACK);
  const files={[bookName]:codec.write(book)};
  for(const [path,src] of Object.entries(images))files[path]=exlDataBytes(src);
  return globalThis.fflate.zipSync(files,{level:3});
}
function rsRestartClubs(list){
  const clubs=G.teams.map(t=>{
    const players=list.filter(p=>p.team===t.id), count=read=>players.filter(read).length;
    return `<tr><td>${esc(tfull(t.id))}</td><td>${players.length}</td><td>${count(p=>p.ys)}</td>
      <td>${count(p=>rsMilCells(p).mil.endsWith('복무 중'))}</td><td>${count(p=>p.hist?.some(h=>h.src==='import'))}</td>
      <td>${count(p=>Array.isArray(p.ars))}</td><td>${count(p=>exlImageSrc('p:'+p.id))}</td></tr>`;
  });
  return `<section class="rs-restart-check"><h3 class="edr-h">구단별 명단 확인</h3>
    <div class="small muted">육성과 군 복무 인원은 전체 선수 수에 포함됩니다. 기록은 직접 넣은 시작 전 기록이 있는 선수 수입니다.</div>
    <div class="ui-scroll"><table class="tbl"><thead><tr><th>구단</th><th>전체</th><th>육성</th><th>군 복무</th><th>입력 기록</th><th>수정 구종</th><th>선수 사진</th></tr></thead>
      <tbody>${clubs.join('')}</tbody></table></div></section>`;
}
function rsRestartView(S){
  const canSave=!S.rsWriting, year=rsPatchYear(), info=S.v==='rs', last=info&&(G.history||[]).find(h=>h.y===year-1);
  const key=last?histChamp(last):null, list=info?rsListed():[];
  const defaults=G.rosterSet?.y===year?patchStaffRows().filter(r=>!rsStaffExportName(r)):[];
  const notes=info?`<div class="rs-summary">
    <div><b>${G.teams.length}개 구단 · 선수 ${list.length}명</b><span> 선수 사진 ${list.filter(p=>exlImageSrc('p:'+p.id)).length}장</span></div>
    <div><b>${year-1}년 우승</b><span> ${key!=null?esc(tfull(key)):'지정 안 함'}</span></div>
    <div><b>직접 수정한 구종</b><span> ${list.filter(p=>p.isP&&Array.isArray(p.ars)).length}명</span></div>
  </div>`:'';
  return `<div class="rs-restart"><h3 class="edr-h">새 게임용 로스터 · ${rsPatchYear()}시즌</h3>
  ${notes}<div class="small muted">선수·계약·시즌 기록과 우승팀, 직접 바꾼 구종·성격·세부 능력을 함께 보관합니다. 사진과 로고는 ZIP에 포함됩니다.</div>
  ${defaults.length?`<details class="small"><summary>새 게임에서 기본 이름을 쓸 스태프 ${defaults.length}명</summary>
    <p>이름 입력 기준에 맞지 않는 보직은 새 게임에서 정한 이름을 씁니다. 능력·계약·사진은 함께 옮깁니다.</p>
    ${defaults.map(r=>esc(tfull(r.club)+' · '+r.role)).join('<br>')}</details>`:''}
  <div class="row edr-foot rs-save"><label class="rs-name">로스터 이름 <input type="text" maxlength="40" data-rs-title value="${esc(S.rsTitle??G.rosterSet?.title??'')}" placeholder="${rsPatchYear()}시즌 로스터"></label>
    <button class="btn primary" data-a="rsSaveLocal"${canSave?'':' disabled'}>내 로스터에 사본 저장</button>
    <button class="btn" data-a="rsExport"${canSave?'':' disabled'}>로스터 파일 저장</button></div>
  ${info?'<div>이 브라우저에서 다시 쓸 때는 사본을 저장하세요. 다른 기기로 옮기거나 따로 보관할 때는 파일을 받으세요.</div>':''}
  ${rsWasPatch(G)?'<p class="small warn">.fopatch에서 시작한 명단입니다. 이 사본으로도 래더·프런트컵에 참여할 수 없습니다.</p>':''}
  <p class="small muted">새 게임 → 로스터 모드에서 사본을 고르거나 ‘파일 열기’로 여세요. 원래 저장은 그대로 남습니다.</p></div>${info?rsRestartClubs(list):''}`;
}
function exlView(S){
  const p=S.exlPreview;
  const list=items=>items.length?`<ul>${items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'';
  return `${p?'':rsRestartView(S)}<div class="row edr-foot">
    <button class="btn" data-a="exlExport" data-v="xlsx">엑셀로 내보내기</button>
    <button class="btn" data-a="exlExport" data-v="csv">선수 CSV 내보내기</button>
    <button class="btn" data-a="exlExport" data-v="template">빈 양식 받기</button>
    ${Object.keys(exlImageFiles()).length?`<button class="btn" data-a="exlExport" data-v="zip">엑셀+사진 묶음(zip)</button>`:''}
    ${G.excelUndo?`<button class="btn" data-a="exlUndo">되돌리기</button>`:''}
  </div>
  <div class="small muted">엑셀 또는 선수 CSV를 불러오면 변경 내용과 연봉 합계를 먼저 확인할 수 있습니다. id를 비운 행은 새 선수로 등록하고, 삭제 열에 Y를 넣은 선수는 방출합니다. 시작 전 올해·통산 기록은 엑셀 양식의 기록 시트에 입력하세요. 적용한 뒤 경기 진행이나 추가 편집 전까지 되돌릴 수 있습니다.</div>
  <label class="exl-file">엑셀 불러오기 <input type="file" data-exl-file accept=".xlsx,.csv,.zip" aria-label="엑셀 불러오기"></label>
  <div class="small muted">선수 사진·구단 로고를 같이 넣으려면 선수 시트의 사진 열, 구단 시트의 로고 열에 그림 파일 이름(예: 김하늘.jpg)을 적고, 엑셀 파일과 그림 파일들을 zip 하나로 묶어 올리세요. PNG·JPG·WebP·SVG를 쓸 수 있고 작게 줄여 저장합니다. 없음이라고 적으면 원래 얼굴·로고로 돌아갑니다.</div>
  ${exlImageNote()}
  ${p?`<div class="exl-preview">
    <h3 class="edr-h">적용 미리보기</h3>
    <p>변경 ${p.rows.filter(r=>r.changes.length).length}행${p.rows.some(r=>r.isNew)?` (신규 등록 ${p.rows.filter(r=>r.isNew).length}명)`:''} · 건너뛴 오류 ${p.errors.length}행</p>
    <div class="row edr-foot">
      <button class="btn primary" data-a="exlApply"${p.delta.length?'':' disabled'}>적용</button>
      <button class="btn" data-a="exlCancel">취소</button>
    </div>
    ${p.rows.length?`<details open><summary>변경 및 보정</summary>${list(p.rows.map(r=>
      [r.label+' '+r.name,...r.changes,...r.clamped.map(t=>'보정 '+t)].join(' · ')))}</details>`:''}
    ${p.errors.length?`<details open class="bad"><summary>행별 오류</summary>${list(p.errors)}</details>`:''}
    <details open><summary>구단별 연봉 합계</summary>${list(p.payroll.map(t=>
      `${t.name} ${money(t.before)} → ${money(t.all)} · 샐러리캡 산정 ${money(t.pay)} / ${money(t.cap)}${t.warnings.length?' · '+t.warnings.join(' · '):''}`))}</details>
    ${p.notes.length?`<details><summary>건너뛴 시트 및 열</summary>${list(p.notes)}</details>`:''}
  </div>`:''}`;
}
const EXL_FALLBACK='엑셀 도구를 불러오지 못했습니다. 선수 CSV로 내보내거나 CSV 파일을 불러올 수 있습니다.';
function exlMessage(S,msg,bad=false){
  if(UI.edr!==S||S.v!=='excel')return;
  S.msg=msg;
  S.bad=bad;
  edrRedraw();
}
Object.assign(A,{
  async exlExport(format){
    if(edrWhy())return;
    const S=edrSt(), g=G;
    try{
      if(format==='csv'){
        exlDownload(exlCsv(exlWorkbook(false,true)['선수']),'프런트야구-선수.csv','text/csv;charset=utf-8');
        return;
      }
      const codec=await exlLoad();
      if(G!==g||UI.edr!==S||S.v!=='excel'||edrWhy())return;
      if(!codec){exlMessage(S,EXL_FALLBACK,true);return;}
      if(format==='zip'){
        const images=exlImageFiles();
        exlDownload(await exlZip(exlWorkbook(false),images,'프런트야구-리그.xlsx'),'프런트야구-리그-사진.zip','application/zip');
        return;
      }
      const template=format==='template';
      const data=codec.write(exlWorkbook(template));
      exlDownload(data,template?'프런트야구-빈양식.xlsx':'프런트야구-리그.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }catch(e){exlMessage(S,'파일을 만들지 못했습니다. '+e.message,true);}
  },
  exlApply(){
    const S=edrSt(), r=exlApply(S.exlPreview);
    if(!r.err)S.exlPreview=null;
    edrSay(r,`엑셀에서 ${r.n||0}행을 적용했습니다.`);
  },
  exlCancel(){
    const S=edrSt();
    S.exlRequest=null;
    S.exlPreview=null;
    exlMessage(S,'가져오기를 취소했습니다.');
  },
  exlUndo(){
    const S=edrSt(), r=exlUndo();
    if(!r.err)S.exlPreview=null;
    edrSay(r,'마지막 엑셀 가져오기를 되돌렸습니다.');
  }
});
if(typeof document!=='undefined')document.addEventListener('change',async e=>{
  const file=e.target?.matches?.('[data-exl-file]')&&e.target.files?.[0];
  if(!file||edrWhy())return;
  const S=edrSt(), g=G, request={};
  S.exlRequest=request;
  S.exlPreview=null;
  exlMessage(S,'파일을 확인하고 있습니다.');
  const current=()=>G===g&&UI.edr===S&&S.v==='excel'&&S.exlRequest===request&&!edrWhy();
  try{
    if(file.size>24*1024*1024)throw Error('파일은 24MB까지 불러올 수 있습니다.');
    const {sheets,images,imageErrors}=await exlReadBundle(file);
    if(!current())return;
    if(!['선수','구단','기록','스태프'].some(name=>Object.hasOwn(sheets,name)))throw Error('선수, 구단, 기록, 스태프 시트 중 하나가 필요합니다.');
    const p=exlPreview(sheets,images);
    if(p.err)throw Error(p.err);
    p.errors.push(...imageErrors);
    S.exlPreview=p;
    exlMessage(S,'');
  }catch(e){if(current())exlMessage(S,e.message||'파일을 읽을 수 없습니다.',true);}
});

const exlBulkTeamOf=S=>G.teams[S.bulkTid]?.id??G.teams[S.tid]?.id??G.teams[0]?.id;
const exlBulkActive=S=>!!S&&UI.edr===S&&S.v==='bulk'&&!!G.cfg?.edrAck&&!edrWhy();
function exlBulkView(S){
  const tid=exlBulkTeamOf(S), p=S.bulkPreview;
  return `<section class="edr-bulk">
    <div class="edr-bulk-tools">
      <div class="row edr-foot">
        <button class="btn" data-a="exlBulkExport" data-v="xlsx">엑셀 내보내기</button>
        <button class="btn" data-a="exlBulkExport" data-v="csv">CSV 내보내기</button>
      </div>
    </div>
    <p class="edr-bulk-help keep">${esc(tfull(tid))} 선수단 파일입니다. 적용한 저장은 편집됨으로 표시되며 래더에 등록할 수 없습니다.</p>
    <label class="exl-file">수정한 파일 <input type="file" data-exl-bulk-file accept=".xlsx,.csv" aria-label="수정한 선수단 파일"></label>
    ${isEdited()?edrStatus():''}
    ${p?`<section class="exl-preview edr-bulk-preview" aria-label="변경 미리보기">
      <div class="edr-bulk-top"><h3 class="edr-h">${esc(p.club)} 변경 미리보기</h3><strong>${p.errors.length?'오류 '+p.errors.length+'건':'변경 '+p.rows.length+'명'}</strong></div>
      <div class="row edr-foot">
        <button class="btn primary" data-a="exlBulkApply"${p.errors.length||!p.delta.length?' disabled':''}>이 변경 적용</button>
        <button class="btn" data-a="exlBulkCancel">취소</button>
      </div>
      ${p.errors.length?`<ul class="edr-bulk-errors">${p.errors.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:p.rows.length?
        `<div class="edr-bulk-changes">${p.rows.map(r=>`<article><h4>${esc(r.name)} <small>${esc(r.label)} · ID ${r.id}</small></h4><ul>${r.changes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></article>`).join('')}</div>`
        :'<p class="small">변경된 값이 없습니다.</p>'}
    </section>`:''}
  </section>`;
}
function exlBulkMessage(S,msg,bad=false){
  if(!exlBulkActive(S))return;
  S.msg=msg; S.bad=bad; edrRedraw();
}
Object.assign(A,{
  exlBulkTeam(v){
    const S=UI.edr, tid=Number(v);
    if(!exlBulkActive(S)||!Number.isInteger(tid)||!G.teams[tid])return;
    S.bulkTid=tid; S.bulkPreview=null; S.bulkRequest=null;
    exlBulkMessage(S,'');
  },
  async exlBulkExport(format){
    const S=UI.edr, g=G;
    if(!exlBulkActive(S)||!['csv','xlsx'].includes(format))return;
    const tid=exlBulkTeamOf(S);
    try{
      if(format==='csv'){
        exlDownload(exlCsv(exlBulkWorkbook(tid).선수),'프런트야구-선수단-'+tid+'.csv','text/csv;charset=utf-8');
        return;
      }
      const codec=await exlLoad();
      if(G!==g||!exlBulkActive(S)||tid!==exlBulkTeamOf(S))return;
      if(!codec){ exlBulkMessage(S,EXL_FALLBACK,true); return; }
      exlDownload(codec.write(exlBulkWorkbook(tid)),'프런트야구-선수단-'+tid+'.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }catch(e){ exlBulkMessage(S,e.message||'파일을 만들지 못했습니다.',true); }
  },
  exlBulkCancel(){
    const S=UI.edr;
    if(!exlBulkActive(S))return;
    S.bulkPreview=null; S.bulkRequest=null; exlBulkMessage(S,'');
  },
  exlBulkApply(){
    const S=UI.edr;
    if(!exlBulkActive(S)||S.bulkPreview?.tid!==exlBulkTeamOf(S))return;
    const r=exlBulkApply(S.bulkPreview);
    if(!r.err)S.bulkPreview=null;
    edrSay(r,`${r.n||0}명의 변경을 적용했습니다.`);
  }
});
if(typeof document!=='undefined')document.addEventListener('change',async e=>{
  const S=UI.edr, input=e.target;
  if(!input?.matches?.('[data-exl-bulk-file]')||!input.files?.[0]||!exlBulkActive(S))return;
  const file=input.files[0], g=G, tid=exlBulkTeamOf(S), request={};
  S.bulkRequest=request; S.bulkPreview=null;
  exlBulkMessage(S,'파일을 확인하고 있습니다.');
  const current=()=>G===g&&exlBulkActive(S)&&S.bulkRequest===request&&exlBulkTeamOf(S)===tid;
  try{
    if(!/\.(xlsx|csv)$/i.test(file.name))throw Error('엑셀(.xlsx) 또는 CSV 파일을 골라 주세요.');
    const {sheets}=await exlReadBundle(file);
    if(!current())return;
    const p=exlBulkPreview(sheets,tid);
    if(p.err)throw Error(p.err);
    S.bulkPreview=p;
    exlBulkMessage(S,'');
  }catch(e){ if(current())exlBulkMessage(S,e.message||'파일을 읽을 수 없습니다.',true); }
});
