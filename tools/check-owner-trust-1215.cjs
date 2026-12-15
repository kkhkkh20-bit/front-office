/* Exercise owner warnings through the relationship page, person card and both club layouts.
   Use CHROMIUM_EXECUTABLE_PATH to select the installed Chromium. */
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [width,height] of [[1366,768],[390,844],[320,720]]){
      const mobile=width<800,errors=[];
      const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text().slice(0,180));});
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0&&typeof claimTeam==='function',null,{timeout:90000});
      await page.evaluate(()=>{
        withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(2);hireMgr(G.mmarket[0].id,3);});
        G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
        worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();render();
      });
      for(const [mode,notice] of [['current','20 미만이면 경질'],['legacy','12 미만이면 경질'],['new','창단 1년차 유예'],['debt','20 미만이면 경질'],['joined','시즌 종료 뒤 부임']]){
        const result=await page.evaluate(async mode=>{
          const t=team(G.user);
          G.gmJoin=mode==='joined'?{tid:t.id,y:G.year,psDone:true}:null;
          if(mode==='new'||mode==='debt')t.born=G.year;
          else delete t.born;
          t.cash=mode==='debt'?-1e8:1000;
          t.trust=30.8-24;
          t.ownerPlan={...t.ownerPlan,y:G.year,v:mode==='legacy'?1:2};
          G.trW=null;G.ownerLog=[{tid:t.id,ownerId:opOwnerId(t.id),m:2,d:G.day,mood:'관망',delta:0,trust:t.trust,txt:'월간 보고'}];
          const views=[];
          const snapshot=async name=>{
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
            const text=name==='card'?document.querySelector('#sheet').innerText+'\n'+(document.querySelector('#tipb.on')?.innerText||''):document.body.innerText;
            const root=document.documentElement;
            views.push({name,text:text.split('\n').filter(s=>/경질|신뢰|부임|유예|999999|0000001|6[.]8/.test(s)).join(' ').slice(0,800),
              dx:root.scrollWidth-innerWidth,dy:root.scrollHeight-innerHeight});
          };
          UI.it={...UI.it,relv:'map'};A.go('club:rel');await snapshot('relationships');
          A.person('own');
          document.querySelector('#sheet [data-a="psTab"][data-v="car"]')?.click();
          const help=document.querySelector('#sheet .ps-rel .hi-i');
          if(!help)throw Error('Missing owner relationship help');
          help.click();await snapshot('card');tipHide();closeSheets();
          A.go('club:owner');await snapshot('owner');
          return {views,trust:t.trust};
        },mode);
        assert.equal(result.trust,30.8-24);
        for(const view of result.views){
          const label=width+' '+mode+' '+JSON.stringify(view);
          assert.ok(view.text.includes(notice),label);
          assert.ok(!/999999|0000001/.test(view.text)&&view.text.includes('6.8'),label);
          if(mode==='joined'||mode==='new')assert.ok(!view.text.includes('미만이면 경질'),label);
          assert.ok(view.dx<=1&&(mobile||view.dy<=1),label);
        }
      }
      assert.deepEqual(errors,[]);console.log('PASS',width,'owner warnings, protected seasons, precision and layout');
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
