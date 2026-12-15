/* League oversight and replacement (12-15). Run against the local build. SHOT=<dir> saves examples. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const widths=[[1366,768],[390,844],[320,640]];
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of widths){
      const phone=width<=700,errors=[];
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone});
      const page=await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror',e=>errors.push(e.stack||e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:90000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      const fit=async tag=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(()=>{
          const d=document.scrollingElement,root=document.querySelector('.fin-lab,.fin-league');
          const clips=Array.from(document.querySelectorAll('.fin-review-line,.fin-review-mark,.fin-review-list,.fin-pad,.fin-fields,.fin-preview,.fin-numbers th,.fin-numbers td,.fin-left,.fin-stats,.fin-league .ui-bar,.fin-free,.fin-balances td,.fin-balances th,.fin-allow,.fin-section,.fin-close,.fin-op-lines th,.fin-op-lines td,.fin-ops-body .b3ot td,.fo-bud,.fo-bud .fo-t td,.fo-pay .ui-scroll,.fo-cash'))
            .filter(e=>e.checkVisibility()&&e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth,e.innerText.slice(0,20)]);
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,root:root?root.scrollWidth-root.clientWidth:0,clips,
            stale:/NaN|undefined|Infinity/.test(document.querySelector('main')?.innerText||'')};
        });
        const msg=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.x<=1&&(phone||m.y<=1)&&m.root<=1&&!m.clips.length&&!m.stale,msg);
        assert.deepEqual(errors,[],msg);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,'resolution-'+tag+'-'+width+'.png')});
        }
      };
      // One deterministic roster and two consecutive year-end settlements.
      const data=await page.evaluate(()=>withRng(1215,()=>{
        DEMO.on=false;newGame(6);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;moneyRealSet(false);
        ownershipInit();
        const y=G.year,tid=G.user;
        window.testLedger=balances=>{
          const order=G.teams.map((t,i)=>({tid:t.id,w:90-4*i,l:54+4*i,t:0}));
          const fins={};
          G.day=dnum(G.year,10,31);
          for(const t of G.teams){
            const cash=t.cash=balances[t.id]??2000;
            fins[t.id]={ownRev:42000,cash,debt:0,net:-3000,inc:[['입장 수입',42000]],exp:[['선수단',45000]],tax:0};
          }
          G.last={y:G.year,d:G.day,tid,fins,order,champ:tid,runner:0};
          (G.history=G.history||[]).push(G.last);
          finReviewAnnual(G.year);
        };
        window.testLedger({[tid]:-3600,0:-4100,2:-3000,3:-4200});
        G.year=y+1;G.cal=buildCalendar(G.year);G.day=dnum(G.year,7,1);
        finReviewDaily();
        team(tid).cash=-40000;
        A.go('club:fin');A.itab('fin:bud');
        return {tid,y:y+1,old:tshort(tid),risk:finReviewResult(finClubReview(tid),budget().endCash)};
      }));
      assert.equal(data.risk,'replaced');
      const risk=page.locator('.fin-review-line[data-fin-risk]');
      assert.equal(await risk.getAttribute('data-fin-risk'),data.risk);
      await risk.locator('summary').click();
      assert.match(await risk.innerText(),/파산을 피하려면/);
      assert.match(await risk.innerText(),/명목 기준/);
      await fit('budget');
      await risk.locator('[data-v="club:owner"]').click();
      const card=page.locator('[data-ownership-tid="'+data.tid+'"]').first();
      await card.waitFor();
      assert.match(await card.innerText(),/공모/);
      await fit('owner');
      await page.evaluate(()=>{A.go('club:fin');A.itab('fin:plan');});
      await page.locator('[data-fin-field="annual"]').fill('5');
      await page.locator('[data-fin-field="bonus"]').fill('10');
      const forecast=await page.evaluate(()=>{
        const {P}=finDraftRead(finDrafts.get(G)),r=finClubReview(G.user);
        return {risk:finReviewResult(r,P.end),cash:money0(P.end)};
      });
      assert.equal(await risk.getAttribute('data-fin-risk'),forecast.risk);
      assert.ok((await risk.innerText()).includes(forecast.cash));
      await fit('offer');
      await page.evaluate(()=>A.itab('fin:clubs'));
      const decisions=page.locator('[data-fin-resolution]');
      await decisions.locator('summary').click();
      assert.equal(await page.locator('.fin-review-mark').count(),4);
      assert.match(await decisions.innerText(),/30억 원/);
      assert.doesNotMatch(await decisions.innerText(),/지금 전망/);
      await fit('tender');
      const result=await page.evaluate(()=>{
        window.testLedger({[G.user]:-3100,0:-100,2:-99,3:-3900});
        A.itab('fin:bud');
        const r=finClubReview(G.user);
        const before=JSON.stringify([G.ownership,G.tnames,G.hoL,G.rescues]);
        const history=clubProfileFinView(G.user);
        for(let i=0;i<2;i++){finReviewLeague();finReviewBadge(G.user);finReviewSummary(G.user);ownershipCard(G.user,false);}
        return {r,history,stable:before===JSON.stringify([G.ownership,G.tnames,G.hoL,G.rescues])};
      });
      assert.equal(result.r.stage,'replaced');assert.equal(result.r.old,data.old);
      assert.ok(result.stable&&result.history.includes(data.old),'history and stable ownership record');
      const banner=page.locator('[data-fin-result="replaced"]');
      const text=await banner.innerText();
      for(const token of [data.old,result.r.name,'일회성 출자','이전 결손 보전','출자 직후 현금','대출'])assert.ok(text.includes(token),token);
      await fit('successor');
      await banner.locator('[data-v="club:owner"]').click();
      await card.waitFor();
      await card.locator('.ownership-history summary').click();
      const owner=await card.innerText();
      assert.match(owner,/운영 법인 파산 확정/);assert.match(owner,/참가 승인/);
      await fit('new-owner');
      await page.evaluate(()=>{A.go('club:fin');A.itab('fin:clubs');});
      await page.locator('[data-a="finClubSort"][data-v="cash"]').first().click();
      const book=await decisions.innerText();
      for(const token of ['매각 완료','관리 해제','대체 창단','이전 결손 보전','출자 직후 현금',data.old,result.r.name])assert.ok(book.includes(token),token);
      const row=page.locator('.fin-club-list tbody tr').filter({has:page.locator('[data-v="'+data.tid+'"]')});
      assert.match(await row.innerText(),/대체 창단/);assert.match(await row.innerText(),/-31억/);assert.ok((await row.innerText()).includes(data.old));
      await fit('closed');
      const records=await page.evaluate(()=>{
        const id=G.user,y=G.last.y;
        const title=trophyOf(id),card=tcData(),T=teamAllTime();
        const former=T.rows.filter(r=>r.tid===id&&r.former);
        const W=histFranchiseTitles(histList().filter(h=>h.champ!=null));
        A.go('league:hist');A.itab('histv:tro');
        return {champs:title.c,card:card.champs,years:former.flatMap(x=>x.ch),y,
          past:W.some(x=>x.past&&x.t.id===id&&x.c.includes(y))};
      });
      assert.deepEqual(records.champs,[]);assert.deepEqual(records.card,[]);
      assert.ok(records.past&&records.years.includes(records.y));
      const past=page.locator('.trc.me [data-former-titles]').first();
      await past.locator('summary').click();
      const archived=await past.innerText();
      assert.ok(archived.includes(data.old)&&archived.includes(String(records.y)),archived);
      assert.match(await page.locator('.trc.me .trc-h').first().innerText(),/우승 0/);
      await fit('trophy');
      await page.evaluate(()=>A.itab('histv:teams'));
      await page.getByText('전신 '+data.old,{exact:true}).first().waitFor();
      await fit('records');
      const privateInfo=await page.evaluate(()=>{G.unemp={from:G.user};return finReviewSummary(G.user,-3200,true)+finReviewSummary(G.user);});
      assert.equal(privateInfo,'');
      await ctx.close();
      console.log('PASS',width,'budget, offer, tender, settlement, successor, owner and history');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
