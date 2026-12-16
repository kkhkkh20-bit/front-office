// Exercise the real calendar, including the worker loaded from the split site's
// hashed engine script. SITE_DIR is optional. SHOT_DIR keeps screenshots locally.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const {SITE_DIR,SHOT_DIR}=process.env;

async function check(browser,url,width){
  const mobile=width<700,height=mobile?844:768;
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.fulfill({body:'',contentType:r.request().resourceType()==='stylesheet'?'text/css':'application/javascript'}));
  if(SITE_DIR)await openSiteGame(page,url);
  else{
    await page.goto(url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    const notes=page.locator('.tpn-w .tpn-ok');
    if(await notes.isVisible())await notes.click();
  }
  const click=sel=>mobile?page.locator(sel).first().tap():page.locator(sel).first().click();
  const inspect=async name=>{
    const stats=await page.evaluate(()=>{
      const doc=document.scrollingElement;
      const bad=[...document.querySelectorAll('.adv-speed button,#adv-progress .ap-top button')].filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width&&(r.x<0||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+1);
      }).map(e=>e.innerText);
      return {x:doc.scrollWidth-innerWidth,y:doc.scrollHeight-innerHeight,bad};
    });
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,width+'-'+name+'.png')});
    assert.ok(stats.x<=2&&(mobile||stats.y<=2)&&!stats.bad.length,width+' '+name+' '+JSON.stringify(stats));
  };
  await page.evaluate(()=>{
    DEMO.on=false;
    withRng(1214,()=>{ buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
    G.tut={done:true,step:99}; G.startY=G.year; G.medSet=true; G.fOkY=G.entryY=G.year;
    G.day=G.cal.open-1; G.res=null; G.stops=[]; G.offers=[]; G.evs=[]; G.noRain=true; G.matchAwait=null;
    for(const t of G.teams)setEntry(t.id);
    for(const m of G.mail){ m.read=true; m.closed={label:'확인 완료',text:'확인한 소식입니다.'}; }
    G.cfg={...G.cfg,advEssential:true};
    UI.title=false; CUR_SLOT=1; SLOT_REV=0; SLOT_NEW=true;
    localStorage.setItem(RP_CFG,'off');
    A.go('cal');
    // The secretary's first inbox photo can otherwise load between runs.
    // Start all three runs with the same occupied seat, before serialization.
    face7Idx(personaOf('비서'));
    window._base=JSON.stringify(G);
    const receive=advWorkerReceive, next=advNextTask, NativeWorker=window.Worker;
    const start=advRunStart;
    advRunStart=(...a)=>window._result=start(...a);
    window._reset=(speed,action)=>{
      if(UI.advRun)throw Error('busy');
      svCancel(); closeSheets(); UI.wkres=null; UI._pendAck=null; UI._advT=0;
      G=JSON.parse(_base); worldReset(); UI.title=false;
      localStorage.removeItem(ACH_KEY); _achMem=null; _achChamp0={};
      // Old → new. The 664aca030 browser world stops on a specific
      // position request for both old seeds (521214 and 521218).
      // Keep the original general reinforcement case and the full week.
      const seed={mreq:521214,agent:521215,reinf:521221}[action]??521232;
      FO_RNG=FrontOfficeCore.createSeededRandom(seed);
      A.go('cal'); svCancel(); svMark(); advSpeedSet(String(speed));
      window._check={from:G.day,active:false,partial:false,views:0,error:null};
      window._result=null;
      window.Worker=action==='blocked'?class { constructor(){ throw Error('worker blocked'); } }:NativeWorker;
      advWorkerReceive=(r,d)=>{
        _check.active=true;
        if(d.ready&&action==='checkpoint'){
          // Force the first checkpoint after day one without a 12s delay.
          const post=r.worker.postMessage.bind(r.worker);
          r.worker.postMessage=msg=>post(msg.game?{...msg,interval:1}:msg);
        }
        if(d.error)_check.error=d.error;
        receive(r,d);
        if(d.view&&++_check.views===1&&action==='pause')A.advStop();
        if(d.state&&!d.done&&action==='checkpoint'&&!_check.checkpoint){
          _check.checkpoint={day:G.day,summary:G.lastAdv};
          document.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'s',bubbles:true,cancelable:true}));
        }
      };
      advNextTask=r=>{
        if(r.partial){
          _check.partial=true;
          if(action==='hold'||action==='late'&&r.before>=r.from+3){ window._held=r; return; }
        }
        next(r);
      };
    };
    window._start=(n=7)=>{
      A.advTo(String(G.day+n));
      if(UI.cfm?.doc)A.cfmOk();
      if(!_result)throw Error('progress did not start '+blocker()+' '+UI.cfm?.doc?.head);
    };
    window._end=async()=>{
      await _result;
      svCancel();
      const s=prepG();
      const baseline=(window._compare ||= {})[G.day];
      if(baseline&&baseline!==s){
        let i=0; while(baseline[i]===s[i])i++;
        const a=JSON.parse(baseline),b=JSON.parse(s),diff=Object.keys(b).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
        throw Error('reference mismatch '+diff.join(',')+' '+i+' / '+baseline.slice(i-22,i+72)+' <> '+s.slice(i-22,i+72));
      }
      _compare[G.day]=s;
      return {..._check,day:G.day,summary:G.lastAdv,hash:svcHash(s),next:R(),guide:G.guideMail?.season,
        activeRun:!!UI.advRun,overlay:!!document.getElementById('adv-progress'),inert:!!document.querySelector('#app main.content[inert]')!==document.documentElement.classList.contains('detail-page-open')};
    };
  });
  await inspect('calendar');
  await click('.goset [data-mmenu]');
  await inspect('menu');
  await click('.goset .mmenu.open [data-a=advMore]');
  assert.equal(await page.locator('#cfm [data-a=advSpeed][aria-pressed=true]').getAttribute('data-v'),'0');
  await click('#cfm [data-a=advSpeed][data-v="1"]');
  await inspect('options');
  await click('#cfm button[data-a=advMoreX]');
  await page.evaluate(()=>A.stopCfg());
  const choices=page.locator('#app .adv-speed');
  await choices.first().scrollIntoViewIfNeeded();
  assert.equal(await choices.first().locator('[aria-pressed=true]').getAttribute('data-v'),'1');
  await click('#app [data-a=advSpeed][data-v="2"]');
  assert.equal(await page.evaluate(()=>{ advSpeedPref=undefined; return advSpeed(); }),2);
  await inspect('settings');
  await page.evaluate(()=>{ closeSheets(); A.go('inbox'); });
  await inspect('inbox');
  assert.doesNotMatch(await page.locator('#app').innerText(),/\bundefined\b/,'missing inbox status label');

  const clean=r=>{
    assert.ok(!r.error&&!r.activeRun&&!r.inert&&!r.overlay,JSON.stringify(r));
    assert.equal(r.day,r.from+r.summary.days,JSON.stringify(r));
  };
  const play=(speed,action,n)=>page.evaluate(async args=>{ _reset(...args); _start(args[2]); return _end(); },[speed,action,n]);
  const same=(r,b)=>{
    clean(r);
    assert.deepEqual([r.day,r.summary,r.next,r.hash],[b.day,b.summary,b.next,b.hash]);
  };
  for(const kind of ['mreq','agent','reinf']){
    const request=await play(0,kind);
    clean(request);
    assert.equal(request.summary.days,2,kind);
    const pending=await page.evaluate(()=>G.evs.filter(e=>!e.done).map(e=>e.k));
    assert.ok(pending.includes(kind),kind+' missing from '+pending.join(','));
    same(await play(1,kind),request);
    same(await play(2,kind),request);
    await page.evaluate(()=>{ window._compare={}; });
  }
  console.log('PASS day-two position, contract and reinforcement requests at all speeds',width);
  const regular=await play(0);
  clean(regular);
  assert.equal(regular.summary.days,7,JSON.stringify(regular));
  assert.ok(regular.guide,'first-season guide mail');
  const fast=await play(1);
  assert.ok(fast.partial&&!fast.active);
  same(fast,regular);
  const worker=await play(2);
  assert.ok(worker.active&&!worker.partial&&worker.views>=7,JSON.stringify(worker));
  same(worker,regular);
  // Stop an identical seven-day request. A one-day request completes its
  // summary before the first guide mail is inserted and serializes differently.
  const stopped=n=>page.evaluate(async days=>{
    _reset(0); _start();
    while(UI.advRun&&G.day<_check.from+days)await new Promise(r=>setTimeout(r,8));
    A.advStop();
    return _end();
  },n);
  const one=await stopped(1);
  await page.evaluate(()=>{ _reset(1,'hold'); _start(); });
  await page.waitForFunction(()=>_check.partial);
  await inspect('progress');
  // Even a due autosave may only take a complete day.
  const defer=await page.evaluate(async()=>{
    const idle=window.requestIdleCallback;
    try{
      window.requestIdleCallback=f=>f();
      svSchedule(0);
      await new Promise(resolve=>setTimeout(resolve,10));
      return !!_svT?.deferred;
    }finally{ window.requestIdleCallback=idle; }
  });
  assert.ok(defer);
  if(mobile)await click('#adv-progress [data-a=advStop]');
  else await page.keyboard.press('Space');
  const partial=await page.evaluate(async()=>{
    if(!_held.stopping)throw Error('stop was ignored');
    advRunPulse(_held,true);
    await _result;
    const t=Date.now();
    while(_svT||_svBusy||_svAuto){
      if(Date.now()-t>20000)throw Error('deferred autosave did not finish');
      await new Promise(resolve=>setTimeout(resolve,20));
    }
    const result=await _end();
    await sbSettle(1);
    return {...result,packed:unpack(sbGet(1))?.day};
  });
  same(partial,one);
  assert.equal(partial.packed,partial.day,'deferred save did not commit the completed day');
  await page.evaluate(()=>{ _reset(1,'late'); window._held=null; _start(); });
  await page.waitForFunction(()=>_held&&document.querySelectorAll('#adv-progress .ap-game').length);
  await inspect('results');
  if(!mobile)assert.match(await page.locator('.fmtop .fm-date span').innerText(),/정규시즌/);
  const late=await page.evaluate(async()=>{ A.advStop(); advRunPulse(_held,true); return _end(); });
  clean(late);
  same(late,await stopped(late.summary.days));
  if(!mobile){
    // The confirmation's save used to run a day's hooks on the starting
    // date only in fast modes, even when the simulation itself was identical.
    const confirmed=speed=>page.evaluate(async speed=>{
      _reset(speed);
      // Complete the opener with the actual RNG cursor, as in a slot
      // prepared by the headless engine without browser-side guide mail.
      const opener=advPlanSteps({mode:'date',target:G.day+8,essential:true});
      const first=opener.next(); opener.return();
      if(first.done||G.day!==G.cal.open)throw Error('opening fixture stopped');
      _check.from=G.day;
      delete G.guideMail;
      UI.cfm={k:'advTo',v:String(G.day+7),doc:{noMail:true}};
      A.cfmOk();
      if(!_result)throw Error('confirmation did not start');
      return _end();
    },speed);
    const afterPrompt=await confirmed(0);
    assert.equal(afterPrompt.guide,afterPrompt.from+1);
    assert.equal(afterPrompt.summary.days,7,JSON.stringify(afterPrompt));
    for(const speed of [1,2]){
      const r=await confirmed(speed);
      assert.ok(speed===1?r.partial:r.active);
      same(r,afterPrompt);
    }
    // The once-per-season vacancy approval has a real receipt and combines
    // the first day's mail before returning to the next browser task.
    const receipt=speed=>page.evaluate(async speed=>{
      _reset(speed);
      UI.cfm={k:'adv',v:'day',doc:{subj:'외국인 자리가 비어 있습니다',lines:[]}};
      A.cfmOk();
      if(!_result||G.day!==_check.from+1||UI.advRun?.partial)throw Error('receipt before the first full day');
      await _result; svCancel();
      return [svcHash(prepG()),R(),G.mail.filter(m=>m.kind==='결재').length];
    },speed);
    const baselineReceipt=await receipt(0);
    assert.ok(baselineReceipt[2]>0);
    for(const speed of [1,2])assert.deepEqual(await receipt(speed),baselineReceipt);
    const fallback=await play(2,'blocked');
    assert.ok(!fallback.active&&fallback.partial);
    same(fallback,regular);
    const paused=await play(2,'pause');
    clean(paused);
    assert.ok(paused.active&&paused.summary.days>=1&&paused.summary.days<7,JSON.stringify(paused));
    same(paused,await stopped(paused.summary.days));
    const manual=await page.evaluate(async()=>{
      _reset(1,'hold'); _start();
      while(!_check.partial)await new Promise(resolve=>setTimeout(resolve,10));
      saveFlush();
      const result=await _end();
      await sbSettle(1);
      return {...result,packed:unpack(sbGet(1))?.day,err:SAVE_ERR};
    });
    same(manual,one);
    assert.deepEqual([manual.err,manual.packed],['',manual.day]);
    const checkpoint=await page.evaluate(async()=>{
      _reset(2,'checkpoint'); _start();
      const result=await _end();
      await sbSettle(1);
      return {...result,packed:unpack(sbGet(1))?.day,err:SAVE_ERR};
    });
    assert.deepEqual([checkpoint.err,checkpoint.packed],['',checkpoint.day]);
    assert.equal(checkpoint.checkpoint.day,one.day);
    assert.deepEqual(checkpoint.checkpoint.summary,one.summary);
    assert.ok(checkpoint.active&&checkpoint.summary.days<7);
    same(checkpoint,await stopped(checkpoint.summary.days));
    const watch=await page.evaluate(async()=>{
      const original=A.awaitGo;
      try{
        _reset(2);
        const next=G.day+1;
        if(!ourGameOn(next))throw Error('test opening fixture missing');
        G.watchPlanned={day:next};
        let called=0;
        A.awaitGo=()=>{ called++; };
        _start();
        await _result;
        svCancel();
        return [_check.active,called,G.matchAwait?.day===next,G.watchPlanned?.day===next,G.day===_check.from,G.lastAdv?.days];
      }finally{ A.awaitGo=original; }
    });
    assert.deepEqual(watch,[true,1,true,true,true,0]);
    // A recoverable transaction failure is normally caught by the day
    // loop. The next try must replay its draw even on the other thread.
    const replay=await page.evaluate(async()=>{
      const build=advWorkerSource;
      function probe(){
        const hooks=saveDayHooks;
        saveDayHooks=()=>{
          hooks();
          if(POST_RETRY.has(G))return;
          try{ postAtomic('test',()=>{ R(); throw Error('injected'); },null,()=>{}); }catch(e){}
          // Shared references must be cloned in the same message as G.
          FA_SIGN_RETRY.set(G,new Map([[1,{source:FO_RNG,market:G.sea,values:[]}]]));
          SETTLEMENT_RETRY.set(G,{source:FO_RNG,ps:G.cal,values:[]});
        };
      }
      try{
        _reset(2,'pause');
        advWorkerSource=engine=>build(engine)+'\n;('+probe.toString()+')();';
        _start();
        await _result;
        svCancel();
        const retry=POST_RETRY.get(G)?.get('test');
        const fa=FA_SIGN_RETRY.get(G)?.get(1), settlement=SETTLEMENT_RETRY.get(G);
        const before=FrontOfficeCore.seededCursor(FO_RNG);
        const value=postAtomic('test',()=>R(),null,()=>{});
        const ok=_check.active&&retry?.values[0]===value&&before===FrontOfficeCore.seededCursor(FO_RNG)&&
          !POST_RETRY.has(G)&&fa?.market===G.sea&&settlement?.ps===G.cal&&fa.source===FO_RNG&&settlement.source===FO_RNG;
        advApplyRetries({post:null,fa:null,settlement:null});
        return ok&&!SETTLEMENT_RETRY.has(G)&&!FA_SIGN_RETRY.has(G);
      }finally{ advWorkerSource=build; }
    });
    assert.ok(replay,'worker retry did not preserve the source or its aliases');
    const immediate=await page.evaluate(async()=>{
      _reset(2);
      const summary=G.lastAdv={from:G.day-2,to:G.day,days:2,w:0,l:0};
      _start(); A.advStop();
      await _result;
      return G.lastAdv===summary&&G.day===_check.from&&!UI.advRun&&!document.getElementById('adv-progress');
    });
    assert.ok(immediate,'stop during startup failed');
    const stale=await page.evaluate(async()=>{
      _reset(2); _start();
      const old=UI.advRun;
      const fresh=G={...G,wid:'replacement'};
      fresh.day++;
      render();
      advWorkerReceive(old,{state:old.game,events:[],done:true});
      await _result;
      return G===fresh&&!UI.advRun&&G.wid==='replacement'&&G.day===_check.from+1&&
        !document.querySelector('#adv-progress,.goset [data-a=advStop],#app main.content[inert]');
    });
    assert.ok(stale,'a stale response overwrote another game');
  }
  if(!mobile){
    // Repeated monthly hiring on Chromium could take a different number
    // of draws from a cold worker even with the same seed and nine clubs.
    const stable=await page.evaluate(()=>{
      const sample=()=>[0,1,2,3,4,5,7,8,9];
      const seed=666043408, original=FO_RNG;
      const expected=withRng(seed,()=>[sample().sort(()=>R()-.5).join(','),R()]);
      for(let i=0;i<12000;i++){
        const ok=withRng(seed,()=>{
          const ids=sample(), sorted=legacyDrawOrder(ids);
          return sorted===ids&&sorted.join(',')===expected[0]&&R()===expected[1];
        });
        if(!ok)return false;
      }
      return FO_RNG===original;
    });
    assert.ok(stable,'a warmed sort changed the team order or next draw');
  }
  if(!mobile){
    const hired=await page.evaluate(()=>{
      _reset(0);
      G.gmP={name:'김해외',age:40,y0:G.year,bg:'corp'};
      withRng(121517,()=>{ovlInit();wpsMigrate();ovsWorldStart();});
      ovgDaily();
      const err=ovgmTake('MLB',0);
      if(err)throw Error(err);
      const ids=['mgr','bp'].map(r=>{
        const hire=ovgmCoachMarket('MLB',0,r).find(p=>ovgmCoachQuote('MLB',0,r,p.id,3)?.ok);
        if(!hire||ovgmCoachSign('MLB',0,r,hire.id,3))throw Error('staff appointment failed');
        return hire.id;
      });
      if(ovgmSetTac('MLB',0,'preset','small'))throw Error('tactics');
      G.stops=[];window._base=JSON.stringify(G);window._compare={};
      return ids;
    });
    const week=await play(0);
    clean(week);
    assert.equal(week.summary.days,7);
    for(const speed of [1,2]){
      const result=await play(speed);
      assert.ok(speed===2?result.active:result.partial);
      same(result,week);
      const staff=await page.evaluate(()=>['mgr','bp'].map(r=>ovgmCoach('MLB',0,r).id));
      assert.deepEqual(staff,hired);
    }
    // Exercise the real worker's annual photo code on an independent copy.
    // A winter turnover must preserve coaches still in office and allocate
    // a portrait to a newcomer using the very same club and affiliate data.
    const samePhotos=await page.evaluate(async()=>{
      const el=document.getElementById('engine');
      const engine=el.src?'importScripts('+JSON.stringify(el.src)+');':el.textContent;
      const src=advWorkerSource(engine)+'\nself.onmessage=({data:g})=>{G=g;worldPhotoReserve(G);schoolBenchPhotos(G);postMessage({photos:JSON.stringify(G.f29)});};';
      if(advWorkerPhotos().includes('data:image/'))throw Error('worker contains embedded image assets');
      const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
      const w=new Worker(url);let timer;
      try{
        const g=structuredClone(G),next=g.ovr.L.find(e=>e.lg==='AAA'&&!e.out&&!e.ret&&g.f17?.[e.i]==null);
        g.year++;delete g.f29.schoolBench;delete g.f29.book[next.i];
        const actual=new Promise((resolve,reject)=>{
          timer=setTimeout(()=>reject(Error('annual portrait check timed out')),30000);
          w.onmessage=({data})=>{if(data.photos)resolve(data.photos);};
          w.onerror=e=>reject(Error(e.message));
        });
        w.postMessage(g);
        worldPhotoReserve(g);schoolBenchPhotos(g);
        return g.f29.bench.year===g.year&&g.f29.book[next.i]!=null&&await actual===JSON.stringify(g.f29);
      }finally{clearTimeout(timer);w.terminate();URL.revokeObjectURL(url);}
    });
    assert.ok(samePhotos,'new-year overseas portraits disagree between calendar speeds');
    console.log('PASS overseas 7 days, contracts, tactics, complete game, RNG and annual photos at all speeds');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS calendar '+width+'x'+height+', speeds, summary, full state, next draw, first week, day boundaries and controls');
  await page.close();
}
(async()=>{
  if(SHOT_DIR)fs.mkdirSync(SHOT_DIR,{recursive:true});
  const server=SITE_DIR?await startSiteServer(path.resolve(SITE_DIR)):await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390])await check(browser,server.url,width);
  }finally{ await browser?.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
