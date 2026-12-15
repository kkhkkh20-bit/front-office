/* 12-06 roster-start batch: browser checks.
   1) 선수단 첫 화면 setting -> the sub-tab a side-menu click opens; back/forward step through sub-tabs (1366)
   2) phone 390/360 (touch): jump chips scroll to their section, 진행하기 stays on one line, no horizontal overflow,
      엔트리 card text is not squeezed, inbox 모두 읽음 button, budget chip visible, stale --app-h heals (no black band), scout rows stack
   3) founding draft at 1920: opened player has a 뒤로 button that returns to the draft screen */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'rs1206-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 const open=async(width,height,boot)=>{
  const touch=width<768,ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(boot||(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();}));
  return {page,errors,ctx,srv};};
 const done=async o=>{await o.ctx.close();o.srv.close&&o.srv.close();if(o.errors.length)bad('page errors '+o.errors.slice(0,2).join(' | '));};
 /* 1 */
 { const o=await open(1366,768),p=o.page; const cur=()=>p.evaluate(()=>UI.it&&UI.it.roster);
   for(const [v,want] of [['list','list'],['diag','diag'],['ent','ent']]){ await p.evaluate(v=>{localStorage.setItem('fronttime-roster-start',v);A.tab('home');},v); await p.click('.fmside button[data-v="roster"]'); await p.waitForTimeout(150); const c=await cur(); c===want?good('setting '+v+' opens '+c):bad('setting '+v+' opened '+c); }
   await p.evaluate(()=>{localStorage.setItem('fronttime-roster-start','last');A.tab('home');}); await p.click('.fmside button[data-v="roster"]'); await p.evaluate(()=>A.itab('roster:ent')); await p.evaluate(()=>A.tab('home')); await p.click('.fmside button[data-v="roster"]'); await p.waitForTimeout(100);
   (await cur())==='ent'?good('last screen remembered'):bad('last screen not remembered');
   await p.evaluate(()=>{localStorage.setItem('fronttime-roster-start','list');UI.navH=[];UI.navI=-1;A.tab('home');}); await p.waitForTimeout(100);
   await p.click('.fmside button[data-v="roster"]'); await p.waitForTimeout(100); await p.evaluate(()=>A.itab('roster:diag')); await p.waitForTimeout(100);
   const key=await p.evaluate(()=>UI.navH.join(',')); /* home,roster:list,roster:diag */
   key==='home,roster:list,roster:diag'?good('history '+key):bad('history '+key);
   await p.click('[data-a="fmBack"]'); await p.waitForTimeout(150); (await cur())==='list'&&await p.evaluate(()=>UI.tab)==='roster'?good('back -> 선수 명단'):bad('back did not return to 선수 명단');
   await p.click('[data-a="fmBack"]'); await p.waitForTimeout(150); (await p.evaluate(()=>UI.tab))==='home'?good('back -> 홈'):bad('second back not 홈');
   await p.click('[data-a="fmFwd"]').catch(()=>{}); await done(o); }
 /* 2 */
 for(const w of [360,390]){ const o=await open(w,844),p=o.page;
   const sw=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
   /* header */
   const hd=await p.evaluate(()=>{const c=document.querySelector('.goset .continue'),b=c.querySelector('b');return {bh:b.getBoundingClientRect().height,right:document.querySelector('.goset').getBoundingClientRect().right,iw:innerWidth};});
   hd.bh<=24&&hd.right<=hd.iw?good(w+' 진행하기 one line'):bad(w+' 진행하기 '+JSON.stringify(hd));
   /* chips (touch) */
   await p.evaluate(()=>{A.go('club:owner');});await p.waitForTimeout(500);
   const n=await p.$$eval('.stk-jump button',b=>b.length); const bs=await p.$$('.stk-jump button');
   for(let i=1;i<n;i++){ await bs[i].tap(); await p.waitForTimeout(450); const d=await p.evaluate(i=>{const dk=document.querySelector('.ws-stack'),pn=dk.querySelectorAll(':scope>.ws-panel')[i];return Math.abs(pn.getBoundingClientRect().top-dk.getBoundingClientRect().top)<=8||dk.scrollTop>=dk.scrollHeight-dk.clientHeight-2;},i); d?good(w+' chip '+i+' scrolls'):bad(w+' chip '+i+' did not scroll'); }
   if(n>=3){ await bs[2].tap(); await bs[1].tap(); await p.waitForTimeout(700); const d=await p.evaluate(()=>{const dk=document.querySelector('.ws-stack'),pn=dk.querySelectorAll(':scope>.ws-panel')[1];return Math.abs(pn.getBoundingClientRect().top-dk.getBoundingClientRect().top)<=8;}); d?good(w+' later tap wins'):bad(w+' stale jump overwrote the later chip'); }
   /* entry cards */
   await p.evaluate(()=>{G.entryY=G.year;for(const t of G.teams)setEntry(t.id);Object.values(G.players).filter(q=>q.team===G.user&&!q.e1&&!q.isP).slice(0,3).forEach(q=>{toYS(q.id);});UI.it=UI.it||{};A.tab('roster');UI.it.roster='ent';render();});await p.waitForTimeout(400);
   const ent=await p.evaluate(()=>[...document.querySelectorAll('.ent-r>.sub')].map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]));
   ent.length&&ent.every(([ww,hh])=>ww>150&&hh<60)?good(w+' entry text width ok'):bad(w+' entry text squeezed '+JSON.stringify(ent.slice(0,3)));
   (await sw())?good(w+' entry no overflow'):bad(w+' entry overflow');
   /* inbox buttons */
   await p.evaluate(()=>{A.tab('inbox');});await p.waitForTimeout(400);
   (await p.$('.ibx-og .ibx-q-all'))?good(w+' 모두 읽음 button'):bad(w+' no 모두 읽음 button');
   /* Header policy 12-13 old -> new. Coaching has no normal budget chip.
      The paid training ground keeps both balances, including its nested
      staff route. A real deficit must still be visible outside it. */
   const budgetRoute=async action=>{
     await p.evaluate(action=>{
       UI.fromMail=false;
       if(action.startsWith('mg_'))A.itab(action);
       else A.go(action);
     },action);
     await p.waitForTimeout(250);
   };
   const visibleBudget=()=>p.evaluate(()=>[...document.querySelectorAll('.tbar>.hbud,.subhead .bud')]
     .filter(b=>b.getClientRects().length&&getComputedStyle(b).display!=='none')
     .map(b=>({text:b.innerText,action:b.dataset.v,right:b.getBoundingClientRect().right})));
   const checkBudget=async(k,expect)=>{
     await budgetRoute(k);
     const chips=await visibleBudget();
     const ok=expect?chips.length===1&&chips[0].action==='club:mkt'&&/이적/.test(chips[0].text)&&/운영/.test(chips[0].text)&&chips[0].right<=w+1:chips.length===0;
     ok?good(w+' budget '+k):bad(w+' budget '+k+' '+JSON.stringify(chips));
   };
   await checkBudget('staff:train',false);
   await checkBudget('mg_staff_train:camp',true);
   if(!await p.locator('.cp-level').count())bad(w+' training ground not open');
   await checkBudget('mg_staff_train:dev',false);
   await checkBudget('train:camp',true);
   await checkBudget('mg_staff_train:tc',false);
   await checkBudget('staff:camp',true);
   await checkBudget('staff:coach',false);
   const cash=await p.evaluate(()=>{const t=team(G.user),cash=t.cash;t.cash=-100;render();return cash;});
   const debt=await visibleBudget();
   debt.length===1&&/현금/.test(debt[0].text)&&debt[0].action==='club:mkt'?good(w+' budget alert'):bad(w+' debt '+JSON.stringify(debt));
   await p.evaluate(cash=>{team(G.user).cash=cash;render();},cash);
   for(const k of ['transfer:draft','club:fin'])await checkBudget(k,true);
   /* black band */
   await p.evaluate(()=>{A.go('staff:train');});await p.waitForTimeout(300);
   await p.evaluate(()=>{document.documentElement.style.setProperty('--app-h','700px');});await p.waitForTimeout(1500);
   const gap=await p.evaluate(()=>{const n=document.querySelector('#app .bnav'),m=document.querySelector('#app main.ws-frame,#app main.inbox-workspace');return m&&n?Math.abs(m.getBoundingClientRect().bottom-n.getBoundingClientRect().top):null;});
   gap!=null&&gap<=2?good(w+' stale --app-h healed'):bad(w+' black band '+gap);
   /* scout rows */
   await p.evaluate(()=>{UI.it=UI.it||{};UI.it.scoutpg='board';A.go('staff:scouts');});await p.waitForTimeout(500);
   const sc=await p.evaluate(()=>[...document.querySelectorAll('.tf-sb select')].filter(s=>s.getClientRects().length).every(s=>{const r=s.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})&&!!document.querySelector('.sb-cov'));
   sc?good(w+' scout selects fully visible'):bad(w+' scout selects clipped');
   (await sw())?good(w+' scout no overflow'):bad(w+' scout overflow');
   await done(o); }
 /* 3 */
 for(const [w,h] of [[1366,768],[1920,1080]]){ const o=await open(w,h,()=>{DEMO.on=false;newGame(6);fdStart();UI.title=false;UI.menu=false;G.tut={done:true,step:99};G.medSet=true;UI.tab='home';if(G.fdWait)A.fdBegin();render();}),p=o.page;
   await p.waitForTimeout(400); await p.evaluate(()=>{const e=document.querySelector('.fdt-w [data-a="player"]');e&&e.click();}); await p.waitForTimeout(400);
   const hasBack=!!(await p.$('.detail-back')); hasBack?good(w+' founding draft player has 뒤로'):bad(w+' founding draft player has no 뒤로');
   await p.evaluate(()=>{const b=document.querySelector('.detail-back');b&&b.click();}); await p.waitForTimeout(300);
   (await p.evaluate(()=>!!document.querySelector('.fdt-w')&&!document.querySelector('.detail-page')))?good(w+' 뒤로 returns to the draft'):bad(w+' 뒤로 did not return');
   await done(o); }
 await browser.close();
 console.log(fails?'FAIL '+fails:'PASS roster-start-1206');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
