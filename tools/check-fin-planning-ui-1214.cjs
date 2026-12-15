/* Finance planning (12-14). Run against the local build. SHOT=<dir> saves examples. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const widths=[[1366,768],[390,844],[320,640]].filter(([w])=>!process.env.WIDTHS||process.env.WIDTHS.split(',').includes(String(w)));
assert.ok(widths.length,'select at least one finance viewport');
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
          const clips=Array.from(document.querySelectorAll('.fin-pad,.fin-fields,.fin-preview,.fin-numbers th,.fin-numbers td,.fin-left,.fin-stats,.fin-league .ui-bar,.fin-free,.fin-balances td,.fin-balances th,.fin-allow,.fin-section,.fin-close,.fin-op-lines th,.fin-op-lines td,.fin-ops-body .b3ot td,.fo-bud,.fo-bud .fo-t td,.fo-pay .ui-scroll,.fo-cash'))
            .filter(e=>e.checkVisibility()&&e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth,e.innerText.slice(0,20)]);
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,root:root?root.scrollWidth-root.clientWidth:0,clips,
            stale:(document.querySelector('main')?.innerText||'').match(/.{0,48}(?:NaN|undefined|Infinity).{0,48}/g)};
        });
        const msg=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.x<=1&&(phone||m.y<=1)&&m.root<=1&&!m.clips.length&&!m.stale,msg);
        assert.deepEqual(errors,[],msg);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,'finance-'+tag+'-'+width+'.png')});
        }
      };
      const latePortrait=async (locator,focused=false)=>{
        const kept=await locator.evaluate((el,focus)=>{
          const before=el.value;
          faceImageRefresh();
          return el.isConnected&&(!focus||document.activeElement===el&&el.value===before);
        },focused);
        assert.ok(kept,width+' late photo detached '+locator);
      };
      const field=k=>page.locator('[data-fin-field="'+k+'"]');
      const click=(a,v)=>page.locator('[data-a="'+a+'"][data-v="'+v+'"]:visible').first().click();
      const go=async name=>{
        const button=page.locator('nav.subtabs button:visible,.sec-row2 button:visible').filter({hasText:new RegExp('^'+name+'$')}).first();
        if(name==='구단별 재정'&&!await button.count())await go('보고서');
        await button.click();
      };
      const moneyState=()=>page.evaluate(()=>['s','p','o'].map(k=>b3Left(G.user,k)).concat(team(G.user).cash,capInfo(G.user).pay));
      const pop=k=>page.locator('[data-b3pop="'+k+'"]');
      const inBudgetPanel=async tag=>{
        const m=await page.locator('.b3pop').evaluate(e=>{
          const r=e.getBoundingClientRect();
          return [r.x,r.y,innerWidth-r.right,innerHeight-r.bottom,e.clientWidth-e.scrollWidth];
        });
        assert.ok(m.every(v=>v>=-1),width+' '+tag+' adjustment bounds '+m);
        await fit(tag);
      };
      const snapshot=()=>page.evaluate(()=>{
        const d=finDrafts.get(G),p=finDraftRead(d).P;
        return {total:p.total,charge:p.charge,pay:p.pay,s:p.leftS,room:p.capRoom,left:p.leftP,ticket:p.ticket,cap:p.maxPay,annual:p.annual,nominal:money0(p.total),value:mvRun(()=>money(p.total))};
      });
      // One seed for a direct comparison of the same budget at every width.
      const clubs=await page.evaluate(()=>withRng(1214,()=>{
        DEMO.on=false;newGame(1);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;moneyRealSet(false);
        A.go('club:fin');
        return G.teams.length;
      }));
      if(width===1366){
        // All sign combinations, owner limits and independent transfers.
        const trials=await page.evaluate(()=>{
          const values=[-475,-1,0,1,614], keys=['s','p','o'];
          let trials=0;
          for(const x of values)for(const y of values)for(const z of values)for(const limit of [0,23,1e4]){
            const L={s:x,p:y,o:z}, s=Math.max(0,x),p=Math.max(0,y),o=Math.max(0,z);
            const pool=s+p+o, sGap=Math.max(0,-x);
            const oLo=Math.max(0,o-limit), oHi=Math.max(o,Math.min(pool-sGap,o+limit));
            const d={L,s,p,o,pool,oLo,oHi,sGap}, raw=JSON.stringify(d);
            const need=Math.max(0,-x)+Math.max(0,-y)+Math.max(0,-z);
            const can=Math.min(pool-oLo,Math.max(0,-x)+Math.max(0,-y)+Math.min(oHi-o,Math.max(0,-z)));
            const fill=b3CoverSplit(d), q=fill||d;
            const valid=b3SplitFit(d,q.p,q.o);
            if(q.p+q.s+q.o!==pool||keys.some(k=>valid[k]!==q[k]||L[k]+q[k]-d[k]<Math.min(0,L[k])))
              throw Error('split exceeded a budget '+raw);
            const drag=b3BarMove(d,'r',d.p,d.o,pool), split=b3SplitFit(d,d.p,pool);
            if(split.p!==drag.p||split.o!==drag.o||drag.o>o&&L.s+split.s-s<0)
              throw Error('slider moved reserved money '+raw);
            if(!!fill!==!!can||b3BarGap(d,q.p,q.o)!==need-can||raw!==JSON.stringify(d))
              throw Error('incorrect split '+raw);
            trials++;
          }
          return trials;
        });
        assert.equal(trials,375);
      }
      // 12-15: visible three-row ledger → two decision panels and a
      // collapsible itemized ledger. Check both surfaces independently.
      let firstBudget=true;
      const verifyBudget=async(outlook=false)=>{
        const detail=page.locator('.fin-ledger');
        if(!outlook){
          // Later visits preserve the user's scroll position, including
          // the open ledger. Only the first visit starts at the top.
          if(!firstBudget)await page.locator('.fin-spend').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
          firstBudget=false;
          for(const k of ['s','o','x']){
            const b=await page.locator('[data-fund="'+k+'"] strong').boundingBox();
            assert.ok(b&&b.y>=0&&b.y+b.height<=height-48,width+' '+k+' is out of view '+JSON.stringify(b));
          }
          if(!await detail.evaluate(el=>el.open))await detail.locator('summary').click();
          await fit('ledger');
        }
        assert.deepEqual(await page.locator('.fin-balances [data-budget]').evaluateAll(L=>L.map(e=>e.dataset.budget)),
          ['s','o','p'],width+' budget order matches annual and monthly views');
        const rows=await page.evaluate(()=>{
          const {bud}=finBudgetUse(),view=finOutlook();
          if(JSON.stringify(bud)!==JSON.stringify(view.bud))throw Error('outlook balance mismatch');
          return bud.map(x=>{
            const tr=document.querySelector('tr[data-budget="'+x.k+'"]');
            const shown=sel=>tr.querySelector(sel).textContent.trim();
            return {k:x.k,display:['.fin-free b','[data-part="total"] b','[data-part="used"] b','[data-part="held"] b'].map(shown),
              actual:[x.left<0?money(-x.left)+' 부족':money(x.left),money(x.a),money(x.u),x.k==='p'?'–':money(x.r)],sum:x.u+x.r+x.left,total:x.a,
              freeBottom:tr.querySelector('.fin-free b').getBoundingClientRect().bottom,
              gap:tr.querySelector('[data-part="used"] span').getBoundingClientRect().top-tr.querySelector('th span').getBoundingClientRect().bottom,
              pad:tr.getBoundingClientRect().bottom-Math.max(...Array.from(tr.querySelectorAll('b'),e=>e.getBoundingClientRect().bottom))};
          });
        });
        for(const x of rows){
          assert.deepEqual(x.display,x.actual,width+' budget '+x.k);
          assert.equal(x.total,x.sum);
          if(phone)assert.ok(x.gap>=4&&x.pad>=4,width+' overlapping budget text '+JSON.stringify(x));
          if(!outlook)assert.ok(x.freeBottom>0,width+' '+x.k+' ledger is hidden');
        }
        if(!outlook)await detail.locator('summary').click();
      };
      await fit('budget');
      await verifyBudget();
      const verifyHeader=async()=>{
        const header=await page.evaluate(()=>{
          const c=[...document.querySelectorAll('.chipn.bud')].find(e=>e.getBoundingClientRect().width>0);
          if(!c)throw Error('missing spending header');
          const vis=[...c.querySelectorAll('.bud-f,.bud-m,.bud-s')].find(s=>s.offsetWidth);
          return {amounts:[...vis.querySelectorAll('b')].slice(0,3).map(b=>b.textContent),
            // Old three-figure header → only warn on negative cash.
            expected:['s','o'].map(k=>money(b3Left(G.user,k))).concat(team(G.user).cash<0?[money(Math.round(team(G.user).cash))]:[])};
        });
        assert.deepEqual(header.amounts,header.expected,width+' do not round up spendable amounts');
      };
      await verifyHeader();
      const ops=page.locator('details.b3od');
      await ops.locator('summary').click();
      await ops.locator('.fin-ops-total').waitFor();
      const extraScroll=await ops.evaluate(e=>{
        e.scrollIntoView({block:'start'});
        const inner=e.querySelector('.b3od-in');
        return inner.scrollHeight-inner.clientHeight;
      });
      assert.ok(extraScroll<=1,width+' nested operating budget scroll');
      await fit('expenses');
      const ledger=await page.evaluate(()=>{
        const U=finBudgetUse(),o=U.bud.find(x=>x.k==='o');
        const actual=Array.from(document.querySelectorAll('table.fin-op-lines tbody tr'),tr=>Array.from(tr.cells,el=>el.textContent));
        const expected=U.parts.map(x=>[x.l,money(x.sp),money(x.pl),money(x.v)]);
        return {actual:actual.sort(),expected:expected.sort(),total:o.u+o.r,rows:sum(U.parts.map(x=>x.v))};
      });
      assert.deepEqual(ledger.actual,ledger.expected);
      assert.equal(ledger.total,ledger.rows);
      await click('finOpsMode','compare');
      await ops.locator('table.b3ot:visible').first().waitFor();
      await fit('compare');
      await click('finOpsMode','spent');
      await ops.locator('.fin-ops-total:visible').waitFor();
      await ops.locator('summary').click();
      const example=await page.evaluate(()=>{
        const B=finOfferBase(),P=finOfferPlan(B,{annual:500,bonus:0,comp:0,years:1});
        return P.maxPay>=minSalOf(B.y)?money(P.maxPay):null;
      });
      if(example)assert.equal(await page.locator('[data-fund="p"] .fin-ceiling b').innerText(),example);
      assert.equal(await page.locator('.fin-purpose .b3adj:visible').count(),1);
      const guide=page.locator('details.fin-guide');
      await guide.locator('summary').click();
      assert.match(await guide.innerText(),/상위 40명/);
      await fit('guide');
      await guide.locator('[data-v="fin:plan"]').click();
      await page.locator('[data-fin-plan]').waitFor();
      await fit('default-plan');
      assert.match(await page.locator('.fin-preview').innerText(),/현재 수입 전망.*계약 뒤 관중·광고·상품 수입/);
      const chip=page.locator('.chipn.bud:visible').first();
      await chip.click();
      await page.locator('.fin-spend:visible').waitFor();
      assert.equal(await page.evaluate(()=>UI.it.fin),'bud','the header should always open the spending overview');
      const showLedger=async()=>{
        const el=page.locator('.fin-ledger');
        if(!await el.evaluate(e=>e.open))await el.locator('summary').click();
      };
      for(const cash of [20,67000]){
        const canPay=await page.evaluate(cash=>{
          const t=team(G.user);window.originalClub={indie:t.indie,cash:t.cash};
          t.indie=true;t.cash=cash;render();
          const v=Math.floor(opsFunds(t.id)),left=b3Left(t.id,'o');
          return {amount:money(v),room:v-left};
        },cash);
        await showLedger();
        assert.equal(await page.locator('.fin-indie-ops b').innerText(),canPay.amount);
        // A cash ceiling binds immediately. No amount from the adjacent
        // signing balance may appear twice in the small header.
        if(cash===20)assert.equal(await chip.locator('span:visible b').nth(1).textContent(),canPay.amount);
        else{
          await verifyHeader();
          assert.match(await page.locator('.fin-indie-ops').innerText(),/영입 예산을 옮기면 최대/);
        }
        assert.equal(await page.locator('[data-budget="o"] + .fin-indie-row').count(),1);
        assert.ok((await chip.getAttribute('aria-label')).includes('운영비는 '+canPay.amount));
        if(cash===20)assert.equal(await page.locator('.fin-indie-ops b.warn').count(),1);
        assert.ok(cash===20?canPay.room<0:canPay.room>0);
        await fit(cash===20?'indie-cash':'indie-pool');
        await page.evaluate(()=>{Object.assign(team(G.user),window.originalClub);});
      }
      const independentLine=page.locator('.fin-balances [data-budget="o"] + .fin-indie-row .fin-indie-ops');
      await page.evaluate(()=>{
        const t=team(G.user);
        window.beforeIndieBill={club:{cash:t.cash,indie:t.indie,b3:t.b3},spend:G.spend};
        G.spend={...G.spend};
        t.indie=true;t.cash=50000;
        const r=t.b3={...t.b3,cx:{base:0,used:0,net:0,d:G.day,moves:[]}};
        r.uS+=b3Left(t.id,'s')-43;
        r.gO+=5-b3Left(t.id,'o');
        render();
      });
      await showLedger();
      assert.equal(await independentLine.locator('b').innerText(),'4,800만','five million of operations plus 43 of eligible signing room');
      assert.match(await independentLine.innerText(),/4,300만/);
      assert.match(await page.evaluate(()=>coachStudyBudget(38)),/3,300만 자동 이동 · 영입 예산 4,300만 → 1,000만/);
      await verifyHeader();
      await fit('indie-small');
      await page.evaluate(()=>{ledgerMe('etc',38);render();});
      await showLedger();
      assert.equal(await independentLine.locator('b').innerText(),'1,000만');
      assert.equal(await page.locator('[data-budget="s"] .fin-free b').first().innerText(),'1,000만');
      assert.equal(await page.locator('[data-budget="o"] .fin-free b').first().innerText(),'0원');
      assert.deepEqual(await page.evaluate(()=>team(G.user).b3.cx.moves.map(m=>m.amt)),[33]);
      await verifyHeader();
      await fit('indie-paid');
      await page.evaluate(()=>{
        const t=team(G.user),prev=window.beforeIndieBill;
        t.b3={...prev.club.b3};
        t.cash=200;
        G.spend={...prev.spend,etc:50,trC:30,fan:40,goods:0,merch:0,dev:60};
        t.cash+=170-sdCash(t.id)+newStadDue(t.id);
        render();
      });
      await showLedger();
      assert.equal(await independentLine.locator('b.warn').innerText(),'5,000만');
      assert.equal(await chip.locator('span:visible b').nth(1).textContent(),'5,000만');
      assert.match(await chip.getAttribute('aria-label'),/운영비는 5,000만/);
      assert.match(await independentLine.innerText(),/지급 약정과 유보금/);
      assert.equal(await page.evaluate(()=>sprcFree(G.user)),50);
      await fit('indie-committed');
      await page.evaluate(()=>A.itab('fin:out'));
      await page.locator('.fin-indie-ops b.warn').waitFor({state:'attached'});
      assert.equal(await page.locator('.fin-indie-ops b.warn').textContent(),'5,000만');
      assert.equal(await chip.locator('span:visible b').nth(1).textContent(),'5,000만');
      await page.evaluate(()=>A.itab('fin:bud'));
      await page.evaluate(()=>{
        Object.assign(team(G.user),window.beforeIndieBill.club);G.spend=window.beforeIndieBill.spend;
        delete window.beforeIndieBill;render();
      });
      const target=await page.evaluate(()=>{
        const t=team(G.user),r=t.b3;
        window.originalOperating=r.gO;
        r.gO-=b3Left(G.user,'o');
        UI.scArea=teamArea(G.user);
        A.go('staff:scouts');A.itab('scoutpg:map');
        const count=schGiftTargets(UI.scArea).length;
        return {count,total:money(count*SCH_GIFT_COST),before:G.spend.etc||0};
      });
      assert.ok(target.count>0);
      const donation=page.locator('[data-a="schGiftMany"]:visible').first();
      await donation.waitFor();
      assert.ok((await donation.innerText()).includes('운영비 '+target.total));
      await donation.click();
      assert.match(await page.locator('#toast').innerText(),/운영비가 .* 부족합니다/);
      assert.deepEqual(await page.evaluate(()=>[schGiftTargets(UI.scArea).length,G.spend.etc||0]),[target.count,target.before]);
      await fit('school');
      await page.evaluate(()=>{
        team(G.user).b3.gO=window.originalOperating;
        A.go('club:fin');A.itab('fin:bud');
      });
      const facility=await page.evaluate(()=>{
        const r=b3Of(G.user),t=team(G.user),cash=t.cash,cap=r.cx;
        t.cash=81000;
        r.cx={base:600,used:120,net:0,d:G.day,moves:[]};
        render();
        const shown=document.querySelector('[data-fund="x"] strong')?.innerText||'';
        const explanation=spendHelp(550);
        if(cap)r.cx=cap;else delete r.cx;
        t.cash=cash;
        return {shown,explanation};
      });
      assert.equal(facility.shown,'4.8억');
      assert.match(facility.explanation,/시설 예산 전용 요청/);
      assert.doesNotMatch(facility.explanation,/대출 · 남은 한도|구단주에게 자금 요청/);
      await page.evaluate(()=>{
        window.originalMoney=team(G.user).cash;
        team(G.user).cash=-200000;
        G.spend.postIn=8050;
        render();
      });
      assert.match(await guide.locator('summary').innerText(),/결산 후 현금 .*부족 예상/);
      assert.match(await page.locator('main').innerText(),/포스팅 (보호액|보강 자금)/);
      await fit('warning');
      await verifyBudget();
      await page.evaluate(()=>{
        team(G.user).cash=window.originalMoney;
        delete G.spend.postIn;
        // A known free budget lets the same boundaries be checked with different starting rosters.
        const r=b3Of(G.user);
        r.gS+=3000-signFunds(G.user);
        r.gP=(r.gP||0)+capOf(G.year)-b3PayrollLimit(r)+500;
        render();
      });
      await page.evaluate(()=>{
        const r=b3Of(G.user);
        window.prevCut=r.cutP;
        r.cutP+=475+b3Left(G.user,'p');
        render();
      });
      if(!await guide.evaluate(e=>e.open))await guide.locator('summary').click();
      assert.match(await guide.innerText(),/영입 예산 중 4.75억/);
      if(process.env.SHOT)await page.waitForFunction(()=>!document.querySelector('#toast.on'));
      await fit('adjust');
      // 4.75 cannot be reached in 1% steps of this 45억 pool.
      const adjust=()=>page.locator('.fin-purpose .b3adj').click();
      const start=await moneyState(),preview=page.locator('.b3pop');
      assert.deepEqual(start.slice(0,3),[3000,-475,1500]);
      await adjust();await pop('fill').click();
      await inBudgetPanel('cover');
      assert.match(await preview.innerText(),/부족한 예산 없음/);
      assert.equal(await preview.locator('[data-b3="ls"]').innerText(),'25.25억');
      assert.equal(await preview.locator('[data-b3="lp"]').innerText(),'0원');
      assert.deepEqual(await moneyState(),start,'preview moved funds');
      await pop('fill').click();
      assert.equal(await preview.locator('[data-b3="lp"]').innerText(),'-4.75억');
      await pop('fill').click();await pop('cancel').click();
      assert.deepEqual(await moneyState(),start,'cancel moved funds');
      await adjust();await pop('fill').click();
      await page.evaluate(()=>{b3Of(G.user).gS++;});
      await pop('ok').click();
      assert.match(await page.locator('#toast').innerText(),/예산이 바뀌었습니다/);
      await page.evaluate(()=>{b3Of(G.user).gS--;});
      assert.deepEqual(await moneyState(),start,'stale preview applied');
      if(process.env.SHOT)await page.waitForFunction(()=>!document.querySelector('#toast.on'));
      await adjust();await pop('fill').click();await pop('ok').click();
      assert.deepEqual(await moneyState(),[2525,0,...start.slice(2)],'exact transfer or cash/cap changed');
      await verifyBudget();
      await page.evaluate(()=>{
        const t=team(G.user),old=b3Of(G.user);old.mv-=475;old.cutP=window.prevCut;
        window.beforeGaps={r:old,trust:t.trust,comp:G.comp};
        const r=t.b3={...old,sign:4200,cx:{d:G.day,base:0,net:0,used:0,moves:[]}};
        t.trust=34;
        r.uS+=b3Left(G.user,'s')-40;
        r.cutP+=b3Left(G.user,'p')-224;
        r.cutO+=b3Left(G.user,'o')+150;
        G.comp=[{to:G.user,grade:'A',prev:60,stage:'wait'}];
        render();
      });
      const locked=await moneyState();
      assert.deepEqual(locked.slice(0,3),[-140,224,-150]);
      await adjust();await pop('fill').click();
      assert.match(await preview.innerText(),/신뢰 35 미만/);
      assert.equal(await preview.locator('[data-b3="lo"]').innerText(),'-1.5억');
      await pop('cancel').click();
      assert.deepEqual(await moneyState(),locked);
      await page.evaluate(()=>{team(G.user).trust=55;render();});
      await adjust();
      assert.match(await pop('fill').innerText(),/가능한 만큼/);
      await pop('fill').click();
      await inBudgetPanel('partial');
      const shares=await preview.locator('.b3bl b').allTextContents();
      assert.equal(shares.reduce((n,s)=>n+parseInt(s),0),100,'rounded split shares');
      assert.equal(await preview.locator('.b3pt .bad').count(),1);
      assert.match(await preview.innerText(),/6,600만 부족/);
      await pop('ok').click();
      assert.deepEqual(await moneyState(),[0,0,-66,...locked.slice(3)]);
      assert.deepEqual(await page.evaluate(()=>[faCompReserve(G.user),team(G.user).b3.cx.moves.map(m=>m.amt)]),[180,[84]]);
      await verifyBudget();
      await page.evaluate(()=>{
        const t=team(G.user),v=window.beforeGaps;
        t.b3=v.r;t.trust=v.trust;G.comp=v.comp;delete window.beforeGaps;
        render();
      });
      await go('영입 계산기');
      await page.locator('[data-fin-plan]').waitFor();
      await fit('plan');
      await page.evaluate(()=>{
        window.beforeDraft=JSON.stringify(G);window.realRng=FO_RNG;
        FO_RNG=()=>{throw new Error('simulation used main RNG');};
      });
      assert.equal(await page.locator('.fin-stats b').first().innerText(),'28억');
      await page.locator('.fin-years summary').click();
      assert.equal(await page.locator('.fin-years tbody tr').count(),4);
      await field('years').selectOption('6');
      assert.equal(await page.locator('.fin-years tbody tr:visible').count(),6);
      assert.equal(await page.locator('.fin-years tbody tr:last-child th').innerText(),'2031');
      await page.locator('.fin-years tbody tr:last-child').scrollIntoViewIfNeeded();
      await fit('years');
      await field('years').selectOption('1');
      assert.equal(await page.locator('.fin-years').count(),0);
      await field('years').selectOption('3');
      await page.locator('.fin-years summary').click();
      await field('annual').fill('6.23');
      await field('bonus').fill('20.01');
      await latePortrait(field('bonus'),true);
      await field('comp').fill('12.00');
      const over=await snapshot();
      // Old signing-only check → first-season salary is reserved too.
      assert.deepEqual([over.total,over.charge,over.s],[3870,3201,-824]);
      assert.match(await page.locator('.fin-verdict').innerText(),/이적자금 8.24억 부족/);
      assert.ok(await page.locator('.fin-verdict').evaluate(e=>getComputedStyle(e).color!==getComputedStyle(e.querySelector('p')).color));
      assert.equal(await page.locator('.fin-years tbody tr:first-child td').first().innerText(),'38.24억');
      assert.equal(await page.locator('.fin-years tbody tr:last-child td').first().innerText(),'6.23억');
      const shift=page.locator('.fin-verdict [data-b3-shift]');
      assert.equal(await shift.getAttribute('data-b3-shift'),'-824');
      await shift.click();
      assert.equal(await preview.locator('[data-b3="ls"]').innerText(),'38.24억');
      assert.match(await preview.innerText(),/확인하면 실제 예산만 조정/);
      await inBudgetPanel('offer-move');
      await pop('cancel').click();
      assert.deepEqual(await snapshot(),over,'close changed draft or budget');
      await click('finDraftEdit','split');
      const moved=await snapshot();
      assert.equal(moved.total,over.total);assert.equal(moved.pay,over.pay);assert.equal(moved.s,0);
      assert.equal(await field('bonus').inputValue(),'7.65');
      assert.equal(await page.locator('.fin-years tbody tr:last-child td').first().innerText(),'10.35억');
      await click('finGate','-10');const lo=await snapshot();
      await click('finGate','10');const hi=await snapshot();
      assert.ok(hi.ticket>0&&lo.ticket<0&&hi.pay===lo.pay);
      await field('annual').fill('170.01');
      const high=await snapshot();
      assert.ok(high.left<0&&high.room<0);
      assert.equal(await shift.count(),0,'over-cap offer suggested budget transfer');
      assert.match(await page.locator('.fin-cap').innerText(),/과세 대상/);
      await fit('over');
      if(high.cap>=30){
        await click('finDraftEdit','fit');
        const after=await snapshot();
        assert.ok(after.left>=0&&after.room>=0&&after.annual===high.cap);
      }
      await field('annual').fill('1.234');
      assert.equal(await field('annual').getAttribute('aria-invalid'),'true');
      assert.match(await page.locator('[role=alert]').first().innerText(),/둘째 자리/);
      await field('annual').fill('0.01');assert.match(await page.locator('.fin-preview').innerText(),/최소/);
      await field('annual').fill('1000');await field('comp').fill('1000');await field('bonus').fill('1000');
      await fit('large');await click('finDraftEdit','reset');
      assert.equal((await snapshot()).total,2800);
      assert.ok(await page.evaluate(()=>{FO_RNG=window.realRng;return window.beforeDraft===JSON.stringify(G);}),width+' saved game changed');
      await page.evaluate(()=>{
        const r=b3Of(G.user), P=finDraftRead(finDrafts.get(G)).P;
        r.cutP+=Math.floor(P.leftP)+73;
        render();
      });
      const beforeMove=await moneyState(),terms=await snapshot();
      assert.equal(await shift.getAttribute('data-b3-shift'),'73');
      await shift.click();
      await pop('ok').click();
      const afterMove=await snapshot();
      assert.deepEqual(await moneyState(),[beforeMove[0]-73,beforeMove[1]+73,...beforeMove.slice(2)]);
      assert.equal(afterMove.left,terms.left+73);
      for(const k of ['pay','total','annual','charge','room'])assert.equal(afterMove[k],terms[k],k);
      assert.equal(await shift.count(),0);
      await page.evaluate(()=>{const r=b3Of(G.user);r.mv-=73;r.cutP=window.prevCut;render();});
      await field('annual').fill('7.89');
      await page.locator('.fin-learn .b3adj').click();
      await page.locator('.b3pop:visible').first().waitFor();
      await page.locator('.fin-entry h2').click();
      await go('재정 전망');await fit('outlook');
      await verifyBudget(true);
      const psText=await page.evaluate(()=>[
        finPlayoffEstimate({inc:[['입장 수입',4000]]}),
        finPlayoffEstimate({inc:[['포스트시즌 배당금(예상)',500],['모기업 우승 보너스(예상)',300],['입장 수입',100]]}),
        finPlayoffEstimate({inc:[['포스트시즌 배당금(예상)',5220],['모기업 우승 보너스(예상)',4350]],
          postseason:{min:8448,total:9570,max:10692}})
      ]);
      assert.equal(psText[0],'');
      assert.match(psText[1],/8억.*예상 수입/);
      assert.match(psText[2],/95\.7억.*예상 수입.*84\.48억~106\.92억/);
      await page.locator('.fo-bud').evaluate(e=>e.scrollIntoView({block:'start'}));
      await fit('outlook-budget');
      await page.locator('.fo-cash').evaluate(e=>e.scrollIntoView({block:'start'}));
      const reconciliation=page.locator('.fo-cash .fin-close');
      assert.match(await page.locator('.fo-cash').innerText(),/현금은 자동으로 늘지 않습니다/);
      if(!await reconciliation.evaluate(e=>e.open))await reconciliation.locator('summary').click();
      assert.match(await reconciliation.innerText(),/결산 때 증감/);
      assert.equal(await reconciliation.locator('summary b').innerText(),await page.evaluate(()=>money(budget().endCash)));
      await fit('close');
      assert.equal(await page.locator('.fin-pay-switch .on').innerText(),'상위 40명');
      await click('finPayView','all');
      assert.match(await page.locator('.fo-pay').innerText(),/단순 차이/);
      await go('영입 계산기');assert.equal(await field('annual').inputValue(),'7.89');
      await go('재정 전망');
      assert.equal(await page.locator('.fin-pay-switch .on').innerText(),'전체 연봉');
      await click('finPayView','cap');
      await go('구단별 재정');await fit('first');
      assert.equal(await page.locator('.fin-club-list tbody tr').count(),clubs);
      assert.equal(await page.locator('.fin-club-list .fcl-book').count(),0);
      await page.evaluate(()=>{
        // Closed public books, a negative balance, missing older fields and a long custom nickname.
        G.year=2028;G.day=G.cal.open+20;G.startY=2026;
        const fins=Object.fromEntries(G.teams.map(t=>[t.id,{ownRev:41000+t.id*2000,cash:t.id===3?-2105:t.id*600,debt:100,
          inc:[['입장 수입',31000+t.id*2000],['중계권 배분',10000],['모기업 지원',750]],exp:[],tax:0}]));
        delete fins[2].debt;
        G.teams[0].disp='테스트시 야구를아주좋아하는구단이름';G.teams[0].abbr='야구를아주좋아하는구단이름';
        const order=G.teams.map((t,i)=>({tid:t.id,w:90-4*i,l:54+4*i,t:0}));
        G.history=[{y:2026,fins,order},{y:2027,fins,order}];
        G.last=G.history[1];
        localStorage.setItem(TAB_STYLE_KEY,tabFlat()?'fold':'flat');
        UI.finClubSort=null;UI.finClubPart=null;
        A.go('club:fin');A.itab('fin:bud');
      });
      await go('구단별 재정');await fit('clubs');
      await click('finClubSort','cash');
      assert.equal(await page.locator('.fin-club-list tbody tr:first-child button').getAttribute('data-v'),'3');
      assert.match(await page.locator('.fin-club-list tbody tr:first-child').innerText(),/-21.05억/);
      await fit('books');
      await click('finClubSort','own');
      assert.equal(await page.locator('.fin-club-list tbody tr:first-child button').getAttribute('data-v'),String(clubs-1));
      if(phone){
        assert.ok(await page.locator('.fin-club-list .fcl-income:visible').count()>0);
        assert.equal(await page.locator('.fin-club-list .fcl-book:visible').count(),0);
        await fit('income');
        await click('finClubPart','cap');
        assert.equal(await page.locator('.fin-club-list .fcl-book:visible').count(),0);
        assert.ok(await page.locator('.fin-club-list .fcl-cap:visible').count()>0);
      }
      await page.locator('.fin-inflation:not([data-fin-resolution]) summary').click();
      assert.match(await page.locator('.fin-inflation:not([data-fin-resolution])').innerText(),/동결·2%·3%·5%/);
      const caps=await page.evaluate(()=>{
        const keep={year:G.year,caps:G.capY};
        try{
          G.year=2031;G.capY={2031:15873};
          const view=()=>{
            const root=document.createElement('div');
            root.innerHTML=finInflation(2032);
            return root.querySelector('.fin-pad b').textContent;
          };
          const pending=view(),before=finCapPendingNote(2032);
          G.capY[2032]=15873;
          const frozen=view(),after=finCapPendingNote(2032);
          G.capY[2032]=16349;
          const raised=view();
          const percentages=[8999,9000,9999,10000,10001,10100].map(n=>{
            const p=document.createElement('b');p.innerHTML=finCapUsage(n,10000);return p.textContent;
          });
          return {pending,before,frozen,after,raised,percentages};
        }finally{
          G.year=keep.year;
          if(keep.caps===undefined)delete G.capY;else G.capY=keep.caps;
        }
      });
      assert.match(caps.pending,/상한 확정 전/);
      assert.match(caps.before,/전년 상한/);
      assert.equal(caps.after,'');
      assert.match(caps.frozen,/전년과 같은/);
      assert.match(caps.raised,/\+3\.0%/);
      assert.doesNotMatch(caps.raised+caps.frozen,/최대|확정 전/);
      assert.deepEqual(caps.percentages,['89%','90%','99%','100%','>100%','101%']);
      await go('영입 계산기');
      assert.equal(await field('annual').inputValue(),'5.00','draft retained across years');
      await page.evaluate(()=>{moneyRealSet(true);render();});
      await field('annual').fill('10.25');
      const shown=await snapshot();assert.notEqual(shown.nominal,shown.value);
      assert.equal(await page.locator('.fin-stats b').first().innerText(),shown.value);
      assert.match(await page.locator('.fin-entry').innerText(),/입력은 명목액/);
      await fit('real');
      if(phone){
        const chip=await page.locator('.top .hbud.mvreal').evaluate(e=>{
          const label=getComputedStyle(e,'::after'),b=e.getBoundingClientRect();
          const rows=Array.from(e.querySelectorAll('.bud-s i'),i=>i.getBoundingClientRect());
          return {label:label.content,inFlow:label.position==='static',room:rows[0].top-b.top-parseFloat(label.lineHeight),
            within:rows.length>=2&&rows.at(-1).bottom<=b.bottom+1&&b.top>=0&&b.bottom<=e.closest('.top').getBoundingClientRect().bottom+1};
        });
        assert.ok(chip.label.includes('2026년 가치')&&chip.inFlow&&chip.room>=-1&&chip.within,JSON.stringify(chip));
      }
      await page.locator('.fin-learn .b3adj').click();
      const checkReal=async()=>{
        const amounts=await page.evaluate(()=>{
          const {d,p,o}=_b3pv;
          const header=Array.from(document.querySelectorAll('.chipn.bud :is(.bud-s,.bud-f,.bud-m)')).find(x=>x.offsetWidth);
          const numbers=Array.from(header.querySelectorAll('b'),b=>b.textContent).slice(0,3);
          const balances=mvRun(()=>[d.L.s,d.L.o,...(team(G.user).cash<0?[team(G.user).cash]:[])].map(v=>money(v)));
          if(JSON.stringify(numbers)!==JSON.stringify(balances)||!header.closest('button').getAttribute('aria-label')?.includes('2026년 가치'))
            throw Error('popup refreshed header with different prices '+JSON.stringify({numbers,balances}));
          return [['p',p],['s',d.pool-p-o],['o',o]].map(([k,n])=>{
            const v=d.L[k]+n-d[k], text=document.querySelector('[data-b3="l'+k+'"]').textContent;
            return [text,mvRun(()=>money(v)),money0(v)];
          });
        });
        assert.ok(amounts.some(([,real,raw])=>real!==raw),'real-money fixture');
        for(const [display,real] of amounts)assert.equal(display,real,'budget adjustment ignored display basis');
      };
      await checkReal();
      await preview.locator('.b3h-l').press('ArrowRight');
      await checkReal();await inBudgetPanel('real-adjust');
      await pop('cancel').click();
      await page.evaluate(()=>{moneyRealSet(false);A.go('league:assoc');});
      await fit('council');
      assert.match(await page.locator('main').innerText(),/실행위원회[\s\S]*상한/);
      const estimate=await page.evaluate(()=>{
        G.day=KD(1,24);
        const from=G.teams.find(t=>t.id!==G.user).id,p=newPlayer({age:28,isP:false,base:55,pot:65,team:from});
        p.team=null;p.faFrom=from;p.faGrade='A';p.faPrevSal=500;p.ask={annual:800,years:4};p.ask0=800;
        G.fa={y0:G.year-1,pool:[p.id],offers:{[p.id]:{annual:800,years:4,terms:{annual:600,bonus:1000,opt:0,years:4}}},
          ai:{[p.id]:{}},open:true,openDay:dnum(G.year-1,11,6),closed:false,results:[],cap:3,outN:{}};
        UI.faSel=p.id;UI.offer=null;UI.faPos='all';UI.faQ='';A.go('transfer:fa');
        const x=faSupportCap(p,850,G.user);
        return {id:p.id,comp:money(faCompMax(p,G.user)),left:money(Math.abs(Math.floor(b3PayrollLimit(team(G.user).b3)-x.pay)))};
      });
      const transfer=page.locator('.fin-fa-line:visible').first();
      await transfer.waitFor();
      assert.match(await transfer.innerText(),/우리 제시 · 첫해 31억/);
      const sent=await page.evaluate(()=>JSON.stringify(G.fa.offers));
      await latePortrait(transfer.locator('[data-a="finFromFa"]'));
      await transfer.locator('[data-a="finFromFa"]').scrollIntoViewIfNeeded();
      await fit('offer');
      await verifyHeader();
      await transfer.locator('[data-a="finFromFa"]').click();
      await page.locator('[data-fin-plan]').waitFor();
      assert.deepEqual(await Promise.all(['annual','years','bonus','comp'].map(k=>field(k).inputValue())),['6.00','4','10.00','15.00']);
      assert.match(await page.locator('[data-fin-intro]').innerText(),/우리 제시/);
      assert.equal((await snapshot()).total,3400);
      await fit('import');
      const blocked=await page.evaluate(()=>{
        const F=G.fa, u=G.user;
        window.quota={cap:F.cap,out:F.outN[u]};
        F.cap=3;F.outN[u]=3;render();
        return document.querySelector('.fin-verdict').textContent;
      });
      assert.match(blocked,/외부 FA 3명 한도/);
      await fit('fa-limit');
      const oldMarket=await page.evaluate(()=>{
        const F=G.fa, u=G.user;
        delete F.cap;
        F.outN[u]=faCapLimit(F);
        const before=JSON.stringify(G);
        const why=finFaRestriction(u);
        const still=JSON.stringify(G)===before;
        F.cap=window.quota.cap;
        if(window.quota.out==null)delete F.outN[u];else F.outN[u]=window.quota.out;
        render();
        return {why,still};
      });
      assert.ok(oldMarket.still&&/외부 FA 2명 한도/.test(oldMarket.why));
      await field('bonus').fill('22.34');
      await page.locator('[data-fin-intro] button').click();
      await transfer.waitFor();
      assert.equal(await page.evaluate(()=>JSON.stringify(G.fa.offers)),sent,'simulation changed submitted offer');
      await page.evaluate(id=>{A.player(id);A.ngtOpen('fa:'+id);render();},estimate.id);
      const report=await page.locator('#sheet .ng-rep').textContent();
      assert.ok(report.includes('최대 현금 보상 '+estimate.comp)&&report.includes('계약 후 연봉 예산')&&report.includes(estimate.left),report);
      const strip=page.locator('#sheet .ng-fin-check');
      assert.match(await strip.innerText(),/계약 후 이적자금/);
      assert.match(await strip.innerText(),/첫해 31억 사용/);
      await fit('negotiation');
      const salary=page.locator('#sheet [data-money="ngt:annual"]');
      await salary.click();
      await salary.fill('180.33');
      await latePortrait(salary,true);
      assert.match(await strip.innerText(),/초과/);
      await fit('negotiation-edit');
      assert.ok(await strip.evaluate(e=>{
        const r=e.getBoundingClientRect(),f=document.querySelector('#sheet .ng-acts').getBoundingClientRect();
        const button=document.querySelector('#sheet .ng-acts button').getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=button.top+1&&f.bottom<=innerHeight+1&&e.contains(hit);
      }),width+' negotiation budget strip obscured');
      // Same roster, two different questions. The owner assumes the posted
      // player leaves, while the cap projection still has to include him.
      const expected=await page.evaluate(id=>{
        const tid=G.user,y=sponSeason(),p=G.players[id],T=UI.ngt.T;
        const posted=domPayNext(tid,y).filter(q=>!isRookie(q)).sort((a,b)=>b.sal-a.sal)[0];
        G.posting=[{tid,y:G.year,pid:posted.id}];
        render();
        const avg=T.annual+Math.round(T.bonus/T.years);
        const raw=capPayWith(tid,p.id,avg,y),review=faSupportCap(p,avg,tid);
        const val=(n,neg)=>money(Math.abs(Math.floor(n)))+(n<0?' '+neg:' 여유');
        return {diff:raw.tot-review.pay,cap:val(raw.cap-raw.tot,'초과'),pay:val(b3PayrollLimit(team(tid).b3)-review.pay,'부족')};
      },estimate.id);
      assert.ok(expected.diff>0,'posting should release budget for approval only');
      assert.match(await strip.innerText(),/잔류 시/);
      // Old three balances → keep both policy amounts on demand and show shortfalls.
      const limits=strip.locator('span[title]');
      assert.deepEqual(await limits.evaluateAll(xs=>xs.map(x=>x.title)),[expected.pay,expected.cap]);
      assert.deepEqual((await strip.locator('b').allTextContents()).slice(1),[expected.pay,expected.cap].map(x=>x.endsWith('여유')?'이내':x));
      await fit('posting');

      // Existing offers reserve money only once. Revising this player
      // excludes his original offer but retains the other live offer.
      const pledged=await page.evaluate(id=>{
        G.posting=[];
        const t=team(G.user),F=G.fa,home=G.players[id].faFrom;
        const cash=signFunds(G.user),due=3100;
        const q=newPlayer({age:27,isP:true,base:60,pot:66,team:home});
        q.team=null;q.faFrom=home;q.faGrade='B';q.faPrevSal=300;
        q.ask={annual:700,years:3};q.ask0=700;F.pool.push(q.id);F.ai[q.id]={};
        F.offers[q.id]={annual:700,years:3,terms:{annual:500,years:3,bonus:600,opt:0}};
        const held=500+600+faCompMax(q,G.user),before=t.cash;
        UI.ngt.T.annual=600;render();
        const x=ngtFinOffer(UI.ngt,G.players[id]);
        return {id:q.id,held,due,before,cash,free:signFunds(G.user),forThis:x.left,amount:money(held)};
      },estimate.id);
      assert.equal(pledged.cash-pledged.held,pledged.free);
      assert.equal(pledged.forThis,pledged.free+pledged.due);
      assert.match(await strip.innerText(),/다른 제안 1건 반영/);
      await fit('two-offers');
      await page.evaluate(id=>{UI.ngt=null;closeSheets();A.finFromFa(id);},estimate.id);
      await page.locator('[data-fin-plan]').waitFor();
      const intro=await page.locator('[data-fin-intro]').innerText();
      assert.ok(intro.includes('다른 FA 제안 1건')&&intro.includes(pledged.amount),intro);
      assert.equal(await page.evaluate(()=>finDrafts.get(G).base.sign),pledged.forThis);
      await fit('two-calculator');
      await page.evaluate(()=>{A.itab('fin:bud');});
      const held=await page.evaluate(()=>{
        const a=finBudgetUse().bud.find(x=>x.k==='s');
        return {held:a.r,cash:team(G.user).cash,value:money(a.r),left:a.left};
      });
      assert.equal(held.held,pledged.held+pledged.due);
      assert.equal(held.left,pledged.free);assert.equal(held.cash,pledged.before);
      assert.ok((await page.locator('[data-fund="s"] small').first().innerText()).includes(held.value));
      await showLedger();
      assert.ok((await page.locator('[data-budget="s"] [data-part="held"]').innerText()).includes(held.value));
      await verifyHeader();await fit('two-budget');
      const restored=await page.evaluate(id=>{
        G.fa.offers[id].rej=true;render();
        const cash=signFunds(G.user);
        delete G.fa.offers[id];G.fa.pool=G.fa.pool.filter(x=>x!==id);
        delete G.fa.ai[id];return cash;
      },pledged.id);
      assert.equal(restored,pledged.cash);
      await verifyHeader();
      const total=await page.evaluate(()=>{
        G.posting=[];
        UI.ngt=null;closeSheets();
        G.year=2029;G.day=dnum(2029,1,30);G.ecoFix=15873;
        const prior=G.last;G.last={...prior,y:2028};G.history.push(G.last);
        G.broadcast={from:2029,to:2031,pool:98123,balance:1};
        A.go('club:fin');A.itab('fin:clubs');
        return money(G.broadcast.pool);
      });
      await page.locator('.fin-policy-links button').click();
      assert.ok((await page.locator('.fin-rights').innerText()).includes(total));
      assert.equal(await page.locator('.fin-rights tbody tr').count(),clubs);
      assert.ok(await page.locator('.fin-rights tbody td.good').count()>0&&await page.locator('.fin-rights tbody td.warn').count()>0);
      await fit('rights');
      await page.locator('.fin-rights [data-v="fin:clubs"]').click();
      await page.locator('[data-fin-league]').waitFor();
      const why=await page.evaluate(()=>finSummary({cash0:0,cash:-2000,net:-2000,support:5000,supCap:4500,
        inc:[['모기업 지원(적자 보전)',4000],['모기업 지원(부채 정리)',1000]],postEar:8050}));
      assert.match(why,/구단 부담 30억.*모기업 보전 40억.*부채 정리.*10억.*포스팅 보강 자금 80.5억/);
      await ctx.close();
      console.log('PASS',width,'finance navigation, offers, budgets, real prices, league comparison, negotiation');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
