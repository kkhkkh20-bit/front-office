/* Hold real Worker results to reproduce a slow phone without relying on CPU speed.
   A burst while packing should queue one more snapshot, never a stack of save texts. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await browser.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    const result=await page.evaluate(async()=>{
      DEMO.on=false;
      withRng(1214,()=>{buildWorld({lite:true});claimTeam(6);});
      G.tut={done:true,step:99}; UI.title=false;
      CUR_SLOT=1; SLOT_REV=0; SLOT_NEW=true;
      localStorage.setItem(RP_CFG,'off');
      const idle=[], started=[], release=[], original=packPartsWorker;
      window.requestIdleCallback=fn=>idle.push(fn);
      packPartsWorker=function(){
        started.push(G.probe);
        const result=original();
        if(!result)throw Error('No Worker');
        return new Promise(resolve=>release.push(()=>resolve(result)));
      };
      const due=async mark=>{
        G.probe=mark;
        svSchedule(0);
        await new Promise(resolve=>setTimeout(resolve,0));
      };
      const read=async()=>{ await sbSettle(1); return unpack(sbGet(1))?.probe; };
      const run=()=>idle.shift()();
      await due(1);
      const first=run();
      await due(2); await due(3); await due(4);
      const waiting=[started.length,idle.length];
      release.shift()(); await first;
      const checkpoint=await read();
      const latest=run();
      release.shift()(); await latest;
      const afterBurst=await read();

      // A canceled idle callback cannot take the next request's place.
      await due(5);
      G.probe=6;
      G.hashProbe='한글 / 저장 확인 1214';
      const hashAdd=svcHAdd, text=JSON.stringify(G.hashProbe);
      let reads=0;
      svcHAdd=(H,s)=>{if(s===text)reads++;hashAdd(H,s);};
      try{if(!saveNow())throw Error(SAVE_ERR);}finally{svcHAdd=hashAdd;}
      const manual=await read();
      const matches=svSame(1,svFp(JSON.stringify(unpack(sbGet(1)))));
      await due(7); await run();
      const staleCount=started.length;
      const inFlight=run();
      await due(8);
      G.probe=9;
      saveFlush();
      const flush=await read();
      release.shift()(); await inFlight;
      const final=await read();
      // A photo assigned while reading a page uses the same queue, even if a save is running.
      await due(10);
      const beforePhoto=run();
      G.probe=11;
      const member={id:11,name:'테스트'};
      G.fanOps={cs:{L:[member]}};
      cheerPh(G.fanOps.cs,member);
      await new Promise(resolve=>setTimeout(resolve,750));
      const queuedPhoto=!!_svT?.due&&idle.length===0;
      release.shift()(); await beforePhoto;
      const photo=run();
      release.shift()(); await photo;
      const photoMark=await read();
      const savedPhoto=unpack(sbGet(1))?.fanOps?.cs?.L[0].ph22;
      const photoMatches=Number.isInteger(savedPhoto)&&member.ph22===savedPhoto;
      return {waiting,checkpoint,afterBurst,manual,reads,matches,staleCount,flush,final,started,queuedPhoto,photoMark,photoMatches,
        pending:[idle.length,release.length,!!_svT,_svBusy,_zP.size],error:SAVE_ERR};
    });
    assert.deepEqual(result,{waiting:[1,0],checkpoint:1,afterBurst:4,manual:6,reads:1,matches:true,staleCount:2,
      flush:9,final:9,started:[1,4,7,10,11],
      queuedPhoto:true,photoMark:11,photoMatches:true,pending:[0,0,false,false,0],error:''});
    assert.deepEqual(errors,[]);
    console.log('PASS coalesced autosaves, photo assignment, manual save, page flush and stale Worker result');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
