'use strict';
// node tools/check-postseason-career-1215.cjs <long-N.json> [more snapshots...]
// Use a two-league career after a single-league era. A current playoff save with retained
// games also exercises the box-score buttons. Each input is opened in an isolated context.
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

async function enter(page,mobile,save,url){
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/__career.json',r=>r.fulfill({contentType:'application/json',path:save}));
  await page.goto(url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&typeof newGame==='function');
  const meta=await page.evaluate(async()=>{
    DEMO.on=false;G=await (await fetch('/__career.json')).json();migrateDraft();
    CUR_SLOT=1;SLOT_REV=0;SLOT_NEW=true;G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
    UI.title=false;UI.patchClosed=true;UI.trimHidden=true;closeSheets();render();
    UI.it={...UI.it,stand:'tbl'};A.go('league:stand');
    // The initial championship (e.g. 2025) may be derived from the pre-career table.
    const past=histList().filter(t=>t.ps?.ks);
    if(G.last?.ps?.ks&&!past.some(t=>t.y===G.last.y))past.push(G.last);
    past.sort((a,b)=>a.y-b.y);
    const years=past.filter(t=>t.ps.lg2).map(t=>t.y);
    const previous=past.filter(t=>!t.ps.lg2).at(-1)?.y;
    const current=G.ps?psYearOf(G.ps):G.year;
    const phase=G.ps?(G.ps.done?'complete':'playing'):standOrder().live?'regular':'preseason';
    const records=[];
    if(G.ps?.lg2){
      for(const [i,g] of G.games.entries()){
        if(!(g.kind||'').includes('차전')||g.season!=null&&g.season!==current)continue;
        records.push({i,date:dstr(g.day),kind:g.kind,result:tname(g.away)+' '+g.as+' : '+g.hs+' '+tname(g.home)});
      }
    }
    return {years,previous,current,phase,records,options:[...new Set([...past.map(t=>t.y),current])].sort((a,b)=>a-b)};
  });
  assert(meta.previous&&meta.years.length,'Expected both single- and two-league history');
  const tab=page.locator('[data-v="stand:ps"]:visible,[data-v="league|stand|itab|stand:ps"]:visible').first();
  if(!await tab.count()){
    const trigger=page.locator('.sec-row button.has-menu:visible').filter({hasText:/^순위/}).locator('.sec-dd').first();
    if(mobile)await trigger.tap();
    else{
      await trigger.hover();
      try{await tab.waitFor({state:'visible',timeout:1500});}catch{await trigger.click();}
    }
  }
  await tab.waitFor({state:'visible',timeout:10000});
  if(mobile)await tab.tap();else await tab.click();
  await page.locator('.psl2 .pt-c').first().waitFor({state:'visible'});
  return meta;
}

async function checkHistory(page,years){
  const audit=await page.evaluate(years=>{
    let series=0,games=0,ties=0,advantages=0;
    for(const y of years){
      const h=G.history.find(t=>t.y===y),r=h.ps,D=psLg2Data(y);
      const order=r.dv?['dw1','dw2','dw3','dw4','lc0','lc1','ks']:['cs1','cs1b','cs2','cs2b','ks'];
      for(const k of order){
        const S=psl2S(D,k),O=r[k],log=r.days?.[k];series++;
        const check=(ok,field)=>{if(!ok)throw Error(y+' '+k+' '+field);};
        check(O&&S.win===O[0]&&[S.a,S.b].includes(O[0])&&[S.a,S.b].includes(O[1]),'teams');
        const bonus=/^cs2/.test(k)?r.seedsL[k==='cs2'?0:1][0]:null;
        if(bonus!=null)advantages++;
        check(S.adv===bonus,'advantage');
        if(!log?.d)continue;
        check(S.games?.length===log.d.length,'game count');
        const wins={[S.a]:0,[S.b]:0};
        for(const [i,g]of S.games.entries()){
          games++;
          const home=log.h[i],away=home===S.a?S.b:S.a,p=log.p?.[i];
          check(g.st==='past'&&g.d===log.d[i]&&g.h===home,'date or home club '+i);
          if(p){
            const win=p[0]>p[1]?home:p[1]>p[0]?away:null;
            if(win==null)ties++;else wins[win]++;
            check(g.w===win&&g.p?.[0]===p[0]&&g.p?.[1]===p[1],'score '+i);
          }
          if(g.u>=0){
            const box=G.games[g.u];
            check(box&&box.day===g.d&&box.home===home&&box.away===away,'box score '+i);
          }
        }
        if(log.d.every((_,i)=>log.p?.[i]))check(S.wa===wins[S.a]&&S.wb===wins[S.b],'win count');
      }
      if(h.champ!==psl2S(D,'ks').win)throw Error('Champion '+y);
    }
    return {series,games,ties,advantages};
  },years);
  assert(audit.series>=years.length*5);
  return audit;
}

async function checkBoxes(page,records,hit){
  const ids=await page.locator('button.pt-g.past').evaluateAll(bs=>bs.map(b=>+b.dataset.v).sort((a,b)=>a-b));
  assert.deepEqual(ids,records.map(r=>r.i));
  const sheet=page.getByRole('region',{name:'경기 기록',exact:true});
  for(const {i,date,kind,result} of records){
    await hit(page.locator('button.pt-g.past[data-v="'+i+'"]'));
    await sheet.waitFor({state:'visible'});
    const text=await sheet.locator('.sheet-head').innerText();
    for(const s of [date,kind,result])assert(text.includes(s),text+' / '+s);
    assert.equal(await page.evaluate(()=>UI.game),i);
    await hit(page.locator('[data-a="detailBack"]:visible,[data-a="fmBack"]:visible').first());
    await sheet.waitFor({state:'hidden'});
  }
  if(!ids.length)return;
  // Simulate a paused broadcast of the newest retained game, including index zero.
  const hidden=await page.evaluate(idx=>{
    const old=G.live;
    try{
      G.live={i:idx,upto:0};
      const box=G.games[idx];
      if(spoilG()!==box)throw Error('Expected a held result');
      const D=psLg2Data(psYearOf(G.ps)),key=psl2HidK(D),order=psl2Order(D);
      if(!order.includes(key))throw Error('Hidden round missing');
      const game=psl2S(D,key).games.find(g=>g.d===box.day&&g.h===box.home);
      const body=document.createElement('div');body.innerHTML=psBracket();
      return game?.st==='hid'&&game.u===-1&&game.p==null&&
        !body.querySelector('.pt-champ,[data-a="openGame"][data-v="'+idx+'"]')&&
        order.slice(order.indexOf(key)).every(k=>psl2S(D,k).win==null);
    }finally{if(old===undefined)delete G.live;else G.live=old;}
  },ids[0]);
  assert(hidden,'Unseen result, link or later winner exposed');
}

async function checkPage(page,save,url,mobile){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(90000);
  const meta=await enter(page,mobile,save,url);
  page.setDefaultTimeout(15000);
  const hit=target=>mobile?target.tap():target.click();
  const select=async year=>{
    const options=page.locator('[data-k="psY"]');
    const choices=()=>options.evaluateAll(bs=>bs.map(b=>+b.dataset.v));
    assert.deepEqual(await choices(),meta.options,'Year option missing or duplicated');
    await hit(page.locator('[data-k="psY"][data-v="'+year+'"]'));
    await page.waitForFunction(y=>UI.psY===y,year);
    assert.deepEqual(await choices(),meta.options,'Lost an option after selecting '+year);
    assert.equal(await page.locator('[data-k="psY"].on').getAttribute('data-v'),String(year));
  };
  const verify=async (year,archive=false)=>{
    const state=await page.evaluate(y=>{
      const root=document.querySelector('.psl2'),cards=[...root.querySelectorAll('.pt-c')];
      const fits=e=>e.scrollWidth<=e.clientWidth+2;
      const ok=cards.every(e=>fits(e)&&e.getBoundingClientRect().left>=-1&&e.getBoundingClientRect().right<=innerWidth+1);
      return {title:root.querySelector('h2').innerText,expected:psLg2Data(y).dv?7:5,count:cards.length,
        champ:!!root.querySelector('.pt-champ'),fit:fits(document.documentElement)&&fits(root)&&ok&&
        [...root.querySelectorAll('.pt-rule,.pt-g,.pt-g em,.pt-c header,.pt-champ,.pt-cht')].every(e=>!e.clientWidth||fits(e))};
    },year);
    assert(state.title.includes(String(year))&&state.fit,'Year or layout '+year);
    assert.equal(state.count,state.expected);if(archive)assert(state.champ);
  };
  const stats=await checkHistory(page,meta.years);
  await select(meta.years.at(-1));await verify(meta.years.at(-1),true);
  await select(meta.previous);assert.equal(await page.locator('.psl2').count(),0);
  await select(meta.current);await verify(meta.current,meta.phase==='complete');
  if(meta.phase==='preseason'){
    assert((await page.locator('.pt-sub').innerText()).includes('지난 시즌 정규시즌 순위 기준 예상 대진'));
  }
  await checkBoxes(page,meta.records,hit);
  await select(meta.years[0]);await verify(meta.years[0],true);
  assert.deepEqual(errors,[]);
  console.log('PASS',page.viewportSize().width,meta.current,meta.phase,meta.years.length,'seasons',JSON.stringify(stats),meta.records.length,'boxes');
}

(async()=>{
  const files=process.argv.slice(2);
  assert(files.length,'Pass one or more mixed-format career snapshots');
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const file of files)for(const [width,height] of [[1366,768],[390,844]]){
      const mobile=width<800;
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
      try{await checkPage(page,path.resolve(file),server.url,mobile);}
      finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
