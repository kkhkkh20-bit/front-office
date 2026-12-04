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
const SIZES=(process.env.SIZES||'1366x768,1280x720,1600x900,1920x1080,390x844').split(',').map(s=>s.split('x').map(Number));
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
   if(tabs[0]){const t=tabs[0].t,r=t.getBoundingClientRect(),v=clipRect(t);f.table={sel:path_(t),rows:tabs[0].n,top:Math.round(r.top),full:Math.round(r.height),vis:Math.round(v),ratio:+(v/H).toFixed(2),stack:innerWidth<700&&!!t.closest(".ws-stack,.ws-own")};}
   /* owner 12-03 (이중탭): tab strips left inside the page; on PC every strip belongs in the shell's second row */
   f.tabRows=[...root.querySelectorAll('.seg.itabs,nav.subtabs')].filter(vis).filter(b=>b.querySelector('button.on')&&!b.closest('.fbox,.hw-panel,.sf-c,.tc-card')&&b.querySelectorAll(':scope>button').length>1&&!(b.previousElementSibling&&b.previousElementSibling.matches('h1,h2,h3,.fmd-h'))).length; /* a strip inside a dashboard card switches that card only and stays there */
   /* owner 12-03 (화면을 비율에 맞게 꽉 채워): leaf cards' union width, empty space under the last card, a column ending early, … while there is room */
   const mr=root.getBoundingClientRect(),mB=Math.min(H,mr.bottom),CARD='.card,.fbox,.hw-panel,.tc-card,section.card,.sf-c';
   const cards=[...root.querySelectorAll(CARD)].filter(vis).filter(e=>!e.querySelector(CARD)&&!e.closest('details:not([open])')).map(e=>e.getBoundingClientRect()).filter(r=>r.width>40&&r.height>20&&r.top<mB&&r.bottom>mr.top);
   if(cards.length){const L=Math.min(...cards.map(r=>r.left)),R=Math.max(...cards.map(r=>r.right)),B=Math.min(mB,Math.max(...cards.map(r=>r.bottom)));
    f.fillW=+((R-L)/Math.max(1,mr.width)).toFixed(2);f.emptyBelow=+(Math.max(0,mB-B)/H).toFixed(2);
    const cols={};for(const r of cards){const k=Math.round(r.left/40);cols[k]=Math.max(cols[k]||0,Math.min(mB,r.bottom));}
    const ends=Object.values(cols);f.shortCol=ends.length>1?+((Math.max(...ends)-Math.min(...ends))/H).toFixed(2):0;}
   f.ellipsis=[...root.querySelectorAll('*')].filter(e=>e.childElementCount===0&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&/ellipsis/.test(getComputedStyle(e).textOverflow)).length;
   const act=[...document.querySelectorAll('.fm-sub button.on,.fm-sub .fm-ttl')].map(b=>b.textContent.trim()).filter(Boolean);
   f.dupHead=[...root.querySelectorAll('h1,h2,h3')].filter(vis).map(h=>h.textContent.trim()).filter(t=>act.includes(t)).slice(0,3);
   /* owner 12-03: explanation boxes at the top of a page (move into (i) or shrink to one line) */
   f.topNote=[...root.querySelectorAll('.note,p.small.muted,p.muted,.tipme,.eyebrow+p')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.top<mr.top+170&&r.height>34&&(e.textContent||'').trim().length>60&&!e.closest('table,.fbox,dialog');}).map(e=>(e.textContent||'').trim().slice(0,40));
   /* owner 12-04 (phone): say each thing once, controls in a row share height, no lone label rows, no word split across lines */
   const norm=t=>String(t||'').replace(/[\s▾ⓘ]+/g,' ').replace(/\s*\d+\s*(명|건)?$/,'').trim();
   const heads=[...document.querySelectorAll('.fm-context strong,.fm-sub button.on,main.content nav.subtabs button.on,main.content h1,main.content h2,main.content h3,main.content .seg button.on')].filter(vis).filter(e=>e.getBoundingClientRect().top<200).map(e=>{const c=e.cloneNode(true);c.querySelectorAll('.hi-i,.cb-v,.sdot,i,em,small').forEach(x=>x.remove());return norm(c.textContent);}).filter(t=>t.length>=2);
   f.dupTop=[...new Set(heads.filter((t,i)=>heads.indexOf(t)!==i))];
   f.mixRows=[];for(const row of root.querySelectorAll('*')){if(!vis(row)||row.closest('table'))continue;const cs=[...row.children].filter(c=>vis(c)&&c.matches('button,select,input:not([type=checkbox]):not([type=radio]),.chips>button')&&c.getBoundingClientRect().height>14);if(cs.length<2)continue;const tops=cs.map(c=>Math.round(c.getBoundingClientRect().top));if(Math.max(...tops)-Math.min(...tops)>6)continue;const hs=cs.map(c=>c.getBoundingClientRect().height);if(Math.max(...hs)-Math.min(...hs)>4)f.mixRows.push(path_(row)+' '+hs.map(Math.round).join('/'));if(f.mixRows.length>4)break;}
   f.loneLabel=[...root.querySelectorAll('label,.fbar-l,.lbl,span.small')].filter(vis).filter(l=>{const t=(l.textContent||'').trim();if(!t||t.length>10||l.querySelector('select,input,button'))return false;const r=l.getBoundingClientRect(),par=l.parentElement;if(!par)return false;const sib=[...par.children].filter(c=>c!==l&&vis(c));if(!sib.length)return false;return sib.every(c=>{const q=c.getBoundingClientRect();return q.top>=r.bottom-2||q.bottom<=r.top+2;})&&sib.some(c=>c.matches('select,input,.seg,.chips')||c.querySelector('select'));}).slice(0,4).map(l=>l.textContent.trim());
   f.split=[...root.querySelectorAll('b,strong,h1,h2,h3,th,button,.top .club b')].filter(vis).filter(e=>{const t=(e.textContent||'').trim();if(t.length<2||t.length>12||/\s/.test(t)||e.childElementCount>1)return false;return [...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim().length>1&&!/\s/.test(n.textContent.trim())).some(n=>{const rg=document.createRange();rg.selectNodeContents(n);return new Set([...rg.getClientRects()].filter(r=>r.width>1).map(r=>Math.round(r.top/4))).size>1;});} /* one word (text node, no space) drawn on two lines */).slice(0,4).map(e=>e.textContent.trim());
   f.text=(root.innerText||'').length;return f;},[width,height]);
  const shot=async tag=>{const p=path.join(OUT,`${tag.replace(/[^\w가-힣:-]+/g,'_').replace(/:/g,'-')}-${width}.png`);await page.screenshot({path:p});return p;};
  const go=async r=>page.evaluate(r=>{closeSheets&&closeSheets();UI.clubInspect=null;UI.clubExt=null;if(r.includes(':'))A.go(r);else A.tab(r);},r);
  for(const r of routes){if(ONLY&&!ONLY.split(',').some(o=>r===o||r.includes(o)))continue;
   await go(r);await page.waitForTimeout(80);
   const rowOf=()=>page.evaluate(()=>[...document.querySelectorAll('.fm-sub nav button,main.content nav.subtabs button')].filter(b=>b.dataset.a).map(b=>b.dataset.a+':'+b.dataset.v));
   const visit=async(tag,depth,prow)=>{const before=await page.evaluate(()=>JSON.stringify(G));const m=await measure();const srow=await rowOf();const after=await page.evaluate(()=>{render();return JSON.stringify(G);});
    const flags=[];if(width>=1100&&m.pageScroll>1)flags.push('PAGE-SCROLL '+m.pageScroll);if(width<768&&m.hOverflow>1)flags.push('H-OVERFLOW '+m.hOverflow);
    if(m.clipped.length)flags.push('clipped');if(m.tiny.length)flags.push('tiny-scroll');if(m.nested.length)flags.push('nested-scroll');
    /* owner 12-04: phone pages stack their cards in one scroll area, so a table further down is reached by scrolling (not squeezed) unless it scrolls inside the stack */
    if(m.table&&m.table.full>m.table.vis+20&&m.table.ratio<0.4&&!(m.table.stack&&!m.nested.length))flags.push('table-squeezed '+m.table.ratio+' top '+m.table.top);
    if(width>=1100&&m.tabRows)flags.push('tab-row-in-page '+m.tabRows);if(width<768&&m.tabRows>=2)flags.push('tab-rows '+m.tabRows);
    if(width>=1100&&m.fillW!=null&&m.fillW<0.8)flags.push('narrow '+m.fillW);if(width>=1100&&m.emptyBelow>0.08)flags.push('empty-below '+m.emptyBelow);
    if(width>=1100&&m.shortCol>0.25)flags.push('short-column '+m.shortCol);if(width>=1100&&m.ellipsis>3)flags.push('ellipsis '+m.ellipsis);if(m.dupHead.length)flags.push('dup-heading '+m.dupHead.join('/'));if(width>=1100&&m.topNote.length)flags.push('top-note '+m.topNote.join(' | '));if(m.dupTop.length)flags.push('dup-top '+m.dupTop.join('/'));if(width<768&&m.mixRows.length)flags.push('mixed-height '+m.mixRows.length);if(width<768&&m.loneLabel.length)flags.push('lone-label '+m.loneLabel.join('/'));if(m.split.length)flags.push('word-split '+m.split.join('/'));
    if(prow){const own=x=>!x.startsWith('itab:')||x.startsWith('itab:mg_');const lost=prow.filter(x=>own(x)&&!srow.includes(x)); /* the section's own items: sub tabs and merged-screen tabs; a deeper strip of another option may go */if(lost.length)flags.push('row-swap '+lost.slice(0,3).join(','));} /* owner 12-04: clicking a tab never swaps the section row */if(before!==after)flags.push('IMPURE');
    const hard=flags.filter(x=>/^(PAGE-SCROLL|H-OVERFLOW)/.test(x)||x==='IMPURE'&&!KNOWN_IMPURE.some(k=>tag.startsWith(k)));if(hard.length&&!AUDIT)fails++;
    const row={size:width+'x'+height,tag,flags,...m};if(flags.length||process.env.SHOTS)row.shot=await shot(tag);report.push(row);
    console.log((flags.length?'FLAG ':'ok   ')+width+' '+tag+(flags.length?' :: '+flags.join(', '):''));
    if(depth<2){const used=(tag.match(/>([^:\s]+):/g)||[]).map(s=>s.slice(1,-1));
     const its=await page.evaluate(()=>[...document.querySelectorAll('main.content [data-a="itab"],.fm-sub [data-a="itab"]')].filter(b=>b.getClientRects().length&&!b.classList.contains('on')).map(b=>b.dataset.v));
     for(const v of its.filter(v=>!used.includes(v.split(':')[0]))){const st=await page.evaluate(()=>JSON.stringify(UI.it||{}));await page.evaluate(v=>A.itab(v),v);await page.waitForTimeout(60);await visit(tag+' >'+v,depth+1,srow);await page.evaluate(s=>{UI.it=JSON.parse(s);render();},st);await go(r);}}};
   await visit(r,0);}
  if(errors.length){fails++;console.error('FAIL '+width+' page errors: '+[...new Set(errors)].slice(0,5).join(' | '));}
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify(report,null,1));
 console.log(`screen space 1203: ${report.filter(r=>r.flags.length).length} flagged of ${report.length}; ${fails} hard failures (${OUT})`);process.exit(fails&&!AUDIT?1:0);
})();
