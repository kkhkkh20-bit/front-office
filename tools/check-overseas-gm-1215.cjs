'use strict';
// Build index.html before running. Optional SHOT_DIR records the UI audit.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const path=require('node:path');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const errors=[],p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true});
  p.setDefaultTimeout(18000);
  const click=async(a,v)=>{
    const selector='[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]')+':visible';
    await p.locator(selector).first().click();await p.waitForTimeout(120);
  };
  const shot=async name=>{if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,name+'.png')});};
  const check=async(name,selector='.ovgm')=>{
    await p.locator(selector).first().waitFor({state:'visible'});
    await p.waitForTimeout(130);await shot(name);
    const info=await p.evaluate(selector=>{
      const doc=document.scrollingElement,el=document.querySelector(selector);
      const wide=[el,...el.querySelectorAll('.ovgm-panel,.ovgm-dir,.ovgm-person,.ovgm-pair,.ovgm-nav,.ui-tools,.ovgm-fixture')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.scrollWidth,x.clientWidth]);
      return {width:innerWidth,dx:doc.scrollWidth-innerWidth,dy:doc.scrollHeight-innerHeight,wide,text:el.innerText.slice(0,50)};
    },selector);
    assert.doesNotMatch(await p.locator(selector).first().innerText(),/NaN|undefined|Infinity/,name);
    console.log(name,info.width,info.text.replaceAll('\n',' '));
    assert(info.dx<=1&&(!info.dy||info.width<1100||info.dy<2)&&!info.wide.length,JSON.stringify(info));
  };
  try{
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))console.log('browser',m.text().slice(0,350));});
    await p.route('https://**/*',r=>r.abort());
    await p.goto(server.url,{timeout:120000});
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    await click('tsGo','mode');await click('smode','take');
    for(const [lg,n] of [['MLB',30],['AAA',30],['NPB',12],['CPBL',6]]){
      await click('ovgmPickLeague',lg);
      assert.equal(await p.locator('[data-a=ovgmPickClub]').count(),n);
    }
    await shot('pick');
    await click('ovgmPickClub','CPBL:2');await p.fill('#gp-name','테스트단장');
    await p.waitForFunction(()=>UI.world&&!UI.worldBusy,null,{timeout:600000});
    await shot('profile');await click('gpStart');
    await p.waitForFunction(()=>!UI.title&&!!ovgmJob(),null,{timeout:120000});
    assert.deepEqual(await p.evaluate(()=>[ovgmJob().lg,ovgmJob().c,meName(),G.teams.every(t=>!!t.gm),G.myC?.stints.length,ovgmSlot('CPBL',2).n]),['CPBL',2,'테스트단장',true,0,'테스트단장']);
    await check('new-game');
    await click('ovgmSetPolicy','CPBL:2:youth');
    assert.equal(await p.evaluate(()=>ovgmSlot('CPBL',2).policy),'youth');
    const start=await p.evaluate(()=>G.day);
    await click('adv','day');
    await p.waitForFunction(start=>G.day===start+1&&!UI.advRun,start,{timeout:60000});
    await check('day');
    const restored=await p.evaluate(()=>{
      if(!saveNow())throw Error('save rejected');
      const g=unpack(sbGet(curSlot()));
      if(!g)throw Error('unreadable overseas save');
      G=g;worldReset();migrateDraft();A.tab('home');
      return [G.day,userRole(),ovgmOwn('CPBL',2),ovgmSlot('CPBL',2).policy,slotInfoOf(g).name===ovlNm('CPBL',2)];
    });
    assert.deepEqual(restored,[start+1,'overseas',true,'youth',true]);
    await check('restored');
    for(const [width,height] of [[1366,768],[390,844],[320,680]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(330);
      await p.evaluate(()=>{closeSheets();A.tab('home');});
      await check('office-'+width);
      await p.locator('.ovgm [data-a=tab][data-v=cal]').click();
      await check('calendar-'+width,'[data-ovgm-calendar]');
      const pick=p.locator('select[data-list-action=ovgmMonth]');
      await pick.selectOption({index:2});
      await p.waitForFunction(()=>UI.ovgmWhen?.month===5);
      await check('may-'+width,'[data-ovgm-calendar]');
      await p.locator('.ovgm [data-a=tab][data-v=home]').click();
      if(width<=390){
        for(const [key,tab] of [['roster','players'],['trade','trade'],['transfer','extend'],['home','main']]){
          const nav='.bnav [data-a=tab][data-v='+key+']';
          await p.locator(nav).click();
          await p.locator('[data-ovgm-tab="'+tab+'"]').waitFor({state:'visible'});
          assert(await p.locator(nav).evaluate(x=>x.classList.contains('on')),key+' active');
        }
      }
      for(const section of ['players','trade','extend','main']){
        await click('ovgmTab',section);await check(section+'-'+width);
      }
      await click('ovlClub','CPBL:2');
      await check('club-'+width,'[data-club-view="ovs:CPBL:2"]');
      await click('ovClubTab','gm');await check('club-office-'+width);
      await click('ovgmOpen','CPBL');await check('directory-'+width);
      await click('ovgmOpen','CPBL:1');await check('other-'+width);
      await click('ovgmJoin','CPBL:1');await click('cfmNo');
      assert(await p.evaluate(()=>ovgmOwn('CPBL',2)));
    }
    await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(250);
    for(const lg of ['MLB','AAA','NPB','CPBL']){
      await p.evaluate(lg=>A.ovgmOpen(lg),lg);
      await click('ovgmOpen',lg+':0');await click('ovgmJoin',lg+':0');await click('cfmOk');
      assert(await p.evaluate(lg=>ovgmOwn(lg,0)&&Object.values(G.ovgm.clubs).flat().filter(o=>o.user).length===1,lg));
      await check('signed-'+lg);
    }
    await click('ovgmQuit','CPBL:0');await click('cfmOk');
    assert(await p.evaluate(()=>!ovgmJob()&&!ovgmSlot('CPBL',0).user));
    await click('ovgmOpen','MLB');await check('after-quit');
    await p.evaluate(()=>{
      DEMO.on=false;FO_RNG=seededRand('ovgm-browser');buildWorld({lite:true});claimTeam(6);
      ovlInit();wpsMigrate();ovsWorldStart();G.gmP={name:'김해외',age:40,y0:G.year,bg:'corp'};
      G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();
      UI.title=false;UI.ovgmWhen=null;A.ovgmOpen('MLB:0');
    });
    await click('ovgmJoin','MLB:0');await click('cfmOk');
    assert(await p.evaluate(()=>ovgmOwn('MLB',0)&&G.unemp&&G.user===6&&!!team(6).gm));
    await click('ovgmTab','players');
    const focus=await p.locator('[data-a=ovgmUse][data-v$=":focus"]').first().getAttribute('data-v');
    await click('ovgmUse',focus);
    assert(await p.evaluate(id=>Object.values(ovgmSlot('MLB',0).focus).includes(+id),focus.split(':')[2]));
    await click('ovgmUse',focus.replace(':focus',':auto'));
    for(const [tab,action] of [['call','ovgmMove'],['trade','ovgmDeal'],['extend','ovgmRenew']]){
      await click('ovgmTab',tab);await check('live-'+tab);
      assert.match(await p.locator('.ovgm-stats').first().innerText(),/ERA|OPS/);
      const key=await p.locator('[data-a='+action+']').first().getAttribute('data-v');
      const state=()=>p.evaluate(k=>JSON.stringify(k.split(':').slice(2).map(id=>{
        const e=wpsGet(+id);return [e.lg,e.c,e.ct.y,e.ct.amt];
      })),key);
      const before=await state();
      await click(action,key);await click('cfmNo');assert.equal(await state(),before);
      await click(action,key);await click('cfmOk');assert.notEqual(await state(),before);
      assert(await p.evaluate(()=>r40Count(0)<=40&&ovgmFinance('MLB',0).left>=0));
    }
    await click('ovgmTab','forty');await check('live-forty');
    const dfa=await p.locator('[data-a=ovgmFortyDo][data-v$=":dfa"]').first().getAttribute('data-v');
    await click('ovgmFortyDo',dfa);await click('cfmOk');
    assert(await p.evaluate(id=>!!wpsGet(+id).dfa,dfa.split(':')[2]));
    const target=await p.evaluate(()=>{
      const e=r40People().find(e=>e.lg==='MLB'&&e.c===1&&ovgmReady(e)&&!G.players[e.i]);
      if(!r40Dfa(e,'fixture'))throw Error('DFA setup');
      ovgmSlot('MLB',0).budget=100000;
      return e.i;
    });
    await click('ovgmFortyFilter','claim');await check('waivers');
    await click('ovgmFortyDo','MLB:0:'+target+':claim');await click('cfmOk');
    assert(await p.evaluate(id=>wpsGet(id).dfa.claims.includes(0),target));
    await click('ovgmFortyDo','MLB:0:'+target+':cancel');
    assert(await p.evaluate(id=>!wpsGet(id).dfa.claims.includes(0),target));
    await click('ovgmFortyFilter','add');
    const protect=await p.locator('[data-a=ovgmFortyDo][data-v$=":protect"]').first().getAttribute('data-v');
    await click('ovgmFortyDo',protect);await click('cfmOk');
    assert(await p.evaluate(id=>r40On40(wpsGet(+id))&&r40Count(0)<=40,protect.split(':')[2]));
    await click('ovgmTab','main');
    const opening=await p.evaluate(()=>{
      G.stops=[];advSpeedSet('0');
      return ovgmNextDay();
    });
    await click('adv','ovNext');
    await p.waitForFunction(d=>!UI.advRun&&G.day===d,opening,{timeout:60000});
    const progress=await p.evaluate(()=>{
      const v=advDayView(),j=ovgmJob(),g=ovgmRunGame(j,G.day);
      const el=document.createElement('div');el.innerHTML=apStandHtml({},v.table,v.club);
      return {own:el.querySelector('.aps-r.me .aps-n')?.textContent,rows:v.rows,expected:[[g.op,g.for,g.against]],label:v.label};
    });
    assert.equal(progress.own,'나이츠');assert.deepEqual(progress.rows,progress.expected);assert.match(progress.label,/해외 단장/);
    await check('opening');
    const fast=await p.evaluate(async()=>{
      FO_RNG=FrontOfficeCore.createSeededRandom(121516);advSpeedSet('2');
      const start=G.day;
      const seen=new Set(),results=[];
      const observer=new MutationObserver(()=>{
        const panel=document.querySelector('#adv-progress');
        if(!panel)return;
        const club=panel.querySelector('.aps-r.me .aps-n');
        if(club)seen.add(club.textContent);
        const row=panel.querySelector('.ap-results .ap-game');
        if(row)results.push(row.textContent);
      });
      observer.observe(document.body,{childList:true,subtree:true});
      const pending=A.adv('week'),worker=!!UI.advRun?.worker;
      await pending;observer.disconnect();advSpeedSet('0');
      return {worker,canWorker:navigator.deviceMemory>2,seen:[...seen],results:results.length,days:G.day-start,lg:ovgmJob()?.lg};
    });
    console.log('weekly progress',fast);
    if(fast.canWorker)assert(fast.worker,'calendar worker');
    assert.equal(fast.lg,'MLB');assert(fast.days>0&&fast.days<=7);assert.deepEqual(fast.seen,['나이츠']);assert(fast.results>0);
    await click('ovgmLeaguePage','MLB:stand');
    assert(await p.evaluate(()=>UI.tab==='overseas'&&UI.it.ovlh==='stand'));
    await shot('standings');
    await p.evaluate(()=>{
      G.day=ovgWin()[1];ovgDaily();G.day+=3;ovgDaily();G.stops=[];
      A.tab('home');
    });
    await check('live-bracket-desk');
    for(const lg of ['MLB','AAA','NPB','CPBL']){
      await p.evaluate(lg=>A.ovgmLeaguePage(lg+':ps'),lg);
      await check('bracket-'+lg,'.obr');
      const count=await p.locator('.obr-m:not(.empty)').count();
      assert.equal(count,{MLB:11,AAA:3,NPB:5,CPBL:2}[lg]);
      if(lg==='AAA'||lg==='CPBL'){
        await p.evaluate(lg=>A.ovgmLeaguePage(lg+':stand'),lg);
        await p.locator('.ovgm-rules summary').first().click();
        await check('split-'+lg,'.ovgm-grid');
      }
    }
    await p.evaluate(()=>{
      G.day=dnum(G.year,11,3);ovgDaily();ovlSeasonEnd();wpsSeasonEnd();r40Winter();
      G.stops=[];G.day+=3;ovgmDaily();G.ovgm.clubs.MLB[0].budget=100000;
      A.tab('home');
    });
    await check('winter');
    await p.locator('.ovgm [data-a=tab][data-v=cal]').click();
    await p.locator('select[data-list-action=ovgmCalendarYear]').selectOption({index:1});
    await p.waitForFunction(()=>UI.ovgmSeasonPick?.y===G.year);
    await check('archived-scores','[data-ovgm-calendar]');
    assert(await p.locator('.ovgm-fixture b.num').count()>0);
    await p.locator('.ovgm [data-a=tab][data-v=home]').click();
    await p.locator('.ovgm [data-a=tab][data-v=me]').click();
    await check('career','.ovgm-panel');
    assert.match(await p.locator('.ovgm-panel').first().innerText(),/1시즌.*포스트시즌/);
    await p.locator('.ovgm-panel [data-a=tab][data-v=home]').click();
    await click('ovgmTab','winter');await check('market');
    const bid=await p.locator('[data-a=ovgmBid][data-v$=":130"]').first().getAttribute('data-v');
    await click('ovgmBid',bid);await click('cfmOk');
    assert(await p.evaluate(()=>{
      const held=ovgmFinance('MLB',0).reserved;
      if(!held||!saveNow())return false;
      G=unpack(sbGet(curSlot()));worldReset();migrateDraft();A.ovgmTask('winter');
      return ovgmOwn('MLB',0)&&G.ovl.MLB.h[0].scores.length===162&&ovgmFinance('MLB',0).reserved===held;
    }));
    await click('ovgmWinterFilter','mine');
    await check('offer');
    await click('ovgmBid',bid.slice(0,bid.lastIndexOf(':'))+':0');
    assert.equal(await p.evaluate(()=>ovgmFinance('MLB',0).reserved),0);
    for(const [width,height] of [[390,844],[320,680]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(330);
      await click('ovgmWinterFilter','all');
      for(const tab of ['winter','forty','main']){
        await click('ovgmTab',tab);
        assert.equal(await p.locator('[data-ovgm-tab]').first().getAttribute('data-ovgm-tab'),tab);
        if(tab==='forty')await click('ovgmFortyFilter','on');
        await check('post-'+tab+'-'+width);
      }
      await click('ovgmTab','winter');
    }
    await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(330);
    await p.evaluate(()=>{
      jobOffer(3,true,{sal:500,yrs:2});G.stops=[];
      A.tab('home');
    });
    await click('jobYes');await click('cfmNo');
    assert(await p.evaluate(()=>ovgmOwn('MLB',0)));
    await click('jobYes');await click('cfmOk');
    assert(await p.evaluate(()=>G.user===3&&userRole()==='pro'&&!ovgmJob()&&!ovgmSlot('MLB',0).user&&G.ovgm.history[0].reason==='국내 복귀'));
    await shot('domestic-return');
    assert.deepEqual(errors,[]);
    console.log('PASS overseas GM appointment, saves, desks, transactions, 40-man, waivers, playoffs and winter offers');
  }catch(e){await shot('failed');console.log(await p.evaluate(()=>[UI.sstep,UI.tab,document.body.innerText.slice(0,630)]));throw e;}
  finally{await b.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
