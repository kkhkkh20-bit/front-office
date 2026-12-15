'use strict';
// Check real delegation hints in a short desktop window and on a phone.
// No decisions are made and the local career is discarded with the browser.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const help='.authx .authc:first-child > section:first-child .authi .hi-i';
const state=page=>page.evaluate(()=>JSON.stringify([G.day,G.auto,G.deleg,G.scoutAuto]));
async function prepare(page,url){
  page.setDefaultTimeout(90000);
  await page.route('https://**/*',r=>r.abort());
  await page.goto(url);
  await page.waitForFunction(()=>typeof newGame==='function'&&typeof UI!=='undefined'&&UI.title===true);
  return page.evaluate(()=>{
    DEMO.on=false;newGame(6);fdStart();fdAdvance(false);
    let i=0;while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);
    G.tut={done:true,step:99};G.medSet=true;G.res=null;G.stops=[];G.evs=[];UI.title=false;
    A.go('cfg:auth');
    return AUTO_AREAS.map(([k])=>k);
  });
}
async function check(page,url,touch){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const keys=await prepare(page,url),before=await state(page);
  const hints=page.locator(help),bubble=page.locator('#tipb.on');
  await hints.first().waitFor();
  const data=await hints.evaluateAll(nodes=>nodes.map(b=>[b.dataset.tip,b.closest('.authi').textContent]));
  assert.equal(data.length,keys.length);
  for(const [i,[text,visible]] of data.entries()){
    for(const label of ['하는 일','직접 하면','맡길 때 놓치는 것'])assert.ok(text.includes(label),keys[i]+' '+label);
    assert.doesNotMatch(text+visible,/\{55\}|undefined/);
  }
  const hint=hints.nth(keys.indexOf('ev'));
  await hint.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  if(touch)await hint.tap();else await hint.hover();
  await bubble.waitFor({timeout:6000});
  const b=await bubble.boundingBox(),v=page.viewportSize();
  assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,'bubble outside screen');
  assert.equal(await bubble.textContent(),await hint.getAttribute('data-tip'));
  const scrollable=await bubble.evaluate(el=>el.scrollHeight>el.clientHeight+12);
  assert.ok(scrollable,'use a short viewport with a long hint');
  if(!touch){
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});
    await page.waitForTimeout(350);
    assert.ok(await bubble.isVisible(),'hover must survive moving from the button to the scrollable hint');
    await page.mouse.wheel(0,800);
  }else{
    const cdp=await page.context().newCDPSession(page);
    const send=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y==null?[]:[{x:b.x+b.width/2,y}]});
    await send('touchStart',b.y+b.height-18);
    for(let i=1;i<=8;i++)await send('touchMove',b.y+b.height-18-(b.height-36)*i/8);
    await send('touchEnd');await cdp.detach();
  }
  await page.waitForFunction(()=>document.querySelector('#tipb.on')?.scrollTop>0,null,{timeout:4500});
  if(touch){
    await hint.tap();
    await bubble.waitFor({state:'hidden',timeout:4000});
    await hint.tap();
  }else{
    await page.mouse.move(v.width-4,4);
    await bubble.waitFor({state:'hidden',timeout:4000});
    await hint.focus();await page.keyboard.press('Enter');
  }
  await bubble.waitFor({timeout:5000});
  assert.equal(await bubble.evaluate(el=>el.scrollTop),0,'newly opened hint must start at the top');
  if(!touch){
    await page.keyboard.press('End');
    await page.waitForFunction(()=>{const b=document.querySelector('#tipb.on');return b&&b.scrollHeight-b.clientHeight-b.scrollTop<=2;},null,{timeout:4000});
  }
  await page.keyboard.press('Escape');
  await bubble.waitFor({state:'hidden',timeout:4000});
  assert.equal(await state(page),before);
  assert.ok(await hint.isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS',v.width,v.height,keys.length,touch?'touch':'pointer and keyboard');
}
(async()=>{
  const server=await startHtmlServer(process.env.UI_HTML||path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
    for(const [width,height,touch] of [[1150,480,false],[844,390,true]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch});
      try{await check(await context.newPage(),server.url,touch);}finally{await context.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
