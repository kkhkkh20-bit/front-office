/* QC 12-18 trade fit / market value: a player under the re-trade hold shows the reason instead of offers, and loading a fit card after releasing one of its
   players leaves that player out with a notice. PC 1366x768 has no page scroll, 390px no horizontal overflow.
   Usage: node tools/check-trade-fit-qc-1218.cjs (CHROMIUM_EXECUTABLE_PATH picks the browser; SHOT_DIR saves screenshots) */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{const root=process.env.REVIEW_ROOT||path.resolve(__dirname,'..');buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await openSiteGame(p,server.url);
 const info=await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
   const core=myCoreIds(), me=domestic(G.user).filter(x=>!core.has(x.id)&&!x.ys&&!x.foreign&&!hasNtc(x)).sort((a,b)=>ovr(b)-ovr(a)).find(x=>marketFor(x.id).length);
   me.trDay=G.day; window._qcMe=me.id; return {me:me.id};});
 const measure=async(w)=>{ const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,bw:document.body.scrollWidth}));
  assert.ok(m.sw<=m.cw+1&&m.bw<=m.cw+1,w+': 가로 넘침 '+JSON.stringify(m)); if(w>=1024)assert.ok(m.sh<=m.ch+1,w+': PC 화면 스크롤 '+JSON.stringify(m)); };
 for(const [width,height] of [[1366,768],[390,844]]){ await p.setViewportSize({width,height}); await p.evaluate(()=>{ A.go('trade:sell'); A.findMine(String(_qcMe)); }); /* entering the trade tab resets UI.findM */ await p.waitForTimeout(400);
  const t=(await p.locator('.trade-packages').innerText()); assert.ok(t.includes('이번 시즌 재트레이드 불가'),width+': 이유 없음'); assert.equal(await p.locator('.trade-packages [data-a="mktGo"]').count(),0,width+': 제안 버튼이 남음');
  await measure(width); if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'market-'+width+'.png')}); }
 const fit=await p.evaluate(()=>{ for(const t of G.teams){ if(t.id===G.user)continue; for(const q of domestic(t.id).filter(x=>!x.ys&&!x.foreign&&!hasNtc(x)).sort((a,b)=>ovr(b)-ovr(a)).slice(3,9)){
    A.go('trade:table'); UI.trade={tid:t.id,give:[],get:[q.id],cash:0,msg:'',seg:'bat',side:'give',sort:'cur'}; A.trFit(); const c=UI.trFit&&UI.trFit.res.list.find(x=>x.give.length); if(c){ const r=G.players[c.give[0]]; releasePlayer(r.id); return {name:r.name,id:r.id}; } } } return null; });
 assert.ok(fit,'선수가 든 맞춰 보기 조합 없음');
 for(const [width,height] of [[1366,768],[390,844]]){ await p.setViewportSize({width,height}); await p.waitForTimeout(250);
  if(width===1366){ await p.evaluate(()=>A.trFitLoad(UI.trFit.res.list.findIndex(x=>x.give.length))); await p.waitForTimeout(400); }
  else { await p.evaluate(()=>{ UI.trade.stage='review'; render(); }); await p.waitForTimeout(300); }
  const st=await p.evaluate(id=>({give:UI.trade.give.includes(id),msg:UI.trade.msg,fit:UI.trFit}),fit.id); assert.ok(!st.give&&st.msg.includes(fit.name)&&st.msg.includes('다시 맞춰 보기')&&!st.fit,width+': 불러오기 '+JSON.stringify(st));
  if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'fit-'+width+'.png')});
  const body=await p.evaluate(()=>document.body.innerText); assert.ok(new RegExp(fit.name+'(은|는|은\\(는\\)) 맞춰 본 뒤').test(body),width+': 안내 문구가 보이지 않음'); /* the page fixes 은(는) to the right particle */
  await measure(width); }
 assert.deepEqual(errors,[],'페이지 오류');
 console.log('맞춰 보기·시장 가치 QC 화면 점검: 1366·390 통과');
}finally{ if(browser)await browser.close(); server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
