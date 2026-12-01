/* Verify one live HUD in fallback and WebGL, including named runners on every occupied base. */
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
  const header=q('.cs-top'),field=q('.md-field-body'),bad=[];
  const aboveField=e=>shown(e)&&header.contains(e)&&box(e).bottom<=box(field).top+1;
  for(const id of ['cs-B','cs-S','cs-Ob','cs-bases','cs-vs']){
    if(!aboveField(q('#'+id))||document.querySelectorAll('#'+id).length!==1)bad.push('missing or duplicated '+id);
  }
  const pills=[...document.querySelectorAll('#cs-bases .md-base-pill')];
  if(pills.length!==3)bad.push('three base slots');
  for(const [i,pill] of pills.entries()){
    const id=b.bases[i],label=pill.querySelector('b');
    if(pill.dataset.base!==String(i+1)||pill.classList.contains('occupied')!==!!id
      ||label?.textContent!==(id?mdPlayer(g,id).name:'비어 있음')||label.scrollWidth>label.clientWidth+1)bad.push('base '+(i+1));
  }
  const outs=q('#cs-Ob').querySelectorAll('.on').length;
  if(outs!==b.outs||q('#cs-bso').dataset.outs!==String(b.outs)||!q('#cs-count-summary').textContent.endsWith(b.outs+'아웃'))bad.push('outs');
  const pid=cPit(g,k),count=q('#cs-pitcher-count'),expected=cPitchTotalBefore(g,k+(UI.cast.completed===k?1:0),pid);
  if(!shown(count)||expected!=null&&count.textContent!==expected+'구')bad.push('pitcher count');
  if(q('#md-bug')||shown(q('.md-dugout'))||[...document.querySelectorAll('.md-layout>.md-team-panel')].some(shown))bad.push('duplicate overlay');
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
          await details.locator('summary').click();
          assert.equal(await details.locator('.md-zone-map').isVisible(),true);
          await details.locator('summary').click();
          assert.equal(await details.locator('.md-zone-map').isVisible(),false);
        }
        assert.deepEqual(errors,[]);
        console.log(mode.name+' at 1366×768, 390×844 and 844×390: named runners, third out, single HUD and optional pitch detail passed');
      }finally{await browser.close();}
    }
  }finally{await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
