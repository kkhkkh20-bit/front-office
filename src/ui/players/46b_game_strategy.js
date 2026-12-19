/* All four tools operate on the same game-preparation draft. Keep list
   edits in the shared native dialog until the user explicitly takes them. */
function gpToolBar(D,game){
  const name=gpStrategyName(D), busy=UI.advRun?' disabled':'';
  const n=D.situ.filter(r=>!r.off&&(r.op==null||!game||r.op===game.op)).length;
  const picked=game?new Set(D.situ.filter(r=>!r.off&&r.op===game.op&&r.via).map(r=>r.via==='series'?r.vs:r.via)).size:0;
  return `<div class="gps-tools">
    <div class="gps-plan"><b>${esc(name)}</b><span>${game?'이번 상대':'등록'} 지시 ${n}개</span></div>
    <div class="gps-links">${game?`<button type="button" class="btn small${picked?' on':''}" data-a="gpMatchup"${busy}>시리즈 회의${picked?' '+picked:''}</button>`:''}
      <button type="button" class="btn small" data-a="gpLibrary"${busy}>전술 보관함</button>
      <button type="button" class="btn small" data-a="gpAnalyze"${busy}>누적 분석</button></div>
  </div>`;
}
function gpRuleSummary(D,k,text){
  const rows=D.situ.filter(r=>!r.off&&r.k===k);
  if(!rows.length)return text;
  return `<span class="gps-applied">${esc(gpSitWhen(rows[0]))} → ${esc(GP_SIT_ACT[k][rows[0].a])}${rows.length>1?' 외 '+(rows.length-1)+'개':''}</span>`;
}
function gpRowButton(D,k){
  const active=D.situ.filter(r=>r.k===k&&!r.off).length, count=D.situ.filter(r=>r.k===k).length;
  const text=count?'상황 '+active+(count!==active?'/'+count:''):'＋ 상황';
  return `<button class="btn small gps-when${active?' on':''}" type="button" data-a="gpSituation" data-v="${k}" aria-label="${GP_TAC[k][0]} 상황별 지시 ${active}개"${UI.advRun?' disabled':''}>${text}</button>`;
}
function gpSituDiff(D,B){
  return Object.keys(GP_TAC).flatMap(k=>{
    const rows=p=>p.situ.filter(r=>r.k===k);
    const old=rows(B), now=rows(D);
    if(JSON.stringify(now)===JSON.stringify(old))return [];
    const show=r=>(r.off?'일시 정지 · ':'')+(r.via==='series'?'이번 시리즈 · ':'')+gpSitLabel(r);
    return [...old.filter(r=>!now.some(a=>show(r)===show(a))).map(r=>'해제 · '+show(r)),...now.map((r,i)=>(i+1)+'순위 '+show(r))];
  });
}
function gpToolButton(a,v,label,cls='',disabled=false,attr=''){
  return `<button type="button" class="btn ${cls}" data-cpick="${a}" data-v="${esc(String(v))}"${disabled?' disabled':''} ${attr}>${esc(label)}</button>`;
}
function gpToolSelect(key,label,options,value){
  const items=Array.isArray(options)?options:Object.entries(options);
  return `<label class="gps-input"><span>${esc(label)}</span><select class="ui-ctl" data-gps="${key}" aria-label="${esc(label)}">${items.map(([v,l])=>`<option value="${esc(String(v))}"${String(value)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
}
function gpToolFoot(buttons,note=''){
  return `<div class="gps-foot">${note?`<span>${esc(note)}</span>`:''}<div>${buttons}</div></div>`;
}
function gpToolOpen(title,state,view,act,el){
  const world=G, day=G.day, tid=G.user;
  const blocked=()=>UI.advRun||G!==world||G.user!==tid||G.unemp||G.day!==day||spoilG()||state.D&&state.D!==gpDraft();
  if(blocked())return;
  const body=()=>`<div class="gps-wrap">${view(state)}</div>`;
  let dialog;
  const input=(a,v)=>{
    if(!dialog?.isConnected||blocked())return listSheetClose();
    state.err='';
    const result=act(state,a,v,dialog);
    if(result===false||!dialog.isConnected)return;
    listSheetBody(body());
    const scroller=dialog.querySelector('.list-sheet-body');
    if(result==='top')scroller.scrollTop=0;
    if(a==='select'){
      const target=dialog.querySelector('[data-gps="'+v.key+'"]');
      target?.focus({preventScroll:true});
    }
    const message=dialog.querySelector('[role=alert]');
    if(message)message.scrollIntoView({block:'nearest'});
  };
  listSheetOpen(title,body(),input,()=>el?.isConnected?el:null);
  dialog=LIST_SHEET.dialog;
  dialog.classList.add('gps-sheet');
  dialog.addEventListener('change',e=>{
    if(e.target.matches('select[data-gps]'))input('select',{key:e.target.dataset.gps,v:e.target.value});
  });
}
function gpTakeDraft(D,next,msg){
  if(!next||UI.advRun||G.unemp||spoilG()||gpDraft()!==D)return false;
  const diff=GP_LINES.some(k=>!gpSame(k,D,next));
  listSheetClose();
  if(!diff){toast('현재 초안과 같습니다.');return false;}
  UI.gpD=next; UI.gpSel=null; UI.gpMenu=null; UI.gpTacOpen=false;
  UI.gpRes=null; UI.gpFieldRow=null;
  render();
  toast(msg||'초안에 담았습니다. 합의하면 경기에서 적용됩니다.');
  return false;
}
function gpToolError(s){
  return s.err?`<p role="alert" class="gps-alert"><span class="pill warn">확인</span>${esc(s.err)}</p>`:'';
}
function gpRuleWarning(r){
  const start=r.from||1, end=r.to||99;
  if(start>end)return '시작 회가 끝 회보다 늦습니다.';
  if(r.a==='early'&&end<6)return '마무리 조기 투입은 6회부터 가능합니다.';
  if(r.k==='ph'&&end<(r.a==='less'?7:5))return '대타를 검토할 수 있는 회까지 늘려 주세요.';
  if(r.k==='pr'&&(end<(r.a==='less'?7:6)||r.score==='up3'))return '대주자는 6회 이후 3점 열세부터 2점 리드까지 검토합니다.';
  if(r.k==='bu'&&start>10)return '희생번트는 10회까지만 검토합니다.';
  if(r.k==='cl'&&r.a==='more'&&(end<9||r.score&&!['tie','tight','close','protect'].includes(r.score)))return '동점 기용은 9회 이후 동점을 포함해야 합니다.';
  return '';
}
function gpRuleCovered(list,i){
  const r=list[i];
  return list.slice(0,i).findIndex(q=>gpSitCovers(q,r))+1;
}
function gpRuleEditor(s){
  const {edit:r,k}=s, change=s.at!=null;
  const range=Array.from({length:12},(_,i)=>[i+1,(i+1)+'회']);
  const labels={score:'우리 팀 기준',on:'주자 상황',outs:'아웃',bat:GP_TAC_OFF.includes(k)?'우리 타순':'상대 타순',hand:GP_TAC_OFF.includes(k)?'상대 투수':'상대 타자',arm:'투수 구분'};
  const teams=[['any','모든 상대'],...G.teams.filter(t=>t.id!==G.user).map(t=>[t.id,tshort(t.id)+'전'])];
  const select=gpToolSelect, err=gpRuleWarning(r);
  const vs=GP_TAC_OFF.includes(k)&&r.op!=null?depth(r.op).sp.map(p=>[p.id,p.name+' · '+gpHandText(p.th==='좌'?'L':'R')]):[];
  if(r.vs!=null&&!vs.some(([id])=>id===r.vs))vs.push([r.vs,(G.players[r.vs]?.name||'기존 지정 투수')+' · 로테이션 밖']);
  const at=s.at??s.rows.length;
  const hidden=gpRuleCovered([...s.rows.slice(0,at),r],at);
  const action=GP_SIT_ACT[k][r.a], label=change?'지시 수정':'지시 추가';
  return `<div class="gps-editor">
    <div class="gps-rule-preview" aria-live="polite"><span>${esc(gpSitWhen(r))}</span><strong>→ ${GP_TAC[k][0]} ${esc(action)}</strong></div>
    <div class="gps-fields">
      ${select('a','지시',GP_SIT_ACT[k],r.a)}${select('op','적용 상대',teams,r.op??'any')}
      ${vs.length?select('vs','지정 선발',[['any','모든 투수'],...vs],r.vs??'any'):''}
      ${select('from','시작 회',range,r.from||1)}${select('to','끝 회',[[0,'경기 종료'],...range],r.to||0)}
      ${Object.entries(gpSitOptions(k)).filter(([key])=>r.vs==null||!['arm','hand'].includes(key)).map(([key,o])=>select(key,labels[key],o,r[key]||'any')).join('')}
      ${k==='hook'?select('pc','선발 투구 수',[[0,'투구 수 무관'],...[50,60,70,75,80,85,90,95,100,105,110].map(n=>[n,n+'구 이상'])],r.pc||0):''}
    </div>
    <p class="gps-note">${s.rows[s.at]?.via==='series'?'조건이나 지시를 바꾸면 다음 맞대결에도 유지합니다. ':''}${GP_SIT_HINT[k]}${r.a==='young'?' 수비가 가능하고 3점 차 이상일 때 타격이 조금 약해도 먼저 검토합니다.':''}</p>
    ${hidden?`<p class="warn">${hidden}순위 지시가 먼저 적용됩니다. 이 지시를 쓰려면 순서를 올리거나 조건을 좁혀 주세요.</p>`:''}
    ${gpToolError({...s,err:s.err||err})}
    ${gpToolFoot(gpToolButton('back','','목록')+gpToolButton('keep','',label,'primary',!!err),'선택한 조건을 모두 만족할 때')}
  </div>`;
}
function gpRuleView(s){
  if(s.edit)return gpRuleEditor(s);
  const {k,rows,D}=s, btn=gpToolButton, [l,options]=GP_TAC[k];
  const full=rows.length>=GP_SIT_MAX, active=rows.filter(r=>!r.off).length;
  const samples=GP_SIT_SAMPLES[k].map((q,i)=>{
    const r=gpSitClean({k,...q}), already=rows.some(p=>gpSitEqual(p,r));
    return btn('quick',i,(already?'✓ ':'＋ ')+gpSitWhen(r)+' → '+GP_SIT_ACT[k][r.a],'gps-quick',full||already);
  }).join('');
  const items=rows.map((r,i)=>{
    const trouble=gpRuleCovered(rows,i), via=GP_SIT_VIA[r.via];
    const arrow=(n,label,text,disabled)=>btn(n,i,text,'gps-arrow',disabled,`aria-label="${i+1}순위 ${label}"`);
    return `<li class="gps-order${r.off?' muted':''}">
      <div><span class="gps-rank">${i+1}</span><span>${via?esc(via)+' · ':''}${esc(gpSitWhen(r))}</span><b>${esc(GP_SIT_ACT[k][r.a])}</b></div>
      ${trouble?`<span class="warn">${trouble}순위가 먼저 적용되어 이 지시는 실행되지 않습니다.</span>`:''}
      <div class="gps-handle">${arrow('up','위로','↑',!i)}${arrow('down','아래로','↓',i===rows.length-1)}
      ${btn('toggle',i,r.off?'꺼짐':'켜짐',r.off?'':'on',false,`aria-pressed="${!r.off}"`)}${btn('edit',i,'수정')}${btn('remove',i,'삭제')}</div></li>`;
  }).join('');
  const changed=JSON.stringify(rows)!==JSON.stringify(D.situ.filter(r=>r.k===k));
  return `<div class="gps-rule-list">
    <p class="gps-note">평소에는 <b>${l} ${options[D.tac[k]]}</b>. 조건이 겹치면 켜진 지시 중 첫 번째만 적용합니다.</p>
    <div class="gps-cap"><h3>우선순위 · ${active}개 켜짐</h3>${btn('new','','직접 만들기','',full)}</div>
    ${items?`<ol class="gps-orders">${items}</ol>`:''}
    <h3>자주 쓰는 지시</h3><div class="gps-samples">${samples}</div>
    <p class="gps-note">${GP_SIT_HINT[k]}</p>${gpToolError(s)}
    ${gpToolFoot(btn('apply','','초안에 담기','primary',!changed),`${rows.length} / ${GP_SIT_MAX}개 · 합의 후 적용`)}
  </div>`;
}
function gpRuleAction(s,a,v){
  const {rows,k}=s, i=Number(v);
  if(a==='select'){
    const {key,v:value}=v;
    if(key==='op'&&s.edit.vs!=null){delete s.edit.vs;delete s.edit.arm;}
    if(value==='any'||value==='0'&&!['op','vs'].includes(key))delete s.edit[key];
    else s.edit[key]=['op','pc','from','to','vs'].includes(key)?Number(value):value;
    if(key==='vs'){
      if(s.edit.vs!=null){s.edit.arm='sp';delete s.edit.hand;}
      else delete s.edit.arm;
    }
    delete s.edit.via;
    return;
  }
  if(a==='apply'){
    const next={...s.D,situ:gpSitFix([...s.D.situ.filter(r=>r.k!==k),...rows])};
    return gpTakeDraft(s.D,next);
  }
  if(a==='back'){s.edit=null;return 'top';}
  if(a==='edit'||a==='new'){
    s.at=a==='edit'?i:null;
    s.edit=a==='edit'?{...rows[i]}:{k,a:Object.keys(GP_SIT_ACT[k])[0],...(k==='cl'?{from:8}:k==='hook'?{from:6,pc:80}:{})};
    return 'top';
  }
  if(a==='keep'||a==='quick'){
    const r=gpSitClean(a==='keep'?s.edit:{k,...GP_SIT_SAMPLES[k][i]});
    const at=a==='keep'?s.at:null;
    if(!r||gpRuleWarning(r)){s.err=r?gpRuleWarning(r):'조건을 다시 확인하세요.';return;}
    if(rows.some((q,j)=>j!==at&&gpSitEqual(q,r))){s.err='같은 지시가 이미 있습니다.';return;}
    if(at!=null)rows[at]=r;
    else if(rows.length<GP_SIT_MAX)rows.push(r);
    s.edit=null; return 'top';
  }
  if(!rows[i])return;
  if(a==='up'&&i>0)[rows[i-1],rows[i]]=[rows[i],rows[i-1]];
  if(a==='down'&&i<rows.length-1)[rows[i+1],rows[i]]=[rows[i],rows[i+1]];
  if(a==='toggle'){ if(rows[i].off)delete rows[i].off; else rows[i].off=1; }
  if(a==='remove')rows.splice(i,1);
}
function gpRuleOpen(k,el){
  if(!Object.hasOwn(GP_TAC,k)||!gpMgr(G.user)||spoilG()||UI.advRun||G.unemp)return;
  const D=gpDraft(), rows=gpSitFix(D.situ).filter(r=>r.k===k);
  gpToolOpen(GP_TAC[k][0]+' · 상황별 지시',{D,k,rows},gpRuleView,gpRuleAction,el);
}

function gpChoicePicked(D,x){
  const picked=D.situ.filter(r=>r.via===x.via);
  return picked.length===x.rules.length&&x.rules.every((r,i)=>!picked[i].off&&gpSitEqual(picked[i],r));
}
function gpMatchupView(s){
  if(s.panel==='series')return gpSeriesView(s);
  const {topics,next}=s;
  const chats=topics.map(t=>{
    const picked=next.situ.filter(r=>r.via?.startsWith(t.key));
    const choices=t.options.map(x=>{
      const chosen=gpChoicePicked(next,x);
      return `<button type="button" class="gps-opinion${chosen?' selected':''}" aria-pressed="${chosen}" data-cpick="adopt" data-v="${x.via}">
        <b>${esc(x.who)}<small>${chosen?'✓ 선택됨':'선택'}</small></b>
        <span>${esc(x.text)}</span><strong>${x.rules.map(r=>esc(gpSitLabel(r))).join('<br>')}</strong></button>`;
    }).join('');
    const remove=picked.length?`<div class="gps-current"><span>${picked.map(r=>(r.off?'꺼짐 · ':'')+esc(gpSitLabel(r))).join('<br>')}</span>${gpToolButton('remove',t.key,'해제','small')}</div>`:'';
    return `<section class="gps-debate"><h3>${esc(t.title)}</h3><span class="gps-note">${esc(t.sub)}</span>
      <div class="gps-options">${choices}</div>${remove}</section>`;
  }).join('');
  return gpSeriesPill(s)+`<p class="gps-note">주제마다 의견 하나를 고르세요. 이전에 고른 같은 주제의 제안을 교체하고 이 상대에게만 적용합니다. 지정 선발 지시가 우선이며 직접 만든 지시는 남습니다.</p>
    ${chats}${gpToolError(s)}${gpToolFoot(gpToolButton('apply','','초안에 담기','primary',!gpSeriesDirty(s)),'팀 작전에서 순서와 조건을 바꿀 수 있습니다.') }`;
}
function gpMatchupAction(s,a,v){
  if(['view','line','starter','order'].includes(a))return gpSeriesAction(s,a,v);
  if(a==='apply')return gpTakeDraft(s.D,s.next);
  const remove=a==='remove';
  const x=remove?s.topics.find(t=>t.key===v)?.options[0]:s.topics.flatMap(t=>t.options).find(q=>q.via===v);
  if(!x)return;
  const same=gpChoicePicked(s.next,x);
  const update=gpRivalDraft(s.next,x,remove||same);
  if(!update){s.err=GP_TAC[x.rule.k][0]+' 지시가 가득 찼습니다. 팀 작전에서 한 자리를 비워 주세요.';return;}
  s.next=update;
}
function gpBookBrief(q){
  const p=q.plan, n=p.situ.filter(r=>!r.off).length;
  return [p.pc?p.pc+'구':'투구 수 자율',p.late?'필승조 순서 지정':'상황별 계투','지시 '+n+'개',q.players?'선수 구성 포함':''].filter(Boolean).join(' · ');
}
function gpBookView(s){
  const btn=gpToolButton, books=gpBookList(), item=books.find(q=>q.id===s.id), D=s.D;
  const title=item?esc(item.name):'새 전술';
  if(s.mode==='save'){
    const name=s.name??item?.name??'';
    return `<section class="gps-save">
      <h3>${item?'저장된 전술 덮어쓰기':'현재 초안을 새 전술로 저장'}</h3>
      <label class="gps-input"><span>전술 이름 · 최대 18자</span><input type="text" autocomplete="off" maxlength="18" class="ui-ctl" data-gps-name value="${esc(name)}" placeholder="예) 원정 한 점 승부"></label>
      <div class="gps-note">${esc(gpBookBrief({plan:gpBookCore(D)}))} · 8개 팀 작전, 상황별 지시와 투수 운용을 저장합니다.${D.situ.some(q=>q.via==='series')?' 이번 시리즈에만 쓰는 선발별 도루 지시는 제외합니다.':''}</div>
      <label class="gps-check"><input type="checkbox" data-gps-roster${s.players?' checked':''}><span>양쪽 타순·선발·불펜·대타·개인 지시와 수비 배치까지 저장</span></label>
      ${item?`<p class="warn">기존 ‘${title}’의 내용을 현재 초안으로 교체합니다.</p>`:''}
      ${gpToolError(s)}${gpToolFoot(btn('back','','취소')+btn('write','',item?'덮어쓰기':'저장','primary'),'실제 경기 운영은 바뀌지 않습니다.')}
    </section>`;
  }
  if(item&&s.mode==='delete')return `<h3>‘${title}’ 전술을 삭제할까요?</h3><p class="gps-note">이전에 합의한 계획과 지난 경기 기록은 유지됩니다.</p>
    ${gpToolFoot(btn('back','','취소')+btn('erase',item.id,'보관함에서 삭제','primary'))}`;
  if(item&&s.mode==='preview'){
    const p=item.plan, fit=gpBookFit(item), diff=Object.keys(GP_TAC).map(k=>{
      const [l,levels]=GP_TAC[k], old=D.tac[k], v=p.tac[k];
      return `<div><span>${l}</span><b>${old!==v?esc(levels[old])+' → ':''}${esc(levels[v])}</b></div>`;
    }).join('');
    const rules=p.situ.map(r=>`<li>${r.off?'꺼짐 · ':''}${esc(gpSitLabel(r))}</li>`).join('');
    const include=item.players&&!fit?`<label class="gps-check"><input type="checkbox" data-gps-roster><span>저장한 선수 구성과 수비 배치도 불러오기</span></label>`:'';
    const admin=item.builtin?'':`<div class="gps-handle">${btn('replace',item.id,'초안으로 덮어쓰기')}${btn('delete',item.id,'삭제')}</div>`;
    return `<div class="gps-cap"><h3>${title}</h3>${admin}</div>
      <p class="gps-note">${esc(gpBookBrief(item))}</p>
      <div class="gps-package">${diff}</div>
      <h3>불러올 상황별 지시</h3>${rules?`<ul class="gps-saved-rules">${rules}</ul>`:'<p>등록한 지시 없음</p>'}
      <p class="gps-note">기존 팀 작전과 상황별 지시, 투구 한도와 후반 계투를 교체합니다. 선수 구성과 수비 배치는 별도로 선택해야 바뀝니다.</p>
      ${fit?`<p class="warn">${esc(fit)}</p>`:include}
      ${gpToolError(s)}${gpToolFoot(btn('back','','목록')+btn('load',item.id,'초안으로 불러오기','primary'))}`;
  }
  const cards=list=>list.map(q=>`<button type="button" class="gps-book" data-cpick="preview" data-v="${esc(q.id)}">
    <span><b>${esc(q.name)}</b><small>${esc(q.note||gpBookBrief(q))}</small></span><span aria-hidden="true">›</span></button>`).join('');
  const custom=books.filter(q=>!q.builtin), count=custom.length;
  return `<section><div class="gps-cap"><h3>내 전술 · ${count}/${GP_BOOK_MAX}</h3>${btn('new','','현재 초안 저장','primary',count>=GP_BOOK_MAX)}</div>
    ${s.msg?`<p class="good" role="status">${esc(s.msg)}</p>`:''}
    ${count?`<div class="gps-books">${cards(custom)}</div>`:'<p class="gps-note">초안에 이름을 붙여 두면 이 구단에서 다시 불러올 수 있습니다.</p>'}</section>
    <section><h3>기본 전술</h3><div class="gps-books">${cards(books.filter(q=>q.builtin))}</div></section>
    <p class="gps-note">전술을 누르면 변경 사항을 먼저 확인합니다. 감독과 합의하기 전까지 실제 경기에는 반영되지 않습니다.</p>`;
}
function gpBookAction(s,a,v,dialog){
  const item=gpBookList().find(q=>q.id===v);
  const include=!!dialog.querySelector('[data-gps-roster]')?.checked;
  s.msg='';
  if(a==='write'){
    s.name=dialog.querySelector('[data-gps-name]').value;
    s.players=include;
    const result=gpBookSave(s.D,s.name,include,s.id);
    if(result.err){s.err=result.err;return;}
    s.D._book=result.item.id; s.msg='‘'+result.item.name+'’ 저장 완료';
    save(); render();
  }else if(a==='erase'){
    if(s.mode==='delete'&&s.id===v&&gpBookRemove(v)){s.msg='전술을 삭제했습니다.';save();render();}
  }else if(a==='load'&&item){
    const next=gpBookLoad(s.D,item,include);
    if(!next){s.err='선수 구성을 확인하세요.';return;}
    return gpTakeDraft(s.D,next,item.name+' 초안을 불러왔습니다. 변경 내용을 확인하고 합의하세요.');
  }else if(a==='new'||a==='replace'&&item&&!item.builtin){
    s.mode='save';s.name=null;s.id=item?.id||null;s.players=!!item?.players;return 'top';
  }else if(item&&(a==='preview'||a==='delete'&&!item.builtin)){
    s.id=v;s.mode=a;return 'top';
  }
  s.id=null; s.mode='list'; return 'top';
}

const gpRatioText=(good,n)=>n?Math.round(100*good/n)+'%':'—';
function gpTrendBreakdown(t){
  const m=t.totals;
  const rate=(key,label,ok,n,line)=>{
    const pct=gpRatioText(ok,n);
    return `<div class="gps-metric" data-metric="${key}"><span>${label}</span>
      <strong>${pct} <small>${ok}/${n}</small></strong>
      <div class="gps-meter" aria-hidden="true"><i style="width:${n?pct:'0%'}"></i></div><small>${line}</small></div>`;
  };
  return `<div class="gps-metrics">
    ${rate('st','도루 성공',m.sb,m.st,`실패 ${m.st-m.sb}회 · 성공 후 홈인 ${m.stR}회`)}
    ${rate('bu','희생번트 성공',m.sac,m.bu,`번트 안타 ${m.bh}개 · 희생 후 주자 ${m.buR}득점`)}
    ${rate('ph','대타 출루',m.phOn,m.ph,`대타 타석에서 ${m.phR}득점`)}
    ${rate('pr','대주자 홈인',m.prR,m.pr,`대주자 ${m.pr}명 중 ${m.prR}득점`)}
    ${rate('cl','마무리 무실점',m.clZero,m.cl,`마무리 ${m.cl}경기 · 세이브 ${m.sv}개`)}
    ${rate('ibb','고의4구 다음 타석 무실점',m.ibbZero,m.ibbNext,`고의4구 ${m.ibb}회 · 후속 타석 ${m.ibbNext}회`)}
    ${rate('al','수비 대형 적용 시 피안타',m.hits,m.inPlay,`별도 대형 ${m.al}타석 · 병살 ${m.dp}개`)}
    <div class="gps-metric" data-metric="hook"><span>선발 교체 · 평균 투구 수</span><strong>${(m.spPc/t.n).toFixed(1)}구</strong>
    <small>선발 ${ipStr(m.spOut)}이닝 · ${m.spR}실점</small></div>
  </div>`;
}
function gpTrendView(s){
  const t=gpTrends(s.limit,s.filter,spoilG()), {n,totals:m,scope}=t, btn=gpToolButton, sel=gpToolSelect;
  const ranges=[[10,'최근 10경기'],[30,'최근 30경기'],[0,'시즌 전체']].map(([key,label])=>btn('range',key,label,s.limit===key?'on':'',false,`aria-pressed="${s.limit===key}"`)).join('');
  const names=[...new Set(scope.map(g=>g.name))], clubs=[...new Set(scope.map(g=>g.op))];
  const arms=scope.filter(g=>g.sp&&(s.filter.op==null||s.filter.op===g.op)&&(!s.filter.hand||s.filter.hand===g.h));
  const starters=[...new Map(arms.map(g=>[g.sp.id,g.sp.n+' · '+tshort(g.op)])).entries()];
  const filters=`<div class="gps-filters">
    ${sel('name','전술',[['','모든 전술'],...names.map((v,i)=>[i,v])],s.filter.name?names.indexOf(s.filter.name):'')}
    ${sel('op','상대',[['','모든 구단'],...clubs.map(id=>[id,tshort(id)])],s.filter.op??'')}
    ${sel('hand','투수 유형',[['','좌·우투'],['L','좌투'],['R','우투']],s.filter.hand||'')}
    ${sel('sp','상대 선발',[['','모든 선발'],...starters],s.filter.sp??'')}
  </div>`;
  const header=`<div class="gps-ranges seg" role="group" aria-label="분석 기간">${ranges}</div>
    ${scope.length?filters:''}
    <div class="gps-note">${G.year}시즌 · 기록을 시작한 뒤 완료한 ${t.available}경기 중 ${n}경기. 정규시즌과 포스트시즌을 포함합니다.</div>`;
  if(!n)return header+`<div class="gps-empty"><h3>${scope.length?'조건에 맞는 경기가 없습니다.':'아직 복기한 경기가 없습니다.'}</h3>
    ${scope.length?btn('clear','','조건 지우기'):'<p>다음 경기가 끝나면 작전 횟수와 득점 연결, 불펜 소모를 확인할 수 있습니다. 업데이트 전 경기는 제외합니다.</p>'}</div>`;
  const sum=k=>t.games.reduce((n,g)=>n+(g.sp?.[k]||0),0);
  const vs=s.filter.sp==null?'':`<div class="gps-tip"><div><b>${esc(t.games[0].sp.n)} 상대 ${n}경기</b><p>선발 ${ipStr(sum('outs'))}이닝 · ${sum('h')}피안타 ${sum('r')}실점 · ${sum('so')}탈삼진 ${sum('bb')}볼넷</p><span class="gps-note">아래 작전 수치는 불펜 등판 후까지 포함한 경기 전체 기록입니다.</span></div></div>`;
  const a=t.advice, suggestion=gpMgr(G.user)?btn('adjust',a.k,GP_TAC[a.k][0]+' 지시 검토','small'):'';
  const recent=t.games.slice(0,30).reverse(), high=Math.max(1,...recent.map(g=>g.m.penPc));
  const bars=recent.map(g=>`<i style="height:${Math.max(2,Math.round(g.m.penPc*100/high))}%" title="${dmd(g.d)} · ${esc(tshort(g.op))}전 ${g.m.penPc}구"></i>`).join('');
  const rules=t.rules.map(r=>`<div><span>${esc(r.label)}</span><b>${r.ban?`금지 적용 ${r.n}회`:`조건 ${r.n} · 실행 ${r.used}`}</b>${r.metric?.[2]?`<small>${esc(gpSitOutcome(r.metric))}</small>`:''}</div>`).join('');
  const styles=t.styles.map(z=>`<div><b>${esc(z.name)} · ${z.n}경기</b><span>${z.w}승 ${z.l}패 ${z.n-z.w-z.l}무 · 도루 ${z.sb}/${z.st} · 불펜 ${(z.penPc/z.n).toFixed(1)}구/경기</span></div>`).join('');
  const past=t.games.slice(0,5).map(g=>{
    const id=gpMailForGame(g.id);
    const text=`${dmd(g.d)} ${tshort(g.op)}전 · ${g.name} · 도루 ${g.m.sb}/${g.m.st} · 불펜 ${g.m.penPc}구`;
    return id?btn('review',id,text+' ›','gps-quick'):`<span>${esc(text)}</span>`;
  }).join('');
  return `${header}${vs}
    <div class="gps-results"><div><span>전적</span><b>${m.w}승 ${m.l}패 ${n-m.w-m.l}무</b></div>
      <div><span>경기당 불펜</span><b>${(m.penN/n).toFixed(1)}명</b></div><div><span>평균 구원 투구 수</span><b>${(m.penPc/n).toFixed(1)}구</b></div></div>
    <div class="gps-tip"><div><b>${esc(a.who)}</b><p>${esc(a.text)}</p></div>${suggestion}</div>
    ${gpTrendBreakdown(t)}
    <section><div class="gps-cap"><h3>불펜 소모</h3><b>${m.penPc}구 · ${ipStr(m.penOut)}이닝 · ${m.penR}실점</b></div>
      <div class="gps-chart" aria-hidden="true">${bars}</div><div class="gps-caption"><span>${dmd(recent[0].d)}</span>
      <span>최근 ${recent.length}경기 · 최다 ${high}구</span><span>${dmd(recent.at(-1).d)}</span></div>
    </section>
    ${rules?`<section><h3>상황별 지시</h3><div class="gps-table">${rules}</div></section>`:''}
    <section><h3>전술별 기록</h3><div class="gps-table">${styles}</div></section>
    <section><h3>최근 복기</h3><div class="gps-samples">${past}</div></section>
    <p class="gps-note">도루와 희생번트는 그때 진루한 주자가 같은 출루에서 득점한 경우입니다. 득점 기록은 작전 간에 겹칠 수 있습니다. 대타 출루는 안타·볼넷·몸에 맞는 공으로 집계합니다. 수비 피안타율은 해당 대형의 인플레이 타구 기준입니다. 작전별 수치는 실제 기록이며 전술로 얻은 추가 득점이나 승수를 뜻하지 않습니다.</p>`;
}
function gpTrendAction(s,a,v){
  if(a==='range'){s.limit=+v;s.filter={};return 'top';}
  if(a==='clear'){s.filter={};return 'top';}
  if(a==='select'){
    const {key,v:value}=v;
    if(key==='op'||key==='hand')delete s.filter.sp;
    if(value==='')delete s.filter[key];
    else if(key==='op'||key==='sp')s.filter[key]=+value;
    else if(key==='hand')s.filter.hand=value;
    else if(key==='name'){
      const scope=gpTrends(s.limit,{},spoilG()).scope;
      s.filter.name=[...new Set(scope.map(g=>g.name))][+value];
    }
  }
  if(a==='review'){listSheetClose();A.gpBriefInbox(v);return false;}
  if(a==='adjust'){
    listSheetClose(); A.gpDetailed();
    gpRuleOpen(v,document.querySelector(`[data-a="gpSituation"][data-v="${v}"]`));return false;
  }
}
function gpDecisionRows(report,m){
  const keys=report.decisions;
  if(!keys?.length)return '';
  const canReplay=m&&gpReelGame(m)>=0, offset=report.rows.length-keys.length;
  const rows=keys.map(([n,used,scene],i)=>{
    const [title,text]=report.rows[offset+i];
    const replay=scene!=null&&canReplay?`<button type="button" class="btn small" data-a="gpReplay" data-v="${esc(m.id)}|${scene}">장면 보기</button>`:'';
    return {n,used,html:`<div class="gps-event"><div><b>${esc(title.replace(/^상황 · /,''))}</b><span>${esc(text)}</span></div>${replay}</div>`};
  }).sort((a,b)=>b.used-a.used||b.n-a.n);
  const met=rows.filter(q=>q.n), show=met.slice(0,3), rest=rows.slice(show.length);
  const more=rest.length?`<details class="gps-other"><summary>${show.length?'다른 지시':'해당 상황이 없었던 지시'} ${rest.length}개</summary>${rest.map(q=>q.html).join('')}</details>`:'';
  return `<section class="gps-events"><h3>상황별 지시 · ${keys.length}개 중 ${met.length}개 조건 충족</h3>${show.map(q=>q.html).join('')}${more}</section>`;
}
function gpBriefExtra(report,m){
  if(!m||m.ctx?.tid!==G.user||G.unemp||ibSpoiled(m)||spoilG())return '';
  if(report.type==='post')return `<div class="gps-mail"><button type="button" class="btn" data-a="gpAnalyze" data-v="${esc(m.id)}">누적 분석 · 10경기 / 30경기 / 시즌</button></div>`;
  if(!report.matchups?.length)return '';
  const topics=report.matchups.map(t=>`<div><b>${esc(t.title)}</b>${t.lines.map(line=>`<span>${esc(line)}</span>`).join('')}</div>`).join('');
  const next=gpSeriesContains(report)&&gpNextMatch()?.op===report.op;
  return `<div class="gps-mail">${topics}${next?`<button type="button" class="btn" data-a="gpMatchup" data-v="${esc(m.id)}" data-opinions>상대 맞춤 의견 고르기</button>`:''}</div>`;
}
Object.assign(A,{
  gpDetailed(){
    if(UI.advRun||G.unemp||spoilG())return;
    if(!document.querySelector('.gp-wrap'))A.go('roster:gplan');
    gpChooseTab('prep'); UI.gpPanel='tac'; render();
  },
  gpSituation(v,el){gpRuleOpen(v,el);},
  gpLibrary(v,el){
    if(UI.advRun||spoilG()||G.unemp||!gpMgr(G.user))return;
    gpToolOpen('전술 보관함',{D:gpDraft(),mode:'list'},gpBookView,gpBookAction,el);
  },
  gpMatchup(v,el){
    if(UI.advRun||spoilG()||G.unemp||!gpMgr(G.user))return;
    const game=gpNextMatch();
    if(!game)return toast('다음 상대가 정해진 뒤 회의를 엽니다.');
    if(v){
      const m=mailById(v);
      if(m?.gpBrief?.type!=='pre'||m.ctx?.tid!==G.user||ibSpoiled(m)||m.gpBrief.op!==game.op||!gpSeriesContains(m.gpBrief))return;
      A.gpPrepOpen(v);
    }
    const D=gpDraft(), topics=gpRivalTalk(D,game), series=gpSeriesPreview(game,D);
    const orders=gpSeriesOrders(series,D);
    const panel=el?.hasAttribute('data-opinions')?'opinions':'series';
    gpToolOpen(tshort(game.op)+'전 · 시리즈 회의',{D,next:D,topics,series,panel,orders},gpMatchupView,gpMatchupAction,el);
  },
  gpAnalyze(v,el){
    if(UI.advRun||spoilG()||G.unemp)return;
    if(v){
      const m=mailById(v);
      if(m?.gpBrief?.type!=='post'||m.ctx?.tid!==G.user||ibSpoiled(m))return;
    }
    gpToolOpen('전술 누적 분석',{limit:10,filter:{}},gpTrendView,gpTrendAction,el);
  }
});
