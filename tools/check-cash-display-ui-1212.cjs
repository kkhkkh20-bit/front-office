/* cash-display 12-12 (cafe: top bar said 운영 75억 left, construction said 쓸 수 있는 돈 0원). With club cash set to -178.44억:
   top budget chip shows 현금 (red), facility refusal explains spendable() parts with ways out, finance shows 보유 현금 / 시설 공사 가용.
   Checks: PC no page scroll, 390px no horizontal overflow, no page errors, rendering leaves G unchanged. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'); let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{ DEMO.on=false; newGame(1); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
     hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=G.cal.open+20; team(G.user).cash=-17844; render(); });
   const fit=async tag=>{ const a=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(a.sw<=a.cw+1,`${width} ${tag}: horizontal overflow ${a.sw}>${a.cw}`); if(width>=1100)assert.ok(a.sh<=a.ch+1,`${width} ${tag}: page scroll ${a.sh}>${a.ch}`); };
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)}); } };
   await page.evaluate(()=>A.go('roster')); await fit('roster');
   const chip=await page.evaluate(()=>{ const e=[...document.querySelectorAll('.chipn.bud')].find(x=>x.getBoundingClientRect().width>0); return e?{t:e.innerText,title:e.getAttribute('title')}:null; });
   assert.ok(chip&&/현금\s*-178/.test(chip.t),'top chip has no 현금: '+(chip&&chip.t)); assert.match(chip.title,/예산은 올해 쓰기로 정한 한도/);
   await shot('topbar');
   const same=await page.evaluate(()=>{ const fl=(o,pre,acc)=>{ if(o&&typeof o==='object'){ for(const k of Object.keys(o))fl(o[k],pre+'.'+k,acc); } else acc[pre]=o; return acc; }, a=fl(JSON.parse(JSON.stringify(G)),'',{}); metaChips(); spendHelp(1000,{hints:['x']}); spendHelp(null); finCashLine(team(G.user)); spendWhy(); capexTxt(); const c=fl(JSON.parse(JSON.stringify(G)),'',{}); return Object.keys({...a,...c}).every(k=>a[k]===c[k]); }); /* values only: key order may move */ assert.ok(same,'new display functions changed G');
   const k=await page.evaluate(()=>{ const k=FACK.find(x=>!facCanStart(G.user,x)); UI.invSel='fac:'+k; UI.it=Object.assign(UI.it||{},{inv:'train'}); UI.facMsg=buildFacItem(k)||null; A.go('club:inv'); return k; });
   assert.ok(k,'no facility can start');
   const fac=await page.evaluate(()=>document.body.innerText); assert.match(fac,/쓸 수 있는 돈 0원/); assert.match(fac,/보유 현금 -178\.44억/); assert.match(fac,/시설 공사 가용 자금/);
   assert.ok(await page.locator('.sph.short button[data-a="go"][data-v="club:owner"]').count()>0,'no owner-request button');
   if(width<1100)await page.locator('.sph.short').first().scrollIntoViewIfNeeded(); await fit('facility'); await shot('facility');
   await page.evaluate(()=>{ UI.facMsg=null; UI.it=Object.assign(UI.it||{},{fin:'bud'}); A.go('club:fin'); });
   const fin=await page.evaluate(()=>document.querySelector('.fin-cash')?.innerText||''); assert.match(fin,/보유 현금\s*-178\.44억/); assert.match(fin,/시설 공사 가용/);
   if(width<1100)await page.locator('.fin-cash').first().scrollIntoViewIfNeeded(); await fit('finance'); await shot('finance');
   assert.deepEqual(errors,[],'page errors: '+errors.join(' | '));
   console.log(`ok ${width}: chip "${chip.t.replace(/\s+/g,' ')}"`); await context.close();
  }
  console.log('PASS cash display UI');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
