/* Coach and import offers at live budget boundaries. SHOT=<dir> for examples. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844],[320,640]]){
      const phone=width<=700,errors=[];
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone});
      const page=await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.stack||e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:90000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      const fit=async tag=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(()=>{
          const d=document.scrollingElement;
          const elements=[...document.querySelectorAll('.market-bid-note,.market-bid-note *,.negw .fo,.cfm,.csl-hire,.cm-premiums,.cm-premiums button')].filter(e=>e.offsetWidth);
          const clips=elements.filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth,e.innerText.slice(0,25)]);
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,clips,
            stale:elements.some(e=>/NaN|undefined|Infinity/.test(e.innerText))};
        });
        const desc=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.x<=1&&(phone||m.y<=1)&&!m.clips.length&&!m.stale,desc);
        assert.deepEqual(errors,[],desc);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,'bids-'+tag+'-'+width+'.png')});
        }
      };
      const c=await page.evaluate(()=>withRng(15468,()=>{
        DEMO.on=false;newGame(6);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;moneyRealSet(false);
        G.day=KD(1,9);G.stops=[];G.evs=[];G.offers=[];
        const c=mkCandCoach('pc');
        Object.assign(c,{sk:69,dv:70,sal:100,age:43,star:true,name:'알렉산드로 산체스 주니어'});
        delete c.res;delete c.bid;delete c.from;delete c.ob;stAttr(c);
        G.cmarket=[c];G.cmTaken=null;
        for(const t of G.teams){
          t.cash=27000;t.indie=false;t.faBDue=0;t.optDue=0;delete t.coachHireM;
          const old=G.coach[t.id].pc;
          Object.assign(old,{sal:80,sk:41,dv:43,yrs:2,age:45});
          delete old.cs;delete old.clan;
          const r=b3Of(t.id);Object.assign(r,{uO:0,D:1500,cutO:0,gO:0,mo:0});
          if(t.id===G.user)r.oMe=b3OpsNow(G.user);
        }
        closeSheets();UI.cmkOpen=null;UI.crole='pc';UI.cmkView='t';UI.cmPrem=0;A.smkGo('coach');
        return {id:c.id,salary:money(cmPremSal(c,.2))};
      }));
      await page.locator('[data-a="cmkOpen"][data-v="'+c.id+'"]').first().click();
      const coach=page.locator('[data-coach-race]').first();
      await coach.waitFor();
      assert.match(await coach.innerText(),/경쟁 제안/);
      await page.locator('[data-a="cmPrem"][data-v="0.2"]').first().click();
      await coach.scrollIntoViewIfNeeded();
      const price=await coach.innerText();
      assert.ok(price.includes(c.salary)&&price.includes('운영비')&&price.includes('정산'),price);
      await fit('coach');
      await page.locator('[data-a="hireCoach"][data-v="'+c.id+':1:0.2"]').first().click();
      const dialog=page.locator('#cfm .cfm');
      await dialog.waitFor();
      const confirmation=await dialog.innerText();
      assert.ok(confirmation.includes('쓸 수 있는 운영비')&&confirmation.includes(c.salary)&&confirmation.includes('경쟁 제안'),confirmation);
      await fit('coach-confirm');
      await page.evaluate(()=>{A.cfmNo();const r=b3Of(G.user);r.D=0;render();});
      assert.match(await coach.innerText(),/부족/);
      await coach.scrollIntoViewIfNeeded();
      await fit('short');
      const q=await page.evaluate(()=>withRng(15469,()=>{
        closeSheets();G.fmarket=[];G.fwatch=[];G.fRes=[];G.ovsInq=null;
        for(const t of G.teams)for(const p of [...foreignOf(t.id)])dropP(p.id);
        const q=newForeign('용병',{market:true,isP:true});
        q.ask=q.sal=65*USD;q.team=null;q.fsrc='agent';q.fprice=q.fpkg=1;
        q.name='크리스토퍼 알레한드로 로드리게스';delete q.fge;setOvr(q,65);
        G.fmarket.push(q.id);worldReset();foNeg(q);
        A.go('transfer:foreign');A.negOpen('fm:'+q.id);
        return q.id;
      }));
      const imp=page.locator('[data-import-race]').first();
      await imp.waitFor();
      const first=await imp.innerText();
      assert.ok(first.includes('제안 한도')&&first.includes('보장액')&&first.includes('재입찰'),first);
      const g=page.locator('[data-money="fo:g"]').first();
      await g.fill('6.00');
      assert.ok(await g.evaluate(e=>e===document.activeElement),'focus lost on quote');
      const next=await imp.innerText();
      assert.ok(next!==first&&next.includes('6억'),next);
      await imp.scrollIntoViewIfNeeded();await fit('import');
      await page.locator('[data-a="foRec"]').first().click();
      assert.ok(await page.evaluate(()=>UI.fo.g+UI.fo.i<=foRoom(G.players[UI.fo.id])));
      await page.locator('[data-a="foGo"][data-v="'+q+'"]').first().click();
      await dialog.waitFor();
      const yearCost=await page.evaluate(()=>foYearCostText(UI.fo));
      assert.ok((await dialog.innerText()).includes(yearCost),yearCost);
      await fit('import-confirm');
      await page.evaluate(()=>{A.cfmNo();closeSheets();A.go('club:fin');A.itab('fin:plan');});
      await page.locator('.fin-lab').first().waitFor();await fit('budget');
      await ctx.close();
      console.log('PASS',width,'coach, operating balance, live import quote and confirmations');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
