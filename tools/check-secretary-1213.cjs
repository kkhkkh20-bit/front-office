const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390]){
      const height=width===390?844:768;
      const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      const ready=()=>page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      await page.goto(server.url);await ready();
      const prior=await page.evaluate(()=>{
        DEMO.on=false;
        withRng(1213,()=>{buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;UI.menu=false;
        CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;
        localStorage.setItem(RP_CFG,'off');
        return note('월간','이름 변경 전 월간 소식').id;
      });
      const settings=async()=>{
        await page.evaluate(()=>{UI.patchClosed=true;closeSheets();A.go('cfg:set');});
        if(width===390)await page.locator('[data-a=secgo][data-v="cfg|set|itab|setg:view"], [data-a=itab][data-v="setg:view"]').first().click();
      };
      const input=page.locator('#secNameIn');
      const change=async value=>{
        await input.fill(value);
        await page.locator('[data-a=secSave]').click();
        const fit=await page.evaluate(()=>[document.documentElement.scrollWidth,document.scrollingElement.scrollHeight]);
        assert(fit[0]<=width+1&&(width===390||fit[1]<=height+1),JSON.stringify(fit));
      };
      await settings();
      assert.equal(await input.getAttribute('maxlength'),'6');
      await change('한두세네다섯');
      const id=await page.evaluate(async()=>{
        const msg=note('월간','이름 변경 후 월간 소식');
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
        return msg.id;
      });
      await page.reload();await ready();
      await page.evaluate(()=>A.tsCont());
      await settings();
      assert.equal(await input.inputValue(),'한두세네다섯');
      assert(await page.evaluate(prior=>mailById(prior).from==='비서 '+SEC_DEF,prior));
      assert.equal(await page.evaluate(id=>mailById(id).from,id),'비서 한두세네다섯');
      if(process.env.SHOT_DIR){
        await input.scrollIntoViewIfNeeded();
        fs.mkdirSync(process.env.SHOT_DIR,{recursive:true});
        await page.screenshot({path:path.join(process.env.SHOT_DIR,'secretary-'+width+'.png')});
      }
      await change('');
      assert(await page.evaluate(id=>note('새해','기본 이름으로 복원').from==='비서 '+SEC_DEF&&mailById(id).from==='비서 한두세네다섯',id));
      assert.deepEqual(errors,[]);
      console.log(width+'×'+height+' PASS secretary rename, persistence, history and reset');
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
