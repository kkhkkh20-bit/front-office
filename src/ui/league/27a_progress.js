// Speed belongs to this device. Stop policy, scheduled broadcasts and
// delegation stay with the save, regardless of the selected speed.
const ADV_SPEED_KEY='danjang-adv-fast';
const ADV_SPEED=['기본','빠른 진행','화면 우선'];
const ADV_SPEED_HINT=[
  '하루씩 일정을 보여 줍니다. 진행 속도를 바꿔도 멈춤 조건은 그대로 적용합니다.',
  '날짜 사이의 대기 시간을 줄이고 경기 결과를 간단히 보여 줍니다.',
  '지원 기기에서는 7일 이상 진행할 때 경기를 따로 계산합니다. 저장 파일이 크면 시간과 메모리가 더 들 수 있습니다.'
];
let advSpeedPref;
function advSpeed(){
  if(advSpeedPref==null){
    let v;
    try{ v=localStorage.getItem(ADV_SPEED_KEY); }catch(e){}
    advSpeedPref=v==='1'||v==='2'?+v:0;
  }
  return advSpeedPref;
}
function advFastOn(){ return advSpeed()!==0; }
function advSpeedControl(){
  const speed=advSpeed();
  return `<div class="adv-speed"><div class="row between"><b>진행 속도</b><div class="seg" role="group" aria-label="진행 속도">${ADV_SPEED.map((label,i)=>`<button type="button" class="${speed===i?'on':''}" data-a="advSpeed" data-v="${i}" aria-pressed="${speed===i}">${label}</button>`).join('')}</div></div><p class="small muted keep" aria-live="polite">${ADV_SPEED_HINT[speed]}</p></div>`;
}
function advSpeedSet(v){
  if(UI.advRun||!['0','1','2'].includes(v))return;
  advSpeedPref=+v;
  try{ localStorage.setItem(ADV_SPEED_KEY,v); }catch(e){}
  for(const b of document.querySelectorAll('[data-a="advSpeed"]')){
    const active=b.dataset.v===v;
    b.classList.toggle('on',active);
    b.setAttribute('aria-pressed',String(active));
  }
  for(const p of document.querySelectorAll('.adv-speed p'))p.textContent=ADV_SPEED_HINT[advSpeedPref];
}

function advPhaseLabel(phase=period()){
  return ovgmJob()?'해외 단장 · 명성 '+gmFame():G.unemp?'야인 · 명성 '+gmFame():PERIOD[phase];
}
function advTopDate(day,label){
  const date=document.querySelector('.fmtop .fm-date,.top .tbar .club>div>span');
  if(!date)return null;
  const o=dobj(day);
  if(fmOn()){
    const b=date.querySelector('b'), sub=date.querySelector('span');
    if(b)b.textContent=WD[o.w]+' '+dmd(day);
    if(sub)sub.textContent=o.y+' · '+label;
  }else date.innerHTML='<b class="ap-date-label">'+dsh(day)+' '+WD[o.w]+'</b>';
  return date;
}

// Send a small, display-only result after a completed day. Do not build the
// full calendar and its event lists while the fast strip is on screen.
function advDayView(){
  const day=G.day, me=G.user, phase=period(), label=advPhaseLabel(phase);
  if(G.live||G.castHold)return {day,label,rows:[],table:[]};
  const j=ovgmJob();
  if(j){
    const game=ovgmRunGame(j,day),rows=game?.for!=null?[[game.op,game.for,game.against]]:[];
    return {day,label,rows,table:ovgmRunTable(j),club:{lg:j.lg,c:j.c}};
  }
  const rows=(G.games||[]).filter(g=>g.day===day&&(g.home===me||g.away===me))
    .map(g=>g.home===me?[g.away,g.hs,g.as]:[g.home,g.as,g.hs]);
  let table=[];
  if(phase==='season'&&G.sea?.rec){
    try{ table=standingsNow().map(({tid,w,l,t})=>({tid,w,l,t})); }catch(e){}
  }
  return {day,label,rows,table};
}
function advFastPaint(R){
  const view=R.view||(R.view=advDayView()), day=view.day;
  let el=document.getElementById('adv-progress');
  if(!el){
    el=document.createElement('section');
    el.id='adv-progress';
    el.setAttribute('aria-label','빠른 진행');
    el.innerHTML='<div class="ap-top"><div><b>빠른 진행 중</b><span role="status" aria-live="polite"></span></div><button class="btn" data-a="advStop">진행 멈추기</button></div><div class="ap-main"><div class="ap-fast"><div class="ap-run"><span></span><progress aria-label="날짜 진행률" hidden></progress></div><div class="ap-results"></div><p class="ap-note"></p></div></div>';
    el.querySelector('.ap-note').textContent=innerWidth<700
      ?'진행 멈추기를 누르면 계산 중인 하루를 마치고 멈춥니다.'
      :'진행 멈추기를 누르거나 Space 또는 Esc를 누르면 계산 중인 하루를 마치고 멈춥니다.';
    document.body.appendChild(el);
  }
  const h=document.querySelector('#app .fmtop,#app .top,#app .dtop');
  el.style.top=((h?.getBoundingClientRect().bottom||56)/uiZ())+'px';
  const status=R.stopping?'멈추는 중':R.committing?'결과 반영 중':R.worker?'화면 우선 진행 중':'빠른 진행 중';
  el.querySelector('.ap-top b').textContent=status;
  el.querySelector('[role=status]').textContent=dstr(day);
  const stop=el.querySelector('[data-a="advStop"]');
  stop.disabled=!!R.stopping;
  stop.textContent=R.stopping?'멈추는 중':'진행 멈추기';
  const target=R.plan.mode==='week'?R.from+7:R.plan.mode==='fa'?null:R.plan.target;
  const meter=el.querySelector('progress');
  if(target>R.from){
    meter.max=target-R.from;
    meter.value=day-R.from;
    meter.hidden=false;
  }
  el.querySelector('.ap-run span').textContent=(target>R.from?dmd(target)+'까지 · ':'')+(day-R.from)+'일 진행';
  advTopDate(day,view.label)?.querySelector('.fm-dres')?.remove();
  if(view.rows.length&&day>R.from&&day!==R.lastResult){
    R.lastResult=day;
    R.results.unshift(...view.rows.map(([op,a,b])=>({day,op,a,b,lg:view.club?.lg})));
    R.results.length=Math.min(R.results.length,5);
    el.querySelector('.ap-results').innerHTML=R.results.map(x=>{
      const sign=x.a-x.b;
      return `<div class="ap-game"><span class="muted">${esc(dmd(x.day))}</span>${x.lg?ovBadge(x.lg,x.op,18):badge(x.op,18)}<span>${esc(x.lg?OVL_C[x.lg][x.op][1]:tshort(x.op))}</span><b class="${sign>0?'good':sign<0?'bad':''}">${sign>0?'승':sign<0?'패':'무'} ${x.a}:${x.b}</b></div>`;
    }).join('');
  }
  const stand=innerWidth>=700?apStandHtml(R,view.table,view.club||null):'';
  el.classList.toggle('has-stand',!!stand);
  el.querySelector('.ap-stand')?.remove();
  if(stand)el.querySelector('.ap-main').insertAdjacentHTML('beforeend',stand);
  const label=innerWidth<700?dsh(day)+' · '+(day-R.from)+'일':dmd(day)+' · '+status;
  for(const node of document.querySelectorAll('.goset [data-a=advStop] .cl i'))node.textContent=label;
}

function advPlanSteps(plan,sliced=false){
  const options={interactive:true,sliced};
  if(plan.byDay)return advToSteps(plan.target,options);
  return advanceSteps(plan.mode,{...options,target:plan.target,essential:plan.essential});
}
function advRunStop(R){
  if(R.stopping||UI.advRun!==R)return;
  if(R.worker&&!R.started)return advRunEnd(R,true);
  if(!R.worker&&!R.partial)return advRunEnd(R,true);
  R.stopping=true;
  advFastPaint(R);
  R.worker?.postMessage({stop:true});
}
function advRelease(R){
  clearTimeout(R.timer);
  if(R.worker)advWorkerRelease(R);
  if(R.content)R.content.inert=false;
  UI.advRun=null;
  document.getElementById('adv-progress')?.remove();
}
function advAbandon(R){
  advRelease(R);
  R.resolve(null);
}
// A replacement game must never inherit a busy toolbar or inert controls.
// Release the old run before rendering the replacement, even if its worker
// has not responded to the first message yet.
function advKeepDisplay(){
  const R=UI.advRun;
  if(!R?.mounted)return false;
  if(R.game===G&&R.slot===curSlot()&&!UI.title)return true;
  advAbandon(R);
  return false;
}
function advRunEnd(R,paused=false,error=null){
  if(UI.advRun!==R)return;
  if(R.game!==G||R.slot!==curSlot()||UI.title)return advAbandon(R);
  // A click during startup has no day to finalize. Leave any previous
  // summary or pending broadcast untouched.
  if(!R.began&&!R.accepted){
    advRelease(R);
    render();
    if(error){ console.error(error); toast('진행을 시작하지 못했습니다.'); }
    if(R.flush)saveNow();
    R.resolve(null);
    return;
  }
  if(paused||error)R.it.return();
  advRelease(R);
  tkDone();
  try{ R.finish(paused); }catch(e){ console.error(e); save(); render(); }
  if(error){ console.error(error); toast('진행 중 오류가 발생해 현재 날짜에서 멈췄습니다.'); }
  else if(paused)toast(dmd(G.day)+'에서 진행을 멈췄습니다.');
  if(R.flush)saveNow();
  else if(_svT?.deferred)svKick(_svT);
  R.resolve(G.lastAdv);
}
// While a day is split into tasks a manual save or page exit must finish
// that day synchronously. The normal autosave waits for its boundary.
function advBeforeSave(){
  const R=UI.advRun;
  if(!R?.partial)return;
  R.stopping=true;
  advRunPulse(R,true);
}
function advNextTask(R){
  if(typeof scheduler!=='undefined'&&scheduler.yield){
    scheduler.yield().then(()=>advRunPulse(R),()=>advRunPulse(R));
  }else R.timer=setTimeout(()=>advRunPulse(R),0);
}
function advRunPulse(R,drain=false){
  if(UI.advRun!==R)return;
  if(R.game!==G||R.slot!==curSlot()||UI.title)return advAbandon(R);
  try{
    const start=performance.now();
    R.began=true;
    if(!R.partial)R.before=G.day;
    let r;
    do{
      r=R.it.next();
      R.partial=!r.done&&r.value===DAY_SLICE;
    }while(R.partial&&(drain||performance.now()-start<16));
    if(R.partial)return advNextTask(R);
    save();
    if(R.stopping)return advRunEnd(R,true);
    if(_svT?.deferred)svKick(_svT);
    if(R.fast)R.view=null;
    advProgressPaint();
    if(!R.fast)tkShow(G.day);
    if(r.done){
      if(G.day===R.before)advRunEnd(R);
      else R.timer=setTimeout(()=>advRunEnd(R),R.fast?16:220);
      return;
    }
    // Keep the original day-strip cadence in normal mode. Always yield to
    // input before starting another day, also on browsers without Workers.
    const delay=R.fast?16:Math.max(80,260-(performance.now()-start));
    R.timer=setTimeout(()=>advRunPulse(R),delay);
  }catch(e){ advRunEnd(R,false,e); }
}
function advRunStart(it,finish,plan){
  if(UI.advRun){ advRunStop(UI.advRun); return Promise.resolve(null); }
  (dayTick._steps||[]).forEach(clearTimeout);
  clearTimeout(dayTick._t);
  clearTimeout(dayTick._t2);
  dayTick._until=0;
  document.getElementById('fmadv')?.classList.remove('on');
  document.getElementById('dtick')?.classList.remove('on');
  tkDone();
  closeSheets();
  return new Promise(resolve=>{
    // A confirmation that writes a receipt (e.g. an empty foreign slot)
    // bundles the first day's mail as soon as its action returns. Keep
    // that one request synchronous. Routine pre-advance prompts are silent.
    const receipt=UI._cfmPass&&!UI._cfmPass.noMail;
    const R=UI.advRun={it,finish,resolve,plan,game:G,slot:curSlot(),from:G.day,fast:!!plan&&!receipt&&advFastOn(),results:[],timer:null};
    // On an already visible page only the toolbar changes. A sheet, game
    // switch or pending acknowledgement still needs the regular full draw.
    const buttons=R.fast&&_uiG===G&&!UI.stamp&&!document.querySelector('#sheet [role=dialog],#app [role=dialog]')&&document.querySelectorAll('#app .goset');
    if(buttons?.length){
      for(const b of buttons)b.outerHTML=goSet();
    }else render();
    // Late face loads can otherwise rebuild a calendar in the middle of a run.
    R.mounted=true;
    if(R.fast){
      R.content=document.querySelector('#app main.content');
      if(R.content&&!R.content.inert)R.content.inert=true;
      else R.content=null;
    }
    advProgressPaint();
    if(R.fast){
      R.it=advPlanSteps(plan,true);
      if(advSpeed()===2&&advWorkerStart(R)){
        advFastPaint(R);
        return;
      }
      return advNextTask(R);
    }
    advRunPulse(R);
  });
}
// A date with normal stops checks offers, events and live games after each
// full day. Its final summary covers the whole range, also on interruption.
function* advToSteps(target,options){
  const start=G.day, rec=G.sea.rec[G.user], w=rec.w, l=rec.l, year=G.sea.y;
  const pending=()=>(G.evs||[]).filter(e=>!e.done&&evStops(e)).length;
  const before=pending();
  try{
    for(let n=1;G.day<target&&n<=200;n++){
      if(blocker())break;
      const day=G.day;
      yield* advanceSteps('day',options);
      if(G.matchAwait||G.stops.length||pending()>before||G.live)break;
      if(G.res)G.res=null;
      if(G.day===day)break;
      if(G.day<target&&n<200)yield G.day;
    }
  }finally{
    const r=G.sea.rec[G.user];
    G.lastAdv={from:start,to:G.day,days:G.day-start,w:r.w-(G.sea.y===year?w:0),l:r.l-(G.sea.y===year?l:0)};
  }
}
