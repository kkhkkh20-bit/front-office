const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {startHtmlServer} = require('./lib/ui-server.cjs');

async function main() {
  const root = path.resolve(__dirname,'..');
  const server = await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for (const [width,height] of [[1366,768],[390,844]]) {
      const context = await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page = await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('https://**/*',route=>route.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        DEMO.on=false; newGame(6); fdStart(); fdAdvance(false);
        while(G.fd&&!G.fd.done)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        G.day=combineDay(); combineDaily(G.day);
        A.go('transfer:draft'); A.dpick('board');
      });
      const fit=async tag=>{
        const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        assert.ok(m.sw<=m.cw+1,`${width} ${tag} horizontal overflow ${JSON.stringify(m)}`);
        if(width===1366)assert.ok(m.sh<=m.ch+1,`${width} ${tag} page scrolling ${JSON.stringify(m)}`);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.locator('#toast').evaluateAll(nodes=>nodes.forEach(node=>{ node.style.display='none'; }));
          await page.screenshot({path:path.join(process.env.SHOT,`combine-${tag}-${width}.png`)});
        }
      };
      const link=page.locator('.candidate-table .cb-link:visible').first();
      await page.locator('.candidate-table').waitFor();
      for(let i=0;i<8&&!await link.count();i++){
        await page.locator('.draft-candidates').getByRole('button',{name:'다음 열'}).click();
      }
      await page.getByRole('columnheader',{name:'컴바인'}).waitFor();
      const id=Number(await link.getAttribute('data-v'));
      await fit('board');
      await link.click();
      await page.getByRole('heading',{name:'드래프트 컴바인'}).waitFor();
      await page.getByText('홈→1루',{exact:true}).first().waitFor();
      const button=page.locator(`button[data-a="combineBook"][data-v="${id}"]`);
      await button.click();
      assert.ok(await page.evaluate(i=>!!combineTests(G.user)[i],id),'player action booked a test');
      await page.evaluate(()=>{ G.day++; combineDaily(G.day); render(); });
      await page.getByText('개인 테스트 완료',{exact:true}).first().waitFor();
      await fit('results');
      await page.evaluate(()=>A.dpick('board'));
      const row=page.locator('.candidate-table tr').filter({has:page.locator(`.cb-link[data-v="${id}"]`)});
      await row.locator('.cb-status').filter({hasText:'개인 테스트 완료'}).waitFor({state:'attached'});
      await page.evaluate(()=>{
        resignGM();
        const schools=hsDirOpenings(), n=schools.find(n=>Object.values(combineOf().rows).some(p=>p.school===n&&!p.col))||schools[0];
        const err=hsDirTake(n);
        if(err)throw Error(err);
        UI.it=UI.it||{}; UI.it.amhub='dir'; UI.it.hsd='combine';
        A.go('league:am'); render();
      });
      await page.getByRole('heading',{name:'우리 학교 컴바인'}).waitFor();
      assert.ok(await page.locator('.cb-card').count(),'own school has candidate results');
      assert.equal(await page.getByRole('button',{name:'개인 테스트',exact:true}).count(),0);
      await fit('school');
      assert.deepEqual(errors,[]);
      console.log(`${width}×${height}: board, individual test, school and viewport passed`);
      await context.close();
    }
  } finally {
    if(browser)await browser.close();
    await server.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
