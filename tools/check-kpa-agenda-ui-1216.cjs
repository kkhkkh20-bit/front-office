/* 12-16 KPA agenda (posting service, Asia quota): the association panel shows both items, the Asia-quota level and the
   agreed rules at 1366x768 and 390px, with no page scroll on PC and no horizontal overflow on phones.
   Usage: bash build.sh && CHROMIUM_EXECUTABLE_PATH=... node tools/check-kpa-agenda-ui-1216.cjs [outDir] */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..');
const out=path.resolve(process.argv[2]||path.join(root,'docs/claude/kpa-agenda-1216'));

function setup(){
  DEMO.on=false;
  withRng(1216,()=>{ buildWorld({lite:true}); claimTeam(0); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.menu=false;
  G.day=KD(7,1); kpaDaily(G.day);
  const S=G.kpa; S.postCut={from:G.year+2,y:G.year}; S.aqLv={[G.year+2]:-1};
  S.agenda=[{k:'aq',y:G.year},{k:'minSal',y:G.year},{k:'rest',y:G.year}]; S.fails.aq=1;
  render(); A.go('league:assoc');
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
    for(const [width,height] of [[1366,768],[390,844]]){
      const errors=[],page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(setup);
      await page.evaluate(()=>A.itab('mg_league_assoc:kpa'));
      const panel=page.locator('.kpa-grid'); await panel.waitFor({state:'visible'});
      await page.waitForTimeout(600); const box=page.locator('.kpa-grid .kpa-box',{hasText:'안건과 협상'}); await box.waitFor({state:'visible'});
      const txt=await box.innerText();
      for(const s of ['아시아 쿼터 축소·동결','구단 측은 확대 요구','포스팅 자격 7년 → 6년','아시아 쿼터:','1번 무산'])assert(txt.includes(s),s+' · '+txt.slice(0,300));
      const frame=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
      assert(frame.sw<=width,'Horizontal overflow '+frame.sw);
      if(width===1366)assert(frame.sh<=height,'Desktop page scroll '+frame.sh);
      assert.deepEqual(errors,[]);
      await page.screenshot({path:path.join(out,'kpa-agenda-'+width+'.png')});
      await box.screenshot({path:path.join(out,'kpa-agenda-box-'+width+'.png')});
      console.log('PASS '+width+'x'+height+' · KPA agenda: posting and Asia quota');
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
