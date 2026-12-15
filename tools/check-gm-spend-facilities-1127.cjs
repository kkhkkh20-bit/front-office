/* 구단주 11-27: 개인 생활 묶음 화면(관계·기부·후원·학습·정보·생활)과 사비 기부·소식통, 지원 시설(데이터 분석 장비·라커룸·실내 불펜장) 실제 화면·공사.
   PC는 페이지 스크롤 없음, 390px은 가로 넘침 없음. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const out=process.env.GM_SPEND_OUT||'/tmp/gm-spend-1127';fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(process.env.GM_SPEND_HTML||path.resolve(__dirname,'../index.html'));let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const [width,height]of [[1366,768],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.patchClosed=true;personalSalary(30000,'검사용 개인 자금');A.go('me');render();});
  const fit=async label=>{const f=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(f.sw<=f.w+2,width+' '+label+' 가로 넘침 '+JSON.stringify(f));if(width>=1100)assert.ok(f.sh<=f.h+2,width+' '+label+' 페이지 스크롤 '+JSON.stringify(f));};
  // The workspace can finish a responsive re-render between reveal and
  // click. Let the locator re-resolve and scroll the live button on click.
  const reveal=async sel=>{await p.evaluate(s=>workspaceReveal(s),sel);return p.locator(sel+':visible').first();};
  /* 개인 생활: 네 묶음, 재테크 없음, 묶음 이동 버튼 */
  const groups=await p.evaluate(()=>[...document.querySelectorAll('.plgrp .plgrp-h h3')].map(e=>e.textContent.trim()));
  assert.deepEqual(groups,['생활','관계','기부·후원','학습·정보','명예·소장'],width+' 묶음 '+groups);
  assert.equal(await p.locator('.personal-inv,[data-a="personalInv"]').count(),0,width+' 재테크 화면이 남음');
  assert.equal(await p.locator('[data-a="plJump"]').count(),5,width+' 묶음 이동 버튼');
  for(const k of ['cup','field','hof','intel','academy','bonus','aide','statue'])assert.equal(await p.locator(`[data-a="personalGive"][data-v="${k}"]`).count(),1,width+' 기부 카드 '+k);
  assert.equal(await p.locator('[data-a="personalCollect"]').count(),5,width+' 소장 카드');
  await fit('개인 생활');
  /* 유소년 대회(일반 카드)와 소식통: 버튼 → 결과 안내·잔액·정보 표 */
  const c0=await p.evaluate(()=>personalState().cash);
  await (await reveal('[data-a="personalGive"][data-v="cup"]')).click();await p.waitForTimeout(450);
  assert.equal(await p.evaluate(()=>personalState().cash),c0-300,width+' 유소년 대회 비용');
  assert.match(await p.locator('#pl-give .note[role=status]').first().innerText(),/유소년 야구대회/,width+' 결과 안내가 기부 묶음에 없음');
  assert.ok(await p.locator('[data-a="personalGive"][data-v="cup"]').isDisabled(),width+' 같은 해 다시 누를 수 있음');
  await (await reveal('[data-a="personalGive"][data-v="intel"]')).click();await p.waitForTimeout(450);
  const rows=await p.locator('.pl-intel tbody tr').count();assert.equal(rows,await p.evaluate(()=>G.teams.length-1),width+' 소식통 표 줄 수');
  await fit('소식통 표');
  /* 10억 이상 기부는 한 번 더 묻는다(확인 시트) */
  await (await reveal('[data-a="personalGive"][data-v="hof"]')).click();await p.waitForTimeout(300);
  const asked=await p.evaluate(()=>personalState().cash);assert.equal(asked,c0-300-200,width+' 확인 없이 10억 기부가 나감');
  await p.screenshot({path:path.join(out,width+'-personal.png'),fullPage:width<1000});
  await p.evaluate(()=>{closeSheets();render();});
  /* 지원 시설: 시설 화면에 세 시설, 3단계 표시, 공사 시작 */
  await p.evaluate(()=>{closeSheets();A.go('club:inv');render();});await p.waitForTimeout(200);
  for(const k of ['ana','locker','pen']){const sel=width>=1000?`[data-a="invSel"][data-v="fac:${k}"]`:`#fci-${k}`;assert.equal(await p.locator(sel).count(),1,width+' 시설 '+k);}
  if(width>=1000){await p.locator('[data-a="invSel"][data-v="fac:ana"]').click();await p.waitForTimeout(200);assert.match(await p.locator('.fvx-det h2').innerText(),/데이터 분석 장비/);assert.match(await p.locator('.fvx-det').innerText(),/트랙맨 레이더/);}
  else assert.match(await p.locator('#fci-ana').innerText(),/0\/3/,width+' 3단계 표시');
  await fit('시설');
  const e=await p.evaluate(()=>{team(G.user).cash=99999;const e=buildFacItem('locker');render();return e;});assert.equal(e,'',width+' 라커룸 공사 '+e);
  const shown=width>=1000?await p.locator('[data-a="invSel"][data-v="fac:locker"]').innerText():await p.locator('#fci-locker').innerText();assert.match(shown,/공사/,width+' 공사 표시');
  await fit('시설 공사');await p.screenshot({path:path.join(out,width+'-facilities.png'),fullPage:width<1000});
  assert.deepEqual(errors,[],width+' 페이지 오류');console.log('PASS',width,'개인 생활 묶음·기부·소식통·지원 시설');await ctx.close();
 }
 }finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
