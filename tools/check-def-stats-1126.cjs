/* 타구 분석 · 2차 수비 11-26: player sheet tab '타구 분석' (percentile bars, EV x LA heat map, spray chart, defense table), 기록 > 수비 table,
   league records '수비' and '타구 분석' leaderboards, 1366 and 390 (PC no page scroll, phone no horizontal overflow). Real engine games (simGame +
   applyGame for every club) fill the season lines. DEF_STATS_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.DEF_STATS_OUT||path.join(os.tmpdir(),'def-stats-1126');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'def-stats-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const ids=await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   G.entryY=G.year;for(const t of G.teams)setEntry(t.id);
   let n=0;for(let d=G.cal.open;d<G.cal.open+40&&n<120;d++){const L=G.cal.sched[d]||[];if(!L.length)continue;G.day=d;for(const [h,a] of L){const g=simGame(d,h,a,false);applyGame(d,h,a,g,false);n++;}}
   G.day++;worldReset();UI.title=false;UI.trimHidden=true;closeSheets();render(); /* CI 11-26: the first render with a new G runs uiSaveSync, which resets per-game UI (UI.sheet=null). Without this render it came late (a face-image onload render) and closed the sheet the test had just opened */
   const y=G.year,mine=playersOf(G.user).map(p=>[p,seasonTotal(p,y,'1군')]).filter(x=>x[1]);
   const bat=mine.filter(x=>!x[0].isP&&x[1].qb&&x[1].dz).sort((a,b)=>b[1].qb[0]-a[1].qb[0])[0][0], pit=mine.filter(x=>x[0].isP&&x[1].qp).sort((a,b)=>b[1].qp[0]-a[1].qp[0])[0][0];
   return {bat:bat.id,pit:pit.id,games:n};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);await page.screenshot({path:path.join(OUT,`fail-${width}-${fails}.png`)}).catch(()=>{});console.error(await page.evaluate(()=>UI.ptab+' sheet='+UI.sheet+' tabs='+[...document.querySelectorAll('#sheet .ptabs button')].map(b=>b.dataset.v).join(',')).catch(()=>''));}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  const openTab=async(id,tab)=>{ for(let i=0;i<4;i++){ await page.evaluate(([v,k])=>{ if(UI.sheet!==v)A.player(String(v)); A.ptab(k); },[id,tab]); try{ await page.waitForFunction(([v,k])=>UI.sheet===v&&UI.ptab===k&&!!document.querySelector('#sheet .sheet'),[id,tab],{timeout:4000}); return; }catch(e){} } throw new Error('sheet did not open: '+id+' '+tab); }; /* a late boot render can close the first sheet */
  const inView=async sel=>{ if(mobile)assert.ok(await page.evaluate(s=>[...document.querySelectorAll(s)].every(e=>{ const r=e.getBoundingClientRect(); return r.width===0||r.right<=innerWidth+1; }),sel),sel+' inside the viewport'); };
  await t('batter sheet: 타구 분석 tab with bars, heat map, spray chart and defense table',async()=>{assert.ok(ids.games>=60,'games simulated '+ids.games);
   await openTab(ids.bat,'bip');await page.locator('#sheet .bx-tab').waitFor({state:'visible'});
   assert.ok(await page.locator('button[data-a="ptab"][data-v="bip"]').count()>=1,'tab button');
   assert.ok(await page.locator('#sheet .bx-pct .pct-r:not(.off)').count()>=5,'percentile bars');
   assert.ok(await page.locator('#sheet .bx-heat rect.bx-c').count()===64,'EV x LA grid 64 cells');
   assert.ok(await page.locator('#sheet .bx-spray circle.bx-d').count()>=20,'spray points');
   assert.ok(await page.locator('#sheet .bx-dt tbody tr').count()>=1,'defense rows');
   const txt=await page.locator('#sheet .bx-tab').innerText(); assert.match(txt,/기대 wOBA/); assert.match(txt,/수비 기여/); assert.doesNotMatch(txt,/Statcast|Savant|MLB/,'no real trademarks');
   assert.ok(await page.evaluate(()=>{ const s=document.querySelector('#sheet .bx-spray .bx-d.h1'); return !s||getComputedStyle(s).fill!==getComputedStyle(document.querySelector('#sheet .bx-spray .bx-d.out')).fill; }),'hit and out dots differ');
   await inView('#sheet .bx-tab .bx-facts>div,#sheet .bx-spray,#sheet .bx-heat');await fit();await page.screenshot({path:path.join(OUT,`sheet-bat-${width}.png`),fullPage:false});
   await page.locator('#sheet .bx-tab .bx-heat').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(OUT,`sheet-bat-charts-${width}.png`)});
   await page.locator('#sheet .bx-tab .bx-dt').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(OUT,`sheet-bat-def-${width}.png`)});});
  await t('dark theme: charts keep contrast',async()=>{ await page.evaluate(()=>{document.documentElement.dataset.theme='dark';document.body.classList.add('dark');});
   const c=await page.evaluate(()=>{ const t=document.querySelector('#sheet .bx-heat text'); return t?getComputedStyle(t).fill:''; }); assert.ok(c,'heat label colour');
   await page.locator('#sheet .bx-tab .bx-heat').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(OUT,`sheet-dark-${width}.png`)});
   await page.evaluate(()=>{delete document.documentElement.dataset.theme;document.body.classList.remove('dark');}); });
  await t('기록 > 수비: 2차 수비 table under the classic one',async()=>{ await openTab(ids.bat,'rec');await page.evaluate(()=>{UI.cSea='fd';renderSheet();});
   const pane=page.locator('#sheet button:not([data-a="ptab"])',{hasText:/^기록$/}); if(await pane.count())await pane.first().click(); /* PC: the season table is the third workspace pane */
   await page.locator('#sheet .bx-dt').first().waitFor({state:'visible'});
   assert.ok(await page.locator('#sheet .bx-dt tbody tr').count()>=1,'2차 수비 rows'); await inView('#sheet .pf-rec-season .tw');await fit();
   await page.locator('#sheet .bx-dt').first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(OUT,`sheet-rec-fd-${width}.png`)}); await page.evaluate(()=>{UI.cSea='reg';});});
  await t('pitcher sheet: allowed contact',async()=>{ await page.evaluate(()=>closeSheets());await openTab(ids.pit,'bip');await page.locator('#sheet .bx-tab').waitFor({state:'visible'});
   assert.match(await page.locator('#sheet .bx-tab').innerText(),/허용/); assert.equal(await page.locator('#sheet .bx-spray').count(),0,'no spray chart for pitchers'); await fit();
   await page.screenshot({path:path.join(OUT,`sheet-pit-${width}.png`)}); await page.evaluate(()=>closeSheets());});
  await t('league records: 수비 leaderboard',async()=>{ await page.evaluate(()=>{UI.lrec='def';A.go('league:rec');});await page.locator('#app button[data-a="lrec"][data-v="def"].on').waitFor({state:'attached'});
   // The defensive table now has column selectors and a button in each row.
   const leaders=page.locator('#app .stx-table');
   assert.ok(await leaders.locator('tbody [data-a="player"]').count()>=10,'defense rows');
   const head=await leaders.locator('thead').innerText();
   assert.match(head,/OAA/);assert.match(head,/DRS/);
   await inView('#app .stx-scroll');await fit();await page.screenshot({path:path.join(OUT,`lead-def-${width}.png`)});});
  await t('league records: 타구 분석 leaderboard (batters, pitchers)',async()=>{
   await page.locator('#app .stx-other summary').click();
   await page.locator('#app .stx-other [data-a="lrec"][data-v="bbe"]').click();
   await page.locator('#app button[data-a="lrec"][data-v="bbe"].on[aria-current="page"]').waitFor({state:'attached'});
   assert.equal(await page.locator('#app .stx-other.on summary').innerText(),'타구 분석','current secondary tab remains visible');
   assert.ok(await page.locator('#app tr[data-a="player"]').count()>=10,'batter rows'); assert.match(await page.locator('#app').innerText(),/기대 wOBA/); await fit();await page.screenshot({path:path.join(OUT,`lead-bbe-${width}.png`)});
   await page.locator('#app button[data-a="opt"][data-k="bxSide"][data-v="p"]').click();await page.locator('#app button[data-k="bxSide"][data-v="p"].on').waitFor({state:'attached'});
   assert.ok(await page.locator('#app tr[data-a="player"]').count()>=5,'pitcher rows'); await fit();await page.screenshot({path:path.join(OUT,`lead-bbp-${width}.png`)});});
  await t('no page errors',async()=>{assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('def stats OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
