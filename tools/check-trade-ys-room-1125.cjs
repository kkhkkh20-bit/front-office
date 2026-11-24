/* 카페 11-25 마스터쉐프: 육성선수가 낀 트레이드 화면. 보내는/받는 선수에 '육성' 표시, 상대가 육성 15명이면 "정리하고 받습니다" 안내,
   우리가 받는 쪽으로 넘치면 누가 육성선수인지·n/15와 '정리하고 제안' 버튼(확인 창). PC는 화면 스크롤 없이·390px은 가로 넘침 없이.
   사용: node tools/check-trade-ys-room-1125.cjs (CHROMIUM_EXECUTABLE_PATH로 브라우저 지정) */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{const root=process.env.REVIEW_ROOT||path.resolve(__dirname,'..');buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForFunction(()=>typeof newGame==='function');
 await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
   const ai=G.teams.find(t=>t.id!==G.user).id, pick=(tid,ex)=>domestic(tid).filter(x=>!x.ys&&!x.foreign&&!(ex||[]).includes(x.id)&&tradeEligible(x,{tid})&&!hasNtc(x)&&x.sal<=300&&ysOk(x)).sort((a,b)=>a.sal-b.sal||a.id-b.id);
   const set=(tid,n,keep)=>{ const C=domestic(tid).filter(q=>!q.ys&&!q.foreign&&!(q.joinY>G.year)&&!keep.includes(q.id)&&ysOk(q)).sort((a,b)=>a.id-b.id); while(ysN(tid)<n&&C.length)ysSet(C.shift()); if(tid!==G.user&&rosterN(tid)<56)fillRoster(tid,56); };
   const [y]=pick(G.user), [m]=pick(ai), [z]=pick(ai,[m.id]); ysSet(y); ysSet(z); set(ai,YS_MAX,[m.id,z.id]); set(G.user,YS_MAX,[y.id]);
   window._ys={ai,y:y.id,m:m.id,z:z.id}; A.go('trade:table'); });
 await p.waitForTimeout(800);
 const shot=process.env.SHOT_DIR;
 for(const [width,height] of [[1366,768],[390,844]]){ await p.setViewportSize({width,height}); await p.waitForTimeout(250);
  const metrics=async tag=>{ const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,bw:document.body.scrollWidth}));
   assert.ok(m.sw<=m.cw+1&&m.bw<=m.cw+1,width+' '+tag+': 가로 넘침 '+JSON.stringify(m)); if(width>=1024)assert.ok(m.sh<=m.ch+1,width+' '+tag+': PC 화면 스크롤 '+JSON.stringify(m));
   const over=await p.locator('.tys').evaluateAll(L=>L.filter(e=>e.getBoundingClientRect().right>document.documentElement.clientWidth+1).length); assert.equal(over,0,width+' '+tag+': 안내가 화면 밖'); };
  /* 1) 우리 육성선수 y를 보내고 정식 m을 받는다: 상대(15/15)가 정리하고 받는다 */
  await p.evaluate(()=>{ UI.trade={tid:_ys.ai,give:[_ys.y],get:[_ys.m],msg:'',seg:'bat',side:'get',sort:'cur'}; UI.trade.stage=innerWidth<700?'review':undefined; render(); }); await p.waitForTimeout(150);
  const t1=(await p.locator('.tys').allInnerTexts()).join(' '); assert.ok(t1.includes('육성선수 1명을 정리하고 받습니다'),width+': 상대 정리 안내 없음 '+t1);
  const tags=(await p.locator('.tmini .trtag').allInnerTexts()).join(' '); assert.ok(tags.includes('육성'),width+': 육성 표시 없음 '+tags);
  await metrics('상대 정리'); if(shot)await p.screenshot({path:path.join(shot,`ys-ai-${width}.png`)});
  /* 2) 정식 m 대신 상대 육성선수 z를 받는다(우리 15/15): 누가 육성선수인지·n/15와 정리하고 제안 버튼 */
  await p.evaluate(()=>{ const me=domestic(G.user).find(q=>!q.ys&&!q.foreign&&tradeEligible(q,{tid:G.user})&&!hasNtc(q)); UI.trade={tid:_ys.ai,give:[me.id],get:[_ys.z],msg:'',seg:'bat',side:'get',sort:'cur'}; UI.trade.stage=innerWidth<700?'review':undefined; render(); }); await p.waitForTimeout(150);
  const t2=(await p.locator('.tys').allInnerTexts()).join(' '), zn=await p.evaluate(()=>G.players[_ys.z].name); assert.ok(t2.includes(zn+'은(는) 육성선수')||t2.includes(zn+'은 육성선수')||t2.includes(zn+'는 육성선수'),width+': 받는 육성선수 이름 없음 '+t2); assert.ok(t2.includes(`${15}/${15}`),width+': n/15 없음 '+t2);
  const b=p.locator('.tys button[data-a="tpropose"][data-v="ys"]'); assert.equal(await b.count(),1,width+': 정리하고 제안 버튼 없음');
  await metrics('우리 정리'); if(shot)await p.screenshot({path:path.join(shot,`ys-me-${width}.png`)});
  const mine0=await p.evaluate(()=>ysList(G.user).map(q=>q.id).join());
  await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(200); const cf=await p.evaluate(()=>UI.cfm&&UI.cfm.doc&&(UI.cfm.doc.subj+' | '+UI.cfm.doc.lines.join(' / ')));
  assert.ok(cf&&cf.includes('우리 육성선수 정리')&&cf.includes('정리하고 받습니다'),width+': 확인 창에 정리 내용 없음 '+cf);
  assert.equal(await p.evaluate(()=>ysList(G.user).map(q=>q.id).join()),mine0,width+': 확인 전에 우리 선수를 정리함');
  await p.locator('[data-a="cfmNo"]').first().click(); await p.waitForTimeout(150); assert.equal(await p.evaluate(()=>!!UI.cfm),false,width+': 확인 창이 닫히지 않음');
 }
 assert.deepEqual(errors,[],'페이지 오류');
 console.log('육성선수 트레이드 안내 점검: 1366·390 통과');
}finally{ if(browser)await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
