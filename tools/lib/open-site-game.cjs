// The packaged site has a lightweight title before the game bundle is loaded.
// A freshly built release can show its notes at either title. Use the real
// confirmation control so it cannot intercept the subsequent gameplay clicks.
async function openSiteGame(page,url){
  await page.goto(url);
  const notes=page.locator('.tpn-w .tpn-ok');
  if(await notes.isVisible())await notes.click();
  await page.evaluate(()=>window.fronttimeOpen());
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  if(await notes.isVisible())await notes.click();
  await page.locator('.tpn-w').waitFor({state:'hidden'});
}
module.exports={openSiteGame};
