'use strict';
/* node tools/check-expansion-standings-1215.cjs <preseason.json.gz>
   Use January after expansion, with a club that faces a newcomer this year. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

async function check(page,url,file,width){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/expansion.json.gz',r=>r.fulfill({contentType:'application/gzip',path:file}));
  await page.goto(url,{timeout:120000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length,undefined,{timeout:120000});
  const results=await page.evaluate(async()=>{
    DEMO.on=false;
    const response=await fetch('/expansion.json.gz');
    G=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
    worldReset();UI.title=false;G.tut={done:true,step:99};G.medSet=true;G.live=null;G.stops=[];G.res=null;UI.wkres=null;
    A.go('home');uiSaveSync();UI.it={...UI.it,stand:'tbl'};A.go('league:stand');
    const h=G.history.at(-1),stand=standOrder(),{order,live,y}=stand;
    if(live||G.unemp||!h?.order||h.y!==G.year-1)throw Error('Use the January checkpoint of an employed GM');
    const ids=h.order.map(x=>x.tid??x), added=G.teams.filter(t=>!ids.includes(t.id)&&!(t.born>G.year)).map(t=>t.id);
    if(!added.length)throw Error('No new clubs at this checkpoint');
    const before=JSON.stringify(h.order);
    const parse=html=>{const el=document.createElement('div');el.innerHTML=html;return el;};
    const tables={
      standings:[document.querySelector(fmOn()?'.fx-st':'.stt'),fmOn()?1:0,fmOn()?8:4],
      detail:[parse(standFull(order,live,y)),0,6],
      inbox:[parse(ibdStand()),0,5]
      /* trade:raceCard removed with the unreachable 리그 판도 card (two-league plan stage 8) */
    };
    const failures=[];
    for(const [name,[el,place,gap]] of Object.entries(tables)){
      const rows=[...(el?.querySelectorAll('tbody tr')||[])];
      if(rows.length!==ids.length+added.length)failures.push([name,'rows',rows.length]);
      for(const [i,r] of rows.entries()){
        const td=[...r.children].map(x=>x.textContent.trim());
        const pos=r.querySelector('.ticker')?.textContent||td[place];
        const want=i<ids.length?String(i+1):'-';
        const tid=i<ids.length?ids[i]:added[i-ids.length];
        const link=r.querySelector('[data-a="lteamGo"]');
        if((link?+link.dataset.v!==tid:!r.textContent.includes(tnick(tid)))||pos!==want||want==='-'&&td[gap]!=='-'){
          failures.push([name,i,tid,want,pos,td[gap]]);
        }
      }
    }
    let scheduled=0;
    if(fmOn()){
      const dates=parse(calFM()).querySelectorAll('tr[data-a="calDay"]');
      for(const row of dates){
        const games=calGames(+row.dataset.v);
        if(!games.length||!games.every(g=>added.includes(g.op)))continue;
        scheduled++;
        if(/\d+위/.test(row.children[4].textContent))failures.push(['calendar',row.dataset.v,row.children[4].textContent]);
      }
      if(!scheduled)failures.push(['no calendar rows against new clubs']);
    }
    if(before!==JSON.stringify(h.order))failures.push(['archive mutated']);
    if(document.documentElement.scrollWidth>innerWidth+1)failures.push(['horizontal overflow']);
    return {year:y,old:ids.length,added,scheduled,failures};
  });
  assert.deepEqual(errors,[]);
  assert.deepEqual(results.failures,[]);
  console.log('PASS',width,results.year,results.old,'ranked,',results.added.length,'unranked,',results.scheduled,'schedule rows');
}

(async()=>{
  assert.ok(process.argv[2],'Provide a compressed January expansion snapshot');
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
    for(const [width,height]of [[1366,768],[390,844],[320,740]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<700,isMobile:width<700});
      try{await check(page,server.url,path.resolve(process.argv[2]),width);}
      finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
