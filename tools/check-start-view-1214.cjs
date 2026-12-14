/* Same world and selections across both new-game presentations. */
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
  const show=async(name)=>{
   for(const width of [1366,390]){
    await p.setViewportSize({width,height:width===390?844:768});
    await p.waitForTimeout(350);
    const size=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight]);
    console.log(name,width,size);
    await shot(name+'-'+width);
    assert(size[0]<=width&& (width===390||size[1]<=size[3]));
   }
  };
  const mode='[data-a=tsGo][data-v=mode]',old='[data-a=startView][data-v="1"]',modern='[data-a=startView][data-v="0"]';
  await click(mode);await click(old);
  await p.reload();await p.waitForSelector(mode,{timeout:120000});await click(mode);
  assert.equal(await p.locator(old+'[aria-pressed=true]').count(),1);
  await show('mode-old');await click(modern);await show('mode');
  assert(await p.evaluate(()=>[...document.querySelectorAll('.start-shot')].filter(x=>x.naturalWidth).length===4));
  await click('[data-a=scnMode]');
  await p.waitForSelector('.scn-grid',{timeout:300000});await show('stories');
  await click('[data-a=scnLevel][data-v="1"]');
  assert.equal(await p.locator('.scn-grid>.scen-c').count(),2);
  await click('[data-a=scnPick][data-v=league16]');await show('league');
  await click(old);assert.equal(await p.locator('.scn-club').count(),16);
  await click(modern);await click('[data-a=scnPick][data-v=""]');await click(mode);
  await click('[data-a=smode][data-v=fd]');await show('order');
  await click('[data-a=fdPk][data-v="4"]');
  const pick=p.locator('[data-a=fdPk][data-v="4"]');
  assert.match(await pick.innerText(),/2R 7번/);
  await click('[data-a=fdStr][data-v="1"]');assert.match(await pick.innerText(),/2R 4번/);
  await click(old);assert.equal(await p.evaluate(()=>UI.fdPk),4);await show('order-old');
  await click(modern);await click('[data-a=fdStr][data-v="0"]');
  await click('.tpg [data-a=start].btn');await p.fill('#gp-name','점검단장');
  await click('[data-a=gpStart]');await p.waitForFunction(()=>!UI.title&&G.fdWait,null,{timeout:120000});
  await p.evaluate(()=>A.mailJump(G.mail.find(m=>m.acts?.some(a=>a.a==='fdBegin')).id));
  await shot('welcome');
  await p.getByText('창단 드래프트 시작',{exact:true}).click();await p.waitForSelector('[data-a=fdOpen]');await show('draft');assert.equal(await p.locator('.draft-strip li').count(),10);
  await click('[data-a=fdOpen]');await p.waitForFunction(()=>G.fd.open!==false);
  await show('round');
  assert.equal(await p.locator('.draft-strip .ours').count(),1);
  await p.evaluate(()=>A.startView('1'));assert.equal(await p.locator('.draft-strip').count(),0);
  await p.evaluate(()=>A.startView('0'));assert.equal(await p.locator('.draft-strip li').count(),10);assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
