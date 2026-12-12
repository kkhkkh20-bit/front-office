/* DRS 12-12 screenshots (stats room defense table, player percentile card, batted-ball tab): node tools/capture-drs-1212.cjs <repo> <index.html> <outDir> */
const fs=require('node:fs'), path=require('node:path');
const [repo,file,outDir]=process.argv.slice(2);
const {chromium}=require('playwright');
const {startHtmlServer}=require(path.join(repo,'tools/lib/ui-server.cjs'));
const exe='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(days){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  let n=0; while(n++<400&&!(period()==='season'&&G.day>=G.cal.open+days)){ G.live=null; G.res=null; G.stops=[];
    for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
    if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
    if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
    try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
  G.evs=[]; G.stops=[]; UI.tab='home'; render();
  const B=ownedOf(G.user).filter(p=>!p.isP).map(p=>({p,d:dzSeason(seasonTotal(p,G.year,'1군'))})).filter(x=>x.d).sort((a,b)=>b.d.ch-a.d.ch);
  window.__def=B[0]&&B[0].p.id; const d=B[0]&&B[0].d;
  return [period(),G.day-G.cal.open,window.__def,d&&d.pos,d&&d.ch,d&&+d.oaa.toFixed(2),d&&+d.drs.toFixed(2)];
}
async function sheet(page,id,tab,scrollSel){
  await page.evaluate(([id,tab])=>{ closeSheets(); A.player(id); A.ptab(tab); },[id,tab]); await wait(500);
  const out=[await page.screenshot()];
  if(scrollSel){ const ok=await page.evaluate(sel=>{ const e=document.querySelector(sel); if(!e)return false; e.scrollIntoView({block:'start'}); return true; },scrollSel); if(ok){ await wait(300); out.push(await page.screenshot()); } }
  return out;
}
const scrollTo=async(page,re)=>{ const ok=await page.evaluate(src=>{ const re=new RegExp(src); const e=[...document.querySelectorAll('.pct-r span:first-child,.eyebrow,th')].find(x=>re.test(x.textContent)); if(!e)return false; e.scrollIntoView({block:'center'}); return true; },re); if(ok)await wait(300); return ok; };
const SHOTS={
  stats:async page=>{ await page.evaluate(()=>{ closeSheets(); UI.stx={}; A.recGo('def:drs'); }); await wait(700); return [await page.screenshot()]; },
  statsSS:async page=>{ await page.evaluate(()=>{ UI.stx={...(UI.stx||{}),dpos:'SS'}; render(); }); await wait(700); const a=await page.screenshot();
    await page.evaluate(()=>{ const e=document.querySelector('.stx-scroll'); if(e)e.scrollLeft=e.scrollWidth; }); await wait(200); const b=await page.screenshot(); await page.evaluate(()=>{ UI.stx={}; }); return [a,b]; },
  card:async page=>{ const id=await page.evaluate(()=>window.__def); await page.evaluate(id=>{ closeSheets(); A.player(id); A.ptab('rec'); },id); await wait(600); await scrollTo(page,'^OAA$'); return [await page.screenshot()]; },
  bip:async page=>{ const id=await page.evaluate(()=>window.__def); await page.evaluate(id=>{ closeSheets(); A.player(id); A.ptab('bip'); },id); await wait(600);
    await scrollTo(page,'^OAA\\(아웃 기여\\)$'); const a=await page.screenshot(); await scrollTo(page,'수비 추적'); return [a,await page.screenshot()]; },
};
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      page.setDefaultTimeout(600000);
      console.log(dev,'boot',JSON.stringify(await page.evaluate(boot,45)));
      for(const k of Object.keys(SHOTS)){ const shots=await SHOTS[k](page);
        shots.forEach((b,i)=>fs.writeFileSync(path.join(outDir,`${k}-${dev}${shots.length>1?'-'+(i+1):''}.png`),b));
        const sw=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight]);
        console.log(k,dev,shots.length,'shots','scroll',sw.join('x')); }
      await page.close(); } }
  finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
