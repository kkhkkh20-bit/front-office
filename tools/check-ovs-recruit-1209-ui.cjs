/* cafe 12-09 (용병 영입창): an overseas recruit whose club changed after the inquiry opens the negotiation window with the agent's
   refusal, the reason and a '새 조건으로 다시 문의' button; pressing it asks again and opens the normal negotiation panel.
   The refusal card and the panel are one column (the finance-outlook .fo grid no longer leaks into .card.fo).
   1366 and 390: no page scroll on PC, no horizontal overflow, no page errors. SHOT=<dir> saves screenshots. */
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const FIXTURE=`function OVF1209UI(){ newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.evs=[]; G.mail=[]; G.stops=[];
  G.day=KD(12,16); for(const p of foreignOf(G.user))delete G.players[p.id]; G.fmarket=[]; G.ovsInq=null; G.ovw=[]; G.fwatch=[]; G.fwNo=[];
  const all=[...(G.wps?.L||[]),...ovrAll()].filter(e=>e.lg==='AAA'&&e.a>=26&&e.a<=32).sort((a,b)=>a.i-b.i); let e=null, why={}; for(const x of all){ const k={fa:x.fa,ct:x.ct}; x.fa=1; x.ct={y:0,amt:Math.min(x.ct?.amt||20,40)}; const w=ovqWhy(G.user,x.i); if(!w){e=x;break;} why[w.slice(-30)]=1; x.fa=k.fa; x.ct=k.ct; } if(!e)throw Error('no inquiry target '+all.length+' '+Object.keys(why).slice(0,4).join('|'));
  const p=ovsInquire(G.user,e.i).p; if(!p)throw Error('inquiry failed'); fwatchToggle(p.id);
  /* the overseas club changed after the inquiry (an earlier window): he is now a free agent at another club */
  e.c=(e.c+1)%OVL_C[e.lg].length; e.fa=1; e.ct={y:0,amt:e.ct.amt}; delete e.kop; delete e.qw; G.ovsInq=null; return p.id; }`;
(async()=>{ const server=await startHtmlServer(process.env.OVF_1209_UI_HTML||path.join(root,'index.html')); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function'&&UI.title===true&&UI.sstep==='main');
      const id=await p.evaluate('(()=>{ localStorage.clear(); DEMO.on=false; '+FIXTURE+' const id=OVF1209UI(); A.go("transfer:foreign"); render(); UI.negWin={k:"fm",id}; renderSheet(); return id; })()');
      const card=p.locator('.negw .fo-refuse'); await card.waitFor({state:'visible'});
      const t=await card.innerText(); check(/선수 측 에이전트/.test(t)&&/소속이 바뀌었습니다/.test(t)&&/다시 문의해야/.test(t),width+': 소속 변경 거절과 이유');
      const lay=await p.evaluate(()=>{ const s=document.querySelector('.negw .fo-refuse'), q=s.querySelector('p.keep'), cs=getComputedStyle(s); return {cols:cs.gridTemplateColumns, disp:cs.display, sw:s.clientWidth, qw:q.getBoundingClientRect().width,
        dw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, sh:document.documentElement.scrollHeight, ch:document.documentElement.clientHeight}; });
      check(lay.disp!=='grid'||lay.cols.split(' ').length===1,width+': 거절 카드는 한 단 '+lay.disp+' '+lay.cols);
      check(lay.qw>=lay.sw*0.8,width+': 에이전트 말이 카드 폭을 씀 '+Math.round(lay.qw)+'/'+lay.sw);
      check(lay.dw<=lay.cw+1,width+': 가로 넘침 없음'); if(width>=1100)check(lay.sh<=lay.ch+1,width+': PC 페이지 스크롤 없음');
      const again=p.locator('.negw .fo-refuse [data-a="ovqAgain"]'); check(await again.count()===1&&await again.isEnabled(),width+': 새 조건으로 다시 문의 단추');
      if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await p.screenshot({path:path.join(process.env.SHOT,`ovsfix-refuse-${width}.png`)}); }
      await again.click(); await p.locator('.negw .card.fo [data-a="foStep"]').first().waitFor({state:'visible'});
      const after=await p.evaluate(id=>{ const q=G.players[id], s=document.querySelector('.negw .card.fo'), e=wpsGet(id); return {c:q.ovRecruit.c, ec:e.c, ref:!!document.querySelector('.negw .fo-refuse'), mkt:G.fmarket.includes(id), cols:getComputedStyle(s).gridTemplateColumns, disp:getComputedStyle(s).display,
        dw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth}; },id);
      check(after.c===after.ec&&!after.ref&&after.mkt,width+': 다시 문의 뒤 새 소속 조건으로 협상 패널');
      check(after.disp!=='grid'||after.cols.split(' ').length===1,width+': 협상 패널도 한 단 '+after.cols);
      check(after.dw<=after.cw+1,width+': 협상 패널 가로 넘침 없음');
      if(process.env.SHOT)await p.screenshot({path:path.join(process.env.SHOT,`ovsfix-panel-${width}.png`)});
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | ')); await ctx.close(); }
    console.log(`해외 문의 선수 소속 변경 재문의 화면 점검 통과 (${n}개)`);
  } finally{ if(b)await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
