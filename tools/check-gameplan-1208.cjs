const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    /* 12-10 phone landscape added (old: 1366x768 and 390x844 only): the 합의/되돌리기 bar hid behind lists/menus on phones */
    for(const [width,height] of [[1366,768],[390,844],[844,390]]){
      const phone=width!==1366;
      const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone});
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
      /* 12-10 player report: after a lineup edit on a phone the manager bar (합의/되돌리기) was scrolled away or covered. Its buttons must be hit-testable at any scroll position, above the bottom nav. */
      const barOk=async label=>{
        for(const top of phone?[0,400,1e6]:[0]){
          const r=await page.evaluate(top=>{
            const w=document.querySelector('.gp-wrap'); if(w&&top)w.scrollTop=top;
            const m=document.querySelector('.gp-mbar'), nav=document.querySelector('.bnav'); if(!m)return {miss:true};
            const navTop=nav&&nav.getBoundingClientRect().height?nav.getBoundingClientRect().top:innerHeight;
            return {bad:[...m.querySelectorAll('button')].map(b=>{ const q=b.getBoundingClientRect(), x=q.left+q.width/2, y=q.top+q.height/2, h=document.elementFromPoint(x,y);
              return (h===b||b.contains(h))&&q.bottom<=navTop+1&&q.top>=0?null:b.textContent.trim()+'@'+Math.round(q.top)+' hit '+(h&&String(h.className||h.tagName)); }).filter(Boolean)};
          },top);
          assert.ok(!r.miss,label+' manager bar missing');
          assert.deepEqual(r.bad,[],label+' manager bar buttons hidden at scroll '+top);
        }
        await page.evaluate(()=>{ const w=document.querySelector('.gp-wrap'); if(w)w.scrollTop=0; });
      };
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
      await page.evaluate(()=>A.gpTab('off'));
      const policy=page.getByRole('group',{name:'휴식 정책'});
      await policy.getByRole('button',{name:'보통',pressed:true}).waitFor();
      await policy.getByRole('button',{name:'적극'}).click();
      await policy.getByRole('button',{name:'적극',pressed:true}).waitFor();
      assert.equal(await page.evaluate(()=>G.teams[G.user].restPolicy),'active');
      await checkLayout('active rest policy');
      await policy.getByRole('button',{name:'최소'}).click();
      await policy.getByRole('button',{name:'최소',pressed:true}).waitFor();
      await policy.getByRole('button',{name:'보통'}).click();
      await policy.getByRole('button',{name:'보통',pressed:true}).waitFor();
      const order=()=>page.evaluate(()=>gpDraft().lnR.map(x=>x[0]));
      const before=await order();
      if(!phone){
        await page.locator('.fmr[data-gpd="s:0"]').dragTo(page.locator('.fmr[data-gpt="s:1"]'));
      }else{
        await page.locator('button[data-a="gpTap"][data-v="s:0"]').first().tap();
        await page.locator('button[data-a="gpTap"][data-v="s:1"]').first().tap();
      }
      assert.deepEqual((await order()).slice(0,2),[before[1],before[0]]);
      await barOk('after lineup swap');
      const menu=page.locator('.fmr[data-gpd="s:0"] [data-a="gpMenu"]');
      await menu.click();
      const weekRest=page.locator('.gpm [data-a="gpWeekRest"]');
      await weekRest.click();
      assert.equal(await weekRest.getAttribute('aria-pressed'),'true');
      assert.equal(await page.evaluate(id=>G.players[id].fatRest.until-G.day,before[1]),6);
      await weekRest.click();
      assert.equal(await weekRest.getAttribute('aria-pressed'),'false');
      await page.locator('.gpm [data-a="gpPi"][data-v$=":ap:2"]').click();
      await menu.click();
      await barOk('after player menu edit');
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
      console.log('PASS '+width+'x'+height+' three boards, '+(phone?'tap':'drag')+', player menu, manager bar, undo, advance and layout');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    server.close();
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
