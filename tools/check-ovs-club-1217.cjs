/* Cafe 12-17 (김응삼): a renamed overseas club shows its new name in 스카우트 › 해외 구단 교류, and the editor 해외 구단 로고 page
   (shared logo picker) changes that club's badge on the exchange list and its club page, at 1366x768 and 390px. SHOT=<dir> saves screenshots. No network. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const NEW='홋카이도 노던베어스';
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
      const shot=async(name,sel)=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(sel=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
          out:Array.from(document.querySelectorAll(sel+' *')).filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.tbl-wrap,.tblw,[class*="scroll"]')).map(e=>e.className).slice(0,5)}),sel);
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
      await page.evaluate(NEW=>{
        FO_RNG=seededRand('ovs-club');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;
        const res={errors:[]},z=G.rsIntl||{clubs:{},players:[],stats:[]}; z.clubs=z.clubs||{}; rsWorldClubs([{o:{리그:'NPB','구단 번호':8,구단명:NEW},line:'2행'}],res,z); G.rsIntl=z;
        render(); A.edrOpen('ovl'); UI.edr.ovl='NPB:7'; renderSheet();
      },NEW);
      await page.locator('#sheet .edr-sch-lg').waitFor();
      assert.equal(await page.locator('#sheet .edr-sch-lg [data-a="edrOvlLg"]').count(),await page.evaluate(()=>LOGO_EMB.length));
      await page.locator('#sheet .edr-sch-lg [data-a="edrOvlLg"][data-v="별"]').click();
      await page.waitForFunction(()=>G.ovLogo&&G.ovLogo['NPB:7']&&G.ovLogo['NPB:7'].emb==='별');
      await page.locator('#sheet [data-ovllg="c1"]').evaluate(e=>{e.value='#a01828';e.dispatchEvent(new Event('change',{bubbles:true}));});
      await page.waitForFunction(()=>G.ovLogo['NPB:7'].c1==='#a01828');
      assert.ok(!(await page.evaluate(()=>!!G.edited)),'no edited flag');
      assert.equal(await page.locator('#sheet .edr-sch-lg .lg-e.on').count(),1,'picked symbol marked');
      await shot('editor-ovs-logo','#sheet .edr-sch');
      // 스카우트 › 해외 구단 교류: the renamed club with its new badge
      await page.evaluate(()=>{UI.edr=null;closeSheets();renderSheet();A.go('staff:scouts');A.sisSel('sap');});
      await page.waitForFunction(n=>document.body.innerText.includes(n),NEW);
      const ex=await page.evaluate(n=>({row:Array.from(document.querySelectorAll('.scm-tbl tr')).some(r=>r.innerText.includes(n)&&Array.from(r.querySelectorAll('img.club-identity')).some(i=>decodeURIComponent(i.getAttribute('src')||'').includes('#a01828'))),
        old:document.body.innerText.includes('삿포로 스노우베어스')}),NEW);
      assert.ok(ex.row,'exchange list row shows the new name and logo'); assert.ok(!ex.old,'old name gone');
      await shot('scout-ovs-exchange','.scm');
      // overseas club page: big crest is the new logo
      await page.evaluate(()=>{UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:NPB:7';render();});
      await page.waitForFunction(n=>document.body.innerText.includes(n),NEW);
      const crest=await page.evaluate(()=>Array.from(document.querySelectorAll('img.club-identity')).map(i=>decodeURIComponent(i.getAttribute('src')||'')).some(s=>s.includes('#a01828')));
      assert.ok(crest,'club page shows the new logo');
      assert.equal(await page.locator('[data-a="ovlLogoEdit"]').count(),1,'logo button on the club page');
      await shot('ovs-club-page','main');
      await context.close();
    }
  }finally{
    if(browser)await browser.close();
    if(server)await server.close();
  }
})().catch(e=>{console.error(e);process.exit(1);});
