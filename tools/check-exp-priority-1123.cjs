/* 카페 11-23 신생 구단 우선지명 화면 점검: 창단 첫 신인 드래프트의 '라운드별 지명' 표에 1R 위 '우선' 줄, 순번 머리 안내, PC 페이지 스크롤 없음 · 390 가로 넘침 없음
   사용: node tools/check-exp-priority-1123.cjs  (index.html 필요: bash build.sh)  SHOT_DIR=폴더 를 주면 화면 사진을 남긴다 */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;let fail=0;const log=(n,ok,m)=>{console.log((ok?'통과 ':'실패 ')+n+(ok||!m?'':' '+m));if(!ok)fail++;};try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const page=await browser.newPage({viewport:{width:1366,height:768}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>typeof newGame==='function'&&UI.title===true);
 const shotDir=process.env.SHOT_DIR;const shot=async n=>{if(shotDir){fs.mkdirSync(shotDir,{recursive:true});await page.screenshot({path:path.join(shotDir,n+'.png')});}};
 /* 새 게임 → 창단 드래프트 마침 → 11구단 창단(이번 시즌이 창단 1년차로 맞춤) → 신인 드래프트 시작, 우선지명 2번과 1라운드 몇 번을 AI가 진행 */
 const st=await page.evaluate(()=>{localStorage.clear();DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
  expPropose();const E=G.exp;const C=CI_CITY.find(c=>!G.teams.some(t=>t.city===c.city));if(C)Object.assign(E,{city:C.city,region:C.region,market:C.market});E.stage='approved';E.ay=G.year;E.userGm=false;const tid=expDraft();team(tid).born=G.year;
  startDraft();const d=G.draft;let g=0;while(!d.done&&d.cur<6&&d.picks[d.cur].tid!==G.user&&g++<20){const pk=d.picks[d.cur];const id=aiDraftPick(pk.tid);if(id>0)doPick(id);else passCurrent();}
  UI.dview='list';UI.df={pos:'all',typ:'all',reg:'all',star:false,sort:'rk',seg:'res',more:20};A.go('transfer:draft');render();window.scrollTo(0,0);
  return {tid,pri:d.picks.filter(k=>k.pri).map(k=>({tid:k.tid,pid:k.pid})),n:d.picks.length,teams:G.teams.length};});
 log('우선지명 2번이 신생 구단 몫이고 지명이 끝남',st.pri.length===2&&st.pri.every(k=>k.tid===st.tid&&k.pid>0),JSON.stringify(st));
 const view=async()=>page.evaluate(()=>{const tr=document.querySelector('table.dres tr.dres-pri');const rows=[...document.querySelectorAll('table.dres tbody tr')].map(r=>r.querySelector('th')?.textContent.trim());
  return {pri:!!tr,th:tr?.querySelector('th')?.textContent.trim(),names:tr?tr.querySelectorAll('button[data-a="player"]').length:0,first:rows[0],second:rows[1],sw:document.documentElement.scrollWidth,w:innerWidth,sh:document.documentElement.scrollHeight,h:innerHeight};});
 const a=await view();
 log("1366: '우선' 줄이 1R 위에 있고 지명 선수 2명",a.pri&&a.th==='우선'&&a.first==='우선'&&a.second==='1R'&&a.names===2,JSON.stringify(a));
 log('1366: PC 페이지 스크롤 없음',a.sw<=a.w+1&&a.sh<=a.h+2,JSON.stringify(a));
 await shot('pri-1366');
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{A.go('transfer:draft');render();window.scrollTo(0,0);});await page.waitForTimeout(300);
 const b=await view();
 log("390: '우선' 줄 보임 · 가로 넘침 없음",b.pri&&b.first==='우선'&&b.names===2&&b.sw<=b.w+1,JSON.stringify(b));
 await shot('pri-390');
 /* 드래프트 머리(진행 중 안내)와 편지·소식 */
 await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>{UI.df.seg='board';A.go('transfer:draft');render();});await page.waitForTimeout(200);
 const c=await page.evaluate(()=>({eye:[...document.querySelectorAll('.eyebrow')].map(e=>e.textContent).join(' | '),news:(G.news||[]).some(n=>JSON.stringify(n).includes('우선지명')),sw:document.documentElement.scrollWidth,w:innerWidth,sh:document.documentElement.scrollHeight,h:innerHeight}));
 log('드래프트 머리에 우선지명 순번 안내 · 우선지명 소식',/우선지명 2/.test(c.eye)&&c.news,JSON.stringify(c));
 log('1366 후보 화면: PC 페이지 스크롤 없음',c.sw<=c.w+1&&c.sh<=c.h+2,JSON.stringify(c));
 log('페이지 오류 없음',errors.length===0,errors.join(' | '));
 }finally{await browser?.close();await server.close();}
 assert.equal(fail,0,fail+'개 실패');console.log('신생 구단 우선지명 화면(11-23) 점검 통과');})().catch(e=>{console.error(e);process.exitCode=1;});
