/* 12-17 cafe 부올: coach role-change proposal highlights the attributes that role uses; coach study offers every attribute (근력 강화 included).
   Screenshots at 1366x768 and 390x844; checks no PC page scroll and no 390px horizontal overflow. Usage: node tools/check-coach-role-hi-1217.cjs [outDir] */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,'docs/cafe'),html=require('./build.cjs').build({root,write:false}).html,server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.day=dnum(G.year,11,1);G.ps={done:true};G.last={y:G.year};G.tut={done:true,step:99};G.medSet=true;G.live=null;G.castHold=null;team(G.user).cash=10000;UI.title=false;A.go('staff:coach');});
 {const sf=page.locator('[data-a="sfCoach"][data-v="pc"],[data-a="cslotOpen"][data-v="pc"]');if(await sf.count())await sf.first().click();await page.waitForTimeout(200);}
 const sel=page.locator('select[data-a="coachMoveAsk"][data-v="pc"]').first();await sel.scrollIntoViewIfNeeded();
 const to=await sel.evaluate(s=>{const L=[...s.options].map(o=>o.value).filter(v=>v&&v!=='pc');return L.includes('bc')?'bc':L[0];});assert.ok(to,'보직 선택지');
 await sel.selectOption(to);await page.waitForTimeout(150);
 const hi=await page.evaluate(()=>[...new Set([...document.querySelectorAll('.cab-r.role-hi')].map(e=>e.dataset.cab))]);
 const want=await page.evaluate(t=>cRoleUseKeys(t),to);assert.deepEqual(hi.sort(),[...want].sort(),'강조 능력 '+width);
 assert.ok(await page.locator('.coach-role-hi-note').first().isVisible(),'보직 능력 안내 '+width);assert.ok(await page.locator('.cab-r.role-hi').first().isVisible(),'강조 칸이 접혀 보이지 않음 '+width);
 await page.locator('.coach-role-hi-note').first().scrollIntoViewIfNeeded();
 const m=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ch:innerHeight,sw:document.scrollingElement.scrollWidth,cw:innerWidth}));
 if(width>=1100)assert.ok(m.sh<=m.ch+1,'PC 페이지 스크롤 '+JSON.stringify(m));else assert.ok(m.sw<=m.cw+1,'390 가로 넘침 '+JSON.stringify(m));
 await page.screenshot({path:path.join(out,`2026-12-17-coach-role-hi-${width}.png`)});
 await sel.selectOption('');await page.waitForTimeout(150);assert.equal(await page.locator('.cab-r.role-hi').count(),0,'선택 해제 후 강조 '+width);
 await page.locator('[data-a="coachStudyOpen"][data-v="pc"]').first().click();const panel=page.locator('.coach-study');assert.equal(await panel.count(),1);
 const more=panel.locator('.coach-study-more');assert.equal(await more.count(),1);await more.locator('summary').click();
 const str=panel.locator('[data-a="coachStudyFocus"]',{hasText:'근력 강화'});assert.equal(await str.count(),1,'근력 강화 연수 선택지');await str.click();await page.waitForTimeout(150);
 const p2=page.locator('.coach-study');assert.ok((await p2.locator('[data-a="coachStudyFocus"][aria-pressed="true"]').innerText()).includes('근력 강화'));assert.ok(await p2.locator('.coach-study-more').evaluate(d=>d.open),'선택한 다른 능력 목록 펼침');
 await p2.locator('.coach-study-fields').scrollIntoViewIfNeeded();
 const m2=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ch:innerHeight,sw:document.scrollingElement.scrollWidth,cw:innerWidth}));
 if(width>=1100)assert.ok(m2.sh<=m2.ch+1,'PC 페이지 스크롤(연수) '+JSON.stringify(m2));else assert.ok(m2.sw<=m2.cw+1,'390 가로 넘침(연수) '+JSON.stringify(m2));
 await page.screenshot({path:path.join(out,`2026-12-17-coach-study-str-${width}.png`)});
 assert.deepEqual(errors,[],'페이지 오류 '+width);await context.close();console.log('ok',width,to,hi.join(','));}
}finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
