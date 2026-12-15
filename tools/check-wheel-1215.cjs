/* cafe 12-15 (wheel): on PC, 설정 › 저장·기기 did not scroll with the mouse wheel (only by dragging the scrollbar).
   Cause: a packed column grew to its content but kept overflow:auto + overscroll-behavior:contain, which stops
   Chrome's wheel chaining to the real workspace scroller. Checks at 1366x768:
   1) for each screen, extra-tall content is added inside the inner box and page.mouse.wheel over it must raise
      the scroller's scrollTop; 2) no page scroll; 3) every menu tab: no element that grows with its content
      while holding overscroll-behavior:contain (a wheel trap). At 390x844: no horizontal overflow.
   CHROMIUM_EXECUTABLE_PATH=... node tools/check-wheel-1215.cjs   (SHOTS=<dir> writes screenshots) */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
/* route, inner box (wheel target), scroller that must move */
const CASES=[['cfg:save','.setx>.setc','.setx'],['cfg:info','.setx>.setc','.setx'],['cfg:uld','.setx>.setc','.setx'],
  ['staff:data','.dh-cmp>.sf-cmp','.dh-cmp'],['club:inv','.fvx-cmp>.sf-cmp','.fvx-cmp']];
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'wheel-1215-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]]){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; save(); render(); });
  const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
   if(m.sw>m.cw+1)bad(`${w} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${tag}: no page scroll`); }
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`wheel-${w}-${tag.replace(/:/g,'-')}.png`)}); } };
  for(const [rt,inner,scr] of CASES){
   await page.evaluate(rt=>{ G.stops=[]; A.go(rt); },rt); await page.waitForTimeout(300);
   await fit(rt);
   if(w<1100)continue;
   /* tall content inside the last inner box, as with many save slots or a long list */
   const box=await page.evaluate(([inner,scr])=>{ const I=[...document.querySelectorAll(inner)].filter(e=>e.getClientRects().length); const e=I[I.length-1], s=e&&e.closest(scr); if(!e||!s)return null;
     const d=document.createElement('div'); d.className='wheel-1215-fill'; d.style.cssText='height:1600px;flex:none'; e.appendChild(d); s.scrollTop=0; const r=e.getBoundingClientRect(), sr=s.getBoundingClientRect();
     return {x:r.left+r.width/2,y:Math.min(r.top+80,sr.bottom-20),over:s.scrollHeight>s.clientHeight+1}; },[inner,scr]);
   if(!box){ bad(`${w} ${rt}: ${inner} inside ${scr} not found`); continue; }
   await page.waitForTimeout(200);
   const hit=await page.evaluate(([x,y,inner])=>{ const e=document.elementFromPoint(x,y); return !!(e&&e.closest(inner)); },[box.x,box.y,inner]);
   await page.mouse.move(box.x,box.y); await page.mouse.wheel(0,500); await page.waitForTimeout(400);
   const top=await page.evaluate(scr=>{ const f=document.querySelector('.wheel-1215-fill'), s=f&&f.closest(scr); return s?s.scrollTop:-1; },scr);
   box.over&&hit&&top>0?good(`${w} ${rt}: wheel over ${inner} scrolls ${scr} (scrollTop ${Math.round(top)})`):bad(`${w} ${rt}: wheel did not scroll ${scr} (over=${box.over} hit=${hit} scrollTop=${top})`);
   await page.evaluate(()=>{ document.querySelectorAll('.wheel-1215-fill').forEach(e=>e.remove()); });
  }
  if(w>=1100){
   const routes=await page.evaluate(()=>{ const r=[]; for(const [k] of NAV)r.push(k); for(const t in SUBS)for(const [s] of SUBS[t])r.push(t+':'+s); return [...new Set(r)]; });
   let traps=0;
   for(const rt of routes){ try{ await page.evaluate(rt=>{ G.stops=[]; A.go(rt); },rt); }catch(e){ continue; } await page.waitForTimeout(120);
    const T=await page.evaluate(()=>{ const out=[]; for(const e of document.querySelectorAll('#app *')){ const cs=getComputedStyle(e); if(!/(auto|scroll)/.test(cs.overflowY)||cs.overscrollBehaviorY!=='contain'||e.scrollHeight>e.clientHeight+1||!e.getClientRects().length||!e.clientHeight)continue;
      const d=document.createElement('div'); d.style.cssText='height:3000px;flex:none'; e.appendChild(d); const grows=e.scrollHeight<=e.clientHeight+1; d.remove(); if(grows)out.push(String(e.className||e.tagName).slice(0,50)); } return [...new Set(out)]; });
    if(T.length){ traps++; bad(`${w} ${rt}: wheel trap (grows with content + overscroll-behavior:contain): ${T.join(', ')}`); } }
   if(!traps)good(`${w} ${routes.length} menu tabs: no wheel trap`);
  }
  errors.length?bad(`${w} page errors: ${errors.slice(0,3).join(' | ')}`):good(`${w} no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`FAIL ${fails}`:'PASS wheel 1215'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
