/* cafe 12-15b: (1) 관전 보기 모드·배속 persist per device (localStorage, not G) across reloads; 설정 › 관전 기본값.
   (2) 상무 안내 메일의 병역 관리 button opens 선수단 › 병역 (was the roster start page). (3) '코치 의견대로 모두' applies every
   go/last-advised player. Needs index.html (bash build.sh). SHOT=<dir> writes screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const srv=await startHtmlServer(path.join(__dirname,'../index.html'));let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const [width,height] of [[1366,768],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());
  const t=async(n,fn)=>{try{await fn();console.log('PASS '+width+' '+n);}catch(e){fails++;console.error('FAIL '+width+' '+n+': '+e.message.split('\n')[0]);}};
  const shot=async n=>{ if(!process.env.SHOT)return; fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,n+'-'+width+'.png')}); };
  const fits=async n=>{ const f=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:innerWidth,h:document.documentElement.scrollHeight,ch:innerHeight}));
   assert.ok(f.w<=f.cw+2,n+' horizontal overflow '+JSON.stringify(f)); if(width>=1100)assert.ok(f.h<=f.ch+2,n+' page scroll '+JSON.stringify(f)); };
  const boot=async()=>{ await page.goto(srv.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{ withRng(1215,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);}); G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true; localStorage.setItem('fo_snd','0'); }); };
  await boot();
  await t('병역 관리 button in the 상무 mail opens 선수단 › 병역',async()=>{
   const r=await page.evaluate(()=>{ G.day=KD(3,10); const m=sangmuNotice(); UI.tab='inbox'; UI.it=UI.it||{}; UI.it.roster='list'; render(); const i=m.acts.findIndex(a=>a.l==='병역 관리'); A.mailAct(m.id+':'+i); return {tab:UI.tab,r:UI.it.roster}; });
   assert.deepEqual(r,{tab:'roster',r:'mil'}); await page.locator('.mil-roster-page').waitFor({state:'visible'});
   const r2=await page.evaluate(()=>{ A.go('home'); A.go('staff:mil'); return UI.it.roster; }); assert.equal(r2,'mil','todo button staff:mil');
  });
  await t('코치 의견대로 모두 applies exactly the go/last advised players',async()=>{
   const want=await page.evaluate(()=>{ domPayOf(G.user).filter(p=>!p.foreign).slice(0,10).forEach((p,i)=>{ p.age=[27,24,25,26,23,21,22,24,25,26][i]; p.mil=null; });
    UI.milRoster={group:'needs',pos:'all',sort:'priority'}; render(); return domPayOf(G.user).filter(p=>sangmuCanApply(p)&&['go','last'].includes(milAdvice(p).k)).map(p=>p.id).sort((a,b)=>a-b); });
   assert.ok(want.length>0,'fixture');
   const b=page.locator('[data-a="sangmuRec"]'); await b.waitFor({state:'visible'}); assert.ok((await b.textContent()).includes('('+want.length+')'),'count label');
   await fits('mil'); await shot('mil-before'); await b.click();
   const got=await page.evaluate(()=>domPayOf(G.user).filter(p=>p.mil&&p.mil.app).map(p=>p.id).sort((a,b)=>a-b)); assert.deepEqual(got,want);
   assert.equal(await page.locator('[data-a="sangmuRec"]').count(),0,'button gone once all applied'); await page.locator('.mil-roster-page .note[role=status]').waitFor({state:'visible'});
   await fits('mil after'); await shot('mil-after');
  });
  await t('설정 › 관전 기본값 is saved and survives a reload; the cast opens with it',async()=>{
   await page.evaluate(()=>{ localStorage.removeItem('fronttime-cast-pref'); UI.tab='cfg'; UI.it=UI.it||{}; UI.it.setg='run'; UI.sub=UI.sub||{}; render(); });
   const card=page.locator('.cast-pref-card'); await card.waitFor({state:'visible'});
   await card.locator('[data-a="castPrefMode"][data-v="key"]').click(); await card.locator('[data-a="castPrefSpd"][data-v="1.5"]').click();
   await page.locator('.cast-pref-card [data-a="castPrefSpd"][data-v="1.5"].on').waitFor();
   await fits('cfg'); await card.scrollIntoViewIfNeeded(); await shot('cfg');
   await boot();
   const r=await page.evaluate(()=>{ G.day=G.cal.open;G.entryY=G.year;for(const t of G.teams)setEntry(t.id); const h=G.user,a=G.teams.find(t=>t.id!==h).id;
    const g=withRng(77,()=>simGame(G.day,h,a,false)); applyGame(G.day,h,a,g,false); G.games=[gameRecord(G.day,h,a,g,'')]; UI.tab='home'; render(); A.cast(0); const c={mode:UI.cast.mode,spd:UI.cast.spd}; return {c,pref:JSON.parse(localStorage.getItem('fronttime-cast-pref')),inG:JSON.stringify(G).includes('cast-pref')}; });
   assert.deepEqual(r.c,{mode:'key',spd:1.5},'cast opened with saved defaults '+JSON.stringify(r)); assert.ok(!r.inG,'not in G');
   await page.waitForTimeout(400); await shot('cast');
   const r2=await page.evaluate(()=>{ A.castMode('all'); A.castSpd(); return JSON.parse(localStorage.getItem('fronttime-cast-pref')); });
   assert.deepEqual(r2,{mode:'all',spd:2},'changes inside the cast are remembered');
   await page.reload(); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   assert.deepEqual(await page.evaluate(()=>castDef()),{mode:'all',spd:2},'after reload');
   await page.evaluate(()=>localStorage.removeItem('fronttime-cast-pref'));
  });
  await t('no page errors',async()=>assert.deepEqual(errors,[]));
  await ctx.close();
 }}finally{ if(browser)await browser.close(); srv.close?.(); }
 console.log(fails?'FAIL '+fails:'ALL PASS'); process.exitCode=fails?1:0;
})();
