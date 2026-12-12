/* Screenshots for fgn-guide 12-12: foreign screen calendar bar (Nov 20: early offers, Dec 2: market open), a tapped segment, the overseas
   inquiry captions, and an alert mail. node tools/capture-fgn-guide-1212.cjs <index.html> <out dir>
   Real take-mode path (worldForPick -> startGo November world -> gpStart), days advanced with advance('day'). Reports page scroll (PC) and horizontal overflow (390px). */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}); const rep=[];
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone,deviceScaleFactor:2});
      const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
      await page.goto(server.url); await wait(1500);
      const chk=async(name,sel)=>{ const r=await page.evaluate(s=>{ const se=document.scrollingElement; const el=s?document.querySelector(s):null; const b=el?el.getBoundingClientRect():null; return {sh:se.scrollHeight,ih:innerHeight,sw:se.scrollWidth,iw:innerWidth,el:b?{w:Math.round(b.width),x:Math.round(b.x),r:Math.round(b.right)}:null,txt:el?el.innerText.slice(0,300):null}; },sel||null);
        rep.push({dev,name,pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1,el:r.el,txt:r.txt}); await page.screenshot({path:path.join(outDir,`${dev}-${name}.png`)}); };
      await page.evaluate(()=>{ localStorage.setItem('fo_snd','0'); UI.patchTest=false; DEMO.on=false; UI.world=withRng(20261212,()=>worldForPick()); UI.worldJ=false; UI.worldBusy=false; UI.smode='take'; UI.sstep='team'; UI.title=true; render(); });
      await page.evaluate(()=>{ UI.pickT=3; UI.gp={...gpDefault(),name:'김겨울',age:44}; A.gpStart(); }); await wait(1200);
      const adv=async until=>{ await page.evaluate(u=>{ UI.patchClosed=true; const y=G.year; let n=0; while(G.day<dnum(y,u[0],u[1])&&n++<120){ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){} advance('day'); } closeSheets(); },until); await wait(300); };
      await adv([11,20]); await page.evaluate(()=>{ A.go('transfer:foreign'); }); await wait(600); await chk('1-foreign-nov20','.fgc');
      await page.evaluate(()=>{ A.fgSeg(2); }); await wait(300); await chk('2-foreign-tap-camp','.fgc');
      await page.evaluate(()=>{ UI.fgSeg=null; }); await adv([12,2]); await page.evaluate(()=>{ A.go('transfer:foreign'); }); await wait(600); await chk('3-foreign-dec2','.fgc');
      await page.evaluate(()=>{ const m=G.mail.find(x=>x.fgA==='open'); UI.tab='inbox'; render(); if(m)A.mailJump(m.id); }); await wait(500); await chk('4-inbox-open-alert');
      await page.evaluate(()=>{ const m=G.mail.find(x=>x.fgA==='wk'); if(m)A.mailJump(m.id); }); await wait(400); await chk('5-inbox-weekly-bundle');
      await page.evaluate(()=>{ closeSheets(); UI.it={...(UI.it||{}),ovlv:'top'}; A.go('league:ovs'); }); await wait(800); await page.evaluate(()=>{ const b=[...document.querySelectorAll('button,[role=button]')].find(x=>x.offsetParent&&(/다음/.test(x.getAttribute('aria-label')||'')||x.textContent.trim()==='▶'||/next/i.test(x.className))); if(b)b.click(); }); await wait(600); await page.evaluate(()=>{ const e=document.querySelector('.ovq-left'); if(e)e.scrollIntoView({block:'center',inline:'center'}); }); await wait(300); await chk('6-ovs-inquiry','.ovq-left');
      await page.evaluate(()=>{ G.ovsInq={k:ovqKey(),n:{[G.user]:3},L:[]}; render(); }); await wait(500); await page.evaluate(()=>{ const e=document.querySelector('.ovq-left'); if(e)e.scrollIntoView({block:'center',inline:'center'}); }); await wait(300); await chk('7-ovs-inquiry-used','.ovq-left');
      rep.push({dev,errors:errs,day:await page.evaluate(()=>dmd(G.day)+' '+G.year)}); await page.close(); } }
  finally{ await browser.close(); await server.close(); }
  fs.writeFileSync(path.join(outDir,'report.json'),JSON.stringify(rep,null,1)); console.log(JSON.stringify(rep,null,0)); })().catch(e=>{ console.error(e); process.exit(1); });
