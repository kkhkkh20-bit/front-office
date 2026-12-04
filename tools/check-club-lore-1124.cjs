/* Historical presets must stay separate from simulated games and live people. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),built=build({root,write:false});
const result=new Function('assert',built.engine+String.raw`
withRng(112424,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(8);});
const tests=[],check=(name,fn)=>{fn();tests.push({name,pass:true});};
check('Ten franchise presets have verified pre-2026 title years and unique historical identities',()=>{
 const expected=[3,6,5,1,0,1,12,8,2,1],ids=new Set(); /* club 0: 4 -> 3 (12-04: the 2025 title was dropped; 2025 is a simulated season, CLUB_LORE_SIM_FROM) */
 for(let tid=0;tid<10;tid++){
  const d=clubLoreFor(tid,true);assert.equal(d.titles.filter(t=>!t.der).length,expected[tid]); /* 12-04 old->new: static titles only; the derived 2025 title (histPsDerived) is checked below */assert.ok(d.since<=2025&&d.fans&&d.region);
  for(const t of d.titles)assert.ok(t.y<=2025&&['ks','league'].includes(t.kind));
  for(const p of d.legends){assert.ok(p.id.startsWith('lore:'));assert.ok(!ids.has(p.id));ids.add(p.id);assert.ok(p.name&&p.career&&p.events.length>=2);for(const e of p.events)assert.ok(e.y<=2025);}
 }
 const der=[];for(let tid=0;tid<10;tid++)for(const t of clubLoreFor(tid,true).titles)if(t.der)der.push([tid,t.y]);const h25=G.history.find(h=>h.y===2025);assert.deepEqual(der,h25&&h25.order&&h25.order.length>=5?[[histChamp(h25),2025]]:[],'exactly one derived 2025 title, the derived champion');
 assert.equal(ids.size,20);assert.equal(clubLoreFor(7,true).titles.filter(t=>t.kind==='ks').length,7);
 assert.equal(clubLoreFor(7,true).titles.find(t=>t.y===1985).kind,'league');assert.equal(clubLoreFor(4,true).titles.filter(t=>!t.der).length,0);
});
check('Busan has 1984/1992 history and two distinct fictional retired icons',()=>{
 const player=playersOf(8)[0];player.no=44;player.noT=8; /* legal-safety 12-04: Busan lore re-authored, old -> new: 박무열 10 -> 하석준 44, 김윤배 11 -> 천명수 16, events 2010/2022 -> 2009/2021, 서민율 -> 권도해 */
 const draws=withRng(77,()=>{const first=R();clubLoreStart(true);return [first,R()];});assert.deepEqual(draws,withRng(77,()=>[R(),R()]));assert.ok(![44,16].includes(player.no),'new-career setup normalizes historical retired numbers before first save');
 const d=clubLoreFor(8);assert.deepEqual(d.titles.map(t=>t.y),[1984,1992]);
 const b=clubLorePerson('lore:BW:10'),p=clubLorePerson('lore:BW:11');assert.equal(b.name,'하석준');assert.equal(p.name,'천명수');
 assert.ok(b.events.some(e=>e.y===2009)&&b.events.some(e=>e.y===2021));assert.ok(p.events.some(e=>e.y===1984));
 assert.ok(!/한국시리즈\s*MVP/.test(p.events.map(e=>e.text).join(' ')),'four-win ace must not receive the actual Series MVP award');
 assert.ok(!/1984|1992/.test(b.events.map(e=>e.y+' '+e.text).join(' ')),'modern slugger does not inherit earlier championships');
 assert.equal(clubLorePerson('lore:BW:missing'),null);assert.equal(clubLorePerson(String(Object.keys(G.players)[0])),null);
});
check('Reading histories changes neither world/achievement records nor random draws',()=>{
 const before=JSON.stringify(G),data=JSON.stringify(CLUB_LORE);
 const actual=withRng(1124,()=>{const a=R();for(let tid=0;tid<10;tid++){const d=clubLoreFor(tid);for(const p of d.legends)clubLorePerson(p.id);}return [a,R()];});
 const expected=withRng(1124,()=>[R(),R()]);assert.deepEqual(actual,expected);assert.equal(JSON.stringify(G),before);assert.equal(JSON.stringify(CLUB_LORE),data);
});
check('Founding mode, save/load, and later GM moves preserve the excluded founding club',()=>{
 const before=JSON.stringify(G);clubLoreStart(false);assert.equal(clubLoreFor(8),null);assert.equal(clubLorePerson('lore:BW:10'),null);assert.ok(clubLoreFor(0));
 G=JSON.parse(JSON.stringify(G));G.user=0;assert.equal(clubLoreFor(8),null);assert.ok(clubLoreFor(0));G=JSON.parse(before);
});
check('Existing saves retain their own history without importing a new background or running a migration',()=>{
 const before=JSON.stringify(G);delete G.clubLore;G.startY=2026;G.user=0;G.chron=[{k:'found',y:2026,tid:8}];
 const old=JSON.stringify(G);assert.equal(clubLoreFor(8),null);assert.equal(clubLoreFor(0),null);assert.ok(clubLoreFor(0,true));assert.equal(JSON.stringify(G),old);G=JSON.parse(before);
});
check('Historical retired numbers block individual/batch edits without inventing GM awards',()=>{
 const before=JSON.stringify(G),ledger=()=>JSON.stringify({history:G.history,retNos:G.retNos,myC:G.myC,achT:G.achT});
 const old=ledger(),p=playersOf(8)[0];p.no=44;p.noT=8;assert.ok(![44,16].includes(jno(p)),'assigned numbers respect historical retirement');
 assert.match(playerNoErr(p.id,'44'),/영구결번/);assert.match(setPlayerNos({[p.id]:16}).err,/영구결번/);assert.equal(ledger(),old,'historical honors are not GM retirement ceremonies');
 G.legends=[{pid:'lore-regression-candidate',name:'후대 선수',tid:8,no:44,canRetNo:true}];assert.match(retireNumber(0),/이미.*하석준/,'a later ceremony cannot retire the same historical number again');assert.equal(ledger(),old);
 clubLoreStart(false);assert.deepEqual(clubLoreReservedNos(8),[],'newly founded franchise owns its number choices');G=JSON.parse(before);
});
check('Renamed clubs retain history, expansion clubs do not inherit an unrelated preset',()=>{
 const before=JSON.stringify(G);team(8).city='강릉';team(8).nick='새이름';assert.deepEqual(clubLoreFor(8).titles.map(t=>t.y),[1984,1992]);
 team(8).born=2026;assert.equal(clubLoreFor(8),null);assert.equal(clubLoreFor(10),null);assert.equal(clubLoreFor(null),null);G=JSON.parse(before);
});
return {tests};
`)(assert);
async function ui(){
 const out=process.env.CLUB_LORE_OUT||'/tmp/club-lore-1124';fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(path.join(root,'index.html'));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const width of [1366,320]){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<600,hasTouch:width<600}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
   await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(8);});clubLoreStart(true);G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;A.go('club:info');});
   const lore=page.locator('[data-club-lore="8"]').first();if(!await lore.isVisible())/* old: clicked a visible .ws-pages button; new (owner 12-04 탭 정리): on PC the group switch is a .ws-sel select driving the hidden buttons, so pick the group through it (phone/#sheet keep the buttons) */await page.evaluate(()=>{const b=[...document.querySelectorAll('.ws-pages button')].find(b=>/시작 전 구단 역사/.test(b.textContent));if(b)b.click();});await lore.waitFor();assert.match(await lore.innerText(),/1984/);assert.match(await lore.innerText(),/1992/);
   const previews=await page.evaluate(()=>{const mode=UI.smode;try{UI.smode='take';const take=worldWaitView();UI.smode='fd';return {take,found:worldWaitView()};}finally{UI.smode=mode;}});
   assert.match(previews.take,/data-club-lore="8"/);assert.doesNotMatch(previews.found,/data-club-lore=/,'newly founded teams must not inherit the old franchise story');
   await page.screenshot({path:path.join(out,'club-'+width+'.webp'),type:'webp'});
   await page.evaluate(()=>{const p=Object.values(G.players).find(p=>p.team===G.user);p.name='하석준';window._loreBefore=JSON.stringify(G);});
   const button=page.locator('[data-a="clubLore"][data-v="lore:BW:10"]').first();if(!await button.isVisible())await lore.locator('summary').first().click();if(width<600)await button.tap();else await button.click();
   await page.locator('.club-lore-sheet').waitFor();assert.match(await page.locator('.club-lore-sheet').innerText(),/하석준/);assert.match(await page.locator('.club-lore-sheet').innerText(),/2009/);assert.match(await page.locator('.club-lore-sheet').innerText(),/2021/);
   assert.equal(await page.evaluate(()=>JSON.stringify(G)===_loreBefore),true,'historical person does not initialize a live player or relationships');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'history sheet fits the viewport');
   await page.screenshot({path:path.join(out,'legend-'+width+'.webp'),type:'webp',fullPage:true});await page.keyboard.press('Escape');await page.locator('.club-lore-sheet').waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>JSON.stringify(G)===_loreBefore),true);assert.deepEqual(errors,[]);
   const day=await page.evaluate(()=>G.day);await button.focus();await page.keyboard.press('Space');await page.locator('.club-lore-sheet').waitFor();assert.equal(await page.evaluate(()=>G.day),day,'Space opens the historical person without advancing the season');await page.keyboard.press('Escape');await page.locator('.club-lore-sheet').waitFor({state:'hidden'});
   await button.focus();await page.keyboard.press('Enter');await page.locator('.club-lore-sheet').waitFor();await page.keyboard.press('Escape');await page.locator('.club-lore-sheet').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>JSON.stringify(G)===_loreBefore),true);
   const trophies=await page.evaluate(()=>{const original=G;try{
    G=JSON.parse(JSON.stringify(G));G.history=[{y:2025,order:[{tid:8,w:80,l:64,t:0}],champ:8,runner:0},{y:2026,order:[{tid:8,w:90,l:54,t:0}],champ:8,runner:0}];
    const text=html=>{const el=document.createElement('div');el.innerHTML=html;return el.textContent;},start=JSON.stringify(G),busan=text(trophyCase(8)),daegu=text(trophyCase(7));let pure=JSON.stringify(G)===start;
    clubLoreStart(false);const founderStart=JSON.stringify(G),founder=text(trophyCase(8));pure=pure&&JSON.stringify(G)===founderStart;delete G.clubLore;const old=text(trophyCase(8));return {busan,daegu,founder,old,pure};
   }finally{G=original;}});
   assert.match(trophies.busan,/한국시리즈 우승 3/);assert.match(trophies.busan,/시작 전 2회/);assert.match(trophies.busan,/플레이 중 1회/);assert.match(trophies.daegu,/한국시리즈 우승 7/);assert.match(trophies.daegu,/전·후기 통합우승 1/);assert.match(trophies.founder,/우승 1/);assert.doesNotMatch(trophies.founder,/2025/);assert.match(trophies.old,/우승 2/);assert.equal(trophies.pure,true);
   result.tests.push({name:'Historical/played trophy totals, 1985 exception, founding cutoff, unchanged old-save display '+width,pass:true});
   await page.evaluate(()=>{A.go('league:hist');UI.it=UI.it||{};UI.it.histv='lore';render();window._loreRoomBefore=JSON.stringify(G);});
   const picker=page.locator('[data-list-action="clubLoreTeam"]');await picker.waitFor();assert.equal(await picker.inputValue(),'8');await picker.selectOption('0');await page.locator('.club-lore-room [data-club-lore="0"]').waitFor();assert.equal(await page.locator('.club-lore-room [data-club-lore]').count(),1);assert.equal(await page.evaluate(()=>JSON.stringify(G)===_loreRoomBefore),true);
   await page.locator('.club-lore-room [data-a="clubLore"][data-v="lore:SC:33"]').click();await page.locator('.club-lore-sheet').waitFor();assert.match(await page.locator('.club-lore-sheet').innerText(),/권도해/);await page.keyboard.press('Escape');await page.locator('.club-lore-sheet').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>JSON.stringify(G)===_loreRoomBefore),true);
   result.tests.push({name:'Native single-club selector and another franchise historical person '+width,pass:true});
   const ordinary=page.locator('[data-a="person"]:visible').first();if(await ordinary.count()){await ordinary.click();await page.locator('.ps').waitFor();assert.equal(await page.locator('.club-lore-sheet').count(),0);await page.keyboard.press('Escape');}
   result.tests.push({name:'Native lore link / same-name live-player control / Esc / viewport '+width,pass:true});await context.close();
  }
 }finally{if(browser)await browser.close();await server.close();}
}
(async()=>{if(!process.argv.includes('--no-ui'))await ui();console.log(JSON.stringify(result,null,2));})().catch(e=>{console.error(e.stack);process.exitCode=1});
