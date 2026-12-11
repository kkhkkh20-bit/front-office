/* Exercise school careers and the shared school-history label in both candidate views. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const root=path.join(__dirname,'..');
  let server,browser;
  try{
    server=await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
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
      const capture=async(name)=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        assert.ok(m.w<=m.cw+1,`${width} ${name} horizontal overflow ${m.w} > ${m.cw}`);
        if(width===1366)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; });
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
      };
      await capture('careers');
      const label=await page.evaluate(()=>{
        const y=G.year+4; G.year=y; G.day=dnum(y,1,1); G.draft=null;
        const p=hs4DraftCandidates(y)[0];
        if(!p)throw Error('No college returnee');
        G.draftClass=[p.id]; amClass(G.draftClass); pressRank(G.draftClass);
        A.go('transfer:draft'); render();
        return hs4SchoolLine(p);
      });
      const captureCandidate=async(name)=>{
        const line=name==='director-candidate'?page.locator('.am-ptable td').filter({hasText:label}).first()
          :width===390?page.locator('.hs4-mobile').filter({hasText:label}).first()
          :page.getByText(label,{exact:true}).filter({visible:true}).first();
        try{await line.waitFor({timeout:5000});}
        catch(e){
          console.error(await page.evaluate(()=>({tab:UI.tab,amTab:UI.it.amhub,filters:UI.amF,body:document.querySelector('.am-plist')?.innerText.slice(0,700),sample:amProspectRows('c4').map(x=>hs4SchoolLine(x.p)).slice(0,5)})),errors);
          throw e;
        }
        if(width===390)await line.scrollIntoViewIfNeeded();
        await capture(name);
      };
      await captureCandidate('gm-candidate');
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
