/* Staff renew buttons (12-12): coach screen at PC (FM table) and 390 (cards). OUT=dir */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'/tmp';
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
let bad=0;
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const p=await browser.newPage({viewport:{width,height},...rest});p.on('pageerror',e=>{bad++;console.log('pageerror',vk,e.message);});
await p.route('https://**',r=>r.abort());
await p.goto(server.url,{timeout:120000});await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;
 const C=coachesOf(G.user), K=CKEYS.filter(k=>C[k]); K.slice(0,3).forEach(k=>{C[k].yrs=1;delete C[k].extY;}); C[K[0]].extY=G.year; /* first one blocked: already adjusted this year */
 const m=G.mgr[G.user]; if(m){m.yrs=1;m.interim=false;} A.go('staff:coach');});
await p.waitForTimeout(800);
const m=await p.evaluate(()=>{const se=document.scrollingElement;const on=[...document.querySelectorAll('[data-a="stRenew"]')],off=[...document.querySelectorAll('.st-rw button[disabled]')],all=document.querySelector('[data-a="stRenewAll"]');
 const tw=on[0]&&on[0].closest('.sf-tw');let wTab=null;if(tw){const a=tw.scrollWidth;const H=[...tw.querySelectorAll('.st-rw')];H.forEach(e=>e.style.display='none');wTab={client:tw.clientWidth,withBtn:a,without:tw.scrollWidth};H.forEach(e=>e.style.display='');}return {wTab,renew:on.length,blocked:off.length,why:[...document.querySelectorAll('.st-rw-why')].map(e=>e.textContent).slice(0,2),allBtn:all&&all.textContent,exp:staffExpList().length,pageScrollY:se.scrollHeight-innerHeight,overflowX:se.scrollWidth-innerWidth};});
console.log(vk,JSON.stringify(m)); if(!m.renew||!m.blocked||!m.allBtn||m.overflowX>0)bad++;
await p.evaluate(()=>{const b=document.querySelector('[data-a="stRenew"]');b&&b.scrollIntoView({block:'center',inline:'nearest'});const w=b&&b.closest('.sf-tw');if(w){w.scrollLeft=0;}});await p.screenshot({path:path.join(OUT,`renew-${vk}.png`)});
if(vk==='pc'){const r=await p.evaluate(()=>{const b=document.querySelector('[data-a="stRenew"]');const key=b.dataset.v;const y0=staffRenewFind(key).s.yrs;b.click();const f=staffRenewFind(key);const left=document.querySelectorAll('[data-a="stRenew"]').length;A.stRenewAll(document.querySelector('[data-a="stRenewAll"]')?.dataset.v||'');return {y0,y1:f&&f.s.yrs,left,afterAll:document.querySelectorAll('[data-a="stRenew"]').length,exp:staffExpList().length};});console.log('click',JSON.stringify(r)); if(!(r.y1===r.y0+1&&r.afterAll===0))bad++;
 await p.screenshot({path:path.join(OUT,`renew-pc-after.png`)});}
await p.close();}
}finally{await browser.close();await server.close();}
console.log(bad?'FAIL':'PASS');process.exit(bad?1:0);})().catch(e=>{console.error(e);process.exit(1);});
