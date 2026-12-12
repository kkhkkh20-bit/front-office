const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const phase=process.argv[2]||'after',out=path.join(__dirname,'../docs/claude/ui-rules-sweep-1213',phase);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(path.resolve(process.env.SW_HTML||'index.html'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*',r=>r.abort());
 await page.goto(server.url);
 await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
 if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
 await page.evaluate(()=>{
        FO_RNG = FrontOfficeCore.createSeededRandom(1212);
        DEMO.on = false; newGame(6); fdStart(); fdAdvance(false);
        let picks = 0;
        while (G.fd && !G.fd.done && picks++ < 500) fdAdvance(true);
        hireMgr(G.mmarket[0].id, 3); G.medSet = true; G.tut = { done: true, step: 99 };
        G.entryY = G.year;
        for (const t of G.teams) setEntry(t.id);
        PITCH_ENGINE = 1;
        const days = Object.keys(G.cal.sched).map(Number).filter(d => d >= G.cal.open).slice(0, 4);
        for (const day of days) {
          G.day = day;
          for (const [home, away] of G.cal.sched[day]) applyGame(day, home, away, simGame(day, home, away, false), false);
        }
        PITCH_ENGINE = 0;
        G.stops = []; G.evs = []; G.live = null; G.res = null;
        UI.title = false; UI.lrec = 'bat'; UI.stx = { y: G.year };
  medInit();
  const p=playersOf(G.user).find(p=>!p.isP);p.name='긴이름선수테스트';p.injOut=7;
  A.go('home');
 });
 for(const [width,height] of [[1366,768],[390,844]]){
  await page.setViewportSize({width,height});
  for(const [name,route,selector] of [
   ['home','home','.hw-stand'],['stats','league:rec','.stx-scroll'],['gallery','club:fans','.gal-sw'],
   ['hub','club:hub','.hub-l'],['medical','staff:med','.imt'],['market','staff:smkt','.staff-market-toolbar'],
   ['scout','staff:smkt','.staff-market-toolbar'],['analyst','staff:smkt','.staff-market-toolbar'],
   ['coach','staff:smkt','.staff-market-toolbar'],['medmarket','staff:smkt','.staff-market-toolbar'],['career','staff:smkt','.cp-career'],
   ['risk','staff:med','.md-ov'],['hospital','staff:med','.md-dept'],['doctors','staff:med','.md-staff'],['columns','league:rec','.list-sheet']]){
   if(width===390&&['risk','hospital','doctors'].includes(name))continue;
   await page.evaluate(([name,route])=>{
    closeSheets();UI.mdTab=({risk:'ov',hospital:'dept',doctors:'staff'})[name]||'inj';UI.smkK=({scout:'sc',analyst:'an',coach:'coach',medmarket:'med',career:'career'})[name]||'mgr';UI.lrec='bat';
    A.go(route);if(name==='gallery'||name==='hub')UI.it.mg_club_fans=name==='gallery'?'fans':'hub';render();
    if(name==='columns')document.querySelector('.stx-page [data-a=rcolPick]')?.click();
   },[name,route]);
   await page.waitForTimeout(400);
   if(name==='home'&&width===390)await page.evaluate(()=>document.querySelector('.hw-stand')?.scrollIntoView({block:'center'}));
   const info=await page.evaluate(selector=>{
    const el=document.querySelector(selector),r=el?.getBoundingClientRect(),d=document.documentElement;
    return {w:d.scrollWidth,h:d.scrollHeight,box:r&&[r.width,r.height,r.y].map(Math.round),title:el?'':document.body.innerText.slice(0,130),
     tabs:[...document.querySelectorAll('.ui-tabs')].map(b=>[b.className,b.clientWidth,b.scrollWidth]),
     scroll:[...document.querySelectorAll('main *')].filter(n=>/(auto|scroll)/.test(getComputedStyle(n).overflowY)&&n.scrollHeight>n.clientHeight+2).map(n=>n.className).slice(0,8)};
   },selector);
   console.log(name,width,JSON.stringify(info));
   await page.screenshot({path:path.join(out,name+'-'+width+'.png')});
   assert.ok(info.box?.[0]>0&&info.box[1]>0,name+' empty');
   assert.ok(info.w<=width&&info.h<=height,name+' document overflow');
   if(phase==='after'){
    const issues=await page.evaluate(({name,width})=>{
     const failures=[],check=(ok,msg)=>{if(!ok)failures.push(msg);};
     const root=document.querySelector('main');
     const tabs=root.querySelector('.ui-tabs');
     if(['gallery','stats','market','scout','analyst','coach','medmarket','career','risk','hospital','doctors'].includes(name)||name==='medical'&&width>700||name==='hub'&&width<700){
      check(tabs?.clientHeight>0&&tabs.querySelectorAll(':scope>button[aria-current=page]').length===1,'active tab');
      const active=tabs?.querySelector('[aria-current=page]')?.getBoundingClientRect();
      check(active&&active.left>=tabs.getBoundingClientRect().left-1&&active.right<=tabs.getBoundingClientRect().right+1,'offscreen active tab');
      for(const b of tabs?.querySelectorAll(':scope>button')||[]){
       check(b.offsetHeight>=(width<700?44:32)&&b.scrollWidth<=b.clientWidth+1,'tab '+b.textContent);
      }
     }
     for(const box of root.querySelectorAll('.ui-scroll')){
      if(!box.clientWidth)continue;
      const table=box.querySelector(':scope>table');
      if(table?.offsetWidth){
       const th=table.querySelector('thead th');
       if(th){
        const old=box.scrollTop,y=th.getBoundingClientRect().top;
        box.scrollTop+=80;
        check(getComputedStyle(th).position==='sticky'&&Math.abs(y-th.getBoundingClientRect().top)<2,'sticky '+box.className);
        box.scrollTop=old;
       }
      }
      if(width>700&&box.scrollHeight>box.clientHeight+2){
       for(let e=box.parentElement;e&&e!==root.parentElement;e=e.parentElement)
        check(!/auto|scroll/.test(getComputedStyle(e).overflowY)||e.scrollHeight<=e.clientHeight+2,'nested scroll '+e.className);
      }
     }
     if(name==='home'){
      const rows=[...root.querySelectorAll('.hw-stand tbody tr')];
      check(rows.length===G.teams.length&&rows.every(r=>r.offsetHeight>0),'all standings rows');
     }
     if(name==='stats'){
      const s=root.querySelector('.stx-scroll');
      check(s.clientHeight>120&&s.scrollHeight>s.clientHeight,'scrollable stats');
      check(s.getBoundingClientRect().bottom<=root.getBoundingClientRect().bottom+2,'stats clipped');
     }
     if(name==='gallery')check(root.querySelectorAll('.gal-list tbody tr,.gal-card').length>=20,'gallery posts');
     if(name==='hub')check(root.querySelectorAll('.hub-l .hub-it').length>0,'hub content');
     if(name==='doctors')check(root.querySelectorAll('.mdp-r').length===5,'medical staff seats');
     if(name==='columns')check(document.querySelector('dialog.list-sheet[open]')?.contains(document.activeElement),'sheet focus');
     const cell=document.createElement('div');
     cell.innerHTML='<table><tbody><tr><td><p class="small muted">계약 종류와 금액 단위를 포함한 계약 내역을 표시합니다.</p></td></tr></tbody></table>';
     markHints(cell);
     check(!cell.querySelector('.hint,.hi-i,[data-hk]'),'auto table hint');
     return failures;
    },{name,width});
    errors.push(...issues.map(x=>name+' '+width+' '+x));
   }
   if(name==='columns')await page.keyboard.press('Escape');
   if(phase==='after'&&name==='hub'&&width===390){
    await page.locator('.hub-tabs [data-v="comm"]').click();
    await page.locator('.hub-tabs [data-v="comm"][aria-current="page"]').waitFor();
    assert.ok(await page.locator('.hub-l .hub-c').count()>0);
   }
   if(phase==='after'&&name==='market'){
    await page.locator('.staff-station-tabs [data-v="career"]').click();
    await page.locator('.cp-career').waitFor();
   }
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
