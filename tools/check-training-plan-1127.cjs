/* Weekly training plan card + coach special-training request (owner 11-27): card on 스태프·육성 > 훈련·육성, intensity buttons, mail approve buttons, 390px no horizontal overflow, PC no page scroll. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),html=require('./build.cjs').build({root,write:false}).html,server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[390,844],[1366,900]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 const s=await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.live=null;G.castHold=null;
   G.day=G.cal.open+14;while(period()!=='season')G.day++;G.aiTruth=1;G.tpReq=[];G.tpReqD={};
   const L=depth(G.user).start.filter(p=>!p.isP);for(const p of L){p.fat=0;p.injOut=0;delete p.xtrD;p.l10=Array.from({length:10},()=>[4,2,0,1,0,1,0,0]);}for(const p of [...depth(G.user).sp,...depth(G.user).pen])p.l10=[];L[0].l10=Array.from({length:10},(_,i)=>[4,i%2,0,0,0,0,0,0]);
   tpWeek();const P=tpPlan(G.user),q=(G.tpReq||[]).find(x=>x.tid===G.user&&x.st==='open');UI.title=false;A.go('staff:dev');return {d:P&&P.d,i:P&&P.i,pi:P&&P.pi,q:q&&q.id,pid:q&&q.pid,mid:q&&q.mid,pm:P&&P.mid};});
 assert.ok(s.d!=null&&s.q&&s.mid&&s.pm,'준비: 계획·요청·메일 '+JSON.stringify(s));
 const card=page.locator('.tp-card');await card.first().waitFor({state:'visible',timeout:15000});const txt=await card.innerText();assert.ok(txt.includes('주간 훈련 계획')&&txt.includes('코치 요청')&&txt.includes('특타'),'카드 내용 '+txt);assert.ok(!/undefined|NaN|Infinity/.test(txt));
 const target=s.pi===2?0:2;await card.locator(`[data-a="tpAct"][data-v="i${target}:${s.d}"]`).click();const P1=await page.evaluate(()=>{const P=tpPlan(G.user);return {i:P.i,st:P.st,mid:P.mid};});assert.equal(P1.i,target);assert.equal(P1.st,'adj');assert.ok(!P1.mid,'조정 뒤 메일 버튼 정리');
 assert.ok(await page.evaluate(id=>{const m=G.mail.find(x=>x.id===id);return !!m&&!(m.acts||[]).length;},s.pm),'계획 메일 버튼이 남음');
 /* request approval from the mail button (same path as the inbox) */
 const r=await page.evaluate(id=>{const m=G.mail.find(x=>x.id===id);const i=m.acts.findIndex(a=>a.a==='tpReqAct'&&/:1$/.test(a.v));A.mailAct(m.id+':'+i);const q=G.tpReq.find(x=>x.mid===id);const p=G.players[q.pid];return {st:q.st,xtr:!!(p.xtr&&p.xtr.until>=G.day),acts:(m.acts||[]).length};},s.mid);assert.deepEqual(r,{st:'ok',xtr:true,acts:0});
 await page.evaluate(()=>A.go('staff:dev'));await card.first().waitFor({state:'visible'});assert.ok((await card.innerText()).includes('최근 요청'),'처리한 요청 표시');
 const box=await card.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=width+1,'카드 화면폭 '+width);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 '+width);
 if(width>=1100)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC 페이지 스크롤 생김');
 if(process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await card.screenshot({path:path.join(process.env.REVIEW_OUT,'training-plan-'+width+'.png')});}
 assert.deepEqual(errors,[]);console.log(width+'×'+height+' 주간 훈련 계획 카드·강도 조정·특타 요청 메일 승인 통과');await context.close();}
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
