/* The library is shared across slots. Recompute a preview for the
   current save and keep the reverse delta only while the editor is open. */
const rslActive=(S,base)=>UI.edr===S&&S.v==='patch'&&!UI.title&&G===base&&S.hubTab==='lib';
function rslState(S){ return S.localRoster??={opt:{...RS_LIVE_DEFAULTS},files:null}; }
async function rslList(S){
  const s=rslState(S), base=G;
  if(s.loading)return;
  s.loading=true;
  const token={};
  s.files=await rsLibRows(s.files,token);
  s.libFailed=!!token.failed;
  s.loading=false;
  if(rslActive(S,base))edrRedraw();
}
function rslView(S){
  const s=rslState(S), p=s.preview, report=p?.report;
  if(!s.files&&!s.loading)rslList(S);
  const fields=[['players','선수 사진'],['staff','스태프·구단주 사진'],['logos','구단·리그 로고'],['clubs','리그·구단명, 구장, 색상'],['schools','학교 이름·로고'],['replace','기존 그림도 교체']];
  if(edrAllowed())fields.push(['world','해외 구단명·선수·경력'],['two','이도류·겸업'],['career','지명·수상·메이저 선호도·구단 상징'],['field','수비 기록·보조 포지션 숙련'],['mind','이전 로스터의 빈 성격 복구'],['heritage','구단 연혁·레전드·영구결번']);
  return `<div class="rsl">
    <h3 class="edr-h">내 로스터에서 가져오기</h3>
    <p>기본 선택은 사진과 로고입니다. 국내 선수단을 통째로 바꾸려면 새 게임에서 로스터 모드를 선택하세요.</p>
    ${rsLibNotice(s,'rslRetry')}
    <div class="rsl-open"><label class="rsl-input">저장한 로스터
      ${rsxSelect('data-rsl-id',[['',s.loading?'목록 불러오는 중':s.files?.length?'로스터 선택':s.libFailed?'목록 읽기 실패':'보관한 파일 없음'],...(s.files||[]).map(r=>[r.id,r.title+' · '+r.y+'시즌 · '+rsLibWhen(r,s.files)])],s.id||'','저장한 로스터 선택')}</label>
      ${rsxFile('파일에서 열기','data-rsl-file accept=".xlsx,.zip,.fopatch"')}</div>
    <div class="rsl-options">${fields.map(([k,l])=>`<label><input type="checkbox" data-rsl-opt="${k}"${s.opt[k]?' checked':''}${s.busy?' disabled':''}> ${l}</label>`).join('')}</div>
    <p class="small muted">선수는 이름과 생년월일, 스태프는 구단·보직·이름이 맞아야 합니다. 구단주는 구단과 이름을 대조합니다. 사진 ZIP은 구단주/구단명/이름.jpg 형식으로 넣으세요. 구단 정보는 구단 번호를 따릅니다.</p>
    ${s.opt.world||s.opt.two?'<p class="small">기존 선수의 계약·경기 기록·진로는 유지합니다. 같은 시즌의 새 해외 선수와 지난 기록, 진로가 없는 선수의 겸업만 추가합니다. 선수를 추가하거나 진로·기록을 고치면 에디터 사용으로 표시됩니다.</p>':''}
    ${s.opt.schools?'<p class="small">학교 시트의 학교명과 로고만 바꿉니다. 선수 출신교·지명 권역·학교 인맥은 그대로이고, 시즌이 달라도 반영합니다.</p>':''}
    ${s.opt.field?'<p class="small">시작 시즌이 같고 이름·생일이 일치하는 선수에게 과거 수비 기록을 추가합니다. 기존 숙련이 더 높으면 유지합니다.</p>':''}
    ${s.opt.career?'<p class="small">시작 시즌이 같은 파일에서 빠진 이력과 선호도만 추가합니다. 계약과 FA 연수는 유지됩니다. 에디터 사용으로 표시됩니다.</p>':''}
    ${s.opt.heritage?'<p class="small">같은 시작 연도의 로스터 게임에서 가상 구단 역사와 결번을 교체합니다. 이미 불러온 구단과 직접 지정한 결번은 유지합니다. 현역 선수가 쓰는 번호는 다음 시즌에 변경합니다.</p>':''}
    ${s.opt.mind?'<p class="small">시작 시즌과 소속·이름·생일이 같은 국내 선수 중 파일에서 비운 성격이 최초 생성값과 두 항목 이상 일치하면 일치한 항목만 보통으로 바꿉니다. 적용 대상 목록을 확인하세요. 에디터 사용으로 표시됩니다.</p>':''}
    ${s.msg?`<p role="status" class="${s.bad?'bad':'muted'}">${esc(s.msg)}</p>`:''}
    ${p?`<div class="rsl-preview">
      <h3 class="edr-h">${esc(s.name)} · 적용 미리보기</h3>
      <div class="rs-num">${[['선수 사진',report.players],['스태프 사진',report.staff],['구단주 사진',report.owners],['로고',report.logos]].map(([l,n])=>`<span><b>${n}장</b><i>${l}</i></span>`).join('')}</div>
      ${rsWorldSummary(report)}
      ${report.league?`<p>리그명 → ${esc(report.league)}</p>`:''}
      ${report.clubs.length?`<details open><summary>바뀌는 구단 ${report.clubs.length}곳</summary>${rseErrors(report.clubs)}</details>`:''}
      ${report.ovClubs?.length?`<details open><summary>바뀌는 해외 구단 ${report.ovClubs.length}곳</summary>${rseErrors(report.ovClubs)}</details>`:''}
      ${report.schools?.length?`<details open><summary>바뀌는 학교 ${report.schools.length}곳</summary>${rseErrors(report.schools)}</details>`:''}
      ${report.matched.length?`<details><summary>적용 대상 목록</summary>${rseErrors(report.matched)}</details>`:''}
      ${report.warn?.length?`<details open><summary>구단 폴더 없이 이름으로 연결한 사진 ${report.warn.length}장</summary>${rseErrors(report.warn)}</details>`:''}
      ${report.keep?`<p class="small">이미 있는 그림 ${report.keep}장 유지</p>`:''}
      ${report.skip.length?`<details><summary>건너뛴 항목 ${report.skip.length}건</summary>${rseErrors(report.skip)}</details>`:''}
      ${p.errors.length?`<div class="bad">${rseErrors(p.errors)}</div>`:''}
      ${!p.delta.length&&!p.errors.length?'<p class="small muted">현재 선택에서 달라지는 내용이 없습니다.</p>':''}
      <div class="row"><button class="btn primary" data-a="rslApply"${p.errors.length||!p.delta.length||G.live?' disabled':''}>현재 게임에 적용</button>
      <button class="btn" data-a="rslRefresh">다시 검사</button></div>
      ${G.live?'<p class="small bad">경기를 마친 뒤 적용할 수 있습니다.</p>':''}
    </div>`:''}
    ${s.undo?'<div class="row"><button class="btn" data-a="rslUndo">적용 되돌리기</button><span class="small muted">이 창을 닫거나 게임이 진행되기 전에만 되돌릴 수 있습니다.</span></div>':''}
  </div>`;
}
function rslPreview(S){
  const s=rslState(S);
  s.preview=null;
  if(!s.data)return;
  try{
    s.preview=rsLivePreview(s.data,s.opt); s.msg=''; s.bad=false;
  }catch(e){ s.msg=e.message||'파일을 확인하지 못했습니다.'; s.bad=true; }
}
async function rslRead(S,file,id='',parsed=null){
  const base=G,s=rslState(S),token={};
  const current=()=>rslActive(S,base)&&s.req===token;
  s.req=token; s.id=id; s.preview=null; s.data=null; s.busy=true; s.bad=false;
  S.msg=''; s.msg='현재 게임의 명단과 대조하고 있습니다.'; edrRedraw();
  try{
    if(id){
      const rec=await rsLibGet(id); if(!rec)throw Error('저장한 로스터를 찾지 못했습니다.');
      file=new File([rec.bytes],rec.name);
    }
    if(!file){ s.msg=''; return; }
    const data=await rsReadFile(file,parsed);
    if(!current())return;
    if(!rsLiveHasData(data))throw Error('가져올 수 있는 선수·스태프·구단·기록 정보가 없는 파일입니다.');
    s.name=data.sheets&&rsSettings(data.sheets).title||data.patch?.manifest.title||file.name;
    s.data=data; rslPreview(S);
  }catch(e){ if(current()){ s.bad=true; s.msg=e.message||'파일을 열지 못했습니다.'; } }
  finally{ if(s.req===token)s.busy=false; if(current())edrRedraw(); }
}
Object.assign(A,{
  rslRetry(){ if(UI.edr&&rslActive(UI.edr,G))return rslList(UI.edr); },
  rslRefresh(){ const S=edrSt(); rslPreview(S); edrRedraw(); },
  rslApply(){
    const S=edrSt(),s=rslState(S),p=s.preview;
    if(!rslActive(S,G)||!p||p.errors.length||!p.delta.length)return;
    const r=patchApply(p);
    if(!r.err){
      s.undo={base:G,after:exlStateKey(),delta:p.delta}; s.preview=null; s.msg=''; s.id=''; s.data=null;
      if(G.user!=null)setTeamVars(team(G.user));
    }
    edrSay(r,'선택한 항목을 현재 게임에 적용했습니다.');
  },
  rslUndo(){
    const S=edrSt(),s=rslState(S);
    if(!rslActive(S,G)||!s.undo)return;
    const r=rsLiveUndo(s.undo);
    if(!r.err){ s.undo=null; s.preview=null; if(G.user!=null)setTeamVars(team(G.user)); }
    edrSay(r,'적용하기 전 상태로 되돌렸습니다.');
  }
});
if(typeof document!=='undefined')document.addEventListener('change',e=>{
  const el=e.target,S=UI.edr;
  if(!S||!rslActive(S,G)||!el.matches)return;
  if(el.matches('[data-rsl-file]')&&el.files.length){ const file=el.files[0]; el.value=''; rslRead(S,file); }
  if(el.matches('[data-rsl-id]'))rslRead(S,null,el.value);
  if(el.matches('[data-rsl-opt]')){
    const s=rslState(S); s.opt[el.dataset.rslOpt]=el.checked;
    rslPreview(S); edrRedraw();
  }
});
