/* cafe 12-12 rest-rule fix: 선수단 > 전력 > 전력 구성 with an agreed game-plan lineup that differs from the manager's depth chart.
   Checks that the 휴식 규칙 rows show the same starters as 포지션 배치도, at 1366x768 and 390x844, and saves screenshots to REST_SHOTS (optional). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{build}=require('./build.cjs'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.env.REST_SHOTS||'';
const FIXTURE=`(()=>{ localStorage.clear(); DEMO.on=false; withRng(1212,()=>{ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=Math.max(G.day,G.cal.open+40); G.evs=[]; G.stops=[];
  const U=G.user, d=depth(U), N=gpNat(U), B=d.bench.filter(q=>!q.isP&&!isC(q)&&healthy(q)); if(B.length<2||!gpOn())return {ok:false,b:B.length,per:period()};
  const ln=N.lnR.map(x=>[...x]), iS=ln.findIndex(x=>x[1]==='SS'), iR=ln.findIndex(x=>x[1]==='RF'), iD=ln.findIndex(x=>x[1]==='DH');
  ln[iS][0]=B[0].id; const y=ln[iR][0]; ln[iR][0]=ln[iD][0]; ln[iD][0]=y;
  G.gplan={tid:U,mid:G.mgr[U].id,d:G.day,y:G.year,L:{lnR:ln.map(x=>[...x]),lnL:ln.map(x=>[...x])},ev:{d:G.day,w:0,l:0,y:G.year}};
  setRestRule('SS','fat',70); setRestRule('SS',undefined,undefined,B[1].id); setRestRule('RF','n',5); setRestRule('DH','never');
  return {ok:true,mgrSS:d.ln.SS.name,planSS:B[0].name}; })()`;
(async()=>{ const built=build({write:false}), dir=fs.mkdtempSync(path.join(os.tmpdir(),'rest-1212-')), file=path.join(dir,'index.html'); fs.writeFileSync(file,built.html);
  const server=await startHtmlServer(file); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390,deviceScaleFactor:2}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(20000);
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function');
      const fx=await p.evaluate(FIXTURE); check(fx&&fx.ok,width+': 준비 '+JSON.stringify(fx));
      await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.roster='depth'; UI.lufView='list'; A.go('roster:depth'); });
      if(!(await p.locator('[data-a="lufRest"]').first().isVisible())){ const pg=p.locator('.ws-pages .ws-page',{hasText:'1군'}); if(await pg.count())await pg.first().click(); await p.waitForTimeout(150); }
      await p.locator('[data-a="lufRest"]').first().click(); await p.locator('.rr-r').first().waitFor({state:'visible'});
      const cmp=await p.evaluate(()=>{ const chart={}; for(const g of document.querySelectorAll('svg.field g.pos')){ const l=g.getAttribute('aria-label')||''; const pos=Object.keys(POSK).find(k=>l.startsWith(POSK[k]+' ')); if(pos)chart[pos]=g.querySelector('.pn').textContent; }
        const rows={}; for(const r of document.querySelectorAll('.rr-r')){ const pos=r.querySelector('.rr-b').dataset.pos, id=+r.querySelector('.rr-p').dataset.v; rows[pos]=fname(G.players[id]); } return {chart,rows}; });
      const keys=Object.keys(cmp.rows); check(keys.length===9,width+': 휴식 규칙 9줄');
      for(const k of keys)check(cmp.chart[k]===cmp.rows[k],width+': '+k+' 배치도 '+cmp.chart[k]+' = 휴식 규칙 '+cmp.rows[k]);
      check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+': 가로 넘침 없음');
      if(width>=1366)check(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+2),width+': PC 페이지 세로 스크롤 없음');
      if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true});
        if(width<1366){ await p.locator('svg.field').first().scrollIntoViewIfNeeded(); await p.screenshot({path:path.join(SHOTS,'rest-1212-chart-'+width+'.png')}); await p.locator('.rr').first().scrollIntoViewIfNeeded(); await p.screenshot({path:path.join(SHOTS,'rest-1212-rows-'+width+'.png')}); }
        else await p.screenshot({path:path.join(SHOTS,'rest-1212-'+width+'.png')}); }
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | ')); await ctx.close(); }
    console.log('rest-rule 1212 UI: '+n+' PASS');
  } finally { if(b)await b.close(); await server.close(); fs.rmSync(dir,{recursive:true,force:true}); } })().catch(e=>{ console.error(e); process.exit(1); });
