/* Browsing the pitching staff never requests or commits a roster change. */
let gpPitchCompact;
/* A pending filter or result belongs to one game and club. Never retain a closed league. */
const gpFarmUi=new WeakMap();
function gpPitchPacked(){
  if(gpPitchCompact==null)try{gpPitchCompact=localStorage.getItem('fo_pitch_board')==='packed';}catch(e){gpPitchCompact=false;}
  return gpPitchCompact;
}
function gpPitchSwitch(){
  const jump=entryOn()?'<button type="button" class="btn small gp-farm-link" data-a="gpFarmJump">2군 투수 ↓</button>':'';
  return `${jump}<button type="button" class="btn small" data-a="gpPitchLayout">${gpPitchPacked()?'넓게 보기':'이전 배치'}</button>`;
}
function gpCallReason(p){
  if(!p||G.unemp||p.team!==G.user||!p.isP||p.e1)return '현재 2군 투수가 아닙니다.';
  if(!entryOn())return '1군 엔트리 운영 기간에 등록을 요청할 수 있습니다.';
  if(!G.mgr?.[G.user])return '감독이 없습니다.';
  return psEntryLockWhy(G.user,p,true)||(!canUp(p)?upWhy(p):'');
}
function gpReserves(){
  const head='<h3>2군 투수</h3>';
  if(!entryOn())return `<section class="gp-farm"><header>${head}</header><p>1군 엔트리 운영 기간에 등록을 요청할 수 있습니다.</p></section>`;
  const all=playersOf(G.user).filter(p=>p.isP&&!p.e1&&!(p.joinY>G.year)).map(p=>({p,why:gpCallReason(p),value:ovr(p)}));
  all.sort((a,b)=>Number(!!a.why)-Number(!!b.why)||b.value-a.value||a.p.id-b.p.id);
  const state=gpFarmUi.get(G);
  const ready=all.filter(x=>!x.why), f=state?.tid===G.user?state.pick:null;
  const current=f==='ready'||all.some(x=>String(x.p.id)===f)?f:'all';
  const rows=current==='all'?all:current==='ready'?ready:all.filter(x=>String(x.p.id)===current);
  const opt=(v,name)=>`<option value="${v}"${current===String(v)?' selected':''}>${esc(name)}</option>`;
  const select=`<select data-list-action="gpFarmPick" aria-label="2군 투수 선택">${opt('all','전체 '+all.length+'명')}${opt('ready','등록 가능 '+ready.length+'명')}${all.map(({p,why})=>opt(p.id,p.name+' · '+p.age+'세'+(why?' · 등록 불가':''))).join('')}</select>`;
  const html=rows.map(({p,why})=>{
    const line=entLine(p,'퓨처스',G.year), stat=line?`ERA ${line.era.toFixed(2)} · ${ipStr(line.ip)}이닝`:'퓨처스 기록 없음';
    const action=why?`<span class="gp-farm-why">등록 불가</span><small class="gp-farm-explain">${esc(why)}</small>${sp2UpBtn(p)}`:`<button type="button" class="btn small" data-a="gpRequestUp" data-v="${p.id}" aria-label="${esc(p.name)} 1군 등록 요청"${UI.advRun?' disabled':''}>등록 요청</button>`;
    return `<div class="gp-farm-row" data-farm="${p.id}">
      <button type="button" class="gp-farm-player" data-a="player" data-v="${p.id}">${avImg(p)}<span><b>${esc(p.name)}</b><small>${p.th==='좌'?'좌투':'우투'} · ${p.age}세</small></span></button>
      <div class="gp-farm-info"><span>${playerStateIcon(p,'cond')} 피로 ${Math.round(p.fat||0)}</span><small>${esc(stat)}</small></div>
      ${action}</div>`;
  }).join('');
  const msg=state?.notice;
  const result=msg&&state.tid===G.user&&msg.day===G.day
    ?`<p role="status" class="gp-call-status${msg.moves?' registered':''}">${msg.moves?'<span class="pill good">등록</span>':'<span class="pill warn">미등록</span>'}${esc(msg.text)}${msg.moves?`<br>${esc(msg.moves)}`:''}</p>`:'';
  return `<section class="gp-farm" tabindex="-1" aria-label="2군 투수 등록 요청"><header>${head}<span>등록 가능 ${ready.length}명</span>${select}</header>
    ${result}${html||'<p>해당하는 2군 투수가 없습니다.</p>'}</section>`;
}
/* gpDraft refreshes on a roster change. Restore only user edits, reconciling
   assignments against the new entry just as we do for an agreed plan. */
function gpAfterCall(before,edited){
  const next=gpDraft();
  if(before===next||!edited.size)return;
  const active=actOf(G.user), ids=new Set(active.map(p=>p.id));
  for(const k of edited){
    if(k==='rot'||k==='pen')continue;
    if((k==='lnR'||k==='lnL')&&before[k].some(([id])=>!ids.has(id)))next[k]=gpLnFix(before[k],next[k],G.user);
    else if(k==='php')next[k]=Object.fromEntries(Object.entries(before[k]).map(([h,id])=>[h,ids.has(id)?id:null]));
    else if(k==='pi')next[k]=Object.fromEntries(Object.entries(before[k]).filter(([id])=>ids.has(+id)));
    else next[k]=before[k];
  }
  if(edited.has('rot')||edited.has('pen')){
    const rot=before.rot.filter(id=>ids.has(id));
    for(const id of next.rot)if(rot.length<before.rot.length&&!rot.includes(id))rot.push(id);
    next.rot=rot;
    next.pen=gpPenFit(before.pen,active.filter(p=>p.isP&&!rot.includes(p.id)));
  }
}
Object.assign(A,{
  gpPitchLayout(){
    gpPitchCompact=!gpPitchPacked();
    try{localStorage.setItem('fo_pitch_board',gpPitchCompact?'packed':'spread');}catch(e){}
    render();
  },
  gpFarmJump(){
    if(UI.gpPv==='sq')A.gpPv('av');
    const list=document.querySelector('.gp-farm');
    list?.scrollIntoView({block:'start',inline:'nearest'});
    list?.focus({preventScroll:true});
  },
  gpFarmPick(v){
    const prev=gpFarmUi.get(G);
    gpFarmUi.set(G,{tid:G.user,pick:v,notice:prev?.tid===G.user?prev.notice:null});
    render();
  },
  gpRequestUp(v){
    if(UI.advRun||UI.cfm)return;
    const p=G.players[+v], why=gpCallReason(p);
    if(why){toast(why);return;}
    const before=gpDraft(), edited=gpChanged(before), club=G.user;
    const entry=playersOf(club).filter(x=>x.e1), full=entry.length>=entryLimit();
    saveConfirm({
      head:'1군 등록 요청',subj:`${p.name} 선수를 1군에 올려 달라고 요청할까요?`,
      lines:[`현재 엔트리 ${entry.length} / ${entryLimit()}명`,full?'엔트리가 가득 찼습니다. 등록되면 다른 선수 한 명이 말소됩니다.':'',
        edited.size?'작성 중인 경기 계획은 유지하고 엔트리에서 빠진 선수의 자리만 조정합니다.':''],
      warn:'감독이 거절할 수 있으며, 거절하면 감독과의 관계가 나빠질 수 있습니다.',
      no:'취소',ok:'등록 요청'
    },()=>{
      if(UI.advRun||club!==G.user||G.players[p.id]!==p||before!==gpDraft()||gpCallReason(p)){toast('엔트리가 바뀌었습니다. 다시 확인해 주세요.');return;}
      const text=reqEntry(p.id,true);
      if(p.e1)gpAfterCall(before,edited);
      const out=entry.find(x=>!x.e1);
      const reply=p.e1?`${G.mgr[club].name} 감독이 요청을 수락했습니다.`:text.includes(p.name)?text:p.name+' · '+text;
      const moves=p.e1?`${p.name} 1군 등록${out?' · '+out.name+' 말소':''}`:'';
      const notice={day:G.day,text:reply,moves};
      const prev=gpFarmUi.get(G), pick=prev?.tid===club?prev.pick:'all';
      gpFarmUi.set(G,{tid:club,pick:p.e1&&pick===String(p.id)?'all':pick,notice});
      UI.entMsg={id:p.id,t:text};
      UI.gpSel=null;UI.gpMenu=null;UI.gpRes=null;
      save();render();
      // A request near the bottom can leave the response above the visible rows.
      const result=document.querySelector('.gp-farm .gp-call-status');
      if(!result){toast(moves||reply);return;}
      requestAnimationFrame(()=>{
        if(!result.isConnected)return;
        const r=result.getBoundingClientRect();
        if(!result.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))
          result.closest('.gp-farm').scrollIntoView({block:'start',inline:'nearest'});
      });
    });
  }
});
