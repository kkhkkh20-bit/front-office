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

/* Display old clubs under the names recorded at the time. Do not create
   dummy teams or include a historical result twice in the league list. */
function rsPreTitlesView(H){
  const r=G.rosterSet; if(!r?.heritage)return '';
  const have=new Set(H.map(h=>h.y)), rows=new Map();
  for(const [id,years] of Object.entries(r.titles||{}))for(const y of years)if(!have.has(y))rows.set(y,{y,tid:+id,kind:'ks'});
  for(const e of r.heritage.events)if(e.kind&&!have.has(e.y))rows.set(e.y,e);
  if(!rows.size)return '';
  return csec('시작 전 우승 기록',`<details><summary>${rows.size}시즌 · 당시 구단명으로 보기</summary>
    <div class="tw"><table><thead><tr><th>연도</th><th>우승 구단</th><th>우승 구분</th></tr></thead>
    <tbody>${[...rows.values()].sort((a,b)=>b.y-a.y).map(e=>`<tr><td>${e.y}</td><td>${esc(e.club||tfull(e.tid))}</td><td>${RS_STORY_TITLES[e.kind]}</td></tr>`).join('')}</tbody></table></div></details>`);
}
function rsSquadHeritage(tid){
  const z=rsLoreFor(pickWorld(),tid);
  if(!z)return '';
  const years=z.titles.map(t=>t.y+(t.kind==='league'?' 통합':''));
  return `<details class="tp-heritage"><summary>구단 역사 · 우승 ${years.length}회 · 인물 ${z.legends.length}명</summary>
    ${years.length?`<p><b>우승</b> ${years.join(' · ')}</p>`:''}
    ${z.legends.length?`<p><b>인물</b> ${z.legends.map(p=>esc(p.name)+(p.retiredNo?' ('+p.no+'번 영구결번)':'')).join(' · ')}</p>`:''}
    ${clubLoreTimeline(z.events)}</details>`;
}

/* Keep these longer, optional sections inside the selected club. The user
   need not find a different sheet or type an internal team number. */
function rseHeritageScope(s,k){
  if(!s?.detail||s.tab!=='c'||s.saving||!Object.hasOwn(RS_HERITAGE,k))return null;
  const clubs=s.sheets.구단, row=clubs[s.detail], h=rseHead(clubs);
  if(!row)return null;
  const tid=exlText(row[h.indexOf('id')]), sheet=s.sheets[k]||[RS_HERITAGE[k].slice()], head=rseHead(sheet);
  if(!/^\d+$/.test(tid))return null;
  const names=[tid,exlText(row[h.indexOf('구단명')]),exlText(row[h.indexOf('약칭')])].filter(Boolean);
  const owns=i=>!!(i>0&&sheet[i]&&names.includes(exlText(sheet[i][head.indexOf('구단 번호')])));
  return {tid,sheet,head,owns};
}
function rseIconClashes(s){
  const ctx=rseHeritageScope(s,'구단인물');
  if(!ctx)return [];
  const {head,sheet,owns}=ctx, nos=new Set();
  for(let i=1;i<sheet.length;i++)if(owns(i)){
    const val=col=>exlText(sheet[i][head.indexOf(col)]);
    if(/^(?:예|Y|1|O|TRUE)$/i.test(val('영구결번'))&&/^\d{1,2}$/.test(val('등번호')))nos.add(+val('등번호'));
  }
  const t=rsTeamRows(s.sheets).get(+ctx.tid), players=s.sheets.선수;
  if(!t||!nos.size||!players?.length)return [];
  const h=rseHead(players), team=h.indexOf('구단'), num=h.indexOf('등번호'), name=h.indexOf('이름');
  return players.filter((r,i)=>i&&exlText(r[team])&&[t.name,t.abbr].includes(exlText(r[team]))&&exlText(r[num])&&nos.has(+r[num])).map(r=>({r,num,label:exlText(r[name])+' '+r[num]+'번'}));
}
function rseIconAlert(s){
  const q=rseIconClashes(s);
  return q.length?`<p class="small warn">현역 등번호와 겹칩니다. ${q.map(v=>esc(v.label)).join(' · ')}</p>
    <button class="btn small" data-a="rseFreeNumbers">겹치는 현역 번호 자동 배정</button>`:'';
}
A.rseFreeNumbers=function(){
  const s=UI.rse, q=rseIconClashes(s);
  if(!q.length)return;
  rseSnapMany(s,['선수']);
  for(const x of q)x.r[x.num]='';
  rseTouched(s);
  const msg=document.querySelector('[data-rsh-alert]');
  if(msg)msg.textContent='겹친 번호를 비웠습니다. 시작할 때 남은 번호를 배정합니다.';
};
function rseHeritageView(s,k){
  const ctx=rseHeritageScope(s,k);if(!ctx)return '';
  const {sheet,head,owns}=ctx, icon=k==='구단인물', rows=sheet.map((r,i)=>i).filter(owns);
  const l=icon?'레전드·영구결번':'구단 연혁';
  const pick={'우승 구분':['한국시리즈','전·후기 통합'],'구분':['레전드','상징','인기 선수'],'교류':['예','아니오'],'영구결번':['예','아니오']};
  const item=i=>{
    const r=sheet[i], val=c=>exlText(r[head.indexOf(c)]);
    const title=icon?[val('이름')||'새 인물',val('등번호')?val('등번호')+'번':'',val('영구결번')==='예'?'영구결번':'']:[val('연도')||'새 연혁',val('우승 구분'),val('내용')];
    // A preset figure (인물 id) keeps its number, flags and tier; only its text changes.
    const preset=icon&&!!val(RS_ICON_ID);
    const fields=RS_HERITAGE[k].slice(1).map(label=>{
      const j=head.indexOf(label), v=val(label), lock=preset&&!['이름','포지션','활동 기간','소개'].includes(label);
      const data=`data-rsh-input="${k}:${i}:${j}" aria-label="${label}"${lock?' disabled':''}`;
      if(j<0||label===RS_ICON_ID)return '';
      const choices=pick[label], number=['연도','결번 연도','등번호'].includes(label);
      const inp=choices?`<select ${data}><option value="">${label==='우승 구분'?'일반 연혁':label==='구분'?'기본 (레전드)':'기본 (아니오)'}</option>${[...new Set([...choices,...(v?[v]:[])])].map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('')}</select>`:
        ['소개','내용'].includes(label)?`<textarea rows="2" ${data} maxlength="180">${esc(v)}</textarea>`:`<input ${data} ${number?'inputmode="numeric"':''} value="${esc(v)}">`;
      return `<label class="rse-field"><span>${label}</span><span>${inp}</span></label>`;
    }).join('');
    return `<details class="rsh-item" data-rsh-row="${i}"><summary>${esc(title.filter(Boolean).join(' · '))}</summary>
      <div class="rse-fields">${fields}</div><button class="btn small" data-a="rseHeritageRow" data-v="${k}:${i}">${icon?'인물':'연혁'} 삭제</button></details>`;
  };
  return `<details class="rse-special rsh-box" data-rsh="${k}"><summary>${l} ${rows.length}${icon?'명':'건'}</summary>
    <p class="small muted">${icon?'영구결번을 예로 지정한 번호만 비워 둡니다. 교류를 켜면 게임 속 인터뷰와 행사에 참여할 수 있습니다. 기본 인물은 이름·포지션·활동 기간·소개를 고칠 수 있고, 인물을 추가하거나 삭제하면 이 구단 인물 전체를 새로 정합니다.':'시작 전 기록을 추가하면 이 구단의 기본 역사와 결번을 대체합니다. 우승 연도 칸과 같은 기록은 한 번만 셉니다.'}</p>
    ${icon?`<div class="small" role="status" data-rsh-alert>${rseIconAlert(s)}</div>`:''}
    <button class="btn small" data-a="rseHeritageRow" data-v="${k}:0">+ ${icon?'인물':'연혁'} 추가</button>${rows.map(item).join('')}</details>`;
}
A.rseHeritageRow=function(v){
  const [k,n]=v.split(':'), i=+n, s=UI.rse, ctx=rseHeritageScope(s,k);if(!ctx)return;
  const {sheet,head,tid,owns}=ctx, box=document.querySelector('[data-rsh="'+k+'"]');
  if(!box||i!==0&&!owns(i))return;
  s.sheets[k]=sheet;rseSnapMany(s,[k]);
  // Adding or removing a person makes this club's list the whole set, so its rows stop naming preset figures.
  const idc=head.indexOf(RS_ICON_ID);
  if(k==='구단인물'&&idc>=0)for(let r=1;r<sheet.length;r++)if(owns(r))sheet[r][idc]='';
  if(i===0)sheet.splice(1,0,head.map(c=>c==='구단 번호'?tid:''));
  else sheet.splice(i,1);
  rseTouched(s);
  box.outerHTML=rseHeritageView(s,k);
  const next=document.querySelector('[data-rsh="'+k+'"]');
  next.open=true;
  if(!i){
    const added=next.querySelector('.rsh-item');added.open=true;
    added.querySelector('[data-rsh-input]').focus();
  }else next.querySelector('button').focus({preventScroll:true});
};
document.addEventListener('input',e=>{
  const el=e.target, data=el.dataset?.rshInput;
  if(!data||!UI.title||UI.sstep!=='rsedit')return;
  const [k,i,j]=data.split(':'), s=UI.rse, ctx=rseHeritageScope(s,k);
  if(!ctx||!ctx.owns(+i)||!RS_HERITAGE[k].slice(1).includes(ctx.head[j])||ctx.head[j]===RS_ICON_ID)return;
  const {sheet,head}=ctx, row=sheet[i];
  if(el.dataset.rshEdited!=='1'){rseSnapMany(s,[k]);el.dataset.rshEdited='1';}
  row[j]=el.value;rseTouched(s);
  if(k==='구단인물'&&['영구결번','등번호'].includes(head[j]))el.closest('[data-rsh]').querySelector('[data-rsh-alert]').innerHTML=rseIconAlert(s);
  const val=col=>exlText(row[head.indexOf(col)]);
  const title=k==='구단인물'?[val('이름')||'새 인물',val('등번호')?val('등번호')+'번':'',val('영구결번')==='예'?'영구결번':'']:[val('연도')||'새 연혁',val('우승 구분'),val('내용')];
  el.closest('.rsh-item').querySelector('summary').textContent=title.filter(Boolean).join(' · ');
});
document.addEventListener('focusout',e=>{if(e.target.dataset?.rshEdited)delete e.target.dataset.rshEdited;});
