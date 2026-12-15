const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright');
const {buildSite}=require('./build-site.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const OUT=process.env.SHOT||path.join(__dirname,'../artifacts/mobile-cols-1212');
(async()=>{
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'mobile-cols-site-'));let browser,server;
 try{
  buildSite({root:path.join(__dirname,'..'),out});server=await startSiteServer(out);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const context=await browser.newContext({viewport:{width:1366,height:768},hasTouch:true});const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  async function boot(){
   await page.goto(server.url);await page.evaluate(()=>window.fronttimeOpen());
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
   if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
   await page.evaluate(()=>{
    withRng(1212366,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
    G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;UI.rscope='all';UI.rlayout='table';UI.seg='bat';UI.it={...UI.it,roster:'list'};
    const p=playersOf(G.user).find(p=>!p.isP);p.name='아주긴이름의선수열설정검증';A.go('roster');
   });await page.locator('.roster-list table.rt').waitFor();
   if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
  }
  const fit=async label=>{const b=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));assert.ok(b.sw<=b.w+1,label+' horizontal '+JSON.stringify(b));assert.ok(b.sh<=b.h+1,label+' page scroll '+JSON.stringify(b));console.log('PASS',label,b);};
  // Column controls live in the roster filter panel. Test the actual entry point.
  const filters=async()=>{
   const button=page.locator('.roster-caption .fbar-b');
   if(await button.getAttribute('aria-expanded')!=='true')await button.click();
   await page.locator('#fbp-roster:visible').waitFor();
  };
  const open=async id=>{if(['bat','pit'].includes(id))await filters();await page.locator(`[data-a="rcolPick"][data-v="${id}"]:visible`).click();await page.locator('dialog.list-sheet[open]').waitFor();};
  const toggle=async k=>page.locator(`dialog input[data-v="${k}"]`).tap();
  const close=async()=>{await page.keyboard.press('Escape');await page.locator('dialog.list-sheet').waitFor({state:'detached'});};
  const requiredPosition=async label=>{
   const pos=page.locator('dialog input[data-v="pos"]');
   assert.ok(await pos.isChecked(),label+' in visible columns');
   assert.ok(await pos.isDisabled(),label+' always shown');
   assert.match(await pos.locator('..').innerText(),new RegExp(label+'.*항상 표시'));
  };
  await boot();
  await page.evaluate(()=>{localStorage.setItem('danjang-rcols',JSON.stringify({bat:['pos','cur','age','sal'],pit:['pos','era','ip']}));delete UI.rcols;delete UI._rcolMode;delete UI._rcolDevices;render();});
  assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),['pos','cur','age','sal']);
  await filters();await page.locator('[data-a="rcolCfg"]:visible').click();await fit('PC inline picker');fs.mkdirSync(OUT,{recursive:true});await page.screenshot({path:path.join(OUT,'mobile-cols-1366.png')});
  // Position stays visible even for an old preset that omits the key.
  const pc=page.locator('.rcp:visible');
  assert.equal(await pc.locator('[data-a="rcolTg"][data-v="pos"]').count(),0);
  assert.match(await pc.locator('.rcp-c').filter({hasText:'포지션'}).innerText(),/항상 표시/);
  await page.evaluate(()=>A.rcolTg('pos'));
  assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),['pos','cur','age','sal'],'stale hide action ignored');
  await pc.locator('[data-a="rcolMv"][data-v="pos:1"]').click();
  assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),['cur','pos','age','sal']);
  await pc.locator('[data-a="rcolMv"][data-v="pos:-1"]').click();
  await page.locator('[data-a="rcolCfg"]:visible').last().click();
  await page.keyboard.press('Escape');await page.setViewportSize({width:390,height:844});await page.evaluate(()=>render());
  assert.notDeepEqual(await page.evaluate(()=>rcolKeys(false)),['pos','cur','age','sal']);
  await open('bat');await requiredPosition('포지션');await fit('phone open');
  await page.setViewportSize({width:390,height:800});assert.equal(await page.locator('dialog.list-sheet[open]').count(),1,'address-bar height resize keeps picker open');await page.setViewportSize({width:390,height:844});
  const touch=await page.locator('dialog .rcol-arrows button').first().evaluate(e=>({height:e.getBoundingClientRect().height,min:getComputedStyle(e).minHeight}));assert.ok(touch.height>=44,'phone arrow touch target '+JSON.stringify(touch));
  for(let i=0;i<5;i++)await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>!!document.activeElement.closest('dialog.list-sheet')),true,'modal focus containment');
  await page.evaluate(()=>{window._colSave=JSON.stringify(G);window._colRng=FO_RNG;window._colCalls=0;FO_RNG=()=>{_colCalls++;return _colRng();};});
  await toggle('age');await toggle('t_pow');
  // 12-13 old position at index 3 -> position starts first on phones. Exercise
  // all three moves in both directions, including the disabled first boundary.
  const movePos=async step=>page.locator('dialog button[data-cpick="move"][data-v="pos:'+step+'"]').tap();
  assert.equal(await page.evaluate(()=>rcolKeys(false)[0]),'pos');
  for(let i=0;i<3;i++)await movePos(1);
  assert.equal(await page.evaluate(()=>rcolKeys(false)[3]),'pos');
  for(let i=0;i<3;i++)await movePos(-1);
  assert.ok(await page.locator('dialog button[data-cpick="move"][data-v="pos:-1"]').isDisabled());
  assert.equal(await page.evaluate(()=>rcolKeys(false)[0]),'pos');
  // Four fixed columns and a position column → on phones the role carries
  // the number and the name carries the position, even for custom layouts.
  const headings=await page.locator('.roster-list table thead th').evaluateAll(cells=>cells.map(c=>[...c.classList].find(k=>k.startsWith('rtc-')).slice(4)));
  const order=await page.evaluate(()=>rcolKeys(false));
  assert.deepEqual(headings,['slot','name','st',...order.filter(k=>!['pos','age'].includes(k)),'traits']);
  const phone=page.locator('.roster-list table.rt-phone');
  assert.deepEqual(await phone.locator('thead .rt-key').evaluateAll(keys=>keys.map(e=>e.dataset.v)),['no','name','pos']);
  const identities=await phone.locator('tr[data-rowtap]').evaluateAll(rows=>rows.map(row=>{
   const p=G.players[row.dataset.v],n=jno(p);
   return {number:row.querySelector('.rtc-slot .rt-jersey')?.textContent,expected:n==null?undefined:'#'+n,
    pos:row.querySelector('.rtc-name .rt-info .rt-pos')?.textContent,primary:POSS[p.pos]||posLabel(p),age:row.querySelector('.rt-info').textContent.includes('세')};
  }));
  assert.ok(identities.length>1&&identities.some(x=>x.number));
  for(const {number,expected,pos,primary,age} of identities){
   assert.equal(number,expected);
   assert.ok(pos&&pos.startsWith(primary),JSON.stringify({pos,primary}));
   assert.equal(age,false);
  }
  assert.equal(await page.locator('.roster-list .rtc-age').count(),0);
  assert.ok(await page.locator('.roster-list .rtc-t_pow').count()>1);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('danjang-rcols')).bat),['pos','cur','age','sal']);
  assert.equal(await page.evaluate(()=>JSON.stringify(G)===_colSave&&_colCalls===0),true,'picker leaves game and main RNG untouched');
  await page.evaluate(()=>{FO_RNG=_colRng;});
  await page.locator('dialog .list-sheet-body').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(OUT,'mobile-cols-390.png')});
  await page.locator('dialog [data-cpick="reset"]').scrollIntoViewIfNeeded();
  assert.ok(await page.locator('dialog [data-cpick="reset"]').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
  await close();assert.equal(await page.evaluate(()=>document.activeElement?.dataset.a),'rcolPick');
  const saved=await page.evaluate(()=>rcolKeys(false));await boot();assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),saved,'phone columns persist after reload');
  await open('bat');await page.locator('dialog [data-cpick="reset"]').click();assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),await page.evaluate(()=>rcolDef(false)));await close();
  await page.locator('select[data-list-action="rosterPreset"]:visible').selectOption('p:pay');
  await page.locator('select[data-list-action="rpos"]:visible').selectOption('C');await page.locator('select[data-list-action="rsea"]:visible').selectOption('car');
  assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),await page.evaluate(()=>RVIEW.pay[1].bat));
  const stored=await page.evaluate(()=>localStorage.getItem(rcolStorage()));
  await open('bat');await requiredPosition('포지션');
  assert.deepEqual(await page.locator('dialog input[data-cpick="toggle"]:checked').evaluateAll(a=>a.map(x=>x.dataset.v)),
   ['sal','ct','pos','war','age','cur'],'pay preset inserts mandatory position at the same point as the table');
  await close();
  assert.equal(await page.evaluate(()=>localStorage.getItem(rcolStorage())),stored,'opening the picker preserves the saved preset');
  await page.evaluate(()=>{UI.seg='pit';render();});await open('pit');await requiredPosition('역할');await toggle('fip');await close();
  assert.ok(await page.evaluate(()=>rcolKeys(true).includes('fip')));assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('danjang-rcols')).pit),['pos','era','ip']);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{UI.seg='bat';A.lteam('1');A.teamInspectTab('roster');});
  await page.locator('.public-domestic-roster table.rt').waitFor();await open('public:bat');await requiredPosition('포지션');
  for(const k of ['mor','cond','fat','arm','org'])assert.equal(await page.locator(`dialog input[data-v="${k}"]`).count(),0,'public disclosure '+k);
  await toggle('t_pow');await close();await fit('phone other club');
  await page.locator('select[data-list-action="publicRosterPreset"]:visible').selectOption('pay');
  assert.equal(await page.evaluate(()=>publicRosterState(1).preset.bat),'pay');
  const publicPhone=await page.evaluate(()=>rcolLoad()['public:bat'].slice());
  await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>render());
  assert.equal(await page.evaluate(()=>publicRosterState(1).preset.bat),'base','phone preset preserves untouched PC default');
  await page.locator('select[data-list-action="publicRosterPreset"]:visible').selectOption('ability');
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>render());
  assert.deepEqual(await page.evaluate(()=>rcolLoad()['public:bat']),publicPhone,'PC preset preserves phone saved columns');
  assert.equal(await page.locator('select[data-list-action="publicRosterPreset"]').inputValue(),'pay');
  await open('public:bat');await page.locator('dialog [data-cpick="reset"]').click();await close();
  assert.equal(await page.locator('select[data-list-action="publicRosterPreset"]').inputValue(),'base','public reset restores initial defaults and label');
  assert.equal(await page.locator('.public-domestic-roster .rtc-cond').count(),0);
  for(const tab of ['bat','pit','def','run','pitch']){
   await page.evaluate(tab=>{A.go('league:rec');UI.lrec=tab;render();},tab);
   const id=await page.locator('.stx-page [data-a="rcolPick"]').getAttribute('data-v');await open(id);assert.equal((await page.locator('dialog .rcol-help').innerText()).includes('특성'),false,'statistics fixed columns are described correctly');
   await toggle('club');await close();assert.equal(await page.locator('.stx-table thead').innerText().then(t=>t.includes('구단')),false);await fit('phone stats '+tab);
   if(tab==='bat'){await page.evaluate(()=>{UI.stx={...UI.stx,side:'bat'};render();});assert.equal(await page.locator('.stx-page [data-a="rcolPick"]').getAttribute('data-v'),id,'unrelated pitch side keeps batting column set');assert.equal(await page.locator('.stx-table thead').innerText().then(t=>t.includes('구단')),false);}
  }
  await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>{A.go('roster');UI.seg='bat';render();});
  assert.deepEqual(await page.evaluate(()=>rcolKeys(false)),['pos','cur','age','sal'],'desktop cache survives phone and viewport changes');
  await fit('PC restored');
  for(const width of [600,601]){await page.setViewportSize({width,height:844});await page.evaluate(()=>render());assert.equal(await page.evaluate(()=>rcolStorage()),width===600?'danjang-rcols-phone':'danjang-rcols');await fit('boundary '+width);}
  await page.setViewportSize({width:1366,height:768});
  for(const tab of ['bat','pit','def','run','pitch']){await page.evaluate(tab=>{A.go('league:rec');UI.lrec=tab;render();},tab);await fit('PC stats '+tab);const id=await page.locator('.stx-page [data-a="rcolPick"]').getAttribute('data-v');await open(id);assert.equal(await page.locator('dialog input[data-v="club"]').isChecked(),true,'PC statistic columns separate from phone');await fit('PC stats dialog '+tab);await close();}
  assert.deepEqual(errors,[]);console.log('PASS column persistence, touch controls, reset, presets, public disclosure, all statistic tabs, focus return and main RNG');
 }finally{await browser?.close();await server?.close();fs.rmSync(out,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
