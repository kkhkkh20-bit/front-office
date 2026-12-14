/* 1057–1062: actual 390/1366 contract buttons and actual AI functions.
 * Default: current repository index.html. DOMESTIC1057_SOURCE=1: in-memory build only.
 * DOMESTIC1057_HTML: archived HTML; DOMESTIC1057_BASELINE=1 retains all expected failures.
 * SHOT_DIR: optional screenshots. No external fixture or private workspace path is required. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
(async()=>{
 const html=process.env.DOMESTIC1057_HTML?fs.readFileSync(process.env.DOMESTIC1057_HTML):process.env.DOMESTIC1057_SOURCE==='1'?require('./build.cjs').build({write:false}).html:fs.readFileSync(path.join(__dirname,'../index.html'));
 const server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});r.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const results=[];
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const [width,height] of [[390,844],[1366,768]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>typeof newGame==='function'&&typeof UI!=='undefined'&&UI.title===true);
  await page.evaluate(()=>{
   DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;closeSheets();const base=JSON.stringify(G);
   window.DCT1057={fresh(){G=JSON.parse(base);worldReset();G.day=dnum(G.year,12,3);G.last={y:G.year};G.rolled=G.year;G.ps=null;G.contract=null;G.fa={closed:true,pool:[]};G.tryout=null;G.tryLog=[];G.franSel={};G.pitchCommit=[];G.comp=[];team(G.user).indie=true;team(G.user).cash=10000;UI.title=false;UI.tryF='all';UI.freeMarket={q:'',type:'all',pos:'all',sort:'name',page:0,size:25};UI.cfm=null;cfmRender();closeSheets();const priorToast=document.getElementById('toast');if(priorToast){priorToast.textContent='';priorToast.classList.remove('on');}clearTimeout(toast._t);return {tid:G.user,ai:G.teams.find(t=>t.id!==G.user).id};},
    p(tid,o={}){const template=Object.values(G.players).find(p=>!p.foreign&&p.isP===!!o.isP)||Object.values(G.players).find(p=>!p.foreign),p=JSON.parse(JSON.stringify(template));p.id=G.nextId++;p.name=o.name||'검수후보'+p.id;p.team=tid;p.age=o.age??24;p.foreign=null;p.isP=!!o.isP;p.pos=p.isP?'P':'RF';p.sal=MIN_SAL;p.yrs=1;p.ys=false;p.e1=false;p.hist=[];p.regD={};p.svc=0;p.mil={done:true};p.injOut=0;p.prospect=false;p.pot=o.pot??50;for(const k of ['joinY','draft','capB','ctT','ext','extNext','cyrs','hold','wv','freeSince','freeDay','tryK','tryS','relT','relD','relBan','retMin','newSal','faFrom','ask','frehab'])delete p[k];G.players[p.id]=p;setOvr(p,o.ovr??40);p.pot=o.pot??50;if(tid==null){p.freeSince=G.year;p.freeDay=G.day;}return p;},
    roster(tid,n){for(const p of Object.values(G.players))if(p.team===tid){p.team=null;delete p.freeSince;}const L=[];for(let i=0;i<n;i++)L.push(DCT1057.p(tid,{isP:i%2===0}));worldReset();return L;},
    trial(p){const T=tryInit(G.year);T.ids=[p.id];T.ann=tryAnnD(G.year);T.ran=tryDayD(G.year);T.day=tryDayD(G.year);return T;},
    view(p,kind='tryout'){
      if(kind==='free'){
        // Name search was removed. Select the page that contains the candidate.
        UI.freeMarket={type:'all',pos:'all',sort:'name',page:0,size:25};
        const d=freeWorkspaceData(),i=d.rows.findIndex(r=>r.p.id===p.id);
        if(i<0)throw Error('missing free agent '+p.id);
        UI.freeMarket.page=Math.floor(i/d.f.size);
      }
      A.go('transfer:'+kind);
    },
    state(p){return JSON.stringify([p,G.tryLog,team(G.user).trust,team(G.user).cash,G.spend,G.moves,G.capOwn]);}
   };
  });
  const shot=async label=>{if(process.env.SHOT_DIR){fs.mkdirSync(process.env.SHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT_DIR,'domestic-'+label+'-'+width+'.png'),fullPage:width<1100});}};
  const scroll=async locator=>{for(let i=0;i<3;i++){await locator.waitFor({state:'visible'});try{await locator.scrollIntoViewIfNeeded();return;}catch(e){if(i===2||!/Element is not attached to the DOM/.test(e.message))throw e;}}};
  const click=async selector=>{await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=410);const el=page.locator(selector).filter({visible:true}).first();await scroll(el);await el.click();};
  const commit=async selector=>{await click(selector);if(await page.locator('#cfm [data-a="cfmOk"]').count())await click('#cfm [data-a="cfmOk"]');};
  const test=async(name,fn)=>{try{await fn();results.push({width,name,pass:true});console.log('PASS '+width+' '+name);}catch(e){await shot('FAIL-'+name.replace(/[^a-z0-9-]/gi,'-'));results.push({width,name,pass:false,error:e.message});console.log('FAIL '+width+' '+name+' '+e.message);}};
  await test('1057-minimum-salary-stale-button-owner-rejection',async()=>{
   const id=await page.evaluate(()=>{const {tid}=DCT1057.fresh();window.DCT1057Roster=DCT1057.roster(tid,39);const p=DCT1057.p(null,{isP:true,name:'최저연봉1057'});p.tryK='indie';DCT1057.trial(p);team(tid).indie=false;team(tid).owner='profit';team(tid).trust=50;DCT1057.view(p);return p.id;});
   const sel='[data-a="trySign"][data-v^="'+id+':0"]';assert.equal(await page.locator(sel).isEnabled(),true,'normal pre-change contract button');
   await page.evaluate(id=>{const p=G.players[id],tid=G.user,s=sponSeason(),lim=Math.floor(capOf(s)*(1+capOwnerLim(team(tid))));DCT1057Roster[0].sal+=lim-MIN_SAL*39;worldReset();const before=capPayWith(tid,null,null,s).tot,after=capPayWith(tid,id,trySal(p,false),s).tot,cc=capOwnerCheck(after,before,s,'try'+id);if(!(before===lim&&cc?.hard&&!cc.ok&&trySal(p,false)===MIN_SAL))throw Error('hard-owner-limit fixture');window.DCT1057Before=DCT1057.state(p);},id);
   await commit(sel);const got=await page.evaluate(id=>({unchanged:DCT1057.state(G.players[id])===DCT1057Before,team:G.players[id].team,toast:document.querySelector('#toast').textContent}),id);await shot('minimum-owner-rejection');assert.equal(got.team,null,'minimum salary must not bypass owner cap');assert.ok(got.unchanged,'rejected contract must not alter player, cash, spending, trust, or logs');assert.match(got.toast,/구단주|상한|허용|승인/);
  });
  await test('1058-pending-rookie-stale-free-button',async()=>{
   const id=await page.evaluate(()=>{const {tid}=DCT1057.fresh();DCT1057.roster(tid,67);const p=DCT1057.p(null,{name:'개막정원1058'});DCT1057.view(p,'free');return p.id;});const sel='[data-a="signFree"][data-v="'+id+'"]';assert.equal(await page.locator(sel).isEnabled(),true);
   await page.evaluate(id=>{const rookie=DCT1057.p(G.user);rookie.joinY=G.year+1;worldReset();if(rosterN(G.user)!==67||rosterProj(G.user)!==68)throw Error('pending rookie fixture');window.DCT1057Before=DCT1057.state(G.players[id]);},id);
   await commit(sel);const got=await page.evaluate(id=>({team:G.players[id].team,same:DCT1057.state(G.players[id])===DCT1057Before,n:rosterProj(G.user),toast:document.querySelector('#toast').textContent}),id);await shot('rookie-opening-block');assert.equal(got.team,null);assert.equal(got.n,68);assert.ok(got.same);assert.match(got.toast,/개막|예정|정원|68|자리/);
  });
  await test('1058-roster-change-after-confirmation-opens',async()=>{
   const id=await page.evaluate(()=>{const {tid}=DCT1057.fresh();DCT1057.roster(tid,67);const p=DCT1057.p(null,{name:'결재중정원1058'});DCT1057.view(p,'free');return p.id;});await click('[data-a="signFree"][data-v="'+id+'"]');assert.equal(await page.locator('#cfm [data-a="cfmOk"]').count(),1,'actual contract confirmation opens while eligible');await shot('free-confirmation-before-change');
   await page.evaluate(id=>{const rookie=DCT1057.p(G.user);rookie.joinY=G.year+1;worldReset();if(rosterProj(G.user)!==68)throw Error('confirmation-time rookie fixture');window.DCT1057Before=DCT1057.state(G.players[id]);},id);await click('#cfm [data-a="cfmOk"]');const got=await page.evaluate(id=>({team:G.players[id].team,same:DCT1057.state(G.players[id])===DCT1057Before,mail:G.mail.find(m=>m.kind==='결재'),toast:document.querySelector('#toast').textContent}),id);await shot('free-confirmation-rejected');assert.equal(got.team,null);assert.ok(got.same);assert.match(got.mail?.subj||'',/불발/,'failed confirmation must not announce contract completed');assert.match(got.mail?.body||'',/개막|예정|정원|68|자리/,'actual refusal reason remains in confirmation record');
  });
  await test('1059-military-return-stale-tryout-button',async()=>{
   const id=await page.evaluate(()=>{const {tid}=DCT1057.fresh();DCT1057.roster(tid,67);const p=DCT1057.p(null,{name:'전역정원1059'});p.tryK='indie';DCT1057.trial(p);DCT1057.view(p);return p.id;});const sel='[data-a="trySign"][data-v^="'+id+':0"]';assert.equal(await page.locator(sel).isEnabled(),true);
   await page.evaluate(id=>{const back=DCT1057.p(G.user);back.mil={unit:'상무',from:G.day-300,until:dnum(G.year,12,31)};worldReset();if(rosterN(G.user)!==67||rosterProj(G.user)!==68)throw Error('military return fixture');window.DCT1057Before=DCT1057.state(G.players[id]);},id);
   await commit(sel);const got=await page.evaluate(id=>({team:G.players[id].team,same:DCT1057.state(G.players[id])===DCT1057Before,n:rosterProj(G.user),toast:document.querySelector('#toast').textContent}),id);await shot('military-opening-block');assert.equal(got.team,null);assert.equal(got.n,68);assert.ok(got.same);assert.match(got.toast,/개막|예정|정원|68|자리/);
  });
  await test('1060-visible-exact-salary-term-before-real-contract',async()=>{
   const fx=await page.evaluate(()=>{DCT1057.fresh();DCT1057.roster(G.user,10);const p=DCT1057.p(null,{name:'고액후보1060'});p.retMin={until:G.day+100,sal:2000};DCT1057.trial(p);DCT1057.view(p);return {id:p.id,annual:trySal(p,false),name:p.name,year:G.year};});const sel='[data-a="trySign"][data-v^="'+fx.id+':0"]',row=page.locator('tr').filter({has:page.locator(sel)});await scroll(page.locator(sel));await shot('quote-before-contract');assert.equal(fx.annual,2000);assert.match(await row.innerText(),/20억/,'actual player salary must be visible before click');assert.match(await row.innerText(),/1년/,'contract term must be visible before click');await click(sel);
   const got=await page.evaluate(id=>{const p=G.players[id];return {team:p.team,sal:p.sal,yrs:p.yrs,joinY:p.joinY,ys:p.ys,tryTid:p.tryS?.tid,log:G.tryLog.some(x=>x.id===id&&x.tid===G.user),user:G.user};},fx.id);assert.equal(got.team,got.user);assert.equal(got.sal,fx.annual);assert.equal(got.yrs,1);assert.equal(got.joinY,fx.year+1);assert.equal(got.ys,false);assert.equal(got.tryTid,got.user);assert.ok(got.log);await shot('quote-actual-contract');
  });
  await test('1061-actual-ai-mode-candidate-counterfactual',async()=>{
   const got=await page.evaluate(()=>{const {ai}=DCT1057.fresh();DCT1057.roster(ai,65);const high=DCT1057.p(null,{age:30,ovr:70,pot:78}),low=DCT1057.p(null,{age:22,ovr:42,pot:65});high.retMin={until:G.day+100,sal:2000};low.tryK='indie';const T=DCT1057.trial(high);T.ids=[high.id,low.id];for(const t of G.teams)if(t.id!==ai&&t.id!==G.user)for(let n=0;n<TRY_AI_MAX;n++)G.tryLog.push({y:T.y,tid:t.id});let d=T.day+1;while(d<=T.day+6&&relU('tryai'+d,ai)>=.45)d++;if(d>T.day+6)throw Error('AI participation fixture');G.day=d;worldReset();if(!(tryRegN(ai)===65&&freeAsk(high)>100&&tryWhy(high,ai,true,true)&&!tryWhy(low,ai,true)))throw Error('AI mode fixture');const snapshot=JSON.stringify(G),run=()=>withRng(1061001,()=>{const n=tryAiDay(false),p=G.players[low.id];return {n,team:p.team,ys:p.ys,next:R()};});const both=run();G=JSON.parse(snapshot);worldReset();G.tryout.ids=[low.id];const only=run();return {ai,both,only};});assert.equal(got.only.team,got.ai,'eligible second alone is feasible');assert.equal(got.only.ys,true);assert.equal(got.both.team,got.ai,'ineligible top candidate must not hide eligible second');assert.equal(got.both.ys,true);assert.deepEqual(got.both,got.only,'mode eligibility search must preserve one successful outcome and RNG');
  });
  await test('1062-actual-ai-free-ban-counterfactual',async()=>{
   const got=await page.evaluate(()=>{const {ai}=DCT1057.fresh();for(const t of G.teams)if(t.id!==G.user)DCT1057.roster(t.id,t.id===ai?50:67);const high=DCT1057.p(null,{ovr:75,age:28}),low=DCT1057.p(null,{ovr:65,age:24});high.relBan={[ai]:G.day+365};worldReset();const snapshot=JSON.stringify(G),run=()=>withRng(1062001,()=>{freeAiMonthly();const p=G.players[low.id];return {team:p.team,sal:p.sal,next:R()};});const both=run();G=JSON.parse(snapshot);worldReset();delete G.players[high.id].freeSince;const only=run();return {ai,both,only};});assert.equal(got.only.team,got.ai);assert.equal(got.both.team,got.ai,'banned best candidate must not stop the monthly search');assert.deepEqual(got.both,got.only,'candidate skip must preserve salary and original single RNG slot');
  });
  await test('normal-one-opening-slot-tryout-contract',async()=>{
   const id=await page.evaluate(()=>{const {tid}=DCT1057.fresh();DCT1057.roster(tid,67);const p=DCT1057.p(null,{name:'정상트라이아웃'});p.tryK='indie';DCT1057.trial(p);DCT1057.view(p);return p.id;});await commit('[data-a="trySign"][data-v^="'+id+':0"]');const got=await page.evaluate(id=>({team:G.players[id].team,user:G.user,n:rosterProj(G.user),yrs:G.players[id].yrs,sal:G.players[id].sal,min:MIN_SAL}),id);assert.equal(got.team,got.user);assert.equal(got.n,68);assert.equal(got.yrs,1);assert.equal(got.sal,got.min);await shot('normal-last-tryout-slot');
  });
  await test('normal-future-tryout-after-planned-enlistment',async()=>{
   // Once a player registers for the tryout, his ordinary free-agent row is hidden.
   // First prove that a future vacancy cannot be used for an immediate signing.
   const fx=await page.evaluate(()=>{
     const {tid}=DCT1057.fresh(),L=DCT1057.roster(tid,68),from=G.day+14;
     L[0].mil={unit:'현역',from,until:from+MIL_DAYS};
     const p=DCT1057.p(null,{name:'입대예정과미래계약'});
     worldReset();
     if(rosterN(tid)!==68||rosterProj(tid)!==67)throw Error('planned-enlistment current68/opening67 fixture');
     const full=domesticRosterWhy(tid);
     if(!full||freeWhy(p,tid)!==full)throw Error('expected only the current roster limit');
     DCT1057.view(p,'free');
     return {id:p.id,year:G.year,full};
   });
   const immediate=page.locator('[data-a="signFree"][data-v="'+fx.id+'"]');
   assert.ok(await immediate.isVisible(),'immediate contract shown before tryout registration');
   assert.equal(await immediate.isDisabled(),true,'current free contract cannot use a slot that only opens later');
   assert.equal(await immediate.getAttribute('title'),fx.full);
   await shot('current-free-full-future-slot');
   await page.evaluate(id=>{
     const p=G.players[id];
     p.tryK='indie'; DCT1057.trial(p); worldReset(); render();
     if(!tryHeld(p)||freeShown().includes(p)||!freeWhy(p,G.user).includes('트라이아웃'))throw Error('free signing still available during tryout');
   },fx.id);
   assert.equal(await immediate.count(),0,'registered candidate leaves the regular list');
   await page.evaluate(id=>DCT1057.view(G.players[id]),fx.id);
   const sel='[data-a="trySign"][data-v^="'+fx.id+':0"]';assert.equal(await page.locator(sel).isEnabled(),true,'future tryout contract can use the projected opening slot');await commit(sel);const got=await page.evaluate(id=>({team:G.players[id].team,user:G.user,current:rosterN(G.user),future:rosterProj(G.user),joinY:G.players[id].joinY}),fx.id);assert.deepEqual(got,{team:got.user,user:got.user,current:68,future:68,joinY:fx.year+1});await shot('future-tryout-valid-after-enlistment');
  });
  await test('normal-one-opening-slot-free-contract',async()=>{
   const id=await page.evaluate(()=>{const {tid}=DCT1057.fresh();DCT1057.roster(tid,67);const p=DCT1057.p(null,{name:'정상무적계약'});DCT1057.view(p,'free');return p.id;});await commit('[data-a="signFree"][data-v="'+id+'"]');const got=await page.evaluate(id=>({team:G.players[id].team,user:G.user,n:rosterProj(G.user),current:rosterN(G.user),yrs:G.players[id].yrs}),id);assert.equal(got.team,got.user);assert.equal(got.n,68);assert.equal(got.current,68);assert.equal(got.yrs,1);const mail=await page.evaluate(()=>G.mail.find(m=>m.kind==='결재'));assert.match(mail?.subj||'',/결재 완료/);assert.doesNotMatch(mail?.subj||'',/불발/);await shot('normal-last-free-slot');
  });
  await test('layout-and-console',async()=>{await page.evaluate(()=>{DCT1057.fresh();const p=DCT1057.p(null,{name:'화면계약확인'});DCT1057.trial(p);DCT1057.view(p);});const fit=await page.evaluate(()=>({w:document.documentElement.scrollWidth<=innerWidth+2,h:document.scrollingElement.scrollHeight<=innerHeight+2}));assert.ok(fit.w,'horizontal overflow');if(width>=1100)assert.ok(fit.h,'desktop whole-page scroll');assert.deepEqual(errors,[]);await shot('layout');});
  await context.close();
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
 const failed=results.filter(r=>!r.pass);console.log(JSON.stringify({checks:results.length,failed:failed.length,baseline:process.env.DOMESTIC1057_BASELINE==='1',results}));if(failed.length&&process.env.DOMESTIC1057_BASELINE!=='1')process.exitCode=1;
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
