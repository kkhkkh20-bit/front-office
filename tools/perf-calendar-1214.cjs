// Measure a real date request and its autosave, one fresh browser context per run.
// SAVE=/path/to/raw-game.json DAYS=7 RUNS=3 node tools/perf-calendar-1214.cjs
// Optional SITE_DIR and BASE_SITE accept a split site directory or an HTML file.
// WIDTH=390 selects the touch viewport. Set CHROMIUM_EXECUTABLE_PATH as needed.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const {SAVE,BASE_SITE,SITE_DIR,CHROMIUM_EXECUTABLE_PATH}=process.env;
const days=Number(process.env.DAYS||7), count=Number(process.env.RUNS||1), width=Number(process.env.WIDTH||1366);
assert.ok(SAVE&&fs.statSync(SAVE).isFile(),'Set SAVE to a raw game JSON file');
for(const n of [days,count,width])assert.ok(Number.isSafeInteger(n)&&n>0);
const site=SITE_DIR||path.resolve(__dirname,'../index.html');

async function measure(browser,source,mode){
  const split=fs.statSync(source).isDirectory();
  const server=split?await startSiteServer(path.resolve(source)):await startHtmlServer(path.resolve(source));
  const mobile=width<700, errors=[];
  const page=await browser.newPage({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile});
  try{
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.fulfill({body:'',contentType:r.request().resourceType()==='stylesheet'?'text/css':'application/javascript'}));
    await page.route('**/fixture.json',r=>r.fulfill({path:path.resolve(SAVE),contentType:'application/json'}));
    if(split)await openSiteGame(page,server.url);
    else{
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      const notes=page.locator('.tpn-w .tpn-ok');
      if(await notes.isVisible())await notes.click();
    }
    const result=await page.evaluate(async({mode,days})=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const tick=()=>new Promise(resolve=>setTimeout(resolve,20));
      FO_RNG=FrontOfficeCore.createSeededRandom(7);
      DEMO.on=false;
      G=await(await fetch('/fixture.json')).json();
      migrateDraft();
      // Clear outstanding decisions on the disposable copy in the same order
      // for every run. New mandatory stops during the measured range still apply.
      G.tut={done:true,step:99}; G.medSet=true; G.stops=[]; G.deleg={}; G.evPol={};
      UI.title=false; CUR_SLOT=1; SLOT_REV=0; SLOT_NEW=true; UI.tab='inbox'; render(); svMark();
      G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true;
      G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1]));
      G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
      for(const e of G.evs||[])if(!e.done)evPick(e.id,e.def??0,true);
      if(G.offers?.length)answerOffer(G.offers[0].id,false);
      G.cfg={...G.cfg,advEssential:true};
      A.go('cal');
      if(mode!=='normal'){
        A.advMore();
        const speed=mode==='worker'?2:1;
        document.querySelector('#cfm [data-a="advSpeed"][data-v="'+speed+'"]').click();
        A.advMoreX();
        if(advSpeed()!==speed)throw Error('Speed selection failed');
      }
      await frame(); await frame(); await frame();
      const from=G.day,startRun=advRunStart;
      let run,worker=false,frames=0,gap=0,running=true;
      advRunStart=(...args)=>{
        run=startRun(...args);
        worker=!!UI.advRun?.worker;
        return run;
      };
      const start=performance.now();
      let last=start;
      function observe(){
        const now=performance.now();
        gap=Math.max(gap,now-last);
        last=now;
        frames++;
        if(running)requestAnimationFrame(observe);
      }
      requestAnimationFrame(observe);
      A.advTo(String(from+days));
      if(UI.cfm?.doc)A.cfmOk();
      if(!run)throw Error('Calendar blocked before starting. Try a different save.');
      await run;
      const elapsed=Math.round(performance.now()-start);
      await frame();
      running=false;
      const limit=performance.now()+90000;
      while(_svT||_svBusy||_svAuto||_zP.size||SB_PEND.size){
        if(performance.now()>limit)throw Error('Autosave did not settle');
        await tick();
      }
      await sbSettle(1);
      const saved=Math.round(performance.now()-start);
      const state=unpack(sbGet(1));
      if(!state||state.day!==G.day||G.day<=from||SAVE_ERR)throw Error('Missing or stale save');
      state.amBootMs=0;
      const bytes=new TextEncoder().encode(JSON.stringify(state));
      const digest=await crypto.subtle.digest('SHA-256',bytes);
      const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
      return {mode,days:G.day-from,elapsedMs:elapsed,maxFrameGapMs:Math.round(gap),frames,savedMs:saved,worker,hash,next:R()};
    },{mode,days});
    assert.deepEqual(errors,[]);
    return result;
  }finally{ await page.close(); await server.close(); }
}

(async()=>{
  const browser=await chromium.launch(CHROMIUM_EXECUTABLE_PATH?{executablePath:CHROMIUM_EXECUTABLE_PATH}:{});
  try{
    let reference;
    for(let i=0;i<count;i++){
      const modes=['normal','fast','worker'];
      if(i%2)modes.reverse();
      for(const mode of modes){
        const r=await measure(browser,mode==='normal'&&BASE_SITE?BASE_SITE:site,mode);
        console.log(JSON.stringify(r));
        const state=[r.days,r.hash,r.next];
        reference??=state;
        assert.deepEqual(state,reference,'Saved game or next random draw changed');
        if(mode==='worker'&&days>=7&&!r.worker)throw Error('Worker unavailable. This run used the local fallback.');
      }
    }
    console.log('PASS same saved state and next draw for all calendar speeds');
  }finally{ await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
