/* Captures for cafe 12-10 (potential stars, face picker). OUT=dir TAG=before|after; prints computed star colors */
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'/tmp',TAG=process.env.TAG||'shot';
(async()=>{const server=await startHtmlServer(path.resolve(process.cwd(),'index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const res={};
try{for(const vp of [{n:'pc',w:1366,h:768,m:false},{n:'m',w:390,h:844,m:true}]){const p=await browser.newPage({viewport:{width:vp.w,height:vp.h},isMobile:vp.m,hasTouch:vp.m});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
await p.goto(server.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.menu=false;render();});
const col=()=>p.evaluate(()=>{const s=[...document.querySelectorAll('.pst')].find(e=>e.getClientRects().length&&e.getBoundingClientRect().top>0&&e.getBoundingClientRect().bottom<innerHeight);if(!s)return null;const f=s.querySelector('.pst-fill,i'),cs=getComputedStyle(s),fs=f&&getComputedStyle(f);let bg=null;for(let e=s;e;e=e.parentElement){const b=getComputedStyle(e).backgroundColor;if(b&&b!=='rgba(0, 0, 0, 0)'&&b!=='transparent'){bg=b;break;}}return {fill:fs&&fs.color,stroke:fs&&fs.webkitTextStrokeColor,empty:cs.color,size:cs.fontSize,bg,label:s.getAttribute('aria-label')};});
for(const [k,go] of [['squad',()=>A.go('roster:list')],['fa',()=>A.go('transfer:fa')],['draft',()=>A.go('transfer:draft')],['card',()=>{const q=playersOf(G.user)[0];UI.sheet=q.id;UI.ptab='sum';renderSheet();}]]){
 await p.evaluate(go);await p.waitForTimeout(400);res[vp.n+'-'+k]=await col();
 const s=await p.evaluate(()=>{const e=[...document.querySelectorAll('.pst')].find(e=>e.getClientRects().length&&e.getBoundingClientRect().top>0&&e.getBoundingClientRect().bottom<innerHeight);if(!e)return null;const r=(e.closest('tr,.pf-fm-key,.card,section')||e).getBoundingClientRect();return {x:Math.max(0,r.left-4),y:Math.max(0,r.top-4),width:Math.min(innerWidth,r.width+8),height:Math.min(220,r.height+8)};});
 await p.screenshot({path:path.join(OUT,`stars-${vp.n}-${k}-${TAG}.png`)});if(s&&s.width>0&&s.height>0)await p.screenshot({path:path.join(OUT,`stars-${vp.n}-${k}-zoom-${TAG}.png`),clip:s});
 await p.evaluate(()=>{try{closeSheets();}catch(e){}});}
/* face picker: photo dialog of the first own player; select a face another player uses */
const fid=await p.evaluate(()=>{const q=playersOf(G.user).find(x=>!x.foreign&&cosmFace(x));if(!q)return null;UI.sheet=q.id;UI.ptab='sum';renderSheet();A.pEditOpen(q.id);return q.id;});
if(fid!=null){await p.waitForTimeout(500);await p.screenshot({path:path.join(OUT,`face-${vp.n}-open-${TAG}.png`)});
 const used=await p.evaluate(()=>document.querySelectorAll('#sheet .pe-face.used').length);res[vp.n+'-faces-used']=used;
 const b=p.locator('#sheet .pe-box .pe-face.used:not(.on)').first();if(await b.count()){await b.click();await p.waitForTimeout(300);const pv=p.locator('#sheet .cosm-prev');if(await pv.count()){await pv.scrollIntoViewIfNeeded();res[vp.n+'-preview']=await pv.innerText();}await p.screenshot({path:path.join(OUT,`face-${vp.n}-preview-${TAG}.png`)});}
 res[vp.n+'-over']=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,ih:innerHeight}));}
await p.close();}}finally{await browser.close();server.close&&server.close();}
fs.writeFileSync(path.join(OUT,`stars-faces-${TAG}.json`),JSON.stringify(res,null,1));console.log(JSON.stringify(res,null,1));})();
