const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(process.env.MATCH_REPLAY_HTML||path.resolve(__dirname,'../index.html'));
  let browser;
  const errors=[];
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&m.text().includes('중계 재생 오류'))errors.push(m.text());});
    await page.route(/^https?:/,r=>new URL(r.request().url()).origin===new URL(server.url).origin?r.continue():r.abort());
    await page.goto(server.url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    const fixture=await page.evaluate(()=>{
      return withRng(1203,()=>{
        buildWorld({lite:true});claimTeam(6);G.tut={done:true,step:99};G.medSet=true;
        G.day=G.cal.open;G.entryY=G.year;for(const t of G.teams)setEntry(t.id);
        const h=G.user,a=G.teams.find(t=>t.id!==h).id;
        const game=simGame(G.day,h,a,false); applyGame(G.day,h,a,game,false);
        const g=gameRecord(G.day,h,a,game,'');G.games=[g];
        localStorage.setItem('fo_snd','0');UI.title=false;UI.tab='home';render();A.cast(0);
        castJump(0,false);UI.cast.mode='all';UI.cast.spd=3;
        const scoring=g.pbp.findIndex(row=>typeof row[1]==='number'&&row[6]>0);
        return {scoring,plays:g.pbp.length,final:{sa:g.as,sh:g.hs}};
      });
    });
    assert(fixture.scoring>=0&&fixture.scoring<fixture.plays-1,'The fixture needs a scoring play before the final play');
    try{
      await page.waitForFunction(()=>Match3D.ready()&&Match3D.info().renderFrames>0,null,{timeout:120000,polling:100});
    }catch(e){
      console.error('3D startup',errors,await page.evaluate(()=>{
        const host=document.getElementById('cs-3d'), gl=document.createElement('canvas').getContext('webgl2');
        return {status:host?.dataset.state,fail:host?.dataset.fail,message:host?.querySelector('.cs-3d-status')?.textContent,webgl2:!!gl,info:Match3D.info()};
      }));
      throw e;
    }
    console.log('WebGL ready',fixture);
    const capture=()=>page.evaluate(()=>{
      const c=UI.cast,info=Match3D.info(),b=info.board;
      return {k:c.k,play:c.play,pitch:c.pitch||null,score:[+document.getElementById('cs-sa').textContent,+document.getElementById('cs-sh').textContent],
        board:[b.sa,b.sh,b.half,b.b,b.s],ball:info.ball,actors:info.actors};
    });
    await page.locator('#cs-play').dispatchEvent('click');
    await page.waitForFunction(()=>UI.cast.pitch?.shown>0,null,{timeout:60000,polling:50});
    await page.locator('#cs-play').dispatchEvent('click');
    const pause=await capture();
    assert(!pause.play&&pause.pitch?.shown>0&&pause.ball===null);
    await page.waitForTimeout(800);
    assert.deepEqual(await capture(),pause,'Paused scene continued updating');
    await page.locator('#cs-play').dispatchEvent('click');
    await page.waitForFunction(({k,shown})=>UI.cast.k>k||UI.cast.pitch?.shown>shown,pause.pitch,{timeout:60000,polling:50});

    await page.evaluate(k=>{UI.cast.spd=3;castJump(k,true);},fixture.scoring);
    const committed=await page.evaluate(k=>new Promise((resolve,reject)=>{
      const deadline=performance.now()+90000;
      const poll=()=>{
        const g=G.games[0],row=g.pbp[k], c=UI.cast, board=Match3D.info()?.board;
        if(c.k===k&&c.completed===k&&board?.sa===row[7]&&board?.sh===row[8]){
          document.getElementById('cs-play').click();
          resolve({k:c.k,play:c.play,sa:board.sa,sh:board.sh});
        }else if(performance.now()>deadline)reject(Error('Scoring play did not commit'));
        else setTimeout(poll,15);
      };poll();
    }),fixture.scoring);
    const settled=await capture();
    assert.deepEqual(settled.score,[committed.sa,committed.sh],'Pausing during the result announcement rolled back the recorded score');
    assert.equal(settled.k,fixture.scoring+1,'A completed plate appearance would replay after resume');
    assert.deepEqual(settled.board.slice(0,2),settled.score);
    console.log('Pitch pause/resume and committed scoring play passed');
    if(process.argv.includes('--quick'))return;

    await page.locator('#cs-play').dispatchEvent('click');
    await page.waitForFunction(()=>UI.cast.pitch?.k===UI.cast.k&&UI.cast.pitch.shown>0,null,{timeout:60000,polling:50});
    const target=await page.evaluate(()=>{
      const L=G.games[0].pbp, c=UI.cast, inning=Math.floor(L[c.k][0]/2);
      const k=L.findIndex((row,i)=>i>c.k&&Math.floor(row[0]/2)>inning);
      let score=[0,0];
      for(const row of L.slice(0,k))if(typeof row[1]==='number')score=[row[7],row[8]];
      castLater(()=>Match3D.scoreboard({sa:999}),250);
      document.querySelector('[data-a="castInning"]').click();
      return {k,score,half:L[k][0]};
    });
    const skipped=await capture();
    assert.deepEqual({k:skipped.k,play:skipped.play,score:skipped.score,board:skipped.board,ball:skipped.ball},
      {k:target.k,play:false,score:target.score,board:[...target.score,target.half,0,0],ball:null});
    const runners=await page.evaluate(()=>({html:document.querySelectorAll('#cs-bases .occupied').length,
      actors:Match3D.info(true).players.filter(a=>a.role==='runner'&&a.visible).length}));
    assert.deepEqual(runners,{html:0,actors:0},'An inning skip left runners from the previous inning');
    await page.waitForTimeout(550);
    assert.deepEqual(await capture(),skipped,'A callback from the previous inning changed the skipped scene');
    console.log('Inning skip passed',skipped.k);
    if(process.argv.includes('--controls'))return;

    await page.evaluate(()=>{UI.cast.spd=16;castJump(0,true);});
    await page.waitForFunction(()=>UI.cast?.k===G.games[0].pbp.length&&!UI.cast.play&&!document.getElementById('cs-endcard').hidden,
      null,{timeout:480000,polling:250});
    const ended=await page.evaluate(()=>{
      const g=G.games[0],info=Match3D.info(),b=info.board;
      const count=(side,key)=>g.box[side].bat.reduce((n,p)=>n+(p[key]||0),0);
      return {ui:[+document.getElementById('cs-sa').textContent,+document.getElementById('cs-sh').textContent],
        board:[b.sa,b.sh],hits:b.hits,errors:b.errors,expectedHits:{a:count('a','h'),h:count('h','h')},
        expectedErrors:{a:boxTeamE(g.box.a),h:boxTeamE(g.box.h)},last:UI.cast.k,frames:info.renderFrames,fieldShots:info.fieldShots};
    });
    assert.deepEqual(ended.ui,[fixture.final.sa,fixture.final.sh]);
    assert.deepEqual(ended.board,ended.ui);
    assert.deepEqual(ended.hits,ended.expectedHits);
    assert.deepEqual(ended.errors,ended.expectedErrors);
    assert.equal(ended.last,fixture.plays);
    assert(ended.frames>0&&ended.fieldShots>0,'The 3D renderer did not play a batted ball');
    assert.deepEqual(errors,[]);
    console.log('Full WebGL replay passed',ended);
  }finally{
    await browser?.close();
    await server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
