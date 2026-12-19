/* One read-only directory for both navigation paths. Only the display projection is
   searchable/sortable. Keep the controls local to the current game, out of saves. */
const playerDirectory=(()=>{
  const sessions=new WeakMap(), roles=[['all','전체'],['bat','야수'],['pit','투수']];
  const scopes=[['','구분 전체'],['one','1군'],['two','2군'],['dev','육성'],['mil','군 복무'],['join','입단 예정'],['fa','FA'],['free','무적']];
  const labels=Object.fromEntries(scopes);
  const reports=[['','전체'],['known','잠재력 확인'],['unknown','잠재력 미확인']];
  const origins=[['','전체'],['domestic','국내 선수'],['foreign','외국인 선수']];
  const tools=cols=>cols.filter(([k])=>k.startsWith('t_')).map(([k,l])=>[k.slice(2),l]);
  const bat=tools(RCOL_AB_B), pit=[...tools(RCOL_AB_P),['velo','평균 구속']];
  const fields=kind=>kind==='pit'?pit:kind==='bat'?bat:[];
  const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/g,'');
  const collator=new Intl.Collator('ko',{numeric:true});
  const base=()=>({q:'',kind:'all',club:'',pos:'',scope:'',origin:'',rating:'',hand:'',minAge:'',maxAge:'',minCur:'',minPot:'',tool:'',minTool:'',sort:'cur',dir:-1});
  function reset(){sessions.delete(G);}
  function session(){
    let s=sessions.get(G);
    if(!s||s.user!==G.user){s={user:G.user,filters:base()};sessions.set(G,s);}
    // Resigning keeps the same G.user id but removes the relative club option.
    if(G.unemp&&s.filters.club==='others')s.filters.club='';
    if(s.small!==dv20()){
      s.small=dv20();s.filters.minCur='';
      if(s.filters.tool!=='velo')s.filters.tool=s.filters.minTool='';
    }
    return s;
  }
  function positions(kind){
    const of=k=>publicRosterPositionOptions(k).slice(1);
    return [['','포지션 전체'],...(kind==='bat'?[]:of('pit')),...(kind==='pit'?[]:of('bat'))];
  }
  function clubs(){
    return [['','구단 전체'],...(!G.unemp?[['others','타 구단']]:[]),
      ...G.teams.map(t=>[String(t.id),tname(t.id)]),['none','소속 없음']];
  }
  function snapshot(){
    const teams=new Map(G.teams.map(t=>[t.id,{club:tnick(t),full:tname(t.id)}]));
    const fa=new Set(G.fa&&!G.fa.closed?G.fa.pool:[]),active=entryOn(),first=new Set();
    // When registration is closed the roster shows the projected lineup and bullpen.
    if(!active)for(const t of G.teams){
      const d=depth(t.id);
      for(const p of [...d.start,...d.bench,...d.sp,...d.pen])first.add(p.id);
    }
    const rows=[];
    for(const p of Object.values(G.players)){
      if(!p||p.prospect||p.persona||p.retired||p.fdPool)continue;
      const club=teams.get(p.team);
      if(!club&&(p.team!=null||(!fa.has(p.id)&&!isFree(p))))continue;
      const scope=!club?(fa.has(p.id)?'fa':'free'):p.joinY>G.year?'join':milServing(p)?'mil':p.ys?'dev':
        (active?p.e1:first.has(p.id))?'one':'two';
      const report=leagueCurrentReport(p),shown=scoutShow(p,report),cur=ovrMine(p)?dvSeen(p):shown.cur?.mid;
      const pos=p.isP?scoutPitchSlot(p,report):p.pos;
      const position=p.isP?(pos==='SP'?'선발':pos==='RP'?'불펜':'투수'):(POSK[pos]||pos||'야수');
      const name=String(p.name||'이름 없음'),full=club?.full||'소속 없음',teamName=club?.club||'무소속';
      const row={id:p.id,name,tid:p.team,club:teamName,full,scope,age:p.age,kind:p.isP?'pit':'bat',
        foreign:!!p.foreign,th:p.th,bt:p.bt,hand:(p.th||'–')+'투'+(p.bt||'–')+'타',pos,position,
        query:norm(name+' '+full+' '+teamName),cur,est:cur!=null&&!shown.exact&&!ovrMine(p),
        pot:report.ofp==null?null:potTierP(report,p)?.st};
      for(const t of shown.tools)if(Number.isFinite(t.mid))row[t.k]=t.mid;
      if(p.isP)row.velo=reportVelocity(p,report)?.avg;
      rows.push(row);
    }
    return rows;
  }
  function selectRows(rows,f){
    const q=norm(f.q);
    const matches=r=>{
      if(f.kind!=='all'&&r.kind!==f.kind||q&&!r.query.includes(q))return false;
      if(f.club==='others'?(r.tid==null||r.tid===G.user):f.club==='none'?r.tid!=null:f.club&&f.club!==String(r.tid))return false;
      if(f.pos==='IF'?!['1B','2B','3B','SS','DH'].includes(r.pos):f.pos==='OF'?!['LF','CF','RF'].includes(r.pos):f.pos&&r.pos!==f.pos)return false;
      if(f.scope&&r.scope!==f.scope||f.origin&&(f.origin==='foreign')!==r.foreign)return false;
      if(f.rating&&(f.rating==='known')!==(r.pot!=null))return false;
      if(f.hand&&f.hand!==(f.hand.endsWith('투')?r.th+'투':r.bt+'타'))return false;
      if(f.minAge&&!(r.age>=+f.minAge)||f.maxAge&&!(r.age<=+f.maxAge))return false;
      if(f.minCur&&!(r.cur>=+f.minCur)||f.minPot&&!(r.pot>=+f.minPot))return false;
      if(f.tool&&f.minTool&&!(r[f.tool]>=+f.minTool))return false;
      return true;
    };
    const cmp=(a,b)=>a==null||b==null?(a==null)-(b==null):f.dir*(typeof a==='string'?collator.compare(a,b):a-b);
    const key=r=>f.sort==='scope'?scopes.findIndex(([k])=>k===r.scope):r[f.sort];
    return rows.filter(matches).sort((a,b)=>cmp(key(a),key(b))||collator.compare(a.name,b.name)||collator.compare(a.id,b.id));
  }
  const titleCols=[['name','선수'],['club','구단'],['position','포지션'],['scope','구분'],['age','나이'],['hand','투타'],['cur','종합'],['pot','잠재력']];
  const columns=kind=>[...titleCols,...fields(kind)];
  const ascending=k=>['name','club','position','scope','age','hand'].includes(k);
  function opts(list,value){
    return list.map(([k,l])=>`<option value="${esc(k)}"${k===value?' selected':''}>${esc(l)}</option>`).join('');
  }
  function sortOptions(f){
    return opts(columns(f.kind).flatMap(([k,l])=>[ascending(k)?1:-1,ascending(k)?-1:1].map(d=>[k+':'+d,(k==='velo'?'구속':l)+(d===1?' ↑':' ↓')])),f.sort+':'+f.dir);
  }
  const skills=(r)=>r.kind==='pit'?pit:bat;
  function head(f){
    const cell=([k,label])=>{
      const sort=k===f.sort?(f.dir<0?'descending':'ascending'):'none';
      return `<th class="pd-${k}" scope="col" aria-sort="${sort}"><button type="button" data-a="pdSort" data-v="${k}">${label}${k==='velo'?'<span class="sr-only"> (km/h)</span>':''}${k===f.sort?`<span aria-hidden="true">${f.dir<0?'▼':'▲'}</span>`:''}</button></th>`;
    };
    return '<tr>'+columns(f.kind).map(cell).join('')+(f.kind==='all'?'<th scope="col" class="pd-ability">세부 능력치</th>':'')+'</tr>';
  }
  function grade(r,k){
    const n=r[k];
    if(n==null)return '<span class="pd-missing">–</span>';
    if(k==='velo')return `<b>${n}<small> km/h</small></b>`;
    return `<b style="color:${ratingTextInk(n)}">${n}</b>`;
  }
  function row(r,mixed){
    const current=r.cur==null?'<span class="pd-missing">미확인</span>':(r.est?'<span class="pd-est">추정</span>':'')+ratingChip(r.cur);
    const stars=r.pot==null?'<span class="pd-missing">미확인</span>':potStars(r.pot);
    const tools=skills(r).map(([k,l])=>mixed?
      `<span><span>${k==='velo'?'구속':l}</span>${grade(r,k)}</span>`:
      `<td class="pd-detail pd-${k}"><span>${k==='velo'?'구속':l}</span>${grade(r,k)}</td>`).join('');
    return `<tr${rowTap('player',r.id)}><td class="pd-name"><div><span class="pd-face" aria-hidden="true"></span><b>${esc(r.name)}</b></div></td>
      <td class="pd-club" title="${esc(r.full)}">${esc(r.club)}</td><td class="pd-position">${esc(r.position)}</td><td class="pd-scope">${labels[r.scope]}</td><td class="pd-age">${r.age}세</td><td class="pd-hand">${esc(r.hand)}</td>
      <td class="pd-cur">${current}</td><td class="pd-pot">${stars}</td>${mixed?`<td class="pd-ability"><div>${tools}</div></td>`:tools}</tr>`;
  }
  // Bind only nearby portraits. Every name and grade is in the list from the start.
  function portraits(root){
    const list=root.querySelector('.pd-list');
    list._pdPortraits?.disconnect();
    if(typeof IntersectionObserver==='undefined')return;
    const io=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
        io.unobserve(e.target);
        const p=G.players[e.target.closest('tr').dataset.v];
        if(p)e.target.innerHTML=avImg(p);
      }
    },{root:list,rootMargin:'180px 0px'});
    list._pdPortraits=io;
    for(const el of list.querySelectorAll('.pd-face'))io.observe(el);
  }
  function summary(f){
    const age=f.minAge&&f.maxAge?f.minAge+'~'+f.maxAge+'세':f.minAge?f.minAge+'세 이상':f.maxAge?f.maxAge+'세 이하':'';
    const skill=[...bat,...pit].find(([k])=>k===f.tool)?.[1];
    return [f.scope&&labels[f.scope],f.origin&&origins.find(([k])=>k===f.origin)[1],f.hand,age,
      f.rating&&reports.find(([k])=>k===f.rating)[1],f.minPot&&'잠재력 ★'+f.minPot+' 이상',
      f.minCur&&'종합 '+f.minCur+' 이상',f.minTool&&skill+' '+f.minTool+(f.tool==='velo'?'km/h':'')+' 이상'].filter(Boolean);
  }
  const count=(found,total)=>found===total?total+'명':found+' / '+total+'명';
  const filterLabel=f=>summary(f).length?'필터 '+summary(f).length:'필터';
  function result(rows,f){
    return rows.length?rows.map(r=>row(r,f.kind==='all')).join(''):
      `<tr class="pd-empty"><td colspan="${columns(f.kind).length+Number(f.kind==='all')}">조건에 맞는 선수가 없습니다. <button type="button" class="btn" data-a="pdReset">전체 보기</button></td></tr>`;
  }
  function view(){
    const s=session(),f=s.filters;
    s.rows=snapshot();
    const found=selectRows(s.rows,f);
    requestAnimationFrame(()=>{const root=document.querySelector('#app .pdir');if(root)portraits(root);});
    return `<section class="pdir card ws-own nolink" aria-label="전체 선수 검색" data-kind="${f.kind}">
      <header class="ui-bar pd-bar">
        <h2>전체 선수 <span class="pd-count" role="status">${count(found.length,s.rows.length)}</span></h2>
        <div class="seg" role="group" aria-label="선수 유형">${roles.map(([k,l])=>`<button type="button" class="${k===f.kind?'on':''}" data-a="pdKind" data-v="${k}" aria-pressed="${k===f.kind}">${l}</button>`).join('')}</div>
        <input type="search" class="pd-search" aria-label="선수 이름 또는 구단 검색" placeholder="선수 이름·구단" value="${esc(f.q)}" maxlength="60" autocomplete="off" enterkeyhint="search">
        <label class="pd-pick"><select data-pd="club" aria-label="구단">${opts(clubs(),f.club)}</select></label>
        <label class="pd-pick"><select data-pd="pos" aria-label="포지션">${opts(positions(f.kind),f.pos)}</select></label>
        <label class="pd-pick pd-order"><select data-pd="order" aria-label="정렬">${sortOptions(f)}</select></label>
        <div class="pd-actions"><button type="button" class="btn" data-a="pdFilters" aria-haspopup="dialog">${filterLabel(f)}</button>
        <button type="button" class="btn" data-a="pdReset">초기화</button></div>
      </header>
      <div class="pd-summary">${esc(summary(f).join(' · '))}</div>
      <div class="tw ws-scroll pd-list" data-ws-fixed data-tw-scroll tabindex="0" role="region" aria-label="선수 검색 결과">
        <table aria-label="전체 선수와 현재 능력치"><thead>${head(f)}</thead><tbody>${result(found,f)}</tbody></table>
      </div>
    </section>`;
  }
  function update(next){
    const root=document.querySelector('#app .pdir');
    if(!root)return;
    const s=session(),f=s.filters,prev=f.kind;
    Object.assign(f,next);
    if(!positions(f.kind).some(([k])=>k===f.pos))f.pos='';
    if(!columns(f.kind).some(([k])=>k===f.sort)){f.sort='cur';f.dir=-1;}
    if(f.tool&&f.kind!=='all'&&!fields(f.kind).some(([k])=>k===f.tool))f.tool=f.minTool='';
    const found=selectRows(s.rows,f), list=root.querySelector('.pd-list');
    root.dataset.kind=f.kind;
    for(const b of root.querySelectorAll('[data-a="pdKind"]')){
      const on=b.dataset.v===f.kind;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
    }
    const input=root.querySelector('.pd-search');
    if(input.value!==f.q)input.value=f.q;
    root.querySelector('[data-pd="club"]').value=f.club;
    const pos=root.querySelector('[data-pd="pos"]');
    if(prev!==f.kind)pos.innerHTML=opts(positions(f.kind),f.pos);
    pos.value=f.pos;
    root.querySelector('[data-pd="order"]').innerHTML=sortOptions(f);
    root.querySelector('[data-a="pdFilters"]').textContent=filterLabel(f);
    root.querySelector('.pd-summary').textContent=summary(f).join(' · ');
    root.querySelector('.pd-count').textContent=count(found.length,s.rows.length);
    const focus=document.activeElement?.closest('.pd-list thead button')?.dataset.v;
    if(!('q' in next)||Object.hasOwn(next,'sort'))root.querySelector('thead').innerHTML=head(f);
    root.querySelector('tbody').innerHTML=result(found,f);
    wsTarget(list);list.scrollLeft=0;
    portraits(root);
    if(focus)root.querySelector('thead [data-v="'+focus+'"]')?.focus({preventScroll:true});
  }
  function filterSheet(){
    const s=session(),f=s.filters,cap=dv20()?80:100;
    const pick=(k,L,label)=>`<label>${label}<select name="${k}">${opts(L,f[k])}</select></label>`;
    const num=(k,l,max=cap,ph='제한 없음')=>`<label>${l}<input type="number" inputmode="numeric" name="${k}" min="1" max="${max}" placeholder="${ph}" value="${f[k]}"></label>`;
    const ratings=f.kind==='all'?[...bat,...pit.map(([k,l])=>[k,l==='체력'?'투수 체력':l])]:fields(f.kind);
    const sheet=`<form class="pd-filters">
      ${pick('scope',scopes,'선수 구분')}
      ${pick('origin',origins,'국내·외국인')}
      ${num('minAge','최소 나이',99)}${num('maxAge','최대 나이',99)}
      ${pick('hand',[['','전체'],...['우투','좌투','우타','좌타','양타'].map(x=>[x,x])],'투타')}
      ${pick('rating',reports,'잠재력 평가')}
      ${num('minCur','최소 종합',cap,dv20()?'20~80':'100점 척도')}
      ${pick('minPot',[['','제한 없음'],...[1,1.5,2,2.5,3,3.5,4,4.5,5].map(n=>[String(n),'★ '+n+' 이상'])],'최소 잠재력')}
      ${pick('tool',[['','선택 안 함'],...ratings.map(([k,l])=>[k,k==='vit'&&f.kind==='all'?'야수 체력':l])],'세부 능력치')}
      ${num('minTool','최소 수치',cap)}
      <p>${G.unemp?'현재 능력치는 공개된 평가를 따릅니다.':'같은 리그의 선수는 2군·육성 선수까지 현재 능력치를 볼 수 있습니다.'} 잠재력은 평가가 없으면 ‘미확인’으로 표시합니다.</p>
      <div><button type="button" class="btn" data-cpick="clear">필터 초기화</button><button type="submit" class="btn primary"></button></div>
    </form>`;
    listSheetOpen('선수 상세 필터',sheet,()=>{
      for(const control of form.querySelectorAll('select,input'))control.value='';
      refresh();
    },()=>document.querySelector('#app .pdir [data-a="pdFilters"]'));
    const form=LIST_SHEET.dialog.querySelector('form'),el=form.elements;
    function refresh(){
      const speed=el.tool.value==='velo';
      el.minTool.disabled=!el.tool.value;
      if(el.minTool.disabled)el.minTool.value='';
      el.minTool.required=!el.minTool.disabled;
      el.minTool.max=speed?200:cap;
      el.minTool.placeholder=speed?'km/h':el.tool.value?(dv20()?'20~80':'100점 척도'):'먼저 선택';
      el.maxAge.setCustomValidity(el.minAge.value&&el.maxAge.value&&+el.maxAge.value<+el.minAge.value?'최대 나이가 최소 나이보다 작습니다.':'');
      const options=Object.fromEntries(new FormData(form));options.minTool=el.minTool.value;
      form.querySelector('[type="submit"]').textContent=form.matches(':valid')?selectRows(s.rows,{...f,...options}).length+'명 보기':'적용';
      return options;
    }
    form.addEventListener('input',refresh);
    form.addEventListener('change',refresh);
    form.addEventListener('submit',e=>{e.preventDefault();const options=refresh();if(!form.reportValidity())return;listSheetClose();update(options);});
    refresh();
  }
  document.addEventListener('change',e=>{
    const sel=e.target;
    if(!sel.matches?.('.pdir select[data-pd]'))return;
    const key=sel.dataset.pd;
    if(key==='order'){const [sort,d]=sel.value.split(':');update({sort,dir:Number(d)});}
    else if(key==='club'||key==='pos')update({[key]:sel.value});
  });
  function search(e){
    const el=e.target;
    if(el.matches?.('.pdir .pd-search')&&el.isConnected&&el.value!==session().filters.q)update({q:el.value});
  }
  document.addEventListener('input',e=>{if(!e.isComposing)search(e);});
  document.addEventListener('compositionend',search);
  Object.assign(A,{
    pdKind(kind){update({kind});},
    pdReset(){update(base());},
    pdFilters:filterSheet,
    pdSort(sort){const f=session().filters;update({sort,dir:f.sort===sort?-f.dir:ascending(sort)?1:-1});}
  });
  return {view,reset};
})();
