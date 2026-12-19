/* 12-19 overseas contract talks: the overseas desk's contract tab shows a talk button, the talk sheet (domestic .ngt layout)
   opens, a low offer gets an answer, and a club-option deal shows on the options card, at 1366x768 and 390px.
   SHOT=<dir> saves screenshots. No network. Build index.html first. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const root=path.join(__dirname,'..');
  let server,browser;
  try{
    server=await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page=await context.newPage(),failures=[];
      page.setDefaultTimeout(30000);
      page.on('pageerror',e=>failures.push(e.stack));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:60000});
      const shot=async(name,sel)=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(sel=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
          out:Array.from(document.querySelectorAll(sel+' *')).filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.tbl-wrap,.tblw,[class*="scroll"],.seg')).map(e=>e.className).slice(0,5)}),sel);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        assert.deepEqual(m.out,[],`${width} ${name} clipped right`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        console.log(width,name,'OK');
      };
      const key=await page.evaluate(()=>{
        FO_RNG=seededRand('ovs-salary');DEMO.on=false;buildWorld({lite:true});claimTeam(6);ovlInit();wpsMigrate();ovsWorldStart();
        G.gmP={name:'김해외',age:40,ay0:G.year};G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;
        if(ovgmTake('MLB',0))throw Error('take');
        const e=ovgmCompact().filter(x=>ovgmExtendOffer('MLB',0,x)?.ok).sort((a,b)=>b.n.length-a.n.length)[0];
        UI.tab='home';UI.ovgmTab='extend';render();
        return 'MLB:0:'+e.i;
      });
      assert.ok(await page.locator(`[data-a="ovnOpen"][data-v="${key}"]`).count()===1,'talk button');
      await shot('ovn-tab','#main');
      await page.locator(`[data-a="ovnOpen"][data-v="${key}"]`).first().click();
      assert.ok(await page.locator('#sheet .sheet.ovn').count()===1,'sheet open');
      await shot('ovn-sheet','#sheet');
      for(let i=0;i<8;i++)await page.locator('#sheet [data-a="ovnSet"][aria-label="연봉 내리기"]').click();
      await page.locator('#sheet [data-a="ovnSubmit"]').click();
      const msg=await page.locator('#sheet .note').first().textContent();
      assert.ok(/거절|역제안/.test(msg),'answer '+msg);
      await shot('ovn-answer','#sheet');
      await page.locator('#sheet [data-a="ovnSet"][data-v="opt:=club"]').click();
      await page.locator('#sheet [data-a="ovnFill"]').click();
      await page.locator('#sheet [data-a="ovnSubmit"]').click();
      assert.ok(await page.locator('#sheet .sheet.ovn').count()===0,'agreed and closed');
      assert.ok(await page.locator('[data-list-action="ovnPlan"]').count()>=1,'option card');
      await shot('ovn-options','#main');
      await page.keyboard.press('Escape');
      await context.close();
    }
  }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(e);process.exit(1);});
