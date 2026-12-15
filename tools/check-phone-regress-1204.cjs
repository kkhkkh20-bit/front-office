/* Phone regression click-through (owner 12-04 "오류 위주로 빨리 잡자"). Worlds: may (in season), fa (11/20, FA market open), pre (2/10, camp).
   Sizes: 390x844 and 384x798 with touch (tap), plus 1366x768 (click) for may and fa. For every side-menu section:
   - tap every shell tab and its pages (second row on touch, ▾ menu on desktop): the screen must change (or the item was already current)
   - tap every phone jump chip: its card comes into view
   - in-card controls (.in-ctl chips/selects): choosing another option changes the screen
   - first player row opens the player card; the back button returns to the same screen
   - the main list scrolls on a real swipe (phone) / wheel (PC); the inbox list scrolls
   - no page error, no horizontal overflow; render() does not change the save.
   Usage: WORLD=may|fa|pre (default: all) SIZES=390,384,1366 node tools/check-phone-regress-1204.cjs */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const WORLDS=(process.env.WORLD||'may,fa,pre').split(','),SIZES=(process.env.SIZES||'390,384,1366').split(',').map(Number);
const DIM={390:[390,844],384:[384,798],1366:[1366,768]};
const SETUP={
 may:()=>{G.day=KD(5,10);},
 fa:()=>{G.day=KD(11,20); /* G.last stays the world's real last season (a hand-made one without fins broke the 결산 page in the fixture) */const ps=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign).slice(0,30);
  ps.forEach(p=>{p.faFrom=p.team;p.team=null;p.faGrade='B';p.faPrevSal=100;p.ask={annual:300,years:3};p.ask0=300;});
  G.fa={pool:ps.map(p=>p.id),offers:{},ai:{},results:[],outN:{},cap:3,y0:G.year,open:true,closed:false,openDay:G.day-3,neg:{},mk:{}};},
 pre:()=>{G.day=KD(2,10);}};
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'phreg-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0,checks=0;const seen=new Set();const bad=m=>{if(seen.has(m))return;seen.add(m);fails++;console.error('FAIL '+m);};
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const world of WORLDS)for(const size of SIZES){ if(size===1366&&world==='pre')continue;
  const [width,height]=DIM[size],touch=width<768,t0=Date.now();
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  let curK='';page.on('pageerror',e=>errors.push(e.message+' [at '+curK+'] '+String(e.stack||'').split(String.fromCharCode(10)).slice(1,3).join(' ').replace(/s+/g,' ').slice(0,200)));await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(w=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;(new Function(w))();render();},'('+SETUP[world]+')()');
  const tag=world+' '+width;
  if(process.env.DEBUG)await page.evaluate(()=>{window.__cl=[];document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-a]');window.__cl.push([(t&&t.dataset.a+':'+t.dataset.v)||e.target.tagName,e.clientX|0,e.clientY|0]);setTimeout(()=>window.__cl.push(['after',e.defaultPrevented,UI.tab,JSON.stringify(UI.sub)]),0);},true);});
  /* elements are found again before every tap (the shell row is redrawn after renders, so a remembered node or marker goes stale) */
  const vis=sel=>page.locator(sel+' >> visible=true');
  const settle=async()=>{let a=await page.evaluate(()=>UI._rN);for(let i=0;i<8;i++){await page.waitForTimeout(110);const b=await page.evaluate(()=>UI._rN);if(b===a)return;a=b;}}; /* wait out late re-renders (photos, meta) so a tap does not land on a row being replaced */
  await page.evaluate(()=>{window.__clicks=0;document.addEventListener('click',()=>{window.__clicks++;},true);});
  /* A touch tap that lands while the browser is still finishing a fling or replacing the node only stops the fling and makes no click at all
     (real browser behaviour; a person taps again). Retry once in that case only; a tap that clicks and does nothing still fails below. */
  const tap=async(sel,n,what)=>{await settle();const l=vis(sel).nth(n);try{ for(let t=0;t<3;t++){ const c0=await page.evaluate(()=>window.__clicks);if(touch)await l.tap({timeout:t?2500:4000});else await l.click({timeout:4000});await page.waitForTimeout(60);if(!touch||await page.evaluate(c=>window.__clicks>c,c0))break;await page.waitForTimeout(400); } }catch(e){bad(tag+' '+what+': cannot be tapped ('+e.message.split(String.fromCharCode(10))[0].slice(0,60)+' / '+[...new Set(e.message.split(String.fromCharCode(10)).filter(l=>/intercept|stable|visible|outside|detached|scroll/.test(l)).map(l=>l.trim().slice(0,90)))].slice(-2).join(' / ')+')');return false;}await page.waitForTimeout(90);return true;};
  const sig=()=>page.evaluate(()=>{const m=document.querySelector('#app main.content'),s=document.querySelector('.ws-stack');const h=m?m.innerHTML:'';let x=0;for(let i=0;i<h.length;i+=7)x=(x*31+h.charCodeAt(i))|0;return [UI.tab,JSON.stringify(UI.sub||{}),JSON.stringify(UI.it||{}),h.length,x,s?s.scrollTop:0,UI.sheet,document.querySelectorAll('.sec-menu>button').length,[...document.querySelectorAll('.fm-sub button.on,nav.sec-row>button.on')].map(b=>b.textContent).join('/')].join('|');});
  const overflow=async where=>{const o=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>1)bad(tag+' '+where+': horizontal overflow '+o+'px');};
  const labels=sel=>page.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&!e.disabled).map(e=>({t:e.textContent.replace(/\s+/g,' ').trim().slice(0,24),on:e.classList.contains('on')||e.getAttribute('aria-current')==='true'||e.getAttribute('aria-pressed')==='true',a:e.dataset.a,v:e.dataset.v,dd:!!e.querySelector('.sec-dd')})),sel);
  const ROW='.fm-sub nav.subtabs:not(.pf-subtabs)>button,main.content nav.sec-row>button';
  const side=(await page.evaluate(()=>FM_SIDE.flat().map(x=>x[0]))).filter(k=>!process.env.ONLY||process.env.ONLY.split(',').some(o=>k.includes(o)));
  const open=k=>page.evaluate(k=>{closeSheets();UI.clubInspect=null;UI.clubExt=null;const [a,t,s]=k.split(':');if(a==='go')A.go(t+':'+s);else A.tab(t);},k);
  const closeMenu=()=>page.evaluate(()=>typeof secMenuClose==='function'&&secMenuClose());
  for(const k of side){ curK=k;
   await open(k);await page.waitForTimeout(120);await overflow(k);
   /* shell tabs and their ▾ menus */
   const row=await labels(ROW);
   for(let i=0;i<row.length;i++){ const b=await sig();await tap(ROW,i,k+' tab '+row[i].t);checks++; /* a folder tab may open its ▾ menu (that counts as a change) */
    if(row[i].a==='edrRosTog'){
     // Editing opens a separate acknowledgement, outside main. Dismiss it
     // without enabling edits before testing the normal player-card route.
     const dismiss='#edr-menu[role="dialog"] .edr-dd-ack [data-a="edrMenuClose"]';
     if(await vis(dismiss).count()!==1)bad(tag+' '+k+' missing roster editor notice');
     else await tap(dismiss,0,k+' close editor notice');
     if(await page.evaluate(()=>!!(UI.edrMenu||edrAcked()||edrRosOn()||document.querySelector('#edr-menu'))))bad(tag+' '+k+' roster notice did not cancel');
     await overflow(k+' editor notice');continue;
    }
    const a1=await sig();await closeMenu();
    if(!row[i].on&&a1===b)bad(tag+' '+k+' tab "'+row[i].t+'": nothing changed'+(process.env.DEBUG?' '+b+' '+JSON.stringify(await page.evaluate(()=>window.__cl.slice(-4))):''));
    await overflow(k+' tab '+row[i].t);
    if(row[i].dd&&touch){
     // Touch devices hide the arrow. Check the actual member buttons.
     const child='nav.sec-row2>button[data-a="secgo"]',items=await labels(child);
     // The small layout has no player promotion page. The income
     // folder links directly to sponsorship, its only destination.
     if(k==='go:club:fin'&&row[i].t==='수입원'){
      if(items.length||!await page.evaluate(()=>UI.tab==='club'&&curSub('club')==='spon'))bad(tag+' income folder did not open sponsorship');
     }else if(items.length<2)bad(tag+' '+k+' no second row for '+row[i].t);
     for(const it of items){
      const current=await labels(child),j=current.findIndex(x=>x.v===it.v);
      if(j<0){bad(tag+' '+k+' missing member '+it.t+' of '+row[i].t);continue;}
      const b2=await sig();await tap(child,j,k+' '+row[i].t+' › '+it.t);checks++;
      if(!current[j].on&&(await sig())===b2)bad(tag+' '+k+' member "'+it.t+'": nothing changed');
      await overflow(k+' › '+it.t);
     }
    }else if(row[i].dd){ const DD=ROW.split(',').map(x=>x+' .sec-dd').join(',');const ddn=(await labels(ROW)).slice(0,i).filter(x=>x.dd).length;
     await tap(DD,ddn,k+' ▾ of '+row[i].t);const items=await labels('.sec-menu>button');if(!items.length)bad(tag+' '+k+' empty menu for '+row[i].t);
     for(let j=0;j<items.length;j++){ if(j){await tap(DD,ddn,k+' ▾ of '+row[i].t);}
      const b2=await sig();await tap('.sec-menu>button',j,k+' ▾ '+row[i].t+' › '+items[j].t);checks++;
      if(!items[j].on&&(await sig())===b2)bad(tag+' '+k+' ▾ '+row[i].t+' › "'+items[j].t+'": nothing changed');
      await overflow(k+' ▾ '+items[j].t);}
     await closeMenu(); } }
   await open(k);await page.waitForTimeout(100);
   /* jump chips (phone) */
   const chips=await labels('.stk-jump>button');
   for(let c=0;c<chips.length;c++){ await tap('.stk-jump>button',c,k+' jump chip '+chips[c].t);await page.waitForTimeout(220);checks++;
    const r=await page.evaluate(t=>{const d=document.querySelector('.ws-stack');if(!d)return {ok:true};const dr=d.getBoundingClientRect();
     const P=[...d.children].find(p=>{const h=p.querySelector('h2,h3,.sec,.eyebrow,summary');return h&&h.textContent.replace(/\s+/g,' ').trim().startsWith(t.slice(0,6));});if(!P)return {ok:true};const pr=P.getBoundingClientRect(),end=d.scrollTop+d.clientHeight>=d.scrollHeight-2;
     return {ok:pr.top<dr.bottom-20&&pr.bottom>dr.top+10&&(pr.top<=dr.top+40||end)};},chips[c].t);
    if(!r.ok)bad(tag+' '+k+' jump chip "'+chips[c].t+'": card not brought into view'); }
   /* in-card controls: compact chips and selects */
   await open(k);await page.waitForTimeout(100);
   const CC='main.content .in-ctl.chips>button',cc=size===384?[]:await labels(CC);
   for(let c=0;c<Math.min(cc.length,8);c++){ const now=await labels(CC);if(!now[c]||now[c].on)continue;const b=await sig();await tap(CC,c,k+' in-card chip '+now[c].t);checks++;
    if((await sig())===b)bad(tag+' '+k+' in-card chip "'+now[c].t+'": nothing changed'); }
   await open(k);await page.waitForTimeout(100);
   const sels=await page.evaluate(()=>{const L=[...document.querySelectorAll('main.content select.in-ctl,main.content .ws-sel')].filter(e=>e.getClientRects().length&&e.options.length>1);L.forEach((e,i)=>e.setAttribute('data-sl',i));return L.map(e=>({n:e.options.length,v:e.selectedIndex}));});
   for(let s=0;s<sels.length;s++){ const idx=(sels[s].v+1)%sels[s].n;const b=await sig();
    await page.evaluate(([s,idx])=>{const e=document.querySelector(`[data-sl="${s}"]`);if(!e)return;e.selectedIndex=idx;e.dispatchEvent(new Event('change',{bubbles:true}));},[s,idx]);await page.waitForTimeout(120);checks++;
    if((await sig())===b)bad(tag+' '+k+' in-card select #'+s+' option '+idx+': nothing changed');
    await page.evaluate(()=>{document.querySelectorAll('[data-sl]').forEach(e=>e.removeAttribute('data-sl'));const L=[...document.querySelectorAll('main.content select.in-ctl,main.content .ws-sel')].filter(e=>e.getClientRects().length&&e.options.length>1);L.forEach((e,i)=>e.setAttribute('data-sl',i));}); }
   /* first player row: opens the card, back returns */
   await open(k);await page.waitForTimeout(100);
   const PR='main.content [data-a="player"]';
   const fp=await page.evaluate(PR=>[...document.querySelectorAll(PR)].filter(e=>e.getClientRects().length).findIndex(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.top>0&&b.bottom<innerHeight-60;}),PR);
   if(fp>=0){ const before=await page.evaluate(()=>UI.tab);await tap(PR,fp,k+' first player row');await page.waitForTimeout(150);checks++;
    if(await page.evaluate(()=>UI.sheet==null))bad(tag+' '+k+' first player row: card did not open');
    else{ const back=page.locator('#sheet [data-a="detailBack"]:visible,[data-a="fmBack"]:not([disabled]):visible').first();
     if(!await back.count())bad(tag+' '+k+' player card: no back button');else{ if(touch)await back.tap();else await back.click();await page.waitForTimeout(150);
      const st=await page.evaluate(()=>({s:UI.sheet,t:UI.tab}));if(st.s!=null||st.t!==before)bad(tag+' '+k+' player card back: did not return ('+JSON.stringify(st)+')'); } } }
   /* main list scrolls */
   await open(k);await page.waitForTimeout(120);
   const sc=await page.evaluate(()=>{const L=[...document.querySelectorAll('main.content .ws-stack,main.content .ws-scroll,main.content .ws-own')].filter(e=>e.getClientRects().length&&e.scrollHeight>e.clientHeight+60&&e.clientHeight>120);const e=L.sort((a,b)=>b.clientHeight-a.clientHeight)[0];if(!e)return null;e.setAttribute('data-sw','1');e.scrollTop=0;const r=e.getBoundingClientRect();return {x:r.left+r.width*.6,y1:r.top+r.height*.75,y2:r.top+r.height*.2};});
   if(sc){ checks++;
    if(touch){ const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sc.x,y:sc.y1}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sc.x,y:sc.y1+(sc.y2-sc.y1)*i/8}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach(); }
    else{ await page.mouse.move(sc.x,(sc.y1+sc.y2)/2);await page.mouse.wheel(0,400); }
    await page.waitForTimeout(250);const y=await page.evaluate(()=>{const e=document.querySelector('[data-sw="1"]');return e?e.scrollTop:-1;});
    const slid=await page.evaluate(()=>{const m=document.querySelector('#app main.content');return m&&m._wsy||0;});
    if(y<=0&&!slid)bad(tag+' '+k+' main list did not scroll on a '+(touch?'swipe':'wheel'));
    for(let i=0,last=-1;i<20;i++){const v=await page.evaluate(()=>{const e=document.querySelector('[data-sw="1"]');return e?e.scrollTop:0;});if(v===last)break;last=v;await page.waitForTimeout(150);} /* let the fling stop: a tap during a fling only stops it (no click), which would fail the next section's first tap */ }
  }
  /* inbox list */
  await page.evaluate(()=>{closeSheets();A.tab('inbox');});await page.waitForTimeout(150);
  const ib=await page.evaluate(()=>{const e=document.querySelector('.ibx-list');if(!e||e.scrollHeight<=e.clientHeight+40)return null;e.scrollTop=0;const r=e.getBoundingClientRect();return {x:r.left+r.width*.5,y1:r.top+r.height*.75,y2:r.top+r.height*.2};});
  if(ib){ checks++;if(touch){ const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ib.x,y:ib.y1}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:ib.x,y:ib.y1+(ib.y2-ib.y1)*i/8}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach(); }else{ await page.mouse.move(ib.x,(ib.y1+ib.y2)/2);await page.mouse.wheel(0,400); }
   await page.waitForTimeout(250);const y=await page.evaluate(()=>{const e=document.querySelector('.ibx-list');const m=document.querySelector('#app main.content');return (e?e.scrollTop:0)+(m&&m._wsy||0);});if(y<=0)bad(tag+' inbox list did not scroll'); }
  const pure=await page.evaluate(()=>{const a=JSON.stringify(G);render();return a===JSON.stringify(G);});if(!pure)bad(tag+': render changed the save');
  if(errors.length)bad(tag+' page errors: '+[...new Set(errors)].slice(0,4).join(' | '));
  console.log('done '+tag+' ('+((Date.now()-t0)/1000|0)+'s)');await ctx.close(); }
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();if(srv.close)await srv.close();fs.unlinkSync(file);fs.rmdirSync(dir);}
 console.log(fails?`phone regress 1204: ${fails} failed (${checks} checks)`:`phone regress 1204: all passed (${checks} checks)`);process.exit(fails?1:0);
})();
