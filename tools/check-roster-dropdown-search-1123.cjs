const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const failures=[];const check=(v,m)=>{console.log(v?'PASS':'FAIL',m);if(!v)failures.push(m);};try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});for(const width of [1440,390]){const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());await p.goto(server.url,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);await p.evaluate(()=>{withRng(1123366,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;UI.rscope='all';A.go('roster');});
// The roster keeps scope in the toolbar and moves the remaining fields into
// the filter panel, with a different quick list on desktop and touch layouts.
if(await p.locator('.tpn-ok:visible').count())await p.locator('.tpn-ok:visible').click();
const panel=p.locator('#fbp-roster');
const filters=async open=>{
 if(await panel.isVisible()!==open)await p.locator(open?'.roster-fbar .fbar-b':'#fbp-roster .fbar-x').click();
 await panel.waitFor({state:open?'visible':'hidden'});
};
await filters(true);
const scope=p.locator('select[data-list-action="rscope"]:visible'),pos=p.locator('select[data-list-action="rpos"]:visible'),season=p.locator('select[data-list-action="rsea"]:visible'),view=p.locator('select[data-list-action="rviewMode"]:visible');
check(await scope.count()===1&&await pos.count()===1&&await season.count()===1&&await view.count()===1,width+' one dropdown for each roster condition');check(await p.locator('[data-a="rviewMode"]:visible').count()===0,width+' duplicate list/detail buttons removed');
await pos.selectOption('C');check(await p.evaluate(()=>UI.rpos.bat==='C'),width+' catcher dropdown changes original filter');await filters(true);await season.selectOption('car');check(await p.evaluate(()=>UI.rsea==='car'),width+' career dropdown changes original period');await filters(false);await scope.selectOption('two');check(await p.evaluate(()=>UI.rscope==='two'),width+' futures dropdown changes original scope');await filters(true);await view.selectOption('card');check(await p.evaluate(()=>UI.rlayout==='card'),width+' detailed cards remain available');
await filters(false);
const global=p.locator('[data-global-search-toggle]:visible');check(await global.count()===1,width+' global search entry in header');{await global.click();const input=p.locator('[data-global-search-input]:visible');await input.fill('검색검증');await p.evaluate(()=>{const own=Object.values(G.players).find(p=>p.team===G.user),other=Object.values(G.players).find(p=>p.team!==G.user&&p.team!=null);window.__globalNames=[own.name,other.name];own.name='검색검증';other.name='검색검증';window.__globalOwn=own.id;window.__globalOther=other.id;});await input.fill('검색검증 ');await input.fill('검색검증');const targets=await p.locator('[data-a="globalSearchOpen"]').evaluateAll(es=>es.map(e=>e.dataset.v));check(targets.includes('player:'+await p.evaluate(()=>__globalOwn)),width+' own player appears');check(new Set(targets).size===targets.length,width+' results have stable unique IDs');await p.locator('[data-a="globalSearchOpen"][data-v="player:'+await p.evaluate(()=>__globalOwn)+'"]').click();check(await p.evaluate(()=>UI.sheet===__globalOwn),width+' result opens exact player ID');await p.evaluate(()=>closeSheets());await global.click();await p.locator('[data-global-search-input]:visible').fill('없는이름검증');check(await p.locator('[data-global-search-results]').innerText().then(t=>t.includes('검색 결과가 없습니다')),width+' empty result');await p.keyboard.press('Escape');check(await p.locator('[data-global-search-panel]:visible').count()===0,width+' escape closes search');}
check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+' no horizontal overflow');check(errors.length===0,width+' browser error-free '+errors.join(','));await p.evaluate(()=>{closeSheets();UI.seg='bat';UI.rscope='all';UI.rpos={bat:'all',pit:'all'};UI.rsea=null;UI.rlayout='table';UI.rcntMore=false;UI.trimHidden=true;A.go('roster');});const pure=await p.evaluate(()=>{const before=JSON.stringify(G),old=FO_RNG;let calls=0;FO_RNG=()=>{calls++;throw Error('search RNG');};try{globalSearchRows('김');globalSearchRows('감독');globalSearchRows('선수');return before===JSON.stringify(G)&&calls===0;}finally{FO_RNG=old;}});check(pure,width+' search does not mutate save or main RNG');await filters(true);
const preset=p.locator('select[data-list-action=rosterPreset]:visible');
await preset.selectOption('p:pay');check(await p.evaluate(()=>UI.rview.bat==='pay'&&JSON.stringify(rcolKeys(false))===JSON.stringify(RVIEW.pay[1].bat)),width+' salary preset keeps original columns');await filters(true);await preset.selectOption('p:base');
await filters(false);
// Snapshot two former pitchers at departure and invert their hidden grades.
// The lite world otherwise has no observed away pitchers in this seed.
const previous=await p.evaluate(()=>{
 window.__originalRosterGame=G;G=JSON.parse(JSON.stringify(G));
 const from=G.user,to=G.teams.find(t=>t.id!==from).id;
 const own=playersOf(from).filter(p=>p.isP&&!p.prospect&&!p.foreign&&!p.ys&&!(p.joinY>G.year)&&reportVelocity(p,scoutReport(p)));
 const ids=own.slice(0,2).map((p,i)=>{
  p.r={...p.r,stf:i?85:25};mvLog('보상선수',p,from,to,'');p.team=to;
  p.r={...p.r,stf:i?25:85};return p.id;
 });
 UI.findNT='show';A.go('trade:find');
 return ids;
});
assert.equal(previous.length,2,'two observed pitchers');
await p.locator('select[data-list-action="findSort"]:visible').selectOption('velo');
// Owner 12-12: actual pitch speed → the average visible to this club.
// Missing observations go last, even when that pitcher throws harder.
const velocity=await p.evaluate(([slow,fast])=>{
 const pool=UI._findPool;
 const speeds=pool.map(p=>reportVelocity(p,scoutReport(p))?.avg??null);
 const a=pool.findIndex(p=>p.id===slow),b=pool.findIndex(p=>p.id===fast);
 return {historical:a>=0&&b>=0&&b<a&&speeds[b]>speeds[a]&&veloOf(pool[b])<veloOf(pool[a]),mode:UI.findSort,pitchers:pool.every(p=>p.isP),total:pool.length,
   unique:new Set(pool.map(p=>p.id)).size,seen:speeds.filter(v=>v!==null).length,
   ordered:speeds.every((v,i)=>!i||v===null||(speeds[i-1]!=null&&speeds[i-1]>=v))};
},previous);
check(velocity.historical&&velocity.seen>=2&&velocity.seen<velocity.total&&velocity.mode==='velo'&&velocity.pitchers&&velocity.total>1&&velocity.total===velocity.unique&&velocity.ordered,
 width+' pitcher order by reported velocity, unobserved last '+JSON.stringify(velocity));
await p.evaluate(()=>{G=window.__originalRosterGame;delete window.__originalRosterGame;delete UI.findNT;A.go('roster');});
const candidate=await p.evaluate(()=>{const c=(G.cmarket||[])[0];if(!c)return null;UI.globalSearch={q:c.name,open:true};const key='candidate:coach:'+c.id;A.globalSearchOpen(key);return {id:c.id,found:UI.cmkOpen===c.id&&UI.smkK==='coach'};});check(candidate?.found,width+' global coach candidate opens exact market card');await p.evaluate(()=>{closeSheets();A.go('roster');});const slot=await p.evaluate(()=>{UI.globalSearch={q:'슬롯초안검증',open:true};G=JSON.parse(JSON.stringify(G));uiSaveSync();return UI.globalSearch==null;});check(slot,width+' slot change clears search draft');await p.evaluate(()=>{if(window.__globalNames){G.players[__globalOwn].name=__globalNames[0];G.players[__globalOther].name=__globalNames[1];}UI.globalSearch=null;render();});await p.evaluate(()=>workspaceReveal('.roster-tools'));await p.locator('.roster-tools').waitFor({state:'visible'});const compact=await p.locator(width<700?'.roster-tools':'.roster-fbar').evaluate(e=>e.getBoundingClientRect().height);check(compact>0&&compact<(width<700?120:100),width+' compact filter height '+Math.round(compact));const shot=process.env.SHOT_DIR;if(shot){fs.mkdirSync(shot,{recursive:true});await p.screenshot({path:path.join(shot,width+'-roster.png')});await p.locator('[data-global-search-toggle]:visible').click();const name=await p.evaluate(()=>G.players[__globalOwn].name);await p.locator('[data-global-search-input]:visible').fill(name);await p.screenshot({path:path.join(shot,width+'-global-search.png')});await p.keyboard.press('Escape');}await p.close();}assert.deepEqual(failures,[]);}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
