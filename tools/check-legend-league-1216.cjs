'use strict';
// League-style franchise protection chips on the overseas GM trade screen.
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
    for(const [lg,label] of [['MLB','10-5 거부권'],['NPB','구단 상징']]){ /* 12-18 labels */
      const ok=await p.evaluate(([lg,label])=>{
        DEMO.on=false;FO_RNG=seededRand('legend-league');buildWorld({lite:true});claimTeam(6);
        ovlInit();wpsMigrate();ovsWorldStart();G.gmP={name:'김해외',age:40,y0:G.year,bg:'corp'};
        G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();UI.title=false;
        if(ovgmTake(lg,0))return 'take';
        const all=ovgmCompact(),ready=e=>ovgmTradeReady(e,lg);
        const x=all.find(e=>e.lg===lg&&e.c!==0&&ready(e)&&ovlegTag(e)?.l===label&&all.some(a=>a.lg===lg&&a.c===0&&ready(a)&&ovrRole(a)===ovrRole(e)));
        if(!x)return 'none';
        const g=all.find(a=>a.lg===lg&&a.c===0&&ready(a)&&ovrRole(a)===ovrRole(x));
        UI.ovgmTradeDraft={lg,c:0,other:x.c,give:[g.i],get:[x.i]};UI.ovgmTrading='custom';
        A.ovgmOpen(lg+':0');A.ovgmTask('trade');return x.n;
      },[lg,label]);
      assert(ok&&ok!=='take'&&ok!=='none',lg+' setup '+ok);
      for(const [w,h] of [[1366,768],[390,844]]){
        await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);
        const chip=p.locator('.ovgm .pill.warn',{hasText:label}).first();
        await chip.waitFor({state:'visible'});await chip.scrollIntoViewIfNeeded();
        const tip=await p.locator('.ovgm .pill.warn + .hq').first().getAttribute('data-tip');
        assert(tip&&tip.length>20,'tip');
        const info=await p.evaluate(()=>({dx:document.scrollingElement.scrollWidth-innerWidth,dy:document.scrollingElement.scrollHeight-innerHeight,why:document.querySelector('.ovgm-urgent b')?.innerText||''}));
        console.log(lg,w,label,JSON.stringify(info));
        assert(info.dx<=1,'horizontal overflow '+w);
        if(w===1366)assert(info.dy<2,'page scroll 1366');
        if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,`legend-${lg}-${w}.png`)});
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS legend league chips');
  }finally{await b.close();await server.close?.();}
})().catch(e=>{console.error(e);process.exit(1);});
