/* cafe 12-12 (쌉싸코, phone): a window opened from 경기 운영 could not be closed because its × sat under the game-plan manager bar / off the visible screen.
   At 390x844 and 375x667 (touch): every popup opened from 경기 운영 (player menu on each tab, 팀 작전, player window, manager window) and the big popups
   that share the sheet (player window from 전력 구성, contract window, editor popup) must show a close control inside the viewport that is not covered,
   and tapping it closes the popup. The game-plan menus also close with Esc, the phone back button and a tap outside.
   SHOTS=<dir> saves screenshots. CHROMIUM_EXECUTABLE_PATH as in CLAUDE.md. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{build}=require('./build.cjs'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.env.SHOTS||'';
const FIXTURE=`(()=>{ localStorage.clear(); DEMO.on=false; withRng(1212,()=>{ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=Math.max(G.day,G.cal.open+40); G.evs=[]; G.stops=[]; G.cfg=G.cfg||{}; G.cfg.edrAck=true; return gpOn(); })()`;
/* close controls inside the layer: × buttons, 닫기 buttons, the detail page's ‹ 뒤로 */
const MEASURE=`(sel)=>{ const L=[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length).pop(); if(!L)return {layer:false};
  const nav=document.querySelector('.bnav'), navTop=nav&&nav.getClientRects().length?nav.getBoundingClientRect().top:innerHeight;
  const cands=[...L.querySelectorAll('.x,.gpm-x,.detail-back,[aria-label="닫기"],button[data-a="closeSheet"],[data-a="ppClose"]')].filter(e=>e.getClientRects().length);
  const host=L.closest('#sheet')&&document.documentElement.classList.contains('detail-page-open')?document.querySelector('#sheet'):L;
  const out=cands.map(x=>{ const r=x.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2, t=document.elementFromPoint(cx,cy);
    return {cls:String(x.className||x.dataset.a).slice(0,40), r:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)], inView:r.top>=0&&r.left>=0&&r.right<=innerWidth+.5&&r.bottom<=Math.min(innerHeight,navTop)+.5, hit:!!t&&(t===x||x.contains(t)), cx, cy}; });
  /* the bottom of the layer's scroll area must not sit under the manager bar or the bottom nav */
  const hr=host.getBoundingClientRect(), by=Math.min(hr.bottom,navTop,innerHeight)-6, bt=document.elementFromPoint(innerWidth/2,by);
  return {layer:true, cands:out, ok:out.find(c=>c.inView&&c.hit)||null, bottomMine:!!bt&&(host.contains(bt)||L.contains(bt)), bottomEl:bt&&String(bt.className||bt.tagName).slice(0,40)}; }`;
(async()=>{ const built=build({write:false}), dir=fs.mkdtempSync(path.join(os.tmpdir(),'closex-1212-')), file=path.join(dir,'index.html'); fs.writeFileSync(file,built.html);
  const server=await startHtmlServer(file); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[390,844],[375,667]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(20000);
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function');
      check(await p.evaluate(FIXTURE),width+': 경기 운영 켜짐');
      const W=width+'x'+height, shot=async name=>{ if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await p.screenshot({path:path.join(SHOTS,'closex-'+W+'-'+name+'.png')}); } };
      const gp=async tab=>{ await p.evaluate(t=>{ closeSheets(); UI.gpMenu=null; UI.gpTacOpen=false; UI.gpTab=t; A.go('roster:gplan'); },tab); await p.waitForTimeout(250); };
      const tapOpen=async loc=>{ await loc.scrollIntoViewIfNeeded(); await loc.tap(); await p.waitForTimeout(300); };
      const layer=async(sel,label,name)=>{ const m=await p.evaluate(`(${MEASURE})(${JSON.stringify(sel)})`); check(m.layer,W+' '+label+': 창이 열림');
        check(!!m.ok,W+' '+label+': 닫기 버튼이 화면 안에 있고 가려지지 않음 '+JSON.stringify(m.cands.slice(0,3)));
        check(m.bottomMine,W+' '+label+': 창 아래쪽이 다른 막대에 가려지지 않음 ('+m.bottomEl+')'); if(name)await shot(name); return m; };
      const closedBy=async(m,sel,label)=>{ await p.touchscreen.tap(m.ok.cx,m.ok.cy); await p.waitForTimeout(300); check(!(await p.evaluate(s=>[...document.querySelectorAll(s)].some(e=>e.getClientRects().length),sel)),W+' '+label+': 닫기 버튼으로 닫힘'); };
      const gone=sel=>p.evaluate(s=>![...document.querySelectorAll(s)].some(e=>e.getClientRects().length),sel);
      for(const tab of ['def','off','pit']){ await gp(tab);
        const menus=p.locator('[data-a="gpMenu"]:visible'), cnt=await menus.count(); check(cnt>0,W+' '+tab+': 선수 지시 띠 '+cnt+'개');
        for(const i of [...new Set([0,Math.floor(cnt/2),cnt-1])]){ await gp(tab); await tapOpen(menus.nth(i)); const m=await layer('.gpm',tab+' 선수 지시 '+i,i===0?'gpm-'+tab:''); await closedBy(m,'.gpm',tab+' 선수 지시 '+i); }
        await gp(tab); await tapOpen(menus.first()); await p.keyboard.press('Escape'); await p.waitForTimeout(250); check(await gone('.gpm'),W+' '+tab+': Esc로 선수 지시 닫힘');
        await tapOpen(menus.first()); await p.evaluate(()=>history.back()); await p.waitForTimeout(500); check(await gone('.gpm'),W+' '+tab+': 휴대폰 뒤로 가기로 선수 지시 닫힘');
        check(await p.evaluate(()=>UI.tab==='roster'&&!!document.querySelector('[data-a="gpTab"]')),W+' '+tab+': 뒤로 가기 뒤에도 경기 운영 화면');
        await tapOpen(menus.first()); const pt=await p.evaluate(()=>{ for(let y=innerHeight*.3;y<innerHeight*.8;y+=13)for(let x=10;x<innerWidth-10;x+=17){ const t=document.elementFromPoint(x,y); if(t&&t.closest('.gp-v5')&&!t.closest('.gpm,[data-a],button,select,input,a,[data-gpd],tr'))return [x,y]; } return null; }); check(!!pt,W+' '+tab+': 바깥 빈 곳 찾음'); await p.touchscreen.tap(pt[0],pt[1]); await p.waitForTimeout(300);
        check(await gone('.gpm'),W+' '+tab+': 바깥을 누르면 선수 지시 닫힘'); }
      await gp('def'); await tapOpen(p.locator('[data-a="gpTacOpen"]:visible').first()); { const m=await layer('.gpt-pop','팀 작전','tac'); await closedBy(m,'.gpt-pop','팀 작전'); }
      for(const tab of ['def','off']){ await gp(tab); const pl=p.locator('.gp-v5 [data-a="player"]:visible'); await tapOpen(pl.first()); const m=await layer('#sheet .sheet','선수 창('+tab+')','player-'+tab); await closedBy(m,'#sheet .sheet','선수 창('+tab+')');
        check(await p.evaluate(()=>!!document.querySelector('[data-a="gpTab"]')),W+' '+tab+': 선수 창을 닫으면 경기 운영으로 돌아옴');
        await tapOpen(pl.first()); await p.evaluate(()=>history.back()); await p.waitForTimeout(500); check(await gone('#sheet .sheet'),W+' '+tab+': 휴대폰 뒤로 가기로 선수 창 닫힘'); }
      await gp('def'); { const pe=p.locator('.gp-mbar [data-a="person"]:visible'); if(await pe.count()){ await tapOpen(pe.first()); const m=await layer('#sheet .sheet','감독 창','person'); await closedBy(m,'#sheet .sheet','감독 창'); } }
      /* rest rules (전력 구성) */
      await p.evaluate(()=>{ closeSheets(); UI.it=UI.it||{}; UI.it.roster='depth'; UI.lufView='list'; A.go('roster:depth'); }); await p.waitForTimeout(250);
      { const pl=p.locator('[data-a="player"]:visible'); if(await pl.count()){ await tapOpen(pl.first()); const m=await layer('#sheet .sheet','전력 구성 선수 창',''); await closedBy(m,'#sheet .sheet','전력 구성 선수 창'); } }
      /* contract window and editor popup over the player window */
      const pid=await p.evaluate(()=>{ const q=playersOf(G.user).find(x=>x.e1&&!x.isP)||playersOf(G.user)[0]; return q.id; });
      await p.evaluate(id=>{ closeSheets(); A.extOpen(id); },pid); await p.waitForTimeout(400);
      if(await p.evaluate(()=>!!document.querySelector('#sheet .sheet'))){ const m=await layer('#sheet .sheet','계약 창','contract'); await closedBy(m,'#sheet .sheet','계약 창'); }
      await p.evaluate(id=>{ closeSheets(); A.player(id); },pid); await p.waitForTimeout(300); await p.evaluate(id=>A.edrPP(id),pid); await p.waitForTimeout(300);
      if(await p.evaluate(()=>!!document.querySelector('#edr-pp'))){ const m=await layer('#edr-pp','에디터 창','editor'); await closedBy(m,'#edr-pp','에디터 창'); } else console.log('SKIP editor popup (not available in this save)');
      check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),W+': 가로 넘침 없음');
      check(!errors.length,W+': 페이지 오류 없음 '+errors.join(' | ')); await ctx.close(); }
    console.log('phone close-x 1212: '+n+' PASS');
  } finally { if(b)await b.close(); await server.close(); fs.rmSync(dir,{recursive:true,force:true}); } })().catch(e=>{ console.error(e); process.exit(1); });
