/* College programs (91h): 고교·대학 > 대학 list and the college club page at 1366x768 and 390px. SHOT=<dir> saves screenshots. */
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
      await page.evaluate(()=>{
        FO_RNG=seededRand('col-browser');
        DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let k=0;while(G.fd&&!G.fd.done&&k++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        schList(); colEnsure(); const n=Object.keys(G.col.P)[0]; const P=G.col.P[n];
        P.coach.name='남궁가나다라'; P.coach.ch=[[G.year-6,G.year-2,'h','서울디자인고',null],[G.year-1,G.year-1,'u','대구가톨릭대',null]];
        G.col.out[G.year-1]={[n]:{i:3,t:1,l:5,nm:[]}};
        UI.it=Object.assign(UI.it||{},{amhub:'col'}); A.go('league:am'); UI.it.amhub='col'; render();
      });
      const check=async(name)=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        assert.ok(m.w<=m.cw+1,`${width} ${name} horizontal overflow ${m.w} > ${m.cw}`);
        if(width===1366)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; }); await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)}); }
      };
      await page.locator('table.col-prog').waitFor();
      assert.equal(await page.locator('table.col-prog tbody tr').count(),10);
      const txt=await page.locator('table.col-prog').innerText();
      assert.match(txt,/남궁가나다라/); assert.match(txt,/독립리그 3/);
      await page.locator('table.col-prog').scrollIntoViewIfNeeded();
      await check('college-list');
      await page.evaluate(()=>{ A.amSch(Object.keys(G.col.P)[0]); });
      await page.getByText('야구부 운영').first().waitFor();
      const card=await page.locator('.fxc-fac').innerText();
      assert.match(card,/지도 효과/); assert.match(card,/독립리그 3/);
      await check('college-page');
      assert.deepEqual(errors,[]);
      await context.close();
    }
    console.log('college UI OK');
  }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
