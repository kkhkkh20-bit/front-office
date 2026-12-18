/* 12-19 extension risk preference: negotiation window screenshots at 1366x768 and 390px with the agent's market range (and its ? help).
   node tools/capture-ext-risk-1219.cjs <index.html> <out dir>
   Starts a November take-mode world (same start as capture-contract-window-1212), opens the extension talk for a club player near FA
   (youngest and oldest eligible), reports page scroll (PC), horizontal overflow (390px) and whether the range label and help button show. */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe}); const rep=[];
  try{ const page=await browser.newPage({viewport:VIEW.pc}); const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
    await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000}); page.setDefaultTimeout(600000);
    await page.evaluate(()=>{ localStorage.setItem('fo_snd','0'); UI.patchTest=false; DEMO.on=false; UI.world=withRng(20261212,()=>worldForPick()); UI.worldJ=false; UI.worldBusy=false; UI.smode='take'; UI.sstep='team'; render(); UI.pickT=3; UI.gp={...gpDefault(),name:'김계약',age:44}; A.gpStart(); });
    await wait(1500); await page.evaluate(()=>{ UI.patchClosed=true; G.tut={done:true,step:99}; UI.title=false; render(); });
    const ids=await page.evaluate(()=>{ const L=Object.values(G.players).filter(p=>p.team===G.user&&!p.foreign).filter(p=>{ try{ return canExtend(p)&&!extWhy(p)&&faSvc(p)-(p.svc||0)<=2; }catch(e){ return false; } }).sort((a,b)=>a.age-b.age);
      return L.length?[...new Set([L[0].id,L[L.length-1].id])]:[]; });
    for(const id of ids)for(const dev of ['pc','m']){ await page.setViewportSize(VIEW[dev]);
      await page.evaluate(id=>{ closeSheets(); UI.ngt=null; UI.negWin=null; UI._ngtY=0; ngtOpen('ext',id); renderSheet(); },id); await wait(600);
      const r=await page.evaluate(id=>{ const p=G.players[id], x=extParts(p,4), t=document.querySelector('.ngt')?.innerText||'';
        return {name:p.name,age:p.age,r:Math.round(x.r*100)/100,range:[x.mLo,x.mHi],ask4:extDemandAll(p,4),label:t.includes('에이전트가 보는 시장 평가'),help:!!document.querySelector('.ngt .hi-i'),oldLabel:t.includes('예상 FA 시장가 연'),
          sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth}; },id);
      rep.push({dev,id,...r,pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1}); await page.screenshot({path:path.join(outDir,`ext-${id}-${dev}.png`)}); }
    console.log(JSON.stringify(rep,null,0)); if(errs.length)console.log('pageerrors',errs.slice(0,5)); if(!ids.length)console.log('no extension-eligible player near FA');
  } finally{ await browser.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
