/* Owner 11-25: overseas roster -> player card (scouted ratings + KBO willingness with reasons) -> watch -> inquiry. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const output=process.env.FOREIGN_SCOUTING_OUT||'/tmp/foreign-scouting-1125';fs.mkdirSync(output,{recursive:true});const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height]of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
try{
await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
const info=await page.evaluate(()=>{DEMO.on=false;FO_RNG=FrontOfficeCore.createSeededRandom(112425);newGame(0);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];G.offers=[];UI.title=false;G.day=KD(1,5);G.ovw=[];G.fwatch=[];G.ovsInq=null;for(const p of foreignOf(G.user))delete G.players[p.id];G.sea.repl[G.user]=0;worldReset();ovrOpportunityWeek();
  const e=[...G.wps.L,...ovrAll()].filter(e=>e.lg==='AAA'&&ovqRosterKind(e)==='용병'&&!ovqWhy(G.user,e.i)&&Number.isInteger(e.c)).sort((a,b)=>kboWillOf(b).why.length-kboWillOf(a).why.length||a.i-b.i)[0];if(!e)throw Error('No approachable roster player');const W=kboWillOf(e);
  closeSheets();A.go('league:ovs');A.ovlClub(e.lg+':'+e.c);A.ovClubTab('roster'); /* 12-03: page tab (old: UI.ovClubTab + renderSheet on the card) */{const w0=ovClubPlayers(e.lg,e.c,G.year).find(p=>String(p.id)!==String(e.i));if(w0){A.ovlPlayer(String(w0.id));closeSheets();render();}} /* 12-03: the club is a page now, so the first card drawn in this session is a player card; open another player's card first so the once-per-session lazy fields (G.gmc month counters, owner rapport start) are not counted as this card's change (the old club card absorbed them) */ /* 11-27 owner: club cards open on the 개요 tab; this check reads the 선수단 tab (old: roster was the whole card) */return {id:e.i,name:e.n,lg:e.lg,c:e.c,v:W.v,why:W.why.map(x=>x[0])};});
const row=page.locator(`[data-a="ovlPlayer"][data-v="${info.id}"]:visible`).first();await row.waitFor();for(let i=0;;i++){try{await row.scrollIntoViewIfNeeded();break;}catch(e){if(i>=4||!/not attached/.test(String(e&&e.message)))throw e;await page.waitForTimeout(300);await row.waitFor();}} /* CI 11-25: the roster re-rendered between waitFor and scroll (element detached); re-resolve and retry */
const before=await page.evaluate(()=>({g:JSON.stringify(G)}));await row.click();
const card=page.locator('.ov-player-card:visible');await card.waitFor();const will=card.locator('.ov-will');await will.waitFor();
assert.equal(await will.getAttribute('data-kbo-will'),String(info.v));const text=await will.innerText();assert.ok(info.why.slice(0,3).every(w=>text.includes(w)),'willingness reasons missing: '+text);
assert.ok(await card.locator('.ov-abilities').count()===1,'scouted ability section missing');assert.match(await card.innerText(),/시즌 기록/);
assert.ok(await page.evaluate(b=>JSON.stringify(G)===b.g,before),'opening the card changed the save');
await will.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,width+'-card-willingness.png')});
let fit=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(fit.sw<=fit.w+2,'horizontal overflow '+JSON.stringify(fit));if(width>1000)assert.ok(fit.sh<=fit.h+2,'PC page overflow '+JSON.stringify(fit));
await page.locator(`[data-a="ovwT"][data-v="${info.id}"]:visible`).first().click();assert.ok(await page.evaluate(id=>ovwOn(id),info.id),'watch (scouting) did not start');
await page.locator(`[data-a="ovqAsk"][data-v="${info.id}"]:visible`).first().click();await page.locator('.negw .fo').waitFor();
assert.ok(await page.evaluate(z=>{const p=G.players[z.id];return !!(p&&p.ovRecruit&&p.ovRecruit.will===z.v&&G.fmarket.includes(p.id));},info),'inquiry did not bring the player with his willingness');
await page.screenshot({path:path.join(output,width+'-inquiry.png')});
fit=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(fit.sw<=fit.w+2,'horizontal overflow '+JSON.stringify(fit));if(width>1000)assert.ok(fit.sh<=fit.h+2,'PC page overflow '+JSON.stringify(fit));
assert.deepEqual(errors,[]);console.log('PASS '+width+' overseas roster card, willingness '+info.v+' ('+info.why.slice(0,3).join(', ')+'), watch and inquiry');
}catch(error){try{await page.screenshot({path:path.join(output,width+'-failed.png')});}catch{}throw error;}finally{await context.close();}}}
finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
