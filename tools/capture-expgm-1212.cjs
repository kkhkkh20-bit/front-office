/* New-club GM takes office the day after the Korean Series (12-12) screenshots, 1366x768 and 390px.
   node tools/capture-expgm-1212.cjs <index.html> <out dir>
   November take-mode world; an expansion is marked approved with the user as its GM (normally decided by the league vote months earlier),
   then the real daily path runs: expFound seats the GM, FA opens on Nov 6. Shots: inauguration mail, FA market as the new club. */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startHtmlServer(path.resolve(file)); const browser=await chromium.launch({executablePath:exe}); const rep=[];
  try{ const page=await browser.newPage({viewport:VIEW.pc}); const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
    await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000}); page.setDefaultTimeout(600000);
    await page.evaluate(()=>{ localStorage.setItem('fo_snd','0'); UI.patchTest=false; DEMO.on=false; UI.world=withRng(20261212,()=>worldForPick()); UI.worldJ=false; UI.worldBusy=false; UI.smode='take'; UI.sstep='team'; render(); UI.pickT=3; UI.gp={...gpDefault(),name:'김창단',age:44}; A.gpStart(); });
    await wait(1500);
    const st=await page.evaluate(()=>{ UI.patchClosed=true; G.tut={done:true,step:99}; UI.title=false; const u0=G.user;
      const C=expManCands()[0]||popExpScores().sort((a,b)=>b.score-a.score)[0]; expPropose(C,{man:true}); const E=G.exp; delete E.vd; E.stage='approved'; E.ay=G.year; E.userGm=true;
      const fin=G.ps&&G.ps.finDay; let n=0; while(n++<40&&E.pre==null&&G.day<dnum(G.year,11,20)){ G.stops=[]; G.evs=[]; try{ advance('day'); }catch(x){} }
      const tid=E.pre; return {u0,tid,user:G.user,day:dsh(G.day),fin:fin!=null?dsh(fin):null,gmD:E.gmD!=null?dsh(E.gmD):null,roster:tid!=null?domestic(tid).length:0}; });
    console.log('found',JSON.stringify(st));
    const shot=async(name,fn)=>{ for(const dev of ['pc','m']){ await page.setViewportSize(VIEW[dev]); await page.evaluate(fn); await wait(600);
        const r=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth}));
        rep.push({name,dev,pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1}); await page.screenshot({path:path.join(outDir,`${name}-${dev}.png`)}); } await page.setViewportSize(VIEW.pc); };
    await shot('1-inaug-mail',()=>{ closeSheets(); const m=G.mail.find(x=>/창단 단장 부임/.test(x.subj||'')); UI.tab='inbox'; render(); if(m)A.mailJump(m.id); });
    await page.evaluate(()=>{ closeSheets(); let n=0; while(n++<30&&!(G.fa&&G.fa.openDay!=null&&G.day>=G.fa.openDay)){ G.stops=[]; G.evs=[]; try{ advance('day'); }catch(x){} } UI.tab='home'; render(); });
    await shot('2-fa-market',()=>{ closeSheets(); A.go('transfer:fa'); });
    const fa=await page.evaluate(()=>({day:dsh(G.day),user:G.user,tname:tname(G.user),offersAI:Object.values((G.fa&&G.fa.ai)||{}).filter(o=>o&&o[G.user]).length}));
    console.log('fa',JSON.stringify(fa)); console.log(JSON.stringify(rep)); if(errs.length)console.log('pageerrors',errs.slice(0,5));
  } finally{ await browser.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
