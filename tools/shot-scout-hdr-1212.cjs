/* Scout center + scenario picker captures (class collision fix 12-12). OUT=dir */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'/tmp';
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const p=await browser.newPage({viewport:{width,height},...rest});p.on('pageerror',e=>console.log('pageerror',vk,e.message));
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;A.go('staff:scouts');A.itab('scoutpg:team');});
await p.waitForTimeout(800);
const m=await p.evaluate(()=>{const se=document.scrollingElement;const R=[];for(const t of document.querySelectorAll('table.scn-t')){const th=t.querySelector('thead'),tb=t.querySelector('tbody');if(!th||!tb)continue;const a=th.getBoundingClientRect(),b=tb.getBoundingClientRect(),w=t.parentElement.getBoundingClientRect();R.push({disp:getComputedStyle(t).display,headAbove:a.bottom<=b.top+1,tableW:Math.round(t.getBoundingClientRect().width),wrapW:Math.round(w.width)});}
 return {tables:R,pageScrollY:se.scrollHeight-innerHeight,overflowX:se.scrollWidth-innerWidth};});
console.log(vk,JSON.stringify(m));
await p.screenshot({path:path.join(OUT,`scout-${vk}.png`)});
await p.close();}
}finally{await browser.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
