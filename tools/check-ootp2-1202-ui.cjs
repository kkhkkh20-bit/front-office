/* OOTP2 12-02 screens: 전력 구성 > 휴식 규칙 (per-slot backup + rule), 우리 매물 조건 + 받은 제안 조건 표시, 감독 > 지시·요청 작전 프리셋.
   1366x768 and 390x844: no page scroll on PC, no horizontal overflow on mobile, no page errors. Screenshots go to OOTP2_1202_SHOTS (optional). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{build}=require('./build.cjs'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.env.OOTP2_1202_SHOTS||'';
const FIXTURE=`(()=>{ localStorage.clear(); DEMO.on=false; withRng(1202,()=>{ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=KD(5,10); G.evs=[]; G.stops=[];
  const core=myCoreIds(); const L=domestic(G.user).filter(q=>!core.has(q.id)&&!q.ys&&!hasNtc(q)&&!(q.joinY>G.year)).sort((a,b)=>ovr(b)-ovr(a)).slice(0,5);
  for(const p of L){ blockAdd(p.id); p.urgent=true; setBlkWant(p.id,'pick',null); }
  let n=0; for(let i=0;i<6&&!n;i++){ withRng(77+i,()=>blockDaily()); n=(G.offers||[]).filter(o=>o.blk).length; }
  return {listed:L.length,offers:n,open:tradeOpen()}; })()`;
(async()=>{ const built=build({write:false}), dir=fs.mkdtempSync(path.join(os.tmpdir(),'ootp2-1202-')), file=path.join(dir,'index.html'); fs.writeFileSync(file,built.html);
  const server=await startHtmlServer(file); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(20000);
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function');
      const fx=await p.evaluate(FIXTURE); check(fx&&fx.open&&fx.listed>0,width+': 준비 '+JSON.stringify(fx));
      const noOver=async w=>check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),w+': 가로 넘침 없음');
      const noScroll=async w=>{ if(width>=1366)check(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+2),w+': PC 페이지 세로 스크롤 없음'); };
      const shot=async k=>{ if(SHOTS)await p.screenshot({path:path.join(SHOTS,'ootp2-1202-'+k+'-'+width+'.png')}); };
      /* 1. rest rules */
      await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.roster='depth'; UI.lufView='list'; A.go('roster:depth'); });
      if(!(await p.locator('[data-a="lufRest"]').first().isVisible())){ const pg=p.locator('.ws-pages .ws-page',{hasText:'1군'}); if(await pg.count())await pg.first().click(); await p.waitForTimeout(150); } await p.locator('[data-a="lufRest"]').first().click(); await p.locator('.rr-r').first().waitFor({state:'visible'});
      const rows=await p.locator('.rr-r').count(); check(rows===9,width+': 자리 9줄 '+rows);
      const pos=await p.locator('.rr-k').first().getAttribute('data-pos');
      await p.locator('.rr-k').first().selectOption('fat:70'); await p.waitForTimeout(150);
      const bo=await p.locator('.rr-b').first().locator('option').count(); if(bo>1){ const v=await p.locator('.rr-b').first().locator('option').nth(1).getAttribute('value'); await p.locator('.rr-b').first().selectOption(v); await p.waitForTimeout(150); }
      const st=await p.evaluate(x=>({r:G.restRules&&G.restRules[x],flag:document.querySelectorAll('.rr-f').length,sel:document.querySelector('.rr-k').value}),pos);
      check(st.r&&st.r.k==='fat'&&st.r.v===70&&st.sel==='fat:70'&&st.flag>=1,width+': 규칙 저장·표시 '+JSON.stringify(st)); if(bo>1)check(st.r.b!=null,width+': 백업 저장');
      await noOver(width+' 휴식 규칙'); await noScroll(width+' 휴식 규칙'); await shot('rest');
      /* 2. listed players: return wish */
      await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.tsv='listed'; A.go('trade:sell'); }); await p.locator('.bkw-s').first().waitFor({state:'visible'});
      const kv=await p.locator('.bkw-s').first().inputValue(); check(kv==='pick',width+': 매물 조건 표시 '+kv);
      await p.locator('.bkw-s').first().selectOption('now'); await p.waitForTimeout(150); const pc=await p.locator('.bk-r').first().locator('.bkw-s').count(); check(pc===2,width+': 즉시 전력이면 포지션 선택도 '+pc);
      await p.locator('.bk-r').first().locator('.bkw-s').nth(1).selectOption('OF'); await p.waitForTimeout(150);
      const w=await p.evaluate(()=>{ const q=domestic(G.user).filter(x=>x.listed).find(x=>x.lw==='now'); return q?{lw:q.lw,lpos:q.lpos}:null; }); check(w&&w.lpos==='OF',width+': 조건 저장 '+JSON.stringify(w));
      await noOver(width+' 매물 조건'); await noScroll(width+' 매물 조건'); await shot('block-mine');
      if(fx.offers){ await p.evaluate(()=>{ closeSheets(); A.go('trade:offers'); }); await p.locator('.of-card').first().waitFor({state:'visible'});
        const f=await p.evaluate(()=>({ok:document.querySelectorAll('.bkw-m.ok').length,cards:document.querySelectorAll('.of-card').length,pk:/지명권/.test(document.querySelector('.of-card').innerText)}));
        check(f.ok>=1&&f.pk,width+': 받은 제안 조건 맞음·지명권 표시 '+JSON.stringify(f)); await noOver(width+' 받은 제안'); await noScroll(width+' 받은 제안'); await shot('block-offers'); }
      /* 3. tactics presets */
      await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.mgrv='rel'; A.go('staff:mgr'); }); await p.locator('.tacp').first().waitFor({state:'visible'});
      check(await p.locator('.tacp-seg button').count()===5,width+': 프리셋 5개');
      await p.locator('.tacp-seg button[data-v="care"]').click(); await p.locator('.tacp-c.chg').first().waitFor({state:'visible'});
      await p.locator('[data-a="tacApply"]').click(); await p.waitForTimeout(200);
      const t=await p.evaluate(()=>({sp:spRotationSize(G.user),msg:!!document.querySelector('.tacp .note'),k:tacKnobs()})); check(t.sp===6&&t.msg,width+': 프리셋 적용 '+JSON.stringify(t));
      await noOver(width+' 작전 프리셋'); await noScroll(width+' 작전 프리셋'); await shot('presets');
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | '));
      await ctx.close(); }
    console.log('OOTP2 12-02 화면 점검 '+n+'개 통과');
  } finally{ if(b)await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
