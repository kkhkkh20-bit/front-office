/* Screenshots for the floating editor window (owner 12-13). bash build.sh first, then
   node tools/shot-editor-pop-1213.cjs . <out dir>
   1366x768 and 390x844: window over the roster (edit toggle, right-click / long-press) and over the player page, club and staff windows.
   Prints scroll size (PC: no page scroll, 390: no horizontal overflow) and what each opener opened. */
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
      const st=()=>page.evaluate(()=>({pp:UI.edrPP&&UI.edrPP.id,fl:UI.edrFl&&UI.edrFl.k+':'+UI.edrFl.tid,tab:UI.tab,sheet:UI.sheet,app:!!document.querySelector('#app .sqt')}));
      await page.evaluate(()=>{ closeSheets(); A.go('roster:list'); }); await wait(1500);
      /* roster toggle */
      await page.click('#app .rcnt-ed'); await wait(600); console.log(dev,'toggle',await page.evaluate(()=>G.cfg.edrRos));
      const row=page.locator('#app .sqt tr[data-a="player"]').nth(2); const pid=+(await row.getAttribute('data-v'));
      if(!phone){ await page.evaluate(()=>{ const w=document.querySelector('#app [data-tw-scroll]'); if(w)w.scrollTop=60; }); }
      const y0=await page.evaluate(()=>{ const w=document.querySelector('#app [data-tw-scroll]'); return w?w.scrollTop:-1; });
      await row.click(); await wait(800); console.log(dev,'toggle click',JSON.stringify(await st()),'pid',pid); await shot('roster-pop');
      /* edit a rating and apply: the window stays, the roster re-renders in place */
      await page.click('#edr-pp [data-a="ppTab"][data-v="abil"]'); await wait(300);
      const inp=page.locator('#edr-pp .pp-body input.edt-c').first(); const old=await inp.inputValue(); await inp.fill(String(+old>=60?+old-5:+old+5)); await inp.dispatchEvent('input');
      await page.click('#edr-pp [data-a="ppApply"]'); await wait(800);
      console.log(dev,'apply',JSON.stringify(await st()),'msg',await page.textContent('#edr-pp .pp-msg'),'tw scroll',y0,'->',await page.evaluate(()=>{ const w=document.querySelector('#app [data-tw-scroll]'); return w?w.scrollTop:-1; }));
      if(!phone){ const h=page.locator('#edr-pp .pp-h'); const b=await h.boundingBox(); await page.mouse.move(b.x+40,b.y+12); await page.mouse.down(); await page.mouse.move(b.x-500,b.y+80,{steps:5}); await page.mouse.up(); await wait(200);
        console.log('drag',JSON.stringify(await page.evaluate(()=>UI.edrFlPos))); await shot('roster-pop-dragged'); }
      await page.click('#edr-pp .x'); await wait(300);
      await page.click('#app .rcnt-ed'); await wait(400); console.log(dev,'toggle off',await page.evaluate(()=>G.cfg.edrRos));
      /* right-click / long-press on a name */
      const name=page.locator('#app .sqt tr[data-a="player"] .rt-player-name').nth(4);
      if(phone){ const b=await name.boundingBox(); await page.evaluate(([x,y])=>{ const el=document.elementFromPoint(x,y); const t=new Touch({identifier:1,target:el,clientX:x,clientY:y}); el.dispatchEvent(new TouchEvent('touchstart',{touches:[t],targetTouches:[t],changedTouches:[t],bubbles:true})); },[b.x+10,b.y+5]); await wait(800);
        await page.evaluate(([x,y])=>{ const el=document.elementFromPoint(x,y); const t=new Touch({identifier:1,target:el,clientX:x,clientY:y}); el.dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:[t],bubbles:true})); el.click(); },[b.x+10,b.y+5]); }
      else await name.click({button:'right'});
      await wait(300); console.log(dev,'cx menu',await page.evaluate(()=>document.getElementById('edr-cx')?.textContent),'sheet',await page.evaluate(()=>UI.sheet)); await shot('roster-cx');
      await page.click('#edr-cx button'); await wait(500); console.log(dev,'cx open',JSON.stringify(await st())); await page.click('#edr-pp .x'); await wait(300);
      /* player page + pencil (phone: menu row) */
      await page.evaluate(id=>{ closeSheets(); A.player(id); },pid); await wait(1500);
      if(phone)await page.evaluate(()=>A.edrLock()); else await page.click('.fmtop .edr-lock'); await wait(800); console.log(dev,'player page pencil',JSON.stringify(await st())); await shot('player-pop');
      await page.click('#edr-pp [data-a="ppTab"][data-v="pos"]'); await wait(300); await page.click('#edr-pp [data-a="ppPx"]'); await wait(300); console.log(dev,'pos tab',await page.textContent('#edr-pp .pp-body .pp-g')); await shot('player-pos');
      await page.click('#edr-pp .x'); await wait(300); console.log(dev,'closed, sheet still',await page.evaluate(()=>UI.sheet));
      /* club window on 재정, staff window on 스태프 */
      await page.evaluate(()=>{ closeSheets(); A.go('club:fin'); }); await wait(1200); await page.evaluate(()=>A.edrLock()); await wait(600); console.log(dev,'club',JSON.stringify(await st())); await shot('club-pop');
      await page.fill('#edr-fl [data-edr="trust"]','61'); await page.click('#edr-fl [data-a="flApply"]'); await wait(600); console.log(dev,'club apply',await page.textContent('#edr-fl .pp-msg'),await page.evaluate(()=>G.teams[G.user].trust));
      await page.click('#edr-fl [data-a="flUndo"]'); await wait(500); console.log(dev,'club undo',await page.evaluate(()=>G.teams[G.user].trust)); await page.click('#edr-fl .x');
      await page.evaluate(()=>{ closeSheets(); A.go('staff:coach'); }); await wait(1200); await page.evaluate(()=>A.edrLock()); await wait(600); console.log(dev,'staff',JSON.stringify(await st())); await shot('staff-pop'); await page.click('#edr-fl .x');
      if(!phone){ await page.evaluate(()=>{ closeSheets(); A.go('roster:list'); A.edrOpen('tbl'); }); await wait(1200); console.log('table subPos col',await page.evaluate(()=>[...document.querySelectorAll('#sheet th')].some(t=>t.textContent.includes('서브 포지션')))); await shot('table'); }
      await page.close(); } }
  finally{ await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
