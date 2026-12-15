// A profile suggestion is disposable. It must not reserve the next in-world
// name or advance either random stream when a GM opens and cancels the form.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
async function inspect(page,url,width){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  if(await page.locator('.tpn-ok:visible').count())await page.locator('.tpn-ok:visible').first().click();
  await page.evaluate(()=>{
    withRng(121501,()=>{DEMO.on=false;newGame(6);hireMgr(G.mmarket[0].id,3);});
    G.tut={done:true,step:99};G.medSet=true;G.aiTruth=1;UI.title=false;
    G.gmP={name:'김검수',age:38,bg:'corp',voice:null,female:false,face:'p8:1',y0:G.year,d0:G.day,bgDone:true};
    uiSaveSync();A.go('me'); // Warm the existing career and personal panels.
    const S=personalState();
    S.cash=200000;delete S.wk; // Showing the cup option must not create a weekly schedule.
    nameTaken('');nameUsedAll();
    UI.gp=null;UI.gp7=null;UI.gsucc=false;
    const raw=Math.random,rng=FrontOfficeCore.createSeededRandom(121502);
    let calls=0,direct=0;
    FO_RNG=()=>{calls++;return rng();};
    Math.random=()=>{direct++;return raw();};
    window.snapshotPreview=()=>{
      const before=JSON.stringify(G),set=_nmSet,day=_nmDay,all=_nmAll;
      const local=JSON.stringify([...set]),names=JSON.stringify([...all.s]);
      calls=direct=0;
      window.readPreview=()=>({
        calls,direct,save:before===JSON.stringify(G),
        names:_nmSet===set&&_nmDay===day&&_nmAll===all&&local===JSON.stringify([...set])&&names===JSON.stringify([...all.s])
      });
    };
    snapshotPreview();
  });
  const click=async selector=>{
    await page.evaluate(sel=>workspaceReveal(sel),selector);
    // The profile can redraw while a portrait is decoding. Let Locator.click
    // scroll and resolve the live target in one retryable action.
    await page.locator(selector+':visible').first().click();
  };
  const successor='[data-a="gmSuccAsk"]';
  await click(successor);
  const name=page.locator('#gp-name');
  await name.waitFor();
  assert.ok((await name.inputValue()).length>=2);
  await name.fill('후임후보');
  await click('[data-a="gpSex"][data-v="f"]');
  const photos=()=>page.locator('.gpg [data-a="gpPick"]').evaluateAll(es=>es.map(e=>e.dataset.v));
  const first=await photos();
  assert.ok(first.length>0);
  await click('[data-a="gpFace7"]');
  const next=await photos();
  assert.ok(next.length>0&&next.every(x=>/^p[78]:/.test(x)));
  assert.notDeepEqual(next,first);
  await click('[data-a="gpPick"][data-v="'+next[0]+'"]');
  assert.equal(await name.inputValue(),'후임후보');
  assert.deepEqual(await page.evaluate(()=>[UI.gp.female,UI.gp.face]),[true,next[0]]);
  await click(successor);
  await name.waitFor({state:'detached'});
  const cancel=await page.evaluate(()=>readPreview());
  const legacy=await page.evaluate(()=>{
    A.go('home');delete G.gmP;UI.gp=null;UI.gp7=null;
    G.personal.wk={w:Math.floor(G.day/7)-1,n:PL_WEEK};
    snapshotPreview();
    A.tab('me');render();
    const suggested=UI.gp.name,check=readPreview();
    return {check,valid:suggested.length>=2&&document.getElementById('gp-name').value===suggested};
  });
  const preview=await page.evaluate(()=>{
    // Older slots can have counters as well as an empty name cache.
    G.nmK=137;_nmSet=null;_nmDay=null;_nmAll={g:null,d:null,s:null};
    const empty=_nmAll;const prior=FO_RNG;
    const expected=FrontOfficeCore.createSeededRandom(516);
    FO_RNG=FrontOfficeCore.createSeededRandom(516);
    const p=gpDefault();
    const result={valid:p.name.length>=2,counter:G.nmK,empty:_nmSet===null&&_nmDay===null&&_nmAll===empty&&empty.s===null,next:FO_RNG()===expected()};
    FO_RNG=prior;
    return result;
  });
  console.log(width,JSON.stringify({cancel,legacy,preview}));
  const pure={calls:0,direct:0,save:true,names:true};
  assert.deepEqual(cancel,pure,'successor preview and cancellation');
  assert.deepEqual(legacy,{check:pure,valid:true},'opening a save with no GM profile');
  assert.deepEqual(preview,{valid:true,counter:137,empty:true,next:true},'cold caches and next draw');
  assert.deepEqual(errors,[]);
}
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000});
      await inspect(page,server.url,width);await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
