/* Exercise school careers and the shared school-history label in both candidate views. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{
  const root=path.join(__dirname,'..'),site=process.env.SITE_DIR;
  let server,browser;
  try{
    server=site?await startSiteServer(path.resolve(site)):await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      if(site)await openSiteGame(page,server.url);
      else{
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      }
      const school=await page.evaluate(()=>{
        FO_RNG=seededRand('hs4-browser');
        DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let k=0;while(G.fd&&!G.fd.done&&k++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        schList(); const y=G.year; G.day=dnum(y,9,15); amFillOpen(y);
        startDraft();advanceDraft(false);G.stops=[];
        const name=Object.keys(G.hs4.years[y]).find(n=>hs4Rows(n).some(r=>r[2]==='pro')&&hs4Rows(n).some(r=>r[2]==='college'));
        A.go('league:am'); A.amSch(name);
        return name;
      });
      assert.ok(school);
      await page.locator('button[data-a="schTab"][data-v="career"]').first().click();
      await page.getByRole('heading',{name:/졸업생 진로/}).waitFor();
      assert.ok(await page.locator('.hs4-careers tbody tr').count()>0);
      assert.match(await page.locator('.hs4-careers').innerText(),/프로 [1-9].*대학 [1-9]/);
      const capture=async(name,width=page.viewportSize().width)=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        assert.ok(m.w<=m.cw+1,`${width} ${name} horizontal overflow ${m.w} > ${m.cw}`);
        if(width>=1100)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; });
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
      };
      await capture('careers');
      const {label,ids}=await page.evaluate(()=>{
        const y=G.year+4; G.year=y; G.day=dnum(y,1,1); G.draft=null;
        const rows=hs4DraftCandidates(y);
        const p=rows.slice().sort((a,b)=>hs4SchoolLine(b).length-hs4SchoolLine(a).length)[0];
        if(!p)throw Error('No college returnee');
        G.draftClass=[p.id]; amClass(G.draftClass); pressRank(G.draftClass);
        A.go('transfer:draft'); render();
        return {label:hs4SchoolLine(p),ids:[p.id,...rows.filter(q=>q!==p).slice(0,64).map(q=>q.id)]};
      });
      const captureCandidate=async(name)=>{
        // A bare label → a school cell followed by a separate graduation or region badge.
        const selector=name==='director-candidate'?'.am-ptable td':width===390?'.hs4-mobile':'.candidate-table td.cn-sch';
        const line=page.locator(selector).filter({hasText:label}).first();
        try{await line.waitFor({timeout:5000});}
        catch(e){
          console.error(await page.evaluate(()=>({tab:UI.tab,amTab:UI.it.amhub,filters:UI.amF,body:document.querySelector('.am-plist')?.innerText.slice(0,700),sample:amProspectRows('c4').map(x=>hs4SchoolLine(x.p)).slice(0,5)})),errors);
          throw e;
        }
        // Old -> new: a delayed photo can replace the row between a locator
        // lookup and its scroll. Scroll and verify the live cell in one task.
        const school=await page.evaluate(({selector,label})=>{
          const cell=[...document.querySelectorAll(selector)].find(e=>e.textContent.includes(label)&&e.getBoundingClientRect().width);
          if(!cell)throw Error('Missing visible school '+label);
          cell.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
          const text=cell.firstChild,range=document.createRange();
          range.selectNodeContents(text);
          const box=cell.getBoundingClientRect(),lines=[...range.getClientRects()];
          const fits=lines.length>0&&lines.every(r=>r.width>0&&r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1);
          const visible=box.top<innerHeight&&box.bottom>0&&box.left<innerWidth&&box.right>0;
          return {text:text.textContent.trim(),badge:cell.querySelector('small')?.innerText,fits,visible};
        },{selector,label});
        assert.ok(school.visible,name+' school cell is in view at '+width);
        assert.equal(school.text,label);
        assert.ok(school.fits,name+' school text fits at '+width);
        if(name==='gm-candidate'&&width===1366)assert.equal(school.badge,'대졸');
        await capture(name);
      };
      await captureCandidate('gm-candidate');
      if(width===1366){
        const checkTable=async (w,combine)=>{
          await page.setViewportSize({width:w,height:w===1280?720:768});
          const dims=await page.evaluate(()=>{
            render();
            const table=document.querySelector('.draft-candidates .candidate-table'),wrap=table.closest('.tw');
            const overlaps=[];
            for(const row of table.rows){
              const action=row.lastElementChild,prev=action.previousElementSibling;
              const gap=action.getBoundingClientRect().left-prev.getBoundingClientRect().right;
              if(gap < -1)overlaps.push([row.rowIndex,prev.innerText,gap]);
            }
            return {extra:wrap.scrollWidth-wrap.clientWidth,overlaps,rows:table.tBodies[0].rows.length,
              tests:table.querySelectorAll('.cb-link').length};
          });
          assert.ok(dims.rows>0&&(!combine||dims.rows>1));
          assert.equal(dims.tests,combine?dims.rows:0);
          assert.deepEqual(dims.overlaps,[],w+'px pinned draft actions must not cover the adjacent column');
          assert.ok(dims.extra<=1,w+'px draft overflow '+dims.extra);
          await capture(combine?'combine':'school');
        };
        for(const w of [1366,1280,1100])await checkTable(w,false);
        const prior=await page.evaluate(ids=>{
          const old={day:G.day,draft:G.cal.draft};
          G.cal.draft=dnum(G.year,9,16);G.draftClass=ids;amClass(ids);pressRank(ids);
          G.day=combineDay();combineDaily(G.day);G.stops=[];G.evs=[];A.go('transfer:draft');
          return old;
        },ids);
        for(const w of [1100,1152,1200,1280,1366])await checkTable(w,true);
        await page.evaluate(({prior,id})=>{
          G.day=prior.day;G.cal.draft=prior.draft;G.combine=null;G.draftClass=[id];
        },{prior,id:ids[0]});
      }
      await page.evaluate(()=>{
        resignGM(); const school=hsDirOpenings()[0];
        if(!school||hsDirTake(school))throw Error('Could not appoint director');
        G.stops=[];UI.amF={gr:'c4'};A.go('league:am');
        UI.it.amhub='ply';render();
      });
      await captureCandidate('director-candidate');
      assert.deepEqual(errors,[]);
      console.log(width,'ok'); await context.close();
    }
    console.log('PASS hs careers UI');
  }catch(e){ console.error(e);process.exitCode=1; }
  finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
