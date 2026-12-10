/* Owner 11-30 (font sizes not organized): on PC, list every visible text element whose font size is off the 12/13/16/20/24 scale, per main tab and sub tab,
   grouped by selector, so the off-scale rules can be found and moved onto the scale. Prints a summary table. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SCALE=new Set([12,13,16,20,24]);
(async()=>{ const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'type-1130-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser; const agg={};
 try{ browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const page=await (await browser.newContext({viewport:{width:+(process.env.W||1600),height:+(process.env.H||900)}})).newPage();
  await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{withRng(1127,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();});
  const list=(process.env.TABS||'').split(',').filter(Boolean); const L=list.length?list:await page.evaluate(()=>NAV.flatMap(([k])=>[k,...((SUBS[k]||[]).map(x=>k+':'+x[0]))]));
  for(const v of L){ await page.evaluate(v=>{ try{ if(v.includes(':'))A.go(v); else A.tab(v); }catch(e){} },v); await page.waitForTimeout(120);
   const r=await page.evaluate(sc=>{ const S=new Set(sc), out={}; const main=document.querySelector('main.content')||document.body;
    for(const e of main.querySelectorAll('*')){ if(!e.childNodes.length)continue; const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!own)continue; const b=e.getBoundingClientRect(); if(b.width<1||b.height<1)continue; const fz=Math.round(parseFloat(getComputedStyle(e).fontSize)*10)/10; if(S.has(fz))continue;
     const k=fz+'px '+e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')+' <'+(()=>{ let a=e.parentElement; while(a&&!(typeof a.className==='string'&&a.className.trim()))a=a.parentElement; return a?a.tagName.toLowerCase()+'.'+a.className.trim().split(/\s+/)[0]:''; })()+(e.closest('svg')?' SVG':''); out[k]=(out[k]||0)+1; }
    return out; },[...SCALE]);
   for(const [k,n] of Object.entries(r)){ (agg[k]=agg[k]||{n:0,tabs:new Set()}).n+=n; agg[k].tabs.add(v); } }
  const rows=Object.entries(agg).sort((a,b)=>b[1].n-a[1].n); for(const [k,x] of rows)console.log(String(x.n).padStart(5),k.padEnd(60),[...x.tabs].slice(0,6).join(','));
 } finally{ if(browser)await browser.close(); srv.close&&srv.close(); } })().catch(e=>{console.error(e);process.exit(1);});
