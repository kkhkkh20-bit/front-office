/* Cafe 11-30 (응애박, fmkorea): overseas club rosters show each current player's KBO willingness (same public kboWillOf as the
   player card) and filter by willingness or FA/released status, so users stop opening every player. Real game state, PC and phone. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OV_WILL_1130_OUT||path.join(os.tmpdir(),'overseas-will-1130');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ov-will-1130-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of [[1366,768],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const pick=await page.evaluate(()=>{withRng(1130,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);
   /* the AAA club with the most willing current roster players */
   let best=null;for(let c=0;c<OVL_C.AAA.length;c++){const L=ovClubPlayers('AAA',c,G.year).map(p=>ovClubRosterPerson(p,G.year)).filter(p=>p.W);const n=L.length;if(!best||n>best.n)best={c,n,v30:L.filter(p=>p.W.v>=30).length,free:L.filter(p=>p.free).length};}
   UI.ovClubTab='roster';UI.ovClubFilter={key:'AAA:'+best.c,kind:'all',pos:'all',view:'record',layout:'list',will:'all'};UI.ovFiltOpen=true;render();return best;});
  await page.evaluate(c=>{closeSheets();A.ovlClub('AAA:'+c);A.ovClubTab('roster'); /* 12-03: page tab (old: UI.ovClubTab + renderSheet on the card) */},pick.c);await page.locator('.ov-club-card').waitFor();
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+'x'+height+' '+name);}catch(e){fails++;console.error('FAIL '+width+'x'+height+' '+name+': '+e.message.split('\n')[0]);}};
  const rows=()=>page.$$eval('.ov-public-table tr[data-ov-player]',T=>T.map(tr=>({id:tr.dataset.ovPlayer,will:tr.querySelector('.ov-will-cell')?.textContent.trim()})));
  await t('roster rows carry a 한국행 cell matching kboWillOf',async()=>{
   await page.locator('.ov-public-table').first().waitFor();
   const th=await page.$$eval('.ov-public-table thead th',T=>T.map(x=>x.textContent.trim()));assert.ok(th.includes('한국행'),'header: '+th.join(','));
   const R=await rows();assert.ok(pick.n>0&&R.length>=pick.n,'rows '+R.length+' willing-known '+pick.n);
   const want=await page.evaluate(ids=>ids.map(id=>{const p=ovClubRosterPerson({id},G.year);return p.W?p.W.l+' '+p.W.v:'—';}),R.map(r=>r.id));
   R.forEach((r,i)=>assert.ok(r.will.startsWith(want[i]),'cell '+r.id+': '+r.will+' vs '+want[i]));});
  await t('한국행 filter keeps only matching players (반반 이상, FA·방출만, back to 전체)',async()=>{
   const all=(await rows()).length;
   await page.selectOption('select[data-list-action="ovClubWill"]','30');await page.waitForTimeout(150);
   const R=await rows();assert.equal(R.length,pick.v30,'반반 이상 count');
   const ok=await page.evaluate(ids=>ids.every(id=>{const p=ovClubRosterPerson({id},G.year);return p.W&&p.W.v>=30;}),R.map(r=>r.id));assert.ok(ok,'every row v>=30');
   await page.selectOption('select[data-list-action="ovClubWill"]','free');await page.waitForTimeout(150);assert.equal((await rows()).length,pick.free,'FA·방출만 count');
   await page.selectOption('select[data-list-action="ovClubWill"]','all');await page.waitForTimeout(150);assert.equal((await rows()).length,all,'back to all');});
  await t('layout fits (phone no horizontal page overflow) and no page errors',async()=>{
   const fit=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2);assert.ok(fit,'page overflow');assert.deepEqual(errors,[]);
   await page.screenshot({path:path.join(OUT,`ov-will-${width}x${height}.png`)});});
  await ctx.close();
 }}finally{await browser?.close();await srv.close?.();}
 console.log(fails?`overseas will 1130: ${fails} failure(s)`:'overseas will 1130: all passed · screenshots '+OUT);process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
