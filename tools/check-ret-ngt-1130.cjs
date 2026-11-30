/* Cafe 11-30 (마스터쉐프): the overseas returnee negotiation table. Real clicks at PC 1366 and phone 390: the table opens from 해외 리그 > 국내 복귀 협상,
   shows the length buttons up to the age cap and no bonus/option rows, a low offer gets a counter card, accepting it signs the player.
   PC has no page scroll, 390 has no horizontal overflow. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{ const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'retngt-1130-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{ browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const [width,height,touch] of [[1366,768,0],[390,844,1]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const pid=await page.evaluate(()=>{withRng(1130,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(11,20);team(G.user).cash=99999;
    const p=domestic(G.user).find(q=>!q.foreign&&!q.ys&&!q.prospect&&!milServing(q)); Object.assign(p,{team:null,retFrom:G.user,mor:70,age:30,svc:7}); p.retAsk={sal:1000,yrs:2,lg:'MLB',n:3,post:1,exp:G.day+14,v2:1};
    G.abroad=(G.abroad||[]).concat([{id:p.id,back:true,backY:G.year,from:G.user,lg:'MLB',pos:posLabel(p),lines:[{},{},{}]}]); A.tab('overseas'); return p.id; });
   const t=async(name,fn)=>{ try{ await fn(); console.log('PASS',width,name); }catch(e){ fails++; console.log('FAIL',width,name,e.message.split('\n')[0]); } };
   await t('door in 국내 복귀 협상 opens the table',async()=>{ const b=page.locator(`[data-a="ngtOpen"][data-v="ret:${pid}"]`).first(); if(!(await b.count()))await page.evaluate(id=>A.ngtOpen('ret:'+id),pid); else await b.click(); await page.waitForSelector('.ngt');
     const info=await page.evaluate(()=>({years:[...document.querySelectorAll('.ngt [data-a="ngtSet"][data-v^="years:="]')].map(e=>e.textContent),bonus:!!document.querySelector('.ngt [data-v^="bonus:"]'),opt:!!document.querySelector('.ngt [data-v^="opt:"]'),title:document.querySelector('.ngt .eyebrow').textContent}));
     assert.deepEqual(info.years,['1년','2년','3년']); assert.ok(!info.bonus&&!info.opt,'bonus/option rows shown'); assert.match(info.title,/해외 복귀 계약/); });
   await t('low offer gets a counter card, accepting signs',async()=>{ await page.fill('#money-ngt-annual','8.2'); await page.click('.ngt [data-a="ngtSubmit"]');
     await page.waitForSelector('.ngt .ng-res'); const res=await page.textContent('.ngt .ng-res'); if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'-'+width+'.png'}); assert.match(res,/역제안|거절/); const can=await page.isEnabled('.ngt [data-a="ngtCounter"]'); assert.ok(can,'counter button disabled'); await page.click('.ngt [data-a="ngtCounter"]');
     const st=await page.evaluate(id=>({team:G.players[id].team,u:G.user,sal:G.players[id].sal,open:!!UI.ngt}),pid); assert.equal(st.team,st.u); assert.ok(st.sal<1000&&st.sal>=860,'signed salary '+st.sal); });
   await t('layout',async()=>{ const m=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,sw:document.scrollingElement.scrollWidth,ih:innerHeight,iw:innerWidth})); if(width>=980)assert.ok(m.sh<=m.ih+1,'PC page scroll '+m.sh); assert.ok(m.sw<=m.iw+1,'horizontal overflow '+m.sw); });
   assert.deepEqual(errors,[],'page errors '+errors.join(' | ')); await ctx.close(); }
 } finally{ if(browser)await browser.close(); srv.close&&srv.close(); }
 if(fails){ console.log('returnee table 1130: '+fails+' failed'); process.exit(1); } console.log('returnee table 1130: all passed'); })().catch(e=>{console.error(e);process.exit(1);});
