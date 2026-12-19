/* 12-19 야인 홈(구직 데스크)과 '무직으로 시작' 화면 확인. 사용: node tools/check-unemp-home-1219.cjs (index.html을 먼저 빌드)
   1366x768·390px: 카드 6개(야인·내 이력서·야인 활동·빈 자리·공모·위기의 단장들·업계 소식), PC 페이지 스크롤 없음, 390px 가로 넘침 없음,
   위기는 단계 말만(% 없음), 구단을 누르면 그 구단 화면, 활동·희망 조건 버튼이 동작, 새 게임 단장 취임 화면에 '무직으로 시작'.
   SHOT_DIR=<폴더>를 주면 캡처를 남긴다. */
const {chromium}=require('playwright');const {startHtmlServer}=require('./lib/ui-server.cjs');const path=require('path');
const ok=(c,m)=>{ console.log((c?'통과':'실패')+' '+m); if(!c)process.exitCode=1; };
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
for(const [w,h] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:process.env.SHOT_DIR?2:1});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
  await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForFunction(()=>typeof newGame==='function');
  const r=await p.evaluate(()=>{ localStorage.clear(); DEMO.on=false; newGame(3,{real:true,free:'vet'}); G.gmP={name:'김야인',age:44,bg:'data',face:'gm1',y0:G.year}; freeStartBegin('vet'); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.tab='home';
    /* a long-name posting so the jobs table is not empty */ const t=G.teams.find(x=>x.gm&&x.id!==G.unemp.from); if(t&&typeof gmVacStart==='function')try{ gmVacStart(t,{}); }catch(e){} render(); return {k:G.unemp&&G.unemp.k,fame:gmFame()}; });
  ok(r.k==='free'&&r.fame===500,`무직으로 시작 ${JSON.stringify(r)}`);
  await p.waitForTimeout(300); let txt=await p.evaluate(()=>document.body.innerText);
  for(const k of ['야인 ·','내 이력서','희망 조건','야인 활동','빈 자리·공모','위기의 단장들','업계 소식'])ok(txt.includes(k),`카드 '${k}' (${w}px)`);
  const cr=await p.evaluate(()=>{ const el=document.querySelector('.uh-crc'); return el?el.innerText:''; }); ok(cr&&!/%/.test(cr)&&/(낮음|주의|높음|매우 높음)/.test(cr),`위기 단계 말만 (${w}px)`);
  await p.evaluate(()=>{ A.jobPrefRe('0'); A.jobPrefMin('300'); });
  const pref=await p.evaluate(()=>JSON.stringify(G.jobPref)); ok(/"min":300/.test(pref)&&/"re":false/.test(pref),`희망 조건 저장 ${pref}`);
  await p.evaluate(()=>A.unempAct('tv')); const act=await p.evaluate(()=>!!unempActNow()&&document.querySelector('.uh-ac').innerText.includes('이번 주')); ok(act,`이번 주 활동 표시 (${w}px)`);
  const m=await p.evaluate(()=>{ const el=document.scrollingElement; return {ox:el.scrollWidth-el.clientWidth,oy:el.scrollHeight-el.clientHeight}; });
  ok(m.ox<=2,`가로 넘침 없음 (${w}px) ${m.ox}`); if(w>1000)ok(m.oy<=2,`PC 페이지 스크롤 없음 ${m.oy}`);
  if(process.env.SHOT_DIR){ await p.screenshot({path:path.join(process.env.SHOT_DIR,`unemp-home-${w}.png`)});
    if(w<1000){ await p.evaluate(()=>{ const c=document.querySelector('.uh-crc'); if(c)c.scrollIntoView({block:'start'}); }); await p.waitForTimeout(150); await p.screenshot({path:path.join(process.env.SHOT_DIR,`unemp-home-${w}-b.png`)}); } }
  const tid=await p.evaluate(()=>{ const btn=document.querySelector('.uh-crc [data-a="teamInspect"]'); if(!btn)return null; btn.click(); return +btn.dataset.v; }); await p.waitForTimeout(200);
  ok(tid!=null&&await p.evaluate(v=>UI.clubInspect===v,tid),`위기 구단을 누르면 구단 화면 (${w}px)`);
  /* new-game take screen offers the free start */
  const fr=await p.evaluate(()=>typeof freePickRow==='function'&&/무직으로 시작/.test(freePickRow())&&/신인/.test(freePickRow())&&/전직 단장/.test(freePickRow())); ok(fr,`새 게임 '무직으로 시작' 줄 (${w}px)`);
  ok(errs.length===0,`페이지 오류 없음 (${w}px) `+errs.join('|')); await ctx.close(); }
await b.close();await server.close();})().catch(e=>{console.error(e);process.exit(1);});
