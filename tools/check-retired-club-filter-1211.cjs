/* cafe 12-11 (iPad landscape): 리그 > 역사 > 은퇴 선수 club filter. Every club must be selectable, our club first,
   picking it must filter, and a one-tap 우리 구단 toggle works on the retired list and the all-time records. UI only. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [width,height] of [[1180,820],[390,844],[320,568],[1366,768]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<700});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('https://**/*',route=>route.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const user=await page.evaluate(()=>{
        DEMO.on=false;
        withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(9); });
        G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.trimHidden=true;
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        /* synthetic archived ex-players: two per club (UI read-only over G.arch) */
        G.arch=G.arch||{}; let k=0;
        for(const t of G.teams.filter(t=>t&&!t.indie))for(let i=0;i<2;i++){ const id='x'+(k++); G.arch[id]={id,name:'은퇴'+k,isP:false,pos:'1B',y:G.year,t:t.id,rows:[{y:G.year-1,t:t.id,g:100,pa:400,ab:360,h:100,hr:10,war:1+i}]}; }
        A.go('league:retp');
        return G.user;
      });
      const sel=page.locator('select[data-list-action="retT"]');
      await sel.waitFor();
      const opts=await sel.locator('option').evaluateAll(o=>o.map(x=>[x.value,x.textContent]));
      const clubs=await page.evaluate(()=>G.teams.filter(t=>t&&!t.indie).length);
      assert.equal(opts.length,clubs+1,'every club is an option '+JSON.stringify(opts));
      assert.equal(opts[0][0],'all');
      assert.equal(opts[1][0],String(user),'our club comes right after 모든 구단');
      assert.match(opts[1][1],/우리 구단/);
      const lastTeams=()=>page.evaluate(()=>[...document.querySelectorAll('.ret-t tbody tr .ret-tn')].map(e=>e.textContent));
      const our=await page.evaluate(u=>tshort(u),user);
      await sel.selectOption(String(user));
      let names=await lastTeams();
      assert.ok(names.length===2&&names.every(n=>n===our),'select filters to our club '+JSON.stringify(names));
      await sel.selectOption('all');
      assert.equal((await lastTeams()).length,clubs*2);
      const chip=page.locator('.hist-our[data-a="retT"]');
      await chip.tap();
      names=await lastTeams();
      assert.ok(names.length===2&&names.every(n=>n===our),'우리 구단 chip filters '+JSON.stringify(names));
      assert.equal(await page.locator('.hist-our[data-a="retT"]').getAttribute('aria-pressed'),'true');
      // This is still the same filter after its target flips to "all".
      // A second tap must clear it immediately, including on a small screen.
      await page.locator('.hist-our[data-a="retT"]').tap();
      assert.equal((await lastTeams()).length,clubs*2,'second tap clears the club filter');
      assert.equal(await sel.inputValue(),'all');
      assert.equal(await chip.getAttribute('aria-pressed'),'false');
      const dims=await page.evaluate(()=>({w:document.documentElement.scrollWidth,iw:innerWidth}));
      assert.ok(dims.w<=dims.iw+1,'no horizontal overflow '+JSON.stringify(dims));
      /* all-time records: same ordering and toggle */
      await page.evaluate(()=>{ UI.it=Object.assign(UI.it||{},{histv:'ldr'}); A.go('league:hist'); });
      const at=page.locator('select[data-list-action="atT"]');
      await at.waitFor();
      assert.equal(await at.locator('option').nth(1).getAttribute('value'),String(user));
      const allTime=page.locator('.hist-our[data-a="atT"]');
      for(const value of [String(user),'all',String(user)]){
        await allTime.tap();
        assert.equal(await page.evaluate(()=>String(UI.atv.t)),value);
        assert.equal(await at.inputValue(),value);
        assert.equal(await allTime.getAttribute('aria-pressed'),String(value!=='all'));
      }
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'x'+height+' retired/all-time club filter: all clubs, ours first, select + 우리 구단 toggle');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    server.close();
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
