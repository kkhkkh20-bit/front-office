/* Alumni are read from the current league. Search, paging and the selected
   profile live only in the UI, separate from the director and the draft. */
const HSAL_PAGE=12;
const HSAL_LEGEND_HELP='명예의 전당, 구단 영구결번, 구단 레전드 등급, 리그 초창기 레전드 또는 은퇴 선수 명성 70 이상인 동문입니다. 여러 조건에 해당해도 한 명으로 셉니다. 게임 배정은 실제 졸업 기록 없이 게임이 정한 모교입니다.';
const hsalLink=(n,label='졸업생 근황')=>`<button class="btn small" data-a="hsalOpen" data-v="${esc(n)}">${label} ›</button>`;
const hsalState=n=>UI.hsal?.school===n?UI.hsal:{};
const hsalWar=r=>Number.isFinite(r.stat?.war)?r.stat.war:-Infinity;
const hsalLegendSort=(a,b)=>b.honors.length-a.honors.length||hsalWar(b)-hsalWar(a)||a.n.localeCompare(b.n,'ko');
function hsalPortrait(r){
  if(r.ob)return avImg({...obAvO(r.ob,obWhere(r.ob)),portraitReadOnly:true});
  if(r.player&&!r.player.prospect&&r.player.team!=null)return clubProfileAvatar(r.player);
  return schBadge(r.hs,42);
}
function hsalLegendBox(n){
  const legends=hsalRows(n).filter(r=>r.honors.length).sort(hsalLegendSort);
  const list=legends.map(r=>`<button type="button" class="hsal-medal" data-a="hsalLegend" data-v="${esc(String(r.id))}">
    ${hsalPortrait(r)}<span><b>${esc(r.n)}</b><small>${esc(r.honors[0])}</small>${r.assigned?'<small class="muted">게임 배정</small>':''}</span></button>`).join('');
  const title='출신 레전드 '+legends.length+'명 '+hiI(HSAL_LEGEND_HELP);
  return fxBox('fxc-sch hsal-wall',fxHead(title),list||chNone('아직 선정된 동문이 없습니다.'),hsalLink(n));
}
const hsalTitle=r=>r.grad?r.grad+'년 졸업':r.assigned?'모교 게임 배정':'졸업 연도 미상';
function hsalLinks(r){
  const link=(act,v,txt)=>`<button class="btn small" data-a="${act}" data-v="${esc(String(v))}">${txt} ›</button>`, links=[];
  if(r.player||r.archive)links.push(link('player',r.id,r.player?'선수 카드':'선수 기록'));
  else if(r.varsity&&G.amU?.L?.[r.id])links.push(link('amP',r.id,'대학 선수 카드'));
  if(r.ob)links.push(link('person','ob:'+r.ob.id,'은퇴 후 근황'));
  if(r.abroad)links.push(link('ovlPlayer',r.abroad.id,'해외 기록'));
  return links.length?`<div class="hsal-links">${links.join('')}</div>`:'';
}
function hsalStats(c,where){
  if(!c)return '';
  const stats=[c.seasons?c.seasons+'시즌':'',Number.isFinite(c.war)?'WAR '+c.war.toFixed(1):'',
    ...[['h','안타'],['hr','홈런'],['w','승'],['sv','세이브'],['hld','홀드']].map(([k,u])=>c[k]?c[k]+u:'')].filter(Boolean);
  return stats.length?`<div class="hsal-stat"><small>${where}${c.estimate?' · 추정 포함':''}</small><b>${esc(stats.join(' · '))}</b></div>`:'';
}
function hsalSteps(r){
  const timeline=[], add=(year,event,detail)=>timeline.push({year,event,detail});
  if(r.before&&r.before!==r.hs)add(null,'전학',esc(r.before)+' → '+esc(r.hs));
  if(r.grad)add(r.grad,'고교 졸업',esc(r.hs));
  if(r.un){
    const title=r.campus?'일반 진학':r.academy?'대학 야구부':'대학 진학';
    add(r.grad?r.grad+1:null,title,AREA.some(a=>a.un.includes(r.un))?amLnkS(r.un):esc(r.un));
  }
  if(r.path&&['indie','mil','retire'].includes(r.path))add(r.grad,'졸업 후 진로',esc(HS4_PATH[r.path]));
  if(r.direct)add(r.grad,'해외 직행',esc(r.direct));
  if(r.exit&&COL_FATE[r.exit[1]])add(r.exit[0],'대학 졸업 후',esc(COL_FATE[r.exit[1]]));
  const pk=r.pick, d=r.debut;
  if(pk){
    const turn=pk.terr?'연고 지명':pk.rd===0?dpkTxt(pk):pk.rd&&pk.no?pk.rd+'라운드 '+pk.no+'순위':'';
    const club=pk.t!=null&&team(pk.t)?tshort(pk.t,pk.y):'구단 미확인';
    add(pk.y,'프로 지명',esc(club)+(turn?' · '+esc(turn):''));
  }else if(r.pickYear||r.path==='pro')add(r.pickYear||r.grad,'프로 지명','지명 구단 미확인');
  if(d?.y){
    const debut=d.t!=null&&team(d.t)?tshort(d.t,d.y):'구단 미확인';
    add(d.y,'첫 1군 경기',esc((d.d!=null?dmd(d.d)+' · ':'')+debut+(d.opp!=null&&team(d.opp)?' 대 '+tshort(d.opp,d.y):'')));
  }else if(r.stat?.seasons&&!r.stat.estimate){
    add(null,'1군 출전',r.stat.seasons+'시즌 · 첫 경기 날짜 미상');
  }
  if(r.abroad){
    const x=r.abroad;
    if(!r.direct)add(x.y,'해외 진출',esc([x.lg,x.club].filter(Boolean).join(' · ')||'해외 프로'));
    if(x.back)add(x.backY,'국내 복귀','');
  }
  if(r.ret!=null)add(r.ret,'선수 은퇴','');
  if(r.job)add(G.year,'현재 활동',esc(r.job));
  else if(['pro','college','abroad'].includes(r.group))add(G.year,'현재',esc(r.current));
  if(!timeline.length)return '';
  return `<ol class="hsal-steps">${timeline.map(x=>`<li><small>${x.year?x.year+'년':'—'}</small>
    <div><b>${x.event}</b>${x.detail?`<div>${x.detail}</div>`:''}</div></li>`).join('')}</ol>`;
}
function hsalDetail(r,index){
  const honors=r.honors.map(h=>`<span>${esc(h)}</span>`).join('');
  const line=[r.pos,hsalTitle(r)].filter(Boolean).join(' · ');
  const status=r.group==='other'?'마지막 확인':'현재';
  return `<article id="hsal-detail" class="hsal-detail" style="order:${index*2+1}" aria-label="${esc(r.n)} 진로 기록">
    <header>${hsalPortrait(r)}<div><h3>${esc(r.n)}</h3><span>${esc(line)}</span></div></header>
    ${honors?`<div class="hsal-honors">${honors}</div>`:''}
    <p class="hsal-current"><small>${status}</small> <strong>${esc(r.current)}</strong></p>
    ${hsalLinks(r)}${hsalStats(r.stat,'국내 1군 통산')}${hsalStats(r.over,'해외 통산')}
    ${hsalSteps(r)}
    ${r.assigned?'<p class="small muted">이 모교는 게임에서 배정했습니다.</p>':''}
    ${r.group==='other'&&!r.job?'<p class="small muted">마지막으로 확인한 진로입니다. 이후 소속은 확인되지 않았습니다.</p>':''}
  </article>`;
}

function hsalView(n,V){
  const rows=hsalRows(n), state=hsalState(n);
  const years=[...new Set(rows.map(r=>r.grad||0))].sort((a,b)=>b-a);
  const year=state.year!=null&&years.includes(state.year)?state.year:null;
  const group=Object.hasOwn(HSAL_GROUPS,state.group)?state.group:'all';
  const q=state.q||'', sort=state.sort||'recent', needle=q.trim().toLocaleLowerCase('ko');
  const base=rows.filter(r=>(year==null||(r.grad||0)===year)&&(!needle||r.n.toLocaleLowerCase('ko').includes(needle)));
  const counters={all:base.length};
  for(const r of base){
    counters[r.group]=(counters[r.group]||0)+1;
    if(r.honors.length)counters.legends=(counters.legends||0)+1;
  }
  const recent=(a,b)=>(b.grad||0)-(a.grad||0)||a.n.localeCompare(b.n,'ko')||String(a.id).localeCompare(String(b.id));
  const order=sort==='war'?(a,b)=>hsalWar(b)-hsalWar(a)||recent(a,b):
    sort==='name'?(a,b)=>a.n.localeCompare(b.n,'ko')||recent(a,b):
    group==='legends'&&sort==='honor'?hsalLegendSort:recent;
  const visible=base.filter(r=>group==='all'||(group==='legends'?r.honors.length:r.group===group)).sort(order);
  const pages=Math.max(1,Math.ceil(visible.length/HSAL_PAGE));
  const locate=state.id==null?-1:visible.findIndex(r=>hsalId(r.id,state.id));
  const page=locate>=0?Math.floor(locate/HSAL_PAGE):clamp(Math.floor(+state.page||0),0,pages-1);
  const start=page*HSAL_PAGE, index=locate>=0?locate-start:0;
  const list=visible.slice(start,start+HSAL_PAGE), selected=list[index];
  const filters=Object.entries(HSAL_GROUPS).map(([k,label])=>{
    const caption=k==='legends'?'출신 레전드':label;
    return `<button type="button" class="btn small${group===k?' on':''}" data-a="hsalGroup" data-v="${k}" aria-pressed="${group===k}">${caption} <b>${counters[k]||0}</b></button>`;
  }).join('');
  const yearsMenu=amDeskSelect('hsalYear','졸업 연도',[['all','전체 졸업 연도'],...years.map(y=>[y,y?y+'년 졸업':'졸업 연도 미상'])],year??'all');
  const sorts=group==='legends'?[['honor','선정 사유순']]:[];
  const sortMenu=amDeskSelect('hsalSort','졸업생 정렬',[...sorts,['recent','최근 졸업순'],['war','국내 WAR순'],['name','이름순']],sort);
  const pagesMenu=pages>1?`<div class="ui-tools hsal-pages"><button class="btn small" data-a="hsalPage" data-v="${page-1}"${page?'':' disabled'}>이전</button>
    <span>${page+1} / ${pages}</span><button class="btn small" data-a="hsalPage" data-v="${page+1}"${page===pages-1?' disabled':''}>다음</button></div>`:'';
  const toolbar=`<div class="hsal-tools"><div>${yearsMenu}${sortMenu}</div>
    <div><input type="search" data-hsal-name aria-label="졸업생 이름" maxlength="36" placeholder="이름으로 찾기" value="${esc(q)}">
    <button class="btn small" data-a="hsalFind">검색</button><button class="btn small" data-a="hsalClear">초기화</button></div></div>
    <div class="hsal-groups" role="group" aria-label="진로별 보기">${filters}</div>`;
  const header=`<div class="hsal-heading"><h2 class="sec">졸업생 근황 ${hiI('이름을 누르면 졸업 후 진로와 지금까지 확인된 활동을 볼 수 있습니다. 기타 진로는 졸업 후 마지막 기록을 표시합니다. 예전 저장에 남지 않은 졸업 기록은 복원할 수 없습니다. '+HSAL_LEGEND_HELP)}</h2>
    <div><span aria-live="polite">${esc(n)} · ${visible.length}명</span>${pagesMenu}</div></div>`;
  const members=list.map((r,i)=>`<button type="button" class="hsal-person" style="order:${i*2}" data-a="hsalShow" data-v="${esc(String(r.id))}" aria-controls="hsal-detail" aria-pressed="${i===index}">
    <span><b>${esc(r.n)}</b>${r.honors.length?'<em>레전드</em>':''}<small>${esc(hsalTitle(r))}</small></span>
    <span><strong>${esc(r.current)}</strong><small>${esc(r.pos||HSAL_GROUPS[r.group])}${r.debut?.y?' · '+r.debut.y+'년 1군 데뷔':''}</small></span></button>`).join('');
  const body=selected?`<div class="hsal-grid"><div class="hsal-list" role="group" aria-label="졸업생 명단">${members}</div>${hsalDetail(selected,index)}</div>`:
    emptyState(!rows.length?'졸업생 기록이 없습니다. 드래프트를 마치면 졸업생의 진로가 남습니다.':
      group==='legends'?'이 조건에 해당하는 출신 레전드가 없습니다.':'이 조건에 해당하는 졸업생이 없습니다.');
  return `<section class="club-page-body ws-own card sch-page hsal-page" ${V}>${header}${toolbar}${body}</section>`;
}
/* Keep focus on the selected row. A phone places the details immediately
   under that row, while the desktop keeps the list's scroll position. */
function hsalChange(change){
  const school=schPageName();
  if(!school||UI.clubExtTab!=='alumni')return;
  const prior=document.querySelector('.hsal-list')?.scrollTop||0;
  UI.hsal={...hsalState(school),school,id:null,page:0,...change};
  render();
  const sel=document.querySelector('.hsal-person[aria-pressed="true"]');
  const list=document.querySelector('.hsal-list');
  if(list)list.scrollTop=change.id!=null?prior:0;
  if(sel){
    if(change.id!=null||change.page!=null)sel.focus({preventScroll:true});
    if(list?.clientHeight&&list.scrollHeight>list.clientHeight){
      const a=sel.getBoundingClientRect(),b=list.getBoundingClientRect();
      if(a.top<b.top||a.bottom>b.bottom)list.scrollTop+=a.top-b.top;
    }else if(change.id!=null||change.page!=null)sel.scrollIntoView({block:'start'});
  }
}
Object.assign(A,{
  hsalOpen(v){
    const n=String(v);
    if(!G.schools?.[n]&&!amSleeping(n))return;
    UI.hsal={school:n};clubPageOpen('sch:'+n,'alumni');
  },
  hsalLegend(v){
    const n=schPageName();if(!n)return;
    UI.hsal={school:n,group:'legends',sort:'honor',id:v};
    clubPageOpen('sch:'+n,'alumni');
  },
  hsalYear(v){hsalChange({year:v==='all'?null:+v});},
  hsalSort(v){hsalChange({sort:v});},
  hsalGroup(v){hsalChange({group:v,sort:v==='legends'?'honor':'recent'});},
  hsalPage(v){hsalChange({page:+v});},
  hsalShow(v){hsalChange({id:v});},
  hsalFind(){hsalChange({q:(document.querySelector('[data-hsal-name]')?.value||'').trim().slice(0,36)});},
  hsalClear(){hsalChange({year:null,group:'all',q:'',sort:'recent'});}
});
document.addEventListener('keydown',e=>{
  if(!e.isComposing&&e.key==='Enter'&&e.target?.matches?.('[data-hsal-name]')){
    e.preventDefault();A.hsalFind();
  }
});
