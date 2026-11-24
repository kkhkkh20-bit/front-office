/* Exercise actual native navigation and actions; no screenshot-only or string-mirroring assertions. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const out=process.env.PUBLIC_ROSTER_OUT||'/tmp/public-rosters-1124',results=[];
(async()=>{
 fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const width of (process.env.PUBLIC_ROSTER_WIDTHS?process.env.PUBLIC_ROSTER_WIDTHS.split(',').map(Number):[1366,390,320])){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<600,hasTouch:width<600}),page=await context.newPage(),errors=[];
   page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
   await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
   const fixture=await page.evaluate(()=>{
    DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(6);});
    ovsWorldStart();wpsMigrate();
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);
    const p=Object.values(G.players).find(p=>p.team===G.user&&!p.foreign&&!(p.joinY>G.year));p.age=24;p.mil=null;
    A.go('roster:list');UI.seg='bat';UI.rscope='all';UI.rsea='car';UI.rpos={bat:'IF',pit:'all'};UI.rlayout='table';render();
    const sc=G.scouts[0];if(sc){sc.role='pro';sc.region=teamScoutReg(0);sc.skill=5;}
    const own=JSON.stringify([UI.seg,UI.rscope,UI.rsea,UI.rpos,UI.rlayout,UI.rview,UI.rcols]);
    A.teamInspect(0);A.teamInspectTab('roster');
    return {mil:p.id,own,year:G.year,foreign:ovClubPlayers('MLB',0,G.year).length};
   });
   const records=await page.evaluate(()=>{
    const y=G.year-1,e=ovrAll().find(e=>e.lg==='MLB'&&e.c===0&&!e.P&&(e.L||[]).some(l=>l.y===y&&l.c===0&&l.ab>0&&!l.x));if(!e)throw Error('No actual compact historical batter fixture');
    const row=ovClubPlayers('MLB',0,y).find(p=>String(p.id)===String(e.i)),line=wpsLines(e).find(l=>l.y===y&&l.c===0);
    const target={id:900000001,name:'사진 표시 검증',team:0,age:25},source=document.querySelector('[data-public-roster] img.av')?.getAttribute('src');if(!source)throw Error('No real rendered portrait source');
    const read=()=>new DOMParser().parseFromString(clubProfileAvatar(target),'text/html').querySelector('img')?.getAttribute('src');
    const old=G.cimg;G.cimg={...(old||{}),[cimgKey(target)]:source};let before=JSON.stringify(G),custom=read()===source,pure=before===JSON.stringify(G);if(old===undefined)delete G.cimg;else G.cimg=old;
    const key=faceKey(target),prior=FACEC.get(key);FACEC.set(key,source);before=JSON.stringify(G);const cached=read()===source;pure=pure&&before===JSON.stringify(G);if(prior===undefined)FACEC.delete(key);else FACEC.set(key,prior);
    return {ops:ovClubRosterStat(row,'ops'),expected:fmt3(bRate(line).ops),custom,cached,pure};
   });
   assert.equal(records.ops,records.expected,'compact zero fields restore the same public OPS as the player card');assert.ok(records.custom&&records.cached&&records.pure,'retained custom/cached portraits stay visible without save mutation');
   const check=(name)=>results.push({width,name,pass:true});
   const shot=async name=>page.screenshot({path:path.join(out,name+'-'+width+'.webp'),type:'webp'});
   const fit=async name=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),name+' outer viewport width '+width);
   const pub=page.locator('[data-public-roster="0"]');await pub.waitFor();
   const controlHeights=await pub.locator('select').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().height).map(e=>e.getBoundingClientRect().height));assert.ok(controlHeights.length>=4&&controlHeights.every(h=>h>=24&&h<=36),'routine dropdowns use compact heights: '+controlHeights.join(','));
   assert.ok(await pub.locator('.rt tbody [data-a="player"]').count()>0,'domestic public roster has dense photo rows');
   assert.equal(await pub.locator('.rtc-mor,.rtc-cond,.rtc-fat,.rtc-arm').count(),0,'private state columns excluded');
   await page.evaluate(()=>{window._publicBefore=JSON.stringify(G);});
   await pub.locator('[data-list-action="publicRosterSeg"]').selectOption('pit');
   assert.ok(await pub.locator('.rt tbody [data-a="player"]').count()>0);
   assert.ok(await pub.locator('.rt tbody [data-a="player"]').evaluateAll(rows=>rows.every(r=>G.players[r.dataset.v].isP)),'pitcher selector controls actual rows');
   await pub.locator('[data-list-action="publicRosterScope"]').selectOption('all');
   await pub.locator('[data-list-action="publicRosterPreset"]').selectOption('pay');
   assert.ok(await pub.locator('.rtc-sal').count()>0,'public salary preset has salary column');
   assert.equal(await page.evaluate(()=>JSON.stringify([UI.seg,UI.rscope,UI.rsea,UI.rpos,UI.rlayout,UI.rview,UI.rcols])),fixture.own,'other club controls do not change our roster controls');
   assert.equal(await page.evaluate(()=>JSON.stringify(G)===_publicBefore),true,'public list filtering has no save mutation');
   const row=pub.locator('.rt tbody [data-a="player"]').first(),id=await row.getAttribute('data-v');await row.click();
   assert.equal(await page.evaluate(()=>String(UI.sheet)),id,'domestic row opens exact player');
   await page.keyboard.press('Escape');await pub.locator('[data-list-action="publicRosterSeg"]').selectOption('bat');await pub.locator('[data-list-action="publicRosterScope"]').selectOption('one');await pub.locator('[data-list-action="publicRosterPreset"]').selectOption('base');await fit('domestic');await shot('domestic');
   await pub.locator('[data-a="publicRosterMode"][data-v="depth"]').click();await pub.locator('.public-roster-depth').waitFor();await fit('domestic depth');await shot('domestic-depth');
   const field=pub.locator('.public-roster-field [data-a="player"]').first(),fieldId=await field.getAttribute('data-v');await field.click();assert.equal(await page.evaluate(()=>String(UI.sheet)),fieldId);await page.keyboard.press('Escape');
   check('Domestic photo list, independent dropdowns, private-state limits, exact links, depth');
   assert.equal(await page.evaluate(()=>{const old=G.unemp,ins=UI.clubInspect;try{G.unemp={from:G.user};UI.clubInspect=G.user;return publicRosterCurrentTid()===G.user&&publicDomesticRoster(G.user).includes('data-public-roster=\"'+G.user+'\"');}finally{G.unemp=old;UI.clubInspect=ins;}}),true,'former club remains viewable while unemployed');

   await page.evaluate(()=>A.ovlClub('MLB:0:'+G.year));const ov=page.locator('.ov-club-card');await ov.waitFor();assert.ok(fixture.foreign>0);
   assert.ok(await ov.locator('.ov-public-player').count()>0);assert.ok(await ov.locator('.ov-public-player .ov-player-portrait img').count()>0,'overseas rows have actual portrait components');
   await ov.locator('[data-a="ovClubKind"][data-v="P"]').click();assert.ok(await ov.locator('[data-ov-player]').count()>0);
   const ovrow=ov.locator('.ov-public-player').first(),ovid=await ovrow.getAttribute('data-v');await ovrow.click();await page.locator('.ov-player-card').waitFor();assert.equal(await page.evaluate(()=>String(UI.person)), 'ovp:'+ovid);
   await page.locator('#sheet [data-a="detailBack"]').first().click();await ov.waitFor();
   await ov.locator('[data-list-action="ovClubLayout"]').selectOption('composition');await ov.locator('.ov-public-composition').waitFor();assert.match(await ov.locator('.ov-public-composition-note').innerText(),/타순|구성/);await fit('overseas composition');await shot('overseas-depth');
   await ov.locator('[data-list-action="ovClubLayout"]').selectOption('list');await ov.locator('[data-a="ovClubKind"][data-v="all"]').click();await fit('overseas');await shot('overseas');
   await page.keyboard.press('Escape');check('Overseas portraits, exact player/back links, public composition, list controls');

   await page.evaluate(()=>{UI.rosterTeam=null;A.go('roster:list');});
   assert.equal(await page.locator('.fm-sub [data-v="roster:sal"],.subtabs [data-v="roster:sal"],.fm-sub [data-v="roster:st"],.subtabs [data-v="roster:st"],.fm-sub [data-v="roster:ent"],.subtabs [data-v="roster:ent"]').count(),0,'redundant top tabs removed');
   await page.locator('[data-list-action="rviewMode"]').selectOption('entry');await page.locator('[data-roster-mode="entry"]').waitFor();
   assert.equal(await page.locator('[data-a="seg"]:visible').count(),0,'entry mode does not duplicate player switch');
   await page.locator('[data-list-action="rviewMode"]').selectOption('growth');assert.equal(await page.locator('[data-roster-mode="growth"]').count(),1);
   for(const [old,mode] of [['ent','entry'],['st','growth'],['sal','table']]){await page.evaluate(old=>A.go('roster:'+old),old);assert.equal(await page.evaluate(()=>UI.rlayout),mode,'legacy roster link '+old+' resolves on first render');}
   check('Removed redundant tabs, integrated entry/growth views, legacy links');

   await page.evaluate(()=>{UI.milRoster={group:'needs',pos:'all',sort:'priority'};A.go('roster:mil');});await page.locator('.mil-roster-table').waitFor();
   const mr=page.locator('[data-mil-player="'+fixture.mil+'"]');await mr.locator('[data-a="sangmu"]').click();
   assert.equal(await page.evaluate(id=>G.players[id].mil.app,fixture.mil),'jun');await mr.locator('[data-a="sangmuCancel"]').click();assert.equal(await page.evaluate(id=>G.players[id].mil?.app||null,fixture.mil),null);
   await mr.locator('[data-a="enlist"]').click();await page.locator('#cfm [data-a="cfmOk"]').click();assert.equal(await page.evaluate(id=>milRosterState(G.players[id]),fixture.mil),'pending');
   await page.locator('[data-list-action="milRosterGroup"]').selectOption('pending');await mr.locator('[data-a="enlistCancel"]').click();assert.equal(await page.evaluate(id=>milRosterState(G.players[id]),fixture.mil),'free');
   assert.equal(await mr.count(),0,'cancelled enlistment leaves pending filter immediately');
   await page.locator('[data-list-action="milRosterGroup"]').selectOption('needs');await page.locator('.mil-roster-page').evaluate(e=>{for(let p=e;p;p=p.parentElement)p.scrollTop=0;});await fit('military');await shot('military');check('Military native apply/cancel/reserve/cancel and state-filter synchronization');

   const draft=await page.evaluate(()=>{const a=Object.values(G.players).find(p=>p.team===G.user&&!p.foreign),b=Object.values(G.players).find(p=>p.team===0&&!p.foreign);UI.trade={tid:0,give:[a.id],get:[b.id],cash:100,seg:'bat',side:'give',sort:'cur'};A.go('trade:market');return JSON.stringify(UI.trade);});
   await page.locator('select[data-list-action="itab"]').filter({has:page.locator('option[value="mkv:find"]')}).selectOption('mkv:sug');
   assert.match(await page.locator('main.content').innerText(),/추천 트레이드|추천/);
   await page.evaluate(()=>A.go('trade:sell'));await page.locator('select[data-list-action="itab"]').filter({has:page.locator('option[value="tsv:value"]')}).selectOption('tsv:listed');
   assert.match(await page.locator('main.content').innerText(),/우리 매물/);
   await page.evaluate(()=>A.go('trade:block'));assert.match(await page.locator('main.content').innerText(),/받은 제안/);
   await page.locator('.trade-task-tools>.trade-extra>summary').click();
   await page.locator('.trade-extra-menu [data-v="trade:report"]').click();
   assert.match(await page.locator('main.content').innerText(),/우리 트레이드 성적표/,'compact history menu remains reachable');
   assert.equal(await page.evaluate(()=>JSON.stringify(UI.trade)),draft,'navigation preserves player/cash draft');
   await page.evaluate(()=>{UI.it.mkv='find';A.go('trade:market');});await fit('trade');await shot('trade');
   assert.equal(await page.locator('[data-a="itab"][data-v="mkv:find"],[data-a="itab"][data-v="mkv:sell"]').count(),0,'giant duplicate task buttons removed');
   check('Trade task hierarchy, native methods/listing filters, draft preservation');
   assert.deepEqual(errors,[]);await context.close();
  }
 }catch(error){if(browser)for(const c of browser.contexts())for(const p of c.pages())await p.screenshot({path:path.join(out,'failure.webp'),type:'webp'}).catch(()=>{});throw error;}finally{if(browser)await browser.close();await server.close();}
 console.log(JSON.stringify({pass:true,tests:results},null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
