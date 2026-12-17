/* 3D presentation uses the same deterministic fielder as the existing commentary. */
function c3DScore(g,k,st,includeCurrent=false){const n=Math.min(g.pbp.length,k+(includeCurrent?1:0)),snap=castSnapshot(g,n,includeCurrent),x=g.pbp[k],pid=snap.finished?null:includeCurrent&&x?.[1]==='PC'?x[2]:cPit(g,k),bid=typeof x?.[1]==='number'?x[1]:snap.batter;return {intro:null,finished:snap.finished, /* 전광판을 새로 그리면(장면 이동·타석 결과) 타자 소개는 끝낸다 */xh:n>=g.pbp.length&&g.line&&Array.isArray(g.line.h)&&g.line.h.includes('X')?g.line.h.indexOf('X'):null, /* 끝난 경기 9회말 X(박스스코어와 같게, 검수 11-08) */away:tshort(g.away),home:tshort(g.home),sa:st.sa,sh:st.sh,half:st.half,inning:cHalfTxt(st.half),outs:Math.min(3,st.outs),innings:{a:snap.teams.a.innings,h:snap.teams.h.innings},hits:{a:snap.teams.a.stats.h,h:snap.teams.h.stats.h},errors:{a:snap.teams.a.stats.e,h:snap.teams.h.stats.e},batter:bid==null?'':pNmAny(bid,g),pitcher:pid==null?'':pNmAny(pid,g),batterLine:bid?cToday(g,n,bid,false):'',pitcherLine:pid?cToday(g,n,pid,true):'',b:0,s:0,pitch:null,playText:snap.finished?'경기 종료':includeCurrent?pbpCall(g,k).c:'경기 중계'};}
function c3DCrowdResult(g,k,b,landing=false){
 const x=g.pbp[k],o=x[3],home=x[0]%2===1,late=x[0]>=12&&Math.abs(b.sh-b.sa)<=2,hit=['1B','2B','3B'].includes(o);
 if(o==='HR'||!x[6]&&!hit)return;
 // The crowd sees a clean hit land before the throw home. Infield hits
 // wait for the play at first. A scoring reaction needs a confirmed run.
 const clean=hit&&!UI.cast.infHit&&!UI.cast.errPos;
 if(landing?!clean:clean&&!x[6])return;
 const run=!landing&&x[6];
 const level=run?(late?.92:.72):o==='1B'?.43:.61;
 Match3D.cheer(level,home,'result');
 sfx(run?'cheer_run':'cheer_hit',(home?.47:.31)+level*(home?.48:.35),.971+((k*37)%23)/380,x);
}
function c3DStrikeoutReaction(g,k,b,outs=g.pbp[k][4]){
 const x=g.pbp[k];
 if(Math.abs(x[8]-x[7])>2||c3DPartyKind(g,k))return null;
 if(outs===3&&!x[6]&&(b.bases[1]||b.bases[2]))return 'pitcher_fist_pump';
 if(x[0]<12)return null;
 return cPitchSeq(g,k).at(-1)?.res==='루킹 삼진'?'batter_called_strike':'batter_missed_swing';
}
function c3DPlayReaction(g,k,b,after,fieldReaction){
 const x=g.pbp[k],bid=x[1],o=x[3],runs=x[6],close=Math.abs(after.sh-after.sa)<=2;
 if(typeof bid!=='number'||c3DPartyKind(g,k))return false;
 if(fieldReaction)return Match3D.reactToPlay(...fieldReaction);
 if(o==='K'){
  const clip=c3DStrikeoutReaction(g,k,b,after.outs);
  return !!clip&&Match3D.reactToPlay(clip==='pitcher_fist_pump'?'d'+x[2]:'o'+bid,clip);
 }
 if(after.outs<3&&(o==='2B'||o==='3B')&&(after.bases[1]===bid||after.bases[2]===bid)
    &&(o==='3B'||runs||x[0]>=12&&close||pcH(g,k,'dugout-salute')<.28)){
  return Match3D.reactToPlay('o'+bid,'runner_dugout_salute',CDUG[x[0]%2?'h':'a']);
 }
 return false;
}
function c3DActive(){return typeof Match3D!=='undefined'&&Match3D.ready();}
function c3DFielder(g,k,pos){if(pos==='P'){const id=cPit(g,k);return id?{id,pos}:null;}return cFielders(g,g.pbp[k][0],k).find(a=>a.pos===pos);}
function c3DRunTime(id){return FrontOfficeCore.baseRunTime(G.players[id]?.r.spd??50);}
function c3DName(f){return f?G.players[f.id]?.name||'수비수':'수비수';}
function c3DBeside(base,from,d=.75){ if(![CBS[0],CBS[1],CBS[2],CHM].some(b=>b[0]===base[0]&&b[1]===base[1]))return base; const dx=from[0]-base[0],dy=from[1]-base[1],l=Math.hypot(dx,dy); return l<.01?base:[base[0]+dx/l*d,base[1]+dy/l*d]; }
/* 주자 속도 맞추기(사용자 11-16): 기록(세이프·아웃)은 엔진이 정하고, 화면은 주자와 송구 시간을 따로 추정해 공이 먼저 왔는데 세이프가 되곤 했다.
   송구가 정해지면 그 공이 베이스에 닿는 시각을 기준으로 그 베이스로 가는 주자의 남은 달리기 속도를 바꾼다: 세이프 주자는 공보다 먼저, 아웃 주자는 공보다 늦게 */
let CRUN=null, CRUNB={};
async function cRunLegs(id,el,from,last,dur,o){
 const c={el,from,to:last,leg:from,dur,legEnd:performance.now(),out:!!o.out,slid:false,done:false,margin:o.margin};
 if(CRUN)CRUN.set(id,c);
 for(let i=from+1;i<=last;i++){
  if(o.retired.has(id))return false;
  c.leg=i;c.legEnd=performance.now()+c.dur/cSpd();
  // Leave the last few strides for the release of a timed 5-4-3.
  // A stalled render between force outs must not let the runner pass first.
  if(c.margin){
   const gate=.86;
   cPlace(el,CHM.map((v,j)=>v+(CBS[0][j]-v)*gate),gate*c.dur);
  }else cPlace(el,CPATH[i],c.dur);
  if(i===from+1&&CRUNB[last])cRunNeed(id,last,CRUNB[last],true);
  for(;;){
   const left=c.legEnd-performance.now(),slideMs=790/cSpd();
   // Sample the end of the slide even if a long frame crossed the bag.
   // Re-evaluate the deadline after a throw changes the runner's pace.
   if(i===o.slideAt&&!c.slid&&left<=slideMs&&c.dur>1000&&typeof Match3D.slide==='function'){
    c.slid=true;
    Match3D.slide('o'+id,CPATH[i],slideMs,o.slideStyle,c.legEnd);
   }
   if(left<=1){if(!c.margin||c.released||left*cSpd()<-1600)break;await cSleep(30);}
   else await cSleep(Math.min(left*cSpd(),60));
   if(o.retired.has(id))return false;
  }
 }
 c.done=true;return true;
}
function cRunAt(id,base){ const c=CRUN&&CRUN.get(id); if(!c)return null; return c.legEnd+(base-c.leg)*c.dur/cSpd(); }
function cRunNeed(id,base,ballAt,apply,est){ const c=CRUN&&CRUN.get(id); if(!c&&est){ const want=ballAt-180/cSpd(); return est.at<=want?1:Math.max(0,(want-est.start)/Math.max(1,est.at-est.start)); } if(!c||c.done||c.slid||base>c.to||base<c.leg)return 1; const now=performance.now(), legReal=c.dur/cSpd(), frac=Math.max(0,(c.legEnd-now)/legReal), legs=frac+(base-c.leg); if(legs<=0)return 1;
 const cur=c.legEnd+(base-c.leg)*legReal; let want; if(c.out){ if(cur<=ballAt+600/cSpd())return 1; want=ballAt+350/cSpd(); } /* 주자는 늦추지 않는다(사용자 11-16: 수비도 주자도 최선의 플레이). 아웃인데 주자가 빠르면 송구 쪽이 더 빨리 간다(c3DThrow의 by) */ else { if(cur<=ballAt-180/cSpd())return 1; want=ballAt-180/cSpd(); } /* 아웃 주자도 공이 잡히고 0.2~0.6초 안에 들어온다: 야수가 공을 받아 놓고 오래 기다리지 않게(사용자 11-16) */ const raw=(want-now)/(legs*legReal); if(raw>=1)return 1; const f=Math.max(RUN_FIT_MIN,raw);
 if(apply){ c.dur*=f; c.legEnd=now+frac*c.dur/cSpd(); cPlace(c.el,CPATH[c.leg],frac*c.dur); } return raw; }
function cBaseOf(pt){ const B=[null,CBS[0],CBS[1],CBS[2],CHM]; for(let i=1;i<=4;i++)if(B[i]&&Math.hypot(B[i][0]-pt[0],B[i][1]-pt[1])<1.2)return i; return 0; } /* 공이 실제 베이스로 가는지(중계 위치로 가는 공은 아님) */
function cRunFitBase(toPt,ballAt){
 const b=cBaseOf(toPt);if(!b||!CRUN)return;
 CRUNB[b]=ballAt;
 for(const [id,c] of CRUN)if(c.to===b&&!c.done){
   if(c.margin)c.legEnd=ballAt+c.margin/cSpd();
   else cRunNeed(id,b,ballAt,true);
 }
}
const RUN_FIT_MIN=.62, RUN_PLAN_MIN=.72; /* 이보다 더 빨리 뛰어야 하면 그 베이스로 던지지 않는다(중계·송구 포기) */
function c3DDpPat(g,k,f,spot){const p=pcDpPat(g,k);return {pivot:p.pivot,first:p.first,label:p.label};} /* 기록에 남은 첫 야수를 기준으로 같은 표준 경로를 쓴다 */
/* 하이라이트(사용자 11-17: 멋진 홈 보살·호수비는 멋지게). 리플레이 없이 그 순간 선수를 가까이 비추고, 금색 표시와 함성. 판정 타이밍은 바꾸지 않는다 */
function c3DHighlight(g,k,who,label,say){ if(!who)return; const x=g.pbp[k], defHome=x&&x[0]%2===0; if(typeof Match3D.hero==='function')Match3D.hero('d'+who.id,1500/cSpd()); cFx(label,'hl'); sfx('cheer_big',defHome?.9:.4); if(say)cSpeak(g,k,say[0],say[1]); }
async function c3DThrow(g,k,from,fromPt,toPos,toPt,phase,by,runFrom=null,scoop=false,toss=false,clock=null){
 const receiver=c3DFielder(g,k,toPos);if(!from||!receiver)return;
 const arm=G.players[from.id]?.r?.arm??G.players[from.id]?.r?.stf??50,distance=Match3D.distance(fromPt,toPt);
 const armSpeed=g.pbp[k][24]?.pos===from.pos?g.pbp[k][24]?.relay?.speed:0;
 let travel=toss?Math.max(230,Math.round(distance/13.9*1000)):armSpeed?Math.max(200,Math.round(distance*1000/armSpeed)):FrontOfficeCore.throwTime(distance,arm);
 const cover=(Match3D.actorDistance('d'+receiver.id,toPt)??Match3D.distance(CFP[toPos],toPt))/8*1000;let wind=Math.max(toss?286:220,Math.min(650,cover-travel+60)); /* 받을 선수를 오래 기다리며 공을 쥐고 있지 않게(사용자 피드백 11-07) */
 if(by){ const left=(by-performance.now())*cSpd()-120, f=left>0?Math.min(1,left/(wind+travel)):.2; if(f<1){ const s=Math.max(.6,f); /* 송구를 너무 압축하면 비현실적으로 빠른 공이 된다: 늦을 상황은 처리 시간을 미리 줄여 막는다(c3DHustle) */ wind=Math.round(wind*s); travel=Math.round(Math.max(120,travel*s)); } } /* by: 주자가 베이스에 닿는 시각. 아웃이면 공이 그보다 먼저(빠른 송구) */
 if(clock!=null){
   // Old rows estimated both arrivals. A timed triple play can be
   // decided by less than one frame and already supplies both clocks.
   const timed=g.pbp[k][24]?.triple&&Number.isFinite(g.pbp[k][24]?.batterMs);
   const remain=(clock-performance.now())*cSpd(),max=by?(by-performance.now())*cSpd()-(timed?1:90):Infinity;
   const gap=Math.max(290,Math.min(remain,max));
   wind=Math.max(125,Math.min(toss?430:635,gap-travel));travel=Math.max(154,gap-wind);
 }
 const ballAt=performance.now()+(wind+travel)/cSpd(); cRunFitBase(toPt,ballAt); if(globalThis.__FO3D_DEBUG&&CRUN){const b=cBaseOf(toPt);if(b)for(const [id,c] of CRUN)if(c.to===b&&!c.done)(globalThis.__runlog||(globalThis.__runlog=[])).push({k,base:b,out:c.out,diff:Math.round((cRunAt(id,b)-ballAt)*cSpd())});} /* 점검용: 계획상 주자 도착-공 도착(게임 ms, 음수=주자가 먼저) */
 const stand=c3DBeside(toPt,fromPt,toPos==='P'?.32:.62);
 if(cover>27)Match3D.move('d'+receiver.id,stand,Math.min(cover,wind+travel)/cSpd(),{role:'receive',look:FrontOfficeCore.fieldMetres(fromPt)});
 Match3D.throwing('d'+from.id,toPt,wind/cSpd(),runFrom,toss);
 if(phase==='협살')Match3D.trackRunner('o'+(g.pbp[k][24]?.relay?.id??g.pbp[k][2]));
 if(toss)cCap(c3DName(from)+'의 짧은 토스!','','defense');
 else if(phase==='협살')cCap(c3DName(from)+', '+c3DName(receiver)+' 쪽으로 던집니다!','','defense');
 else cSpeak(g,k,'throw',{fielder:c3DName(from),receiver:c3DName(receiver),relay:phase==='중계 플레이'});
 await cSleep(wind);sfx('pitch',toss?.13:.28,toss?.82:1.15);Match3D.receive('d'+receiver.id,toPos==='C'||scoop?'low':'stretch',travel/cSpd(),fromPt);
 const hitter=toPos==='1B'&&CRUN?.get(g.pbp[k][1]);
 if(hitter?.margin){
   // Use the real release time for both motions. The clock can slip during
   // a windup on a busy GPU, especially at four times normal speed.
   hitter.released=true;
   hitter.legEnd=performance.now()+(travel+hitter.margin)/cSpd();
   cPlace(hitter.el,CBS[0],travel+hitter.margin);
 }
 if(scoop)castLater(()=>sfx('bounce',.24,1.12),travel*.82/cSpd());
 await cBall(fromPt,toPt,travel,false,scoop?'scoop':false);
 Match3D.caught('d'+receiver.id,phase);sfx('mitt',.5,1.1);
 cCap(`${POSK[toPos]||toPos} ${c3DName(receiver)} · ${phase}`,phase.includes('아웃')?'bad':'','defense');
 return {receiver,travel,wind};
}

function c3DFieldingStyle(g,k,b,f,spot,arc,moves){
 const x=g.pbp[k],o=x[3],pos=f?.pos;
 if(!pos||UI.cast.errPos||UI.cast.infHit||o==='HR'||x[24]?.triple||x[24]?.appeal)return null;
 const start=cFieldStart(g,b,pos,true),metres=FrontOfficeCore.fieldMetres,fieldCoord=FrontOfficeCore.fieldCoord;
 const [sx,sz]=metres(start),[px,pz]=metres(spot),dx=px-sx,dz=pz-sz,d=Math.hypot(dx,dz);
 const middle=['SS','2B','3B'].includes(pos),outfield=['LF','CF','RF'].includes(pos);
 const reaches=!!g.broadcast?.players?.[f.id]?.motion?.reach;
 const canDive=o==='OUT'&&UI.cast.gb&&middle&&!gamePA(x).fc&&Math.abs(dx)>=(reaches?1.86:2.2)&&d>=(reaches?2.2:2.8); /* owner 12-02: show diving stops more often (was 3.1 / 3.5 m) */
 const groundSlide=o==='DP'&&middle&&d>=2.6&&Math.abs(dx)>=1.6;
 const flySlide=(!x[20]||[2,3].includes(x[20][7])||reaches&&d>12&&dz< -6)&&o==='OUT'&&(arc||!UI.cast.gb)&&outfield&&(d>=7.5&&d<=34&&dz<-4||d>=14&&d<=42)&&!moves.some(m=>!m.out&&m.to!==m.from); /* owner 12-02: an outfielder with a long run (14 m+) in any direction finishes with a sliding/diving catch */ /* sliding/diving catches on shallow flies and liners in front of an outfielder (owner 12-02, was flies only, 10 m+) */
 if(o==='OUT'&&arc&&outfield&&Match3D.wallGap(spot)<=5&&!moves.some(m=>!m.out&&m.to!==m.from))return {wallCatch:true};
 if(o==='OUT'&&UI.cast.gb&&pos==='1B'&&!gamePA(x).fc&&(x[24]?.first?x[24].first.to==='P':Match3D.distance(spot,CBS[0])>=4)&&c3DFielder(g,k,'P'))return {pitcherCover:true}; /* 1B leaves the bag on a grounder: the pitcher covers first (was 7 m) */
 if(groundSlide||flySlide){
  const margin=groundSlide?Math.min(1.9,d*.56):3.6;
  return {slide:groundSlide?'ground':'fly',approach:fieldCoord(px-dx/d*margin,pz-dz/d*margin),ms:groundSlide?420:620};
 }
 if(o==='OUT'&&UI.cast.gb&&middle&&d>=2.4&&!gamePA(x).fc){
  const [tx,tz]=metres(CBS[0]),dot=(tx-px)*dx+(tz-pz)*dz;
  const reverse=dot<-.2*d*Math.hypot(tx-px,tz-pz),scoop=pos!=='2B'&&pcH(g,k,'scoop')<.31;
  if(canDive&&!reverse){
   const margin=Math.min(1.8,d*.53);
   return {slide:'dive',approach:fieldCoord(px-dx/d*margin,pz-dz/d*margin),ms:430,scoop};
  }
  return {reverse:reverse?start:null,scoop};
 }
 if(o==='1B'&&arc&&outfield&&pz>=49&&pz<=71&&Math.abs(px)>=10&&Math.abs(px)<=39&&!moves.some(m=>m.out)){
  const positions=px>0?['LF','CF','SS']:['RF','CF','2B'];
  const backups=positions.filter(p=>p!==pos).map(p=>c3DFielder(g,k,p));
  if(positions.includes(pos)&&backups.length===2&&backups.every(Boolean)){
   const landing=fieldCoord(px*.94,pz*.94),[lx,lz]=metres(landing);
   const converging=backups.map(a=>{
    const [bx,bz]=metres(cFieldStart(g,b,a.pos,true)),leg=Math.hypot(bx-lx,bz-lz);
    return {key:'d'+a.id,pos:a.pos,pt:fieldCoord(lx+(bx-lx)*4/Math.max(4,leg),lz+(bz-lz)*4/Math.max(4,leg))};
   });
   return {landing,converging};
  }
 }
 return null;
}

/* Resolve the other fielders once, from the same starts as the physics
   solver. Never schedule a second move for a receiver or the primary. */
function c3DCoverage(g,k,{f,ball,b,timing,busy,bags,target,airOut,cut,arc}){
 const core=FrontOfficeCore,start={},speed={},ids={};
 const al=cAlign(g,b,g.pbp[k][0]%2?g.home:g.away,k);
 for(const p of ['P','C','1B','2B','SS','3B','LF','CF','RF']){
   const a=c3DFielder(g,k,p);
   if(!a)continue;
   ids[p]=a.id;speed[p]=G.players[a.id]?.r?.spd??50;
   start[p]=al._xy?.[p]||core.fieldMetres(cFieldStart(g,b,p,true,al));
 }
 const jobs=core.fieldSupport({start,speed,primary:f.pos,ball:core.fieldMetres(ball),air:airOut||arc,
   ms:Math.max(timing.flight,timing.run+timing.reaction),reserve:[...busy],bags,target,occupied:b.bases,relay:cut});
 for(const job of jobs){
   const pt=Match3D.inPark(core.supportPoint(...job.pt),1.65),key='d'+ids[job.pos];
   castLater(()=>Match3D.move(key,pt,job.ms/cSpd(),job),job.lag/cSpd());
 }
 if(globalThis.__FO3D_DEBUG)globalThis.__cover={k,start,primary:f.pos,ball:core.fieldMetres(ball),busy:[...busy],jobs};
 return jobs;
}
function c3DRouteSetup(g,k,b,f,ball,plan,cover){
 const target=plan.base,dest=CPATH[target],pos=plan.to;
 const relay=plan.via?FrontOfficeCore.supportPoint(...FrontOfficeCore.relaySpot(FrontOfficeCore.fieldMetres(ball),target)):null;
 if(plan.via)cover(plan.via,relay);
 if(plan.trap)cover(plan.trap.at(-1),CPATH[target-1],dest);
 cover(pos,dest,relay||ball);
 return {plan,relay,dest};
}
async function c3DBaseStep(f,from,base,by,phase,ms){
 const key='d'+f.id,goal=CPATH[base];
 const distance=Match3D.actorDistance(key,goal)??Match3D.distance(from,goal);
 const run=Math.max(110,Math.min(ms??(distance/7.2*1000+100),by?(by-performance.now())*cSpd()-112:Infinity));
 cRunFitBase(goal,performance.now()+run/cSpd());
 const step=c3DBeside(goal,from,.23);
 Match3D.move(key,step,run/cSpd(),{role:'step',look:FrontOfficeCore.fieldMetres(base===3?CBS[1]:base===2?CBS[0]:CHM)});
 await cSleep(run);Match3D.focus(key,phase);sfx('mitt',.28,1.09);
 cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)}, 직접 ${base}루를 밟습니다. ${phase}`,'bad','defense');
}
async function c3DRelay(g,k,f,from,order,moves,retire,arrive){
 const {plan,relay,dest}=order,{to,via,id,result,base}=plan;
 const run=moves.find(m=>m.id===id),end=base===4?'홈':base+'루';
 const out=result==='out',tag=run&&(out||result==='safe');
 let fromPos=f,pt=from;
 const at=tag&&!plan.trap?arrive(id,base-run.from):null;
 if(relay){
   const remaining=320+FrontOfficeCore.throwTime(Match3D.distance(relay,dest),G.players[c3DFielder(g,k,via)?.id]?.r?.arm??50);
   const cut=await c3DThrow(g,k,f,from,via,relay,'중계 플레이',out&&at?at-remaining/cSpd():null);
   if(!cut)return;
   fromPos=cut.receiver;pt=relay;
   if(result==='hold'){
     cCap(`중계로 끊습니다. ${plan.from}루 주자, 멈춥니다.`,'','defense');
     Match3D.focus('d'+fromPos.id,'중계 · 진루 억제');return;
   }
 }
 const phase=tag?(base===4?'홈 송구':end+(via?' 중계 송구':' 직접 송구')):end+(via?' 중계 송구':' 직접 송구');
 // A tag must follow the real throw. On a safe play budget a crow hop or
 // a longer one-bounce throw instead of rushing the last part of the slide.
 let deadline=null;
 if(tag&&!out&&at){
   const dist=Match3D.distance(pt,dest),q=G.players[fromPos.id],speed=via?0:plan.speed;
   const flight=speed?dist*1000/speed:FrontOfficeCore.throwTime(dist,q?.r.arm??50);
   const remaining=(at-performance.now())*cSpd();
   if(flight+240<remaining+115){
     const budget=Math.min(remaining+148,Math.max(flight+265,flight*1.36+595));
     deadline=performance.now()+budget/cSpd();
   }
 }
 const target=await c3DThrow(g,k,fromPos,pt,to,dest,phase,out?at:null,null,false,false,deadline);
 if(!target)return;
 const key='d'+target.receiver.id;
 if(!tag){
   if(result==='hold')cCap(`${end} 송구, ${plan.from}루 주자가 멈춥니다.`,'','defense');
   return;
 }
 if(plan.trap){
   // Third already has the throw. Close the gap off the bag as the
   // runner checks up, keeping the infielder returning to second clear.
   const runner='o'+id;
   Match3D.trackRunner(runner);
   cCap('3루에 송구가 먼저 왔습니다. '+pcName(g,id)+', 멈칫합니다!','','defense');
   Match3D.move(key,castChaseSpot(plan,.916,.55),376/cSpd(),{role:'rundown',look:FrontOfficeCore.fieldMetres(CBS[1])});
   await Promise.all([order.brake,cSleep(376)]);
   await c3DRundown(g,k,{key:runner,source:CBS[1],target:CBS[2],i:1,held:plan,showTag:order.showTag});
   retire(id);
   Match3D.cheer(.87,g.pbp[k][0]%2===0,'defense');sfx('cheer_hit',.67);
   return;
 }
 const wait=cRunAt(id,base)??at;
 if(wait&&wait>performance.now())await cSleep(Math.max(0,(wait-performance.now())*cSpd()-158));
 Match3D.tag(key,CPATH[base-1],310/cSpd());await cSleep(226);
 Match3D.focus(key,end+(out?' · 태그 아웃':' · 세이프'));
 if(out){
   retire(id);cFx('보살 · '+end+' 아웃','out');
   cCap(`${c3DName(f)}의 ${via?'송구를 이은 '+c3DName(fromPos)+'!':'직송!'} ${end}에서 태그 아웃!`,'bad','defense');
   Match3D.cheer(.87,g.pbp[k][0]%2===0,'defense');sfx('cheer_hit',.67);
 }else{
   cCap(`${G.players[id]?.name||'주자'}, ${end} 세이프!`,'good');
 }
}
// r[20] is already in the game record. Use it only when contact is shown.
// The model's positive X points to third base, opposite the engine's X.
function castAirRecord(row){
  const ph=row?.[20];
  if(!Array.isArray(ph)||ph.length<13)return null;
  const [speed,angle,,tenths,x,z]=ph;
  if(![speed,angle,tenths,x,z].every(Number.isFinite)||speed<=0||speed>250||angle<10||angle>90||
     tenths<8||tenths>100||z<0)return null;
  const distance=Math.hypot(x,z),homer=row[3]==='HR';
  // A changed or legacy row may have no matching flight record.
  if(homer!==(ph[7]===8)||distance>250||homer&&distance<60)return null;
  const seconds=tenths/10;
  return {speed,angle,distance,x:-x,z,ms:tenths*100,apex:Math.min(52,9.81*seconds*seconds/8),
    horizontal:speed/3.6*Math.cos(angle*Math.PI/180)*seconds};
}

// Field a rolling ball in front of the glove (cafe 12-17): stand a step past
// where the roll stops, on the line it comes in on, never on top of the ball.
function cMeetBall(end,from,back=.7){const M=FrontOfficeCore.fieldMetres,a=M(end),o=M(from),dx=a[0]-o[0],dz=a[1]-o[1],d=Math.hypot(dx,dz);if(d<.5)return end;const p=FrontOfficeCore.supportPoint(a[0]+dx/d*back,a[1]+dz/d*back);return typeof Match3D!=='undefined'&&typeof Match3D.inPark==='function'?Match3D.inPark(p,1.2):p;}
async function c3DContact(g,k,{x,b,spot,arc,opos,bat,after,moves,bTo}){
 let fieldReaction;
 const plan=x[24],first=plan?.first,triple=plan?.triple,appeal=plan?.appeal;
 const mishandled=g.pbp[k+1]?.[5]==='OFE'&&g.pbp[k+1][2]===x[1];
 const fact=gamePA(x),outTarget=cOutTarget(g,k),o=x[3],outPlay=['OUT','DP','SAC'].includes(o),isHR=o==='HR',_inP=outPlay&&typeof Match3D!=='undefined'&&typeof Match3D.inPark==='function'?(spot=Match3D.inPark(spot)):0, /* owner 11-30: outs are caught inside the wall */fielders=cFielders(g,x[0],k).concat([{id:cPit(g,k),pos:'P'}]);let f=plan?.pos?c3DFielder(g,k,plan.pos):opos?c3DFielder(g,k,opos):null;
 const al=cAlign(g,b,x[0]%2?g.home:g.away,k),origin=p=>cFieldStart(g,b,p,true,al);
 if(plan?.pos&&x[20]&&plan.pos===cPhPos(x)&&!isHR&&outPlay&&!UI.cast.errPos)spot=Match3D.inPark(cPhSpot(x,true));
 if(plan?.pos&&!f&&opos)f=c3DFielder(g,k,opos);
 /* cafe 11-30 (으힝이): a ground ball that died beside the mound was fielded late by the 2B/SS (the recorded fielder) or even by an outfielder (hits picked only outfielders) while the pitcher watched.
    Recorded infielder: the ball now rolls into his zone instead of stopping by the pitcher. Hit without a recorded fielder: if the ball stops in the infield next to a fielder, the nearest one fields it. */
 const air0=outPlay&&!UI.cast.gb&&!['DP','SAC'].includes(o);
 if(!x[20]&&f&&!cPhIfh(x,fact)&&!air0&&!isHR&&!['P','C'].includes(f.pos)&&CFP[f.pos]&&cDist(spot,CFP.P)<8&&cDist(spot,CFP[f.pos])>12){ const tp=CFP[f.pos]; spot=[spot[0]+(tp[0]-spot[0])*.65,spot[1]+(tp[1]-spot[1])*.65]; }
 if(!f&&!outPlay&&!isHR){ const nf=fielders.filter(a=>CFP[a.pos]).reduce((best,a)=>!best||Match3D.distance(origin(a.pos),spot)<Match3D.distance(origin(best.pos),spot)?a:best,null); if(nf&&['P','1B','2B','SS','3B'].includes(nf.pos)&&Match3D.distance(origin(nf.pos),spot)<10)f=nf; }
 if(!f){const of=!outPlay&&!isHR?fielders.filter(a=>['LF','CF','RF'].includes(a.pos)):[],pool=of.length?of:fielders; /* 내야를 빠져나간 안타는 외야수가 달려 나와 잡는다. 예전에는 타구 자리에 가장 가까운 야수를 골라, 내야수가 외야로 물러나 잡는 일이 있었다(사용자 11-13) */f=pool.reduce((best,a)=>!best||Match3D.distance(origin(a.pos),spot)<Match3D.distance(origin(best.pos),spot)?a:best,null);}
 const fieldStyle=c3DFieldingStyle(g,k,b,f,spot,arc,moves);
 if(fieldStyle?.converging&&plan?.relay){
   const {via,to,trap}=plan.relay;
   fieldStyle.converging=fieldStyle.converging.filter(a=>a.pos!==via&&a.pos!==to&&!trap?.includes(a.pos));
 }
 const airOut=!!appeal||outPlay&&!UI.cast.errPos&&!UI.cast.gb&&!['DP','SAC'].includes(o),timing=FrontOfficeCore.contactTiming({distance:Match3D.distance(CHM,spot),fieldDistance:f?Match3D.actorDistance('d'+f.id,spot)??Match3D.distance(CFP[f.pos],spot):0,speed:G.players[f?.id]?.r.spd??50,arc,airOut,homer:isHR}),retired=new Set(); /* 뛰는 거리는 기본 자리가 아니라 수비 위치를 옮겨 서 있던 자리에서 잰다 */
 const air=arc?castAirRecord(x):null;
 if(air){
  // Do not let a near-wall catch precede the actual fielder on the screen.
  const arrive=timing.reaction+timing.run;
  timing.flight=Math.max(air.ms,airOut?arrive+180:0);
  timing.catchAt=Math.max(timing.flight,arrive)+timing.pickup;
 }
 if(fieldStyle?.slide==='fly')timing.flight=Math.max(timing.flight,timing.reaction+timing.run+fieldStyle.ms*.65);
 if(fieldStyle?.wallCatch)timing.flight=Math.max(timing.flight,timing.reaction+timing.run+480);
 if(airOut&&arc&&f&&['P','1B','2B','3B','SS'].includes(f.pos)){timing.flight=Math.max(timing.flight,2800);timing.catchAt=Math.max(timing.flight,timing.reaction+timing.run)+timing.pickup;} /* 내야 뜬공은 높이 뜬 만큼 오래 떠 있는다(사용자 11-19: 낮고 빠른 공을 물러나며 잡는 것처럼 보였다) */
 const lineTriple=triple&&plan.line;
 if(lineTriple){
   timing.flight=Math.round(triple[0]*1000);
   timing.reaction=Math.min(timing.reaction,timing.flight*.32);
   timing.run=Math.min(timing.run,timing.flight-timing.reaction-50);
   timing.catchAt=timing.flight;
 }
 const clock=outPlay&&!airOut&&!UI.cast.errPos?FrontOfficeCore.groundClock(x[20],plan):null;
 if(clock){
   timing.reaction=Math.min(timing.reaction,Math.round(clock.flight*.32));
   timing.pickup=clock.pickup;
   timing.flight=clock.flight;
   const reach=Math.max(60,timing.flight-timing.reaction-34);
   timing.run=Math.min(reach,Math.max(timing.run,Math.round(reach*.76)));
   timing.catchAt=clock.field;
 }
 const tOut=o!=='DP'&&!triple&&!airOut?moves.find(m=>m.out):null; if(!clock&&!triple&&((outPlay&&!airOut&&o!=='DP'&&f&&f.pos!=='1B')||tOut)&&!UI.cast.errPos&&f&&!isHR){ const armF0=G.players[f.id]?.r.arm??50, tgt=tOut?CPATH[tOut.to]:CBS[0], est=Math.max(timing.flight,timing.reaction+timing.run)+timing.pickup+220+FrontOfficeCore.throwTime(Match3D.distance(spot,tgt),armF0), bat1=tOut?(tOut.to-tOut.from)*c3DRunTime(tOut.id):620+c3DRunTime(x[1]), need=bat1-150; if(est>need){ const over=est-need, cut=Math.min(over,Math.round(timing.run*.55)+120); const r=Math.min(timing.run,Math.round(cut*timing.run/(timing.run+120||1))); timing.run-=r; timing.pickup=Math.max(120,timing.pickup-(cut-r)); timing.catchAt=Math.max(timing.flight,timing.reaction+timing.run)+timing.pickup; } } /* 기록이 땅볼 아웃이면 야수가 더 빨리 대시해 잡는다(사용자 11-16: 수비도 주자도 최선의 플레이). 주자를 늦추지 않는다 */
 // 외야 장타: 공이 펜스·잔디에 맞고 멈춘 곳까지 외야수가 가서 줍고, 중계를 거쳐 타자 주자가 가는 베이스로 던진다.
 const wallHit=['2B','3B'].includes(o)&&['LF','CF','RF'].includes(f?.pos);
 if(!isHR&&!outPlay&&!wallHit&&typeof Match3D.inPark==='function')spot=Match3D.inPark(spot); /* cafe 12-17: a hit that stays in the park never lands or is fielded behind the fence */
 const path=['2B','3B'].includes(o)&&['LF','CF','RF'].includes(f?.pos)?Match3D.carom(spot,o):null,chase=path?path.roll:spot,relayPos=path?(chase[0]<50?'SS':'2B'):f?.pos==='LF'?'SS':'2B',base=o==='3B'?CBS[2]:CBS[1],basePos=o==='3B'?'3B':relayPos==='SS'?'2B':'SS',relayPt=path?base.map((v,i)=>v*.62+chase[i]*.38):spot.map((v,i)=>CBS[1][i]*.72+v*.28),run0=path?Math.round(Match3D.distance(origin(f.pos),chase)/7.2*1000):timing.run;
 /* 장타 시간 맞추기: 외야수가 갭·선상까지 뛰어가 펜스에 맞고 구르는 공을 쫓는 시간만큼 걸린다. 기록상 2루타·3루타인데 공이 주자보다 먼저 들어오면, 공이 더 굴러가 쫓는 시간이 길어진 것으로 그린다(중계는 멈추지 않는다, 사용자 피드백 11-08) */
 let run=run0,extra=0,chase2=chase; if(path&&!outPlay&&!moves.some(m=>m.out)&&f.pos!==relayPos){ const arm=id=>G.players[id]?.r.arm??50, rl=c3DFielder(g,k,relayPos), est=timing.reaction+Math.max(run0,timing.flight-timing.reaction)+timing.pickup+440+FrontOfficeCore.throwTime(Match3D.distance(chase,relayPt),arm(f.id))+FrontOfficeCore.throwTime(Match3D.distance(relayPt,base),arm(rl?.id)), need=620+(o==='3B'?3:2)*c3DRunTime(x[1]); if(est<need-100){ extra=Math.min(2500,need-100-est); run=run0+extra; /* 공이 펜스를 타고 선상·갭 쪽으로 더 굴러가 외야수가 그만큼 더 쫓는다(같은 속도로 계속 뜀) */
   const dx=chase[0]-CHM[0], dy=CHM[1]-chase[1], th=Math.atan2(dx,dy)*180/Math.PI, r=Math.hypot(dx,dy), mpu=Match3D.distance(CHM,[50,17])/72, dir=(th>=0?1:-1)*(Math.abs(th)>36?-1:1), th2=Math.max(-44,Math.min(44,th+dir*(extra/1000*7.2/mpu/r)*180/Math.PI)); chase2=cPolar(th2,r); if(typeof Match3D.inPark==='function')chase2=Match3D.inPark(chase2,2); } } /* cafe 12-17: the line is shallower than the gap, so the extra roll along the fence must stay inside it */
 const relayPt2=path?base.map((v,i)=>v*.62+chase2[i]*.38):relayPt;
 /* 외야수가 늘 중계에게 던지지는 않는다(사용자 11-13): 가깝거나 어깨가 좋으면 베이스로 바로 던진다. 같은 타석은 늘 같은 선택(타석 번호로 고른다). 기록은 그대로 */
 const lead3=!outPlay&&!path?moves.find(m=>!m.out&&m.to===3&&m.from<3):null,armF=G.players[f?.id]?.r.arm??50;
 const tPlan=path&&f&&typeof pcThrowPlan==='function'?pcThrowPlan(g,k):null,tUse=!!(tPlan&&tPlan.pos===f.pos); /* 12-07b: relay or direct throw from the record, the same call the commentary reads */
 const direct=!!f&&!isHR&&!outPlay&&!UI.cast.errPos&&['LF','CF','RF'].includes(f.pos)&&!moves.some(m=>m.out)&&(tUse?!tPlan.relay:(typeof pcH==='function'?pcH(g,k,'direct'):1)<(path?(Match3D.distance(chase2,base)<60?.3:.1):.5)+(armF-50)*.006);
 const directPos=path?basePos:lead3?'3B':basePos,directPt=path?base:lead3?CBS[2]:CBS[1];
 const firstReceiver=first?.to||(f?.pos==='1B'?'P':'1B');
 const bags=[],busy=new Set([f?.pos,...(fieldStyle?.converging||[]).map(c=>c.pos)]);
 let relayJob=null;
 const cover=(pos,target,from=chase2)=>{
   const receiver=c3DFielder(g,k,pos);if(!receiver||busy.has(pos)||receiver.id===f?.id)return;
   busy.add(pos);const bag=cBaseOf(target);if(bag)bags.push(bag);
   const pt=c3DBeside(target,from,pos==='P'?.32:.62);
   const dist=Match3D.actorDistance('d'+receiver.id,pt)??Match3D.distance(origin(pos),pt);
   if(dist<.18)return;
   const duration=Math.max(430,dist/(pos==='P'?7.55:8.15)*1000+95);
   // Break on contact and look back to the throw, not home plate.
   castLater(()=>Match3D.move('d'+receiver.id,pt,duration/cSpd(),{role:'cover',look:FrontOfficeCore.fieldMetres(from)}),110/cSpd());
 };
 let target=1;
 if(f&&!isHR){
   if(lineTriple){cover('1B',CBS[0],CBS[1]);bags.push(2);target=2;}
   else if(triple){cover('2B',CBS[1],CBS[2]);cover('1B',CBS[0],CBS[1]);target=3;}
   else if(appeal)cover(appeal+'B',CPATH[appeal]);
   else if(plan?.extra){
     target=plan.extra.base;
     cover(plan.extra.to,CPATH[target]);
     if(plan.pivot)cover(plan.pivot,CBS[1]);
     else cover(first.to,CBS[0],plan.extra.before?CPATH[target]:spot);
   }
   else if(plan?.relay){target=plan.relay.base;relayJob=c3DRouteSetup(g,k,b,f,chase2,plan.relay,cover);}
   else if(outPlay){
     if(o==='DP'){
       const dp=c3DDpPat(g,k,f,spot);
       if(dp.pivot)cover(dp.pivot,CBS[1]);
       if(dp.first!==f.pos)cover(dp.first,CBS[0],CBS[1]);
       target=2;
     }else if(first?.to==='P'||fieldStyle?.pitcherCover)cover('P',CBS[0]);
     else if(!airOut&&outTarget){target=outTarget.base;cover(plan?.pivot||outTarget.pos,outTarget.point);}
   }else{
     const thrownOut=moves.find(m=>m.out);
     if(thrownOut){target=thrownOut.to;cover(['','1B','2B','3B','C'][target],CPATH[target]);}
     else if(UI.cast.infHit)cover(firstReceiver,CBS[0]);
     else{
       target=path&&o==='3B'?3:2;
       if(direct)cover(directPos,directPt);else cover(relayPos,relayPt2);
       if(path)cover(basePos,base);
     }
   }
   c3DCoverage(g,k,{f,ball:chase2,b,timing,busy,bags,target,airOut,cut:plan?.relay?.via,arc});
 }
 // A later throw to the same base must never re-time a retired runner.
 const retire=id=>{if(retired.has(id))return;retired.add(id);CRUN?.delete(id);document.querySelector(`#cs-stage .cc[data-k="o${id}"]`)?.classList.add('gone');if(typeof Match3D.leave==='function')Match3D.leave('o'+id,3200/cSpd(),!!lineTriple||!!appeal||plan?.relay?.trap&&plan.relay.id===id);else Match3D.hide('o'+id);}; /* 아웃된 주자는 사라지지 않고 뛰어 나간다 */
 const t0=performance.now(), arrive=(id,legs,start)=>{const c=CRUN&&CRUN.get(id);return c?cRunAt(id,c.from+legs):t0+(start||0)+legs*c3DRunTime(id)/cSpd();};CRUN=new Map();CRUNB={}; /* 아웃 판정: 주자는 끝까지 전력으로 뛰고, 송구가 그보다 먼저 도착하게 맞춘다(사용자 피드백 11-07) */
 const homeGo=!plan?.relay&&(typeof pcH==='function'?pcH(g,k,'hometry'):0)<.3; /* 홈 송구(사용자 11-16): 득점 안타마다 홈으로 던지면 늘 세이프만 보게 된다. 기록상 홈 아웃은 득점 25번에 1번 꼴이라, 세이프 득점에서는 열에 셋만 홈 승부로 그리고 나머지는 중계로 돌린다. 기록상 홈 아웃은 그대로 홈 승부 */
 const slideHome=new Set();if(!isHR&&f&&['LF','CF','RF'].includes(f.pos)&&!path&&!UI.cast.errPos){const out4=moves.find(m=>m.out&&m.to===4);if(out4)slideHome.add(out4.id);else if(homeGo&&!outPlay&&!moves.some(m=>m.out))for(const r of (Array.isArray(x[14])?x[14]:[]))if(r.to===4&&r.result!=='out'&&moves.some(m=>m.id===r.id&&m.score)){slideHome.add(r.id);break;}} /* 홈 승부(송구가 오는 주자)는 슬라이딩으로 들어온다 */
 if(plan?.relay?.base===4&&['out','safe'].includes(plan.relay.result))slideHome.add(plan.relay.id);
 if(plan?.extra?.base===4)slideHome.add(plan.extra.id);
 if(slideHome.size&&typeof Match3D.brace==='function'){const c=c3DFielder(g,k,'C');if(c)castLater(()=>Match3D.brace('d'+c.id,spot),1100/cSpd());} /* 포수는 송구가 오기 전에 홈에서 낮은 자세로 기다린다 */
 const tagOut=plan?.extra?moves.find(m=>m.id===plan.extra.id):f&&!isHR&&(!outPlay||UI.cast.errPos||fact.fc||airOut)?moves.find(m=>m.out):null; /* 송구로 잡히는 주자: 도착하자마자 물러나면 포수·야수가 태그하기 전에 주자가 지나가 버린다(사용자 11-16). 태그 뒤에 물러난다 */
 const sacHome=airOut&&fact.sf&&moves.find(m=>m.from===3&&m.score&&!m.out);
 let launchTag;
 const tagGate=f&&b.outs<2&&airOut&&moves.length&&!appeal&&!lineTriple&&new Promise(resolve=>{launchTag=resolve;});
 const slideFor=m=>{
   const style=g.broadcast?.players?.[m.id]?.motion?.slide;
   return style===1?'head':style===-1?false:pcH(g,k,'runner-slide'+m.id)<.36?'head':false;
 };
 const runners=Promise.all(moves.map(async m=>{const el=document.querySelector(`#cs-stage .cc[data-k="o${m.id}"]`);if(!el)return;
   if(lineTriple){cPlace(el,castReturnLead(plan,m.from),timing.flight);return;}
   if(appeal&&m.from===appeal&&m.out){
     const start=CPATH[m.from],next=CPATH[m.from+1];
     const run=clamp((timing.flight+500)/3660,.22,.56);
     cPlace(el,start.map((v,i)=>v+(next[i]-v)*run),Math.max(460,timing.flight));
     return;
   }
   if(tagGate)await tagGate;
   const chase=relayJob?.plan;
   if(chase?.trap&&m.id===chase.id){
     // Run through second, then brake before third. Never start the usual
     // bag slide or let a fit-to-throw calculation accelerate this runner.
     const dur=c3DRunTime(m.id);
     if(m.from===1&&!await cRunLegs(m.id,el,m.from,2,dur,{retired}))return;
     CRUN?.delete(m.id);
     const t=castChaseFraction(chase),time=dur*t;
     Match3D.move('o'+m.id,castChaseSpot(chase,t),time/cSpd(),{role:'rundown',look:FrontOfficeCore.fieldMetres(CBS[2])});
     await cSleep(time);return;
   }
   // The non-forced runner reads the first play before breaking across the diamond.
   if(plan?.extra&&!plan.extra.before&&plan.extra.id===m.id){
     const force=plan.turn||((x[20]?.[3]??18)*100+(plan.first?.ms||900));
     const feed=m.to===3?1440:1100;
     await cSleep(clamp(force+feed+155-c3DRunTime(m.id),450,1750));
   }
   const ok=await cRunLegs(m.id,el,m.from,Math.min(4,isHR?m.from+1:m.to),isHR?1500:c3DRunTime(m.id),{out:m.out,slideAt:slideHome.has(m.id)?4:(m.out||plan?.relay?.id===m.id)&&m.to<4?m.to:0,slideStyle:slideFor(m),retired});if(!ok||retired.has(m.id))return;
   if(m.score&&chase?.trap)cRundownBoard(g,k,b,false);
   if(m.score||m.noRun||m.out&&!triple&&m!==tagOut)retire(m.id);}));
 runners.catch(()=>{});
 if(relayJob?.plan?.trap){
   relayJob.brake=runners;
   relayJob.showTag=()=>cRundownBoard(g,k,b,true);
 }
 const batter=(async()=>{
  if(!bat)return;
  if(isHR){
   await cSleep(290);Match3D.batFlip(bat.dataset.k,1250/cSpd());await cSleep(1060);
  }else{
   await cSleep(620);
   const follow=Match3D.swingFollowRemainingMs()*cSpd();if(follow>0)await cSleep(follow);
  }
  const elapsed=(performance.now()-t0)*cSpd();
  const runToFirst=clock?.runner?Math.max(2870,clock.runner-elapsed):c3DRunTime(x[1]);
  const margin=triple&&!lineTriple&&clock?.runner?Math.max(1,clock.runner-Math.round(1000*triple[2])):0;
  const target=isHR?2:bTo>0?Math.min(4,bTo):1; /* 홈런은 2루까지만 돌고 넘긴다(사용자 요청 11-07) */const slideAt=target===3&&o==='3B'||target===2&&o==='2B'&&path&&pcH(g,k,'double-slide')<.36?target:0;if(!await cRunLegs(x[1],bat,0,target,isHR?1500:runToFirst,{out:!isHR&&!after.includes(x[1])&&!(bTo>=4),margin,slideAt,slideStyle:target===2?'hook_left':pcH(g,k,'triple-slide')<.46?'head':'hook_right',retired}))return;if(slideAt&&after.includes(x[1]))Match3D.move('o'+x[1],CPATH[slideAt],0);if(!retired.has(x[1])&&(bTo>=4||isHR))retire(x[1]);})();
 batter.catch(()=>{});
 const leap=fieldStyle?.wallCatch?'wall':!!(!lineTriple&&airOut&&!arc&&f&&(!x[20]||x[20][7]!==1)&&pcH(g,k,'leap')<.45); /* 직선타 아웃 열에 셋은 뛰어올라 잡는다(기록은 그대로, 보이는 동작만) */
 sfx('crack',1,1,x);Match3D.batted(o,(isHR?1550:650)/cSpd(),leap,air,spot);
 const landF=UI.cast.gb?.7:.6+.15*(((spot[0]*12.9898+spot[1]*78.233)%1+1)%1), short=fieldStyle?.landing??(!path&&!outPlay&&!isHR&&f?[50+(spot[0]-50)*landF,88+(spot[1]-88)*landF]:null);let rollWait=short?Math.max(450,Match3D.distance(short,spot)/20*1000,timing.reaction+timing.run-timing.flight):0; /* 떨어지는 자리: 직선타·텍사스 안타는 야수까지 거리의 60~75%에 떨어져 더 길게 구른다(사용자 11-17: 잔디에서 얼마 못 감) */ /* 떨어진 뒤 굴러가는 시간: 구르는 공은 초속 18m를 넘지 않게(예전에는 0.45초에 20m 넘게 굴러 공이 떨어진 뒤 더 빨라 보였다) */ /* 안타: 야수 앞에 떨어져 야수 쪽으로 굴러간다(떨어진 자리에 멈춰 있지 않게, 사용자 11-13) */
 if(UI.cast.infHit&&f&&!tagOut){
  // A slow roller spends the close-play margin on the ground, before the pickup.
  const start=Math.max(620,Match3D.swingFollowRemainingMs()*cSpd());
  const flightToFirst=FrontOfficeCore.throwTime(Match3D.distance(spot,CBS[0]),armF);
  rollWait=Math.max(rollWait,start+c3DRunTime(x[1])+100-timing.flight-timing.pickup-220-flightToFirst);
 }
 const slideAt=fieldStyle?.slide?(fieldStyle.slide==='fly'?timing.flight-fieldStyle.ms:Math.max(timing.flight-fieldStyle.ms,timing.reaction+timing.run*.55)):0;
 const ball=cBall([50,88],path?path.land:short||spot,timing.flight,arc,!!UI.cast.gb);
 const deep=arc&&Match3D.distance(CHM,spot)>62,homeBat=x[0]%2===1;
 if(deep||isHR){cSpeak(g,k,'drive');Match3D.cheer(.22,homeBat,'anticipate');sfx('ooh',.47,clamp(2350*cSpd()/timing.flight,.84,1.21),x);}
 if(f&&!isHR){
  const tracking=()=>cSpeak(g,k,'flight',{fielder:`${POSK[f.pos]||f.pos} ${c3DName(f)}`,arc,ground:!!UI.cast.gb});
  if(deep&&timing.flight>2100)castLater(tracking,Math.min(1480,timing.flight*.41)/cSpd());
  else tracking();
  await cSleep(timing.reaction);Match3D.focus('d'+f.id,'타구 추적');const charge=UI.cast.infHit||short?Math.max(run0,timing.flight+rollWait-timing.reaction-260):run0,meet=outPlay||slideAt?chase:cMeetBall(chase,path?path.land:short||CHM); /* cafe 12-17: set a beat before the ball and a step past where it stops, so it rolls into the glove, not the feet */ /* 내야 안타·외야 앞 안타: 야수가 먼저 가서 서서 기다리면 바로 잡을 수 있는 공을 일부러 흘려보낸 것처럼 보인다(사용자 11-16). 굴러오는 공에 맞춰 달려 들어온다 */if(slideAt)Match3D.move('d'+f.id,fieldStyle.approach,(slideAt-timing.reaction)/cSpd());
  else Match3D.move('d'+f.id,meet,charge/cSpd());
  for(const backup of fieldStyle?.converging||[])Match3D.move(backup.key,backup.pt,(timing.flight-timing.reaction+130)/cSpd());
  if(extra)castLater(()=>Match3D.move('d'+f.id,cMeetBall(chase2,chase),extra/cSpd()),run0/cSpd());
  if(!outPlay){await ball;sfx('bounce',.5,.92+matchFxRandom()*.16);c3DCrowdResult(g,k,b,true);const landing=Match3D.landed(true);cCap(fieldStyle?.landing?'세 야수가 달려왔지만 그 사이에 떨어집니다!':UI.cast.infHit?'느린 땅볼 · 1루 승부':landing,'good');if(fieldStyle?.landing)cFx('사이에 떨어지는 안타','hit');if(path){const rollMs=Math.max(600,timing.reaction+run0-timing.flight);Match3D.roll(chase,rollMs/cSpd());await cSleep(rollMs);if(extra){Match3D.roll(chase2,extra/cSpd());await cSleep(extra);}}else{const wait=short?rollWait:Math.max(0,timing.reaction+timing.run-timing.flight);if(short)Match3D.roll(spot,wait/cSpd());await cSleep(wait);}Match3D.receive('d'+f.id,'ground',timing.pickup/cSpd(),path?(extra?chase:path.land):short||CHM);if(!UI.cast.errPos)castLater(()=>sfx('mitt',.4,1.1),timing.pickup*.45/cSpd()); /* face the ball as it comes: off the wall it rolls back toward the infield (cafe 12-17) */await cSleep(timing.pickup);} /* 포구 소리는 글러브에 공이 들어가는 때(줍는 동작 중간)에 */
  else if(slideAt){
   await cSleep(slideAt-timing.reaction);
   if(!Match3D.fieldSlide('d'+f.id,spot,fieldStyle.ms/cSpd(),fieldStyle.slide))Match3D.move('d'+f.id,spot,fieldStyle.ms/cSpd());
   await Promise.all([ball,cSleep(fieldStyle.ms)]);
   sfx('mitt',.55,1.05);
  }
  else {const lead=airOut?(leap?480:180):timing.pickup;await cSleep(Math.max(0,Math.max(timing.reaction+timing.run,timing.flight-lead)-timing.reaction));Match3D.receive('d'+f.id,airOut?(arc?'fly':'line'):'ground',lead/cSpd(),CHM);await ball;if(!UI.cast.errPos)sfx('mitt',.45,1.05);if(!airOut)await cSleep(timing.pickup);} /* 아웃 타구: 공이 글러브에 닿는 순간 소리 */
  const recovery=UI.cast.errPos?await c3DError(g,k,f,spot):null;
  if(!UI.cast.errPos)Match3D.caught('d'+f.id,airOut?'포구 · 아웃':'포구');
  if(launchTag){
    const tagger=sacHome||moves.find(m=>m.from>0&&m.to!==m.from);
    if(tagger){
      Match3D.trackRunner('o'+tagger.id);
      cCap('포구 확인 · '+tagger.from+'루 주자 태그업!','good');
    }
    launchTag();
  }
  if(outPlay&&!UI.cast.errPos){
   const deadline1=clock?.first?t0+clock.first/cSpd():null;
   if(first?.look&&!plan.extra){
     cCap(c3DName(f)+', 3루 주자를 묶어 놓습니다.','','defense');
     await cSleep(first.look);
   }
   if(lineTriple){
     const caught=performance.now(),toFirst=caught+(triple[2]-triple[0])*1000/cSpd();
     cBoard(g,{...b,outs:1},false,true);
     retire(x[1]);
     for(const m of moves)Match3D.move('o'+m.id,CPATH[m.from],plan.back[m.from-1]/cSpd());
     cCap(c3DName(f)+', 직선타를 잡았습니다. 주자들이 돌아갑니다!','','defense');
     await c3DBaseStep(f,spot,2,0,'2루 귀루 아웃',(triple[1]-triple[0])*1000);
     retire(b.bases[1]);
     cBoard(g,{...b,bases:[b.bases[0],0,0],outs:2},false,true);
     await c3DThrow(g,k,f,CBS[1],'1B',CBS[0],'1루 귀루 아웃',null,null,false,false,toFirst);
     retire(b.bases[0]);
     cBoard(g,{...b,bases:[0,0,0],outs:3},false,true);
     cCap('1루 주자도 돌아오지 못합니다. 직선타 삼중살입니다!','bad','defense');
     cFx('직선타 삼중살','hl');Match3D.cheer(1,!homeBat,'defense');sfx('cheer_big',homeBat?.68:1);
     await cSleep(860);
   }
   else if(triple){
     const deadline=n=>t0+1000*triple[n]/cSpd();
     const lead=moves.find(m=>m.out&&m.from===2),trail=moves.find(m=>m.out&&m.from===1);
     await c3DBaseStep(f,spot,3,0,'3루 포스아웃',(deadline(0)-performance.now())*cSpd());
     if(lead)retire(lead.id);
     cBoard(g,{...b,bases:[b.bases[0],0,0],outs:1},false,true);
     const pivot=await c3DThrow(g,k,f,CBS[2],'2B',CBS[1],'2루 포스아웃',null,null,false,false,deadline(1));
     if(trail)retire(trail.id);
     cBoard(g,{...b,bases:[0,0,0],outs:2},false,true);
     if(pivot)await c3DThrow(g,k,pivot.receiver,CBS[1],'1B',CBS[0],'1루 아웃',arrive(x[1],1,620),null,false,false,deadline(2));
     if(bat)retire(x[1]);
     cBoard(g,{...b,bases:[0,0,0],outs:3},false,true);
     cCap('3루, 2루, 다시 1루! 5-4-3 삼중살입니다!','bad','defense');
     cFx('5-4-3 삼중살','hl');Match3D.cheer(1,!homeBat,'defense');sfx('cheer_big',homeBat?.68:1);
     await cSleep(860);
   }
   else if(appeal){
     const runner=moves.find(m=>m.out&&m.from===appeal);
     if(runner){
       const back=CPATH[appeal],dest=appeal+'B';
       Match3D.move('o'+runner.id,back,Math.max(1300,Match3D.distance(spot,back)*28+605)/cSpd());
       if(f.pos===dest)await c3DBaseStep(f,spot,appeal,0,'귀루 아웃');
       else await c3DThrow(g,k,f,spot,dest,back,'귀루 아웃');
       retire(runner.id);cFx(appeal===3?'번트 뜬공 병살':'직선타 병살','out');
     }
   }
   else if(plan?.extra&&tagOut){
     // One force and a separate tag. Either throw can be the first one.
     const e=plan.extra,tagPoint=CPATH[e.base],bag=e.base===4?'홈':'3루';
     const force=plan.pivot?2:1,forcing=plan.pivot||first.to;
     const atTag=arrive(e.id,e.base-tagOut.from);
     const lead=plan.pivot?moves.find(m=>m.out&&m.to===2):null;
     const atForce=lead?arrive(lead.id,1):arrive(x[1],1,620);
     let holder=f,from=spot;
     for(const tagging of [e.before,!e.before]){
       const to=tagging?e.to:forcing,n=tagging?e.base:force;
       const point=tagging?tagPoint:CPATH[force];
       const by=tagging?atTag:atForce;
       const label=tagging?bag+' 태그 준비':n+'루 아웃';
       if(holder.pos===to){
         if(tagging){
           const d=Match3D.distance(from,point);
           const run=Math.max(160,Math.min(d/7.2*1000,(by-performance.now())*cSpd()-200));
           Match3D.move('d'+holder.id,point,run/cSpd(),{role:'cover'});
           await cSleep(run);
         }else await c3DBaseStep(holder,from,n,by,label);
       }else{
         const r=await c3DThrow(g,k,holder,from,to,point,label,by);
         if(!r)break;
         holder=r.receiver;
       }
       from=point;
       if(tagging){
         const wait=(cRunAt(e.id,e.base)??atTag)-performance.now();
         if(wait>0)await cSleep(Math.max(0,wait*cSpd()-192));
         Match3D.tag('d'+holder.id,CPATH[tagOut.from],296/cSpd());await cSleep(205);
         Match3D.focus('d'+holder.id,bag+' · 태그 아웃');
         cCap(c3DName(holder)+', '+bag+'에서 태그 아웃!','bad','defense');retire(e.id);
       }else if(lead)retire(lead.id);
     }
     cFx('더블 플레이','out');
   }
   else if(!airOut&&outTarget&&outTarget.id!==x[1]){const label=outTarget.base===4?'홈 포스아웃':`${outTarget.base}루 포스아웃`,m=moves.find(m=>m.id===outTarget.id);
    if(f.pos===(plan?.pivot||outTarget.pos)){const run=Math.max(250,Match3D.distance(spot,outTarget.point)/7*1000);Match3D.move('d'+f.id,outTarget.point,run/cSpd());await cSleep(run);Match3D.focus('d'+f.id,label);cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)}, ${label}`,'bad','defense');}
    else await c3DThrow(g,k,f,spot,plan?.pivot||outTarget.pos,outTarget.point,label,m?arrive(m.id,m.to-m.from):0);
    retire(outTarget.id);cFx(label,'out');}
   else if(fact.fc){cCap('선행 주자 포스아웃 · 타자 1루 진루','bad','defense');cFx('야수선택','out');}
   else if(airOut){if((deep||leap||slideAt)&&!moves.some(m=>!m.out&&m.to!==m.from))fieldReaction=['d'+f.id,'fielder_show_glove',CHM];if(deep||leap){Match3D.cheer(leap?.72:.52,!homeBat,'defense');sfx('cheer_hit',homeBat?.43:.67,1,!homeBat);}cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)} 포구 · 아웃`,'bad','defense');if(fieldStyle?.wallCatch)c3DHighlight(g,k,f,'펜스 앞 점프 캐치!',null);else if(slideAt)c3DHighlight(g,k,f,'슬라이딩 캐치!',null);else if(leap)c3DHighlight(g,k,f,'호수비!',['leap',{fielder:`${POSK[f.pos]||f.pos} ${c3DName(f)}`}]);else cFx('아웃','out');
      if(relayJob&&plan.relay.result!=='return'){
       fieldReaction=null;
       await c3DRelay(g,k,f,spot,relayJob,moves,retire,arrive);
      }else if(tagOut){
       const to=['','1B','2B','3B','C'][tagOut.to];
       await c3DRelay(g,k,f,spot,{plan:{id:tagOut.id,base:tagOut.to,to,result:'out'},dest:CPATH[tagOut.to]},moves,retire,arrive);
      }
      if(sacHome){await runners;cFx('태그업 득점','run');}}
   else if(o==='DP'){
    const dp=c3DDpPat(g,k,f,spot),fm=moves.find(m=>m.out);
    const by=fm?arrive(fm.id,fm.to-fm.from):0;
    const feed=clock?.turn?t0+clock.turn/cSpd():null;
    let pivot=f;
    if(dp.pivot){
      const relay=await c3DThrow(g,k,f,spot,dp.pivot,CBS[1],'포스 아웃',by,null,false,!!plan?.toss,feed);
      pivot=relay?.receiver;
    }else await c3DBaseStep(f,spot,2,by,'2루 직접 터치',feed?(feed-performance.now())*cSpd():null);
    for(const m of moves)if(m.out)retire(m.id);
    const deadline=clock?.end?t0+clock.end/cSpd():null;
    const received=await c3DThrow(g,k,pivot,CBS[1],dp.first,CBS[0],'병살 · 아웃',arrive(x[1],1,620),null,false,false,deadline);
    if(received&&(fieldStyle?.slide||x[4]===3&&Math.abs(x[8]-x[7])<=2))fieldReaction=['d'+received.receiver.id,'fielder_double_play',CFP.P];
    cFx(fieldStyle?.slide?'슬라이딩 병살!':(dp.label?dp.label+' ':'')+'병살','bad');
    if(x[0]%2===1)sfx('sigh',.6);
   }
   else if(first?.kind==='step'){
    await c3DBaseStep(f,spot,1,arrive(x[1],1,620),'베이스 터치 · 아웃',deadline1?(deadline1-performance.now())*cSpd():null);
    cFx((f.pos==='P'?'투수':'1루수')+' 직접 처리','out');
   }
   else if(first?.to==='P'||fieldStyle?.pitcherCover){
    const distance=Match3D.actorDistance('d'+cPit(g,k),CBS[0])??0;
    if(!deadline1&&distance>7)await cSleep(distance/8.5*1000-720);
    await c3DThrow(g,k,f,spot,'P',CBS[0],'투수 베이스 커버 · 아웃',arrive(x[1],1,620),null,false,first?.kind==='toss',deadline1);
    cFx('3-1 베이스 커버','out');
   }
   else if(f.pos==='1B'){const cover=Math.min(Math.max(180,Match3D.distance(spot,CBS[0])/7*1000),Math.max(150,(arrive(x[1],1,620)-performance.now())*cSpd()-120));Match3D.move('d'+f.id,CBS[0],cover/cSpd());await cSleep(cover);Match3D.focus('d'+f.id,'베이스 터치 · 아웃');cCap(`1루수 ${c3DName(f)} 직접 베이스 터치 · 아웃`,'bad','defense');cFx('아웃','out');}
   else {
    await c3DThrow(g,k,f,spot,'1B',CBS[0],first?.kind==='toss'?'토스 · 아웃':'아웃',arrive(x[1],1,620),fieldStyle?.reverse,first?.kind!=='toss'&&fieldStyle?.scoop,first?.kind==='toss',deadline1);
    if(fieldStyle?.slide==='dive')cFx('다이빙 스톱!', 'hl');
    else if(fieldStyle?.reverse)cFx('역방향 러닝 스로!','hl');
    else if(fieldStyle?.scoop)cFx('1루수 스쿱!','hl');
   }
   if(!after.includes(x[1])&&bat)retire(x[1]);
  }else{
   const thrownOut=moves.find(m=>m.out);
   if(recovery&&!thrownOut)await c3DRecoveryThrow(g,k,recovery,after);
   const homeTry=homeGo&&!thrownOut&&!path&&!UI.cast.errPos&&f&&['LF','CF','RF'].includes(f.pos)?(Array.isArray(x[14])?x[14]:[]).find(r=>r.to===4&&r.result!=='out'&&moves.some(m=>m.id===r.id&&m.score)):null;
   if(mishandled&&!thrownOut){
     // The next row records this misplay, including the extra base.
     Match3D.trackRunner('o'+x[1]);
   }else if(relayJob&&!recovery){
     await c3DRelay(g,k,f,chase2,relayJob,moves,retire,arrive);
    }
    else if(thrownOut){const pos=['','1B','2B','3B','C'][thrownOut.to];let src=recovery?.fielder||f,srcPt=recovery?.spot||spot;if(!recovery&&thrownOut.to===4&&['LF','CF','RF'].includes(f.pos)&&f.pos!==relayPos&&moves.some(m=>m.score&&!m.out)){const r=await c3DThrow(g,k,f,spot,relayPos,relayPt2,'중계 플레이');if(r){src=r.receiver;srcPt=relayPt2;const scoreAt=Math.max(0,...moves.filter(m=>m.score&&!m.out).map(m=>arrive(m.id,4-m.from))),tr=FrontOfficeCore.throwTime(Match3D.distance(relayPt2,CHM),G.players[src.id]?.r.arm??50),w=(scoreAt-performance.now())*cSpd()+700-(tr+450);if(w>0){Match3D.trackRunner('o'+x[1]);await cSleep(Math.min(w,1800));}}} /* 중계 선수는 앞 주자가 들어오는 것을 보고 뒤 주자를 잡으러 홈으로 던진다 */ /* 앞서 득점하는 주자가 있으면 중계를 거쳐 홈으로: 외야에서 바로 던지면 공이 먼저 와서 포수가 공을 든 채 득점 주자를 지켜보게 된다(사용자 11-16) */const thrown=await c3DThrow(g,k,src,srcPt,pos,CPATH[thrownOut.to],'포구',arrive(thrownOut.id,thrownOut.to-thrownOut.from));await runners;if(thrown){Match3D.tag('d'+thrown.receiver.id,CPATH[Math.max(0,thrownOut.to-1)],240/cSpd());await cSleep(240);if(thrownOut.to===4)fieldReaction=['d'+thrown.receiver.id,'catcher_show_tag',CFP.P];Match3D.focus('d'+thrown.receiver.id,thrownOut.to===4?'홈 태그 아웃':'주루 아웃');if(['LF','CF','RF'].includes(f.pos))c3DHighlight(g,k,thrown.receiver,thrownOut.to===4?'홈 보살!':'보살!',['assist',{home:thrownOut.to===4,fielder:`${POSK[f.pos]||f.pos} ${c3DName(f)}`}]);}retire(thrownOut.id);}
   else if(homeTry){ /* 홈 승부(사용자 11-13): 기록에 '홈으로 뛰어 세이프'가 있는 안타는 외야수가 홈으로 던지고, 공이 주자보다 조금 늦게 들어온다. 주심이 세이프를 선언한다 */
    const arm=G.players[f.id]?.r.arm??50,travel=FrontOfficeCore.throwTime(Match3D.distance(chase2,CHM),arm),need=cRunNeed(homeTry.id,4,performance.now()+(travel+450)/cSpd(),false,{at:arrive(homeTry.id,4-homeTry.from),start:t0});
    if(need<RUN_PLAN_MIN){ if(f.pos!==relayPos)await c3DThrow(g,k,f,chase2,relayPos,relayPt2,'중계 플레이'); Match3D.trackRunner('o'+x[1]); } /* 홈에서 잡을 수 있는 공을 들고 기다리면 일부러 늦게 던지는 것처럼 보인다(사용자 11-16): 그럴 때는 홈을 포기하고 중계로 */
    else{ const thrown=await c3DThrow(g,k,f,chase2,'C',CHM,'홈 송구');if(thrown){Match3D.focus('d'+thrown.receiver.id,'홈 · 세이프');cCap(`홈 송구 · ${G.players[homeTry.id]?.name||'주자'} 세이프`,'good');}Match3D.trackRunner('o'+x[1]);}}
   else if(UI.cast.infHit){ /* 내야 안타: 송구가 타자 주자보다 조금 늦게 1루에 닿는다(기록은 안타) */
    if(first?.kind==='step'){
       const d=Match3D.distance(spot,CBS[0]);
       Match3D.move('d'+f.id,CBS[0],d/7.1*1000/cSpd());await cSleep(d/7.1*1000);
     }
     const thrown=first?.kind==='step'?{receiver:f}:await c3DThrow(g,k,f,spot,firstReceiver,CBS[0],'1루 송구',null,null,false,first?.kind==='toss');
    if(thrown)Match3D.focus('d'+thrown.receiver.id,'1루 · 세이프');
    umpCall('세이프');cCap(`${G.players[x[1]]?.name||'타자'} 1루 세이프 · ${fact.bunt==='hit'?'번트 안타':'내야 안타'}`,'good');}
   else if(direct){ /* 베이스로 바로 던진다. 뛰는 주자가 있으면 공이 주자보다 조금 늦게 닿게 맞춘다(기록은 세이프) */
    const at=path?arrive(x[1],o==='3B'?3:2,620):lead3?arrive(lead3.id,3-lead3.from):0;let late=false;if(at){const travel=FrontOfficeCore.throwTime(Match3D.distance(chase2,directPt),armF),rid=path?x[1]:lead3.id,need=cRunNeed(rid,path?(o==='3B'?3:2):3,performance.now()+(travel+450)/cSpd(),false,{at,start:path?t0+620/cSpd():t0});if(need<RUN_PLAN_MIN)late=true;}
    if(late&&!tUse&&f.pos!==relayPos)await c3DThrow(g,k,f,chase2,relayPos,relayPt2,'중계 플레이'); else await c3DThrow(g,k,f,chase2,directPos,directPt,directPos==='3B'?'3루 직접 송구':'2루 직접 송구');Match3D.trackRunner('o'+x[1]);} /* 바로 던지면 잡을 상황이면 들고 기다리지 않고 중계로(사용자 11-16) */
   else {if(f.pos!==relayPos&&!UI.cast.errPos){const relay=await c3DThrow(g,k,f,chase2,relayPos,relayPt2,'중계 플레이');if(path&&relay){const rArm=G.players[relay.receiver.id]?.r.arm??50,bAt=performance.now()+(220+FrontOfficeCore.throwTime(Match3D.distance(relayPt2,base),rArm))/cSpd();if(cRunNeed(x[1],o==='3B'?3:2,bAt,false)>=RUN_PLAN_MIN)await c3DThrow(g,k,relay.receiver,relayPt2,basePos,base,o==='3B'?'3루 송구':'2루 송구');else Match3D.trackRunner('o'+x[1]);} /* 주자가 이미 들어오는 중이면 중계 선수는 베이스로 던지지 않고 공을 든다(실제 중계 플레이) */ /* 중계 선수는 받자마자 멈추지 않고 베이스로 던진다. 커버 야수는 타구 직후부터 베이스로 가 먼저 서 있다. 공이 주자보다 늦는 것은 외야수가 갭·선상까지 뛰어가 줍는 시간 때문(사용자 피드백 11-08) */}Match3D.trackRunner('o'+x[1]);}
   cFx((o==='OUT'?'실책 출루':UI.cast.infHit?(fact.bunt==='hit'?'번트 안타':'내야 안타'):OUTK[o]||'안타')+(thrownOut?' · 주루 아웃':''),'hit');
  }
 }else{await ball;const landing=Match3D.landed();if(x[0]>=10&&(Math.abs(b.sh-b.sa)<=1||Math.abs(x[8]-x[7])<=2))fieldReaction=['d'+x[2],'pitcher_homer_look',spot];cSpeak(g,k,'homer',{landing},'hr');cFx(x[6]===4?'만루 홈런':x[6]>1?x[6]+'점 홈런':'홈런','hr');Match3D.cheer(.98,homeBat,'homer');sfx('cheer_big',homeBat?.93:.69,1,x);}
 await Promise.all([runners,batter]);if(!isHR&&(!outPlay||UI.cast.errPos)){const confirmed=Match3D.confirmLanding();if(confirmed){cCap(confirmed+' · 세이프','good');}}
 return fieldReaction;
}

/* A recorded steal drives the animation; timing never changes the recorded safe/out result. */
/* 수비 실책 장면(사용자 11-08): 내야 땅볼은 포구 실책(공이 글러브를 맞고 튀어 다시 줍는다) 또는 1루 악송구(공이 1루수를 지나 파울 지역으로 구른다), 뜬공은 낙구.
   같은 타석은 늘 같은 장면(타석 번호로 고른다) */
/* 실책 연출(사용자 11-17: 수비 실책도 다양하게). 기록(실책 출루)은 그대로, 장면만 타구·포지션에 맞게 여러 가지 중 하나(경기·장면마다 고정) */
const ERR_K={legs:'가랑이 사이로 빠뜨림',hop:'불규칙 바운드',bobble:'포구 실책',juggle:'공을 더듬어 송구가 늦음',throw1:'1루 악송구',drop:'낙구',pastOF:'외야수 뒤로 빠뜨림',ofDrop:'포구 실책'};
function c3DErrKind(g,k,f){
 const error=g.pbp[k]?.[24]?.error;
 if(error==='wild')return 'throw1';
 if(error==='drop')return 'drop';
 const inf=['P','C','1B','2B','3B','SS'].includes(f.pos), gb=!!UI.cast.gb, r=pcH(g,k,'errk'); if(gb&&inf){ const L=f.pos==='1B'||error==='bobble'?['legs','hop','bobble']:['throw1','throw1','legs','hop','bobble','juggle']; return L[Math.floor(r*L.length)]; } if(!inf&&gb)return r<.6?'pastOF':'ofDrop'; return 'drop'; }
async function c3DRecoverBall(f,spot,from,run){
 if(!f)return null;
 const key='d'+f.id,pickup=290;
 Match3D.move(key,spot,run/cSpd());
 await cSleep(run);
 Match3D.receive(key,'ground',pickup/cSpd(),from);
 await cSleep(pickup);
 Match3D.caught(key,'공을 다시 잡음');sfx('mitt',.35,1.05);
 cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)}, 공을 다시 잡습니다`,'','defense');
 return {fielder:f,spot};
}
// After an error every runner has already stopped and no out is left to
// make (cafe 12-17: a 2B bobble with the bases loaded, and a slow roller with
// runners on first and third, were thrown across to third). An outfielder hits
// the cut-off man on his side. An infielder gives the ball back to the pitcher,
// or keeps it when he is the pitcher or already near the mound.
function cRecoveryDest(pos,spot,after,mound=CFP.P){
 if(['LF','CF','RF'].includes(pos))return {pos:pos==='LF'||pos==='CF'&&spot[0]<50?'SS':'2B',base:-1};
 if(pos==='P'||Math.hypot(spot[0]-mound[0],spot[1]-mound[1])<6)return null;
 return {pos:'P',base:-1};
}
async function c3DRecoveryThrow(g,k,recovery,after){
 const {fielder,spot}=recovery;
 const pick=cRecoveryDest(fielder.pos,spot,after);
 if(!pick)return;
 const dest=[pick.pos,'2B','SS'].find(pos=>pos&&pos!==fielder.pos&&c3DFielder(g,k,pos));
 if(!dest)return;
 await c3DThrow(g,k,fielder,spot,dest,dest===pick.pos&&pick.base>=0?CBS[pick.base]:CFP[dest],'실책 뒤 리커버리');
}
async function c3DError(g,k,f,spot){ const kind=c3DErrKind(g,k,f), nm=`${POSK[f.pos]||f.pos} ${c3DName(f)}`, side=spot[0]<50?-1:1, fb=c3DFielder(g,k,'1B'), lbl=ERR_K[kind];
  const ofFor=pt=>c3DFielder(g,k,pt[0]<40?'LF':pt[0]>60?'RF':'CF'), out=(d)=>[50+(spot[0]-50)*d,88+(spot[1]-88)*d]; /* 홈에서 타구 방향으로 d배 */
  cFx(/송구/.test(lbl)?'송구 실책':'실책','bad'); sfx('ooh',.35);
  if(kind==='throw1'||kind==='juggle'){ Match3D.caught('d'+f.id,'포구');sfx('mitt',.45,1.05);
    if(kind==='juggle'){ Match3D.focus('d'+f.id,'공을 더듬음'); cCap(`${nm} 공을 더듬습니다`,'bad','defense'); Match3D.receive('d'+f.id,'ground',420/cSpd(),CHM); await cSleep(520); Match3D.throwing('d'+f.id,CBS[0],320/cSpd()); await cSleep(320); if(fb)Match3D.receive('d'+fb.id,'throw',560/cSpd(),spot); await cBall(spot,CBS[0],560,false); if(fb)Match3D.caught('d'+fb.id,'늦은 송구'); cCap(`${nm} 송구가 늦어 1루 세이프 · 실책`,'bad','defense'); umpCall('세이프'); return; }
    const wide=[CBS[0][0]+5,CBS[0][1]+3]; Match3D.throwing('d'+f.id,CBS[0],320/cSpd()); await cSleep(320); if(fb)Match3D.receive('d'+fb.id,'throw',520/cSpd(),spot); await cBall(spot,[CBS[0][0]+2,CBS[0][1]-1],520,false); cCap(`${nm} 악송구 · 공이 1루수 뒤로 빠집니다`,'bad','defense'); if(fb)Match3D.focus('d'+fb.id,'송구 실책'); Match3D.roll(wide,900/cSpd()); return c3DRecoverBall(fb,wide,CBS[0],1000); }
  if(kind==='legs'){ const by=out(1.35), of=ofFor(by); Match3D.focus('d'+f.id,'공이 빠짐'); cCap(`${nm} 공이 가랑이 사이로 빠집니다`,'bad','defense'); Match3D.roll(by,1300/cSpd()); Match3D.move('d'+f.id,[spot[0]+(by[0]-spot[0])*.25,spot[1]+(by[1]-spot[1])*.25],700/cSpd()); if(of)Match3D.focus('d'+of.id,'공 처리');return c3DRecoverBall(of||f,by,spot,1300); }
  if(kind==='hop'){ const by=[spot[0]+side*2.5,spot[1]+2]; Match3D.focus('d'+f.id,'불규칙 바운드'); cCap(`${nm} 앞에서 공이 튀어 오릅니다 · 불규칙 바운드`,'bad','defense'); Match3D.receive('d'+f.id,'ground',260/cSpd(),CHM); Match3D.roll(by,700/cSpd()); await cSleep(300); return c3DRecoverBall(f,by,spot,750); }
  if(kind==='pastOF'){ const by=out(1.28); Match3D.focus('d'+f.id,'공을 빠뜨림'); cCap(`${nm} 공을 뒤로 빠뜨립니다 · 공이 펜스 쪽으로`,'bad','defense'); Match3D.roll(by,1600/cSpd()); return c3DRecoverBall(f,by,spot,1900); }
  const by=kind==='drop'||kind==='ofDrop'?[spot[0]+side*1.5,spot[1]+1.5]:[spot[0]+side*3,spot[1]+3.5]; /* 글러브를 맞고 옆·뒤로 튄 곳 */
  Match3D.focus('d'+f.id,kind==='drop'?'낙구':'포구 실책'); cCap(`${nm} ${kind==='drop'?'공을 놓칩니다':'포구 실책 · 공이 글러브를 맞고 튑니다'}`,'bad','defense'); sfx('mitt',.3,.8);
  Match3D.roll(by,600/cSpd()); return c3DRecoverBall(f,by,spot,750); }
async function cRecordedRunnerMotion(g,k,b,card,showTag){
 const x=g.pbp[k],tag=runTag(x);
 if(tag==='PKE'&&x[24]?.error==='rundown'){
   const i=b.bases.indexOf(x[2]),runner=card('o'+x[2]);
   if(i<0||!runner)return;
   if(c3DActive())await c3DRundown(g,k,{key:'o'+x[2],source:CBS[i],target:CPATH[i+2],i,showTag});
   else await castMapTrap(g,k,i,runner,card);
   cBallHide();return;
 }
 if(['OFE','SBE','PKE','WP','PB'].includes(tag))return cLooseBall(g,k,b,card,tag);
 if(tag==='PK'){
  const i=b.bases.indexOf(x[2]),runner=card('o'+x[2]);
  if(i<0||!runner)return;
  const pos=['1B','SS','3B'][i],fielder=c3DActive()&&c3DFielder(g,k,pos);
  if(fielder&&x[24]?.trap){
   await c3DRundown(g,k,{key:'o'+x[2],source:CBS[i],target:CPATH[i+2],i,showTag});
  }else if(x[24]?.trap)await castMapTrap(g,k,i,runner,card);
  else{
   // A runner who is still touching the bag cannot be picked off.
   // Show the lead first, then a head-first return against the throw.
   const key='o'+x[2],bag=CBS[i],next=CPATH[i+2];
   const a=FrontOfficeCore.fieldMetres(bag),z=FrontOfficeCore.fieldMetres(next),lead=i===1?.167:.139;
   const distance=a.map((v,j)=>v+lead*(z[j]-v));
   const off=FrontOfficeCore.supportPoint(...distance);
   if(fielder){
    Match3D.move(key,off,874/cSpd(),{role:'lead',look:FrontOfficeCore.fieldMetres(CFP.P)});
    Match3D.trackRunner(key);
   }else cPlace(runner,bag.map((v,j)=>v+lead*(next[j]-v)),874);
   await cSleep(1010);
   const time=i===1?1090:1010,catchAt=performance.now()+time/cSpd();
   const back=(async()=>{
    await cSleep(time-461);
    if(fielder)Match3D.slide(key,bag,972/cSpd(),'head',catchAt+511/cSpd());
    else cPlace(runner,bag,972);
   })();
   await Promise.all([back,fielder?
     c3DThrow(g,k,{id:cPit(g,k),pos:'P'},CFP.P,pos,bag,'견제구',null,null,false,false,catchAt):
     cBall(CFP.P,bag,time)]);
   if(fielder)Match3D.tag('d'+fielder.id,off,260/cSpd(),false,bag);
   await cSleep(270);
   if(fielder)Match3D.focus('d'+fielder.id,'견제사 · 아웃');
   showTag?.();
   cCap(c3DName(fielder)+', 돌아오는 주자에게 태그! 견제 아웃입니다.','bad','defense');
   await cSleep(520);
  }
  runner.classList.add('gone');
  if(c3DActive())Match3D.leave('o'+x[2],1380/cSpd(),true);
  cBallHide();
  return;
 }
}
// Extra bases are their own rows, including stolen-base throwing errors.
// Replaying just this row must work even after seeking directly to it.
async function cLooseBall(g,k,b,card,tag){
 const x=g.pbp[k],live=c3DActive(),pit=cPit(g,k),prev=g.pbp[k-1];
 const passed=tag==='WP'||tag==='PB',score=pbpRunnerScore(x);
 const catcher=c3DFielder(g,k,'C');
 const near=pos=>castMapDefender(g,k,card,pos);
 const runner=x[2],name=pcName(g,runner);
 const place=(pos,pt,ms)=>{const d=near(pos);if(d)cPlace(d,pt,ms);};
 const roll=async(from,to,ms)=>{
   if(live){Match3D.roll(to,ms/cSpd());await cSleep(ms);}
   else await cBall(from,to,ms,false,true);
 };
 let role,source,loose,bag,cover;
 if(passed){
    if(live)Match3D.windup(790/cSpd(),pitchDelivery(G.players[pit]),true);
    await cSleep(790);sfx('pitch',.29);
    if(live&&catcher)Match3D.receive('d'+catcher.id,'low',423/cSpd(),CFP.P);
    CT.pitch={t:'직구',v:139,x:tag==='WP'?.09:.63,y:tag==='WP'?1.48:.91,res:'볼'};
    await cBall(CFP.P,CHM,428,false);
    source=CFP.C;role='C';
    loose=tag==='WP'?[54.8,96.7]:[46.2,94.2];
    // The pitcher, not the catcher, covers home when the catcher gives chase.
    if(score)place('P',CHM,live?2660:720);
 }else if(tag==='PKE'){
    source=CBS[0];role='1B';bag=2;cover='SS';
    loose=[78,76];
    if(live&&pit)Match3D.throwing('d'+pit,source,324/cSpd());
    place('1B',source,live?708:461);
    await cSleep(324);
    await cBall(CFP.P,[70,74],live?537:328,false);
 }else if(tag==='SBE'){
    source=CBS[1];role='SS';bag=3;cover='3B';
    loose=[47,47];place(role,source,0);
    await cBall([51,61],source,243,false);
 }else{
    role=x[24]?.pos||prev?.[19]?.[3];
    if(!['LF','CF','RF'].includes(role))role='CF';
    source=cPhSpot(prev,live)||CFP[role];bag=2;cover=role==='RF'?'SS':'2B';
    if(live)source=Match3D.inPark(source,2);
    place(role,source,0);
    loose=[source[0]+(source[0]<50?3.6:-3.6),source[1]+2.6];
    const approach=source.map((v,j)=>v+(CHM[j]-v)*.12);
    await cBall(approach,source,362,false,true);
 }
 const f=c3DFielder(g,k,role);
 if(live&&f){
   Match3D.focus('d'+f.id,RUNK[tag]);
   if(!passed)loose=Match3D.inPark(loose,1.15);
 }
 sfx('bounce',.51,.92);sfx('ooh',.43);
 cFx(RUNK[tag],tag==='WP'?'out':'bad');
 const duration=live?3360:1270;
 for(const [i,id] of b.bases.entries()){
   if(!id)continue;
   const runner=card('o'+id),to=x[4].indexOf(id);
   if(!runner||to===i)continue;
   if(to>=0)cPlace(runner,CBS[to],duration);
   else if(score&&i===2)cPlace(runner,CHM,duration);
 }
 cCap(passed?'공이 뒤로 빠집니다! '+name+', 출발합니다!':name+', 한 베이스 더 노립니다!','','attack');
 const time=performance.now();
 const miss=roll(source,loose,live?785:402);
 if(bag)place(cover,CPATH[bag],live?1340:870);
 if(live&&f){
   await cSleep(passed?470:545);
   await c3DRecoverBall(f,loose,source,Math.max(704,Match3D.distance(source,loose)*146));
   if(bag){
     const pt=CPATH[bag],travel=FrontOfficeCore.throwTime(Match3D.distance(loose,pt));
     if((performance.now()-time)*cSpd()+travel+365<duration-410){
       const cut=tag==='OFE'?(cover==='2B'?'SS':'2B'):null;
       if(cut){
          const half=pt.map((v,i)=>(v+loose[i])*.5);
          await c3DThrow(g,k,f,loose,cut,half,'실책 뒤 중계');
       }else Match3D.trackRunner('o'+runner);
     }else await c3DThrow(g,k,f,loose,cover,pt,'실책 뒤 송구');
   }else Match3D.trackRunner('o'+runner);
 }else place(role,loose,713);
 await miss;
 await cSleep(Math.max(0,duration-(performance.now()-time)*cSpd()));
 if(live)Match3D.focus('o'+runner,score?'홈인':'추가 진루');
 cBallHide();
}
/* The scoring engine records the exchanges in order. A caught stealing
   begins with the catcher, a pickoff with the pitcher. The runner turns
   before each exchange, the ball always goes to the defender ahead. */
function castChaseSpot(plan,t=castChaseFraction(plan),side=0){
 const a=FrontOfficeCore.fieldMetres(CBS[1]),b=FrontOfficeCore.fieldMetres(CBS[2]);
 return FrontOfficeCore.supportPoint(a[0]+(b[0]-a[0])*t+(a[1]-b[1])*side/27.43,
   a[1]+(b[1]-a[1])*t+(b[0]-a[0])*side/27.43);
}
async function c3DRundown(g,k,{key,source,target,i,showTag,held}){
 const play=held||g.pbp[k][24],seq=held?held.trap.slice(-3):play.trap;
 const players=seq.map(pos=>c3DFielder(g,k,pos));
 if(!players[0]||!players[1])return null;
 // An archived box may lack the return fielder. Finish the chase with
 // the first receiver instead of making a throw to nobody.
 if(players.slice(2).some(a=>!a)){
   if(play.error==='rundown')return null;
   players.length=2;
 }
 const a=FrontOfficeCore.fieldMetres(source),b=FrontOfficeCore.fieldMetres(target);
 const at=(t,side=0)=>FrontOfficeCore.supportPoint(a[0]+(b[0]-a[0])*t+(a[1]-b[1])*side/27.43,
   a[1]+(b[1]-a[1])*t+(b[0]-a[0])*side/27.43);
 const pick=seq[0]==='P',track=()=>Match3D.trackRunner(key);
 let right=pick?0:1,lead=right?.60:.39;
 let foot=right?.928:.072,pt=at(foot,.55);
 const move=(id,t,ms,offset=.52,look=1-t)=>Match3D.move(id,at(t,offset),ms/cSpd(),{
   role:'rundown',look:FrontOfficeCore.fieldMetres(at(look,0))
 });
 if(!held){
   move(key,lead,pick?1420:1180,0,right);track();
   if(players[2])move('d'+players[2].id,1-foot,1290);
   cCap(pick?(i+1)+'루 주자가 멀리 나왔습니다. 견제!':'송구가 빠릅니다. 주자가 멈칫합니다.','','defense');
   await c3DThrow(g,k,players[0],pick?CFP.P:CFP.C,players[1].pos,pt,'협살');
 }else if(players[2])move('d'+players[2].id,.072,521);
 track();cFx('협살','out');
 cCap(`${i+1}루와 ${i+2}루 사이에 걸렸습니다!`,'bad','defense');
 if(players.length===2){
   const hit=right?.666:.334,defender='d'+players[1].id;
   move(key,hit,1120,0,1-right);move(defender,hit+(right?.021:-.021),943,.36,hit);
   await cSleep(931);Match3D.tag(defender,at(hit,0),269/cSpd(),true);await cSleep(287);
 }
 for(let j=2;j<players.length;j++){
   const last=j===players.length-1,from=players[j-1],to=players[j],dir=right?-1:1;
   const chase=right?.702:.298;
   lead=right?.448:.552;
   move(key,lead,675,0,1-right);move('d'+from.id,chase,720,.52,lead);track();
   await cSleep(710);
   right=1-right;
   foot=right?.778:.222;
   pt=at(foot,.52);
   move(key,lead+dir*.123,645,0,right);
   if(last&&play.error==='rundown'){
     const wide=at(foot,2.38),miss=at(right?1.03:-.03,4.4);
     move('d'+to.id,foot,607);
     Match3D.throwing('d'+from.id,wide,255/cSpd(),null,true);track();
     await cSleep(255);
     await cBall(at(chase,.52),wide,604);
     cFx('송구 실책','bad');sfx('ooh',.56);
     cCap(c3DName(from)+'의 송구가 빠졌습니다!','bad','defense');
     Match3D.roll(miss,766/cSpd());
     const recover=Math.max(1200,Match3D.distance(pt,miss)*162);
     const dash=Math.round((1-lead-dir*.123)*3760+215);
     Match3D.move(key,target,dash/cSpd());track();
     await Promise.all([cSleep(dash),c3DRecoverBall(to,miss,pt,recover)]);
     Match3D.focus(key,'협살 탈출 · 세이프');
     showTag?.();
     cCap((i+2)+'루 세이프! 협살에서 빠져나옵니다.','good','attack');
     await cSleep(635);Match3D.viewHome?.();return null;
   }
   const throwing=at(chase,.52),toss=Match3D.distance(throwing,pt)<8.8;
   await c3DThrow(g,k,from,throwing,to.pos,pt,'협살',null,null,false,toss);
   track();
   if(last){
     const hit=right?.566:.434;
     move(key,hit,989,0,1-right);move('d'+to.id,hit+dir*.021,730,.36,hit);await cSleep(725);
     Match3D.tag('d'+to.id,at(hit,0),288/cSpd(),true);await cSleep(309);
   }
 }
 const tagger=players[players.length-1];
 Match3D.focus('d'+tagger.id,'협살 · 태그 아웃');
 showTag?.();
 cCap(c3DName(tagger)+'의 태그! 협살로 잡아냅니다.','bad','defense');
 await cSleep(690);if(!held)Match3D.viewHome?.();return tagger;
}

async function c3DSteal(g,k,b,showTag){
 const x=g.pbp[k],i=b.bases.indexOf(x[2]),to=i+2,key='o'+x[2];
 const runner=document.querySelector(`#cs-stage .cc[data-k="${key}"]`),catcher=c3DFielder(g,k,'C');
 const pos=x[24]?.trap?.[1]||x[24]?.cover||({2:'SS',3:'3B',4:'C'})[to];
 const fielder=c3DFielder(g,k,pos);
 if(i<0||!runner||!catcher||!fielder)return;
 const target=CPATH[to],source=CPATH[i+1],safe=x[1]==='SB',name=pcName(g,x[2]),base=to===4?'홈':to+'루';
 cSpeak(g,k,'steal',{runner:name,base});
 const rd=!safe&&to<4&&!!x[24]?.trap,start=performance.now();
 const preference=g.broadcast?.players?.[x[2]]?.motion?.slide;
 const style=preference===1?0:preference===-1?1:pcH(g,k,'slide');
 const finish=style<.36?'head':style<.65&&to<4?(to===2?'hook_left':'hook_right'):false;
 // Time the reach, swipe and slide to the same clock. On a caught
 // stealing the throw must beat the slide, not arrive with it.
 const travel=to===2?1140:870,tagAt=to===4?2830:950+642+travel+250;
 const arrival=tagAt+(safe?-172:235),slideMs=880;
 cPlace(runner,rd?target.map((p,j)=>.68*source[j]+p*.32):target,rd?1140:arrival);
 const sliding=rd?Promise.resolve():(async()=>{
  await cSleep(arrival-slideMs);
  Match3D.slide(key,target,slideMs/cSpd(),finish,start+arrival/cSpd());
 })();
 sliding.catch(()=>{});
 Match3D.windup(500/cSpd(),pitchDelivery(G.players[cPit(g,k)]),true);
 await cSleep(500);
 if(!rd&&to<4){
  const stand=c3DBeside(target,CFP.C,.67);
  Match3D.move('d'+fielder.id,stand,(tagAt-500-450)/cSpd(),{role:'cover',look:FrontOfficeCore.fieldMetres(source)});
 }
 Match3D.receive('d'+catcher.id,'pitch',450/cSpd(),CFP.P);
 await cBall(CFP.P,CHM,450,false);
 Match3D.caught('d'+catcher.id,'포구');
 let tagger=fielder;
 if(rd)tagger=await c3DRundown(g,k,{key,source,target,i,showTag})||fielder;
 else{
  if(to<4){
   Match3D.throwing('d'+catcher.id,target,642/cSpd());
   Match3D.trackRunner(key);
   cCap(`포수 ${c3DName(catcher)}, ${base} 송구!`,'','defense');
   await cSleep(642);
   Match3D.receive('d'+fielder.id,'throw',travel/cSpd(),CFP.C);
   await cBall(CFP.C,target,travel,false);
   Match3D.caught('d'+fielder.id,'태그 준비');
   cCap(`${POSK[pos]||''} ${c3DName(fielder)}, 태그!`,'','defense');
  }else{
   Match3D.trackRunner(key);
   await cSleep(Math.max(0,tagAt-250-(performance.now()-start)*cSpd()));
  }
  await sliding;
  Match3D.tag('d'+fielder.id,source,250/cSpd(),false,target);
  await cSleep(265);
  if(safe)Match3D.move(key,target,0);
  Match3D.focus('d'+tagger.id,safe?'태그 · 세이프':'태그 · 아웃');
 }
 if(!safe){
  runner.classList.add('gone');
  Match3D.leave(key,2800/cSpd());
 }
 const final=pbpCall(g,k);
 cCap(final.c,safe?'good':'bad','result');
 cFx(safe?'도루 성공':rd?'협살 아웃':'도루자',safe?'hit':'out');
 const st={...b,outs:x[3],bases:x[3]>=3?[0,0,0]:x[4]};
 cBoard(g,st,true);
 const late=x[0]>=12&&Math.abs(st.sh-st.sa)<=2;
 if(!safe&&to===4){Match3D.reactToPlay('d'+catcher.id,'catcher_show_tag',CFP.P);await cSleep(Math.max(1000,900*cSpd()));}
 else if(safe&&to<4&&x[4][to-1]===x[2]&&(late||to===3)){
  await cSleep(Math.max(1000,700*cSpd()));
  if(Match3D.reactToPlay(key,'runner_dust_off'))await cSleep(900*cSpd());
 }else await cSleep(1000);
 if(!rd)Match3D.viewHome?.();
 cBallHide();
}

// A regular walk-off finishes at the plate. A title has its own broadcast sequence.
async function c3DParty(g,k){if(!c3DActive()||typeof Match3D.celebrate!=='function')return;const x=g.pbp[k],winner=g.hs>g.as?g.home:g.away,side=winner===g.home?'h':'a',loser=side==='h'?'a':'h',box=g.box[side],center=CHM,dug=CDUG[side],u=cUni(g,winner),offense=x[0]%2===1?g.home:g.away,winPre=winner===offense?'o':'d',losePre=winPre==='o'?'d':'o';
 const keys=pre=>[...document.querySelectorAll('#cs-stage .cc:not(.gone)')].map(e=>e.dataset.k||'').filter(q=>q[0]===pre&&/^\d+$/.test(q.slice(1))),onField=keys(winPre),fieldIds=new Set(onField.map(q=>+q.slice(1)));
 /* 더그아웃에서 나오는 사람: 이 경기에 나온 선수 → 같은 팀의 나머지 선수 순으로 20명(벤치·코치 몫까지). 사용자 11-13: 네댓 명만 나오면 썰렁하다 */
 const played=[...(box.bat||[]).map(r=>r.id),...(box.pit||[]).map(r=>r.id)],rest=Object.values(G.players||{}).filter(p=>p&&p.team===winner).map(p=>p.id),bench=[...new Set([...played,...rest])].filter(id=>G.players[id]&&!fieldIds.has(id)).slice(0,20);
 const jit=(i,q)=>pcH(g,k,'party'+q+i)-.5,spot=i=>{const ring=i<6?0:i<16?1:2,n=[6,10,14][ring],j=i-[0,6,16][ring],a=j/n*Math.PI*2+ring*.35+jit(i,'a')*.5,r=[1.7,3.2,4.8][ring]+jit(i,'r')*1.2;return [center[0]+Math.cos(a)*r,center[1]+Math.sin(a)*r*.75];}; /* 줄 맞춘 원이 아니라 한데 엉킨 무리로: 각도·거리를 사람마다 흩뜨리고 간격을 좁힌다 */
 const targets=bench.map((id,i)=>({k:'party-'+id,id,...cAppearance(G.players[id]),name:G.players[id].name,cls:'df',position:'',u:{...u,glove:G.players[id].th==='좌'?'R':'L'},from:[dug[0]+(i%4-1.5)*1.1,dug[1]+(i%3)*1.4],pt:spot(i)}));
 onField.forEach((key,i)=>targets.push({k:key,id:+key.slice(1),pt:spot(bench.length+i)})); /* 그라운드에 있던 이긴 팀 선수도 함께 모인다 */
 if(!targets.length)return;cCap('끝내기! 선수들이 홈으로 달려 나옵니다','good',{tid:winner});cFx('끝내기','hr');sfx('cheer_big',winner===g.home?.96:.7,1,winner===g.home);
 for(const key of keys(losePre))Match3D.move(key,CDUG[loser],6500/cSpd()); /* 진 팀은 더그아웃으로 들어간다 */
 Match3D.celebrate(targets,2100/cSpd(),center);await cSleep(2100);Match3D.celebrateCheer(center);await cSleep(3600);cCap('');}
function cBenchParticipants(g,k,event){
 // A player listed as a reserve before first pitch may now be on a base,
 // hitting or playing defense. Never put a second copy in the dugout.
 const x=g.pbp[k],blocked=new Set([x[1],x[2],...cBefore(g,k).bases]);
 for(const f of cFielders(g,x[0],k))blocked.add(f.id);
 return (event.participants||[]).filter(p=>{
   if(p?.id==null||blocked.has(p.id))return false;
   blocked.add(p.id);return true;
 });
}
async function c3DBenchClear(g,k,event){const c=UI.cast,token=CT.tok;if(!c)return;if(event.kind==='eject'){cCap(event.why==='mgr'?`${event.name} 감독 퇴장 · 스트라이크 판정에 항의`:`${event.name} 퇴장 · 루킹 삼진 판정에 항의`,'bad');await cSleep(2200);if(token!==CT.tok)throw 'stop';return;}c.incident={k,index:event.pitch,pending:true};const targets=cBenchParticipants(g,k,event).map((p,i)=>{const side=p.team===g.home?1:-1;return {k:'bench-'+p.id,id:p.id,...cAppearance(G.players[p.id]||p),name:p.name,cls:'df',position:'벤치',u:{...cUni(g,p.team),glove:p.th==='좌'?'R':'L'},from:[50+side*10,82],pt:[45+(i%3)*5,80+Math.floor(i/3)*3]};});
 if(!c3DActive()){cCap(`${event.reason||'몸쪽 공 뒤 언쟁'} · 양 팀 벤치가 나와 선수들을 진정시킵니다`,'bad','neutral');await cSleep(2400);c.incident.pending=false;return;}
 Match3D.benchClear(targets,1800/cSpd());cSpeak(g,k,'bench-start',{},'bad');cFx('벤치 클리어링','bad');await cSleep(1800);Match3D.benchGather();cSpeak(g,k,'bench-talk');await cSleep(2200);Match3D.benchGather(true);Match3D.benchReturn(1800/cSpd());cSpeak(g,k,'bench-back');await cSleep(1800);if(token!==CT.tok)throw 'stop';c.incident.pending=false;const st=cBefore(g,k);Match3D.sync({targets:cTargets(g,k,st),board:c3DScore(g,k,st)});cPitchReset(g,k);cFx('');
}
