'use strict';
// League-style protection on the overseas player sheet (contract card, 보호 row with a ? tip), 12-18.
// Build index.html first. Optional SHOT_DIR keeps the 1366x768 and 390px captures.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const path=require('node:path');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const errors=[],p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true});
  p.setDefaultTimeout(30000);
  try{
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await p.route('https://**/*',r=>r.abort());
    await p.goto(server.url,{timeout:120000});
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    await p.evaluate(()=>{
      DEMO.on=false;FO_RNG=seededRand('legend-league-1218');buildWorld({lite:true});claimTeam(6);
      ovlInit();wpsMigrate();ovsWorldStart();G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();UI.title=false;render();
    });
    for(const label of ['구단 상징','10-5 거부권','트레이드 거부 조항']){
      const name=await p.evaluate(label=>{
        const x=ovgmCompact().find(e=>ovlegTag(e)?.l===label&&ovPlayerData(e.i));
        if(!x)return null; UI.ptab='abil'; A.ovlPlayer(x.i); return x.n;
      },label);
      assert(name,'no player for '+label);
      for(const [w,h] of [[1366,768],[390,844]]){
        await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);
        const chip=p.locator('.ov-player-card .ov-leg',{hasText:label}).first();
        await chip.waitFor({state:'attached'});await chip.scrollIntoViewIfNeeded();
        assert(await chip.isVisible(),'chip visible '+label+' '+w);
        const tip=await p.locator('.ov-player-card .ov-leg + .hi-i').first().getAttribute('data-tip');
        assert(tip&&/일본 리그/.test(tip)&&/국내 리그/.test(tip)&&/미국 리그/.test(tip)&&!/KBO/.test(tip),'tip '+tip);
        const info=await p.evaluate(()=>({dx:document.scrollingElement.scrollWidth-innerWidth,dy:document.scrollingElement.scrollHeight-innerHeight}));
        console.log(label,w,name,JSON.stringify(info));
        assert(info.dx<=1,'horizontal overflow '+w);
        if(w===1366)assert(info.dy<2,'page scroll 1366');
        if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,`legend-1218-${label.replace(/\s/g,'')}-${w}.png`)});
      }
      await p.evaluate(()=>{ try{ A.closeSheet(); }catch(e){} });
    }
    assert.deepEqual(errors,[]);
    console.log('PASS legend league player sheet');
  }finally{await b.close();await server.close?.();}
})().catch(e=>{console.error(e);process.exit(1);});
