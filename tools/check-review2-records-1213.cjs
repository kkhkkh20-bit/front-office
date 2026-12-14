/* [review2-rec 12-13] Exercise real editor controls, a scheduled game, restore storage and split-site CSS. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright');
const {buildSite}=require('./build-site.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const shots=process.env.SHOT||path.resolve('artifacts/review2-records');
(async()=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'review2-records-'));
  let server,browser;
  try{
    fs.mkdirSync(shots,{recursive:true});
    buildSite({root:path.resolve(__dirname,'..'),out});
    server=await startSiteServer(out);
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()===404&&r.url().includes('/images/'))errors.push(r.url());});
    await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url); await page.evaluate(()=>window.fronttimeOpen());
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
    const initial=await page.evaluate(()=>{
      FO_RNG=FrontOfficeCore.createSeededRandom(1213);
      DEMO.on=false; newGame(6); fdStart(); fdAdvance(false);
      let picks=0; while(G.fd&&!G.fd.done&&picks++<500)fdAdvance(true);
      hireMgr(G.mmarket[0].id,3); G.medSet=true; G.tut={done:true,step:99}; G.entryY=G.year;
      G.day=Object.keys(G.cal.sched).map(Number).find(d=>d>=G.cal.open&&G.cal.sched[d].some(pair=>pair.includes(G.user)));
      for(const t of G.teams)setEntry(t.id);
      G.cfg={...G.cfg,hard:false,edrAck:true}; G.stops=[];G.evs=[];G.live=null;G.res=null;
      UI.title=false; A.go('roster');render();
      const p=Object.values(depth(G.user).ln).find(p=>!p.foreign&&p.age>21);
      A.edrPP(p.id);
      return {id:p.id,name:p.name,age:p.age,day:G.day,pa:seasonTotalT(p,G.year,'1군',G.user)?.pa||0};
    });
    const click=sel=>page.locator('#edr-pp '+sel).click({timeout:7000});
    await click('[data-a=ppPreset][data-v=young]');
    // Immediate preset → explicit review. A preview must leave the player's age intact.
    assert.equal(await page.evaluate(id=>G.players[id].age,initial.id),initial.age);
    await click('[data-a=ppConfirm]');
    const edited=await page.evaluate(id=>G.players[id].age,initial.id);
    assert.equal(edited,21);
    await click('.x[data-a=ppClose]');
    const play=await page.evaluate(id=>{
      const d=G.day,[h,a]=G.cal.sched[d].find(pair=>pair.includes(G.user));
      applyGame(d,h,a,simGame(d,h,a,false),false);
      G.day++; render(); A.edrPP(id);
      const p=G.players[id];
      return {hist:p.hist,gl:p.gl,pa:seasonTotalT(p,G.year,'1군',G.user)?.pa||0};
    },initial.id);
    assert.ok(play.pa>initial.pa,'edited player appeared');
    await click('[data-a=ppRevert]');
    const undo=await page.evaluate(id=>{
      const p=G.players[id];
      return {age:p.age,hist:p.hist,gl:p.gl,pa:seasonTotalT(p,G.year,'1군',G.user)?.pa||0};
    },initial.id);
    console.log('[review2-rec 12-13] X1',initial,{edited,gamePA:play.pa,undoPA:undo.pa,undoAge:undo.age});
    for(const [width,height] of [[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      await page.locator('#edr-pp [data-a=ppRevert]').waitFor();
      await page.screenshot({path:path.join(shots,'undo-'+width+'.png')});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(innerWidth<1000||document.documentElement.scrollHeight<=innerHeight)));
    }
    await click('.x[data-a=ppClose]');
    await page.setViewportSize({width:1366,height:768});
    const bg=await page.evaluate(async()=>{
      const box=document.createElement('div');document.body.appendChild(box);
      box.innerHTML=ggField({y:G.year,gg:{}})+psBracket();
      const urls=['.ggf','.bk'].map(k=>getComputedStyle(box.querySelector(k)).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]);
      const results=await Promise.all(urls.map(async url=>[url,url&&(await fetch(url)).status]));
      box.remove();return results;
    });
    console.log('P1',bg);
    const restore=await page.evaluate(async()=>{
      await sbSettle(curSlot()); while(_rpBusy)await new Promise(r=>setTimeout(r,25));
      localStorage.removeItem(RP_LIST);localStorage.setItem(RP_CFG,'key');
      G.day+=2;const before=G.day;
      const pending=saveStoreAsync();G.day++;await pending;
      while(_rpBusy)await new Promise(r=>setTimeout(r,25));
      const x=rpOf(curSlot())[0], {g}=await rpGame(x.k);
      return {before,listed:x.day,packed:g.day,date:x.date,actual:dstr(g.day)};
    });
    console.log('P3',restore);
    assert.equal(undo.age,initial.age);assert.equal(undo.pa,play.pa);
    assert.deepEqual(undo.hist,play.hist);assert.deepEqual(undo.gl,play.gl);
    assert.ok(bg.every(([,status])=>status===200));
    assert.equal(restore.before,restore.packed);assert.equal(restore.listed,restore.packed);
    assert.equal(restore.date,restore.actual);assert.deepEqual(errors,[]);
    const slotSafe=await page.evaluate(id=>{
      const slot=curSlot(), p=G.players[id];
      if(!edrPreset(id,'young').ok||!edrUndoList().length)return false;
      const previous=CUR_SLOT;
      try{
        CUR_SLOT=SLOT_IDS.find(n=>n!==slot);
        return !!CUR_SLOT&&!edrUndoList().length&&!!edrUndoLast().err&&p.age===21;
      }finally{CUR_SLOT=previous;}
    },initial.id);
    assert.ok(slotSafe,'switching slots clears the stack even if the game object is reused');
    console.log('PASS [review2-rec 12-13]');
  }finally{await browser?.close();await server?.close();fs.rmSync(out,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
