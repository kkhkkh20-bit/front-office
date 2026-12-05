/* owner 11-29 (FM style): a foreign candidate who refuses Korea for now opens the negotiation window, and the player's agent turns us down at once with the reason.
   Club-side blocks (roster full etc.) keep a disabled button. 390 and 1366 widths: no horizontal overflow, no page errors */
const path=require('path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const FIXTURE=`function R1129(){ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.evs=[]; G.mail=[]; G.stops=[];
  const q=newForeign('용병',{isP:true,market:true}); q.team=null; q.fsrc='agent'; G.fmarket=[q.id]; const r=newForeign('용병',{isP:false,market:true}); r.team=null; r.fsrc='agent'; G.fmarket.push(r.id);
  const W0=foListErr; window.__fl=W0; foListErr=x=>x.id===q.id?'빅리그 진입을 우선하는 유망주라 한국행을 생각하지 않습니다.':x.id===r.id?'선수단이 65명이라 더 등록할 수 없습니다. 먼저 한 명을 정리하세요.':W0(x); return [q.id,r.id]; }`;
(async()=>{ const server=await startHtmlServer(process.env.REFUSE_1129_UI_HTML||path.join(root,'index.html')); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [390,1366]){ const ctx=await b.newContext({viewport:{width,height:width===390?844:900}}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message));
      await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function'&&UI.title===true&&UI.sstep==='main');
      const [qid,rid]=await p.evaluate('(()=>{ localStorage.clear(); DEMO.on=false; '+FIXTURE+' const ids=R1129(); render(); return ids; })()');
      const open=await p.evaluate(()=>foreignOpen()); check(open,width+': 준비 - 외국인 영입 기간');
      const html=await p.evaluate(()=>{ A.go('transfer:foreign'); render(); return document.body.innerHTML; });
      const btnQ=await p.evaluate(id=>{ const b=[...document.querySelectorAll(`[data-a="negOpen"][data-v="fm:${id}"]`)]; return b.map(x=>({dis:x.disabled,t:x.innerText.trim()})); },qid);
      const btnR=await p.evaluate(id=>{ const b=[...document.querySelectorAll(`[data-a="negOpen"][data-v="fm:${id}"]`)]; return b.map(x=>({dis:x.disabled,t:x.innerText.trim()})); },rid);
      if(btnQ.length)check(btnQ.every(x=>!x.dis),width+': 한국행 거절 후보 버튼은 눌린다 '+JSON.stringify(btnQ));
      if(btnR.length)check(btnR.every(x=>x.dis),width+': 선수단 꽉 참은 그대로 막힘 '+JSON.stringify(btnR));
      check(btnQ.length||btnR.length||!/foreign-candidates/.test(html),width+': 후보 목록 버튼');
      await p.evaluate(id=>{ UI.negWin={k:'fm',id}; renderSheet(); },qid);
      const card=p.locator('.negw .fo-refuse'); await card.waitFor({state:'visible'});
      const t=await card.innerText(); check(/선수 측 에이전트/.test(t)&&/빅리그 도전이 먼저/.test(t)&&/한국행을 생각하지 않습니다/.test(t),width+': 협상 창에서 바로 거절과 이유');
      check(!(await p.locator('.negw [data-a="foStep"]').count()),width+': 거절 창에는 금액 조정이 없음');
      check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+': 가로 넘침 없음');
      await p.evaluate(id=>{ UI.negWin={k:'fm',id}; renderSheet(); },rid);
      check(!(await p.locator('.negw .fo-refuse').count()),width+': 구단 쪽 사정(선수단 꽉 참)은 거절 창이 아님');
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | ')); await ctx.close(); }
    console.log(`외국인 거절 협상 창 점검 통과 (${n}개)`);
  } finally{ if(b)await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
