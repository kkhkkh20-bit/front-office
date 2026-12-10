/* Load the workbook codec only in the spreadsheet tab; CSV is always available. */
let exlLoader;
function exlLoad(){
  if(!exlLoader)exlLoader=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='./assets/vendor/frontoffice-xlsx-v3.js';
    const done=()=>resolve(globalThis.fflate?globalThis.FrontOfficeXlsx||null:null);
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
function exlParseCsv(text){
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
    }else if(c===',')cell();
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
function exlView(S){
  const p=S.exlPreview;
  const list=items=>items.length?`<ul>${items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'';
  return `<div class="row edr-foot">
    <button class="btn" data-a="exlExport" data-v="xlsx">엑셀로 내보내기</button>
    <button class="btn" data-a="exlExport" data-v="csv">선수 CSV 내보내기</button>
    <button class="btn" data-a="exlExport" data-v="template">빈 양식 받기</button>
    ${G.excelUndo?`<button class="btn" data-a="exlUndo">되돌리기</button>`:''}
  </div>
  <div class="small muted">엑셀 또는 선수 CSV를 불러오면 변경 내용과 연봉 합계를 먼저 확인할 수 있습니다. id를 비운 행은 새 선수로 등록하고, 삭제 열에 Y를 넣은 선수는 방출합니다. 시작 전 올해·통산 기록은 엑셀 양식의 기록 시트에 입력하세요. 적용한 뒤 경기 진행이나 추가 편집 전까지 되돌릴 수 있습니다.</div>
  <label class="exl-file">엑셀 불러오기 <input type="file" data-exl-file accept=".xlsx,.csv" aria-label="엑셀 불러오기"></label>
  <div class="row edr-foot rs-save"><label class="rs-name">로스터 이름 <input type="text" maxlength="40" data-rs-title value="${esc(S.rsTitle||'')}" placeholder="예: 2026 겨울 로스터"></label><button class="btn" data-a="rsExport">로스터 파일 저장</button></div>
  <div class="small muted">로스터 파일에는 구단, 선수단, 최근 세 시즌·통산 기록, 지난 시즌 우승 구단과 첫 신인 드래프트 순서가 담깁니다. 다른 유저는 새 게임의 로스터 모드에서 이 파일로 시작할 수 있습니다.</div>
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
    let sheets;
    if(/\.csv$/i.test(file.name)){
      const bytes=await file.arrayBuffer();
      let text;
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
      catch(e){text=new TextDecoder('euc-kr').decode(bytes);}
      sheets={'선수':exlParseCsv(text)};
    }
    else if(/\.xlsx$/i.test(file.name)){
      const codec=await exlLoad();
      if(!codec)throw Error(EXL_FALLBACK);
      sheets=codec.read(new Uint8Array(await file.arrayBuffer()));
    }else throw Error('.xlsx 또는 .csv 파일을 골라 주세요.');
    if(!current())return;
    if(!['선수','구단','기록','스태프'].some(name=>Object.hasOwn(sheets,name)))throw Error('선수, 구단, 기록, 스태프 시트 중 하나가 필요합니다.');
    const p=exlPreview(sheets);
    if(p.err)throw Error(p.err);
    S.exlPreview=p;
    exlMessage(S,'');
  }catch(e){if(current())exlMessage(S,e.message||'파일을 읽을 수 없습니다.',true);}
});
