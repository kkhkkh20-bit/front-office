/* Exercise actual native navigation and actions; no screenshot-only or string-mirroring assertions. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const out=process.env.PUBLIC_ROSTER_OUT||'/tmp/public-rosters-1124',results=[];
(async()=>{
 fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const width of (process.env.PUBLIC_ROSTER_WIDTHS?process.env.PUBLIC_ROSTER_WIDTHS.split(',').map(Number):[1366,1920,390,320])){
   const context=await browser.newContext({viewport:{width,height:width===1920?1080:width<700?844:768},isMobile:width<600,hasTouch:width<600}),page=await context.newPage(),errors=[];
   page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
   await page.goto(server.url,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
   const fixture=await page.evaluate(()=>{
    DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(6);});
    ovsWorldStart();wpsMigrate();
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);
    const p=Object.values(G.players).find(p=>p.team===G.user&&!p.foreign&&!(p.joinY>G.year));p.age=24;p.mil=null;
    A.go('roster:list');UI.seg='bat';UI.rscope='all';UI.rsea='car';UI.rpos={bat:'IF',pit:'all'};UI.rlayout='table';render();
    const sc=G.scouts[0];if(sc){sc.role='pro';sc.region=teamScoutReg(0);sc.skill=5;}
    // Session-only → device-local public presets. Only the public:pit key should change.
    const {'public:pit':priorPit,...rest}=rcolLoad();
    const own=JSON.stringify([UI.seg,UI.rscope,UI.rsea,UI.rpos,UI.rlayout,UI.rview,rest]);
    A.teamInspect(0);A.teamInspectTab('roster');
    return {mil:p.id,own,year:G.year,foreign:ovClubPlayers('MLB',0,G.year).length};
   });
   const records=await page.evaluate(()=>{
    const y=G.year-1,e=ovrAll().find(e=>e.lg==='MLB'&&e.c===0&&!e.P&&(e.L||[]).some(l=>l.y===y&&l.c===0&&l.ab>0&&!l.x));if(!e)throw Error('No actual compact historical batter fixture');
    const row=ovClubPlayers('MLB',0,y).find(p=>String(p.id)===String(e.i)),line=wpsLines(e).find(l=>l.y===y&&l.c===0);
    const target={id:900000001,name:'사진 표시 검증',team:0,age:25},source=document.querySelector('[data-public-roster] img.av')?.getAttribute('src');if(!source)throw Error('No real rendered portrait source');
    const read=()=>new DOMParser().parseFromString(clubProfileAvatar(target),'text/html').querySelector('img')?.getAttribute('src');
    const old=G.cimg;G.cimg={...(old||{}),[cimgKey(target)]:source};let before=JSON.stringify(G),custom=read()===source,pure=before===JSON.stringify(G);if(old===undefined)delete G.cimg;else G.cimg=old;
    // Player ID key → race, uniform and crest specific cache entry. Warm
    // this exact fallback avatar, then prove the read uses the cached image.
    before=JSON.stringify(G);
    const warm=read(), prefix=faceKey(target)+':';
    const key=[...FACEC.keys()].find(k=>k.startsWith(prefix)&&FACEC.get(k)===warm);
    if(!key||!warm||warm===source)throw Error('Missing distinct fallback portrait in the current cache');
    FACEC.set(key,source);
    const cached=read()===source;
    FACEC.set(key,warm);pure=pure&&before===JSON.stringify(G);
    return {ops:ovClubRosterStat(row,'ops'),expected:fmt3(bRate(line).ops),custom,cached,pure};
   });
   assert.equal(records.ops,records.expected,'compact zero fields restore the same public OPS as the player card');assert.ok(records.custom&&records.cached&&records.pure,'retained custom/cached portraits stay visible without save mutation');
   const check=(name)=>results.push({width,name,pass:true});
   const shot=async name=>page.screenshot({path:path.join(out,name+'-'+width+'.webp'),type:'webp'});
   const fit=async name=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)),name+' outer viewport fits '+width);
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
   // 12-12 old transient public presets -> independent saved public:pit key.
   // Check the new key explicitly, then compare every pre-existing control.
   const ownAfter=await page.evaluate(()=>{
    const {'public:pit':pub,...rest}=UI.rcols;
    return {pub,saved:JSON.parse(localStorage.getItem(rcolStorage()))['public:pit'],expected:publicRosterColumns('pit','pay'),own:JSON.stringify([UI.seg,UI.rscope,UI.rsea,UI.rpos,UI.rlayout,UI.rview,rest])};
   });
   assert.deepEqual(ownAfter.pub,ownAfter.expected,'only the public pitcher key stores the salary preset');
   assert.deepEqual(ownAfter.saved,ownAfter.expected,'pitcher preset persists to the active device key');
   assert.equal(ownAfter.own,fixture.own,'other club controls do not change our roster controls');
   assert.equal(await page.evaluate(()=>JSON.stringify(G)===_publicBefore),true,'public list filtering has no save mutation');
   const row=pub.locator('.rt tbody [data-a="player"]').first(),id=await row.getAttribute('data-v');await row.click();
   assert.equal(await page.evaluate(()=>String(UI.sheet)),id,'domestic row opens exact player');
   await page.keyboard.press('Escape');await pub.locator('[data-list-action="publicRosterSeg"]').selectOption('bat');await pub.locator('[data-list-action="publicRosterScope"]').selectOption('one');await pub.locator('[data-list-action="publicRosterPreset"]').selectOption('base');await fit('domestic');await shot('domestic');
   // 12-02 club navigation: the former nested depth switch is now the lineup tab.
   await page.locator('[data-a="teamInspectTab"][data-v="lineup"]:visible').click();await pub.locator('.public-roster-depth').waitFor();await fit('domestic depth');await shot('domestic-depth');
   const field=pub.locator('.public-roster-field [data-a="player"]').first(),fieldId=await field.getAttribute('data-v');await field.click();assert.equal(await page.evaluate(()=>String(UI.sheet)),fieldId);await page.keyboard.press('Escape');
   check('Domestic photo list, independent dropdowns, private-state limits, exact links, depth');
   assert.equal(await page.evaluate(()=>{const old=G.unemp,ins=UI.clubInspect;try{G.unemp={from:G.user};UI.clubInspect=G.user;return publicRosterCurrentTid()===G.user&&publicDomesticRoster(G.user).includes('data-public-roster=\"'+G.user+'\"');}finally{G.unemp=old;UI.clubInspect=ins;}}),true,'former club remains viewable while unemployed');

   await page.evaluate(()=>A.ovlClub('MLB:0:'+G.year));const ov=page.locator('.ov-club-card');await ov.waitFor();assert.ok(fixture.foreign>0);
   assert.ok(await ov.locator('.ov-public-player').count()>0);assert.ok(await ov.locator('.ov-public-player .ov-player-portrait img').count()>0,'overseas rows have actual portrait components');
   await ov.locator('[data-a="ovClubKind"][data-v="P"]').click();assert.ok(await ov.locator('[data-ov-player]').count()>0);
   const ovrow=ov.locator('.ov-public-player').first(),ovid=await ovrow.getAttribute('data-v');await ovrow.click();await page.locator('.ov-player-card').waitFor();assert.equal(await page.evaluate(()=>String(UI.person)), 'ovp:'+ovid);
   // The desktop shell's back arrow replaced the in-sheet action on 12-04.
   await page.locator('#sheet [data-a="detailBack"]:visible, [data-a="fmBack"]:visible').first().click();await ov.waitFor();
   await page.locator('.ov-player-card').waitFor({state:'detached'});
   // On a phone this selector now lives inside the Search Options disclosure.
   const ovLayout=async value=>{
     const select=ov.locator('[data-list-action="ovClubLayout"]');
     if(!await select.isVisible())await ov.locator('.ov-filt-det>summary').click();
     await select.selectOption(value);
   };
   await ovLayout('composition');await ov.locator('.ov-public-composition').waitFor();assert.match(await ov.locator('.ov-public-composition-note').innerText(),/타순|구성/);await fit('overseas composition');await shot('overseas-depth');
   await ovLayout('list');await ov.locator('[data-a="ovClubKind"][data-v="all"]').click();await fit('overseas');await shot('overseas');
   await page.keyboard.press('Escape');check('Overseas portraits, exact player/back links, public composition, list controls');

   await page.evaluate(()=>{UI.rosterTeam=null;A.go('roster:list');});
   assert.equal(await page.locator('.fm-sub [data-v$="roster:sal"],.subtabs [data-v$="roster:sal"],.fm-sub [data-v$="roster:st"],.subtabs [data-v$="roster:st"]').count(),0,'salary and growth retain their compact selectors');
   // 12-04 the old itab controls now live on the shell's section row.
   const rosterTab=k=>page.locator('nav.subtabs [data-a="secgo"][data-v$="|roster:'+k+'"]:visible').first();
   // List/abilities/cards/growth → list/classic/abilities/cards/growth. Entry remains a separate tab.
   assert.deepEqual(await page.locator('[data-list-action="rviewMode"] option').evaluateAll(es=>es.map(e=>e.value)),['table','classic','rate','card','growth'],'view selector keeps ability view while entry has its own tab');
   await rosterTab('ent').click();await page.locator('[data-roster-mode="entry"]').waitFor();
   assert.equal(await page.evaluate(()=>UI.it.roster),'ent','native entry tab remains the selected route');
   assert.equal(await page.locator('[data-a="seg"]:visible').count(),0,'entry view does not duplicate the native player switch');
   assert.equal(await page.locator('[data-list-action="rviewMode"]:visible').count(),0,'entry controls contain only player segment and futures sorting');
   for(const [seg,sort] of [['pit','era'],['bat','ops']]){
    await page.locator('[data-roster-mode="entry"] [data-list-action="seg"]').selectOption(seg);
    await page.locator('[data-roster-mode="entry"] [data-list-action="entSort"]').selectOption(seg+':cur');
    const actual=await page.locator('.roster-special-body>.card').last().locator('.ent-r [data-a="player"]').evaluateAll(es=>es.map(e=>+e.dataset.v));
    const ordered=await page.evaluate(({actual,pit})=>actual.length>0&&actual.every((id,i)=>!!G.players[id].isP===pit&&(!i||ovr(G.players[actual[i-1]])>=ovr(G.players[id]))),{actual,pit:seg==='pit'});
    assert.ok(ordered,'native '+seg+' selector and futures ability sort control actual players');
    await page.locator('[data-roster-mode="entry"] [data-list-action="entSort"]').selectOption(seg+':'+sort);
   }
   await fit('entry');await shot('entry');
   await rosterTab('list').click();
   if(!await page.locator('[data-list-action="rviewMode"]').isVisible())await page.locator('.roster-caption .fbar-b').click();
   await page.locator('[data-list-action="rviewMode"]:visible').selectOption('growth');assert.equal(await page.locator('[data-roster-mode="growth"]').count(),1);
   for(const [old,mode] of [['ent','entry'],['st','growth'],['sal','table']]){
    await page.evaluate(old=>A.go('roster:'+old),old);
    if(old==='ent')assert.equal(await page.evaluate(()=>UI.it.roster),'ent','legacy entry link stays on its separate tab');
    else assert.equal(await page.evaluate(()=>UI.rlayout),mode,'legacy roster link '+old+' resolves on first render');
   }
   await page.evaluate(()=>{UI.rlayout='entry';A.go('roster:list');});
   assert.deepEqual(await page.evaluate(()=>({tab:UI.it.roster,layout:UI.rlayout})),{tab:'ent',layout:'table'},'saved entry layout migrates once to the entry tab');
   await rosterTab('list').click();assert.equal(await page.evaluate(()=>UI.it.roster),'list','list remains reachable after one-time migration');assert.ok(await page.locator('.roster-list table.rt').count()>0,'ordinary roster table remains available');
   check('Separate native entry tab, player/sort controls, list/cards/growth and one-time legacy routes');

   const entry=await page.evaluate(()=>{
    window._entryBefore=JSON.stringify(G);G.day=G.cal.open+10;G.entryY=G.year;G.fOkY=G.year;G.ps=null;G.last={y:G.year-1};
    if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);setEntry(G.user);
    const target=playersOf(G.user).find(p=>!p.isP&&!p.foreign&&canUp(p)&&hn('req'+G.day,p.id)>-1.2);if(!target)throw Error('No season-valid futures request candidate');
    window._entryManager=G.mgr[G.user];window._entryRng=FO_RNG;
    G.mgr[G.user]=null;UI.seg='bat';A.go('roster:ent');return {id:target.id,day:G.day};
   });
   const scrollBody=()=>page.locator('[data-roster-mode="entry"] .roster-special-body'),touch=width<700,cdp=touch?await context.newCDPSession(page):null;
   // A queued redraw can detach a resolved handle; snapshot the stable current box atomically.
   const entryViewport=async()=>{
    let ready;try{ready=await page.waitForFunction(()=>{
     const e=document.querySelector('[data-roster-mode="entry"] .roster-special-body');if(!e?.isConnected)return false;
     const r=e.getBoundingClientRect(),v=[r.x,r.y,r.width,r.height];
     if(r.width<=0||r.height<=0||getComputedStyle(e).visibility==='hidden'){e._entryViewportReady=null;return false;}
     const prev=e._entryViewportReady,same=prev&&v.every((n,i)=>Math.abs(n-prev.box[i])<.1);const frames=same?prev.frames+1:1;e._entryViewportReady={box:v,frames};
     return frames>=3?{x:r.x,y:r.y,width:r.width,height:r.height,connected:e.isConnected,frames}:false;
    });}catch(error){error.message='entry viewport did not settle WIDTH='+width+' '+error.message;throw error;}
    const box=await ready.jsonValue();await ready.dispose();assert.ok(box&&box.height>120,'entry exposes a useful scroll viewport '+JSON.stringify({width,box}));return box;
   };
   const gesture=async down=>{
    const box=await entryViewport();
    const x=Math.round(box.x+box.width*.55),y=Math.round(Math.max(70,Math.min(box.y+box.height*.73,900)-30));
    if(touch){
     const start=down?y:Math.max(70,box.y+60);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});
     for(let j=1;j<=12;j++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:start+j*(down?-32:20)}]});await page.waitForTimeout(16);}
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    else{await page.mouse.move(x,y);await page.mouse.wheel(0,down?700:-240);}
    await page.waitForTimeout(60);
   };
   const lastButtons=()=>page.locator('.roster-special-body>.card').last().locator('.ent-r [data-a="reqUp"]');
   const lastTwoHit=async()=>lastButtons().evaluateAll(es=>es.length>=2&&es.slice(-2).every(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&!!t&&(t===e||e.contains(t));}));
   for(const seg of ['bat','pit']){
    await page.locator('[data-roster-mode="entry"] [data-list-action="seg"]').selectOption(seg);
    await entryViewport();assert.ok(await scrollBody().evaluate(e=>e.clientHeight>120&&e.scrollHeight>e.clientHeight+200),'real '+seg+' roster overflows inside its constrained entry viewport');
    for(let n=0;n<22&&!await lastTwoHit();n++)await gesture(true);
    assert.ok(await lastTwoHit(),width+' '+seg+' last two futures rows and call-up buttons reached by '+(touch?'touch':'wheel'));
    const target=page.locator('.roster-special-body>.card').last().locator('.ent-r [data-a="reqUp"]:not([disabled])').last();
    assert.ok(await target.count()>0,'season-valid '+seg+' candidate remains available');const id=+(await target.getAttribute('data-v'));await target.click();
    assert.equal(await page.evaluate(()=>UI.entMsg.id),id,'last eligible '+seg+' call-up receives the actual native click');assert.match(await page.evaluate(()=>UI.entMsg.t),/감독이 없습니다/,'real manager authority remains in force');
    for(let n=0;n<3;n++)await gesture(false);
    await page.waitForFunction(()=>{const e=document.querySelector('.roster-special-body'),y=e.scrollTop,s=e._entryScrollStable||(e._entryScrollStable={y,n:0});s.n=Math.abs(s.y-y)<.1?s.n+1:0;s.y=y;return s.n>=10;});
    const kept=await scrollBody().evaluate(e=>e.scrollTop);assert.ok(kept>0,'reading position remains inside a long '+seg+' roster');
    await rosterTab('list').click();await rosterTab('ent').click();
    await page.waitForFunction(()=>{const e=document.querySelector('.roster-special-body'),y=e.scrollTop,s=e._entryBackStable||(e._entryBackStable={y,n:0});s.n=Math.abs(s.y-y)<.1?s.n+1:0;s.y=y;return s.n>=10;});
    const restored=await scrollBody().evaluate(e=>e.scrollTop);assert.ok(Math.abs(restored-kept)<3,'entry tab/back restores '+seg+' reading position '+JSON.stringify({width,kept,restored}));
    for(let n=0;n<22&&!await lastTwoHit();n++)await gesture(true);
    assert.ok(await lastTwoHit(),'entry tab/back never traps the '+seg+' last rows');await fit('entry '+seg+' scroll');await shot('entry-scroll-'+seg);
   }
   await page.locator('[data-roster-mode="entry"] [data-list-action="seg"]').selectOption('bat');
   check('PC wheel/mobile touch reaches final two futures rows, clickable requests and tab/back reading position');
   const up=()=>page.locator('[data-a="reqUp"][data-v="'+entry.id+'"]');
   assert.equal(await up().isDisabled(),false,'season-valid futures candidate exposes a real call-up request');await up().click();
   assert.equal(await page.evaluate(id=>G.players[id].e1,entry.id),false,'request never bypasses a missing manager');assert.match(await page.locator('.ent-r').filter({has:up()}).innerText(),/감독이 없습니다/);
   await page.evaluate(()=>{G.mgr[G.user]=_entryManager;_entryManager.ego=10;_entryManager.rel=95;let seed=1;while(FrontOfficeCore.createSeededRandom(seed)()>.1)seed++;window._entrySeed=seed;FO_RNG=FrontOfficeCore.createSeededRandom(seed);render();});
   await up().click();assert.deepEqual(await page.evaluate(id=>({active:G.players[id].e1,day:G.players[id].upDay}),entry.id),{active:true,day:entry.day},'manager-approved native request registers the actual player');
   const down=page.locator('[data-a="reqDown"][data-v="'+entry.id+'"]');await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await page.evaluate(()=>{FO_RNG=FrontOfficeCore.createSeededRandom(_entrySeed);});await down.click();
   assert.deepEqual(await page.evaluate(id=>({active:G.players[id].e1,day:G.players[id].downDay}),entry.id),{active:false,day:entry.day},'native removal request uses the existing manager decision');
   assert.equal(await up().isDisabled(),true,'real ten-day re-registration cooldown disables the call-up');
   const why=await page.evaluate(id=>upWhy(G.players[id]),entry.id);assert.ok((await page.locator('.ent-r').filter({has:up()}).innerText()).includes(why),'disabled call-up retains the exact engine reason');
   await fit('entry requests');await shot('entry-requests');
   await page.evaluate(()=>{UI.entMsg=null;render();});await entryViewport();for(let n=0;n<30&&await scrollBody().evaluate(e=>e.scrollTop)>0;n++)await gesture(false);await shot('entry-top-tabs');
   for(const seg of ['bat','pit']){await page.locator('[data-roster-mode="entry"] [data-list-action="seg"]').selectOption(seg);for(let n=0;n<22&&!await lastTwoHit();n++)await gesture(true);assert.ok(await lastTwoHit(),'normal manager '+seg+' last rows stay reachable after request/redraw');await shot('entry-final-'+seg);}

   await page.evaluate(()=>{FO_RNG=_entryRng;G=JSON.parse(_entryBefore);worldReset();uiSaveSync();UI.entMsg=null;});
   check('Season-valid native reqUp/reqDown, manager authority and exact cooldown reason');

   await page.evaluate(()=>{UI.milRoster={group:'needs',pos:'all',sort:'priority'};A.go('roster:mil');});await page.locator('.mil-roster-table').waitFor();
   const mr=page.locator('[data-mil-player="'+fixture.mil+'"]');await mr.locator('[data-a="sangmu"]').click();
   assert.equal(await page.evaluate(id=>G.players[id].mil.app,fixture.mil),'jun');
   // The cancel button replaces apply in the same spot. As with reqDown
   // above, wait for the double-tap guard to allow an intentional reversal.
   await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);
   await mr.locator('[data-a="sangmuCancel"]').click();assert.equal(await page.evaluate(id=>G.players[id].mil?.app||null,fixture.mil),null);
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
   // Desktop disclosure -> shared menu. Keep all history hit targets inside the viewport.
   await page.locator('.trade-workspace>.trade-task-tools>.trade-extra>[data-mmenu]').click();
   const historyMenu=page.locator('.trade-extra .mmenu-p');
   await historyMenu.waitFor({state:'visible'});
   assert(await historyMenu.evaluate(el=>{
     const b=el.getBoundingClientRect();
     return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1;
   }),'the trade history menu must be on-screen');
   assert(await historyMenu.evaluate(el=>[...el.querySelectorAll('button')].every(b=>{
     const r=b.getBoundingClientRect();
     return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   })),'history and market news buttons must be clickable');
   await shot('trade-history-menu');
   await page.locator('.trade-extra .mmenu-p [data-v="trade:report"]').click();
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
