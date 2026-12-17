/* Cafe 12-17 (김응삼): the roster editor's 해외 › 구단 tab edits the new club columns (약칭·별칭·구장명·colours·logo·symbol·letters);
   layout at 1366x768 / 390 / 320 (SHOT=<dir> saves screenshots).
   node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})" && node tools/check-ovs-sheet-grid-1217.cjs */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit})=>{
  await click('rsMakeNew','rate'); await wait(()=>UI.rse?.sheets&&UI.rse.make==='rate');
  await page.evaluate(()=>{ const s=UI.rse; if(!s.sheets.해외구단)Object.assign(s.sheets,rsWorldBook(null,true)); s.tab='w'; s.page=0; render(); });
  await wait(()=>document.querySelector('[data-rse-row]'));
  const h=await page.evaluate(()=>rseHead(UI.rse.sheets.해외구단));
  for(const x of ['약칭','별칭','구장명','주색','보조색','바탕색','로고','로고 상징','로고 글자'])assert.ok(h.includes(x),'column '+x);
  const c=h.indexOf('약칭'), sel='[data-rse="1:'+c+'"]';
  assert.equal(await page.locator(sel).count(),1,'약칭 is editable');
  await page.locator(sel).fill('나이츠2'); await page.locator(sel).dispatchEvent('change');
  await wait(()=>UI.rse.sheets.해외구단[1][rseHead(UI.rse.sheets.해외구단).indexOf('약칭')]==='나이츠2');
  assert.equal(await page.locator('[data-rse="1:'+h.indexOf('로고 상징')+'"]').evaluate(e=>e.tagName),'SELECT','symbol is a dropdown');
  assert.ok(await page.locator('[data-rse-color="1:'+h.indexOf('바탕색')+'"]').count()===1,'바탕색 colour picker');
  assert.ok(await page.locator('[data-rse-img="1:'+h.indexOf('로고')+'"]').count()===1,'logo upload');
  assert.equal(await page.locator('[data-rse="1:'+h.indexOf('기본 이름')+'"]').count(),0,'기본 이름 stays read-only');
  await fit('rse-ovs-clubs');
  console.log('PASS roster editor overseas club columns');
});
