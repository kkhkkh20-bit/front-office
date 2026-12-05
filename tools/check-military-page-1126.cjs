/* Cafe 11-26: the 병역 (military) table must show each player's current ability and potential stars inline again
   (the 11-24 table rewrite dropped the card's 능력/잠재력), with the same scoutReport display rules as the roster list,
   sortable by both. Real game state, real select changes, at PC and phone widths. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.MILITARY_1126_OUT||path.join(os.tmpdir(),'military-page-1126');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'military-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of [[1366,768],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);
   UI.milRoster={group:'all',pos:'all',sort:'priority'};A.go('roster:mil');});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+'x'+height+' '+name);}catch(e){fails++;console.error('FAIL '+width+'x'+height+' '+name+': '+e.message.split('\n')[0]);}};
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2));
  const rows=()=>page.evaluate(()=>[...document.querySelectorAll('.mil-roster-table tr[data-mil-player]')].map(tr=>{const id=tr.dataset.milPlayer,c=tr.querySelector('td.mil-cur'),q=tr.querySelector('td.mil-pot'),vis=e=>{const r=e&&e.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&getComputedStyle(e).display!=='none';};
   return {id,cur:c?.dataset.milCur,curTxt:c?.querySelector('.abc-t')?.textContent.trim(),pot:q?.dataset.milPot,stars:q?.querySelector('.pst')?.getAttribute('aria-label')||q?.textContent.trim(),vis:vis(c)&&vis(q)};}));
  await t('현재·잠재력 columns are visible and match scoutReport (same fog rules as the roster list)',async()=>{
   await page.locator('.mil-roster-table tr[data-mil-player] td.mil-cur').first().waitFor({state:'visible'});
   if(width>=1100){const th=await page.$$eval('.mil-roster-table thead th',T=>T.map(t=>t.textContent.trim()));assert.ok(th.includes('현재')&&th.includes('잠재력'),'headers: '+th.join(','));}
   const R=await rows();assert.ok(R.length>=10,'military table lists the domestic roster ('+R.length+')');
   const want=await page.evaluate(ids=>ids.map(id=>{const p=G.players[id],rp=scoutReport(p);return {cur:rp.cur==null?'':String(dvG(rp.cur,rp.exact)),pot:rp.ofp==null?'':String(potTierP(rp,p).st),exact:!!rp.exact};}),R.map(r=>r.id));
   R.forEach((r,i)=>{assert.ok(r.vis,'cells visible for '+r.id);assert.equal(r.cur,want[i].cur,'current ability for '+r.id);if(want[i].cur)assert.equal(r.curTxt,want[i].cur,'shown tag text');assert.equal(r.pot,want[i].pot,'potential tier for '+r.id);if(want[i].pot)assert.equal(r.stars,'별 '+want[i].pot+'개','stars for '+r.id);});
   assert.ok(want.some(w=>w.cur),'at least one player has a known current ability');
   const tw=await page.locator('.mil-roster-scroll').evaluate(e=>e.scrollWidth<=e.clientWidth+2);assert.ok(tw,'table fits its own box without sideways scrolling');
   assert.ok(await fits(),'layout fits (PC no page scroll, phone no horizontal overflow)');
   await page.screenshot({path:path.join(OUT,`military-${width}x${height}.png`)});});
  if(width<600)await t('phone: the list scrolls with the tab (no box inside a box), so the filters scroll away and several players fit (cafe 11-30 부올)',async()=>{
   const own=await page.locator('.mil-roster-scroll').evaluate(e=>e.scrollHeight<=e.clientHeight+2);assert.ok(own,'military list has its own vertical scroll on the phone');
   const n=await page.evaluate(()=>{const sc=[...document.querySelectorAll('*')].find(e=>e.contains(document.querySelector('.mil-roster-filters'))&&e.scrollHeight>e.clientHeight+20&&/auto|scroll/.test(getComputedStyle(e).overflowY));if(sc)sc.scrollTop=document.querySelector('.mil-roster-table tr[data-mil-player]').getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop;const nav=document.querySelector('.bnav,nav.bottom,.tabbar');const bottom=nav?nav.getBoundingClientRect().top:innerHeight;return [...document.querySelectorAll('.mil-roster-table tr[data-mil-player]')].filter(tr=>{const r=tr.getBoundingClientRect();return r.top>=0&&r.bottom<=bottom;}).length;});
   assert.ok(n>=3,'players fully visible once the tab is scrolled to the list: '+n);});
  await t('sort by 현재 능력 / 잠재력 orders the rows',async()=>{
   const sel=page.locator('[data-list-action="milRosterSort"]');
   await sel.selectOption('cur');await page.waitForFunction(()=>UI.milRoster.sort==='cur');
   let ids=(await rows()).map(r=>r.id),v=await page.evaluate(I=>I.map(id=>scoutReport(G.players[id]).cur??-1),ids);
   for(let i=1;i<v.length;i++)assert.ok(v[i-1]>=v[i],'current ability descending at '+i+': '+v.slice(0,12).join(','));
   await sel.selectOption('fut');await page.waitForFunction(()=>UI.milRoster.sort==='fut');
   ids=(await rows()).map(r=>r.id);v=await page.evaluate(I=>I.map(id=>scoutReport(G.players[id]).ofp??-1),ids);
   for(let i=1;i<v.length;i++)assert.ok(v[i-1]>=v[i],'potential descending at '+i);
   assert.ok(await fits(),'layout fits after sorting');
   await sel.selectOption('priority');await page.waitForFunction(()=>UI.milRoster.sort==='priority');});
  await t('no page errors',async()=>assert.deepEqual(errors,[]));
  await ctx.close();}
 }finally{if(browser)await browser.close();await srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 console.log(fails?`military page 1126: ${fails} failure(s)`:'military page 1126: all passed · screenshots '+OUT);process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
