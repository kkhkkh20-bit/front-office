const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {startHtmlServer} = require('./lib/ui-server.cjs');

async function run() {
  const server = await startHtmlServer(path.join(__dirname, '../index.html'));
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium'});
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      const phone = width === 390;
      const context = await browser.newContext({viewport: {width, height}, isMobile: phone, hasTouch: phone});
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('https://**/*', route => route.abort());
      await page.goto(server.url);
      await page.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0);
      await page.evaluate(() => {
        FO_RNG = seededRand('scout-lock-ui');
        DEMO.on = false;
        newGame(6); fdStart(); fdAdvance(false);
        while (G.fd && !G.fd.done) fdAdvance(true);
        hireMgr(G.mmarket[0].id, 3);
        G.tut = {done:true, step:99}; G.medSet=true; UI.title=false;
        G.day=dnum(G.year,4,15); G.last=null;
        G.intl.us=2; scNetMigrate(); scNetSet(G.user,'dom',2);
        const s=G.scouts[0];
        s.name='아주긴이름의 지역담당 스카우트';
        s.role='am'; s.region=REG[0]; delete s.moveD;
        assignScout(s.id,'intl','jp');
        const F=fanOps();
        F.crew={lead:{...crewMkt().find(c=>c.job==='lead'),hype:17,star:13,infl:16,y1:G.year+1},
                cap:{...crewMkt().find(c=>c.job==='cap'),hype:16,star:14,infl:17,y1:G.year+1}};
        cheerSq();
        UI.scSel=s.id; G.stops=[];
      });
      const screens = [
        ['foreign', 'transfer:net', '해외 스카우트망', /주간 발굴/],
        ['domestic', 'staff:scouts', '국내 스카우트망', /권역 점수/],
        ['assignment', 'staff:scouts', '스카우트 배정', /적응 완료|다음 배정 변경/],
        ['supporters', 'club:crew', '응원단장 · 치어리더 팀장', /다음 무대 조의 홈 관중 보정/]
      ];
      for (const [key, route, baseTitle, body] of screens) {
        await page.evaluate(({route,key,phone}) => {
          A.go(route);
          if(key==='domestic'||key==='assignment')A.itab('scoutpg:'+(key==='domestic'?'map':phone?'board':'team'));
        },{route,key,phone});
        const title = key==='assignment'&&phone?'스카우트 배치':baseTitle;
        try {
          await page.getByRole('heading', {name:title, exact:false}).first().waitFor({timeout:5000});
        } catch (error) {
          const body = await page.locator('main').innerText();
          throw new Error(`${key} at ${width}px · ${errors.join(' | ')} · ${body.slice(0,400)}`,{cause:error});
        }
        assert.match(await page.locator('main').innerText(), body);
        if (key === 'foreign') assert.ok(await page.getByRole('button', {name:'미국 정보망 1단계',exact:true}).first().isDisabled());
        if (key === 'domestic') assert.ok(await page.getByRole('button', {name:'국내 정보망 1단계',exact:true}).isDisabled());
        const fit = await page.evaluate(() => {
          const el=document.documentElement;
          return {sw:el.scrollWidth,w:el.clientWidth,sh:el.scrollHeight,h:el.clientHeight};
        });
        assert.ok(fit.sw<=fit.w+1, `${key} width ${width} ${JSON.stringify(fit)}`);
        if(!phone)assert.ok(fit.sh<=fit.h+1,`${key} page scroll ${JSON.stringify(fit)}`);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,`${key}-${width}.png`)});
          if (phone && key==='supporters') {
            await page.getByText(/다음 무대 조의 홈 관중 보정/).scrollIntoViewIfNeeded();
            await page.screenshot({path:path.join(process.env.SHOT,'cheer-390.png')});
          }
        }
      }
      assert.deepEqual(errors, []);
      console.log(`PASS scout lock ${width}×${height}`);
      await context.close();
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
