/* Choose a club through the comparison table, browse other teams without
   accepting, then check that a shuffled roster survives appointment. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const path=require('node:path');
(async()=>{
 const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await p.route(/fonts\.g|googletagmanager/,r=>r.abort());
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
  const click=async selector=>{await p.locator(selector).first().click();await p.waitForTimeout(450);};
  const shot=async name=>{if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,name+'.png')});};
  await click('[data-a=tsGo][data-v=mode]');
  await click('[data-a=smode][data-v=take]');
  console.log('building world');
  await p.waitForFunction(()=>UI.world&&!UI.worldBusy,null,{timeout:600000});
  console.log('world ready');
  const inspect=async(w,pit)=>{
    const info=await p.evaluate(pit=>{
      const d=document.querySelector('dialog.tp-squad'),club=d.querySelector('[data-cpick=choose]').dataset.v;
      const W=UI.world.win||UI.world;
      const x=(UI.shuffleS?UI.shufflePreview.rows:UI.world.previewTake).find(x=>x.tid===+club);
      const names=x.pickIds.map(id=>W.players[id]).filter(p=>!!p.isP===pit).map(p=>p.name).sort();
      const displayed=[...d.querySelectorAll('tbody td b')].map(e=>e.textContent).sort();
      const wide=[document.scrollingElement,d,...d.querySelectorAll('.list-sheet-body,.tp-players')].map(e=>e.scrollWidth-e.clientWidth);
      return {club,names,displayed,wide,step:UI.sstep};
    },pit);
    assert.equal(info.step,'team');
    assert(info.names.length>0);
    assert.deepEqual(info.displayed,info.names);
    assert(Math.max(...info.wide)<=1,JSON.stringify(info.wide));
    console.log(w,info.club,info.displayed.length,pit?'pitchers':'batters');
    return info.club;
  };
  for(const w of [390,320,1366]){
    await p.setViewportSize({width:w,height:w===320?640:w===390?844:768});await p.waitForTimeout(600);
    await click('.tp-club');
    const id=await inspect(w,false);await shot('team-'+w);
    await click('[data-cpick=part][data-v="1"]');await inspect(w,true);
    await click('[data-cpick=club][data-v="1"]');assert.notEqual(await inspect(w,true),id);
    await shot('pitchers-'+w);
    await click('[data-list-sheet-close]');
    assert.equal(await p.evaluate(()=>UI.sstep),'team');
    await p.locator('.tp-take').first().scrollIntoViewIfNeeded();await shot('pick-'+w);
    assert(await p.locator('.tp-take').first().evaluate(el=>el.getBoundingClientRect().right<=innerWidth&&el.scrollWidth<=el.clientWidth+1));
    assert(await p.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth+1&&(innerWidth<1100||document.scrollingElement.scrollHeight<=innerHeight+1)));
    await click('.tp-take .tp-h');
    assert.equal(await p.evaluate(()=>UI.sstep),'team');
    await click('.tp-take [data-a=tpSquad]');assert.equal(await inspect(w,false),id);
    await p.keyboard.press('Escape');await p.waitForTimeout(350);
    assert.equal(await p.locator('dialog.tp-squad').count(),0);
  }
  await click('[data-a=shuffleS]');
  await click('.tp-club');
  await click('[data-cpick=club][data-v="-1"]');
  const id=await inspect(1366,false);
  const ids=await p.evaluate(id=>UI.shufflePreview.rows.find(x=>x.tid===+id).pickIds,id);
  await click('[data-cpick=choose]');
  assert.equal(await p.evaluate(()=>UI.pickT),+id);
  await p.fill('#gp-name','점검단장');await click('[data-a=gpStart]');
  await p.waitForFunction(()=>!UI.title&&!document.querySelector('[data-a=gpStart]'),null,{timeout:300000});
  const result=await p.evaluate(ids=>[G.user,ids.filter(id=>G.players[id]?.team!==G.user)],ids);
  assert.deepEqual(result,[+id,[]]);assert.deepEqual(errors,[]);
  console.log('PASS appointment',id,ids.length);
 }finally{await b.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
