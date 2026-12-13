/* Real controls at desktop/phone widths; synthetic career/contract/rank prerequisites. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const out=process.env.CONTACT_OUT||path.resolve(__dirname,'../artifacts/contact-coach-1122');fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const reports=[],errors=[];
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
    for(const width of [1366,390]){
      const context=await browser.newContext({viewport:{width,height:width===390?844:768}}),p=await context.newPage();
      p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());await p.goto(server.url);
      await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
      const check=(name,ok,data)=>{reports.push({width,name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+width+' '+name+' '+JSON.stringify(data));assert.ok(ok,name);};
      async function reveal(selector){
        for(let i=0;i<12&&!await p.locator(selector+':visible').count();i++){const pager=p.locator('.ws-pages [data-ws-page]');if(i>=await pager.count())break;await pager.nth(i).click();}
        assert.ok(await p.locator(selector+':visible').count(),'control visible after real workspace pagination: '+selector);
      }
      await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=G.cal.open+20;render();});
      const ids=await p.evaluate(()=>{
        const [a,b,c]=G.teams.filter(t=>t.id!==G.user).slice(0,3).map(t=>t.id);personalGMContact(a);[team(a).gm,team(b).gm]=[team(b).gm,team(a).gm];personalGMContact(b);personalState().cash=10000;saveNow();return {a,b,c,person:team(b).gm.id};
      });
      await p.reload();await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.locator('[data-a="tsCont"]').click();
      await p.evaluate(b=>{UI.personalGmTarget=b;A.tab('me');},ids.b);
      await reveal('[data-a="personalDo"][data-v="network"]');
      await p.screenshot({path:path.join(out,'contact-before-'+width+'.png')});
      const ledger0=await p.evaluate(()=>{const s=personalState();return {cash:s.cash,spent:s.spent,n:s.history.length,club:team(G.user).cash,spend:JSON.stringify(G.spend),cost:PERSONAL_ACT.network.cost};});
      await p.locator('[data-a="personalDo"][data-v="network"]:visible').click();
      const meal=await p.evaluate(b=>{const c=personalGMContact(b);const s=personalState();return {bond:c.bond,history:c.history.length,meal:c.meal,ledger:{cash:s.cash,spent:s.spent,n:s.history.length,amount:s.history[0].amount,club:team(G.user).cash,spend:JSON.stringify(G.spend)}};},ids.b);
      check('saved/reloaded contact accepts a real meal',meal.bond===33&&meal.history===1,meal);
      /* 30ca50063 changed a GM meal from 4 → 2. Keep the exact cost, balance, expense and history checks. */
      check('actual meal charges personal cost once and leaves club ledger unchanged',ledger0.cost===2&&meal.ledger.cash===ledger0.cash-2&&meal.ledger.spent===ledger0.spent+2&&meal.ledger.n===ledger0.n+1&&meal.ledger.amount===-2&&meal.ledger.club===ledger0.club&&meal.ledger.spend===ledger0.spend,{before:ledger0,after:meal.ledger});
      const moved=await p.evaluate(({b,c})=>{[team(b).gm,team(c).gm]=[team(c).gm,team(b).gm];UI.personalGmTarget=c;render();const v=personalGMContact(c);saveNow();return {bond:v.bond,history:v.history.length,meal:v.meal};},ids);
      check('second transfer preserves new bond and meal',moved.bond===33&&moved.history===1&&moved.meal===meal.meal,moved);
      await p.reload();await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.locator('[data-a="tsCont"]').click();
      const loaded=await p.evaluate(c=>{const v=personalGMContact(c);return {bond:v.bond,history:v.history.length,meal:v.meal,alias:G.personal.contacts['gm-person:'+v.person]===v,ledger:{cash:G.personal.cash,spent:G.personal.spent,n:G.personal.history.length,amount:G.personal.history[0].amount,club:team(G.user).cash,spend:JSON.stringify(G.spend)}};},ids.c);
      check('second real save/reload preserves person identity',loaded.bond===33&&loaded.history===1&&loaded.alias,loaded);
      check('two moves and real reloads never replay the meal expense',JSON.stringify(loaded.ledger)===JSON.stringify(meal.ledger),loaded.ledger);
      await p.screenshot({path:path.join(out,'contact-'+width+'.png')});
      const coach=await p.evaluate(()=>{
        for(const k of FACK.slice(0,3))G.fac.it[k]=4;G.coachX=[];const c=mkCoach('pc');c.age=64;c.dv=80;delete c.res;G.cmarket=[c];UI.coachCards=true;A.go('staff:coach');return {id:c.id};
      });
      const button=p.locator('[data-a="hireAsst"][data-v="'+coach.id+':1"]');
      check('64yo candidate has a one-year hire control',await button.count()===1&&await button.innerText()==='1년 영입');
      await reveal('[data-a="hireAsst"][data-v="'+coach.id+':1"]');
      await button.click();
      check('real assistant hire succeeds with one-year contract',await p.evaluate(id=>(G.coachX||[]).some(c=>c.id===id&&c.yrs===1)&&!G.cmarket.some(c=>c.id===id),coach.id));
      await p.screenshot({path:path.join(out,'assistant-'+width+'.png')});
      const forecast=await p.evaluate(()=>{
        const p=domestic(G.user).find(p=>!p.isP&&!isAway(p)),C=G.coach[G.user];G.day=dnum(G.year,9,15);G.ovs=[];G.mgr[G.user].ego=80;C.fm.dv=56;delete C.fm.clan;p.age=22;initPers(p);p.pers.pro=20;p.injOut=0;p.cy=Math.max(1,p.cy||0);
        const actual=effC(C.fm,G.user,'dv'),base=OVS.abl.big*(1+.08*acadLv(G.user))*1.3*trnLearn(p)*(1+((actual||50)-50)/150);p.pot=ovr(p)+6*.149/base;
        UI.it.devv='ovs';UI.it.ovsm='program';UI.ovsProgram='abl';UI.ovsDetail=true;A.go('staff:dev');return {id:p.id,want:ovsOutlookWord(ovsForecast(p,OVS.abl,actual)),wrong:ovsOutlookWord(ovsForecast(p,OVS.abl,56)),actual};
      });
      const row=p.locator('.ovs-candidates .item').filter({has:p.locator('[data-a="ovsSet"][data-v="'+forecast.id+':abl"]')});
      const text=await row.innerText();check('training center uses effective coach growth',forecast.actual===54&&text.includes(forecast.want)&&!text.includes(forecast.wrong),{...forecast,text});
      await p.evaluate(id=>A.player(id),forecast.id);
      await p.locator('[data-a="ptab"][data-v="dev"]:visible').click();
      const detail=await p.locator('.ovs-program').first().locator('dt').filter({hasText:'현재 선수 기준'}).evaluate(el=>el.nextElementSibling.textContent);
      check('individual training panel agrees with center',detail===forecast.want,{...forecast,detail});
      await p.screenshot({path:path.join(out,'forecast-'+width+'.png')});
      await p.evaluate(()=>{closeSheets();G.day=G.cal.open+20;G.ps=null;G.rsEnd=false;G.history=[];for(const t of G.teams)G.sea.rec[t.id]={w:5,l:5,t:0};A.go('club:share');});
      const rank=await p.evaluate(()=>({rank:tcData().st.rk,decoded:tcDecode(tcEncode(tcData())).st.rk,text:document.querySelector('.tcd-rec')?.textContent}));
      check('shared team card and encoded data show joint first',rank.rank===1&&rank.decoded===1&&rank.text.includes('1위'),rank);
      await p.screenshot({path:path.join(out,'rank-'+width+'.png')});
      const trade=await p.evaluate(()=>{
        const tid=G.teams.find(t=>t.id!==G.user).id,[a,b]=domestic(tid).slice(0,2),[x,c]=domestic(G.user).slice(0,2);a.name=x.name='연승우';b.name='거래상대선수';c.name='우리거래선수';const o={id:'homonym-browser',from:tid,give:[a.id,b.id],get:[c.id],exp:G.day+3};G.offers=[o];const m=mail('프런트','연승우·거래상대선수 ↔ 우리거래선수 트레이드','트레이드 제안',{kind:'트레이드'});m.oid=o.id;A.go('inbox');A.mailJump(m.id);return {id:m.id,want:[a.id,b.id,c.id],wrong:x.id};
      });
      const attached=await p.evaluate(id=>ibdPlayersIn(G.mail.find(m=>m.id===id)).map(p=>p.id),trade.id);
      check('actual inbox resolves participants by offer IDs',trade.want.every(id=>attached.includes(id))&&!attached.includes(trade.wrong),attached);
      if(width===1366){
        const links=await p.locator('.ibd-t [data-a="player"]').evaluateAll(es=>es.map(e=>+e.dataset.v));
        check('desktop attachment links exclude our homonym',trade.want.every(id=>links.includes(id))&&!links.includes(trade.wrong),links);
        await p.locator('.ibd-t [data-a="player"][data-v="'+trade.want[0]+'"]').click();
        check('attachment opens the actual trading player',await p.evaluate(id=>UI.sheet===id||UI.pid===id,trade.want[0]));
      }
      await p.screenshot({path:path.join(out,'trade-'+width+'.png')});
      check('no horizontal page overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      await context.close();
    }
    assert.deepEqual(errors,[]);console.log('Browser checks passed: '+reports.length);
  }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({reports,errors},null,2));await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
