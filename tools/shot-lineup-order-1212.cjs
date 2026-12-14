/* cafe 12-12: the game-plan defense tab lists starters in batting order (타순 1-9) by default; 자리 header still sorts by position.
   Checks the order, no page scroll (1366x768), no horizontal page overflow (390), and saves screenshots to SHOT. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  const out=process.env.SHOT||path.resolve(__dirname,'../shots'); fs.mkdirSync(out,{recursive:true});
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [width,height] of [[1366,768],[390,844]]){
      const phone=width<700;
      const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        DEMO.on=false;
        withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
        ovsWorldStart(); wpsMigrate();
        G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
        UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        G.entryY=G.year;
        for(const team of G.teams)setEntry(team.id);
        roleSync(G.user); UI.gpSort=null;
        A.go('roster:gplan'); A.gpTab('def');
      });
      await page.locator('.gp-def table.gt td.gt-bo').first().waitFor({state:'attached'});
      const read=()=>page.evaluate(()=>{ const rows=[...document.querySelectorAll('.gp-def table.gt tbody tr.gt-r')];
        return {bo:rows.map(r=>r.querySelector('td.gt-bo')?.textContent||''),pos:rows.map(r=>r.querySelector('td.gt-slot')?.textContent||''),
          sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,iw:innerWidth,ih:innerHeight}; });
      const r=await read();
      assert.deepEqual(r.bo.slice(0,9),['1','2','3','4','5','6','7','8','9'],'starters not in batting order: '+r.bo.slice(0,12));
      if(phone)assert.ok(r.sw<=r.iw,'horizontal overflow '+r.sw+'>'+r.iw); else assert.ok(r.sh<=r.ih,'page scroll '+r.sh+'>'+r.ih);
      await page.screenshot({path:path.join(out,`lineup-order-${width}.png`)});
      if(phone){ const t=page.locator('.gp-def .gp-tcol').first(); await t.scrollIntoViewIfNeeded(); await page.screenshot({path:path.join(out,`lineup-order-${width}-table.png`)}); }
      const table=page.locator('.gp-tcol table.gt');
      const heading=key=>table.locator('thead [data-a="gpSort"][data-v="'+key+'"]');
      const sort=key=>phone?heading(key).tap():heading(key).click();
      const order=async(key,arrow='▾')=>{
        const active=table.locator('thead [data-a="gpSort"]').filter({hasText:/[▾▴]/});
        assert.deepEqual(await active.evaluateAll(els=>els.map(el=>[el.dataset.v,el.textContent.at(-1)])),[[key,arrow]],width+' expected '+key+arrow);
        assert.ok(await heading(key).isVisible(),width+' hidden sort '+key);
      };
      await order('bo');
      assert.ok(r.bo.slice(9).every(s=>!s),'reserves have batting numbers');
      await sort('slot');
      await order('slot');
      const r2=await read();
      assert.equal(r2.pos[0],'C','자리 sort should put C first: '+r2.pos.slice(0,9));
      await sort('bo');
      assert.deepEqual((await read()).bo,r.bo);
      await sort('bo');
      await order('bo','▴');
      assert.deepEqual((await read()).bo.filter(Boolean),r.bo.slice(0,9).reverse());
      await page.evaluate(()=>{A.gpTab('pit');A.gpPv('sq');});
      await order('slot');
      assert.equal(await table.locator('tbody .gt-slot').first().innerText(),'1선발');
      if(phone)await page.setViewportSize({width:844,height:390});
      await sort('era');
      await order('era');
      await page.evaluate(()=>A.gpTab('def'));
      await order('bo');
      assert.deepEqual((await read()).bo,r.bo);
      await sort('bo');
      await order('bo','▴');
      await page.evaluate(()=>A.gpTab('off'));
      await order('slot');
      await sort('ops');
      await order('ops');
      await page.evaluate(()=>A.gpSplit('recent'));
      await order('slot');
      await page.evaluate(()=>A.gpSplit('season'));
      await order('ops');
      if(phone){
        await page.setViewportSize({width,height});
        await heading('slot').filter({hasText:'▾'}).waitFor({timeout:5000});
        await order('slot');
      }
      await sort('name');
      await sort('name');
      await page.evaluate(()=>A.gpSide('def'));
      await order('name','▴');
      assert.deepEqual(errors,[]);
      console.log(width,'bo',r.bo.slice(0,10).join(','),'| 자리',r2.pos.slice(0,9).join(','));
      await page.close();
    }
    console.log('PASS lineup order');
  } finally { if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
