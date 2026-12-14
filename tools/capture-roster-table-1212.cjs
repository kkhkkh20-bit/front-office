/* Before/after screenshots for the 12-12 roster table fix (sticky name column, group rows, compact 현재).
   node tools/capture-roster-table-1212.cjs <index.html> <out dir> <tag>
   For each viewport: roster list (batters, pitchers) at scroll 0 and scrolled right; also the public roster of another club. */
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir,tag]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},w640:{width:640,height:900},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user);
  /* screenshot only: give every 3rd player a year-change badge so the compact 현재 cell is visible (the seeded world has none on day 5) */
  const yd=yrDelta; yrDelta=p=>p&&p.id%3===0?{x:p.id%2?2:-1,from:G.day-365,o:50,n:52}:yd(p);
  UI.tab='home'; render();
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe});
  try{
    for(const dev of Object.keys(VIEW)){
      const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot);
      for(const pit of [false,true]){
        await page.evaluate(pit=>{ closeSheets(); A.go('roster'); UI.rpit=pit; },pit); await wait(300);
        if(pit)await page.evaluate(()=>{ const b=[...document.querySelectorAll('.roster-page button,.roster-page [role=tab]')].find(b=>/^투수/.test(b.textContent.trim())); if(b)b.click(); }); await wait(400);
        const nm=`${dev}-${pit?'pit':'bat'}`;
        fs.writeFileSync(path.join(outDir,`${nm}-0-${tag}.png`),await page.screenshot());
        const info=await page.evaluate(()=>{ let tw=document.querySelector('.roster-list .tw'); if(!tw)return null; const r=[tw.scrollWidth,tw.clientWidth]; for(let e=tw;e&&e!==document.body;e=e.parentElement){ if(e.scrollWidth>e.clientWidth+2){ e.scrollLeft=170; if(e.scrollLeft>0){ r.push(e.className.split(' ')[0]+':'+e.scrollLeft); break; } } } return r; /* overflow-x hidden boxes still move by script, like the owner's text-drag */ });
        await wait(200);
        fs.writeFileSync(path.join(outDir,`${nm}-R-${tag}.png`),await page.screenshot());
        if(phone){ /* phone column pager: next group (추이 = 현재 with change badge) */
          await page.evaluate(()=>{ const b=document.querySelectorAll('.roster-list .twpg button'); if(b[1])b[1].click(); }); await wait(300);
          fs.writeFileSync(path.join(outDir,`${nm}-P2-${tag}.png`),await page.screenshot()); }
        const sw=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
        const curW=await page.evaluate(()=>{ const th=document.querySelector('.roster-list .rt th.rtc-cur'); return th?Math.round(th.getBoundingClientRect().width):null; });
        console.log(nm,'tw',info&&info.join('/'),'page',sw.join('x'),'curW',curW);
      }
      await page.close();
    }
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
