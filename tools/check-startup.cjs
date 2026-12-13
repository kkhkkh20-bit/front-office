const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const {buildSite} = require('./build-site.cjs');
const {startSiteServer} = require('./lib/site-server.cjs');

(async () => {
  const root = path.resolve(__dirname, '..');
  const {release} = buildSite({root});
  const server = await startSiteServer(path.join(root, 'site'));
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium'});
    const page = await browser.newPage({viewport: {width: 1366, height: 768}});
    const closeNotice = async p => {
      const patch = p.locator('#site-title .tpn-ok, body>.tpn-w .tpn-ok');
      if (await patch.isVisible()) await patch.click();
    };
    const requests = [];
    const errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname.slice(1)));
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', r => r.fulfill({body: '', contentType: 'text/css'}));
    await page.goto(server.url);
    const newGame = page.locator('.fb-menu [data-v="mode"]');
    await newGame.waitFor();
    await closeNotice(page);
    assert.equal(await page.locator('#boot-status').isVisible(), false);
    for (const width of [1366, 390]) {
      await page.setViewportSize({width, height: width === 390 ? 844 : 768});
      const layout = await page.evaluate(async () => {
        const image = async (selector, pseudo) => {
          const style = getComputedStyle(document.querySelector(selector), pseudo);
          const url = style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
          if (!url) return 0;
          const img = new Image();
          img.src = url;
          await img.decode();
          return img.naturalWidth;
        };
        return {
          background: await image('.fb-title', '::before'),
          logo: await image('.fb-wordmark'),
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
        };
      });
      assert.ok(layout.background > 100 && layout.logo > 100);
      assert.ok(layout.width <= width);
      if (width === 1366) assert.ok(layout.height <= 768);
    }
    assert.equal(requests.some(p => release.onMenu.includes(p) || p === release.lazy3d || p.endsWith('.glb')), false);
    let unblock;
    const gate = new Promise(resolve => { unblock = resolve; });
    const ui = '**/assets/app/ui.*.js*';
    await page.route(ui, async route => {
      await gate;
      await route.fulfill({status: 503});
    });
    await newGame.click();
    await page.locator('#boot-status progress').waitFor();
    assert.match(await page.locator('#boot-message').textContent(), /\u2026/);
    unblock();
    await page.locator('#boot-retry').waitFor();
    assert.equal(await newGame.isVisible(), true, 'The title survives a failed download');
    await page.unroute(ui);
    await page.locator('#boot-retry').click();
    await page.locator('[data-a="smode"][data-v="take"]').waitFor();
    assert.equal(await page.locator('#site-title').count(), 0);
    assert.equal(requests.some(p => p === release.lazy3d || p.endsWith('.glb')), false);
    assert.deepEqual(errors, []);
    // The website shows Continue before the game bundle has loaded. Keep the slot printed
    // on the button if another tab changes the active one while scripts are loading.
    await page.evaluate(async () => {
      DEMO.on = false;
      withRng(1213, () => { buildWorld({lite:true}); claimTeam(6); });
      G.tut = {done:true, step:99};
      localStorage.setItem(RP_CFG, 'off');
      for (const id of [1, 2]) {
        const copy = {...G, slotProbe:id};
        const info = {...slotInfoOf(copy), name:'테스트 구단 ' + id};
        if (!await writeSlotConfirmed(id, packJ(JSON.stringify(copy)), info, 0, {forceIDB:true})) throw Error(SAVE_ERR);
      }
      setActive(2);
    });
    await page.reload();
    const resume = page.locator('#site-title [data-a="tsCont"]');
    await resume.waitFor();
    await closeNotice(page);
    assert.match(await resume.innerText(), /테스트 구단 2/);
    const selected = await resume.getAttribute('data-v');
    await page.evaluate(() => {
      const meta = JSON.parse(localStorage.getItem('danjang-meta'));
      meta.active = 1;
      localStorage.setItem('danjang-meta', JSON.stringify(meta));
    });
    await resume.click();
    await page.waitForFunction(() => !document.getElementById('site-title'));
    const notice = page.locator('#app .pn-w [data-a="patchOk"]');
    if (await notice.isVisible()) await notice.click();
    await page.waitForFunction(() => !UI.title || UI.slotMsg);
    const opened = await page.evaluate(() => [curSlot(), G?.slotProbe, meta().active]);
    assert.deepEqual([selected, ...opened], ['2', 2, 2, 2], 'the displayed slot survives delayed boot');
    assert.deepEqual(errors, []);
    await page.evaluate(() => localStorage.setItem('danjang-meta', JSON.stringify({active:1, slots:{1:{idb:true}}})));
    await page.reload();
    await page.locator('#site-title [data-a="tsCont"]').waitFor();
    const embedded = await browser.newPage({
      viewport: {width: 390, height: 844},
      userAgent: 'Mozilla/5.0 (Linux; Android 14; KAKAOTALK) AppleWebKit/537.36',
    });
    await embedded.goto(server.url);
    await closeNotice(embedded);
    await embedded.locator('#site-title .inapp [data-v="close"]').click();
    assert.equal(await embedded.locator('#site-title .inapp').count(), 0);
    assert.equal(await embedded.evaluate(() => typeof UI), 'undefined');
    await embedded.close();
    console.log('PASS website title, 1366/390 layout, lazy game/3D, progress, retry and new-game navigation');
  } finally {
    await browser?.close();
    await server.close();
  }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
