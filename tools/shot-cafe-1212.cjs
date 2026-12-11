/* Screenshots for the cafe-1212 fixes.
   bash build.sh first (index.html + assets/ served from the repo root), then
   node tools/shot-cafe-1212.cjs . <out dir>
   lineup: an agreed game plan that swaps LF/RF and the 1st/9th batters; 전력 구성, 포지션 진단 and 경기 운영 should show the same nine.
   faces: every photo of our club before and after the main color changes (all caps should follow, v6c/v13/v18/v27 alike).
   Viewports 1366x768 and 390x844; prints document scroll size (PC: no page scroll, 390: no horizontal overflow). */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const [siteDir,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg'};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function serve(root){ const s=http.createServer((q,r)=>{ let f=decodeURIComponent(q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; const p=path.join(root,f); if(!p.startsWith(path.resolve(root))||!fs.existsSync(p)||fs.statSync(p).isDirectory()){ r.writeHead(404); r.end(); return; } r.writeHead(200,{'Content-Type':TYPES[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); });
  return new Promise(res=>s.listen(0,'127.0.0.1',()=>res({url:`http://127.0.0.1:${s.address().port}/`,close:()=>s.close()}))); }
function boot(){ DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); }); ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[]; UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user); UI.tab='home'; render(); }
function plan(){ const U=G.user, ln=gpNat(U).lnR.map(x=>[...x]); const iL=ln.findIndex(x=>x[1]==='LF'), iR=ln.findIndex(x=>x[1]==='RF'); ln[iL][1]='RF'; ln[iR][1]='LF'; const t=ln[0]; ln[0]=ln[8]; ln[8]=t;
  G.gplan={tid:U,mid:G.mgr[U].id,d:G.day,y:G.year,L:{lnR:ln.map(x=>[...x]),lnL:ln.map(x=>[...x])}}; return ln.map(([id,pos])=>G.players[id].name+':'+pos).join(' '); }
function faceGrid(){ const ps=Object.values(G.players).filter(p=>p.team===G.user&&!p.persona).sort((a,b)=>a.id-b.id); const old=document.getElementById('__fg'); if(old)old.remove();
  const d=document.createElement('div'); d.id='__fg'; Object.assign(d.style,{position:'fixed',inset:0,background:'#111',zIndex:2147483647,display:'flex',flexWrap:'wrap',alignContent:'flex-start',gap:'2px',padding:'4px',overflow:'hidden'});
  let wait=0; for(const p of ps){ let u=null; try{ u=faceSVG(p); }catch(e){} if(!u||u===F6WAIT)wait++; const im=document.createElement('img'); im.src=u||''; im.width=im.height=58; im.title=String((G.f6||{})[p.id]); d.appendChild(im); }
  document.body.appendChild(d); return wait; }
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await serve(path.resolve(siteDir)); const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message)); await page.route(u=>!u.href.startsWith(server.url),r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000}); await page.evaluate(boot);
      console.log(dev,'plan',await page.evaluate(plan));
      for(const go of ['roster:depth','roster:diag','roster:gplan']){ await page.evaluate(go=>{ closeSheets(); A.go(go); },go); await wait(1500);
        fs.writeFileSync(path.join(outDir,`lineup-${go.split(':')[1]}-${dev}.png`),await page.screenshot()); console.log(dev,go,'scroll',(await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])).join('x')); }
      if(dev==='pc'){ for(const tag of ['before','after']){ if(tag==='after')await page.evaluate(()=>{ setTeamLogo(G.user,{c1:'#1e9b48'}); render(); });
          let n=99; for(let i=0;i<40&&n>0;i++){ n=await page.evaluate(faceGrid); await wait(500); } await page.evaluate(faceGrid); await wait(1500); await page.evaluate(faceGrid); await wait(500);
          fs.writeFileSync(path.join(outDir,`faces-${tag}.png`),await page.screenshot()); console.log('faces',tag,'waiting',n); await page.evaluate(()=>document.getElementById('__fg')?.remove()); }
        await page.evaluate(()=>{ closeSheets(); A.go('roster:list'); }); await wait(2500); fs.writeFileSync(path.join(outDir,'roster-after-pc.png'),await page.screenshot()); }
      await page.close(); } }
  finally{ await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exitCode=1; });
