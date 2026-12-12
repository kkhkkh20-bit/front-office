/* Screenshots for the 12-12 incidents feature: 리그 > 역사 > 사건·징계 at 1366x768 and 390x844.
   node tools/capture-incidents-1212.cjs <index.html> <out dir>
   Entries come from the real engine functions (bench-clear ruling, ejection ruling, rain stoppage, doping), not hand-written rows.
   Prints page scroll size: PC must not scroll the page, 390px must not overflow horizontally. */
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+20;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user);
  const ai=G.teams.filter(x=>x.id!==G.user).map(x=>x.id), [h,a]=ai;
  /* bench clearing ruling (lv found by the same hash the game uses) */
  const bat=depth(h).start[0], pit=depth(a).sp[0]; initPers(bat); bat.pers.temp=19;
  const S={h:{tid:h,start:[],pitchers:[],order:[],posOf:{}},a:{tid:a,start:[],pitchers:[pit.id],order:[],posOf:{}}};
  const g={pbp:[[1,depth(h).start[1].id,pit.id,'HR',0,[0,0,0],1,0,1],[1,bat.id,pit.id,'HBP',0,[bat.id,0,0],0,0,1]],S};
  for(let i=0;i<200;i++){ const P=kbnBenchPlan(G.day-i,h,a,g,{k:1}); if(P&&P.lv===2){ G.day-=i; kbnBench(G.day,h,a,g,{k:1,trig:'retal'}); G.day+=i; break; } }
  /* ejection ruling for the user club */
  const ub=depth(G.user).start[0]; const r=[13,ub.id,pit.id,'K',1,[0,0,0],0,0,0]; r[15]={v:1,pitches:[{t:'직구',v:145,x:.985,y:.5,res:'루킹 삼진',b:1,s:2}]};
  const ug={pbp:[r],S:{h:{tid:G.user,start:[],pitchers:[],order:[],posOf:{}},a:S.a}};
  for(let i=0;i<300;i++){ delete ug._inc; const L=gameIncidents(G.day+i,G.user,a,ug); if(L.some(x=>x.kind==='eject')){ incRulings(G.day,G.user,a,ug,L); break; } }
  /* rain stoppage on a real simulated game, then doping */
  const gm=simGame(G.day,ai[2],ai[3],false,{halt:{inn:4}}); if(gm.susp)suspPark(G.day,ai[2],ai[3],gm);
  dopeHit(depth(ai[4]).start[2],G.day);
  UI.tab='league'; UI.it=UI.it||{}; UI.it.histv='inc'; A.go('league:hist');
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const dev of ['pc','m']){
      const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone,deviceScaleFactor:2});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot); await wait(600);
      fs.writeFileSync(path.join(outDir,`incidents-${dev}.png`),await page.screenshot());
      const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,vw:innerWidth,vh:innerHeight,rows:document.querySelectorAll('.inc-list tbody tr').length,sum:(document.querySelector('.inc-list')?.previousElementSibling?.textContent||'').trim()}));
      console.log(dev,JSON.stringify(m),dev==='pc'?(m.sh<=m.vh?'PASS no page scroll':'FAIL page scroll'):(m.sw<=m.vw?'PASS no horizontal overflow':'FAIL horizontal overflow'));
      await page.close();
    }
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
