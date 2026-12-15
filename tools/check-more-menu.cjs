/* 선수 화면 위 행동: 설정 '선수 화면 버튼' 두 방식을 모두 본다(기기 저장 fo-act-mode).
   간단히(UI 2단계 2-2·2-1): 상황별 대표 동작 1개, 나머지는 ⋯ 안에서 두 번 안에 닿는다.
   모두 보이기(기본, 리아네트 11-16): ⋯ 없이 모든 동작이 버튼, 파란 버튼은 하나, PC는 줄바꿈·휴대폰은 가로 밀기, 화면 전체 스크롤 없음.
   메뉴는 aria-haspopup/aria-expanded, 항목 44px 이상, 휴대폰 도구 줄 28px 이상, 바깥 누르기·Esc로 닫힘(선수 화면은 그대로), 화살표로 이동. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'..',process.argv[2]||'index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height,touch] of [[390,844,true],[1366,768,false]]){
 const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 const fx=await p.evaluate(()=>{DEMO.on=false;FO_RNG=seededRand('menu-1216');newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+30;UI.title=false;A.go('home');
  const dom=domestic(G.user).filter(q=>!q.isP&&!q.prospect&&canExtend(q)).sort((a,b)=>a.age-b.age);const young=dom[0],ext=dom[dom.length-1];young.svc=0;ext.svc=Math.max(0,faSvc(ext)-1);
  const other=domestic((G.user+1)%10).find(q=>!q.prospect&&!(q.joinY>G.year));return {young:young.id,ext:ext.id,other:other.id,trade:tradeOpen()};});
 assert.ok(fx.trade,'트레이드 기간');
 assert.equal(await p.evaluate(()=>actModeAll()),true,'기본은 모두 보이기');await p.evaluate(()=>A.actMode('compact'));assert.equal(await p.evaluate(()=>localStorage.getItem('fo-act-mode')),'compact');
 const bar=width>=1100?'.detail-navigation .detail-acts':'.pf-toolbar .qacts';
 const open=async id=>{await p.evaluate(id=>{closeSheets();A.player(id);},id);await p.waitForTimeout(150);};
 const tap=async loc=>touch?loc.tap():loc.click();
 const more=bar+' > .mmenu:not(.pl-talk)',meet=bar+' > .mmenu.pl-talk';
 const b=p.locator(more+' .mmenu-b'),talk=p.locator(meet+' .mmenu-b'),ext=p.locator('.pf-ext-b:visible');
 const focused=loc=>loc.evaluate(e=>e===document.activeElement);
 // UI-FRAME: 28px for compact phone controls, 44px for stacked choices.
 // Also exercise the actual hit testing at both edges and the centre, including after sideways scrolling.
 const hit=async(loc,minH)=>{
  await loc.scrollIntoViewIfNeeded();
  const rect=await loc.evaluate(e=>{
   const {top,left,width,height}=e.getBoundingClientRect(),x=left+width/2,y=top+height/2;
   return {width,height,ok:[[x,y],[left+3,y],[left+width-3,y],[x,top+3],[x,top+height-3]].every(([a,b])=>e.contains(document.elementFromPoint(a,b)))};
  });
  assert.ok(rect.ok&&rect.height>=minH&&rect.width>=minH,loc+' 가림·누름 범위 '+JSON.stringify(rect));
 };
 const menuOpen=async(root,button,label)=>{
  assert.equal(await button.getAttribute('aria-haspopup'),'menu');
  assert.equal(await button.getAttribute('aria-expanded'),'false');
  assert.equal(await button.getAttribute('aria-label'),label);
  await tap(button);
  const panel=p.locator(root+' .mmenu-p'),items=p.locator(root+' .mmenu-i');
  assert.equal(await button.getAttribute('aria-expanded'),'true','열림');
  assert.ok(await panel.isVisible()&&await panel.getAttribute('id'));
  assert.equal(await panel.getAttribute('id'),await button.getAttribute('aria-controls'));
  assert.ok(await focused(items.first()),label+' 첫 항목 초점');
  for(const r of await items.evaluateAll(es=>es.map(e=>e.getBoundingClientRect().toJSON())))
   assert.ok(r.height>=44&&r.x>=-1&&r.x+r.width<=width+1&&r.y>=0&&r.y+r.height<=height+1,label+' 항목 44px·화면 안 '+JSON.stringify(r));
  for(const item of await items.all())await hit(item,44);
  return items;
 };
 const common=['시장 가치','트레이드 협상','매물 목록에 올리기','트레이드 불가로 지정',...(touch?[]:['연장 협상'])];
 // 1) 우리 선수(계약 여유): 대표 동작 면담, 나머지는 ⋯
 await open(fx.young);
 assert.equal(await p.locator(bar+' .act-main').innerText(),'면담','우리 선수 대표 동작은 면담');
 assert.equal(await p.locator(bar+' > .btn, '+bar+' > .mmenu').count(),3,'면담·선수와 만나기·더보기');
 if(touch){
  for(const loc of [p.locator(bar+' .act-main'),talk,b,ext])await hit(loc,28);
  const controls=await p.locator(bar+' .act-main, '+bar+' .mmenu-b').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().toJSON()));
  for(let i=1;i<controls.length;i++)assert.ok(controls[i].left-controls[i-1].right>=3,'간단히 버튼 사이 간격');
 }
 const social=await menuOpen(meet,talk,'선수와 만나기');
 assert.deepEqual(await social.evaluateAll(es=>es.map(e=>e.dataset.a)),['pTalk','pTalk']);
 assert.match(await social.first().innerText(),/차 한잔/);
 assert.match(await social.last().innerText(),/선수와 식사/);
 await p.keyboard.press('End');assert.ok(await focused(social.last()));
 await p.keyboard.press('Home');assert.ok(await focused(social.first()));
 await p.keyboard.press('Escape');assert.ok(await focused(talk),'만나기 초점 복귀');
 assert.equal(await talk.getAttribute('aria-expanded'),'false');
 // Backward traversal first reaches the menu's own trigger, then the previous button.
 for(const [key,target] of [['Tab',b],['Shift+Tab',talk]]){
  await tap(talk);await p.keyboard.press(key);
  assert.equal(await talk.getAttribute('aria-expanded'),'false');
  assert.ok(await focused(target),key+' 만나기 메뉴에서 도구 줄로');
 }
 await p.keyboard.press('Shift+Tab');assert.ok(await focused(p.locator(bar+' .act-main')),'만나기 앞 면담 버튼');
 const items=await menuOpen(more,b,'더보기'),labels=await items.allInnerTexts();
 for(const l of [...common,'이름·얼굴 바꾸기'])assert.ok(labels.includes(l),'메뉴에 '+l+' / '+labels.join(','));
 assert.ok(!labels.includes('면담'),'대표 동작은 메뉴에 다시 넣지 않음');
 assert.equal(await p.locator(more+' [data-a="pTalk"]').count(),0,'만나기와 더보기 동작 분리');
 if(touch)assert.ok(!labels.includes('연장 협상'),'휴대폰의 연장 협상은 별도 버튼');
 // 키보드: 첫 항목에 초점, 화살표로 이동, Esc는 메뉴만 닫고 초점은 ⋯로
 assert.equal(await p.evaluate(()=>document.activeElement.classList.contains('mmenu-i')),true,'열면 첫 항목 초점');
 await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),labels[1]);await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');assert.equal(await p.evaluate(()=>document.activeElement.textContent),labels[labels.length-1],'위 화살표 순환');
 await p.keyboard.press('Escape');assert.equal(await b.getAttribute('aria-expanded'),'false','Esc로 닫힘');assert.equal(await p.evaluate(()=>UI.sheet),fx.young,'Esc는 선수 화면을 닫지 않음');assert.ok(await focused(b),'초점이 ⋯로 돌아옴');
 await p.keyboard.press('Escape');await p.waitForTimeout(80);assert.equal(await p.evaluate(()=>UI.sheet),null,'메뉴가 닫혀 있으면 Esc는 원래대로 선수 화면을 닫음');
 // 바깥 누르기로 닫힘(휴대폰 바텀시트 바깥 누르기는 아래 버튼을 누르지 않음)
 await open(fx.young);await tap(p.locator(more+' .mmenu-b'));const tab0=await p.evaluate(()=>UI.ptab||'abil');
 if(touch)await p.touchscreen.tap(width/2,40);else await p.mouse.click(width/2,height-40);
 await p.waitForTimeout(80);assert.equal(await p.locator(more+' .mmenu-b').getAttribute('aria-expanded'),'false','바깥 누르면 닫힘');assert.equal(await p.evaluate(()=>UI.sheet),fx.young);if(touch)assert.equal(await p.evaluate(()=>UI.ptab||'abil'),tab0);
 // 두 번 안에: ⋯ → 매물 목록에 올리기
 await tap(p.locator(more+' .mmenu-b'));await tap(p.locator(more+' .mmenu-i',{hasText:'매물 목록에 올리기'}));await p.waitForTimeout(120);assert.equal(await p.evaluate(id=>!!G.players[id].listed,fx.young),true,'⋯ → 매물 올리기 두 번에');
 await open(fx.young);await tap(p.locator(more+' .mmenu-b'));await tap(p.locator(more+' .mmenu-i',{hasText:'트레이드 불가로 지정'}));await p.waitForTimeout(120);assert.equal(await p.evaluate(id=>!!G.players[id].noTrade,fx.young),true,'⋯ → 트레이드 불가 두 번에');
 await open(fx.young);await tap(p.locator(more+' .mmenu-b'));assert.ok(await p.locator(more+' .mmenu-i.on',{hasText:'트레이드 불가 해제'}).count(),'지정 상태 표시');await p.keyboard.press('Escape');
 // 2) PC는 연장 협상이 대표 동작, 휴대폰은 계약 옆 전용 버튼
 await open(fx.ext);
 const primary=p.locator(bar+' .act-main');
 assert.equal(await primary.innerText(),touch?'면담':'연장 협상');
 if(touch){assert.equal(await ext.innerText(),'연장 협상');await hit(ext,28);}
 await tap(touch?ext:primary);await p.waitForTimeout(120);
 assert.equal(await p.evaluate(()=>UI.ptab),'mgmt');assert.ok(await p.locator('#s-ext').isVisible(),'연장 협상 칸');
 await tap(b);assert.equal((await p.locator(more+' .mmenu-i').allInnerTexts()).includes('면담'),!touch,'면담 위치');await p.keyboard.press('Escape');
 // 3) 다른 구단 선수: 대표 동작 트레이드 협상, ⋯에 얻을 조건 보기·관심 선수
 await open(fx.other);assert.equal(await p.locator(bar+' .act-main').innerText(),'트레이드 협상');await tap(p.locator(more+' .mmenu-b'));const o=await p.locator(more+' .mmenu-i').allInnerTexts();assert.deepEqual(o,['얻을 조건 보기','관심 선수','이름·얼굴 바꾸기']);assert.equal(await talk.count(),0);
 await tap(p.locator(more+' .mmenu-i',{hasText:'관심 선수'}));await p.waitForTimeout(100);assert.ok(await p.evaluate(id=>(G.pwatch||[]).includes(id),fx.other),'⋯ → 관심 선수');
 await open(fx.other);await tap(p.locator(bar+' .act-main'));await p.waitForTimeout(150);assert.ok(await p.evaluate(id=>UI.trade&&UI.trade.get.includes(id),fx.other),'트레이드 협상으로 연결');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 없음');
 // 4) 모두 보이기(기본): ⋯ 없이 버튼, 파란 버튼 하나, 바로 누르면 실행
 await p.evaluate(id=>{A.actMode('all');blockRemove(id);G.players[id].noTrade=false;},fx.young);assert.equal(await p.evaluate(()=>localStorage.getItem('fo-act-mode')),'all');
 await open(fx.young);assert.ok(await talk.isVisible(),'모두 보이기에서도 만나기 유지');assert.equal(await p.locator(more).count(),0,'모두 보이기에는 ⋯ 없음');assert.equal(await p.locator(bar+' .btn.primary').count(),1,'파란 버튼은 하나');
 const all=await p.locator(bar+' > .btn').allInnerTexts();for(const l of ['면담',...common])assert.ok(all.includes(l),'버튼에 '+l+' / '+all.join(','));
 const geo=async()=>p.evaluate(b=>{const e=document.querySelector(b),r=e.getBoundingClientRect(),B=[...e.querySelectorAll(':scope>.btn')].map(x=>x.getBoundingClientRect());return {sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,iw:innerWidth,ih:innerHeight,right:r.right,es:e.scrollWidth,ec:e.clientWidth,ox:getComputedStyle(e).overflowX,rows:new Set(B.map(x=>Math.round(x.top))).size,minH:Math.min(...B.map(x=>x.height))};},bar);
 { const g=await geo();assert.ok(g.sw<=g.iw+2,'가로 넘침 없음 '+JSON.stringify(g));if(touch){assert.equal(g.rows,1,'휴대폰은 한 줄');assert.ok(g.ox==='auto'||g.es<=g.ec+1,'넘치면 가로로 밀기 '+JSON.stringify(g));assert.ok(g.minH>=28,'28px');await hit(ext,28);for(const item of await p.locator(bar+' > .btn, '+meet+' .mmenu-b').all())await hit(item,28);}else assert.ok(g.right<=g.iw+1&&g.es<=g.ec+1,'PC는 잘리지 않고 줄바꿈 '+JSON.stringify(g)); }
 if(!touch)for(const [w,h] of [[1366,768],[1920,1080],[1440,900]]){await p.setViewportSize({width:w,height:h});await open(fx.young);await p.waitForTimeout(150);const g=await geo();assert.ok(g.sw<=g.iw+2&&g.sh<=g.ih+2,w+' 화면 전체 스크롤 없음 '+JSON.stringify(g));assert.ok(g.right<=g.iw+1&&g.es<=g.ec+1,w+' 버튼 줄 잘림 없음 '+JSON.stringify(g));
  if(w===1440&&process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await p.screenshot({path:path.join(process.env.REVIEW_OUT,'player-buttons-all-1440.png'),scale:'css'});await p.evaluate(()=>A.actMode('compact'));await open(fx.young);await p.screenshot({path:path.join(process.env.REVIEW_OUT,'player-buttons-compact-1440.png'),scale:'css'});await p.evaluate(()=>A.actMode('all'));}}
 if(!touch){await p.setViewportSize({width,height});await open(fx.young);}
 await tap(p.locator(bar+' > .btn',{hasText:'매물 목록에 올리기'}));await p.waitForTimeout(120);assert.equal(await p.evaluate(id=>!!G.players[id].listed,fx.young),true,'모두 보이기: 매물 올리기 한 번에');
 await open(fx.young);assert.ok(await p.locator(bar+' > .btn',{hasText:'매물 목록에서 빼기'}).count(),'매물 빼기 버튼');
 await open(fx.other);const ot=await p.locator(bar+' > .btn').allInnerTexts();assert.deepEqual(ot,['트레이드 협상','얻을 조건 보기',(await p.evaluate(id=>(G.pwatch||[]).includes(id),fx.other))?'관심 해제':'관심 선수'],'다른 구단 선수 버튼 '+ot.join(','));
 // 설정 › 게임 설정 카드
 await p.evaluate(()=>{closeSheets();A.go('club');});const card=await p.evaluate(()=>actModeCard());assert.ok(card.includes('모두 보이기')&&card.includes('간단히(⋯ 메뉴)')&&/data-v="all" class="on"/.test(card),'설정 카드');
 if(process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await p.screenshot({path:path.join(process.env.REVIEW_OUT,'more-menu-'+width+'.png'),scale:'css'});}
 assert.deepEqual(errors,[]);console.log(width+'×'+height+' 간단히(대표 동작·만나기/더보기 분리·메뉴 항목 44px·누름 범위·Tab·Esc·바깥 누르기·화살표·두 번 안에 닿기)·모두 보이기(버튼·줄바꿈/가로 밀기·전체 스크롤 없음)·설정 통과');await c.close();
}
}finally{await browser?.close();await server.close();}console.log('더보기 메뉴 검사 통과');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
