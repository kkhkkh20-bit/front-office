/* The touch UI exposes subpages as a second row. Only a fine pointer
   with hover uses the popup menu, including after resizing the viewport. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const srv=await startHtmlServer(path.resolve(__dirname,'../index.html'));
 let browser;
 const failures=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const touch of [true,false]){
   const ctx=await browser.newContext({viewport:{width:touch?390:1366,height:844},hasTouch:touch,isMobile:touch});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());
   await page.goto(srv.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
   await page.evaluate(()=>{
    DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
    ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;
    G.evs=[];G.stops=[];G.day=KD(5,10);UI.title=false;render();
   });
   for(const width of touch?[390,1366]:[1366,640,820]){
    await page.setViewportSize({width,height:844});
    await page.waitForFunction(w=>innerWidth===w,width);
    const popup=!touch&&width>=700;
    const action=async loc=>touch?loc.tap():loc.click();
    const shell=page.locator('nav.sec-row:visible>button');
    for(const style of ['fold','flat']){
     await page.evaluate(style=>{localStorage.setItem(TAB_STYLE_KEY,style);A.go('league:stand');},style);
     await shell.first().waitFor();
     const labels=await shell.evaluateAll(arr=>arr.filter(b=>b.querySelector('.sec-dd')).map(b=>({
      name:b.textContent.trim(),aria:b.getAttribute('aria-haspopup'),arrow:!!b.querySelector('.sec-dd').getClientRects().length
     })));
     assert.ok(labels.length,'no league folders '+style);
     for(const x of labels){
      assert.equal(x.arrow,popup,width+' '+x.name+' arrow');
      if(x.aria!==(popup?'menu':null))failures.push([width,touch,style,x.name,x.aria]);
     }
     if(style==='fold'){
      await page.evaluate(()=>A.go('club:fin'));
      const folder=shell.filter({hasText:/^수입원$/});
      await action(folder);
      if(width<1100){
       await page.waitForFunction(()=>UI.tab==='club'&&curSub('club')==='spon');
       assert.equal(await page.locator('nav.sec-row2:visible').count(),0,'single sponsor destination');
      }else{
       const row=page.locator('nav.sec-row2:visible>button');
       await row.first().waitFor();
       assert.deepEqual(await row.allTextContents(),['선수 홍보','스폰서']);
       await action(row.filter({hasText:/^스폰서$/}));
       await page.waitForFunction(()=>curSub('club')==='spon');
      }
      const reports=shell.filter({hasText:/^보고서$/});
      await action(reports);
      const items=page.locator('nav.sec-row2:visible>button');
      await items.first().waitFor();
      assert.deepEqual(await items.allTextContents(),['재정 보고서','구단별 재정','수입·지출','지난 결산']);
      if(popup){
       await reports.locator('.sec-dd').click();
       await page.locator('.sec-menu>button').first().waitFor();
       await page.keyboard.press('Escape');
      }else await action(reports);
      assert.equal(await page.locator('.sec-menu:visible').count(),0);
      await action(items.filter({hasText:/^구단별 재정$/}));
      await page.waitForFunction(()=>UI.it.fin==='clubs');
     }
     console.log(width,touch?'touch':'mouse',style,labels.length,'groups');
    }
   }
   assert.deepEqual(errors,[]);await ctx.close();
  }
  assert.deepEqual(failures,[],'menu announcements '+JSON.stringify(failures.slice(0,6)));
  console.log('PASS touch subpages, single destinations, desktop menus and resize');
 }finally{if(browser)await browser.close();await srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
