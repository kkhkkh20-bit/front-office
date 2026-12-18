const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),root=path.resolve(__dirname,'..');
const {chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require(root+'/tools/lib/ui-server.cjs');
(async()=>{
 const out=path.join(require('node:os').tmpdir(),'feedback-camp-ui');await fs.mkdir(out,{recursive:true});
 const file=out+'/working.html';await fs.writeFile(file,require(root+'/tools/build.cjs').build({root,write:false}).html);
 const server=await startHtmlServer(file);let b;const results=[];
 try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const width of [1366,390,768]){
   const ctx=await b.newContext({viewport:{width,height:width===1366?768:900},isMobile:width<1000,hasTouch:width<1000});
   const p=await ctx.newPage();p.setDefaultTimeout(8000);await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
   const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(server.url);
   await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await p.evaluate(()=>{DEMO.on=false;newGame(6);G.tut={done:true,step:99};UI.title=false;UI.tab='staff';UI.sub={staff:'sc'};const P=sprcPlan(G.user);P.s1='gu';P.s2='home';P.pgN=2;A.goWork('스프링캠프');render();});
   const b12=p.locator('[data-a=sprcPg][data-v="12:"]'),b2=p.locator('[data-a=sprcPg][data-v="2:"]');
   assert.equal(await b12.isDisabled(),true);assert.equal(await b2.isDisabled(),false);await b2.click();
   assert.equal(await p.evaluate(()=>sprcPlan(G.user).pgN),2);
   // Venues are now previewed in native dropdowns; only the selected venue has a reservation button.
   const first=p.locator('select[data-list-action=sprcSiteChoose][data-lvl="1"]'),second=p.locator('select[data-list-action=sprcSiteChoose][data-lvl="2"]');
   assert.equal(await p.locator('select[data-list-action=sprcSiteChoose]').count(),2);
   assert.equal(await first.getAttribute('aria-label'),'1차 캠프 장소');assert.equal(await second.getAttribute('aria-label'),'2차 캠프 장소');
   assert.equal(await first.inputValue(),'gu');assert.equal(await second.inputValue(),'home');
   assert.equal(await p.locator('[data-a=sprcBook][data-v="1:az"]').count(),0);
   await p.evaluate(()=>{const others=G.teams.filter(t=>t.id!==G.user);for(const [i,t]of others.entries())sprcPlan(t.id).s1=i<=SPRC1.az.sl?'az':'tw';sisInit().p={};A.goWork('스프링캠프');render();});
   assert.equal(await p.evaluate(()=>sprcTaken(1,'az')>SPRC1.az.sl),true,'fixture overfills general Arizona capacity');
   const bookingState=()=>p.evaluate(()=>JSON.stringify({plan:sprcPlan(G.user),spend:G.spend,cash:team(G.user).cash}));
   const before=await bookingState();await first.selectOption('az');
   assert.equal(await first.inputValue(),'az');assert.equal(await bookingState(),before,'venue selection only previews; reservation and finances stay unchanged');
   assert.equal(await p.locator('[data-a=sprcBook][data-v="1:gu"]').count(),0);
   const az=p.locator('[data-a=sprcBook][data-v="1:az"]');
   assert.equal(await az.isDisabled(),true,'full venue blocks general reservation');
   assert.match(await first.locator('option:checked').innerText(),/마감/);
   await p.evaluate(()=>{const cid=OCL.find(c=>c.s[0]===1&&c.s[1]==='az').id;sisInit().p[cid]={tid:G.user,y:G.year};render();});
   assert.equal(await az.isDisabled(),false);assert.equal(await az.innerText(),'예약하기');
   assert.match(await first.locator('option:checked').innerText(),/일반 예약 마감.*자매구단 우선 예약/);
   assert.match(await p.locator('main').innerText(),/자매구단 우선 예약 가능/);
   assert.ok(!(await p.locator('main').innerText()).includes('-1자리'));
   await p.screenshot({path:out+'/'+width+'.png',fullPage:true});
   await p.evaluate(()=>{const P=sprcPlan(G.user);P.fail=P.fail||{};P.fail['1az']=G.day;render();});
   assert.equal(await az.isDisabled(),true,'sister priority still observes booking cooldown');assert.equal(await az.innerText(),'7일 뒤 재시도');
   await p.evaluate(()=>{G.day+=6;render();});assert.equal(await az.isDisabled(),true);assert.equal(await az.innerText(),'1일 뒤 재시도');
   await p.evaluate(()=>{G.day++;render();});assert.equal(await az.isDisabled(),false);assert.equal(await az.innerText(),'예약하기');
   assert.deepEqual(errors,[]);
   results.push({width,max12Disabled:true,cap2Enabled:true,cap2Action:true,nativeVenuePreview:true,fullVenueDisabled:true,priorityEnabled:true,noNegativeSeats:true,cooldownDisabled:true,cooldownExpires:true,errors});
   await ctx.close();
  }
  await fs.writeFile(out+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
 }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
