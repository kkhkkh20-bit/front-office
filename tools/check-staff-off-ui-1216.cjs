/* Staff management off (12-16): new-game option, settings card and the staff screen line.
   Run against the local build. SHOT=<dir> saves screenshots. */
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
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone});
      const page=await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror',e=>errors.push(e.stack||e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:90000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      const fit=async(tag,sel,title,noClip)=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(s=>{
          const d=document.scrollingElement,box=document.querySelector(s);
          /* clipped = a clipping box whose content is wider, or an element that leaves the viewport (touch-target pseudo elements do not count) */
          const clips=Array.from(document.querySelectorAll(s+','+s+' *')).filter(e=>{ if(!e.checkVisibility()||!e.clientWidth)return false; const o=getComputedStyle(e).overflowX,q=e.getBoundingClientRect();
              return (o==='hidden'||o==='clip')&&e.scrollWidth>e.clientWidth+1||q.right>innerWidth+1||q.left<-1; })
            .map(e=>[e.className,e.scrollWidth,e.clientWidth]);
          const r=box?box.getBoundingClientRect():null;
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,box:!!box,vis:!!(r&&r.width>0&&r.height>0),right:r?Math.round(r.right-innerWidth):0,clips,
            stale:/NaN|undefined|Infinity/.test(box?box.innerText:'')};
        },sel);
        const msg=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.box&&m.vis&&m.x<=1&&(phone||title||m.y<=1)&&m.right<=1&&(noClip||!m.clips.length)&&!m.stale,msg);
        assert.deepEqual(errors,[],msg);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,'staff-off-'+tag+'-'+width+'.png')});
        }
      };
      // 1) New-game start screen: the option row with its help and two choices.
      await page.evaluate(()=>{G=null;UI.title=true;UI.sstep='mode';render();});
      const row=page.locator('.sdiff-row').filter({hasText:'스태프 운영'});
      await row.waitFor();
      assert.equal(await row.locator('[data-a="sstaff"]').count(),2);
      await row.locator('[data-a="sstaff"][data-v="off"]').click();
      assert.equal(await page.evaluate(()=>UI.staffOff),true);
      assert.match(await row.locator('[data-a="sstaff"][data-v="off"]').getAttribute('class'),/on/);
      await fit('newgame','.sdiff-row:has([data-a="sstaff"])',true);
      // 2) A started game with the option off: settings card and staff screens.
      await page.evaluate(()=>withRng(1216,()=>{
        DEMO.on=false;newGame(3);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user]&&G.mmarket[0])hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        staffOffSet(false);UI.staffOff=null;render();
      }));
      assert.equal(await page.evaluate(()=>staffOff()),true);
      for(const sub of ['mgr','coach','front','smkt']){
        await page.evaluate(s=>A.go('staff:'+s),sub);
        const line=page.locator('.staff-off-line');
        await line.waitFor();
        assert.match(await line.innerText(),/스태프 운영이 꺼져 있습니다 · 설정에서 켜기/);
        await fit('screen-'+sub,'.staff-off-line');
      }
      // the menu keeps its staff items
      assert.ok(await page.evaluate(()=>/감독/.test(document.body.innerText)),'staff menu items stay');
      await page.locator('.staff-off-line [data-a="staffOffCfg"]').click();
      const card=page.locator('.staff-off-card');
      await card.waitFor();
      assert.match(await card.innerText(),/꺼짐 · 모든 구단 스태프 운영비 연/);
      assert.match(await card.locator('.hi-i').getAttribute('data-tip'),/평균 수준/);
      await fit('settings-off','.staff-off-card');
      // budget line
      await page.evaluate(()=>{A.go('club:fin');A.itab('fin:bud');});
      const bud=await page.evaluate(()=>({row:budget().exp.find(r=>r[0]==='스태프 운영비(평균)'),dom:/스태프 운영비\(평균\)/.test(document.querySelector('main').textContent),v:UI.v||UI.view||'',it:JSON.stringify(UI.it||{})}));
      assert.ok(bud.row&&bud.row[1]>0&&bud.dom,'budget row '+JSON.stringify(bud));
      await fit('budget','main',true,true); /* page overflow only: wide finance tables scroll inside their own wrappers */
      // turn it back on from the card
      await page.evaluate(()=>{A.go('cfg:set');});
      await card.waitFor();
      await card.locator('[data-a="staffOffSet"][data-v="0"]').click();
      assert.equal(await page.evaluate(()=>staffOff()),false);
      await card.waitFor();
      assert.match(await card.innerText(),/켜짐 ·/);
      await fit('settings-on','.staff-off-card');
      await page.evaluate(()=>A.go('staff:mgr'));
      assert.equal(await page.locator('.staff-off-line').count(),0);
      await ctx.close();
      console.log('PASS',width,'new-game option, settings card, staff screens, budget line');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
