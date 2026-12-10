// Actual UI, mocked GIS/API only. No remote OAuth or public server writes.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const width of [1366,390])for(const mode of ['disabled','old-server','cancel','guest-cancel','guest-queue-cancel','gis-fail','nonce-switch','error','success','rerender'].filter(x=>!process.env.GOOGLE_UI_CASE||x===process.env.GOOGLE_UI_CASE)){
  const p=await browser.newPage({viewport:{width,height:width===390?844:768}}),errors=[],calls=[];let gisRequests=0;
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(guest=>{localStorage.setItem('account-ui-local-save','unchanged');if(!guest){localStorage.setItem('fo-net-v1-token','mock-A');localStorage.setItem('fo-net-v1-player',JSON.stringify({id:'A',nickname:'검증단장'}));}},mode==='guest-cancel'||mode==='guest-queue-cancel');
  await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
  await p.route('https://accounts.google.com/gsi/client',r=>{gisRequests++;if(mode==='gis-fail')return r.abort();return r.fulfill({contentType:'text/javascript',body:`window.google={accounts:{id:{initialize(o){window.mockGisOptions=o;},renderButton(host){const b=document.createElement('button');b.id='mock-google-button';b.textContent='Google continue';b.onclick=()=>window.mockGisOptions.callback({credential:'mock-credential'});host.appendChild(b);},cancel(){}}}};`});});
  await p.route('**/api/**',async r=>{const q=r.request(),u=new URL(q.url()).pathname;calls.push(q.method()+' '+u);let status=200,data={ok:true};
    if(u==='/api/v1/auth/google'){status=mode==='old-server'?404:200;data={ok:true,enabled:mode!=='disabled'&&mode!=='old-server',...(mode!=='disabled'&&mode!=='old-server'?{client_id:'mock-client.apps.googleusercontent.com'}:{})};}
    else if(u==='/api/v1/auth/google/nonce'){assert.equal(q.headers().authorization,'Bearer mock-A');data={ok:true,nonce:'a'.repeat(64),expiresAt:Date.now()+300000};if(mode==='nonce-switch')await p.evaluate(()=>{ulNet().setAccount({id:'B'},'mock-B');dispatchEvent(new StorageEvent('storage',{key:FrontOfficeCore.NET_TOKEN}));});}
    else if(u==='/api/v1/auth/google/login'){assert.equal(q.headers().authorization,'Bearer mock-A');assert.deepEqual(q.postDataJSON(),{credential:'mock-credential'});status=mode==='error'?401:200;data=status===200?{ok:true,player:{id:'B',nickname:'연결단장'},token:'mock-B',switched:true,linked:true}:{ok:false,error:'bad_credential'};}
    else if(u==='/api/v1/player')data={ok:true,player:{id:'A',nickname:'게스트단장'},token:'mock-A'};
    else if(u==='/api/v1/ladder/result'&&mode==='guest-queue-cancel'){assert.equal(q.headers().authorization,'Bearer mock-A');assert.deepEqual(q.postDataJSON(),{key:'guest-cancel-result',rank:1});}
    else if(u==='/api/v1/saves')data={ok:true,slots:[]};
    else if(u.startsWith('/api/cup'))status=404;
    await r.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  });
  await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);assert.equal(gisRequests,0,'GIS loaded without an explicit click');
  if(mode==='guest-queue-cancel')await p.evaluate(()=>ulNet().enqueue({key:'guest-cancel-result',rank:1}));
  await p.locator('[data-a="tsGo"][data-v="slots"]').click();await p.locator('[data-a="accountGoogle"]').first().click(); /* owner 12-10: account moved from the title menu into 불러오기 */
  if(mode==='disabled'||mode==='old-server'){await p.waitForFunction(()=>!GAUTH.busy&&/준비 중/.test(GAUTH.msg));assert.equal(gisRequests,0);assert.ok(!calls.some(x=>x.endsWith('/player')));}
  else if(mode==='gis-fail'||mode==='nonce-switch'){await p.waitForFunction(()=>!GAUTH.busy);assert.ok(!calls.some(x=>x.endsWith('/google/login')));if(mode==='nonce-switch')assert.equal(gisRequests,0);}
  else{await p.locator('#mock-google-button').waitFor();assert.equal(await p.evaluate(()=>mockGisOptions.nonce),'a'.repeat(64));
    if(mode.endsWith('cancel')){await p.locator('[data-a="accountCancel"]').click();await p.evaluate(()=>mockGisOptions.callback({credential:'mock-credential'}));assert.ok(!calls.some(x=>x.endsWith('/google/login')),'stale GIS callback signed in after cancel');}
    else{if(mode==='rerender'){await p.evaluate(()=>render());await p.locator('#mock-google-button').waitFor({timeout:1000});}await p.locator('#mock-google-button').click();await p.waitForFunction(()=>!GAUTH.busy);}
  }
  const expected=mode==='success'||mode==='rerender'||mode==='nonce-switch'?'B':mode==='guest-cancel'?null:'A';assert.equal(await p.evaluate(()=>ulNet().player()?.id||null),expected,'current account changed on cancellation/failure');assert.equal(await p.evaluate(()=>localStorage.getItem('account-ui-local-save')),'unchanged');
  if(mode==='guest-queue-cancel'){assert.equal(await p.evaluate(()=>clLs(GAUTH_LINK)),null,'canceled Google identity was adopted');assert.equal(await p.evaluate(()=>clOn()),false);await p.evaluate(()=>ulNet().flush());assert.equal(await p.evaluate(()=>ulNet().queue().length),0,'cancel orphaned the guest results');assert.equal(calls.filter(x=>x==='POST /api/v1/ladder/result').length,1);}
  assert.equal(calls.filter(x=>/^PUT .*\/saves\//.test(x)).length,0,'sign-in uploaded without an explicit save choice');
  if(mode==='success'||mode==='rerender'){assert.equal(await p.evaluate(()=>clOn()),false);await p.locator('[data-a="clChoice"][data-v="local"]').waitFor();await p.locator('[data-a="clChoice"][data-v="local"]').click();await p.waitForFunction(()=>clOn());assert.equal(await p.evaluate(()=>ulNet().queue().length),0);}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');assert.deepEqual(errors,[]);console.log('PASS '+width+'px '+mode+'; guest data retained, no implicit upload');await p.close();
}
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
