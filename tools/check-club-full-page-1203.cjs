/* Owner 12-03: opening another club (domestic, overseas, high-school/university) shows the full club page like our own 구단 정보:
   the header names that club, the top tab bar is the club's own (shell second row on PC, top of the page on phones), the body is
   the 구단 정보 card grid, and there is no tab strip nested inside the page. Every tab fits (PC no page scroll, 390 no horizontal
   overflow), ‹ 이전 returns to where the club was opened from (also a player card), renders never change the game, no page errors. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.CLUB_FULL_1203_OUT||path.join(os.tmpdir(),'club-full-page-1203');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'club-1203-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height,touch] of [[1366,768,0],[390,844,1]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const school=await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();return Object.keys(schList())[0];});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async w=>{const f=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));assert.ok(f.sw<=width+1,w+': horizontal overflow '+f.sw);if(width>=1100)assert.ok(f.sh<=height+1,w+': PC page scrolls '+f.sh);};
  /* the club's own top tab bar, the club named in the header, nothing nested */
  const page1=async(name,tabAct)=>{const s=await page.evaluate(()=>{const vis=e=>!!e&&e.getClientRects().length>0,bars=[...document.querySelectorAll('nav.club-page-tabs')].filter(vis);
    return {bars:bars.length,inSub:bars.filter(b=>b.closest('.fm-sub')).length,inMain:bars.filter(b=>b.closest('main.content')).length,acts:bars[0]?[...new Set([...bars[0].querySelectorAll('button')].map(b=>b.dataset.a))]:[],
     nested:document.querySelectorAll('.ov-club-tabs,.club-profile-tabs,.club-profile-sub,#sheet .ov-club-card').length,head:(document.querySelector('.fm-context strong')||document.querySelector('.club-page-head h1')||{}).textContent||'',
     innerTabStrips:[...document.querySelectorAll('main.content nav,main.content .seg.itabs')].filter(n=>vis(n)&&!n.classList.contains('club-page-tabs')&&/(^|\s)(개요|선수단|역사)(\s|$)/.test(n.textContent)).length};});
   assert.equal(s.bars,1,'one top tab bar');assert.deepEqual(s.acts,[tabAct],'tab bar drives this club');
   if(width>=1100){assert.equal(s.inSub,1,'PC: tab bar is the shell second row');}else assert.equal(s.inMain,1,'phone: tab bar at the top of the page');
   assert.equal(s.nested,0,'no nested tab strip or club card');assert.equal(s.innerTabStrips,0,'no 개요/선수단/역사 strip inside the page');assert.equal(s.head.trim(),name,'header names the club');};
  const tabs=async()=>page.evaluate(()=>[...document.querySelectorAll('nav.club-page-tabs button')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v));
  const pure=async()=>page.evaluate(()=>{const a=JSON.stringify(G);render();return a===JSON.stringify(G);});
  const walk=async(tag,grid)=>{await page.locator(grid).first().waitFor();await fit(tag+' home');assert.ok(await pure(),tag+': render changes the game');await page.screenshot({path:path.join(OUT,`${tag}-home-${width}.png`)});
   for(const v of (await tabs()).slice(1)){await page.locator(`nav.club-page-tabs button[data-v="${v}"]:visible`).first().click();await page.waitForTimeout(120);await fit(tag+' '+v);assert.equal(await page.locator('nav.club-page-tabs button.on').first().getAttribute('data-v'),v);assert.ok(await pure(),tag+' '+v+': render changes the game');await page.screenshot({path:path.join(OUT,`${tag}-${v}-${width}.png`)});}
   await page.locator(`nav.club-page-tabs button:visible`).first().click();await page.locator(grid).first().waitFor();};
  /* owner 12-04: PC has no in-page back button; the top-left ‹ (fmBack) goes back. Phones keep their own */
  const backBtn=async a=>{const b=page.locator(`[data-a="${a}"]:visible`);if(await b.count())return b.first();return page.locator('[data-a="fmBack"]:visible').first();};
  const back=async()=>{await (await backBtn('clubBack')).click();await page.waitForTimeout(100);};

  await t('domestic other club from the standings: our 구단 정보 cards, flat club tabs, ‹ 이전 back to standings',async()=>{
   await page.evaluate(()=>{A.go('league:stand');A.lteam('1');});await page1(await page.evaluate(()=>tname(1)),'teamInspectTab');
   assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('main.content>.fmx-club[data-club-view="1"]>.fbox')].map(e=>[...e.classList].find(c=>c.startsWith('fxc-')))),['fxc-info','fxc-fac','fxc-fin','fxc-form','fxc-stad','fxc-ppl','fxc-pers','fxc-hof','fxc-uni','fxc-sch']);
   assert.doesNotMatch(await page.locator('.fxc-fin').innerText(),/보유 현금/,'no private cash on another club');
   // Old → new: the current public club added the separate records tab.
   assert.deepEqual(await tabs(),['overview','roster','lineup','staff','sched','stats','moves','fin','honors','chron']);
   await walk('kbo','main.content>.fmx-club[data-club-view="1"]');
   /* our own screens for another club, read-only: 선수단 list without a nested mode strip, 라인업 field + depth, staff photos, 영입·이적 */
   const tab=async v=>{await page.locator(`nav.club-page-tabs button[data-v="${v}"]:visible`).first().click();await page.waitForTimeout(120);};
   await tab('roster');assert.equal(await page.locator('main.content [data-a="publicRosterMode"]').count(),0,'roster: no 선수 명단/전력 구성 strip inside the tab');assert.ok(await page.locator('main.content .public-domestic-roster .roster-list tr').count()>3,'roster table rows');
   await tab('lineup');assert.ok(await page.locator('main.content .public-roster-depth .lf-box .lf-m').count()>=9,'lineup field cards');assert.match(await page.locator('main.content .public-roster-depth').innerText(),/선발 로테이션[\s\S]*불펜/);assert.equal(await page.locator('main.content [data-a="publicRosterMode"]').count(),0);
   await tab('staff');const st=await page.evaluate(()=>({img:document.querySelectorAll('main.content .club-profile-person>summary>img.av').length,rows:document.querySelectorAll('main.content .club-profile-person').length}));assert.ok(st.rows>5&&st.img>=st.rows-2,'staff photos '+JSON.stringify(st));
   await tab('moves');assert.match(await page.locator('main.content .club-transfer').innerText(),/트레이드 매물[\s\S]*FA 영입 경쟁[\s\S]*이적 기록/);
   assert.equal(await page.evaluate(()=>[...document.querySelectorAll('main.content button[data-a]')].map(b=>b.dataset.a).filter(a=>/trade|tpartner|toTrade|faSel|offer|blk|rel/i.test(a)).length),0,'no action buttons that change our game');
   await tab('overview');await back();assert.equal(await page.evaluate(()=>UI.tab+':'+UI.lseg+':'+(UI.clubInspect??'')),'league:stand:');});
  await t('overseas club from the 해외 리그 tab: card grid, 구단 정보 · 선수단 · 역사 at the top, ‹ 이전 back',async()=>{
   await page.evaluate(()=>{A.tab('overseas');A.ovlClub('MLB:2');});await page1(await page.evaluate(()=>ovlNm('MLB',2)),'ovClubTab');
   assert.deepEqual(await tabs(),['home','roster','lineup','sched','rec']);await walk('overseas','main.content>.ov-fmx[data-club-view="ovs:MLB:2"]');
   await page.locator('nav.club-page-tabs button[data-v="lineup"]:visible').first().click();await page.waitForTimeout(120);assert.ok(await page.locator('main.content .ov-lineup-page .lf-box .lf-m').count()>=9,'overseas lineup field');assert.ok(await page.locator('main.content .ov-lineup-page [data-overseas-lineup]').count()===1,'order/rotation/bullpen lists');
   await page.locator('nav.club-page-tabs button[data-v="sched"]:visible').first().click();await page.waitForTimeout(120);assert.match(await page.locator('main.content .ch-sched').innerText(),/올해 성적[\s\S]*최근 경기/);
   await page.locator('nav.club-page-tabs button[data-v="roster"]:visible').first().click();await page.locator('.ov-club-card .ov-public-table').waitFor();
   await page.locator('.ov-club-card [data-list-action="ovClubYear"]').waitFor({state:'attached'}); /* phones fold the filters */
   await page.locator('nav.club-page-tabs button[data-v="home"]:visible').first().click();await back();assert.equal(await page.evaluate(()=>UI.tab),'overseas');});
  await t('overseas club opened from a player card returns to that card',async()=>{
   const id=await page.evaluate(()=>{A.tab('overseas');const p=ovClubPlayers('MLB',2,G.year)[0];A.ovlPlayer(String(p.id));return String(p.id);});await page.locator('.ov-full,.ov-player-card').first().waitFor();
   await page.evaluate(()=>A.ovlClub('MLB:2'));await page.locator('main.content>.ov-fmx').waitFor();assert.equal(await page.evaluate(()=>UI.person),null,'card closed under the page');
   await page.keyboard.press('Escape');await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>String(UI.person)),'ovp:'+id,'Esc returns to the player card');await page.evaluate(()=>closeSheets());});
  await t('high-school team: school card grid, 학교 정보 · 선수단 · 경기·대회 · 구단과의 관계, ‹ 이전 back to 고교·대학',async()=>{
   // Old → new: graduation, alumni tracking and history are public.
   await page.evaluate(n=>{A.go('league:am');A.amSch(n);},school);await page1(school,'schTab');assert.deepEqual(await tabs(),['home','roster','res','career','alumni','heritage','tie']);
   assert.ok(await page.locator('main.content .sch-fmx .am-sch-r tr').count()>0,'roster rows on the school page');
   await walk('school','main.content>.sch-fmx');
   await page.locator('main.content .sch-fmx [data-a="amP"]').first().click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>UI.tab+':'+UI.lseg+':'+(UI.amP!=null)),'league:am:true','school player opens in the 고교·대학 view');
   await (await backBtn('amBack')).click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>schPageName()),school,'player back returns to the school page');
   await back();assert.equal(await page.evaluate(()=>UI.tab+':'+UI.lseg),'league:am');});
  await t('university team: no club-ties tab',async()=>{const u=await page.evaluate(()=>{const n=Object.keys(amCols())[0];A.amSch(n);return n;});await page1(u,'schTab');assert.deepEqual(await tabs(),['home','roster','res']);await fit('university');await page.screenshot({path:path.join(OUT,`university-${width}.png`)});});
  await t('entry points: teamInspect, lteamGo, ovlPerson/ovCardOpen ovc:, a stale ovc: card, amSch; lteamRos keeps the roster route',async()=>{
   const r=await page.evaluate(()=>{const o={};A.teamInspect(2);o.ti=clubPageOn()&&UI.clubInspect===2;A.go('home');A.lteamGo('3');o.lg=UI.clubInspect===3;A.go('home');A.ovlPerson('ovc:NPB:0');o.op=UI.clubExt==='ovs:NPB:0';A.go('home');ovCardOpen('ovc:AAA:1');o.oc=UI.clubExt==='ovs:AAA:1:'+G.year||UI.clubExt==='ovs:AAA:1';A.go('home');A.lteamRos('1');o.ros=UI.tab==='roster'&&UI.rosterTeam===1&&!clubPageOn();return o;});
   assert.deepEqual(r,{ti:true,lg:true,op:true,oc:true,ros:true});await page.evaluate(()=>{UI.rosterTeam=null;A.go('home');UI.person='ovc:MLB:4';renderSheet();});await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>UI.clubExt),'ovs:MLB:4','stale ovc: card opens the page');await page.evaluate(()=>A.go('home'));});
  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`club full page 1203: ${fails} failed`:'club full page 1203: all passed ('+OUT+')');process.exit(fails?1:0);
})();
