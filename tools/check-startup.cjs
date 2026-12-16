const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {buildSite} = require('./build-site.cjs');
const {startSiteServer} = require('./lib/site-server.cjs');

async function checkLoading(page, state) {
  for (const [width,height] of [[1366,768],[390,844],[320,568],[568,320]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(() => {
      const flight = document.querySelector('#boot-status .fb-flight');
      return flight && getComputedStyle(flight).transform !== 'none' && !flight.getAnimations({subtree:true}).length;
    });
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
      const leather = el.querySelector('.fb-ball');
      const ball = box(leather);
      const seams = new DOMMatrix(getComputedStyle(leather,'::before').transform);
      const theta = Math.PI * (-21/180 + 8 * progress.value / progress.max);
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
        moving: getComputedStyle(leather).animationName !== 'none' || leather.getAnimations({subtree:true}).length > 0,
        contact: Math.abs(ball.bottom-box(progress).top),
        turns: track.width / (Math.PI*ball.width),
        spin: Math.hypot(seams.a - Math.cos(theta), seams.b - Math.sin(theta)),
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
    assert.ok(m.contact <= 2, 'ball should touch the track '+JSON.stringify(m));
    assert.ok(Math.abs(m.turns-4)<.01, 'travel does not match rolling distance '+JSON.stringify(m));
    assert.ok(m.spin<.002, 'stitch rotation does not match progress '+JSON.stringify(m));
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
    // Old → new (12-16 funnel): a first visit gets no update popup and every
    // note is recorded as seen. A player who missed the two newest still sees them.
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.tpn-w').count(), 0, 'first visit must not open the update popup');
    const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('fronttime-patch-seen') || '[]'));
    assert.ok(seen.length > 10, 'first visit records every note as seen');
    await page.evaluate(ids => localStorage.setItem('fronttime-patch-seen', JSON.stringify(ids.slice(2))), seen);
    await page.reload();
    await newGame.waitFor();
    const news = page.getByRole('dialog', {name:'업데이트 소식'});
    await news.waitFor();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.matches('.tpn-ok')), true);
    await page.keyboard.press('Escape');
    await news.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(() => document.activeElement.matches('.fb-menu [data-v="mode"]')), true);
    // Old → new: the title has one layout. Previous display preferences must
    // neither change the menu nor create another preference on load.
    const checkTitle = async (p, action) => {
      const primary = p.locator('#site-title .fb-menu .primary:visible');
      await primary.waitFor();
      assert.equal(await p.locator('[data-title-view],[data-title-theme],.fb-themes,.fb-baseball').count(), 0);
      assert.equal(await p.locator('#site-title .fb-park .fb-wordmark').count(), 1);
      assert.equal(await primary.getAttribute('data-a'), action);
      assert.equal(await p.evaluate(() => typeof UI), 'undefined', 'title should not boot the game');
    };
    await checkTitle(page, 'tsGo');
    assert.equal(await page.evaluate(() => localStorage.getItem('fronttime-title-view')), null);
    await page.keyboard.press('Tab');
    // old→new (12-16 main menu): 로스터 모드 sits between 새 게임 and 불러오기.
    assert.equal(await page.evaluate(() => document.activeElement.dataset.a), 'rsMain');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.v), 'slots');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await newGame.evaluate(b => b === document.activeElement));
    const checkLegacy = async (p,id,action) => {
      await p.evaluate(value => localStorage.setItem('fronttime-title-view', value), id);
      await p.reload();
      await checkTitle(p, action);
      assert.equal(await p.locator('.tpn-w').count(), 0);
      assert.equal(await p.evaluate(() => localStorage.getItem('fronttime-title-view')), id);
    };
    for (const id of ['classic','stadium','ivory']) await checkLegacy(page,id,'tsGo');
    await closeNotice(page);
    assert.equal(await page.locator('#boot-status').isVisible(), false);
    for (const [width, height] of [[1366,768], [1280,600], [768,1024], [568,320], [320,568], [375,667], [390,844], [430,932]]) {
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
        const mark = document.querySelector('.fb-wordmark').getBoundingClientRect();
        return {
          markTop: mark.top, markBottom: mark.bottom, menuTop: document.querySelector('.fb-menu').getBoundingClientRect().top,
          background: await image('.fb-title', '::before'),
          logo: await image('.fb-wordmark'),
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
          controlsFit: [...document.querySelectorAll('#site-title button:not([hidden]), #site-title a')].every(b => {
            const r = b.getBoundingClientRect();
            return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight + 1 &&
              r.left >= 0 && r.right <= innerWidth + 1 && b.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)) &&
              b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1;
          }),
        };
      });
      assert.ok(layout.background > 100 && layout.logo > 100);
      if (width < height) {
        assert.ok(layout.markTop >= height * (height >= 800 ? .055 : .04), width + ' title headroom');
        assert.ok(layout.markBottom < layout.menuTop && layout.markBottom < height * .24, width + ' portrait mark');
      }
      assert.ok(layout.width <= width);
      assert.ok(layout.height <= height && layout.controlsFit, width + ' title layout ' + JSON.stringify(layout));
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
    for (const id of ['classic','stadium','ivory']) {
      await checkLegacy(page,id,'tsCont');
      assert.match(await resume.innerText(), /테스트 구단 2/);
      assert.equal(await resume.getAttribute('data-v'), '2');
    }
    await page.setViewportSize({width:1280, height:600});
    const patchLink = page.locator('#site-title .fb-footer [data-v="patch"]');
    assert.ok(await patchLink.evaluate(b => {
      const r = b.getBoundingClientRect();
      return r.height >= 44 && r.bottom <= innerHeight && b.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2));
    }), 'a short desktop window must still fit the footer with a save');
    await page.setViewportSize({width:390, height:844});
    assert.ok(await resume.evaluate(b => b.classList.contains('primary')));
    assert.equal(await newGame.evaluate(b => b.classList.contains('primary')), false);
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
    for (const id of ['classic','stadium','ivory']) await checkLegacy(touch,id,'tsGo');
    // A cutout and a visible browser toolbar leave less sky on a short phone.
    const screen = await touch.context().newCDPSession(touch);
    await touch.setViewportSize({width:390,height:695});
    await screen.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}});
    const clear = await touch.evaluate(() => {
      const mark = document.querySelector('#site-title .fb-wordmark').getBoundingClientRect();
      const photo = getComputedStyle(document.querySelector('#site-title .fb-board'));
      // Visible logo spans 25.6–85.5% of its WebP. The scoreboard starts at 33.4% of the image.
      const sign = parseFloat(photo.backgroundSize.split(' ').at(-1)) * .334;
      return mark.top + mark.height * .256 > 47 && mark.top + mark.height * .856 + 4 < sign &&
        document.querySelector('#site-title .fb-legal').getBoundingClientRect().bottom <= innerHeight - 34;
    });
    assert.ok(clear, 'logo must clear the cutout and scoreboard, footer must clear the home indicator');
    await screen.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom:0}});
    await screen.detach();
    await touch.setViewportSize({width:390,height:844});
    await touch.locator('#site-title [data-v="settings"]').tap();
    await touch.locator('#app .tsback[data-v="main"]').tap();
    await touch.locator('#app .fb-park [data-v="mode"]').waitFor();
    assert.equal(await touch.locator('#app [data-title-view],#app [data-title-theme]').count(), 0);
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
