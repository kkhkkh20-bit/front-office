/* cafe 464 (postseason entry per series): the roster entry tab says whether postseason entry changes are open (before a series) or locked (during a series),
   and a call-up request during a series answers with the lock reason. Real game state, 1366 and 390 (PC no page scroll, phone no horizontal overflow). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ps-entry-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:120000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
  await page.evaluate(()=>{withRng(464,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;worldReset();UI.title=false;closeSheets();
   G.noRain=true; G.day=KD(10,20); G.cal.end=G.day-2; G.entryY=G.year; for(const t of G.teams)setEntry(t.id); const op=G.teams.find(t=>t.id!==G.user).id;
   G.ps={y:G.year,seeds:[G.user,op,...G.teams.filter(t=>![G.user,op].includes(t.id)).map(t=>t.id)].slice(0,5),order:standingsNow(),res:{},round:'ks',done:false,cur:mkSeries('ks',G.user,op,G.day)}; });
  const fit=()=>page.evaluate(()=>{ const d=document.scrollingElement||document.documentElement; return {sw:d.scrollWidth,w:innerWidth,sh:d.scrollHeight,h:innerHeight}; });
  const chkFit=async(w)=>{ const f=await fit(); if(mobile)assert.ok(f.sw<=f.w+1,w+' horizontal overflow '+JSON.stringify(f)); else assert.ok(f.sh<=f.h+1,w+' page scroll '+JSON.stringify(f)); };
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const open=async()=>{ await page.evaluate(()=>{ closeSheets(); UI.it=Object.assign(UI.it||{},{roster:'ent'}); A.go('roster:ent'); render(); }); };
  await t('before the series: entry changes open',async()=>{ await open(); const el=page.locator('[data-ps-entry]:visible').first(); await el.waitFor({state:'visible'});
   assert.equal(await el.getAttribute('data-ps-entry'),'open'); const tx=await el.innerText(); assert.ok(tx.includes('변경 가능')&&tx.includes('10일'),'text '+tx); await chkFit('open'); });
  await t('during the series: locked, call-up request answers with the reason',async()=>{ await page.evaluate(()=>{ G.ps.cur.gi=1; render(); });
   const el=page.locator('[data-ps-entry]:visible').first(); await el.waitFor({state:'visible'}); assert.equal(await el.getAttribute('data-ps-entry'),'locked'); assert.ok((await el.innerText()).includes('부상 선수 포함'),'locked text'); /* old→new (owner 11-27): KBO rule, no injury replacement mid-series */
   const msg=await page.evaluate(()=>{ const p=playersOf(G.user).find(q=>!q.e1&&!q.ys&&healthy(q)&&!isAway(q)); p.downDay=null; return reqEntry(p.id,true); }); assert.ok(/도중/.test(msg),'request reply '+msg); await chkFit('locked'); });
  await t('after the postseason: no line',async()=>{ await page.evaluate(()=>{ G.ps.done=true; render(); }); assert.equal(await page.locator('[data-ps-entry]').count(),0); });
  assert.deepEqual(errors,[],width+' page errors');await ctx.close(); }
 }finally{ if(browser)await browser.close(); await srv.close(); fs.rmSync(dir,{recursive:true,force:true}); }
 if(fails){ console.error(fails+' failed'); process.exit(1); } console.log('ps entry UI: all passed');
})().catch(e=>{ console.error(e); process.exit(1); });
