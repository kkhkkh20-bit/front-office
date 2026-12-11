/* Foreign candidate adaptation pills (12-11): list row + negotiation window show scout-known '적응 우려' or '적응 미확인'.
   PC: no page scroll; 390px: no horizontal overflow. Screenshots go to FOREIGN_ADAPT_OUT. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const out=process.env.FOREIGN_ADAPT_OUT||'/tmp/foreign-adapt-1211';fs.mkdirSync(out,{recursive:true});
const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000});const page=await context.newPage();
try{await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
const ids=await page.evaluate(()=>{DEMO.on=false;FO_RNG=FrontOfficeCore.createSeededRandom(121101);newGame(0);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];G.offers=[];UI.title=false;G.day=KD(1,5);
  const M=(G.fmarket||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.foreign!=='아시아'&&p.flaw!=='adapt');
  /* one candidate our scouts found (find note knows adaptation) with low adaptation, so both pills appear on screen */
  const w=M[0]; w.fsrc='scout'; w.fknow=[G.user]; w.fpub=G.day+20; w.fday=G.day; w.adapt=30;
  if(!UI.it)UI.it={}; UI.it.fview='market'; A.go('transfer:foreign'); return {w:w.id,n:M.length}; });
await page.waitForTimeout(600);
const seen=await page.evaluate(id=>{const all=[...document.querySelectorAll('.fadp')].filter(e=>e.offsetParent);return {worry:all.filter(e=>e.textContent==='적응 우려').length,unk:all.filter(e=>e.textContent==='적응 미확인').length};},ids.w);
assert.ok(seen.worry>=1&&seen.unk>=1,'pills '+JSON.stringify(seen));
let fit=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));
assert.ok(fit.sw<=fit.w+2,'horizontal overflow '+JSON.stringify(fit));if(width>1000)assert.ok(fit.sh<=fit.h+2,'PC page scroll '+JSON.stringify(fit));
await page.screenshot({path:path.join(out,`list-${width}.png`)});
await page.evaluate(id=>A.negOpen('fm:'+id),ids.w);await page.locator('.negw .fo').first().waitFor();await page.waitForTimeout(300);
assert.ok(await page.evaluate(()=>/한국 적응: 적응 우려/.test(document.querySelector('.negw .fo').textContent)),'negotiation adapt line');
fit=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));
assert.ok(fit.sw<=fit.w+2,'neg horizontal overflow '+JSON.stringify(fit));if(width>1000)assert.ok(fit.sh<=fit.h+2,'neg PC page scroll '+JSON.stringify(fit));
await page.screenshot({path:path.join(out,`neg-${width}.png`)});console.log(JSON.stringify({width,...seen}));
}catch(e){try{await page.screenshot({path:path.join(out,width+'-failed.png')});}catch{}throw e;}finally{await context.close();}}
console.log('외국인 적응 표시: 통과');}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
