const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const out=process.argv[2];
  if(out)fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const ctx=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100});
      const page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:90000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const id=await page.evaluate(()=>{
        withRng(1212,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
        UI.title=false;UI.trimHidden=true;G.day=G.cal.open+35;
        const p=playersOf(G.user).find(q=>!q.isP&&!q.foreign&&!q.prospect&&healthy(q));
        p.inj=.22;p.age=34;p.fat=65;
        p.injHist=[{d:G.day-32,bk:G.day-4,days:28,k:'ham2',y:G.year,t:G.user}];
        A.go('roster:list');A.player(p.id);
        return p.id;
      });
      const body=page.locator('#sheet [data-group="체력·몸"]').first();
      const risk=body.locator('.pf-attribute-row',{hasText:'부상 위험'});
      await risk.waitFor();
      assert.equal(await risk.locator('b').innerText(),'높음');
      assert.match(await risk.getAttribute('title'),/내구성.*나이.*누적 피로.*최근 부상/);
      // The physical panel now includes recovery immediately after durability.
      const physical=await body.locator('.pf-attribute-row>span:first-child').allInnerTexts();
      assert.deepEqual(physical.slice(-3),['내구성','회복력','부상 위험']);
      for(const label of ['내구성','회복력']){
        const row=body.locator('.pf-attribute-row',{hasText:label});
        assert.ok(await row.isVisible());
        assert.match(await row.locator('b').innerText(),/^\d+$/);
      }
      await risk.scrollIntoViewIfNeeded();
      const bounds=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
      assert.ok(bounds.sw<=bounds.w+1,'horizontal overflow '+JSON.stringify(bounds));
      if(width===1366)assert.ok(bounds.sh<=bounds.h+1,'desktop page scroll '+JSON.stringify(bounds));
      if(out)await page.screenshot({path:path.join(out,`injury-risk-${width}.png`)});
      await page.evaluate(id=>{const p=G.players[id];p.inj=.05;p.age=23;p.fat=0;p.injHist=[];renderSheet();},id);
      assert.equal(await risk.locator('b').innerText(),'낮음');
      await page.evaluate(id=>{G.players[id].team=null;renderSheet();},id);
      assert.equal(await risk.locator('b').innerText(),'낮음','unsigned players retain the evaluation');
      assert.deepEqual(errors,[]);
      console.log(`PASS injury risk profile ${width}×${height}`);
      await ctx.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
