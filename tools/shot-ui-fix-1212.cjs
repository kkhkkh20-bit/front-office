/* Captures for UI audit fixes 12-12 (items 7, 16, 5, 13). OUT=dir TAG=before|after */
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'/tmp',TAG=process.env.TAG||'shot';
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});const out={};
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const p=await browser.newPage({viewport:{width,height},...rest});p.on('pageerror',e=>console.log('pageerror',vk,e.message));
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;if(G.mgr[G.user])delete G.mgr[G.user];render();});
const M=()=>p.evaluate(()=>{const se=document.scrollingElement;const vis=sel=>[...document.querySelectorAll(sel)].map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent.trim().slice(0,24),y:Math.round(r.top),inView:r.width>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};});
 const clip=[...document.querySelectorAll('main *')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible').length;
 return {pageScrollY:se.scrollHeight-innerHeight,overflowX:se.scrollWidth-innerWidth,clippedLeaves:clip,hire:vis('[data-a="hireMgr"]').slice(0,4),goMgr:vis('[data-a="go"][data-v="staff:mgr"]'),dmt:[...document.querySelectorAll('.dmt')].slice(0,1).map(e=>getComputedStyle(e).fontSize),fat:[...document.querySelectorAll('.gp-fatigue-policy .seg button')].map(b=>Math.round(b.getBoundingClientRect().height))};});
const shot=async(name,fn,arg)=>{await p.evaluate(fn,arg);await p.waitForTimeout(600);await p.screenshot({path:path.join(OUT,`${name}-${vk}-${TAG}.png`)});out[`${name}-${vk}`]=await M();};
await shot('staff-mgr',()=>A.go('staff:mgr'));
await shot('gplan-nomgr',()=>A.go('roster:gplan'));
await shot('roster-plan',()=>A.go('roster:plan'));
if(vk==='pc'){ for(const k of ['pos','hole','prosp','exp','pay','lg']){ await shot('roster-plan-'+k,(k)=>{UI.it=UI.it||{};UI.it.spnc=k;render();},k).catch(e=>console.log(e.message)); } }
await shot('draft',()=>A.go('transfer:draft'));out['draft-tw-'+vk]=await p.evaluate(()=>{const t=document.querySelector('.candidate-table');const w=t&&t.closest('.tw,.ws-scroll');return t?{tw:t.scrollWidth,cw:w&&w.clientWidth,rowH:[...t.querySelectorAll('tbody tr')].slice(0,3).map(r=>Math.round(r.getBoundingClientRect().height))}:null;});
await shot('gplan-def',()=>{hireMgr(G.mmarket[0].id,3);G.entryY=G.year;for(const t of G.teams)setEntry(t.id);roleSync(G.user);A.go('roster:gplan');});
if(vk==='m'){const bc=p.locator('.gp-board-controls');if(await bc.count()){await bc.first().scrollIntoViewIfNeeded();await p.waitForTimeout(200);await p.screenshot({path:path.join(OUT,`gplan-board-${vk}-${TAG}.png`)});}}
await p.close();}
}finally{fs.writeFileSync(path.join(OUT,`metrics-${TAG}.json`),JSON.stringify(out,null,1));await browser.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
