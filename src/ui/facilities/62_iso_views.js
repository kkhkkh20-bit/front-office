/* Read-only game adapters for the club facilities drawings. */
const STAD_SHORT={seat:'관람석',fnb:'매장',prem:'프리미엄석',vis:'전광판',turf:'그라운드'};
/* 구장 그림 옵션: 실제 세부 시설 단계, 진행 중인 공사(진행률), 돔, 신구장 사업 */
function stadIsoOpts(tid){ const S=stadOf(tid);
  const build=(S.build||[]).map(b=>({k:b.k,lv:b.lv,done:b.done,pct:clamp(1-(b.done-G.day)/(STAD_DAYS[b.lv]||90),0,1)}));
  let proj=null; const N=S.proj;
  if(N&&tid===G.user){ if(N.stage==='build'){ const t0=N.res||N.start||G.day; const pct=clamp((G.day-t0)/Math.max(1,N.done-t0),0,1); const o=NEWSTAD.find(x=>x.k===N.k);
      proj={stage:'build',pct,label:`${o?o.l+' ':''}신구장 공사 ${Math.round(pct*100)}% · ${dobj(N.done).y}년 개장`}; }
    else proj={stage:N.stage,label:N.stage==='talk'?'신구장 부지 · 시와 협상 중':'신구장 부지 · 규모 선택 대기'}; }
  return {lv:Object.assign({},S.lv),build,dome:!!S.dome,tier:S.giga?2:S.mega?1:0,proj}; }
function venueMark(tid){
  return ISO_VENUE.mark(badge(tid,32).match(/\bsrc="([^"]+)"/i)?.[1]);
}
function venueContracts(o){
  const list=o.build.map(b=>`${STAD_SHORT[b.k]} ${b.lv}단계 · ${Math.round(b.pct*100)}% · ${dmdA(b.done)} 완공`);
  if(o.proj)list.push(o.proj.label);
  return list.length?`<div class="venue-contracts">${list.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'';
}
function stadIsoPic(tid){ const S=stadOf(tid); const o=stadIsoOpts(tid); o.col=cTeamCol(tid); o.scope='home-'+tid; o.crest=venueMark(tid);
  const cap=STAD_ITEMS.map(it=>{ const b=o.build.find(x=>x.k===it.k); return `<span>${STAD_SHORT[it.k]} <b>${S.lv[it.k]}</b>/${STAD_MAX}${b?` <em class="bld">${b.lv}단계 공사 ${Math.round(b.pct*100)}%</em>`:''}</span>`; }).join('');
  return `<figure class="isostad">${isoStadiumSvg(o)}<figcaption class="isocap">${cap}${o.dome?'<span><b>돔구장</b></span>':''}${o.tier?`<span><b>${o.tier>=2?'메가 구장':'초대형'}</b> ${stadCap(tid).toLocaleString('ko-KR')}석</span>`:''}${o.proj&&o.proj.stage==='build'?`<span><em class="bld">${esc(o.proj.label)}</em></span>`:''}</figcaption></figure>`; }

/* One visual scale for a facility, a component of the ballpark or a team bus.
   All values come from the existing investment rules. A preview copies the
   stadium options and replaces this figure only. It never spends or saves. */
function venueMeter(lv,max){
  return `<span class="venue-meter" aria-hidden="true">${Array.from({length:max},(_,i)=>`<i${i<lv?' class="on"':''}></i>`).join('')}</span>`;
}
function venueRank(v,all){
  const same=all.filter(x=>x===v).length;
  if(same===all.length)return '모두 동일';
  return `${same>1?'공동':'리그'} ${all.filter(x=>x>v).length+1}위`;
}
function venueTravel(B){ return (B.f>0?'+':'')+Math.round(B.f*100)+'%'; }
function venueBusOptions(owned,showing){
  // A single set of selectable rows replaces repeated class, price and fatigue lists.
  const head='<div class="venue-bus-head" aria-hidden="true"><span>버스 등급</span><span>원정 피로</span><span>연 유지비</span><span>구입비</span></div>';
  return `<div class="venue-bus-rows" role="group" aria-label="버스 등급 비교">${head}
    ${BUS.map((B,i)=>{
      const name=esc(B.l.replace(' 버스','')),wear=venueTravel(B),price=i>owned?money(B.c):'—';
      const note=i===owned?' · 현재':'';
      return `<button type="button" data-a="invPreview" data-v="${i}" aria-pressed="${i===showing}"
        aria-label="${name}${note}, 원정 피로 ${wear}, 연 유지비 ${money(B.up)}${i>owned?', 구입비 '+price:''} 모습 보기">
        <span>${name}${i===owned?'<small>현재</small>':''}</span><b class="${B.f<0?'good':''}">${wear}</b>
        <span>${money(B.up)}</span><span>${price}</span></button>`;
    }).join('')}</div>`;
}
function venueFigure(key,scope='detail',view='actual'){
  const [kind,k]=key.split(':'), bus=key==='bus', field=kind==='stad', club=G.user, col=cTeamCol(club);
  const item=field?STAD_ITEMS.find(x=>x.k===k):kind==='fac'&&FACKA.includes(k)?FACI[k]:null;
  if(!bus&&!item)return '';
  const opt=field?stadIsoOpts(club):null, crest=venueMark(club);
  const lv=bus?busLv():field?opt.lv[k]:facOf(k), max=bus?BUS.length-1:field?STAD_MAX:facMax(k);
  const build=bus?null:field?opt.build.find(x=>x.k===k):cpBuilds()[k];
  const next=build?build.lv:lv+1, mayPreview=next>lv&&next<=max;
  const actual=String(lv), which=view==='actual'?lv:Number(view);
  const shown=bus&&Number.isInteger(which)&&which>=0&&which<=max?which:mayPreview&&which===next?next:lv;
  const selected=shown!==lv, mini=scope==='mobile'&&view==='fold', label=bus?'구단 버스':item.l;
  const title=bus?BUS[shown].l:field?STAD_SHORT[k]:item.lv[shown];
  const status=build?(build.pm>G.day?'인허가 중':`공사 ${Math.round(build.pct*100)}%`):'';
  const closing=scope==='mobile'&&!bus;
  const expand=(fold,body)=>`<button type="button" class="venue-expand" aria-label="${esc(label)} ${fold?'그림 접기':'크게 보기'}" aria-expanded="${fold}" data-a="invPreview" data-v="${fold?'fold':actual}">${body}</button>`;
  const tab=(value,text)=>`<button type="button" aria-pressed="${shown===value}" class="${shown===value?'on':''}" data-a="invPreview" data-v="${value}">${text}</button>`;
  const tabs=bus?'':
    mayPreview?tab(lv,'현재')+tab(next,build?'완공 후':`${next}단계 미리보기`):'';
  const onSite=build&&!selected?build.pct:null;
  const paint=()=>{
    if(bus)return isoBusSvg(shown,{col,scope,crest});
    if(!field)return isoThumb(k,shown,col,onSite,scope,crest);
    if(selected){opt.lv[k]=shown;opt.build=opt.build.filter(b=>b.k!==k);}
    return isoStadiumSvg({...opt,col,crest,focus:k,scope:scope+'-'+k});
  };
  const attrs=`class="venue${mini?' venue-mini':''}${bus?' venue-coach':''}" data-venue="${key}" data-scope="${scope}" data-level="${shown}" data-preview="${selected}"`;
  if(mini){
    return `<figure ${attrs}>${expand(false,`<span class="venue-preview">${paint()}</span><span class="venue-mini-desc"><b>${esc(title)}</b>
      <span class="venue-num">${venueMeter(lv,max)} ${lv}/${max}</span>
      <span>${build?status:mayPreview?'다음 단계와 비교':'크게 보기'} <span aria-hidden="true">›</span></span></span>`)}</figure>`;
  }
  const caption=bus?venueBusOptions(lv,shown):
    `<span class="venue-level"><b>${esc(title)}</b> <span>${shown}/${max}단계</span></span>${venueMeter(shown,max)}`;
  const notice=selected?(bus&&shown>lv+1?title+' · 우등부터 구입 가능':bus?title+(shown<lv?' · 이전 등급':' · 미리보기'):build?'완공 예상':'미리보기'):
    status||(bus?title+' 운행 중':!field&&!lv&&item.lv[lv]==='없음'?'미보유':'');
  return `<figure ${attrs}>
    ${tabs||closing?`<div class="venue-tools">${tabs?`<div role="group" class="seg" aria-label="${esc(label)} 모습 비교">${tabs}</div>`:''}${closing?expand(true,'접기'):''}</div>`:''}
    <div class="venue-scene">${paint()}${notice?`<span class="venue-tag${build&&!selected?' work':''}">${notice}</span>`:''}</div>
    <figcaption${bus?'':' aria-live="polite"'}>${caption}</figcaption>
    ${build&&!selected?`<progress aria-label="${esc(label)} 공사 진행률" max="1" value="${build.pct}"></progress>`:''}</figure>`;
}
// Only move within a visible choice group. Never send an arrow key to a
// purchase or funding action. Tab still leaves the group in DOM order.
function venueKey(e){
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing)return false;
  const el=e.target;
  if(el.matches('#campst .cpp')&&(e.key==='Enter'||e.key===' ')){
    e.preventDefault();
    if(!e.repeat){
      cpPick({t:'p',id:+el.dataset.pid});
      el.focus({preventScroll:true});
    }
    return true;
  }
  const tiles=el.matches('.fvx-t'),bus=el.closest('.venue-bus-rows');
  const wrap=tiles?el.closest('.fvx'):bus||el.closest('.venue-tools .seg');
  if(!wrap)return false;
  const dir=tiles?{ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2}:bus?{ArrowUp:-1,ArrowDown:1}:{ArrowLeft:-1,ArrowRight:1};
  if(!Object.hasOwn(dir,e.key)&&e.key!=='Home'&&e.key!=='End')return false;
  const buttons=[...wrap.querySelectorAll(tiles?'.fvx-t':'button[data-a=invPreview]')];
  const i=buttons.indexOf(el);if(i<0)return false;
  const j=e.key==='Home'?0:e.key==='End'?buttons.length-1:i+dir[e.key];
  e.preventDefault();
  if(!e.repeat&&j!==i&&buttons[j])buttons[j].click();
  return true;
}
function venuePreview(v,el){
  const section=el?.closest('figure[data-venue]');if(!section)return;
  const {venue,scope}=section.dataset;
  if(!['detail','mobile'].includes(scope)||!/^(\d+|fold)$/.test(v))return;
  const wrapper=document.createElement('div');
  wrapper.innerHTML=venueFigure(venue,scope,v);
  const fresh=wrapper.firstElementChild;if(!fresh)return;
  section.replaceWith(fresh);
  const focus=fresh.querySelector('[aria-pressed="true"]')||fresh.querySelector('button');
  focus?.focus({preventScroll:true});
  if(el.classList.contains('venue-expand'))fresh.scrollIntoView({block:'nearest'});
}
function busIsoPic(){return venueFigure('bus','mobile');}
function facThumb(k){return venueFigure('fac:'+k,'mobile','fold');}
function venueAttendance(A,P,cap){
  const pct=A.n?Math.min(100,Math.round(A.sum/Math.max(1,A.cap||A.n*cap)*100)):
    P.n?Math.min(100,Math.round(P.avg/Math.max(1,cap)*100)):null;
  return pct==null?'':`<div class="venue-fill"><span>${A.n?'홈경기 좌석 점유율':'예상 좌석 점유율'}</span><b>${pct}%</b>
    <progress aria-label="${A.n?'홈경기':'예상'} 좌석 점유율" max="100" value="${pct}"></progress></div>`;
}

/* An unplayed home schedule is not a zero attendance record. Do not mix
   forecasts into the standings or denominator. Use the capacity at game time. */
function venueCrowdChart(tid,tids,attendance){
  const played=tids.filter(i=>attendance?.[i]?.n>0);
  const pending=!played.includes(tid)?'첫 홈경기 뒤부터 관중 기록을 집계합니다.':
    played.length<2?'다른 구단도 홈경기를 치르면 관중 순위를 비교할 수 있습니다.':'';
  if(pending)return `<p class="fvx-note venue-wait">${pending}</p>`;
  const mean=i=>attendance[i].sum/attendance[i].n;
  const filled=i=>{
    const x=attendance[i];
    return Math.min(100,100*x.sum/(x.cap||x.n*stadCap(i)));
  };
  const rows=[
    {l:'홈 평균 관중',v:mean(tid),all:played.map(mean),f:v=>Math.round(v).toLocaleString('ko-KR')},
    {l:'좌석 점유율',v:filled(tid),all:played.map(filled),f:v=>v.toFixed(1)+'%'}
  ];
  return `<div class="venue-crowd">${sfChart('홈 관중 · 홈경기 치른 '+played.length+'개 구단',rows)}</div>`;
}

/* Deep links from the campus and club menu must select the real destination
   after the shell has created stacked or paged panels. */
function venueReveal(key){
  UI.facFocus=null;
  if(key!=='main'&&key!=='bus'&&!FACKA.includes(key))return;
  const tile=document.querySelector('.fvx-t[aria-pressed=true]');
  if(tile){
    const detail=document.querySelector('.fvx-db');
    if(detail)detail.scrollTop=0;
    tile.focus({preventScroll:true});
    tile.scrollIntoView({block:'nearest',inline:'nearest'});
    return;
  }
  const selector=key==='main'?'.isostad':'#fci-'+key;
  workspaceReveal(selector);
  const el=document.querySelector(selector);
  if(!el)return;
  // The landscape picker moves between headers after the destination is
  // shown. Its resize can give the panel a different scroll container.
  const whole=key==='main'||key==='bus';
  const aim=()=>{
    if(!el.isConnected)return;
    const panel=el.closest('.ws-panel');
    if(panel?.hidden)return;
    // The picker can leave just a few pixels for the list. Finish the normal panel fit before targeting it.
    // Otherwise a late ResizeObserver replaces the scroller and loses the selected facility.
    if(panel?._workspaceFit)workspaceRefit();
    const scroll=el.closest('.ws-scroll')||panel?.querySelector('.ws-scroll');
    if(scroll)wsTarget(scroll,whole?(scroll.classList.contains('ws-stack')?panel:null):el);
    else el.scrollIntoView({block:'start',inline:'nearest'});
  };
  aim();
  // Yield to any new input, including a swipe or choosing another panel.
  const pending=new AbortController();
  const stop=()=>pending.abort();
  for(const type of ['pointerdown','touchstart','wheel','keydown'])
    window.addEventListener(type,stop,{passive:true,capture:true,signal:pending.signal});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!pending.signal.aborted)aim();
    stop();
  }));
  el.classList.add('flash');
}
