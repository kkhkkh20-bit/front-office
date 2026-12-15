/* Run after build.sh and the engine build. --site checks split image URLs.
   --webgl also checks the actual textures, beyond the 2D fallback. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const root=path.resolve(__dirname,'..'),site=process.argv.includes('--site'),gl=process.argv.includes('--webgl');
const fixtures=new Function(fs.readFileSync(path.join(root,'dist/engine.js'),'utf8')+String.raw`
  DEMO.on=false;
  withRng(112407,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
  G.day=G.cal.camp-2;G.camp=null;G.campA=null;G.scp=null;
  G.tut={done:true,step:99};G.medSet=true;
  const orig=JSON.stringify(G),f={};
  for(const t of G.teams){
    const P=sprcPlan(t.id);P.s1='tw';P.s2='home';P.int='norm';P.pgN=4;
  }
  G.day=G.cal.camp;withRng(112408,()=>{campStart({squads:true});sprcCampStart();});
  const d=KD(2,9);
  for(const t of G.teams){const P=G.scp.t[t.id];P.pg=[{d,k:'kr2'}];P.pgR=[];}
  G.day=d-1;G.stops=[];G.res=null;f.firstUpcoming=JSON.stringify(G);
  G.day=d;campAttendanceDay(d);sprcSquadPracticeDay(d);f.camp=JSON.stringify(G);
  // A domestic opponent can be the designated home team at a neutral camp.
  // Replaying a ball off the wall must not give that club a new stadium.
  const opponent=1;
  for(const id of [G.user,opponent])
    G.scp.t[id].pg.push({d:d+1,k:'kbo',tid:id===G.user?opponent:G.user});
  G.day=d+1;campAttendanceDay(G.day);sprcSquadPracticeDay(G.day);
  delete G.teams[opponent].stad;
  f.domestic=JSON.stringify(G);
  G=JSON.parse(orig);worldReset();
  withRng(5568,()=>{
    const e=NT_EV.ag;G.day=KD(...e.ann);ntAnnounce('ag');
    const N=G.nt;G.day=KD(...e.from);ntTourInit(N);
    const T=N.tour;G.day=Math.min(...T.games.map(g=>g.d))-1;
    G.stops=[];G.res=null;f.ntUpcoming=JSON.stringify(G);
    for(let d=G.day+1;d<=KD(...e.res)&&!T.done;d++){G.day=d;ntTourDay(N,d);}
    f.nt=JSON.stringify(G);
  });
  return f;
`)();

async function load(page,group,upcoming=false,fixture=null){
  const field=fixture||(upcoming?group+'Upcoming':group==='nt'?'nt':'camp');
  await page.evaluate(({data,group,gl})=>{
    closeSheets();
    G=JSON.parse(data);worldReset();uiSaveSync();DEMO.on=false;
    globalThis.__FO3D_DEBUG=gl;localStorage.setItem('fo_snd','0');
    UI.title=false;UI.trimHidden=true;UI.workspacePages={};UI.sprcGroup=group;
    UI.sprcFutStats='games';UI.sprcSites={};UI.sprcFutSites={};
    UI.it||={};UI.it.ntv='tour';UI.ntTab='sch';UI.ntKrOnly=true;
    UI.ntBoxN=UI.ntNatC=UI.ntCardId=null;UI._pendAck=null;
    A.go(group==='nt'?'league:nt':'staff:sc');
  },{data:fixtures[field],group,gl});
  const button=page.locator('[data-a=specialWatch]:visible').first();
  if(!await button.count()){
    const tabs=page.locator('.ws-page:visible').filter({hasText:/스프링캠프|연습경기|대회/});
    for(const tab of await tabs.all()){
      await tab.click();if(await button.count())break;
    }
  }
  await button.waitFor();
  return button;
}
async function fits(page,what){
  const m=await page.evaluate(()=>{
    const root=document.documentElement;
    const wide=[...document.querySelectorAll('.sw-play,.sw-actions button')].some(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+2);
    const split=[...document.querySelectorAll('.sw-pair .sw-vs,.sw-pair .sw-score')].some(el=>{
      const range=document.createRange();range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size>1;
    });
    return {w:root.scrollWidth-innerWidth,h:root.scrollHeight-innerHeight,wide,split};
  });
  assert(m.w<=2&&!m.wide&&!m.split&&(!m.h||page.viewportSize().width<960||m.h<=2),what+': '+JSON.stringify(m));
}
async function open(page,b,upcoming=false){
  // The list can repaint as portraits load. Locator.click scrolls and
  // re-resolves the button through that repaint.
  await b.waitFor({state:'visible'});
  const key=await b.getAttribute('data-v');
  const q=await page.evaluate(key=>{
    const q=specialFind(key);
    window.originalWorld=JSON.stringify(G);
    return {day:q.day,before:G.day,ahead:!!q.ahead};
  },key);
  assert.equal(q.ahead,upcoming);
  assert.equal(await b.innerText(),upcoming?'관람':'다시보기');
  await fits(page,key);
  await b.click();
  if(upcoming){
    const approve=page.locator('#cfm [data-a=cfmOk]');
    assert.match(await approve.innerText(),/진행 후 관람/);
    const no=page.locator('#cfm [data-a=cfmNo]'),review=(await no.innerText()).includes('확인하러 가기');
    await no.click();
    const canceled=await page.evaluate(()=>{
      const prior=JSON.parse(window.originalWorld);
      return {busy:!!(UI.cast||UI.advRun),changes:Object.keys({...prior,...G}).filter(k=>JSON.stringify(prior[k])!==JSON.stringify(G[k]))};
    });
    if(review){
      assert(!canceled.busy);
      assert.equal(await page.evaluate(()=>G.day),q.before);
      assert(await page.evaluate(()=>UI.tab==='inbox'||UI.tab==='home'||!!UI.mail));
      b=await load(page,key.split(':')[0],true);
    }else assert.deepEqual(canceled,{busy:false,changes:[]});
    await b.click();await approve.click();
  }
  await page.waitForFunction(key=>UI.cast?.special===key,key);
  const state=await page.evaluate(()=>{
    const c=UI.cast,g=G.games[c.g],m=specialFind(c.special),rec=specialGameRead(m.watch);
    return {day:G.day,mode:c.mode,valid:!!rec&&g.as===rec.as&&g.hs===rec.hs&&g.pbp.length===rec.pbp.length,
      loan:SPECIAL_CAST.loans.every(([obj,k])=>!Object.prototype.propertyIsEnumerable.call(obj,k)),
      clean:window.originalWorld===JSON.stringify(G),current:specialReady(m)};
  });
  assert.equal(state.day,upcoming?q.day:q.before);
  assert(state.current&&state.valid&&state.loan&&(upcoming||state.clean),JSON.stringify(state));
  assert.equal(state.mode,'hl');
  if(gl)await page.waitForFunction(()=>c3DActive()||!UI.cast?.pre,null,{timeout:80000});
  await page.evaluate(()=>{if(UI.cast.pre)A.castPlay();castJump(0,false);});
  await fits(page,'중계 '+key);
  return key;
}

async function flags(page){
  const flags=await page.evaluate(async()=>{
    const countries=Object.keys(NTN),iso=new Set();
    for(const country of countries){
      const code=FO_NATIONS.get(ntNm(country)),img=new Image();
      img.src=specialClub({country}).logo.img;
      await img.decode();
      if(img.naturalWidth!==192||img.naturalHeight!==144||img.getAttribute('src')!==NT_FLAGS[code])throw Error(country);
      iso.add(code);
    }
    const g=G.games.special,teams=[g.away,g.home],badges=[...document.querySelectorAll('.match-dashboard img.badge')];
    const figures=[...document.querySelectorAll('#cs-diamond .cc:not(.gone)')];
    const caps=figures.length>=10&&figures.every(el=>{
      const flag=el.querySelector('.map-cap-flag'),side=g.special.players[el.dataset.v]?.side;
      if(!flag||!side||flag.getAttribute('href')!==G.teams[g.box[side].tid].logo.img)return false;
      // Feet and stance can be mirrored. Flags must read left to right.
      const pose=flag.closest('.map-player').transform.baseVal.getItem(0).matrix;
      return pose.a*flag.transform.baseVal.getItem(1).matrix.a===1;
    });
    return {n:countries.length,distinct:iso.size,caps,hasFlags:teams.every(tid=>{
      const kit=kitForKey(tid),src=G.teams[tid].logo.img;
      return kit.upload&&kit.mark===src&&kitMark(kit)?.getAttribute('src')===src&&castTeamArt(tid).crest===src&&castTeamArt(tid).capMark===src&&badges.some(x=>x.getAttribute('src')===src);
    })};
  });
  assert.deepEqual(flags,{n:25,distinct:24,caps:true,hasFlags:true});
  if(gl)await page.waitForFunction(()=>{
    const s=globalThis.__s,g=G.games.special;
    return c3DActive()&&s?.renderer.info.render.frame>3&&[g.home,g.away].every(t=>s.clubArt?.get(t)?.badge?.image?.naturalWidth===192&&s.clubArt.get(t).cap?.image?.naturalWidth===192);
  },null,{timeout:80000});
}
async function close(page,clean=true){
  await page.evaluate(()=>A.castExit());
  await page.waitForFunction(()=>!UI.cast&&!UI.castRet);
  const status=await page.evaluate(()=>{
    const prior=JSON.parse(window.originalWorld);
    return {loans:SPECIAL_CAST.loans.length,game:!!G.games.special,borrowed:Object.getOwnPropertyNames(G.teams).some(k=>k.startsWith('watch-')),
      changes:Object.keys({...prior,...G}).filter(k=>JSON.stringify(prior[k])!==JSON.stringify(G[k]))};
  });
  assert(!status.loans&&!status.game&&!status.borrowed);
  if(clean)assert.deepEqual(status.changes,[]);
}
async function controls(page){
  const mode=page.locator('.cs-mode button[data-v=all]:visible').first();
  if(await mode.count())await mode.click();
  else await page.evaluate(()=>A.castMode('all'));
  const st=await page.evaluate(()=>{
    const c=UI.cast,g=G.games[c.g],s=castDashboardSnapshot(g,0);
    const id=g.pbp[0][1];
    A.castPlayer(String(id));
    return {mode:c.mode,name:g.special.players[id].name,scores:[s.state.sa,s.state.sh]};
  });
  assert.equal(st.mode,'all');
  assert.deepEqual(st.scores,[0,0]);
  assert((await page.locator('dialog.sw-person').innerText()).includes(st.name));
  await page.keyboard.press('Escape');
  await page.locator('dialog.sw-person').waitFor({state:'detached'});
  assert(await page.evaluate(()=>!!UI.cast?.special));
  await page.evaluate(()=>{A.castMode('key');A.castBox();});
  assert.deepEqual(await page.evaluate(()=>[UI.cast.mode,UI.cast.view]),['key','data']);
  await fits(page,'박스스코어');
  const result=await page.evaluate(()=>{
    A.castView('field');const g=G.games.special;castJump(g.pbp.length,false);
    const s=castDashboardSnapshot(g,g.pbp.length);
    return {score:[s.state.sa,s.state.sh],official:[g.as,g.hs],finished:s.finished};
  });
  assert(result.finished);
  assert.deepEqual(result.score,result.official);
  await page.locator('.cs-result').waitFor();
  await fits(page,'종료');
  const board=page.locator('.cs-result .pgb');
  assert.equal(await board.count(),1);
  assert.equal(await board.locator('[data-a=player]').count(),0);
  assert(!/시즌 \d+호/.test(await board.innerText()));
  const decision=board.locator('[data-a=castPlayer]').first();
  if(result.score[0]!==result.score[1]){
    const id=+(await decision.getAttribute('data-v'));
    await decision.click();
    const name=await page.evaluate(id=>G.games.special.special.players[id].name,id);
    assert((await page.locator('dialog.sw-person').innerText()).includes(name));
    await page.keyboard.press('Escape');
    await page.locator('dialog.sw-person').waitFor({state:'detached'});
    assert(await page.evaluate(()=>UI.cast?.special&&!UI.cast.play));
  }
  await page.evaluate(()=>A.castReplay());
  assert(await page.evaluate(()=>UI.cast.recap.edit.scenes.length>0));
}
async function onField(page){
  await page.waitForFunction(()=>{
    const c=UI.cast,g=G.games.special,s=globalThis.__s;
    if(c?.pre||!s?.ready||!c3DActive()||s.renderer.info.render.frame<4)return false;
    const players=Match3D.info(true).players,row=g.pbp[0];
    return [row[1],row[2]].every(id=>players.some(p=>p.visible&&p.id===id&&p.actualClip))&&players.filter(p=>p.visible).length>=10;
  },null,{timeout:65000,polling:240}).catch(async e=>{
    console.error('field',await page.evaluate(()=>{
      const s=globalThis.__s,g=G.games.special;
      return {pre:UI.cast?.pre,k:UI.cast?.k,first:g?.pbp?.[0]?.slice(0,4),ready:s?.ready,frames:s?.renderer.info.render.frame,
        state:s?.host?.dataset.state,targets:s?.desired?.targets?.map(t=>t.k),actors:Match3D.info(true)?.players?.map(p=>[p.id,p.role,p.visible,p.actualClip]),
        cards:[...document.querySelectorAll('#cs-diamond .cc')].map(el=>[el.dataset.k,el.className])};
    }));throw e;
  });
  // Give the next WebGL frame a chance to draw the settled pose.
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
async function capture(page,name){
  const dir=process.env.SPECIAL_WATCH_DIR;
  if(!dir)return;
  fs.mkdirSync(dir,{recursive:true});
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  await page.screenshot({path:path.join(dir,name+'-'+page.viewportSize().width+'.png')});
}
async function workerGame(page){
  await load(page,'first',true);
  const key=await page.evaluate(()=>{
    advSpeedPref=2;G.cfg||={};G.cfg.advEssential=true;G.advAsk=false;G.camp.focus='balance';
    window.campWorld={world:G,players:G.players};UI.sprcGroup='futures';render();
    return specialFixtures('futures').find(q=>q.day-G.day>=7).key;
  });
  const btn=page.locator('.sw-fixtures [data-a=specialWatch][data-v="'+key+'"]');
  await btn.click();
  await Promise.all([
    page.waitForEvent('worker',{predicate:w=>w.url().startsWith('blob:'),timeout:20000}),
    page.locator('#cfm [data-a=cfmOk]').click()
  ]);
  await page.waitForFunction(()=>UI.cast?.special&&!UI.advRun,null,{timeout:60000});
  const state=await page.evaluate(()=>{
    const q=specialFind(UI.cast.special),P=G.scp.t[G.user];
    const result={game:q.key,day:G.day===q.day&&q.day===G.games.special.day,
      // advWorkerApply keeps G itself, replacing its contents from the checkpoint.
      worker:G===window.campWorld.world&&G.players!==window.campWorld.players,first:P.pgR.length,second:P.squad.fut.pgR.length};
    delete window.campWorld;advSpeedPref=0;
    return result;
  });
  assert.deepEqual(state,{game:key,day:true,worker:true,first:1,second:2});
  await close(page,false);
}
async function scenarios(page,width){
  const desktop=width===1366;
  if(gl){
    await open(page,await load(page,'nt'));await flags(page);
    await onField(page);await capture(page,'national');
    await close(page);
    await open(page,await load(page,'first'));
    await onField(page);await capture(page,'camp');
    await close(page);
    return;
  }
  if(width!==844){
    const next=desktop?'first':'nt';
    const button=await load(page,next,true);
    await capture(page,'upcoming');
    await open(page,button,true);
    await close(page,false);
    if(desktop&&await page.evaluate(()=>navigator.deviceMemory>2))await workerGame(page);
    const first=await load(page,'first');
    await open(page,first);await controls(page);await close(page);
    if(desktop){
      await open(page,await load(page,'first',false,'domestic'));
      const neutral=await page.evaluate(()=>{
        const g=G.games.special,wall=pcWallAt(g,0);
        return {home:g.home,away:g.away===G.user,wall,field:castVenue(g).dim.cf,
          untouched:!Object.hasOwn(G.teams[g.home],'stad')};
      });
      assert.deepEqual(neutral,{home:1,away:true,wall:{d:122,h:3},field:122,untouched:true});
      await controls(page);await close(page);
    }
    await load(page,'futures');
    await fits(page,'2군 일정');await capture(page,'futures');
    const futures=page.locator('.sw-fixtures [data-a=specialWatch]:visible').filter({hasText:'다시보기'}).first();
    const day=await page.evaluate(()=>specialFixtures('futures').find(specialReady).day);
    await open(page,futures);await close(page);
    await page.evaluate(day=>A.calJump(day),day);
    const listed=page.locator('.sw-cal [data-a=specialWatch]');
    assert.deepEqual((await listed.evaluateAll(els=>els.map(e=>e.dataset.v.split(':')[0]))).sort(),['first','futures']);
    await open(page,listed.last());await close(page);
  }
  const ko=await load(page,'nt');
  await fits(page,'대표팀 일정');await capture(page,'schedule');
  const key=await open(page,ko);
  assert(await page.evaluate(key=>specialFind(key).kr,key));
  await flags(page);await capture(page,'national-map');await controls(page);await close(page);
  if(width===844)return;
  await page.evaluate(key=>A.calJump(specialFind(key).day),key);
  const calendar=page.locator('.sw-cal [data-a=specialWatch][data-v="'+key+'"]');
  const nations=await calendar.locator('..').locator('.ui-flag').evaluateAll(nodes=>nodes.map(el=>el.dataset.iso));
  assert.deepEqual(nations,await page.evaluate(key=>{
    const q=specialFind(key);return [q.a,q.h].map(cc=>FO_NATIONS.get(ntNm(cc)));
  },key));
  await capture(page,'calendar');await open(page,calendar);await close(page);
  await load(page,'nt');
  await page.locator('[data-a=ntKrOnly][data-v="0"]').click();
  const other=await page.evaluate(()=>specialFixtures('nt').find(x=>!x.kr&&specialReady(x)).key);
  const btn=page.locator('.sw-matches [data-a=specialWatch][data-v="'+other+'"]');
  await open(page,btn);await flags(page);await close(page);
  // Foreign group matches have no archived box. Korean games offer both routes.
  await page.locator('.sw-matches [data-a=ntBox]').first().click();
  await open(page,page.locator('.sw-actions [data-a=specialWatch]').first());await close(page);
  await page.evaluate(()=>{
    UI.ntBoxN=null;
    for(const g of G.nt.tour.games)delete g.watch;
    render();
  });
  assert.equal(await page.locator('[data-a=specialWatch]').count(),0);
  assert(await page.locator('[data-a=ntBox]').count());
}
(async()=>{
  const server=site?await startSiteServer(path.join(root,'site')):await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
      args:gl?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:['--disable-webgl']});
    for(const [width,height] of gl?[[1366,768]]:[[1366,768],[390,844],[844,390]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width<960,hasTouch:width<960});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&/specialOpen|ntStoreGame|sprcStoreGame|sprcPlayGame/.test(m.text()))errors.push(m.text());});
      await page.route(/^https?:/,r=>new URL(r.request().url()).origin===new URL(server.url).origin?r.continue():r.abort());
      page.setDefaultTimeout(gl?85000:20000);
      try{
        if(site)await openSiteGame(page,server.url);
        else{
          await page.goto(server.url);
          await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
          const closeNotes=page.locator('.tpn-w .tpn-ok');
          if(await closeNotes.isVisible())await closeNotes.click();
        }
        await scenarios(page,width);
        assert.deepEqual(errors,[]);
        console.log('PASS',site?'site':'single',width,height,gl?'3D flag textures':'fixtures, replay, controls, cleanup');
      }catch(e){
        if(errors.length)console.error(errors);
        console.error(width,height);
        throw e;
      }finally{await page.close();}
    }
  }finally{if(browser)await browser.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
