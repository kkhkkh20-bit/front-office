/* player-talk 12-15: 만나기 menu on the player profile at 1366x768 and 390x844. SHOT=<dir> writes screenshots. Needs index.html (bash build.sh). */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const phone=width===390;
      const context=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:process.env.SHOT?2:1});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const shot=async n=>{ if(!process.env.SHOT)return; fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)}); };
      const fit=async n=>{ const f=await page.evaluate(()=>{ const d=document.documentElement; return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight}; });
        assert.ok(f.w<=f.cw+1,n+' horizontal overflow '+JSON.stringify(f)); if(!phone)assert.ok(f.h<=f.ch+1,n+' page scroll on PC '+JSON.stringify(f)); };
      const pid=await page.evaluate(()=>{ DEMO.on=false; newGame(6); G.cfg=G.cfg||{}; G.cfg.edrAck=true; G.tut={done:true,step:99}; G.medSet=true; UI.title=false; personalState().cash=50; render();
        const p=domestic(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>b.name.length-a.name.length)[0]; A.player(p.id); return p.id; });
      const btn=page.locator('.pl-talk>.mmenu-b:visible'); await btn.waitFor();
      await fit('profile'); await shot('profile');
      await btn.click(); await page.locator('.pl-talk .mmenu-p:not([hidden]):visible').waitFor();
      assert.ok(await page.locator('.pl-talk .mmenu-i:visible').count()>=2,'menu items');
      await fit('menu'); await shot('menu');
      await page.locator('.pl-talk .mmenu-i[data-v^="meal:"]:visible').click();
      await page.locator('.pl-talk-note').first().waitFor({state:'attached'});
      const r=await page.evaluate(id=>({last:G.personal.last.meal===G.day,note:document.querySelector('.pl-talk-note').textContent,t:UI.personalTarget===id}),pid);
      assert.ok(r.last&&r.t,'meal ran: '+JSON.stringify(r));
      await btn.click(); await page.locator('.pl-talk .mmenu-p:not([hidden]):visible').waitFor();
      assert.ok(await page.locator('.pl-talk .mmenu-i.act-off[data-v^="meal:"]:visible').count()===1,'meal now on cooldown');
      await fit('after'); await shot('after');
      assert.deepEqual(errors,[],'page errors');
      console.log(width,'ok',r.note);
      await context.close();
    }
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
