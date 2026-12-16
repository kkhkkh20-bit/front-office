/* Exercise the actual built title document in empty, local-only browser contexts.
   Build with node tools/build-site.cjs first. No real game or account is loaded. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
function seed(mode){
  const loads=Number(localStorage.getItem('qcLoads')||0)+1;
  localStorage.setItem('qcLoads',String(loads));
  if(loads===1){
    localStorage.setItem('danjang-meta',JSON.stringify({active:2,slots:{2:{name:'봄 구단'}}}));
    localStorage.setItem('danjang-v4-s2','local-only');
    if(mode==='null')sessionStorage.fbBootAuto='null';
  }
  if(mode==='restricted')Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('blocked','SecurityError');}});
  // Reproduce an error after a download that took over one minute on every navigation.
  if(mode==='slow'){
    const now=Date.now.bind(Date);
    Date.now=()=>now()+loads*65000;
  }
  const timer=window.setTimeout.bind(window);
  window.setTimeout=(fn,ms,...args)=>{
    if([1200,2400,3600].includes(ms)){
      const delays=JSON.parse(localStorage.getItem('qcDelays')||'[]');
      delays.push(ms);localStorage.setItem('qcDelays',JSON.stringify(delays));
      ms=40;
    }
    return timer(fn,ms,...args);
  };
}
async function check(browser,url,release,mode){
  const phone=mode==='slow'||mode==='null'||mode==='changed';
  const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1366,height:768},
    locale:'ko-KR',isMobile:phone,hasTouch:phone});
  const errors=[],title=release.eager.find(s=>s.endsWith('.js'));
  assert.ok(title);
  let attempts=0,checks=0,working=mode==='changed',navigations=0;
  try{
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
    await page.addInitScript(seed,mode);
    await page.route('**/*',r=>{
      const u=r.request().url();
      if(!u.startsWith(url))return r.abort();
      if(u===url)navigations++;
      if(u===url+title&&!working){
        attempts++;
        // Allow a broken build to exit the loop and report the extra attempt.
        if(attempts<=4)return r.fulfill({status:404,body:'missing'});
      }
      if(u.startsWith(url+'release.json?')){
        checks++;
        return r.fulfill({json:{build:'new-'+release.build}});
      }
      if(mode==='changed'&&release.onMenu.some(k=>u.startsWith(url+k)))
        return r.fulfill({status:404,body:'old hash'});
      return r.continue();
    });
    await page.goto(url,{waitUntil:'commit'});
    if(mode==='changed'){
      await page.waitForFunction(()=>!!window.fronttimeOpen);
      const ok=page.locator('.tpn-ok:visible');
      if(await ok.count())await ok.click();
      await page.evaluate(()=>window.fronttimeOpen());
    }
    const retry=page.locator('#boot-retry');
    await retry.waitFor({state:'visible'});
    assert.equal(await page.locator('#boot-status').getAttribute('data-failed'),'1');
    assert.ok(await page.locator('#site-title').evaluate(el=>el.inert));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    const delays=await page.evaluate(()=>JSON.parse(localStorage.getItem('qcDelays')||'[]'));
    const expected=mode==='restricted'||mode==='changed'?[]:[1200,2400,3600];
    assert.deepEqual(delays,expected);
    assert.equal(attempts,mode==='changed'?0:expected.length+1);
    /* old→new (12-16 funnel): a deploy that removed the game files reloads once by itself and repeats the button; the retry shows after that */ assert.equal(navigations,expected.length+1+(mode==='changed'?1:0));
    const next=navigations+1;
    working=true;
    await Promise.all([page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),
      phone?retry.tap():retry.click()]);
    await page.waitForFunction(()=>!!window.fronttimeOpen);
    assert.equal(navigations,next);assert.equal(checks,mode==='changed'?2:0);
    assert.equal(await page.locator('#site-title [data-a="tsCont"]').getAttribute('data-v'),'2');
    assert.equal(await page.evaluate(()=>localStorage.getItem('danjang-v4-s2')),'local-only');
    if(mode!=='restricted')assert.equal(await page.evaluate(()=>sessionStorage.getItem('fbBootAuto')),null);
    assert.deepEqual(errors,[]);
    console.log('PASS',mode,navigations,'documents',attempts,'failed title requests',checks,'release lookups');
  }catch(e){throw Error(mode+' '+JSON.stringify({attempts,navigations,checks,errors})+' '+e.message);}
  finally{await context.close();}
}
(async()=>{
  const dir=path.resolve(__dirname,'../site');
  const release=JSON.parse(fs.readFileSync(path.join(dir,'release.json'),'utf8'));
  const server=await startSiteServer(dir);let browser;
  const failures=[];
  try{
    const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
    browser=await chromium.launch(exe?{executablePath:exe}:{});
    for(const mode of ['regular','slow','null','restricted','changed']){
      try{await check(browser,server.url,release,mode);}
      catch(e){console.error(e.message);failures.push(mode);}
    }
    assert.deepEqual(failures,[]);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
