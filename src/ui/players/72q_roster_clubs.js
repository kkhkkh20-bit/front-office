/* Build one league from separate contributions. Materialize each contribution
   through the normal preview before copying it, never by applying to a live save. */
function rseTeamsView(s,t){
  if(!t.step){
    const options=(t.lib||[]).map(r=>[r.id,[r.title,r.ver&&'v'+r.ver,r.author,hubDay(r.added)].filter(Boolean).join(' · ')]);
    const clubs=[...rsTeamRows(s.sheets).values()].map(c=>[String(c.id),c.name]);
    return `<div class="rsx-columns ui-scroll">
      <section class="card rsx-entry rsc-open"><h3 class="sec">다른 로스터에서 구단 가져오기</h3>
      <p>같은 시즌, 같은 구단 번호로 만든 명단을 합칩니다. 구단 이름을 바꿔도 원래 구단 자리에 들어갑니다.</p>
      ${rsLibNotice(t,'rseTeamsRetry')}
      <label>보관함 · ${t.y}시즌
        ${rsxSelect('data-rsc-id',[['',!t.lib?'목록 불러오는 중':options.length?'로스터를 고르세요':t.libFailed?'목록 읽기 실패':'같은 시즌에 저장한 명단이 없습니다'],...options],'','가져올 로스터')}</label>
      <div>${rsxFile('파일에서 열기','data-rsc-file multiple accept=".xlsx,.zip,.fopatch"')}</div>
      <p class="small muted">엑셀·ZIP·.fopatch 파일을 여러 개 고를 수 있습니다. 구단마다 사용할 파일을 하나씩 확인하세요.</p>
      <p>지난 순위, 우승 기록과 지명 순서는 작업 중인 명단을 따릅니다.</p>
      ${t.loading?`<p role="status">${esc(t.progress||'명단과 사진을 확인하고 있습니다.')}</p>`:''}</section>
      <aside class="card rsx-info"><h3 class="sec">담당 구단만 내보내기</h3>
      <p>작업한 구단의 모든 선수와 기록, 구단 정보를 한 파일에 담습니다. 다른 구단의 명단과 리그 설정은 빠집니다.</p>
      <label>담당 구단 ${rsxSelect('data-rsc-out'+(t.writing?' disabled':''),[['','구단 선택'],...clubs],t.out,'내보낼 담당 구단')}</label>
      <div class="row">
        <label class="rsx-shown"><input type="checkbox" data-rsc-export="staff"${t.sendStaff?' checked':''}${t.writing?' disabled':''}>스태프 포함</label>
        <label class="rsx-shown"><input type="checkbox" data-rsc-export="pictures"${t.sendPictures?' checked':''}${t.writing?' disabled':''}>사진·로고 포함</label>
      </div>
      <div><button class="btn" data-a="rseTeamsExport"${!t.out||t.writing||t.loading?' disabled':''}>담당 구단 파일 받기</button></div>
      <p class="small muted" role="status" data-rsc-saved>${esc(t.saved||'공유 권한이 있는 자료만 포함하세요. 받은 분은 ‘파일에서 열기’로 합칠 수 있습니다.')}</p></aside>
    </div><div class="rsx-foot">${rsxBack()}</div>`;
  }
  const multi=t.sources.length>1, choices=t.choices.map(c=>{
    if(!multi)return `<tr><td><label><input type="checkbox" data-rsc-team="${c.id}"${t.ids.has(c.id)?' checked':''} aria-label="${esc(c.name)} 구단 가져오기">${esc(c.old)} (${c.before}명)</label></td>
      <td>${esc(c.name)}</td><td>${c.n}명</td></tr>`;
    const opts=[['','기존 유지']];
    t.sources.forEach((source,i)=>{
      const incoming=source.choices.find(r=>r.id===c.id);
      if(incoming)opts.push([String(i),`${i+1}. ${incoming.name} · ${incoming.n}명 · ${source.file}`]);
    });
    return `<tr><td>${esc(c.old)} (${c.before}명)</td>
      <td>${rsxSelect('data-rsc-source="'+c.id+'"',opts,t.from.get(c.id)??'',c.old+'에 가져올 파일')}</td></tr>`;
  }).join('');
  const field=(k,label)=>`<label><input type="checkbox" data-rsc-opt="${k}"${t[k]?' checked':''}>${label}</label>`;
  const plan=t.plan;
  return `<div class="rsx-columns ui-scroll"><section class="card rsx-entry">
    <h3 class="sec">${esc(t.title)} · ${t.y}시즌</h3>
    ${plan?`<p>${plan.teams.length}개 구단에서 선수 ${plan.removed}명을 빼고 ${plan.players}명을 넣습니다.</p>
      <div class="rsx-maps ui-scroll"><table class="tbl"><thead><tr><th>작업 중인 구단</th><th>적용 후</th><th>인원 변화</th></tr></thead><tbody>${plan.teams.map(c=>`<tr><td>${esc(c.old)}</td><td>${esc(t.identity?c.name:c.old)}${multi?`<div class="small muted">${esc(c.file)}</div>`:''}</td><td>${c.before}명 → ${c.n}명</td></tr>`).join('')}</tbody></table></div>`
      :`<p>${multi?'구단마다 가져올 파일을 고르세요.':'교체할 구단을 선택하세요.'} 고르지 않은 구단의 선수는 유지합니다.</p>
      <div class="rsx-maps rsc-list ui-scroll"><table class="tbl${multi?' rsc-multi':''}"><thead><tr><th>작업 중인 구단</th>${multi?'<th>가져올 구단 · 파일</th>':'<th>가져올 구단</th><th>선수</th>'}</tr></thead><tbody>${choices}</tbody></table></div>`}
    </section><aside class="card rsx-info rsc-options">
    ${plan?`<h3 class="sec">변경 확인</h3>
      <p>시즌·통산 기록 ${plan.records}행<br>스태프 ${plan.staff}명 · 사진과 로고 ${plan.photos}장</p>
      ${plan.errors.length?`<div class="bad"><b>오류 ${plan.errors.length}건</b>${rseErrors(plan.errors)}</div>`:'<p class="good">검사를 통과했습니다.</p>'}
      ${plan.warnings.length?`<details open><summary>확인할 점 ${plan.warnings.length}건</summary>${rseErrors(plan.warnings)}</details>`:''}
      <p class="small muted">원본 파일은 그대로 남습니다. 편집 표에서 한 번에 되돌릴 수 있습니다.</p>`
    :`${multi?`<div class="rsc-sources"><h3 class="sec">선택한 파일</h3>${t.sources.map((src,i)=>`<p><b>${i+1}. ${esc(src.file)}</b><br>${esc(src.title)}${src.patch?' · 패치':''}</p>`).join('')}</div>`:''}
      <h3 class="sec">함께 가져올 항목</h3><p>선수 명단과 기록은 항상 포함됩니다.</p>
      ${field('staff','스태프 이름·능력·계약')}${field('identity','구단명·구장명·표시 연고지·색상')}${field('pictures','교체하는 항목의 사진·로고')}
      <p class="small muted">교체된 인물의 원래 사진은 빠집니다. 파일에 없는 스태프 보직은 유지합니다. 구단 로고를 바꾸려면 구단 정보와 사진을 함께 고르세요.</p>`}
    ${t.patch?'<p class="small warn">.fopatch에서 가져온 구단이 있으면 이 명단으로 시작한 게임은 래더·프런트컵에 참여할 수 없습니다.</p>':''}
    </aside></div>
    <div class="rsx-foot">${rsxBack(plan?'구단 다시 선택':'다른 명단 선택')}
    ${plan?`<button class="btn primary" data-a="rseTeamsApply"${plan.errors.length?' disabled':''}>${plan.teams.length}개 구단 교체</button>`:`<button class="btn primary" data-a="rseTeamsPlan"${t.ids.size?'':' disabled'}>변경 확인</button>`}</div>`;
}
async function rseTeamsOpen(){
  const s=UI.rse;
  if(!s?.sheets||s.saving)return;
  const current=[...rsTeamRows(s.sheets).values()].find(c=>c.name===s.club);
  const t=s.tool={type:'teams',step:0,y:rsSettings(s.sheets).y,identity:true,pictures:true,staff:true,error:'',
    out:current?String(current.id):'',sendStaff:true,sendPictures:false};
  s.msg=''; render(); window.scrollTo(0,0);
  await rseTeamsList(s,t);
}
async function rseTeamsList(s,t){
  if(t.libLoading)return;
  t.libLoading=true;
  const token={};
  const rows=await rsLibRows(t.lib||UI.rs?.lib,token);
  if(UI.rse!==s||s.tool!==t)return;
  t.libLoading=false; t.libFailed=!!token.failed;
  t.lib=rows.filter(r=>r.y===t.y&&r.players);
  if(!t.step&&!t.loading)render();
}
// Keep the normalized sheets, not the preview worlds. Each source can use
// the same photo filenames and club aliases for completely different people.
function rseTeamSource(s,data,w,file){
  if(!data.sheets?.선수?.length)throw Error('선수 명단이 있는 로스터를 열어 주세요.');
  const y=rsSettings(s.sheets).y;
  const set=rsSettings(data.sheets);
  if(set.y!==y)throw Error(y+'시즌 로스터를 골라 주세요.');
  const p=rsApplyData(data,w);
  if(p.errors.length)throw Error('가져올 로스터의 오류를 먼저 고쳐 주세요. '+p.errors.slice(0,3).join(' / '));
  const eligible=new Set(p.clubs.map(c=>c.tid)), title=p.title||file;
  const source=hubWithPreview(p,()=>({
    title,file,patch:!!(data.patch||p.set.origin),part:set.kv?.get(RS_PART_ID),
    sheets:rosterSetWorkbook(title,p.author,p.y,{studio:true,ids:true,seasonOnly:p.seasonOnly}),
    images:Object.fromEntries(Object.entries(exlImageFiles()).map(([k,v])=>[exlImageKey(k),v]))
  }));
  source.sheets.스태프=rsTeamStaffInput(data.sheets,source.sheets,data.patch);
  // Ten single-club contributions otherwise hold ten complete player and
  // history tables. Keep the other club names for historical references only.
  const names=new Set(p.clubs.map(c=>c.name));
  for(const k of ['선수','기록','스태프']){
    const rows=source.sheets[k], team=rows[0].indexOf('구단');
    source.sheets[k]=rows.filter((r,i)=>!i||names.has(exlText(r[team])));
  }
  source.choices=rsTeamChoices(s.sheets,source.sheets).filter(r=>r.n&&eligible.has(r.id));
  if(!source.choices.length)throw Error('가져올 구단이 없습니다. 선수 명단이 있는 로스터를 열어 주세요.');
  return source;
}
const rseTeamsCurrent=(s,t,req)=>UI.rse===s&&s.tool===t&&t.req===req&&UI.title&&UI.sstep==='rsedit';
async function rseTeamsReady(s,t){
  const files=t.pending, token=t.req, w=RS_WORLDS[t.y];
  t.pending=null; t.wait=null;
  if(!files)return;
  const sources=[], choices=new Map();
  let fileName='';
  try{
    if(!w?.j)throw Error('리그를 준비하지 못했습니다. 다시 열어 주세요.');
    for(const file of files){
      fileName=file.name;
      if(files.length>1){
        t.progress=(sources.length+1)+' / '+files.length+' · '+fileName+' 확인 중';
        render();
      }
      const data=await rsReadFile(file);
      if(!rseTeamsCurrent(s,t,token))return;
      const part=rseTeamSource(s,data,w,fileName);
      for(const c of part.choices)if(!choices.has(c.id))choices.set(c.id,c);
      sources.push(part);
    }
    t.sources=sources; t.choices=[...choices.values()].sort((a,b)=>a.id-b.id);
    t.ids=new Set(); t.from=new Map(); t.step=1; t.plan=null;
    // Only a deliberately exported team can suggest a slot. A whole league
    // never preselects all clubs. Two contributions to one slot need a choice.
    for(const c of t.choices){
      const marked=sources.filter(src=>src.part===String(c.id)&&src.choices.some(r=>r.id===c.id));
      if(marked.length===1){ t.from.set(c.id,String(sources.indexOf(marked[0]))); t.ids.add(c.id); }
    }
    t.title=sources.length===1?sources[0].title:'로스터 '+sources.length+'개';
    t.patch=sources.some(src=>src.patch);
  }catch(e){
    if(!rseTeamsCurrent(s,t,token))return;
    t.error=(fileName?fileName+' · ':'')+(e.message||'명단을 읽지 못했습니다.');
  }
  t.loading=false; t.progress=''; render(); window.scrollTo(0,0);
}
async function rseTeamsRead(s,t,files,id){
  const token={}; t.req=token; t.loading=true; t.progress=''; t.error=''; t.wait=null; t.pending=null; render();
  try{
    if(id){
      const rec=await rsLibGet(id);
      if(!rec)throw Error('로스터를 찾지 못했습니다.');
      files=[new File([rec.bytes],rec.name)];
    }
    if(!rseTeamsCurrent(s,t,token))return;
    const limit=rsTeamRows(s.sheets).size;
    if(!files?.length||files.length>limit)throw Error('구단 수에 맞춰 한 번에 '+limit+'개까지 선택하세요.');
    if(files.length>1&&files.reduce((n,f)=>n+f.size,0)>EXL_ZIP_MAX)throw Error('파일 합계가 200MB를 넘습니다. 구단을 나눠서 가져오세요.');
    t.pending=files; t.wait=t.y;
    const w=rsWorld(t.y);
    if(w.j||w.err)await rseTeamsReady(s,t);
  }catch(e){ if(rseTeamsCurrent(s,t,token)){ t.error=e.message||'명단을 읽지 못했습니다.'; t.loading=false; render(); } }
}
Object.assign(A,{
  rseTeams:rseTeamsOpen,
  rseTeamsRetry(){
    const s=UI.rse,t=s?.tool;
    if(t?.type==='teams'&&!t.step&&!t.loading)return rseTeamsList(s,t);
  },
  async rseTeamsExport(){
    const s=UI.rse,t=s?.tool;
    if(t?.type!=='teams'||t.step||t.writing||t.loading||!t.out)return;
    const id=+t.out;
    t.writing=true; t.error=''; t.saved='파일을 확인하고 있습니다.'; render();
    try{
      const sheets=rsTeamExtract(s.sheets,id,{staff:t.sendStaff,pictures:t.sendPictures});
      const part={sheets,images:s.images};
      const w=rsWorld(t.y);
      if(!w.j)throw Error('리그를 준비하고 있습니다. 잠시 뒤 다시 눌러 주세요.');
      const p=rsApplyData({sheets,images:rseImageMap(part)},w);
      if(p.errors.length)throw Error(p.errors.slice(0,3).join(' / '));
      const codec=await exlLoad();
      if(!codec)throw Error('엑셀 도구를 불러오지 못했습니다.');
      const {bytes,zip}=await rseFileBytes(part,codec);
      if(UI.rse!==s||s.tool!==t||t.step||t.loading)return;
      const name=rseFileName(part,zip);
      exlDownload(bytes,name,zip?'application/zip':RSE_XLSX);
      t.saved=name+' · 선수 '+(sheets.선수.length-1)+'명 · 기록 '+(sheets.기록.length-1)+'행 · 스태프 '+(sheets.스태프.length-1)+'명';
    }catch(e){ t.error=e.message||'구단 파일을 만들지 못했습니다.'; t.saved=''; }
    finally{ t.writing=false; if(UI.rse===s&&s.tool===t&&!t.step)render(); }
  },
  rseTeamsPlan(){
    const s=UI.rse,t=s.tool;
    if(!t.ids.size||t.step!==1)return;
    try{
      const inputs=t.sources.map((src,i)=>({...src,
        file:t.sources.length===1?src.file:(i+1)+'. '+src.file,
        ids:[...t.ids].filter(id=>t.sources.length===1||t.from.get(id)===String(i))}));
      const p=rsTeamBundle(s.sheets,inputs,{identity:t.identity,staff:t.staff,pictures:t.pictures,used:s.images});
      if(p.teams.length!==t.ids.size&&!p.errors.length)throw Error('선택한 구단의 원본 파일을 다시 확인해 주세요.');
      if(p.sheets){
        const check=rseCheckOf(rsApplyData({sheets:p.sheets,images:rseImageMap({images:{...s.images,...p.images}})},RS_WORLDS[t.y]));
        p.errors.push(...check.errors); p.warnings.push(...check.warnings); p.check=check;
      }
      t.plan=p; t.step=2; t.error='';
    }catch(e){ t.error=e.message||'교체할 명단을 확인하지 못했습니다.'; }
    render(); window.scrollTo(0,0);
  },
  rseTeamsApply(){
    const s=UI.rse,t=s.tool,p=t.plan;
    if(t.step!==2||!p?.sheets||p.errors.length)return;
    if(!confirm(p.teams.map(c=>c.old).join(', ')+'의 기존 선수 '+p.removed+'명과 기록을 교체할까요?'))return;
    rseSnapMany(s,['선수','기록','스태프','구단','수비기록','구단연혁','구단인물',RS_SHEET]);
    // All bundle paths are newly allocated. Undo can release these blobs
    // without touching the images still needed by previous snapshots.
    s.undo[s.undo.length-1].addedImages=Object.keys(p.images);
    s.sheets=p.sheets; Object.assign(s.images,p.images);
    s.tab='p'; s.groups.p='base'; s.page=0; s.sort=null; s.sel={}; s.q=''; s.pos=''; s.missing=false; s.move='';
    s.club=p.teams.length===1?(t.identity?p.teams[0].name:p.teams[0].old):'';
    rseTouched(s); s.check=p.check; s.stale=false; s.bad=false;
    s.msg=p.teams.length+'개 구단 · 선수 '+p.players+'명 · 기록 '+p.records+'행을 가져왔습니다.';
    rseToolClose(s); render();
  }
});
if(typeof document!=='undefined')document.addEventListener('change',e=>{
  const s=UI.rse,t=s?.tool,el=e.target;
  if(!UI.title||UI.sstep!=='rsedit'||t?.type!=='teams'||!el.matches)return;
  if(el.matches('[data-rsc-out],[data-rsc-export]')){
    if(el.matches('[data-rsc-out]'))t.out=el.value;
    else if(el.dataset.rscExport==='staff')t.sendStaff=el.checked;
    else t.sendPictures=el.checked;
    t.saved=''; t.error=''; render(); return;
  }
  if(el.matches('[data-rsc-id]')&&el.value)rseTeamsRead(s,t,null,el.value);
  if(el.matches('[data-rsc-file]')&&el.files.length)rseTeamsRead(s,t,[...el.files]);
  if(t.step!==1)return;
  if(el.matches('[data-rsc-team],[data-rsc-source]')){
    const multi=el.matches('[data-rsc-source]'), id=+(multi?el.dataset.rscSource:el.dataset.rscTeam);
    if(multi)t.from.set(id,el.value);
    if(multi?el.value!=='':el.checked)t.ids.add(id); else t.ids.delete(id);
    const btn=document.querySelector('[data-a="rseTeamsPlan"]');
    if(btn)btn.disabled=!t.ids.size;
  }
  if(el.matches('[data-rsc-opt]'))t[el.dataset.rscOpt]=el.checked;
});
