'use strict';
// Run against a local split build. No remote release, cloud save or real user profile is used.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {buildSite}=require('./build-site.cjs');
async function open(page){
  if(await page.locator('.tpn-ok').isVisible())await page.locator('.tpn-ok').click();
  await page.evaluate(()=>window.fronttimeOpen());
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
}
async function check(browser,url,width,action){
  const context=await browser.newContext({viewport:{width,height:width===390?844:768},isMobile:width===390,hasTouch:width===390});
  try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    let newer=false;
    await page.route('**/release.json*',r=>r.fulfill({json:newer?{commit:'next-commit',build:'next-build'}:{}}));
    await page.goto(url,{timeout:120000});
    await open(page);
    await page.evaluate(async()=>{
      DEMO.on=false;
      withRng(1312,()=>{buildWorld({lite:true});claimTeam(6);});
      G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;UI.menu=false;UI.tab='home';
      CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;localStorage.setItem(RP_CFG,'off');
      G.reloadProbe='committed';render();
      if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
      window.probeTab=true;
    });
    let moves=0;
    page.on('framenavigated',f=>{if(f===page.mainFrame())moves++;});
    newer=true;
    await page.evaluate(()=>updCheck(true));
    const chip=page.locator('[data-a=updReload]');
    await chip.waitFor({state:'visible'});
    const press=()=>action==='updReload'?chip.click():page.evaluate(()=>A.castReload3d());
    assert.equal(moves,0,'release check never refreshes automatically');
    // Fail the storage write even if a background flush starts during the click.
    await page.evaluate(()=>{
      window.realSet=sbSet;sbSet=()=>false;
      G.reloadProbe='unsaved';save();
    });
    await press();
    await page.waitForFunction(()=>!window.probeTab||document.getElementById('toast')?.textContent.includes('새로고침'));
    assert.equal(moves,0,'storage failure must keep the game open');
    assert.deepEqual(await page.evaluate(async()=>{
      sbSet=window.realSet;
      return [G.reloadProbe,unpack((await sbCommitted(1)).body).reloadProbe,sessionStorage.getItem(UPD_PN_KEY)];
    }),['unsaved','committed',null]);
    // A conflicting slot must remain available for saving to a separate slot.
    await page.evaluate(async key=>{
      SAVE_CONFL=true;
      try{await A[key]();}finally{SAVE_CONFL=false;}
    },action);
    assert.equal(moves,0,'conflict');
    assert.equal(await page.evaluate(()=>G.reloadProbe),'unsaved');
    // Stop the read-back after writing. A second tap and a new edit must not
    // let a receipt for the first edit authorize navigation.
    await page.evaluate(key=>{
      const read=sbCommitted;
      window.reads=0;
      sbCommitted=async n=>{
        window.reads++;
        await new Promise(resolve=>{window.continueRead=resolve;});
        sbCommitted=read;
        return read(n);
      };
      window.requested=A[key]();
    },action);
    await page.waitForFunction(()=>!!window.continueRead);
    assert.equal(moves,0,'must wait for storage confirmation');
    await page.evaluate(async key=>{
      const second=A[key]();
      G.reloadProbe='edited during read';window.continueRead();
      await Promise.all([window.requested,second]);
    },action);
    assert.equal(moves,0,'new edit while reading');
    assert.deepEqual(await page.evaluate(()=>[window.reads,G.reloadProbe,sessionStorage.getItem(UPD_PN_KEY)]),
      [1,'edited during read',null]);
    const nav=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:60000});
    await press();
    await nav;
    await page.waitForLoadState('domcontentloaded');
    await open(page);
    assert.equal(moves,1,'one confirmed reload');
    assert.deepEqual(await page.evaluate(async()=>[unpack((await sbCommitted(1)).body).reloadProbe,!!UI.pnAfterUpd,sessionStorage.getItem(UPD_PN_KEY)]),
      ['edited during read',action==='updReload',null]);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,action,'failed write, conflict, delayed read, repeated tap, edit, retry and release notes');
  }finally{await context.close();}
}
(async()=>{
  const root=path.resolve(__dirname,'..');
  if(!process.env.SKIP_SITE_BUILD)buildSite({root});
  const server=await startSiteServer(path.join(root,'site'));let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [390,1366])for(const action of ['updReload','castReload3d'])await check(browser,server.url,width,action);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
