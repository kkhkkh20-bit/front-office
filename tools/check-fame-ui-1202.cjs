/* Fame (명성, owner 12-02): domestic and overseas player cards show the fame chip, overseas club sheet shows club fame,
   overseas league hub shows league fame. PC 1366x768 has no page scroll; 390px has no horizontal overflow. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html')); /* index.html (bash build.sh) */
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844],[320,680]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const data=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;ovlInit();wpsMigrate();UI.title=false;
    const w=G.wps.L.filter(e=>e.lg==='MLB').sort((a,b)=>fameOfE(b)-fameOfE(a))[0];
    const p=Object.values(G.players).filter(p=>p.team===G.user&&!p.foreign).sort((a,b)=>fameOfP(b)-fameOfP(a))[0];
    return {w:w.i,wf:fameOfE(w),wl:fameIn(w,'MLB'),c:w.c,p:p.id,pf:fameOfP(p),pl:fameIn(p,'KBO')};
   });
   const fameHelp=async label=>{
    const icon=page.locator('.fame-pair .hi-i:visible').first();
    await icon.click({timeout:5000});
    const tip=page.locator('#tipb.on');
    await tip.waitFor({timeout:3000});
    const body=await tip.innerText();
    for(const lg of ['한국','미국 1부','트리플A','일본','대만'])
      assert.ok(body.includes(lg+' '),`${label} ${width} missing ${lg} in league ratings`);
    assert.ok(body.includes('35%')&&body.includes('1,000'),'transfer recognition and scale');
    const box=await tip.boundingBox();
    assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1&&box.y>=-1&&box.y+box.height<=height+1,`${label} ${width} tooltip clipped ${JSON.stringify(box)}`);
    await page.keyboard.press('Escape');
   };
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`fame-${tag}-${width}.png`)});} };
   /* Old→new: a league at the 100-point ceiling now displays 1000. */
   await page.evaluate(()=>{A.go('league:ovs');A.itab('ovlv:stand');A.itab('ovls:MLB');});
   assert.ok((await page.locator('.ovh-hd').first().innerText()).includes('리그 명성 1000'),'league fame in the hub head'); await fit('hub');
   /* overseas player sheet */
   
   if(!await page.locator('.ov-player-card').count())await page.evaluate(id=>{ const b=document.createElement('button'); b.dataset.a='ovlPlayer'; b.dataset.v=String(id); document.body.appendChild(b); b.click(); },data.w);
   await page.locator('.ov-player-card').waitFor();
   const chip=page.locator('.ov-player-card .fame-chip:visible').first(); assert.ok(await chip.count(),'overseas fame chip visible'); assert.equal(await chip.getAttribute('data-fame'),String(data.wf),'overseas fame chip'); assert.equal(await page.locator('.ov-player-card .fame-chip[data-scope=local]:visible').first().getAttribute('data-fame'),String(data.wl)); await fit('ovplayer'); await fameHelp('overseas'); if(process.env.SHOT&&width>=1100)await page.locator('.ov-player-card .pf-fmcard').first().screenshot({path:path.join(process.env.SHOT,`fame-ovhero-${width}.png`)}); console.log(width,'ovcareer',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('.ov-player-card .pf-career')].map(x=>[x.offsetParent!==null,x.getBoundingClientRect().height,x.innerText.slice(0,80)]))));
   await page.evaluate(()=>{ const s=document.querySelector('.ov-player-card .pf-insights'); if(s)s.scrollIntoView(); });
   if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,`fame-ovwill-${width}.png`)});
   const will=await page.locator('.ov-will').count()?await page.locator('.ov-will').innerText():'';
   /* overseas club sheet */
   await page.evaluate(v=>{ const b=document.createElement('button'); b.dataset.a='ovlClub'; b.dataset.v=v; document.body.appendChild(b); b.click(); },'MLB:'+data.c);
   await page.locator('.ov-club-card').waitFor(); assert.ok((await page.locator('.ov-club-card').innerText()).includes('구단 명성'),'club fame'); await fit('ovclub');
   /* domestic player card */
   for(let i=0;i<4&&await page.locator('.scrim, .sheet, [data-a="clubBack"]:visible').count();i++){ /* 12-03: the overseas club is a page now (Esc = ‹ 이전 back to the player card), not a sheet */ await page.keyboard.press('Escape'); await page.evaluate(()=>{ const x=document.querySelector('[data-a="closeSheet"]'); if(x)x.click(); }); await page.waitForTimeout(150); }
   // The club page retains keyboard focus on desktop. Use the actual player action after leaving the club.
   await page.evaluate(id=>{closeSheets();A.tab('home');A.player(String(id));},data.p);
   await page.locator('.fame-chip:visible').first().waitFor();
   await page.waitForTimeout(300);
   const dchip=page.locator('.fame-chip:visible').first(); assert.ok(await dchip.count(),'domestic fame chip visible'); assert.equal(await dchip.getAttribute('data-fame'),String(data.pf),'domestic fame chip'); assert.equal(await page.locator('.fame-chip[data-scope=local]:visible').first().getAttribute('data-fame'),String(data.pl)); await fit('player'); await fameHelp('domestic'); if(process.env.SHOT&&width>=1100)await page.locator('.pf-fmcard').first().screenshot({path:path.join(process.env.SHOT,`fame-hero-${width}.png`)}); console.log(width,'career',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('.pf-career')].map(x=>[x.offsetParent!==null,x.getBoundingClientRect().height,x.innerText.slice(0,80)]))));
   assert.deepEqual(errors,[],`${width}: page errors`);
   console.log(width,'ok',JSON.stringify({wf:data.wf,pf:data.pf,will:will.slice(0,120)}));
   await context.close();
  }
  console.log('PASS fame UI');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
