/* Patch-note pictures for player traits (owner 12-12). Runs on the BUILT SITE (node tools/build-site.cjs output).
   node tools/capture-pn-traits-1212.cjs shots <site dir> <out dir>   -> trait pictures (WebP <= 720px, <= 80KB) + PNG originals
   node tools/capture-pn-traits-1212.cjs popup <site dir> <out dir>   -> update popup with the pictures, 1366x768 and 390x844
   shots: plays a real lite season (same loop as the contract-window capture) until the winter trait changes, so the history
   and the matchup discoveries are genuine. Picks our player with the most visible traits (3+), an opponent with a partly found
   trait list, then the roster table and the trait book. */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs'), {saveWebp}=require('./lib/pn-image.cjs');
const [mode,dir,outDir]=process.argv.slice(2); const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function boot(browser,vp,opt={}){
  const page=await browser.newPage({viewport:vp,deviceScaleFactor:2,...opt}); const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await page.route('https://**/*',r=>r.abort());
  return {page,errs};
}
async function open(page,server){
  await page.goto(server.url,{timeout:120000});
  if(await page.locator('#site-title [data-v="mode"]').count()){ await page.waitForFunction(()=>typeof window.fronttimeOpen==='function'); await page.evaluate(()=>window.fronttimeOpen()); }
  await page.waitForFunction(()=>typeof buildWorld==='function'&&typeof traitBook==='function',null,{timeout:120000});
}
const view=async page=>page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth}));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await startSiteServer(dir);
  const browser=await chromium.launch({executablePath:exe,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}); const rep=[];
  try{
    if(mode==='shots'){
      const {page,errs}=await boot(browser,{width:1366,height:768}); await open(page,server);
      const st=await page.evaluate(()=>{ DEMO.on=false; localStorage.setItem('fo_snd','0'); withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); }); ovsWorldStart(); wpsMigrate(); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.trimHidden=true; UI.patchClosed=true; patchMark(); if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        const y=G.year; let n=0;
        while(n++<900&&G.styWinter!==y){ G.live=null; G.res=null; G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
          if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
        G.evs=[]; G.stops=[]; UI.tab='home'; render();
        const vis=p=>traitVisibility(p,G.user), pl=Object.values(G.players).filter(p=>p.team!=null&&team(p.team)&&!p.prospect);
        const own=pl.filter(p=>p.team===G.user).sort((a,b)=>(b.styHistory||[]).length-(a.styHistory||[]).length||vis(b).styles.length-vis(a).styles.length||b.ovr-a.ovr);
        const star=own.find(p=>vis(p).styles.length>=3&&(p.styHistory||[]).length)||own.find(p=>vis(p).styles.length>=3);
        const opp=pl.filter(p=>p.team!==G.user&&vis(p).hidden>0&&traitLearned(p,G.user).filter(r=>r.s!=='club').length).sort((a,b)=>vis(b).styles.length-vis(a).styles.length||b.ovr-a.ovr)[0];
        const hp=own.filter(p=>(p.styHistory||[]).length).sort((a,b)=>vis(b).styles.length-vis(a).styles.length)[0];
        return {day:dsh(G.day),y,n,winter:G.styWinter,hist:hp&&{id:hp.id,name:hp.name,k:vis(hp).styles,h:hp.styHistory},star:star&&{id:star.id,name:star.name,k:vis(star).styles,hist:(star.styHistory||[]).length},opp:opp&&{id:opp.id,name:opp.name,k:vis(opp).styles,h:vis(opp).hidden}}; });
      console.log(JSON.stringify(st));
      const shot=async(name,sel,prep,arg)=>{ await page.evaluate(prep,arg); await wait(500); await page.evaluate(()=>{ UI.patchClosed=true; document.querySelectorAll('.tpn-w,.pn-w,.rv.pn').forEach(e=>e.remove()); }); const el=page.locator(typeof sel==='object'?sel.el:sel).first(); await el.scrollIntoViewIfNeeded().catch(()=>{});
        if(typeof sel!=='object')await el.evaluate(e=>{ for(const x of [e,...e.querySelectorAll('*')]){ x.style.maxHeight='none'; if(getComputedStyle(x).overflowY!=='visible')x.style.overflowY='visible'; } e.style.height='auto'; }); await wait(200); /* the sidebar card scrolls inside itself: show it whole */
        const clip=typeof sel==='object'?await page.evaluate(sel.clip):null; const png=clip?await page.screenshot({clip}):await el.screenshot(); fs.writeFileSync(path.join(outDir,name+'.png'),png); const r=await saveWebp(browser,png,path.join(outDir,name+'.webp')); rep.push({name,...r}); };
      /* the full profile keeps the trait box inside a scrolling sidebar: render the game's own traitPlayerBox(p) on a plain layer instead */
      await page.evaluate(()=>{ window.__pnCard=(id,open)=>{ closeSheets(); const p=G.players[id]; for(const k of open)UI.open[k]=true; document.getElementById('pn-shot')?.remove(); const w=document.createElement('div'); w.id='pn-shot'; w.style.cssText='position:fixed;inset:0;z-index:99999;background:var(--bg,#0d1117);padding:16px;overflow:auto'; w.innerHTML='<div id="pn-card" style="width:400px">'+traitPlayerBox(p)+'</div>'; document.body.appendChild(w); w.querySelectorAll('details.trait-log').forEach(d=>d.open=true); }; });
      if(st.star)await shot('1-player-box','#pn-card',([id,k])=>__pnCard(id,['play-style:'+id+':'+k]),[st.star.id,st.star.k[0]]);
      await page.evaluate(()=>document.getElementById('pn-shot')?.remove());
      await shot('2-roster',{el:'#app table',clip:()=>{ /* name ... traits columns, first 9 rows */ const t=document.querySelector('#app table'), th=[...t.querySelectorAll('thead th')].find(x=>x.textContent.trim()==='특성'), r=t.getBoundingClientRect(), rows=[...t.querySelectorAll('tbody tr')].slice(0,9), b=rows[rows.length-1].getBoundingClientRect(); return {x:r.left,y:r.top,width:th.getBoundingClientRect().right-r.left+8,height:b.bottom-r.top}; }},()=>{ closeSheets(); UI.rlayout='table'; UI.seg='bat'; A.go('roster:list'); });
      await shot('3-trait-book',{el:'#app .trait-book',clip:()=>{ /* first two cards of the first two rows */ const c=[...document.querySelectorAll('#app .trait-book-card')], a=c[0].getBoundingClientRect(), top=document.querySelector('#app .trait-book').getBoundingClientRect().top, row2=c.find(x=>x.getBoundingClientRect().top>a.bottom), two=c[1].getBoundingClientRect(), b=row2?row2.getBoundingClientRect():a; return {x:a.left-4,y:top,width:two.right-a.left+8,height:Math.min(innerHeight-top,b.bottom-top+4)}; }},()=>{ closeSheets(); A.go('roster:traits'); });
      if(st.opp)await shot('4-discovery','#pn-card',id=>__pnCard(id,['trait-reports:'+id]),st.opp.id);
      if(st.hist)await shot('5-history','#pn-card',id=>__pnCard(id,[]),st.hist.id);
      rep.push({errs});
    }else{
      for(const [dev,vp,opt] of [['pc',{width:1366,height:768},{}],['m',{width:390,height:844},{hasTouch:true,isMobile:true}]]){
        const {page,errs}=await boot(browser,vp,opt); await page.goto(server.url,{timeout:120000}); await wait(1500);
        await page.evaluate(()=>{ const w=document.querySelector('.tpn-b'); if(w)w.scrollTop=0; }); /* title popup: shown before the game bundle loads */
        const imgs=await page.evaluate(async()=>{ const L=[...document.querySelectorAll('.tpn img')]; for(const i of L){ i.scrollIntoView({block:'nearest'}); try{ await i.decode(); }catch(e){} } document.querySelector('.tpn-b')&&(document.querySelector('.tpn-b').scrollTop=0); return L.map(i=>({src:i.getAttribute('src'),w:i.naturalWidth,ok:i.complete&&i.naturalWidth>0})); });
        await wait(300); const v=await view(page); await page.screenshot({path:path.join(outDir,`title-popup-${dev}.png`)});
        await page.evaluate(()=>{ const b=document.querySelector('.tpn-b'), f=document.querySelector('.tpn-f'); if(b&&f)b.scrollTop=f.offsetTop-b.offsetTop-40; }); await wait(300); await page.screenshot({path:path.join(outDir,`title-popup-${dev}-pic.png`)});
        rep.push({dev,where:'title',imgs,pageScroll:v.sh>v.ih+1,hOverflow:v.sw>v.iw+1});
        /* in-game popup: same entries through the game's own patch notice */
        await page.evaluate(()=>document.querySelector('.tpn-ok')&&document.querySelector('.tpn-ok').click());
        await open(page,server);
        await page.evaluate(()=>{ DEMO.on=false; withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); }); G.tut={done:true,step:99}; UI.title=false; UI.trimHidden=true; try{ localStorage.removeItem(PATCH_KEY); }catch(e){} UI.patchClosed=false; UI.patchTest=true; UI.tab='home'; render(); });
        await wait(800);
        const g=await page.evaluate(async()=>{ const L=[...document.querySelectorAll('.pn-fig img')]; for(const i of L){ i.scrollIntoView({block:'nearest'}); try{ await i.decode(); }catch(e){} } return L.map(i=>({src:i.getAttribute('src'),w:i.naturalWidth,ok:i.complete&&i.naturalWidth>0})); });
        await page.evaluate(()=>{ const f=document.querySelector('.pn-fig'); if(f)f.scrollIntoView({block:'start'}); }); await wait(300);
        const v2=await view(page); await page.screenshot({path:path.join(outDir,`game-popup-${dev}.png`)});
        rep.push({dev,where:'game',imgs:g,pageScroll:v2.sh>v2.ih+1,hOverflow:v2.sw>v2.iw+1,errs});
        await page.close();
      }
    }
  }finally{ await browser.close(); server.close&&server.close(); }
  console.log(JSON.stringify(rep));
})().catch(e=>{ console.error(e); process.exit(1); });
