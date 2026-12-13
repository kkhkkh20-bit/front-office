/* Build index.html first. Use SHOT_DIR to choose where the two viewport captures are written. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const os=require('node:os');
const {buildSite}=require('./build-site.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');

const root=path.resolve(__dirname,'..');
const out=process.env.SHOT_DIR||path.join(root,'docs/claude/owner-real2-1212');
function start(){
  DEMO.on=false;
  FO_RNG=seededRand('owner-real-screenshot-1212');
  newGame(6);
  fdStart();
  fdAdvance(false);
  for(let n=0;G.fd&&!G.fd.done&&n<500;n++)fdAdvance(true);
  if(G.fd&&!G.fd.done)throw Error('Founding draft did not complete');
  hireMgr(G.mmarket[0].id,3);
  G.tut={done:true,step:99};
  G.medSet=true;
  autoAll(true);
  patchMark();
  UI.title=false;
  for(let n=0;G.day<G.cal.open+7&&n<200;n++){
    if(G.res)G.res=null;
    for(const e of G.evs||[])if(!e.done)evPick(e.id,evAutoIdx(e),true);
    for(const o of [...(G.offers||[])])answerOffer(o.id,false);
    advance('day');
  }
  if(G.day<G.cal.open+7)throw Error('Simulation stopped at '+dstr(G.day)+' '+blocker());
  A.go('club:owner');
}
function pageLayout(){
  const html=document.documentElement;
  return {width:innerWidth,height:innerHeight,scrollWidth:html.scrollWidth,scrollHeight:html.scrollHeight};
}
function balances(){
  const tid=G.user;
  return {sign:b3Left(tid,'s'),capital:ownerCapitalLeft(tid),used:team(tid).b3.cx.moves.length};
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const site=fs.mkdtempSync(path.join(os.tmpdir(),'owner-real2-'));
  buildSite({root,out:site});
  const server=await startSiteServer(site);
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url);
    const updates=page.locator('.tpn-w');
    if(await updates.isVisible())await updates.getByRole('button',{name:'확인',exact:true}).click();
    await updates.waitFor({state:'hidden'});
    await page.evaluate(()=>window.fronttimeOpen());
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(start);
    for(const [width,height] of [[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>A.go('club:owner'));
      await page.locator('.owner-goal-list').waitFor({state:'visible'});
      assert.equal(await page.locator('.owner-goal-list li').count(),4);
      for(const difficulty of await page.locator('.owner-goal-list li .pill').allTextContents())assert.match(difficulty,/^(쉬움|보통|어려움)$/);
      assert.equal(await page.locator('.owner-goal-list li .pill').count(),4);
      assert.equal(await page.locator('.owner-buckets dd').count(),3);
      assert.match(await page.locator('.owner-goal-list').innerText(),/관중 점유율/);
      assert(await page.locator('.owner-transfer-terms').isVisible(),'Transfer terms are hidden');
      const view=await page.evaluate(pageLayout);
      assert.equal(view.width,width);
      assert(view.scrollWidth<=width,JSON.stringify(view));
      if(width===1366)assert(view.scrollHeight<=height,JSON.stringify(view));
      await page.locator('#toast.on').waitFor({state:'hidden'});
      await page.screenshot({path:path.join(out,'owner-'+width+'.png')});
      const before=await page.evaluate(balances);
      await page.locator('#ownerMoveFrom').selectOption('s');
      await page.locator('#ownerMoveTo').selectOption('x');
      await page.locator('#ownerMoveAmount').fill('1');
      await page.getByRole('button',{name:'전용 요청',exact:true}).click();
      assert.deepEqual(await page.evaluate(balances),{sign:before.sign-100,capital:before.capital+100,used:before.used+1});
      await page.evaluate(()=>{
        team(G.user).disp='동해안광역연합 프런트야구공동운영프로야구단';
        render();
      });
      assert((await page.evaluate(pageLayout)).scrollWidth<=width);
      await page.evaluate(()=>A.go('club:fin'));
      const adjust=page.locator('button.b3adj:visible').first();
      await adjust.click();
      const modal=page.getByRole('dialog').filter({has:page.locator('[data-b3pop="ok"]')});
      const box=await modal.boundingBox();
      assert(box&&box.x>=0&&box.x+box.width<=width+1,'Budget dialog extends beyond viewport');
      await page.keyboard.press('Escape');
      assert.equal(await modal.count(),0);
      await page.evaluate(()=>{delete team(G.user).disp;});
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'×'+height+' · goals, balances, transfer, long club name and budget dialog');
    }
  }finally{await browser?.close();await server.close();fs.rmSync(site,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
