const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

async function checkEndings(page){
  const state=await page.evaluate(()=>{
    const original=G.games[0],x=original.pbp.find(row=>typeof row[1]==='number');
    const row=(half,side=0)=>[half,x[1],x[2],'OUT',3,[0,0,0],0,side,0];
    const g={...original,pbp:[row(0),row(1),row(2)],kind:'',hs:0,as:0};
    G.games[0]=g;
    const ctx=globalThis.__s.boardCanvas.getContext('2d'),fill=ctx.fillText,drawn=[];
    ctx.fillText=function(value,left,top){if(top===130)drawn.push(String(value));return fill.apply(this,arguments);};
    try{
      castJump(0,false);
      const scratch=document.createElement('div');UI.pbp={g:0,k:0};scratch.innerHTML=pbpView(0);
      const skip=scratch.querySelector('[data-a="pbpGo"][data-v="0:2"]');
      const textInning=!!skip&&skip.textContent==='\uB2E4\uC74C \uC774\uB2DD';
      g.pbp=[row(29)];drawn.length=0;castJump(0,false);
      const liveFifteenth=drawn.includes('15');
      g.pbp=[row(35)];drawn.length=0;castJump(0,false);
      const longGame=drawn.includes('18')&&drawn.includes('4')&&!drawn.includes('3');
      g.pbp=[row(22)];g.line={a:Array(15).fill(0),h:Array(15).fill(0)};g.as=1;
      g.line.a[14]=1;g.hits={a:Array(15).fill(0),h:[2]};g.hits.a[14]=3;
      drawn.length=0;castJump(g.pbp.length,false);
      const b=Match3D.info().board;
      const extraInning=liveFifteenth&&longGame&&drawn.includes('15')&&b.half===29;
      const summary=castSnapshot(g,g.pbp.length);
      const finalRecords=summary.teams.a.hits[14]===3&&summary.history.at(-1).sa===1&&b.innings.a[14]===1&&b.hits.a===3&&b.hits.h===2&&b.errors.h===boxTeamE(g.box.h)&&b.sa===1;
      const finalStatus=b.finished===true&&b.playText==='\uACBD\uAE30 \uC885\uB8CC';
      return {textInning,extraInning,finalRecords,finalStatus,liveFifteenth,longGame,drawn,half:b.half,playText:b.playText};
    }finally{
      ctx.fillText=fill;UI.pbp=null;G.games[0]=original;castJump(0,false);
    }
  });
  assert(state.textInning&&state.extraInning&&state.finalRecords&&state.finalStatus,JSON.stringify(state));
  console.log('Text inning skip, visible fifteenth inning, official final totals and final-board status passed');
}

async function checkReactions(page){
  await page.evaluate(()=>{
    const original=G.games[0],rows=original.pbp.filter(row=>row[0]===0&&typeof row[1]==='number');
    const [runner,batter,next]=rows;
    const row=(base,outcome,outs,bases,runs=0,sa=0,half=0)=>
      [half,base[1],base[2],outcome,outs,bases,runs,sa,0];
    const preceding=row(runner,'2B',2,[0,runner[1],0]);
    const following=row(next,'OUT',1,[0,0,0],0,0,1);
    globalThis.reactionFixture={original,preceding,following,
      strikeout:row(batter,'K',3,[0,0,0]),
      double:row(batter,'2B',2,[0,batter[1],0],1,1)};
  });
  for(const [kind,clip] of [['strikeout','pitcher_fist_pump'],['double','runner_dugout_salute']]){
    const setup=await page.evaluate(kind=>{
      const {original,preceding,following,[kind]:row}=reactionFixture;
      G.games[0]={...original,pbp:[preceding,row,following]};
      localStorage.setItem('fo_cam',kind==='double'?'fixed':'move');
      castJump(1,false);
      const key=(kind==='double'?'o'+row[1]:'d'+row[2]),b=cBefore(G.games[0],1);
      const ignored=!c3DPlayReaction(G.games[0],1,b,{...b,outs:2,bases:[0,preceding[1],0]})
        &&!c3DPlayReaction(G.games[0],1,{...b,bases:[0,0,0]},{...b,outs:3,bases:[0,0,0]});
      globalThis.reactionPlayback=cAnim(1).catch(e=>{if(e!=='stop')throw e;});
      return {key,ignored,outs:row[4],sa:row[7]};
    },kind);
    assert(setup.ignored,'A reaction fired without its recorded trigger');
    await page.waitForFunction(({key,clip})=>Match3D.info(true).players.some(a=>a.key===key&&a.actualClip===clip&&a.actionTime>.12),
      {key:setup.key,clip},{timeout:45000,polling:30});
    const settled=await page.evaluate(({key,kind})=>{
      const info=Match3D.info(true),actor=info.players.find(a=>a.key===key);
      const defense=info.players.find(a=>a.pitcher);
      const atSecond=Match3D.actorDistance(key,CBS[1])<.1;
      const faceDugout=kind==='double'&&actor.headForward[0]>.5;
      return {actor,atSecond,faceDugout,camera:info.camera,style:info.cameraStyle,committed:UI.cast.completed,sa:info.board.sa,outs:info.board.outs,defense:defense?.actualClip};
    },{key:setup.key,kind});
    assert.equal(settled.committed,1);
    assert.equal(settled.sa,setup.sa);
    assert.equal(settled.outs,setup.outs);
    assert(!settled.actor.moving&&settled.actor.visible);
    if(kind==='double'){
      assert(settled.atSecond&&settled.faceDugout&&!settled.actor.batVisible,JSON.stringify(settled.actor));
      assert.equal(settled.style,'fixed');
      assert.notEqual(settled.camera,'hero');
      assert.notEqual(settled.defense,'pitcher_fist_pump');
    }else assert.equal(settled.camera,'hero');
    const gesture=await page.evaluate(({clip,kind})=>{
      const role=kind==='double'?'batter':'pitcher';
      Match3D.posePreview(role,clip,0);
      const rest=Match3D.bonesOf(role);
      Match3D.posePreview(role,clip,kind==='double'?.48:.2);
      const peak=Match3D.bonesOf(role);
      const footStill=['LeftFoot','RightFoot'].every(foot=>peak[foot].every((v,i)=>Math.abs(v-rest[foot][i])<.01));
      return {lift:peak.RightHand[1]-rest.RightHand[1],footStill};
    },{clip,kind});
    assert(gesture.footStill&&gesture.lift>.15,JSON.stringify(gesture));
    const skipped=await page.evaluate(async clip=>{
      castJump(2,false);
      await reactionPlayback;
      return Match3D.info(true).players.every(a=>a.actualClip!==clip)&&UI.cast.k===2;
    },clip);
    assert(skipped,'Seeking left a reaction playing from the previous plate appearance');
  }
  await page.evaluate(()=>{
    G.games[0]=reactionFixture.original;
    localStorage.removeItem('fo_cam');
    castJump(0,false);
  });
  console.log('WebGL player reactions follow committed strikeout and extra-base records, respect fixed camera and clear on seek');
}

async function checkTransitions(page){
  const results=await page.evaluate(()=>{
    const g=G.games[0],L=g.pbp,scoring=L.findIndex(x=>typeof x[1]==='number'&&x[6]>0);
    const third=L.findIndex((x,i)=>typeof x[1]==='number'&&x[4]===3&&L[i+1]?.[0]>x[0]);
    if(scoring<0||third<0)throw Error('Missing scoring or half-inning fixture');
    const beforeResult=k=>{
      castJump(k,false);
      const seq=cPitchSeq(g,k);
      if(seq.length)cShowPitch(g,k,seq,seq.length-1);
      cBoard(g,pbpState(g,k),true);
    };
    beforeResult(scoring);
    const line=[...document.querySelectorAll('#md-linescore .runs')].map(el=>+el.textContent);
    const resultBoard=Match3D.info().board;
    A.castTeam('a');
    const afterTab=Match3D.info().board;
    const totals=line[0]===L[scoring][7]&&line[1]===L[scoring][8]&&+document.getElementById('md-seek').value===scoring+1;
    const rosterKeepsResult=!afterTab.pitch&&afterTab.playText===resultBoard.playText;
    const scored=L[scoring],scoreEl=document.getElementById(scored[0]%2?'cs-sh':'cs-sa');
    const scoreChange=document.getElementById('md-score-change');
    const scoreFlash=scoreEl.classList.contains('pop')&&!scoreChange.hidden&&scoreChange.textContent.endsWith('+'+scored[6]+'점');
    castJump(scoring,false);
    const seekClearsFlash=scoreChange.hidden&&!scoreEl.classList.contains('pop');
    beforeResult(third);
    const thirdOut=Match3D.info().board.outs===3&&document.querySelectorAll('#cs-Ob .on').length===3
      &&document.getElementById('cs-count-summary').textContent.endsWith('3\uC544\uC6C3');
    const first=g.box.a.lineup[0].id,pitcher=g.box.h.pit[0].id;
    const fixture={...g,pbp:[[0,first,pitcher,'1B',0,[first,0,0],0,0,0],[0,'SB',first,0,[0,first,0]]]};
    G.games[0]=fixture;
    let runnerLabel;
    try{
      castJump(1,false);
      runnerLabel=document.querySelector('#cs-vs .md-live-player:last-child b')?.textContent===pNmAny(pitcher,g);
    }finally{G.games[0]=g;castJump(0,false);}
    return {totals,rosterKeepsResult,thirdOut,runnerLabel,scoreFlash,seekClearsFlash,line,boardBeforeTab:resultBoard.playText,boardAfterTab:afterTab.playText};
  });
  assert(results.totals&&results.rosterKeepsResult&&results.thirdOut&&results.runnerLabel&&results.scoreFlash&&results.seekClearsFlash,JSON.stringify(results));
  console.log('Completed scoring, roster switching, half-inning third out and pitcher label passed');
}

async function checkSituationalReactions(page){
  const report=await page.evaluate(async()=>{
    const original=G.games[0],pid=original.box.h.pit[0].id;
    const [runner,batter,next]=original.box.a.lineup.map(p=>p.id);
    const row=(half,id,o,outs,bases=[0,0,0],runs=0,sa=0)=>[half,id,pid,o,outs,bases,runs,sa,0];
    const result={};
    UI.cast.mode='all';UI.cast.spd=8;
    localStorage.setItem('fo_cam','fixed');
    const earlier=row(12,runner,'OUT',1),later=row(16,next,'OUT',3,[0,0,0],0,4);
    function replay(rows,k){
      G.games[0]={...original,pbp:rows};
      castJump(k,false);
      return cAnim(k);
    }
    function read(key,clip,k,outs,sa){
      const info=Match3D.info(true),a=info.players.find(a=>a.key===key);
      const played=a?.motionHistory.some(m=>m.name===clip);
      return !!(played&&a.visible&&!a.moving&&info.camera!=='hero'&&UI.cast.completed===k&&info.board.outs===outs&&info.board.sa===sa)
        ||{actual:a?.actualClip,position:a?.position,moving:a?.moving,clip,key,played,outs:info.board.outs,sa:info.board.sa,camera:info.camera,committed:UI.cast.completed};
    }
    try{
      const fly=row(12,batter,'OUT',2);
      fly[17]='FB:CF';fly[19]=[0,95,'FB','CF'];
      await replay([earlier,fly,later],1);
      const center='d'+c3DFielder(G.games[0],1,'CF').id;
      result.deepCatch=read(center,'fielder_show_glove',1,2,0);
      result.caughtBall=globalThis.__s.actors.get(center).caughtBall?.visible===true;
      result.fixedCloseup=Match3D.hero(center)===false;
      const popup=row(12,batter,'OUT',2);popup[17]='PU:SS';
      await replay([earlier,popup,later],1);
      result.routineCatch=[...globalThis.__s.actors.values()].every(a=>a.motion!=='fielder_show_glove');
      const doublePlay=row(10,batter,'DP',3);doublePlay[17]='GB:SS';
      const single=row(10,runner,'1B',1,[runner,0,0]);
      await replay([single,doublePlay,later],1);
      const first='d'+c3DFielder(G.games[0],1,'1B').id;
      result.doublePlay=read(first,'fielder_double_play',1,3,0);
      result.highlightDoublePlay=cHlSegs(G.games[0]).scenes.some(q=>q.why==='doubleplay'&&q.s===1);
      const triple=row(10,runner,'3B',0,[0,0,runner]),homeOut=[10,'CS',runner,1,[0,0,0]];
      await replay([triple,homeOut,later],1);
      const catcher='d'+c3DFielder(G.games[0],1,'C').id;
      result.homeTag=read(catcher,'catcher_show_tag',1,1,0);
      result.highlightHomeTag=cHlSegs(G.games[0]).scenes.some(q=>q.why==='steal'&&q.s===1);
      const double=row(12,runner,'2B',0,[0,runner,0]),steal=[12,'SB',runner,0,[0,0,runner]];
      await replay([double,steal,later],1);
      result.steal=read('o'+runner,'runner_dust_off',1,0,0);
      result.stealBase=Match3D.actorDistance('o'+runner,CBS[2])<.1;
      result.excludeWildPitch=!cHlSteal([...steal,'WP'],cBefore(G.games[0],1));
      const homeRun=row(12,batter,'HR',1,[0,0,0],1,1);
      await replay([earlier,homeRun,later],1);
      result.homeRun=read('d'+pid,'pitcher_homer_look',1,1,1);
      for(const [label,res,clip] of [['looking','루킹 삼진','batter_called_strike'],['swinging','헛스윙 삼진','batter_missed_swing']]){
        const strikeout=row(12,batter,'K',2);
        strikeout[15]={v:1,pitches:[{t:'직구',v:145,x:.5,y:.5,b:0,s:2,res}]};
        await replay([earlier,strikeout,later],1);
        result[label]=read('o'+batter,clip,1,2,0);
      }
    }finally{
      G.games[0]=original;
      localStorage.removeItem('fo_cam');
      castJump(0,false);
    }
    return result;
  });
  for(const [key,passed] of Object.entries(report))assert.equal(passed,true,key+': '+JSON.stringify(passed));
  console.log('Seven original player reactions, fixed camera, routine catch exclusion, safe base and three highlight criteria passed');
}

async function checkFieldingMotions(page){
  const report=await page.evaluate(async()=>{
    const original=G.games[0],pid=original.box.h.pit[0].id;
    const [runner,batter,next]=original.box.a.lineup.map(p=>p.id),empty=[0,0,0];
    const row=(id,o,outs,bases=empty)=>[0,id,pid,o,outs,bases,0,0,0];
    const preceding=row(runner,'OUT',1),later=row(next,'OUT',1);later[0]=1;
    UI.cast.mode='all';UI.cast.spd=3;
    localStorage.setItem('fo_cam','fixed');
    const result={};
    function fixture(rows,style,value=true){
      for(let i=0;i<240;i++){
        const g={...original,day:original.day+i,pbp:rows},b=cBefore(g,1),x=rows[1];
        const p=cContactPlan(g,1,b,true);
        Object.assign(UI.cast,{gb:p.gb,errPos:p.errPos,infHit:p.infHit});
        const spot=x[3]==='1B'?p.spot:Match3D.inPark(p.spot);
        const def=c3DFielder(g,1,p.opos),choice=c3DFieldingStyle(g,1,b,def,spot,p.arc,cRunnerMoves(g,1));
        if(choice&&(value===true?!!choice[style]:choice[style]===value))return {g,choice,def};
      }
      throw Error('No fixture for '+style);
    }
    async function replay(g){
      G.games[0]=g;castJump(1,false);
      const started=performance.now();
      await cAnim(1);
      const info=Match3D.info(true),rows=g.pbp,x=rows[1];
      if(UI.cast.completed!==1||info.board.outs!==x[4]||info.board.sa!==x[7])throw Error('Result mismatch '+x[3]);
      return {...info,started,events:info.events.filter(e=>e.at>=started),
        did:(key,clip)=>info.players.some(a=>a.key===key&&a.motionHistory?.some(m=>m.at>=started&&m.name===clip))};
    }
    try{
      const dp=row(batter,'DP',3);dp[17]='GB:SS';
      const doublePlay=fixture([row(runner,'1B',1,[runner,0,0]),dp,later],'slide');
      const turn=await replay(doublePlay.g);
      result.slidingDoublePlay=turn.did('d'+doublePlay.def.id,'field_slide_ground')
        &&turn.events.some(e=>e.phase.includes('병살')&&e.key==='d'+c3DFielder(doublePlay.g,1,'1B').id);
      // Sample the actual stretch-to-reaction blend, including the previously
      // buried midpoint. Use a fresh skeleton per sample, independent of frame rate.
      const receiverRig=globalThis.__s.actors.get('d'+c3DFielder(doublePlay.g,1,'1B').id);
      const planted=(mirror,w,relay=false)=>{
        const root=receiverRig.root.clone(false),model=receiverRig.model.clone(true);
        root.add(model);model.scale.x=mirror;
        root.position.set(-18.912,0,19.31);root.rotation.y=.77;
        const mixer=new receiverRig.mixer.constructor(model);
        const play=(name,t,weight)=>{
          const a=mixer.clipAction(receiverRig.clips.find(c=>c.name===name));
          a.play().setEffectiveWeight(weight);a.time=t;
          return a;
        };
        const stretch=play('catch_stretch',.3333+.18*w,1-w);
        const motion=!w?'catch_stretch':relay?'throw':'fielder_double_play';
        const action=w?play(motion,(relay?.5417:.334)*w,w):stretch;
        mixer.update(0);
        const pivotThrow=relay?{start:.77,turn:.85,release:.5417}:null;
        receiverRig.post({root,model,motion,action,catchRecovery:{start:.77,turn:.85},pivotThrow});
        const ankle=side=>model.getObjectByName('mixamorig'+side+'Foot').getWorldPosition(root.position.clone());
        const pivot=ankle('Right'),lead=ankle('Left');
        if(relay){
          const moved=(root.rotation.y-.77)/.85;
          return (w===1?Math.abs(moved-1)<.001:moved>0&&moved<1)
            &&Math.min(pivot.y,lead.y)>.089*root.scale.x+.025;
        }
        return Math.hypot(pivot.x+19.1281,pivot.z-19.3975)<.1
          &&Math.abs(pivot.y-.089*root.scale.x-.102)<.01&&lead.y>.089*root.scale.x+.03;
      };
      result.plantedRelay=[1,-1].every(sign=>[0,.25,.5,.75,1].every(w=>planted(sign,w)));
      result.relayTurn=[1,-1].every(sign=>[.25,.5,1].every(w=>planted(sign,w,true)));
      for(const pos of ['SS','1B']){
        const single=row(batter,'1B',1,[batter,0,0]);single[17]='GB:'+pos;
        single[20]=[67,-12,0,0,2,18,0,0,0,0,0,0,1];
        const g={...original,pbp:[preceding,single,later]},play=await replay(g);
        const receiver=c3DFielder(g,1,pos==='1B'?'P':'1B'),fielder=c3DFielder(g,1,pos);
        result['slowRoller'+pos]=play.did('d'+fielder.id,'throw')&&play.events.some(e=>e.key==='d'+receiver.id&&e.phase==='1루 송구')
          &&play.board.hits.a===1&&Match3D.actorDistance('o'+batter,CBS[0])<.1;
      }
      const ground=row(batter,'OUT',2);ground[17]='GB:SS';
      const reverse=fixture([preceding,ground,later],'reverse'),backhand=await replay(reverse.g);
      result.reverseThrow=backhand.did('d'+reverse.def.id,'throw_backhand_run')
        &&backhand.events.some(e=>e.phase==='역방향 송구');
      const fly=row(batter,'OUT',2);fly[17]='FB:CF';fly[19]=[0,64,'FB','CF'];
      const slide=fixture([preceding,fly,later],'slide'),caught=await replay(slide.g);
      const center='d'+slide.def.id;
      result.outfieldSlide=caught.did(center,'run_sprint')&&caught.did(center,'field_slide_catch')
        &&caught.did(center,'fielder_show_glove');
      const drop=row(batter,'1B',1,[batter,0,0]);drop[17]='FB:LF';drop[19]=[-21,51,'FB','LF'];
      const bloop=fixture([preceding,drop,later],'converging'),landed=await replay(bloop.g);
      result.bloop=bloop.choice.converging.every(a=>landed.did(a.key,'run_sprint')||landed.did(a.key,'run'))
        &&landed.board.hits.a===1&&Match3D.actorDistance('o'+batter,CBS[0])<.1;
      const error=row(batter,'OUT',1,[batter,0,0]);error[17]='FB:CF';error[19]=[0,75,'FB','CF'];error[9]=1;
      const recovered=await replay({...original,pbp:[preceding,error,later]});
      const lost=recovered.events.findIndex(e=>e.phase==='낙구'),pickup=recovered.events.findIndex(e=>e.phase==='공을 다시 잡음'),relay=recovered.events.findIndex(e=>e.phase==='실책 뒤 리커버리');
      result.recovery=lost>=0&&lost<pickup&&pickup<relay&&recovered.board.errors.h===1&&Match3D.actorDistance('o'+batter,CBS[0])<.1;
      const triple=row(batter,'3B',1,[0,0,batter]);
      const ran=await replay({...original,pbp:[preceding,triple,later]});
      result.runnerSlide=['slide_head','slide_hook_right'].some(clip=>ran.did('o'+batter,clip))&&Match3D.actorDistance('o'+batter,CBS[2])<.1;
      const dive=fixture([preceding,ground,later],'slide','dive'),dived=await replay(dive.g);
      result.infieldDive=dived.did('d'+dive.def.id,'field_dive_ground')&&dived.did('d'+dive.def.id,'throw');
      const wallFly=row(batter,'OUT',2);wallFly[17]='FB:CF';wallFly[19]=[0,107,'FB','CF'];
      const wall=fixture([preceding,wallFly,later],'wallCatch'),jump=await replay(wall.g);
      result.wallJump=jump.did('d'+wall.def.id,'catch_jump')&&jump.did('d'+wall.def.id,'fielder_show_glove');
      const firstGround=row(batter,'OUT',2);firstGround[17]='GB:1B';
      const cover=fixture([preceding,firstGround,later],'pitcherCover'),covered=await replay(cover.g);
      result.pitcherCover=covered.events.some(e=>e.key==='d'+pid&&e.phase==='투수 베이스 커버 · 아웃')
        &&Match3D.actorDistance('d'+pid,CBS[0])<1;
      const scoop=fixture([preceding,ground,later],'scoop'),scooped=await replay(scoop.g);
      const first='d'+c3DFielder(scoop.g,1,'1B').id;
      result.firstBaseScoop=scooped.did(first,'catch_throw_low');
      const sacrifice=row(batter,'OUT',2);sacrifice[6]=sacrifice[7]=1;sacrifice[13]=1;
      sacrifice[14]=[{id:runner,from:3,to:4,result:'safe'}];sacrifice[17]='FB:RF';sacrifice[19]=[27,72,'FB','RF'];
      const tag=await replay({...original,pbp:[row(runner,'3B',1,[0,0,runner]),sacrifice,later]});
      const catchAt=tag.events.find(e=>e.phase==='포구 · 아웃')?.at;
      const breakAt=tag.players.find(a=>a.key==='o'+runner)?.motionHistory.find(m=>m.at>=tag.started&&/^run/.test(m.name))?.at;
      result.tagUp=Number.isFinite(catchAt)&&breakAt>=catchAt&&tag.board.sa===1;
      const stolen=[0,'SB',runner,1,[0,runner,0]];
      const stealRows=[row(runner,'1B',1,[runner,0,0]),stolen,later];
      const stealDay=Array.from({length:100},(_,i)=>original.day+i).find(day=>{
        const g={...original,day,pbp:stealRows},style=pcH(g,1,'slide');
        return pcH(g,1,'steal-cover')<.5&&style>=.36&&style<.65;
      });
      if(stealDay==null)throw Error('No shortstop and hook-slide fixture');
      const stealGame={...original,day:stealDay,pbp:stealRows};
      G.games[0]=stealGame;castJump(1,false);
      await cAnim(1);
      const steal=Match3D.info(true),shortstop='d'+c3DFielder(stealGame,1,'SS').id;
      result.stealCover=steal.players.find(a=>a.key===shortstop)?.motionHistory.some(m=>m.name==='tag_glove')
        &&steal.players.find(a=>a.key==='o'+runner)?.motionHistory.some(m=>m.name==='slide_hook_left')
        &&Match3D.actorDistance('o'+runner,CBS[1])<.1&&steal.board.outs===1;
      castJump(2,false);
      result.seekCleanup=Match3D.info(true).players.every(a=>!/^field_slide|throw_backhand_run|slide_(head|hook)/.test(a.actualClip));
    }finally{
      G.games[0]=original;
      localStorage.removeItem('fo_cam');
      castJump(0,false);
    }
    return result;
  });
  for(const [key,passed] of Object.entries(report))assert.equal(passed,true,key+': '+JSON.stringify(passed));
  console.log('Sliding plays, reverse throw, bloop, error recovery, dive, wall jump, pitcher cover, scoop, tag-up, steal coverage and seek passed');
}

async function checkBaserunning(page){
  const results=await page.evaluate(async()=>{
    const original=G.games[0],bat=original.box.a.lineup.slice(0,3).map(row=>row.id);
    const [starter,reliever]=original.box.h.pit.map(row=>row.id);
    if(reliever==null)throw Error('Fixture has no relief pitcher');
    const g={...original},[first,second]=bat;
    UI.cast.mode='all';UI.cast.spd=10;
    const hit=(id,result,bases,pid=starter)=>[0,id,pid,result,0,bases,0,0,0];
    const results={};
    async function play(rows,k){
      g.pbp=rows;G.games[0]=g;castJump(k,false);
      await cAnim(k);
      return Match3D.info(true);
    }
    try{
      const home=await play([hit(first,'3B',[0,0,first]),[0,'CS',first,1,[0,0,0]],hit(second,'OUT',[0,0,0])],1);
      const catcher=original.box.h.lineup.find(row=>row.pos==='C').id;
      results.homeTag=home.events.some(e=>e.key==='d'+catcher&&e.phase.includes('\uC544\uC6C3'));
      results.homeOut=document.getElementById('cs-bso').dataset.outs==='1';
      const advanceRows=[hit(first,'1B',[first,0,0]),hit(second,'1B',[second,first,0]),[0,'SB',first,0,[0,second,first],'WP']];
      g.pbp=advanceRows;castJump(2,false);
      const firstActor=()=>Match3D.info(true).players.find(a=>a.id===first&&a.role==='runner');
      Match3D.leave('o'+first,3000);
      const leaving=firstActor()?.leaveIn>0;
      await play(advanceRows,2);
      results.seekCleanup=leaving&&firstActor()?.leaveIn===0&&firstActor().visible;
      const advances=[Match3D.actorDistance('o'+first,CBS[2]),Match3D.actorDistance('o'+second,CBS[1])];
      results.advance=advances.every(d=>d!=null&&d<.1)||{advances,actors:Match3D.info(true).players.filter(a=>a.role==='runner').map(({id,position,moving})=>({id,position,moving})),bases:cBefore(g,2).bases,cards:[...document.querySelectorAll('#cs-stage .cc.of.run')].map(e=>[e.dataset.k,e.style.left,e.style.top])};
      const pickoff=await play([hit(first,'2B',[0,first,0]),[0,'CS',first,1,[0,0,0],'PK']],1);
      const returning=pickoff.players.find(a=>a.id===first&&a.role==='runner');
      results.pickoff=returning?.visible===false&&returning.motionHistory.some(m=>m.name==='slide_head')&&
        pickoff.players.some(a=>a.role==='field'&&a.motionHistory.some(m=>m.name==='tag_glove'));
      const rows=[[0,'PC',reliever],hit(first,'OUT',[0,0,0],reliever)];
      g.pbp=rows;castJump(0,false);
      results.oldPitcher=Match3D.info(true).players.find(a=>a.pitcher)?.id===starter;
      const changed=await play(rows,0);
      results.newPitcher=changed.players.find(a=>a.pitcher)?.id===reliever&&changed.board.pitcher===pNmAny(reliever,g);
    }finally{G.games[0]=original;castJump(0,false);}
    return results;
  });
  assert.deepEqual(results,{homeTag:true,homeOut:true,advance:true,pickoff:true,seekCleanup:true,oldPitcher:true,newPitcher:true});
  console.log('Home tag, multi-runner advance, pickoff, seek cleanup and opening pitching change passed');
}

async function checkCrowd(page,homer){
  assert(homer>=0,'The crowd fixture needs a recorded away home run');
  await page.evaluate(k=>{UI.cast.mode='all';UI.cast.spd=2;castJump(k,true);},homer);
  await page.waitForFunction(()=>Match3D.info().crowd.phase==='anticipate',null,{timeout:60000,polling:50});
  const anticipation=await page.evaluate(()=>Match3D.info().crowd);
  assert(anticipation.level<.3);
  assert(await page.evaluate(k=>{
    const g=G.games[0],b=cBefore(g,k),notice=document.getElementById('md-score-change');
    return +document.getElementById('cs-sa').textContent===b.sa&&notice.hidden;
  },homer),'Home-run score was shown before the ball landed');
  assert(await page.evaluate(k=>{
    const g=G.games[0],ph=g.pbp[k][20],card=document.getElementById('md-contact-card');
    if(!ph)return card.hidden;
    const dot=document.querySelector('.md-field-zone .md-pitch-dot.latest'),pitch=cPitchSeq(g,k).at(-1);
    return card.hidden&&dot?.getBoundingClientRect().width>0&&+dot.dataset.x===pitch.x&&+dot.dataset.y===pitch.y;
  },homer),'Flight must show the last pitch until the home run is scored');
  // Previously four separate browser round trips could reach the next
  // batter in software WebGL. Require the cheers, the committed score and
  // the measured flight to be present together on the very same frame.
  const seen=await page.waitForFunction(k=>{
    const {crowd,bench,board}=Match3D.info();
    if(crowd.phase!=='homer'||!crowd.raised||UI.cast.completed!==k)return false;
    const row=G.games[0].pbp[k],notice=document.getElementById('md-score-change'),score=document.getElementById('cs-sa');
    const card=document.getElementById('md-contact-card'),ph=row[20];
    const values=[...card.querySelectorAll('dd')].map(e=>parseInt(e.textContent,10));
    const scored=+score.textContent===row[7]&&score.classList.contains('pop')&&!notice.hidden
      &&notice.textContent.includes('홈런 +'+row[6]+'점')&&board.sa===row[7];
    // Old tracker (speed, angle, distance) → home-run graphic in reading order.
    const labels=[...card.querySelectorAll('dt')].map(e=>e.textContent);
    const metrics=card.getBoundingClientRect().width>0&&getComputedStyle(card).visibility==='visible'&&!!card.querySelector('svg circle')&&document.querySelector('.md-field-zone').getBoundingClientRect().width===0
      &&labels.join('|')==='비거리|타구 속도|발사각'&&values[0]===Math.round(Math.hypot(ph[4],ph[5]))&&values[1]===ph[0]&&values[2]===ph[1];
    const landing=globalThis.__s.landing?.position;
    const gap=landing?Math.hypot(landing[0]+ph[4],landing[2]-ph[5]):Infinity;
    return {crowd,bench,mute:!sndPref(),scored,metrics,gap};
  },homer,{timeout:60000,polling:30});
  const result=await seen.jsonValue();
  await seen.dispose();
  assert(result.mute&&result.crowd.home===false&&result.crowd.level>.9&&result.bench.cheer==='a',JSON.stringify(result));
  assert(result.scored,'The committed score and the home-run notice must be visible with the crowd response');
  assert(result.metrics,'Scored home run must replace the zone with recorded flight metrics');
  assert(result.gap<1,'3D landing must match the recorded homer within rounding distance: '+result.gap);
  await page.evaluate(()=>A.castInning());
  const cleared=await page.evaluate(()=>({phase:Match3D.info().crowd.phase,bench:Match3D.info().bench.cheer,scoreNotice:document.getElementById('md-score-change').hidden,contact:document.getElementById('md-contact-card').hidden}));
  assert.deepEqual(cleared,{phase:null,bench:null,scoreNotice:true,contact:true});
  const deepOut=await page.evaluate(()=>{
    const g=G.games[0];
    const k=g.pbp.findIndex((row,k)=>{
      if(row[3]!=='OUT'||row[9]||gamePA(row).fc)return false;
      const p=cContactPlan(g,k,cBefore(g,k),true);
      return p.arc&&!p.gb&&p.spot&&Match3D.distance(CHM,p.spot)>62;
    });
    return k<0?null:{k,home:g.pbp[k][0]%2===0};
  });
  assert(deepOut,'The crowd fixture needs a recorded deep fly out');
  await page.evaluate(k=>castJump(k,true),deepOut.k);
  await page.waitForFunction(()=>Match3D.info().crowd.phase==='defense',null,{timeout:60000,polling:50});
  assert.equal(await page.evaluate(()=>Match3D.info().crowd.home),deepOut.home);
  await page.waitForFunction(k=>UI.cast.completed===k,deepOut.k);
  assert(await page.evaluate(()=>document.getElementById('md-contact-card').hidden&&document.querySelector('.md-field-zone').getBoundingClientRect().width>0));
  // The open phone pitch box stays open after rotation. On larger screens
  // the same control becomes a pitch list, which also needs its own space.
  for(const [width,height] of [[390,844],[640,360],[844,390],[1366,768]]){
    await page.setViewportSize({width,height});
    const frame=await page.evaluate(k=>{
      castFit();castJump(k,false);
      const g=G.games[0],seq=cPitchSeq(g,k),details=document.getElementById('md-pitch-detail');
      details.open=true;cShowPitch(g,k,seq,seq.length-1);
      cBoard(g,pbpState(g,k),true);
      const card=document.getElementById('md-contact-card');
      for(const a of card.getAnimations())a.finish();
      const box=card.getBoundingClientRect(),dock=details.querySelector('.md-pitch-detail-body').getBoundingClientRect();
      const field=document.querySelector('.md-field-body').getBoundingClientRect();
      return {inside:box.width>0&&box.top>=field.top&&box.bottom<=field.bottom&&box.left>=field.left&&box.right<=field.right,
        separate:!!dock.width&&(box.bottom<=dock.top||box.right<=dock.left),count:card.querySelectorAll('dd').length};
    },homer);
    assert.deepEqual(frame,{inside:true,separate:true,count:3},width+'px home run vs pitch detail');
  }
  console.log('Away home run, committed HUD score, defensive catch, muted crowd animation, inning skip and open pitch history passed');
}

async function checkBatting(page){
  const batting=await page.evaluate(()=>{
    const g=G.games[0],k=g.pbp.findIndex(row=>typeof row[1]==='number'),id=g.pbp[k][1],p=G.players[id],old=p.bt;
    const clips=['swing','swing_hit_1','swing_hit_2'],result=[],ready=[],overlaps=[];
    Match3D.viewBatter(true,'side');
    try{
      for(const side of ['\uC6B0','\uC88C']){
        p.bt=side;castJump(k,false);Match3D.viewBatter(true,'side');
        for(const name of ['batting_stance','batting_stance_alt',...clips]){
          for(const t of [.04,.25,.50]){
            const exists=Match3D.posePreview('batter',name,t);
            const actor=Match3D.info(true).players.find(a=>a.role==='batter'),bones=Match3D.bonesOf('batter');
            const tilt=Math.atan2(Math.hypot(bones.Neck[0]-bones.Hips[0],bones.Neck[2]-bones.Hips[2]),bones.Neck[1]-bones.Hips[1]);
            ready.push({side,name,t,exists,aim:actor.headForward[2],height:actor.headForward[1],tilt});
          }
        }
        for(const name of ['batting_stance','batting_stance_alt',...clips]){
          const duration=Match3D.posePreview('batter',name,0);
          for(let t=0;t<=duration;t+=.08){
            Match3D.posePreview('batter',name,t);
            const a=[...globalThis.__s.actors.values()].find(a=>a.role==='batter');
            const point=n=>a.model.getObjectByName('mixamorig'+n).getWorldPosition(a.bat.position.clone());
            const scale=point('LeftArm').distanceTo(point('RightArm'))/.33;
            const barrel=Array.from({length:28},(_,i)=>a.bat.localToWorld(a.bat.position.clone().set(0,.18+i*.025,0)));
            for(const [x,y,r] of [['Hips','Spine2',.15],['Spine2','Neck',.16],['Neck','Head',.14],['Head','Crown',.14],['LeftArm','RightArm',.08],['LeftArm','LeftForeArm',.055],['RightArm','RightForeArm',.055]]){
              const base=point(x),dir=y==='Crown'?base.clone().sub(point('Neck')).normalize().multiplyScalar(.14*scale):point(y).sub(base);
              if(barrel.some(p=>{
                const u=Math.max(0,Math.min(1,p.clone().sub(base).dot(dir)/dir.lengthSq()));
                return p.distanceTo(base.clone().addScaledVector(dir,u))<(r+.032)*scale;
              })){overlaps.push({side,name,t,x});break;}
            }
          }
        }
        for(const name of clips){
          const times=[0,.45,.90,1.20,1.51];
          for(const t of times){
            if(!Match3D.posePreview('batter',name,t)){
              result.push({side,name,t,missing:true});continue;
            }
            const a=[...globalThis.__s.actors.values()].find(a=>a.role==='batter');
            const bone=s=>a.model.getObjectByName('mixamorig'+s+'Hand');
            const local=(bone,x,y,z)=>bone.localToWorld(bone.position.clone().set(x,y,z));
            const glove=a.model.getObjectByName('Gear_BattingGlove_L'),left=bone('Left'),right=bone('Right');
            const points=[];
            for(let n=0;n<glove.geometry.attributes.position.count;n+=2){
              const pt=left.worldToLocal(glove.localToWorld(glove.getVertexPosition(n,left.position.clone())));
              if(pt.y>.07&&pt.y<.102)points.push(pt);
            }
            const center=points.reduce((sum,v)=>sum.add(v),left.position.clone().set(0,0,0)).multiplyScalar(1/points.length);
            const shaft=a.bat.localToWorld(center.clone().set(0,.078,0)), upper=a.bat.localToWorld(center.clone().set(0,.145,0));
            result.push({side,name,t,left:a.left,held:a.bat.visible,
              lead:shaft.distanceTo(left.localToWorld(center)),
              support:upper.distanceTo(local(right,.008,.084,-.010))});
          }
        }
      }
      p.bt='\uC6B0';castJump(k,false);
      const chosen=[0,.5,.9].map(value=>{
        Match3D.swing(900,'swing',value);
        return Match3D.info(true).players.find(a=>a.role==='batter').actualClip;
      });
      const stance=Match3D.posePreview('batter','batting_stance_alt',.5);
      const walkStart=Match3D.posePreview('batter','batter_walk_in',0);
      const start=Match3D.bonesOf('batter').Hips;
      Match3D.posePreview('batter','batter_walk_in',walkStart);
      const end=Match3D.bonesOf('batter').Hips;
      return {result,ready,overlaps,chosen,stance,walk:walkStart,walkDistance:Math.hypot(start[0]-end[0],start[2]-end[2])};
    }finally{p.bt=old;castJump(k,false);}
  });
  assert.equal(batting.overlaps.length,0,'Bat barrel intersects the torso or head: '+JSON.stringify(batting.overlaps.slice(0,6)));
  for(const frame of batting.ready){
    assert(frame.exists&&frame.aim>.82&&frame.height>-.22&&frame.tilt<.41,'Batter looks away or bows before the swing: '+JSON.stringify(frame));
  }
  for(const frame of batting.result){
    assert(!frame.missing&&frame.held&&frame.lead<.018,JSON.stringify(frame));
    assert.equal(frame.left,frame.side==='\uC88C');
    if(frame.t===1.51)assert(frame.support>.12,'The trail hand did not release: '+JSON.stringify(frame));
  }
  assert.deepEqual(batting.chosen,['swing','swing_hit_1','swing_hit_2']);
  assert(batting.stance>0&&batting.walk>0&&batting.walkDistance>.35);
  console.log('Three swings, lead-hand grip in 30 poses, alternate stance and walk-in passed');
  if(process.env.MATCH_GRIP_CAPTURE){
    await page.evaluate(()=>{
      const g=G.games[0],k=g.pbp.findIndex(row=>typeof row[1]==='number');G.players[g.pbp[k][1]].bt='\uC6B0';
      castJump(k,false);Match3D.viewBatter(true,'side');Match3D.posePreview('batter','swing_hit_2',1.51);
    });
    const clip=await page.locator('.md-field-body').boundingBox();
    await page.screenshot({path:process.env.MATCH_GRIP_CAPTURE,clip});
  }
}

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
    const crowdOnly=process.argv.includes('--crowd');
    const fixture=await page.evaluate(crowdOnly=>{
      globalThis.__FO3D_DEBUG=true;
      return withRng(1203,()=>{
        buildWorld({lite:true});claimTeam(6);G.tut={done:true,step:99};G.medSet=true;
        G.day=G.cal.open;G.entryY=G.year;for(const t of G.teams)setEntry(t.id);
        const h=G.user,a=G.teams.find(t=>t.id!==h).id;
        let game;
        for(let i=0;i<(crowdOnly?12:1);i++){
          game=simGame(G.day,h,a,false);
          if(!crowdOnly||game.pbp.some(row=>row[3]==='HR'&&row[0]%2===0))break;
        }
        applyGame(G.day,h,a,game,false);
        const g=gameRecord(G.day,h,a,game,'');G.games=[g];
        localStorage.setItem('fo_snd','0');UI.title=false;UI.tab='home';render();A.cast(0);
        castJump(0,false);UI.cast.mode='all';UI.cast.spd=3;
        const scoring=g.pbp.findIndex(row=>typeof row[1]==='number'&&row[6]>0);
        return {scoring,plays:g.pbp.length,final:{sa:g.as,sh:g.hs},awayHomer:g.pbp.findIndex(row=>row[3]==='HR'&&row[0]%2===0)};
      });
    },crowdOnly||process.argv.includes('--showcase'));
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
    if(process.argv.includes('--reactions')){await checkReactions(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--situational-reactions')){await checkSituationalReactions(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--coverage')){await require('./lib/field-playback.cjs')(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--fielding-motions')){await checkFieldingMotions(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--endings')){await checkEndings(page);return;}
    if(process.argv.includes('--transitions')){await checkTransitions(page);return;}
    if(process.argv.includes('--baserunning')){await checkBaserunning(page);return;}
    if(crowdOnly){await checkCrowd(page,fixture.awayHomer);return;}
    if(process.argv.includes('--venues')){await require('./lib/venue-playback.cjs')(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--showcase')){await require('./lib/showcase-playback.cjs')(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--broadcast')){await require('./lib/broadcast-playback.cjs')(page);assert.deepEqual(errors,[]);return;}
    if(process.argv.includes('--batting')){await checkBatting(page);return;}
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
    const runners=await page.evaluate(()=>({html:document.querySelectorAll('#md-hud-diamond .on').length,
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
