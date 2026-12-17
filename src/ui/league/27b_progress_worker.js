/* Fast, multi-day calendar runs use the same engine and step iterator as the
   regular calendar. Only a complete checkpoint may replace the page's state.
   Neither storage nor the DOM is available to the simulation worker. */
// A failure inside the engine can leave a replay tape even when the day
// returns normally. Clone it in the SAME message as G so market and series
// references still alias their owners. A function cannot be cloned, so the
// page reattaches its corresponding random source.
function advWorkerRetries(){
  const copy=book=>{
    const rows=book.get(G);
    if(!rows)return null;
    const pending=[];
    for(const [key,r] of rows)if(r.source===FO_RNG)pending.push([key,{...r,source:null}]);
    return pending;
  };
  const s=SETTLEMENT_RETRY.get(G);
  return {post:copy(POST_RETRY),fa:copy(FA_SIGN_RETRY),
    settlement:s&&s.source===FO_RNG?{...s,source:null}:null};
}
function advApplyRetries(retries){
  const apply=(book,rows)=>{
    if(!rows?.length){ book.delete(G); return; }
    for(const [,row] of rows)row.source=FO_RNG;
    book.set(G,new Map(rows));
  };
  apply(POST_RETRY,retries.post);
  apply(FA_SIGN_RETRY,retries.fa);
  if(retries.settlement)SETTLEMENT_RETRY.set(G,{...retries.settlement,source:FO_RNG});
  else SETTLEMENT_RETRY.delete(G);
}
function advWorkerRuntime(){
  let it,tick,last,interval,finished=false;
  const events=[];
  self.teleEv=(...args)=>events.push(args);
  function sendState(done,paused){
    const achievements=_achTxn.save?{memory:achMeta(),title:_achTxn.title}:null;
    _achTxn={save:false,title:false};
    postMessage({state:G,done,paused,achievements,retries:advWorkerRetries(),events:events.splice(0),cursor:FrontOfficeCore.seededCursor(FO_RNG),
      names:_nmSet,nameDay:_nmDay,spoil:SPOIL_SNAP});
    last=performance.now();
  }
  function finish(paused){
    clearTimeout(tick);
    if(finished)return;
    finished=true;
    if(paused)it.return();
    postMessage({finishing:true});
    sendState(true,paused);
  }
  function fail(e){
    finished=true;
    clearTimeout(tick);
    postMessage({error:String(e?.message||e)});
  }
  function step(){
    try{
      const result=it.next();
      saveDayHooks();
      postMessage({view:advDayView()});
      if(result.done)return finish(false);
      if(performance.now()-last>=interval)sendState(false,false);
      tick=setTimeout(step,0);
    }catch(e){ fail(e); }
  }
  self.onmessage=({data:d})=>{
    try{
      if(d.stop){ if(it)finish(true); return; }
      if(it||!d.game)return;
      G=d.game;
      worldReset();
      _nmSet=d.names;
      _nmDay=d.nameDay;
      SPOIL_SNAP=d.spoil;
      _achMem=d.ach;
      _achChamp0={..._achMem.champ};
      _achTxn={save:false,title:false};
      DEMO.on=d.demo.on;
      DEMO.seasons=d.demo.seasons;
      FO_RNG=d.cursor==null?null:FrontOfficeCore.createSeededRandom(d.cursor);
      interval=d.interval;
      it=advPlanSteps(d.plan);
      last=performance.now();
      // An earlier navigation save already has a deadline on the page.
      // Leave time for the last unsplittable day and the return clone. A
      // large clone can otherwise queue a second save of the starting day.
      if(d.first!=null){
        const now=Date.now(), reserve=Math.max(interval/4,2*(now-d.sent));
        last-=Math.min(interval*.75,Math.max(0,now-d.first)+reserve);
      }
      step();
    }catch(e){ fail(e); }
  };
  postMessage({ready:true});
}

// A normal day can reserve portraits when a school opens, a foreign
// player signs or the overseas leagues turn over. The worker needs the
// same identity metadata. Leave all image data on the page.
function advWorkerPhotos(){
  if(!G?.f29)return '';
  const tables={
    FACE7:{coach:{ids:FACE7.coach.ids.map(({c,a})=>({c,a}))}},
    FACE17:{ids:FACE17.ids.map(({a,n,q})=>({a,n,q}))},
    WORLD_COACH_PHOTOS:{ids:WORLD_COACH_PHOTOS.ids.map(({c,a,manager})=>({c,a,manager}))},
    FOREIGN26_NATIONS,WORLD_LOCAL_SLOTS,WORLD_FACE_REST,PORTRAIT29_OFFSETS,
    FACE_RACE,FACE_RACE_KEYS,FACE_RACE_SPACES,CAST_RACES
  };
  return [
    ...Object.entries(tables).map(([k,v])=>'const '+k+'='+JSON.stringify(v)+';'),
    'const PORTRAIT_NEIGHBOURS={f7c:new Map('+JSON.stringify([...PORTRAIT_NEIGHBOURS.f7c])+')};',
    'const benchClubAsian='+benchClubAsian.toString()+';',
    schoolBenchPhotos,portraitCoachId,portraitCoachSlot,nativeBenchId,originalBenchPhoto,worldBenchPhotos,
    face17CatalogPool,face17CatalogChoice,portraitVariation,worldFacePool,worldMarketPhoto,worldPhotoReserve,
    // Cafe 12-17: race-matched defaults for people created after the tags.
    cRaceKey,cBaseRace,faceRaceTag,faceRaceSure,faceRaceWant,faceRaceNew,faceRacePool
  ].join('\n');
}

// A handful of browser-side helpers also produce saved news, guide mail or
// face assignments. Share their implementations without shipping the UI,
// analytics or the image bundles to the worker.
function advWorkerSource(engine){
  const functions=[advWorkerRuntime,advWorkerRetries,advPlanSteps,advToSteps,advPhaseLabel,advDayView,saveDayHooks,
    f6Gone,guideY,guidePhase,guideOn,guideMailTick,guideMailList,
    draftFan,fbStreakCool,gameChar,gmTrend,streakOf,fanThreads];
  const helpers=Object.entries({tlOf,sn,wpsPos,guideAuto,guideEasy})
    .map(([k,f])=>'const '+k+'='+f.toString()+';').join('\n');
  return [engine,advWorkerPhotos(),...functions,helpers,'const SLOTS_S='+JSON.stringify(SLOTS_S)+';',
    'const GUIDE_MAIL=guideMailList();','advWorkerRuntime();'].join('\n');
}
function advWorkerRelease(R){
  R.worker?.terminate();
  R.worker=null;
  if(R.url)URL.revokeObjectURL(R.url);
  R.url=null;
}
function advWorkerCurrent(R){
  return R.game===G&&R.slot===curSlot()&&R.day===G.day&&!UI.title;
}
function advWorkerFailed(R,error){
  if(UI.advRun!==R)return;
  clearTimeout(R.timer);
  advWorkerRelease(R);
  if(!advWorkerCurrent(R))return advAbandon(R);
  if(R.stopping&&!R.started)return advRunEnd(R,true);
  // Startup, blocked URL or clone failure: nothing has been published.
  if(!R.accepted&&!R.started){
    R.view=null;
    advRunPulse(R);
    return;
  }
  advRunEnd(R,true,error);
}
function advWorkerApply(R,d){
  const g=d.state;
  if(!g||!Number.isInteger(g.day)||g.day<R.day||g.wid!==G.wid||!g.players||!Array.isArray(g.teams)
    ||!g.sea||!g.cal||!d.retries||R.source&&!Number.isInteger(d.cursor))throw Error('calendar state');
  // Keep G itself so the slot, UI, queued autosave and current run keep
  // their identity. A single structured clone retains aliases and holes.
  const props=Object.getOwnPropertyDescriptors(d.state);
  for(const key of Object.keys(G))delete G[key];
  Object.defineProperties(G,props);
  worldReset();
  apDirty();
  _nmSet=d.names;
  _nmDay=d.nameDay;
  SPOIL_SNAP=d.spoil;
  if(R.source)FrontOfficeCore.resumeSeeded(R.source,d.cursor);
  advApplyRetries(d.retries);
  R.cursor=d.cursor;
  R.day=G.day;
  R.accepted=true;
  // A suspended iterator has not written its range summary yet. Keep the
  // durable checkpoint self-contained even if the worker later goes away.
  if(!d.done){
    const r=G.sea.rec[G.user], same=G.sea.y===R.record.year;
    G.lastAdv={days:G.day-R.from,from:R.from,to:G.day,
      w:r.w-(same?R.record.w:0),l:r.l-(same?R.record.l:0)};
  }
  if(d.achievements){
    _achMem=d.achievements.memory;
    achMetaSave(d.achievements.title);
  }
  for(const args of d.events)try{ teleEv(...args); }catch(e){}
  svSchedule(d.done?svIdle():0);
}
function advWorkerReceive(R,d){
  if(UI.advRun!==R)return;
  if(!advWorkerCurrent(R))return advAbandon(R);
  try{
    clearTimeout(R.timer);
    R.timer=setTimeout(()=>advWorkerFailed(R,Error('calendar timeout')),90000);
    if(d.error)throw Error(d.error);
    if(d.ready){
      if(R.stopping)return advRunEnd(R,true);
      R.source=FO_RNG;
      R.cursor=FrontOfficeCore.seededCursor(FO_RNG);
      const {w,l}=G.sea.rec[G.user];
      R.record={w,l,year:G.sea.y};
      R.worker.postMessage({game:G,plan:R.plan,ach:achMeta(),cursor:R.cursor,interval:SV_MAX,
        demo:DEMO,names:_nmSet,nameDay:_nmDay,spoil:SPOIL_SNAP,first:_svT?.first,sent:Date.now()});
      R.started=true;
      return;
    }
    if(d.view||d.finishing){
      if(d.view)R.view=d.view;
      if(d.finishing)R.committing=true;
      advFastPaint(R);
      return;
    }
    if(R.source!==FO_RNG||R.cursor!==FrontOfficeCore.seededCursor(FO_RNG))throw Error('calendar source changed');
    advWorkerApply(R,d);
    if(d.done){
      clearTimeout(R.timer);
      advWorkerRelease(R);
      // Let the page present the completed date before rebuilding the
      // full inbox, result sheets and calendar.
      R.timer=setTimeout(()=>advRunEnd(R,d.paused||R.stopping),16);
    }
  }catch(e){ advWorkerFailed(R,e); }
}
function advWorkerStart(R){
  // Avoid a round trip for one day and short series. A pending retry may
  // reference the page's replay tape, which must remain on this thread.
  const p=R.plan;
  if(!(p.mode==='week'||p.mode==='month'||p.mode==='fa'||(p.mode==='date'||p.mode==='ovNext')&&p.target-R.from>=7)
    ||navigator.deviceMemory<=2||!Object.isExtensible(G)
    ||Object.keys(G).some(k=>!Object.getOwnPropertyDescriptor(G,k).configurable)
    ||typeof Worker==='undefined'||typeof Blob==='undefined'||!URL.createObjectURL
    ||FO_RNG&&FrontOfficeCore.seededCursor(FO_RNG)==null
    ||FA_SIGN_RETRY.has(G)||POST_RETRY.has(G)||SETTLEMENT_RETRY.has(G)
    ||UI.cast||UI.castRet||G.live||_saveGStage||SAVE_CONFL)return false;
  const el=document.getElementById('engine');
  if(!el)return false;
  try{
    if(el.src&&new URL(el.src).origin!==location.origin)return false;
    const src=advWorkerSource(el.src?'importScripts('+JSON.stringify(el.src)+');':el.textContent);
    R.url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    R.day=G.day;
    const worker=R.worker=new Worker(R.url);
    if(_svT&&!_svT.due)svSchedule(SV_MAX);
    worker.onmessage=e=>advWorkerReceive(R,e.data);
    worker.onerror=worker.onmessageerror=e=>{
      e.preventDefault();
      advWorkerFailed(R,Error(e.message||'calendar worker'));
    };
    R.timer=setTimeout(()=>advWorkerFailed(R,Error('calendar startup')),15000);
    return true;
  }catch(e){
    advWorkerRelease(R);
    return false;
  }
}
