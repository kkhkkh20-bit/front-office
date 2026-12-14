/* Overseas tools are scouting estimates, not a manufactured full player. Real browser regression. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(process.env.HTML||path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const width of [1440,390]){const ctx=await browser.newContext({viewport:{width,height:900},isMobile:width<1000,hasTouch:width<1000}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await page.evaluate(()=>withRng(1121,()=>{DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;ovlInit();wpsMigrate();UI.title=false;G.intl={...G.intl,us:3,jp:3,tw:3,la:3};UI.it=UI.it||{};delete UI.it.ovlv;A.go('league:ovs');}));
if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`overseas-entry-${width}.png`)});}
if(process.env.BASELINE_CAPTURE){for(const [i,id] of (await page.evaluate(()=>[G.wps.L.find(e=>!e.P&&e.lg==='MLB').i,G.wps.L.find(e=>e.P&&e.lg==='MLB').i,G.ovp.L[0].i])).entries()){await page.evaluate(id=>A.ovlPlayer(id),id);await page.screenshot({path:path.join(process.env.SHOT,`overseas-${i===1?'pitcher':i===2?'pool':'batter'}-${width}.png`)});await page.evaluate(()=>{closeSheets();render();});}await ctx.close();console.log('Captured baseline',width);continue;}
if(process.env.REPRO_ABILITY){await page.evaluate(()=>A.ovlPlayer(G.wps.L.find(e=>e.lg==='MLB'&&wkView(G.user,e).s!=='hide').i));assert.ok(await page.locator('.ov-player-card .ov-abilities').count(),'Overseas player card must contain individual abilities');}
// Existing high-knowledge handedness and repertoire must survive the new ability card.
const deep=await page.evaluate(()=>{const candidates=[G.wps.L.find(e=>!e.P&&e.lg==='MLB'),G.wps.L.find(e=>e.P&&e.lg==='MLB')];for(const e of candidates)ovPlayerData(e.i);const before=JSON.stringify(G),cache=G.wps._m,old=FO_RNG;let rng=0;FO_RNG=()=>{rng++;throw Error('Deep report consumed main RNG');};let rows,lowHidden;try{rows=candidates.map(e=>{const v=wkView(G.user,e),expected=wpsDeepH(e,v),html=ovPlayerSheet(e.i);return {id:e.i,pitcher:!!e.P,state:v.s,expected,retained:expected.length>0&&html.includes(expected)};});const net=G.intl.us;try{G.intl.us=0;lowHidden=!ovPlayerSheet(rows[1].id).includes('심층 보고서');}finally{G.intl.us=net;}}finally{FO_RNG=old;}return {rows,lowHidden,pure:before===JSON.stringify(G)&&cache===G.wps._m,rng};});
assert.ok(deep.rows.every(r=>r.state==='tight'&&r.expected.includes('심층 보고서')&&r.retained),'Existing high-knowledge handedness/repertoire report was removed');assert.ok(deep.rows.find(r=>r.pitcher).expected.includes('구종'),'Pitcher fixture has a real repertoire');assert.ok(deep.lowHidden,'Low-knowledge cards do not reveal the deep report');assert.ok(deep.pure&&deep.rng===0,'Existing deep report remains save/cache/RNG pure');
for(const r of deep.rows){await page.evaluate(id=>A.ovlPlayer(id),r.id);assert.match(await page.locator('.ov-player-card').innerText(),/심층 보고서.*투.*타/);if(r.pitcher)assert.match(await page.locator('.ov-player-card').innerText(),/구종/);await page.evaluate(()=>{closeSheets();render();});}
if(process.env.REPRO_DEEP){console.log('Deep report retention passed',width);await ctx.close();continue;}
// Flat desktop tabs and grouped phone tabs dispatch the same overseas page references.
const nav=mode=>page.locator('[data-a="secgo"][data-v$="|ovGo|'+(mode==='stand'?'h:stand':'v:'+mode)+'"]');
const visit=async mode=>{
 if(!await nav(mode).isVisible()){
  const folder=mode==='stand'?'순위·결과':mode==='world'||mode==='top'?'선수':'국내 리그 출신';
  await page.locator('button[data-a="secfold"]').filter({hasText:new RegExp('^'+folder+'$')}).click();
 }
 await nav(mode).click();
};
const entry=await page.evaluate(()=>({tab:UI.tab,
 first:document.querySelector(fmOn()?'.sec-row [data-a="secgo"][data-v*="|ovGo|"]':'.sec-row2 [data-a="secgo"]')?.dataset.v,
 alum:!!document.querySelector('[data-a="secgo"][data-v$="|ovGo|v:alum"]')||[...document.querySelectorAll('[data-a="secfold"]')].some(b=>b.textContent.trim()==='국내 리그 출신'),
 leagueSub:SUBS.league.some(x=>x[0]==='ovs'),menu:menuSheet().includes('data-v="overseas"'),side:FM_SIDE.flat().some(x=>x[0]==='tab:overseas')}));
assert.equal(entry.tab,'overseas','Old overseas route opens the independent overseas page');assert.equal(entry.first,'overseas||ovGo|h:stand');assert.ok(entry.alum&&entry.menu&&entry.side&&!entry.leagueSub);
if(width>=1100){await page.locator('.fms-g [data-a="tab"][data-v="overseas"]').click();assert.equal(await page.locator('.fms-g [data-v="overseas"]').getAttribute('aria-current'),'page');}else{await page.locator('.bnav [data-a="menu"]').click();await page.locator('.menu-q[data-v="overseas"],.menu-grid .menu-h[data-v="overseas"]').click();assert.equal(await page.evaluate(()=>UI.tab),'overseas');}
for(const mode of ['stand','world','top','alum','moves']){await visit(mode);assert.equal(await page.locator('#app main.content input[type="search"],#app main.content [data-fbq],#app main.content [data-network-query]').count(),0,'Name search stays removed in overseas '+mode);}await visit('stand');
const cases=await page.evaluate(()=>{const w=G.wps.L.find(e=>!e.P&&e.lg==='MLB'),pitch=G.wps.L.find(e=>e.P&&e.lg==='MLB'),pool=G.ovp.L[0];return [w.i,pitch.i,pool.i];});
for(const [i,id] of cases.entries()){
 const result=await page.evaluate(id=>{const d=ovPlayerData(id);if(d.t.k==='wps'){d.K=80;d.v=wkView(G.user,d.e,80);}const before=JSON.stringify(G),cache=G.wps._m,old=FO_RNG,expand=wpsExpand;let rng=0;FO_RNG=()=>{rng++;throw Error('Ability rendering consumed main RNG');};wpsExpand=()=>{throw Error('Ability rendering manufactured a player');};let html,again;try{try{html=ovAbilityCard(d);again=ovAbilityCard(d);}finally{wpsExpand=expand;}ovPlayerSheet(id);}finally{FO_RNG=old;wpsExpand=expand;}return {html,stable:html===again,pure:before===JSON.stringify(G)&&cache===G.wps._m,rng};},id);
 assert.ok(result.pure&&result.stable&&result.rng===0,'Ability renderer is deterministic, state and RNG pure');assert.match(result.html,/ov-ability/);assert.match(result.html,i===1?/구위/:/컨택|구위/);assert.match(result.html,/\d+~\d+/,'Observed tools have ranges');
 await page.evaluate(id=>{A.ovlPlayer(id);},id);
 assert.ok(await page.locator('.ov-player-card .ov-abilities').isVisible());
 if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,`overseas-${i===1?'pitcher':i===2?'pool':'batter'}-${width}.png`)});
 assert.ok(await page.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth+1),'No horizontal overflow');if(width>=1100)assert.ok(await page.evaluate(()=>{window.scrollTo(0,9999);return scrollY===0&&document.scrollingElement.scrollHeight<=innerHeight+2;}),'PC card does not scroll the page');await page.evaluate(()=>closeSheets());
}
const edge=await page.evaluate(()=>{const e=G.wps.L.find(e=>!e.P),base={e,t:{k:'wps'},K:15,v:{s:'stat'},isP:false},unknown=ovAbilityCard(base),partial=ovAbilityCard({...base,K:80,v:{s:'tight'},e:{...e,r:{con:55}}}),missing=ovAbilityCard({...base,K:80,v:{s:'tight'},e:{...e,r:null}});return {unknown,partial,missing};});
assert.ok(!/\d+~\d+/.test(edge.unknown),'Low scout knowledge never exposes tools');assert.match(edge.unknown,/미확인/);assert.match(edge.partial,/미확인/);assert.match(edge.missing,/미확인/);assert.ok(!/NaN|undefined/.test(edge.partial+edge.missing));
const independent=await page.evaluate(id=>{const d=ovPlayerData(id),e=d.e;d.K=80;d.v=wkView(G.user,e,80);const a=ovAbilityCard(d),b=ovAbilityCard({...d,e:{...e,r:{...e.r,pow:20}}}),get=h=>h.match(/data-tool="con"[\s\S]*?<\/div>/)[0];return get(a)===get(b);},cases[0]);assert.ok(independent,'Each tool estimate uses its own stored attribute, not aggregate OVR');
const old=await page.evaluate(id=>{const e=wpsGet(id),copy={...e};delete e.r;delete e.L;delete e.a;e.ct={y:3};try{return ovPlayerSheet(id);}finally{for(const k of Object.keys(e))delete e[k];Object.assign(e,copy);}},cases[0]);assert.match(old,/미확인/);assert.ok(!/NaN|undefined/.test(old));
await page.evaluate(()=>{UI.it.ovlv='alum';A.tab('overseas');});assert.equal(await page.evaluate(()=>UI.it.ovlv),'stand','Sidebar entry defaults to league view');
await page.evaluate(()=>{A.tab('league');});assert.equal(await page.evaluate(()=>UI.tab),'league','League navigation remains available');
await page.evaluate(()=>{UI.tab='league';UI.lseg='ovs';render();});assert.equal(await page.evaluate(()=>UI.tab),'overseas','Persisted old route migrates without losing page');
await page.evaluate(()=>{G.unemp=true;A.tab('overseas');});assert.ok(await nav('stand').isVisible(),'Unemployed GM can view overseas leagues');
assert.deepEqual(errors,[]);console.log('Overseas ability/navigation regression passed',width);await ctx.close();}
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
