/* Two ways to make a roster (owner 12-17): the 로스터 제작 cards, the choice screen from the title menu's 로스터 에디터,
   and the editor's 만드는 방식 switch. Fits at 1366x768 / 390 / 320 (SHOT=<dir> saves screenshots).
   node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})" && node tools/check-roster-make-1217.cjs */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit})=>{
  assert.equal(await page.locator('.rse-make-cards [data-a="rsMakeNew"]').count(),2);
  await fit('make-tab');
  await click('rsMakeNew','rate'); await wait(()=>UI.rse?.sheets&&UI.rse.make==='rate');
  assert.deepEqual(await page.evaluate(()=>[UI.rse.pick,UI.rse.tab,UI.rse.groups.p,rsSettings(UI.rse.sheets).kv.get('만드는 방식')]),[false,'p','ability','능력치']);
  assert.ok(await page.locator('.rse-make [data-a="rseMake"][data-v="rate"].on').count()===1);
  await fit('editor-rate');
  await click('rseMake','stats'); await wait(()=>UI.rse.make==='stats');
  const blank=await page.evaluate(()=>{ const P=UI.rse.sheets.선수,h=P[0],c=h.indexOf(EDR_RL.con); return P.slice(1).filter(r=>r[c]==='').length; });
  assert.ok(blank>100,'stats path clears untouched ratings '+blank);
  await fit('editor-stats');
  // title menu: 로스터 에디터 starts with the choice
  await page.evaluate(()=>{ UI.rse=null; A.rseHome(); });
  await wait(()=>UI.rse?.pick);
  assert.equal(await page.locator('.rse-make-pick [data-a="rseMake"]').count(),2);
  assert.ok(await page.locator('.rse-make-card.last').count()===1,'last choice marked');
  await fit('pick');
  await click('rseMake','stats'); await wait(()=>UI.rse?.sheets&&UI.rse.make==='stats'&&!UI.rse.pick);
  assert.equal(await page.evaluate(()=>UI.rse.tab),'s');
  await fit('editor-stats-first');
  console.log('PASS roster make: cards, choice screen, switch, layout');
});
