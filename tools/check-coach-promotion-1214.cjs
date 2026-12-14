// Real staff list, search, contract and confirmation controls in isolated local games.
const assert = require('node:assert/strict');
const { reviewBrowser } = require('./ui-review-1213.cjs');

function prepareCoach() {
  const c = coachesOf(G.user).hc;
  for (const k of ['interim','ob','clan','jy','cs','sisAway']) delete c[k];
  Object.assign(c,{sk:78,dv:68,age:51});
  G.mgr[G.user] = null;
  const listing = cmMgrOf({c,tid:G.user});
  G.mmarket.unshift(listing);
  const internal = ipMyMgrCands().find(x => x._ipFrom === c);
  A.go('staff:mgr');
  return {id:c.id, name:c.name, internal:internal.id, market:listing.id, salary:money(internal.sal)};
}

async function check(app,width,height) {
  const {page,go,settle,errors} = await app.prepare(width,height);
  try {
    await go('staff:coach');
    const who = await page.evaluate(prepareCoach);
    await settle();
    const list = page.locator('.mgr-cards');
    assert.equal(await list.locator('.mgr-cw:has([data-a="mgrCandidate"][data-v="'+who.internal+'"])').count(),1);
    assert.equal(await list.locator('[data-v="'+who.market+'"],[data-v^="'+who.market+':"]').count(),0);
    const pageFits = () => {
      const root = document.scrollingElement;
      return root.scrollWidth <= innerWidth+1 && (innerWidth < 1100 || root.scrollHeight <= innerHeight+1);
    };
    assert.equal(await page.evaluate(pageFits),true);
    // Search still carries the shared market ID. The sheet must match the club's internal offer.
    await page.evaluate(id => A.globalSearchCandidate('mgr:'+id),who.market);
    await settle();
    const offer = page.locator('.manager-profile');
    assert.equal(await offer.locator('[data-v^="'+who.market+':"]').count(),0);
    await offer.locator('[data-a="hireMgr"][data-v="'+who.internal+':2"]').click({timeout:10000});
    await settle();
    const summary = await page.locator('#cfm').innerText();
    for (const text of [who.name,who.salary,'내부 승격']) assert.ok(summary.includes(text),summary);
    await page.locator('[data-a="cfmOk"]:visible').first().click({timeout:10000});
    await settle();
    const result = await page.evaluate(w => ({
      hired:G.mgr[G.user]?.id, vacated:!coachesOf(G.user).hc,
      stale:!!mgrCandOf(w.market) || G.mmarket.some(m=>m.cm?.cid===w.id)
    }),who);
    assert.deepEqual(result,{hired:who.internal,vacated:true,stale:false});
    assert.equal(await page.evaluate(pageFits),true);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'one manager offer through list, search and approval');
  } finally {
    await page.close();
  }
}

(async()=>{
  const app=await reviewBrowser(process.argv[2] || 'index.html');
  try {
    for(const [w,h] of [[1366,768],[390,844],[320,568]]) await check(app,w,h);
  } finally {
    await app.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
