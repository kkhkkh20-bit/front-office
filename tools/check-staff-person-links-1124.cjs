/* 동명 선수·직원: 시장/명단/후보의 이름을 실제로 눌러 ID·소속·인사 대상을 확인한다. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('playwright'),{build}=require('./build.cjs'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const out=process.env.STAFF_LINK_OUT||'/tmp/staff-person-links-1124';await fs.mkdir(out,{recursive:true});
 const html=process.env.STAFF_LINK_HTML||path.join(out,'working.html');if(!process.env.STAFF_LINK_HTML)await fs.writeFile(html,build({write:false}).html);
 const server=await startHtmlServer(html),results=[];let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const width of [1366,390]){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width<900,hasTouch:width<900}),page=await context.newPage(),errors=[];page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{let seed=1124;window.__staffRandom=0;Math.random=()=>{window.__staffRandom++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};});
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const ids=await page.evaluate(()=>{
   DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;stInit();scoutMkt();anaMarket();team(G.user).cash=100000;
   const p=playersOf(G.user).find(p=>!p.ys&&!p.prospect);if(!p)throw Error('requires an actual active player');
   /* Remove unrelated generated homonyms so the baseline reproduces this specific player/scout collision. */
   for(const q of [...Object.values(G.players),...Object.values(G.mgr),...Object.values(G.coach||{}).flatMap(C=>Object.values(C)),...(G.mmarket||[]),...(G.exMgr||[]),...(G.abroad||[]),...(G.ob||[])])if(q&&q.name==='김선빈')q.name+='검수';
   p.name='김선빈';p.age=32;
   const s=G.scouts[0],a=G.analysts[0],c=[...G.scoutMarket].sort((a,b)=>b.skill-a.skill||a.sal-b.sal)[0],ac=[...G.amarket].sort((a,b)=>b.skill-a.skill||a.sal-b.sal)[0];
   const [other,L]=Object.entries(G.lgStaff).find(([tid])=>+tid!==G.user),os=L.sc[0],oa=L.an[0];
   for(const [member,age] of [[s,55],[a,51],[c,44],[ac,43],[os,58],[oa,57]]){member.name=p.name;member.age=age;stAttr(member);}os.skill=5;os.loy=0;oa.skill=5;oa.loy=0;s.loy=0;
   UI.scF='all';UI.anF='all';UI.smkSrc='free';UI.cmkFoldOpen=true;A.smkGo('sc');
   return {player:p.id,scout:s.id,analyst:a.id,candidate:c.id,analystCandidate:ac.id,other:+other,otherScout:os.id,otherAnalyst:oa.id,user:G.user};
  });
  const press=async locator=>{await page.waitForTimeout(420);if(width<900)await locator.tap();else await locator.click();};
  const close=()=>page.evaluate(()=>closeSheets());
  const aside=k=>page.locator('.cmk-mi').filter({has:page.locator('[data-a="'+(k==='sc'?'fireScout':'anaFire')+'"][data-v="'+(k==='sc'?ids.scout:ids.analyst)+'"]')});
  const card=id=>page.locator('.tcard').filter({has:page.locator('.staff-bio[data-staff-id="'+id+'"]')});
  async function openPerson(locator,key,id,kind,age,label){
   assert.equal(await locator.count(),1,label+' one explicit name link');
   await press(locator);
   assert.deepEqual(await page.evaluate(()=>({sheet:UI.sheet,person:UI.person})),{sheet:null,person:key},label+' persona, not homonym player');
   const actual=page.locator('#sheet .staff-bio');assert.equal(await actual.getAttribute('data-staff-id'),id,label+' exact staff ID');assert.equal(await actual.getAttribute('data-staff-kind'),kind);
   assert.match(await page.locator('#sheet .pc-hero').innerText(),new RegExp(age+'세'),label+' real age');
   assert.equal(await page.locator('#sheet .pc-hero [data-a=player],#sheet .sheet-head h2 [data-a=player],#sheet .people-position [data-a=player]').count(),0,label+' staff identity text must not link to the homonym player');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,label+' no page overflow');
  }
  const row=aside('sc');assert.equal(await row.locator('[data-a=player]').count(),0,'current scout name must not auto-link to player');
  await openPerson(row.locator('[data-a=person][data-v="sc:'+ids.scout+'"]'),'sc:'+ids.scout,ids.scout,'scout',55,'current scout market');
  await page.screenshot({path:path.join(out,width+'-current-scout.png'),scale:'css'});await close();
  // The scout hub now opens on 영입 집중. Select the team before checking the same name link.
  await page.evaluate(()=>A.goSc('team'));await openPerson(page.locator('[data-a=person][data-v="sc:'+ids.scout+'"]').first(),'sc:'+ids.scout,ids.scout,'scout',55,'scout roster');await close();
  await page.evaluate(()=>{UI.smkSrc='free';A.smkGo('an');});await openPerson(aside('an').locator('[data-a=person][data-v="an:'+ids.analyst+'"]'),'an:'+ids.analyst,ids.analyst,'analyst',51,'current analyst market');await close();
  await openPerson(card(ids.analystCandidate).locator('[data-a=person][data-v="an:'+ids.analystCandidate+'"]'),'an:'+ids.analystCandidate,ids.analystCandidate,'analyst',43,'unemployed analyst candidate');assert.match(await page.locator('#sheet .pc-hero').innerText(),/무소속.*후보/);assert.match(await page.locator('#sheet .pc-attrs').innerText(),/무소속 · 채용 후보/);assert.equal(await page.locator('#sheet [data-a=staffTalk]').count(),0,'candidate must not acquire employee actions');await close();
  await page.evaluate(()=>{UI.smkSrc='free';A.smkGo('sc');});await openPerson(card(ids.candidate).locator('[data-a=person][data-v="sc:'+ids.candidate+'"]'),'sc:'+ids.candidate,ids.candidate,'scout',44,'unemployed scout candidate');assert.match(await page.locator('#sheet .pc-hero').innerText(),/무소속.*후보/);assert.equal(await page.locator('#sheet [data-a=staffTalk]').count(),0);await page.screenshot({path:path.join(out,width+'-candidate.png'),scale:'css'});await close();
  for(const [k,id,kind,age] of [['sc',ids.otherScout,'scout',58],['an',ids.otherAnalyst,'analyst',57]]){
   await page.evaluate(k=>A.smkGo(k),k);if(k==='sc')await page.locator('select[data-list-action=smkSrc]').selectOption('oth');const key='ost:'+k+':'+ids.other+':'+id;
   await openPerson(card(id).locator('.tc-id [data-a=person]'),key,id,kind,age,'other-team '+kind);assert.equal(await page.evaluate(()=>staffPerson(UI.person).tid),ids.other);assert.equal(await page.locator('#sheet [data-a=staffTalk]').count(),0);await close();
  }
  /* Even with a stale month marker, resolving/opening stored candidates must not refresh markets or consume RNG. */
  const pure=await page.evaluate(ids=>{
   closeSheets();A.person('sc:'+ids.candidate);closeSheets();A.person('an:'+ids.analystCandidate);closeSheets();
   const m=G.scoutMarketM;G.scoutMarketM=-1;const before=JSON.stringify(G),random=window.__staffRandom,old=FO_RNG;let calls=0;FO_RNG=()=>{calls++;throw Error('staff lookup consumed game RNG');};let exact;
   try{for(const key of ['sc:'+ids.scout,'an:'+ids.analyst,'sc:'+ids.candidate,'an:'+ids.analystCandidate,'ost:sc:'+ids.other+':'+ids.otherScout]){const s=staffPerson(key);personX(key);personProfileOf(key);A.person(key);if(!s)throw Error(key);}
    exact=JSON.stringify(G)===before;
   }finally{FO_RNG=old;G.scoutMarketM=m;closeSheets();}
   return {exact,calls,random:window.__staffRandom-random};
  },ids);assert.deepEqual(pure,{exact:true,calls:0,random:0},'read-only staff lookup, profiles and card navigation');
  /* The visible offer and termination controls still target the exact selected IDs. Only competing offers are isolated. */
  await page.evaluate(()=>{closeSheets();UI.smkSrc='free';A.smkGo('sc');window.__staffInterest=stInterest;stInterest=()=>[];});
  const offer=card(ids.candidate).locator('[data-a=hireScout][data-v="'+ids.candidate+':0"]');assert.equal(await offer.count(),1);await press(offer);if(await page.locator('#cfm [data-a=cfmOk]').isVisible())await press(page.locator('#cfm [data-a=cfmOk]'));
  await page.evaluate(()=>{stInterest=window.__staffInterest;delete window.__staffInterest;});
  assert.equal(await page.evaluate(id=>G.scouts.some(s=>s.id===id),ids.candidate),true,'actual offer hires this candidate');assert.equal(await page.evaluate(id=>G.scoutMarket.some(s=>s.id===id),ids.candidate),false);
  await openPerson(page.locator('.cmk-mi [data-a=person][data-v="sc:'+ids.candidate+'"]'),'sc:'+ids.candidate,ids.candidate,'scout',44,'same ID after hire');assert.doesNotMatch(await page.locator('#sheet .pc-hero').innerText(),/무소속/);await close();
  const beforeFire=await page.evaluate(()=>G.scouts.map(s=>s.id));await press(aside('sc').locator('[data-a=fireScout]'));assert.equal(await page.locator('#cfm [data-a=cfmOk]').isVisible(),true,'real termination confirmation');await press(page.locator('#cfm [data-a=cfmOk]'));
  assert.deepEqual(await page.evaluate(()=>G.scouts.map(s=>s.id)),beforeFire.filter(id=>id!==ids.scout),'termination removes only selected staff ID');assert.equal(await page.evaluate(id=>G.players[id].age,ids.player),32,'homonym player unaffected');assert.equal(await page.evaluate(id=>staffPerson('sc:'+id),ids.scout),null,'stale fired ID cannot resolve as a player');
  const former=await page.evaluate(ids=>{firedFlow(G.year,'직원 링크 회귀 검수','resign');const s=staffPerson('sc:'+ids.candidate),a=staffPerson('an:'+ids.analyst);return {unemp:!!G.unemp,scout:s&&{id:s.s.id,tid:s.tid},analyst:a&&{id:a.s.id,tid:a.tid}};},ids);
  assert.equal(former.unemp,true);assert.deepEqual(former.scout,{id:ids.candidate,tid:ids.user});assert.deepEqual(former.analyst,{id:ids.analyst,tid:ids.user});
  await page.evaluate(id=>A.person('sc:'+id),ids.candidate);assert.equal(await page.locator('#sheet .staff-bio').getAttribute('data-staff-id'),ids.candidate);assert.equal(await page.locator('#sheet [data-a=staffTalk]').count(),0,'unemployed GM cannot act as former scout employer');
  assert.deepEqual(errors,[]);results.push({width,ids,pure,former,errors});console.log('PASS staff typed persona links '+width);await context.close();
 }
 await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));console.log('Staff names: homonym current/candidate/other-team cards, exact hire/fire IDs, read-only/RNG and unemployment passed');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
