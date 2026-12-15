/* Profile chips and real match record view: 1366x768 and 390px. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs'),{buildSite}=require('./build-site.cjs');
(async()=>{
  const out=process.env.STYLE_OUT||path.resolve(__dirname,'../dist/play-style-shots');fs.mkdirSync(out,{recursive:true});
  const root=path.resolve(__dirname,'..');if(!process.env.STYLE_REUSE_SITE)buildSite({root});
  const server=await startSiteServer(path.join(root,'site'));let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]].filter(([w])=>!process.env.STYLE_WIDTHS||process.env.STYLE_WIDTHS.split(',').includes(String(w)))){
      const page=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);await page.waitForFunction(()=>typeof window.fronttimeOpen==='function');
      const notes=page.locator('.tpn-ok:visible');
      if(await notes.count()){
        if(width<1000)await notes.tap();else await notes.click();
        await notes.waitFor({state:'hidden'});
      }
      await page.evaluate(()=>window.fronttimeOpen());await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const data=await page.evaluate(()=>{
        DEMO.on=false;withRng(1211,()=>{buildWorld({});claimTeam(6);});ovsWorldStart();wpsMigrate();
        G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];UI.title=false;UI.trimHidden=true;G.entryY=G.year;
        for(const t of G.teams)setEntry(t.id);if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        G.day=G.cal.open+5;const ai=G.teams.find(t=>t.id!==G.user&&!t.indie);
        const game=withRng(121122,()=>simGame(G.day,G.user,ai.id,false));applyGame(G.day,G.user,ai.id,game,false);uiSaveSync();render();
        const p=playersOf(G.user).filter(p=>playStyles(p).length).sort((a,b)=>playStyles(b).length-playStyles(a).length)[0];
        A.player(String(p.id));UI.ptab='abil';renderSheet();return {id:p.id,name:p.name,labels:playStyles(p).map(k=>TRAIT_TEXT[k][0])};
      });
      /* 12-12 old→new: the trait guide replaced the play-style chips.
         Check the rendered guide before opening the tactics instruction. */
      const chips=page.locator('#sheet .traits-player:visible').first();await chips.waitFor();
      assert.deepEqual(await chips.locator('.trait-line summary').allInnerTexts(),data.labels);
      const fit=async()=>{const d=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));assert.ok(d.sw<=d.w+1,'horizontal overflow '+JSON.stringify(d));if(width>1000)assert.ok(d.sh<=d.h+1,'PC page scroll '+JSON.stringify(d));};
      await chips.scrollIntoViewIfNeeded();await fit();await page.screenshot({path:path.join(out,'profile-'+width+'.png')});
      await chips.locator('.trait-line summary').first().click();const description=chips.locator('.trait-line[open] .trait-effect');assert.ok((await description.innerText()).length>10);
      await page.waitForFunction(()=>{const p=document.querySelector('#sheet .trait-line[open] .trait-effect');if(!p)return false;p.scrollIntoView({block:'nearest'});const r=p.getBoundingClientRect(),x=Math.min(innerWidth-1,Math.max(1,r.left+r.width/2)),y=Math.min(innerHeight-1,Math.max(1,r.top+r.height/2));return r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(x,y)?.closest('.trait-line')===p.closest('.trait-line');});await fit();
      await page.screenshot({path:path.join(out,'explain-'+width+'.png')});
      if(process.env.STYLE_ONLY==='explanation'){assert.deepEqual(errors,[]);console.log('PASS '+width+' visible trait explanation');await page.close();continue;}
      await page.evaluate(()=>{const p=Object.values(G.players).find(p=>p.team===G.user&&p.playStyleStats?.pa);A.player(String(p.id));UI.ptab='rec';renderSheet();});
      const report=page.locator('#sheet .ws-page').filter({hasText:'올해 플레이 기록'}).first();if(await report.count())await report.click();
      assert.match(await page.locator('.play-style-stats:visible').first().innerText(),/타석당 투구 수[\s\S]*추가 진루/);
      await page.locator('.play-style-stats:visible').first().scrollIntoViewIfNeeded();await fit();
      await page.screenshot({path:path.join(out,'records-'+width+'.png')});
      await page.evaluate(()=>{closeSheets();A.go('roster:gplan');A.gpTab('off');const p=playersOf(G.user).find(p=>playStyles(p).includes('first')||playStyles(p).includes('cut'));UI.gpMenu=p.id;const D=gpDraft();D.pi[p.id]={ap:playStyles(p).includes('first')?0:2};render();});
      assert.match(await page.locator('.gpm-trait-warn:visible').innerText(),/성향과 맞지 않는 지시/);await fit();
      await page.screenshot({path:path.join(out,'instruction-'+width+'.png')});assert.deepEqual(errors,[],'browser errors');
      console.log('PASS '+width+'x'+height+' profile, explanation, real-match records, conflicting instruction, layout');await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
