/* List-based editing uses the same workbook, history, draft and validation as table editing.
   One explicit commit creates a new local file when the source was not an editable draft. */
const rseSimpleTab=t=>['p','c','s','f','a'].includes(t);
function rseSimpleRows(s){
  const {sh,head,idx}=rseRows(s), pages=Math.max(1,Math.ceil(idx.length/RSE_PAGE));
  s.page=clamp(s.page,0,pages-1);
  const view=idx.slice(s.page*RSE_PAGE,(s.page+1)*RSE_PAGE), records=s.tab==='s',club=s.tab==='c',awards=s.tab==='a';
  const rows=view.map(i=>{
    const f=k=>exlText(sh[i]?.[head.indexOf(k)]), label=f(club?'구단명':'이름')||'이름 없음';
    const desc=s.tab==='p'?[f('구단'),f('포지션'),f('겸업 진로')==='이도류'?'이도류':'',f('등번호')&&'#'+f('등번호'),f('생년월일')]:
      club?[f('구단주')&&'구단주 '+f('구단주'),f('구장명')]:
      awards?[f('연도')&&f('연도')+'년',f('수상'),f('부문'),f('수상 구단')]:
      records?[f('구분'),f('수준')||f('리그'),f('그해 구단')||f('구단'),f('역할')]:[f('구단'),f('보직')];
    const img=!records&&!awards&&rseImg(s,f(club?'로고':'사진'));
    const detail=desc.filter(Boolean).map(esc).join(' · ');
    return `<button class="rsq-entry" data-a="rseDetail" data-v="${i}" data-rse-row="${i}">
      <span class="rsq-thumb">${img?`<img src="${esc(img)}" loading="lazy" alt="">`:esc(awards?f('연도'):records?f('구분')||'기록':label.slice(0,1))}</span>
      <span><b>${esc(label)}</b><span class="small muted">${detail}</span></span><span class="rsq-open">수정</span>
    </button>`;
  });
  return `<div class="rsq-count small muted" role="status">${idx.length?`${idx.length.toLocaleString('ko-KR')}${records||awards?'건':club?'개 구단':'명'}`:'조건에 맞는 항목이 없습니다.'}</div>
    <div class="rsq-list ui-scroll">${rows.join('')}</div>${pages>1?`<div class="row rse-pg">
    <button class="btn" data-a="rsePg" data-v="-1"${s.page?'':' disabled'}>이전</button><span>${s.page+1} / ${pages}</span>
    <button class="btn" data-a="rsePg" data-v="1"${s.page+1<pages?'':' disabled'}>다음</button></div>`:''}`;
}
function rseSimpleView(s,set){
  const stay=s.libId||s.fresh, locked=s.saving?' disabled':'';
  const addition={p:'선수',s:'기록',a:'수상'}[s.tab];
  const tabs=RSE_TABS.filter(([v])=>rseSimpleTab(v)).map(([v,l])=>`<button data-a="rseTab" data-v="${v}" class="${v===s.tab?'on':''}" aria-pressed="${v===s.tab}">${l}</button>`);
  return `<div class="row between rse-head"><h2 class="ts-h">간편 수정</h2><button class="btn" data-a="rseSimple" data-v="off">표 편집·도구</button></div>
    <div class="row between"><button class="lnk rsq-name" data-a="rseTab" data-v="m" data-rse-name>${esc(set.title||'이름 없는 로스터')} · ${set.y}시즌</button><span class="small bad" data-rse-dirty>${s.dirty?'저장 전':''}</span></div>
    <div class="rsq-actions">
      <button class="btn" data-a="rseUndo"${s.undo.length?'':' disabled'}>되돌리기</button>
      <button class="btn" data-a="rseSave"${locked}>${stay?'저장':'사본 저장'}</button>
      <button class="btn primary" data-a="rseSavePlay"${locked}>${s.saving?'저장 중…':'저장하고 시작'}</button>
    </div>
    ${s.msg?`<p class="small rse-msg${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:!stay?'<p class="small muted">원본은 그대로 두고 내 로스터에 사본으로 저장합니다.</p>':''}
    ${s.check?.errors?.length&&!s.stale?`<div class="rsq-issues ui-scroll bad">${rseErrors(s.check.errors)}</div>`:''}
    <div class="seg itabs rsq-tabs" role="group" aria-label="수정 항목">${tabs.join('')}<button data-a="rseTab" data-v="w">해외</button></div>
    ${s.tab!=='c'?`<div class="rsq-filter">
      ${s.tab==='a'?'':`<select data-rse-f="club" aria-label="구단 거르기">${['',...rseClubs(s),...(s.tab==='p'?['소속 없음']:s.tab==='f'?['무소속']:[])].map(k=>`<option value="${esc(k)}"${k===s.club?' selected':''}>${esc(k||'모든 구단')}</option>`).join('')}</select>`}
      <input type="search" data-rsq-find placeholder="${s.tab==='a'?'연도·선수·구단':'이름 찾기'}" aria-label="이름 찾기" autocomplete="off" value="${esc(s.q)}">
      ${s.tab==='f'?rseCandidateButton():addition?`<button class="btn small" data-a="rseAdd">+ ${addition} 추가</button>`:''}
    </div>`:''}
    <section class="rsq-results" data-rsq-results>${rseSimpleRows(s)}</section>
    <div class="row rsq-foot"><button class="lnk" data-a="rseSavePreview"${locked}>저장 후 미리보기</button>${hubOk()?`<button class="lnk" data-a="rsePost"${locked}>${s.hubParent?'수정본 올리기':'공유소에 올리기'}</button>`:''}</div>`;
}
Object.assign(A,{
  rseSimple(v){
    const s=UI.rse;
    if(!s?.sheets||s.saving)return;
    s.simple=v==='on';
    if(s.simple){
      if(!rseSimpleTab(s.tab))s.tab='p';
      s.groups={}; s.pos=''; s.missing=false; s.sel={}; s.q=''; s.page=0;
    }
    render(); window.scrollTo(0,0);
  },
  rseSavePlay(){ return A.rseSave('play'); }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{
    if(!e.target?.matches?.('[data-rsq-find]'))return;
    const s=UI.rse, rows=document.querySelector('[data-rsq-results]');
    if(!rows||!s?.simple||UI.sstep!=='rsedit'||s.detail||s.tool)return;
    s.q=e.target.value.trim(); s.page=0; s.sel={};
    rows.innerHTML=rseSimpleRows(s);
  });
}
function rseCandidateButton(){
  return '<button class="btn small" data-a="rseAddCandidate">+ 야인 감독 추가</button>';
}
Object.assign(A,{
  rseAddCandidate(){
    const s=UI.rse;
    if(!s||s.tab!=='f'||s.saving)return;
    const sh=rseSheet(s),head=rseHead(sh);
    rseSnap(s);
    const values={'구단':'무소속','보직':'감독 후보',[RS_SLOT]:'candidate','이름':'새 감독','스태프 나이':50,'남은 계약(년)':0};
    sh.splice(1,0,head.map(k=>values[k]??''));
    s.sel={};s.q='';s.sort=null;s.page=0;s.missing=false;s.club='무소속';
    (s.groups??={}).f='mgr';
    rseTouched(s);s.msg='새 게임의 감독 선임 명단에 추가합니다. 후보의 이름과 경력, 성향을 입력해 주세요.';s.bad=false;
    A.rseDetail('1');
  },
  rseDropCandidate(){
    const s=UI.rse;
    if(!s||s.tab!=='f'||!s.detail||s.saving)return;
    const sh=rseSheet(s);
    if(sh[s.detail]?.[rseHead(sh).indexOf(RS_SLOT)]!=='candidate')return;
    rseSnap(s);sh.splice(s.detail,1);
    s.sel={};s.detail=0;rseTouched(s);s.bad=false;s.msg='후보를 삭제했습니다. 되돌리기로 복구할 수 있습니다.';
    render();
  }
});
function rsMlbText(p){
  const v=p.mlb??p.rsMlb;
  return v+' / 100'+(ovsBeen(p)?' · 해외 경력':postTradeRisk(p)===2?' · 해외 도전 우선':v>=70?' · 높음':v<35?' · 낮음':'');
}

function rseAwardBar(s){
  return `<div class="row rse-bar">
    <input data-rse-f="q" value="${esc(s.q)}" placeholder="연도·이름·구단 찾기" aria-label="수상 기록 찾기" autocomplete="off">
    <button class="btn small" data-a="rseAdd">수상 추가</button>
    <span class="rse-bulk"><button class="btn small" data-a="rseDel"${rseSelected(s).length?'':' disabled'}>선택 삭제</button><span class="small muted" data-rse-n></span></span>
    <p class="small muted">시작 전 시즌만 기록합니다. MVP는 부문을 비우세요. 선수 이름과 생일이 같으면 개인 이력에도 표시합니다.</p>
  </div>`;
}
A.rseAwardAdd=function(k){
  const s=UI.rse;
  if(!s||s.tab!=='p'||!s.detail||s.saving)return;
  const players=rseSheet(s), row=players[s.detail], h=rseHead(players), get=key=>exlText(row[h.indexOf(key)]);
  const pos=rsInPos(get('포지션'));
  const fields={'연도':rsSettings(s.sheets).y-1,'수상':k==='mvp'?'MVP':'골든글러브',
    '이름':get('이름'),'생년월일':get('생년월일'),'수상 구단':get('구단')==='소속 없음'?'':get('구단'),
    '부문':k==='mvp'?'':['SP','RP','P'].includes(pos)?'투수':['LF','RF','CF'].includes(pos)?'외야수':POSK[pos]||''};
  if(s.simple){ s.fromPlayer=s.detail; s.tab='a'; }
  else{ s.detail=0;s.tab='a';s.q='';s.page=0;s.sort=null;s.sel={};s.club=''; }
  const a=s.sheets.수상??=[RS_MEDAL_HEADERS.slice()];
  rseSnap(s);a.splice(1,0,a[0].map(k=>fields[k]||''));
  rseTouched(s);
  if(s.simple){ A.rseDetail('1'); return; }
  s.msg='맨 위에 수상을 추가했습니다. 연도와 당시 구단, 부문을 확인해 주세요.';s.bad=false;render();rseScrollTo(1,true);
};
