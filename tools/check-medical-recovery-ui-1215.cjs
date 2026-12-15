'use strict';
/* Built HTML, actual medical screens. A touch-only start, a desktop visit
   and a return to touch expose stale tab buttons after a layout switch. */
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
  const setup=await page.evaluate(()=>withRng(1215,()=>{
    DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let i=0;
    while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);
    G.tut={done:true,step:99};G.medSet=true;G.day=dnum(G.year,6,15);medInit();
    UI.title=false;A.go('home');uiSaveSync();
    const P=playersOf(G.user).filter(p=>!p.foreign&&!p.ys&&!milServing(p)),D=G.day;
    for(const p of Object.values(G.players))if(p.team===G.user){
      p.injHist=[];p.injFx=[];p.injOut=0;p.susp=0;
      for(const k of ['pain','injK','injB','injId','hold','frehab'])delete p[k];
    }
    const fx=(got,need,hold=0)=>({got,need,hold,y:G.year,n:'수술',L:{con:2},P:{},ap:{}});
    const back=(p,bk,id)=>({y:G.year,d:bk-10,days:10,ret:bk,bk,id:'back'+id,tid:p.team,k:'elbowInf'});
    P[0].injFx=[fx(10,50)];P[0].injHist=[back(P[0],D-60,0)];
    P[1].injFx=[fx(300,300,1),fx(299,300)];
    P[2].injFx=[fx(50,50,1)];P[2].susp=D+3;
    P[3].injK='elbowInf';P[3].injOut=18;
    Object.assign(P[4],{injK:'elbowInf',injOut:7,injB:2,injId:'past',injHist:[
      {id:'past',d:D-120,y:G.year,bk:D-100,days:20,k:'elbowInf',tid:G.user},
      {y:G.year,d:D-2,days:9,k:'elbowInf',tid:G.user}
    ]});
    P[5].pain={id:'pain',k:'elbowInf',end:D+3};
    P[5].injHist=[{id:'pain',d:D-1,y:G.year,days:7,k:'elbowInf',tid:G.user}];
    P[5].injFx=[fx(15,50)];
    P[6].injFx=[fx(50,50)];
    P[7].joinY=G.year+1;P[7].injK='elbowInf';P[7].injOut=19;
    P[8].pain={id:'lost',k:'elbowInf',end:D+2};
    const recent=P.slice(10,20);
    for(const [j,p] of recent.entries())p.injHist=[back(p,D-j,j+1)];
    recent[0].injHist.unshift(back(recent[0],D-31,90),back(recent[0],D-30,91));
    const ids=P.slice(0,9).map(p=>p.id);
    const read=()=>JSON.stringify(ids.map(id=>{
      const p=G.players[id];
      return [p.injId,p.injB,p.injOut,p.injK,p.injHist,p.injFx,p.pain,p.susp,p.joinY];
    }));
    const value=read();window.qcInjuryUnchanged=()=>read()===value;
    UI.mdTab='inj';A.go('staff:med');
    return {ids,recent:recent.map(p=>p.id)};
  }));
  assert.equal(setup.recent.length,10);
  const checkLayout=async width=>{
    const v=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,same:window.qcInjuryUnchanged()}));
    assert.equal(v.w,width);
    assert.ok(v.sw<=width+1,JSON.stringify(v));
    if(width>=1100)assert.ok(v.sh<=v.h+1,JSON.stringify(v));
    assert.ok(v.same,'opening the medical screen changed an injury');
  };
  const clickTab=async tab=>{
    const name={inj:/^부상·신체도/,dept:/^부상 방지·병원/,staff:/^의무실 · 의료진/}[tab];
    const button=page.locator('button:visible').filter({hasText:name});
    await button.click({timeout:10000});
    await page.waitForFunction(tab=>UI.mdTab===tab,tab,{timeout:10000});
    await page.locator('button.on:visible').filter({hasText:name}).waitFor({state:'visible',timeout:10000});
  };
  for(const [width,height] of [[1024,768],[1366,768],[1100,700],[1024,768],[390,844],[320,740],[1366,768]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>innerWidth===w&&fmOn()===(w>=1100)&&window.__readingWidth===w&&!window.__readingRedraw,width);
    await page.waitForFunction(w=>!!document.querySelector('.md-inj')===(w>=1100),width);
    await page.locator('.imt').first().waitFor({state:'visible',timeout:10000});
    const desktop=width>=1100;
    if(!desktop){
      assert.equal(await page.locator('[data-a="secgo"][data-v*="|mdTab|"]:visible').count(),0,'stale desktop tabs at '+width);
    }
    const entries=await page.locator('.imt [data-a="player"]:visible').evaluateAll(L=>L.map(e=>+e.dataset.v));
    const expected=desktop?setup.ids.filter((_,i)=>![6,7].includes(i)):[setup.ids[4],setup.ids[5],setup.ids[8]];
    assert.deepEqual(entries.sort(),expected.sort(),'unique private medical entries at '+width);
    if(shots)await page.screenshot({path:path.join(shots,'medical-'+width+'.png')});
    await checkLayout(width);
    const select=page.locator('select.ws-sel:visible');
    const group=async matcher=>{
      const value=await select.evaluate((s,needle)=>[...s.options].find(o=>o.label.includes(needle))?.value,matcher);
      assert.ok(value!==undefined,'workspace group '+matcher);
      await select.selectOption(value);
      await select.waitFor({state:'visible'});
    };
    const split=!desktop&&width>=700;
    if(split){
      await group('부상 방지·병원');
      await page.locator('.item[data-a="player"][data-v="'+setup.ids[0]+'"]:visible').first().waitFor({state:'visible'});
      if(shots)await page.screenshot({path:path.join(shots,'recovery-'+width+'.png')});
    }
    const result=await page.evaluate(({ids,desktop})=>{
      const root=document.querySelector('.imt');
      const details=desktop?root:document;
      const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
      const texts=ids.map(id=>{
        const btn=Array.from(details.querySelectorAll(desktop?'[data-a="player"]':'.item[data-a="player"]')).find(e=>+e.dataset.v===id&&visible(e));
        return btn?.closest('.item,.imt-g,.imt-cd')?.innerText||'';
      });
      const clipped=Array.from(details.querySelectorAll('.item .sub,.imt-info')).filter(e=>visible(e)&&e.scrollWidth>e.clientWidth+2&&/회복|복귀|치료/.test(e.innerText)).map(e=>[e.className,e.clientWidth,e.scrollWidth,e.innerText.slice(0,60)]);
      return {texts,clipped,tab:Array.from(document.querySelectorAll('button.on')).find(e=>visible(e)&&e.innerText.startsWith('부상·신체도'))?.innerText};
    },{ids:setup.ids,desktop});
    if(desktop)assert.match(result.tab,/부상·신체도 · 7명/);
    assert.match(result.texts[0],/20%/);
    assert.match(result.texts[1],/99%/);
    assert.match(result.texts[2],/성장 한도/);
    assert.match(result.texts[2],/출장 정지/);
    assert.match(result.texts[3],/18일/);
    assert.match(result.texts[5],/30%/);
    assert.equal(result.texts[6],'');
    assert.equal(result.texts[7],'');
    if(split){
      await group('현재 부상');
      await page.locator('.imt').first().waitFor({state:'visible'});
    }
    await checkLayout(width);
    assert.deepEqual(result.clipped,[],'clipped status on '+width);
    if(desktop){
      await clickTab('dept');
      const pane=page.locator('.md-ret').first();
      assert.match(await pane.innerText(),/최근 부상에서 복귀\s*10명/);
      const links=pane.locator('[data-a="player"]');
      assert.equal(await links.count(),11);
      assert.deepEqual(await links.evaluateAll(L=>L.map(e=>+e.dataset.v)),[...setup.recent,setup.recent[0]]);
      await links.last().scrollIntoViewIfNeeded();
      await checkLayout(width);
      await clickTab('staff');await checkLayout(width);
      assert.ok(await page.locator('.mdp-r').count()>=5);
      await clickTab('inj');
    }
    console.log('PASS',width,'unique treatments, ongoing recoveries, controls and unmodified injury history');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS current injuries, recovery percentages, recent history and neighboring medical staff');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
