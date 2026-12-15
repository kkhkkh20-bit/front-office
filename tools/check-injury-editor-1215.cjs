'use strict';
/* Browse and edit legacy and pain-treatment injury history in the built game. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
 const shots=process.env.SHOT_DIR;
 if(shots)fs.mkdirSync(shots,{recursive:true});
 let browser;
 try{
  browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  await page.goto(server.url,{timeout:120000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,undefined,{timeout:120000});
  const ids=await page.evaluate(()=>withRng(1215,()=>{
    DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let i=0;
    while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);
    G.tut={done:true,step:99};G.medSet=true;G.day=dnum(G.year,6,15);medInit();
    G.cfg={...G.cfg,edrAck:true};G.evs=[];G.stops=[];
    UI.title=false;A.go('home');uiSaveSync();
    if(edrWhy())throw Error(edrWhy());
    return playersOf(G.user).filter(p=>!p.foreign&&!p.ys&&!milServing(p)&&!p.injOut&&!p.pain).slice(0,6).map(p=>p.id);
  }));
  assert.equal(ids.length,6);
  for(const width of [1366,390]){
    await page.setViewportSize({width,height:width>700?768:844});
    for(const type of ['legacy','current','pain']){
      const id=ids.shift();
      const before=await page.evaluate(({id,type})=>{
        closeSheets();
        const p=G.players[id];
        delete p.injId;
        p.injHist=[{y:G.year,d:G.day-40,days:4,bk:G.day-36,k:'ham1'}];
        if(type==='current'){
          p.injOut=10;p.injK='ham1';
          p.injHist.push({y:G.year,d:G.day-4,days:14,k:'ham1'});
        }
        if(type==='pain'){
          injStart(p,{days:14,k:'ham1'});
          injTreatApply(p,'pain',injEpisode(p).id,G.user);
          if(!p.pain)throw Error('missing treatment');
        }
        const result=JSON.stringify([p.injHist,p.injOut,p.injId,p.pain]);
        A.edrOpen('p:'+id);
        return result;
      },{id,type});
      const hist=page.locator('#sheet [data-edr-del]');
      await hist.first().waitFor({timeout:10000});
      const snapshot=()=>page.evaluate(id=>{const p=G.players[id];return JSON.stringify([p.injHist,p.injOut,p.injId,p.pain]);},id);
      assert.equal(await snapshot(),before,'opening the editor wrote to '+type+' history');
      assert.equal(await hist.count(),type==='legacy'?1:2);
      const cure=page.locator('#sheet [data-edr="injClear"]'),days=page.locator('#sheet [data-edr="injDays"]');
      assert.equal(await cure.count(),type==='legacy'?0:1);
      assert.equal(await days.count(),type==='current'?1:0);
      const apply=page.locator('#sheet [data-a="edrApply"]');
      if(type!=='legacy'){
        assert.match(await hist.first().locator('..').innerText(),/치료 중/);
        if(type==='pain')assert.match(await cure.locator('..').innerText(),/진통제/);
        await hist.first().check();
        await apply.click();
        await page.locator('.edr-msg').filter({hasText:'부상 회복'}).waitFor({timeout:5500});
        assert.equal(await snapshot(),before,'rejected edit wrote to '+type+' history');
        await cure.check();
      }
      await hist.first().check();
      await apply.click();
      await page.waitForFunction(({id,n})=>{const p=G.players[id];return p.injHist.length===n&&!p.injOut&&!p.pain;},{id,n:type==='legacy'?0:1},{timeout:5500});
      if(type!=='legacy')assert.equal(await page.evaluate(id=>G.players[id].injHist[0].d===G.day-40,id),true);
      console.log('PASS',width,type);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS injury editor');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
