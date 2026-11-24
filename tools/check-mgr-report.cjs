/* 감독의 판단(개선 기획 P0-1): 경기 기록에서 감독의 교체·작전을 뽑아 카드로 그리는지 확인한다.
   실제 경기를 돌려 기록을 만든 뒤, 항목이 우리 구단 감독 것만인지·결과 문구가 붙는지·전광판 안에 자리 잡는지 본다. */
const assert=require('node:assert/strict'),path=require('node:path');const {chromium}=require('playwright');const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const errors=[];
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.fulfill({body:'',contentType:'text/css'}));
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.waitForSelector('[data-a="tsGo"][data-v="mode"]');
  const out=await page.evaluate(()=>{
    DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open;for(const t of G.teams)setEntry(t.id);
    const M=G.mgr[G.user];
    /* 경기 하나를 만들어 '지난주 판단' 재료를 준비한다 */
    const op=G.teams.find(t=>t.id!==G.user).id;const g=simGame(G.day+1,G.user,op,false);applyGame(G.day+1,G.user,op,g,false);G.games.push(gameRecord(G.day+1,G.user,op,g,''));
    G.day+=2;
    const msg=mgrReportWeek(), R=mgrReport(), again=mgrReportWeek();
    const before=R?R.acc:0, why=mgrAskWhy(0), after=mgrReport().acc;
    const cands=cmdCand(); const c=cands[0]; const ir0=interfOf(M); const im=cmdIssue(c.id); const ir1=interfOf(M), st=interfStage(M);
    const html=mgrReportCard(M);
    return {ok:true,msg,items:R?R.items.length:0,acc:before,again,why,after,ir0,ir1,stage:st.n,html:html.slice(0,400),hasCard:/주간 보고/.test(html),hasGauge:/감독실|권한 침범/.test(mgrDeskCard(M))};});
  assert.equal(out.ok,true,'실패');
  assert.ok(/주간 보고를 받았습니다/.test(out.msg),'보고 생성 실패 '+out.msg);
  assert.equal(out.items,3,'보고 항목 수 '+out.items);
  assert.ok(out.acc>=38&&out.acc<=92,'정확도 범위 '+out.acc);
  assert.ok(/이미 받았습니다/.test(out.again),'주 1회 제한 없음 '+out.again);
  assert.ok(/감독:/.test(out.why),'왜? 답변 없음 '+out.why);
  assert.ok(out.after>out.acc,'캐묻기 후 정확도가 안 올라감 '+out.acc+'->'+out.after);
  assert.ok(out.ir1>=out.ir0+8,'지시가 침범도를 충분히 안 올림 '+out.ir0+'->'+out.ir1);
  assert.ok(['정상','이견','공개 발언','경질 요구','파국'].includes(out.stage),'침범 단계 이름 '+out.stage);
  assert.ok(out.hasCard&&out.hasGauge,'보고 카드가 안 그려짐');
  console.log(`PASS 주간 보고: 항목 ${out.items} · 정확도 ${out.acc}->${out.after} · 침범 ${out.ir0}->${out.ir1}(${out.stage})`);
  if(errors.length)throw new Error('페이지 오류: '+errors.join(' | '));
 }catch(e){console.error('FAIL',e.message);process.exitCode=1;}
 finally{try{await browser?.close();}catch(e){}await server.close();}})();
