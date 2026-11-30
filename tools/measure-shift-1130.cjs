/* Owner 11-30 (window "shakes" when switching left tabs): for each main tab report the scroll container, its client width (scrollbar on/off),
   the sub-tab bar height and the content start. Any difference between tabs is a visible jump. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{ const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'shift-1130-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser; try{ browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const page=await (await browser.newContext({viewport:{width:+(process.env.W||1600),height:+(process.env.H||900)}})).newPage();
  await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{withRng(1127,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();});
  const list=await page.evaluate(()=>NAV.map(x=>x[0]));
  for(const v of list){ await page.evaluate(v=>A.tab(v),v); await page.waitForTimeout(200);
   console.log(JSON.stringify(await page.evaluate(v=>{ const sc=[...document.querySelectorAll('*')].filter(e=>{ const s=getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+2&&e.clientWidth>600; }).map(e=>(e.id||e.className.toString().split(' ')[0])+':cw'+e.clientWidth+':ow'+e.offsetWidth+':top'+Math.round(e.getBoundingClientRect().top));
     const sub=document.querySelector('.subnav,.subtabs,.stabs,.tabs2,.sub-tabs'); const tb=document.querySelector('#top,.topbar,header');
     const main=document.querySelector('#main, main, .main, #view'); const mr=main&&main.getBoundingClientRect(); const ms=main&&getComputedStyle(main);
     return {v,scrollers:sc,sub:sub?sub.className+':'+Math.round(sub.getBoundingClientRect().height):null,main:main?[main.id||main.className,Math.round(mr.left),Math.round(mr.top),Math.round(mr.width),main.clientWidth,ms.paddingTop,ms.overflowY,ms.scrollbarGutter]:null,docSW:document.documentElement.scrollWidth}; },v)));
  } } finally{ if(browser)await browser.close(); srv.close&&srv.close(); } })().catch(e=>{console.error(e);process.exit(1);});
