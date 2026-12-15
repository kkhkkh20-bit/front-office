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
      page.setDefaultTimeout(30000);
      page.on('pageerror',e=>errors.push(e.stack||e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:90000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      const fit=async tag=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(()=>{
          const d=document.scrollingElement;
          const elements=[...document.querySelectorAll('.market-bid-note,.market-bid-note *,[data-renew-budget],[data-renew-budget] p,.fgc-st,.negw .fo,.cfm,.csl-hire,.cm-premiums,.cm-premiums button')].filter(e=>e.offsetWidth);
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
      // Lose a real bid on purpose. A higher affordable bid can reverse
      // this choice. The two salaries and their difference must be quoted
      // from the old asking price, before the other club signs the coach.
      const lost=await page.evaluate(id=>{
        const coach=G.cmarket.find(x=>x.id===id),r=b3Of(G.user);
        r.D=1500;coach.sal=102;
        const m=G.year*100+dobj(G.day).m;
        for(const t of G.teams)if(t.id!==G.user)t.coachHireM=m;
        for(const t of G.teams)if(t.id!==G.user){
          delete t.coachHireM;
          const race=cmMyRace(coach,0,coach.role);
          if(race.win===t.id&&race.winner?.raises){
            const prem=CM_PREM.find(x=>x>0&&cmBidFunds(G.user,coach.role,cmPremSal(coach,x)).ok&&cmMyRace(coach,x,coach.role).win===G.user);
            if(prem){
              const pay=cmPremSal(coach,prem);
              UI.cmPrem=0;render();
              return {role:race.winner.role,win:t.id,name:tname(t.id),ask:money(coach.sal),pay:money(pay),extra:money(pay-coach.sal),
                raises:race.winner.raises,salary:race.winner.sal,funds:opsFunds(G.user),incumbent:G.coach[G.user].pc.id};
            }
          }
          t.coachHireM=m;
        }
      },c.id);
      assert.ok(lost,'a rival can outbid us at the original salary');
      assert.ok((await coach.innerText()).includes('연 '+lost.ask),'full original asking salary');
      await page.locator('[data-a="hireCoach"][data-v="'+c.id+':1:0"]').first().click();
      await dialog.waitFor();
      assert.ok((await dialog.innerText()).includes('연봉 '+lost.ask),'same asking salary at confirmation');
      await dialog.locator('[data-a="cfmOk"]').click();
      const note=page.locator('.note:visible').filter({hasText:'선호 점수'}).first();
      await note.waitFor();
      const body=await note.innerText();
      for(const s of [lost.name,lost.raises+'회 인상','당시 운영비로 연 '+lost.pay,'상대의 재입찰','우리 제안보다 연 '+lost.extra+' 더 듭니다'])assert.ok(body.includes(s),body);
      await note.scrollIntoViewIfNeeded();
      await fit('coach-result');
      const result=await page.evaluate(({win,role})=>({
        id:G.coach[win][role].id,salary:G.coach[win][role].sal,funds:opsFunds(G.user),incumbent:G.coach[G.user].pc.id
      }),lost);
      assert.deepEqual(result,{id:c.id,salary:lost.salary,funds:lost.funds,incumbent:lost.incumbent});
      await page.evaluate(()=>{for(const t of G.teams)delete t.coachHireM;UI.cMsg='';});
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
      assert.ok(next!==first&&next.includes('6억')&&next.includes('일반 외국인 총액 여유'),next);
      await imp.scrollIntoViewIfNeeded();await fit('import');
      await page.locator('[data-a="foRec"]').first().click();
      assert.ok(await page.evaluate(()=>UI.fo.g+UI.fo.i<=foRoom(G.players[UI.fo.id])));
      await page.locator('[data-a="foGo"][data-v="'+q+'"]').first().click();
      await dialog.waitFor();
      const yearCost=await page.evaluate(()=>foYearCostText(UI.fo));
      assert.ok((await dialog.innerText()).includes(yearCost),yearCost);
      await fit('import-confirm');
      const amended=await page.evaluate(()=>foSlotRun(G.players[UI.fo.id],()=>foRegistrationText(UI.fo,G.players[UI.fo.id])));
      assert.ok((await dialog.innerText()).includes(amended),amended);
      assert.match(await dialog.innerText(),/영입 예산·운영비와 별도/);
      const paid=await page.evaluate(id=>withRng(15470,()=>{
        A.cfmNo();closeSheets();
        const p=G.players[id],t=team(G.user),F={g:800,i:196};
        const b=budget();
        const pool=foBudgetView(b),high=foBudgetView({fR:2000,fRoom:0,exp:[['',2200,'for']]}),
          low=foBudgetView({fR:2000,fRoom:700,exp:[['',2000,'for']]});
        if(!pool.total||high.used!==2200||high.over!==200||low.used!==1300||low.left!==700)
          throw Error('allocation '+JSON.stringify([pool,low,high]));
        const asian={...p,foreign:'아시아'};
        const asia=foRegistrationText(F,asian);
        if(!asia.includes('일반 총액과 별도'))throw Error(asia);
        G.day=G.cal.open+60;
        const before=foTotalRoom(),fr=remainFrac(),sum0=G.sea.fspend[G.user]||0;
        const budget0=signFunds(G.user),s0=b3Left(G.user,'o');
        const prediction=foRegistrationText(F,p),quote=foYearCost(F);
        const err=signForeignT(G.user,id,F.g,F.i);
        if(err)throw Error('mid-season '+err);
        const after=foTotalRoom();
        const result={fr,actual:(G.sea.fspend[t.id]||0)-sum0,incentive:p.opt.a,quote,charged:before-after,
          same:prediction.endsWith(money(after)),payable:signFunds(t.id)===budget0&&b3Left(t.id,'o')===s0,
          tag:fBudgetTag(F.g)};
        A.go('club:fin');A.itab('fin:bud');
        return result;
      }),q);
      assert.ok(paid.fr<1&&paid.fr>0&&paid.actual===paid.quote.pay&&paid.incentive===paid.quote.opt,JSON.stringify(paid));
      assert.ok(paid.charged===996&&paid.same&&paid.payable,JSON.stringify(paid));
      assert.match(paid.tag,/잔여분/);
      const guide=page.locator('details.fin-guide').first();
      await guide.locator('summary').click();
      assert.match(await guide.innerText(),/아시아쿼터까지 포함/);
      await fit('import-ledger');
      await page.evaluate(()=>{A.itab('fin:plan');});
      await page.locator('.fin-lab').first().waitFor();await fit('budget');
      const renewal=await page.evaluate(id=>{
        closeSheets();G.day=KD(12,10);G.last={y:G.year};G.rolled=G.year;
        team(G.user).born=G.year;
        const p=G.players[id];
        p.newSal=p.sal+130;p.fInc=42;delete p.fCtY;
        G.contract={y:G.year,tid:G.user,ended:[],foreignEnd:[p.id],foreignDrop:[],released:[],
          fre:{[id]:{n:1,ok:true}},done:false};
        UI.ctMsg='';A.go('transfer:contract');
        const f=fReCapInfo();
        if(f.tot!==p.newSal+p.fInc||f.max!==4)throw Error('winter '+JSON.stringify(f));
        return {left:money(f.cap-f.tot),total:money(f.tot),limit:usdT(f.cap),pay:money(p.newSal),raise:money(130)};
      },q);
      const renew=page.locator('[data-renew-budget]:visible').first();
      const deal=await renew.innerText();
      for(const label of ['정원 4명',renewal.left+' 남음',renewal.total,renewal.pay,renewal.raise+' 인상','영입 예산과 운영비'])
        assert.ok(deal.includes(label),deal);
      await renew.evaluate(e=>e.scrollIntoView({block:'center'}));await fit('import-renew');
      // markHints folds the explanatory details into the visible section icon.
      const rules=page.locator('.hi-i[data-tip*="외국인 재계약 규칙"]:visible').first();
      await rules.click();
      const hint=page.locator('#tipb.on');
      assert.ok((await hint.innerText()).includes(renewal.limit),await hint.innerText());
      await rules.click();
      await page.locator('[data-a="fdrop"][data-v="'+q+'"]:visible').first().click();
      await page.waitForFunction(()=>document.querySelector('[data-renew-budget]')?.innerText.includes('재계약 대상 0명'));
      const noDeal=await renew.innerText();
      assert.ok(noDeal.includes('변동 없음')&&!noDeal.includes(renewal.raise+' 인상'),noDeal);
      await fit('import-drop');
      const reduced=await page.evaluate(id=>{
        // A cut agreed for next season releases more than the outgoing terms.
        const p=G.players[id],C=G.contract;
        C.foreignDrop=[];C.fre[id]={n:1,ok:true};
        p.sal=fCap(G.user)-70;
        const amount=550;
        p.fInc=58;p.newSal=fReCapInfo().cap-amount-p.fInc;
        const R=fReCapInfo(),b=budget();
        if(b.fUsed!==R.tot||b.fCap!==R.cap||foRoom({foreign:'용병'})!==amount)
          throw Error('renewal registration '+JSON.stringify([R,b.fUsed,b.fCap,foTotalRoom()]));
        A.go('transfer:foreign');
        return {left:money(amount),limit:usdT(amount),usage:foTotalSummary(R.tot,R.cap),registered:usdT(R.tot)};
      },q);
      const calendar=page.locator('.fgc-st:visible').first();
      const line=await calendar.innerText();
      for(const label of [reduced.left,reduced.limit,'재계약 반영'])assert.ok(line.includes(label),line);
      assert.ok(line.includes('일반 신규 1명 최대 '+reduced.left),line);
      await calendar.evaluate(e=>e.scrollIntoView({block:'center'}));await fit('import-market');
      const switchView=async name=>{
        const value='itab|fview:'+name;
        const choose=page.locator('select[data-a="secsel"]:visible').filter({has:page.locator('option[value="'+value+'"]')});
        await choose.first().selectOption(value);
      };
      if(phone)await switchView('rule');
      const usage=await page.locator('body').innerText();
      assert.ok(usage.includes(reduced.usage),reduced.usage+' '+usage.slice(-550));
      if(phone){
        const reserve=page.locator('[data-foreign-reserve]:visible').first();
        await reserve.evaluate(e=>e.scrollIntoView({block:'center'}));await fit('import-rules');
        await switchView('mine');
      }
      const own=page.locator('[data-registered]:visible').first();
      assert.equal((await own.innerText()).trim(),reduced.registered);
      assert.match(await page.locator('body').innerText(),/재계약안 · 보장/);
      if(phone){await own.evaluate(e=>e.scrollIntoView({block:'center'}));await fit('import-own');}
      await ctx.close();
      console.log('PASS',width,'coach, counteroffer, operating balance, live import quote, confirmations and renewal');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
