/* 12-09 의무·트레이닝 파트 UI: medical page department block, candidates, hire/fire, staff-market filter. PC no page scroll, 390px no horizontal overflow.
   Usage: node tools/check-med-staff-1209-ui.cjs [shot dir]  (CHROMIUM_EXECUTABLE_PATH as in CLAUDE.md) */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{const root=path.resolve(__dirname,'..');buildSite({root});const shots=process.argv[2]||null;
 const server=await startSiteServer(path.join(root,'site'));let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const errors=[];
  for(const width of [1440,1366,390]){const context=await browser.newContext({viewport:{width,height:width===390?844:width===1366?768:900},isMobile:width<1100,hasTouch:width<1100});const page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.evaluate(()=>window.fronttimeOpen());
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
   await page.evaluate(()=>{DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let i=0;while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);G.tut={done:true,step:99};G.medSet=true;G.day=dnum(G.year,6,15);medInit();UI.title=false;UI.mdTab='staff';A.go('staff:med');}); /* 12-10: PC medical page is tabbed; the staff seats live on the 의무실 tab (phones ignore UI.mdTab) */
   const fit=async w=>{const L=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(L.sw<=L.w+1,w+' 가로 넘침 '+JSON.stringify(L));if(width>=1100)assert.ok(L.sh<=L.h+1,w+' PC 페이지 스크롤 '+JSON.stringify(L));};
   assert.equal(await page.locator('.mdp-r').count(),5,'의무 파트 다섯 자리');assert.ok((await page.locator('.mdp').innerText()).includes('팀닥터'));await fit('의무실');
   if(shots)await page.screenshot({path:path.join(shots,`med-${width}.png`)});
   await page.locator('[data-a="medMkt"][data-v="md"]').first().click();assert.ok(await page.locator('.mdp-mkt .mdp-c').count()>=5,'팀닥터 후보');await fit('후보');
   if(shots)await page.locator('.mdp-mkt').screenshot({path:path.join(shots,`med-mkt-${width}.png`)});
   const id=await page.locator('.mdp-mkt [data-a="medHire"]').first().getAttribute('data-v');await page.locator('.mdp-mkt [data-a="medHire"]').first().click();assert.equal(await page.evaluate(()=>medSeat(G.user,'md').id),id,'영입');
   await page.locator('[data-a="medFireAsk"][data-v="at"]').click();await page.locator('[data-a="medFire"][data-v="at"]').click();assert.equal(await page.evaluate(()=>medSeat(G.user,'at')),null,'해임');assert.equal(await page.locator('.mdp-r.vac').count(),1);await fit('해임 뒤');
   await page.evaluate(()=>{A.smkGo('coach');});await page.evaluate(()=>{A.crole('med');});await page.waitForTimeout(100);
   const txt=await page.evaluate(()=>document.body.innerText);assert.ok(txt.includes('의무·트레이닝 후보'),'코치 시장 의무 보직');await fit('코치 시장');
   if(shots)await page.screenshot({path:path.join(shots,`market-${width}.png`)});await context.close();}
  assert.deepEqual(errors,[],'페이지 오류 '+errors.join(' | '));console.log('의무·트레이닝 파트 UI: 의무실 5자리·후보·영입·해임·코치 시장 보직·PC 스크롤 없음·390 가로 넘침 없음 통과');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
