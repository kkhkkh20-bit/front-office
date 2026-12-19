/* Stage 4 school ties (12-19): tryout list shows the word-only acceptance tilt for undrafted players from schools close to our club.
   Checks 1366x768 and 390px: tilt line visible, no page/horizontal overflow. OUT=dir for screenshots */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'';
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
let bad=0;
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const p=await browser.newPage({viewport:{width,height},...rest});p.on('pageerror',e=>{bad++;console.log('pageerror',vk,e.message);});
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);const y=G.year-1,T=tryInit(y);schList();const C=(G.draftClass||[]).map(id=>G.players[id]).filter(q=>q&&q.prospect&&!q.college&&q.school&&G.schools[q.school]).slice(0,14);
 C.forEach((q,i)=>{tryUdKeep(q,y);const S=G.schools[schUdSchool(q)];if(S){S.rel=S.rel||{};S.rel[G.user]=[95,85,75,65][i%4]-(i>=8?40:0);}});});
 G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;A.go('transfer:tryout');});
await p.waitForTimeout(800);
const m=await p.evaluate(()=>{const se=document.scrollingElement,w=[...document.querySelectorAll('.try-why')].map(e=>e.textContent.trim()).filter(t=>t.includes('모교'));
 const vis=[...document.querySelectorAll('.try-why')].filter(e=>e.textContent.includes('모교')&&e.getBoundingClientRect().height>0).length;
 return {tilt:w.length,visible:vis,sample:w.slice(0,4),pct:w.some(t=>/%|\d/.test(t)),pageScrollY:se.scrollHeight-innerHeight,overflowX:se.scrollWidth-innerWidth};});
console.log(vk,JSON.stringify(m));
if(!m.tilt||!m.visible||m.pct||m.overflowX>0||(vk==='pc'&&m.pageScrollY>0))bad++;
if(OUT){await p.screenshot({path:path.join(OUT,`school-rel-${vk}.png`)});if(vk==='m'){await p.evaluate(()=>{const c=[...document.querySelectorAll('.try-why')].find(e=>e.textContent.includes('모교'));for(let q=c&&c.parentElement;q;q=q.parentElement)if(q.scrollWidth>q.clientWidth+1&&/(auto|scroll)/.test(getComputedStyle(q).overflowX)){const td=c.closest('td')||c;q.scrollLeft=0;q.scrollLeft=td.getBoundingClientRect().left-q.getBoundingClientRect().left-150;break;}});await p.screenshot({path:path.join(OUT,`school-rel-${vk}-cond.png`)});}}
await p.close();}
}finally{await browser.close();await server.close();}
console.log(bad?'FAIL':'PASS');process.exit(bad?1:0);})().catch(e=>{console.error(e);process.exit(1);});
