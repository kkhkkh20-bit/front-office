/* Imported draft and entry history. This page uses the actual entry year.
   The simulation's own draft grades use the selection year and remain separate. */
function rsHasPicks(){
  return !!(rsPickExtra(G).length||Object.values(G.players).some(p=>p.rsDraft)||(G.rsIntl?.players||[]).some(o=>o['지명 연도'])||
    Object.values(G.arch||{}).some(a=>a?.rsDraft));
}
function rsPickList(){
  const out=[], seen=new Set(), people=new Set();
  const push=(r,id)=>{
    if(!r.d||id!=null&&people.has(id))return;
    if(id!=null)people.add(id);
    const k=[r.name,r.birth,r.d.y,r.d.club].join('|');
    if(seen.has(k))return;
    seen.add(k);
    out.push(r);
  };
  for(const p of Object.values(G.players))if(p.rsDraft){
    push({p,name:p.name,birth:exlBirth(p),school:p.school,d:p.rsDraft,pos:posLabel(p),
      now:p.team==null?'무소속':tshort(p.team)},p.id);
  }
  for(const a of G.abroad||[])if(!a.back&&a.end==null&&(a.rsSource||a.pj)){
    let p=a.fr;
    if(a.pj)try{p=JSON.parse(a.pj);}catch(_){continue;}
    if(p?.rsDraft)push({name:a.name,birth:a.rsSource?.birth||exlBirth(p),school:p.school,d:p.rsDraft,pos:a.pos,now:a.club||a.lg},a.id);
  }
  for(const a of Object.values(G.arch||{}))if(a?.rsDraft)push({name:a.name,birth:a.rsBirth,school:a.school,d:a.rsDraft,
    pos:a.isP?'투수':POSK[a.pos]||a.pos,now:a.retY?'은퇴':'이력만'},a.id);
  for(const r of rsPickExtra(G))push({...r,now:'이력만'});
  return out;
}
function rsPickContent(list,f){
  const first=d=>d.round===1||/1차|일차/.test(d.kind);
  const starter=d=>/육성|신고|연습생/.test(d.kind);
  const order=d=>/1차|일차/.test(d.kind)?-2:/우선/.test(d.kind)?-1:d.no||d.round*100||99999;
  const term=(f.q||'').trim().toLowerCase();
  const sel=list.filter(r=>(!f.y||r.d.y===+f.y)&&(!f.club||r.d.club===f.club)&&
    (!f.group||(f.group==='top'?first(r.d):f.group==='dev'?starter(r.d):!!r.p))&&
    (!term||[r.name,r.d.club,r.pos,r.school,r.now].some(v=>v&&String(v).toLowerCase().includes(term))));
  sel.sort((a,b)=>(b.d.y||0)-(a.d.y||0)||order(a.d)-order(b.d)||a.name.localeCompare(b.name,'ko'));
  const counts=`<div class="small muted rs-pick-info">${sel.length.toLocaleString('ko-KR')}명 · 1차 지명·1라운드 ${sel.filter(o=>first(o.d)).length}명 · 명단 밖은 이력만 표시</div>`;
  if(!sel.length)return counts+'<p class="small">선택한 조건에 맞는 이력이 없습니다. 연도나 구단을 바꿔 보세요.</p>';
  const pageSize=120, page=Math.min(Math.max(0,f.page||0),Math.ceil(sel.length/pageSize)-1);
  const rows=sel.slice(page*pageSize,(page+1)*pageSize).map(({d,name,school,p,pos,now,birth})=>{
    const group=[d.kind&&d.kind!=='신인 드래프트'?d.kind:'',d.round?d.round+'라운드':''].filter(Boolean).join(' ')||d.kind||'지명';
    return `<li class="rs-pick-item${p&&p.team===G.user?' mine':''}">
      <div><b>${d.no?'전체 '+d.no+'순위':esc(group)}</b><small>${d.y?d.y+'년':'연도 미상'}${d.no?' · '+esc(group):''}</small></div>
      <div>${p?`<button class="lnk" data-a="player" data-v="${p.id}">${esc(name)}</button>`:'<b>'+esc(name)+'</b>'} <span class="small muted">${esc(POSK[pos]||pos||'')}</span>
        <small>${esc([school,birth].filter(Boolean).join(' · '))}</small></div>
      <div><b>${esc(d.club||'미확인')}</b><small>${now==='이력만'||now==='은퇴'?now:'현재 '+esc(now)}</small></div>
      <div class="rs-pick-pot">${p?abilPot(p,rpOwnView(p,scoutReport(p))):'<span class="muted">–</span>'}</div>
    </li>`;
  }).join('');
  return counts+`<div class="rs-pick-head small muted"><span>지명 순번</span><span>선수 · 출신</span><span>지명 구단</span><span>능력 · 잠재력</span></div>
    <ol class="rs-pick-results ui-scroll">${rows}</ol>`+(sel.length>pageSize?
      `<div class="row"><button class="btn small" data-a="rsPicksPage" data-v="${page-1}" ${page?'':'disabled'}>이전</button>${page+1} / ${Math.ceil(sel.length/pageSize)}
      <button class="btn small" data-a="rsPicksPage" data-v="${page+1}" ${(page+1)*pageSize>=sel.length?'disabled':''}>다음</button></div>`:'');
}
function rsPickBoard(){
  const list=rsPickList();
  const years=[...new Set(list.map(r=>r.d.y).filter(Boolean))].sort((a,b)=>b-a);
  const clubs=[...new Set(list.map(r=>r.d.club).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
  const f=UI.rsPickFilter??={y:years[0]||''};
  if(f.y&&!years.includes(+f.y))f.y=years[0]||'';
  if(f.club&&!clubs.includes(f.club))f.club='';
  const select=(key,label,values)=>`<select data-rs-pick="${key}" aria-label="${label}"><option value="">${label}</option>${values.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(f[key])?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  return `<section class="card rs-pick-card">
    <div class="row between"><h2 class="sec">지명·입단 이력</h2><button class="btn small" data-a="rsPicksReset">전체 보기</button></div>
    <div class="rs-pick-filters">
      ${select('y','모든 연도',years.map(y=>[y,y+'년']))}
      ${select('club','모든 구단',clubs.map(c=>[c,c]))}
      ${select('group','전체 구분',[['top','1차·1라운드'],['dev','육성·신고'],['now','현 명단']])}
      <input type="search" data-rs-pick="q" aria-label="선수·학교·소속 검색" placeholder="이름·학교·소속" value="${esc(f.q||'')}" maxlength="48">
    </div>
    <div data-rs-pick-list>${rsPickContent(list,f)}</div>
    <p class="small muted keep">로스터에 입력한 입단 연도 기준입니다. 1차 지명에는 전체 순번이 없을 수 있습니다. 누락된 선수는 집계에서 빠집니다.</p>
  </section>`;
}
Object.assign(A,{
  rsPicksGo(v){ UI.rsPickFilter={y:+v};UI.drv='rsPicks';A.go('transfer:draft'); },
  rsPicksReset(){ UI.rsPickFilter={};render(); },
  rsPicksPage(v){if(UI.rsPickFilter){UI.rsPickFilter.page=+v;render();}}
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{
    const key=e.target?.dataset?.rsPick;
    if(!['q','y','group','club'].includes(key)||UI.drv!=='rsPicks')return;
    const f=UI.rsPickFilter, panel=document.querySelector('[data-rs-pick-list]');
    if(!f||!panel)return;
    f[key]=e.target.value; f.page=0;
    panel.innerHTML=rsPickContent(rsPickList(),f);
  });
}
