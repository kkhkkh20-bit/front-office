/* First winter. Verify the visible salary rows, the two ledgers and an actual offer. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url,{timeout:90000});
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
    const start=await page.evaluate(()=>withRng(993,()=>{
      DEMO.on=false;moneyRealSet(false);newGame(1,{real:true});G.tut={step:99,done:true};G.medSet=true;
      G.stops=[];G.evs=[];UI.title=false;G.day=KD(12,2);G.rolled=G.year;contractStart();apDirty();
      A.go('transfer:contract');
      return [signFunds(G.user),b3Left(G.user,'o'),team(G.user).cash];
    }));
    const measure=async tag=>{
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
      const view=await page.evaluate(()=>{
        const rows=[...document.querySelectorAll('.renew-player')];
        const visible=e=>{
          const b=e.getBoundingClientRect();
          return b.top>=0&&b.bottom<=innerHeight&&b.width>0&&e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
        };
        const doc=document.scrollingElement;
        return {width:innerWidth,x:doc.scrollWidth-doc.clientWidth,y:doc.scrollHeight-doc.clientHeight,
          count:rows.filter(visible).length,roster:[...document.querySelectorAll('.tf-ct tbody tr')].filter(visible).length,
          first:rows.slice(0,2).map(el=>el.innerText),guide:!!document.querySelector('.renew-help[open]'),
          clipped:[...document.querySelectorAll('.renew-tools,.renew-player,.renew-buttons')].some(e=>e.scrollWidth>e.clientWidth+2)};
      });
      if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,tag+'-'+view.width+'.png')});}
      assert.ok(view.x<=1&&!view.clipped&&!view.guide&&view.count>=1,JSON.stringify(view));
      if(view.width>=1100)assert.ok(view.y<=1&&view.count>=2&&view.roster>=3,JSON.stringify(view));
      assert.ok(view.first[0].includes('금액 조정')&&view.first[0].includes('WAR')&&view.first[0].includes('→'),JSON.stringify(view));
      console.log('PASS',tag,view.width,'visible renewals',view.count,'roster',view.roster);
    };
    const order=v=>page.locator('[data-a="salListOrder"][data-v="'+v+'"]:visible').first().click();
    for(const [width,height] of [[1366,768],[390,844],[320,640]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>render());
      await measure('renewal');
      const summary=page.locator('.renew-help:visible>summary').first();
      await summary.click();
      assert.match(await page.locator('.renew-help[open]').innerText(),/연봉조정/);
      await summary.click();
      await order('raise');
      const seq=await page.evaluate(()=>[...document.querySelectorAll('.renew-player')].map(e=>{
        const p=G.players[e.dataset.renewPlayer];return salNext(p)-p.sal;
      }));
      assert.deepEqual(seq,seq.slice().sort((a,b)=>b-a));
      await order('foreign');
      await page.locator('[data-renew-budget]:visible').first().waitFor();
      await order('war');
      const perf=await page.evaluate(()=>[...document.querySelectorAll('.renew-player')].map(e=>salBasis(G.players[e.dataset.renewPlayer])).filter(b=>b.h).map(b=>b.war));
      assert.ok(perf.length>1);assert.deepEqual(perf,perf.slice().sort((a,b)=>b-a));
    }
    await order('risk');
    const risk=await page.evaluate(()=>confirmPreview().hold.map(x=>x.p.id));
    assert.ok(risk.length>0);
    const shown=await page.locator('.renew-player').evaluateAll(rows=>rows.map(e=>+e.dataset.renewPlayer));
    assert.deepEqual(shown.sort(),risk.sort());
    await order('war');
    const row=page.locator('.renew-player').first();
    const id=+(await row.getAttribute('data-renew-player'));
    const offer=await page.evaluate(id=>{
      const p=G.players[id],n=salNeg(id),v=n.ask+5;
      return {field:(v/100).toFixed(2),amount:v,delta:v-salNext(p),left:money(signFunds(G.user)-(v-salNext(p)))};
    },id);
    await row.locator('[data-a="ngtOpen"]:visible').first().click();
    const amount=page.locator('#money-ngt-annual');
    await amount.fill(offer.field);
    await page.waitForFunction(t=>document.querySelector('#sheet .ng-fin-check')?.innerText.includes(t),offer.left);
    assert.deepEqual(await page.evaluate(()=>[signFunds(G.user),b3Left(G.user,'o'),team(G.user).cash]),start);
    await page.locator('#sheet [data-a="ngtSubmit"]').click();
    await page.waitForFunction(id=>salNeg(id).st==='ok',id);
    assert.deepEqual(await page.evaluate(id=>[salNext(G.players[id]),signFunds(G.user),b3Left(G.user,'o'),team(G.user).cash],id),
      [offer.amount,start[0]-offer.delta,start[1],start[2]]);
    assert.deepEqual(errors,[]);
    console.log('PASS performance / raise / risk / foreign views and custom offer',start[0],'→',start[0]-offer.delta);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
