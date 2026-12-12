/* Contract window (12-12) screenshots: every contract kind in the one 3-column window, 1366x768 and 390px.
   node tools/capture-contract-window-1212.cjs <index.html> <out dir>
   Starts a November take-mode world (worldForPick -> gpStart), opens each kind as it becomes available while advancing days.
   ROO=1: rookie contract after a normal new game's September draft (separate run, slower).
   Reports page scroll (PC) and horizontal overflow (390px). */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* in-page: which kinds can be opened now -> {kind: player id} */
function avail(){ const U=G.user, P=Object.values(G.players), out={};
  const fa=G.fa&&G.fa.openDay!=null&&G.day>=G.fa.openDay&&P.find(p=>p.team==null&&p.faGrade&&!p.foreign&&p.ask); if(fa)out.fa=fa.id;
  const ext=P.filter(p=>p.team===U&&!p.foreign).find(p=>{ try{ return canExtend(p)&&!extWhy(p); }catch(e){ return false; } }); if(ext)out.ext=ext.id;
  const sal=P.find(p=>p.team===U&&(()=>{ try{ const n=salNeg(p.id); return n&&n.st==='open'; }catch(e){ return false; } })()); if(sal)out.sal=sal.id;
  const fm=(G.fmarket||[]).map(id=>G.players[id]).find(p=>p&&p.team==null); if(fm)out.fm=fm.id;
  const C=G.contract; const fre=C&&!C.done&&(C.foreignEnd||[]).map(id=>G.players[id]).find(p=>p&&p.team===U&&!C.foreignDrop.includes(p.id)); if(fre)out.fre=fre.id;
  const roo=P.find(p=>p.team===U&&p.draft&&p.joinY>G.year); if(roo)out.roo=roo.id; return out; }
function openK([k,id]){ closeSheets(); UI.ngt=null; UI.negWin=null; if(k==='ext'||k==='sal'){ UI._ngtY=0; ngtOpen(k,id); } else A.negOpen(k+':'+id);
  if(k!=='sal'&&k!=='roo'&&UI.ngt&&UI.ngt.T){ const p=G.players[id]; UI.ngt.T.pm={...(UI.ngt.T.pm||{}),st:'open',...(p.isP?{}:{pos:p.pos})}; } /* show chosen promises */
  if(UI.negWin){ const p=G.players[id]; UI.negWin.pm={pt:1,st:'may',...(p.isP?{}:{pos:p.pos})}; }
  renderSheet(); return [!!UI.ngt,!!UI.negWin]; }
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe}); const rep=[];
  try{ const page=await browser.newPage({viewport:VIEW.pc}); const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
    await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000}); page.setDefaultTimeout(600000);
    if(process.env.ROO){ /* rookie contracts exist only after the real September draft: play a normal new game until then */
      const id=await page.evaluate(()=>{ DEMO.on=false; localStorage.setItem('fo_snd','0'); withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); }); ovsWorldStart(); wpsMigrate(); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.trimHidden=true; if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        const rk=()=>Object.values(G.players).find(q=>q.team===G.user&&q.draft&&q.draft.y===G.year&&q.joinY>G.year); let n=0;
        while(n++<420&&!rk()){ G.live=null; G.res=null; G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
          if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
        G.evs=[]; G.stops=[]; UI.tab='home'; render(); const p=rk(); return p?p.id:null; });
      for(const dev of ['pc','m']){ if(id==null)break; await page.setViewportSize(VIEW[dev]); await page.evaluate(openK,['roo',id]); await wait(500);
        const r=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth,cols:[...document.querySelectorAll('.ctw3>*')].map(e=>e.className.split(' ')[0]),day:dsh(G.day)}));
        rep.push({k:'roo',dev,id,day:r.day,cols:r.cols.join('|'),pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1}); await page.screenshot({path:path.join(outDir,`roo-${dev}.png`)}); }
      console.log(JSON.stringify(rep)); if(errs.length)console.log('pageerrors',errs.slice(0,5)); return; }
    await page.evaluate(()=>{ localStorage.setItem('fo_snd','0'); UI.patchTest=false; DEMO.on=false; UI.world=withRng(20261212,()=>worldForPick()); UI.worldJ=false; UI.worldBusy=false; UI.smode='take'; UI.sstep='team'; render(); UI.pickT=3; UI.gp={...gpDefault(),name:'김계약',age:44}; A.gpStart(); });
    await wait(1500); await page.evaluate(()=>{ UI.patchClosed=true; G.tut={done:true,step:99}; UI.title=false; render(); });
    const done=new Set(); for(let d=0;d<50&&done.size<5;d++){
      const av=await page.evaluate(avail); for(const [k,id] of Object.entries(av)){ if(done.has(k))continue; done.add(k);
        for(const dev of ['pc','m']){ await page.setViewportSize(VIEW[dev]); const o=await page.evaluate(openK,[k,id]).catch(e=>String(e)); await wait(500);
          const r=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth,cols:[...document.querySelectorAll('.ctw3>*')].map(e=>e.className.split(' ')[0]),day:dsh(G.day)}));
          rep.push({k,dev,id,day:r.day,cols:r.cols.join('|'),pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1}); await page.screenshot({path:path.join(outDir,`${k}-${dev}.png`)}); }
        await page.setViewportSize(VIEW.pc); await page.evaluate(()=>{ UI.ngt=null; UI.negWin=null; closeSheets(); renderSheet(); render(); }); }
      await page.evaluate(()=>{ G.live=null; G.res=null; G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } G.evs=[]; if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){} try{ advance('day'); }catch(x){} });
    }
    console.log(JSON.stringify(rep,null,0)); if(errs.length)console.log('pageerrors',errs.slice(0,5));
  } finally{ await browser.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
