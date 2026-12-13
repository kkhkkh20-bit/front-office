const assert=require('node:assert/strict');
module.exports=async function checkFieldPlay(page){
 const result=await page.evaluate(async()=>{
  const original=G.games[0],pid=original.box.h.pit[0].id;
  const [r1,r2,r3,batter,next]=original.box.a.lineup.map(p=>p.id);
  const empty=[0,0,0];
  function pa(id,o,outs,bases=empty){return [0,id,pid,o,outs,bases,0,0,0];}
  function hit(pos,o,outs,details,ph,t='GB',bases=empty){
   const r=pa(batter,o,outs,bases);
   r[18]={fc:false,error:false,fielder:pos,bipType:t,outBase:1,outRunner:batter};
   r[19]=[ph[2],Math.round(Math.hypot(ph[4],ph[5])),t,pos];
   r[20]=ph;r[24]={pos,...details};r[21]='';
   r[15]={v:1,pitches:[{t:'투심',v:143,x:.44,y:.62,b:0,s:0,res:'타격'}]};
   return r;
  }
  const checks={},was=UI.cast.spd;
  async function replay(rows){
   const later=pa(next,'OUT',1);later[0]=1;
   const g=G.games[0]={...original,pbp:[...rows,later],incidents:[],injS:[]};
   const k=rows.length-1,row=rows[k];
   castJump(k,false);const now=performance.now();
   const stationed={};
   for(const pos of ['1B','2B','SS','3B','LF','CF','RF']){
    const key='d'+c3DFielder(g,k,pos).id;
    const p=__s.actors.get(key).root.position;
    stationed[pos]=[p.x,p.z];
   }
   if(row[24]?.cover){
    const hitter=castSnapshot(g,k).batter;
    if(!hitter||!__s.actors.get('o'+hitter)?.root.visible)throw Error('Missing hitter on a steal');
   }
   globalThis.__cover=null;globalThis.__runlog=[];
   const badge=document.getElementById('md-score-change');
   let announcement,scoreAt;
   const watch=new MutationObserver(()=>{
    if(!badge.hidden&&badge.dataset.kind==='run'&&!scoreAt){
     const b=Match3D.info().board;
     scoreAt={sa:b.sa,outs:b.outs,first:!announcement};
    }
    if(!badge.hidden&&badge.dataset.kind==='field'&&!announcement){
     announcement={name:badge.textContent,outs:Match3D.info().board.outs,runner:__s.followRunner};
    }
   });
   watch.observe(badge,{attributes:true,attributeFilter:['hidden']});
   try{await cAnim(k);}finally{watch.disconnect();}
   if(row[24]?.trap||row[24]?.relay?.trap){
    const finish=castFieldFinish(row),id=row[24].relay?.id||row[2];
    if(announcement?.runner!=='o'+id||announcement.outs!==(typeof row[1]==='number'?row[4]:row[3])||
        !announcement.name.includes(finish.code)||!announcement.name.includes(finish.title))
      throw Error('Rundown result missing before cut '+JSON.stringify(announcement));
   }
   const info=Match3D.info(true),call=pbpCall(g,k,true).c;
   const events=info.events.filter(e=>e.at>=now);
   const at=(phase,pos)=>events.findIndex(e=>e.phase===phase&&e.key==='d'+c3DFielder(g,k,pos).id);
   const phases=events.map(e=>e.phase),after=['SB','CS'].includes(row[1])?row[3]:row[4];
   const [sa,sh]=typeof row[1]==='number'?[row[7],row[8]]:row[1]==='SB'&&row[6]||[0,0];
   if(UI.cast.completed!==k||info.board.outs!==after||info.board.sa!==sa||info.board.sh!==sh)
     throw Error('Uncommitted result '+call+' '+JSON.stringify(info.board));
   const coverage=globalThis.__cover;
   if(coverage){
    const all=coverage.busy.concat(coverage.jobs.map(j=>j.pos));
    if(new Set(all).size!==all.length)throw Error('Duplicate coverage '+all.join(','));
   }
   const state=pbpState(g,k);
   if(state.sa!==sa||state.sh!==sh)throw Error('Delayed score '+call);
   const live=castSnapshot(g,k+1,true),event=live.events.at(-1),last=live.history.at(-1);
   if(live.teams.a.stats.r!==sa||live.teams.h.stats.r!==sh||last.sa!==sa||last.sh!==sh||
      (live.teams.a.innings[0]||0)!==sa||sa&&event?.runs!==sa)throw Error('Stale dashboard '+call);
   const kind=row[24]?.triple?'삼중살':row[24]?.trap?'협살':row[24]?.extra?'태그 아웃':row[24]?.relay?.result==='out'?'보살':'';
   if(kind&&(event?.i!==k||!event.label.includes(kind)))throw Error('Missing play '+kind+' '+call);
   const wrap=pcFieldWrap(g,k,pbpCall(g,k,true),true);
   return {stationed,at,call,phases,coverage,keep:cKeep(g,k,'key'),row,legs:globalThis.__runlog,scoreAt,wrap:wrap.turns};
  }
  try{
   UI.cast.mode='all';UI.cast.spd=4;
   // A ball caught above the wall is an out, including in the radio call.
   const robbed=hit('LF','OUT',1,{},[164,34,-27,51,-50,98,7,5,-42,79,0,0,0],'FB');
   const overWall=pbpCall({...original,pbp:[robbed]},0,true).c;
   checks.robbed=overWall.includes('담장')&&overWall.includes('아웃')&&!overWall.includes('홈런')||overWall;
   const third=hit('3B','OUT',3,{triple:[1.98,2.92,4.06],batterMs:4072},[156,-5,-33,11,-15,23,5,6,-15,23,1,18,0]);
   third[18].triple=true;
   third[14]=[{id:r2,from:2,to:3,result:'out'},{id:r1,from:1,to:2,result:'out'}];
   const tp=await replay([pa(r3,'BB',0,[r3,0,0]),pa(r2,'BB',0,[r2,r3,0]),pa(r1,'BB',0,[r1,r2,r3]),third]);
   const times=[tp.at('3루 포스아웃','3B'),tp.at('2루 포스아웃','2B'),tp.at('1루 아웃','1B')];
   checks.triple=times[0]>=0&&times[1]>times[0]&&times[2]>times[1]&&tp.keep&&tp.legs.some(m=>m.base===1&&m.out&&m.diff===12)&&tp.wrap?.length===1&&tp.wrap[0].t.includes('만루')&&tp.call.includes('5-4-3 삼중살')&&paK(third)[0]==='삼중살'||{times,call:tp.call,phases:tp.phases,legs:tp.legs,label:paK(third)[0],key:tp.keep};
   checks.trailer=tp.coverage.jobs.some(j=>j.pos==='SS'&&j.role==='backupSecond');
   const line=hit('SS','OUT',3,{line:true,triple:[1.46,1.82,2.94],leads:[9.2,10.2],back:[1690,1780]},[132,12,-2,15,-1,38,6,1,-8,35,1,0,0],'LD');
   line[18].triple=true;
   line[14]=[{id:r2,from:2,to:2,result:'out'},{id:r1,from:1,to:1,result:'out'}];
   const air=await replay([pa(r2,'BB',0,[r2,0,0]),pa(r1,'BB',0,[r1,r2,0]),line]);
   const clean=air.at('포구 · 아웃','SS'),second=air.at('2루 귀루 아웃','SS');
   checks.lineTriple=!air.legs.some(m=>m.base===1)&&clean>=0&&second>clean&&air.at('1루 귀루 아웃','1B')>second&&air.keep&&
     air.call.includes('직선타')&&air.call.includes('삼중살')&&!air.call.includes('5-4-3')||{events:air.phases,call:air.call};
   const p=hit('P','OUT',1,{first:{to:'1B',kind:'throw'}},[133,-2,3,15,1,18,1,7,0,18,1,17,0]);
   p[23]=['ia=left',1621,2842,421,3245,-1713,4127,-1731,2878,-3745,8021,7,9498,4623,7244];
   const mound=await replay([p]);
   const expected=castRecordedField(p);
   checks.alignment=Object.entries(expected.xy).every(([pos,xy])=>Math.hypot(...xy.map((v,i)=>v-mound.stationed[pos][i]))<.012)||mound.stationed;
   checks.charge=mound.coverage.jobs.some(j=>j.role==='charge'&&j.pos==='2B')&&mound.at('아웃','1B')>=0||mound.coverage;
   for(const [pos,kind,to,x,z,call] of [['P','step','P',10,20,'베이스 터치 · 아웃'],['P','toss','1B',9,17,'토스 · 아웃'],['1B','toss','P',15,24,'투수 베이스 커버 · 아웃']]){
    const m=await replay([hit(pos,'OUT',1,{first:{kind,to}},[71,-33,27,26,x,z,pos==='P'?1:3,6,0,18,1,6,0])]);
    checks[pos+kind]=m.at(call,to)>=0&&(kind==='step'?m.call.includes('직접 1루')&&!m.phases.includes('송구'):m.phases.includes('언더핸드 토스')&&m.call.includes('토스'))||m.phases;
   }
   for(const first of ['P','C'])for(const turns of [3,4]){
    const row=[0,'CS',r1,1,empty],pick=first==='P';
    if(pick)row[5]='PK';
    const trap=pick?['P','1B','SS']:['C','SS','1B'];
    if(turns===4)trap.push(trap[1]);
    row[24]={base:2,trap};
    const m=await replay([pa(r1,'1B',0,[r1,0,0]),row]);
    checks['trap'+first+turns]=m.at('협살 · 태그 아웃',trap.at(-1))>0&&m.phases.filter(v=>v==='협살').length===turns-1&&m.call.includes('협살')&&m.keep||m.phases;
   }
   for(const [pos,via,back,tagUp] of [['LF',null,'2B',false],['RF','2B','SS',false],['LF','SS','2B',true]]){
    const id=tagUp?r2:r1,from=tagUp?2:1,trap=[pos,via,'3B',back].filter(Boolean);
    const prior=pa(id,tagUp?'2B':'1B',0,tagUp?[0,r2,0]:[r1,0,0]);
    const relay={id,base:3,from,result:'out',to:'3B',tag:tagUp,speed:28,via,trap,gap:15};
    const sign=pos==='LF'?-1:1,ph=[137,tagUp?32:17,24*sign,tagUp?43:25,35*sign,67,pos==='LF'?7:9,tagUp?1:0,41*sign,78,0,0,0,[[from,3,-15]]];
    const row=hit(pos,tagUp?'OUT':'1B',tagUp?2:1,{relay},ph,tagUp?'FB':'LD',tagUp?empty:[batter,0,0]);
    row[14]=[{id,from,to:3,result:'out'}];
    const score=pos==='LF'&&!tagUp;
    if(score){prior[5][2]=r3;row[6]=row[7]=1;}
    const m=await replay(score?[pa(r3,'3B',0,[0,0,r3]),prior,row]:[prior,row]);
    if(score)checks.tagAfterRun=m.scoreAt?.first&&m.scoreAt.outs===0&&m.scoreAt.sa===1&&
      m.wrap[0].play==='attack'&&m.wrap[0].t.includes('홈인')&&m.wrap[1].play==='defense'&&m.wrap[1].t.includes('보살')||
      {scoreAt:m.scoreAt,wrap:m.wrap};
    const third=m.at(via?'3루 중계 송구':'3루 직접 송구','3B');
    const chased=m.at('협살 · 태그 아웃',back);
    checks['cutoff'+pos+tagUp]=m.keep&&third>=0&&chased>third&&m.call.includes('협살')&&m.call.includes('보살')&&!m.call.includes('3루에서 아웃')&&
      m.coverage.busy.includes(back)&&m.call.includes(pcFielder(G.games[0],0,back,score?2:1))&&
      (m.at('중계 플레이',via||back)>=0)===!!via&&!m.phases.includes('3루 · 태그 아웃')&&
      pbpText(row,G.games[0]).includes('협살')||{call:m.call,phases:m.phases,coverage:m.coverage};
   }
   for(const cover of ['SS','2B']){
    const row=[0,'CS',r1,1,empty];row[24]={cover};
    const m=await replay([pa(r1,'1B',0,[r1,0,0]),row]);
    const defender=c3DFielder(G.games[0],1,cover);
    const history=Match3D.info(true).players.find(a=>a.key==='d'+defender.id)?.motionHistory;
    checks['steal'+cover]=m.at('태그 · 아웃',cover)>=0&&history?.some(e=>e.name==='tag_glove')&&
      m.call.includes(pcFielder(G.games[0],0,cover,1))||{call:m.call,phases:m.phases,history};
   }
   const infield=[148,-11,19,13,9,29,3,6,18,27,1,13,0];
   const bounce=hit('1B','DP',2,{pivot:'SS',firstTo:'P',turn:2241,end:3530},infield);
   const turn=await replay([pa(r1,'1B',0,[r1,0,0]),bounce]);
   checks.turn=turn.at('포스 아웃','SS')>=0&&turn.at('병살 · 아웃','P')>turn.at('포스 아웃','SS')&&turn.call.includes('3-6-1')||{phases:turn.phases,call:turn.call};
   const tag=hit('SS','OUT',2,{first:{kind:'throw',to:'1B'},extra:{from:'SS',base:4,to:'C',before:true,id:r3}},[134,-4,-12,16,-8,38,6,6,-10,44,1,9,0]);
   tag[14]=[{id:r3,from:3,to:4,result:'out'}];
   const two=await replay([pa(r3,'3B',0,[0,0,r3]),tag]);
   checks.tagAndForce=two.at('홈 · 태그 아웃','C')>=0&&two.at('1루 아웃','1B')>two.at('홈 · 태그 아웃','C')&&two.keep||two.phases;
   const across=hit('2B','OUT',3,{first:{to:'1B',kind:'throw',ms:1162},extra:{id:r2,base:3,to:'3B',before:false,from:'1B'}},[112,-8,12,16,7,31,4,6,12,30,1,11,0]);
   across[14]=[{id:r2,from:2,to:3,result:'out'}];
   const double=await replay([pa(r2,'2B',1,[0,r2,0]),across]);
   checks.throwBehind=double.at('1루 아웃','1B')>=0&&double.at('3루 · 태그 아웃','3B')>double.at('1루 아웃','1B')&&
     double.legs.some(leg=>leg.base===3&&leg.out&&leg.diff>=0)||{phases:double.phases,legs:double.legs};
   for(const n of [1,2]){
     const prior=pa(r1,n===1?'1B':'2B',0,n===1?[r1,0,0]:[0,r1,0]);
     const x=[0,'SB',r1,0,n===1?[0,r1,0]:[0,0,r1],'PKE'];
     x[24]={trap:n===1?['P','1B','SS']:['P','SS','3B','SS'],base:n+1,pos:n===1?'1B':'3B',error:'rundown'};
     const safe=await replay([prior,x]);
     checks['escape'+n]=safe.phases.includes('협살 탈출 · 세이프')&&!safe.phases.includes('협살 · 태그 아웃')&&
       safe.phases.includes('공을 다시 잡음')&&safe.keep&&safe.call.includes('협살')&&safe.call.includes((n+1)+'루에 살아')||{phases:safe.phases,call:safe.call};
   }
   for(const tag of ['WP','PB','PKE','SBE','OFE']){
     const run=tag==='PB'||tag==='WP',stolen=tag==='SBE';
     const prior=pa(r3,run?'3B':stolen?'2B':'1B',0,run?[0,0,r3]:stolen?[0,r3,0]:[r3,0,0]);
     const x=[0,'SB',r3,0,run?empty:stolen?[0,0,r3]:[0,r3,0],tag];
     if(run){x[6]=[1,0];x[7]=pid;x[8]=[];}
     if(tag==='OFE')x[24]={pos:'RF',error:'ofe'};
     const event=await replay([prior,x]);
     checks[tag]=event.phases.includes(RUNK[tag])&&event.phases.includes(run?'홈인':'추가 진루')&&
       (run?event.keep&&event.call.includes('홈을 밟습니다'):!event.call.includes('도루 성공'))||{phases:event.phases,call:event.call};
   }
   for(const cut of [false,true]){
    const relay={id:r3,base:4,from:3,result:'out',to:'C',tag:true,speed:30,...(cut?{via:'SS'}:{})};
    const row=hit('LF','OUT',2,{relay},[145,36,-23,43,-32,74,7,1,-40,75,0,0,0],'FB');
    row[14]=[{id:r3,from:3,to:4,result:'out'}];
    const m=await replay([pa(r3,'3B',0,[0,0,r3]),row]);
    const at=m.at('홈 · 태그 아웃','C');
    checks['home'+cut]=at>m.at('포구 · 아웃','LF')&&m.at('포구 · 아웃','LF')>=0&&
     (m.at('중계 플레이','SS')>=0)===cut&&m.call.includes('태그업')&&m.call.includes('보살')&&m.keep||m.phases;
    checks['outfield'+cut]=m.coverage.jobs.filter(q=>q.role==='backup'&&q.pos==='CF').length===1&&
      m.coverage.jobs.some(q=>q.pos==='RF'&&q.role==='shade')||m.coverage;
   }
  }finally{
   G.games[0]=original;UI.cast.spd=was;castJump(0,false);
  }
  checks.noLeak=!__s.trail.visible&&!__s.ballMotion&&!__s.renderErr&&!__s.backupKey;
  return checks;
 });
 for(const [name,value] of Object.entries(result))assert.equal(value,true,name+' '+JSON.stringify(value));
 console.log('Fielding shifts, backup lanes, relays, force clocks, rundowns, pitcher feeds, tags, commentary and seek passed',Object.keys(result).length);
};
