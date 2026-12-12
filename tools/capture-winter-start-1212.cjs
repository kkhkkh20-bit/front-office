/* Day-1 screenshots of the winter start (owner 12-12): new-game mode page, inbox (owner letter), club news, league wire, home.
   node tools/capture-winter-start-1212.cjs <index.html> <out dir>
   Runs the real take-mode path: worldForPick -> startGo (November world W.win) -> gpStart. Reports page scroll (PC) and horizontal overflow (390px). */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}); const rep=[];
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone,deviceScaleFactor:2});
      const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
      await page.goto(server.url); await wait(1500);
      const chk=async(name)=>{ const r=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth})); rep.push({dev,name,pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1}); await page.screenshot({path:path.join(outDir,`${dev}-${name}.png`)}); };
      await page.evaluate(()=>{ localStorage.setItem('fo_snd','0'); UI.patchTest=false; DEMO.on=false; UI.title=true; UI.sstep='mode'; render(); });
      await wait(400); await chk('0-newgame-mode');
      await page.evaluate(()=>{ UI.world=withRng(20261212,()=>worldForPick()); UI.worldJ=false; UI.worldBusy=false; UI.smode='take'; UI.sstep='team'; render(); }); await wait(400); await chk('1-take-pick');
      await page.evaluate(()=>{ UI.pickT=3; UI.gp={...gpDefault(),name:'김겨울',age:44}; A.gpStart(); }); await wait(1200);
      await page.evaluate(()=>{ UI.patchClosed=true; const m=G.mail.find(x=>x.kind==='구단주'&&/겨울 준비/.test(x.subj)); UI.tab='inbox'; render(); if(m)A.mailJump(m.id); }); await wait(500); await chk('2-inbox-owner');
      await page.evaluate(()=>{ const m=G.mail.find(x=>x.subj==='단장님, 취임을 축하드립니다'); if(m)A.mailJump(m.id); }); await wait(400); await chk('3-inbox-secretary');
      await page.evaluate(()=>{ closeSheets(); A.go('club:news'); }); await wait(500); await chk('4-club-news');
      await page.evaluate(()=>{ A.go('league:wire'); }); await wait(500); await chk('5-league-wire');
      await page.evaluate(()=>{ closeSheets(); A.tab('home'); }); await wait(600); await chk('6-home');
      rep.push({dev,errors:errs,day:await page.evaluate(()=>dmd(G.day)+' '+G.year)}); await page.close(); } }
  finally{ await browser.close(); await server.close(); }
  fs.writeFileSync(path.join(outDir,'report.json'),JSON.stringify(rep,null,1)); console.log(JSON.stringify(rep)); })().catch(e=>{ console.error(e); process.exit(1); });
