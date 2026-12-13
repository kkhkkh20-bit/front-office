/* 피드백 11-17 연장: 다년계약 요구를 받아들이면 연장 협상 창이 열리고 소식에 협상 버튼이 남는다. 면담 계약 이야기에서 선수가 다년계약에 응하면 '연장 협상 시작' 단추로 협상 창을 연다.
   협상할 수 없는 선수는 이유를 보인다. PC 1366 세로 스크롤 없음 · 폰 390 가로 넘침 없음 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
  G.day=G.cal.open+40;const L=domestic(G.user).filter(canExtend).sort((a,b)=>ovr(b)-ovr(a));const q=L[0];q.svc=faSvc(q)-1;q.faC=false;q.yrs=1;q.age=30;delete q.agentY;window._pid=q.id;render();});
const noOverflow=async(tag)=>{const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,w:innerWidth}));assert.ok(o.sw<=o.w+1,`${tag}: 가로 넘침 ${o.sw}>${o.w}`);};
/* 1) 연장 요구 결정: 받아들이면 협상 창 */
await p.evaluate(()=>{EVH.agent.make(G.players[_pid]);const e=G.evs.find(x=>x.k==='agent'&&!x.done);window._eid=e.id;A.evPick(e.id+':0');});
await p.waitForSelector('#sheet .sheet.ngt');assert.equal(await p.evaluate(()=>UI.ngt&&UI.ngt.k==='ext'&&UI.ngt.id===_pid),true,'요구를 받아들였는데 연장 협상 창이 아님');
await p.evaluate(()=>{A.ngtClose();});assert.equal(await p.evaluate(()=>UI.sheet===_pid),true,'협상 창을 닫으면 선수 화면으로 돌아와야 함');
await p.evaluate(()=>{closeSheets();const m=G.mail.find(x=>(x.acts||[]).some(a=>a.a==='extNgt'));UI.tab='inbox';UI.ibSel=m.id;UI.ibOpen=m.id;render();window._mid=m.id;});
const btn=p.locator(`#m-${await p.evaluate(()=>_mid)} [data-a="mailAct"]`).filter({hasText:'연장 협상 열기'});assert.equal(await btn.count(),1,'소식에 연장 협상 열기 버튼 없음');await btn.first().click();
await p.waitForSelector('#sheet .sheet.ngt');await p.evaluate(()=>{closeSheets();render();});
/* 2) 면담 계약 이야기 → 연장 협상 시작 */
for(const w of [1366,390]){await p.setViewportSize({width:w,height:w===390?844:768});
  await p.evaluate(()=>{closeSheets();const q=G.players[_pid];initPers(q);q.pers.loy=16;delete q.tk;meetOpen('pl',q.id);meetDo('contract');render();});
  const b=p.locator('.meet-page [data-a="extNgt"]');assert.equal(await b.count(),1,w+': 면담에 연장 협상 시작 버튼 없음');await noOverflow(w+' 면담');
  if(w===1366){const s=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);assert.ok(s<=1,'PC 면담 화면 세로 스크롤 '+s);}
  await b.click();await p.waitForSelector('#sheet .sheet.ngt');assert.equal(await p.evaluate(()=>UI.ngt.k==='ext'&&!!UI.meet),true,w+': 면담 위에 협상 창이 열리지 않음');await noOverflow(w+' 협상 창');
  await p.evaluate(()=>A.ngtClose());assert.equal(await p.locator('.meet-page').count(),1,w+': 협상 창을 닫으면 면담으로 돌아와야 함');}
/* 3) 12-13 old→new: a veteran can now negotiate. Eligibility still matters after opening a meeting or receiving a review. */
for(const w of [1366,390]){
  await p.setViewportSize({width:w,height:w===390?844:768});
  await p.evaluate(()=>{
    closeSheets();
    const q=G.players[_pid];
    q.age=36;
    delete q.tk;
    meetOpen('pl',q.id);meetDo('contract');render();
  });
  const start=p.locator('.meet-page [data-a="extNgt"]');
  const checkPlayer=async()=>{
    await p.waitForSelector('#sheet .sheet.ngt');
    assert.ok(await p.evaluate(()=>UI.ngt.k==='ext'&&UI.ngt.id===_pid),w+' 다른 선수 또는 다른 종류의 협상');
    await noOverflow(w+' 노장 협상');
    await p.evaluate(()=>{A.ngtClose();closeSheets();});
  };
  assert.equal(await start.count(),1,w+' 36세 연장 협상 버튼 없음');
  await start.click();
  await checkPlayer();
  await p.evaluate(()=>{
    const q=G.players[_pid];
    q.ys=true;delete q.tk;
    meetOpen('pl',q.id);meetDo('contract');render();
  });
  assert.equal(await start.count(),0,w+' 육성선수에게 연장 협상 버튼');
  assert.ok((await p.locator('.meet-page .mt-sys').allTextContents()).some(t=>t.includes('육성선수')),w+' 면담에 열 수 없는 이유가 없음');
  await p.evaluate(()=>{closeSheets();A.extNgt(_pid);});
  assert.equal(await p.evaluate(()=>!UI.ngt),true,w+' 열 수 없는 선수에게 협상 창');
  const notice=p.locator('#toast');
  assert.match(await notice.innerText(),/육성선수/);
  assert.equal(await notice.evaluate(el=>getComputedStyle(el,'::before').content),'"!"',w+' 연장 협상 차단을 성공으로 표시');
  await p.evaluate(()=>{
    closeSheets();
    delete G.players[_pid].ys;
    const m=mail('전력분석팀','시즌 회고','계약 검토',{kind:'업무',imp:true});
    m.rv={y:G.year,L:[{id:_pid,k:'트레이드',w:1}]};
    UI.tab='inbox';UI.ibSel=m.id;UI.ibOpen=m.id;render();
  });
  const review=p.locator('.rva .rva-b button').filter({hasText:'재계약 검토'});
  assert.equal(await review.count(),1);
  assert.ok(await review.isEnabled(),w+' 회고에서 노장 협상 차단');
  await review.click();
  await checkPlayer();
  const nextYear=await p.evaluate(()=>G.year+1);
  for(const [change,why] of [[{ys:true},'육성선수'],[{joinY:nextYear},'입단'],[{extNext:{years:2,annual:500}},'이미'],[{faC:true,yrs:3},'3시즌']]){
    await p.evaluate(change=>{
      const q=G.players[_pid];
      window._previous={ys:q.ys,joinY:q.joinY,extNext:q.extNext,faC:q.faC,yrs:q.yrs};
      Object.assign(q,change);
      render();
    },change);
    assert.ok(await review.isDisabled(),w+' 회고에서 협상 허용 '+why);
    const detail=await p.locator('.rva .rva-w').innerText();
    assert.equal(await review.getAttribute('title'),detail);
    assert.ok(detail.includes(why)&&!detail.includes('34세'),w+' 회고 이유 '+why+' / '+detail);
    await noOverflow(w+' 회고');
    if(change.ys&&process.env.SHOT){
      fs.mkdirSync(process.env.SHOT,{recursive:true});
      await p.locator('.rva .rva-w').scrollIntoViewIfNeeded();
      await p.screenshot({path:path.join(process.env.SHOT,'review-extension-'+w+'.png'),animations:'disabled'});
    }
    await p.evaluate(()=>{Object.assign(G.players[_pid],_previous);render();});
  }
}
assert.deepEqual(errors,[],'페이지 오류: '+errors.join(' | '));console.log('연장 요구·면담·시즌 회고 연장 협상 화면 점검 통과');
}finally{if(browser)await browser.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
