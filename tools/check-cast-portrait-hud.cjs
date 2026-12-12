/* Verify one live HUD in fallback and WebGL, including base occupancy on every occupied base. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

async function setup(page){
  await page.evaluate(()=>{
    withRng(1203,()=>{
      buildWorld({lite:true});claimTeam(6);G.tut={done:true,step:99};G.medSet=true;
      G.day=G.cal.open;G.entryY=G.year;for(const t of G.teams)setEntry(t.id);
      const h=G.user,a=G.teams.find(t=>t.id!==h).id,game=simGame(G.day,h,a,false);
      applyGame(G.day,h,a,game,false);const g=gameRecord(G.day,h,a,game,'');
      const [first,second,third,batter]=g.box.a.lineup.map(p=>p.id),pid=g.box.h.pit[0].id;
      const single=(id,bases)=>[0,id,pid,'1B',0,bases,0,0,0];
      g.pbp=[single(first,[first,0,0]),single(second,[second,first,0]),single(third,[third,second,first]),
        [0,batter,pid,'OUT',3,[0,0,0],0,0,0]];
      G.games=[g];localStorage.setItem('fo_snd','0');UI.title=false;UI.tab='home';render();A.cast(0);castJump(0,false);
    });
  });
}

function readHud(){
  const g=G.games[0],k=UI.cast.k,b=UI.cast.completed===k?pbpState(g,k):cBefore(g,k),q=s=>document.querySelector(s);
  const box=e=>e.getBoundingClientRect();
  const shown=e=>!!e&&box(e).width>0&&box(e).height>0&&getComputedStyle(e).visibility==='visible';
  const header=q('.cs-top'),field=q('.md-field-body'),hud=q('.md-field-hud'),desktop=innerWidth>1000,bad=[];
  const aboveField=e=>shown(e)&&header.contains(e)&&box(e).bottom<=box(field).top+1;
  if(desktop&&(!shown(hud)||box(hud).top<box(field).top||box(hud).right>box(field).right))bad.push('desktop field HUD bounds');
  for(const id of ['cs-sa','cs-sh','cs-inn','cs-B','cs-S','cs-Ob']){
    const el=q('#'+id);
    const placed=desktop?hud.contains(el)&&shown(el):aboveField(el);
    if(!placed||document.querySelectorAll('#'+id).length!==1)bad.push('missing or duplicated '+id);
  }
  if(desktop?!(shown(q('#cs-vs'))&&hud.contains(q('#cs-vs'))):!aboveField(q('#cs-vs')))bad.push('matchup');
  if(desktop){
    if(!shown(q('#cs-pitcher-count'))||!shown(q('.md-batter-today'))||shown(q('.md-hud-kind'))||box(hud).width!==160||box(hud).height!==126||box(q('#cs-pitcher-count')).top>=box(q('.md-batter-today')).top)bad.push('broadcast proportions or player order');
    const diamond=q('#md-hud-diamond'),count=q('#md-count-short'),tracker=q('.md-field-track');
    if(shown(count)||!shown(diamond)||[...diamond.children].some((el,i)=>el.classList.contains('on')!==!!b.bases[i]))bad.push('count or diamond');
    if(!shown(tracker)||!shown(tracker.querySelector('.md-zone-map'))||box(hud).right>=box(tracker).left||box(tracker).right>box(field).right)bad.push('pitch overlay placement');
  }
  if(shown(q('#app .fmtop>.fm2')))bad.push('redundant match subheader');
  if(desktop){
    const snap=castDashboardSnapshot(g,k);
    for(const row of document.querySelectorAll('.md-team-panel .md-lineup-row')){
      const stats=snap.players[row.dataset.v],record=row.querySelector('b');
      const pos=row.querySelector('em'),name=row.querySelector(':scope > span');
      if(!shown(pos)||shown(pos.firstElementChild)||box(row.querySelector('i')).right>box(pos).left||box(pos).right>box(name).left||box(name).right>box(record).left)bad.push('lineup order');
      if(!shown(record)||record.textContent!==(stats?.ab||0)+'타수 '+(stats?.h||0)+'안타')bad.push('live batting line');
    }
  }
  const bases=q('#md-hud-diamond');
  if(q('#cs-bases')||!shown(bases)||[...bases.children].some((el,i)=>el.classList.contains('on')!==!!b.bases[i]))bad.push('base occupancy');
  const caption=box(q('#cs-cap'));
  if(caption.height<=0||caption.top<box(field).bottom-1||caption.bottom>box(q('.md-pitch-dock')).top+1)bad.push('caption overlaps field or pitch information');
  const outs=q('#cs-Ob').querySelectorAll('.on').length;
  if(outs!==b.outs||q('#cs-bso').dataset.outs!==String(b.outs)||!q('#cs-count-summary').textContent.endsWith(b.outs+'아웃'))bad.push('outs');
  const pid=cPit(g,k),count=q('#cs-pitcher-count'),expected=cPitchTotalBefore(g,k+(UI.cast.completed===k?1:0),pid);
  if(!shown(count)||expected!=null&&count.textContent!==expected+'구')bad.push('pitcher count');
  if(q('#md-bug')||shown(q('.md-dugout')))bad.push('duplicate overlay');
  const panels=[...document.querySelectorAll('.md-layout>.md-team-panel')].filter(shown);
  if(panels.length!==(desktop?2:0)||panels.some(p=>p.querySelectorAll('.md-lineup-row').length!==9))bad.push('default lineups');
  if(!shown(q('#cs-pitch'))||box(q('#cs-pitch')).top<box(field).bottom-1)bad.push('latest pitch placement');
  if(!shown(q('.md-replay'))||box(q('.md-replay')).bottom>innerHeight+1)bad.push('playback controls outside viewport');
  if(box(field).height<120||document.documentElement.scrollWidth>innerWidth+1||q('.cast').scrollWidth>q('.cast').clientWidth+2)bad.push('field or horizontal overflow');
  return bad;
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  const modes=[{name:'2d',args:['--disable-webgl']}];
  if(process.env.CAST_HUD_3D)modes.push({name:'3d',args:['--enable-unsafe-swiftshader']});
  try{
    for(const mode of modes){
      const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:mode.args});
      try{
        const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route('https://**',r=>r.abort());
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
        await setup(page);
        await page.waitForFunction(w=>document.querySelector('#cs-3d')?.dataset.state===w,
          mode.name==='3d'?'ready':'fallback',{timeout:120000});
        for(const [width,height] of [[1366,768],[390,844],[844,390]]){
          await page.setViewportSize({width,height});
          for(let occupied=0;occupied<=3;occupied++){
            await page.evaluate(k=>{castFit();castJump(k,false);},occupied);
            assert.deepEqual(await page.evaluate(readHud),[],mode.name+' '+width+' '+occupied+' runners');
          }
          await page.evaluate(()=>{
            const g=G.games[0];cBoard(g,pbpState(g,3),true);
          });
          assert.deepEqual(await page.evaluate(readHud),[],mode.name+' '+width+' third out');
          const details=page.locator('.md-pitch-detail');
          assert.equal(await details.locator('.md-zone-map').isVisible(),false);
          assert.equal(await page.locator('[data-a="castBoard"]').count(),0);
          if(width>1000||mode.name==='3d'){
            const menu=page.locator('.cs-view-options summary');
            await menu.click();
            if(mode.name==='3d'){
              const cam=page.locator('#cs-cam'),before=await cam.getAttribute('aria-pressed');
              await cam.click();
              assert.notEqual(await cam.getAttribute('aria-pressed'),before);
              await cam.click();
            }
            if(width<=1000)await menu.click();
          }
          if(width>1000){
            await page.locator('.cs-lineup-view').click();
            assert.equal(await page.locator('.md-layout>.md-team-panel:visible').count(),0);
            await page.locator('.cs-lineup-view').click();
            assert.equal(await page.locator('.md-layout>.md-team-panel:visible').count(),2);
            await page.locator('.cs-view-options summary').click();
            await page.evaluate(()=>A.castView('data'));
            assert.equal(await page.locator('.cs-top #cs-bso').count(),1);
            await page.evaluate(()=>A.castView('field'));
            assert.equal(await page.locator('.md-field-hud #cs-bso').count(),1);
          }
          if(width>1000){
            await page.locator('.md-field-hud [data-a="castBox"]').click();
            assert.equal(await page.locator('.match-dashboard').getAttribute('data-view'),'data');
            await page.locator('[data-a="castView"][data-v="field"]:visible').first().click();
            await page.locator('[data-a="castPitchDetail"]').click();
          }else await details.locator('summary').click();
          assert.equal(await details.locator('.md-zone-map').isVisible(),width<=1000);
          assert.equal(await page.locator('.md-pitch-detail-body').isVisible(),true);
          await details.locator('summary').click();
          assert.equal(await details.locator('.md-zone-map').isVisible(),false);
        }
        assert.deepEqual(errors,[]);
        console.log(mode.name+' at 1366×768, 390×844 and 844×390: base occupancy, third out, single HUD and optional pitch detail passed');
      }finally{await browser.close();}
    }
    /* owner 12-11: a phone opened at 390 shows the zone box by default, docked at the field's right edge clear of the batter; hiding it is remembered */
    {
      const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
      try{
        const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route('https://**',r=>r.abort());
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
        await setup(page);
        await page.evaluate(()=>{castFit();castJump(1,false);});
        const geo=()=>page.evaluate(()=>{ const R=s=>{ const e=document.querySelector(s); if(!e)return null; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0?{l:r.left,t:r.top,r:r.right,b:r.bottom}:null; };
          return {open:document.getElementById('md-pitch-detail').open,zone:R('.md-pitch-detail-body .md-zone-map'),field:R('.md-field-panel')||R('.md-field-body'),dock:R('.md-pitch-dock>.cs-pitch'),bat:R('.md-pitch-detail-body .md-pitch-history'),sw:document.documentElement.scrollWidth}; });
        let g=await geo();
        assert.equal(g.open,true,'zone box open by default on a phone');
        assert.ok(g.zone&&g.field&&g.zone.r<=g.field.r+1&&g.zone.l>=g.field.l+(g.field.r-g.field.l)*0.6&&g.zone.b<=g.field.b+1&&(!g.dock||g.zone.b<=g.dock.t+1),'zone box docked at the right edge of the field '+JSON.stringify(g));
        assert.equal(g.bat,null,'compact box hides the pitch history list');
        assert.ok(g.sw<=391,'no horizontal overflow');
        await page.locator('#md-pitch-detail>summary').tap();
        assert.equal(await page.evaluate(()=>document.getElementById('md-pitch-detail').open),false);
        assert.equal(await page.evaluate(()=>localStorage.getItem('fo_pitchbox')),'0','hiding is remembered');
        await page.evaluate(()=>{ A.cast(0); castJump(1,false); });
        assert.equal(await page.evaluate(()=>document.getElementById('md-pitch-detail').open),false,'stays hidden after reopening the viewer');
        assert.deepEqual(errors,[]);
        console.log('390×844 phone: zone box open by default, docked right, hide remembered');
      }finally{await browser.close();}
    }
  }finally{await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
