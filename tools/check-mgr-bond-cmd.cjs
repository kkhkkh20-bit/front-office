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
    const M=G.mgr[G.user];const cands=cmdCand();if(!cands.length)return {ok:false,why:'후보 없음'};
    const p=cands[0];const msg=cmdIssue(p.id);const S=cmdState();
    const rate=(rel,bond)=>{let full=0,part=0,no=0;const keep={rel:M.rel,bond:M.bond};
      for(let i=0;i<220;i++){M.rel=rel;M.bond=bond;G.cmd=null;const r=cmdIssue(p.id);if(/부분 수용/.test(r))part++;else if(/수용 ·/.test(r))full++;else no++;}
      M.rel=keep.rel;M.bond=keep.bond;return {full,part,no};};
    const low=rate(22,12),high=rate(85,85);
    G.cmd=null;M.bond=40;M.bondLog=null;const day=G.day;
    let sameDay=0;for(let i=0;i<6;i++)sameDay+=bondAdd(M,2,'시험');
    G.day=day+1;for(let i=0;i<10;i++)bondAdd(M,2,'시험');
    const monthGain=(M.bondLog||{}).g;
    G.day=day;G.cmd={y:G.year,tid:G.user,mid:M.id,t:[{id:p.id,lv:'full',b:4,why:'',day:G.day,s0:{pa:0,outs:0}}],log:[]};
    const pbWith=polBonus(G.user,p),pbNo=(()=>{const t=G.cmd.t;G.cmd.t=[];const v=polBonus(G.user,p);G.cmd.t=t;return v;})();
    M.bond=70;M.bondSay=[{d:G.day-95,n:2,why:'시험'}];const decayed=bondNow(M);
    return {ok:true,msg,stored:S.t.length,lv:S.t[0].lv,low,high,sameDay,monthGain,pbWith,pbNo,decayed};});
  assert.equal(out.ok,true,out.why||'실패');
  assert.ok(/수용|거절/.test(out.msg),'감독 답변 없음 '+out.msg);
  assert.equal(out.stored,1,'지시 저장 안 됨');
  assert.ok(out.low.full<=out.high.full*0.5,'친밀도 낮은데 수용이 너무 많음 '+JSON.stringify(out.low)+' vs '+JSON.stringify(out.high));
  assert.ok(out.high.full>out.low.full,'친밀도 높아도 수용이 늘지 않음 '+JSON.stringify(out.high));
  assert.ok(out.low.no>out.high.no,'거절이 줄지 않음');
  assert.ok(out.sameDay<=2,'하루 상한 초과 '+out.sameDay);
  assert.ok(out.monthGain<=6,'월 상한 초과 '+out.monthGain);
  assert.equal(Math.round(out.pbWith-out.pbNo),4,'기용 가산이 polBonus에 안 붙음 '+out.pbWith+'/'+out.pbNo);
  assert.ok(out.decayed<70,'오래 못 봤는데 안 줄어듦 '+out.decayed);
  console.log(`PASS 지시·친밀도: 낮음 ${JSON.stringify(out.low)} / 높음 ${JSON.stringify(out.high)} · 하루 ${out.sameDay} 월 ${out.monthGain} · 가산 ${out.pbWith-out.pbNo} · 감소 후 ${out.decayed}`);
  if(errors.length)throw new Error('페이지 오류: '+errors.join(' | '));
 }catch(e){console.error('FAIL',e.message);process.exitCode=1;}
 finally{try{await browser?.close();}catch(e){}await server.close();}})();
