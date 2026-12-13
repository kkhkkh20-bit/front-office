/* Waiver list screenshots for ovr-leak-1212 (owner 12-12, cafe 마스터쉐프): other clubs' waived players show the scouted estimate.
   bash build.sh first, then: node tools/shot-ovr-leak-1212.cjs . <out dir>
   Puts three other-club players on waivers (display-only setup), opens 이적 > 웨이버·2차, 1366x768 and 390x844; prints the row text and scroll size. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const [siteDir,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg'};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function serve(root){ const s=http.createServer((q,r)=>{ let f=decodeURIComponent(q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; const p=path.join(root,f); if(!p.startsWith(path.resolve(root))||!fs.existsSync(p)||fs.statSync(p).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':TYPES[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); });
  return new Promise(res=>s.listen(0,'127.0.0.1',()=>res({url:`http://127.0.0.1:${s.address().port}/`,close:()=>s.close()}))); }
function boot(){ DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); }); ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[]; UI.title=false; UI.trimHidden=true; G.day=G.cal.open+30;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user);
  const out=[]; for(const t of G.teams.filter(t=>t.id!==G.user).slice(0,3)){ const q=domestic(t.id).filter(x=>!x.foreign&&!x.ys).sort((a,b)=>ovr(b)-ovr(a))[8]; q.team=null; q.wv={from:t.id,d:G.day,end:G.day+7,ok:true,paid:0,ep:-1,cl:[],c:{role:q.role,sal:q.sal,yrs:1}}; out.push(`${q.name}: 실제 ${dvo(q)} / 화면 ${ovrSeenTxt(q)}`); }
  UI.tab='transfer'; render(); return out; }
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await serve(path.resolve(siteDir)); const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message)); await page.route(u=>!u.href.startsWith(server.url),r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      console.log(dev,await page.evaluate(boot));
      await page.evaluate(()=>{ closeSheets(); A.go('transfer:kbo'); }); await wait(2000);
      console.log(dev,'rows',await page.evaluate(()=>[...document.querySelectorAll('.market-player-row')].slice(0,3).map(e=>e.innerText.replace(/\s+/g,' '))));
      fs.writeFileSync(path.join(outDir,`waiver-${dev}.png`),await page.screenshot());
      console.log(dev,'scroll',(await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])).join('x'));
      await page.close(); } }
  finally{ await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
