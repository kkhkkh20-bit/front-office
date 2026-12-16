/* 12-16 two-league plan stage 5 (postseason side screens): browser checks at 1366x768 and 390x844.
   Worlds: single league (10 clubs, wild-card round under way), two leagues (8+8, climax series under way after a few days), and two leagues during the
   league tie games (lg2Pend). Screens: home, inbox, league > 일정·결과 (PC schedule ladder / phone 월별 일정 포스트시즌 list), league > 순위 > 포스트시즌 (bracket).
   Checks: the two-league series names show on home/inbox/schedule, single league keeps 와일드카드 결정전 wording, tie period says so.
   PC: no page scroll; 390: no horizontal overflow; no page errors. SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lg2-ps-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]])for(const mode of ['single','split','pend']){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:SHOTS?2:1}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const info=await page.evaluate(mode=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
    if(mode!=='single'){ G.day=KD(11,20); for(let k=10;k<16;k++){ const c=popExpPick(true); expPropose(c); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
      lg2St().on=true; G.lg2.from=G.year; lg2Assign();
      for(const t of G.teams){ if(t.born>G.year)t.born=G.year; } G.cal=buildCalendar(G.year); }
    /* season records without simulating the season: distinct win totals, the user's club 2nd in its league (single: 4th overall, so it plays the wild card) */
    const ids=G.teams.map(t=>t.id).filter(t=>t!==G.user); ids.splice(mode==='single'?3:0,0,G.user);
    const lgU=mode==='single'?null:lg2Of(G.user), L=mode==='single'?ids:ids.filter(t=>lg2Of(t)===lgU), O=mode==='single'?[]:ids.filter(t=>lg2Of(t)!==lgU);
    if(mode!=='single'){ L.splice(L.indexOf(G.user),1); L.splice(1,0,G.user); }
    L.forEach((t,i)=>{ const w=88-i*4; G.sea.rec[t]={w,l:144-w,t:0}; }); O.forEach((t,i)=>{ const w=86-i*4; G.sea.rec[t]={w,l:144-w,t:0}; });
    if(mode==='pend'){ G.sea.rec[O[1]]={...G.sea.rec[O[0]]}; G.sea.rec[L[3]]={...G.sea.rec[L[2]]}; }
    G.sea.tl=G.teams.map(()=>[]); G.ps=null; G.day=G.cal.end+1;
    const st=standingsNow().map(o=>({tid:o.tid,w:o.w,l:o.l,t:o.t||0}));
    try{ if(mode==='single')regularPostseasonStart(st,[]); else if(mode==='pend')psLg2TieStart(st,regularTiePlan(st)); else psLg2Start(st); }catch(e){ return {err:String(e&&e.stack||e).slice(0,300)}; }
    if(mode!=='pend')for(let k=0;k<6&&G.ps&&!G.ps.done;k++){ try{ psDay(G.day); }catch(e){ return {err:String(e&&e.stack||e).slice(0,300)}; } G.day++; }
    G.stops=[]; G.live=null; G.res=null; save(); render();
    return {n:G.teams.length,split:lg2Split(),lg2:!!G.ps.lg2,pend:!!G.ps.lg2Pend,round:G.ps.cur&&G.ps.cur.round,res:Object.keys(G.ps.res||{})}; },mode);
  if(info.err||info.split!==(mode!=='single')){ bad(`${w} ${mode}: setup ${JSON.stringify(info)}`); await ctx.close(); srv.close&&srv.close(); continue; }
  good(`${w} ${mode}: ${info.n} clubs, round ${info.round}, finished ${info.res.join(',')||'-'}${info.pend?', league tie games':''}`);
  const fit=async tag=>{ await page.waitForTimeout(250); const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,t:document.body.innerText}));
   if(m.sw>m.cw+1)bad(`${w} ${mode} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${mode} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${mode} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${mode} ${tag}: no page scroll`); }
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`ps-${w}-${mode}-${tag}.png`)}); } return m.t; };
  const want=await page.evaluate(()=>{ const P=G.ps, ks=psRoundKeys(P); return {cur:P.cur&&P.cur.round!=='tb'?ROUNDK[P.cur.round]:'',names:ks.map(k=>ROUNDK[k]),shown:ks.filter(k=>P.res[k]||P.cur&&P.cur.round===k).map(k=>ROUNDK[k])}; });
  const has=(txt,s)=>txt.replace(/\s+/g,' ').includes(s);
  /* home: postseason table / card */
  await page.evaluate(()=>A.go('home')); let t=await fit('home');
  if(mode==='single'){ has(t,'와일드카드')?good(`${w} single home: 와일드카드`):bad(`${w} single home lacks 와일드카드`); }
  else if(mode==='pend'){ has(t,'순위 결정전')?good(`${w} pend home: 순위 결정전`):bad(`${w} pend home lacks 순위 결정전`); if(has(t,'준플레이오프'))bad(`${w} pend home shows 준플레이오프`); }
  else { const short=await page.evaluate(()=>psl2Name(psLg2Data(psYearOf(G.ps)),G.ps.cur.round,null,1)); (has(t,want.cur)||has(t,short))?good(`${w} split home: ${want.cur}`):bad(`${w} split home lacks ${want.cur} / ${short}`); if(has(t,'준플레이오프')||has(t,'와일드카드 결정전'))bad(`${w} split home shows single-league rounds`); }
  /* inbox ladder (or the postseason card above the list) */
  await page.evaluate(()=>A.go('inbox')); t=await fit('inbox');
  const lad=await page.evaluate(()=>{ const d=document.createElement('div'); d.innerHTML=psMainCard()||ibPsLadder(); return d.innerText.replace(/\s+/g,' '); });
  if(mode==='split'){ (lad.includes(want.cur)||lad.includes('1단계')||lad.includes('최종'))?good(`${w} split inbox: ${lad.slice(0,90)}`):bad(`${w} split inbox ladder "${lad.slice(0,160)}"`); if(lad.includes('준PO')||lad.includes('준플레이오프'))bad(`${w} split inbox shows 준PO`); }
  if(mode==='pend'){ lad.includes('순위 결정전')?good(`${w} pend inbox: ${lad.slice(0,90)}`):bad(`${w} pend inbox "${lad.slice(0,160)}"`); }
  if(mode==='single'){ ['WC','와일드카드','준PO','준플레이오프'].some(x=>lad.includes(x))?good(`${w} single inbox: ${lad.slice(0,90)}`):bad(`${w} single inbox "${lad.slice(0,160)}"`); }
  /* schedule: PC ladder (scoreFm), phone 포스트시즌 list (psBody) */
  await page.evaluate(touch=>{ A.go('league:score'); if(touch)A.itab('sres:cal'); },touch); t=await fit('schedule');
  if(mode==='split'){ const miss=(touch?want.shown:want.names).filter(n=>!has(t,n)); !miss.length?good(`${w} split schedule: two-league series`):bad(`${w} split schedule lacks ${miss.join(', ')}`); if(has(t,'준플레이오프'))bad(`${w} split schedule shows 준플레이오프`); }
  if(mode==='pend'&&!has(t,'순위 결정전'))bad(`${w} pend schedule lacks 순위 결정전`);
  if(touch&&SHOTS){ await page.evaluate(()=>{ const e=document.querySelector('.ps-hero'); if(e)e.scrollIntoView(); }); await page.waitForTimeout(200); await page.screenshot({path:path.join(SHOTS,`ps-${w}-${mode}-schedule-ps.png`)}); }
  /* bracket */
  await page.evaluate(()=>{ A.go('league:stand'); try{ A.itab('stand:ps'); }catch(e){} }); t=await fit('bracket');
  if(mode==='pend'&&!has(t,'순위 결정전'))bad(`${w} pend bracket lacks 순위 결정전`);
  if(errors.length)bad(`${w} ${mode}: page errors ${errors.slice(0,3).join(' | ')}`); else good(`${w} ${mode}: no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`${fails} failures`:'all ok'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
