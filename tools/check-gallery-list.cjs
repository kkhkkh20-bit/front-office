/* Gallery list must show rows whenever the board has posts (cafe 12-13: 1280-wide window below 700px tall showed counts but an empty list).
   Fresh game and an advanced save (opening + 30 days), at 1366x768, 1280x600 and 390x844. OUT=dir saves screenshots. */
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs'),HEADLESS=require('./lib/headless-season.cjs');
const OUT=process.env.OUT||'';
const VP=[['pc',{width:1366,height:768}],['short',{width:1280,height:600}],['m',{width:390,height:844,isMobile:true,hasTouch:true}]];
const PLAY=`(()=>{ const mark=()=>{}, finish=()=>null, NEW_GAME_ONLY=false; ${HEADLESS.play}
 let n=0; while(!(period()==='season'&&G.day>=G.cal.open+30)&&n++<700){ if(!step())break; } G.live=null; UI.title=false; return G.day; })()`;
let bad=0;
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
try{ for(const save of ['fresh','season']){ let snap=null;
 for(const [vk,vp] of VP){ const {width,height,...rest}=vp; const p=await browser.newPage({viewport:{width,height},...rest}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('https://**',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  if(!snap){ if(save==='fresh')await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;});
   else await p.evaluate(PLAY); snap=await p.evaluate(()=>JSON.stringify(G)); }
  else await p.evaluate(s=>{ G=JSON.parse(s); },snap);
  await p.evaluate(()=>{UI.title=false;UI.modal=null;A.go('club:fans');UI.it=UI.it||{};UI.it.mg_club_fans='fans';UI.galB='lg';UI.galT='all';UI.galH='all';UI.galP=0;render();});
  await p.waitForTimeout(500);
  const m=await p.evaluate(()=>{ const box=document.querySelector('.gal-x .gal-lb,.gal-m'); const rows=[...document.querySelectorAll('.gal-list tbody tr,.gal-cards>*')]; const vis=rows.filter(r=>{ const b=r.getBoundingClientRect(), sc=r.closest('.gal-scr'), c=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight+99999}; return b.height>0&&b.width>0&&c.bottom-c.top>=b.height&&b.top<c.bottom&&b.bottom>c.top; }); /* inside the scroll box clip, not just laid out */
   const n=galPosts('lg',galBaseOf('lg')).length; const se=document.scrollingElement; return {box:!!box,posts:n,rows:rows.length,visible:vis.length,overflowX:se.scrollWidth-innerWidth}; });
  const ok=m.box&&m.posts>0&&m.visible>0&&m.overflowX<=0&&!errs.length; if(!ok)bad++;
  console.log(`${ok?'통과':'실패'}  [갤러리 목록 ${save} ${vk} ${width}x${height}] 글 ${m.posts} · 보이는 줄 ${m.visible}/${m.rows} · 가로 넘침 ${m.overflowX}${errs.length?' · 오류 '+errs[0]:''}`);
  if(OUT){ fs.mkdirSync(OUT,{recursive:true}); await p.screenshot({path:path.join(OUT,`gallery-${save}-${vk}.png`)}); }
  await p.close(); } }
}finally{ await browser.close(); await server.close(); }
console.log(bad?`갤러리 목록 점검: ${bad}건 실패`:'갤러리 목록 점검: 모두 통과'); process.exit(bad?1:0); })().catch(e=>{console.error(e);process.exit(1);});
