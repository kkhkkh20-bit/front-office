/* Captures for UI audit items 9-10 (mobile top chrome, club info/facilities). OUT=dir TAG=before|after */
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'/tmp',TAG=process.env.TAG||'shot';
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const out={};
try{for(const vp of [{n:'m',w:390,h:844,m:true},{n:'pc',w:1366,h:768,m:false}]){const p=await browser.newPage({viewport:{width:vp.w,height:vp.h},isMobile:vp.m,hasTouch:vp.m});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
await p.goto(server.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.menu=false;render();});
const days=+(process.env.DAYS||0);if(days)await p.evaluate(d=>{for(let i=0;i<d;i++){try{advance();}catch(e){break;}}render();},days);
if(process.env.BLK)await p.evaluate(()=>{ window.blocker=()=>tname(G.teams.find(t=>t.id!==G.user).id)+'의 트레이드 제안이 오늘 마감입니다. 수락하거나 거절해야 진행할 수 있습니다.'; });
for(const [k,route] of [['roster','roster:list'],['medical','staff:med'],['club','club:info'],['fac','train:fac'],['home','home'],['gplan','roster:gplan'],['set','cfg:set']]){
 await p.evaluate(r=>{try{A.go(r);}catch(e){console.log('go fail',r,e.message);}},route);await p.waitForTimeout(400);
 const f=path.join(OUT,`${vp.n}-${k}-${TAG}.png`);await p.screenshot({path:f});
 out[`${vp.n}-${k}`]=await p.evaluate(()=>{const de=document.documentElement;const small=[...document.querySelectorAll('button,a,[data-a],select,input,summary')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.bottom>0&&b.top<innerHeight&&getComputedStyle(e).visibility!=='hidden'&&(b.height<40||b.width<40);}).length;const main=document.querySelector('main,.main,#main,.workspace');return {scrollH:de.scrollHeight,innerH:innerHeight,scrollW:de.scrollWidth,small,route:UI.tab||UI.page||null,firstContentTop:main?Math.round(main.getBoundingClientRect().top):null};});}
if(vp.m){await p.evaluate(()=>A.go('roster:list'));await p.waitForTimeout(300);const bt=p.locator('.blk .blk-t');if(await bt.count()){await bt.first().click();await p.waitForTimeout(200);await p.screenshot({path:path.join(OUT,`m-roster-blkopen-${TAG}.png`)});}await p.evaluate(()=>A.menu());await p.waitForTimeout(300);await p.screenshot({path:path.join(OUT,`m-menu-${TAG}.png`)});}
await p.close();}}finally{await browser.close();server.close&&server.close();}
fs.writeFileSync(path.join(OUT,`metrics-${TAG}.json`),JSON.stringify(out,null,1));console.log(JSON.stringify(out));})();
