/* 3D presentation uses the same deterministic fielder as the existing commentary. */
function c3DScore(g,k,st,includeCurrent=false){const n=Math.min(g.pbp.length,k+(includeCurrent?1:0)),snap=castSnapshot(g,n,includeCurrent),x=g.pbp[k],pid=snap.finished?null:includeCurrent&&x?.[1]==='PC'?x[2]:cPit(g,k),bid=typeof x?.[1]==='number'?x[1]:snap.batter;return {intro:null,finished:snap.finished, /* 전광판을 새로 그리면(장면 이동·타석 결과) 타자 소개는 끝낸다 */xh:n>=g.pbp.length&&g.line&&Array.isArray(g.line.h)&&g.line.h.includes('X')?g.line.h.indexOf('X'):null, /* 끝난 경기 9회말 X(박스스코어와 같게, 검수 11-08) */away:tshort(g.away),home:tshort(g.home),sa:st.sa,sh:st.sh,half:st.half,inning:cHalfTxt(st.half),outs:Math.min(3,st.outs),innings:{a:snap.teams.a.innings,h:snap.teams.h.innings},hits:{a:snap.teams.a.stats.h,h:snap.teams.h.stats.h},errors:{a:snap.teams.a.stats.e,h:snap.teams.h.stats.e},batter:bid==null?'':pNmAny(bid,g),pitcher:pid==null?'':pNmAny(pid,g),batterLine:bid?cToday(g,n,bid,false):'',pitcherLine:pid?cToday(g,n,pid,true):'',b:0,s:0,pitch:null,playText:snap.finished?'경기 종료':includeCurrent?pbpCall(g,k).c:'경기 중계'};}
function c3DCrowdResult(g,k,b){
 const x=g.pbp[k],o=x[3],home=x[0]%2===1,late=x[0]>=12&&Math.abs(b.sh-b.sa)<=2,hit=['1B','2B','3B'].includes(o);
 if(o==='HR'||!x[6]&&!hit)return;
 const level=x[6]?(late?.92:.68):o==='1B'?.31:.55;
 Match3D.cheer(level,home,'result');sfx('cheer_hit',home?.35+level*.55:.20+level*.30);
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
async function cRunLegs(id,el,from,last,dur,o){ const c={el,from,to:last,leg:from,dur,legEnd:performance.now(),out:!!o.out,slid:false,done:false}; if(CRUN)CRUN.set(id,c);
 for(let i=from+1;i<=last;i++){ if(o.retired.has(id))return false; c.leg=i; c.legEnd=performance.now()+c.dur/cSpd(); cPlace(el,CPATH[i],c.dur); if(i===from+1&&CRUNB[last])cRunNeed(id,last,CRUNB[last],true);
  for(;;){ const left=c.legEnd-performance.now(); if(left<=1)break; if(i===o.slideAt&&!c.slid&&left<=900/cSpd()&&c.dur>1000&&typeof Match3D.slide==='function'){ c.slid=true; Match3D.slide('o'+id,CPATH[i],left,o.slideStyle); } await cSleep(Math.min(left*cSpd(),60)); if(o.retired.has(id))return false; } }
 c.done=true; return true; }
function cRunAt(id,base){ const c=CRUN&&CRUN.get(id); if(!c)return null; return c.legEnd+(base-c.leg)*c.dur/cSpd(); }
function cRunNeed(id,base,ballAt,apply,est){ const c=CRUN&&CRUN.get(id); if(!c&&est){ const want=ballAt-180; return est.at<=want?1:Math.max(0,(want-est.start)/Math.max(1,est.at-est.start)); } if(!c||c.done||c.slid||base>c.to||base<c.leg)return 1; const now=performance.now(), legReal=c.dur/cSpd(), frac=Math.max(0,(c.legEnd-now)/legReal), legs=frac+(base-c.leg); if(legs<=0)return 1;
 const cur=c.legEnd+(base-c.leg)*legReal; let want; if(c.out){ if(cur>=ballAt+200&&cur<=ballAt+600)return 1; if(cur<ballAt+200)return 1; want=ballAt+350; } /* 주자는 늦추지 않는다(사용자 11-16: 수비도 주자도 최선의 플레이). 아웃인데 주자가 빠르면 송구 쪽이 더 빨리 간다(c3DThrow의 by) */ else { if(cur<=ballAt-180)return 1; want=ballAt-180; } /* 아웃 주자도 공이 잡히고 0.2~0.6초 안에 들어온다: 야수가 공을 받아 놓고 오래 기다리지 않게(사용자 11-16) */ const raw=(want-now)/(legs*legReal); if(raw>=1)return 1; const f=Math.max(RUN_FIT_MIN,raw);
 if(apply){ c.dur*=f; c.legEnd=now+frac*c.dur/cSpd(); cPlace(c.el,CPATH[c.leg],frac*c.dur); } return raw; }
function cBaseOf(pt){ const B=[null,CBS[0],CBS[1],CBS[2],CHM]; for(let i=1;i<=4;i++)if(B[i]&&Math.hypot(B[i][0]-pt[0],B[i][1]-pt[1])<1.2)return i; return 0; } /* 공이 실제 베이스로 가는지(중계 위치로 가는 공은 아님) */
function cRunFitBase(toPt,ballAt){ const b=cBaseOf(toPt); if(!b||!CRUN)return; CRUNB[b]=ballAt; for(const [id,c] of CRUN)if(c.to===b&&!c.done)cRunNeed(id,b,ballAt,true); }
const RUN_FIT_MIN=.62, RUN_PLAN_MIN=.72; /* 이보다 더 빨리 뛰어야 하면 그 베이스로 던지지 않는다(중계·송구 포기) */
function c3DDpPat(g,k,f,spot){const p=pcDpPat(g,k);return {pivot:p.pivot,first:p.first,label:p.label};} /* 기록에 남은 첫 야수를 기준으로 같은 표준 경로를 쓴다 */
/* 하이라이트(사용자 11-17: 멋진 홈 보살·호수비는 멋지게). 리플레이 없이 그 순간 선수를 가까이 비추고, 금색 표시와 함성. 판정 타이밍은 바꾸지 않는다 */
function c3DHighlight(g,k,who,label,say){ if(!who)return; const x=g.pbp[k], defHome=x&&x[0]%2===0; if(typeof Match3D.hero==='function')Match3D.hero('d'+who.id,1500/cSpd()); cFx(label,'hl'); sfx('cheer_big',defHome?.9:.4); if(say)cSpeak(g,k,say[0],say[1]); }
async function c3DThrow(g,k,from,fromPt,toPos,toPt,phase,by,runFrom=null,scoop=false){
 const receiver=c3DFielder(g,k,toPos);if(!from||!receiver)return;
 const arm=G.players[from.id]?.r.arm??G.players[from.id]?.r.stf??50;let travel=FrontOfficeCore.throwTime(Match3D.distance(fromPt,toPt),arm);
 const cover=(Match3D.actorDistance('d'+receiver.id,toPt)??Match3D.distance(CFP[toPos],toPt))/8*1000;let wind=Math.max(220,Math.min(650,cover-travel+60)); /* 받을 선수를 오래 기다리며 공을 쥐고 있지 않게(사용자 피드백 11-07) */
 if(by){ const left=(by-performance.now())*cSpd()-120, f=left>0?Math.min(1,left/(wind+travel)):.2; if(f<1){ const s=Math.max(.6,f); /* 송구를 너무 압축하면 비현실적으로 빠른 공이 된다: 늦을 상황은 처리 시간을 미리 줄여 막는다(c3DHustle) */ wind=Math.round(wind*s); travel=Math.round(Math.max(120,travel*s)); } } /* by: 주자가 베이스에 닿는 시각. 아웃이면 공이 그보다 먼저(빠른 송구) */
 const ballAt=performance.now()+(wind+travel)/cSpd(); cRunFitBase(toPt,ballAt); if(globalThis.__FO3D_DEBUG&&CRUN){const b=cBaseOf(toPt);if(b)for(const [id,c] of CRUN)if(c.to===b&&!c.done)(globalThis.__runlog||(globalThis.__runlog=[])).push({k,base:b,out:c.out,diff:Math.round((cRunAt(id,b)-ballAt)*cSpd())});} /* 점검용: 계획상 주자 도착-공 도착(게임 ms, 음수=주자가 먼저) */
 const stand=toPos==='P'?toPt:c3DBeside(toPt,fromPt);
 Match3D.move('d'+receiver.id,stand,cover/cSpd());
 Match3D.throwing('d'+from.id,toPt,wind/cSpd(),runFrom);cSpeak(g,k,'throw',{fielder:c3DName(from),receiver:c3DName(receiver),relay:phase==='중계 플레이'});
 await cSleep(wind);sfx('pitch',.28,1.15);Match3D.receive('d'+receiver.id,toPos==='C'||scoop?'low':'stretch',travel/cSpd(),fromPt);
 if(scoop)castLater(()=>sfx('bounce',.24,1.12),travel*.82/cSpd());
 await cBall(fromPt,toPt,travel,false,scoop?'scoop':false);
 Match3D.caught('d'+receiver.id,phase);sfx('mitt',.5,1.1);
 cCap(`${POSK[toPos]||toPos} ${c3DName(receiver)} · ${phase}`,phase.includes('아웃')?'bad':'');
 return {receiver,travel,wind};
}

function c3DFieldingStyle(g,k,b,f,spot,arc,moves){
 const x=g.pbp[k],o=x[3],pos=f?.pos;
 if(!pos||UI.cast.errPos||UI.cast.infHit||o==='HR')return null;
 const start=cFieldStart(g,b,pos,true),metres=FrontOfficeCore.fieldMetres,fieldCoord=FrontOfficeCore.fieldCoord;
 const [sx,sz]=metres(start),[px,pz]=metres(spot),dx=px-sx,dz=pz-sz,d=Math.hypot(dx,dz);
 const middle=['SS','2B','3B'].includes(pos),outfield=['LF','CF','RF'].includes(pos);
 const canDive=o==='OUT'&&UI.cast.gb&&middle&&!gamePA(x).fc&&Math.abs(dx)>=2.2&&d>=2.8; /* owner 12-02: show diving stops more often (was 3.1 / 3.5 m) */
 const groundSlide=o==='DP'&&middle&&d>=2.6&&Math.abs(dx)>=1.6;
 const flySlide=o==='OUT'&&(arc||!UI.cast.gb)&&outfield&&(d>=7.5&&d<=34&&dz<-4||d>=14&&d<=42)&&!moves.some(m=>!m.out&&m.to!==m.from); /* owner 12-02: an outfielder with a long run (14 m+) in any direction finishes with a sliding/diving catch */ /* sliding/diving catches on shallow flies and liners in front of an outfielder (owner 12-02, was flies only, 10 m+) */
 if(o==='OUT'&&arc&&outfield&&Match3D.wallGap(spot)<=5&&!moves.some(m=>!m.out&&m.to!==m.from))return {wallCatch:true};
 if(o==='OUT'&&UI.cast.gb&&pos==='1B'&&!gamePA(x).fc&&Match3D.distance(spot,CBS[0])>=4&&c3DFielder(g,k,'P'))return {pitcherCover:true}; /* 1B leaves the bag on a grounder: the pitcher covers first (was 7 m) */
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
    return {key:'d'+a.id,pt:fieldCoord(lx+(bx-lx)*4/Math.max(4,leg),lz+(bz-lz)*4/Math.max(4,leg))};
   });
   return {landing,converging};
  }
 }
 return null;
}
/* Defensive coverage (owner 12-02 "각 수비가 커버 가고 최선의 메이저 플레이"): every fielder not making the play goes where a big-league defense sends him.
   Principles used (standard coverage charts): backups stand on the extension of the throw line behind the base; on throws home the cutoff is the 3B from left field and the 1B from center/right;
   the middle infielder away from the ball covers 2B on grounders; extra-base hits get a trailer behind the relay man; the pitcher backs up home or 3B on throws there;
   with the bases empty the catcher and right fielder back up 1B on infield grounders; outfielders back each other up; base owners return to their bags. Visual only: records are not touched */
function c3DCoverage(g,k,o){ try{ const {f,spot,chase,outPlay,airOut,path,relayPos,relayPt,base,moves,b,used}=o; if(!f||!spot)return; const OF=['LF','CF','RF'], busy=new Set([f.pos,...(used||[])]), sp=(o.isHR)?null:spot;
  const unit=(a,c)=>{ const dx=a[0]-c[0],dy=a[1]-c[1],l=Math.hypot(dx,dy)||1; return [dx/l,dy/l]; }, add=(p,u,d)=>[p[0]+u[0]*d,p[1]+u[1]*d];
  const behind=(bs,from,d)=>add(bs,unit(bs,from),d); /* backup on the throw line, past the base */
  const go=(pos,pt,lag=0)=>{ if(busy.has(pos)||!pt)return; const a=c3DFielder(g,k,pos); if(!a||a.id===f.id)return; busy.add(pos); const ms=Math.max(500,Match3D.distance(CFP[pos],pt)/7.5*1000); const run=()=>Match3D.move('d'+a.id,pt,ms/cSpd()); if(lag)castLater(run,lag/cSpd()); else run(); };
  const on=i=>!!(b&&b.bases&&b.bases[i]), home=moves&&moves.some(m=>m.to===4&&!m.out)||on(1)&&!outPlay, leftSide=(chase||spot)[0]<50;
  const ball=chase||spot;
  if(OF.includes(f.pos)&&!airOut&&!(o.arc)){ /* a grounder or liner through the infield: the nearest infielder still lays out for it (owner 12-02) */
    const seg=pt=>{ const ax=CHM[0],ay=CHM[1],bx=ball[0]-ax,by=ball[1]-ay,l2=bx*bx+by*by||1,t=Math.max(.15,Math.min(1,((pt[0]-ax)*bx+(pt[1]-ay)*by)/l2)); return [ax+bx*t,ay+by*t]; };
    let best=null; for(const p of ['3B','SS','2B','1B']){ if(busy.has(p))continue; const q=seg(CFP[p]), d=Math.hypot(q[0]-CFP[p][0],q[1]-CFP[p][1]), r=Math.hypot(q[0]-CHM[0],q[1]-CHM[1]); if(d<16&&r<46&&(!best||d<best.d))best={p,q,d}; }
    if(best){ const a=c3DFielder(g,k,best.p); if(a&&a.id!==f.id){ busy.add(best.p); const dv=add(best.q,unit(CFP[best.p],best.q),Math.min(1.6,best.d*.4)); castLater(()=>{ Match3D.move('d'+a.id,dv,Math.max(220,best.d*70)/cSpd()); castLater(()=>{ try{ Match3D.fieldSlide('d'+a.id,best.q,430/cSpd(),'dive'); }catch(e){} },Math.max(220,best.d*70)/cSpd()); },(o.reaction||140)/cSpd()); } } }
  if(OF.includes(f.pos)&&!airOut){ /* ball in the outfield */
    const homeThrow=!path&&(home||moves&&moves.some(m=>m.to===4&&m.out));
    const others=OF.filter(p=>p!==f.pos); for(const p of others){ const near=Math.abs(CFP[p][0]-ball[0])<Math.abs(CFP[others[0]===p?others[1]:others[0]][0]-ball[0]); go(p,near?add(ball,unit(ball,CHM),7):add(CFP[p],unit(CBS[1],CFP[p]),8),120); } /* nearest outfielder backs up the ball, the far one drifts toward the infield */
    if(path){ const relay=relayPos, trail=relay==='SS'?'2B':'SS'; go(trail,add(relayPt||CBS[1],unit(relayPt||CBS[1],ball),-6)); /* trailer behind the relay man */ go('1B',CBS[1].map((v,i)=>v*.5+CBS[0][i]*.5)); go('3B',CBS[2]); go('P',behind(base===CBS[1]?CBS[2]:CHM,ball,6),200); go('C',CHM); return; }
    if(homeThrow){ const cut=f.pos==='LF'?'3B':'1B', cutPt=CHM.map((v,i)=>v*.62+ball[i]*.38); go(cut,cutPt); go('P',behind(CHM,ball,7),150); go('C',CHM); if(cut==='3B'){ go('SS',CBS[2]); } else go('1B',cutPt); go(leftSide?'2B':'SS',CBS[1]); return; }
    go(relayPos==='SS'?'2B':'SS',CBS[1]); go('1B',CBS[0].map((v,i)=>v*.85+CBS[1][i]*.15)); go('3B',CBS[2]); go('C',CHM); go('P',on(0)||on(1)?behind(CBS[2],ball,7):add(CBS[1],unit(CBS[1],ball),-6),200); return; }
  if(OF.includes(f.pos)&&airOut){ /* fly out: bases owned, the nearest outfielder backs up, pitcher backs up home on a tag-up */
    const others=OF.filter(p=>p!==f.pos); go(others.sort((a,c)=>Math.hypot(CFP[a][0]-spot[0],CFP[a][1]-spot[1])-Math.hypot(CFP[c][0]-spot[0],CFP[c][1]-spot[1]))[0],add(spot,unit(spot,CHM),6),100);
    go('2B',CBS[1].map((v,i)=>v*.8+spot[i]*.2)); go('1B',CBS[0]); go('3B',CBS[2]); if(on(2))go('P',behind(CHM,spot,7),300); else if(on(1))go('P',behind(CBS[2],spot,7),300); return; }
  if(!OF.includes(f.pos)&&!airOut){ /* infield ground ball: throw to first unless records say otherwise */
    const empty=!on(0)&&!on(1)&&!on(2); if(empty||!on(2)){ go('C',behind(CBS[0],spot,5)); } go('RF',behind(CBS[0],spot,12),100); go('CF',add(CBS[1],unit(CBS[1],CHM),-10),100); go('LF',behind(CBS[2],CBS[0],10),100);
    if(f.pos!=='3B')go('3B',CBS[2]); if(!busy.has('SS')&&!busy.has('2B')){ go(leftSide?'2B':'SS',CBS[1]); } return; }
  /* infield fly / liner out: everyone holds their bag */
  for(const [p,pt] of [['1B',CBS[0]],['3B',CBS[2]]])go(p,pt); go(leftSide?'2B':'SS',CBS[1]);
 }catch(e){} }

async function c3DContact(g,k,{x,b,spot,arc,opos,bat,after,moves,bTo}){
 let fieldReaction;
 const fact=gamePA(x),outTarget=cOutTarget(g,k),o=x[3],outPlay=['OUT','DP','SAC'].includes(o),isHR=o==='HR',_inP=outPlay&&typeof Match3D!=='undefined'&&typeof Match3D.inPark==='function'?(spot=Match3D.inPark(spot)):0, /* owner 11-30: outs are caught inside the wall */fielders=cFielders(g,x[0],k).concat([{id:cPit(g,k),pos:'P'}]);let f=opos?c3DFielder(g,k,opos):null;
 /* cafe 11-30 (으힝이): a ground ball that died beside the mound was fielded late by the 2B/SS (the recorded fielder) or even by an outfielder (hits picked only outfielders) while the pitcher watched.
    Recorded infielder: the ball now rolls into his zone instead of stopping by the pitcher. Hit without a recorded fielder: if the ball stops in the infield next to a fielder, the nearest one fields it. */
 const air0=outPlay&&!UI.cast.gb&&!['DP','SAC'].includes(o);
 if(f&&!cPhIfh(x,fact)&&!air0&&!isHR&&!['P','C'].includes(f.pos)&&CFP[f.pos]&&cDist(spot,CFP.P)<8&&cDist(spot,CFP[f.pos])>12){ const tp=CFP[f.pos]; spot=[spot[0]+(tp[0]-spot[0])*.65,spot[1]+(tp[1]-spot[1])*.65]; }
 if(!f&&!outPlay&&!isHR){ const nf=fielders.filter(a=>CFP[a.pos]).reduce((best,a)=>!best||cDist(CFP[a.pos],spot)<cDist(CFP[best.pos],spot)?a:best,null); if(nf&&['P','1B','2B','SS','3B'].includes(nf.pos)&&cDist(CFP[nf.pos],spot)<9)f=nf; }
 if(!f){const of=!outPlay&&!isHR?fielders.filter(a=>['LF','CF','RF'].includes(a.pos)):[],pool=of.length?of:fielders; /* 내야를 빠져나간 안타는 외야수가 달려 나와 잡는다. 예전에는 타구 자리에 가장 가까운 야수를 골라, 내야수가 외야로 물러나 잡는 일이 있었다(사용자 11-13) */f=pool.reduce((best,a)=>!best||cDist(CFP[a.pos],spot)<cDist(CFP[best.pos],spot)?a:best,null);}
 const fieldStyle=c3DFieldingStyle(g,k,b,f,spot,arc,moves);
 const airOut=outPlay&&!UI.cast.errPos&&!UI.cast.gb&&!['DP','SAC'].includes(o),timing=FrontOfficeCore.contactTiming({distance:Match3D.distance(CHM,spot),fieldDistance:f?Match3D.actorDistance('d'+f.id,spot)??Match3D.distance(CFP[f.pos],spot):0,speed:G.players[f?.id]?.r.spd??50,arc,airOut,homer:isHR}),retired=new Set(); /* 뛰는 거리는 기본 자리가 아니라 수비 위치를 옮겨 서 있던 자리에서 잰다 */
 if(fieldStyle?.slide==='fly')timing.flight=Math.max(timing.flight,timing.reaction+timing.run+fieldStyle.ms*.65);
 if(fieldStyle?.wallCatch)timing.flight=Math.max(timing.flight,timing.reaction+timing.run+480);
 if(airOut&&arc&&f&&['P','1B','2B','3B','SS'].includes(f.pos)){timing.flight=Math.max(timing.flight,2800);timing.catchAt=Math.max(timing.flight,timing.reaction+timing.run)+timing.pickup;} /* 내야 뜬공은 높이 뜬 만큼 오래 떠 있는다(사용자 11-19: 낮고 빠른 공을 물러나며 잡는 것처럼 보였다) */
 const tOut=o!=='DP'?moves.find(m=>m.out):null; if(((outPlay&&!airOut&&o!=='DP'&&f&&f.pos!=='1B')||tOut)&&!UI.cast.errPos&&f&&!isHR){ const armF0=G.players[f.id]?.r.arm??50, tgt=tOut?CPATH[tOut.to]:CBS[0], est=Math.max(timing.flight,timing.reaction+timing.run)+timing.pickup+220+FrontOfficeCore.throwTime(Match3D.distance(spot,tgt),armF0), bat1=tOut?(tOut.to-tOut.from)*c3DRunTime(tOut.id):620+c3DRunTime(x[1]), need=bat1-150; if(est>need){ const over=est-need, cut=Math.min(over,Math.round(timing.run*.55)+120); const r=Math.min(timing.run,Math.round(cut*timing.run/(timing.run+120||1))); timing.run-=r; timing.pickup=Math.max(120,timing.pickup-(cut-r)); timing.catchAt=Math.max(timing.flight,timing.reaction+timing.run)+timing.pickup; } } /* 기록이 땅볼 아웃이면 야수가 더 빨리 대시해 잡는다(사용자 11-16: 수비도 주자도 최선의 플레이). 주자를 늦추지 않는다 */
 // 외야 장타: 공이 펜스·잔디에 맞고 멈춘 곳까지 외야수가 가서 줍고, 중계를 거쳐 타자 주자가 가는 베이스로 던진다.
 const path=['2B','3B'].includes(o)&&['LF','CF','RF'].includes(f?.pos)?Match3D.carom(spot,o):null,chase=path?path.roll:spot,relayPos=path?(chase[0]<50?'SS':'2B'):f?.pos==='LF'?'SS':'2B',base=o==='3B'?CBS[2]:CBS[1],basePos=o==='3B'?'3B':relayPos==='SS'?'2B':'SS',relayPt=path?base.map((v,i)=>v*.62+chase[i]*.38):spot.map((v,i)=>CBS[1][i]*.72+v*.28),run0=path?Math.round(Match3D.distance(CFP[f.pos],chase)/7.2*1000):timing.run;
 /* 장타 시간 맞추기: 외야수가 갭·선상까지 뛰어가 펜스에 맞고 구르는 공을 쫓는 시간만큼 걸린다. 기록상 2루타·3루타인데 공이 주자보다 먼저 들어오면, 공이 더 굴러가 쫓는 시간이 길어진 것으로 그린다(중계는 멈추지 않는다, 사용자 피드백 11-08) */
 let run=run0,extra=0,chase2=chase; if(path&&!outPlay&&!moves.some(m=>m.out)&&f.pos!==relayPos){ const arm=id=>G.players[id]?.r.arm??50, rl=c3DFielder(g,k,relayPos), est=timing.reaction+Math.max(run0,timing.flight-timing.reaction)+timing.pickup+440+FrontOfficeCore.throwTime(Match3D.distance(chase,relayPt),arm(f.id))+FrontOfficeCore.throwTime(Match3D.distance(relayPt,base),arm(rl?.id)), need=620+(o==='3B'?3:2)*c3DRunTime(x[1]); if(est<need-100){ extra=Math.min(2500,need-100-est); run=run0+extra; /* 공이 펜스를 타고 선상·갭 쪽으로 더 굴러가 외야수가 그만큼 더 쫓는다(같은 속도로 계속 뜀) */
   const dx=chase[0]-CHM[0], dy=CHM[1]-chase[1], th=Math.atan2(dx,dy)*180/Math.PI, r=Math.hypot(dx,dy), mpu=Match3D.distance(CHM,[50,17])/72, dir=(th>=0?1:-1)*(Math.abs(th)>36?-1:1), th2=Math.max(-44,Math.min(44,th+dir*(extra/1000*7.2/mpu/r)*180/Math.PI)); chase2=cPolar(th2,r); } }
 const relayPt2=path?base.map((v,i)=>v*.62+chase2[i]*.38):relayPt;
 /* 외야수가 늘 중계에게 던지지는 않는다(사용자 11-13): 가깝거나 어깨가 좋으면 베이스로 바로 던진다. 같은 타석은 늘 같은 선택(타석 번호로 고른다). 기록은 그대로 */
 const lead3=!outPlay&&!path?moves.find(m=>!m.out&&m.to===3&&m.from<3):null,armF=G.players[f?.id]?.r.arm??50;
 const tPlan=path&&f&&typeof pcThrowPlan==='function'?pcThrowPlan(g,k):null,tUse=!!(tPlan&&tPlan.pos===f.pos); /* 12-07b: relay or direct throw from the record, the same call the commentary reads */
 const direct=!!f&&!isHR&&!outPlay&&!UI.cast.errPos&&['LF','CF','RF'].includes(f.pos)&&!moves.some(m=>m.out)&&(tUse?!tPlan.relay:(typeof pcH==='function'?pcH(g,k,'direct'):1)<(path?(Match3D.distance(chase2,base)<60?.3:.1):.5)+(armF-50)*.006);
 const directPos=path?basePos:lead3?'3B':basePos,directPt=path?base:lead3?CBS[2]:CBS[1];
 const firstReceiver=f?.pos==='1B'?'P':'1B';
 const cover=(pos,target)=>{target=c3DBeside(target,chase2);const receiver=c3DFielder(g,k,pos);if(receiver&&receiver.id!==f?.id)Match3D.move('d'+receiver.id,target,Match3D.distance(CFP[pos],target)/8.5*1000/cSpd());};
 if(f&&!isHR){if(outPlay){if(fieldStyle?.pitcherCover)cover('P',CBS[0]);else if(outTarget)cover(outTarget.pos,outTarget.point);if(o==='DP'){const dp=c3DDpPat(g,k,f,spot);if(dp.pivot)cover(dp.pivot,CBS[1]);if(dp.first!==f.pos)cover(dp.first,CBS[0]);}}else{const thrownOut=moves.find(m=>m.out);if(thrownOut)cover(['','1B','2B','3B','C'][thrownOut.to],CPATH[thrownOut.to]);else if(UI.cast.infHit)cover(firstReceiver,CBS[0]);else{if(direct)cover(directPos,directPt);else cover(relayPos,relayPt2);if(path)cover(basePos,base);}}}

 if(!isHR)c3DCoverage(g,k,{arc,reaction:timing.reaction,f,spot,chase:chase2,outPlay,airOut,path,relayPos,relayPt:relayPt2,base,moves,b,isHR,used:[['LF','CF','RF'].includes(f?.pos)?relayPos:null,fieldStyle?.pitcherCover?'P':null,outTarget?.pos,...(fieldStyle?.converging||[]).map(c=>c.pos)].filter(Boolean)});
 const retire=id=>{retired.add(id);document.querySelector(`#cs-stage .cc[data-k="o${id}"]`)?.classList.add('gone');if(typeof Match3D.leave==='function')Match3D.leave('o'+id,3200/cSpd());else Match3D.hide('o'+id);}; /* 아웃된 주자는 사라지지 않고 뛰어 나간다 */
 const t0=performance.now(), arrive=(id,legs,start)=>{const c=CRUN&&CRUN.get(id);return c?cRunAt(id,c.from+legs):t0+(start||0)+legs*c3DRunTime(id)/cSpd();};CRUN=new Map();CRUNB={}; /* 아웃 판정: 주자는 끝까지 전력으로 뛰고, 송구가 그보다 먼저 도착하게 맞춘다(사용자 피드백 11-07) */
 const homeGo=(typeof pcH==='function'?pcH(g,k,'hometry'):0)<.3; /* 홈 송구(사용자 11-16): 득점 안타마다 홈으로 던지면 늘 세이프만 보게 된다. 기록상 홈 아웃은 득점 25번에 1번 꼴이라, 세이프 득점에서는 열에 셋만 홈 승부로 그리고 나머지는 중계로 돌린다. 기록상 홈 아웃은 그대로 홈 승부 */
 const slideHome=new Set();if(!isHR&&f&&['LF','CF','RF'].includes(f.pos)&&!path&&!UI.cast.errPos){const out4=moves.find(m=>m.out&&m.to===4);if(out4)slideHome.add(out4.id);else if(homeGo&&!outPlay&&!moves.some(m=>m.out))for(const r of (Array.isArray(x[14])?x[14]:[]))if(r.to===4&&r.result!=='out'&&moves.some(m=>m.id===r.id&&m.score)){slideHome.add(r.id);break;}} /* 홈 승부(송구가 오는 주자)는 슬라이딩으로 들어온다 */
 if(slideHome.size&&typeof Match3D.brace==='function'){const c=c3DFielder(g,k,'C');if(c)castLater(()=>Match3D.brace('d'+c.id,spot),1100/cSpd());} /* 포수는 송구가 오기 전에 홈에서 낮은 자세로 기다린다 */
 const tagOut=f&&!isHR&&(!outPlay||UI.cast.errPos||fact.fc)?moves.find(m=>m.out):null; /* 송구로 잡히는 주자: 도착하자마자 물러나면 포수·야수가 태그하기 전에 주자가 지나가 버린다(사용자 11-16). 태그 뒤에 물러난다 */
 const sacHome=airOut&&fact.sf&&moves.find(m=>m.from===3&&m.score&&!m.out);
 let launchTag;
 const tagGate=sacHome&&new Promise(resolve=>{launchTag=resolve;});
 const runners=Promise.all(moves.map(async m=>{const el=document.querySelector(`#cs-stage .cc[data-k="o${m.id}"]`);if(!el)return;if(m===sacHome)await tagGate;const ok=await cRunLegs(m.id,el,m.from,Math.min(4,isHR?m.from+1:m.to),isHR?1500:c3DRunTime(m.id),{out:m.out,slideAt:slideHome.has(m.id)?4:m.out&&m.to<4?m.to:0,slideStyle:pcH(g,k,'runner-slide'+m.id)<.36?'head':false,retired});if(!ok||retired.has(m.id))return;if(m.score||m.out&&m!==tagOut)retire(m.id);}));
 runners.catch(()=>{});
 const batter=(async()=>{await cSleep(isHR?430:620);if(!bat)return;const follow=Match3D.swingFollowRemainingMs()*cSpd();if(follow>0)await cSleep(follow);if(isHR){Match3D.batFlip(bat.dataset.k,1000/cSpd());await cSleep(540);} /* 빠던: 화면이 타구로 넘어가기 전에 다 보이도록 조금 일찍 던진다(사용자 11-13) */const target=isHR?2:bTo>0?Math.min(4,bTo):1; /* 홈런은 2루까지만 돌고 넘긴다(사용자 요청 11-07) */const slideAt=target===3&&o==='3B'||target===2&&o==='2B'&&path&&pcH(g,k,'double-slide')<.36?target:0;if(!await cRunLegs(x[1],bat,0,target,isHR?1500:c3DRunTime(x[1]),{out:!isHR&&!after.includes(x[1])&&!(bTo>=4),slideAt,slideStyle:target===2?'hook_left':pcH(g,k,'triple-slide')<.46?'head':'hook_right',retired}))return;if(slideAt&&after.includes(x[1]))Match3D.move('o'+x[1],CPATH[slideAt],0);if(!retired.has(x[1])&&(bTo>=4||isHR))retire(x[1]);})();
 batter.catch(()=>{});
 const leap=fieldStyle?.wallCatch?'wall':!!(airOut&&!arc&&f&&pcH(g,k,'leap')<.45); /* 직선타 아웃 열에 셋은 뛰어올라 잡는다(기록은 그대로, 보이는 동작만) */
 sfx('crack',1,1);Match3D.batted(o,(isHR?1500:650)/cSpd(),leap); /* 홈런은 타석 화면을 1.5초 잡아 빠던을 보여 준 뒤 타구로 넘어간다 */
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
 if(deep||isHR){Match3D.cheer(.22,homeBat,'anticipate');sfx('ooh',.46);} /* 깊은 뜬공: 관중이 기대했다가 잡히면 아쉬워한다(녹음 한 덩어리) */
 if(f&&!isHR){
  cSpeak(g,k,'flight',{fielder:`${POSK[f.pos]||f.pos} ${c3DName(f)}`,arc,ground:!!UI.cast.gb});
  await cSleep(timing.reaction);Match3D.focus('d'+f.id,'타구 추적');const charge=UI.cast.infHit||short?Math.max(run0,timing.flight+rollWait-timing.reaction-120):run0; /* 내야 안타·외야 앞 안타: 야수가 먼저 가서 서서 기다리면 바로 잡을 수 있는 공을 일부러 흘려보낸 것처럼 보인다(사용자 11-16). 굴러오는 공에 맞춰 달려 들어온다 */if(slideAt)Match3D.move('d'+f.id,fieldStyle.approach,(slideAt-timing.reaction)/cSpd());
  else Match3D.move('d'+f.id,chase,charge/cSpd());
  for(const backup of fieldStyle?.converging||[])Match3D.move(backup.key,backup.pt,(timing.flight-timing.reaction+130)/cSpd());
  if(extra)castLater(()=>Match3D.move('d'+f.id,chase2,extra/cSpd()),run0/cSpd());
  if(!outPlay){await ball;sfx('bounce',.5,.92+matchFxRandom()*.16);const landing=Match3D.landed(true);cCap(fieldStyle?.landing?'세 야수가 달려왔지만 그 사이에 떨어집니다!':UI.cast.infHit?'느린 땅볼 · 1루 승부':landing,'good');if(fieldStyle?.landing)cFx('사이에 떨어지는 안타','hit');if(path){const rollMs=Math.max(600,timing.reaction+run0-timing.flight);Match3D.roll(chase,rollMs/cSpd());await cSleep(rollMs);if(extra){Match3D.roll(chase2,extra/cSpd());await cSleep(extra);}}else{const wait=short?rollWait:Math.max(0,timing.reaction+timing.run-timing.flight);if(short)Match3D.roll(spot,wait/cSpd());await cSleep(wait);}Match3D.receive('d'+f.id,'ground',timing.pickup/cSpd(),CHM);if(!UI.cast.errPos)castLater(()=>sfx('mitt',.4,1.1),timing.pickup*.45/cSpd());await cSleep(timing.pickup);} /* 포구 소리는 글러브에 공이 들어가는 때(줍는 동작 중간)에 */
  else if(slideAt){
   await cSleep(slideAt-timing.reaction);
   if(!Match3D.fieldSlide('d'+f.id,spot,fieldStyle.ms/cSpd(),fieldStyle.slide))Match3D.move('d'+f.id,spot,fieldStyle.ms/cSpd());
   await Promise.all([ball,cSleep(fieldStyle.ms)]);
   sfx('mitt',.55,1.05);
  }
  else {const lead=airOut?(leap?480:180):timing.pickup;await cSleep(Math.max(0,Math.max(timing.reaction+timing.run,timing.flight-lead)-timing.reaction));Match3D.receive('d'+f.id,airOut?(arc?'fly':'line'):'ground',lead/cSpd(),CHM);await ball;if(!UI.cast.errPos)sfx('mitt',.45,1.05);if(!airOut)await cSleep(timing.pickup);} /* 아웃 타구: 공이 글러브에 닿는 순간 소리 */
  const recovery=UI.cast.errPos?await c3DError(g,k,f,spot):null;
  if(!UI.cast.errPos)Match3D.caught('d'+f.id,airOut?'포구 · 아웃':'포구');
  if(sacHome){
   Match3D.trackRunner('o'+sacHome.id);
   cCap('포구 확인 · 3루 주자 태그업!','good');
   launchTag();
  }
  if(outPlay&&!UI.cast.errPos){
   if(outTarget&&outTarget.id!==x[1]){const label=outTarget.base===4?'홈 포스아웃':`${outTarget.base}루 포스아웃`,m=moves.find(m=>m.id===outTarget.id);
    if(f.pos===outTarget.pos){const run=Math.max(250,Match3D.distance(spot,outTarget.point)/7*1000);Match3D.move('d'+f.id,outTarget.point,run/cSpd());await cSleep(run);Match3D.focus('d'+f.id,label);cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)}, ${label}`,'bad');}
    else await c3DThrow(g,k,f,spot,outTarget.pos,outTarget.point,label,m?arrive(m.id,m.to-m.from):0);
    retire(outTarget.id);cFx(label,'out');}
   else if(fact.fc){cCap('선행 주자 포스아웃 · 타자 1루 진루','bad');cFx('야수선택','out');}
   else if(airOut){if((deep||leap||slideAt)&&!moves.some(m=>!m.out&&m.to!==m.from))fieldReaction=['d'+f.id,'fielder_show_glove',CHM];if(deep||leap){Match3D.cheer(leap?.72:.52,!homeBat,'defense');sfx('cheer_hit',homeBat?.35:.67);}cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)} 포구 · 아웃`,'bad');if(fieldStyle?.wallCatch)c3DHighlight(g,k,f,'펜스 앞 점프 캐치!',null);else if(slideAt)c3DHighlight(g,k,f,'슬라이딩 캐치!',null);else if(leap)c3DHighlight(g,k,f,'호수비!',['leap',{fielder:`${POSK[f.pos]||f.pos} ${c3DName(f)}`}]);else cFx('아웃','out');if(sacHome){await runners;cFx('태그업 득점','run');}}
   else if(o==='DP'){const dp=c3DDpPat(g,k,f,spot),fm=moves.find(m=>m.out);let piv=null;if(dp.pivot){await c3DThrow(g,k,f,spot,dp.pivot,CBS[1],'포스 아웃',fm?arrive(fm.id,fm.to-fm.from):0);piv=c3DFielder(g,k,dp.pivot);}else{const run=Math.max(250,Match3D.distance(spot,CBS[1])/7*1000);Match3D.move('d'+f.id,CBS[1],run/cSpd());await cSleep(run);Match3D.focus('d'+f.id,'2루 직접 터치');cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)}, 직접 2루를 밟고`);piv=f;}for(const m of moves)if(m.out)retire(m.id);const first=await c3DThrow(g,k,piv,CBS[1],dp.first,CBS[0],'병살 · 아웃',arrive(x[1],1,620));if(first&&(fieldStyle?.slide||x[4]===3&&Math.abs(x[8]-x[7])<=2))fieldReaction=['d'+first.receiver.id,'fielder_double_play',CFP.P];cFx(fieldStyle?.slide?'슬라이딩 병살!':(dp.label?dp.label+' ':'')+'병살','bad');if(x[0]%2===1)sfx('sigh',.6); /* 홈 팀 병살: 관중 탄식 */}
   else if(fieldStyle?.pitcherCover){
    const distance=Match3D.actorDistance('d'+cPit(g,k),CBS[0])??0;
    if(distance>7)await cSleep(distance/8.5*1000-720);
    await c3DThrow(g,k,f,spot,'P',CBS[0],'투수 베이스 커버 · 아웃',arrive(x[1],1,620));
    cFx('3-1 베이스 커버','out');
   }
   else if(f.pos==='1B'){const cover=Math.min(Math.max(180,Match3D.distance(spot,CBS[0])/7*1000),Math.max(150,(arrive(x[1],1,620)-performance.now())*cSpd()-120));Match3D.move('d'+f.id,CBS[0],cover/cSpd());await cSleep(cover);Match3D.focus('d'+f.id,'베이스 터치 · 아웃');cCap(`1루수 ${c3DName(f)} 직접 베이스 터치 · 아웃`,'bad');cFx('아웃','out');}
   else {
    await c3DThrow(g,k,f,spot,'1B',CBS[0],'아웃',arrive(x[1],1,620),fieldStyle?.reverse,fieldStyle?.scoop);
    if(fieldStyle?.slide==='dive')cFx('다이빙 스톱!', 'hl');
    else if(fieldStyle?.reverse)cFx('역방향 러닝 스로!','hl');
    else if(fieldStyle?.scoop)cFx('1루수 스쿱!','hl');
   }
   if(!after.includes(x[1])&&bat)retire(x[1]);
  }else{
   const thrownOut=moves.find(m=>m.out);
   if(recovery&&!thrownOut)await c3DRecoveryThrow(g,k,recovery,after);
   const homeTry=homeGo&&!thrownOut&&!path&&!UI.cast.errPos&&f&&['LF','CF','RF'].includes(f.pos)?(Array.isArray(x[14])?x[14]:[]).find(r=>r.to===4&&r.result!=='out'&&moves.some(m=>m.id===r.id&&m.score)):null;
   if(thrownOut){const pos=['','1B','2B','3B','C'][thrownOut.to];let src=recovery?.fielder||f,srcPt=recovery?.spot||spot;if(!recovery&&thrownOut.to===4&&['LF','CF','RF'].includes(f.pos)&&f.pos!==relayPos&&moves.some(m=>m.score&&!m.out)){const r=await c3DThrow(g,k,f,spot,relayPos,relayPt2,'중계 플레이');if(r){src=r.receiver;srcPt=relayPt2;const scoreAt=Math.max(0,...moves.filter(m=>m.score&&!m.out).map(m=>arrive(m.id,4-m.from))),tr=FrontOfficeCore.throwTime(Match3D.distance(relayPt2,CHM),G.players[src.id]?.r.arm??50),w=(scoreAt-performance.now())*cSpd()+700-(tr+450);if(w>0){Match3D.trackRunner('o'+x[1]);await cSleep(Math.min(w,1800));}}} /* 중계 선수는 앞 주자가 들어오는 것을 보고 뒤 주자를 잡으러 홈으로 던진다 */ /* 앞서 득점하는 주자가 있으면 중계를 거쳐 홈으로: 외야에서 바로 던지면 공이 먼저 와서 포수가 공을 든 채 득점 주자를 지켜보게 된다(사용자 11-16) */const thrown=await c3DThrow(g,k,src,srcPt,pos,CPATH[thrownOut.to],'포구',arrive(thrownOut.id,thrownOut.to-thrownOut.from));await runners;if(thrown){Match3D.tag('d'+thrown.receiver.id,CPATH[Math.max(0,thrownOut.to-1)],240/cSpd());await cSleep(240);if(thrownOut.to===4)fieldReaction=['d'+thrown.receiver.id,'catcher_show_tag',CFP.P];Match3D.focus('d'+thrown.receiver.id,thrownOut.to===4?'홈 태그 아웃':'주루 아웃');if(['LF','CF','RF'].includes(f.pos))c3DHighlight(g,k,thrown.receiver,thrownOut.to===4?'홈 보살!':'보살!',['assist',{home:thrownOut.to===4,fielder:`${POSK[f.pos]||f.pos} ${c3DName(f)}`}]);}retire(thrownOut.id);}
   else if(homeTry){ /* 홈 승부(사용자 11-13): 기록에 '홈으로 뛰어 세이프'가 있는 안타는 외야수가 홈으로 던지고, 공이 주자보다 조금 늦게 들어온다. 주심이 세이프를 선언한다 */
    const arm=G.players[f.id]?.r.arm??50,travel=FrontOfficeCore.throwTime(Match3D.distance(chase2,CHM),arm),need=cRunNeed(homeTry.id,4,performance.now()+(travel+450)/cSpd(),false,{at:arrive(homeTry.id,4-homeTry.from),start:t0});
    if(need<RUN_PLAN_MIN){ if(f.pos!==relayPos)await c3DThrow(g,k,f,chase2,relayPos,relayPt2,'중계 플레이'); Match3D.trackRunner('o'+x[1]); } /* 홈에서 잡을 수 있는 공을 들고 기다리면 일부러 늦게 던지는 것처럼 보인다(사용자 11-16): 그럴 때는 홈을 포기하고 중계로 */
    else{ const thrown=await c3DThrow(g,k,f,chase2,'C',CHM,'홈 송구');if(thrown){Match3D.focus('d'+thrown.receiver.id,'홈 · 세이프');cCap(`홈 송구 · ${G.players[homeTry.id]?.name||'주자'} 세이프`,'good');}Match3D.trackRunner('o'+x[1]);}}
   else if(UI.cast.infHit){ /* 내야 안타: 송구가 타자 주자보다 조금 늦게 1루에 닿는다(기록은 안타) */
    const thrown=await c3DThrow(g,k,f,spot,firstReceiver,CBS[0],'1루 송구');
    if(thrown)Match3D.focus('d'+thrown.receiver.id,'1루 · 세이프');
    umpCall('세이프');cCap(`${G.players[x[1]]?.name||'타자'} 1루 세이프 · ${fact.bunt==='hit'?'번트 안타':'내야 안타'}`,'good');}
   else if(direct){ /* 베이스로 바로 던진다. 뛰는 주자가 있으면 공이 주자보다 조금 늦게 닿게 맞춘다(기록은 세이프) */
    const at=path?arrive(x[1],o==='3B'?3:2,620):lead3?arrive(lead3.id,3-lead3.from):0;let late=false;if(at){const travel=FrontOfficeCore.throwTime(Match3D.distance(chase2,directPt),armF),rid=path?x[1]:lead3.id,need=cRunNeed(rid,path?(o==='3B'?3:2):3,performance.now()+(travel+450)/cSpd(),false,{at,start:path?t0+620/cSpd():t0});if(need<RUN_PLAN_MIN)late=true;}
    if(late&&!tUse&&f.pos!==relayPos)await c3DThrow(g,k,f,chase2,relayPos,relayPt2,'중계 플레이'); else await c3DThrow(g,k,f,chase2,directPos,directPt,directPos==='3B'?'3루 직접 송구':'2루 직접 송구');Match3D.trackRunner('o'+x[1]);} /* 바로 던지면 잡을 상황이면 들고 기다리지 않고 중계로(사용자 11-16) */
   else {if(f.pos!==relayPos&&!UI.cast.errPos){const relay=await c3DThrow(g,k,f,chase2,relayPos,relayPt2,'중계 플레이');if(path&&relay){const rArm=G.players[relay.receiver.id]?.r.arm??50,bAt=performance.now()+(220+FrontOfficeCore.throwTime(Match3D.distance(relayPt2,base),rArm))/cSpd();if(cRunNeed(x[1],o==='3B'?3:2,bAt,false)>=RUN_PLAN_MIN)await c3DThrow(g,k,relay.receiver,relayPt2,basePos,base,o==='3B'?'3루 송구':'2루 송구');else Match3D.trackRunner('o'+x[1]);} /* 주자가 이미 들어오는 중이면 중계 선수는 베이스로 던지지 않고 공을 든다(실제 중계 플레이) */ /* 중계 선수는 받자마자 멈추지 않고 베이스로 던진다. 커버 야수는 타구 직후부터 베이스로 가 먼저 서 있다. 공이 주자보다 늦는 것은 외야수가 갭·선상까지 뛰어가 줍는 시간 때문(사용자 피드백 11-08) */}Match3D.trackRunner('o'+x[1]);}
   cFx((o==='OUT'?'실책 출루':UI.cast.infHit?(fact.bunt==='hit'?'번트 안타':'내야 안타'):OUTK[o]||'안타')+(thrownOut?' · 주루 아웃':''),'hit');
  }
 }else{await ball;const landing=Match3D.landed();if(x[0]>=10&&(Math.abs(b.sh-b.sa)<=1||Math.abs(x[8]-x[7])<=2))fieldReaction=['d'+x[2],'pitcher_homer_look',spot];cSpeak(g,k,'homer',{landing},'hr');cFlash();cFireworks();cFx(x[6]===4?'만루 홈런':x[6]>1?x[6]+'점 홈런':'홈런','hr');Match3D.cheer(.98,homeBat,'homer');sfx('cheer_big',homeBat?.92:.53);}
 await Promise.all([runners,batter]);if(!outPlay||UI.cast.errPos){const confirmed=Match3D.confirmLanding();if(confirmed){cCap(confirmed+' · 세이프','good');}}
 return fieldReaction;
}

/* Warm only model bytes on an explicit match-view intent; no WebGL work in menus. */
for(const event of ['pointerover','focusin'])document.addEventListener(event,e=>{if(e.target.closest?.('[data-a="cast"]')&&typeof Match3D!=='undefined')Match3D.prefetch().catch(()=>{});},{passive:true});

/* A recorded steal drives the animation; timing never changes the recorded safe/out result. */
/* 수비 실책 장면(사용자 11-08): 내야 땅볼은 포구 실책(공이 글러브를 맞고 튀어 다시 줍는다) 또는 1루 악송구(공이 1루수를 지나 파울 지역으로 구른다), 뜬공은 낙구.
   같은 타석은 늘 같은 장면(타석 번호로 고른다) */
/* 실책 연출(사용자 11-17: 수비 실책도 다양하게). 기록(실책 출루)은 그대로, 장면만 타구·포지션에 맞게 여러 가지 중 하나(경기·장면마다 고정) */
const ERR_K={legs:'가랑이 사이로 빠뜨림',hop:'불규칙 바운드',bobble:'포구 실책',juggle:'공을 더듬어 송구가 늦음',throw1:'1루 악송구',drop:'낙구',pastOF:'외야수 뒤로 빠뜨림',ofDrop:'포구 실책'};
function c3DErrKind(g,k,f){ const inf=['P','C','1B','2B','3B','SS'].includes(f.pos), gb=!!UI.cast.gb, r=pcH(g,k,'errk'); if(gb&&inf){ const L=f.pos==='1B'?['legs','hop','bobble']:['throw1','throw1','legs','hop','bobble','juggle']; return L[Math.floor(r*L.length)]; } if(!inf&&gb)return r<.6?'pastOF':'ofDrop'; return 'drop'; }
async function c3DRecoverBall(f,spot,from,run){
 if(!f)return null;
 const key='d'+f.id,pickup=290;
 Match3D.move(key,spot,run/cSpd());
 await cSleep(run);
 Match3D.receive(key,'ground',pickup/cSpd(),from);
 await cSleep(pickup);
 Match3D.caught(key,'공을 다시 잡음');sfx('mitt',.35,1.05);
 cCap(`${POSK[f.pos]||f.pos} ${c3DName(f)}, 공을 다시 잡습니다`);
 return {fielder:f,spot};
}
async function c3DRecoveryThrow(g,k,recovery,after){
 const {fielder,spot}=recovery;
 const lead=after[2]?'3B':after[1]?'2B':after[0]?'1B':null;
 const dest=[lead,'2B','SS'].find(pos=>pos&&pos!==fielder.pos&&c3DFielder(g,k,pos));
 if(!dest)return;
 const base=['1B','2B','3B'].indexOf(dest);
 await c3DThrow(g,k,fielder,spot,dest,base<0?CFP[dest]:CBS[base],'실책 뒤 리커버리');
}
async function c3DError(g,k,f,spot){ const kind=c3DErrKind(g,k,f), nm=`${POSK[f.pos]||f.pos} ${c3DName(f)}`, side=spot[0]<50?-1:1, fb=c3DFielder(g,k,'1B'), lbl=ERR_K[kind];
  const ofFor=pt=>c3DFielder(g,k,pt[0]<40?'LF':pt[0]>60?'RF':'CF'), out=(d)=>[50+(spot[0]-50)*d,88+(spot[1]-88)*d]; /* 홈에서 타구 방향으로 d배 */
  cFx(/송구/.test(lbl)?'송구 실책':'실책','bad'); sfx('ooh',.35);
  if(kind==='throw1'||kind==='juggle'){ Match3D.caught('d'+f.id,'포구');sfx('mitt',.45,1.05);
    if(kind==='juggle'){ Match3D.focus('d'+f.id,'공을 더듬음'); cCap(`${nm} 공을 더듬습니다`,'bad'); Match3D.receive('d'+f.id,'ground',420/cSpd(),CHM); await cSleep(520); Match3D.throwing('d'+f.id,CBS[0],320/cSpd()); await cSleep(320); if(fb)Match3D.receive('d'+fb.id,'throw',560/cSpd(),spot); await cBall(spot,CBS[0],560,false); if(fb)Match3D.caught('d'+fb.id,'늦은 송구'); cCap(`${nm} 송구가 늦어 1루 세이프 · 실책`,'bad'); umpCall('세이프'); return; }
    const wide=[CBS[0][0]+5,CBS[0][1]+3]; Match3D.throwing('d'+f.id,CBS[0],320/cSpd()); await cSleep(320); if(fb)Match3D.receive('d'+fb.id,'throw',520/cSpd(),spot); await cBall(spot,[CBS[0][0]+2,CBS[0][1]-1],520,false); cCap(`${nm} 악송구 · 공이 1루수 뒤로 빠집니다`,'bad'); if(fb)Match3D.focus('d'+fb.id,'송구 실책'); Match3D.roll(wide,900/cSpd()); return c3DRecoverBall(fb,wide,CBS[0],1000); }
  if(kind==='legs'){ const by=out(1.35), of=ofFor(by); Match3D.focus('d'+f.id,'공이 빠짐'); cCap(`${nm} 공이 가랑이 사이로 빠집니다`,'bad'); Match3D.roll(by,1300/cSpd()); Match3D.move('d'+f.id,[spot[0]+(by[0]-spot[0])*.25,spot[1]+(by[1]-spot[1])*.25],700/cSpd()); if(of)Match3D.focus('d'+of.id,'공 처리');return c3DRecoverBall(of||f,by,spot,1300); }
  if(kind==='hop'){ const by=[spot[0]+side*2.5,spot[1]+2]; Match3D.focus('d'+f.id,'불규칙 바운드'); cCap(`${nm} 앞에서 공이 튀어 오릅니다 · 불규칙 바운드`,'bad'); Match3D.receive('d'+f.id,'ground',260/cSpd(),CHM); Match3D.roll(by,700/cSpd()); await cSleep(300); return c3DRecoverBall(f,by,spot,750); }
  if(kind==='pastOF'){ const by=out(1.28); Match3D.focus('d'+f.id,'공을 빠뜨림'); cCap(`${nm} 공을 뒤로 빠뜨립니다 · 공이 펜스 쪽으로`,'bad'); Match3D.roll(by,1600/cSpd()); return c3DRecoverBall(f,by,spot,1900); }
  const by=kind==='drop'||kind==='ofDrop'?[spot[0]+side*1.5,spot[1]+1.5]:[spot[0]+side*3,spot[1]+3.5]; /* 글러브를 맞고 옆·뒤로 튄 곳 */
  Match3D.focus('d'+f.id,kind==='drop'?'낙구':'포구 실책'); cCap(`${nm} ${kind==='drop'?'공을 놓칩니다':'포구 실책 · 공이 글러브를 맞고 튑니다'}`,'bad'); sfx('mitt',.3,.8);
  Match3D.roll(by,600/cSpd()); return c3DRecoverBall(f,by,spot,750); }
async function cRecordedRunnerMotion(g,k,b,card){
 const x=g.pbp[k],tag=runTag(x);
 if(tag==='PK'){
  const i=b.bases.indexOf(x[2]),runner=card('o'+x[2]);
  if(i<0||!runner)return;
  const pos=['1B','SS','3B'][i],fielder=c3DActive()&&c3DFielder(g,k,pos);
  if(fielder){
   await c3DThrow(g,k,{id:cPit(g,k),pos:'P'},CFP.P,pos,CBS[i],'견제구');
   Match3D.tag('d'+fielder.id,CBS[i],280/cSpd());await cSleep(280);
   Match3D.focus('d'+fielder.id,'견제사 · 아웃');
  }else await cBall(CFP.P,CBS[i],370);
  runner.classList.add('gone');if(c3DActive())Match3D.hide('o'+x[2]);cBallHide();
  return;
 }
 let moved=false;
 for(const [from,id] of b.bases.entries()){
  if(!id)continue;
  const to=x[4].indexOf(id),runner=card('o'+id);
  if(runner&&to>=0&&from!==to){cPlace(runner,CBS[to],530);moved=true;}
 }
 if(moved)await cSleep(530);
}
/* 협살(owner 12-02 '와리가리'): some caught-stealing plays become a rundown. The runner breaks early, stops between bases, the fielders chase and throw him back and forth, then tag. Visual only: the record is the same caught stealing */
async function c3DRundown(g,k,o){ const {key,fielder,catcher,source,target,i}=o; const L=t=>[source[0]+(target[0]-source[0])*t,source[1]+(target[1]-source[1])*t];
 /* camera (owner 12-03): follow the trapped runner and the fielders around him (a throw clears the follow, so it is set again after each throw), then ease back to the home view */
 const cam=()=>Match3D.trackRunner(key), home=async()=>{ await cSleep(650); if(typeof Match3D.viewHome==='function')Match3D.viewHome(); };
 const backPos=i===0?'1B':(fielder.pos==='SS'?'2B':'SS'), back=c3DFielder(g,k,backPos);
 Match3D.move(key,L(.55),1500/cSpd()); Match3D.throwing('d'+catcher.id,target,650/cSpd()); cam(); cCap('주자가 너무 일찍 뛰었습니다'); await cSleep(650);
 Match3D.receive('d'+fielder.id,'throw',700/cSpd(),CFP.C); await cBall(CFP.C,target,700,false); Match3D.caught('d'+fielder.id,'협살'); cCap('협살! 주자가 베이스 사이에 갇혔습니다','bad'); cFx('협살','out');
 Match3D.move(key,L(.34),700/cSpd()); if(back)Match3D.move('d'+back.id,source,600/cSpd()); Match3D.move('d'+fielder.id,L(.6),700/cSpd()); await cSleep(720);
 if(back){ Match3D.throwing('d'+fielder.id,source,420/cSpd()); cam(); await cSleep(280); Match3D.receive('d'+back.id,'throw',420/cSpd(),L(.6)); await cBall(L(.6),L(.14),420,false); Match3D.caught('d'+back.id,'협살');
  Match3D.move(key,L(.5),600/cSpd()); Match3D.move('d'+back.id,L(.44),560/cSpd()); await cSleep(560); Match3D.tag('d'+back.id,L(.47),300/cSpd()); await cSleep(320); await home(); return back; }
 Match3D.move('d'+fielder.id,L(.4),420/cSpd()); await cSleep(420); Match3D.tag('d'+fielder.id,L(.36),300/cSpd()); await cSleep(320); await home(); return fielder; }
async function c3DSteal(g,k,b){const x=g.pbp[k],i=b.bases.indexOf(x[2]),to=i+2,runner=document.querySelector(`#cs-stage .cc[data-k="o${x[2]}"]`),catcher=c3DFielder(g,k,'C'),fielder=to===4?catcher:(to===2&&pcH(g,k,'steal-cover')<.5?c3DFielder(g,k,'SS'):null)||c3DFielder(g,k,to===2?'2B':'3B');if(i<0||!runner||!catcher||!fielder)return;const key='o'+x[2],target=CPATH[to],source=CPATH[i+1],safe=x[1]==='SB',name=G.players[x[2]]?.name||'주자',base=to===4?'홈':to+'루';cSpeak(g,k,'steal',{runner:name,base});cPlace(runner,target,2700);const style=pcH(g,k,'slide');const rd=!safe&&to<4&&pcH(g,k,'rundown')<.3;const sliding=rd?Promise.resolve():(async()=>{await cSleep(1800);Match3D.slide(key,target,900/cSpd(),style<.36?'head':style<.65&&to<4?(to===2?'hook_left':'hook_right'):false);})();Match3D.windup(500/cSpd(),pitchDelivery(G.players[cPit(g,k)]),true);await cSleep(500);await cBall(CFP.P,CHM,450,false);Match3D.caught('d'+catcher.id,'포구');let tagger=fielder;if(rd){tagger=await c3DRundown(g,k,{key,fielder,catcher,source,target,i});}else{if(to<4){Match3D.move('d'+fielder.id,target,900/cSpd());Match3D.throwing('d'+catcher.id,target,650/cSpd());cCap(`포수 ${c3DName(catcher)}, ${base} 송구`);await cSleep(650);const travel=safe?1100:800;Match3D.receive('d'+fielder.id,'throw',travel/cSpd(),CFP.C);await cBall(CFP.C,target,travel,false);Match3D.caught('d'+fielder.id,'태그 준비');}await sliding;Match3D.tag('d'+fielder.id,source,300/cSpd());await cSleep(300);if(safe)Match3D.move(key,target,0);}Match3D.focus('d'+tagger.id,safe?'태그 · 세이프':rd?'협살 · 태그 아웃':'태그 · 아웃');if(!safe){runner.classList.add('gone');if(typeof Match3D.leave==='function')Match3D.leave(key,2800/cSpd());else Match3D.hide(key);} /* 도루자: 일어나서 걸어 나간다 */const final=pbpCall(g,k);cCap(final.c,safe?'good':'bad',final.a);cFx(safe?'도루 성공':'도루자',safe?'hit':'out');const st={...b,outs:x[3],bases:x[3]>=3?[0,0,0]:x[4]};cBoard(g,st,true);
 const late=x[0]>=12&&Math.abs(st.sh-st.sa)<=2;
 if(!safe&&to===4){Match3D.reactToPlay('d'+catcher.id,'catcher_show_tag',CFP.P);await cSleep(Math.max(1000,900*cSpd()));}
 else if(safe&&to<4&&x[4][to-1]===x[2]&&(late||to===3)){
  await cSleep(Math.max(1000,700*cSpd()));
  if(Match3D.reactToPlay(key,'runner_dust_off'))await cSleep(900*cSpd());
 }else await cSleep(1000);
 cBallHide();
}

/* 끝내기·우승 세리머니(사용자 11-13): 이긴 팀 선수들이 더그아웃에서 뛰어나와 모여 환호한다. 끝내기는 홈 플레이트, 우승 확정은 마운드. 기록은 바꾸지 않는 연출 */
function c3DPartyKind(g,k){const L=g.pbp,x=L[k];if(k!==L.length-1||!x||typeof x[1]!=='number'||g.hs===g.as)return null;const winner=g.hs>g.as?g.home:g.away;
 const title=/한국시리즈/.test(g.kind||'')&&G.ps&&G.ps.champ===winner&&!(G.games||[]).some(q=>q!==g&&/한국시리즈/.test(q.kind||'')&&q.day>g.day);
 const walkoff=winner===g.home&&x[0]%2===1&&(x[6]||0)>0;return title?'title':walkoff?'walkoff':null;}
async function c3DParty(g,k,kind){if(!c3DActive()||typeof Match3D.celebrate!=='function')return;const x=g.pbp[k],winner=g.hs>g.as?g.home:g.away,side=winner===g.home?'h':'a',loser=side==='h'?'a':'h',box=g.box[side],center=kind==='title'?CFP.P:CHM,dug=CDUG[side],u=cUni(g,winner),offense=x[0]%2===1?g.home:g.away,winPre=winner===offense?'o':'d',losePre=winPre==='o'?'d':'o';
 const keys=pre=>[...document.querySelectorAll('#cs-stage .cc:not(.gone)')].map(e=>e.dataset.k||'').filter(q=>q[0]===pre&&/^\d+$/.test(q.slice(1))),onField=keys(winPre),fieldIds=new Set(onField.map(q=>+q.slice(1)));
 /* 더그아웃에서 나오는 사람: 이 경기에 나온 선수 → 같은 팀의 나머지 선수 순으로 20명(벤치·코치 몫까지). 사용자 11-13: 네댓 명만 나오면 썰렁하다 */
 const played=[...(box.bat||[]).map(r=>r.id),...(box.pit||[]).map(r=>r.id)],rest=Object.values(G.players||{}).filter(p=>p&&p.team===winner).map(p=>p.id),bench=[...new Set([...played,...rest])].filter(id=>G.players[id]&&!fieldIds.has(id)).slice(0,20);
 const jit=(i,q)=>pcH(g,k,'party'+q+i)-.5,spot=i=>{const ring=i<6?0:i<16?1:2,n=[6,10,14][ring],j=i-[0,6,16][ring],a=j/n*Math.PI*2+ring*.35+jit(i,'a')*.5,r=[1.7,3.2,4.8][ring]+jit(i,'r')*1.2;return [center[0]+Math.cos(a)*r,center[1]+Math.sin(a)*r*.75];}; /* 줄 맞춘 원이 아니라 한데 엉킨 무리로: 각도·거리를 사람마다 흩뜨리고 간격을 좁힌다 */
 const targets=bench.map((id,i)=>({k:'party-'+id,id,name:G.players[id].name,cls:'df',position:'',u:{...u,glove:G.players[id].th==='좌'?'R':'L'},from:[dug[0]+(i%4-1.5)*1.1,dug[1]+(i%3)*1.4],pt:spot(i)}));
 onField.forEach((key,i)=>targets.push({k:key,id:+key.slice(1),pt:spot(bench.length+i)})); /* 그라운드에 있던 이긴 팀 선수도 함께 모인다 */
 if(!targets.length)return;cCap(kind==='title'?'우승 확정! 선수들이 마운드로 달려 나옵니다':'끝내기! 선수들이 홈으로 달려 나옵니다','good');cFx(kind==='title'?'우승':'끝내기','hr');sfx('cheer_big',winner===g.home?1:.45);
 for(const key of keys(losePre))Match3D.move(key,CDUG[loser],6500/cSpd()); /* 진 팀은 더그아웃으로 들어간다 */
 Match3D.celebrate(targets,2100/cSpd(),center);await cSleep(2100);Match3D.celebrateCheer(center);if(kind==='title'){Match3D.cheer(1,winner===g.home,'homer');cFireworks();sfx('cheer_big',winner===g.home?1:.45);}await cSleep(kind==='title'?4600:3600);cCap('');}
async function c3DBenchClear(g,k,event){const c=UI.cast,token=CT.tok;if(!c)return;c.incident={k,index:event.pitch,pending:true};const targets=(event.participants||[]).map((p,i)=>{const side=p.team===g.home?1:-1;return {k:'bench-'+p.id,id:p.id,name:p.name,cls:'df',position:'벤치',u:{...cUni(g,p.team),glove:p.th==='좌'?'R':'L'},from:[50+side*10,82],pt:[45+(i%3)*5,80+Math.floor(i/3)*3]};});
 if(!c3DActive()){cCap('몸쪽 공 뒤 언쟁 · 양 팀 벤치가 나와 선수들을 진정시킵니다','bad');await cSleep(2400);c.incident.pending=false;return;}
 Match3D.benchClear(targets,1800/cSpd());cSpeak(g,k,'bench-start',{},'bad');cFx('벤치 클리어링','bad');await cSleep(1800);Match3D.benchGather();cSpeak(g,k,'bench-talk');await cSleep(2200);Match3D.benchGather(true);Match3D.benchReturn(1800/cSpd());cSpeak(g,k,'bench-back');await cSleep(1800);if(token!==CT.tok)throw 'stop';c.incident.pending=false;const st=cBefore(g,k);Match3D.sync({targets:cTargets(g,k,st),board:c3DScore(g,k,st)});cPitchReset(g,k);cFx('');
}
