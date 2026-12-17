/* 12-17 포지션 강조: player screen '역할 보기' highlights the abilities the engine uses at a position/role (35_full_player_profile posHiKeys).
   Own SS-or-other batter, own pitcher, another club's batter (fog). Screenshots at 1366x768 and 390x844; no PC page scroll, no 390px horizontal overflow.
   Usage: node tools/check-pos-hi-1217.cjs [outDir] */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,'docs/cafe'),html=require('./build.cjs').build({root,write:false}).html,server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 const ids=await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('roster:list');
   const own=playersOf(G.user), b=own.find(p=>!p.isP&&!p.tw&&p.pos==='2B')||own.find(p=>!p.isP&&!p.tw), pt=own.find(p=>p.isP&&!p.tw), ot=G.teams.find(t=>t.id!==G.user).id, ob=playersOf(ot).find(p=>!p.isP&&!p.tw&&p.pos!=='C');
   return {b:b.id,bpos:b.pos,pt:pt.id,ob:ob.id,obpos:ob.pos};});
 const open=async id=>{await page.evaluate(id=>{UI.ptab='abil';A.player(String(id));},id);await page.waitForTimeout(300);};
 const metric=async()=>page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ch:innerHeight,sw:document.scrollingElement.scrollWidth,cw:innerWidth}));
 const fit=async tag=>{const m=await metric();if(width>=1100)assert.ok(m.sh<=m.ch+1,'PC 페이지 스크롤 '+tag+' '+JSON.stringify(m));else assert.ok(m.sw<=m.cw+1,'390 가로 넘침 '+tag+' '+JSON.stringify(m));};
 const hi=async()=>page.evaluate(()=>[...document.querySelectorAll('#sheet .pf-attributes .pf-attribute-row.role-hi>span')].map(e=>e.textContent.replace('●','').trim()));
 const vals=async()=>page.locator('#sheet .pf-attributes .pf-attribute-row .pf-score').allTextContents();
 /* own batter: default = his position */
 await open(ids.b);const sel=page.locator('#sheet .pf-attributes select.pf-focus');assert.equal(await sel.inputValue(),ids.bpos==='DH'?'DH':ids.bpos,'기본 포지션 '+width);
 const want=await page.evaluate(k=>posHiKeys(k).p,ids.bpos);assert.deepEqual((await hi()).sort(),want.filter(l=>l!=='도루 저지'&&l!=='투수 리드').sort(),'기본 강조 '+width);
 const v0=await vals();await sel.selectOption('SS');await page.waitForTimeout(250);
 assert.deepEqual((await hi()).sort(),['수비 범위','송구 강도','포구','병살 처리'].sort(),'유격수 강조 '+width);assert.deepEqual(await vals(),v0,'값 그대로 '+width);
 assert.ok((await page.locator('#sheet .pos-hi-note').innerText()).includes('유격수에게 중요한 능력'),'안내 줄 '+width);assert.ok(await page.locator('#sheet .pf-attribute-row.role-hi').first().isVisible(),'강조 칸 보임 '+width);
 await page.locator('#sheet .pos-hi-note').scrollIntoViewIfNeeded();await fit('타자');await page.screenshot({path:path.join(out,`2026-12-17-pos-hi-ss-${width}.png`)});
 await sel.selectOption('off');await page.waitForTimeout(200);assert.equal(await page.locator('#sheet .pf-attributes .pf-attribute-row.dom').count(),0,'강조 끄기 '+width);
 /* own pitcher: closer */
 await open(ids.pt);const ps=page.locator('#sheet .pf-attributes select.pf-focus');assert.deepEqual(await ps.locator('option').evaluateAll(o=>o.map(x=>x.value)),['SP','RP','CL','off'],'투수 선택지');
 await ps.selectOption('CL');await page.waitForTimeout(250);assert.deepEqual((await hi()).sort(),['구위','제구','승부처'].sort(),'마무리 강조 '+width);
 await page.locator('#sheet .pos-hi-note').scrollIntoViewIfNeeded();await fit('투수');await page.screenshot({path:path.join(out,`2026-12-17-pos-hi-cl-${width}.png`)});
 /* another club's batter: shown values do not change with the highlight */
 await open(ids.ob);const os=page.locator('#sheet .pf-attributes select.pf-focus');assert.equal(await os.inputValue(),ids.obpos==='DH'?'DH':ids.obpos,'다른 구단 기본 '+width);
 const o0=await vals();await os.selectOption('CF');await page.waitForTimeout(250);assert.deepEqual(await vals(),o0,'다른 구단 값 그대로 '+width);
 assert.deepEqual((await hi()).sort(),['수비 범위','송구 강도'].sort(),'중견수 강조 '+width);await fit('다른 구단');
 assert.deepEqual(errors,[],'페이지 오류 '+width);await context.close();console.log('ok',width,ids.bpos,ids.obpos);}
}finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
