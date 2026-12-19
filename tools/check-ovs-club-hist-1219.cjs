/* 12-19 해외 구단 연혁·연도 성적(로스터 파일) 화면 확인. 사용: node tools/check-ovs-club-hist-1219.cjs (index.html을 먼저 빌드)
   1366x768·390px: 해외 구단 '역사' 탭에 시작 전 시즌·구단 연혁, 해외 리그 '우승·역대'에 시작 전 연도와 우승 구단.
   PC 페이지 스크롤 없음, 390px 가로 넘침 없음, 페이지 오류 없음. SHOT_DIR=<폴더>를 주면 캡처를 남긴다. */
const {chromium}=require('playwright');const {startHtmlServer}=require('./lib/ui-server.cjs');const path=require('path');
const ok=(c,m)=>{ console.log((c?'통과':'실패')+' '+m); if(!c)process.exitCode=1; };
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
for(const [w,h] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:process.env.SHOT_DIR?2:1});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
  await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForFunction(()=>typeof newGame==='function');
  const names=await p.evaluate(()=>{ localStorage.clear(); DEMO.on=false; newGame(3,{real:true}); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; ovlInit();
    const y=G.year, a=ovlNm('NPB',0), b=ovlNm('NPB',1);
    G.rosterSet=Object.assign(G.rosterSet||{},{y}); G.rosterSet.ovh={
      yrs:[{lg:'NPB',y:y-12,c:0,club:'옛 이름이 아주 긴 해외 구단 이름 시절',rk:1,w:88,l:52,t:3,fin:1,stage:'우승'},{lg:'NPB',y:y-12,c:1,club:'',rk:2,w:80,l:60,t:3,fin:2,stage:'준우승'},{lg:'NPB',y:y-13,c:0,club:'',rk:4,w:70,l:70,t:3,stage:''}],
      psr:[{lg:'NPB',y:y-12,r:OVL_PS.NPB,f:1,wn:a,wc:0,ln:b,lc:1,ww:4,lw:1,t:0}],
      ev:[{lg:'NPB',c:0,y:1950,text:'창단',kind:'',club:''},{lg:'NPB',c:0,y:y-12,text:'긴 연혁 문장 '.repeat(8),kind:'ch',club:''}]};
    render(); return {a,y}; });
  await p.waitForTimeout(400);
  /* club page: 역사 tab */
  await p.evaluate(()=>{ A.ovlClub('NPB:0'); UI.clubExtTab='rec'; render(); }); await p.waitForTimeout(300);
  let txt=await p.evaluate(()=>document.querySelector('.ov-club-card')?.innerText||'');
  ok(txt.includes('구단 연혁')&&txt.includes('창단')&&txt.includes(String(names.y-12))&&txt.includes('시작 전')&&txt.includes('88-52-3'),`구단 역사 탭 (${w}px)`);
  ok(/우승 · [^\n]*\d{4}/.test(txt)&&txt.includes(String(names.y-12)),`우승 연도 줄 (${w}px)`);
  const m1=await p.evaluate(()=>{ const el=document.scrollingElement; return {ox:el.scrollWidth-el.clientWidth,oy:el.scrollHeight-el.clientHeight}; });
  ok(m1.ox<=2,`가로 넘침 없음 · 구단 (${w}px) ${m1.ox}`); if(w>1000)ok(m1.oy<=2,`PC 페이지 스크롤 없음 · 구단 ${m1.oy}`);
  if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,`ovs-club-hist-${w}.png`)});
  /* league hub: 우승·역대 */
  await p.evaluate(()=>{ UI.clubExt=null; UI.clubExtTab=null; UI.tab='overseas'; UI.it=UI.it||{}; UI.it.ovlv='stand'; UI.it.ovls='NPB'; UI.it.ovlh='hist'; render(); }); await p.waitForTimeout(300);
  txt=await p.evaluate(()=>document.body.innerText);
  ok(txt.includes('우승·역대')&&txt.includes(String(names.y-12))&&txt.includes('시작 전')&&txt.includes(names.a),`리그 우승·역대 (${w}px)`);
  const m2=await p.evaluate(()=>{ const el=document.scrollingElement; return {ox:el.scrollWidth-el.clientWidth,oy:el.scrollHeight-el.clientHeight}; });
  ok(m2.ox<=2,`가로 넘침 없음 · 리그 (${w}px) ${m2.ox}`); if(w>1000)ok(m2.oy<=2,`PC 페이지 스크롤 없음 · 리그 ${m2.oy}`);
  if(process.env.SHOT_DIR){ await p.evaluate(()=>{ const r=[...document.querySelectorAll('tr.ly-pre')][0]; if(r)r.scrollIntoView({block:'center'}); }); await p.waitForTimeout(150); await p.screenshot({path:path.join(process.env.SHOT_DIR,`ovs-league-hist-${w}.png`)}); }
  ok(errs.length===0,`페이지 오류 없음 (${w}px) `+errs.join('|')); await ctx.close(); }
await b.close();await server.close();})().catch(e=>{console.error(e);process.exit(1);});
