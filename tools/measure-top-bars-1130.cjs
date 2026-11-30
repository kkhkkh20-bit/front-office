/* Owner 11-30 (top rows uneven, font sizes not on one scale): measure, for each main tab at PC 1366/1600, the first toolbar row under the sub-tab bar
   (its top, height, and the font sizes/heights of its controls). Prints JSON; used to unify the page toolbar. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'bars-1130-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const W=+(process.env.W||1600),H=+(process.env.H||900);
  const ctx=await browser.newContext({viewport:{width:W,height:H}}),page=await ctx.newPage();
  await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{withRng(1127,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();});
  const tabs=(process.env.TABS||'').split(',').filter(Boolean);
  const list=tabs.length?tabs:await page.evaluate(()=>NAV.flatMap(([k])=>[k,...((SUBS[k]||[]).map(x=>k+':'+x[0]))]));
  const out=[];
  for(const v of list){
   await page.evaluate(v=>{ try{ if(v.includes(':'))A.go(v); else A.tab(v); }catch(e){} },v); await page.waitForTimeout(150);
   out.push(await page.evaluate(v=>{
    const sub=document.querySelector('.subtabs, .stabs, nav.sub, .tabbar'); const subB=sub?sub.getBoundingClientRect().bottom:0;
    const main=document.querySelector('#main, main, .main, #view'); if(!main)return {v,err:'no main'};
    /* first visible element in main below the sub-tab bar with some width */
    let first=null; const walk=el=>{ for(const c of el.children){ const r=c.getBoundingClientRect(); if(r.height<4||r.width<200)continue; if(c.children.length&&r.height>140){ walk(c); if(first)return; continue; } first=c; return; } }; walk(main);
    if(!first)return {v,err:'no row'};
    const r=first.getBoundingClientRect(); const ctl=[...first.querySelectorAll('button,select,input,a,span,b,label,div')].filter(e=>e.children.length===0&&e.textContent.trim()).slice(0,12).map(e=>{ const s=getComputedStyle(e),b=e.getBoundingClientRect(); return e.tagName.toLowerCase()+'.'+(e.className||'').toString().split(' ')[0]+':'+s.fontSize+'/'+Math.round(b.height)+':'+e.textContent.trim().slice(0,10); });
    const chain=[]; for(let e=first;e&&e!==main.parentElement;e=e.parentElement){ const st=getComputedStyle(e); chain.push((e.className||e.tagName).toString().split(' ').slice(0,2).join('.')+'['+st.marginTop+'/'+st.paddingTop+'/'+Math.round(e.getBoundingClientRect().top)+']'); }
    return {v,chain:chain.join(' < '),cls:first.tagName.toLowerCase()+'.'+first.className,top:Math.round(r.top),h:Math.round(r.height),gap:Math.round(r.top-subB),ctl};
   },v));
  }
  console.log(JSON.stringify(out,null,1));
 }finally{ if(browser)await browser.close(); srv.close&&srv.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
