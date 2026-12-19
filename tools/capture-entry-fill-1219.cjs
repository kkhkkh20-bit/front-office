/* Screenshots for the 12-19 entry fill (cafe 1165): after a GM send-down the reply names who the manager put in; a call-up request the same day
   takes that slot back. PC 1366x768 and 390px. node tools/capture-entry-fill-1219.cjs <index.html> <out dir> */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+30;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user); const m=G.mgr[G.user]; m.rel=90; m.ego=30;
  const PS=playersOf(G.user); for(const p of PS){ delete p.downDay; } entryManage(G.user,false,true);
  const core=new Set(Object.values(depth(G.user).ln).map(p=>p.id)); window.__C=PS.filter(p=>p.e1&&!p.isP&&!core.has(p.id)&&entryDownWhy(p)==='').map(p=>p.id); UI.tab='home'; render();
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file)); const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of Object.keys(VIEW)){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone}); page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot);
      await page.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.roster='ent'; A.go('roster'); }); await wait(500);
      const info=await page.evaluate(()=>{ let id=null; for(const c of window.__C){ A.reqDown(c); if(!G.players[c].e1){ id=c; break; } } const n=id!=null?document.querySelector(`[data-a="player"][data-v="${id}"]`):null; const t=UI.entMsg&&UI.entMsg.t;
        const row=document.querySelector('.ent-r .note'); if(row)row.scrollIntoView({block:'center'}); return {id,t,ow:document.documentElement.scrollWidth>innerWidth+1,ps:document.scrollingElement.scrollHeight>innerHeight+1,shown:!!row,inRow:!!n}; });
      console.log(dev,'down',JSON.stringify(info)); await wait(300); fs.writeFileSync(path.join(outDir,`${dev}-entry-down.png`),await page.screenshot());
      await page.close(); }
  } finally { await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
