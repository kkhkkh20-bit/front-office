/* ratings-1213 screenshots: player card (batter and pitcher, 능력 tab) at 1366x768 and 390x844. node tools/ratings-shots-1213.cjs index.html <outdir> */
const fs=require('node:fs'), path=require('node:path'); const {chromium}=require('playwright'); const {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,out]=process.argv.slice(2);
(async()=>{ fs.mkdirSync(out,{recursive:true}); const server=await startHtmlServer(file); const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'}); const errors=[], res={};
  try{ for(const [w,h] of [[1366,768],[390,844]]){ const page=await browser.newPage({viewport:{width:w,height:h}}); page.on('pageerror',e=>errors.push(e.message)); await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(()=>{ DEMO.on=false; FO_RNG=FrontOfficeCore.createSeededRandom(1213); newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
      if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; G.day=KD(6,1); UI.title=false; G.stops=[]; G.evs=[]; G.live=null; G.res=null;
      const ps=domestic(G.user).filter(p=>!p.ys); window.shB=ps.find(p=>!p.isP&&p.pos==='C')||ps.find(p=>!p.isP); window.shP=ps.find(p=>p.isP&&isSPr(p)); window.shB.name='아주 긴 이름을 가진 선수'; });
    for(const k of ['B','P']){ await page.evaluate(k=>{ closeSheets(); A.go('roster'); A.player(window['sh'+k].id); },k); await page.waitForTimeout(500);
      const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.scrollingElement.scrollHeight,ch:innerHeight,
        over:[...document.querySelectorAll('.pf-attribute-row')].filter(e=>e.scrollWidth>e.clientWidth+1).length, rows:document.querySelectorAll('.pf-attribute-row').length, groups:[...document.querySelectorAll('.pf-attribute-group h3')].map(e=>e.textContent)}));
      res[w+k]=m; await page.screenshot({path:path.join(out,`card-${k}-${w}.png`)});
      const g=page.locator('.pf-attributes').first(); if(await g.count())await g.screenshot({path:path.join(out,`attrs-${k}-${w}.png`)}); }
    await page.evaluate(()=>{ closeSheets(); A.go('roster'); A.player(window.shB.id); (G.cfg??={}).edrAck=true; A.edrPP(window.shB.id); UI.edrPP.tab='det'; ppDraw(); }); await page.waitForTimeout(300);
    res[w+'E']=await page.evaluate(()=>({rows:document.querySelectorAll('#edr-pp .pp-row').length,sw:document.documentElement.scrollWidth})); await page.screenshot({path:path.join(out,`editor-${w}.png`)});
    await page.close(); } }
  finally{ await browser.close(); server.close&&server.close(); }
  console.log(JSON.stringify({res,errors},null,1)); })();
