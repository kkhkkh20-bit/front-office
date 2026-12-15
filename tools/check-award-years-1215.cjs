'use strict';
// bash build.sh && node tools/check-award-years-1215.cjs
// SAVE=path/to/long-21.json also exercises retained and retired players in a real career.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..');

async function initialize(p,career){
  await p.evaluate(async career=>{
    DEMO.on=false;
    if(career){
      G=await (await fetch('/__career.json')).json();
      migrateDraft();CUR_SLOT=1;SLOT_REV=0;SLOT_NEW=true;
    }else{
      FO_RNG=seededRand('award-years-1215');
      newGame(1);fdStart();fdAdvance(false);while(G.fd&&!G.fd.done)fdAdvance(true);
      hireMgr(G.mmarket[0].id,3);
      const pitcher=playersOf(G.user).find(p=>p.isP&&!p.prospect);
      G.awards={};
      // Leave one gap, so navigation must use the available years rather than subtracting one.
      for(const offset of [0,1,2,3,5,6,7,8]){
        const year=G.year-offset;
        const c={id:pitcher.id,name:pitcher.name,t:G.user,line:year+' 기록',w:3.2,s:12,v:38};
        G.awards[year]={cand:{gg:{P:[c]}},gg:{P:c},pend:{gg:offset===0}};
      }
    }
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;
    closeSheets();UI.it=UI.it||{};UI.it.mg_league_stat='gg';A.go('league:stat');
  },career);
}

async function checkYear(p,year,width){
  await p.waitForFunction(y=>document.querySelector('.gg-board h2')?.textContent.includes(String(y)),year);
  const state=await p.evaluate(year=>{
    const B=ggBoard(year),rows=B.flatMap(b=>b.cands);
    const root=document.querySelector('.gg-board');
    return {expected:rows.length,shown:root.querySelectorAll('.ggb-r').length,
      wins:rows.filter(r=>r.win).length,shownWins:root.querySelectorAll('.ggb-r.win').length,
      pending:!B[0].done,labels:[...root.querySelectorAll('.ggb-x')].map(x=>x.innerText),
      over:document.documentElement.scrollWidth>innerWidth+1||root.scrollWidth>root.clientWidth+1};
  },year);
  assert(state.expected>0);
  assert.equal(state.shown,state.expected);assert.equal(state.shownWins,state.wins);
  if(state.pending)assert(state.labels.every(s=>s.startsWith('WAR ')),'votes before the ceremony');
  assert.equal(state.over,false,'horizontal overflow '+width);
  const last=p.locator('.ggb-r').last();
  await last.scrollIntoViewIfNeeded();
  // A scroll and the new season can paint on separate frames.
  await p.waitForFunction(()=>{
    const el=[...document.querySelectorAll('.ggb-r')].at(-1);
    if(!el)return false;
    const r=el.getBoundingClientRect();
    return r.width>0&&r.height>0&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  },null,{timeout:5000});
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
    await initialize(p,!!save);
    const years=await p.evaluate(()=>ggBoardYears());
    assert(years.length>6,'use a career with more than six sets of candidates');
    // The default also offers in-season projections and years with only archived winners.
    const modern=p.locator('select[data-list-action="ggcYear"]');
    const switcher=p.locator('button[data-a="awardStyle"][data-v="ggList"]');
    await modern.waitFor();
    const available=await modern.evaluate(el=>[...el.options].map(o=>Number(o.value)));
    assert.deepEqual(available.filter(y=>years.includes(y)),years);
    await modern.selectOption(String(years.at(-1)));
    await p.locator('.ggc-person').first().waitFor();
    assert.equal(await modern.inputValue(),String(years.at(-1)));
    await switcher.tap();
    const picker=p.locator('select[data-a="ggYear"]');
    await checkYear(p,years.at(-1),1366);
    await picker.selectOption(String(years[0]));
    for(const [width,height] of [[1366,768],[390,844],[320,690],[1024,768]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(220);
      await p.evaluate(()=>{closeSheets();UI.ggY=null;UI.it.mg_league_stat='gg';A.go('league:stat');});
      const choices=await p.locator('[data-a="ggYear"] option,button[data-a="ggYear"]').evaluateAll(list=>list.map(x=>Number(x.value||x.dataset.v)));
      assert.deepEqual(choices,years,'inaccessible candidate years at '+width);
      await checkYear(p,years[0],width);
      await picker.selectOption(String(years.at(-1)));
      await checkYear(p,years.at(-1),width);
      const archived=await p.evaluate(()=>[...document.querySelectorAll('button.ggb-r')].find(el=>
        !G.players[el.dataset.v]&&G.arch?.[el.dataset.v])?.dataset.v);
      const first=archived?p.locator('button.ggb-r[data-v="'+archived+'"]').first():p.locator('button.ggb-r').first();
      const name=await first.locator('b').first().innerText();
      await first.tap();await p.locator('#sheet .sheet').first().waitFor();
      assert((await p.locator('#sheet').innerText()).includes(name),'wrong player from the oldest season');
      await p.evaluate(()=>closeSheets());
      await picker.selectOption(String(years[0]));await checkYear(p,years[0],width);
      console.log('PASS',width,years.length,'years, last row, oldest season and return',archived?'archive':'active');
    }
    if(!save){
      await p.evaluate(()=>{for(const y of ggBoardYears().slice(6))delete G.awards[y];render();});
      const chips=p.locator('button[data-a="ggYear"]');
      assert.equal(await chips.count(),6);
      await chips.last().tap();await checkYear(p,years[5],1024);
      await p.evaluate(()=>{for(const y of ggBoardYears().slice(1))delete G.awards[y];render();});
      assert.equal(await p.locator('[data-a="ggYear"]').count(),0);
      await checkYear(p,years[0],1024);
      await p.evaluate(()=>{G.awards={};render();});
      assert.match(await p.locator('#app').innerText(),/정규시즌이 끝나면 포지션별 후보/);
      await switcher.tap();await modern.waitFor();
      console.log('PASS six years, one year and no candidates');
    }
    assert.deepEqual(errors,[]);
  }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
