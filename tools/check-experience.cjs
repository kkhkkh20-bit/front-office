const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium,devices}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{buildSite();const s=await startSiteServer(path.resolve(__dirname,'../site'));let b;try{b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [name,device]of [['phone',devices['iPhone 13']],['tablet',devices['iPad Mini']]]){const c=await b.newContext(device),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await openSiteGame(p,s.url);await p.waitForFunction(()=>typeof newGame==='function');
await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.fOkY=G.year;CUR_SLOT=1;SLOT_NEW=true; /* 실제 새 게임(startGo)처럼 진행 중인 게임의 슬롯을 정해 둔다: 없으면 curSlot()이 활성 슬롯을 따라가, 가져오기가 활성 슬롯을 바꾸는 순간 '진행 중인 게임이 바뀜'으로 본다(7f1a6ef0) */UI.title=false;A.go('home');});
await p.evaluate(()=>A.player(domestic(G.user).find(p=>!p.fdPool&&!p.prospect).id));assert.equal(await p.locator('.ball-card,[data-a="cardFlip"]').count(),0,'선수 카드(수집형) 화면은 뺐음');
if(process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await p.screenshot({path:path.join(process.env.REVIEW_OUT,name+'-profile.png'),scale:'css'});}
if(await p.locator('.player-tab-select').isVisible())await p.locator('.player-tab-select').selectOption('abil');else await p.locator('.ptabs [data-v="abil"]').tap();await p.locator('.pf-more>summary').tap();await p.evaluate(()=>window._readingNode=document.querySelector('.pf-more'));const touch=await p.context().newCDPSession(p);const gesture={x:device.viewport.width*.8,y:device.viewport.height*.65};await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gesture]});for(let step=1;step<=6;step++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:gesture.x,y:gesture.y-step*30}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();assert.ok(await p.locator('.pf-more').evaluate(el=>el.open),'actual reading swipe retains expanded details');const width=device.viewport.width;for(const height of [device.viewport.height-70,device.viewport.height-20,device.viewport.height-50]){await p.setViewportSize({width,height});await p.waitForTimeout(220);assert.ok(await p.evaluate(()=>document.querySelector('.pf-more')===_readingNode&&_readingNode.open),'height-only resize retains node and disclosure');}await p.evaluate(()=>render());assert.ok(await p.locator('.pf-more').evaluate(el=>el.open),'an explicit render also keeps disclosure open');
await p.evaluate(()=>closeSheets());await p.setViewportSize(device.viewport);await p.waitForTimeout(200);
// 휴대폰의 한 스크롤 영역과 태블릿의 개별 표 영역에서 같은 높이 기준을 검사한다.
const groupAt=async i=>{
  const button=p.locator('.ws-pages [data-ws-page="'+i+'"]');
  if(await button.isVisible())await button.tap();
  else await p.locator('select.ws-sel:visible').selectOption(String(i));
  assert.equal(await button.getAttribute('aria-current'),'true');
};
for(const route of ['trade:find','trade:table','staff:coach','staff:scouts','league:rec','cfg:set','staff:fac','staff:train','club:stad','me']){
  await p.evaluate(v=>A.go(v),route);
  const groups=await p.locator('.ws-pages [data-ws-page]').count()||1;
  for(let group=0;group<groups;group++){
    if(groups>1)await groupAt(group);
    const state=await p.evaluate(()=>({
      outer:document.documentElement.scrollHeight>innerHeight+2||document.documentElement.scrollWidth>innerWidth+2,
      selects:[...document.querySelectorAll('.ws-tab-row,select.ws-sel')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().height),
      panels:[...document.querySelectorAll('.ws-panel:not([hidden])')].map(e=>{
        const scroll=e.closest('.ws-stack.ws-scroll')||e.querySelector('.ws-scroll');
        return {height:e.clientHeight,body:scroll?.clientHeight,content:scroll?.scrollHeight};
      })
    }));
    assert.ok(!state.outer&&state.selects.every(h=>h<=44)&&state.panels.every(q=>q.body>=48||q.content===0),name+' '+route+' '+JSON.stringify(state));
  }
}
await p.evaluate(()=>A.go('trade:find'));
if(await p.locator('.ws-pages [data-ws-page]').count())await groupAt(0);
// Names now take their natural width beside the club. Measure the line and detect clipping of the name itself.
const cards=await p.locator('.trade-finder .trade-result>.pm').evaluateAll(els=>els.map(el=>{
  const line=el.querySelector('.pm-heading'), name=line.querySelector('b');
  const row=line.getBoundingClientRect(), text=name.getBoundingClientRect();
  return {width:el.getBoundingClientRect().width,room:row.width,
    fits:!!name.textContent.trim()&&text.width>0&&text.left>=row.left-1&&text.right<=row.right+1&&name.scrollWidth<=name.clientWidth+1};
}));
assert.ok(cards.length&&cards.every(el=>el.width>=160&&el.room>=60&&el.fits),'player names remain legible within narrow panels '+JSON.stringify(cards));
/* Name search was intentionally removed; retain filter access and player-list room. */const filter=p.locator('.trade-fbar select[data-list-action="findPos"]:visible').first();assert.equal(await p.locator('input[data-a="findName"]').count(),0);await filter.selectOption('C');assert.equal(await p.evaluate(()=>UI.findPos),'C');await p.locator('.trade-fbar select[data-list-action="findPos"]:visible').first().selectOption('all');/* CI 11-25: the panel refit after the re-render runs via ResizeObserver->rAF; wait for it under load before measuring */await p.waitForFunction(()=>(document.querySelector('.ws-panel:not([hidden]) .ws-scroll')?.clientHeight||0)>=130,null,{timeout:15000}).catch(()=>{});assert.ok(await p.locator('.ws-panel:not([hidden]) .ws-scroll').first().evaluate(el=>el.clientHeight>=130),'filters leave room for actual players');if(process.env.REVIEW_OUT)await p.screenshot({path:path.join(process.env.REVIEW_OUT,name+'-search.png'),scale:'css'});
await p.evaluate(()=>A.go('me'));await p.evaluate(()=>workspaceReveal('[data-a="personalDo"]'));const bond=await p.evaluate(()=>friendshipScore(G.players[UI.personalTarget]));await p.locator('[data-a="personalDo"][data-v="chat"]').tap();assert.ok(await p.evaluate(old=>friendshipScore(G.players[UI.personalTarget])>old,bond),'free real UI conversation builds relationship');
await p.evaluate(()=>{personalSalary(50,'검사: 개인 교육 예산');render();workspaceReveal('[data-a=\"personalDo\"][data-v=\"study\"]')});const wallet=await p.evaluate(()=>personalState().cash);await p.waitForTimeout(450);await p.locator('[data-a="personalDo"][data-v="study"]').tap();assert.equal(await p.evaluate(()=>personalState().cash),wallet-15);await p.evaluate(()=>A.player(UI.personalTarget));await p.evaluate(()=>{UI.ptab='mgmt';renderSheet();});assert.ok((await p.locator('#sheet .sheet').innerText()).includes('실무 교육'),'실무 교육 판단 참고가 관리 탭에 보임');
await p.evaluate(async()=>{
  closeSheets();UI.title=true;UI.sstep='slots';
  if(!saveNow()||!await sbSettle(curSlot()))throw Error(SAVE_ERR||'저장 실패');
  render();
});
const old=await p.evaluate(()=>({slot:curSlot(),day:G.day,user:G.user}));
const [download]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.locator('[data-a="expFile"]').click()]);
const file={name:download.suggestedFilename(),mimeType:'text/plain',buffer:fs.readFileSync(await download.path())};
assert.ok(file.buffer.length);
// Checking localStorage alone compared null to null for large saves in IndexedDB.
await p.evaluate(async slot=>{
  window._beforeImport=(await sbCommitted(slot))?.body;
  if(!window._beforeImport||slot!==meta().active)throw Error('내보낸 원본 슬롯 확인 실패');
},old.slot);
const input=p.locator('input[data-a="impFile"]');
await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"ver":4}')});
await p.waitForFunction(()=>UI.impMsg.includes('읽지 못'));
assert.equal(await p.evaluate(()=>G.day),old.day);
assert.equal(await p.evaluate(()=>meta().active),old.slot);
await input.setInputFiles(file);
await p.waitForFunction(()=>!UI.title,null,{timeout:90000});
assert.equal(await p.evaluate(()=>G.day),old.day);
assert.equal(await p.evaluate(()=>G.user),old.user);
assert.notEqual(await p.evaluate(()=>meta().active),old.slot);
assert.ok(await p.evaluate(async slot=>{
  const copy=curSlot();
  return copy!==slot&&meta().active===copy&&!!(await sbCommitted(copy))?.body&&
    (await sbCommitted(slot))?.body===window._beforeImport;
},old.slot),'startup import writes a separate slot and preserves the original');
await p.evaluate(()=>{closeSheets();UI.title=true;UI.sstep='team';UI.world=null;render();});await p.waitForSelector('[data-a="tpOpen"]',{timeout:60000});await p.locator('[data-a="tpOpen"]').first().tap();await p.setViewportSize({width,height:device.viewport.height-70});await p.waitForTimeout(250);assert.ok(await p.locator('.tmk.open').count());await p.locator('.tmk.open .tp-g').tap({position:{x:20,y:15}});assert.equal(await p.evaluate(()=>UI.sstep),'team','reading expanded text does not choose a club');await p.evaluate(()=>render());assert.ok(await p.locator('.tmk.open').count(),'team details persist across explicit render');
assert.deepEqual(errors,[]);console.log(name,'선수 정보·자세히/주소창 높이·검색 공간·개인 관계·실제 파일 내보내기/불러오기·구단 자세히 유지 통과');await c.close();}
}finally{await b?.close();await s.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
