const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { startHtmlServer } = require('./lib/ui-server.cjs');

async function main() {
  const root = path.resolve(__dirname, '..');
  const server = await startHtmlServer(process.env.STATS_BASE_HTML || path.join(root, 'index.html'));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' });
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: width === 390, hasTouch: width === 390 });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://**/*', route => route.abort());
      await page.goto(server.url);
      await page.waitForFunction(() => performance.getEntriesByName('fronttime-menu-ready').length > 0);
      await page.evaluate(() => {
        FO_RNG = FrontOfficeCore.createSeededRandom(1212);
        DEMO.on = false; newGame(6); fdStart(); fdAdvance(false);
        let picks = 0;
        while (G.fd && !G.fd.done && picks++ < 500) fdAdvance(true);
        hireMgr(G.mmarket[0].id, 3); G.medSet = true; G.tut = { done: true, step: 99 };
        G.entryY = G.year;
        for (const t of G.teams) setEntry(t.id);
        PITCH_ENGINE = 1;
        const days = Object.keys(G.cal.sched).map(Number).filter(d => d >= G.cal.open).slice(0, 4);
        for (const day of days) {
          G.day = day;
          for (const [home, away] of G.cal.sched[day]) applyGame(day, home, away, simGame(day, home, away, false), false);
        }
        PITCH_ENGINE = 0;
        G.stops = []; G.evs = []; G.live = null; G.res = null;
        UI.title = false; UI.lrec = 'bat'; UI.stx = { y: G.year };
        A.go('league:rec'); render();
      });
      const table = page.locator('.stx-table');
      const scroller = page.locator('.stx-scroll');
      for (const [tab, label, key] of [['bat','타격','wrc'],['pit','투구','fip'],['def','수비','oaa'],['run','주루','bsr'],['pitch','투구 세부','n']]) {
        await page.getByRole('button', {name:label,exact:true}).click();
        await table.locator('tbody th button').first().waitFor();
        const fit = await page.evaluate(() => {
          const html = document.documentElement, main = document.querySelector('#app main'), s = document.querySelector('.stx-scroll');
          return {docX:html.scrollWidth-html.clientWidth,docY:html.scrollHeight-html.clientHeight,
            mainY:main.scrollHeight-main.clientHeight, tableX:s.scrollWidth-s.clientWidth,tableY:s.scrollHeight-s.clientHeight};
        });
        assert.ok(fit.docX <= 1, `${width} ${tab}: document overflow ${JSON.stringify(fit)}`);
        if (width === 1366) assert.ok(fit.docY <= 1 && fit.mainY <= 2 && fit.tableY > 0,
          `${width} ${tab}: table owns vertical scroll ${JSON.stringify(fit)}`);
        if (width === 390 && ['bat','pit','pitch'].includes(tab)) assert.ok(fit.tableX > 0, `${tab}: native horizontal scroll`);
        if (fit.tableX > 0) {
          const sticky = await scroller.evaluate(el => {
            const x = el.querySelector('tbody th');
            const before = x.getBoundingClientRect().left;
            el.scrollLeft = Math.min(180, el.scrollWidth-el.clientWidth);
            const delta = Math.abs(x.getBoundingClientRect().left-before);
            el.scrollLeft = 0;
            return delta;
          });
          assert.ok(sticky <= 1, `${width} ${tab}: name stays fixed`);
        }
        const rank = await scroller.evaluate(el => { /* 12-18: # column pinned left of the name, ranks follow the sort column */
          const cell = el.querySelector('tbody td.stx-rank'), name = el.querySelector('tbody th');
          const left = cell.getBoundingClientRect().left;
          el.scrollLeft = Math.min(180, el.scrollWidth-el.clientWidth);
          const moved = Math.abs(cell.getBoundingClientRect().left-left), gap = Math.abs(name.getBoundingClientRect().left-cell.getBoundingClientRect().right);
          el.scrollLeft = 0;
          return {first:cell.textContent, moved, gap, width:cell.getBoundingClientRect().width,
            ranks:[...el.querySelectorAll('tbody td.stx-rank')].map(x=>x.textContent).filter(x=>x!=='-').map(Number)};
        });
        assert.ok(rank.first==='1' && rank.moved<=1 && rank.gap<=1 && rank.width<=40, `${width} ${tab}: rank column ${JSON.stringify({...rank,ranks:rank.ranks.length})}`);
        assert.ok(rank.ranks.every((r,i,L)=>!i||r>=L[i-1]) && rank.ranks.every((r,i)=>r<=i+1), `${width} ${tab}: ranks follow row order`);
        const header = table.locator(`thead button[data-v="${key}"]`);
        await header.click();
        const order = await header.locator('..').getAttribute('aria-sort');
        await header.click();
        assert.notEqual(await header.locator('..').getAttribute('aria-sort'), order);
        await scroller.evaluate(el => { el.scrollLeft = 0; el.scrollTop = 0; });
        const density = await scroller.evaluate(s => {
          const rect = e => e.getBoundingClientRect();
          const main = rect(document.querySelector('#app main'));
          const header = rect(s.querySelector('thead'));
          const rows = [...s.querySelectorAll('tbody tr')].map(rect);
          const tabs = [...document.querySelectorAll('.stx-tabs > button')];
          const extra = tabs.map(b => {
            const range = document.createRange();
            range.selectNodeContents(b);
            return rect(b).width - rect(range).width;
          });
          const items = [...document.querySelectorAll('.stx-page :is(.stx-select, .stx-tabs > button, [data-a=rcolPick], [data-a=stxQual])')];
          const alone = items.filter(b => b.matches('button') && !items.some(other =>
            other !== b && Math.min(rect(b).bottom, rect(other).bottom) > Math.max(rect(b).top, rect(other).top)));
          return {viewportTop:header.top, top:header.top-rect(s.closest(".stx-page")).top, mainTop:header.top-main.top, head:header.height, row:Math.max(...rows.map(r=>r.height)),
            visible:rows.filter(r=>r.top>=header.bottom-0.5 && r.bottom<=Math.min(main.bottom,rect(s).bottom)).length,
            tabPadding:Math.max(...extra), alone:alone.map(b => b.textContent)};
        });
        console.log(width, tab, JSON.stringify(density));
        if (!process.env.STATS_BASE_HTML) {
          assert.ok(density.top <= 120 && density.head <= 32 && density.row <= 32, JSON.stringify(density));
          if (width===1366) assert.ok(density.viewportTop <= 120);
          assert.ok(density.visible >= (width===1366 ? 16 : 13), 'complete rows in viewport');
          assert.ok(density.tabPadding <= 20, 'tabs follow label width');
          assert.deepEqual(density.alone, []);
        }
        if (process.env.SHOT) {
          fs.mkdirSync(process.env.SHOT, {recursive:true});
          await page.locator('#toast').evaluateAll(nodes => nodes.forEach(node => { node.style.display = 'none'; }));
          await page.screenshot({ path:path.join(process.env.SHOT,`${tab}-${width}x${height}.png`) });
        }
      }
      if (!process.env.STATS_BASE_HTML) {
        await table.locator('tbody th button').first().evaluate(b => { b.textContent = '알렉산더 로드리게스'; });
        const sticky = await scroller.evaluate(s => {
          const header = s.querySelector('thead th'), row = s.querySelector('tbody tr');
          const y = header.getBoundingClientRect().top;
          s.scrollTop = 180;
          const delta = Math.abs(header.getBoundingClientRect().top-y);
          s.scrollTop = 0;
          return delta <= 1 && row.getBoundingClientRect().height <= 32 &&
            s.getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth;
        });
        assert.ok(sticky, 'long names, fixed header and contained panel');
        await page.locator('.stx-other summary').click();
        await page.locator('.stx-other button').last().scrollIntoViewIfNeeded();
        await page.locator('.stx-other summary').click();
        await page.locator('.stx-page [data-a=rcolPick]').click();
        await page.locator('dialog.list-sheet').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('dialog.list-sheet').waitFor({state:'detached'});
      }
      await page.getByLabel('선수', {exact:true}).selectOption('bat');
      assert.equal(await table.getByRole('columnheader', {name:/구속/}).count(),0,'batter ledger has no pitch-type cells');
      await page.getByLabel('리그', {exact:true}).selectOption('퓨처스');
      assert.equal(await page.getByLabel('리그', {exact:true}).inputValue(),'퓨처스');
      await page.getByLabel('리그', {exact:true}).selectOption('1군');
      await page.getByRole('button', {name:'타격',exact:true}).click();
      const seasons = page.getByLabel('시즌', {exact:true});
      const current = await seasons.inputValue();
      const previous = await seasons.locator('option').nth(1).getAttribute('value');
      await seasons.selectOption(previous);
      assert.equal(await seasons.inputValue(),previous,'historical season filter');
      await seasons.selectOption(current);
      const all = await table.locator('tbody th').count();
      const rankOf = () => table.evaluate(t => Object.fromEntries([...t.querySelectorAll('tbody tr')].map(r => [r.querySelector('th button').dataset.v, r.querySelector('.stx-rank').textContent])));
      const leagueRanks = await rankOf();
      const clubs = page.getByLabel('구단',{exact:true});
      const club = await clubs.locator('option').nth(1).getAttribute('value');
      await clubs.selectOption(club);
      const filtered = await table.locator('tbody th').count();
      const clubRanks = await rankOf();
      const changed = Object.entries(clubRanks).filter(([id,r]) => leagueRanks[id] !== r);
      assert.ok(changed.length <= 2 && Object.values(clubRanks).some(r => Number(r) > filtered), `club filter keeps league ranks ${JSON.stringify(changed)}`); /* traded players may differ */
      await page.evaluate(() => { const c = document.querySelector('.stx-rank .hi-i'); if (!c || !c.dataset.tip.includes('리그 전체')) throw new Error('rank help'); });
      assert.ok(filtered>0&&filtered<all,'team filter');
      await page.getByRole('button',{name:'규정 타석',exact:true}).click();
      assert.ok(await table.locator('tbody th').count()<=filtered,'qualification filter');
      await page.getByRole('button',{name:'규정 타석',exact:true}).click();
      const player = table.locator('tbody th button').first();
      const id = Number(await player.getAttribute('data-v'));
      await player.click();
      await page.waitForFunction(v=>UI.sheet===v,id);
      assert.deepEqual(errors,[]);
      console.log(`${width}×${height}: 5 tabs, sticky names, sorting, filters and player navigation passed`);
      await context.close();
    }
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
