/* Owner 11-26: overseas players open the same full player page as domestic players (pf-screen, tabs 능력·기록·분석·경력·수상).
   Opened from the 해외 리그 hub club roster at 1366 and 390: tabs visible and switchable, scout ranges shown for observed tools,
   unscouted tools/potential stay 미확인 (no range, no radar), no page errors, opening/rendering leaves G and the main RNG untouched,
   Esc returns to the club card then closes. PC no page scroll, 390 no horizontal overflow. OVS_PROFILE_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.OVS_PROFILE_OUT||path.join(os.tmpdir(),'ovs-profile-1126');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ovs-profile-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const data=await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(2);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;
   worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();ovlInit();wpsMigrate();A.go('home');
   /* AAA club 0: observed batter (us network 3) and an unscouted one (NPB, network 0) */
   G.intl={...G.intl,us:3,jp:0};const L=[...G.wps.L,...ovrAll()];
   const seen=L.find(e=>e.lg==='AAA'&&e.c===0&&!e.P&&!e.ret&&!e.out&&['rough','tight'].includes(wkView(G.user,e).s));
   const blind=L.find(e=>e.lg==='NPB'&&!e.ret&&!e.out&&wkView(G.user,e).s==='stat');
   if(!seen||!blind)throw Error('missing fixtures');return {seen:{id:String(seen.i),n:seen.n,lg:'AAA',c:0},blind:{id:String(blind.i),n:blind.n,lg:'NPB',c:blind.c}};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  const openClub=async(lg,c)=>{await page.evaluate(()=>{closeSheets();A.go('league:ovs');});await page.locator('[data-a="itab"][data-v="ovlv:stand"]').first().click();await page.locator('[data-a="itab"][data-v="ovls:'+lg+'"]').first().click();await page.locator('[data-a="itab"][data-v="ovlh:clubs"]').first().click();
   await page.locator('.ov-club-browser [data-a="ovlClub"][data-v="'+lg+':'+c+'"]').click();await page.locator('.ov-club-card').waitFor();await page.locator('nav.club-page-tabs [data-a="ovClubTab"][data-v="roster"]:visible').click(); /* 11-27 owner: club cards open on the 개요 tab; this check reads the 선수단 tab (old: roster was the whole card); 12-03: the tab bar is the club page's top bar (old: .ov-club-tabs inside the card) */await page.locator('.ov-public-kind [data-a="ovClubKind"][data-v="all"]').click();};
  const open=async f=>{await openClub(f.lg,f.c);await page.locator('.ov-club-card [data-a="ovlPlayer"][data-v="'+f.id+'"]').first().click();await page.locator('.ov-full').waitFor();};
  await t('observed player: full profile with tabs, scout ranges, potential 미확인',async()=>{
   await open(data.seen);
   assert.equal(await page.evaluate(()=>String(UI.person)),'ovp:'+data.seen.id);
   assert.equal(await page.locator('.ov-full h2').evaluate(e=>e.textContent),data.seen.n);
   const tabs=mobile?page.locator('.ov-full .pf-topnav .ptabs [data-a="ptab"]'):page.locator('#app .pf-subtabs [data-a="ptab"]');
   assert.deepEqual(await tabs.allTextContents(),['능력','기록','분석','경력·수상'],'player tabs');assert.ok(await tabs.first().isVisible(),'tabs visible');
   assert.ok(await page.locator('.ov-full .ov-player-hero').isVisible(),'person card');
   const tools=await page.locator('.ov-full .ov-ability[data-tool] b').allTextContents();assert.ok(tools.length===5&&tools.every(x=>/^\d+~\d+$/.test(x)),'tool ranges '+tools);
   const rows=await page.locator('.ov-full .pf-attribute-row .pf-score.pf-rg').allTextContents();assert.ok(rows.length>=8&&rows.every(x=>/^\d+~\d+$/.test(x)),'detail rows are ranges');
   assert.ok(/미확인/.test(await page.locator('.ov-full .pf-fm-key').innerText()),'potential 미확인');
   assert.ok(await page.locator('.ov-full .wps-ht tbody tr').count()>0&&await page.locator('.ov-full .ov-season .wps-ht').isVisible(),'season table visible');
   const leak=await page.evaluate(id=>{const e=wpsGet(id),html=document.querySelector('.ov-full').outerHTML;return Object.values(e.r).some(v=>new RegExp('data-[a-z-]+="'+v+'"').test(html))||/data-(r|true|ovr|pot)[-=]/.test(html);},data.seen.id);assert.ok(!leak,'no rating in data attributes');
   assert.ok(!/NaN|undefined/.test(await page.locator('.ov-full').innerText()));
   await fit();await page.screenshot({path:path.join(OUT,`profile-${width}.png`)});
   for(const [k,sel] of [['rec','.ov-rec .wps-ht'],['analysis','.ov-analysis'],['story','.ov-story'],['abil','.ov-overview']]){
    await (mobile?page.locator(`.ov-full .ptabs [data-a="ptab"][data-v="${k}"]`):page.locator(`#app .pf-subtabs [data-a="ptab"][data-v="${k}"]`)).click();await page.locator('.ov-full '+sel).first().waitFor();
    assert.ok(!/NaN|undefined/.test(await page.locator('.ov-full').innerText()),k);await fit();if(k!=='abil')await page.screenshot({path:path.join(OUT,`profile-${k}-${width}.png`)});}
   assert.ok(await page.locator('.ov-full [data-a="ovwT"]').count()===1,'watch action kept');
  });
  await t('rendering is save/RNG pure',async()=>{
   const r=await page.evaluate(id=>{const s0=JSON.stringify(G),n0=G.nextId,k0=Object.keys(G.players).length,old=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return FO_RNG0();};
    try{for(const k of ['abil','rec','analysis','story']){UI.ptab=k;ovPlayerSheet(id);renderSheet();}UI.ptab='abil';renderSheet();}finally{FO_RNG=old;}
    return {same:JSON.stringify(G)===s0,next:G.nextId===n0,players:Object.keys(G.players).length===k0&&!G.players[id],calls};},data.seen.id);
   assert.deepEqual(r,{same:true,next:true,players:true,calls:0});});
  await t('Esc returns to the club roster, then closes',async()=>{
   await page.keyboard.press('Escape');await page.locator('.ov-club-card').waitFor();assert.equal(await page.locator('.ov-full').count(),0);
   await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#sheet .sheet'));});
  await t('unscouted player: tools and potential stay 미확인, no radar, no detail numbers',async()=>{
   await open(data.blind);
   assert.equal(await page.locator('.ov-full svg.radar').count(),0);
   assert.ok(!/\d+~\d+/.test(await page.locator('.ov-full .ov-abilities').innerText()),'no range');
   assert.equal(await page.locator('.ov-full .pf-attribute-row').count(),0,'no detail rows');
   assert.ok(/미확인/.test(await page.locator('.ov-full .pf-fm-key').innerText()));
   await fit();await page.screenshot({path:path.join(OUT,`profile-unscouted-${width}.png`)});
   await page.keyboard.press('Escape');await page.locator('.ov-club-card').waitFor();});
  await t('no page errors',async()=>{assert.deepEqual(errors,[]);});
  await ctx.close();
 }
 }finally{await browser?.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(fails){console.error(fails+' failed');process.exitCode=1;}else console.log('overseas profile 11-26 OK');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
