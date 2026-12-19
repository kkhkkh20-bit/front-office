/* Screenshots for the 12-20 record-table unification: player card 기록 (정규시즌·포스트시즌·수비), 역사 tab, departed-player window,
   amateur grade table, overseas player and returning/abroad domestic player season tables, box score. Each table: default columns,
   then after a column change, scrolled to the right end. Also reports page scroll (PC) and page horizontal overflow (390px).
   node tools/capture-rec-tables-1220.cjs <index.html> <out dir> */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0'); localStorage.removeItem('fo-cols');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.day=G.cal.open-1; for(let i=0;i<12;i++){ G.stops=[]; G.evs=[]; try{ advance('day'); }catch(x){} if(G.live)G.live=null; }
  G.stops=[]; closeSheets(); UI.tab='home'; render();
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* the table wrapper of a view: scroll it to the right end; returns wrapper facts */
const facts=sel=>{ const w=[...document.querySelectorAll(sel)].filter(e=>e.offsetParent)[0]; const r={found:!!w,pager:!!document.querySelector('.tw-pager,.twp,[data-a="twPage"]')};
  if(w){ r.sw=w.scrollWidth; r.cw=w.clientWidth; } const se=document.scrollingElement; r.pageScroll=se.scrollHeight>innerHeight+1; r.pageOverflowX=se.scrollWidth>innerWidth+1; return r; };
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=/^https?:/.test(file)?{url:file,close:async()=>{}}:await startHtmlServer(path.resolve(file)); /* a URL serves index.html with its asset files */ const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of Object.keys(VIEW)){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone}); page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot);
      const shot=async(name,sel)=>{ await wait(250); await page.evaluate(sel=>{ const w=[...document.querySelectorAll(sel)].filter(e=>e.offsetParent).pop(); if(w)w.scrollIntoView({block:'center'}); },sel); await wait(150); const f1=await page.evaluate(facts,sel); await page.screenshot({path:path.join(outDir,`${dev}-${name}.png`)});
        await page.evaluate(sel=>{ for(const w of document.querySelectorAll(sel))w.scrollLeft=w.scrollWidth; },sel); await wait(200);
        await page.screenshot({path:path.join(outDir,`${dev}-${name}-end.png`)}); console.log(dev,name,JSON.stringify(f1)); };
      const cols=async(key,keys)=>{ await page.evaluate(([k,v])=>{ const s=JSON.parse(localStorage.getItem('fo-cols')||'{}'); s[k]=v; localStorage.setItem('fo-cols',JSON.stringify(s)); UI._colStore=null; renderSheet(); render(); },[key,keys]); };
      /* a club hitter with seasons; postseason lines added for the picture only (page memory, nothing saved) */
      /* picture-only past seasons (page memory, nothing saved): a lite world starts without history */
      const id=await page.evaluate(()=>{ const y=G.year, mk=(p,k)=>{ const L=[]; for(let i=k;i>=1;i--){ const pa=420+i*13; L.push(Object.assign({},ZB,{y:y-i,t:i===k?G.teams.find(t=>t.id!==p.team).id:p.team,lvl:'1군',g:120+i,pa,ab:pa-50,h:Math.round((pa-50)*.28),d:22,tr:2,hr:8+i,rbi:50+i,r:55,bb:42,so:80,sb:6,cs:2,sh:2,sf:4,hbp:4})); } p.hist=L.concat(p.hist||[]); };
        const P=playersOf(G.user).filter(p=>!p.isP&&!p.prospect&&!p.foreign); const p=P[0], q=P[1]; mk(p,6); mk(q,7);
        p.psY={[y-1]:{t:p.team,g:5,pa:21,ab:18,h:6,hr:1,rbi:3,bb:2,so:4},[y-2]:{t:p.team,g:3,pa:12,ab:11,h:2,hr:0,rbi:1,bb:1,so:3}};
        for(const h of p.hist)if(h.lvl==='1군'&&!h.fd)h.fd={[p.pos]:{g:h.g,gs:h.g-6,o:h.g*24,po:h.g*2,a:h.g*3,e:5}};
        archPlayer(q); delete G.players[q.id]; window.__aid=q.id; return p.id; });
      await page.evaluate(id=>{ A.player(String(id)); UI.ptab='rec'; UI.cSea='reg'; renderSheet(); },id);
      await shot('card-reg','#sheet .pf-rec-season .colx');
      await page.evaluate(()=>{ UI.cSea='ps'; renderSheet(); }); await shot('card-ps','#sheet .pf-rec-season .colx');
      await cols('pps-b',['g','pa','ab','avg','h','hr','rbi','bb','so','ops']); await shot('card-ps-cols','#sheet .pf-rec-season .colx');
      await page.evaluate(()=>{ UI.cSea='fd'; renderSheet(); }); await shot('card-fd','#sheet .pf-rec-season .colx');
      await page.evaluate(()=>{ UI.cSea='reg'; UI.ptab='story'; renderSheet(); }); await shot('card-hist','#sheet .pfh .colx');
      await page.evaluate(id=>{ const R=pfHistRows(G.players[id]); UI.pfHy={id,y:R[0].y}; renderSheet(); },id); await shot('card-hist-season','#sheet .pfh .colx');
      await cols('pfh-b',['lg','g','pa','ab','avg','hits','hr','rbi','sb','bb','so','obp','slg','ops','war','how','aw']); await shot('card-hist-cols','#sheet .pfh .colx');
      await page.evaluate(()=>{ UI.pfHy=null; });
      /* departed player */
      const aid=await page.evaluate(()=>window.__aid??null);
      if(aid!=null){ await page.evaluate(aid=>{ closeSheets(); UI.sheet=aid; UI.cSea='reg'; renderSheet(); },aid);
        const n=await page.evaluate(()=>({tables:document.querySelectorAll('#sheet table').length,mst:document.querySelectorAll('#sheet table.mst').length,pfh:document.querySelectorAll('#sheet .pfh').length}));
        console.log(dev,'arch tables',JSON.stringify(n)); await shot('arch','#sheet .colx'); }
      else console.log(dev,'arch none');
      /* amateur grade table */
      /* amateur grade table: a rookie batter with high-school lines, shown as a prospect card (page memory only) */
      const amId=await page.evaluate(()=>{ const p=Object.values(G.players).find(p=>p.amY&&p.amY.length>1&&!p.isP&&p.team===G.user)||Object.values(G.players).find(p=>p.amY&&p.amY.length>1&&!p.isP); if(!p)return null; p.prospect=true; return p.id; });
      if(amId!=null){ await page.evaluate(k=>{ closeSheets(); A.player(String(k)); UI.ptab='rec'; renderSheet(); },amId); await shot('am','#sheet .colx');
        await cols('amy-b',['g','pa','avg','ops','hr','rbi','bb','so','bbk']); await shot('am-cols','#sheet .colx'); }
      else console.log(dev,'amateur none');
      /* overseas league player and a domestic player abroad (one table: domestic + overseas seasons) */
      const ov=await page.evaluate(()=>{ const ab=(G.abroad||[]).find(a=>!a.foreign&&a.end==null&&!a.back); let w=null; try{ for(const lg of Object.keys(G.wps||{})){ const L=G.wps[lg]; const arr=Array.isArray(L)?L:Object.values(L||{}); w=arr.find(e=>e&&e.i!=null&&!e.P&&(e.L||[]).length>=2); if(w)break; } }catch(x){} return {ab:ab?ab.id:null,w:w?w.i:null}; });
      console.log(dev,'ov ids',JSON.stringify(ov));
      for(const [k,v] of [['ovs',ov.w],['ovd',ov.ab]]){ if(v==null)continue; await page.evaluate(v=>{ closeSheets(); UI.ptab='rec'; A.ovlPlayer(String(v)); UI.ptab='rec'; render(); renderSheet(); },v); await shot(k,'.ov-rec .colx'); }
      /* box score of a played game */
      const gi=await page.evaluate(()=>{ const i=(G.games||[]).map((g,i)=>[g,i]).filter(([g])=>g&&g.box&&(g.home===G.user||g.away===G.user)).map(x=>x[1]).pop(); return i??null; });
      if(gi!=null){ await page.evaluate(i=>{ closeSheets(); UI.game=i; UI.gtab='box'; renderSheet(); },gi); await shot('box','#sheet .colx'); }
      else console.log(dev,'box none');
      await page.close(); }
  } finally { await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
