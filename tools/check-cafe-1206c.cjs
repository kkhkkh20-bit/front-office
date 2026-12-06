/* 12-06c cafe: browser checks.
   1) draft candidate list (영입·계약 > 신인 드래프트 > 후보 목록): the list's inner scroll, page and sort survive 관심 on a row (1600, 1366, 1920, 390)
   2) 정리 모드: a selected card shows the check badge and an outline; unselected cards dim only while something is selected
   SHOTS=<dir> writes screenshots (draft after 관심, cleanup with selections) at 1600 and 390. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'cafe1206c-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 const open=async(width,height)=>{
  const touch=width<768,ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(8,20);render();});
  return {page,errors,ctx,srv};};
 const done=async o=>{await o.ctx.close();o.srv.close&&o.srv.close();if(o.errors.length)bad('page errors '+o.errors.slice(0,2).join(' | '));};
 /* the element that scrolls the candidate rows (PC: the table box; phone: the stacked page) */
 const scrollerOf=()=>{const t=document.querySelector('.candidate-table');let e=t&&t.parentElement;while(e&&e!==document.body){const cs=getComputedStyle(e);if(e.scrollHeight>e.clientHeight+2&&/(auto|scroll)/.test(cs.overflowY))return e;e=e.parentElement;}return null;};
 for(const [w,h] of [[1600,900],[1366,768],[1920,1080],[390,844]]){ const o=await open(w,h),p=o.page;
  await p.evaluate(()=>{UI.drv='list';A.go('transfer:draft');}); await p.waitForTimeout(500);
  /* page 2, scout order */
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.candidate-list .pgr button,.draft-candidates ~ .pgr button,.pgr button')].find(x=>/다음/.test(x.textContent));b&&b.click();}); await p.waitForTimeout(400);
  const pg0=await p.evaluate(()=>{const s=[...document.querySelectorAll('.pgr')].map(x=>x.textContent).join(' ');const m=s.match(/(\d+)\s*\/\s*(\d+)/);return m?m[1]:null;});
  const y=await p.evaluate(s=>{const e=(0,eval)('('+s+')')();if(!e)return null;e.scrollTop=Math.min(420,e.scrollHeight-e.clientHeight);e.dispatchEvent(new Event('scroll'));return e.scrollTop;},scrollerOf.toString());
  if(!y){ bad(w+' draft list does not scroll ('+y+')'); await done(o); continue; }
  await p.waitForTimeout(150);
  const tblW=()=>p.evaluate(()=>{const t=document.querySelector('.candidate-table');return t?Math.round(t.getBoundingClientRect().width):0;}); const w0=await tblW();
  /* a 관심 button inside the visible part of the list */
  const clicked=await p.evaluate(s=>{const e=(0,eval)('('+s+')')(),r=e.getBoundingClientRect();const b=[...document.querySelectorAll('.candidate-table [data-a="star"]')].find(x=>{const q=x.getBoundingClientRect();return q.top>r.top+40&&q.bottom<r.bottom-10;});if(!b)return null;const v=b.dataset.v;b.click();return v;},scrollerOf.toString());
  await p.waitForTimeout(500);
  const after=await p.evaluate(s=>{const e=(0,eval)('('+s+')')();return e?e.scrollTop:null;},scrollerOf.toString());
  const pg1=await p.evaluate(()=>{const s=[...document.querySelectorAll('.pgr')].map(x=>x.textContent).join(' ');const m=s.match(/(\d+)\s*\/\s*(\d+)/);return m?m[1]:null;});
  const starred=await p.evaluate(v=>obsFollowSet(G.user).has(+v)||(G.shortlist||[]).includes(+v),clicked);
  clicked&&starred?good(w+' 관심 toggled'):bad(w+' 관심 not toggled '+clicked);
  Math.abs(after-y)<=2?good(w+' list scroll kept after 관심 ('+y+')'):bad(w+' list scroll jumped '+y+' -> '+after);
  if(w>=700){ const w1=await tblW(); w1<=w0+1?good(w+' table width unchanged by 관심 ('+w0+')'):bad(w+' table widened '+w0+' -> '+w1); }
  pg0&&pg0===pg1?good(w+' page kept ('+pg1+')'):bad(w+' page changed '+pg0+' -> '+pg1);
  (await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))?good(w+' no horizontal overflow'):bad(w+' horizontal overflow');
  if(w>=700)(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1))?good(w+' no page scroll'):bad(w+' page scrolls');
  if(SHOTS&&(w===1600||w===390))await p.screenshot({path:path.join(SHOTS,`draft-after-star-${w}.png`)});
  if(w>=700){ await p.evaluate(()=>{const b=[...document.querySelectorAll('.pgr button')].find(x=>/다음/.test(x.textContent));b&&b.click();}); await p.waitForTimeout(400);
   const t=await p.evaluate(s=>{const e=(0,eval)('('+s+')')();return e?e.scrollTop:0;},scrollerOf.toString()); t===0?good(w+' next page starts at the top'):bad(w+' next page kept scroll '+t); }
  /* 2: cleanup mode */
  await p.evaluate(()=>{A.tab('roster');A.trimOn();}); await p.waitForTimeout(500);
  await p.evaluate(()=>{const c=[...document.querySelectorAll('.trimc .tgrid .tcard')];if(c[1])blockAdd(+c[1].dataset.v,'any');render();}); await p.waitForTimeout(300);
  const dimNone=await p.evaluate(()=>{const c=document.querySelector('.trimc .tgrid .tcard');return c?getComputedStyle(c).opacity:null;});
  dimNone==='1'?good(w+' nothing selected: no dimming'):bad(w+' dimmed with nothing selected '+dimNone);
  for(const i of [0,1,3]){ await p.evaluate(i=>{const c=document.querySelectorAll('.trimc .tgrid .tcard')[i];c&&c.click();},i); await p.waitForTimeout(250); }
  const st=await p.evaluate(()=>{const C=[...document.querySelectorAll('.trimc .tgrid .tcard')];const on=C.filter(c=>c.classList.contains('on')),off=C.filter(c=>!c.classList.contains('on'));
    const badge=on.map(c=>{const a=getComputedStyle(c,'::before');return a.content&&a.content!=='none'&&a.content!=='normal'?a.content:null;});
    const r=on[0]&&on[0].getBoundingClientRect(),cs=on[0]&&getComputedStyle(on[0]);
    return {n:on.length,badge,outline:cs&&cs.outlineStyle+' '+cs.outlineWidth,offOp:off[0]&&getComputedStyle(off[0]).opacity,onOp:cs&&cs.opacity,sel:(UI.trimSel||[]).length,w:r&&r.width};});
  st.n===3&&st.sel===3?good(w+' three cards selected'):bad(w+' selection '+JSON.stringify(st));
  st.badge.length&&st.badge.every(Boolean)?good(w+' selected cards show the check badge'):bad(w+' no badge '+JSON.stringify(st.badge));
  /solid/.test(st.outline)&&parseFloat(st.outline.split(' ')[1])>=2?good(w+' selected outline '+st.outline):bad(w+' outline '+st.outline);
  +st.offOp<1&&+st.onOp===1?good(w+' unselected dimmed while selecting ('+st.offOp+')'):bad(w+' dim '+st.offOp+'/'+st.onOp);
  (await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))?good(w+' cleanup no horizontal overflow'):bad(w+' cleanup horizontal overflow');
  if(SHOTS&&(w===1600||w===390)){ await p.evaluate(()=>{const c=document.querySelector('.trimc .tgrid .tcard.on');c&&c.scrollIntoView({block:'center'});}); await p.waitForTimeout(150); await p.screenshot({path:path.join(SHOTS,`cleanup-selected-${w}.png`)}); }
  /* 3: 2군 주전 기용 요청 count (used/limit from FUTREQ_MAX), period, full list stays enabled */
  if(w===1600||w===390){
   await p.evaluate(()=>{A.trimClose();G.day=G.cal.open+20;const L=playersOf(G.user).filter(q=>!q.e1&&!q.prospect&&!q.ys&&futReqAvailable(q)&&!cpIds(G.user).includes(q.id));for(const q of L){ if(futReqList(G.user).length>=FUTREQ_MAX-1)break; q.futReq={until:G.day+FUTREQ_DAYS-5,d:G.day-5,tid:G.user,up:q.upDay??null,seq:q.id}; } render();});
   const m=await p.evaluate(()=>{const q=playersOf(G.user).find(x=>!x.e1&&!x.prospect&&!x.ys&&futReqAvailable(x)&&!x.futReq&&!cpIds(G.user).includes(x.id));A.meetOpen('pl:'+q.id);return q.id;}); await p.waitForTimeout(400);
   const t=await p.evaluate(()=>document.body.innerText);
   const want=`2군 주전 기용 요청 (${await p.evaluate(()=>futReqList(G.user).length)}/${await p.evaluate(()=>FUTREQ_MAX)})`;
   t.includes(want)&&/6주\(/.test(t)?good(w+' meeting shows '+want+' and the period'):bad(w+' meeting option text missing '+want);
   if(SHOTS)await p.screenshot({path:path.join(SHOTS,`futreq-meeting-${w}.png`)});
   await p.evaluate(m=>{UI.meet=null;const q=playersOf(G.user).find(x=>!x.e1&&!x.prospect&&!x.ys&&futReqAvailable(x)&&!x.futReq&&!cpIds(G.user).includes(x.id)&&x.id!==m);q.futReq={until:G.day+FUTREQ_DAYS,d:G.day,tid:G.user,up:q.upDay??null,seq:9e9};A.meetOpen('pl:'+m);},m); await p.waitForTimeout(400);
   const full=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/2군 주전 기용 요청 \(/.test(x.textContent));return b?{t:b.textContent,dis:b.disabled}:null;});
   full&&!full.dis&&/모두 쓰는 중/.test(full.t+await p.evaluate(()=>document.body.innerText))?good(w+' full: option enabled and explains the limit'):bad(w+' full option '+JSON.stringify(full));
   await p.evaluate(()=>{UI.meet=null;UI.it=UI.it||{};UI.it.roster='depth';A.tab('roster');}); await p.waitForTimeout(500);
   const bx=await p.evaluate(()=>{const b=document.querySelector('.frq-box');if(b)b.scrollIntoView({block:'center'});return b?b.innerText:null;});
   bx&&bx.includes('/'+(await p.evaluate(()=>FUTREQ_MAX))+')')&&/일 남음/.test(bx)?good(w+' 2군 card lists active requests'):bad(w+' 2군 request box '+bx);
   (await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))?good(w+' 2군 card no horizontal overflow'):bad(w+' 2군 card overflow');
   if(SHOTS)await p.screenshot({path:path.join(SHOTS,`futreq-farm-${w}.png`)}); }
  await done(o); }
 await browser.close();
 console.log(fails?'FAIL '+fails:'PASS cafe-1206c');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
