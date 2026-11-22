// Actual browser/local save path; all external/API traffic stays mocked locally.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const width of [1366,390]){const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage(),errors=[],calls=[];let gis=0;
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const request=route.request(),url=new URL(request.url());
    if(url.origin===new URL(server.url).origin&&url.pathname==='/')return route.continue();
    if(url.hostname==='accounts.google.com')gis++;
    if(url.pathname.startsWith('/api/')){calls.push(request.method()+' '+url.pathname);return route.fulfill({status:url.pathname==='/api/v1/auth/google'?200:503,contentType:'application/json',body:url.pathname==='/api/v1/auth/google'?' {"ok":true,"enabled":false}':'{"ok":false,"error":"not_configured"}'});}
    return route.fulfill({status:204,body:''});
  });
  const ready=()=>page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
  await page.goto(server.url);await ready();
  await page.evaluate(()=>ulNet().enqueue({key:'offline-guest-before-reload',rank:1}));
  const saved=await page.evaluate(async()=>{DEMO.on=false;newGame(6);G.tut={done:true,step:99};G.medSet=true;UI.title=false;CUR_SLOT=1;SLOT_REV=0;SLOT_NEW=true;G.day+=3;const ok=await saveCurrentConfirmed();return {ok,day:G.day,wid:G.wid,body:sbGet(1)};});
  assert.ok(saved.ok&&saved.body,'guest save did not persist');
  await page.reload();await ready();await page.locator('[data-a="tsCont"]').click();
  assert.deepEqual(await page.evaluate(()=>({day:G.day,wid:G.wid,body:sbGet(1)})),{day:saved.day,wid:saved.wid,body:saved.body});
  assert.equal(await page.evaluate(()=>GAUTH.busy),false,'guest continuation opened a login prompt');
  await page.evaluate(()=>A.accountOpen());await page.locator('[data-a="accountGoogle"]').click();
  await page.waitForFunction(()=>!GAUTH.busy&&/준비 중/.test(GAUTH.msg));
  assert.equal(await page.evaluate(()=>sbGet(1)),saved.body,'disabled login changed the guest save');
  assert.equal(await page.evaluate(()=>ulNet().player()),null);
  assert.equal(gis,0,'disabled login fetched Google');
  assert.ok(!calls.some(x=>/\/auth\/google\/(nonce|login)$/.test(x)||/^POST .*\/player$/.test(x)),'disabled login made an identity write');
  const adopted=await page.evaluate(async()=>{const sent=[],N=FrontOfficeCore.netCreate({storage:localStorage,retries:0,fetch:async(url,options)=>{if(url.endsWith('/player'))return new Response(JSON.stringify({token:'mock-local-guest',player:{id:'mock-local-guest'}}),{status:201});sent.push(JSON.parse(options.body));return new Response('{"ok":true}',{status:200});}});await N.ensurePlayer('검증');await N.flush();return {sent,left:N.queue().length};});
  assert.deepEqual(adopted,{sent:[{key:'offline-guest-before-reload',rank:1}],left:0},'compiled guest queue was orphaned by reload');
  assert.deepEqual(errors,[]);console.log('PASS '+width+'px disabled Google: guest save/reload/continue preserved; no GIS, identity write or login prompt; reloaded guest queue adopted by its own local mock player');await context.close();
}
}finally{await browser?.close();await server.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
