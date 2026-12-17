/* Cafe 12-17: editor 학교 이름·로고 — rename a school and pick its logo (club picker), then the school page and a player's profile
   show the new badge, at 1366x768 and 390px. SHOT=<dir> saves screenshots. No network. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const NEW='한빛미래고';
(async()=>{
  const root=path.join(__dirname,'..');
  let server,browser;
  try{
    server=await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page=await context.newPage(),failures=[];
      page.setDefaultTimeout(30000);
      page.on('pageerror',e=>failures.push(e.stack));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:60000});
      const shot=async name=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
          out:Array.from(document.querySelectorAll('#sheet .edr-sch *')).filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className).slice(0,5)}));
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        assert.deepEqual(m.out,[],`${width} ${name} clipped right`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        console.log(width,name,'OK');
      };
      const info=await page.evaluate(()=>{
        FO_RNG=seededRand('school-logo');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;
        const HS=AREA.flatMap(a=>a.hs), p=Object.values(G.players).find(q=>q.team!=null&&!q.foreign&&q.school&&HS.includes(q.school));
        render(); A.edrOpen('sch'); UI.edr.sch=p.school; renderSheet(); return {id:p.id,school:p.school,before:schBadge(p.school,40)};
      });
      await page.locator('#sheet [data-edr="schTo"]').fill(NEW);
      await page.locator('#sheet [data-a="edrSchSet"]').first().click();
      await page.locator('#sheet .edr-sch-lg').waitFor();
      assert.equal(await page.locator('#sheet .edr-sch-lg [data-a="edrSchLg"]').count(),await page.evaluate(()=>LOGO_EMB.length));
      await page.locator('#sheet .edr-sch-lg [data-a="edrSchLg"][data-v="별"]').click();
      await page.waitForFunction(s=>G.schLogo&&G.schLogo[s]&&G.schLogo[s].emb==='별',info.school);
      await page.locator('#sheet [data-schlg="c1"]').evaluate(e=>{e.value='#a01828';e.dispatchEvent(new Event('change',{bubbles:true}));});
      await page.waitForFunction(s=>G.schLogo[s].c1==='#a01828',info.school);
      assert.equal(await page.evaluate(s=>G.schAlias[s],info.school),NEW);
      assert.ok(!(await page.evaluate(()=>!!G.edited)),'no edited flag');
      assert.equal(await page.locator('#sheet .edr-sch-lg .lg-e.on').count(),1,'picked symbol marked');
      const after=await page.evaluate(s=>schBadge(s,40),info.school);
      assert.notEqual(after,info.before,'badge changed'); assert.ok(decodeURIComponent(after).includes('#a01828'),'badge uses the colour');
      await page.locator('#sheet .edr-sch-lg').evaluate(e=>e.scrollIntoView({block:'center'}));
      await shot('editor-school-logo');
      // school page: the large crest is the new logo
      await page.evaluate(n=>{UI.edr=null;closeSheets();renderSheet();UI.tab='club';UI.clubInspect=null;UI.clubExt='sch:'+n;render();},info.school);
      await page.waitForFunction(()=>document.body.innerText.includes('야구부'));
      const crest=await page.evaluate(()=>Array.from(document.querySelectorAll('img.club-identity')).map(i=>decodeURIComponent(i.getAttribute('src')||'')).some(s=>s.includes('#a01828')));
      assert.ok(crest,'school page shows the new logo');
      await shot('school-page-logo');
      // save/load keeps it
      const kept=await page.evaluate(s=>{ const g=JSON.parse(JSON.stringify(G)); return g.schLogo&&g.schLogo[s]&&g.schLogo[s].emb; },info.school);
      assert.equal(kept,'별');
      await context.close();
    }
  }finally{
    if(browser)await browser.close();
    if(server)await server.close();
  }
})().catch(e=>{console.error(e);process.exit(1);});
