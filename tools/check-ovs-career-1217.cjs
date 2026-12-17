/* 12-17 cafe 단장님입니다: a foreign pitcher who left our club for an overseas club shows one career on both screens
   (left-league archive card and overseas player card): our season + the overseas season in progress, with a league column.
   Screenshots at 1366x768 and 390x844; checks no PC page scroll and no 390px horizontal overflow. Usage: node tools/check-ovs-career-1217.cjs [outDir] */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,'docs/cafe'),html=require('./build.cjs').build({root,write:false}).html,server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
fs.mkdirSync(out,{recursive:true});
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 const id=await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.live=null;G.castHold=null;UI.title=false;
   const Y=G.year,p=newForeign('용병',{market:true,isP:true});p.name='딜런 밀러';p.age=30;p.team=G.user;p.role='SP';p.joinY=Y-1;setOvr(p,62);
   p.hist=[{y:Y-1,lvl:'1군',t:G.user,g:26,gs:26,outs:558,er:55,h:150,bb:40,so:170,hr:12,w:15,l:5,sv:0,hld:0,bf:760}];p.aw=[(Y-1)+' 승률왕'];
   G.day=KD(11,20);ovsLeave(p,'MLB',ovlNm('MLB',3),1,300,'외국인');const a=G.abroad.find(x=>x.id===p.id);a.y=Y-1;a.y1=Y;G.arch[p.id].y=Y-1;G.day=KD(5,10);
   a.cur=withRng(rngHash('t1217',p.id),()=>ovsLine(a.fr,a.lg,{ci:a.ci,av:1}));a.cur.y=Y;A.go('home');return p.id;});
 const fit=async(tag)=>{const m=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ch:innerHeight,sw:document.scrollingElement.scrollWidth,cw:innerWidth}));
   if(width>=1100)assert.ok(m.sh<=m.ch+1,'PC 페이지 스크롤 '+tag+' '+JSON.stringify(m));else assert.ok(m.sw<=m.cw+1,'390 가로 넘침 '+tag+' '+JSON.stringify(m));};
 /* A: left-league archive card */
 await page.evaluate(v=>A.player(v),id);await page.waitForTimeout(300);
 const arch=await page.evaluate(()=>document.querySelector('#sheet .sheet')?.innerText||'');
 assert.ok(arch.includes('리그를 떠난 선수'),'보관 카드 '+width);assert.ok(arch.includes('진행 중'),'보관 카드: 진행 중 해외 시즌 '+width);assert.ok(/해외 리그 선수 정보/.test(arch),'보관 카드: 해외 화면 버튼 '+width);
 await fit('보관 카드');await page.screenshot({path:path.join(out,`2026-12-17-ovs-career-arch-${width}.png`)});
 const hist=page.locator('#sheet .pfh-r').first();if(await hist.count()){await hist.scrollIntoViewIfNeeded();await fit('보관 카드 경력');await page.screenshot({path:path.join(out,`2026-12-17-ovs-career-arch-hist-${width}.png`)});}
 /* B: overseas player card, 기록 tab */
 await page.locator('#sheet [data-a="ovlPlayer"]').first().click();await page.waitForTimeout(300);
 await page.evaluate(()=>{UI.ptab='rec';render();});await page.waitForTimeout(300);
 const rows=await page.evaluate(()=>[...document.querySelectorAll('.ov-rec table.ov-st tbody tr')].map(tr=>[...tr.children].slice(0,3).map(td=>td.innerText.trim())));
 assert.ok(rows.length===2,'해외 화면 시즌 수 '+JSON.stringify(rows));assert.ok(rows[1][1].includes('국내 1군')&&rows[0][0].includes('진행 중'),'해외 화면: 국내+해외 한 표 '+JSON.stringify(rows));
 await fit('해외 기록');await page.screenshot({path:path.join(out,`2026-12-17-ovs-career-ovs-rec-${width}.png`)});
 await page.evaluate(()=>{UI.ptab='story';render();});await page.waitForTimeout(300);
 const story=await page.evaluate(()=>[...document.querySelectorAll('.ov-story')].map(s=>s.innerText).join('\n'));assert.ok(story.includes('국내 리그')&&story.includes('승률왕'),'경력·수상: 국내 구단·수상 '+story.slice(0,200));
 await fit('해외 경력');await page.screenshot({path:path.join(out,`2026-12-17-ovs-career-ovs-story-${width}.png`)});
 await page.evaluate(()=>{UI.ptab='abil';render();});await page.waitForTimeout(300);await fit('해외 능력');await page.screenshot({path:path.join(out,`2026-12-17-ovs-career-ovs-abil-${width}.png`)});
 assert.deepEqual(errors,[],'페이지 오류 '+width);await context.close();console.log('ok',width,JSON.stringify(rows));}
}finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
