/* First-visit path check (12-16 funnel): title -> new game -> start mode -> club list -> GM intro
   in clean browser storage, on WebKit (iPhone 13) and Chromium (Android phone, 390 and 1366).
   Uses the built site/ (node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})").
   Checks: no update popup on a first visit (all notes recorded as seen), at most one notice,
   in-app notice is one line with an open button, no horizontal overflow, PC has no page scroll,
   a deploy that removed the old game files reloads once and continues the pressed button,
   and a browser that refuses storage still reaches the GM intro.
   Env: CHROMIUM_EXECUTABLE_PATH, SHOT_DIR (default F:/dev/shots-1216 when it exists), FULL=1 also creates the GM. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,chromium,devices}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const SHOTS=process.env.SHOT_DIR||(fs.existsSync('F:/dev')?'F:/dev/shots-1216':'');
if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const UA={
  kakaoAnd:'Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.6668.100 Mobile Safari/537.36;KAKAOTALK 2410560',
  kakaoIos:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.8.5',
  naverIos:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 2000; 12.6.3; 15PRO)',
};
const shot=async(page,name)=>{ if(SHOTS)await page.screenshot({path:path.join(SHOTS,'fv-'+name+'.png')}); };
const layout=page=>page.evaluate(()=>{
  const vis=e=>{ const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'; };
  const fixed=[...document.querySelectorAll('body *')].filter(e=>{ const p=getComputedStyle(e).position; return (p==='fixed'||p==='sticky')&&vis(e); })
    .map(e=>{ const r=e.getBoundingClientRect(); return {c:String(e.className||e.id).slice(0,40),top:Math.round(r.top),bottom:Math.round(r.bottom)}; });
  return {w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,
    popups:document.querySelectorAll('.tpn-w,.pn-w').length,notices:[...document.querySelectorAll('.note,.inapp')].filter(vis).length,
    fixedBelow:fixed.filter(f=>f.bottom>innerHeight+1)};
});
async function walk(browser,name,options,{pc=false,full=false,ua='',storageFail=false}={}){
  const context=await browser.newContext({...options,...(ua?{userAgent:ua}:{})});
  const errors=[],T0=Date.now(),t=()=>((Date.now()-T0)/1000).toFixed(1);
  try{
    if(storageFail)await context.addInitScript(()=>{ Storage.prototype.setItem=()=>{ throw new DOMException('full','QuotaExceededError'); };
      try{ Object.defineProperty(window,'indexedDB',{get(){ return {open(){ throw new DOMException('blocked','SecurityError'); }}; }}); }catch(e){} });
    const page=await context.newPage(); page.setDefaultTimeout(90000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({body:'',contentType:'text/css'}));
    await page.goto(options.baseURL);
    const newGame=page.locator('#site-title [data-v="mode"]:not([disabled])');
    await newGame.waitFor(); await page.waitForTimeout(400);
    const L0=await layout(page);
    await shot(page,name+'-1-title');
    assert.equal(L0.popups,0,name+' first visit must not open the update popup');
    assert.ok(L0.notices<=(ua?1:0),name+' notices on the first screen '+L0.notices);
    assert.ok(L0.sw<=L0.w+1,name+' title overflows horizontally '+JSON.stringify(L0));
    if(pc)assert.ok(L0.sh<=L0.h+1,name+' title page scroll '+JSON.stringify(L0));
    if(!storageFail){
      const seen=await page.evaluate(()=>JSON.parse(localStorage.getItem('fronttime-patch-seen')||'[]').length);
      assert.ok(seen>10,name+' first visit records the notes as seen '+seen);
    }
    const res={title:t()};
    if(ua){
      const bar=page.locator('#site-title .inapp');
      await bar.waitFor();
      const box=await bar.boundingBox();
      assert.ok(box.y<=1&&box.height<=96,name+' in-app notice is a top line '+JSON.stringify(box));
      const open=bar.locator('a[data-v="chrome"],a[data-v="safari"],button[data-v="copy"]');
      assert.equal(await open.count(),1,name+' one open button');
      res.open=(await open.getAttribute('href'))||'copy';
      if(/KAKAOTALK/.test(ua))assert.ok(res.open.startsWith('kakaotalk://web/openExternal?url='),res.open);
      const menu=await newGame.boundingBox();
      assert.ok(menu.y+menu.height<=L0.h,name+' new game stays on the first screen with the notice '+JSON.stringify(menu));
    }
    await newGame.click();
    const mode=page.locator('#app [data-a="smode"][data-v="take"]');
    await mode.waitFor(); res.mode=t();
    const L1=await layout(page); await shot(page,name+'-2-mode');
    await mode.click();
    const pick=page.locator('#app [data-a="start"][data-v="0"]');
    await pick.waitFor(); res.list=t();
    const L2=await layout(page); await shot(page,name+'-3-club');
    await pick.click();
    const go=page.locator('#app [data-a="gpStart"]');
    await go.waitFor(); res.intro=t();
    const L3=await layout(page); await shot(page,name+'-4-gm');
    for(const [k,L] of [['mode',L1],['club',L2],['gm',L3]]){
      assert.ok(L.sw<=L.w+1,name+' '+k+' overflows horizontally '+JSON.stringify(L));
      assert.equal(L.fixedBelow.length,0,name+' '+k+' fixed element below the screen '+JSON.stringify(L.fixedBelow));
      if(pc)assert.ok(L.sh<=L.h+1,name+' '+k+' page scroll on PC '+JSON.stringify(L));
    }
    if(full){
      await go.click();
      await page.waitForFunction(()=>typeof G!=='undefined'&&!!G&&!UI.title,null,{timeout:300000});
      res.home=t(); await shot(page,name+'-5-home');
    }
    assert.deepEqual(errors,[],name+' page errors');
    console.log('PASS',name,JSON.stringify(res));
  }finally{ await context.close(); }
}
// The title was opened before a deploy: the old hashed game files are gone.
async function replaced(browser,base,release){
  const context=await browser.newContext({...devices['Pixel 7'],baseURL:base});
  let docs=0,lookups=0;
  try{
    const page=await context.newPage(); page.setDefaultTimeout(60000);
    await page.route('**/*',r=>{ const u=r.request().url();
      if(!u.startsWith(base))return r.fulfill({body:'',contentType:'text/css'});
      if(u===base)docs++;
      if(u.startsWith(base+'release.json?')){ lookups++; return r.fulfill({json:{build:'new-'+release.build}}); }
      if(docs===1&&release.onMenu.some(k=>u.startsWith(base+k)))return r.fulfill({status:404,body:'old hash'}); // only the first document names removed files
      return r.continue(); });
    await page.goto(base);
    await page.locator('#site-title [data-v="mode"]:not([disabled])').click();
    await page.locator('#app [data-a="smode"][data-v="take"]').waitFor();
    assert.equal(docs,2,'one automatic reload'); assert.equal(lookups,1,'one release lookup');
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('fbBootAct')),null,'resume marker cleared');
    console.log('PASS deploy-replaced: reloaded once and continued to the start mode screen');
  }finally{ await context.close(); }
}
(async()=>{
  const dir=path.resolve(__dirname,'../site');
  const release=JSON.parse(fs.readFileSync(path.join(dir,'release.json'),'utf8'));
  const server=await startSiteServer(dir); const base=server.url;
  const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
  let wk,cr; const failures=[];
  const run=async(label,fn)=>{ if(process.env.FV_ONLY&&!label.includes(process.env.FV_ONLY))return; try{ await fn(); }catch(e){ console.error('FAIL',label,e.message); failures.push(label); } };
  try{
    wk=await webkit.launch();
    await run('iphone',()=>walk(wk,'iphone13-webkit',{...devices['iPhone 13'],baseURL:base},{full:process.env.FULL==='1'}));
    await run('iphone-kakao',()=>walk(wk,'iphone13-kakao',{...devices['iPhone 13'],baseURL:base},{ua:UA.kakaoIos}));
    await run('iphone-naver',()=>walk(wk,'iphone13-naver',{...devices['iPhone 13'],baseURL:base},{ua:UA.naverIos}));
    await run('iphone-storage',()=>walk(wk,'iphone13-nostorage',{...devices['iPhone 13'],baseURL:base},{storageFail:true}));
    await wk.close(); wk=null;
    cr=await chromium.launch(exe?{executablePath:exe}:{});
    await run('android',()=>walk(cr,'android-chromium',{...devices['Pixel 7'],baseURL:base}));
    await run('android-kakao',()=>walk(cr,'android-kakao',{...devices['Pixel 7'],baseURL:base},{ua:UA.kakaoAnd}));
    await run('390',()=>walk(cr,'390',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,baseURL:base}));
    await run('1366',()=>walk(cr,'1366',{viewport:{width:1366,height:768},baseURL:base},{pc:true}));
    await run('replaced',()=>replaced(cr,base,release));
    assert.deepEqual(failures,[]);
    console.log('PASS first visit 1216');
  }finally{ await wk?.close(); await cr?.close(); await server.close(); }
})().catch(e=>{ console.error(e.message||e); process.exitCode=1; });
