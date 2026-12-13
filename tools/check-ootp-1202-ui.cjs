/* OOTP 12-02 screens: roster symbols + legend, trade builder need bar + 맞춰 보기 cards (load one into the builder), league report (리그 > 통계).
   1366x768 and 390x844: no page scroll on PC, no horizontal overflow on mobile, no page errors. Screenshots go to OOTP_1202_SHOTS (optional). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{build}=require('./build.cjs'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.env.OOTP_1202_SHOTS||'';
const FIXTURE=`(()=>{ localStorage.clear(); DEMO.on=false; withRng(1202,()=>{ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=KD(1,20); G.evs=[]; G.stops=[];
  { const pro=(G.scouts||[]).find(s=>s.role==='pro'); if(pro)pro.skill=Math.max(pro.skill,4); } /* the lite world has no 1st-team history: a skilled pro scout lets part of the league be read, the rest stays ? */
  const L=depth(G.user).start.filter(q=>!q.foreign&&!q.ys); L[0].injOut=6; L[1].noTrade=true; L[2].listed=true;
  const core=myCoreIds(); let hit=null;
  for(const p of G.teams.filter(t=>t.id!==G.user).flatMap(t=>domestic(t.id).filter(q=>!q.ys&&!(q.joinY>G.year)&&!hasNtc(q)).sort((a,b)=>ovr(b)-ovr(a)).slice(3,8)).sort((a,b)=>a.id-b.id)){ const t0=performance.now(), R=trFitPackages(p.team,[p.id],[]); if(R.list.length){ hit={pid:p.id,tid:p.team,ms:Math.round(performance.now()-t0),n:R.n,tried:R.tried}; break; } }
  return hit; })()`;
(async()=>{ const built=build({write:false}), dir=fs.mkdtempSync(path.join(os.tmpdir(),'ootp-1202-')), file=path.join(dir,'index.html'); fs.writeFileSync(file,built.html);
  const server=await startHtmlServer(file); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(20000);
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function');
      const fx=await p.evaluate(FIXTURE); check(fx&&fx.pid!=null,width+': 맞춰 보기 대상 찾음 '+JSON.stringify(fx));
      const noOver=async w=>check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),w+': 가로 넘침 없음');
      const noScroll=async w=>{ if(width>=1366)check(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+2),w+': PC 페이지 세로 스크롤 없음'); };
      const shot=async k=>{ if(SHOTS)await p.screenshot({path:path.join(SHOTS,'ootp1202-'+k+'-'+width+'.png')}); };
      /* roster symbols */
      await p.evaluate(()=>{ closeSheets(); A.go('roster:list'); }); await p.locator('.rt td.rtc-st').first().waitFor({state:'visible'}); /* owner 12-13: symbols moved to the 상태 column + 상태 filter (legend removed) */
      const rs=await p.evaluate(()=>({n:document.querySelectorAll('.rt td.rtc-st .stc[data-tip]').length,nt:[...document.querySelectorAll('.rt td.rtc-st .stc[data-tip]')].filter(e=>/트레이드 불가/.test(e.dataset.tip)).length,lst:[...document.querySelectorAll('.rt td.rtc-st .stc[data-tip]')].filter(e=>/매물/.test(e.dataset.tip)).length,name:[...document.querySelectorAll('.rt td.rtc-name')].every(td=>!td.querySelector('.pill')),tip:(document.querySelector('.rt td.rtc-st .stc[data-tip]')||{}).dataset?.tip||''}));
      check(rs.n>0&&rs.nt===1&&rs.lst===1,width+': 상태 칸 기호 '+JSON.stringify(rs)); check(rs.name,width+': 이름 칸에는 얼굴·이름만'); check(!!rs.tip,width+': 기호 설명');
      await noOver(width+' 로스터'); await noScroll(width+' 로스터'); await shot('roster');
      /* trade builder */
      await p.evaluate(x=>{ closeSheets(); const q=G.players[x.pid]; UI.trade={tid:x.tid,give:[],get:[x.pid],cash:0,msg:'',seg:q.isP?'pit':'bat',side:'give',sort:'cur',stage:'review'}; UI.trFit=null; A.go('trade:table'); },fx);
      await p.locator('.tneed').first().waitFor({state:'visible'}); check(await p.locator('.tneed-c').count()===10,width+': 상대 전력 막대 10칸');
      await p.locator('[data-a="trFit"]').first().click(); await p.locator('.trfit-c,.trfit-none').first().waitFor({state:'visible'});
      const nc=await p.locator('.trfit-c').count(); check(nc>=1&&nc<=3,width+': 맞춰 보기 카드 '+nc+'개');
      await noOver(width+' 맞춰 보기'); await noScroll(width+' 맞춰 보기'); await shot('trade-fit');
      await p.locator('[data-a="trFitLoad"]').first().click();
      const ld=await p.evaluate(()=>{ const tr=UI.trade, c=UI.trFit.res.list[0]; return {same:JSON.stringify(tr.give)===JSON.stringify(c.give)&&tr.cash===(c.cash||0)&&JSON.stringify(pkNorm(tr.pk).give)===JSON.stringify(c.pk.give),ok:tradeCtrOk(tr.tid,{give:tr.give,get:tr.get,cash:tr.cash,pk:tr.pk})}; });
      check(ld.same&&ld.ok,width+': 불러온 조합이 작업안에 담기고 실제 검사 통과 '+JSON.stringify(ld));
      await noOver(width+' 불러온 뒤'); await noScroll(width+' 불러온 뒤'); await shot('trade-loaded');
      /* league report */
      await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.mg_league_stat='lrep'; A.go('league:stat'); }); await p.locator('.lr-heat').first().waitFor({state:'visible'});
      const lr=await p.evaluate(()=>({cells:document.querySelectorAll('.lrmap td.lrh').length,n:lrPosRanks().n,proj:document.querySelectorAll('.lr-proj .lr-row').length,pros:document.querySelectorAll('.lr-pros .lr-row').length,farm:document.querySelectorAll('.lr-farm .lr-row').length,teamLinks:document.querySelectorAll('.lr-c [data-a="lteamGo"]').length,playerLinks:document.querySelectorAll('.lr-c [data-a="player"]').length,q:document.querySelectorAll('.lrmap td.lrh.q').length,pages:document.querySelectorAll('.ws-pages .ws-page').length}));
      check(lr.cells===lr.n*10&&lr.proj===lr.n&&lr.farm===lr.n&&lr.pros>0,width+': 리포트 네 칸 '+JSON.stringify(lr)); check(lr.teamLinks>=lr.n*3&&lr.playerLinks>0,width+': 구단·선수 이름 누르기');
      check(lr.q<lr.cells,width+': 스카우트가 본 칸은 순위로 표시 '+lr.q+'/'+lr.cells);
      await noOver(width+' 리그 리포트'); await noScroll(width+' 리그 리포트'); await shot('league-report');
      // 12-04 old group buttons -> the visible report select drives the hidden buttons.
      for(let i=1;i<lr.pages;i++){
        const picker=p.locator('.ws-sel:visible').first();
        await picker.selectOption(String(i));
        assert.equal(await picker.inputValue(),String(i));
        assert.equal(await p.locator('.ws-pages .ws-page').nth(i).getAttribute('aria-current'),'true');
        await p.waitForTimeout(150); await noOver(width+' 리그 리포트 '+(i+1)+'쪽'); await noScroll(width+' 리그 리포트 '+(i+1)+'쪽'); await shot('league-report-p'+(i+1)); }
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | '));
      await ctx.close(); }
    console.log('OOTP 12-02 화면 점검 '+n+'개 통과');
  } finally{ if(b)await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
