/* Two-way players (owner 11-27): player sheet 투수 능력/타자 능력 toggle for an 이도류 pitcher, 이도류 tag, choice mail buttons (투수/타자/이도류), 390px no horizontal overflow, PC no page scroll. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),html=require('./build.cjs').build({root,write:false}).html,server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[390,844],[1366,900]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 const s=await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.live=null;G.castHold=null;G.aiTruth=1;
   const L=playersOf(G.user).filter(p=>p.isP&&!p.foreign), p=L[0], q=L[1];
   p.tw={m:'two',r:{con:64,pow:66,eye:55,spd:57,def:46,vit:58},pot:70,potB:55,pos:'RF',hist:[{y:G.year,t:G.user,lvl:'1군',pa:40,ab:36,h:11,d:2,tr:0,hr:3,bb:4,hbp:0,so:9,r:6,rbi:8,sb:1,cs:0,g:10,e:0,sf:0}],ch:{y:G.year,d:G.day,c:'two',by:'gm'}};twReg(p);
   q.tw={m:'am',r:{con:58,pow:60,eye:52,spd:55,def:47,vit:55},pot:66,potB:52,pos:'SS',y0:G.year,hist:[]};twReg(q);q.prospect=false;twDaily();
   UI.title=false;A.go('squad');A.player(String(p.id));return {pid:p.id,qid:q.id,qm:q.tw.m,mid:q.tw.ask&&q.tw.ask.mid,lab:posLabel(p)};});
 assert.ok(s.lab.includes('이도류')&&s.qm==='pend'&&s.mid,'준비 '+JSON.stringify(s));
 const bar=page.locator('.tw-bar');await bar.first().waitFor({state:'visible',timeout:15000});assert.ok((await bar.innerText()).includes('투수 능력')&&(await bar.innerText()).includes('타자 능력'),'토글');
 await bar.locator(`[data-a="twSide"][data-v="${s.pid}:B"]`).click();const card=page.locator('.tw-card');await card.first().waitFor({state:'visible',timeout:15000});const txt=await card.innerText();
 assert.ok(txt.includes('타자 능력')&&txt.includes('컨택')&&txt.includes('타율')&&txt.includes('이도류'),'타자 능력 카드 '+txt.slice(0,300));assert.ok(!/undefined|NaN|Infinity/.test(txt),'카드 값 '+txt.slice(0,300));
 { const box=await card.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=width+1,'카드 화면폭 '+width);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 '+width);if(width>=1100)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC 페이지 스크롤 생김'); }
 if(process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await card.screenshot({path:path.join(process.env.REVIEW_OUT,'two-way-'+width+'.png')});}
 await bar.locator(`[data-a="twSide"][data-v="${s.pid}:P"]`).click();await page.waitForFunction(()=>!document.querySelector('#sheet .tw-card'));
 /* rec tab shows the batting lines */
 await page.evaluate(()=>A.ptab('rec'));await page.locator('.tw-rec').first().waitFor({state:'attached',timeout:15000});assert.ok((await page.locator('.tw-rec').first().textContent()).includes('타격 기록'),'기록 탭'); /* PC pages the record panels: the season block may sit on a later page */
 /* choice mail button (same path as the inbox) */
 const r=await page.evaluate(([mid,qid])=>{const m=G.mail.find(x=>x.id===mid);const i=m.acts.findIndex(a=>a.a==='twPick'&&a.v.endsWith(':B'));A.mailAct(m.id+':'+i);const q=G.players[qid];return {m:q.tw.m,isP:q.isP,acts:(m.acts||[]).length,lab:posLabel(q)};},[s.mid,s.qid]);assert.deepEqual({m:r.m,isP:r.isP,acts:r.acts},{m:'one',isP:false,acts:0},'메일 선택 '+JSON.stringify(r));
 assert.deepEqual(errors,[]);console.log(width+'×'+height+' 이도류 능력 토글·타격 기록·진로 메일 통과');await context.close();}
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
