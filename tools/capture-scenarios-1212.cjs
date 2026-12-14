/* Scenario start screenshots (12-12): new-game mode page, scenario picker, profile step, home goal strip, owner screen section.
   node tools/capture-scenarios-1212.cjs <index.html> <out dir>
   Runs the real path: worldForPick -> scnPick (scenario) -> scnClub (a fitting club, the second when there are several) -> gpStart (startGo with UI.scn). Reports page scroll (PC) and horizontal overflow (390px). */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'; const SCN_ID=process.env.SCN||'crisis';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}); const rep=[];
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone,deviceScaleFactor:2});
      const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
      await page.goto(server.url); await wait(1500);
      const chk=async(name,scrollOk)=>{ const r=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth})); rep.push({dev,name,pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1,...(scrollOk?{note:'start screens scroll by design'}:{})}); await page.screenshot({path:path.join(outDir,`${dev}-${name}.png`)}); };
      await page.evaluate(()=>{ localStorage.setItem('fo_snd','0'); UI.patchTest=false; DEMO.on=false; UI.title=true; UI.sstep='mode'; render(); });
      await wait(400); await chk('0-newgame-mode',true);
      await page.evaluate(()=>{ UI.world=withRng(20261212,()=>worldForPick()); UI.worldJ=false; UI.worldBusy=false; A.scnMode(); }); await wait(500); await chk('1-scenario-pick',true);
      await page.evaluate(id=>{ A.scnPick(id); },SCN_ID); await wait(400); await chk('1b-club-pick',true);
      await page.evaluate(id=>{ const L=UI.world.scnPick[id].list; A.scnClub(String(L[L.length>1?1:0].tid)); UI.gp={...gpDefault(),name:'김과제',age:44}; render(); },SCN_ID); await wait(400); await chk('2-profile',true);
      await page.evaluate(()=>{ A.gpStart(); }); await wait(1500);
      await page.evaluate(()=>{ UI.patchClosed=true; closeSheets&&closeSheets(); A.tab('home'); }); await wait(800); await chk('3-home');
      await page.evaluate(()=>{ A.go('club:owner'); }); await wait(600); await chk('4-owner');
      await page.evaluate(()=>{ const m=G.mail.find(x=>/시나리오/.test(x.subj)); UI.tab='inbox'; render(); if(m)A.mailJump(m.id); }); await wait(500); await chk('5-inbox-scenario');
      rep.push({dev,errors:errs,scn:await page.evaluate(()=>G.scn&&{id:G.scn.id,tid:G.scn.tid,user:G.user}),day:await page.evaluate(()=>dmd(G.day)+' '+G.year)}); await page.close(); } }
  finally{ await browser.close(); await server.close(); }
  fs.writeFileSync(path.join(outDir,'report.json'),JSON.stringify(rep,null,1)); console.log(JSON.stringify(rep)); })().catch(e=>{ console.error(e); process.exit(1); });
