/* Screenshots for the top-bar editor lock (owner 12-12).
   bash build.sh first, then node tools/shot-editor-lock-1212.cjs . <out dir>
   PC 1366x768: top bar + popup on 재정 and 선수단, closed lock on hard. 390x844: same via the phone menu.
   Prints document scroll size (PC: no page scroll, 390: no horizontal overflow) and what the lock opened. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const [siteDir,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg'};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function serve(root){ const s=http.createServer((q,r)=>{ let f=decodeURIComponent(q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; const p=path.join(root,f); if(!p.startsWith(path.resolve(root))||!fs.existsSync(p)||fs.statSync(p).isDirectory()){ r.writeHead(404); r.end(); return; } r.writeHead(200,{'Content-Type':TYPES[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); });
  return new Promise(res=>s.listen(0,'127.0.0.1',()=>res({url:`http://127.0.0.1:${s.address().port}/`,close:()=>s.close()}))); }
function boot(){ DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); }); ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[]; UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user); G.cfg=G.cfg||{}; G.cfg.edrAck=true; UI.tab='home'; render(); }
const dims=page=>page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight].join('x'));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await serve(path.resolve(siteDir)); const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message)); await page.route(u=>!u.href.startsWith(server.url),r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000}); await page.evaluate(boot);
      const shot=async n=>{ fs.writeFileSync(path.join(outDir,`${n}-${dev}.png`),await page.screenshot()); console.log(dev,n,'scroll',await dims(page)); };
      for(const [name,go] of [['fin','club:fin'],['roster','roster:list']]){
        await page.evaluate(go=>{ closeSheets(); A.go(go); },go); await wait(1500); await shot(name+'-bar');
        if(phone){ await page.evaluate(()=>A.menu()); await wait(600); await page.locator('#sheet .edr-lock-m').scrollIntoViewIfNeeded(); await shot(name+'-menu'); await page.click('#sheet .edr-lock-m'); }
        else await page.click('.fmtop .edr-lock');
        await wait(1200); console.log(dev,name,'editor',await page.evaluate(()=>UI.edr&&UI.edr.v+' tab:'+UI.tab)); await shot(name+'-editor');
        if(phone)await page.click('[data-a="detailBack"]:visible'); else await page.click('.fmtop .fm-a[data-a="fmBack"]'); /* PC: the sheet is a detail page, closed by ‹ */ await wait(600); console.log(dev,name,'closed',await page.evaluate(()=>!UI.edr&&'tab:'+UI.tab+' sub:'+curSub(UI.tab==='roster'?'club':UI.tab))); }
      if(!phone){ const p=await page.evaluate(()=>{ const p=Object.values(G.players).find(q=>q.team===G.user); A.player(p.id); return p.id; }); await wait(1500);
        await page.click('.fmtop .edr-lock'); await wait(1000); console.log('player editor',await page.evaluate(()=>UI.edr&&UI.edr.v+':'+UI.edr.id));
        await page.keyboard.press('Escape'); await wait(800); console.log('back to player sheet',await page.evaluate(p=>UI.sheet===p,p));
        await page.evaluate(()=>{ closeSheets(); G.cfg.hard=true; A.go('club:fin'); }); await wait(1200); await page.hover('.fmtop .edr-lock'); await wait(400);
        console.log('hard title',await page.getAttribute('.fmtop .edr-lock','title')); await page.click('.fmtop .edr-lock',{force:true}); await wait(500); console.log('hard opened',await page.evaluate(()=>!!UI.edr)); await shot('hard-bar');
        await page.evaluate(()=>{ G.cfg.hard=false; closeSheets(); A.go('club:fin'); }); await wait(800); await page.keyboard.press('Shift+E'); await wait(800); console.log('Shift+E',await page.evaluate(()=>UI.edr&&UI.edr.v));
        await page.evaluate(()=>{ UI.edr=null; renderSheet(); UI.fmKeys=true; render(); }); await wait(600); await shot('f1'); }
      await page.close(); } }
  finally{ await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
