/* Use the same baseball decisions for scoring, radio and replay. Units here
   are metres and seconds, +x towards first. No stream draws, no UI state. */
function fdClock(s){return Math.round(s*100)/100;}
function fdRunTime(p){return BP.runB-(bpRunner(p)-50)*BP.runSpd;}
function fdTripleClock(k,b,r1,r2,pivot){
  if(!r1||!r2||!k?.rp||k.t!=='GB'||k.pos!=='3B'||k.ifh||k.ct!==BCT.FIELDED)return null;
  const d=dist2(k.rp,BASE_XY[3]);
  if(d>6.5)return null;
  // The lead force must come first. Move the ball into the throwing hand
  // on the way to the bag, set the feet and let the pivot man turn it.
  const foot=k.tp+.07+d/7.05,
    turn=foot+Math.max(.20,.45-d*.055)+dist2(BASE_XY[3],BASE_XY[2])/k.arm,
    end=turn+clamp(BP.piv-.055-pivot.dp*.006,.29,.57)+dist2(BASE_XY[2],BASE_XY[1])/pivot.arm;
  if(foot>=fdRunTime(r2)-.35||turn>=fdRunTime(r1)-.23||end>=bpBat1(b))return null;
  return [foot,turn,end].map(fdClock);
}
function fdTriplePlay(fs,k,b,base,outs){
  if(WORLD_BUILD>0||outs!==0||!base[0]||!base[1]||k?.pos!=='3B')return null;
  const times=fdTripleClock(k,b,base[0],base[1],bpAb(fs,'2B'));
  return times?{pos:'3B',triple:times,batterMs:Math.round(bpBat1(b)*1000)}:null;
}
// Runners reading a low liner through the middle can get doubled off.
// Measure their return against the catch, the step on second and the throw
// back to first. The advance and return distances are saved for the replay.
function fdLineTriple(k,base,outs){
  if(WORLD_BUILD>0||outs||!base[0]||!base[1]||base[2]||!k?.rp||
      k.t!=='LD'||!['SS','2B'].includes(k.pos)||![BCT.ROUTINE,BCT.RUNNING].includes(k.ct)||
      !(k.la<=15&&k.arm>0&&k.tp>0&&k.tp<1.82))return null;
  const d=dist2(k.rp,BASE_XY[2]);
  if(d>5.4)return null;
  // Carry momentum through second only when the catch is on the way in.
  const run=k.ct===BCT.RUNNING;
  if(run){
    const dx=k.rp[0]-k.fx,dz=k.rp[1]-k.fy;
    const toward=dx*(BASE_XY[2][0]-k.rp[0])+dz*(BASE_XY[2][1]-k.rp[1]);
    if(!(toward>.22*Math.hypot(dx,dz)*d))return null;
  }
  const step=run?.04+d/7.3:.09+d/6.65;
  const first=step+Math.max(.22,.39-d*.044)+dist2(BASE_XY[2],BASE_XY[1])/k.arm;
  const leads=[],back=[];
  for(let i=0;i<2;i++){
    const r=base[i],speed=clamp(7.2+(bpRunner(r)-50)*.019,6.42,8.15);
    const read=clamp(.42+(k.la-10)*.044-(playStyleHas(r,'rattle')?.18:0),.28,.78);
    const lead=(i?4.1:3.2)+Math.max(0,k.tp-read)*speed*.82;
    const turn=(playStyleHas(r,'headfirst')?.27:.38)+lead/speed;
    if(turn<=(i?step:first)+.085)return null;
    leads.push(fdClock(lead));back.push(Math.round(turn*1000));
  }
  return {pos:k.pos,line:true,triple:[k.tp,k.tp+step,k.tp+first].map(fdClock),leads,back};
}
/* Evaluate the same race when choosing a contact point and when assigning
   the putout. The delay is included before the runner margin is saved. A pitcher breaks
   towards first on a ball to his left. On a comebacker he may beat both
   the runner and a transfer on a ball he fields near the first-base line. */
function fdFirstRoute(k,b,pitcher,transfer=BP.xfer){
  const pos=k.pos,d=dist2(k.rp,BASE_XY[1]),isP=pos==='P',isFirst=pos==='1B';
  const toss=d<(isFirst||isP?11.5:8);
  const feed=toss?.26+d/14.2:transfer+d/k.arm;
  if(!isFirst&&!isP)return {to:'1B',kind:toss?'toss':'throw',delay:feed};
  const speed=clamp(7.3+((pitcher?.r?.spd??45)-45)*.016,6.7,8.05);
  const remain=bpBat1(b)+(k.la< -15?.1:0)-k.tp;
  const step=d/(isP?speed:7.2)+(isP?.09:.2);
  const cover=.46+dist2([0,18.44],BASE_XY[1])/speed+.12;
  const handoff=Math.max(cover-k.tp,feed);
  if(isFirst?(d<=4.6||step<=handoff+.16&&step<=remain+.1):d<=9.9&&step<=remain+.07)
    return {kind:'step',to:pos,delay:step};
  return {kind:toss?'toss':'throw',to:isFirst?'P':'1B',delay:isFirst?handoff:feed};
}
function fdFirstRecord(k,b,pitcher){
  const {to,kind,delay,look=0}=k.first||fdFirstRoute(k,b,pitcher);
  return {to,kind,ms:Math.round(delay*1000),...(look?{look:Math.round(look*1000)}:{})};
}
function fdOutfieldRoute(k,play,armStyle,homeStyle){
  const target=play.base,d=dist2(k.rp,BASE_XY[target]);
  // A cut is a real touch, not just a man getting into the throwing lane.
  // A good arm can reach the plate in one throw on a shallower hit.
  const contest=play.result==='out'||play.result==='safe';
  const range=clamp(BP.relay+(k.arm-BP.armOF)*2.35+(armStyle?7:0)+(homeStyle&&target===4?9:0)+(contest?9:-8),39,94);
  const right=k.rp[0]>4||k.pos==='RF',cut=right?'2B':'SS';
  const via=d>range?cut:null;
  const to=target===2?(cut==='SS'?'2B':'SS'):FD_BASE[target];
  return {...play,to,...(via?{via}:{}),speed:fdClock(k.arm)};
}
// A strong throw in the air saves the pivot, but long direct throws still
// lose some time to the higher release angle. Keep the old baseline for
// pre-generated history and records without a specific thrower.
function fdThrowDelay(k,to,d,q,withoutArm=false,result='out'){
  if(WORLD_BUILD>0||!q||!BP_OF[k.pos])return d>BP.relay?BP.rly:0;
  const plan=fdOutfieldRoute(k,{base:to,result},!withoutArm&&playStyleHas(q,'arm'),playStyleHas(q,'homeThrow'));
  return plan.via?BP.rly:clamp((d-BP.relay)*.013,0,.43);
}
function fdThrowPlan(fs,L,moves,holds,air){
  const k=L?.k,pos=L?.pos;
  if(!k?.rp||!BP_OF[pos])return null;
  const q=fielderAt(fs,pos),strong=playStyleHas(q,'arm'),plate=playStyleHas(q,'homeThrow');
  const tries=moves.filter(m=>m.from&&m.to>=2&&m.to<=4);
  // Prioritise a recorded out. Do not turn an uncontested run into a
  // play at home when a throw to another base was the actual decision.
  const winner=tries.find(m=>m.result==='out')||tries.find(m=>{
    const entry=L.rn?.find(x=>x[0]===m.from&&x[1]===m.to);
    return entry&&entry[2]<(plate&&m.to===4?17:strong?14:9);
  });
  if(winner)return fdOutfieldRoute(k,{base:winner.to,id:winner.id,from:winner.from,result:winner.result,tag:air},strong,plate);
  const stop=holds.find(h=>h.to===4||h.to===3);
  if(stop)return fdOutfieldRoute(k,{base:stop.to,id:stop.id,from:stop.from,result:'hold'},strong,plate);
  // Back into the infield. On a double or triple, throw ahead of the
  // batter rather than to the base he just passed.
  const base=k.res==='3B'?4:k.res==='2B'||tries.some(m=>m.to===3)?3:2;
  return fdOutfieldRoute(k,{base,result:'return'},strong,plate);
}
// A throw that beats the runner to third by over a second leaves room
// to turn back. Only allow the retreat when nobody trails him into second.
// The batter's hit, the number of outs and the outfielder's assist stand.
function fdOutfieldChase(fs,L,relay,o,bases){
  if(WORLD_BUILD>0||relay?.result!=='out'||relay.base!==3||
     !Array.isArray(bases)||bases[1]||bases[2])return relay;
  const firstToThird=o==='1B'&&relay.from===1;
  const tagUp=o==='OUT'&&relay.tag&&relay.from===2;
  if(!firstToThird&&!tagUp)return relay;
  const edge=L.rn?.find(([from,to])=>from===relay.from&&to===3)?.[2];
  if(!Number.isFinite(edge)||edge>-11)return relay;
  const back=relay.via==='2B'||!relay.via&&L.pos==='RF'?'SS':'2B';
  const trap=[L.pos,relay.via,'3B',back].filter(Boolean);
  if(trap.some(pos=>!fielderAt(fs,pos)))return relay;
  return {...relay,trap,gap:-edge};
}
// Against a right-handed hitter keep the shortstop in the pull lane.
// A switch-hitter takes the box opposite the current pitcher's arm.
function fdStealCover(fs,b){
  if(WORLD_BUILD>0||!b||!fs?.cur)return 'SS';
  const pos=bipSide(b,fs.cur)==='R'?'2B':'SS';
  return fielderAt(fs,pos)?pos:pos==='2B'?'SS':'2B';
}
function fdStealRow(half,out,id,outs,base,cover,trap=null){
  const x=[half,out,id,outs,base.map(p=>p?p.id:0)];
  if(trap)x[24]=trap;
  else if(WORLD_BUILD<=0&&cover)x[24]={cover};
  return x;
}
/* A runner beaten badly enough for a throw behind him can reverse course.
   Use the recorded attempt's margin, so replay frequency and scoring agree.
   The same possession list is used to assign assists and to stage the tag. */
function fdRundown(fs,r,to,margin,pick=false,cover=null){
  if(WORLD_BUILD>0||to<2||to>3||!Number.isFinite(margin))return null;
  const lead=playStyleHas(r,'rattle'),head=playStyleHas(r,'headfirst');
  const cut=clamp((pick?.79:.84)+(bpRunner(r)-55)*.002-(lead?.13:0)+(head?.055:0),.53,.96);
  if(margin<cut)return null;
  const dest=cover||FD_BASE[to],back=to===2?'1B':pick?'SS':'2B';
  const trap=pick?['P',back,dest]:['C',dest,back];
  if(margin>cut+(1-cut)*.72)trap.push(trap[1]);
  if(trap.some(p=>!fielderAt(fs,p)))return null;
  return {trap,base:to};
}
// Preserve the original pickoff outcome and error thresholds. A late
// miss in a rundown is charged to the actual thrower, with no putout.
function fdPickOut(fs,r,to,margin){
  const plan=fdRundown(fs,r,to,margin,true);
  if(plan)fdTrapOut(fs,plan);
  else fdThrow(fs,'P',to===2?'1B':'SS');
  fdAt(fs,'P','pko');
  return plan;
}
function fdPickError(fs,r,to,margin,advance){
  const plan=fdRundown(fs,r,to,margin,true);
  if(plan){
    plan.error='rundown';
    plan.pos=plan.trap[plan.trap.length-2];
  }
  advance('PKE',[[to-2,to-1]],plan?.pos||'P',plan);
}
function fdTrapOut(fs,play){
  for(const pos of new Set(play.trap.slice(0,-1)))fdAt(fs,pos,'a');
  fdAt(fs,play.trap[play.trap.length-1],'po');
}
// Same pivot and transfer clock used in bpDP. The first baseman cannot
// cover first on a long feed from the hole and must send his pitcher.
function fdPivotRoute(fs,k,dp){
  const pos=k.pos,d=dist2(k.rp,BASE_XY[2]);
  const self=(pos==='SS'||pos==='2B')&&d<7;
  const pivot=self?pos:pos==='CF'?(k.rp[0]<0?'2B':'SS'):['3B','SS','P','C'].includes(pos)?'2B':'SS';
  const f=bpAb(fs,pos),p=bpAb(fs,pivot);
  const release=k.tp+(self?0:BP.xfer-f.dp*.004);
  const feed=release+d/(self?6.5:pos==='CF'?k.arm:f.arm);
  const out=feed+(self?.4:BP.piv-p.dp*.006)+27.4/p.arm;
  const plan={pos,pivot,...(self?{step:2}:d<9?{toss:true}:{})};
  if(dp&&pos==='1B'){
    const back=release+.18+dist2(k.rp,BASE_XY[1])/7.2;
    // The pitcher breaks with the first baseman, before the turn at second.
    if(back+.10>out||back>3.32)plan.firstTo='P';
  }
  if(Number.isFinite(feed)){
    plan.turn=Math.round(feed*1000);
    if(dp)plan.end=Math.round(out*1000);
  }
  return plan;
}
function fdExtraOut(moves,pos,first,pivot){
  const m=moves.find(m=>m.result==='out'&&m.to>=3);
  if(!m)return null;
  // On a grounder to the right the batter can be retired first, followed
  // by a throw across. Otherwise cut down the lead runner before going to first.
  const across=m.from===2&&m.to===3&&['1B','2B','RF'].includes(pos);
  const before=!pivot&&!across;
  const to=FD_BASE[m.to];
  return {id:m.id,base:m.to,to,before,from:before?pos:pivot||first.to};
}
function fdFieldPlay(fs,b,L,o,dp,eRun,fc,moves,holds,before,last,bases){
  const k=L?.k,pos=L?.pos;
  if(WORLD_BUILD>0||!pos||!k?.rp||o==='HR'||!['OUT','1B','2B','3B'].includes(o))return null;
  if(eRun){
    const error=k.t!=='GB'?'drop':k.ct===BCT.STOP||k.tm>.65||k.pos==='1B'&&dist2(k.rp,BASE_XY[1])<5?'bobble':'wild';
    return {pos,error};
  }
  const air=o==='OUT'&&k.t!=='GB';
  if(dp&&air)return {pos,appeal:1};
  if(dp||fc){
    const plan=fdPivotRoute(fs,k,dp);
    if(fc){
      const extra=fdExtraOut(moves,pos,null,plan.pivot);
      if(extra)plan.extra=extra;
    }
    return plan;
  }
  const plan={pos};
  if(o==='OUT'&&!air&&k.t==='GB'){
    plan.first=fdFirstRecord(k,b,fs.cur);
    const extra=fdExtraOut(moves,pos,plan.first,null);
    if(extra){
      if(extra.before)plan.first={kind:'throw',to:pos==='1B'?'P':'1B'};
      plan.extra=extra;
      return plan;
    }
  }
  if(BP_OF[pos]&&!(pos==='CF'&&fs.gpPosition?.axes?.ia==='five'&&k.t==='GB'&&o==='OUT')){
    if(!air||!last||moves.length){
      const route=fdThrowPlan(fs,L,moves,holds,air);
      plan.relay=fdOutfieldChase(fs,L,route,o,bases);
    }
  }
  if(o==='1B'&&k.ifh)plan.first=fdFirstRecord(k,b,fs.cur);
  // A runner left on third cannot score on an inning-ending catch.
  if(air&&last&&before===2)return null;
  return plan.first||plan.relay?plan:null;
}
