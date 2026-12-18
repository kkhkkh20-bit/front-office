/* QC 12-18 내 지명: report card after a move A -> B. Y-2 card (at A) shows an overseas pick as 해외(리그 · 구단) with the overseas card link;
   Y-3 (before the GM's career) never labels current-club picks 우리/내 지명. Use: node tools/check-my-draft-qc-1218.cjs (index.html needed: bash build.sh).
   SHOT_DIR=folder keeps screenshots. Checks 1366x768 (no page scroll) and 390 (no horizontal overflow). */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.env.SHOT_DIR;if(out)fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(path.join(root,'index.html'));let browser,fail=0;const log=(n,ok,m)=>{console.log((ok?'통과 ':'실패 ')+n+(ok?'':' '+(m||'')));if(!ok)fail++;};
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of [1366,390]){const page=await browser.newPage({viewport:{width,height:width===1366?768:844}});const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.route('https://**/*',r=>r.abort());
 await page.goto(server.url);await page.waitForFunction(()=>typeof newGame==='function');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 await page.evaluate(()=>{let seed=11;FO_RNG=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;
  const A0=G.user,B=G.teams.find(t=>t.id!==A0).id,Y=G.year,P=t=>Object.values(G.players).filter(p=>p.team===t&&!p.foreign).sort((a,b)=>a.id-b.id);const pa=P(A0),pb=P(B);
  const row=(p,t,rd,no)=>({id:p.id,nm:p.name+'가나다라마바사',t,rd,no,pos:p.isP?'P':'IF'});G.dlog={};
  for(const [k,y] of [[0,Y-3],[1,Y-2]])G.dlog[y]=[...[0,1,2].map(i=>row(pa[k*3+i],A0,i+1,1)),...[0,1,2].map(i=>row(pb[k*3+i],B,i+1,2))];
  const q=pa[3];(G.abroad=G.abroad||[]).push({id:q.id,name:q.name,isP:!!q.isP,lg:'MLB',club:'샌프란시스코 자이언츠',ci:0,y:Y,y1:Y,yrs:2,back:false,from:A0,lines:[],pj:JSON.stringify(q)});delete G.players[q.id];
  myCInit().seas=[{y:Y-2,tid:A0,rank:3,w:70,l:70,t:0,ch:0}];delete G.drMe;switchTeam(B);G.tut={done:true,step:99};UI.dhy=Y-2;UI.dhMode='me';A.draftHistGo();window.__qcId=q.id;window.__Y=Y;});
 await page.waitForTimeout(300);
 const m=await page.evaluate(()=>{const d=document.documentElement,id=window.__qcId,b=document.querySelector('[data-a="ovlPlayer"][data-v="'+id+'"]'),tr=b&&b.closest('tr');return {sh:d.scrollHeight,h:innerHeight,sw:d.scrollWidth,w:innerWidth,link:!!b,abroad:!!tr&&/해외\([^)]* · 샌프란시스코 자이언츠\)/.test(tr.textContent),ret:!!tr&&/은퇴/.test(tr.textContent)};});
 log(width+': 해외 지명자 표시·링크',m.link&&m.abroad&&!m.ret,JSON.stringify(m));
 if(width===1366)log('1366: 페이지 스크롤 없음',m.sh<=m.h+2,JSON.stringify(m));else log('390: 가로 넘침 없음',m.sw<=m.w+1,JSON.stringify(m));
 if(out){await page.evaluate(()=>{const b=document.querySelector('[data-a="ovlPlayer"]');if(b)b.scrollIntoView({block:'center'});});await page.waitForTimeout(150);await page.screenshot({path:path.join(out,'qc-abroad-'+width+'.png')});}
 await page.locator('[data-a="ovlPlayer"][data-v="'+(await page.evaluate(()=>window.__qcId))+'"]').first().click();await page.waitForTimeout(300);
 log(width+': 해외 선수 카드 열림',await page.evaluate(()=>!!document.querySelector('.sheet,.ovp,[role="dialog"]')&&/샌프란시스코|MLB/.test(document.body.textContent)));
 await page.evaluate(()=>{try{closeSheets();}catch(e){} UI.dhy=window.__Y-3;UI.dhMode='me';A.draftHistGo();});await page.waitForTimeout(300);
 const k=await page.evaluate(()=>{const labs=()=>[...document.querySelectorAll('.tsum dt, .eyebrow')].map(e=>e.textContent.trim());const t=[...document.querySelectorAll('.tsum')].find(e=>/리그 순위/.test(e.textContent));return {us:labs().some(x=>/^(우리 지명|우리 지명자)$/.test(x)),tog:document.querySelectorAll('[data-a="dhMode"]').length,me:document.querySelectorAll('tr.me').length,dt:t?t.querySelector('dt').textContent:''};});
 log(width+': 맡기 전 해는 우리/내 지명 없음',!k.us&&k.tog===2&&k.me===0,JSON.stringify(k));
 if(out)await page.screenshot({path:path.join(out,'qc-prehire-'+width+'.png')});
 await page.locator('[data-a="dhMode"][data-v="club"]').first().click();await page.waitForTimeout(150);
 const c=await page.evaluate(()=>{const labs=()=>[...document.querySelectorAll('.tsum dt, .eyebrow')].map(e=>e.textContent.trim());const t=[...document.querySelectorAll('.tsum')].find(e=>/리그 순위/.test(e.textContent));return {dt:t?t.querySelector('dt').textContent:'',me:document.querySelectorAll('tr.me').length,us:labs().some(x=>/^(우리 지명|우리 지명자|내 지명자)$/.test(x))};});
 log(width+': 지금 구단 보기는 지금 구단 지명',c.dt==='지금 구단 지명'&&c.me>0&&!c.us,JSON.stringify(c));
 log(width+': 오류 없음',!errs.length,errs.join(' | '));await page.close();}
}finally{if(browser)await browser.close();await server.close();}
process.exit(fail?1:0);})().catch(e=>{console.error(e);process.exit(1);});
