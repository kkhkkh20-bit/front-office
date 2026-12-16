/* Cafe 12-16: 지역 야구 › 협력 학교 board and the staff market's own-staff list (age) at 1366x768 and 390px.
   SHOT=<dir> saves screenshots. No network. */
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
      const shot=async name=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        console.log(width,name,'OK');
      };
      const n=await page.evaluate(()=>{
        FO_RNG=seededRand('cafe-ui2');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        schList();if(!G.amU?.yr)amBoot(G.year);amFillOpen(G.year-2);amCollegeOpen(G.year);
        G.day=dnum(G.year,9,10);G.pop=popDefault();
        A.go('league:am');UI.it=Object.assign(UI.it||{},{amhub:'local'});UI.amDesk='mine';render();
        return amPartnerBoard().rows.length;
      });
      await page.locator('.amp-row').first().waitFor();
      assert.equal(await page.locator('.amp-row').count(),n);
      await shot('partner-board');
      // The grant button opens the existing confirmation on 학교와 후원.
      const btn=page.locator('.amp-row [data-amp="grant"]:visible').first();
      const school=await btn.getAttribute('data-n');
      await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=405);
      if(width<700)await btn.tap();else await btn.click();
      await page.locator('.aml-confirm').waitFor();
      assert.equal(await page.evaluate(()=>[UI.amDesk,UI.amPick,UI.amPledge?.k].join()),['region',school,'grant'].join());
      await shot('partner-grant');
      await page.evaluate(()=>{const s=G.scouts[0];s.age=57;s.name='남궁가나다라마';UI.smkK='sc';UI.smkSrc='free';A.go('staff:smkt');render();});
      await page.locator('.cmk-age').first().waitFor({state:'attached'});
      await page.evaluate(()=>document.querySelectorAll('.cmk-det').forEach(d=>d.open=true));
      const ages=await page.locator('.cmk-cur .cmk-age').allInnerTexts();
      assert.ok(ages.some(t=>t.includes('57세')),'scout age shown: '+ages.join('|'));
      await shot('staff-scouts');
      await page.evaluate(()=>{UI.smkK='an';render();});
      await page.locator('.cmk-cur .cmk-age').first().waitFor({state:'attached'});
      await page.evaluate(()=>document.querySelectorAll('.cmk-det').forEach(d=>d.open=true));
      await shot('staff-analysts');
      await context.close();
    }
    console.log('cafe ui2 OK');
  }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
