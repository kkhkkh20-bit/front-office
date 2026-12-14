/* 상세·협상·안내에서도 원래 상단바가 보이고 눌리며 본문 스크롤과 분리되는지 확인한다. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let b;const errors=[];
try{b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>errors.push(e.message));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');});
for(const width of [1280,1366,1920,390]){await p.setViewportSize({width,height:width===1280?720:width===1920?1080:width===390?844:768});
for(const kind of ['player','foreign','manager','coach','contract','offer','squad','compare','interview','keys','menu','confirmation']){const opened=await p.evaluate(kind=>{closeSheets();A.go('home');const player=domestic(G.user).find(p=>canExtend(p))||domestic(G.user)[0];if(kind==='player')A.player(player.id);if(kind==='foreign')A.player(G.fmarket[0]);if(kind==='manager')A.mgrCandidate(G.mmarket[0].id);if(kind==='coach')A.person('c:pc');if(kind==='contract')A.ngtOpen('ext:'+player.id);if(kind==='offer')A.negOpen('fm:'+G.fmarket[0]);if(kind==='squad')A.myRos();if(kind==='compare')A.pcmpOpen();if(kind==='interview'){if(!G.iv)return false;A.ivOpen(G.iv.id);}if(kind==='keys')A.fmKeysOpen();if(kind==='menu')A.menu();if(kind==='confirmation'){UI.cfm={doc:{subj:'진행 확인',lines:['확인할 내용'],noMail:true}};cfmRender();}return true;},kind);assert.equal(opened,true,kind+' 화면 준비');await p.waitForTimeout(40);
const r=await p.evaluate(()=>{const h=document.querySelector('.fmtop,.top,.dtop'),hr=h.getBoundingClientRect(),el=document.elementFromPoint(Math.min(innerWidth-20,hr.left+hr.width/2),hr.top+10),host=document.querySelector('#sheet'),sh=host.querySelector('.sheet,.cast'),box=sh?.getBoundingClientRect(),cfm=document.querySelector('.cfm-w')?.getBoundingClientRect();return {visible:getComputedStyle(h).display!=='none'&&hr.height>0&&hr.top>=-1&&hr.bottom<innerHeight,click:!!el&&h.contains(el),below:!box||box.top>=hr.bottom-1,cfm:!cfm||cfm.top>=hr.bottom-1,overflow:document.documentElement.scrollWidth>innerWidth+2};});assert.equal(r.visible&&r.click&&r.below&&r.cfm&&!r.overflow,true,JSON.stringify({width,kind,r}));
if(width===390){
  const pencil=await p.locator('.top .edr-top').evaluate(e=>{
    const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    return [-20,0,20].every(dy=>e.contains(document.elementFromPoint(x,y+dy)));
  });
  assert.ok(pencil,kind+' · 상단 연필 터치 영역');
}
if(kind==='player'){await p.evaluate(()=>{A.ptab('mgmt');sheetScrollTo(200);});const scroll=await p.evaluate(()=>{const h=document.querySelector('.fmtop,.top,.dtop'),r=h.getBoundingClientRect();return {top:r.top,y:sheetScrollY(),max:document.querySelector('#sheet').scrollHeight-document.querySelector('#sheet').clientHeight,same:scrollY===0};});assert.ok(scroll.top>=-1&&(scroll.max<=0||scroll.y>0)&&scroll.same,JSON.stringify({width,scroll}));if(process.env.CAPTURE)await p.screenshot({path:`/workspace/front-office-topbar-profile-${width}.png`});}
if(kind==='confirmation')await p.evaluate(()=>A.cfmNo());}
const openPlayer=()=>p.evaluate(()=>{closeSheets();A.go('roster:list');A.player(domestic(G.user)[0].id);});
await openPlayer();
if(width>=1100){
  // The desktop header shows Inbox only in a broadcast. Use its persistent
  // Settings control here and also check Inbox in the visible sidebar.
  await p.locator('.fmtop [data-a="go"][data-v="cfg:set"]').click();
  assert.equal(await p.evaluate(()=>UI.sheet==null&&UI.tab==='cfg'),true,'선수 상세에서 상단 설정으로 이동');
  await openPlayer();
}
const nav=p.locator(width>=1100?'.fmside [data-a="tab"][data-v="inbox"]':width<980?'.bnav [data-a="tab"][data-v="inbox"]':'.top [data-a="inbox"]');
await nav.first().click();
assert.equal(await p.evaluate(()=>UI.sheet==null&&UI.tab==='inbox'),true,'선수 상세에서 소식함으로 이동');}
/* A late face-sheet load can redraw the header between opening and clicking its menu.
   Reopen through the real toggle only while no day/advance/confirmation state has changed. */
const clickDayMenu=async()=>{const before=await p.evaluate(()=>({day:G.day,advance:!!UI.advRun,confirm:!!UI.cfm})),deadline=Date.now()+5000,item=p.locator('.goset .mmenu.open .mmenu-i[data-v="day"]');let last;
 for(let attempt=0;attempt<3&&Date.now()<deadline;attempt++){try{const timeout=()=>Math.max(1,Math.min(1200,deadline-Date.now()));if(!await item.isVisible())await p.locator('.goset [data-mmenu]').first().click({timeout:timeout()});await item.click({timeout:timeout()});return;}catch(e){const state=await p.evaluate(()=>{const m=document.querySelector('.goset .mmenu'),i=m?.querySelector('.mmenu-i[data-v="day"]');return {day:G.day,advance:!!UI.advRun,confirm:!!UI.cfm,open:!!m?.classList.contains('open'),visible:!!i?.isConnected&&i.getBoundingClientRect().height>0&&!i.closest('[hidden]')};});last={attempt:attempt+1,before,state,error:e.message};const unchanged=state.day===before.day&&state.advance===before.advance&&state.confirm===before.confirm,redrawnOrHidden=!state.visible||/detached/i.test(e.message);if(!unchanged||!redrawnOrHidden)throw Error('Day menu click changed state or failed while visible: '+JSON.stringify(last));}}
 throw Error('Day menu did not survive header redraw within 5s: '+JSON.stringify(last));};
/* 진행 버튼 + ▾(UI 2단계 2-7): PC는 [하루 | 진행하기 | ▾](카페 11-18), 휴대폰은 [진행하기 | ▾], ▾ 메뉴 항목·화면 안 위치·Esc 닫기, '하루'는 하루만 진행, 진행 중에는 '진행 멈추기' 하나 */
for(const width of [1366,390]){const height=width===390?844:768;await p.setViewportSize({width,height});await p.evaluate(()=>{closeSheets();if(UI.advRun)A.advStop();UI.cfm=null;cfmRender();A.go('home');});await p.waitForTimeout(500);
 const set=await p.evaluate(()=>{const g=document.querySelector(fmOn()?'.fmtop .goset':'.top .goset');const bs=[...g.querySelectorAll(':scope>button,:scope>.mmenu>button')].filter(e=>e.offsetParent);return {acts:bs.map(e=>e.dataset.a||(e.hasAttribute('data-mmenu')?'menu':'?')),sub:g.querySelector('.continue .cl i')?.textContent||'',over:document.documentElement.scrollWidth>innerWidth+2};});
 assert.deepEqual(set.acts,width>=700?['adv','adv','menu']:['adv','menu'],width+' PC는 [하루 | 진행하기 | ▾], 휴대폰은 [진행하기 | ▾](카페 11-18): '+JSON.stringify(set));assert.ok(set.sub.trim().length>0&&!set.over,width+' 다음 멈춤 표시·가로 넘침 '+JSON.stringify(set));
 const tg=p.locator('.goset [data-mmenu]').first();await tg.click();await p.waitForFunction(()=>!!document.querySelector('.goset .mmenu.open'),null,{timeout:3000}).catch(()=>{});
 const menu=await p.evaluate(()=>{const pp=document.querySelector('.goset .mmenu-p');const r=pp.getBoundingClientRect();return {open:!pp.hidden,items:[...pp.querySelectorAll('.mmenu-i')].map(e=>e.dataset.a+':'+e.dataset.v),r:[r.left,r.top,r.right,r.bottom],focus:document.activeElement?.classList.contains('mmenu-i'),act:document.activeElement?.outerHTML.slice(0,80),n:document.querySelectorAll('.goset').length};});
 assert.ok(menu.open&&menu.focus,width+' ▾ 메뉴 열림·첫 항목 초점 '+JSON.stringify(menu));for(const k of ['adv:day','advMore:','calOpen:','stopCfg:'])assert.ok(menu.items.includes(k),width+' 진행 메뉴 항목 '+k+' '+JSON.stringify(menu.items));
 assert.ok(menu.r[0]>=-1&&menu.r[2]<=width+1&&menu.r[1]>=0&&menu.r[3]<=height+1,width+' 진행 메뉴가 화면 안 '+JSON.stringify(menu.r));
 await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.querySelector('.goset .mmenu-p').hidden),true,width+' Esc로 메뉴 닫힘');
 await p.evaluate(()=>{UI._ibJumpSig=ibNeedList().map(m=>m.id).join('|');window._d0=G.day;});await clickDayMenu();
 if(await p.evaluate(()=>!!UI.cfm))await p.evaluate(()=>A.cfmOk());
 await p.waitForFunction(()=>!UI.advRun&&G.day!==window._d0,null,{timeout:20000});assert.equal(await p.evaluate(()=>G.day-window._d0),1,width+' 메뉴의 하루는 하루만 진행');
 if(width>=700){await p.evaluate(()=>{closeSheets();UI.wkres=null;A.go('home');UI._ibJumpSig=ibNeedList().map(m=>m.id).join('|');window._d0=G.day;});await p.locator('.goset button.advday').click();if(await p.evaluate(()=>!!UI.cfm))await p.evaluate(()=>A.cfmOk());await p.waitForFunction(()=>!UI.advRun&&G.day!==window._d0,null,{timeout:20000});assert.equal(await p.evaluate(()=>G.day-window._d0),1,width+' 상단 하루 진행 단추는 한 번에 하루만 진행');}
 await p.evaluate(()=>{closeSheets();UI.wkres=null;A.go('home');UI._ibJumpSig=ibNeedList().map(m=>m.id).join('|');});await p.locator('.goset button.continue').first().click();if(await p.evaluate(()=>!!UI.cfm))await p.evaluate(()=>A.cfmOk());
 const busy=await p.evaluate(()=>{const g=document.querySelector('.goset');return UI.advRun?[...g.querySelectorAll('button')].map(e=>e.dataset.a):null;});if(busy){assert.deepEqual(busy,['advStop'],width+' 진행 중에는 진행 멈추기 하나');await p.evaluate(()=>A.advStop());}
 await p.waitForFunction(()=>!UI.advRun,null,{timeout:20000});}
for(const width of [1366,390]){await p.setViewportSize({width,height:width===390?844:768});await p.evaluate(()=>{closeSheets();newGame(6);fdStart();UI.title=false;UI.tab='home';render();A.player(Object.values(G.players).find(p=>p.fdPool).id);});assert.equal(await p.locator('.dtop').isVisible(),true,'창단 상세의 상단바');const r=await p.evaluate(()=>({head:document.querySelector('.dtop').getBoundingClientRect().bottom,sheet:document.querySelector('#sheet .sheet').getBoundingClientRect().top}));assert.ok(r.sheet>=r.head-1,'창단 상단 가림');}
}finally{await b?.close();await server.close();}assert.equal(errors.length,0,errors.join('\n'));console.log('상단바: 12종 상세/결재·PC/휴대폰·본문 스크롤·메뉴 이동·진행 버튼 ▾·창단 드래프트 통과');})().catch(e=>{console.error(e.message);process.exitCode=1;});
