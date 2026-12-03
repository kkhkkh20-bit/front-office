/* Owner 12-03: "위에 글씨 많아서 밑에 표 안보이거나 드래그 안되거나 ui 이상한거" -- walk every side-menu screen, its sub tabs and inner tabs on
   PC (1366x768, 1280x720) and phone (390x844) and report: PC page scroll, 390 horizontal overflow, clipped overflow:hidden boxes, the main
   table's visible height vs the viewport, tiny scroll boxes and nested scroll boxes. AUDIT=1 only reports (screenshots of flagged screens in OUT);
   without it the hard rules (PC no page scroll, 390 no horizontal overflow, no page errors, renders stay pure) fail the run.
   SIZES="1366x768,390x844" narrows the sizes; ONLY="trade,staff:med" narrows screens (route substrings). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.SCREEN_SPACE_OUT||path.join(os.tmpdir(),'screen-space-1203'),AUDIT=!!process.env.AUDIT,ONLY=process.env.ONLY||'';
/* Known engine lazy inits that run on first render (engine-owned, reported 12-03): anaMarket() refills the analyst market monthly with R(); crewMkt() builds the cheer-crew market. */
const KNOWN_IMPURE=['staff:anl','club:fans >mg_club_fans:crew'];
const SIZES=(process.env.SIZES||'1366x768,1280x720,390x844').split(',').map(s=>s.split('x').map(Number));
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'space-1203-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;const report=[];
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of SIZES){
  const touch=width<768,ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();});
  const routes=await page.evaluate(()=>{const out=[];const seen=new Set();const add=r=>{if(!seen.has(r)){seen.add(r);out.push(r);}};
   for(const [k] of FM_SIDE.flat()){const [a,t,s]=k.split(':');if(a!=='tab'&&a!=='go')continue;if(SUBS[t]){if(s)add(t+':'+s);for(const [v] of SUBS[t])add(t+':'+v);}else add(t);}return out;});
  const measure=()=>page.evaluate(([W,H])=>{
   const vis=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
   const root=document.querySelector('main.content')||document.body,de=document.documentElement;
   const clipRect=e=>{let r=e.getBoundingClientRect(),t=Math.max(0,r.top),b=Math.min(H,r.bottom);for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const cs=getComputedStyle(a);if(cs.overflowY!=='visible'){const ar=a.getBoundingClientRect();t=Math.max(t,ar.top);b=Math.min(b,ar.bottom);}}return Math.max(0,b-t);};
   const name=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.classList.length?'.'+[...e.classList].slice(0,3).join('.'):'');
   const path_=e=>{const p=[];for(let a=e;a&&a!==root&&p.length<4;a=a.parentElement)p.unshift(name(a));return p.join('>');};
   const f={pageScroll:de.scrollHeight-H,hOverflow:de.scrollWidth-W,clipped:[],tiny:[],nested:[],table:null};
   const ups=[];for(let a=root;a&&a!==document.body;a=a.parentElement)ups.push(a); /* main.content and the shell around it clip too (ws-frame pages never scroll the document) */
   const all=[...ups,...root.querySelectorAll('*')].filter(vis);
   for(const e of all){const cs=getComputedStyle(e);
    if((cs.overflowY==='hidden'||cs.overflowY==='clip')&&e.clientHeight>30&&e.scrollHeight>e.clientHeight+24&&!/ellipsis/.test(cs.textOverflow)&&cs.webkitLineClamp==='none'&&e.querySelector('button,table,tr,li,.fbox,p,div'))f.clipped.push(path_(e)+' '+e.clientHeight+'/'+e.scrollHeight);
    if((cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+10){
     if(e.clientHeight<Math.min(300,H*0.38))f.tiny.push(path_(e)+' '+e.clientHeight+'/'+e.scrollHeight);
     for(let a=e.parentElement;a&&a!==root;a=a.parentElement){const ac=getComputedStyle(a);if((ac.overflowY==='auto'||ac.overflowY==='scroll')&&a.scrollHeight>a.clientHeight+10){f.nested.push(path_(e)+' in '+name(a));break;}}}}
   /* main table: the visible table with most rows (or the biggest list) */
   const tabs=[...root.querySelectorAll('table')].filter(vis).map(t=>({t,n:t.querySelectorAll('tbody tr,tr').length})).filter(x=>x.n>=6).sort((a,b)=>b.n-a.n);
   if(tabs[0]){const t=tabs[0].t,r=t.getBoundingClientRect(),v=clipRect(t);f.table={sel:path_(t),rows:tabs[0].n,top:Math.round(r.top),full:Math.round(r.height),vis:Math.round(v),ratio:+(v/H).toFixed(2)};}
   f.text=(root.innerText||'').length;return f;},[width,height]);
  const shot=async tag=>{const p=path.join(OUT,`${tag.replace(/[^\w가-힣:-]+/g,'_').replace(/:/g,'-')}-${width}.png`);await page.screenshot({path:p});return p;};
  const go=async r=>page.evaluate(r=>{closeSheets&&closeSheets();UI.clubInspect=null;UI.clubExt=null;if(r.includes(':'))A.go(r);else A.tab(r);},r);
  for(const r of routes){if(ONLY&&!ONLY.split(',').some(o=>r===o||r.includes(o)))continue;
   await go(r);await page.waitForTimeout(80);
   const visit=async(tag,depth)=>{const before=await page.evaluate(()=>JSON.stringify(G));const m=await measure();const after=await page.evaluate(()=>{render();return JSON.stringify(G);});
    const flags=[];if(width>=1100&&m.pageScroll>1)flags.push('PAGE-SCROLL '+m.pageScroll);if(width<768&&m.hOverflow>1)flags.push('H-OVERFLOW '+m.hOverflow);
    if(m.clipped.length)flags.push('clipped');if(m.tiny.length)flags.push('tiny-scroll');if(m.nested.length)flags.push('nested-scroll');
    if(m.table&&m.table.full>m.table.vis+20&&m.table.ratio<0.4)flags.push('table-squeezed '+m.table.ratio+' top '+m.table.top);
    if(before!==after)flags.push('IMPURE');
    const hard=flags.filter(x=>/^(PAGE-SCROLL|H-OVERFLOW)/.test(x)||x==='IMPURE'&&!KNOWN_IMPURE.some(k=>tag.startsWith(k)));if(hard.length&&!AUDIT)fails++;
    const row={size:width+'x'+height,tag,flags,...m};if(flags.length||process.env.SHOTS)row.shot=await shot(tag);report.push(row);
    console.log((flags.length?'FLAG ':'ok   ')+width+' '+tag+(flags.length?' :: '+flags.join(', '):''));
    if(depth<2){const used=(tag.match(/>([^:\s]+):/g)||[]).map(s=>s.slice(1,-1));
     const its=await page.evaluate(()=>[...document.querySelectorAll('main.content [data-a="itab"]')].filter(b=>b.getClientRects().length&&!b.classList.contains('on')).map(b=>b.dataset.v));
     for(const v of its.filter(v=>!used.includes(v.split(':')[0]))){const st=await page.evaluate(()=>JSON.stringify(UI.it||{}));await page.evaluate(v=>A.itab(v),v);await page.waitForTimeout(60);await visit(tag+' >'+v,depth+1);await page.evaluate(s=>{UI.it=JSON.parse(s);render();},st);await go(r);}}};
   await visit(r,0);}
  if(errors.length){fails++;console.error('FAIL '+width+' page errors: '+[...new Set(errors)].slice(0,5).join(' | '));}
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify(report,null,1));
 console.log(`screen space 1203: ${report.filter(r=>r.flags.length).length} flagged of ${report.length}; ${fails} hard failures (${OUT})`);process.exit(fails&&!AUDIT?1:0);
})();
