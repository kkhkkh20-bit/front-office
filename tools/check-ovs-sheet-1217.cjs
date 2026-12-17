/* Cafe 12-17 (김응삼): editor 해외 구단 이름·로고 renames an overseas club (구단명·약칭·구장명); the name shows on the club page
   (with 홈구장), in the league standings and in 스카우트 › 해외 구단 교류; a duplicate name is refused. 1366x768 and 390px.
   SHOT=<dir> saves screenshots. No network. */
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
      await page.evaluate(()=>{
        FO_RNG=seededRand('ovs-sheet');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;
        render(); A.edrOpen('ovl'); UI.edr.ovl='NPB:7'; renderSheet();
      });
      await page.locator('#sheet [data-edr="ovlDisp"]').waitFor();
      await page.locator('#sheet [data-edr="ovlDisp"]').fill(NEW);
      await page.locator('#sheet [data-edr="ovlAbbr"]').fill('노던');
      await page.locator('#sheet [data-edr="ovlStad"]').fill('삿포로 돔');
      await page.locator('#sheet [data-a="edrOvlNm"]').click();
      await page.waitForFunction(n=>ovlNm('NPB',7)===n,NEW);
      assert.equal(await page.evaluate(()=>[ovlNick('NPB',7),ovlStad('NPB',7),!!G.edited].join('|')),'노던|삿포로 돔|false');
      assert.equal(await page.locator('#sheet [data-a="edrOvlNmReset"]').count()>=1,true,'revert button');
      await shot('editor-ovs-name','#sheet .edr-sch');
      // duplicate name refused, nothing changed
      await page.evaluate(()=>{ UI.edr.ovl='NPB:6'; renderSheet(); });
      await page.locator('#sheet [data-edr="ovlDisp"]').fill(NEW);
      await page.locator('#sheet [data-a="edrOvlNm"]').click();
      await page.waitForFunction(()=>/같은 이름의 구단이 있습니다/.test(document.querySelector('#sheet')?.innerText||''));
      assert.equal(await page.evaluate(()=>ovlNm('NPB',6)),await page.evaluate(()=>OVL_C.NPB[6][0]+' '+OVL_C.NPB[6][1]));
      await shot('editor-ovs-dup','#sheet .edr-sch');
      // standings and exchange list
      const st=await page.evaluate(()=>{ const h=ovlStandView('NPB'); return [h.includes('홋카이도 노던베어스'),h.includes('삿포로 스노베어스')]; });
      assert.deepEqual(st,[true,false],'standings show the new name');
      await page.evaluate(()=>{UI.edr=null;closeSheets();renderSheet();A.go('staff:scouts');A.sisSel('sap');});
      await page.waitForFunction(n=>document.body.innerText.includes(n),NEW);
      await shot('scout-ovs-exchange','.scm');
      await page.evaluate(()=>{UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:NPB:7';render();});
      await page.waitForFunction(n=>document.body.innerText.includes(n)&&document.body.innerText.includes('삿포로 돔'),NEW);
      assert.equal(await page.locator('[data-a="ovlLogoEdit"]').count(),1,'이름·로고 바꾸기 button');
      await shot('ovs-club-page','main');
      await context.close();
    }
    console.log('PASS overseas club names: editor, duplicate, standings, exchange, club page');
  }finally{
    if(browser)await browser.close();
    if(server)await server.close();
  }
})().catch(e=>{console.error(e);process.exit(1);});
