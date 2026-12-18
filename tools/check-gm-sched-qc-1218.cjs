/* QC 12-18 단장 일정: 예약 칸의 '출장과 겹침' 안내와 내년 고교 방문 안내를 1366x768·390x844에서 확인한다. 화면 사진은 GMSCHED1218_OUT에 남긴다 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.join(__dirname,'..'),out=process.env.GMSCHED1218_OUT||'/tmp/gm-sched-1218';
(async()=>{fs.mkdirSync(out,{recursive:true});
const server=await startHtmlServer(path.join(root,'index.html')),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
try{for(const [width,height] of [[390,844],[1366,768]]){const mob=width<1100,c=await browser.newContext({viewport:{width,height},isMobile:mob,hasTouch:mob}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const pick=async d=>{const l=p.locator(`[data-a="calDay"][data-v="${d}"]`).first();if(await l.count()){if(mob)await l.tap();else await l.click();await p.waitForTimeout(400);}};
  await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.fOkY=G.year;G.day=KD(7,31);G.res=null;G.stops=[];G.offers=[];for(const m of G.mail){m.read=true;m.closed={text:'확인 완료'};}UI.title=false;G.gmPlan={};
    const S=personalState();S.trip={from:G.day,to:KD(8,20),l:'MLB 프런트 견학'};render();A.calJump(KD(8,10));});
  await pick(await p.evaluate(()=>KD(8,10)));
  const note=p.locator('.gpl .note',{hasText:'출장과 겹침'});await note.waitFor({state:'attached'});await note.scrollIntoViewIfNeeded();assert.ok(await note.isVisible(),'출장과 겹침 안내가 보임');
  const r=await note.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1,'안내가 화면 안');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 없음');if(!mob)assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC 페이지 스크롤 없음');
  await p.screenshot({path:path.join(out,`${width}-abroad.png`)});
  await p.evaluate(()=>{delete G.personal.trip;G.day=KD(12,5);A.calJump(dnum(G.year+1,4,7));});await pick(await p.evaluate(()=>dnum(G.year+1,4,7)));
  const ny=p.locator('.gpl .gpl-r',{hasText:'1월 1일부터'});await ny.waitFor({state:'attached'});await ny.scrollIntoViewIfNeeded();assert.ok(await ny.isVisible(),'내년 고교 방문 안내가 보임');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 없음(내년)');if(!mob)assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC 페이지 스크롤 없음(내년)');
  await p.screenshot({path:path.join(out,`${width}-next-year.png`)});
  assert.deepEqual(errors,[],'페이지 오류 없음');await c.close();console.log(`통과 ${width}x${height}`);}
}finally{await browser.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
