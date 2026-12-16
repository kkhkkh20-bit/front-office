/* GM job board and owner interview (12-16): 단장 프로필 › 단장 구인 card, apply, documents, interview dialog and result.
   Run against the local build (bash build.sh). SHOT=<dir> saves screenshots. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const widths=[[1366,768],[390,844]];
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of widths){
      const phone=width<=700,errors=[];
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:process.env.SHOT?2:1});
      const page=await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror',e=>errors.push(e.stack||e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:90000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      const fit=async(tag,sel)=>{
        await page.evaluate(async s=>{await document.fonts.ready;document.querySelector(s)?.scrollIntoView({block:'nearest'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},sel);
        const m=await page.evaluate(s=>{
          const d=document.scrollingElement,box=document.querySelector(s);
          const clips=Array.from(document.querySelectorAll(s+','+s+' *')).filter(e=>{ if(!e.checkVisibility()||!e.clientWidth||e.closest('.tw'))return false; const o=getComputedStyle(e).overflowX,q=e.getBoundingClientRect();
              return (o==='hidden'||o==='clip')&&e.scrollWidth>e.clientWidth+1||q.right>innerWidth+1||q.left<-1; }).map(e=>[e.className,e.scrollWidth,e.clientWidth]);
          const r=box?box.getBoundingClientRect():null;
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,vis:!!(r&&r.width>0&&r.height>0),right:r?Math.round(r.right-innerWidth):0,clips,stale:/NaN|undefined|Infinity|\[object/.test(box?box.innerText:'')};
        },sel);
        const msg=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.vis&&m.x<=1&&(phone||m.y<=1)&&m.right<=1&&!m.clips.length&&!m.stale,msg);
        assert.deepEqual(errors,[],msg);
        if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,'gm-jobs-'+tag+'-'+width+'.png')}); }
      };
      await page.evaluate(()=>withRng(1216,()=>{
        DEMO.on=false;newGame(3);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.stops=[];
        G.rep=40; const ids=G.teams.filter(t=>t.id!==G.user).map(t=>t.id);
        for(const tid of ids.slice(0,3))gmReplace(team(tid),gmOf(tid),{why:'성적 부진 책임을 물었습니다'});
        G.rep=95; A.tab('me'); render();
      }));
      const card=page.locator('#gmJobs');
      const show=async()=>{ await card.waitFor({state:'attached'}); if(await card.isHidden()){ const b=page.locator('.ws-page, [data-ws-page]').filter({hasText:'단장 구인'}).first(); if(await b.count())await b.click(); else await page.evaluate(()=>document.querySelector('#gmJobs').scrollIntoView()); } await card.waitFor(); };
      await show();
      assert.ok(await card.locator('[data-a="gmApply"]').count()>=3,'apply buttons');
      await fit('board','#gmJobs');
      await card.locator('[data-a="gmApply"]').first().click();
      await page.locator('#cfm [data-a="cfmOk"]').click(); /* employed GM: confirm first */
      assert.equal(await page.evaluate(()=>G.gmApps.length),1);
      await page.evaluate(()=>{ G.day+=3; gmJobsDaily(); G.stops=[]; render(); });
      await show();
      const iv=page.locator('#gmJobs [data-a="jobYes"]').first();
      await iv.waitFor();
      assert.equal((await iv.innerText()).trim(),'면접 보기');
      await fit('board-iv','#gmJobs');
      await iv.click();
      const dlg=page.locator('#cfm .gmiv');
      await dlg.waitFor();
      assert.equal(await dlg.locator('.gmiv-q').count(),3);
      assert.ok(await dlg.locator('[data-a="gmIvGo"]').isDisabled(),'submit waits for all answers');
      for(let i=0;i<3;i++){ const best=await page.evaluate(i=>{ const j=G.jobs.find(x=>x.id===UI.gmIv.id), k=gmIvQs(j)[i], P=gmIvPref(j.tid,k); return Object.keys(P).sort((a,b)=>P[b]-P[a])[0]; },i);
        await dlg.locator(`[data-a="gmIvPick"][data-v="${i}:${best}"]`).click(); }
      await fit('interview','#cfm .gmiv');
      await dlg.locator('[data-a="gmIvGo"]').click();
      await dlg.locator('[data-a="gmIvAccept"]').waitFor();
      await fit('interview-pass','#cfm .gmiv');
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>!!UI.gmIv||!!document.querySelector('#cfm .gmiv')),false,'Escape closes');
      await page.evaluate(()=>{ render(); });
      await show();
      await card.locator('[data-a="jobYes"]').first().click();
      await page.locator('#cfm [data-a="cfmOk"]').waitFor();
      await page.locator('#cfm [data-a="cfmNo"]').click();
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    console.log('PASS GM job board, apply, interview dialog and accept confirm at 1366x768 and 390px');
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
