/* Before/after screenshots for the 12-11 UI fixes (items 5, 7, 8, 15, 18).
   node tools/capture-ui-fix-1211.cjs <index.html> <out dir> <before|after>
   Same seed, day and viewport for both builds. Item 18 shots overlay the real hit areas
   (elementFromPoint every 2px; each tappable target gets its own tint) so the invisible change shows. */
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

const [file,outDir,tag]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};

function boot(){
  DEMO.on=false;
  localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user);
  /* a few injury records so the body map has coloured parts */
  const ps=ownedOf(G.user).slice(0,4);
  ps.forEach((p,i)=>{ p.injHist=(p.injHist||[]).concat([{k:null,d:G.day-20-i*30,y:G.year,days:12+i*5,sev:1}]); });
  UI.tab='home'; render();
}
function hitOverlay(){
  const old=document.getElementById('__hit'); if(old)old.remove();
  const c=document.createElement('canvas'); c.id='__hit'; c.width=innerWidth; c.height=innerHeight;
  Object.assign(c.style,{position:'fixed',left:0,top:0,width:innerWidth+'px',height:innerHeight+'px',pointerEvents:'none',zIndex:2147483647});
  const x=c.getContext('2d'), ids=new Map(), hues=[200,30,120,300,60,0,160,260];
  const target=e=>e&&e.closest&&e.closest('button,a[href],[data-a],[role="button"],[role="tab"],label,input,select,summary');
  for(let py=0;py<innerHeight;py+=2)for(let px=0;px<innerWidth;px+=2){
    const t=target(document.elementFromPoint(px+1,py+1)); if(!t)continue;
    if(!ids.has(t))ids.set(t,ids.size);
    x.fillStyle=`hsla(${hues[ids.get(t)%hues.length]},95%,55%,.38)`; x.fillRect(px,py,2,2);
  }
  document.body.appendChild(c);
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

const SHOTS={
  /* 5: contrast — player card (dim labels + blue 면담) */
  5:async(page)=>{
    await page.evaluate(()=>{ const p=ownedOf(G.user).find(p=>!p.pit)||ownedOf(G.user)[0]; A.player(p.id); });
    await wait(400); return [await page.screenshot()];
  },
  /* 7: home, then the pre-advance check dialog */
  7:async(page)=>{
    await page.evaluate(()=>{ closeSheets(); UI.tab='home'; render(); });
    await wait(300); const home=await page.screenshot();
    await page.evaluate(()=>{ /* the real pendDoc() with one pending item, as when a decision is open */
      const keep=pendItems; pendItems=()=>[{id:'cap',t:'확인할 중요 소식 1건: 외국인 선수 계약 확인'}];
      try{ UI._pendAck=null; UI.cfm={k:'adv',v:'',doc:pendDoc()}; }finally{ pendItems=keep; } cfmRender(); });
    await wait(300); const dlg=await page.screenshot();
    await page.evaluate(()=>{ UI.cfm=null; cfmRender(); });
    return [home,dlg];
  },
  /* 15: game plan, defense tab (.seg 우투/좌투, 적극/보통/최소) */
  15:async(page)=>{
    await page.evaluate(()=>{ closeSheets(); A.go('roster:gplan'); });
    await wait(500); return [await page.screenshot()];
  },
  /* 18: medical body map, a sub-tab row (FA) and settings, hit areas tinted */
  18:async(page,dev)=>{
    const out=[];
    for(const go of ['staff:med','transfer:fa','cfg:set']){
      await page.evaluate(go=>{ closeSheets(); A.go(go); },go); await wait(500);
      if(go==='staff:med')await page.evaluate(()=>{ const b=document.querySelector('#app .bmap'); if(b)b.scrollIntoView({block:'start'}); }); await wait(200);
      await page.evaluate(hitOverlay); out.push(await page.screenshot());
      await page.evaluate(()=>document.getElementById('__hit')?.remove());
      if(dev==='pc')break;
    }
    return out;
  },
  /* 8: live broadcast (3D), mid game */
  8:async(page)=>{
    await page.evaluate(()=>{ closeSheets();
      withRng(1203,()=>{ const h=G.user,a=G.teams.find(t=>t.id!==h).id,game=simGame(G.day,h,a,false); applyGame(G.day,h,a,game,false); const g=gameRecord(G.day,h,a,game,''); G.games=[g]; });
      UI.tab='home'; render(); A.cast(0); castJump(0,false); });
    await page.waitForFunction(()=>['ready','fallback'].includes(document.querySelector('#cs-3d')?.dataset.state),null,{timeout:120000}).catch(()=>{});
    await page.evaluate(()=>{ castFit(); const g=G.games[0]; castJump(Math.min(30,g.pbp.length-2),false); });
    await wait(2500); return [await page.screenshot()];
  },
};

(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const only=(process.env.ITEMS||'5,7,8,15,18').split(',');
  try{
    for(const dev of ['pc','m']){
      for(const item of only){
        const phone=dev==='m';
        const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
        page.on('pageerror',e=>console.error(dev,item,'pageerror',e.message));
        await page.route('https://**/*',r=>r.abort());
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
        await page.evaluate(boot);
        const shots=await SHOTS[item](page,dev);
        shots.forEach((b,i)=>fs.writeFileSync(path.join(outDir,`${item}-${dev}-${tag}${shots.length>1?'-'+(i+1):''}.png`),b));
        const sw=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
        console.log(item,dev,shots.length,'shots','scroll',sw.join('x'));
        await page.close();
      }
    }
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
