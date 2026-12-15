'use strict';
// Keep the real split-site game and save forms open across release changes.
// Only the release metadata is synthetic. No clipboard or remote board is used.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');

async function check(browser,url,width){
  const mobile=width<800,errors=[];
  const page=await browser.newPage({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile});
  try{
    page.setDefaultTimeout(90000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.route('**/api/**',r=>r.abort());
    await openSiteGame(page,url);
    await page.evaluate(()=>{
      DEMO.on=false;
      withRng(1312,()=>{buildWorld({lite:true});claimTeam(6);});
      G.tut={done:true,step:99};G.medSet=true;
      UI.title=false;UI.patchClosed=true;UI.menu=false;UI.trimHidden=true;
      CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;
      localStorage.setItem(RP_CFG,'off');
      closeSheets();UI.svOpen={code:true};A.go('cfg:save');
      workspaceReveal('#impCode');
      const native=window.fetch;
      let next;
      window.fetch=(u,o)=>{
        if(!String(u).startsWith('release.json?'))return native(u,o);
        const packet=next;
        return Promise.resolve({ok:true,json:()=>packet});
      };
      window.poll=async release=>{
        next=release;await updCheck(true);
        await new Promise(resolve=>setTimeout(resolve,0));
      };
    });
    const field=page.locator('#impCode');
    const folded=page.locator('details:not([open]):has(#impCode)>summary');
    if(await folded.count())await folded.first().click();
    await field.fill('연습용 저장 코드 12345');
    const state=await page.evaluate(async()=>{
      const old=document.querySelector('#impCode'),chip=()=>document.querySelectorAll('#app .upd-chip').length;
      old.focus();old.setSelectionRange(3,8);
      const before=old.value;
      const kept=()=>[document.querySelector('#impCode')===old,document.querySelector('#impCode')?.value===before,
        document.activeElement===old,old.selectionStart,old.selectionEnd,chip()];
      await poll({commit:updMine().c,build:updMine().b});
      const same=kept();
      await poll({commit:'aaaaaaaaaaaa',build:'first'});
      const open=kept();
      await poll({commit:'aaaaaaaaaaaa',build:'first'});
      return {same,open,repeat:kept()};
    });
    const close=page.locator('[data-a=updHide]');
    const dismiss=async()=>{ if(mobile)await close.tap();else await close.click(); };
    const chip=page.locator('#app .upd-chip');
    assert.equal(await chip.count(),1);
    const rect=await chip.boundingBox();
    assert(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=page.viewportSize().height+1,
      'update controls fit '+width);
    if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'save-update-'+width+'.png')});
    await field.fill('닫기 전 원래 입력을 유지해 주세요');
    await dismiss();
    const retained=await field.inputValue();
    await page.evaluate(()=>poll({commit:'aaaaaaaaaaaa',build:'first'}));
    assert.equal(await chip.count(),0,'dismissed release');
    await page.evaluate(()=>A.go('club:share'));
    const card=page.locator('#tc-in');
    await card.fill('FT1:QC-only');
    await page.evaluate(()=>poll({commit:'bbbbbbbbbbbb',build:'second'}));
    const result={...state,retained,card:await card.inputValue(),later:await chip.count()};
    console.log('Check',width,JSON.stringify(result));
    const initial=[true,true,true,3,8,0],visible=[true,true,true,3,8,1];
    assert.deepEqual(result,{same:initial,open:visible,repeat:visible,
      retained:'닫기 전 원래 입력을 유지해 주세요',card:'FT1:QC-only',later:1});
    await dismiss();
    assert.equal(await card.inputValue(),'FT1:QC-only');
    assert.equal(await chip.count(),0);
    const sequence=await page.evaluate(async()=>{
      const counts=[],observe=()=>counts.push(document.querySelectorAll('#app .upd-chip').length);
      const current={commit:updMine().c,build:updMine().b};
      let finish;
      const old=poll(new Promise(resolve=>{finish=resolve;}));
      await poll({commit:'bbbbbbbbbbbb',build:'second'});observe();
      finish({commit:'aaaaaaaaaaaa',build:'first'});
      await old;observe();
      await poll({build:'standalone-build'});observe();
      await poll({});observe();
      await poll(current);observe();
      return counts;
    });
    assert.deepEqual(sequence,[0,0,1,1,0],'late reply, build-only notice and release rollback');
    assert.equal(await card.inputValue(),'FT1:QC-only');
    const pending=await page.evaluate(async()=>{
      await poll({commit:'cccccccccccc',build:'third'});
      const save=saveCurrentConfirmed;
      let acknowledge,entered;
      const started=new Promise(resolve=>{entered=resolve;});
      try{
        saveCurrentConfirmed=()=>new Promise(resolve=>{acknowledge=resolve;entered();});
        const request=A.updReload();
        await Promise.race([started,request]);
        if(!acknowledge)throw Error('Did not reach the save check');
        A.updHide();
        await poll({commit:'dddddddddddd',build:'fourth'});
        acknowledge(true);
        await request;
        return [UPD.reloading,sessionStorage.getItem(UPD_PN_KEY),
          document.querySelectorAll('#app .upd-chip').length,document.querySelector('#tc-in')?.value];
      }finally{saveCurrentConfirmed=save;}
    });
    assert.deepEqual(pending,[false,null,1,'FT1:QC-only'],'previous approval must not trigger a reload for a later release');
    await dismiss();
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'focus, selection, save and team card text, dismissal and next release');
  }finally{await page.close();}
}
(async()=>{
  const server=await startSiteServer(path.resolve(process.argv[2]||path.join(__dirname,'../site')));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const w of [1366,390])await check(browser,server.url,w);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
