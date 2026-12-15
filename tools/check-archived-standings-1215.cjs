'use strict';
/* node tools/check-archived-standings-1215.cjs january.json.gz [more.json.gz ...]
   Use the first day of a season after at least one played season. A split
   year followed by expansion tests the archive separately from today's map. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

async function check(page,url,file){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/archive.json.gz',r=>r.fulfill({contentType:'application/gzip',path:file}));
  await page.goto(url,{timeout:120000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length,undefined,{timeout:120000});
  await page.evaluate(async()=>{
    DEMO.on=false;
    G=await new Response((await fetch('/archive.json.gz')).body.pipeThrough(new DecompressionStream('gzip'))).json();
    worldReset();UI.title=false;G.tut={done:true,step:99};G.medSet=true;G.live=null;G.stops=[];G.res=null;UI.wkres=null;
    A.go('home');uiSaveSync();
  });
  for(const width of [1366,390,320]){
    await page.setViewportSize({width,height:width===1366?768:width===390?844:740});
    await page.waitForFunction(w=>innerWidth===w&&!window.__readingRedraw&&window.__readingWidth===w,width);
    const info=await page.evaluate(()=>{
      const h=G.history.at(-1),{order,live,y}=standOrder(),ts=G.tsArch?.[y];
      if(live||!ts||!h?.ps||h.y!==G.year-1||h.y!==y)throw Error('Use the January save after a played season');
      const before=JSON.stringify([h,ts]);
      const fail=[],test=(value,...label)=>{if(!value)fail.push(label);};
      const split=!!h.ps.lg2, groups=h.ps.seedsL, seeds=split?groups.flat():h.order.slice(0,5).map(o=>o.tid);
      const open=key=>{UI.it={...UI.it,stand:key};A.go('league:stand');};
      open('tbl');
      const table=document.querySelector(fmOn()?'.fx-st':'.stt');
      const heading=table.closest('.card,.fx-reg'), hint=heading.querySelector('h2 [data-tip],header [data-tip]')?.dataset.tip;
      test(hint?.includes(h.order.length+'개 구단'),'wrong archived field size',hint);
      const bands=[...table.querySelectorAll('tbody .stz-l')].filter(x=>x.textContent.trim());
      const marked=bands.map(x=>+x.closest('tr').querySelector('[data-a="lteamGo"]').dataset.v);
      test(marked.length===seeds.length&&seeds.every(id=>marked.includes(id)),'wrong qualifiers',marked,seeds);
      if(split){
        test(hint?.includes('통합')&&!hint.includes('5위'),'stale rules',hint);
        test(!bands.some(x=>/^[KPJW]$/.test(x.textContent.trim())),'single-league round in a split year');
      }
      if(fmOn()){
        const ps=document.querySelector('.fx-ps');
        const names=[...ps.querySelectorAll('.fx-odd b')].map(x=>x.textContent.trim());
        for(const x of order)if(!h.order.some(o=>o.tid===x.tid)){
          test(!names.includes(tnick(x.tid)),'new club in last season gaps',x.tid);
        }
        if(split){
          test(!ps.textContent.includes('5위')&&!ps.querySelector('.psl-l'),'wrong postseason format');
          const ids=[...ps.querySelectorAll('[data-seed-team]')].map(x=>+x.dataset.seedTeam);
          test(ids.join()===seeds.join(),'wrong postseason order',ids);
          test(ps.querySelector('[data-a="homeChamp"]')?.dataset.v===String(y),'missing previous bracket');
          test(h.ps.lgN?.every(n=>ps.textContent.includes(n)),'wrong league names');
        }
      }
      open('full');
      const actual=document.querySelector('.sf-full');
      test(!!actual,'archived detail view not reachable');
      if(actual){
        const rows=[...actual.querySelectorAll('tbody tr')];
        test(rows.length===order.length,'details',rows.length);
        if(split)test(!actual.querySelector('tbody tr.cut')&&!actual.closest('.sf-card').textContent.includes('5위'),'single cutoff');
        for(const r of rows){
          const id=+r.querySelector('[data-a="lteamGo"]').dataset.v;
          const o=h.order.find(x=>x.tid===id), a=ts[id];
          const stats=[...r.cells].slice(7,14).map(x=>x.textContent.trim());
          if(!o){test(stats.every(v=>v==='-'),'invented newcomer stats',id,stats);continue;}
          const g=o.w+o.l+(o.t||0);
          test(stats[0]==='-'&&stats[1]==='-'&&stats[5]==='-'&&stats[6]==='-','current splits in history',id,stats);
          test(stats[2]===(a.rs/g).toFixed(1)&&stats[3]===(a.ra/g).toFixed(1)&&Number(stats[4])===a.rs-a.ra,'run totals',id,stats);
        }
      }
      test(document.documentElement.scrollWidth<=innerWidth+1,'page overflow');
      test(JSON.stringify([h,ts])===before,'visited archive changed');
      return {y,clubs:h.order.length,now:order.length,qualifiers:seeds.length,split,div:!!h.ps.dv,fail};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(info.fail,[]);
    if(width===1366&&info.split){
      await page.evaluate(()=>{UI.it.stand='tbl';A.go('league:stand');});
      await page.locator('.fx-ps [data-a="homeChamp"]').click();
      await page.waitForFunction(y=>UI.it.stand==='ps'&&UI.psY===y&&bkYearMenu().y===y,info.y,{timeout:8500});
    }
    console.log('PASS',width,info.y,info.clubs,'to',info.now,'clubs, qualifiers',info.qualifiers,'divisions',info.div);
  }
  assert.deepEqual(errors,[]);
}
(async()=>{
  assert.ok(process.argv[2],'Provide a compressed January save');
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
    for(const file of process.argv.slice(2)){
      const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
      try{await check(page,server.url,path.resolve(file));}
      finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
