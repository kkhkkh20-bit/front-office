const path=require('node:path');const {chromium}=require('playwright');const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
for(const [w,h] of [[1366,768],[390,844]]){const phone=w<700;const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone});
await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=G.cal.open+5;if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);G.entryY=G.year;for(const t of G.teams)setEntry(t.id);roleSync(G.user);A.go('roster:gplan');});
await page.waitForTimeout(1200);await page.screenshot({path:process.argv[2]+'/tsit-'+w+'.png'});
const row=page.locator('[data-a="gpFieldRow"]').nth(1);if(await row.count()){await row.click();await page.waitForTimeout(600);await page.screenshot({path:process.argv[2]+'/tsit-'+w+'-row2.png'});}
await page.close();}
await browser.close();server.close&&server.close();})();
