const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {buildSite} = require('./build-site.cjs');
const {startSiteServer} = require('./lib/site-server.cjs');

async function acknowledge(page) {
  const ok = page.locator('.tpn-ok:visible');
  if (await ok.count()) await ok.click();
}
async function checkLoading(page, state) {
  for (const [width,height] of [[1366,768],[390,844],[320,568],[568,320]]) {
    await page.setViewportSize({width,height});
    const m = await page.locator('#boot-status').evaluate(async el => {
      const mark = el.querySelector('.fb-loading-mark');
      const logo = n => getComputedStyle(n).backgroundImage;
      const url = logo(mark).match(/url\(["']?(.*?)["']?\)/)?.[1];
      if (!url) return {logo:false};
      const img = new Image();
      img.src = url;
      await img.decode();
      const box = n => n.getBoundingClientRect();
      const progress = el.querySelector('progress');
      const retry = el.querySelector('#boot-retry');
      const inner = box(el.firstElementChild);
      const center = box(mark).left + box(mark).width / 2;
      return {
        logo: img.naturalWidth > 100 && logo(mark) === logo(document.querySelector('#site-title .fb-wordmark')),
        inert: document.getElementById('site-title').inert,
        percent: el.querySelector('#boot-percent').textContent,
        value: progress.value, max: progress.max,
        fits: el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1 &&
          inner.top >= 0 && inner.bottom <= innerHeight + 1 && Math.abs(center - innerWidth/2) <= 1,
        order: box(mark).bottom <= box(el.querySelector('p')).top &&
          box(el.querySelector('p')).bottom <= box(progress).top &&
          (retry.hidden || (box(progress).bottom <= box(retry).top && box(retry).height >= 44)),
      };
    });
    assert.ok(m.logo && m.inert && m.fits && m.order, `${state} ${width} ${JSON.stringify(m)}`);
    assert.equal(m.percent, Math.floor(m.value * 100 / m.max) + '%');
    assert.ok(m.value > 0 && m.value < m.max);
    if (process.env.SHOT_DIR) {
      fs.mkdirSync(process.env.SHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SHOT_DIR,`${state}-${width}.png`)});
    }
    console.log('PASS', state, width, m.percent, 'real logo, progress, layout');
  }
}
(async () => {
  const root = path.resolve(__dirname, '..');
  const scratch = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fo-startup-'));
  const out = path.join(scratch,'web');
  const {release} = buildSite({root,out});
  const server = await startSiteServer(out);
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium'});
    const page = await browser.newPage({viewport: {width: 1366, height: 768}});
    const requests = [];
    const errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname.slice(1)));
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', r => r.fulfill({body: '', contentType: 'text/css'}));
    await page.goto(server.url);
    const newGame = page.locator('.fb-menu [data-v="mode"]');
    await newGame.waitFor();
    await acknowledge(page);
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
    await page.waitForFunction(() => {
      const p = document.querySelector('#boot-status progress');
      return p && p.value === p.max - 1;
    });
    await checkLoading(page, 'loading');
    if (process.env.CHECK_SLOW) {
      await page.locator('#boot-retry').waitFor();
      assert.match(await page.locator('#boot-message').textContent(), /느리면/);
      await checkLoading(page, 'loading-slow');
    }
    unblock();
    await page.waitForFunction(() => document.getElementById('boot-message')?.textContent.includes('못했습니다'));
    await page.locator('#boot-retry').waitFor();
    assert.equal(await newGame.isVisible(), true, 'The title survives a failed download');
    await checkLoading(page, 'loading-retry');
    await page.unroute(ui);
    await page.locator('#boot-retry').click();
    await page.locator('[data-a="smode"][data-v="take"]').waitFor();
    assert.equal(await page.locator('#site-title').count(), 0);
    assert.equal(requests.some(p => p === release.lazy3d || p.endsWith('.glb')), false);
    assert.deepEqual(errors, []);
    await page.evaluate(() => localStorage.setItem('danjang-meta', JSON.stringify({active:1, slots:{1:{idb:true}}})));
    await page.reload();
    await page.locator('#site-title [data-a="tsCont"]').waitFor();
    const embedded = await browser.newPage({
      viewport: {width: 390, height: 844},
      userAgent: 'Mozilla/5.0 (Linux; Android 14; KAKAOTALK) AppleWebKit/537.36',
    });
    await embedded.goto(server.url);
    await acknowledge(embedded);
    await embedded.locator('#site-title .inapp [data-v="close"]').click();
    assert.equal(await embedded.locator('#site-title .inapp').count(), 0);
    assert.equal(await embedded.evaluate(() => typeof UI), 'undefined');
    await embedded.close();
    console.log('PASS website title, 1366/390 layout, lazy game/3D, progress, retry and new-game navigation');
  } finally {
    await browser?.close();
    await server.close();
    fs.rmSync(scratch,{recursive:true,force:true});
  }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
