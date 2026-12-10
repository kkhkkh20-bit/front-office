const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [width,height] of [[1366,768],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,isMobile:width===390});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',msg=>{ if(msg.type()==='error'&&!msg.text().includes('Failed to load resource'))errors.push(msg.text()); });
      await page.route('https://**/*',route=>route.abort());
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
        roleSync(G.user);
        A.go('roster:gplan');
      });
      const checkLayout=async tab=>{
        const dimensions=await page.evaluate(()=>({
          width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
          windowWidth:innerWidth,windowHeight:innerHeight,
        }));
        assert.ok(dimensions.width<=dimensions.windowWidth+1,tab+' horizontal overflow '+JSON.stringify(dimensions));
        if(width===1366)assert.ok(dimensions.height<=dimensions.windowHeight+1,tab+' document scroll '+JSON.stringify(dimensions));
      };
      for(const tab of ['def','off','pit']){
        await page.evaluate(tab=>A.gpTab(tab),tab);
        await page.locator('.gp-'+tab).waitFor();
        await checkLayout(tab);
      }
      await page.evaluate(()=>{
        A.gpTab('def');
        const select=document.querySelector('[data-list-action="gpFieldBatter"]');
        const p=G.players[+select.value];
        p.bt='우';
        p.spr={y:G.year,points:Array(40).fill(['SS','OUT',-30,40])};
        render();
      });
      const ss=page.locator('.gp-def .fp-SS');
      const mode=page.getByLabel('팀 수비 대형');
      const beforeDepth=(await ss.boundingBox()).y;
      await mode.selectOption('in');
      assert.ok((await ss.boundingBox()).y>beforeDepth+2,'SS moves toward home');
      await mode.selectOption('base');
      const beforePlayer=(await ss.boundingBox()).x;
      await ss.locator('.fmc-m').click();
      await page.getByRole('dialog').getByRole('button',{name:'당겨',exact:true}).click();
      assert.ok((await ss.boundingBox()).x<beforePlayer-1,'player shades toward pull side');
      await page.getByRole('dialog').getByRole('button',{name:'닫기'}).click();
      assert.match(await page.locator('.gp-spray').textContent(),/40타구.*100%/);
      await page.getByRole('button',{name:'합의',exact:true}).click();
      assert.equal(await page.evaluate(()=>gpCur(G.user).L.field.mode),'base');
      await checkLayout('tactics board');
      await page.evaluate(()=>A.gpTab('off'));
      const order=()=>page.evaluate(()=>gpDraft().lnR.map(x=>x[0]));
      const before=await order();
      if(width===1366){
        await page.locator('.fmr[data-gpd="s:0"]').dragTo(page.locator('.fmr[data-gpt="s:1"]'));
      }else{
        await page.locator('button[data-a="gpTap"][data-v="s:0"]').first().tap();
        await page.locator('button[data-a="gpTap"][data-v="s:1"]').first().tap();
      }
      assert.deepEqual((await order()).slice(0,2),[before[1],before[0]]);
      const menu=page.locator('.fmr[data-gpd="s:0"] [data-a="gpMenu"]');
      await menu.click();
      await page.locator('.gpm [data-a="gpPi"][data-v$=":ap:2"]').click();
      await menu.click();
      await page.locator('[data-a="gpLnAct"][data-v="undo"]').click();
      assert.deepEqual(await order(),before);
      assert.equal(await page.evaluate(id=>gpDraft().pi[id].ap,before[1]),2);
      const bench=page.locator('tr[data-v^="b:"]:visible').first();
      const benchId=Number((await bench.getAttribute('data-v')).slice(2));
      await bench.click();
      await page.locator('button[data-a="gpTap"][data-v="ph:R"]').first().click();
      assert.equal(await page.evaluate(()=>gpDraft().php.R),benchId);
      const refreshed=await page.evaluate(()=>{
        A.gpTap('s:0');
        const old=UI.gpD;
        return advRunStart((function*(){ G.day++; yield; })(),()=>{ A.go('roster:gplan'); })
          .then(()=>UI.gpD!==old&&UI.gpD._day===G.day&&UI.gpSel==null&&Object.keys(UI.gpD.pi).length===0);
      });
      assert.ok(refreshed,'draft and tap selection must refresh together on advancement');
      const rosterRefresh=await page.evaluate(()=>{
        const old=gpDraft(), id=old.lnR[0][0], p=G.players[id];
        p.e1=false;
        const current=gpDraft();
        p.e1=true;
        return current!==old&&!current.lnR.some(x=>x[0]===id);
      });
      assert.ok(rosterRefresh,'a same-day roster edit must invalidate the cached board');
      await page.evaluate(()=>{
        A.gpTab('pit');
        const pen=gpDraft().pen;
        pen.mr.push(...pen.su.splice(0));
        render();
      });
      await page.locator('.fmc-face[data-a="gpTap"][data-v^="pen:"]:visible').last().click();
      await page.locator('[data-a="gpTap"][data-v="sk:su.1"]:visible').first().click();
      assert.equal(await page.evaluate(()=>gpDraft().pen.su.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'x'+height+' tactics board, three tabs, '+(width===1366?'drag':'tap')+', player menu, undo, advance and layout');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    server.close();
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
