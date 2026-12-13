const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require('playwright');
const {buildSite} = require('./build-site.cjs');
const {startSiteServer} = require('./lib/site-server.cjs');

async function run() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'staff-world-site-'));
  let server, browser;
  try {
    buildSite({root:path.join(__dirname, '..'), out});
    server = await startSiteServer(out);
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium'});
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      const mobile = width === 390;
      const context = await browser.newContext({viewport: {width, height}, isMobile: mobile, hasTouch: mobile});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', msg => {
        const url = msg.location().url, message = msg.text();
        const noCupWorker = message.includes('404') && /\/api\/cup(?:\/pub)?$/.test(url);
        if (msg.type() === 'error' && !noCupWorker && !message.includes('net::ERR_FAILED')) {
          errors.push([message, url].join(' '));
        }
      });
      await page.route('https://**/*', route => route.abort());
      await page.goto(server.url);
      // The site now presents the release notes on the first visit.
      const news=page.locator('.tpn-w .tpn-ok');
      if(await news.count())await news.click();
      await page.evaluate(() => window.fronttimeOpen());
      await page.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0);
      await page.evaluate(() => {
        FO_RNG = seededRand('staff-world2-ui');
        DEMO.on = false;
        newGame(6);
        fdStart();
        fdAdvance(false);
        while (G.fd && !G.fd.done) fdAdvance(true);
        hireMgr(G.mmarket[0].id, 3);
        G.tut = {done: true, step: 99};
        G.medSet = true;
        UI.title = false;
        const schools = Object.values(schList());
        const y = G.year;
        G.cptr = [];
        G.cpool = [];
        const player = {age:20, isP:true, r:{stf:50, ctl:54, sta:60}, pers:{pro:15, temp:7, amb:11}};
        const wanted = [['정태건', false, y-2], ['하진후', true, y], ['장준하', false, y]];
        for (const [index, [name, retired, year]] of wanted.entries()) {
          G.year = year;
          for (let i = 0; i < 300; i++) {
            if (cpTrainee({...player, id:910000 + index*300 + i, name, school:schools[index].n,
              age:retired ? 33 : 20, team:retired ? G.user : null}, retired)) break;
          }
        }
        G.year = y;
        G.day = dnum(y, 11, 10);
        cpYear();
        const x = {...schools[0].cpAssist, id:'ui-hired', nm:'최성윤'};
        x.ch = [[y-4,y-3,'t',schools[0].n,null],[y-2,y-1,'a',schools[0].n,null]];
        const c = cpToMarket(x);
        staffCt(c, 2, y);
        G.cmarket = G.cmarket.filter(row => row !== c);
        G.coach[G.user][c.role] = c;
        cpProHistory(c,'영입',G.user);
        // Layout-only capacity fixture; it does not feed the season measurements.
        const base = G.cptr[0];
        G.cptr = Array.from({length:CP_TR_MAX}, (_, i) => ({...base, id:'ui-tr-'+i,
          nm:i ? '아주긴이름의연수중인지도자'+i : '정태건', y, t:2,
          track:{src:i%2 ? 'ret' : 'draft', from:i%2 ? G.user : null}}));
        G.cpool = Array.from({length:CP_MAX}, (_, i) => ({...x,id:'ui-wait-'+i,nm:'대기 지도자'+i}));
        for(let i=0;i<CP_SCH_N;i++)schools[i].cpAssist={...x,id:'ui-school-'+i,
          nm:'아주긴이름의고교지도자'+i,y:y+1};

        A.smkGo('coach');
      });
      await page.getByRole('button', {name:'연수·경력', exact:true}).click();
      const career = page.locator('.cp-career');
      await career.getByRole('heading', {name:/연수 중인 예비 지도자/}).waitFor();
      const tabs = page.getByRole('navigation', {name:'스태프 시장'});
      // old→new: distinguish our staff pages from the four recruiting pools.
      for (const label of ['감독 후보', '코치 후보', '스카우트 후보', '분석원 후보', '연수·경력']) {
        assert.equal(await tabs.getByRole('button', {name:label, exact:true}).count(), 1);
      }
      const body = await career.innerText();
      for (const label of ['프로 은퇴', '드래프트 미지명', '정태건', '최성윤', '2군', '학교·프로 재직']) {
        assert.ok(body.includes(label), `${width}px missing ${label}`);
      }
      const dimensions = () => page.evaluate(() => {
        const root = document.documentElement;
        return {width:root.clientWidth, scrollWidth:root.scrollWidth, height:root.clientHeight, scrollHeight:root.scrollHeight};
      });
      const dim = await dimensions();
      assert.ok(dim.scrollWidth <= dim.width + 1, `Horizontal overflow at ${width}px ${JSON.stringify(dim)}`);
      if (!mobile) assert.ok(dim.scrollHeight <= dim.height + 1, `Desktop page scroll ${JSON.stringify(dim)}`);
      if (process.env.SHOT) {
        fs.mkdirSync(process.env.SHOT, {recursive:true});
        await page.screenshot({path:path.join(process.env.SHOT, `staff-world2-${width}.png`)});
      }
      const firstName = career.locator('.cp-career-list strong').first();
      await firstName.evaluate(el => { el.textContent = '하진후'.repeat(12); });
      const long = await dimensions();
      assert.ok(long.scrollWidth <= long.width + 1, `Long name overflow at ${width}px`);
      if (!mobile) assert.ok(long.scrollHeight <= long.height + 1, `Long name creates page scroll ${JSON.stringify(long)}`);
      const last = career.locator('.cp-career-list > li').last();
      await last.scrollIntoViewIfNeeded();
      const end = await last.boundingBox();
      assert.ok(end && end.y >= -1 && end.y + end.height <= height + 1, `Last career entry clipped at ${width}px`);
      if (!mobile) {
        const panel = await career.boundingBox();
        assert.ok(end.y >= panel.y - 1 && end.y + end.height <= panel.y + panel.height + 1, 'Last row escaped its scroll panel');
      }
      const final = await dimensions();
      assert.ok(final.scrollWidth <= final.width + 1, `End-of-list horizontal overflow at ${width}px`);
      if (!mobile) assert.ok(final.scrollHeight <= final.height + 1, `End-of-list page scroll at ${width}px`);
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`PASS staff world2 ${width}×${height}`, JSON.stringify({initial:dim,end:final}));
    }
  } finally {
    await browser?.close();
    await server?.close();
    fs.rmSync(out, {recursive:true, force:true});
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
