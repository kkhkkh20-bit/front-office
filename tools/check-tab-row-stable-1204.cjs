/* Owner 12-04 ("탭 정리 … 어느 탭을 누르면 탭 위치가 바뀌는 거 체크"): every side-menu section at 1366x768 and 390x844.
   For each tab in the section row: click it; the row texts and order stay identical, exactly one tab is highlighted, no duplicate labels,
   no tab strip left in the page (local controls include the separately tested All-Star hub). Every ▾ menu lists its sub-pages and choosing each
   keeps the row identical. Renders stay pure (no game-state change).
   12-06: runs in both 상위 탭 보기 modes (TAB_STYLE=flat|fold to run one; default both). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'tabrow-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0,checks=0;const bad=m=>{fails++;console.error('FAIL '+m);};
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 const MODES=process.env.TAB_STYLE?[process.env.TAB_STYLE]:['flat','fold'];
 for(const mode of MODES)for(const [width,height,tonly] of [[1366,768],[1366,768,1],[390,844]]){ /* review 12-06: [1366,768,1] = wide touch-only screen (no hover ▾ menu) */
  const touch=width<768,ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch||!!tonly}),page=await ctx.newPage(),errors=[];
  await ctx.addInitScript(m=>{try{localStorage.setItem('fronttime-tab-style',m);}catch(e){}},mode);
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();});
  const side=await page.evaluate(()=>FM_SIDE.flat().map(x=>x[0]));
  const ROW='.fm-sub nav.subtabs:not(.pf-subtabs),main.content nav.sec-row'; /* PC: any shell-row nav (sections, 소식함, 선수단); phones: the section row */
  const state=()=>page.evaluate(ROW=>{const nav=document.querySelector(ROW);const vis=e=>e.getClientRects().length>0;
   // The All-Star hub deliberately keeps its own five actions under the year header.
   // Count it as an extra tab bar if actions leak out of the hub or its selection drifts.
   const local='main.content .asgh > .asgh-nav.no-hoist > .seg.itabs';
   const hubs=[...document.querySelectorAll(local)].filter(vis),hub=hubs.length===1?hubs[0]:null;
   const items=[...document.querySelectorAll('button[data-a="itab"][data-v^="asgh:"]')].filter(vis);
   const hubOK=hub&&UI.tab==='league'&&UI.lseg==='asg'&&items.every(b=>b.parentNode===hub)
     &&items.map(b=>b.dataset.v).join('|')==='asgh:roster|asgh:lineup|asgh:hrd|asgh:game|asgh:hist'
     &&items.filter(b=>b.classList.contains('on')).length===1;
   const asgh=hubOK?items.find(b=>b.classList.contains('on')).dataset.v:'';
   const strips=[...document.querySelectorAll('main.content .seg.itabs,main.content [role="tablist"],main.content nav.subtabs:not(.sec-row),main.content .ws-pages:not([hidden])')].filter(vis).filter(b=>!(hubOK&&b===hub)&&!b.closest('.in-ctl,.fbox,.hw-panel,.sf-c,.tc-card')&&b.querySelectorAll('button').length>1);
   const extras=[...document.querySelectorAll('.fm-sub>*')].filter(e=>vis(e)&&!e.matches('nav.sec-row,nav.subtabs,.fm-hsep,i')).length; /* owner 12-04: the shell row holds tabs only (budget/record chips and ? live in .fm-meta) */
   /* owner 12-04 (phone, cafe "목차 눌러서 가야 해서 불편"): on phones a page's cards are stacked and scrolled, never switched one at a time:
      no hidden workspace card and no card-group select (.ws-sel). Content-view selects (secsel) are listed for review, not failed. */
   const ph=innerWidth<700, hid=ph?[...document.querySelectorAll('main.content .ws-panel[hidden]')].length+[...document.querySelectorAll('main.content .ws-sel')].filter(vis).length:0,
    sel=ph?[...document.querySelectorAll('main.content select[data-a="secsel"]')].filter(vis).map(s=>[...s.options].map(o=>o.text).join('/')):[];
   return nav?{hid,sel,extras,asgh,row:[...nav.querySelectorAll(':scope>button')].map(b=>b.textContent.replace(/\s+/g,' ').trim()),on:nav.querySelectorAll(':scope>button.on').length,menus:[...nav.querySelectorAll(':scope>button .sec-dd')].length,litMenu:(()=>{const d=nav.querySelector(':scope>button.on.has-menu .sec-dd');if(!d)return 0;const [k,i]=String(d.dataset.v).split('|');const L=d.dataset.a==='secfoldm'?foldMembers(SEC_FOLD[k]()[+i]):secItems(k,i);return L?L.length:0;})(),r2:document.querySelectorAll('nav.sec-row2>button').length,hov:secHovPC(),strips:strips.length,backs:innerWidth>=1100?[...document.querySelectorAll('main.content [data-a],.fm-sub [data-a]')].filter(b=>vis(b)&&['amBack','clubBack','ibReturn','lteamGo','backTo'].includes(b.dataset.a)&&/[‹←◀]/.test(b.textContent)).length:0}:null;},ROW);
  for(const k of side){
   await page.evaluate(k=>{closeSheets();UI.clubInspect=null;UI.clubExt=null;const [a,t,s]=k.split(':');if(a==='go')A.go(t+':'+s);else A.tab(t);},k);await page.waitForTimeout(120);
   const s0=await state();
   if(k==='go:roster:gplan'&&width<700){
     checks++;
     // The lite world has no manager. Its call to action should replace the roster row.
     const hire=page.locator('.gp-nomgr [data-v="staff:mgr"]:visible');
     if(s0||await hire.count()!==1)bad(mode+' '+width+' no-manager game plan: stale roster tabs or missing manager link');
   }
   if(!s0)continue; checks++;
   const tag=mode+' '+width+(tonly?'t':'')+' '+k;
   if(new Set(s0.row).size!==s0.row.length)bad(tag+': duplicate labels '+s0.row.join(' | '));
   if(s0.on!==1)bad(tag+': '+s0.on+' highlighted tabs');
   if(s0.strips)bad(tag+': '+s0.strips+' tab strip(s) left in the page');if(s0.hid)bad(tag+': '+s0.hid+' card(s) hidden behind a group switch on the phone (stack them)');if(s0.extras)bad(tag+': '+s0.extras+' non-tab control(s) in the shell row');if(s0.backs)bad(tag+': '+s0.backs+' in-page back button(s) on PC (the top-left ‹ goes back)');
   for(let i=0;i<s0.row.length;i++){
    await page.evaluate(([ROW,i])=>{const b=document.querySelectorAll(ROW.split(',').map(x=>x+'>button').join(','))[i];b&&b.click();},[ROW,i]);await page.waitForTimeout(100);
    await page.evaluate(()=>secMenuClose&&secMenuClose());
    const s1=await state();checks++;
    if(!s1){bad(tag+' tab '+s0.row[i]+': row gone');continue;}
    if(s1.row.join('|')!==s0.row.join('|'))bad(tag+' tab '+s0.row[i]+': row changed -> '+s1.row.join(' | '));
    if(s1.on!==1)bad(tag+' tab '+s0.row[i]+': '+s1.on+' highlighted');
    if(s1.strips)bad(tag+' tab '+s0.row[i]+': '+s1.strips+' strip(s) in the page');
    if(s1.hid)bad(tag+' tab '+s0.row[i]+': '+s1.hid+' card(s) hidden behind a group switch on the phone (stack them)');
    if(s1.litMenu>1&&!s1.hov&&s1.r2<2)bad(tag+' tab '+s0.row[i]+': ▾ pages unreachable without hover (no second row)'); /* review 12-06 */
    if(s1.sel.length)console.log('note '+tag+' tab '+s0.row[i]+': view select '+s1.sel.join(' ; '));
    /* the ▾ menu of this tab */
    const n=await page.evaluate(([ROW,i])=>{const b=document.querySelectorAll(ROW.split(',').map(x=>x+'>button').join(','))[i];const dd=b&&b.querySelector('.sec-dd');if(!dd)return 0;dd.click();return document.querySelectorAll('.sec-menu>button').length;},[ROW,i]);
    for(let j=0;j<n;j++){
     await page.evaluate(([ROW,i,j])=>{let m=document.querySelectorAll('.sec-menu>button');if(!m.length){const b=document.querySelectorAll(ROW.split(',').map(x=>x+'>button').join(','))[i];b.querySelector('.sec-dd').click();m=document.querySelectorAll('.sec-menu>button');}m[j]&&m[j].click();},[ROW,i,j]);await page.waitForTimeout(100);
     const s2=await state();checks++;
     if(!s2||s2.row.join('|')!==s0.row.join('|'))bad(tag+' '+s0.row[i]+' ▾ item '+(j+1)+': row changed');
     else if(s2.on!==1)bad(tag+' '+s0.row[i]+' ▾ item '+(j+1)+': '+s2.on+' highlighted');
     else if(s2.hid)bad(tag+' '+s0.row[i]+' ▾ item '+(j+1)+': '+s2.hid+' card(s) hidden behind a group switch on the phone');
    }
    await page.evaluate(()=>secMenuClose&&secMenuClose());
   }
   /* cafe 12-04 (live bug "메뉴가 안 넘어간다"): every phone jump chip must bring its card into view (the header-slide scroll handler ate the jump) */
   if(width<700){ await page.evaluate(k=>{closeSheets();const [a,t,s]=k.split(':');if(a==='go')A.go(t+':'+s);else A.tab(t);},k);await page.waitForTimeout(150);
    const nChip=await page.locator('.stk-jump button').count();
    for(let c=0;c<nChip;c++){ await page.locator('.stk-jump button').nth(c).tap();await page.waitForTimeout(120);checks++;
     const r=await page.evaluate(c=>{const b=document.querySelectorAll('.stk-jump button')[c],d=document.querySelector('.ws-stack');if(!b||!d)return {gone:true};const t=b.textContent.trim(),dr=d.getBoundingClientRect();
      const P=[...d.children].find(p=>{const h=p.querySelector('h2,h3,.sec,.eyebrow,summary');return h&&h.textContent.replace(/\s+/g,' ').trim().startsWith(t.slice(0,6));});if(!P)return {t,none:true};const pr=P.getBoundingClientRect();
      const atEnd=d.scrollTop+d.clientHeight>=d.scrollHeight-2;return {t,ok:pr.top<dr.bottom-20&&pr.bottom>dr.top+10&&(pr.top<=dr.top+40||atEnd)};},c);
     if(!r.gone&&!r.none&&!r.ok)bad(tag+': phone jump chip "'+r.t+'" did not bring its card into view'); } }
   console.log('ok   '+tag+' :: '+s0.row.join(' · '));
  }
  await page.evaluate(()=>{closeSheets();UI.clubInspect=null;UI.clubExt=null;A.go('league:asg');});
  const hubRow=await state();
  for(const key of ['lineup','hrd','game','hist','roster']){
    checks++;
    const tag=mode+' '+width+(tonly?'t':'')+' All-Star '+key;
    const button=page.locator('.asgh > .asgh-nav.no-hoist > .seg.itabs > button[data-v="asgh:'+key+'"]:visible');
    if(await button.count()!==1){bad(tag+' control missing');continue;}
    if(touch||tonly)await button.tap({timeout:6000});else await button.click({timeout:6000});
    const s=await state();
    if(!s||!hubRow||s.on!==1||s.strips||s.asgh!=='asgh:'+key||s.row.join('|')!==hubRow.row.join('|')
       ||await page.locator('.asgh > .asgh-body:visible').count()!==1)bad(tag+' row, selection or content changed unexpectedly');
  }
  const pure=await page.evaluate(()=>{const a=JSON.stringify(G);render();return a===JSON.stringify(G);});if(!pure)bad(mode+' '+width+(tonly?'t':'')+': render changed the game');
  if(errors.length)bad(mode+' '+width+(tonly?'t':'')+' page errors: '+[...new Set(errors)].slice(0,4).join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`tab row stable 1204: ${fails} failed (${checks} checks)`:`tab row stable 1204: all passed (${checks} checks)`);process.exit(fails?1:0);
})();
