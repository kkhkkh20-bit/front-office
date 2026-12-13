/* Tryout list layout (cafe 12-13): info + filter chips stay outside the scroll box, the table owns scrolling with a sticky header, no horizontal
   scroll at 1366. At 390 the rows are cards in the page region (no sideways scroll). Setup pads the pool to 36 rows. OUT=dir for screenshots */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'';
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
let bad=0;
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const p=await browser.newPage({viewport:{width,height},...rest});p.on('pageerror',e=>{bad++;console.log('pageerror',vk,e.message);});
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);const y=G.year;G.day=tryAnnD(y);tryDaily(G.day);G.day=tryDayD(y);tryDaily(G.day);const T=G.tryout;Object.values(G.players).filter(q=>q.team==null&&!T.ids.includes(q.id)&&!q.ret).slice(0,25).forEach(q=>{T.ids.push(q.id);q.freeSince=q.freeSince||G.day;});});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;A.go('transfer:tryout');});
await p.waitForTimeout(800);
const m=await p.evaluate(()=>{const se=document.scrollingElement,t=document.querySelector('.try-t table');if(!t)return {none:1};const own=(el=>{for(let q=el.parentElement;q&&q!==document.body;q=q.parentElement){const cs=getComputedStyle(q);if(/(auto|scroll)/.test(cs.overflowY)&&q.scrollHeight>q.clientHeight+1||/(auto|scroll)/.test(cs.overflowX)&&q.scrollWidth>q.clientWidth+1)return q;}return null;})(t);
 const chips=document.querySelector('.try-wrap .chips'),head=document.querySelector('.try-wrap .m4-sum');const inOwn=el=>!!(own&&el&&own.contains(el));
 const r=own&&own.getBoundingClientRect(),thd=t.querySelector('thead th');let stick=null;if(own&&own.scrollHeight>own.clientHeight+1){const a=thd.getBoundingClientRect().top;own.scrollTop=300;const b=thd.getBoundingClientRect().top;stick=Math.abs(a-b)<2;own.scrollTop=0;}
 return {rows:t.tBodies[0].rows.length,owner:own&&own.className,chipsInside:inOwn(chips),headInside:inOwn(head),hscroll:own?own.scrollWidth-own.clientWidth:null,tableW:Math.round(t.getBoundingClientRect().width),boxBottom:r&&Math.round(r.bottom),vh:innerHeight,stickyHeader:stick,pageScrollY:se.scrollHeight-innerHeight,overflowX:se.scrollWidth-innerWidth,sumLines:[...document.querySelectorAll('.ros-sum,.try-head')].map(e=>e.textContent.trim().slice(0,60))};});
console.log(vk,JSON.stringify(m));
if(m.none||(vk==='pc'&&(m.chipsInside||m.headInside||!m.owner||m.stickyHeader!==true))||m.stickyHeader===false||m.overflowX>0||(vk==='pc'&&(m.hscroll>0||m.pageScrollY>0))||(m.boxBottom&&m.boxBottom>m.vh))bad++;
if(OUT)await p.screenshot({path:path.join(OUT,`tryout-${vk}.png`)});
await p.close();}
}finally{await browser.close();await server.close();}
console.log(bad?'FAIL':'PASS');process.exit(bad?1:0);})().catch(e=>{console.error(e);process.exit(1);});
