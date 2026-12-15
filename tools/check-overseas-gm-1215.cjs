'use strict';
// Build index.html or pass a packaged build via SITE_DIR.
// Optional SHOT_DIR records the UI audit.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const path=require('node:path');
(async()=>{
  const split=process.env.SITE_DIR;
  const server=split?await startSiteServer(path.resolve(split)):await startHtmlServer(path.resolve(__dirname,'../index.html'));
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
      const wide=[el,...el.querySelectorAll('.ovgm-panel,.ovgm-dir,.ovgm-person,.ovgm-pair,.ovgm-nav,.ui-tools,.ovgm-fixture,.ovgm-depth,.ovgm-tactics,.ovgm-choice')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.scrollWidth,x.clientWidth]);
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
    if(split)await openSiteGame(p,server.url);
    else{
      await p.goto(server.url,{timeout:120000});
      await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    }
    await click('tsGo','mode');await click('smode','take');
    assert.deepEqual(await p.locator('[data-a=ovgmPickLeague]').evaluateAll(arr=>arr.map(el=>el.dataset.v)),['','MLB','AAA','NPB','CPBL']);
    for(const [width,height] of [[390,844],[320,680],[1366,768]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(300);
      for(const [lg,n,date] of [['MLB',30,'7월 12일'],['AAA',30,'7월 12일'],['NPB',12,'10월 넷째 목요일'],['CPBL',6,'6월 30일']]){
        await click('ovgmPickLeague',lg);
        assert.equal(await p.locator('[data-a=ovgmPickClub]').count(),n);
        const text=await p.locator('#app').innerText();
        assert(text.includes('신인 드래프트 · '+date+' · '+(n===30?20:6)+'라운드'),lg+' draft date');
        assert(text.includes('해외 리그의 경기 일정'));
        if(lg==='AAA')assert(text.includes('상위 구단과 지명권을 공유'));
        assert(await p.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth+1),lg+' picker '+width);
        if(width!==1366)await shot('pick-'+lg+'-'+width);
      }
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
    const name=await p.evaluate(()=>{A.toTitle();return ovlNm('CPBL',2);});
    await p.locator('[data-a=tsCont]').first().waitFor({state:'visible'});
    assert(await p.evaluate(()=>slotIsLive(curSlot(),meta())));
    assert((await p.locator('[data-a=tsCont]').first().innerText()).includes(name));
    await shot('resume');
    await click('tsCont');
    await check('continued');
    assert(await p.evaluate(()=>ovgmOwn('CPBL',2)));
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
      for(const section of ['players','lineup','tactics','staff','draft','trade','extend','main']){
        await click('ovgmTab',section);await check(section+'-'+width);
      }
      await click('ovlClub','CPBL:2');
      await check('club-'+width,'[data-club-view="ovs:CPBL:2"]');
      const home=await p.locator('[data-club-view="ovs:CPBL:2"]').innerText();
      assert.match(home,/계약 만료 예정/);
      assert.doesNotMatch(home,/한국행 관심/);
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
    await checkManagement(p,click,check);
    assert.deepEqual(errors,[]);
    console.log('PASS overseas GM appointment, saves, desks, transactions, 40-man, waivers, playoffs and winter offers');
  }catch(e){await shot('failed');console.log(await p.evaluate(()=>[UI.sstep,UI.tab,document.body.innerText.slice(0,630)]));throw e;}
  finally{await b.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

async function checkManagement(p,click,check){
  // A fresh spring save isolates operations from the contract and waiver fixtures.
  const initClub=async lg=>p.evaluate(lg=>{
    closeSheets();DEMO.on=false;FO_RNG=FrontOfficeCore.createSeededRandom(121516);
    buildWorld({lite:true});claimTeam(6);ovlInit();wpsMigrate();ovsWorldStart();
    G.gmP={name:'김해외',age:40,y0:G.year,bg:'corp'};G.startY=G.year;
    G.day=ovgWin()[0]-1;ovgDaily();G.stops=[];
    const c=lg==='AAA'?ovgmDraft(lg).first.find(k=>ovgmWinterRoom(lg,k).room>0):0;
    const err=ovgmTake(lg,c);if(err)throw Error(err);
    UI.title=false;UI.ovgmRole='mgr';UI.ovgmDTab=null;UI.ovgmDFilter='all';A.tab('home');
    return c;
  },lg);
  const firstValue=async sel=>p.locator(sel).first().getAttribute('data-v');
  const choose=async(sel,value)=>{
    await p.locator(sel).first().selectOption(value);await p.waitForTimeout(160);
  };
  const confirmed=async(action,value)=>{
    await click(action,value);await click('cfmOk');
  };
  await initClub('MLB');
  await click('ovlClub','MLB:0');await click('ovClubTab','roster');
  await check('current-roster','.ov-club-card');
  assert.match(await p.locator('.ov-roster-table thead').innerText(),/잔여 계약/);
  assert.equal(await p.locator('select[data-list-action=ovClubWill]').count(),0);
  await click('ovClubKind','all');
  for(const name of ['eligible','expiring']){
    await choose('select[data-list-action=ovClubDeal]',name);
    const valid=await p.evaluate(name=>{
      const rows=[...document.querySelectorAll('.ov-roster-table [data-ov-player]')].map(el=>el.dataset.ovPlayer).sort();
      const expected=ovClubPlayers('MLB',0,G.year).filter(p=>ovClubRosterPerson(p,G.year)[name]).map(p=>String(p.id)).sort();
      return rows.length>0&&JSON.stringify(rows)===JSON.stringify(expected);
    },name);
    assert(valid,name+' contract filter');
  }
  await p.evaluate(()=>A.tab('home'));
  for(const tab of ['lineup','tactics','draft','call','forty','staff']){
    const side=p.locator('.fmside [data-a=ovgmTask][data-v='+tab+']');
    await side.click();await p.waitForTimeout(150);
    assert(await side.evaluate(el=>el.getAttribute('aria-current')==='page'));
    assert.equal(await p.locator('.fmside [aria-current=page]').count(),1);
    assert.equal(await p.evaluate(()=>UI.ovgmTab),tab);
  }
  await check('hire-market');
  const photos=await p.evaluate(()=>{
    const saved=JSON.stringify(G);
    const slot=(lg,c,r,x)=>{
      const face=portraitForeignStaff(lg,c,r,x,(G.fob||[]).find(f=>f.i===x.fo));
      if(benchClubAsian(lg)?!FACE7.coach.ids[face.slot]:!WORLD_COACH_PHOTOS.ids[face.worldSlot])throw Error([lg,c,r,x.id].join('/'));
      return face.slot??face.worldSlot;
    };
    let checked=0;
    for(const lg of OVGM_LEAGUES)for(let c=0;c<OVL_C[lg].length;c++){
      for(const r of OVGM_ROLE_KEYS){
        slot(lg,c,r,ovgmCoach(lg,c,r));
        const faces=ovgmCoachMarket(lg,c,r).map(p=>slot(lg,c,r,p));
        if(new Set(faces).size!==faces.length)throw Error('duplicate market portrait '+[lg,c,r]);
        checked++;
      }
    }
    return [checked,saved===JSON.stringify(G)];
  });
  assert.deepEqual(photos,[780,true]);
  const managerPhoto=id=>p.evaluate(id=>{
    const person=id?ovgmCoachMarket('MLB',0,'mgr').find(p=>p.id===id):ovgmCoach('MLB',0,'mgr');
    return portraitForeignStaff('MLB',0,'mgr',person).worldSlot;
  },id);
  const mgr=()=>p.evaluate(()=>ovgmCoach('MLB',0,'mgr').id);
  const from=await mgr();
  await choose('select[data-list-action=ovgmYears]','3');
  const sign=await firstValue('.ovgm-candidates [data-a=ovgmCoachContract][data-v*=":job-"]');
  const face=await managerPhoto(sign.split(':')[3]);
  await click('ovgmCoachContract',sign);await click('cfmNo');assert.equal(await mgr(),from);
  await confirmed('ovgmCoachContract',sign);assert.equal(await mgr(),sign.split(':')[3]);
  assert(await p.evaluate(()=>ovgmCoach('MLB',0,'mgr').end===G.year+2));
  assert.equal(await managerPhoto(),face);
  await click('ovgmRole','bp');await check('bullpen-coach');
  const release=await firstValue('[data-a=ovgmCoachContract][data-v*=":release:"]');
  await confirmed('ovgmCoachContract',release);
  assert(await p.evaluate(()=>ovgmCoach('MLB',0,'bp').acting));
  const replace=await firstValue('[data-a=ovgmCoachContract][data-v*=":job-"]');
  await confirmed('ovgmCoachContract',replace);
  assert(await p.evaluate(()=>!ovgmCoach('MLB',0,'bp').acting&&ovgmSlot('MLB',0).fees.amt>0));
  await click('ovgmTab','tactics');await click('ovgmTactic','MLB:0:preset:small');
  await choose('select[aria-label="선발 교체"]','MLB:0:hook:deep');
  assert(await p.evaluate(()=>ovgmTac('MLB',0).hook==='deep'&&ovgmTac('MLB',0).steal==='often'));
  await check('small-ball');
  await click('ovgmTab','lineup');
  for(const [k,label] of [['bat','1번 타자'],['sp','1선발'],['cl','마무리']]){
    const sel='select[aria-label="'+label+'"]';
    const value=await p.locator(sel+' option').last().getAttribute('value');
    await choose(sel,value);
    const state=await p.evaluate(k=>{
      const t=ovgmExpectedField('MLB',0);
      return [ovgmSlot('MLB',0).depth?.[k]?.[0],(k==='bat'?t.bat[0]:k==='sp'?t.sp:t.arms[2]).id];
    },k);
    const id=+value.split(':').at(-1);assert.deepEqual(state,[id,id]);
  }
  await check('custom-order');await confirmed('ovgmDepthReset','MLB:0');
  assert(await p.evaluate(()=>!ovgmSlot('MLB',0).depth));
  await click('ovgmTab','draft');await check('scouting');
  const watched=await firstValue('[data-a=ovgmWatch]');
  await click('ovgmWatch',watched);
  await choose('[data-list-action=ovgmDFilter]','watch');
  assert.equal(await p.locator('[data-a=ovgmWatch]').count(),1);
  assert.equal(await firstValue('[data-a=ovgmWatch]'),watched);
  await click('ovgmDTab','all');await choose('[data-list-action=ovgmDRound]','3');
  assert.equal(await p.locator('.ovgm-dir').count(),30);
  await check('draft-order');
  await click('ovgmTab','trade');
  const proposal=await p.evaluate(()=>{
    const opts=ovgmTradeOptions('MLB',0);
    for(const f of opts){
      const s=opts.find(t=>t.b.c===f.b.c&&t.a.i!==f.a.i&&t.b.i!==f.b.i&&
        !ovgmTradeQuote('MLB',0,t.b.c,[f.a.i,t.a.i],[f.b.i,t.b.i]).why);
      if(s)return {give:[f.a.i,s.a.i],get:[f.b.i,s.b.i],other:f.b.c};
    }
  });
  assert(proposal);
  await click('ovgmTrading','custom');
  const tradeKey='MLB:0:'+proposal.other;
  await choose('select[data-list-action=ovgmTradeOther]',tradeKey);
  for(const [kind,label] of [['give','보내는 선수'],['get','받는 선수']]){
    for(const [i,id] of proposal[kind].entries())await choose('select[aria-label="'+label+' '+(i+1)+'"]',tradeKey+':'+kind+':'+i+':'+id);
  }
  await check('trade-package');
  await click('ovlPlayer',proposal.get[0]);await check('trade-profile','.ov-player-card');
  const scout=await p.locator('.ov-player-card .ov-scout').innerText();
  assert.match(scout,/스카우트 보고/);assert.match(scout,/파악도/);
  assert.doesNotMatch(await p.locator('.ov-player-card').innerText(),/한국행 의향|국내 이적 문의|영입 문의/);
  await click('ovgmCardTask','MLB:0:'+proposal.get[0]+':trade');
  assert.deepEqual(await p.evaluate(()=>ovgmTradeDraft('MLB',0)),{lg:'MLB',c:0,other:proposal.other,give:proposal.give,get:[proposal.get[0]]});
  await choose('select[aria-label="받는 선수 2"]',tradeKey+':get:1:'+proposal.get[1]);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(350);
  await check('trade-package-phone');
  const packet=await firstValue('[data-a=ovgmTradeSubmit]');
  assert(packet);await click('ovgmTradeSubmit',packet);await click('cfmNo');
  assert(await p.evaluate(q=>q.give.every(id=>wpsGet(id).c===0),proposal));
  await confirmed('ovgmTradeSubmit',packet);
  assert(await p.evaluate(q=>q.get.every(id=>wpsGet(id).c===0)&&q.give.every(id=>wpsGet(id).c===q.other),proposal));
  await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(350);
  await p.evaluate(()=>A.ovlWorld('MLB'));
  await check('world-players','.wpc-l');
  assert.match(await p.locator('.ovs-side').innerText(),/스카우트 보고/);
  assert.doesNotMatch(await p.locator('.wpc-l').innerText(),/관찰 중/);
  assert.equal(await p.locator('.wpc-l [data-a=ovwT]').count(),0);
  await p.evaluate(()=>A.ovlWorld('NPB'));
  assert.match(await p.locator('.ovs-side').innerText(),/공개 기록만/);
  await click('ovlPlayer');await check('public-profile','.ov-player-card');
  assert.match(await p.locator('.ov-player-card .ov-scout').innerText(),/공개 기록만/);
  assert.equal(await p.locator('.ov-player-card [data-a=ovgmCardTask]').count(),0);
  await p.evaluate(()=>closeSheets());
  await p.evaluate(()=>{G.day=dnum(G.year,5,3);ovgmTradeInvite('MLB',0,ovgmSlot('MLB',0));A.ovgmTask('trade');});
  await check('incoming');
  assert(await p.evaluate(()=>tabAlert('trade')));
  const reply=await firstValue('[data-a=ovgmReplyTrade][data-v$=":no"]');
  assert(reply);await confirmed('ovgmReplyTrade',reply);
  assert(await p.evaluate(()=>!ovgmSlot('MLB',0).incoming&&!tabAlert('trade')));
  for(const lg of ['MLB','AAA','NPB','CPBL']){
    if(lg!=='MLB')await initClub(lg);
    const width=lg==='AAA'?390:lg==='CPBL'?320:1366;
    await p.setViewportSize({width,height:width<450?840:768});await p.waitForTimeout(280);
    const start=await p.evaluate(lg=>{
      const d=ovgmDraft(lg);G.day=d.day-1;ovgDaily();G.stops=[];G.offers=[];G.res=null;
      G.cfg={...G.cfg,advEssential:true};UI.mail=null;A.tab('home');
      advSpeedSet(lg==='MLB'?'2':'0');
      return d.day;
    },lg);
    const info=await p.evaluate(async()=>{
      const r=A.adv('week'),worker=!!UI.advRun?.worker;await r;
      const d=ovgmDraftDue();
      return [G.day,!!d,UI.ovgmTab,worker,navigator.deviceMemory>2,blocker()];
    });
    console.log(lg,'draft stop',info);
    assert.deepEqual(info.slice(0,3),[start,true,'draft']);
    if(info[4]&&lg==='MLB')assert(info[3]);
    await check('draft-due-'+lg);
    if(width<450)assert(await p.evaluate(()=>{
      const j=ovgmJob(),r=ovlTeamRec(j.lg,j.c,G.year);
      const el=document.querySelector('.sumst[data-a=ovgmLeaguePage]');
      return el&&el.querySelector('.ss-rec').textContent===ovgmRecord(r)&&el.querySelector('.ss-rk').textContent===r.rk+'위';
    }));
    if(lg==='MLB'){
      const loaded=await p.evaluate(()=>{
        const token=ovgmDraftToken(ovgmDraftDue());
        if(!saveNow())throw Error('save pending');
        G=unpack(sbGet(curSlot()));worldReset();migrateDraft();A.tab('home');
        return token===ovgmDraftToken(ovgmDraftDue())&&!!ovgmSlot('MLB',0).crew.mgr;
      });
      assert(loaded);
      assert.equal(await managerPhoto(),face);
      await click('ovgmTab','draft');
    }
    const manual=await firstValue('[data-a=ovgmPickAmateur]:not([data-v*=":-"])');
    assert(manual);await confirmed('ovgmPickAmateur',manual);
    assert(await p.evaluate(key=>{
      const d=ovgmDraftDue(),j=ovgmJob(),x=+key.split(':').at(-1);
      return d.picks.some(p=>p.x===x&&p.c===j.c&&p.manual)||d.lots?.some(l=>l.x===x&&l.clubs.includes(j.c));
    },manual));
    const rest=await firstValue('[data-a=ovgmPickAmateur][data-v$=":-2"]');
    await confirmed('ovgmPickAmateur',rest);await check('draft-end-'+lg);
    assert(await p.evaluate(lg=>ovgmDraft(lg).done&&!ovgmDraftDue(),lg));
    const pin=await firstValue('[data-a=ovgmPriority]');
    await click('ovgmPriority',pin);
    assert(await p.evaluate(lg=>ovgmProspects(lg,ovgmJob().c)[0].pick.first,lg));
    if(lg==='AAA'){
      const join=await firstValue('[data-a=ovgmEnroll]');
      await confirmed('ovgmEnroll',join);
      assert(await p.evaluate(v=>{
        const pick=ovgmDraft('MLB').picks.find(p=>p.x===+v.split(':')[3]);
        return wpsGet(pick.id).ct.mi&&wpsGet(pick.id).lg==='AAA';
      },join));
    }
    await click('ovgmDTab','mine');await check('chosen-'+lg);
    if(lg==='AAA'){
      const id=await firstValue('.ovgm-dir [data-a=ovlPlayer]');
      assert(id);await click('ovlPlayer',id);await check('rookie-profile','.ov-player-card');
      assert.match(await p.locator('.ov-player-card .ov-ctc').innerText(),/신인 지명/);
      const club=await p.evaluate(()=>ovgmJob().c);
      await click('ovgmCardTask','AAA:'+club+':'+id+':players');
      await check('rookie-roster');
      assert(await p.evaluate(()=>UI.ovgmTab==='players'));
    }
    await p.evaluate(()=>{advSpeedSet('0');G.stops=[];A.tab('home');});
    const unread=await p.evaluate(()=>ibNeedList().map(m=>m.subj));
    assert(!unread.includes('신인 드래프트 지명 차례입니다'),'stale draft prompt');
    const goDay=async()=>{
      if(!await p.locator('.advday').first().isVisible())await p.locator('.advdrop').first().click();
      await click('adv','day');
    };
    if(unread.length){
      await goDay();assert(await p.evaluate(()=>UI.tab==='inbox'&&G.day===ovgmDraft(ovgmJob().lg).day));
      await p.waitForTimeout(520);
    }
    await goDay();
    await p.waitForFunction(start=>!UI.advRun&&G.day===start+1,start,{timeout:30000});
  }
  console.log('PASS coached lineups, tactics, draft stop, save, selections, delegate, rookie and resume');
}
