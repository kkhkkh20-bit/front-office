/* cafe 12-18 (냐옹지마): draft report card follows the GM. After moving A -> B, the Y-2 card (at A) shows 내 지명 · A(당시), the toggle and 내 드래프트 통산.
   Use: node tools/check-my-draft-1218.cjs (index.html needed: bash build.sh). SHOT_DIR=folder keeps screenshots. Checks 1366x768 (no page scroll) and 390 (no horizontal overflow). */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.env.SHOT_DIR;if(out)fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(path.join(root,'index.html'));let browser,fail=0;const log=(n,ok,m)=>{console.log((ok?'통과 ':'실패 ')+n+(ok?'':' '+(m||'')));if(!ok)fail++;};
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of [1366,390]){const page=await browser.newPage({viewport:{width,height:width===1366?768:844}});const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.route('https://**/*',r=>r.abort());
 await page.goto(server.url);await page.waitForFunction(()=>typeof newGame==='function');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 await page.evaluate(()=>{let seed=11;FO_RNG=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;
  const A0=G.user,B=G.teams.find(t=>t.id!==A0).id,Y=G.year,P=t=>Object.values(G.players).filter(p=>p.team===t).sort((a,b)=>a.id-b.id);const pa=P(A0),pb=P(B);
  const row=(p,t,rd,no)=>({id:p.id,nm:p.name+'가나다라마바사',t,rd,no,pos:p.isP?'P':'IF'});G.dlog={};
  for(const [k,y] of [[0,Y-2],[1,Y-1],[2,Y]])G.dlog[y]=[...[0,1,2].map(i=>row(pa[k*3+i],A0,i+1,1)),...[0,1,2].map(i=>row(pb[k*3+i],B,i+1,2))];
  myCInit().seas=[{y:Y-2,tid:A0,rank:3,w:70,l:70,t:0,ch:0}];delete G.drMe;switchTeam(B);G.tut={done:true,step:99};UI.dhy=Y-2;UI.dhMode='me';A.draftHistGo();});
 await page.waitForTimeout(300);
 const m=await page.evaluate(()=>{const d=document.documentElement;return {sh:d.scrollHeight,h:innerHeight,sw:d.scrollWidth,w:innerWidth,tog:document.querySelectorAll('[data-a="dhMode"]').length,then:/\(당시\)/.test(document.body.textContent),sum:/내 드래프트 통산/.test(document.body.textContent),me:document.querySelectorAll('tr.me').length};});
 log(width+': 토글·당시 표시·통산 칸',m.tog===2&&m.then&&m.sum&&m.me>0,JSON.stringify(m));
 if(width===1366)log('1366: 페이지 스크롤 없음',m.sh<=m.h+2,JSON.stringify(m));else log('390: 가로 넘침 없음',m.sw<=m.w+1,JSON.stringify(m));
 if(out)await page.screenshot({path:path.join(out,'my-draft-'+width+'.png')});
 if(out){await page.evaluate(()=>{const s=[...document.querySelectorAll('tr.me')].pop();if(s)s.scrollIntoView();});await page.waitForTimeout(150);await page.screenshot({path:path.join(out,'my-draft-scrolled-'+width+'.png')});}
 await page.locator('[data-a="dhMode"][data-v="club"]').first().click();await page.waitForTimeout(150);
 log(width+': 지금 구단 보기',await page.evaluate(()=>{const t=[...document.querySelectorAll('.tsum')].find(e=>/리그 순위/.test(e.textContent));return !!t&&!/\(당시\)/.test(t.textContent)&&/지금 구단/.test(t.textContent);}));
 log(width+': 오류 없음',!errs.length,errs.join(' | '));await page.close();}
}finally{if(browser)await browser.close();await server.close();}
process.exit(fail?1:0);})().catch(e=>{console.error(e);process.exit(1);});
