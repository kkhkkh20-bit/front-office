/* Hold back a real portrait while reading a player report or editing a contract. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');

async function profile(page,url,width,mode){
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,url);
  const thumb=await page.evaluate(()=>new URL(PORTRAITS27.pro.small[0],location.href).pathname);
  let release,hits=0;
  const delayed=new Promise(r=>{release=r;});
  await page.route('**'+thumb+'*',async route=>{hits++;await delayed;await route.continue();});
  try{
    const id=await page.evaluate(mode=>{
      DEMO.on=false;
      withRng(121495,()=>{buildWorld({lite:true});claimTeam(6);});
      G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
      const p=domestic(G.user).find(q=>!q.prospect&&!q.fdPool&&!q.isP&&(mode==='report'||canExtend(q)));
      face6Idx(p);const key=PORTRAITS27.pro.offset;
      G.f6[p.id]=key;G.f6r[G.user+':'+key]=p.id;
      UI.title=false;A.go('home');A.player(p.id);
      if(mode==='report')A.ptab('abil');
      else A.ngtOpen('ext:'+p.id);
      return p.id;
    },mode);
    await page.waitForFunction(()=>F6IMG['portrait27-small:pro:0']&&!F6IMG['portrait27-small:pro:0'].ok&&
      Object.entries(F6IMG).every(([k,im])=>k==='portrait27-small:pro:0'||im.ok||im.bad)&&!_faceRfT);
    assert.equal(hits,1);
    if(mode!=='report'){
      const cash=page.locator('#sheet .ng-cash summary');
      const button=mode==='cash'?cash:page.locator('#sheet [data-money="ngt:annual"]');
      if(mode==='cash')await cash.click();
      else await button.fill('34.21');
      await button.focus();
      await button.evaluate(el=>{
        const sheet=el.closest('.ngt'),img=sheet.querySelector('.ng-h img[data-face-view]');
        if(!img)throw Error('negotiator portrait binding');
        if(!el.matches(':focus'))throw Error('negotiation input focus');
        if(el.tagName==='SUMMARY'&&!el.parentElement.open)throw Error('cash flow not opened');
        if(el.tagName==='INPUT')el.setSelectionRange(2,4);
        const scroll=[...document.querySelectorAll('#sheet,#sheet *')].filter(e=>e.scrollTop||e.scrollLeft).map(e=>[e,e.scrollTop,e.scrollLeft]);
        const state=window._contractCheck={el,sheet,img,src:img.getAttribute('src'),scroll,save:JSON.stringify(G),rng:FO_RNG,calls:0};
        FO_RNG=()=>{state.calls++;return (state.rng||Math.random)();};
      });
      release();
      await page.waitForFunction(()=>F6IMG['portrait27-small:pro:0']?.ok&&!_faceRfT&&
        Object.values(F6IMG).every(im=>im.ok||im.bad));
      await page.waitForFunction(id=>{
        const img=document.querySelector('#sheet .ng-h img.av');
        const src=faceSVG(G.players[id]);
        return img?.complete&&img.naturalWidth>0&&src!==F6WAIT&&img.getAttribute('src')===src&&src!==_contractCheck.src;
      },id);
      const result=await page.evaluate(({mode,id})=>{
        const z=_contractCheck;
        FO_RNG=z.rng;
        return {same:z.sheet.isConnected,image:z.img.isConnected,focus:document.activeElement===z.el,
          scroll:z.scroll.every(([el,t,l])=>el.isConnected&&el.scrollTop===t&&el.scrollLeft===l),
          state:mode==='cash'?!!document.querySelector('#sheet .ng-cash')?.open:z.el.value==='34.21'&&z.el.selectionStart===2&&z.el.selectionEnd===4,
          save:z.save===JSON.stringify(G),rng:z.calls,subject:UI.ngt?.id===id};
      },{mode,id});
      console.log(width,mode,JSON.stringify(result));
      assert.deepEqual(result,{same:true,image:true,focus:true,scroll:true,state:true,save:true,rng:0,subject:true});
      assert.deepEqual(errors,[]);
      return;
    }
    // The desktop overview has a dedicated compare control instead of the mobile disclosure.
    const compact=width<1100;
    const control=page.locator(compact?'#sheet .pf-screen .pf-more>summary':'#sheet .pf-screen [data-a="pcmpTg"]:visible').first();
    if(compact)await control.click();
    await control.focus();
    await control.evaluate((button,compact)=>{
      const details=button.closest('.pf-more,.pf-screen');
      if(compact&&!details.open)throw Error('report did not expand');
      if(document.activeElement!==button)throw Error('profile control was not focused');
      const scroll=[...document.querySelectorAll('#sheet,#sheet *')].filter(e=>e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY));
      const sc=scroll.find(el=>el.contains(details))||scroll[0];
      if(sc)sc.scrollTop=Math.max(1,Math.min(sc.scrollHeight-sc.clientHeight,60));
    },compact);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await control.evaluate((button,compact)=>{
      const details=button.closest('.pf-more,.pf-screen'),image=document.querySelector('#sheet .pf-screen img.av.big[data-face-view]');
      if(!image)throw Error('player portrait binding');
      const scroll=[...document.querySelectorAll('#sheet,#sheet *')].filter(e=>e.scrollTop||e.scrollLeft).map(el=>[el,el.scrollTop,el.scrollLeft]);
      window._profileCheck={details,compact,image,src:image.getAttribute('src'),focus:button,scroll,save:JSON.stringify(G),rng:FO_RNG,calls:0};
      FO_RNG=()=>{_profileCheck.calls++;return (_profileCheck.rng||Math.random)();};
    },compact);
    release();
    await page.waitForFunction(()=>F6IMG['portrait27-small:pro:0']?.ok&&!_faceRfT&&
      Object.values(F6IMG).every(im=>im.ok||im.bad));
    await page.waitForFunction(id=>{
      const img=document.querySelector('#sheet .pf-screen img.av.big');
      const src=faceBust(faceSVG(G.players[id]));
      return img?.complete&&img.naturalWidth>0&&src!==F6WAIT&&img.getAttribute('src')===src&&src!==_profileCheck.src;
    },id);
    const result=await page.evaluate(id=>{
      const z=_profileCheck;
      FO_RNG=z.rng;
      return {same:document.querySelector(z.compact?'#sheet .pf-more':'#sheet .pf-screen')===z.details,open:z.compact?z.details.open:z.details.isConnected,
        image:z.image===document.querySelector('#sheet .pf-screen img.av.big'),
        focus:z.focus.isConnected&&z.focus===document.activeElement,
        scroll:z.scroll.every(([el,y,x])=>el.isConnected&&el.scrollTop===y&&el.scrollLeft===x),
        save:z.save===JSON.stringify(G),rng:z.calls,subject:UI.sheet===id,scrollers:z.scroll.length};
    },id);
    console.log(width,JSON.stringify(result));
    const {scrollers,...checks}=result;
    if(width===390)assert.ok(scrollers>0,'phone report actually scrolled');
    assert.deepEqual(checks,{same:true,open:true,image:true,focus:true,scroll:true,save:true,rng:0,subject:true});
    assert.deepEqual(errors,[]);
  }finally{release();}
}
(async()=>{
  const server=await startSiteServer(path.resolve(__dirname,'../site'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [390,768,1366])for(const mode of ['cash','input','report']){
      const page=await browser.newPage({viewport:{width,height:width===390?844:width===768?1024:768},isMobile:width<1100,hasTouch:width<1100});
      try{await profile(page,server.url,width,mode);}finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
