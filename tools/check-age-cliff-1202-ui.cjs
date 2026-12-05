/* cafe 12-02 aging: the foreign candidate card shows the arrival-decline risk band (no draw), the candidate sheet lists it,
   and the player history table tags a season after a skill collapse. 1366x768 and 390x844: no page scroll on PC, no
   horizontal overflow on mobile. Screenshots go to AGE_1202_SHOTS (optional). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{build}=require('./build.cjs'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.env.AGE_1202_SHOTS||'';
const FIXTURE=`(()=>{ localStorage.clear(); DEMO.on=false; withRng(1202,()=>{ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=KD(1,20); G.evs=[]; G.stops=[];
  const c=withRng(12021,()=>newForeign('용병',{isP:false,market:true})); c.age=34; c.mlbG=320; c.fsrc='agent'; c.fpub=0; delete c.arrD; c.hist=(c.hist||[]).filter(h=>h.lvl!=='1군'); delete c.fkbo; G.fmarket=[c.id];
  const p=playersOf(G.user).find(q=>!q.foreign&&!q.prospect&&!q.isP); p.agCl=[{y:G.year-1,k:'con',d:9.4,o:-1.2}];
  return {cid:c.id,pid:p.id,risk:aRiskLv(c)}; })()`;
(async()=>{ const built=build({write:false}), dir=fs.mkdtempSync(path.join(os.tmpdir(),'age-1202-')), file=path.join(dir,'index.html'); fs.writeFileSync(file,built.html);
  const server=await startHtmlServer(file); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(15000);
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function');
      const fx=await p.evaluate(FIXTURE); check(fx.risk&&fx.risk.lv==='high',width+': 준비 위험 구간 '+JSON.stringify(fx.risk));
      const noOver=async w=>check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),w+': 가로 넘침 없음');
      const noScroll=async w=>{ if(width>=1366)check(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+2),w+': PC 페이지 세로 스크롤 없음'); };
      await p.evaluate(()=>{ closeSheets(); UI.ff={t:'yb',r:'all',s:'rk'}; A.go('transfer:foreign'); });
      const pill=p.locator('.pill[data-tip]',{hasText:'노쇠 위험'}).first(); await pill.waitFor({state:'visible'});
      check((await pill.innerText()).includes('노쇠 위험 큼'),width+': 후보 카드에 노쇠 위험 표시');
      const tip=await pill.getAttribute('data-tip'); check(/메디컬/.test(tip)&&/평균 약 -\d+/.test(tip)&&/나쁘면 -\d+/.test(tip),width+': 위험 설명은 범위만 '+tip.slice(0,60));
      check(await p.evaluate(()=>{ const e=[...document.querySelectorAll('.pill[data-tip]')].find(x=>x.textContent.includes('노쇠 위험')); const r=e.getBoundingClientRect(); return r.left>=-1&&r.right<=innerWidth+1; }),width+': 표시가 화면 안');
      await noOver(width+' 외국인 시장'); await noScroll(width+' 외국인 시장');
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'age1202-foreign-'+width+'.png')});
      await pill.click(); await p.waitForTimeout(200); if(SHOTS)await p.screenshot({path:path.join(SHOTS,'age1202-foreign-tip-'+width+'.png')});
      await p.evaluate(id=>{ try{ tipHide(); }catch(e){} closeSheets(); A.player(id); },fx.cid); await p.waitForFunction(()=>UI.sheet!=null);
      const sheetTxt=async()=>p.evaluate(()=>{ const s=document.querySelector('#sheet'); return s?s.innerText:''; });
      let st=await sheetTxt(); if(!/노쇠 위험/.test(st)){ for(const tab of ['report','abil']){ await p.evaluate(t=>A.ptab(t),tab); st=await sheetTxt(); if(/노쇠 위험/.test(st))break; } }
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'age1202-cand-sheet-'+width+'.png')});
      check(/노쇠 위험/.test(st),width+': 후보 상세에 노쇠 위험 줄');
      await noOver(width+' 후보 상세');
      await p.evaluate(id=>{ closeSheets(); A.go('roster:list'); A.player(id); A.ptab('story'); },fx.pid); await p.locator('.pfh-ag').first().waitFor({state:'visible'});
      check((await p.locator('.pfh-ag').first().innerText()).includes('컨택 급감'),width+': 역사 표에 노쇠 급감 표시');
      check(!!(await p.locator('.pfh-ag').first().getAttribute('title')),width+': 역사 표 설명');
      await noOver(width+' 선수 역사'); await noScroll(width+' 선수 역사');
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'age1202-history-'+width+'.png')});
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | '));
      await ctx.close(); }
    console.log('노쇠 12-02 화면 점검 '+n+'개 통과');
  } finally{ if(b)await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
