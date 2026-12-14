/* Build one league from separate contributions. Materialize each contribution
   through the normal preview before copying it, never by applying to a live save. */
function rseTeamsView(s,t){
  if(!t.step){
    const options=(t.lib||[]).map(r=>[r.id,[r.title,r.ver&&'v'+r.ver,r.author,hubDay(r.added)].filter(Boolean).join(' · ')]);
    return `<div class="rsx-columns ui-scroll">
      <section class="card rsx-entry rsc-open"><h3 class="sec">다른 로스터 선택</h3>
      <p>다른 제작자가 맡은 구단을 내 리그에 합치거나, 이전에 저장한 명단에서 필요한 구단만 가져올 수 있습니다.</p>
      <label>보관함 · ${t.y}시즌
        ${rsxSelect('data-rsc-id',[['',!t.lib?'목록 불러오는 중':options.length?'로스터를 고르세요':'같은 시즌에 저장한 명단이 없습니다'],...options],'','가져올 로스터')}</label>
      <div>${rsxFile('파일에서 열기','data-rsc-file accept=".xlsx,.zip,.fopatch"')}</div>
      <p class="small muted">엑셀·ZIP·.fopatch 중 선수단을 담은 로스터 파일을 엽니다.</p>
      ${t.loading?'<p role="status">명단과 사진을 확인하고 있습니다.</p>':''}</section>
      <aside class="card rsx-info"><h3 class="sec">구단별로 나눠 만들기</h3>
      <b>같은 시즌과 구단 번호</b><p>각자 같은 시즌의 기본 명단에서 담당할 구단을 고르세요. 구단 이름을 바꿔도 원래 구단 자리에 들어갑니다.</p>
      <b>합칠 구단만 선택</b><p>선수와 기록은 함께 옮깁니다. 스태프, 구단 정보, 사진은 따로 선택할 수 있습니다.</p>
      <b>리그 설정은 유지</b><p>시작 시즌, 지난 순위, 우승 연도와 드래프트 순서는 작업 중인 명단을 따릅니다.</p></aside>
    </div><div class="rsx-foot">${rsxBack()}</div>`;
  }
  const choices=t.choices.map(c=>`<tr><td><label><input type="checkbox" data-rsc-team="${c.id}"${t.ids.has(c.id)?' checked':''} aria-label="${esc(c.name)} 구단 가져오기">${esc(c.old)} (${c.before}명)</label></td>
    <td>${esc(c.name)}</td><td>${c.n}명</td></tr>`).join('');
  const field=(k,label)=>`<label><input type="checkbox" data-rsc-opt="${k}"${t[k]?' checked':''}>${label}</label>`;
  const plan=t.plan;
  return `<div class="rsx-columns ui-scroll"><section class="card rsx-entry">
    <h3 class="sec">${esc(t.title)} · ${t.y}시즌</h3>
    ${plan?`<p>${plan.teams.length}개 구단에서 선수 ${plan.removed}명을 빼고 ${plan.players}명을 넣습니다.</p>
      <div class="rsx-maps ui-scroll"><table class="tbl"><thead><tr><th>작업 중인 구단</th><th>적용 후</th><th>인원 변화</th></tr></thead><tbody>${plan.teams.map(c=>`<tr><td>${esc(c.old)}</td><td>${esc(t.identity?c.name:c.old)}</td><td>${c.before}명 → ${c.n}명</td></tr>`).join('')}</tbody></table></div>`
      :`<p>교체할 구단을 선택하세요. 고르지 않은 구단의 선수는 유지합니다.</p>
      <div class="rsx-maps rsc-list ui-scroll"><table class="tbl"><thead><tr><th>작업 중인 구단</th><th>가져올 구단</th><th>선수</th></tr></thead><tbody>${choices}</tbody></table></div>`}
    </section><aside class="card rsx-info rsc-options">
    ${plan?`<h3 class="sec">변경 확인</h3>
      <p>시즌·통산 기록 ${plan.records}행<br>스태프 ${plan.staff}명 · 사진과 로고 ${plan.photos}장</p>
      ${plan.errors.length?`<div class="bad"><b>오류 ${plan.errors.length}건</b>${rseErrors(plan.errors)}</div>`:'<p class="good">검사를 통과했습니다.</p>'}
      ${plan.warnings.length?`<details open><summary>확인할 점 ${plan.warnings.length}건</summary>${rseErrors(plan.warnings)}</details>`:''}
      <p class="small muted">원본 파일은 그대로 남습니다. 편집 표에서 한 번에 되돌릴 수 있습니다.</p>`
    :`<h3 class="sec">함께 가져올 항목</h3><p>선수 명단과 기록은 항상 포함됩니다.</p>
      ${field('staff','스태프 이름·능력·계약')}${field('identity','구단명·구장명·표시 연고지·색상')}${field('pictures','교체하는 항목의 사진·로고')}
      <p class="small muted">선수·스태프를 교체할 때 원래 인물의 사진도 빠집니다. 구단 로고는 구단 정보와 사진을 함께 고를 때 바뀝니다.</p>`}
    ${t.patch?'<p class="small warn">.fopatch에서 가져온 구단이 있으면 이 명단으로 시작한 게임은 래더·프런트컵에 참여할 수 없습니다.</p>':''}
    </aside></div>
    <div class="rsx-foot">${rsxBack(plan?'구단 다시 선택':'다른 명단 선택')}
    ${plan?`<button class="btn primary" data-a="rseTeamsApply"${plan.errors.length?' disabled':''}>${plan.teams.length}개 구단 교체</button>`:`<button class="btn primary" data-a="rseTeamsPlan"${t.ids.size?'':' disabled'}>변경 확인</button>`}</div>`;
}
async function rseTeamsOpen(){
  const s=UI.rse;
  if(!s?.sheets||s.saving)return;
  const t=s.tool={type:'teams',step:0,y:rsSettings(s.sheets).y,identity:true,pictures:true,staff:true,error:''};
  s.msg=''; render(); window.scrollTo(0,0);
  try{
    t.lib=(await rsLibAll()).filter(r=>r.y===t.y&&r.players).map(({bytes,...r})=>r).sort((a,b)=>b.added-a.added);
  }catch(e){ t.lib=[]; t.error='보관함을 열 수 없습니다. 파일에서 직접 열어 주세요.'; }
  if(UI.rse===s&&s.tool===t&&!t.step)render();
}
function rseTeamsReady(s,t){
  try{
    const data=t.pending, w=RS_WORLDS[t.y];
    if(!w?.j)throw Error('리그를 준비하지 못했습니다. 다시 열어 주세요.');
    const p=rsApplyData(data,w);
    if(p.errors.length)throw Error('가져올 로스터의 오류를 먼저 고쳐 주세요. '+p.errors.slice(0,3).join(' / '));
    const eligible=new Set(p.clubs.map(c=>c.tid));
    t.title=p.title||t.file;
    t.patch=!!(data.patch||p.set.origin);
    const source=hubWithPreview(p,()=>({
      sheets:rosterSetWorkbook(t.title,p.author,p.y,{studio:true,ids:true}),
      images:Object.fromEntries(Object.entries(exlImageFiles()).map(([k,v])=>[exlImageKey(k),v]))
    }));
    t.choices=rsTeamChoices(s.sheets,source.sheets).filter(r=>r.n&&eligible.has(r.id));
    if(!t.choices.length)throw Error('가져올 구단이 없습니다. 선수 명단이 있는 로스터를 열어 주세요.');
    t.source=source; t.ids=new Set(); t.step=1; t.plan=null;
  }catch(e){ t.error=e.message||'명단을 읽지 못했습니다.'; }
  t.loading=false; t.pending=null; t.wait=null; render(); window.scrollTo(0,0);
}
async function rseTeamsRead(s,t,file,id){
  const token={}; t.req=token; t.loading=true; t.error=''; t.wait=null; t.pending=null; render();
  const current=()=>UI.rse===s&&s.tool===t&&t.req===token&&UI.title&&UI.sstep==='rsedit';
  try{
    if(id){
      const rec=await rsLibGet(id);
      if(!rec)throw Error('로스터를 찾지 못했습니다.');
      file=new File([rec.bytes],rec.name);
    }
    if(!current())return;
    const data=await rsReadFile(file);
    if(!current())return;
    if(!data.sheets?.선수?.length)throw Error('선수 명단이 있는 로스터를 열어 주세요.');
    if(rsSettings(data.sheets).y!==t.y)throw Error(t.y+'시즌 로스터를 골라 주세요.');
    t.pending=data; t.file=file.name; t.wait=t.y;
    if(rsWorld(t.y).j)rseTeamsReady(s,t);
  }catch(e){ if(current()){ t.error=e.message||'명단을 읽지 못했습니다.'; t.loading=false; render(); } }
}
Object.assign(A,{
  rseTeams:rseTeamsOpen,
  rseTeamsPlan(){
    const s=UI.rse,t=s.tool;
    if(!t.ids.size||t.step!==1)return;
    try{
      const p=rsTeamPlan(s.sheets,t.source.sheets,{ids:t.ids,identity:t.identity,staff:t.staff,pictures:t.pictures,images:t.source.images,patch:t.patch,used:s.images});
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
    rseSnapMany(s,['선수','기록','스태프','구단',RS_SHEET]);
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
  if(el.matches('[data-rsc-id]')&&el.value)rseTeamsRead(s,t,null,el.value);
  if(el.matches('[data-rsc-file]')&&el.files.length)rseTeamsRead(s,t,el.files[0]);
  if(t.step!==1)return;
  if(el.matches('[data-rsc-team]')){
    const id=+el.dataset.rscTeam;
    if(el.checked)t.ids.add(id); else t.ids.delete(id);
    const btn=document.querySelector('[data-a="rseTeamsPlan"]');
    if(btn)btn.disabled=!t.ids.size;
  }
  if(el.matches('[data-rsc-opt]'))t[el.dataset.rscOpt]=el.checked;
});
