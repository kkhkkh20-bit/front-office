// Start three disposable games from the real menu and reopen the first save in each.
// Run after bash build.sh, with CHROMIUM_EXECUTABLE_PATH if needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { startHtmlServer } = require('./lib/ui-server.cjs');

const sizes = [[1366,768],[390,844],[320,568],[360,740],[412,920],[768,1024],[1024,600],[1536,864],[1920,1080]];
const modes = ['dec','flat','grow','boom'];

function checkMenu() {
  const selected = document.querySelectorAll('[data-a="spop"].on');
  const row = selected[0]?.closest('.sdiff-row');
  const clipped = [];
  for (const el of document.querySelectorAll('.sdiff-row button,.sdiff-l,.sdiff-d')) {
    const b = el.getBoundingClientRect(), range = document.createRange();
    range.selectNodeContents(el);
    if (!el.offsetWidth || b.x < -1 || b.right > innerWidth + 1 ||
        [...range.getClientRects()].some(c => c.width > 0 &&
          (c.x < b.x - 1 || c.right > b.right + 1 || c.y < b.y - 1 || c.bottom > b.bottom + 1)))
      clipped.push(el.innerText);
  }
  const doc = document.scrollingElement;
  return {
    active: [...selected].map(e => e.dataset.v),
    help: row?.querySelector('.sdiff-d')?.innerText === POP_TR[UI.popTr].d,
    clipped, horizontal: doc.scrollWidth > innerWidth + 1,
    pageScroll: innerWidth >= 1100 && doc.scrollHeight > innerHeight + 1
  };
}

function readGame() {
  return {
    mode: popTrMode(), rate: Math.sign(popNat(20)), selection: UI.popTr ?? null,
    slot: CUR_SLOT, team: G.user, year: G.year, day: G.day
  };
}

async function run(browser, url, mode, [width,height]) {
  const touch = width < 600;
  const ctx = await browser.newContext({viewport: {width,height}, isMobile: touch, hasTouch: touch});
  try {
    const p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(120000);
    p.on('pageerror', e => errors.push(e.message));
    await p.route('https://**/*', r => r.abort());
    await p.goto(url);
    const click = (a,v) => p.locator('[data-a="'+a+'"]' + (v ? '[data-v="'+v+'"]' : '')).first().click();
    await click('tsGo','mode');
    assert.equal(await p.locator('[data-a="spop"].on').getAttribute('data-v'), 'grow');
    if (!touch) {
      for (const [w,h] of sizes) {
        await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(450); /* the app drops a second tap at the same spot within 0.4 s (41_guard_boot); after a resize another choice can sit where the last click was */
        for (const choice of modes) {
          await click('spop',choice);
          await p.evaluate(() => document.fonts.ready);
          assert.deepEqual(await p.evaluate(checkMenu), {
            active:[choice],help:true,clipped:[],horizontal:false,pageScroll:false
          }, w+'×'+h+' '+choice);
        }
      }
      await p.setViewportSize({width,height});
    }
    if (mode !== 'grow') await click('spop',mode);
    await click('smode','take');
    await click('start');
    await click('gpStart');
    // The initial save is deferred until the inbox paints. Wait for the persisted revision.
    await p.waitForFunction(() => G && !UI.title && CUR_SLOT != null && meta().slots[CUR_SLOT]?.rev > 0, null, {timeout:300000});
    const before = await p.evaluate(readGame);
    assert.equal(before.mode,mode);
    assert.equal(before.rate, ({dec:-1,flat:0,grow:1,boom:1})[mode]);
    assert.equal(before.selection,null);
    await p.reload();
    await click('tsCont');
    await p.waitForFunction(() => G && !UI.title && CUR_SLOT != null);
    assert.deepEqual(await p.evaluate(readGame),before);
    assert.deepEqual(errors,[]);
  } finally {
    await ctx.close();
  }
}

(async () => {
  const server = await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium'});
    for (const [i,mode] of modes.entries()) await run(browser,server.url,mode,sizes[i]);
    console.log('PASS population trend menu, 36 layouts, four new games and save reloads');
  } finally {
    await browser?.close();
    await server.close();
  }
})().catch(e => { console.error(e); process.exitCode=1; });
