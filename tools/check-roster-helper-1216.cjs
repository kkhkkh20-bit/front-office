/* Local-only creation, drill-down, metadata and hand-off to existing tools. */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,q,fit})=>{
  await click('rseGuided');
  await wait(()=>UI.rse?.sheets);
  page.setDefaultTimeout(10000);
  await fit('work');
  await q('[data-rsw-team]').selectOption({index:1});
  const club=await page.evaluate(()=>UI.rse.club);
  assert.ok(club);
  await q('.rsw-gap summary').click();
  await q('[data-a=rseWorkRow]').click();
  assert.equal(await page.evaluate(()=>{const s=UI.rse,p=s.sheets.선수;return p[s.detail][p[0].indexOf('구단')];}),club);
  await click('rseBack');
  assert.equal(await page.locator(".rsw-gap[open]").count(),1);
  await q('[data-rsw-meta=title]').fill('여울 선수단');
  await q('[data-rsw-meta=ver]').fill('1.2');
  await q('[data-rsw-meta=desc]').fill('개막 명단 반영');
  await click('rseTable');
  assert.equal(await page.evaluate(()=>UI.rse.tool.initial),club);
  await click('rseBack');
  await click('rseSave');
  await wait(()=>UI.rse.libId&&!UI.rse.saving);
  assert.deepEqual(await page.evaluate(async()=>{
    const b=await rsLibGet(UI.rse.libId);return [b.title,b.ver,b.desc];
  }),['여울 선수단','1.2','개막 명단 반영']);
  await click('rseWorkList','p');
  await fit('team-list');
  await click('rseWork');
  assert.equal(await q('[data-rsw-team]').inputValue(),club);
  await click('rseCheck');
  assert.ok(await page.evaluate(()=>UI.rse.check&&!UI.rse.stale));
  console.log('PASS guided roster');
}).catch(e=>{console.error(e);process.exitCode=1;});
