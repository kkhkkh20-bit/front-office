/* Desktop and mobile school office exercise. SHOT saves each view. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{
  const root=path.join(__dirname,'..'),site=process.env.SITE_DIR;
  let server,browser;
  try{
    server=site?await startSiteServer(path.resolve(site)):await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844],[320,700]]){
      if(process.env.WIDTH&&width!==+process.env.WIDTH)continue;
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page=await context.newPage(),failures=[];
      page.setDefaultTimeout(35000);
      page.on('pageerror',e=>{failures.push(e.stack);console.error('PAGE',e.stack);});
      page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to load resource/.test(m.text())){failures.push(m.text());console.error(m.text());}});
      await page.route('https://**/*',r=>r.abort());
      if(site)await openSiteGame(page,server.url);
      else{
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      }
      const shot=async name=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
          // Help icons extend their hit area with a pseudo-element. Only report actual text clipping.
          clipped:[...document.querySelectorAll('.hso button:not(.hi-i),.hso h2,.hso b,.hso-note,.hso small')].filter(e=>{
            if(!e.clientWidth||!['clip','hidden'].includes(getComputedStyle(e).overflowX))return false;
            const limit=e.getBoundingClientRect(), range=document.createRange();
            for(const child of e.childNodes){
              if(child.nodeType!==Node.TEXT_NODE||!child.textContent.trim())continue;
              range.selectNodeContents(child);
              if([...range.getClientRects()].some(r=>r.left<limit.left-2||r.right>limit.right+2))return true;
            }
            return false;
          }).map(e=>e.innerText).slice(0,5)}));
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        assert.deepEqual(m.clipped,[],`${width} ${name} clipped labels: ${m.clipped.join(' / ')}`);
        console.log(width,name,'OK');
      };
      const click=async sel=>{
        // Let the app's protection against accidental double taps expire.
        await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=405);
        const e=page.locator(sel+':visible').first();
        if(width<700)await e.tap();else await e.click();
      };
      const tab=async k=>click(`.hso-bar [data-a="hsoGo"][data-v="${k}"]`);
      const ask=async (k,id)=>click(`[data-a="hsoAsk"][data-v="${k}"]${id?'[data-id="'+id+'"]':''}:not(:disabled)`);
      const confirm=async()=>click('[data-a="hsoConfirm"]');
      const init=await page.evaluate(()=>{
        FO_RNG=seededRand('hs-office-1215');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        schList();if(!G.amU?.yr)amBoot(G.year);
        amFillOpen(G.year-2);
        G.day=dnum(G.year,3,1);G.amL=amNewSeason(G.year,true);amCollegeOpen(G.year);
        const refused=resignGM();if(refused)throw Error(refused);
        const n=hsDirOpenings().find(n=>amHomeClub(G.schools[n])), e=hsDirTake(n);if(e)throw Error(e);
        A.hsdGo('fin');return {n,bud:hsDir().bud};
      });
      await shot('account');
      await click('[data-a="hsdAst"][data-v="3"]');
      await shot('count-review');
      assert.equal(await page.evaluate(()=>hsDir().ast),2);
      await click('[data-a="hsdAstCancel"]');
      assert.equal(await page.evaluate(()=>hsDir().ast),2);
      await click('.hsj-h [data-a="hsoGo"][data-v="man"]');
      await shot('students');
      const pics=await page.evaluate(async()=>{
        const sheets=await Promise.all(HS_OFFICE_SHEETS.map(async src=>{const img=new Image();img.src=src;await img.decode();return img.width;}));
        const tags=[...document.querySelectorAll('.hso .hso-face')].map(e=>[getComputedStyle(e).backgroundImage.startsWith('url("data:image/webp;'),e.clientWidth,e.clientHeight]);
        return {sheets,tags};
      });
      assert.ok(pics.sheets.length===3&&pics.sheets.every(x=>x>900)&&pics.tags.length===6&&pics.tags.every(([b,w,h])=>b&&w>60&&h>60),JSON.stringify(pics));
      await ask('admit');await shot('confirm');await click('[data-a="hsoCancel"]');
      assert.equal(await page.evaluate(()=>hsDir().bud),init.bud);
      await ask('admit');await confirm();await ask('admit');await confirm();
      assert.equal(await page.evaluate(()=>hsDir().bud),Math.round((init.bud-1.2)*100)/100);
      assert.equal(await page.locator('.hso-profile').count(),2);await shot('admitted');
      await tab('coach');await shot('coaches');
      const name=await page.evaluate(()=>hsoCandidates(hsDirSchool()).find(c=>c.r==='d').id);
      await ask('hire',name);await confirm();await ask('study');await confirm();
      const crew=await page.evaluate(()=>[hsDir().ast,hsDirSchool().hso.training?.cost]);
      assert.deepEqual(crew,[3,.8]);await shot('study');
      await tab('aid');await shot('parents');
      await ask('family','meal');await confirm();
      await ask('gift','supplier');await confirm();
      await ask('gift','alumni');await confirm();
      assert.ok(await page.evaluate(()=>hsDirSchool().hso.meals>0&&!!amSupportOf(hsDirSchool())?.alumni));await shot('gifts');
      const gift=await page.evaluate(()=>{
        const s=hsDirSchool(), y=G.year;
        let id=86661111;
        while(hsqU('personalGift',id,y,s.n)>=.45)id++;
        const r={id,y,how:'포스팅',name:'후원동문',from:5,lg:'MLB',club:'검사',amt:230,yrs:2,fee:1000,pj:JSON.stringify({school:s.n})};
        G.schDonK=G.schDonK||{};schDonScan();
        const cash=team(5).cash, other=hsDir().bud;
        (G.abroad||(G.abroad=[])).unshift(r);
        schDonScan();schDonScan();
        const gifts=s.don.filter(v=>v.pid===id);
        if(gifts.length!==1||team(5).cash!==cash||Math.abs(hsDir().bud-other-gifts[0].amt)>.001)throw Error('personal alumni donation');
        G.abroad=G.abroad.filter(x=>x!==r);A.hsoGo('aid');
        return hsqWon(gifts[0].amt);
      });
      const donations=page.locator('[data-hso-gifts]');
      await donations.evaluate(el=>el.scrollIntoView({block:'center'}));
      assert.ok((await donations.innerText()).includes(gift));
      assert.match(await donations.innerText(),/원소속 구단.*후원동문.*포스팅 계약 기념 개인 기부/s);
      await shot('alumni');
      await tab('games');await shot('invite');
      await ask('league','area');await confirm();await shot('calendar');
      const dates=await page.evaluate(()=>hsoLeague(hsDir().n).days);
      assert.ok(dates.length===3&&dates[2]-dates[0]>=12);
      const league=await page.evaluate(()=>{
        const s=hsDirSchool(), l=hsoLeague(s.n);
        hsoStart(G.day);hsoMonthAll(dobj(G.day));hsqDaily(dobj(G.day));
        for(const d of l.days){G.day=d;hsoCalendar(dobj(d));}
        render();return {g:l.games.length,off:l.games.filter(x=>x.off).length,done:s.hso.training?.done,official:G.amL.tot.hs.g};
      });
      assert.deepEqual(league,{g:6,off:0,done:1,official:0});
      await click('.hso-game summary');await shot('played');
      const press=await page.evaluate(()=>{
        const s=hsDirSchool();
        for(;G.day<dnum(G.year,8,31);G.day++){
          amPlayDay(G.amL,G.day);hsoCalendar(dobj(G.day));
          if(s.hso.press?.state==='open'&&!hsoPressWhy(s,'team'))break;
        }
        render();return s.hso.press;
      });
      assert.equal(press?.state,'open');
      await tab('press');await shot('press');
      await ask('press','team');await confirm();
      const air=await page.evaluate(()=>{
        const s=hsDirSchool(), p=s.hso.press;
        G.day=p.shoot;hsoCalendar(dobj(G.day));render();return {d:p.shoot,news:G.amDesk[0],n:p.name,good:amSupportOf(s).film};
      });
      assert.equal(air.d,air.good);assert.ok(!air.news.body.includes(air.n));await shot('aired');
      await click('.hso [data-a="amDesk"][data-v="desk"]');await shot('paper');
      await click('.aml-bar [data-a="amDesk"][data-v="plans"]');
      await shot('plans');
      assert.match(await page.locator('[data-hso-plans]').innerText(),/면담/);
      const area=await page.evaluate(()=>AREA.find(a=>a.k!==hsDirSchool().area&&a.hs.length>5).k);
      await page.selectOption('[data-hso-plans] select[data-a="amArea"]',area);
      assert.ok(await page.locator('[data-hso-plans] .hso-school').count()>5);
      await click('.hso-school [data-a="amPartner"]');
      assert.equal(await page.evaluate(()=>UI.amArea),area);await shot('linked-school');
      await page.evaluate(()=>{A.hsdGo('sq');});
      await shot('squad');
      assert.ok(await page.locator('.hso-fill tbody tr').count()>5);
      assert.ok(await page.locator('.hso-fill td:nth-child(3) .hsq-v').first().isVisible());
      // Guarantee that the test covers both dates, using the real offer and decision handlers.
      const us=await page.evaluate(()=>{
        G.day=KD(7,10);
        const p=usHsPool().find(x=>!x.college&&!x.hs4School&&!x.ovsRet);
        if(!p)throw Error('expected high school prospect');
        const old=US_HS.p;
        p.school=hsDir().n; p.pot=99;
        try{US_HS.p=1;hsUsDaily();}finally{US_HS.p=old;}
        A.hsoGo('press');return G.hsoUS.find(x=>x.id===p.id);
      });
      assert.ok(us?.bonus>0);
      assert.ok((await page.locator('[data-hso-us]').innerText()).includes(us.club));
      await shot('offer');
      await page.evaluate(()=>{G.day=KD(8,20);hsUsDaily();A.amDesk('path');});
      assert.ok(await page.evaluate(()=>G.hsoUS.every(x=>x.state!=='offer')));
      assert.ok((await page.locator('[data-hso-us]').innerText()).includes(us.club));
      assert.match(await page.locator('[data-hso-us]').innerText(),/고교 직행에는 포스팅비가 없습니다/);
      await shot('decision');
      await page.evaluate(()=>{G.day=dnum(G.year,9,3);A.hsdGo('office');});
      await tab('lesson');await shot('lesson');
      const lesson=await page.evaluate(()=>{
        const s=hsDirSchool(), el=document.querySelector('.hso [data-am-home]');
        const tid=amHomeClub(s)?.id;
        if(!el||el.dataset.amHome!==String(tid)||amAskWhy(s.n,'mentor',tid))throw Error('missing home lesson');
        return {tid,cash:team(tid).cash};
      });
      assert.ok(lesson.tid!=null);
      assert.equal(await page.locator('[data-a="hsoTid"]').count(),0);
      const option=await page.locator('select[data-a="hsoStudent"] option').last().getAttribute('value');
      await page.selectOption('[data-a="hsoStudent"]',option);
      await ask('lesson');await confirm();await shot('lesson-result');
      const after=await page.evaluate(t=>({m:amSupportOf(hsDirSchool()).mentor,c:team(t).cash}),lesson.tid);
      assert.equal(after.c,lesson.cash-(after.m?5:0));
      if(after.m)assert.equal(String(after.m.lesson.id),option);
      if(width===1366){
        const check=await page.evaluate(async()=>{
          const data=()=>JSON.stringify([hsDirSchool().hso,hsDirSchool().drills,hsDir().lg,G.hsoL,G.amDesk,G.hsoUS,hsDir().desk,amSupportOf(hsDirSchool())]);
          const before=data(),bad=saveCheck(G);if(bad)throw Error(bad);
          if(!saveNow())throw Error(SAVE_ERR||'failed to write slot');
          await sbSettle(curSlot());UI.hsoAsk={n:hsDir().n,d:G.day,k:'admit'};
          const next=load();if(!next)throw Error('failed to load slot');
          G=next;worldReset();uiSaveSync();const ok=before===data()&&!UI.hsoAsk;
          A.hsdGo('staff');return ok;
        });
        assert.ok(check,'slot round trip');await shot('staff');
      }
      await tab('coach');
      await ask('release',name);await shot('release-review');await confirm();
      assert.equal(await page.evaluate(()=>hsDir().ast),2);
      await page.evaluate(()=>A.hsdGo('fin'));
      await click('[data-a="hsdAst"][data-v="1"]');
      await click('[data-a="hsdAstConfirm"]');
      assert.equal(await page.evaluate(()=>hsDir().ast),1);
      await page.evaluate(()=>A.hsdGo('pg'));await shot('neighbour');
      await context.close();
    }
    console.log('PASS high school office recruitment, support, practice, coverage and visits');
  }finally{await browser?.close();await server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
