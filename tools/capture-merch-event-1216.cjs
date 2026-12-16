'use strict';
/* merch-event-1216 screenshots: node tools/capture-merch-event-1216.cjs <index.html> <outdir>
   1366x768 and 390x844: the marketing team's commemorative-goods proposal mail and 재정 › 재정 보고서 (재정 자립도 row).
   Reports page overflow (x: horizontal, y: page scroll) and page errors. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const [file,out]=process.argv.slice(2); if(!file||!out)throw Error('usage: <index.html> <outdir>');
(async()=>{ fs.mkdirSync(out,{recursive:true}); const server=await startHtmlServer(file); const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'}); const errors=[];
  try{ for(const [w,h] of [[1366,768],[390,844]]){ const page=await browser.newPage({viewport:{width:w,height:h}}); page.on('pageerror',e=>errors.push(e.message)); await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const info=await page.evaluate(()=>{ DEMO.on=false; FO_RNG=FrontOfficeCore.createSeededRandom(1216); newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.stops=[]; G.evs=[]; G.mail=[];
        G.aiTruth=1; G.day=G.cal.open+12; G.evPol={memo:'self'};
        const p=playersOf(G.user).filter(q=>!q.isP&&!q.prospect).sort((a,b)=>plPopM(b)-plPopM(a))[0]; p.name=p.name+'(긴 이름 확인용 선수)';
        mchEvTrig('s3030',G.user,p,.8,'30-30','cap:'+p.id); const x=mchEvS().q.find(z=>z.pid===p.id); if(x)x.due=G.day; mchEvDaily();
        const e=(G.evs||[]).find(z=>z.k==='memo'&&!z.done);
        /* two past settlements so the self-sufficiency row has a trend */
        const fake=(y,par)=>({y,fins:{[G.user]:{inc:[['입장 수입',9000],['유니폼·상품 판매',2400],['스폰서',5200],['모기업 지원(적자 보전)',par]],exp:[['국내 선수 연봉',16000],['구단 운영비',6000]]}}});
        G.history=[...(G.history||[]).filter(h=>!(h.fins&&h.fins[G.user])),fake(G.year-2,6000),fake(G.year-1,3200)];
        return {mail:!!e,mid:e&&e.mid,pop:plPopM(p)}; });
      await page.evaluate(id=>{ A.openMail(id); },info.mid); await page.waitForTimeout(400);
      const mm=await page.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));
      await page.screenshot({path:path.join(out,`merch-mail-${w}.png`)});
      await page.evaluate(()=>{ UI.it=Object.assign({},UI.it,{fin:'rep'}); A.go('club:fin'); }); await page.waitForTimeout(500);
      await page.evaluate(()=>{ const el=[...document.querySelectorAll('.fr-kv span')].find(s=>/재정 자립도/.test(s.textContent)); if(el)el.scrollIntoView({block:'center'}); });
      const mf=await page.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight,self:[...document.querySelectorAll('.fr-kv div')].map(d=>d.textContent).find(t=>/재정 자립도/.test(t))||null}));
      await page.screenshot({path:path.join(out,`merch-fin-${w}.png`)});
      console.log(w,JSON.stringify(info),'mail',JSON.stringify(mm),'fin',JSON.stringify(mf)); await page.close(); }
  } finally { await browser.close(); await server.close(); }
  if(errors.length){ console.log('page errors:',errors.slice(0,5)); process.exitCode=1; } })();
