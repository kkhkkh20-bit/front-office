/* Screenshots for the job-offer setting and GM meal card (owner 12-12).
   bash build.sh, build the site, then node tools/shot-job-offer-1212.cjs <site dir> <out dir>. PC 1366x768 and 390x844; prints document scroll size. */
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
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user); G.cfg=G.cfg||{}; G.cfg.edrAck=true; UI.tab='home'; render(); }
const dims=page=>page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight].join('x'));
(async()=>{ fs.mkdirSync(outDir,{recursive:true}); const server=await serve(path.resolve(siteDir)); const browser=await chromium.launch({executablePath:exe});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m'; const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>console.error(dev,'pageerror',e.message)); await page.route(u=>!u.href.startsWith(server.url),r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>typeof window.fronttimeOpen==='function',null,{timeout:120000}); await page.evaluate(()=>window.fronttimeOpen()); await page.waitForFunction(()=>typeof buildWorld==='function'&&typeof A!=='undefined'&&typeof claimTeam==='function',null,{timeout:180000}); await page.evaluate(boot);
      const shot=async n=>{ await page.evaluate(()=>document.querySelectorAll('.tpn-w').forEach(e=>e.remove())); fs.writeFileSync(path.join(outDir,`${n}-${dev}.png`),await page.screenshot()); console.log(dev,n,'scroll',await dims(page)); };
      await page.evaluate(()=>{ closeSheets(); A.go('cfg:set'); A.itab('setg:run'); }); await wait(1500); await page.locator('#jobOfferCfg').scrollIntoViewIfNeeded(); await wait(300); await shot('cfg');
      await page.evaluate(()=>document.querySelectorAll('.tpn-w').forEach(e=>e.remove())); await page.click('#jobOfferCfg button[data-v="0"]'); await wait(800); console.log(dev,'noJobOffer',await page.evaluate(()=>G.noJobOffer)); await page.locator('#jobOfferCfg').scrollIntoViewIfNeeded(); await shot('cfg-off');
      await page.evaluate(()=>{ closeSheets(); UI.tab='me'; render(); }); await wait(1500);
      const vis=()=>page.evaluate(()=>{ const a=[...document.querySelectorAll('article.plc')].find(x=>x.textContent.includes('다른 단장과 식사')); return !!(a&&a.offsetParent); });
      if(!(await vis())){ const n=await page.locator('select').count(); outer: for(let i=0;i<n;i++){ const opts=await page.locator('select').nth(i).evaluate(s=>[...s.options].map(o=>o.value)); for(const v of opts){ await page.locator('select').nth(i).selectOption(v).catch(()=>{}); await wait(700); if(await vis()){ console.log(dev,'panel select',v); break outer; } } } }
      console.log(dev,'meal card',await page.evaluate(()=>{ const a=[...document.querySelectorAll('article.plc')].find(x=>x.textContent.includes('다른 단장과 식사')); if(!a)return 'none'; const h=[]; for(let e=a;e&&e!==document.body;e=e.parentElement){ const cs=getComputedStyle(e); if(cs.display==='none'||e.hidden)h.push(e.tagName+'.'+e.className); } if(!h.length)a.scrollIntoView({block:'center'}); return h.join(' < ')||'visible'; }));
      await wait(400); await shot('meal');
      await page.close(); } } finally{ await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
