'use strict';
// bash build.sh && node tools/check-overseas-years-1215.cjs
// Set SAVE to a long-career JSON with more than five retained seasons in each league.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..');

async function initialize(p,career){
  return p.evaluate(async career=>{
    DEMO.on=false;
    if(career){
      G=await (await fetch('/__career.json')).json();
      migrateDraft();CUR_SLOT=1;SLOT_REV=0;SLOT_NEW=true;
    }else{
      FO_RNG=seededRand('overseas-years-1215');
      newGame(1);fdStart();fdAdvance(false);while(G.fd&&!G.fd.done)fdAdvance(true);
      hireMgr(G.mmarket[0].id,3);ovlInit();
      for(const lg of OVL_LGS){
        const L=G.ovl[lg],last=L.h[0];
        // Include a gap. The year picker must list only retained seasons.
        L.h=Array.from({length:OVL_KEEP},(_,i)=>({...structuredClone(last),y:G.year-1-i-(i>=4?1:0)}));
      }
    }
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;
    closeSheets();UI.it={...UI.it,ovlv:'stand',ovlh:'stand',ovls:'MLB'};A.go('league:ovs');
    return OVL_LGS.map(lg=>({lg,years:ovlYears(lg)}));
  },career);
}
async function verifyTable(p,lg,y,focus){
  const got=await p.evaluate(({lg,y})=>{
    const table=ovlTable(lg,y),rows=Array.from(document.querySelectorAll('.ovh-sg tbody tr'));
    const active=document.querySelector('[data-a="itab"].on[data-v^="ovly'+lg+':"],select[data-a="secsel"] option:checked[value^="itab|ovly'+lg+':"]');
    const key=r=>r.querySelector('[data-a="ovlClub"]')?.dataset.v;
    return {active:active?.dataset.v||active?.value.slice(5),focus:rows.filter(r=>r.classList.contains('hl')).map(key),
      expected:table.div.flatMap(d=>d.L.map(r=>[lg+':'+r.i+':'+y,r.w,r.l])),
      actual:rows.map(r=>[key(r),+r.cells[3].innerText,+r.cells[4].innerText]),
      overflow:document.documentElement.scrollWidth>innerWidth+1};
  },{lg,y});
  assert.equal(got.active,'ovly'+lg+':'+y,'standings year after navigation');
  assert.deepEqual(got.actual,got.expected);
  if(focus)assert.deepEqual(got.focus,[focus]);
  assert.equal(got.overflow,false,'page width');
}
async function clubRoute(p,lg,y){
  await p.evaluate(()=>A.ovGo('h:hist'));
  const link=p.locator('main.content [data-a="ovlClub"][data-v^="'+lg+':"][data-v$=":'+y+'"]').first();
  const key=await link.getAttribute('data-v');
  await link.click();
  await p.locator('nav.club-page-tabs [data-a="ovClubTab"][data-v="rec"]:visible').first().click();
  const back=p.locator('[data-a="ovlTeam"][data-v="'+key+'"]:visible').first();
  await back.click();
  await verifyTable(p,lg,y,key);
}

(async()=>{
  const server=await startHtmlServer(path.join(root,'index.html'));
  let b;
  try{
    b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());
    const save=process.env.SAVE;
    if(save)await p.route('**/__career.json',r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(save)}));
    await p.goto(server.url,{timeout:120000});
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    const leagues=await initialize(p,!!save);
    for(const [width,height] of [[1366,768],[390,844],[320,690],[1024,768]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(220);
      for(const {lg,years} of leagues){
        assert(years.length>5,'use a longer save');
        await p.evaluate(lg=>{closeSheets();UI.it.ovlv='stand';UI.it.ovlh='stand';UI.it.ovls=lg;delete UI.it['ovly'+lg];A.go('league:ovs');render();},lg);
        const buttons=p.locator('button[data-a="itab"][data-v^="ovly'+lg+':"]');
        const select=p.locator('select[data-a="secsel"]:has(option[value^="itab|ovly'+lg+':"])');
        const choices=(await select.count())?select.locator('option'):buttons;
        const visible=await choices.evaluateAll(list=>list.map(el=>Number((el.dataset.v||el.value).split(':')[1])));
        const pick=async y=>{
          if(await select.count())await select.selectOption('itab|ovly'+lg+':'+y);
          else await buttons.filter({hasText:String(y)}).click();
          await verifyTable(p,lg,y);
        };
        if(lg==='MLB')await clubRoute(p,lg,years.at(-1));
        assert.deepEqual(visible,years,'retained years at '+width+' '+lg);
        if(lg==='MLB')await pick(years[0]);
        await pick(years.at(-1));await pick(years[0]);
      }
      console.log(width,leagues.length,'leagues, oldest/current standings and club return OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

