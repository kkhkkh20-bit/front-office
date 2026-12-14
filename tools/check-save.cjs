/* 저장 슬롯 점검(검수 11-07): 새 게임이 기존 슬롯을 덮지 않음, 다른 탭 저장 충돌, 빈 슬롯 새 게임 취소, 구형 세이브 이전 */
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{ const server=await startHtmlServer(require('path').resolve(__dirname,'../index.html'));let b;try{ b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}); const ctx=await b.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('https://**/*',r=>r.abort());await pg.goto(server.url);await pg.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await pg.waitForTimeout(800);
 const start=async()=>{ await pg.click('[data-a="tsGo"][data-v="mode"]'); await pg.click('[data-a="smode"][data-v="take"]',{timeout:120000}); await pg.waitForSelector('.tmk',{timeout:120000}); await pg.click('.tmk [data-a="start"].btn'); await pg.fill('#gp-name','점검'); await pg.click('[data-a="gpStart"]'); await pg.waitForTimeout(1500); };
 await start();
 const r={};
 r.a=await pg.evaluate(async()=>{ G.day+=5; const d=G.day; const ok=await saveCurrentConfirmed(); return {cur:curSlot(),ok,d}; });
 await pg.evaluate(()=>A.toTitle()); await pg.waitForTimeout(300);
 await start();
 r.b=await pg.evaluate(async()=>({cur:curSlot(),act:meta().active,s1:unpack((await sbCommitted(1)).body).day,s2:!!(await sbCommitted(2))}));
 // 다른 탭 저장 흉내
 r.c=await pg.evaluate(()=>{ const m=meta(); m.slots[curSlot()].rev=(m.slots[curSlot()].rev||0)+1; setMeta(m); G._ck=1; /* 바뀐 것이 없으면 저장을 건너뛴다(검수 11-09 #7) */ const ok=saveNow(); return {ok,confl:SAVE_CONFL}; });
 // #10: 빈 슬롯 새 게임 누르고 돌아오기
 r.d=await pg.evaluate(()=>{ const a0=meta().active; const guarded=!A.slotNew(5)&&!!UI.confDrop; const opened=A.slotNew(5)&&UI.newSlot===5; A.tsGo('main'); return {a0,guarded,opened,a1:meta().active,cont:!!document.querySelector('[data-a="tsCont"]')}; });
 // #7: 구형 세이브 + 목록 비고 슬롯 본문 존재
 // Absolute day 25 → a distinct valid day in this season. Old slots must still satisfy the calendar checks.
 r.e=await pg.evaluate(async()=>{ const s1=(await sbCommitted(1)).body; const g=unpack(s1); const old=packJ(JSON.stringify({...g,day:g.day+1})); localStorage.clear(); localStorage.setItem(slotKey(1),s1); localStorage.setItem(SAVE,old); localStorage.setItem(META,JSON.stringify({active:1,slots:{}})); CUR_SLOT=null; const L=load(); const m=meta(); return {loadedDay:L&&L.day, s1:unpack(localStorage.getItem(slotKey(1))).day, s2:unpack(localStorage.getItem(slotKey(2))).day, slots:Object.keys(m.slots), act:m.active}; });
 const ok=r.a.ok&&r.b.cur===2&&r.b.act===2&&r.b.s2&&r.b.s1===r.a.d&&r.c.ok===false&&r.c.confl&&r.d.guarded&&r.d.opened&&r.d.a1===r.d.a0&&r.d.cont&&r.e.s1===r.a.d&&r.e.s2===r.a.d+1&&r.e.loadedDay===r.a.d&&r.e.act===1&&!errs.length;
 console.log(ok?'저장 점검 통과':'저장 점검 실패 '+JSON.stringify(r)+' '+errs.join('|')); process.exitCode=ok?0:1; }finally{await b?.close();await server.close();} })().catch(e=>{console.error(e);process.exitCode=1;});
