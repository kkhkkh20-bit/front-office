/* Run on the standalone build. Exercise the same controls by touch and keyboard. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const issues=[];
  for(const [width,height] of [[1366,768],[390,844],[320,667],[768,1024]]){
   const touch=width<1100;
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
   try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('https://**/*',r=>r.abort());
    await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    await p.evaluate(()=>{
     DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
     ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
     UI.title=false;G.day=KD(5,10);popInit();A.go('league:fanrank');
     window.mapSnapshot=()=>JSON.stringify([G.fmap,G.pop,G.teams.map(t=>[t.id,t.city,t.market])]);
     window.mapBefore=mapSnapshot();window.mapCalls=0;
     const next=window.R;window.R=(...args)=>{mapCalls++;return next(...args);};
    });
    const root=p.locator('main.content .fan-league');
    const pick=root.locator('select[data-a="fanMapT"]'),tiles=root.locator('button[data-a="fanMapR"]');
    const press=locator=>touch?locator.tap():locator.click();
    async function checkMap(years=false){
     const view=await p.evaluate(()=>{
      const host=document.querySelector('main.content .fan-league'),one=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)];
      const tid=+one('[data-a=fanMapT]').value,V=fmView(tid);
      const selected=all('button.fm-tile[aria-pressed=true]'),expected=UI.fanMapR||fmSido(team(tid).city);
      const n=v=>Math.round(v).toLocaleString('ko-KR'),pct=v=>(v*100).toFixed(v<.1?1:0)+'%';
      const zones=all('.fm-rank tbody tr'),cities=all('.fm-city tbody tr');
      const local=Object.entries(V.city).filter(([,x])=>x.sido===expected);
      return {
       over:document.scrollingElement.scrollWidth>innerWidth+1||document.scrollingElement.scrollHeight>innerHeight+1,
       selection:selected.length===1&&selected[0].dataset.v===expected&&one('.fm-rank tr.on')?.dataset.v===expected,
       total:one('.fm-sum b')?.textContent===n(V.tot)+'명',
       regions:zones.length===17&&all('button.fm-tile').length===17&&V.sido.length===17&&V.sido.every((x,i)=>{
        const row=zones[i],tile=all('button.fm-tile').find(b=>b.dataset.v===x.k);
        return row.dataset.v===x.k&&row.cells[2].textContent===n(x.v)&&row.cells[3].textContent===pct(x.v/(V.tot||1))&&tile?.querySelector('span')?.textContent===row.cells[3].textContent;
       }),
       cities:local.length===cities.length&&local.every(([name,x])=>cities.some(r=>r.cells[1].textContent===name&&r.cells[2].textContent===n(x.v))),
       prior:V.prev!=null&&one('.fm-sum').textContent.includes('전년 대비')&&one('.fm-rank thead tr').cells.length===5,
       calls:mapCalls,unchanged:mapBefore===mapSnapshot(),
      };
     });
     assert.deepEqual(view,{over:false,selection:true,total:true,regions:true,cities:true,prior:years,calls:0,unchanged:true});
    }
    const tab=root.locator('button[data-a="fanLeague"][data-v="map"]');
    await press(tab);await checkMap();
    const available=await pick.evaluate(el=>[...el.options].map(o=>o.value));
    const initial=await pick.inputValue(),start=available.indexOf(initial);
    assert.ok(start>=0&&start+2<available.length,'two more clubs expected');
    await pick.focus();
    if(touch){
     // iOS reopens the native picker on programmatic select focus.
     await pick.selectOption(available[start+1]);
     assert.equal(await pick.inputValue(),available[start+1]);
     assert.ok(await pick.evaluate(el=>document.activeElement!==el),'avoid reopening the touch picker');
    }else{
     await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');
     assert.equal(await pick.inputValue(),available[start+2],'consecutive arrow presses should keep selecting clubs');
     assert.ok(await pick.evaluate(el=>document.activeElement===el),'the desktop club selector keeps focus');
    }
    await checkMap();
    const other=await pick.evaluate(el=>[...el.options].find(q=>!q.selected).value);
    await pick.selectOption(other);assert.equal(await pick.inputValue(),other);await checkMap();
    const tile=tiles.nth(5),next=tiles.nth(6),region=await tile.getAttribute('data-v');
    await tile.focus();await p.keyboard.press('Enter');
    assert.equal(await tile.getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>document.activeElement?.dataset.v),region,'Enter must keep the selected region focused');
    await p.keyboard.press('Tab');
    assert.ok(await next.evaluate(e=>e===document.activeElement),'Tab must move to the next map region');
    // Recreate a fast second keyboard selection even on a heavily loaded runner.
    // Retain the actual preceding click signature, render number and coordinates.
    const nextRegion=await next.getAttribute('data-v');
    await p.evaluate(()=>{
     if(!UI._clk?.sig.startsWith('fanMapR|'))throw Error('expected first region click');
     UI._clk.t=performance.now();
    });
    await p.keyboard.press('Enter');
    assert.equal(await next.getAttribute('aria-pressed'),'true','quick second region must be activated');
    assert.equal(await p.evaluate(()=>UI.fanMapR),nextRegion);
    await checkMap();
    const row=root.locator('.fm-rank tbody tr:not(.on)').last(),target=await row.getAttribute('data-v');
    await press(row.locator('th'));assert.equal(await root.locator('.fm-rank tr.on').getAttribute('data-v'),target);
    await checkMap();
    await tab.focus();await p.keyboard.press('Enter');
    assert.ok(await tab.evaluate(e=>e===document.activeElement),'retain the active report button');
    await p.evaluate(()=>{
     // Same four championships as the regional map screenshot fixture.
     const X=G.user,R=G.teams.find(t=>t.id!==X).id;
     for(let i=0;i<4;i++){
      const y=G.year,ids=[X,...G.teams.map(t=>t.id).filter(tid=>tid!==X)];
      G.history.push({y,order:ids.map(tid=>({tid,w:72,l:72,t:0})),champ:X,runner:R});
      G.year++;popYear(y);
     }
     UI.fanMapT=X;UI.fanMapR=null;mapCalls=0;mapBefore=mapSnapshot();render();
    });
    await checkMap(true);
    // The top-level attendance report and its cumulative count share the action value "total".
    for(const label of ['관중 현황','경기당 평균','누적 관중']){
     const button=root.getByRole('button',{name:label,exact:true});
     await button.focus();await p.keyboard.press('Enter');
     assert.equal(await p.evaluate(()=>UI.fanLeague),await button.getAttribute('data-v'),label+' changed the actual report');
     assert.ok(await button.evaluate(e=>e===document.activeElement),label+' keeps its own focus');
    }
    const year=root.locator('select[data-a="fanLeagueYear"]');
    const prior=await year.evaluate(el=>el.options[1].value);
    await year.focus();await year.selectOption(prior);
    assert.equal(await year.inputValue(),prior);
    assert.equal(await year.evaluate(el=>document.activeElement===el),!touch);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'regional fan counts, club and year changes, row, focus and next tile');
   }catch(e){issues.push([width,e.message]);console.error('FAIL',width,e.stack);}
   finally{await ctx.close();}
  }
  assert.deepEqual(issues,[]);
 }finally{if(browser)await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
