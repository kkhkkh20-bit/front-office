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
  return `<div class="row between rse-head"><h2 class="ts-h">간편 수정</h2><div class="row"><button class="btn small" data-a="rseWork">제작 도우미</button><button class="btn small" data-a="rseSimple" data-v="off">표 편집·도구</button></div></div>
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

/* Defer the league-wide sample pass until this panel is opened. Compute
   with the same import function, on copies, and never refresh chosen
   values silently when the player, the year, or the sheet changes. */
function rseRecentBox(){
  return '<details data-rse-recent class="rse-recent"><summary>최근 3년 성적으로 계산</summary><div data-rse-compare></div></details>';
}
function rseRecentValues(s){
  const P=s.sheets.선수, i=s.detail, h=rseHead(P), row=P[i], get=k=>exlText(row[h.indexOf(k)]);
  const pos=rsInPos(get('포지션')), isP=['SP','RP','P'].includes(pos), y=rsSettings(s.sheets).y;
  if(!pos||!get('이름')||!get('구단'))return {msg:'이름과 소속 구단, 포지션을 먼저 정해 주세요.'};
  const source=rsRatingSource(P,s.sheets.기록,y), lines=source(row,isP);
  if(!lines.length)return {msg:`${y-3}~${y-1}년 ${isP?'등판':'타격'} 기록이 없습니다. 아래 시즌 기록에서 이름·구단·생년월일을 확인하거나 기록을 추가하세요.`};
  const main=(isP?RS_AUTO_P:RS_AUTO_B).map(k=>EDR_RL[k]);
  const left=[exlRxLabel('vl'),exlRxLabel('vr')], parts=isP?[]:[exlRxLabel('bab','BABIP'),exlRxLabel('avk','삼진 회피')];
  const keys=main.concat(left,parts);
  const tmp=[h.slice(),row.slice()];
  for(const k of keys)if(h.includes(k))tmp[1][h.indexOf(k)]='';
  tmp[1][h.indexOf('포지션')]=pos;
  const result=rsAutoRatings(tmp,null,y,()=>lines);
  const choices=[];
  for(const label of keys){
    const c=h.indexOf(label), value=tmp[1][tmp[0].indexOf(label)];
    if(c<0||!Number.isFinite(value)||left.includes(label)&&!result.match||rseLocked(s,label,c,row,h))continue;
    const current=get(label), same=current!==''&&+current===value;
    choices.push({label:label.replace(/^세부 /,''),c,value,current,same});
  }
  return {i,y,isP,choices,lines:rsRatingBreakdown(lines),rev:s.revision||0};
}
function rseRecentHtml(a){
  if(a.msg)return `<p class="small muted">${esc(a.msg)}</p>`;
  const {isP,lines,choices}=a;
  // Apportion tenths so ordinary rounded percentages still add to 100.
  const shares=lines.map(t=>Math.floor(1000*t.share)), fractions=lines.map((t,i)=>({i,f:t.share*1000-shares[i]}));
  if(lines.some(t=>t.units))for(const {i} of fractions.sort((a,b)=>b.f-a.f).slice(0,1000-shares.reduce((a,b)=>a+b,0)))shares[i]++;
  const rows=lines.map((t,i)=>{
    const label=t.y?t.y+' '+t.lvl:'1군 통산';
    const size=isP?Math.floor(t.outs/3)+(t.outs%3?'.'+(t.outs%3):'')+'이닝':t.n+'타석';
    const rate=t.rate==null?'—':t.rate.toFixed(isP?2:3).replace(/^0\./,'.');
    const share=t.share>0&&!shares[i]?'&lt;0.1%':shares[i]/10+'%';
    return `<div><span>${label}</span><span>${size}</span><span>${rate}</span><b>${share}</b></div>`;
  }).join('');
  const changed=choices.filter(v=>!v.same);
  const checks=choices.map(t=>`<label class="${t.same?'muted':''}"><input type="checkbox" data-rse-grade="${t.c}"${t.same?' disabled':!t.current?' checked':''}>
      <span>${esc(t.label)}</span><span>${esc(t.current||'빈칸')} → <b>${t.value}</b></span></label>`).join('');
  return `<div class="rse-recent-report">
      <div>
        <div class="rse-recent-years small"><div class="muted"><span>시즌</span><span>${isP?'이닝':'타석'}</span><span>${isP?'ERA':'타율'}</span><span>표본 비중</span></div>${rows}</div>
        <p class="small muted">${a.y-1}년 50% · ${a.y-2}년 30% · ${a.y-3}년 20%. ${isP?'상대 타자 수':'타석 수'}를 곱하고 퓨처스는 42%로 줄여 표본 비중을 구합니다. 항목별로 기록이 적을수록 포지션 평균에 가까워집니다.</p>
        ${lines.some(t=>!t.y)?'<p class="small muted">연도별 1군 기록이 없어 통산 중 일부만 참고했습니다.</p>':''}
      </div>
      <div>
        <p class="small">현재 → 추천 <span class="muted">20~80 기준 · 국내 기록만 반영</span></p>
        <div class="rse-recent-checks small">${checks}</div>
        ${changed.length?`<p class="small muted">선택한 값만 바뀝니다. ${choices.some(q=>q.label==='BABIP')?'표시 컨택에는 BABIP와 삼진 회피도 쓰입니다. ':''}잠재력·성격·특성은 유지합니다.</p>
          <div class="row between"><button type="button" class="btn small" data-a="rseRecentAll">전체 선택</button><button type="button" class="btn small primary" data-a="rseRecentApply">선택 적용</button></div>`:'<p class="small muted">현재 능력치가 추천값과 같습니다.</p>'}
      </div>
    </div>`;
}
function rseRecentCount(el){
  const checks=el.querySelectorAll('[data-rse-grade]:enabled'), n=el.querySelectorAll('[data-rse-grade]:checked').length;
  const btn=el.querySelector('[data-a="rseRecentApply"]');
  if(!btn)return;
  el.querySelector('[data-a="rseRecentAll"]').textContent=n===checks.length?'전체 해제':'전체 선택';
  btn.disabled=!n; btn.textContent=n?n+'개 적용':'선택 적용';
}
if(typeof document!=='undefined'){
  document.addEventListener('toggle',e=>{
    const el=e.target,s=UI.rse;
    if(!el.matches?.('[data-rse-recent]')||!el.isConnected||!el.open||s?.tab!=='p'||!s.detail)return;
    const a=rseRecentValues(s);
    el.rseReport=a;
    el.querySelector('[data-rse-compare]').innerHTML=rseRecentHtml(a);
    rseRecentCount(el);
  },true);
  document.addEventListener('change',e=>{
    if(e.target.matches?.('[data-rse-grade]'))rseRecentCount(e.target.closest('[data-rse-recent]'));
  });
}
Object.assign(A,{
  rseRecentAll(){
    const el=document.querySelector('[data-rse-recent][open]'); if(!el)return;
    const on=!!el.querySelector('[data-rse-grade]:enabled:not(:checked)');
    for(const t of el.querySelectorAll('[data-rse-grade]:enabled'))t.checked=on;
    rseRecentCount(el);
  },
  rseRecentApply(){
    const el=document.querySelector('[data-rse-recent][open]'), a=el?.rseReport, s=UI.rse;
    if(!a?.choices||s?.tab!=='p'||s.saving||s.detail!==a.i||a.rev!==(s.revision||0))return;
    const selected=a.choices.filter(t=>!t.same&&el.querySelector('[data-rse-grade="'+t.c+'"]:checked'));
    if(!selected.length)return;
    const P=s.sheets.선수, row=P[a.i], h=rseHead(P), f=k=>exlText(row[h.indexOf(k)]);
    const key=JSON.stringify([f('이름'),exlDate(f('생년월일'))]);
    s.undo.push({k:'선수',t:'p',i:a.i,traitRow:row.slice(),previousAuto:{...s.autoOff}});
    if(s.undo.length>RSE_UNDO)s.undo.shift();
    for(const t of selected){
      row[t.c]=t.value;
      (s.autoOff??={})[key+'|'+h[t.c]]=1;
    }
    rseTouched(s);s.msg=f('이름')+' 선수의 능력치 '+selected.length+'개를 적용했습니다. 목록에서 되돌릴 수 있습니다.';
    render();
  }
});

// One local workbook throughout. Readiness is advisory, never a requirement to start.
function rseWorkView(s,set){
  const clubs=rseClubs(s), club=clubs.includes(s.club)?s.club:'';
  const P=s.sheets.선수, h=rseHead(P), source=rsRatingSource(P,s.sheets.기록,set.y);
  const lists={photo:[],record:[],staff:[]};
  let n=0, staff=0;
  for(const [i,row] of P.entries()){
    if(!i||!row)continue;
    const get=k=>exlText(row[h.indexOf(k)]);
    if(club&&get('구단')!==club)continue;
    n++;
    const pos=get('포지션'), label=[get('이름')||'이름 없음',pos,get('구단'),get('생년월일')].filter(Boolean).join(' · ');
    if(!rseImg(s,get('사진')))lists.photo.push([i,label]);
    if(!source(row,['SP','RP','P'].includes(rsInPos(pos))).length)lists.record.push([i,label]);
  }
  const F=s.sheets.스태프||[], fh=rseHead(F);
  for(const [i,row] of F.entries()){
    if(!i||!row)continue;
    const get=k=>exlText(row[fh.indexOf(k)]);
    if(!get('이름')||club&&get('구단')!==club)continue;
    staff++;
    if(!rseImg(s,get('사진')))lists.staff.push([i,[get('이름'),get('보직'),get('구단')].filter(Boolean).join(' · ')]);
  }
  const btn=(a,t,v='',primary=false)=>`<button class="btn${primary?' primary':''}" data-a="${a}" data-v="${esc(v)}"${s.saving?' disabled':''}>${esc(t)}</button>`;
  const card=(k,title,total)=>{
    const rows=lists[k], done=total-rows.length;
    return `<details class="rsw-gap" data-gap="${k}"><summary>${title} <b>${done} / ${total}</b>
      <progress max="${total||1}" value="${done}" aria-label="${title}"></progress>${rows.length?'미등록 '+rows.length+'명 보기':total?'등록 완료':'대상 없음'}</summary>
      <div class="ui-scroll">${rows.map(([i,label])=>`<button class="lnk" data-a="rseWorkRow" data-rsw-gap="${k}" data-v="${k==='staff'?'f':'p'}${i}">${esc(label)}</button>`).join('')}</div></details>`;
  };
  const ref=s.hubParent, c=!s.stale&&s.check;
  const field=(key,label,len)=>`<label>${label}<input data-rsw-meta="${key}" maxlength="${len}" value="${esc(set[key]||'')}"></label>`;
  return `<div class="row between"><h2 class="ts-h">제작 도우미</h2><button class="btn small" data-a="rseUndo"${s.undo.length&&!s.saving?'':' disabled'}>되돌리기</button><span class="small" data-rse-dirty>${s.dirty?'저장 전':''}</span></div>
    <div class="rsw-body ui-scroll">
      <section class="card"><div class="row between"><b>1. 작업할 구단</b>
      <select data-rsw-team aria-label="작업할 구단">${['',...clubs].map(v=>`<option value="${esc(v)}"${club===v?' selected':''}>${esc(v||'전체 구단')}</option>`).join('')}</select></div>
      <p class="small muted">${set.y}시즌 · 선수 ${n}명 · 스태프 ${staff}명. 구단을 골라도 저장할 때는 전체 리그가 포함됩니다.</p>
      <div class="row">${btn('rseWorkList','선수 수정','p',true)}${btn('rseWorkList','구단·로고','c')}${btn('rseWorkList','스태프','f')}${btn('rseWorkList','기록','s')}</div></section>
      <section class="card"><b>2. 자료 채우기</b>
      <p class="small muted">항목을 펼치면 미등록 명단이 나옵니다. 시즌 기록은 ${set.y-3}~${set.y-1}년 주 포지션 기준이며 신인은 비워도 됩니다.</p>
      <div class="rsw-cards">${card('photo','선수 사진',n)}${card('record','시즌 기록',n)}${card('staff','스태프 사진',staff)}</div>
      <div class="row">${btn('rseAi','AI로 자료 정리')}${btn('rseTable','표 붙여넣기')}${btn('rsePictures','사진 일괄 연결')}${btn('rseTeams','구단별 명단 합치기')}</div></section>
      <section class="card"><div class="row between"><b>3. 저장 및 공유</b>${btn('rseCheck','전체 검사')}</div>
      ${ref?`<p class="small">원본 · ${esc(ref.title)} ${esc(ref.author||'')}</p>`:''}
      <div class="rsw-fields">${field('title','로스터 이름',40)}${field('author','제작자',40)}${field('ver','버전',20)}</div>
      <label>설명 및 변경 사항<textarea rows="2" maxlength="300" data-rsw-meta="desc" placeholder="담당 구단과 바꾼 내용, 자료 출처를 적어 주세요.">${esc(set.desc||'')}</textarea></label>
      <p class="small muted">저장은 내 로스터에만 반영됩니다. 공유할 때는 사용 권한이 있는 자료만 넣어 주세요.</p>
      ${c?`<div data-rse-audit role="status">${c.errors.length?`<div class="bad">오류 ${c.errors.length}건${rseErrors(c.errors)}</div>`:'검사 통과'}${c.warnings.length?`<details><summary>확인할 점 ${c.warnings.length}건</summary>${rseErrors(c.warnings)}</details>`:''}</div>`:''}
      </section></div>
      ${s.msg?`<p class="rse-msg small${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}
      <div class="row">${btn('rseSave',s.libId?'저장':'사본 저장')}${s.libId?btn('rseSave','사본 저장','copy'):''}${btn('rseSavePreview','저장 후 미리보기','',true)}${hubOk()?btn('rsePost',ref?'수정본 올리기':'공유소에 올리기'):''}</div>`;
}
Object.assign(A,{
  rseGuided(){ rseOpen({back:'roster',simple:true,work:true}); },
  rseWork(){
    const s=UI.rse;
    if(!s?.sheets||s.saving)return;
    s.work=!s.work;
    render(); window.scrollTo(0,0);
  },
  rseWorkList(v){
    const s=UI.rse;
    if(!s?.work||s.saving)return;
    const club=s.club;
    Object.assign(s,{work:false,simple:true,tab:v,q:'',page:0,groups:{},sel:{},pos:'',missing:false,sort:null});
    if(v==='c'&&club){
      const sh=rseSheet(s), c=rseHead(sh).indexOf('구단명'), i=sh.findIndex((r,j)=>j&&exlText(r[c])===club);
      if(i>0)return A.rseDetail(String(i));
    }
    render(); window.scrollTo(0,0);
  },
  rseWorkRow(v,el){
    const s=UI.rse, t=v[0], i=+v.slice(1);
    if(!s?.work||s.saving||!['p','f'].includes(t)||!i||!rseSheet(s,t)[i])return;
    const list=el?.parentElement;
    s.workReturn={key:el?.dataset.rswGap,top:list?.scrollTop||0};
    Object.assign(s,{tab:t,simple:true,q:'',groups:{},page:0,pos:'',missing:false,sel:{},sort:null});
    A.rseDetail(String(i));
  }
});
document.addEventListener('change',e=>{
  const s=UI.rse, el=e.target;
  if(!s?.work||s.tool||s.detail||!el.matches?.('[data-rsw-team]'))return;
  s.club=el.value; s.page=0; s.sel={}; render();
});
document.addEventListener('input',e=>{
  const s=UI.rse, el=e.target, k=el.dataset?.rswMeta;
  if(!s?.work||s.tool||s.detail||!['title','author','ver','desc'].includes(k))return;
  if(!el.dataset.started){ rseSnapMany(s,[RS_SHEET]); el.dataset.started='1'; }
  rseMeta(s,RS_KEYS[k],el.value); rseTouched(s);
});
