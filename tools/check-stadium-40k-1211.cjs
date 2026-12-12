/* 12-11 메가 구장(4만 석) GUI: 신구장 규모 선택 화면(1366·390) → 메가 구장 요청 확인창 → 시 승인 → 개장 뒤 구장 그림·수용 인원.
   CHROMIUM_EXECUTABLE_PATH=... node tools/check-stadium-40k-1211.cjs   (index.html 필요: bash build.sh). 스크린숏: STAD40_OUT(기본 /tmp/stadium-40k-1211) */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'..'),requireTool=createRequire(path.join(root,'tools/check-ui.js'));
const {chromium}=requireTool('playwright'),{startHtmlServer}=requireTool('./lib/ui-server.cjs');
(async()=>{const out=process.env.STAD40_OUT||'/tmp/stadium-40k-1211';fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(path.join(root,'index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height] of [[1366,900],[390,844]]){const ctx=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000,deviceScaleFactor:2}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
  await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>UI.title===true&&UI.sstep==='main');
  await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);uiSaveSync();G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.stops=[];G.evs=[];G.offers=[];G.day=KD(10,15);G.last=null;G.ps=null;
    const t=team(G.user),S=stadOf(G.user),y=G.year;t.cash=100000;t.market=1.25;t.pop=1.3;t.trust=90;S.cap=23750;S.dome=false;S.built=y-25;S.build=[];S.xq=null;S.proj={stage:'plan',start:G.day};S.xdh=[y-3,y-2,y-1].map(y=>({y,occ:.98,so:55,n:72}));closeSheets();UI.it=UI.it||{};UI.it.inv='new';A.go('club:inv');render();});
  await page.evaluate(()=>workspaceReveal('#ns-giga'));const card=page.locator('#ns-giga:visible').first();await card.scrollIntoViewIfNeeded();
  assert.match(await card.innerText(),/메가 구장 · 40,000석/);const fit=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));
  assert.ok(fit.sw<=fit.w+2,'가로 넘침 '+JSON.stringify(fit));if(width>1000)assert.ok(fit.sh<=fit.h+2,'PC 페이지 스크롤 '+JSON.stringify(fit));
  await page.screenshot({path:path.join(out,`choice-${width}.png`)});
  const btn=page.locator('[data-a="nsPick"][data-v="giga"]:visible').first();assert.match(await btn.innerText(),/메가 구장 요청/);await btn.click();assert.match(await page.locator('#cfm').innerText(),/메가 구장.*40,000석|빈자리/s);await page.locator('[data-a="cfmOk"]:visible').click();
  const st=await page.evaluate(()=>{const N=stadOf(G.user).proj;return {mr:N.mr>G.day,mrk:N.mrk};});assert.deepEqual(st,{mr:true,mrk:'giga'});
  await page.evaluate(()=>{const S=stadOf(G.user);G.day=S.proj.mr;S.proj.mp=1;withRng(1211,()=>newStadTeam(G.user));G.stops=[];G.day=S.proj.done;S.proj.paid=S.proj.cost;newStadTeam(G.user);G.stops=[];closeSheets();UI.it.inv='train';UI.invSel='stad:seat';A.go('club:inv');render();});
  const cap=await page.evaluate(()=>({cap:stadCap(G.user),giga:!!stadOf(G.user).giga}));assert.deepEqual(cap,{cap:40000,giga:true});
  const sel=width>1000?'.fvx-stad':'figure.isostad';await page.evaluate(q=>workspaceReveal(q),sel);const fig=page.locator(sel+':visible').first();await fig.scrollIntoViewIfNeeded();assert.match(await fig.innerText(),/메가 구장[\s\S]*40,000석/);await page.screenshot({path:path.join(out,`opened-${width}.png`)});
  const fit2=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(fit2.sw<=fit2.w+2,'개장 뒤 가로 넘침 '+JSON.stringify(fit2));if(width>1000)assert.ok(fit2.sh<=fit2.h+2,'개장 뒤 PC 스크롤 '+JSON.stringify(fit2));
  assert.deepEqual(errors,[],'브라우저 오류');console.log(width+' 메가 구장 선택·요청·승인·개장 OK');await ctx.close();}
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
