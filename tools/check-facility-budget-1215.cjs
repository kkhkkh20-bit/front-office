/* Cafe 993. Disposable Busan winter with the reported financing, cash,
   operating and signing balances. The actual capital approval and the
   posting fees were not in the report. Vary them around both prices. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const heights={1366:768,390:844,320:640};
function seed(){
  DEMO.on=false;FO_RNG=FrontOfficeCore.createSeededRandom(993);
  localStorage.setItem('fo_snd','0');moneyRealSet(false);
  newGame(8);fdStart();fdAdvance(false);
  let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];UI.title=false;UI.trimHidden=true;
  G.year=2036;G.day=dnum(2036,1,8);G.cal=buildCalendar(G.year);
  const tid=G.user,t=team(tid),st=stadOf(tid);
  st.lv.vis=5;st.lv.seat=5;st.build=[];delete t.stadCityD;
  t.trust=80;t.cash=9586;
  facInit();G.fac.it.weight=4;
  G.fac.bld.weight={lv:5,st:G.day+21,pm:G.day+21,done:dnum(2037,4,23),c:FACI.weight.c[5]};
  G.spend.postIn=0;G.grants=[];
  const r=b3Of(tid);
  r.cx={d:G.day,base:2756,used:0,net:0,moves:[]};
  const fees=[8300,9700];
  r.gain=0;
  for(const fee of fees){ G.spend.postIn+=fee; b3Gain(tid,fee); }
  // Change the projection inputs, never the gates or the quote function.
  budget();
  G.bLocks[tid].I+=54448-spendable(tid);
  r.sign+=37628-b3Left(tid,'s');
  r.gO+=522-b3Left(tid,'o');
  UI.invSel='stad:vis';UI.it={...UI.it,inv:'train'};A.go('club:inv');
  window.readBuild=()=>{
    const room=finBuildRoom(),st=stadOf(G.user),t=team(G.user);
    return {cash:t.cash,ops:b3Left(G.user,'o'),sign:b3Left(G.user,'s'),approved:room.approved,available:room.available,funds:room.funds,
      capital:ownerCapitalLeft(G.user),moves:t.b3.cx?.moves.length,paid:t.b3.cx?.used,jobs:st.build?.length||0};
  };
  return {club:tfull(t),gain:r.gain,dir:ownerMoveCap(r),date:dmdY(G.day),start:readBuild()};
}
async function check(browser,url,w){
  const phone=w<700,errors=[];
  const ctx=await browser.newContext({viewport:{width:w,height:heights[w]},isMobile:phone,hasTouch:phone});
  try{
    const page=await ctx.newPage();
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(url,{timeout:180000});
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:180000});
    const q=await page.evaluate(seed);
    assert.equal(q.club,'부산 웨이브스');assert.equal(q.date,'2036년 1월 8일');assert.equal(q.gain,9000);
    assert.ok(q.dir>=2744,JSON.stringify(q));
    assert.deepEqual(q.start,{cash:9586,ops:522,sign:37628,approved:2756,available:2756,funds:54448,capital:2756,moves:0,paid:0,jobs:0});
    const root=phone?page.locator('.stad-i').filter({has:page.locator('[data-v="vis"]')}):page.locator('.fvx-db');
    const btn=(a,v)=>page.locator(`[data-a="${a}"]${v?'[data-v="'+v+'"]':''}:visible`).first();
    const move=btn('buildBudgetMove','stad:vis:cash'),start=btn('stadBuild','vis'),city=btn('capex','stad:vis');
    const act=async b=>{await b.scrollIntoViewIfNeeded();if(phone)await b.tap();else await b.click();};
    const state=()=>page.evaluate(()=>readBuild());
    const fit=async (tag,anchor,shot=true)=>{
      if(anchor)await anchor.evaluate(x=>x.scrollIntoView({block:'center',behavior:'instant'}));
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
      const issues=await page.evaluate(()=>{
        const d=document.scrollingElement,issues=[];
        if(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+1)issues.push('page overflow');
        for(const x of document.querySelectorAll('.fin-spend,.fin-section,.fin-allow,.fin-allow strong,.fin-mkt-impact,.fin-mkt-control,.fin-ledger,.fvx-db,.sph,.sph-stad,.sph button,.fvx-btn button,.sph-stad button,.venue-card,.venue-card .tc-ft,.venue-card .tc-ft>.pill,.cfm,.cfm button,.fin-cash')){
          if(!x.offsetWidth)continue;
          if(x.scrollWidth>x.clientWidth+1||x.matches('button')&&x.scrollHeight>x.clientHeight+1)issues.push([x.className,x.innerText.slice(0,42),x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight]);
          if(/NaN|undefined|Infinity|그리지 못했습니다/.test(x.innerText))issues.push('bad text '+x.innerText.slice(0,42));
        }
        return issues;
      });
      assert.deepEqual(issues,[],w+' '+tag+' '+JSON.stringify(issues));
      if(phone&&(tag==='consent'||tag==='start')){
        const hit=await page.locator('.cfm .cfm-b button').evaluateAll(bs=>bs.map(b=>[b.dataset.a,b.getBoundingClientRect().height>=43]));
        assert.deepEqual(hit,[['cfmNo',true],['cfmOk',true]],'same order and touch size for transfer and payment');
      }
      assert.deepEqual(errors,[],w+' '+tag+' runtime errors '+errors);
      if(process.env.SHOT&&shot){
        fs.mkdirSync(process.env.SHOT,{recursive:true});
        await page.screenshot({path:path.join(process.env.SHOT,`build-${tag}-${w}.png`),animations:'disabled'});
      }
    };
    await page.evaluate(()=>{A.go('club:fin');A.itab('fin:bud');});
    const funds=page.locator('.fin-spend');
    assert.deepEqual(await funds.locator('h3').allTextContents(),['선수 영입','구단 운영']);
    for(const [key,label] of [['s','376.28억'],['o','5.22억'],['x','27.56억']]){
      const num=funds.locator('[data-fund="'+key+'"] strong');
      assert.equal(await num.innerText(),label);
      const bounds=await num.boundingBox();
      assert.ok(bounds&&bounds.y>=0&&bounds.y+bounds.height<=heights[w]-(phone?48:0),key+' below the fold '+JSON.stringify(bounds));
    }
    assert.match(await funds.locator('[data-fund="p"]').innerText(),/이 중 국내 FA 1명 연봉/);
    const used=await page.evaluate(()=>{const o=finBudgetUse().bud.find(x=>x.k==='o');return money(o.u+o.r);});
    assert.ok((await funds.locator('[data-fund="o"]').innerText()).includes('코치 연봉·유지비·마케팅 등 '+used+' 차감'));
    assert.match(await funds.locator('[data-fund="x"]').innerHTML(),/조달 가능액 544\.48억/);
    await fit('funds');
    const plan=await page.evaluate(()=>{
      const o=finBudgetUse().bud.find(x=>x.k==='o'),q=marketingPlan(G.marketing+100);
      return {ops:o.a-o.r-o.u,base:G.marketing,inc:budget().I,exp:budget().E,sales:q.sales,net:q.net,after:q.after,end:q.end};
    });
    assert.equal(plan.ops,522);
    // 12-15: spend-only 4.22 → spend plus projected advertising and merchandise 6.23.
    assert.equal(plan.sales,201);
    assert.equal(plan.after,623);
    assert.equal(plan.net,plan.sales-100);
    assert.match(await page.locator('#mktimpact').innerText(),/6\.23억 남음/);
    await fit('marketing',page.locator('#mktimpact'));
    await act(btn('mktStep','100'));
    assert.equal(await funds.locator('[data-fund="o"] strong').innerText(),'6.23억');
    assert.match(await funds.locator('[data-fund="o"]').innerText(),/추가 예상 수입 2\.01억 포함/);
    assert.equal(await page.evaluate(()=>budget().endCash),plan.end);
    await fit('advance',funds);
    assert.deepEqual(await page.evaluate(()=>[G.marketing,budget().I,budget().E,b3Left(G.user,'s'),team(G.user).cash]),
      [plan.base+100,plan.inc+plan.sales,plan.exp+100,37628,9586]);
    await act(btn('mktStep','-100'));
    assert.deepEqual(await state(),q.start);
    // More than 5.22 in expenses can be financed by higher contracted
    // and forecast receipts. Reversing must undo the exact increment.
    const change=async delta=>page.evaluate(delta=>{
      const el=document.querySelector('#mkt');
      el.value=G.marketing+delta;
      el.dispatchEvent(new Event('input',{bubbles:true}));
      const text=document.querySelector('#mktimpact').innerText;
      el.dispatchEvent(new Event('change',{bubbles:true}));
      return [text,G.marketing,b3Left(G.user,'o'),team(G.user).cash];
    },delta);
    const raised=await change(600);
    assert.match(raised[0],/11\.27억 남음/);
    assert.deepEqual(raised.slice(1),[plan.base+600,1127,9586]);
    await change(-600);
    assert.deepEqual(await state(),q.start);
    // A low-revenue club cannot cover the increase even after the advance.
    await page.evaluate(()=>{const t=team(G.user);window.savedMarket=t.market;t.market=.01;render();});
    const blocked=await change(600);
    assert.match(blocked[0],/7,800만 부족/);
    assert.equal(blocked[1],plan.base);
    await page.evaluate(()=>{team(G.user).market=window.savedMarket;render();});
    assert.deepEqual(await state(),q.start);
    assert.deepEqual(await page.evaluate(()=>{
      const table=document.createElement('div');table.innerHTML=bspCards(true);
      return [...table.querySelectorAll('tbody tr')].map(x=>[...x.cells].map(c=>c.textContent));
    }),[['남은 이적자금','376.28억'],['추가 운영비','5.22억'],['시설 투자','27.56억']]);
    assert.deepEqual(await state(),q.start);
    await page.evaluate(()=>{UI.invSel='stad:vis';A.go('club:inv');});
    if(phone)await act(page.locator('nav.stk-jump').getByRole('button',{name:'구장 시설',exact:true}));
    else await act(btn('invSel','stad:vis'));
    await move.waitFor();
    assert.ok(await start.isDisabled());assert.ok(await city.isEnabled());
    assert.match(await city.innerText(),/구단 27\.5억/);
    const text=await root.locator('.sph').innerText();
    for(const x of ['시설 공사 가용 자금 27.56억','필요 55억','조달 가능액 544.48억','시설 예산 잔액 27.56억','전액 부담 시 시설 예산 27.44억 부족','영입에서 27.44억 옮기기'])assert.ok(text.replace(/\s+/g,' ').includes(x),text);
    const amounts=await root.locator('.sph-pair>span').evaluateAll(spans=>spans.map(s=>{
      const nodes=document.createTreeWalker(s,NodeFilter.SHOW_TEXT),tops=[];
      for(let n=nodes.nextNode();n;n=nodes.nextNode()){
        if(n.parentElement.closest('button')||!n.textContent.trim())continue;
        const text=document.createRange();text.selectNodeContents(n);
        for(const r of text.getClientRects())if(r.width>1)tops.push(r.top);
      }
      return !tops.length||Math.max(...tops)-Math.min(...tops)>parseFloat(getComputedStyle(s).lineHeight)/2?s.innerText:'';
    }));
    assert.equal(amounts.length,4);
    assert.deepEqual(amounts.filter(Boolean),[],'keep each label with its amount');
    assert.equal(await root.locator('[data-a="spendLoan"]').count(),0);
    assert.equal(await btn('buildBudgetMove','stad:vis:city').count(),0);
    assert.match(text,/포스팅 수입의 50%/);
    if(phone){
      const hit=await move.boundingBox();
      assert.ok(hit.height>=43,'compact transfer touch target '+JSON.stringify(hit));
    }
    await fit('quote',move);
    await act(move);
    const confirm=page.locator('.cfm');
    const msg=await confirm.innerText();
    assert.match(msg,/영입 예산 잔액 376\.28억 → 348\.84억/);
    assert.match(msg,/시설 예산 잔액 27\.56억 → 55억/);
    await fit('consent');
    await act(btn('cfmNo'));
    assert.deepEqual(await state(),q.start);
    // Approval changed while the dialog was open. No payment, no transfer.
    await act(move);
    await page.evaluate(()=>team(G.user).trust=34);
    await act(btn('cfmOk'));
    assert.deepEqual(await state(),q.start);
    assert.ok(!await move.count());
    assert.match(await root.locator('.sph').innerText(),/신뢰가 35 미만/);
    await page.evaluate(()=>{team(G.user).trust=35;render();});
    await act(move);await act(btn('cfmOk'));
    const moved={...q.start,sign:34884,approved:5500,available:5500,capital:5500,moves:1};
    assert.deepEqual(await state(),moved);assert.equal(await move.count(),0);
    assert.ok(await start.isEnabled());assert.ok(await city.isEnabled());
    assert.deepEqual(await page.evaluate(()=>{const m=team(G.user).b3.cx.moves[0];return [m.from,m.to,m.amt];}),['s','x',2744]);
    await fit('ready',start);
    await act(start);
    assert.match(await confirm.innerText(),/전광판·영상 6단계 공사/);
    assert.match(await confirm.innerText(),/2036년 유지비 \+3,000만 · 예상 수입 반영 \+6,000만 · 운영 잔액 5\.22억 → 5\.52억/);
    await fit('start');
    await act(btn('cfmNo'));
    assert.deepEqual(await state(),moved);
    // Revoke the approval between quote and payment. A stale confirmation
    // must not start anything or leave a success receipt.
    await act(start);
    const seq=await page.evaluate(()=>{team(G.user).b3.cx.used++;return G.mailSeq;});
    await act(btn('cfmOk'));
    assert.deepEqual(await page.evaluate(()=>[G.mailSeq,stadOf(G.user).build.length,team(G.user).cash]),[seq,0,9586]);
    assert.ok(await start.isDisabled());
    await page.evaluate(()=>{team(G.user).b3.cx.used--;render();});
    await act(start);await act(btn('cfmOk'));
    const paid=await page.evaluate(()=>{
      A.cfmOk();
      const st=stadOf(G.user),b=st.build[0];
      return {book:readBuild(),games:[homeGames(G.user,b.done,G.cal.end).length,stadHG(G.user)],job:[b.k,b.lv,b.c,b.done-b.st,b.b3fy],mail:G.mail.filter(x=>/결재 완료.*전광판/.test(x.subj)).length};
    });
    assert.deepEqual(paid.games,[18,72]);assert.deepEqual(paid.job,['vis',6,5500,210,2036]);assert.equal(paid.mail,1);
    assert.deepEqual(paid.book,{...moved,cash:4086,funds:48918,ops:552,approved:0,available:0,capital:0,paid:5500,jobs:1});
    assert.equal(await start.count(),0);
    const project=phone?page.locator('.stad-i').filter({hasText:'전광판·영상'}):root;
    assert.match(await project.innerText(),/6단계 공사 중/);
    await fit('paid',project.locator('.note.warn,.row.between').first());
    await page.evaluate(()=>{A.go('club:fin');A.itab('fin:bud');});
    await fit('finance',page.locator('.fin-cash').first(),false);
    assert.equal(await page.locator('[data-fund="x"] strong').innerText(),'0원');
    assert.equal(await page.locator('[data-fund="o"] strong').innerText(),'5.52억');
    assert.equal(await page.locator('[data-fund="s"] strong').innerText(),'348.84억');
    assert.deepEqual(await state(),paid.book);
    if(w===1366)await extra(page,btn,act,fit);
    assert.deepEqual(errors,[]);
    console.log('PASS',w,'cafe 993: 544.48 / 27.56 / 55, transfer 27.44, one payment 55, cash 40.86');
  }finally{await ctx.close();}
}

async function extra(page,btn,act,fit){
  const result=await page.evaluate(()=>{
    const tid=G.user,t=team(tid),r=t.b3,st=stadOf(tid),checks=[];
    const ok=(x,why)=>{if(!x)throw new Error(why+' '+JSON.stringify(readBuild()));checks.push(why);};
    const mo=r.mo||0;
    const reset=(base=0)=>{
      r.mo=mo;
      t.cash=9586;t.trust=80;st.build=[];st.lv.vis=5;delete t.stadCityD;
      r.cx={d:G.day,base,used:0,net:0,moves:[]};
    };
    const project=()=>buildProject('stad','vis');
    const quote=(route='cash')=>buildMovePlan(project(),route);
    const request=(route='cash')=>A.buildBudgetMove('stad:vis:'+route);
    reset(5100);
    const original=readBuild();
    ok(quote().from==='o'&&quote().upkeep===30&&quote().amt===400,'use discretionary operations first');
    request();
    ok(UI.cfm?.doc.lines.some(x=>x.includes('운영비 잔액 5.22억 → 1.22억')),'show operations before and after');
    A.cfmNo();
    ok(JSON.stringify(readBuild())===JSON.stringify(original),'cancel leaves all three balances untouched');
    request();r.gO--;A.cfmOk();
    ok(!r.cx.net,'operations change invalidates consent');
    r.gO++;
    request();A.cfmOk();
    ok(readBuild().ops===122&&readBuild().sign===original.sign&&r.cx.net===400&&!st.build.length&&t.cash===9586,'operations transfer is not a payment');
    ok(stadOpsEstimate(project()).after===152,'new upkeep fits after transfer');
    reset(5000);
    ok(quote().from==='s'&&quote().upkeep===30,'do not exhaust the new maintenance reserve');
    reset(2749);
    ok(!project().ways.city.ok&&quote('city').amt===1,'one unit short on the club share');
    request('city');A.cfmOk();
    ok(project().ways.city.ok&&!project().ways.cash.ok&&r.cx.net===1&&t.cash===9586,'fund only the half');
    let seed=1;
    while(withRng(seed,()=>R())>=stadCityOdds(tid))seed++;
    const consult=()=>{
      A.capex('stad:vis');
      ok(UI.cfm?.doc.lines.some(x=>x.includes('구단 27.5억 · 지자체 27.5억')),'confirm only the city split');
      A.cfmOk();
    };
    A.capex('stad:vis');A.cfmNo();
    ok(!st.build.length&&!stadCityWait(tid)&&r.cx.used===0,'cancel never rolls a city decision');
    withRng(seed,consult);
    ok(st.build.length===1&&st.build[0].c===2750&&st.build[0].totalC===5500&&r.cx.used===2750&&t.cash===6836,'city pays half');
    reset(2750);
    while(withRng(seed,()=>R())<stadCityOdds(tid))seed++;
    withRng(seed,consult);
    ok(!st.build.length&&t.cash===9586&&!r.cx.used&&stadCityWait(tid)>G.day,'decline costs zero');
    r.cx.base=1200;
    ok(!project().ways.city.ok&&!quote('city')&&quote().amt>0,'during city cooldown no transfer for city');
    reset(5500);
    ok(project().ways.cash.ok&&!quote()&&!quote('city'),'exact approval');
    delete r.cx;
    ok(project().ways.cash.ok&&!quote()&&finBuildRoom().approved==null,'no authority yet');
    reset();r.cx.used=183;
    ok(quote().gap===5683,'negative balance counted');
    r.cx.used=0;
    const oldSign=r.sign,oldD=r.D,oldG=r.gS;
    r.sign=9000;r.D=1000;r.gS=30000;
    ok(quote().amt===2000&&quote().gap===5500,'single move limit');
    request();
    ok(UI.cfm?.doc.lines.some(x=>x.includes('35억')),'warn about the remaining amount');
    A.cfmOk();A.cfmOk();
    ok(r.cx.moves.length===1&&r.cx.net===2000&&quote().gap===3500,'double confirmation only moves once');
    r.sign=oldSign;r.D=oldD;r.gS=oldG;
    reset(5000);
    const unemp=G.unemp,day=G.day;
    request();G.unemp=true;A.cfmOk();
    request();
    ok(!UI.cfm&&!r.cx.net,'former GM cannot approve or reopen');
    G.unemp=unemp;
    request();G.day=G.cal.open;A.cfmOk();
    ok(!project()&&!r.cx.net&&!GUARD.stadBuild('vis'),'in season no project or stale consent');
    G.day=day;request();st.lv.vis=6;A.cfmOk();
    ok(!r.cx.net,'level change voids consent');
    reset(5000);request();r.gS--;A.cfmOk();
    ok(!r.cx.net,'signing balance changed');
    r.gS++;r.fy--;
    ok(!quote(),'expired budget');
    r.fy++;
    request('other');A.buildBudgetMove('stad:missing:cash');A.buildBudgetMove('fac:toString:cash');
    ok(!UI.cfm&&!r.cx.net,'invalid route or project');
    const oldFa=G.fa,player=domestic(tid)[0],id=player.id;
    // Old bonus-only hold → release the old salary, reserve the new salary and bonus.
    G.players[id]={...player,team:null,faFrom:tid};apDirty();
    const hold=b3Left(tid,'s')-400-499;
    G.fa={cap:2,y0:G.year-1,pool:[id],offers:{[id]:{annual:400,terms:{annual:400,bonus:hold,years:2}}}};
    ok(quote().from==='o'&&quote().amt===492&&quote().gap===500,'split only uncommitted funds if neither source is sufficient');
    r.gO-=522;
    ok(faCashHeld(tid)===hold&&b3Left(tid,'s')===499&&!quote().amt,'live FA holds cannot finance construction');
    request();
    ok(!UI.cfm&&!r.cx.net,'no transfer from committed money');
    r.gO+=522;
    G.players[id]=player;G.fa=oldFa;apDirty();
    const indie=t.indie;
    reset();t.indie=true;t.trust=10;t.cash=2749;
    ok(!project().ways.city.ok&&!quote('city')&&!quote(),'transfer cannot fix missing cash');
    t.cash=2750;
    ok(quote('city')?.amt===2750&&!quote(),'city affordable but own cash short');
    request('city');A.cfmOk();
    ok(r.cx.moves.length===1&&r.cx.moves[0].free&&t.cash===2750&&r.cx.net===2750,'independent move is free, no trust gate');
    t.indie=indie;
    reset(2400);
    G.fac.bld={};G.fac.it.indoor=1;delete t.facSpon;t.facAsk={};t.cityOb=[];
    const f=()=>buildProject('fac','indoor');
    ok(f().ways.city.ok&&!f().ways.spon.ok&&!f().ways.cash.ok,'training routes use different shares');
    const due=facOwnPart('spon',f().c);
    ok(buildMovePlan(f(),'spon').amt===due-2400,'naming-rights installment, not full sponsorship');
    t.facAsk.spon=G.day;
    ok(!buildMovePlan(f(),'spon'),'unavailable sponsor');
    delete t.facAsk.spon;
    UI.invSel='fac:indoor';A.go('club:inv');A.invSel('fac:indoor');
    return {checks:checks.length,due,cost:f().c,cash:t.cash};
  });
  const cash=btn('buildFacItem','indoor'),city=btn('facFund','indoor:city'),spon=btn('facFund','indoor:spon');
  assert.ok(await cash.isDisabled()&&await city.isEnabled()&&await spon.isDisabled());
  assert.equal(await btn('buildBudgetMove','fac:indoor:city').count(),0);
  await fit('training',cash);
  await page.evaluate(()=>{UI.ownView='rec';UI.it.mg_club_owner='rel';});
  await act(page.locator('.fvx-db .sph [data-a="go"][data-v="club:owner"]').first());
  assert.ok(await page.locator('#ownerMoveAmount').isVisible());
  assert.equal(await page.locator('#ownerMoveFrom').inputValue(),'s');
  assert.equal(await page.locator('#ownerMoveTo').inputValue(),'x');
  await fit('owner',page.locator('#ownerMoveAmount'),false);
  await page.evaluate(()=>{A.go('club:inv');A.invSel('fac:indoor');});
  await act(btn('buildBudgetMove','fac:indoor:cash'));await act(btn('cfmOk'));
  assert.ok(await cash.isEnabled()&&await spon.isEnabled());
  await act(cash);await act(btn('cfmOk'));
  assert.deepEqual(await page.evaluate(()=>[team(G.user).cash,ownerCapitalLeft(G.user),G.fac.bld.indoor?.c]),[result.cash-result.cost,0,result.cost]);
  console.log('PASS',result.checks,'boundary and stale action checks, training facility paid once');
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const w of (process.env.WIDTHS||'1366,390,320').split(',').map(Number))await check(browser,server.url,w);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
