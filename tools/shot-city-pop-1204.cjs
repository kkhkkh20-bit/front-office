/* City population page (리그 › 협회 › 도시·시장) and club info market line at 1366x768 and 390x844: screenshots, PC no page scroll, 390 no horizontal overflow, renders keep G.pop absent (pure).
   Usage: CHROMIUM_EXECUTABLE_PATH=... node tools/shot-city-pop-1204.cjs [outDir] */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const out=process.argv[2]||path.join(os.tmpdir(),'city-pop-1204');fs.mkdirSync(out,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'citypop-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;const bad=m=>{fails++;console.error('FAIL '+m);};
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of [[1366,768],[390,844]]){
  const touch=width<768,ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();});
  for(const [tag,setup] of [['new',()=>{}],['aged',()=>{ popInit(); for(let k=0;k<12;k++){ G.year++; popYear(G.year-1); } }]]){
   const pure=await page.evaluate(s=>{ const had=!!G.pop; new Function(s)(); const before=JSON.stringify(G.pop||null); closeSheets(); A.go('league:assoc'); UI.it=UI.it||{}; UI.it.mg_league_assoc='city'; render(); return {had,same:JSON.stringify(G.pop||null)===before}; },'('+setup.toString()+')()');
   await page.waitForTimeout(250);
   const m=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth,rows:document.querySelectorAll('.city-t tbody tr').length,txt:(document.querySelector('.city-wrap')||{}).textContent||''}));
   if(!pure.same)bad(width+' '+tag+': render changed G.pop');
   if(m.rows<30)bad(width+' '+tag+': table rows '+m.rows);
   if(width>=1100&&m.sh>m.ih+1)bad(width+' '+tag+': PC page scroll '+m.sh+'>'+m.ih);
   if(m.sw>m.iw+1)bad(width+' '+tag+': horizontal overflow '+m.sw+'>'+m.iw);
   await page.screenshot({path:path.join(out,'city-'+tag+'-'+width+'.png')});
   await page.evaluate(()=>{ closeSheets(); A.lteamGo(String(G.teams.find(t=>t.city==='대구').id)); render(); }); await page.waitForTimeout(250);
   const c=await page.evaluate(()=>({sw:document.scrollingElement.scrollWidth,iw:innerWidth,sh:document.scrollingElement.scrollHeight,ih:innerHeight,has:document.body.textContent.includes('대구 인구')||[...document.querySelectorAll('.fx-id')].some(e=>e.textContent.includes('인구'))}));
   if(!c.has)bad(width+' '+tag+': club page has no city population line');
   if(c.sw>c.iw+1)bad(width+' '+tag+': club page horizontal overflow');
   await page.screenshot({path:path.join(out,'club-'+tag+'-'+width+'.png')});
   console.log(width+' '+tag+' rows '+m.rows+' page '+m.sw+'x'+m.sh+' club line '+c.has);
  }
  if(errors.length)bad(width+' page errors: '+errors.slice(0,3).join(' | '));
  await ctx.close();
 }}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?'FAIL '+fails:'PASS city population page','->',out);process.exit(fails?1:0);
})();
