/* 12-19 cafe: watch list keeps the same layout whatever the row count (report panel beside the table on PC, no panel-flow packing)
   and several rows can be picked and dropped at once (header select-all, 선택 해제). 1366x768 and 390x844. SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'obs1219-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]]){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const n0=await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(8,20);
    G.ovw=[];const L=((G.ovp&&G.ovp.L)||[]).slice(0,8);for(const e of L)ovwToggle(e.i);UI.it={...(UI.it||{}),scoutpg:'watch'};UI.obsF='ow';A.go('staff:scouts');return (G.ovw||[]).length;});
  if(n0<6){bad(w+': 준비 실패 관찰 '+n0);await ctx.close();continue;}
  const lay=async()=>page.evaluate(()=>{const o=document.querySelector('.obsw'),l=document.querySelector('.obs-list'),d=document.querySelector('.obs-det');if(!o||!l||!d)return null;const a=l.getBoundingClientRect(),b=d.getBoundingClientRect();return {flow:o.classList.contains('panel-flow'),beside:b.left>=a.right-2,below:b.top>=a.bottom-2,ovf:document.documentElement.scrollWidth>innerWidth+1,pageScroll:document.scrollingElement.scrollHeight>innerHeight+1};});
  const l8=await lay(); if(!l8)bad(w+': 관찰 명단 없음');
  else { if(l8.flow)bad(w+': panel-flow가 남음'); if(l8.ovf)bad(w+': 가로 넘침');
    /* drop to 5 rows and compare placement */
    await page.evaluate(()=>{for(const id of G.ovw.slice(0,G.ovw.length-5).map(x=>x&&x.id!=null?x.id:x))obsDropOne('ow:'+id);render();});
    const l5=await lay(); if(!l5||l5.beside!==l8.beside||l5.below!==l8.below)bad(w+': 줄 수에 따라 배치가 바뀜 '+JSON.stringify([l8,l5])); else good(w+': 8명·5명 배치 같음 '+(l8.beside?'옆':'아래'));
    if(w>=980&&!l8.beside)bad(w+': PC에서 리포트가 옆에 있지 않음');
  }
  if(SHOTS)await page.screenshot({path:path.join(SHOTS,'obs-pick-'+w+'-before.png')});
  const all=page.locator('[data-a="obsPickAll"]').first(); if(!await all.count())bad(w+': 전체 선택 버튼 없음'); else { await all.click();
    const st=await page.evaluate(()=>({pk:obsPickSet().size,vis:obsPickVisible().length,bar:!!document.querySelector('[data-a="obsDropPick"]')})); if(st.pk!==st.vis||!st.pk||!st.bar)bad(w+': 전체 선택 '+JSON.stringify(st)); else good(w+': 전체 선택 '+st.pk+'명');
    if(SHOTS)await page.screenshot({path:path.join(SHOTS,'obs-pick-'+w+'-picked.png')});
    await page.locator('[data-a="obsDropPick"]').first().click();
    const left=await page.evaluate(()=>(G.ovw||[]).length); if(left!==0)bad(w+': 선택 해제 뒤 남음 '+left); else good(w+': 선택 해제로 모두 뺌'); }
  if(errors.length)bad(w+': page errors '+errors.slice(0,2).join(' | '));
  await ctx.close();srv.close&&srv.close();
 }
 await browser.close();console.log(fails?fails+' failed':'all ok');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
