/* Screenshots for the 12-20 roster cleanup: own roster list (batters, pitchers) at 1366x768 and 390px, the column editor, the row menu.
   Reports page scroll (PC), page horizontal overflow, clipped last column and face art styles in the table.
   node tools/capture-roster-1220.cjs <index.html> <out dir> [prefix] */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir,prefix='']=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.day=G.cal.open-1; for(let i=0;i<6;i++){ G.stops=[]; G.evs=[]; try{ advance('day'); }catch(x){} if(G.live)G.live=null; }
  G.stops=[]; closeSheets(); UI.tab='home'; render();
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const facts=()=>{ const se=document.scrollingElement, t=document.querySelector('#app table.rt'), w=t&&t.closest('.tw,.colx,[data-tw-scroll]');
  const imgs=[...document.querySelectorAll('#app table.rt .pn img, #app table.rt .pn .av')].slice(0,40).map(e=>(e.currentSrc||e.src||getComputedStyle(e).backgroundImage||'').slice(0,60));
  const kinds={}; for(const s of imgs){ const k=s.replace(/[0-9a-f]{6,}.*$/,'').replace(/\d+/g,'#'); kinds[k]=(kinds[k]||0)+1; }
  const last=t?[...t.querySelectorAll('tbody tr:first-child td')].pop():null, lr=last&&last.getBoundingClientRect(), wr=w&&w.getBoundingClientRect();
  return {pageScroll:se.scrollHeight>innerHeight+1,pageOverflowX:se.scrollWidth>innerWidth+1,head:t?[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim()).join('|'):'',
    tableW:t&&t.scrollWidth,wrapW:w&&w.clientWidth,lastClipped:!!(lr&&wr&&lr.right>wr.right+1&&w.scrollWidth<=w.clientWidth),lastTextClipped:!!(last&&last.firstElementChild&&last.firstElementChild.scrollWidth>last.firstElementChild.clientWidth+1),faceKinds:kinds,colW:t?[...t.querySelectorAll('tbody tr:first-child td')].map(e=>(e.className.match(/rtc-\w+/)||['?'])[0].slice(4)+'='+Math.round(e.getBoundingClientRect().width)).join(' '):'',clipSum:t?[...t.querySelectorAll('tbody .trait-preview summary')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent).slice(0,8):[],clipCells:t?[...t.querySelectorAll('tbody td')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className+':'+e.textContent.trim().slice(0,14)).slice(0,10):[]}; };
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=/^https?:/.test(file)?{url:file,close:async()=>{}}:await startHtmlServer(path.resolve(file)); /* a URL serves the built site with its asset files */ const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of Object.keys(VIEW)){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone}); page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot);
      for(const seg of ['bat','pit']){
        await page.evaluate(seg=>{ closeSheets(); UI.it=UI.it||{}; UI.it.roster='list'; UI.seg=seg; A.go('roster'); },seg); await wait(2500);
        console.log(prefix+dev,seg,JSON.stringify(await page.evaluate(facts)));
        await page.screenshot({path:path.join(outDir,`${prefix}${dev}-${seg}.png`)});
        await page.evaluate(()=>{ const w=document.querySelector('#app table.rt')?.closest('.tw,.colx,[data-tw-scroll]'); if(w)w.scrollLeft=w.scrollWidth; }); await wait(200);
        await page.screenshot({path:path.join(outDir,`${prefix}${dev}-${seg}-end.png`)});
      }
      /* column editor and the row menu (when present) */
      const ced=await page.evaluate(()=>{ const b=document.querySelector('#app [data-a="colEdit"],#app [data-a="rcolPick"],#app [data-a="rcolCfg"]'); if(b)b.click(); return b?b.dataset.a:null; }); await wait(400);
      console.log(prefix+dev,'editor',ced); await page.screenshot({path:path.join(outDir,`${prefix}${dev}-editor.png`)});
      await page.keyboard.press('Escape'); await page.evaluate(()=>{ try{ listSheetClose(); }catch(x){} UI.rcolOpen=false; render(); }); await wait(300);
      await page.evaluate(()=>{ closeSheets(); UI.seg='bat'; A.go('roster'); }); await wait(800);
      const mb=page.locator('#app table.rt .rt-act .mmenu-b').nth(1); const menu=await mb.count()>0;
      if(menu){ await mb.scrollIntoViewIfNeeded(); await mb.click(); await wait(400); }
      console.log(prefix+dev,'row menu',menu,JSON.stringify(await page.evaluate(()=>({sheet:UI.sheet??null,open:!!document.querySelector('.rt-act.open'),items:[...document.querySelectorAll('.rt-act.open .mmenu-i')].map(e=>e.textContent.trim()+(e.classList.contains('off')||e.getAttribute('aria-disabled')==='true'?'(off)':''))}))));
      if(menu)await page.screenshot({path:path.join(outDir,`${prefix}${dev}-rowmenu.png`)});
      await page.close(); }
  } finally { await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
