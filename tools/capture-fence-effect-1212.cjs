/* fence-effect-1212 captures: stadium "담장 공사" box with the expected-effect preview (LF pulled in 3m), at 1366x768 and 390px.
   Usage: node tools/capture-fence-effect-1212.cjs [outDir]  (needs a built index.html; CHROMIUM_EXECUTABLE_PATH for the browser)
   The world is a lite build with synthetic 1군 season lines (layout check only; numbers come from the real records in a played save). */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..');
const out=path.resolve(process.argv[2]||path.join(root,'docs/claude/fence-effect-1212'));
function setup(){
  DEMO.on=false;
  withRng(1212,()=>{ buildWorld({lite:true}); claimTeam(0); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.menu=false;
  G.day=KD(11,5); let i=0;
  for(const p of Object.values(G.players)){ if(p.team==null)continue; i++; const h=lineFor(p,G.year,p.team,'1군');
    if(p.isP)Object.assign(h,{g:30,gs:p.team===0&&i%3===0?20:6,bf:300+i%200,outs:240+i%150,hr:6+i%9,er:30});
    else Object.assign(h,{g:110,pa:380+i%170,ab:340+i%150,h:90+i%40,d:18,tr:2,hr:(p.bt==='좌'?6:14)+i%11,so:70,sf:3,r:45+i%20,bb:30}); }
  UI.fenceD={lf:-3}; render();
}
async function frame(page){ return page.evaluate(()=>({vw:innerWidth,sw:document.documentElement.scrollWidth,vh:innerHeight,sh:document.documentElement.scrollHeight})); }
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
    const report=[];
    for(const [width,height] of [[1366,768],[390,844]]){
      const errors=[],page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(setup);
      await page.evaluate(()=>A.go('club:stad')); await page.waitForTimeout(500);
      const box=page.locator('.fence-box').first(); await box.waitFor({state:'visible',timeout:8000});
      const t=await box.innerText(); assert(/예상 효과\(한 시즌\)/.test(t)&&/승/.test(t)&&/담장을/.test(t),'effect text '+t.slice(0,300));
      await page.locator('.fence-why').first().evaluate(e=>e.scrollIntoView({block:'end'})); await page.waitForTimeout(200);
      const f=await frame(page); report.push({width,...f,text:(await page.locator('.fence-eff').allInnerTexts())});
      if(width===390)assert(f.sw<=f.vw,`horizontal overflow ${f.sw}>${f.vw}`); else assert(f.sh<=f.vh,`PC page scroll ${f.sh}>${f.vh}`);
      await page.screenshot({path:path.join(out,`fence-${width}.png`)});
      assert.deepEqual(errors,[],errors.join('\n'));
      await page.close();
    }
    console.log(JSON.stringify(report,null,1));
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
