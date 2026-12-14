/* rookie-stars-1212: draft board with class potential rank, confidence and star range (1366x768 and 390x844).
   Usage: bash build.sh && SHOT_DIR=docs/claude/rookie-stars-1212-ui node tools/capture-rookie-stars-1212.cjs */
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser,fail=0;const log=(n,ok,m)=>{console.log((ok?'통과 ':'실패 ')+n+(ok?'':' '+(m||'')));if(!ok)fail++;};
 const dir=process.env.SHOT_DIR||'docs/claude/rookie-stars-1212-ui';fs.mkdirSync(dir,{recursive:true});
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const [w,h,name] of [[1366,768,'draft-board-1366'],[390,844,'draft-board-390']]){
  const page=await browser.newPage({viewport:{width:w,height:h}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>typeof newGame==='function'&&UI.title===true);
  await page.evaluate(()=>{localStorage.clear();DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    draftBoardPool().forEach((p,i)=>{ p.amObs={[G.user]:[1,2,3,5,8][i%5]}; }); UI.dview='list'; A.go('transfer:draft'); render(); window.scrollTo(0,0);});
  await page.waitForTimeout(400);
  const r=await page.evaluate(()=>({rank:document.querySelectorAll('.cn-rank').length,rng:document.querySelectorAll('.pst-rng').length,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,w:innerWidth,h:innerHeight,txt:(document.querySelector('.cn-rank')||{}).textContent||''}));
  log(name+': 순위·확신 줄 표시',r.rank>0,JSON.stringify(r));log(name+': 별 범위 표시',r.rng>0,JSON.stringify(r));
  if(w>=1000)log(name+': PC 페이지 스크롤 없음',r.sh<=r.h+2,JSON.stringify(r));else log(name+': 가로 넘침 없음',r.sw<=r.w+1,JSON.stringify(r));
  log(name+': 페이지 오류 없음',!errors.length,errors.join(' | '));
  await page.screenshot({path:path.join(dir,name+'.png')});await page.close(); }
 }finally{if(browser)await browser.close();server.close();}
 console.log(fail?`실패 ${fail}`:'모두 통과');process.exit(fail?1:0);})();
