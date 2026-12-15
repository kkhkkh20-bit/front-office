// Reproduce the actual game, offline, on both revisions. Run from the repository:
// node tools/ui-review-1213.cjs path/to/index.html path/to/shot-directory
// WIDTHS=1366,390 ROUTES='roster:|staff:anl' selects a smaller pass.
// The only changed data is in this disposable browser context. Never open a save.
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {startHtmlServer} = require('./lib/ui-server.cjs');

function seedReview(){
  DEMO.on=false;
  FO_RNG=FrontOfficeCore.createSeededRandom(1213);
  localStorage.setItem('fo_snd','0');
  newGame(6);
  fdStart(); fdAdvance(false);
  let n=0;
  while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.tut={done:true,step:99};
  G.medSet=true;
  UI.title=false;
  UI.trimHidden=true;
  G.entryY=G.year;
  for(const t of G.teams)setEntry(t.id);
  const dates=Object.keys(G.cal.sched).map(Number).filter(d=>d>=G.cal.open).slice(0,10);
  for(const day of dates){
    G.day=day;
    for(const [h,a] of G.cal.sched[day])applyGame(day,h,a,simGame(day,h,a,false),false);
  }
  G.stops=[]; G.evs=[]; G.live=null; G.res=null; G.day=KD(6,1);
  const mine=domestic(G.user).filter(p=>!p.ys&&p.e1);
  const best=pit=>mine.filter(p=>!!p.isP===pit).sort((a,b)=>ovr(b)-ovr(a))[0].id;
  const f=window.reviewSeed={bat:best(false),pit:best(true),team:G.user,day:G.day};
  A.go('roster:list');
  return f;
}

function reviewRoutes(){
  const first=[
    ['roster:list','선수 명단'],['player:bat','야수 프로필'],['player:pit','투수 프로필'],
    ['player:story','경력·수상'],['roster:pit','투수 명단'],['transfer:foreign','외국인'],
    ['inbox','소식함'],...(typeof gpPrepView==='function'?[['gp:prep','경기 준비']]:[]),['gp:def','수비'],['gp:off','공격'],['gp:pit','투수'],
    ['club:info','구단 정보'],['league:stand','순위'],['home','홈'],['cal','일정'],['overseas','해외 리그']
  ];
  const roster=rosterTabs().RT.filter(([k])=>!['gplan','list','traits'].includes(k)).map(([k,l])=>['roster:'+k,l]);
  // The old club's book and the new Settings book share one comparison ID.
  const pages=Object.entries(SUBS).flatMap(([t,a])=>a.flatMap(([k,l])=>
    t==='cfg'&&k==='traits'?[]:t==='cfg'&&k==='info'?[['cfg:traits','특성 도감'],['cfg:info',l]]:[[t+':'+k,l]]));
  const extras=[
    ['transfer:net','해외 스카우트망'],['club:ops','마케팅·이벤트'],
    ['club:indoor','실내 연습장'],['club:weight','웨이트장'],['club:seat','홈구장과 관람석'],['club:bus','구단 버스'],
    ['staff:frontOffice','프런트 부서 현황'],['staff:frontCandidates','프런트 팀장 후보'],
    ['staff:posts','보직 관리'],['staff:coachCard','수석코치 인물 카드'],['staff:managerCard','감독 인물 카드'],
    ['staff:coachRelation','코치 관계·성향'],['staff:coachStudy','코치 구단 지원 연수'],
    ['staff:scoutCard','스카우트 인물 카드'],['staff:analystCard','분석원 인물 카드'],
    ['staff:coachMarket','코치 후보 비교'],['staff:marketCards','코치 후보 카드'],['staff:otherCoach','다른 구단 코치'],
    ['staff:trainDefense','수비 훈련과 지원 코치'],['staff:scoutTeam','스카우트 팀'],['staff:map','국내 스카우트망'],['staff:scoutBoard','스카우트 배치'],['staff:anlMarket','분석원 후보'],
    ['player:foreign','외국인 후보 프로필'],['roster:all','야수 전체'],['roster:end','선수 명단 맨 아래'],['cfg:traitsEnd','특성 도감 맨 아래'],['staff:anl9','분석원 9명'],['staff:uneven','분석원 4·2·3명'],['staff:single','분석원 9·0·0명'],
    ['transfer:signed','계약 선수와 관찰 명단'],['roster:status','긴 이름·부상·복수 상태'],
    ['player:sit','상황판'],['player:dev','선수 육성'],['player:report','선수 보고서'],['player:rec','선수 기록'],
    ['player:inj','부상 이력'],['player:bip','타구 분석'],['player:analysis','선수 분석'],['player:bio','일대기'],['player:mgmt','선수 계약'],
    ['me','단장 프로필'],['home:winter','첫 겨울 할 일'],['home:winterAll','첫 겨울 전체 보기'],['home:winterEmpty','지금 할 일이 없는 날']
  ];
  return [...new Map([...first,...roster,...pages,...extras])];
}

// Save and restore fixture changes between views, including on a repeated capture.
function openReview(route){
  closeSheets();
  const f=window.reviewSeed;
  if(f.restore){f.restore();delete f.restore;}
  UI.seg='bat';UI.rscope='one';
  UI.it=UI.it||{};
  UI.ff={t:'yb',r:'all',s:'rk'};
  UI.it.fview='market';UI.smkSrc='free';UI.smkK='mgr';
  UI.coachCards=false;UI.cslotOpen=null;UI.cmkOpen=null;UI.crole='all';
  UI.cmkView='t';UI.psTab='main';UI.tcFocus=null;UI.tcPhone=null;UI.sfPost=null;
  if(typeof tipHide==='function')tipHide();
  if(route==='me'){
    const profile=G.gmP;
    G.gmP={name:'황준형',bg:'corp',age:38,y0:G.year,face:'p8:0',bgDone:true,voice:null,female:false};
    f.restore=()=>{G.gmP=profile;};
    A.go('me');
  }else if(route.startsWith('home:winter')){
    // A separate winter-start game. Both builds get the same real occupied slots.
    const old=G, rng=FO_RNG, all=UI.winAll;
    if(!window.reviewWinter){
      FO_RNG=seededRand('onboard-winter-ui'); newGame(3,{real:true});
      G.cfg={...G.cfg,hard:false}; UI.title=false;
      window.reviewWinter=G;
    }
    G=window.reviewWinter;
    const flags=G.tutFlags;
    if(route==='home:winterEmpty')G.tutFlags={...flags,hold:true};
    UI.winAll=route==='home:winterAll'?G.tut.win:null;
    f.restore=()=>{G.tutFlags=flags;G=old;FO_RNG=rng;UI.winAll=all;};
    A.tab('home');
    if(!document.querySelector('.hw-win'))throw Error('Missing winter guide');
  }else if(route.startsWith('player:')){
    const international=route==='player:foreign';
    A.go(international?'transfer:foreign':'roster:list');
    const chosen=international?G.fmarket.map(id=>G.players[id]).find(p=>p&&!p.isP&&p.foreign==='용병'&&p.team==null).id:['player:pit','player:inj'].includes(route)?f.pit:f.bat;
    A.player(chosen);
    const tab=['player:pit','player:bat','player:foreign'].includes(route)?'abil':route.slice(7);
    A.ptab(tab);
    if(UI.ptab!==tab)throw Error('Player tab unavailable '+tab);
  }else if(route.startsWith('gp:')){
    UI.gpTab=route.slice(3);A.go('roster:gplan');
  }else if(route==='cfg:traits'||route==='cfg:traitsEnd'){
    if(typeof A.traitBookGo==='function')A.traitBookGo('');
    else A.go(SUBS.cfg.some(([key])=>key==='traits')?'cfg:traits':'roster:traits');
  }else if(['roster:all','roster:end','roster:pit','roster:status'].includes(route)){
    if(route==='roster:status'){
      const q=G.players[f.pit], before={...q}, list=G.shortlist;
      Object.assign(q,{name:'라이넬 마르티네스',injOut:36,foreign:'용병',nat:'도미니카',wantOut:true});
      G.shortlist=[...new Set([...(list||[]),q.id])];
      f.restore=()=>{G.players[f.pit]=before;G.shortlist=list;};
    }
    const full=route==='roster:all'||route==='roster:end';
    UI.seg=full?'bat':'pit';UI.rscope=full?'all':'one';
    A.go('roster:list');
  }else if(['staff:scoutCard','staff:analystCard'].includes(route)){
    const scout=route==='staff:scoutCard';
    A.go(scout?'staff:scouts':'staff:anl');
    A.person((scout?'sc:':'an:')+(scout?G.scouts:G.analysts)[0].id);
  }else if(['staff:posts','staff:coachCard','staff:coachRelation','staff:coachStudy','staff:managerCard'].includes(route)){
    UI.coachCards=route==='staff:posts';
    A.go('staff:coach');
    if(route!=='staff:posts')A.person(route==='staff:managerCard'?'mgr':'c:hc');
    if(route==='staff:coachRelation'||route==='staff:coachStudy'){
      A.psTab(route==='staff:coachRelation'?'rel':'study');
      if(!document.querySelector('.ps-body.pst-'+UI.psTab))throw Error('Staff tab unavailable '+route);
    }
  }else if(['staff:coachMarket','staff:marketCards','staff:otherCoach','staff:anlMarket'].includes(route)){
    UI.smkK=route==='staff:anlMarket'?'an':'coach';
    UI.smkSrc=route==='staff:otherCoach'?'oth':'free';
    UI.cmkView=route==='staff:marketCards'?'c':'t';
    A.go('staff:smkt');
  }else if(['staff:scoutTeam','staff:map','staff:scoutBoard'].includes(route)){
    UI.scArea=route==='staff:map'?'대구·경북':null;
    UI.it.scoutpg=route==='staff:map'?'map':route==='staff:scoutBoard'?'board':'team';
    A.go('staff:scouts');
  }else if(route==='staff:train'||route==='staff:trainDefense'){
    UI.it.mg_staff_train='tc';
    UI.tcFocus=route==='staff:trainDefense'?'def':null;
    A.go('staff:train');
  }else if(route==='transfer:net'){
    UI.it.fview='net';if(fmOn())UI.ff.t='asia';
    A.go('transfer:foreign');
  }else if(['staff:anl9','staff:uneven','staff:single'].includes(route)){
    const existing=anaList();
    const list=existing.concat(anaMarket().slice(0,9-existing.length));
    G.analysts=list.map((a,i)=>{
      const role=route==='staff:single'||(route==='staff:uneven'&&i===1)?'opp':['opp','trk','vid'][i%3];
      const skill=i<4?5:i<7?4:3;
      const staff=staffProfile(a,'analyst');
      return {...a,staff:{...staff,office:{...staff.office,[role]:i===6||i===5?-7:6}},
        role,skill,sal:ANA_SAL[skill],since:i===7?G.day-3:-999};
    });
    f.restore=()=>{G.analysts=existing;};
    A.go('staff:anl');
  }else if(route==='staff:frontOffice'||route==='staff:frontCandidates'){
    const old=G,oldUI={foSel:UI.foSel,foOrder:UI.foOrder,foYrs:UI.foYrs};
    f.restore=()=>{G=old;Object.assign(UI,oldUI);};
    G=structuredClone(old);
    withRng(1213,()=>{
      G.day=dnum(G.year,11,1);frtInit();
      for(const d of ['ops','dev','mkt','intl']){
        for(const r of d==='dev'?['h','s']:['h']){
          const [best]=frtCands(G.user,d,r,true).sort((a,b)=>b.ab-a.ab);
          const err=frtHire(d,r,best.c.id,2);if(err)throw Error(err);
        }
      }
    });
    UI.foOrder='ability';UI.foYrs=2;UI.foSel=route==='staff:frontCandidates'?'ops:h':null;
    A.go('staff:front');
    if(!document.querySelector('[data-a="foAuto"]'))throw Error('November staff unavailable');
  }else if(/^club:(indoor|weight|seat|bus)$/.test(route)){
    const k=route.slice(5),sel=UI.invSel;
    f.restore=()=>{UI.invSel=sel;};
    UI.invSel=k==='bus'?'bus':k==='seat'?'stad:seat':'fac:'+k;
    A.go('club:inv');
  }else if(route==='transfer:signed'){
    const pool=G.fmarket.map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.foreign==='용병');
    const chosen=[...pool.filter(p=>p.isP).slice(0,2),pool.find(p=>!p.isP)];
    const watch=G.fwatch;
    for(const q of chosen)G.players[q.id]={...q,team:G.user,fy:G.year,sal:q.ask,rsy:0};
    G.fwatch=pool.filter(p=>!chosen.includes(p)).slice(0,5).map((q,i)=>({id:q.id,k:i*14+2,dk:i*2}));
    f.restore=()=>{for(const q of chosen)G.players[q.id]=q;G.fwatch=watch;};
    A.go('transfer:foreign');
  }else A.go(route);
  window.scrollTo(0,0);
}

async function reviewBrowser(file,{site=false}={}){
  const server=site?await require('./lib/site-server.cjs').startSiteServer(file):await startHtmlServer(file);
  const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
  let browser;
  try{browser=await chromium.launch(exe?{executablePath:exe}:{});}
  catch(e){await server.close();throw e;}
  async function prepare(width,height){
    const phone=width<700||height<500;
    const page=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:phone,isMobile:phone,deviceScaleFactor:1});
    page.setDefaultTimeout(120000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // The normal test server only serves the single compiled document.
    // Fulfil its same-origin images from this checkout and block other requests.
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(site)return url.startsWith(server.url)?r.continue():r.abort();
      if(url===server.url)return r.continue();
      if(!url.startsWith(server.url+'assets/'))return r.abort();
      const name=new URL(url).pathname;
      if(!/^\/assets\/[\w/.+-]+\.(webp|jpg|png|svg)$/i.test(name)||name.includes('..'))return r.abort();
      const disk=path.join(path.dirname(path.resolve(file)),name);
      return fs.existsSync(disk)?r.fulfill({path:disk}):r.abort();
    });
    await page.goto(server.url);
    if(site){
      // A first visit can show release notes before the menu can open.
      const ok=page.locator('.tpn-ok:visible');
      if(await ok.count()){
        if(phone)await ok.tap();else await ok.click();
        await ok.waitFor({state:'hidden'});
        console.log('PASS',width,'first-launch update acknowledgement');
      }
      await page.evaluate(()=>window.fronttimeOpen());
    }
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    const state=await page.evaluate(seedReview);
    const settle=async(ms=150)=>{
      await page.waitForTimeout(ms);
      // A thumbnail may be decoded before the high-resolution portrait
      // arrives. Wait for the real coalesced repaint before taking pictures.
      await page.waitForFunction(()=>!_faceRfT&&Object.values(F6IMG).every(im=>im.ok||im.bad),null,{timeout:90000});
      await page.evaluate(async()=>{
        await document.fonts.ready;
        const visible=[...document.images].filter(i=>i.offsetWidth&&i.getBoundingClientRect().top<innerHeight);
        await Promise.all(visible.map(i=>i.decode().catch(()=>{})));
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      });
    };
    const go=async route=>{
      await page.evaluate(openReview,route);
      await settle(/^(gp|player):|^transfer:/.test(route)?550:300);
      if(/^club:(indoor|weight|seat|bus)$/.test(route)){
        const k=route.slice(5);
        if(!await page.locator('.fvx-t:visible').count()){
          const selector=k==='seat'?'.isostad':'#fci-'+k;
          await page.evaluate(s=>workspaceReveal(s),selector);
          await settle(180);
          const card=page.locator(selector).first();
          await card.scrollIntoViewIfNeeded();
          const open=card.locator('.venue-mini .venue-expand');
          if(await open.count())await open.click();
          await card.evaluate(e=>e.scrollIntoView({block:'start'}));
          await settle(300);
        }else if(await page.locator('.fvx-t.on').getAttribute('data-v')!==
          (k==='bus'?'bus':k==='seat'?'stad:seat':'fac:'+k))throw Error('wrong facility '+k);
      }
      // These two pictures show the furthest position of the actual list.
      // check-mobile-scroll-1213 separately checks native touch input and back.
      if(route==='roster:end'||route==='cfg:traitsEnd'||route==='roster:all'){
        await page.evaluate(route=>{
          const el=document.querySelector(route==='cfg:traitsEnd'?'.trait-book-body':'.roster-list>.ws-scroll');
          if(!el)throw Error('list missing '+route);
          el.scrollTo(0,route==='roster:all'?0:el.scrollHeight);
        },route);
        await settle();
      }
      if(route==='staff:trainDefense'&&await page.locator('[data-a=tcFocus][data-v=def][aria-expanded=false]').count()){
        await page.locator('[data-a=tcFocus][data-v=def]').click();
        await settle();
      }
    };
    await settle(700);
    return {page,errors,state,go,settle};
  }
  return {prepare,close:async()=>{await browser.close();await server.close();}};
}

// The first visible content edge must be shared by routes and sheets. Measure
// against the live shell, not absolute device coordinates or a guessed header.
function pageEdge(){
  const compact=innerWidth<1100;
  const sheet=document.querySelector('#sheet .sheet.detail-page');
  const main=sheet||document.querySelector('main.content');
  const rect=e=>e.getBoundingClientRect();
  const children=e=>Array.from(e.children).filter(n=>n.offsetWidth&&n.offsetHeight&&n.checkVisibility()&&getComputedStyle(n).position!=='fixed');
  const first=children(main);
  let top=first[0];
  if(!top)throw Error('Empty content area');
  if(top.matches('.ws-page,.tf,.roster-special'))top=children(top)[0]||top;
  const b=rect(top),outer=rect(sheet?top:main);
  // On tablets the budget occupies part of the top row. Its container
  // defines the right edge. Exclude native scrollbars on detail screens.
  const rail=compact?0:rect(document.querySelector('#app .fmside')).right;
  const frameBottom=compact?rect(sheet?document.getElementById('sheet'):main).top:rect(document.querySelector('#app .fmtop')).bottom;
  const rightEdge=compact&&sheet?rect(sheet).right:innerWidth;
  const nav=top.matches('.detail-navigation');
  const measure=v=>Math.round(v*10)/10;
  const row=top.matches('nav.subtabs')?children(top.parentElement)[1]:null;
  const next=row?.matches('.sec-row2')?children(row)[0]:row;
  return {y:measure(b.top-frameBottom),left:measure(outer.left-rail),right:measure(rightEdge-outer.right),
    next:next?measure(rect(next).top-b.bottom):null,
    first:top.className,toolbar:nav?measure(b.height):null,below:nav&&first[1]?measure(rect(first[1]).top-b.bottom):null};
}

function reviewMeasure(){
  const doc=document.scrollingElement;
  const all=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth&&e.offsetHeight&&e.checkVisibility());
  const rowHeights=[...new Set(all('.rt-slot tbody tr.click').map(e=>e.offsetHeight))];
  const metrics={};
  for(const e of all('#app :is(.btn,.tc-i,.ui-ctl,select,.seg>button,.pgr>button,.chips>button,.ibx-q,.ibx-opt),#sheet :is(.btn,select,.ui-ctl,.seg>button)')){
    const sz=e.offsetHeight;
    (metrics[sz]??=new Set()).add(e.dataset.a||e.className||e.tagName);
  }
  const buttons=Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,[...v]]));
  // The outer viewport can have zero overflow while an entire panel is
  // unreachable. Flag lost descendants inside clipping containers, and
  // same-axis nested scrollers. These are leads for manual/gesture checks.
  const name=e=>(e.id?'#'+e.id:e.classList.length?'.'+[...e.classList].slice(0,3).join('.'):e.tagName.toLowerCase());
  const hidden=[],double=[],spills=[],lostText=[];
  const root=document.querySelector('#sheet .detail-page,#sheet .sheet-body,.dcontent')||document.querySelector('main.content');
  const range=document.createRange();
  for(const e of root?.querySelectorAll('*')||[]){
    if(e.clientHeight<4||e instanceof SVGElement||e.closest('[inert]'))continue;
    const gap=e.scrollHeight-e.clientHeight,wide=e.scrollWidth-e.clientWidth;
    if(gap<=4&&wide<=2)continue;
    const s=getComputedStyle(e);
    if(s.visibility==='hidden'||!e.checkVisibility())continue;
    const b=e.getBoundingClientRect();
    // A touch target expanded by ::before can increase scrollHeight with no
    // layout fault. Inspect text ranges instead of counting the pseudo-element.
    let overflow=0;
    for(const child of e.childNodes){
      if(child.nodeType!==3||!child.nodeValue.trim())continue;
      range.selectNodeContents(child);
      for(const r of range.getClientRects()){
        if(r.width<1||r.height<1)continue;
        overflow=Math.max(overflow,r.bottom-b.bottom,b.top-r.top);
        if(r.right>b.right+2&&/hidden|clip/.test(s.overflowX)&&s.textOverflow!=='ellipsis'&&s.writingMode==='horizontal-tb'){
          lostText.push([name(e),Math.round(r.right-b.right),child.nodeValue.trim().slice(0,20)]);break;
        }
      }
    }
    if(overflow>3&&e.matches('button,label,.ui-bar,.card,select,.seg,span,b,em,i,td,th')){
      spills.push([name(e),Math.round(overflow),e.textContent.trim().slice(0,20)]);
    }
    if(gap<=4)continue;
    if(/hidden|clip/.test(s.overflowY)&&gap>10){
      const lost=[...e.children].filter(c=>c.getBoundingClientRect().bottom>b.bottom+6&&getComputedStyle(c).position!=='fixed');
      if(lost.length)hidden.push([name(e),gap,name(lost.at(-1))]);
    }else if(/scroll|auto/.test(s.overflowY)){
      for(let a=e.parentElement;a&&a!==doc;a=a.parentElement){
        if(a.scrollHeight>a.clientHeight+4&&/scroll|auto/.test(getComputedStyle(a).overflowY)){
          double.push([name(e),gap,name(a),a.scrollHeight-a.clientHeight]);break;
        }
      }
    }
  }
  // Flex shrinking can paint text over its neighbour even when both
  // button boxes are inside the bar and the page has no overflow.
  const tabSpills=[];
  for(const b of all('nav.subtabs button,nav.sec-row2 button,.seg.ptabs>button,.seg.itabs>button')){
    const rect=b.getBoundingClientRect();
    for(const text of b.childNodes){
      if(text.nodeType!==3||!text.nodeValue.trim())continue;
      range.selectNodeContents(text);
      const r=range.getBoundingClientRect();
      if(!r.width)continue;
      const gap=Math.min(r.left-rect.left,rect.right-r.right);
      if(gap<2)tabSpills.push([b.textContent.trim().slice(0,26),Math.round(gap)]);
    }
  }
  // Check actual hit testing as well as geometry. An enlarged ::before
  // target can intercept a tap inside a different, fully visible control.
  const touchConflicts=[];
  if(navigator.maxTouchPoints){
    const targets='button,select,input:not([type=hidden]),textarea,a[href],a.pl,a.ml,a.tl,.lnk';
    const hit=(x,y)=>document.elementFromPoint(x,y)?.closest(targets);
    for(const b of all(targets)){
      const r=b.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
      if(r.height<12||x<0||x>=innerWidth||y<0||y>=innerHeight||hit(x,y)!==b)continue;
      for(const [sx,sy] of [[x,r.top+1.5],[x,r.bottom-1.5],[r.left+1.5,y],[r.right-1.5,y]]){
        const other=hit(sx,sy);
        if(!other||other===b||b.contains(other)||other.contains(b))continue;
        const t=other.getBoundingClientRect();
        // Chromium rounds hit tests to device pixels. Allow a single pixel.
        if(sy>t.bottom+1||sy<t.top-1||sx<t.left-1||sx>t.right+1){
          touchConflicts.push([b.dataset.a||name(b),other.dataset.a||name(other),Math.round(sx),Math.round(sy)]);
        }
      }
    }
  }
  const nav=all('aside.fmside button,nav.bnav button,.fm2 nav.subtabs button').map(e=>e.dataset.v);
  return {x:doc.scrollWidth-innerWidth,y:doc.scrollHeight-innerHeight,rowHeights,buttons,nav,hidden,double,tabSpills,touchConflicts,spills:spills.slice(0,8),lostText:lostText.slice(0,8),
    title:(document.querySelector('.fm-context strong,.top .club')?.innerText||'').slice(0,50)};
}

// Flag visible labels with no surface between them and a potentially white
// wallpaper. This is a review aid: gradient and image layers need a visual check.
function reviewWallpaper(){
  const root=document.documentElement,previous=root.dataset.foBg;
  const uncovered=[],cache=new WeakMap();
  const back=el=>{
    if(!el||el===document.body)return 1;
    if(cache.has(el))return cache.get(el);
    const st=getComputedStyle(el);
    let factor=0;
    if(st.backgroundImage==='none'){
      const bg=st.backgroundColor;
      const match=bg.match(/(?:, |\/ )([.\d]+)\)$/);
      const alpha=bg.startsWith('rgba')||bg.includes('/')?Number(match?.[1]??1):1;
      if(alpha<.75)factor=(1-alpha)*back(el.parentElement);
    }
    cache.set(el,factor);
    return factor;
  };
  const tag=el=>el.id?'#'+el.id:typeof el.className==='string'&&el.className?el.className.slice(0,56):el.tagName;
  try{
    root.dataset.foBg='solid';
    for(const part of document.querySelectorAll('#app main,#sheet>.sheet')){
      const it=document.createTreeWalker(part,NodeFilter.SHOW_TEXT);
      for(let t=it.nextNode();t;t=it.nextNode()){
        const v=t.textContent.trim(),el=t.parentElement;
        if(!v||!el||!el.offsetWidth||el.closest('option,style,script,svg,template')||back(el)<.55)continue;
        const range=document.createRange();
        range.selectNodeContents(t);
        const r=range.getBoundingClientRect();
        if(!r.width||!r.height||r.right<=0||r.left>=innerWidth||r.top>=innerHeight||r.bottom<=0)continue;
        const hit=document.elementFromPoint((Math.max(0,r.left)+Math.min(innerWidth,r.right))/2,(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2);
        if(!hit||!(hit===el||el.contains(hit)||hit.contains(el)))continue;
        uncovered.push([tag(el),tag(el.parentElement),v.slice(0,26),Math.round(r.left),Math.round(r.top)]);
        if(uncovered.length>=24)return uncovered;
      }
    }
    return uncovered;
  }finally{
    if(previous==null)delete root.dataset.foBg;
    else root.dataset.foBg=previous;
  }
}

async function capture(file,out){
  const app=await reviewBrowser(file);
  fs.mkdirSync(out,{recursive:true});
  const routesFilter=new RegExp(process.env.ROUTES||'.*');
  try{
    for(const w of (process.env.WIDTHS||'1366,390').split(',').map(Number)){
      const h=w<700?844:w===1280?720:w>=1600?900:768;
      const {page,state,errors,go}=await app.prepare(w,h);
      const routes=await page.evaluate(reviewRoutes);
      const metrics={};
      fs.writeFileSync(path.join(out,'routes.json'),JSON.stringify(routes,null,1));
      console.log('Review',w,h,JSON.stringify(state),routes.length);
      for(const [route] of routes){
        if(!routesFilter.test(route))continue;
        await go(route);
        const m=metrics[route]=await page.evaluate(reviewMeasure);
        m.edge=await page.evaluate(pageEdge);
        const full=path.join(out,w+'-'+route.replace(':','-')+'.png');
        if(!process.env.NOSHOT)await page.screenshot({path:full,animations:'disabled'});
        if(process.env.WALL_AUDIT)m.wallpaper=await page.evaluate(reviewWallpaper);
        console.log(w,route,m.x,m.y,m.rowHeights.join(','));
        fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify({state,metrics,errors}));
      }
      if(errors.length)throw new Error(errors.join('\n'));
      await page.close();
    }
  }finally{await app.close();}
}
module.exports={seedReview,reviewBrowser,reviewRoutes,reviewMeasure,openReview,pageEdge,reviewWallpaper};
if(require.main===module){
  const [file,out]=process.argv.slice(2);
  if(!file||!out)throw Error('Usage: node tools/ui-review-1213.cjs path/to/index.html output-directory');
  capture(file,out).catch(e=>{console.error(e);process.exitCode=1;});
}
