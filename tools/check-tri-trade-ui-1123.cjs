/* 소유자 11-23 삼각 트레이드 화면: 둘째 구단을 고르고 선수마다 행선지를 정하면 두 구단 반응(수락 가능·조금/많이 모자람)과 선수별 단계 힌트가 보이고, 확정하면 한 번에 성사된다.
   PC는 화면 스크롤 없이, 휴대폰 390px은 가로 넘침 없이. 사용: node tools/check-tri-trade-ui-1123.cjs (CHROMIUM_EXECUTABLE_PATH로 브라우저 지정, SHOT_DIR로 화면 저장) */
const {openSiteGame}=require('./lib/open-site-game.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{const root=process.env.REVIEW_ROOT||path.resolve(__dirname,'..');buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await openSiteGame(p,server.url);await p.waitForFunction(()=>typeof newGame==='function');
 const spec=await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=G.cal.open+10;G.last=null;
   const U=G.user, ai=G.teams.filter(t=>t.id!==U), a=ai[0].id, b=ai[1].id; const el=p=>p&&!p.foreign&&!p.ys&&!hasNtc(p)&&!recentTr(p)&&!faLock(p)&&!sdLock(p); const low=tid=>{ const S=startersOf(tid); return domestic(tid).filter(p=>el(p)&&!S.has(p.id)).sort((x,y)=>ovr(x)-ovr(y)); }; const mine=domestic(U).filter(el).sort((x,y)=>ovr(y)-ovr(x));
   const q=low(a)[0], r=low(b)[0]; for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){ const s={a,b,legs:[{pid:mine[i].id,to:a},{pid:q.id,to:b},{pid:r.id,to:U},{pid:mine[j].id,to:b}]}; if(triTradeEval(s).ok)return s; } return null; });
 assert.ok(spec,'준비: 성사 가능한 삼각 트레이드가 없음');
 await p.evaluate(s=>{ A.go('trade:table'); UI.trade={tid:s.a,give:[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'}; render(); },spec); await p.waitForTimeout(500);
 assert.equal(await p.locator('button[data-a="triOpen"]').count(),1,'삼각 트레이드 버튼이 없음'); for(let i=0;i<2&&!(await p.evaluate(()=>!!UI.tri));i++){ await p.locator('button[data-a="triOpen"]').click(); await p.waitForTimeout(250); } /* the first click after a scripted render can be swallowed by a sheet-close guard */
 assert.ok(await p.evaluate(()=>!!UI.tri),'삼각 트레이드 화면이 열리지 않음');
 await p.locator(`button[data-a="triB"][data-v="${spec.b}"]`).click(); await p.waitForTimeout(200);
 await p.evaluate(s=>{ UI.tri.legs=s.legs.map(l=>({...l})); render(); },spec); await p.waitForTimeout(200);
 // Since 12-04 the visible group switch is a select. The old buttons stay hidden for workspaceReveal.
 const showPanel=async title=>{
   const panel=p.locator('[data-wsl="'+title+'"]');
   if(!await panel.isVisible()){
     const menu=p.getByRole('combobox',{name:'표·보고 묶음'}).filter({has:p.locator('option').filter({hasText:title})});
     const option=menu.locator('option').filter({hasText:title});
     assert.equal(await option.count(),1,'묶음 선택지 없음: '+title);
     await menu.selectOption(await option.getAttribute('value'));
   }
   await panel.waitFor({state:'visible',timeout:4000});
 };
 for(const [width,height] of [[1920,1080],[1366,768],[390,844]]){ await p.setViewportSize({width,height}); await p.waitForTimeout(300); await p.evaluate(()=>render()); await p.waitForTimeout(150);
  // markHints folds this explanation into the partner card's info button at default settings.
  const help=p.locator('.hi-i[data-tip*="일반·삼각 트레이드"]');
  await showPanel('상대 구단');
  await help.click({timeout:5000});
  const rule=p.locator('#tipb.on[role=tooltip]');
  await rule.waitFor({state:'visible',timeout:4000});
  assert.match(await rule.innerText(),/일반·삼각 트레이드로 영입한 선수는 같은 시즌에 다시 트레이드할 수 없습니다/);
  assert.doesNotMatch(await rule.innerText(),/30일|60일/);
  if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'tri-hold-'+width+'.png')});
  await help.click();
  await rule.waitFor({state:'hidden',timeout:4000});
  await showPanel('삼각 트레이드 안');
  const v=await p.locator('.tri-verdict').innerText(); assert.ok((v.match(/수락 가능/g)||[]).length>=2,width+': 두 구단 수락 판정이 안 보임 '+v);
  /* 카페 11-27 랄프111112: 선수마다 두 상대 구단 단계(숫자 없음), 안에 오른 선수에도 */
  { const hh=await p.evaluate(()=>[...document.querySelectorAll('.tri-h')].map(x=>x.innerText)); assert.ok(hh.length>=4,width+': 삼각 트레이드 선수 힌트가 없음 '+hh.length); assert.ok(hh.every(t=>!/[0-9]/.test(t)&&/(크게 원함|관심|무관심|내주기 아까워함|협상 가능|정리하고 싶어함)/.test(t)),width+': 힌트 문구 '+hh.slice(0,3).join(' / '));
    assert.equal(await p.locator('.tri-leg .tri-h').count(),spec.legs.length,width+': 안에 오른 선수 힌트 수'); }
  assert.equal(await p.locator('button[data-a="triGo"]:not([disabled])').count(),1,width+': 확정 버튼이 꺼져 있음');
  const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,bw:document.body.scrollWidth}));
  assert.ok(m.sw<=m.cw+1&&m.bw<=m.cw+1,width+': 가로 넘침 '+JSON.stringify(m)); if(width>=1000)assert.ok(m.sh<=m.ch+1,width+': PC 화면 스크롤 '+JSON.stringify(m));
  if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'tri-'+width+'.png')});
  if(width<700)for(const tab of ['삼각 트레이드 안','선수 고르기']){ await showPanel(tab); await p.waitForTimeout(200); const m2=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bw:document.body.scrollWidth})); assert.ok(m2.sw<=m2.cw+1&&m2.bw<=m2.cw+1,width+' '+tab+': 가로 넘침 '+JSON.stringify(m2)); if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'tri-'+width+'-'+tab.length+'.png')}); } }
 /* 한 구단이 거절하는 안: 그 구단은 조금/많이 모자람 또는 조건 문제로, 확정 버튼은 꺼짐 */
 await p.setViewportSize({width:1366,height:768}); { const legs0=spec.legs.map(l=>({...l})); const bad=await p.evaluate(s=>{ const top=t=>domestic(t).filter(q=>!q.foreign&&!q.ys&&!hasNtc(q)&&!recentTr(q)&&!faLock(q)&&!sdLock(q)).sort((x,y)=>ovr(y)-ovr(x))[0]; const L=[{pid:s.legs[0].pid,to:s.a},{pid:top(s.a).id,to:G.user}]; const e=triTradeEval({a:s.a,b:s.b,legs:L.concat(s.legs.slice(1,3)),cash:{}}); UI.tri.legs=L.concat(s.legs.slice(1,3)); render(); return {ok:e.ok}; },spec); await p.waitForTimeout(250);
   if(!bad.ok){ const v=await p.locator('.tri-verdict').innerText(); assert.ok(/조금 모자람|많이 모자람|조건 문제/.test(v),'거절 구단 반응 단계가 없음 '+v); assert.equal(await p.locator('button[data-a="triGo"]:not([disabled])').count(),0,'거절인데 확정 버튼이 켜짐'); }
   await p.evaluate(L=>{ UI.tri.legs=L; render(); },legs0); await p.waitForTimeout(200); }
 await p.setViewportSize({width:1366,height:768}); await p.waitForTimeout(200); { await p.evaluate(()=>render()); await p.waitForTimeout(200); await showPanel('삼각 트레이드 안'); } await p.locator('button[data-a="triGo"]').click(); await p.waitForTimeout(300); const cf=await p.evaluate(()=>UI.cfm&&UI.cfm.doc&&UI.cfm.doc.subj); assert.ok(cf&&cf.includes('삼각 트레이드'),'결재 문서가 없음 '+cf); await p.locator('button[data-a="cfmOk"]').click(); await p.waitForTimeout(300);
 // On 12-02 the celebration stamp became a confirmation toast and a permanent inbox report.
 const receipt=p.locator('#toast.on');
 await receipt.waitFor({state:'visible',timeout:4000});
 const text=await receipt.innerText();
 const done=await p.evaluate(s=>({
   t:s.legs.map(l=>G.players[l.pid].team),to:s.legs.map(l=>l.to),
   tri:!!G.trades.at(-1)?.tri,grade:G.trades.at(-1)?.grade,
   mail:G.mail.find(m=>m.kind==='결재'&&m.subj.includes('삼각 트레이드'))?.body,
   hasFans:tradeFanLines().length>0,
   stamp:!!document.querySelector('.stamp')
 }),spec);
 if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'tri-done.png')});
 console.log('Confirmation:',text);
 assert.deepEqual(done.t,done.to,'확정 뒤 선수 소속이 행선지와 다름');
 assert.ok(done.tri&&!done.stamp,'삼각 거래 기록·기존 팝업 확인');
 assert.equal((text.match(/삼각 트레이드 성사/g)||[]).length,1,'거래 알림 제목 중복·누락');
 if(done.hasFans)assert.match(done.mail||'',/팬 게시판 반응/);
 assert.ok(done.grade&&done.mail?.includes('언론 평점 '+done.grade)&&done.mail.includes('삼각 트레이드 성사'),'성사 소식의 거래 평점과 문구가 다름');
 assert.deepEqual(errors,[],'페이지 오류 '+errors.join(' | ')); console.log('삼각 트레이드 화면 점검 통과');
}finally{ if(browser)await browser.close(); server.close(); }})().catch(e=>{ console.error(e); process.exit(1); });
