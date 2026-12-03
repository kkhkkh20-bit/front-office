/* Owner 11-27: other clubs (overseas and KBO) look and work like viewing our own club: a home-style 개요 dashboard and the same
   sub-tab layout as our 선수단 screen, read-only and public data only. Overseas club card: 개요 · 선수단 · 기록 tabs; on phones the
   card scrolls as one page with full-size roster rows and tier header rows that never cover player rows. Real clicks at 1366 and 390. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.CLUB_VIEWS_1127_OUT||path.join(os.tmpdir(),'club-views-1127');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'club-1127-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height,touch] of [[1366,768,0],[1600,900,0],[2000,1100,0],[390,844,1]]){ /* 11-27b: + 1600 and 2000 (owner) */
  const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);const sc=G.scouts[0];if(sc){sc.role='pro';sc.region=teamScoutReg(1);sc.skill=5;}render();}); /* a pro scout covers club 1, as in check-public-rosters-1124 */
  /* the shared 구단 정보 cards keep our own page's existing type sizes (identical renderer): allow exactly the sizes our page uses */
  const ownSizes=await page.evaluate(()=>{A.go('club:info');const S=new Set();for(const el of document.querySelectorAll('.fmx-club *')){if(el.closest('svg')||!el.getClientRects().length||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;S.add(parseFloat(getComputedStyle(el).fontSize));}A.go('roster');return [...S];});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fitOk=async w=>{const f=await page.evaluate(()=>({x:document.documentElement.scrollWidth<=innerWidth+1,y:innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+1,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));assert.ok(f.x,w+': horizontal overflow '+f.sw);assert.ok(f.y,w+': PC page scrolls '+f.sh);};
  const sizes=async sel=>page.evaluate(([sel,extra])=>{const ok=new Set([12,13,16,20,24,...extra]),bad=[];for(const root of document.querySelectorAll(sel))for(const el of [root,...root.querySelectorAll('*')]){if(el.closest('svg')||!el.getClientRects().length||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const f=parseFloat(getComputedStyle(el).fontSize);if(f===14&&innerWidth<700&&el.matches('#app .shell button'))continue; /* 12-03: phones scale every app button to 14px (43_mobile_scale.css); this was already failing for the KBO roster-tab cards, and the overseas club now lives in the app shell too */if(!ok.has(f))bad.push(el.tagName+'.'+el.className+':'+f);}return bad.slice(0,5);},[sel,ownSizes]);

  /* 11-27b owner: other clubs render OUR 구단 정보 page (clubFm, same fxc-* cards) read-only, FM-style menus (old: a separate dashboard) */
  const FXC=['info','fac','fin','form','stad','ppl','pers','hof','uni','sch'];
  const sameCards=async sel=>{const k=await page.evaluate(sel=>[...document.querySelectorAll(sel+' > .fbox')].map(e=>[...e.classList].find(c=>c.startsWith('fxc-'))),sel);assert.deepEqual(k,FXC.map(x=>'fxc-'+x),'same cards as our club page '+k);};
  await t('KBO other club from the roster tab: our sub-tab bar (개요 · 선수 명단 · 전력 구성 · 스태프), 개요 = our 구단 정보 page read-only, tabs drive the shared roster table and staff lists',async()=>{
   await page.evaluate(()=>{closeSheets();A.lteamRos('1');A.itab('roster:home');});const v=page.locator('#app .fmx-club[data-club-view="1"]');await v.waitFor();
   const tabs=await page.evaluate(()=>[...document.querySelectorAll('[data-a="itab"][data-v^="roster:"]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v));
   assert.deepEqual([...new Set(tabs)],['roster:home','roster:list','roster:depth','roster:staff'],'other-club sub-tabs');
   await sameCards('#app .fmx-club[data-club-view="1"]');
   assert.equal(await v.locator('[data-a="go"],[data-a="stadBuild"],[data-a="trophyGo"],[data-a="openGame"],[data-a="release"],[data-a="talk"]').count(),0,'no own-club management or own-only links');
   assert.match(await v.locator('.fxc-fin').innerText(),/내부 자료/,'finance shows public values only');
   await fitOk('kbo home');{const bad=await sizes('#app .fmx-club[data-club-view="1"]');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`kbo-home-${width}.png`)});
   await v.locator('.fxc-form [data-a="chTab"]').click();await page.locator('#app [data-public-roster="1"][data-public-roster-mode="depth"]').waitFor();
   await page.locator('[data-a="itab"][data-v="roster:list"]:visible').first().click();await page.locator('#app [data-public-roster="1"][data-public-roster-mode="list"]').waitFor();
   assert.ok(await page.locator('#app [data-public-roster="1"] .rt tbody [data-a="player"]').count()>0,'same roster table');assert.equal(await page.locator('#app [data-public-roster="1"] .rtc-mor,#app [data-public-roster="1"] .rtc-cond').count(),0,'private columns hidden');
   await page.locator('#app [data-public-roster="1"] [data-a="publicRosterMode"][data-v="depth"]').click();assert.equal(await page.evaluate(()=>UI.it.roster),'depth','in-page view switch keeps the sub-tab in step');await fitOk('kbo roster');await page.screenshot({path:path.join(OUT,`kbo-roster-${width}.png`)});
   await page.locator('[data-a="itab"][data-v="roster:staff"]:visible').first().click();await page.locator('#app .club-profile-staff-view .club-profile-person').first().waitFor();await fitOk('kbo staff');await page.screenshot({path:path.join(OUT,`kbo-staff-${width}.png`)});
   await page.evaluate(()=>{A.itab('roster:list');UI.rosterTeam=null;});});

  /* owner 12-03 (old 11-27: tabs 개요 · 선수단 · 스태프 · 일정 · 재정 · 역사▾ inside the page): another club is a full page, its own flat
     tab bar is the shell's second row (PC) or the top of the page (phone); 구단 정보 = our 구단 정보 cards straight under it */
  const topTabs=act=>page.locator(`nav.club-page-tabs [data-a="${act}"]:visible`);
  await t('KBO club page: top tab bar 구단 정보 · 선수단 · 운영진·스태프 · 일정·결과 · 재정·시설 · 시즌·명예 · 이적 기록 · 연대기, 구단 정보 = our 구단 정보 page',async()=>{
   await page.evaluate(()=>{closeSheets();A.teamInspect(2);A.teamInspectTab('overview');});await page.locator('main.content>.fmx-club[data-club-view="2"]').waitFor();
   assert.deepEqual(await topTabs('teamInspectTab').allTextContents(),['구단 정보','선수단','운영진·스태프','일정·결과','재정·시설','시즌·명예','이적 기록','연대기']);
   assert.equal(await page.locator('.club-profile-tabs,.club-profile-sub').count(),0,'no tab strip inside the page');
   await sameCards('main.content>.fmx-club[data-club-view="2"]');await fitOk('club profile');await page.screenshot({path:path.join(OUT,`kbo-profile-${width}.png`)});
   for(const [k,sel] of [['sched','.ch-sched'],['fin','.club-profile-body [data-ownership-tid]'],['staff','.club-profile-person'],['honors','.club-profile-body'],['moves','.ch-moves']]){await page.locator(`nav.club-page-tabs [data-a="teamInspectTab"][data-v="${k}"]:visible`).click();await page.locator(sel).first().waitFor();await fitOk('profile '+k);}
   await page.screenshot({path:path.join(OUT,`kbo-moves-${width}.png`)});
   await page.evaluate(()=>{A.teamInspectExit&&A.teamInspectExit();});});

  await t('overseas club page: 구단 정보 (our cards) · 선수단 · 역사 top tabs; roster readable and tier rows never cover player rows',async()=>{
   await page.evaluate(()=>{closeSheets();A.ovlClub('AAA:0');});await page.locator('main.content>.ov-fmx').waitFor();
   assert.deepEqual(await topTabs('ovClubTab').allTextContents(),['구단 정보','선수단','역사']);await sameCards('main.content>.ov-fmx'); /* 11-27b: same cards as our club page (old: dashboard panels) */
   assert.equal(await page.locator('.ov-club-tabs,#sheet .ov-club-card').count(),0,'no card and no tab strip inside the page (old 11-27: card with 개요 · 선수단 · 역사 inside)');
   await fitOk('overseas home');{const bad=await sizes('main.content>.ov-fmx');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`overseas-home-${width}.png`)});
   await page.locator('nav.club-page-tabs [data-a="ovClubTab"][data-v="roster"]:visible').click();const card=page.locator('main.content>section.ov-club-card');await card.locator('.ov-public-table').waitFor();
   const g=await card.evaluate(c=>{const sc=c.querySelector('.ov-public-scroll'),rows=[...c.querySelectorAll('.ov-public-table tbody tr[data-ov-player]')],tiers=[...c.querySelectorAll('.ov-public-table tr.ov-tier-row th')];
    const rect=e=>e.getBoundingClientRect();const over=tiers.some(th=>rows.some(r=>{const a=rect(th),b=rect(r);return a.bottom>b.top+2&&a.top<b.bottom-2;}));
    return {rows:rows.length,h:rows.slice(0,3).map(r=>rect(r).height),scH:rect(sc).height,over,fs:parseFloat(getComputedStyle(c.querySelector('.ov-public-player b')).fontSize)};});
   assert.ok(g.rows>=10,'roster rows '+g.rows);assert.ok(g.h.every(h=>h>=44),'row height '+g.h);assert.ok(!g.over,'tier rows overlap player rows');assert.ok(g.fs>=13,'name size '+g.fs);
   if(width<700)assert.ok(g.scH>=g.rows*40,'phone: roster box is not squeezed '+g.scH);
   const tier=card.locator('.ov-public-table tr.ov-tier-row').nth(1);if(await tier.count()){await card.evaluate(c=>{const sc=c.querySelector('.ov-public-scroll');if(window.innerWidth>=700){sc.scrollTop=400;return;}let el=c;while(el&&!(el.scrollHeight>el.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(el).overflowY)))el=el.parentElement;(el||document.scrollingElement).scrollTop+=400;}); /* phone: the page scrolls (old: the card) */await page.waitForTimeout(100);
    const o2=await card.evaluate(c=>{const r=e=>e.getBoundingClientRect(),rows=[...c.querySelectorAll('.ov-public-table tbody tr[data-ov-player]')];return [...c.querySelectorAll('.ov-public-table tr.ov-tier-row th')].some(th=>rows.some(x=>{const a=r(th),b=r(x);return a.bottom>b.top+2&&a.top<b.bottom-2;}));});assert.ok(!o2,'after scrolling, tier rows still do not cover rows');}
   await fitOk('overseas roster');await page.screenshot({path:path.join(OUT,`overseas-roster-${width}.png`)});
   const row=card.locator('.ov-public-player').first(),id=await row.getAttribute('data-v');await row.click();await page.locator('.ov-player-card, .ov-full').first().waitFor();assert.equal(await page.evaluate(()=>String(UI.person)),'ovp:'+id,'row opens the player');await page.keyboard.press('Escape');await card.waitFor();
   await page.locator('nav.club-page-tabs [data-a="ovClubTab"][data-v="rec"]:visible').click();await page.locator('.ch-rec').waitFor();await fitOk('overseas records');await page.screenshot({path:path.join(OUT,`overseas-records-${width}.png`)});
   await page.keyboard.press('Escape');});

  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`club views 1127: ${fails} failed`:'club views 1127: all passed ('+OUT+')');process.exit(fails?1:0);
})();
