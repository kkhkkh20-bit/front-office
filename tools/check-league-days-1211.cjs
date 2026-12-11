/* 리그 기념일 달력 표시(12-11): 8월 달력에 광복절 기념 경기, 5월에 어린이날·어버이날, 추석이 정규시즌 안이면 추석이 보이고(시즌 뒤면 연휴 시리즈 표시 없음)
   고른 날 상세에도 나온다. 390·1366에서 가로 넘침·PC 페이지 스크롤이 없는지 본다. */
const assert=require('node:assert/strict'),path=require('node:path');const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(process.env.CALENDAR_HTML||path.join(__dirname,'../index.html')),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const results=[];
try{for(const [width,height] of [[390,844],[1366,768]]){const pc=width>=1100,c=await browser.newContext({viewport:{width,height},isMobile:!pc,hasTouch:!pc}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(120000);
  await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForFunction(()=>typeof newGame==='function'&&typeof UI!=='undefined');
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.fOkY=G.year;
    G.res=null;G.stops=[];G.evs=[];G.offers=[];for(const m of G.mail){m.read=true;m.closed={text:'확인 완료'};}G.day=KD(5,1);UI.title=false;A.go('cal');});
  const seen=async(d,txt)=>{await p.evaluate(v=>{const o=dobj(v);A.calMon(o.y+':'+o.m);A.calDay(String(v));},d);await p.waitForTimeout(150);return p.evaluate(t=>document.body.innerText.includes(t),txt);};
  const D=await p.evaluate(()=>({pa:KD(5,8),ch:KD(5,5),lib:KD(8,15),chu:lcalChuseok(G.year)}));
  assert.ok(await seen(D.ch,'어린이날 경기'),'어린이날');assert.ok(await seen(D.pa,'어버이날 효도 경기'),'어버이날');assert.ok(await seen(D.lib,'광복절 기념 경기'),'광복절');const inSea=await p.evaluate(v=>v<=G.cal.end+1,D.chu); if(inSea)assert.ok(await seen(D.chu,'추석'),'추석'); else assert.ok(!await seen(D.chu,'연휴 시리즈'),'시즌 뒤 추석에 연휴 시리즈 표시');
  const fit=await p.evaluate(()=>({w:document.documentElement.scrollWidth<=innerWidth+2,h:document.scrollingElement.scrollHeight<=innerHeight+2}));assert.ok(fit.w,'가로 넘침');if(pc)assert.ok(fit.h,'PC 페이지 스크롤');
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-'+width+'.png'});
  assert.deepEqual(errors,[]);results.push({width,pass:true});await c.close();}
  console.log(JSON.stringify(results));console.log('리그 기념일 달력: 통과');
}catch(e){console.error('실패',e.message);process.exitCode=1;}finally{await browser.close();await server.close();}})();
