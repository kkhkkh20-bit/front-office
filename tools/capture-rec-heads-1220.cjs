/* Screenshots for the 12-20 record-table follow-up: the domestic 기록 tab, the amateur 학년별 기록 card and the overseas
   시즌별 기록 card (overseas only, and domestic + overseas) at 1366x768 and 390px, each scrolled so the card title row is on top.
   Reports where the 열 설정 button sits (same row as the title?), the 구단 column alignment and page scroll / overflow.
   node tools/capture-rec-heads-1220.cjs <index.html | http url> <out dir> [prefix] */
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir,prefix='']=process.argv.slice(2);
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
/* facts of the visible record head: the title row, whether the column button shares it, the 구단 cell alignment */
const facts=sel=>{ const c=[...document.querySelectorAll(sel)].filter(e=>e.offsetParent)[0]; const r={found:!!c};
  if(c){ const h=c.querySelector('.rec-h')||c.querySelector('.st-head'), b=c.querySelector('[data-a="colEdit"]'), t=h&&h.querySelector('h2,h3,.eyebrow');
    r.title=t?t.textContent.trim():''; if(h&&b&&t){ const hr=t.getBoundingClientRect(), br=b.getBoundingClientRect(); r.btnSameRow=Math.abs((hr.top+hr.bottom)/2-(br.top+br.bottom)/2)<8; r.btnRight=br.right>h.getBoundingClientRect().right-40; }
    const club=c.querySelector('td.st-club'); r.clubAlign=club?getComputedStyle(club).textAlign:null;
    r.head=[...c.querySelectorAll('table thead th')].slice(0,6).map(e=>e.textContent.trim()).join('|');
    r.segs=[...c.querySelectorAll('.seg')].map(e=>e.className).join(' / '); }
  const se=document.scrollingElement; r.pageScroll=se.scrollHeight>innerHeight+1; r.pageOverflowX=se.scrollWidth>innerWidth+1; return r; };
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=/^https?:/.test(file)?{url:file,close:async()=>{}}:await startHtmlServer(path.resolve(file)); const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of Object.keys(VIEW)){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone}); page.on('pageerror',e=>console.error(dev,'pageerror',e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot);
      const shot=async(name,sel)=>{ await wait(400); await page.evaluate(sel=>{ const c=[...document.querySelectorAll(sel)].filter(e=>e.offsetParent)[0]; if(!c)return; c.scrollIntoView({block:'start'}); let a=c.parentElement; while(a&&a.scrollHeight<=a.clientHeight+1)a=a.parentElement; if(a)a.scrollTop-=120; /* clear the sticky sheet bar */ },sel); await wait(250);
        console.log(prefix+dev,name,JSON.stringify(await page.evaluate(facts,sel))); await page.screenshot({path:path.join(outDir,`${prefix}${dev}-${name}.png`)}); };
      /* picture-only past seasons, one 2군 season so the 1군만/2군 포함/2군만 buttons show (page memory, nothing saved) */
      const id=await page.evaluate(()=>{ const y=G.year, p=playersOf(G.user).filter(p=>!p.isP&&!p.prospect&&!p.foreign)[0], L=[];
        for(let i=5;i>=1;i--){ const pa=420+i*13; L.push(Object.assign({},ZB,{y:y-i,t:i===5?G.teams.find(t=>t.id!==p.team).id:p.team,lvl:i===5?'퓨처스':'1군',g:120+i,pa,ab:pa-50,h:Math.round((pa-50)*.28),d:22,tr:2,hr:8+i,rbi:50+i,r:55,bb:42,so:80,sb:6,cs:2,sh:2,sf:4,hbp:4})); }
        p.hist=L.concat(p.hist||[]); p.psY={[y-1]:{t:p.team,g:5,pa:21,ab:18,h:6,hr:1,rbi:3,bb:2,so:4}}; return p.id; });
      await page.evaluate(id=>{ closeSheets(); A.player(String(id)); UI.ptab='rec'; UI.cSea='reg'; renderSheet(); },id); await shot('dom','#sheet .pf-rec-season');
      const amId=await page.evaluate(()=>{ const p=Object.values(G.players).find(p=>p.amY&&p.amY.length>1&&!p.isP&&p.team===G.user)||Object.values(G.players).find(p=>p.amY&&p.amY.length>1&&!p.isP); if(!p)return null; p.prospect=true; return p.id; });
      if(amId!=null){ await page.evaluate(k=>{ closeSheets(); A.player(String(k)); UI.ptab='rec'; renderSheet(); },amId); await shot('am','#sheet .am-rec'); } else console.log(dev,'amateur none');
      const ov=await page.evaluate(()=>{ const ab=(G.abroad||[]).find(a=>!a.foreign&&a.end==null&&!a.back); let w=null; try{ for(const lg of Object.keys(G.wps||{})){ const L=G.wps[lg]; const arr=Array.isArray(L)?L:Object.values(L||{}); w=arr.find(e=>e&&e.i!=null&&!e.P&&(e.L||[]).length>=2); if(w)break; } }catch(x){} return {ab:ab?ab.id:null,w:w?w.i:null}; });
      for(const [k,v] of [['ovs',ov.w],['ovd',ov.ab]]){ if(v==null){ console.log(dev,k,'none'); continue; } await page.evaluate(v=>{ closeSheets(); UI.ptab='rec'; A.ovlPlayer(String(v)); UI.ptab='rec'; render(); renderSheet(); },v); await shot(k,'.ov-rec'); }
      await page.close(); }
  } finally { await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
