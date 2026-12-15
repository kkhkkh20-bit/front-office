/* The two spending limits are always visible on transaction screens.
   Cash is in the accessible label and tooltip. Debt must also appear
   directly in the header, including on non-spending screens. */
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SCREENS=['staff:coach','staff:train','staff:smkt','staff:scouts','staff:data','staff:med','club:inv','club:fin','club:spon','roster:depth','roster:list','transfer:fa','transfer:foreign','transfer:contract','trade:market','trade:block'];
const SIZES=[[1600,900],[1366,768],[1024,768],[768,1024],[390,844],[320,640],[430,932]];
const quiet=new Set(['staff:coach','staff:train','staff:data','staff:med','roster:depth','roster:list']);
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let b;const errors=[];
try{b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>errors.push(e.message));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>withRng(1214,()=>{
  DEMO.on=false;newGame(6);fdStart();fdAdvance(false);
  let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');
}));
const go=s=>p.evaluate(s=>{closeSheets();UI.cfm=null;cfmRender();const [t,x]=s.split(':');if(t==='roster'){UI.tab='roster';UI.rosterTeam=null;UI.it=UI.it||{};UI.it.roster=x;render();}else A.go(s);},s);
const chip=()=>p.evaluate(()=>{
  const visible=[...document.querySelectorAll('#app .chipn.bud')].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden');
  const e=visible[0];
  if(!e)return {n:0};
  const r=e.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  const shown=[...e.querySelectorAll(':scope>span')].find(s=>s.offsetWidth&&getComputedStyle(s).display!=='none');
  const row=document.querySelector('#app main.content :is(.ws-tab-row,.subtabs,.ibx-tabs)'),rr=row?.getBoundingClientRect();
  const bar=e.closest('.tbar')?.getBoundingClientRect();
  const offset=bar?(r.top+r.bottom-bar.top-bar.bottom)/2:null;
  const t=team(G.user),cash=Math.round(t.cash||0),sign=b3Left(G.user,'s'),ops=b3Left(G.user,'o');
  const pay=t.indie?Math.min(ops,Math.max(0,Math.floor(opsFunds(G.user)))):ops;
  const format=v=>v<0?'-'+money(-v):money(v);
  const full=[sign,pay,...(cash<0?[cash]:[])].map(format).join('|');
  const bank='현금 '+format(cash);
  const accessible=[e.title,e.getAttribute('aria-label')].every(s=>s&&s.includes(bank));
  return {n:visible.length,offset,r:[r.left,r.top,r.right,r.bottom].map(Math.round),hit:!!(at&&e.contains(at)),link:e.dataset.v,
    txt:[...shown.querySelectorAll('b')].map(x=>x.textContent).join('|'),kind:shown.className,full,cash:format(cash),accessible,
    inTop:!!e.closest('.tbar'),inFm:!!e.closest('.fm-meta'),inSub:!!e.closest('.subhead'),
    over:document.documentElement.scrollWidth>innerWidth+1,W:innerWidth,H:innerHeight,
    rowR:rr&&rr.top<r.bottom&&rr.bottom>r.top?Math.round(rr.right):null};
});
const normal=await p.evaluate(()=>team(G.user).cash);
for(const [w,h] of SIZES){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
  for(const debt of [false,true]){
    await p.evaluate(v=>{team(G.user).cash=v;},debt?-17844:normal);
    const positions=new Map();
    for(const s of SCREENS){
      await go(s);
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const c=await chip(),m=w+' '+s+' '+JSON.stringify(c);
      if(quiet.has(s)&&!debt){assert.equal(c.n,0,'알림이 없을 때 헤더 정리 '+m);continue;}
      assert.equal(c.n,1,'예산 칩 하나 '+m);
      assert.ok(c.hit,'칩이 가려지지 않고 눌림 '+m);
      assert.equal(c.link,'club:mkt','재정으로 이동 '+m);
      assert.ok(c.r[0]>=0&&c.r[2]<=c.W&&c.r[1]>=0&&c.r[3]<=c.H,'칩이 화면 안 '+m);
      assert.ok(!c.over,'가로 넘침 없음 '+m);
      if(w<700)assert.ok(c.inTop,'휴대폰은 머리줄 '+m);
      else if(w>=1100)assert.ok(c.inFm,'PC는 머리줄 오른쪽 '+m);
      else{
        assert.ok(c.inSub,'태블릿은 제목 줄 '+m);
        if(c.rowR!=null)assert.ok(c.rowR<=c.r[0]+1,'탭과 칩이 겹치지 않음 '+m);
      }
      const alert=quiet.has(s);
      assert.equal(c.kind,alert?'bud-alert':w<700?'bud-s':w<980?'bud-m':'bud-f',m);
      assert.equal(c.txt,alert?'-178.44억':c.full,'이적·운영 잔액과 음수 현금 표시 '+m);
      assert(c.accessible,'재정 설명과 접근성 이름에 현금 잔액 '+m);
      // The phone title can wrap above the date. Keep the same horizontal
      // slot and hit area, centered inside the actual header on each page.
      if(w<700)assert.ok(c.offset!=null&&Math.abs(c.offset)<=1,'머리줄 세로 가운데 '+m);
      const pos=w<700?[c.r[0],c.r[2],c.r[3]-c.r[1]]:c.r;
      if(!positions.has(c.kind))positions.set(c.kind,pos);
      assert.deepEqual(pos,positions.get(c.kind),'같은 형태는 같은 자리 '+m);
    }
  }
  await p.evaluate(v=>{team(G.user).cash=v;render();},normal);
  console.log('예산 여유 칩',w+'x'+h,SCREENS.length,'개 화면 · 평상시와 적자 위치·금액 통과');
}
/* 돈을 쓰면 바로 바뀐다: 코치 영입(전체 다시 그림), 코치 연수(창만 다시 그림), 시설 공사 */
for(const [w,h] of [[1366,768],[768,1024]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
 await go('staff:smkt');const c0=await chip();
 const hired=await p.evaluate(()=>{const r0=budget().roomGoal;const c=(G.cmarket||[]).filter(x=>x.sal>0&&!(typeof cmRivals==='function'&&cmRivals(x).length)).sort((a,b)=>b.sal-a.sal)[0]; /* setup fix (11-27): pick a candidate no rival club is chasing; with coach contests (89_coach_market) the top-paid coach can sign elsewhere, which is not what this chip check is about */if(!c)return null;A.hireCoach(c.id+':3');if(UI.cfm)A.cfmOk();return {r0,r1:budget().roomGoal,name:c.name,ok:!(G.cmarket||[]).some(x=>x.id===c.id)};});
 assert.ok(hired&&hired.ok&&hired.r1!==hired.r0,w+' 코치 영입으로 예산 여유가 바뀜 '+JSON.stringify(hired));
 const c1=await chip();assert.notEqual(c1.txt,c0.txt,w+' 코치 영입 뒤 칩이 바로 바뀜 '+JSON.stringify([c0.txt,c1.txt]));
 assert.equal(c1.txt,c1.full,w+' 코치 영입 뒤 예산 표시');assert(c1.accessible);
 await go('club:inv');const f=await p.evaluate(()=>{const k=STAD_ITEMS[0].k;const r0=budget().roomGoal;const c0=document.querySelector('#app .chipn.bud').textContent;try{A.stadBuild(k);}catch(e){return {err:e.message};}if(UI.cfm)A.cfmOk();return {k,r0,r1:budget().roomGoal,c0};});
 const c3=await chip();assert.ok(!f.err&&c3.n===1,w+' 시설 공사 처리 '+JSON.stringify(f));
 assert.equal(c3.txt,c3.full,w+' 시설 공사 뒤 예산 일치 '+JSON.stringify(f));assert(c3.accessible);
 console.log(w,'코치 영입 뒤 칩',c0.txt,'→',c1.txt,'· 시설 공사',JSON.stringify(f),'→',c3.txt);
 await p.evaluate(()=>{closeSheets();UI.cfm=null;cfmRender();A.go('home');});}
/* 코치 연수는 11월 1일~12월 15일에만 보낼 수 있어 날짜를 옮겨 따로 본다(창만 다시 그리는 지출) */
await p.evaluate(()=>{team(G.user).cash=-17844;G.day=dnum(G.year,11,1);G.ps=null;G.res=null;closeSheets();render();});
for(const [w,h] of [[1366,768],[768,1024]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
 await p.evaluate(()=>{const d=G.day;for(const T of coachStudyTickets().filter(T=>T.tid===G.user)){G.day=T.to;sisCtBack(T);}G.day=d;}); /* 앞 크기에서 보낸 코치를 돌려받는다(동시에 한 명만) */
 await go('staff:coach');const st=await p.evaluate(()=>{const C=coachesOf(G.user);const role=Object.keys(C).find(k=>C[k]&&!coachStudyOf(C[k].id)&&coachStudyOptions(k)?.fields.length&&coachStudyOptions(k).programs.some(x=>!coachStudyCheck(C[k].id,x.k,coachStudyOptions(k).fields[0].k)));if(!role)return {why:Object.keys(C).filter(k=>C[k]).map(k=>coachStudyCheck(C[k].id,'dom',coachStudyOptions(k)?.fields[0]?.k)).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i)};A.coachStudyOpen(role);const s=UI.coachStudy,O=coachStudyOptions(role),P=O.programs.filter(x=>!coachStudyCheck(s.id,x.k,s.focus)).sort((a,b)=>b.cost-a.cost)[0];const r0=budget().roomGoal,n0=UI._rN;UI._cfmPass=true;try{A.coachStudySend([G.user,s.id,P.k,s.focus].join(':'));}finally{UI._cfmPass=false;}return {r0,r1:budget().roomGoal,cost:P.cost,sheetOnly:!!document.querySelector('#sheet [id^="coach-study-"]'),msg:UI.coachStudyMsg&&UI.coachStudyMsg[s.id]};});
 assert.ok(st&&st.r1!==st.r0,w+' 코치 연수 비용이 예산 여유에 잡힘 '+JSON.stringify(st));
 // The coach profile suppresses normal balances. Its live receipt and the
 // still-visible debt alert must both refresh without leaving the sheet.
 const c2=await chip();
 assert.equal(c2.kind,'bud-alert',w+' 연수 화면에서도 현금 부족 경고 유지');
 assert.equal(c2.txt,c2.cash,w+' 연수비 차감 직후 경고 금액 갱신');assert(c2.accessible);
 const receipt=await p.evaluate(()=>({line:document.querySelector('#sheet .coach-study-paid')?.textContent,left:money(b3Left(G.user,'o'))}));
 assert.ok(receipt.line?.includes(receipt.left),w+' 코치 연수 뒤 잔액 갱신 '+JSON.stringify(receipt));
 await go('staff:smkt');
 const after=await chip();assert.equal(after.txt,after.full,w+' 연수 후 머리줄 잔액 갱신');
 console.log(w,'코치 연수 뒤 잔액 갱신',receipt.line,c2.txt);
}
}finally{await b?.close();await server.close();}assert.equal(errors.length,0,errors.join('\n'));console.log('예산 여유 칩: '+SIZES.length+'개 크기 · 돈 쓰는 화면 같은 자리 · 지출 뒤 바로 갱신 통과');})().catch(e=>{console.error(e.message);process.exitCode=1;});
