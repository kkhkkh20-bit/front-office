/* limits-ui-1212 captures: schedule "다가오는 마감", trade deadline chip, weekly talk chip, owner fund chip, at 1366x768 and 390px.
   Usage: node tools/capture-limits-1212.cjs [outDir]  (needs a built index.html; CHROMIUM_EXECUTABLE_PATH for the browser) */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..');
const out=path.resolve(process.argv[2]||path.join(root,'docs/claude/limits-ui-1212'));

function setup(){
  DEMO.on=false;
  withRng(1212,()=>{ buildWorld({lite:true}); claimTeam(0); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.menu=false;
  G.day=KD(7,12);
  const p=domestic(G.user).find(q=>!q.foreign); talk(p.id,'praise');
  grants().push({y:sponSeason(),d:G.day-10,amt:1000,ok:true,by:'gm',tid:G.user});
  window.__limP=p.id; render();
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
      const shots=[
        ['schedule',()=>A.calOpen(),'.lim-up'],
        ['trade',()=>A.go('trade:table'),'.dlb .lim-chip'],
        ['talk',()=>A.meetOpen('pl:'+window.__limP),'.mt-opts .lim-chip'],
        ['owner',()=>A.go('club:owner'),'.lim-chip'],
      ];
      for(const [name,go,sel] of shots){
        await page.evaluate(go); await page.waitForTimeout(400);
        const loc=page.locator(sel).first(); await loc.waitFor({state:'visible',timeout:8000});
        if(name==='schedule'){ const t=await page.locator('.lim-up').innerText(); assert(t.includes('트레이드 마감')&&/D-19/.test(t),'schedule list '+t); }
        if(name==='talk'){ const t=await page.locator('.mt-opts').innerText(); assert(/남은 0\/1 · 초기화/.test(t),'talk chip '+t); }
        const f=await frame(page); report.push({width,name,...f});
        if(width===390)assert(f.sw<=f.vw,`${name} horizontal overflow ${f.sw}>${f.vw}`);
        await page.screenshot({path:path.join(out,`${name}-${width}.png`)});
        if(name==='talk')await page.evaluate(()=>A.meetClose&&A.meetClose());
      }
      assert.deepEqual(errors,[],errors.join('\n'));
      await page.close();
    }
    console.log(JSON.stringify(report));
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
