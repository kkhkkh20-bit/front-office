/* Screenshots for the 12-18 entry QC: entry screen (send-down button off with the reason) and the player sheet entry card, PC and 390px.
   node tools/capture-entry-qc-1218.cjs <index.html> <out dir> */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user);
  const PS=playersOf(G.user); for(const p of PS)if(p.e1&&!healthy(p)){ p.e1=false; p.downDay=G.day; }
  PS.filter(p=>p.e1&&!p.isP).slice(9).forEach(p=>{ p.e1=false; p.downDay=G.day; }); PS.filter(p=>!p.isP&&!p.e1).forEach(p=>{ p.downDay=G.day; });
  const X=PS.find(p=>p.e1&&!p.isP&&!p.foreign); window.__X=X.id; UI.tab='home'; render();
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
      const info=await page.evaluate(()=>{ const b=document.querySelector(`[data-a="reqDown"][data-v="${window.__X}"]`); if(!b)return null; b.scrollIntoView({block:'center'}); const r=b.closest('.item'); return {disabled:b.disabled,why:(r.querySelector('.ent-why')||{}).textContent||'',ow:document.documentElement.scrollWidth>innerWidth+1,ps:document.scrollingElement.scrollHeight>innerHeight+1}; });
      console.log(dev,'entry',JSON.stringify(info)); await wait(200); fs.writeFileSync(path.join(outDir,`${dev}-entry.png`),await page.screenshot());
      await page.evaluate(()=>{ A.player(window.__X); UI.ptab='mgmt'; renderSheet(); }); await wait(500);
      const s=await page.evaluate(()=>{ const b=document.querySelector(`#sheet [data-a="reqDown"]`); if(!b)return null; b.scrollIntoView({block:'center'}); return {disabled:b.disabled,txt:b.closest('section').textContent.slice(0,260),ow:document.documentElement.scrollWidth>innerWidth+1}; });
      console.log(dev,'sheet',JSON.stringify(s)); await wait(200); fs.writeFileSync(path.join(outDir,`${dev}-sheet.png`),await page.screenshot());
      await page.close(); } }
  finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
