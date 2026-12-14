const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {buildSite} = require('./build-site.cjs');
const {startSiteServer} = require('./lib/site-server.cjs');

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
      const ball = box(el.querySelector('.fb-ball'));
      const track = box(el.querySelector('.fb-track'));
      const retry = el.querySelector('#boot-retry');
      const inner = box(el.firstElementChild);
      const center = box(mark).left + box(mark).width / 2;
      return {
        logo: img.naturalWidth > 100 && logo(mark) === logo(document.querySelector('#site-title .fb-wordmark')),
        inert: document.getElementById('site-title').inert,
        percent: el.querySelector('#boot-percent').textContent,
        value: progress.value, max: progress.max,
        bases: Number(el.dataset.bases),
        distance: Math.abs((ball.left + ball.right) / 2 - track.left - track.width * progress.value / progress.max),
        moving: getComputedStyle(el.querySelector('.fb-ball')).animationName !== 'none',
        fits: el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1 &&
          inner.top >= 0 && inner.bottom <= innerHeight + 1 && Math.abs(center - innerWidth/2) <= 1,
        order: box(mark).bottom <= box(el.querySelector('p')).top &&
          box(el.querySelector('p')).bottom <= box(progress).top &&
          (retry.hidden || (box(progress).bottom <= box(retry).top && box(retry).height >= 44)),
      };
    });
    assert.ok(m.logo && m.inert && m.fits && m.order, `${state} ${width} ${JSON.stringify(m)}`);
    assert.equal(m.percent, Math.floor(m.value * 100 / m.max) + '%');
    assert.equal(m.bases, [.25, .5, .75].filter(x => m.value / m.max >= x).length);
    assert.ok(m.distance <= 1, 'ball must stop at the real download fraction ' + JSON.stringify(m));
    if (state === 'loading-retry') assert.equal(m.moving, false);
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
    const news = page.getByRole('dialog', {name:'업데이트 소식'});
    await news.waitFor();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.matches('.tpn-ok')), true);
    await page.keyboard.press('Escape');
    await news.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(() => document.activeElement.matches('.fb-menu [data-v="mode"]')), true);
    const view = page.locator('#site-title [data-title-view]');
    // Old → new: the two-way button is now an explicit choice. Keep both stored views.
    const themes = page.locator('#site-title .fb-themes');
    const selected = () => themes.locator('[aria-pressed=true]').getAttribute('data-title-theme');
    const choose = async id => {
      await view.click();
      await themes.locator('[data-title-theme="'+id+'"]').click();
      assert.equal(await selected(), id);
      assert.equal(await themes.isVisible(), false);
      assert.equal(await view.getAttribute('aria-expanded'), 'false');
      assert.equal(await view.evaluate(b => b === document.activeElement), true);
    };
    assert.equal(await view.innerText(), '화면 선택');
    assert.equal(await selected(), 'ivory');
    assert.equal(await page.locator('.fb-ivory .fb-baseball:visible').count(), 1);
    assert.equal(await page.locator('.fb-ivory .fb-mark:visible').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('fronttime-title-view')), null);
    await view.click();
    assert.equal(await view.getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await themes.locator('button').allTextContents(), ['아이보리', '레드', '클래식']);
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.titleTheme), 'classic');
    await page.keyboard.press('Escape');
    assert.equal(await themes.isVisible(), false);
    assert.equal(await view.evaluate(b => b === document.activeElement), true);
    assert.equal(await selected(), 'ivory');
    await view.click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.reload();
    await view.waitFor();
    assert.equal(await selected(), 'stadium');
    assert.equal(await page.locator('.fb-park:not(.fb-ivory)').count(), 1);
    assert.equal(await page.locator('.fb-button .fb-baseball:visible').count(), 0);
    await choose('classic');
    await page.reload();
    await view.waitFor();
    assert.equal(await selected(), 'classic');
    assert.equal(await page.locator('.fb-park,.tpn-w').count(), 0);
    await choose('ivory');
    await page.reload();
    await view.waitFor();
    assert.equal(await selected(), 'ivory');
    assert.equal(await page.locator('#site-title .fb-park.fb-ivory').count(), 1);
    await closeNotice(page);
    assert.equal(await page.locator('#boot-status').isVisible(), false);
    for (const [width, height] of [[1366,768], [768,1024], [568,320], [320,568], [390,844]]) {
      await page.setViewportSize({width, height});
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
          controlsFit: [...document.querySelectorAll('#site-title button:not([hidden]), #site-title a')].filter(b => !b.closest('.fb-themes[hidden]')).every(b => {
            const r = b.getBoundingClientRect();
            return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight + 1 &&
              b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1;
          }),
        };
      });
      assert.ok(layout.background > 100 && layout.logo > 100);
      assert.ok(layout.width <= width);
      assert.ok(layout.height <= height && layout.controlsFit, width + ' title layout ' + JSON.stringify(layout));
      await view.click();
      assert.equal(await themes.locator('button:visible').count(), 3);
      assert.ok(await themes.locator('button').evaluateAll(buttons => buttons.every(b => {
        const r = b.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1 &&
          r.height >= 44 && b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1 &&
          b.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2));
      })), width + ' theme choices fit and receive clicks');
      await page.mouse.click(2, 2);
      assert.equal(await themes.isVisible(), false);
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
    await page.waitForFunction(() => {
      const track=document.querySelector('#boot-status .fb-track').getBoundingClientRect();
      const ball=document.querySelector('#boot-status .fb-ball').getBoundingClientRect();
      const p=document.querySelector('#boot-status progress');
      return Math.abs(ball.x+ball.width/2-track.x-track.width*p.value/p.max)<1;
    });
    await checkLoading(page, 'loading');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('#boot-status').evaluate(el=>el.getAnimations({subtree:true}).length),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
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
    const metaBefore=await page.evaluate(()=>localStorage.getItem('danjang-meta'));
    await choose('classic');
    await page.setViewportSize({width:1280, height:600});
    const classicPatch = page.locator('#site-title .fb-footer [data-v="patch"]');
    assert.ok(await classicPatch.evaluate(b => {
      const r = b.getBoundingClientRect();
      return r.height >= 44 && r.bottom <= innerHeight && b.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2));
    }), 'a short desktop window must still fit the classic footer with a save');
    assert.ok(await view.evaluate(b => b.getBoundingClientRect().bottom <= innerHeight));
    await choose('stadium');
    await choose('ivory');
    await page.setViewportSize({width:390, height:844});
    assert.equal(await resume.locator('.fb-baseball').isVisible(), true);
    assert.equal(await newGame.locator('.fb-baseball').isVisible(), false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('danjang-meta')),metaBefore);
    const selectedSlot = await resume.getAttribute('data-v');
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
    assert.deepEqual([selectedSlot, ...opened], ['2', 2, 2, 2], 'the displayed slot survives delayed boot');
    assert.deepEqual(errors, []);
    await page.evaluate(() => localStorage.setItem('danjang-meta', JSON.stringify({active:1, slots:{1:{idb:true}}})));
    await page.reload();
    await page.locator('#site-title [data-a="tsCont"]').waitFor();
    const touch = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
    await touch.goto(server.url);
    await closeNotice(touch);
    for (const id of ['classic','stadium','ivory']) {
      await touch.locator('[data-title-view]').tap();
      await touch.locator('[data-title-theme="'+id+'"]').tap();
      await touch.reload();
      await touch.locator('[data-title-view]').waitFor();
      assert.equal(await touch.locator('.fb-themes [aria-pressed=true]').getAttribute('data-title-theme'), id);
      assert.equal(await touch.evaluate(() => typeof UI), 'undefined', 'choosing a view should not boot the game');
    }
    await touch.close();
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
    fs.rmSync(scratch,{recursive:true,force:true});
  }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
