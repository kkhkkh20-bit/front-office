/* 12-12 layout fix check: home "다음 경기" card and the draft candidate list (영입·계약 > 신인 드래프트 > 후보 목록).
   node tools/check-ui-1366-1212.cjs [index.html]
   Asserts at 1366x768, 1280x720, 1920x1080 and 390x844:
   - home: the date/venue line sits below the card header, nothing in .hw-match-main is clipped by the card, no inner overflow
   - draft: every header cell and first-rows cell of the candidate table is inside its scroll wrapper (no inner horizontal
     scroll; on 390 for the shown column page), the sort buttons still reorder rows, no page scroll on PC, no page overflow on 390
   Plays a real game (seed 112724, team 6) to 5/12 for the home card and to 8/20 for the draft board.
   SHOTS=<dir> TAG=<before|after> writes screenshots of both screens per viewport. */
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const SHOTS=process.env.SHOTS||'', TAG=process.env.TAG||'after';
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const STRICT=new Set(['1366x768','1280x720','1920x1080']);
let fails=0; const bad=m=>{fails++;console.error('FAIL '+m);}, good=m=>console.log('ok   '+m);

function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
}
/* play the real season day by day (events auto-answered) up to month/day */
function playTo([m,d]){ const end=KD(m,d); let n=0;
  while(n++<400&&G.day<end){ G.live=null; G.res=null; G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
    if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
    (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){}
    advance('day'); }
  G.live=null; G.res=null; G.evs=[]; G.stops=[]; closeSheets(); return dsh(G.day); }
/* home card: header bottom vs kicker, children clipped by the card or by the main box */
function measureHome(){
  const card=document.querySelector('.hw-match'), main=card&&card.querySelector('.hw-match-main');
  if(!card||!main)return {err:'no card'};
  const cr=card.getBoundingClientRect(), hr=card.querySelector('header').getBoundingClientRect(), k=main.querySelector('.hw-kicker');
  const kr=k&&k.getBoundingClientRect();
  const clip=[];
  for(const el of main.querySelectorAll('.hw-kicker,.hw-sp,.hw-sp-face,.hw-sp b,.hw-match-teams,button.btn,.hw-mb,.hw-mside,.hw-mfoot')){
    const r=el.getBoundingClientRect(); if(!r.width||!r.height)continue;
    if(getComputedStyle(el).visibility==='hidden')continue;
    if(r.top<hr.bottom-1||r.bottom>cr.bottom+1||r.left<cr.left-1||r.right>cr.right+1)clip.push((el.className||el.tagName)+' '+[r.top,r.bottom,r.left,r.right].map(Math.round).join(','));
  }
  const vis=k?getComputedStyle(k).display!=='none'&&getComputedStyle(k).visibility!=='hidden':false;
  return {kicker:k?k.textContent:'', vis, kTop:kr&&Math.round(kr.top), hBot:Math.round(hr.bottom), cBot:Math.round(cr.bottom),
    over:main.scrollHeight-main.clientHeight, overW:main.scrollWidth-main.clientWidth, clip};
}
function measureDraft(){
  const t=document.querySelector('.candidate-table'); if(!t)return {err:'no table'};
  let w=t.parentElement; while(w&&w!==document.body&&!/(auto|scroll|hidden)/.test(getComputedStyle(w).overflowX))w=w.parentElement;
  const wr=w.getBoundingClientRect(), clip=[];
  const cells=[...t.querySelectorAll('thead th'),...[...t.querySelectorAll('tbody tr')].slice(0,3).flatMap(r=>[...r.children])];
  for(const c of cells){ if(getComputedStyle(c).display==='none')continue; const r=c.getBoundingClientRect(); if(!r.width)continue;
    if(r.right>wr.right+1||r.left<wr.left-1)clip.push((c.tagName==='TH'?'th ':'td ')+c.textContent.trim().slice(0,12)+' '+Math.round(r.left)+'-'+Math.round(r.right)+' > '+Math.round(wr.right)); }
  const ths=[...t.querySelectorAll('thead th')].map(th=>({t:th.textContent.trim(),title:th.title||th.dataset.tip||'',w:Math.round(th.getBoundingClientRect().width)}));
  return {wrapOver:w.scrollWidth-w.clientWidth, wrapCls:w.className, tblW:Math.round(t.getBoundingClientRect().width), wrapW:Math.round(wr.width), clip, ths,
    page:[document.documentElement.scrollWidth-document.documentElement.clientWidth, document.documentElement.scrollHeight-document.documentElement.clientHeight]};
}
(async()=>{
  const server=await startHtmlServer(file);
  const browser=await chromium.launch({executablePath:exe});
  if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
  const VPS=[[1366,768],[1280,720],[1920,1080],[390,844]];
  try{
    const ctx=await browser.newContext({viewport:{width:1366,height:768}}), page=await ctx.newPage(), errors=[];
    page.setDefaultTimeout(900000);
    page.on('pageerror',e=>errors.push(e.message)); await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(boot);
    for(const [screen,m,d] of [['home',5,12],['draft',8,20]]){
      console.log(screen,'day',await page.evaluate(playTo,[m,d]));
      for(const [w,h] of VPS){
        const vp=w+'x'+h, phone=w<700, strict=STRICT.has(vp);
        await page.setViewportSize({width:w,height:h});
        if(screen==='home'){
          await page.evaluate(()=>{ closeSheets(); UI.tab='home'; render(); }); await page.waitForTimeout(500);
          const m=await page.evaluate(measureHome);
          console.log(vp,'home',JSON.stringify(m));
          const okK=m.vis&&m.kTop>=m.hBot-1&&/\d+월 \d+일/.test(m.kicker);
          const okC=!m.clip.length&&m.over<=1&&m.overW<=1;
          const tag=vp+' home 다음 경기';
          if(strict||phone){ okK?good(tag+' date line visible below header ('+m.kicker+')'):bad(tag+' date line hidden/under header '+JSON.stringify(m)); okC?good(tag+' nothing clipped'):bad(tag+' clipped '+JSON.stringify(m)); }
        }else{
          await page.evaluate(()=>{ closeSheets(); UI.drv='list'; A.go('transfer:draft'); }); await page.waitForTimeout(600);
          const m=await page.evaluate(measureDraft);
          console.log(vp,'draft',JSON.stringify(m));
          const tag=vp+' draft list';
          if(strict||phone){ !m.clip.length&&m.wrapOver<=1?good(tag+' all columns inside the list ('+m.tblW+'/'+m.wrapW+')'):bad(tag+' columns clipped '+JSON.stringify({clip:m.clip,wrapOver:m.wrapOver})); }
          if(phone){ m.page[0]<=1?good(tag+' no page horizontal overflow'):bad(tag+' page horizontal overflow '+m.page[0]); }
          if(!phone){ m.page[1]<=1?good(tag+' no page scroll'):bad(tag+' page scrolls '+m.page[1]); }
          if(vp==='1366x768'){ /* sorting still works: 언론 순위 orders the 언론 column, 스카우트 순위 the 스카 column */
            const col=async(btn,head)=>{ await page.evaluate(b=>{ document.querySelector(`[data-a="dset"][data-v="sort:${b}"]`).click(); },btn); await page.waitForTimeout(400);
              return page.evaluate(h=>{ const t=document.querySelector('.candidate-table'); const i=[...t.tHead.rows[0].cells].findIndex(c=>c.textContent.trim()===h); const R=[...t.tBodies[0].rows].slice(0,8); return {v:R.map(r=>parseInt(r.cells[i].textContent,10)), id:R.map(r=>r.querySelector('.candidate-name')?.dataset.v).join()}; },head); };
            const asc=a=>a.length>2&&a.every((v,i)=>i===0||v>=a[i-1]);
            const pr=await col('press','언론'), sc=await col('rk','스카');
            asc(pr.v)&&asc(sc.v)&&pr.id!==sc.id?good(tag+' sort buttons reorder rows (언론 '+pr.v.slice(0,4)+' / 스카 '+sc.v.slice(0,4)+')'):bad(tag+' sort broken '+JSON.stringify({pr,sc})); }
        }
        if(SHOTS){ await page.evaluate(()=>document.querySelectorAll('#toast').forEach(n=>n.style.display='none'));
          await page.screenshot({path:path.join(SHOTS,`${screen}-${vp}-${TAG}.png`)}); }
      }
    }
    errors.length?bad('page errors '+errors.slice(0,2).join(' | ')):0;
    await ctx.close();
  }finally{ await browser.close(); await server.close(); }
  console.log(fails?`${fails} FAIL`:'PASS ui-1366-1212');
  process.exitCode=fails?1:0;
})().catch(e=>{ console.error(e); process.exitCode=1; });
