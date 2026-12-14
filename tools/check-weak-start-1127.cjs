/* 꼴찌팀으로 시작(카페 건의, 구단주 11-27): 새 게임 → 단장 취임 → '꼴찌팀으로 시작'을 켜고 구단(인천)을 고르면
   1) 구단 카드가 모두 예상 꼴찌(난이도 어려움 · 꼴찌 시작)로 보이고, 끄면 원래 예상 순위로 돌아온다. 기본값은 꺼짐
   2) 단장 소개 순서 표시에 '꼴찌팀으로 시작'이 보이고, 시작하면 고른 구단이 예상 꼴찌·기대 승률 최저이며 구단주 서신이 온다
   3) 구단 설정의 난이도 카드에 꼴찌 시작이 적힌다. 1366 페이지 스크롤 없음, 390 가로 넘침 없음, 페이지 오류 없음
   사용: CHROMIUM_EXECUTABLE_PATH=... node tools/check-weak-start-1127.cjs (index.html 필요: bash build.sh) */
const path=require('path');const {chromium}=require('playwright');const {startHtmlServer}=require('./lib/ui-server.cjs');
const ok=(c,m)=>{ console.log((c?'통과':'실패')+' '+m); if(!c)process.exitCode=1; };
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
const b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
const fit=async(p,W,where)=>{ const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.scrollingElement.scrollHeight,ih:innerHeight}));
  if(W===390)ok(m.sw<=m.cw+1,`390 ${where}: 가로 넘침 없음 ${JSON.stringify(m)}`); else ok(m.sh<=m.ih+1,`1366 ${where}: 페이지 스크롤 없음 ${JSON.stringify(m)}`); };
try{
 for(const W of [1366,390]){ const ctx=await b.newContext({viewport:{width:W,height:W===390?844:768}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route(/fonts\.g|googletagmanager/,r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:180000});
  await p.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
  await p.click('[data-a="tsGo"][data-v="mode"]'); await p.click('[data-a="smode"][data-v="take"]');
  ok(await p.locator('.wkpick [data-a="weakS"][data-v="0"].on').count()===1,`${W} 기본은 '지금 선수단 그대로'(꺼짐)`);
  await p.waitForFunction(()=>UI.world&&!UI.worldBusy,null,{timeout:600000,polling:200}); await p.waitForSelector('[data-a="tpOpen"]');
  const n=await p.evaluate(()=>UI.world.teams.length);
  const ranks=()=>p.evaluate(()=>[...document.querySelectorAll('.tpg>.tmk .tp-r b')].map(x=>parseInt(x.textContent)));
  const r0=await ranks(); ok(new Set(r0).size===n,`${W} 꺼짐: 카드마다 다른 예상 순위 ${r0}`);
  const rk=tid=>p.evaluate(t=>parseInt(document.querySelector(`.tpg>.tmk[data-v="${t}"] .tp-r b`).textContent),tid);
  ok(await rk(7)===1&&await rk(4)===n,`${W} 실제 지난 시즌 순위: 우승 대구 예상 1위, 최하위 고양 예상 ${n}위 (${await rk(7)}, ${await rk(4)})`);
  await p.click('.wkpick [data-a="weakS"][data-v="1"]'); await p.waitForTimeout(150);
  const r1=await ranks(); ok(r1.length===n&&r1.every(x=>x===n),`${W} 켜짐: 모든 카드가 예상 ${n}위 ${r1}`);
  ok(/꼴찌 시작/.test(await p.locator('.tpg>.tmk .tp-r span').first().innerText())&&/최약체/.test(await p.locator('.wkpick p').innerText()),`${W} 켜짐 설명`);
  await fit(p,W,'취임 구단 고르기(꼴찌 시작 켬)'); await p.screenshot({path:path.join(require('os').tmpdir(),`weak-start-pick-${W}.png`)});
  await p.click('.wkpick [data-a="weakS"][data-v="0"]'); await p.waitForTimeout(150); ok(JSON.stringify(await ranks())===JSON.stringify(r0),`${W} 다시 끄면 원래 순위`);
  await p.click('.wkpick [data-a="weakS"][data-v="1"]'); await p.waitForTimeout(150);
  // The initial ranking is checked above. Weak mode trades with other
  // clubs, recomputes their projections and scales the winter popularity.
  const tid=2;
  const popBefore=await p.evaluate(id=>(UI.world.win||UI.world).teams[id].pop,tid);
  await p.locator(`.tpg>.tmk[data-v="${tid}"] [data-a="start"].btn`).click(); await p.waitForFunction(()=>UI.sstep==='prof');
  ok(/꼴찌팀으로 시작/.test(await p.locator('.fdset').innerText()),`${W} 단장 소개 순서 표시`); await fit(p,W,'단장 소개');
  await p.fill('#gp-name','점검단장'); await p.click('[data-a="gpStart"]'); await p.waitForFunction(()=>!UI.title&&!document.querySelector('[data-a="gpStart"]'),null,{timeout:600000});
  const s=await p.evaluate(tid=>({u:G.user,w:G.weakS&&{tid:G.weakS.tid,n:G.weakS.swaps.length,rank:G.weakS.rank},last:G.proj[G.proj.length-1],min:G.teams.every(t=>t.expW>=team(tid).expW),mail:JSON.stringify(G.mail).includes('꼴찌에서 다시 시작합니다'),fan:G.pr.fan,pop:team(tid).pop,ui:UI.weakS,real:!!G.realPrev&&G.realPrev.n>0,order:G.proj.slice(),rs:G.realSw===undefined&&G.previewTake===undefined}),tid);
  ok(s.u===tid&&s.w&&s.w.tid===tid&&s.w.n>=1&&s.w.rank===n&&s.last===tid&&s.min,`${W} 시작: 고른 구단이 예상 꼴찌·기대 승률 최저 ${JSON.stringify(s)}`);
  ok(s.real&&s.order.length===n&&new Set(s.order).size===n&&s.rs,`${W} 실제 순위 적용 후 전력 조정, 전 구단 순위 중복 없음, 미리 보기 자료는 저장에 남지 않음`);
  ok(s.mail&&s.fan<=45&&s.pop===Math.round((popBefore||1)*.85*100)/100&&s.ui===false,`${W} 구단주 서신·팬 여론·인기 15% 감소, 다음 새 게임은 다시 꺼짐`);
  await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.setg='rule'; A.go('club:set'); }); await p.waitForTimeout(300);
  const club=await p.evaluate(()=>document.body.innerText.includes('꼴찌팀으로 시작')); ok(club,`${W} 구단 설정 난이도 카드에 꼴찌 시작`); await fit(p,W,'구단 설정');
  ok(errs.length===0,`${W} 페이지 오류 없음 ${errs.slice(0,2).join('|')}`); await ctx.close(); }
}catch(e){ ok(false,'예외 '+(e&&e.stack||e)); }
finally{ await b.close(); await server.close(); }
if(process.exitCode)console.log('실패가 있습니다'); else console.log('꼴찌팀으로 시작 점검 통과');
})();
