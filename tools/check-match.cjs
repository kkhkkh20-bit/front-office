/* owner 12-04: PC has no in-page detail back bar; the top-left ‹ (fmBack) goes back (old: .detail-back) */
/* 3D 구장·동작은 check-match3d.cjs에서, 이 검사는 WebGL 대체 중계와 기록 UI를 확인한다. */
/* 경기 대시보드: 실제 경기 기록으로 재생·시간 경계·화면 배치·상세 복귀를 확인한다. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const errors=[];
  const check=(yes,msg)=>{if(!yes)errors.push(msg);};
  try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});const page=await browser.newPage({viewport:{width:1366,height:768}});page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open;for(const t of G.teams)setEntry(t.id);const op=G.teams.find(t=>t.id!==G.user).id;const g=simGame(G.day,G.user,op,false);applyGame(G.day,G.user,op,g,false);G.games=[gameRecord(G.day,G.user,op,g,'')];UI.title=false;UI.tab='home';render();A.cast(0);UI.cast.play=false;castJump(0,false);});
    let r=await page.evaluate(()=>{const g=G.games[0];return {helper:typeof castSnapshot==='function',starts:!!g.box.h.lineup&&!!g.box.a.lineup,dashboard:!!document.querySelector('.match-dashboard')};});
    check(r.helper&&r.starts&&r.dashboard,'기록 기반 대시보드·선발 스냅샷 없음');
    r=await page.evaluate(()=>{if(typeof cRunnerMoves!=='function')return false;const g=G.games[0],a=g.box.a.lineup[0].id,b=g.box.a.lineup[1].id,p=g.box.h.pit[0].id,x=[0,b,p,'2B',1,[0,b,0],0,0,0];x[14]=[{id:a,from:1,to:4,result:'out'}];const copy={...g,pbp:[[0,a,p,'1B',0,[a,0,0],0,0,0],x]},move=cRunnerMoves(copy,1).find(m=>m.id===a);return move?.out&&move.to===4&&pbpCall(copy,1).c.includes('홈에서 아웃');});check(r,'홈 주루 아웃의 이동 목적지·중계 설명 불일치');
    if(r.helper){
      r=await page.evaluate(()=>{const g=G.games[0],n=Math.floor(g.pbp.length/2),s=castSnapshot(g,n);const copy=JSON.parse(JSON.stringify(g));copy.hs=987;copy.as=654;for(const side of ['a','h'])for(const p of copy.box[side].bat){p.h=999;p.hr=999;p.rbi=999;}copy.pbp=copy.pbp.map((x,i)=>i<n?x:[x[0],999999,999998,'HR',0,[0,0,0],9,999,999]);const t=castSnapshot(copy,n),zero=castSnapshot(g,0),end=castSnapshot(g,g.pbp.length);return {private:JSON.stringify(s)===JSON.stringify(t),zero:zero.state.sa===0&&zero.state.sh===0&&zero.teams.a.stats.h===0&&zero.teams.h.stats.h===0,end:end.state.sa===g.as&&end.state.sh===g.hs,hits:['a','h'].every(k=>end.teams[k].stats.h===g.box[k].bat.reduce((a,b)=>a+b.h,0)),bb:['a','h'].every(k=>end.teams[k].stats.bb===g.box[k].bat.reduce((a,b)=>a+b.bb,0))};});
      check(r.private&&r.zero&&r.end&&r.hits&&r.bb,'재생 시점 집계·최종 기록 일치·미래 결과 차단 실패 '+JSON.stringify(r));
      r=await page.evaluate(()=>{const g=JSON.parse(JSON.stringify(G.games[0])),old=g.box.a.lineup[0],replacement={...old,id:-10001,n:'교체 검증 선수'},lineup=g.box.a.lineup.map((x,i)=>i?x:replacement);g.box.a.changes=[{at:1,lineup}];g.box.a.bat.push({...replacement,ab:0,h:0});const before=castLineup(g,'a',0),after=castLineup(g,'a',1),s=castSnapshot(g,1);const timeline=before[0].id===old.id&&after[0].id===replacement.id,next=s.batter===lineup[1].id;delete g.box.a.lineup;delete g.box.h.lineup;delete g.box.a.changes;const legacy=castSnapshot(g,0);return {timeline,next,legacy:legacy.legacy&&legacy.teams.h.lineup.length===9&&cFielders(g,0,0).length===8};});
      check(r.timeline&&r.next&&r.legacy,'교체 시점·다음 타순·이전 저장 호환 실패 '+JSON.stringify(r));
    }
    r=await page.evaluate(()=>{
      const g=G.games[0], [k]=g.pbp.map((x,i)=>typeof x[1]==='number'?i:-1).filter(i=>i>=0),x=g.pbp[k];
      const b=G.players[x[1]],p=G.players[x[2]],b0=b.name,p0=p.name;
      const names={batter:pNmAny(x[1],g),pitcher:pNmAny(x[2],g)};
      try{
        b.name='Renamed batter'; delete G.players[p.id];
        const shown=c3DScore(g,k,cBefore(g,k));
        return {batter:shown.batter===names.batter,pitcher:shown.pitcher===names.pitcher};
      }finally{b.name=b0;G.players[p.id]=p;p.name=p0;}
    });
    check(r.batter&&r.pitcher,'3D scoreboard did not retain recorded player names '+JSON.stringify(r));
    r=await page.evaluate(()=>{
      const g=G.games[0], old={...CAL};
      let replay;
      try{
        Object.assign(CAL,{pko:0,pkoE:2,pb:0,wp:0});
        replay=gameRecord(g.day,g.home,g.away,simGame(g.day,g.home,g.away,false),'');
      }finally{Object.assign(CAL,old);}
      const i=replay.pbp.findIndex(x=>runTag(x)==='PKE');
      if(i<0)return {foundError:false};
      const x=replay.pbp[i], side=x[0]%2?'a':'h';
      const before=castSnapshot(replay,i),after=castSnapshot(replay,i+1),final=castSnapshot(replay,replay.pbp.length);
      return {foundError:true,oneError:after.teams[side].stats.e===before.teams[side].stats.e+1,
        noSteal:after.teams.a.stats.sb===before.teams.a.stats.sb&&after.teams.h.stats.sb===before.teams.h.stats.sb,
        final:['a','h'].every(k=>final.teams[k].stats.e===boxTeamE(replay.box[k]))};
    });
    check(r.foundError&&r.oneError&&r.noSteal&&r.final,'Runner advance on a throwing error disagrees with the box score '+JSON.stringify(r));
    r=await page.evaluate(()=>{
      const old=Math.random;
      let engineDraws=0;
      Math.random=()=>{engineDraws++;return .6;};
      try{
        sndSynth({sampleRate:400,createBuffer:(channels,n)=>{const arrays=Array.from({length:channels},()=>new Float32Array(n));return {getChannelData:i=>arrays[i]};}});
        cBurst([50,50],'white',2);
        return {engineDraws,sound:!!SND.buf.crack,particles:document.querySelectorAll('.cs-pt').length};
      }finally{Math.random=old;}
    });
    check(r.engineDraws===0&&r.sound&&r.particles>=2,'Broadcast audio or animation consumed the shared random source '+JSON.stringify(r));
    for(const size of [{width:1280,height:720},{width:1366,height:768},{width:1440,height:900},{width:1920,height:1080},{width:3440,height:1440},{width:390,height:844}]){
      await page.setViewportSize(size);await page.evaluate(()=>{render();UI.cast.play=false;castJump(Math.floor(G.games[0].pbp.length/2),false);});await page.waitForTimeout(250);
      r=await page.evaluate(()=>{const header=document.querySelector('.fmtop,.top'),hr=header.getBoundingClientRect(),hit=document.elementFromPoint(hr.left+hr.width/2,hr.top+10),root=document.querySelector('.cast'),stage=document.querySelector('#cs-stage'),rect=stage.getBoundingClientRect();const side=document.querySelector('#app .fmside,#app .rail'),frame=stage.parentElement.getBoundingClientRect();const clipped=[...stage.querySelectorAll('.cc:not(.gone)')].filter(e=>{const r=e.getBoundingClientRect();return r.left<frame.left-4||r.right>frame.right+4||r.top<frame.top-4||r.bottom>frame.bottom+4;}).map(e=>({name:e.textContent,rect:e.getBoundingClientRect().toJSON(),frame:frame.toJSON()}));// old→new: the diamond is drawn to fit, without the old 6% overscan.
      const three=typeof Match3D!=='undefined'&&Match3D.ready(),canvas=stage.querySelector(three?'#cs-3d canvas':'#cs-map')?.getBoundingClientRect();const players=three?Match3D.info().actors>=10:innerWidth<=1000||!clipped.length;return{players,clipped,sidebar:!side||getComputedStyle(side).display==='none',full:Math.abs(root.getBoundingClientRect().left)<2,header:header.contains(hit)&&hr.height>0&&root.getBoundingClientRect().top>=hr.bottom-1,w:innerWidth,h:innerHeight,overflow:root.scrollWidth>root.clientWidth+2,camera:three?(Math.abs(canvas.width-frame.width)<2&&Math.abs(canvas.height-frame.height)<2):!!canvas&&Math.abs(rect.width-frame.width)<2&&Math.abs(rect.left-frame.left)<2&&Math.abs(rect.top-frame.top)<2&&Math.abs(rect.bottom-frame.bottom)<2&&Math.abs(canvas.width-frame.width)<2&&canvas.height>=frame.height*.6&&Math.abs(canvas.bottom-frame.bottom)<2,field:rect.width>180&&rect.height>160&&rect.bottom<=innerHeight,teams:document.querySelectorAll('.md-team-panel').length,stats:!!document.querySelector('#md-stats'),events:!!document.querySelector('#md-events'),flow:!!document.querySelector('#md-flow svg'),roster:document.querySelectorAll('#md-roster [data-a="castPlayer"]').length,control:document.querySelector('#cs-play').getBoundingClientRect().bottom<=innerHeight};});
      check(r.sidebar&&r.full&&r.header&&!r.overflow&&r.camera&&r.players&&r.field&&r.teams===2&&r.stats&&r.events&&r.flow&&r.roster>=9&&r.control,`${size.width} 경기 화면 배치 실패 `+JSON.stringify(r));
      if(size.width>=1100)await page.locator('[data-a="castView"][data-v="teams"]').click();
      if(size.width<1100){if(await page.locator('.md-more-btn').isVisible())await page.locator('.md-more-btn').click();await page.locator('[data-a="castView"][data-v="teams"]').click();} /* 휴대폰 중계 화면은 출전 선수 줄을 선수단 탭에서만 보여 준다(경기장 탭에서는 숨김) */
      const bench=await page.evaluate(()=>{const r=document.querySelector('.md-dugout').getBoundingClientRect(),p=document.querySelector('#md-roster .md-roster-player').getBoundingClientRect();return r.height>=(innerWidth<=1000?60:68)&&p.height>=45&&p.top>=r.top&&p.bottom<=r.bottom+1&&r.bottom<=innerHeight;});check(bench,`${size.width} 하단 출전 선수 줄이 접히거나 가려짐`);if(size.width<1100){if(await page.locator('.md-more-btn').isVisible())await page.locator('.md-more-btn').click();await page.locator('[data-a="castView"][data-v="field"]:visible').first().click();}
      if(size.width>=1100){await page.locator('[data-a="castView"][data-v="data"]').click();r=await page.evaluate(()=>({chart:document.querySelector('#md-prob svg').getBoundingClientRect().height,score:document.querySelector('#md-linescore tbody tr:last-child').getBoundingClientRect().bottom<=document.querySelector('#md-linescore').getBoundingClientRect().bottom+1}));check(r.chart>35&&r.score,`${size.width} 확률 그래프·이닝별 점수 가림 `+JSON.stringify(r));await page.locator('[data-a="castView"][data-v="field"]:visible').first().click();}
      if(process.env.CAPTURE)await page.screenshot({path:`/workspace/front-office-match-${size.width}.png`});
      if(size.width<1100){const more=async()=>{if(await page.locator('.md-more-btn').isVisible())await page.locator('.md-more-btn').click();};await more();await page.locator('[data-a="castView"][data-v="data"]').click();check(await page.locator('#md-flow svg').isVisible(),'휴대폰 기록 탭 전환 실패');await more();await page.locator('[data-a="castView"][data-v="teams"]').click();
        // old→new: narrow screens show one full-size team at a time. Check both lineups and all field positions.
        for(const side of ['a','h']){
          await page.locator('.md-club-tabs [data-v="'+side+'"]').click();
          const panel=page.locator('.md-team-panel[data-clubside="'+side+'"]');
          check(await panel.isVisible()&&await page.locator('.md-team-panel:visible').count()===1,'휴대폰 선수단 탭 전환 실패 '+side);
          check(await panel.locator('.md-lineup-row').count()===9,'타순 누락 '+side);
          check(await panel.locator('.md-mini-player').evaluateAll(list=>{
            const rects=list.map(el=>el.getBoundingClientRect());
            return rects.length===9&&rects.every((a,i)=>a.width>0&&a.height>0&&rects.slice(i+1).every(b=>
              Math.min(a.right,b.right)-Math.max(a.left,b.left)<=.5||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=.5));
          }),'수비 위치 누락 또는 이름 겹침 '+side);
        }
        await more();await page.locator('[data-a="castView"][data-v="field"]:visible').first().click();}
    }
    await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>render());
    await page.locator('#md-seek').evaluate(el=>{el.value='2';el.dispatchEvent(new Event('change',{bubbles:true}));});check(await page.evaluate(()=>UI.cast.k===2&&!UI.cast.play),'장면 슬라이더 이동 실패');
    r=await page.evaluate(()=>{const g=G.games[0],hs=g.hs;g.hs=g.as;castJump(g.pbp.length,false);const tie=castSnapshot(g,g.pbp.length).history.at(-1).wp===0&&document.querySelector('#cs-wpt').textContent==='무승부';g.hs=hs;castJump(0,false);return tie;});check(r,'무승부 종료를 승패로 표시함');
    r=await page.evaluate(()=>{const c=UI.cast,g=G.games[0];castJump(0,false);const a=document.querySelector('#cs-sa').textContent,b=document.querySelector('#cs-sh').textContent;A.castTeam('a');const away=document.querySelector('#md-roster').dataset.team==='a';castJump(g.pbp.length,false);const end=document.querySelector('#cs-sa').textContent===String(g.as)&&document.querySelector('#cs-sh').textContent===String(g.hs);castJump(3,false);const p=g.box.h.bat[0].id;A.castPlayer(p);return {a,b,away,end,profile:!!document.querySelector('.pf-overview'),sidebar:!document.documentElement.classList.contains('cast-page-open')&&getComputedStyle(document.querySelector('.fmside,.rail')).display!=='none'};});
    check(r.a==='0'&&r.b==='0'&&r.away&&r.end&&r.profile&&r.sidebar,'처음/끝/팀 전환/선수 상세 연결 실패');
    /* CI 11-25: under load the profile's back button appeared after the 1.5 s click window, so the click was skipped. Wait for it, then for the restored cast state. */
    await page.locator('.detail-back:visible,[data-a="fmBack"]:visible').first().click({timeout:15000}).catch(()=>{});
    await page.waitForFunction(()=>!!UI.cast&&UI.cast.k===3&&!UI.cast.play&&!!document.querySelector('.match-dashboard')&&document.documentElement.classList.contains('cast-page-open'),null,{timeout:15000}).catch(()=>{});
    r=await page.evaluate(()=>({back:!!UI.cast&&UI.cast.k===3&&!UI.cast.play,visible:!!document.querySelector('.match-dashboard'),full:document.documentElement.classList.contains('cast-page-open')&&getComputedStyle(document.querySelector('.fmside,.rail')).display==='none'}));check(r.back&&r.visible&&r.full,'선수 상세에서 같은 재생 시점으로 복귀 실패');
    await page.evaluate(()=>A.castClose(true));check(await page.locator('.cast').count()===0&&await page.evaluate(()=>!document.documentElement.classList.contains('cast-page-open')&&getComputedStyle(document.querySelector('.fmside,.rail')).display!=='none'),'중계 종료 실패');
  }finally{await browser?.close();await server.close();}
  assert.equal(errors.length,0,errors.join('\n'));console.log('경기 대시보드: 기록·재생·6개 화면 크기·상세 복귀 통과');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
