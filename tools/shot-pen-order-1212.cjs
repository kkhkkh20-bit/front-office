/* owner 12-12: 투수진 board rows follow game flow. Checks row order, no page scroll (1366x768), no horizontal overflow (390), and saves screenshots to SHOT. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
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
        roleSync(G.user);
        A.go('roster:gplan'); A.gpTab('pit');
      });
      await page.locator('.gp-pit .fm-prow').first().waitFor();
      const r=await page.evaluate(()=>{
        const turf=document.querySelector('.gp-pit .fm-turf.gpit');
        const rows=[...turf.children].map(el=>el.classList.contains('fm-prow')?[...el.querySelectorAll(':scope>.fm-lane>.fm-ll')].map(x=>x.textContent):[el.querySelector('.fm-ll')?.textContent]);
        const tops=[...turf.children].map(el=>Math.round(el.getBoundingClientRect().top));
        const tr=turf.getBoundingClientRect();
        const outside=[...turf.querySelectorAll('.fm-lane')].filter(l=>{ const q=l.getBoundingClientRect(); return q.right>tr.right+1||q.left<tr.left-1; }).map(l=>l.querySelector('.fm-ll').textContent);
        return {rows,tops,outside,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,iw:innerWidth,ih:innerHeight};
      });
      console.log(width,JSON.stringify(r.rows),'tops',r.tops.join(','));
      assert.deepEqual(r.rows[0],['선발']);
      assert.deepEqual(r.rows[1].filter(x=>x!=='중간계투'),['패전조·롱릴리프','추격조']);
      assert.deepEqual(r.rows[2],['승리조','셋업','마무리']);
      assert.ok(r.tops[0]<r.tops[1]&&r.tops[1]<r.tops[2],'rows stack top to bottom');
      assert.deepEqual(r.outside,[],'lanes stay inside the board');
      assert.ok(r.sw<=r.iw+1,'horizontal overflow '+r.sw);
      if(!phone)assert.ok(r.sh<=r.ih+1,'page scroll '+r.sh);
      assert.deepEqual(errors,[]);
      if(process.env.SHOT){
        fs.mkdirSync(process.env.SHOT,{recursive:true});
        if(phone)await page.evaluate(()=>{ const w=document.querySelector('.gp-wrap'), t=document.querySelector('.gp-pit .fm-turf.gpit'); if(w&&t)w.scrollTop+=t.getBoundingClientRect().top-w.getBoundingClientRect().top-60; });
        await page.screenshot({path:path.join(process.env.SHOT,`pen-${width}.png`),animations:'disabled'});
      }
      await page.close();
    }
    console.log('PASS pen order');
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
