/* 12-11 injury stage 2 UI: weekly 의무팀 risk report (mail rest buttons) and the medical risk table rest button.
   PC no page scroll, 390px no horizontal overflow.
   Usage: node tools/check-inj-risk-1211-ui.cjs [shot dir]  (CHROMIUM_EXECUTABLE_PATH as in CLAUDE.md) */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{const root=path.resolve(__dirname,'..');buildSite({root});const shots=process.argv[2]||null;
 const server=await startSiteServer(path.join(root,'site'));let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const errors=[];
  for(const width of [1366,390]){const context=await browser.newContext({viewport:{width,height:width===390?844:768},isMobile:width<1100,hasTouch:width<1100});const page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const fit=async w=>{const L=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(L.sw<=L.w+1,w+' 가로 넘침 '+JSON.stringify(L));if(width>=1100)assert.ok(L.sh<=L.h+1,w+' PC 페이지 스크롤 '+JSON.stringify(L));};
   const ids=await page.evaluate(()=>{DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let i=0;while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+30;for(const t of G.teams)setEntry(t.id);
     const L=actOf(G.user).filter(p=>!(p.injOut>0));for(const p of L){p.fat=10;delete p.fatRest;}const H=L.filter(p=>!p.isP).slice(0,5);for(const p of H)p.fat=95; /* 95: still 높음 when the club factor (injClubF) is below 1 */
     const m=injRiskWeekly();UI.title=false;const rid=m?m.acts.filter(a=>a.a==='medRest').map(a=>a.v):[];return {hi:H.map(p=>p.id).filter(id=>!rid.includes(id)),rid,mail:m&&m.id,acts:rid.length};});
   assert.ok(ids.mail,'주간 보고 소식');assert.equal(ids.acts,3,'휴식 버튼 3개');
   /* medical risk table */
   await page.evaluate(()=>{UI.mdTab='ov';A.go('staff:med');});await page.waitForTimeout(150);
   const btn=page.locator('[data-a="medRest"]');const bv=await btn.count()?await btn.first().getAttribute('data-v'):null;
   if(await btn.count()){await btn.first().scrollIntoViewIfNeeded();await btn.first().click();await page.waitForTimeout(100);
     assert.equal(await page.evaluate(id=>fatigueWeekRest(G.players[id],G.day+1)&&G.players[id].fatRest.until===G.day+7,+bv),true,'의료 화면 휴식 버튼');}
   else assert.ok(width<1100,'PC 의료 화면에 휴식 버튼 없음');
   const txt=await page.evaluate(()=>document.body.innerText);assert.ok(/위험 (높음|매우 높음)/.test(txt),width+' 위험 평가 표시 '+txt.slice(0,600));await fit('의료 화면');
   if(shots)await page.screenshot({path:path.join(shots,`inj-risk-med-${width}.png`)});
   /* mail rest button */
   await page.evaluate(()=>{A.go('inbox');});await page.waitForTimeout(100);
   await page.evaluate(mid=>A.openMail(mid),ids.mail);await page.waitForTimeout(150);
   const nm=await page.evaluate(id=>G.players[id].name,ids.rid[0]);
   const mb=page.locator('button',{hasText:nm+' 휴식'});
   assert.ok(await mb.count(),'소식에 휴식 버튼 없음');await mb.first().scrollIntoViewIfNeeded();await mb.first().click();await page.waitForTimeout(150);
   assert.equal(await page.evaluate(id=>fatigueWeekRest(G.players[id],G.day)&&G.players[id].fatRest.until===G.day+7,ids.rid[0]),true,'소식 휴식 버튼');
   /* a traded report player: the button is shown closed and does not set a rest */
   const nm2=await page.evaluate(id=>{const p=G.players[id];p.team=G.teams.find(t=>t.id!==G.user).id;render();return p.name;},ids.rid[1]);await page.waitForTimeout(100);
   const tb=page.locator('button',{hasText:nm2+' 휴식'});assert.ok(await tb.count()&&await tb.first().isDisabled(),'트레이드된 선수 휴식 버튼이 열려 있음');
   await fit('소식함');if(shots)await page.screenshot({path:path.join(shots,`inj-risk-mail-${width}.png`)});
   await context.close();}
  assert.deepEqual(errors,[],'페이지 오류 '+errors.join(' | '));console.log('부상 2단계 UI: 주간 보고·휴식 버튼·의료 화면 위험 평가·PC 스크롤 없음·390px 넘침 없음 통과');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
