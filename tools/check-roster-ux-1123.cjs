/* Real roster interaction/layout checks. Uses current index.html; no build or history required.
   Optional: ROSTER_UX_HTML, ROSTER_UX_OUT, ROSTER_UX_FIXTURE, ROSTER_UX_BASELINE.
   Baseline/fixture inputs support local identical-game BEFORE/AFTER review. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),htmlPath=process.env.ROSTER_UX_HTML||path.join(root,'index.html');
const output=process.env.ROSTER_UX_OUT,hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const engineOf=h=>{const m=h.match(/<script id="engine">([\s\S]*?)<\/script>/);assert.ok(m,'embedded engine is present');return m[1];};
const state={tab:'roster',it:{roster:'list'},sub:{},rosterTeam:null,rscope:'all',rsea:'cur',rlayout:'table',seg:'bat',rpos:{bat:'all',pit:'all'},trimOn:false,trimHidden:true,trimSel:[],rcntMore:false,rcolOpen:false,rcols:{},rview:{bat:'base',pit:'base'},rs:{},twPg:{},workspaceScroll:{},workspacePages:{},fbarOpen:null,globalSearch:null,noEdit:false};
const rows='table.rt tbody tr[data-a="player"]';

async function boot(page,url){
 page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(url);
 await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
}
async function createFixture(page){
 return page.evaluate(state=>{
  withRng(112346,()=>{DEMO.on=false;newGame(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;uiSaveSync();Object.assign(UI,state);A.go('roster');
  // Existing WAR/profile readers initialize caches lazily. Warm them through the real UI
  // before taking the shared save; the later roster checks must preserve every field.
  for(const seg of ['bat','pit'])for(const season of ['cur','prev','car']){UI.seg=seg;UI.rsea=season;render();}
  UI.seg='bat';UI.rsea='cur';render();const id=+document.querySelector('table.rt tbody tr[data-a="player"]').dataset.v;
  withRng(11234601,()=>{A.player(id);closeSheets();});return JSON.stringify(G);
 },state);
}
async function reset(page,fixture){
 const same=await page.evaluate(({fixture,state})=>{
  G=JSON.parse(fixture);worldReset();uiSaveSync();DEMO.on=false;UI.title=false;Object.assign(UI,state);UI.sheet=null;UI.person=null;
  window.__rosterSave=fixture;window.__rosterRng=FO_RNG;window.__rosterDraws=0;
  FO_RNG=()=>{window.__rosterDraws++;throw Error('Roster browsing consumed main RNG');};A.go('roster');return JSON.stringify(G)===fixture;
 },{fixture,state});assert.ok(same,'initial roster preserves the shared save');await page.locator(rows).first().waitFor();
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
async function pure(page,label){
 const result=await page.evaluate(()=>({same:JSON.stringify(G)===window.__rosterSave,draws:window.__rosterDraws}));
 assert.deepEqual(result,{same:true,draws:0},label+' preserves the warmed save and main RNG');
}
async function rosterAssetsReady(page){
 // The HTML-only server deliberately returns 404 for external asset files. Let real
 // image loads/retries finish, including faceImg's 30ms redraw, before a pointer gesture.
 const started=Date.now(),deadline=started+15000;
 const status=()=>page.evaluate(()=>({keys:Object.keys(F6IMG).sort(),render:UI._rN,pending:Object.entries(F6IMG).filter(([,im])=>!im.ok&&!im.bad).map(([key,im])=>({key,retries:im._n||0,complete:im.complete}))}));
 while(Date.now()<deadline){
  await page.waitForFunction(()=>Object.values(F6IMG).every(im=>im.ok||im.bad),null,{timeout:Math.max(1,deadline-Date.now())});
  const before=await status();
  await page.evaluate(()=>new Promise(resolve=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)),30)));
  const after=await status();
  if(!after.pending.length&&before.render===after.render&&JSON.stringify(before.keys)===JSON.stringify(after.keys))return {elapsedMs:Date.now()-started,images:after.keys.length,render:after.render};
 }
 throw Error('Roster image loads/redraws did not settle: '+JSON.stringify(await status()));
}
async function clickState(page){
 return page.evaluate(()=>{const e=document.querySelector('table.rt tbody tr[data-a="player"]'),r=e?.getBoundingClientRect(),x=r?(Math.max(0,r.left)+Math.min(innerWidth,r.right))/2:0,y=r?r.top+r.height/2:0,t=document.elementFromPoint(x,y),a=document.activeElement;return {now:performance.now(),clk:UI._clk,render:UI._rN,tab:UI.tab,sheet:UI.sheet,person:UI.person,adv:UI.advRun,active:{tag:a?.tagName,label:a?.getAttribute('aria-label')},row:r&&{id:e.dataset.v,left:r.left,top:r.top,width:r.width,height:r.height},hit:{x,y,tag:t?.tagName,action:t?.closest('[data-a]')?.dataset.a,value:t?.closest('[data-a]')?.dataset.v,tip:t?.closest('[data-tip]')?.className}};});
}
async function tooltipStaysOnRoster(page){
 const tip=page.locator(rows).first().locator('.ptier[data-tip]').first(),expected=await tip.getAttribute('data-tip'),before=await clickState(page);
 const rect=await tip.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height};});
 await tip.click();const after=await page.evaluate(()=>({sheet:UI.sheet,render:UI._rN,clk:UI._clk,text:document.querySelector('#tipb.on')?.textContent,owner:document.getElementById('tipb')?._for?.className}));
 assert.equal(after.sheet,null,'a potential tooltip tap preserves the roster');assert.equal(after.render,before.render,'a tooltip does not redraw the roster');assert.deepEqual(after.clk,before.clk,'the tooltip consumes its own tap before row navigation');assert.equal(after.text,expected,'the tooltip shows the actual potential explanation');
 if(output)fs.writeFileSync(path.join(output,'tooltip-1024.json'),JSON.stringify({before,rect,after},null,2));
 await tip.click();assert.equal(await page.locator('#tipb.on').count(),0,'a second tooltip tap closes it');
}
async function actualIDs(page,selector=rows){return page.locator(selector).evaluateAll(es=>[...new Set(es.map(e=>+e.dataset.v))].sort((a,b)=>a-b));}
async function reveal(locator){
 await locator.scrollIntoViewIfNeeded();const fit=await locator.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('.fbar-inl')?.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&(!p||r.left>=p.left-1&&r.right<=p.right+1);});assert.ok(fit,'control is reachable within its horizontal scroll row');
}
async function select(page,action,value){const control=page.locator('select[data-list-action="'+action+'"]:visible');assert.equal(await control.count(),1,action+' has one native control');await reveal(control);await control.selectOption(value);}
async function geometry(page){
 return page.evaluate(()=>{
  const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {top:r.top,left:r.left,width:r.width,height:r.height};};
  const first=document.querySelector('table.rt tbody tr[data-a="player"]'),all=[...document.querySelectorAll('table.rt tbody tr[data-a="player"]')];
  return {width:innerWidth,height:innerHeight,first:box(first),capacity:box(document.querySelector('[data-rcnt]')),filters:box(document.querySelector('.roster-tools')),filterRow:box(document.querySelector('.roster-fbar .fbar-inl')),rows:all.length,overflowX:document.documentElement.scrollWidth-innerWidth,overflowY:document.documentElement.scrollHeight-innerHeight,pagers:document.querySelectorAll('.roster-list .twpg').length,slotPagers:document.querySelectorAll('.roster-pager-slot>.twpg').length};
 });
}
async function fit(page,label){const g=await geometry(page);assert.ok(g.overflowX<=1,label+' has no page horizontal overflow');assert.ok(g.overflowY<=2,label+' keeps scrolling inside the workspace');return g;}
async function shot(page,name){if(!output)return;fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,name+'.png')});}
async function hitArea(page,selector,label){
 /* owner 12-04: on phones 등번호 정리 / 정리 모드 live at the bottom of the list (old: top row), so bring them into view before measuring their 44px area */
 if(label==='number editor'||label==='management'){ const L=page.locator(selector+':visible').first(); if(await L.count())await L.evaluate(e=>e.scrollIntoView({block:'center'})); await page.waitForTimeout(150); }
 await page.waitForFunction(selector=>[...document.querySelectorAll(selector)].some(e=>{const r=e.getBoundingClientRect();return Number.isFinite(r.width)&&r.width>0&&Number.isFinite(r.height)&&r.height>0;}),selector);
 const result=await page.evaluate(selector=>{
  const e=[...document.querySelectorAll(selector)].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;});
  const r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  return {top:r.top,left:r.left,width:r.width,height:r.height,pseudo:{top:getComputedStyle(e,'::before').top,height:getComputedStyle(e,'::before').height,transform:getComputedStyle(e,'::before').transform},ancestors:(()=>{const a=[];let n=e;for(let i=0;n&&i<6;i++,n=n.parentElement){const b=n.getBoundingClientRect(),s=getComputedStyle(n);a.push({tag:n.tagName,c:n.className,top:b.top,bottom:b.bottom,overflow:s.overflow,position:s.position,z:s.zIndex,rowGap:s.rowGap,columnGap:s.columnGap});}return a;})(),points:[[0,-21],[-21,0],[0,0],[21,0],[0,21]].map(([dx,dy])=>{const t=document.elementFromPoint(cx+dx,cy+dy);return {dx,dy,hit:t===e||e.contains(t),target:t?.closest('[data-a]')?.dataset.a||t?.className};})};
 },selector);return {label,ok:result.points.every(p=>p.hit),...result};
}
async function pager(page,portrait){
 const all=page.locator('.roster-list .twpg');assert.equal(await all.count(),portrait?1:0,'exactly one pager where column paging is needed');
 assert.equal(await page.locator('.roster-pager-slot>.twpg').count(),portrait?1:0,'pager belongs to the portrait caption only');
 if(!portrait)return;
 assert.equal(await all.locator('button').count(),2,'one previous and one next column arrow');
 const arrows=await page.locator('.roster-list .twpg button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height};}));for(const r of arrows)assert.ok(r.width>=44&&r.height>=44,'column arrows are 44px targets');
 const previous=await all.locator('b').innerText(),ids=await actualIDs(page),next=page.locator('.roster-list .twpg button[aria-label="다음 열"]');
 await next.focus();await page.keyboard.press('Enter');await page.waitForFunction(text=>document.querySelector('.roster-list .twpg b')?.textContent!==text,previous);
 assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'다음 열','keyboard focus survives pager reconstruction');assert.deepEqual(await actualIDs(page),ids,'column paging preserves player rows');
 await page.locator('.roster-list .twpg button[aria-label="앞 열"]').click();assert.equal(await page.locator('.roster-list .twpg b').innerText(),previous);
}
async function pagerFocusBoundaries(page,fixture){
 const next=()=>page.locator('.roster-list .twpg button[aria-label="다음 열"]');
 const active=()=>page.evaluate(()=>document.activeElement?.getAttribute('aria-label'));
 await next().focus();await page.evaluate(()=>twPager());assert.equal(await active(),'다음 열','direct pager rebuild preserves its focused arrow');
 await next().focus();await page.evaluate(()=>render());assert.equal(await active(),'다음 열','same-view full redraw preserves its focused arrow');
 const scope=page.locator('select[data-list-action="rscope"]:visible');await scope.focus();
 const kept=await page.evaluate(()=>{const control=document.activeElement;twPager();return control.isConnected&&document.activeElement===control;});assert.ok(kept,'pager rebuild leaves a connected native control focused');
 await next().focus();await page.evaluate(()=>A.seg('pit'));assert.equal(await page.evaluate(()=>!!document.activeElement?.closest('.twpg')),false,'a changed roster segment never restores stale pager focus');
 await pure(page,'pager focus redraw boundaries');await reset(page,fixture);
}
async function exercise(page,fixture,width,height){
 await reset(page,fixture);const first=await fit(page,width+' initial');assert.ok(first.first&&first.first.top+first.first.height<height,'first player row is available immediately');
 const ids=await actualIDs(page),expected=await page.evaluate(()=>playersOf(G.user).filter(p=>!p.isP).map(p=>p.id).sort((a,b)=>a-b));assert.deepEqual(ids,expected,'all-batter view uses the actual club roster');
 const cap=await page.evaluate(()=>{const r=rosterParts(G.user);return {now:r.now,next:r.next,max:ROSTER_MAX};});for(const [k,v]of Object.entries(cap))assert.equal(+(await page.locator('[data-rcnt] [data-n="'+k+'"]').first().innerText()),v,'capacity '+k+' retains engine meaning');
 if(width===390){
  const hits=[];for(const [sel,label]of [['[data-rcnt] .rcnt-tog','capacity detail'],['[data-a="noEditOpen"]','number editor'],['[data-a="trimOn"]','management'],['.roster-caption .hi-i','roster help'],['.rseg-cap [data-a="seg"][data-v="bat"]','batter segment'],['.rseg-cap [data-a="seg"][data-v="pit"]','pitcher segment'],['.roster-pager-slot .twpg button[aria-label="다음 열"]','next column']])hits.push(await hitArea(page,sel,label));assert.deepEqual(hits.filter(h=>!h.ok).map(h=>({label:h.label,top:h.top,height:h.height,pseudo:h.pseudo,miss:h.points.filter(p=>!p.hit),clip:h.ancestors.filter(a=>a.overflow!=='visible')})),[],'portrait controls expose their actual44px hit areas');
 }
 await pager(page,width===390);await pure(page,'initial roster and pager');if(width===390)await pagerFocusBoundaries(page,fixture);await shot(page,'roster-'+width);
 if(output)fs.writeFileSync(path.join(output,'geometry-'+width+'.json'),JSON.stringify(first,null,2));
 // Reach every native field through the real scroll container, then use the real change handlers.
 for(const a of ['rscope','rpos','rsea','rviewMode','rosterPreset'])await reveal(page.locator('select[data-list-action="'+a+'"]:visible'));
 await select(page,'rpos','C');assert.deepEqual(await actualIDs(page),await page.evaluate(()=>playersOf(G.user).filter(p=>!p.isP&&p.pos==='C').map(p=>p.id).sort((a,b)=>a-b)),'position dropdown filters actual catchers');
 const catcherIDs=await actualIDs(page);await select(page,'rsea','car');assert.equal(await page.evaluate(()=>UI.rsea),'car');assert.deepEqual(await actualIDs(page),catcherIDs,'season changes preserve membership');
 await select(page,'rscope','two');assert.deepEqual(await actualIDs(page),await page.evaluate(()=>depth(G.user).futB.filter(p=>p.pos==='C').map(p=>p.id).sort((a,b)=>a-b)),'scope dropdown shows actual futures catchers');
 await select(page,'rviewMode','card');assert.equal(await page.evaluate(()=>UI.rlayout),'card');assert.ok(await page.locator('.roster-list .tgrid').count()>0,'detailed player cards remain available');await select(page,'rviewMode','table');
 const clear=page.locator('[data-fbar="roster"] [data-a="fbarReset"]:visible');await reveal(clear);await clear.click();assert.deepEqual(await page.evaluate(()=>({scope:UI.rscope,pos:UI.rpos.bat,season:UI.rsea||'cur',view:UI.rlayout})),{scope:'one',pos:'all',season:'cur',view:'table'},'reset restores the original filter defaults');
 await select(page,'rscope','all');await select(page,'rosterPreset','p:pay');assert.equal(await page.evaluate(()=>UI.rview.bat),'pay');assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),['sal','ct','war','age','cur'],'salary column preset keeps its actual columns');await select(page,'rosterPreset','p:base');
 const columns=page.locator('.roster-list [data-a="rcolCfg"]:visible').first();await reveal(columns);const columnHit=await columns.evaluate(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {hit:t===e||e.contains(t),target:t?.outerHTML,controls:[...e.closest('.fbar-inl').querySelectorAll('button,select')].map(x=>{const b=x.getBoundingClientRect(),s=getComputedStyle(x);return {action:x.dataset.a||x.dataset.listAction,left:b.left,top:b.top,width:b.width,height:b.height,position:s.position,order:s.order};})};});assert.ok(columnHit.hit,'column settings has an unobstructed target '+JSON.stringify(columnHit));await columns.click();assert.ok(await page.locator('.roster-list .rcp').isVisible(),'column configuration is reachable');await page.locator('.roster-list .rcp [data-a="rcolCfg"]').click();await pure(page,'filters, cards, presets and reset');
 await reset(page,fixture);await rosterAssetsReady(page);const id=+(await page.locator(rows).first().getAttribute('data-v'));if(width===1024)await tooltipStaysOnRoster(page);const beforeClick=await clickState(page);
 await page.evaluate(()=>{window.__rosterGesture=[];window.__rosterGestureEvent=e=>{const a=e.target.closest?.('[data-a]'),tip=e.target.closest?.('[data-tip]');__rosterGesture.push({type:e.type,x:e.clientX,y:e.clientY,t:performance.now(),render:UI._rN,action:a?.dataset.a,value:a?.dataset.v,tip:tip?.className,path:e.composedPath().filter(n=>n instanceof Element).slice(0,6).map(n=>({tag:n.tagName,cls:n.getAttribute('class'),action:n.dataset.a,tip:n.hasAttribute('data-tip')}))});};for(const type of ['pointerdown','pointerup','click'])addEventListener(type,__rosterGestureEvent,true);});
 await page.locator(rows).first().locator('.rtc-name').click();const opened=await page.evaluate(()=>{for(const type of ['pointerdown','pointerup','click'])removeEventListener(type,__rosterGestureEvent,true);return UI.sheet;});
 if(opened!==id)console.error('ROSTER_CARD_CLICK '+JSON.stringify({width,expected:id,before:beforeClick,after:await clickState(page),events:await page.evaluate(()=>__rosterGesture)}));
 assert.equal(opened,id,'player name cell opens that exact player');await page.locator('#sheet [data-a="detailBack"]:visible,[data-a="fmBack"]:visible').first().click(); /* old: the in-sheet back; new (owner 12-04): on PC the top-left ‹ (fmBack) closes the player */await page.locator(rows).first().waitFor();assert.deepEqual(await actualIDs(page),ids,'back restores the roster');
 await page.locator(rows).first().focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>UI.sheet),id,'focused roster row Enter opens that exact player');await page.locator('#sheet [data-a="detailBack"]:visible,[data-a="fmBack"]:visible').first().click(); /* old: the in-sheet back; new (owner 12-04): on PC the top-left ‹ (fmBack) closes the player */await pure(page,'warmed player card, keyboard row navigation and back');
 await page.locator('[data-rcnt] .rcnt-tog:visible').click();assert.equal(await page.evaluate(()=>UI.rcntMore),true);assert.ok(await page.locator('[data-rcnt] .rcnt-parts').isVisible(),'capacity breakdown opens');await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await page.locator('[data-rcnt] .rcnt-tog:visible').click();assert.equal(await page.evaluate(()=>UI.rcntMore),false);
 await page.locator('[data-a="noEditOpen"]:visible').click();assert.ok(await page.locator('.ne-sheet').isVisible(),'number editor is reachable');await page.locator('.ne-sheet [data-a="noEditClose"]').filter({hasText:'취소'}).click();await page.locator('[data-a="trimOn"]:visible').click();assert.ok(await page.locator('.trimc').isVisible(),'roster management remains reachable');await page.locator('[data-a="trimClose"]:visible').first().click();await pure(page,'capacity and non-destructive management entry points');
 await reset(page,fixture);
 if(width===390){
  for(const action of ['rscope','rpos','rsea','rviewMode','rosterPreset']){await reveal(page.locator('select[data-list-action="'+action+'"]:visible'));const height=await page.evaluate(action=>document.querySelector('select[data-list-action="'+action+'"]')?.getBoundingClientRect().height,action);assert.ok(height>=32&&height<=36,'native filter keeps its compact touch layout '+JSON.stringify({action,height}));}
  // Real scroll events drive the workspace's collapsed-header state.
  await reset(page,fixture);await page.locator('.roster-list .ws-scroll').first().evaluate(e=>{e.scrollTop=2;});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.locator('.roster-list .ws-scroll').first().evaluate(e=>{e.scrollTop=300;});await page.waitForFunction(()=>document.querySelector('main.content')?.classList.contains('ws-slid'));
  assert.ok(await page.locator('.roster-pager-slot>.twpg').isVisible(),'pager stays reachable while the workspace scrolls');await pager(page,true);await shot(page,'roster-scrolled-'+width);
  await reset(page,fixture);
  for(const [w,h,expectedPagers,inSlot]of [[568,320,1,0],[844,390,0,0],[390,844,1,1],[568,320,1,0],[390,844,1,1]]){
   await page.setViewportSize({width:w,height:h});await page.waitForFunction(({w,h,n,s})=>innerWidth===w&&innerHeight===h&&document.querySelectorAll('.roster-list .twpg').length===n&&document.querySelectorAll('.roster-pager-slot>.twpg').length===s,{w,h,n:expectedPagers,s:inSlot});await fit(page,w+'×'+h+' live resize');assert.equal(await page.locator('.roster-list .twpg button[aria-label="다음 열"]').count(),expectedPagers,'resize never duplicates arrows');
  }
  await pager(page,true);await pure(page,'scrolling and repeated portrait/landscape resize');
 }
 // A separate layout-boundary save changes only a real player's display name.
 await reset(page,fixture);await page.locator('.roster-list .ws-scroll').first().evaluate(e=>{e.scrollTop=0;});await page.evaluate(id=>{document.activeElement?.blur();UI.workspaceScroll={};G.players[id].name='알렉산드로 막시밀리아노 로드리게스';window.__rosterSave=JSON.stringify(G);render();},id);await page.locator('.roster-list .ws-scroll').first().evaluate(e=>{e.scrollTop=0;});assert.equal(await page.locator(rows+'[data-v="'+id+'"] .pn').count(),1);await fit(page,width+' long name');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const nameCell=page.locator(rows+'[data-v="'+id+'"] .rtc-name');await nameCell.scrollIntoViewIfNeeded();const tap=await nameCell.evaluate(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+Math.min(70,r.width/2),r.top+r.height/2);return {hit:t===e||e.contains(t),left:r.left,top:r.top,width:r.width,height:r.height,target:t?.outerHTML?.slice(0,180)};});assert.ok(tap.hit,'long player names keep the visible sticky name target '+JSON.stringify(tap));await shot(page,'roster-long-name-'+width);await pure(page,'long-name roster');await nameCell.click();assert.equal(await page.evaluate(()=>UI.sheet),id,'long name remains a working player-card target');
 console.log('PASS '+width+': native filters, paging/focus, capacity, actions, player/back, long names, resize and read invariants');return first;
}
(async()=>{
 const html=fs.readFileSync(htmlPath,'utf8');if(process.env.ROSTER_UX_BASELINE){assert.equal(hash(engineOf(html)),hash(engineOf(fs.readFileSync(process.env.ROSTER_UX_BASELINE,'utf8'))),'UI work keeps the source engine byte-identical');console.log('PASS engine unchanged from optional baseline');}
 const server=await startHtmlServer(htmlPath);let browser,fixture=process.env.ROSTER_UX_FIXTURE?fs.readFileSync(process.env.ROSTER_UX_FIXTURE,'utf8'):null;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});for(const [width,height]of [[1366,900],[390,844],[1024,900]].filter(([w])=>!process.env.ROSTER_UX_WIDTHS||process.env.ROSTER_UX_WIDTHS.split(',').includes(String(w)))){const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await boot(page,server.url);if(!fixture)fixture=await createFixture(page);try{await exercise(page,fixture,width,height);}catch(e){await shot(page,'failed-'+width);throw e;}assert.deepEqual(errors,[],'no browser errors');await context.close();}}
 finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
