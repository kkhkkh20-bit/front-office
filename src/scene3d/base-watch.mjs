// A safe hitter keeps his original actor until the next lineup sync.
// Both that actor and the new runner use the same field-space sight line.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function ease(t,a,b){
 const f=clamp((t-a)/(b-a),0,1);
 return f*f*(3-2*f);
}
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
const bearing=(p,x,z)=>Math.atan2(x-p.x,z-p.z);

export function atBase(a,controls,spot,now,waiting=false){
 a.atBag=null;
 if((a.role!=='runner'&&a.role!=='batter')||a.leaveAt||a.homeRun)return false;
 const p=a.root.position;
 const bag=controls.findIndex(([,q],i)=>i>=1&&i<=3&&Math.hypot(q[0]-p.x,q[1]-p.z)<.24);
 if(bag<1)return false;
 const next=bearing(p,...controls[(bag+1)%4][1]);
 const mound=controls[4][1],pitcher=bearing(p,...mound);
 // Leave the shoulders open towards the next base. On a hit the eyes
 // reach the fielder first, then check the advance before settling.
 const open=pitcher+angle(next-pitcher)*.29;
 const ball=spot&&Math.hypot(spot.x-p.x,spot.z-p.z)>2?bearing(p,spot.x,spot.z):next;
 const from=waiting?open:a.root.rotation.y;
 const toNext=from+angle(next-from);
 const glance=toNext+clamp(angle(ball-toNext),-1.28,1.28);
 a.atBag={bag,from,open,glance,next:toNext,finish:toNext+angle(pitcher-toNext),
  mound,started:now-(waiting?1400:0),active:true,hand:0,turn:0,lift:0};
 a.faceYaw=null;
 if(a.bat)a.bat.visible=false;
 advanceBaseLook(a,now);
 return true;
}

export function saluteReach(t){
 return ease(t,72,398)*(1-ease(t,575,976));
}

export function greetBench(a,target,now){
 const q=a.atBag;
 if(!q||!target)return false;
 const look=bearing(a.root.position,target.x,target.z);
 const from=a.root.rotation.y;
 q.greet={start:now,from,eye:from+q.turn,side:q.open+angle(look-q.open),arm:angle(look-q.open)>=0};
 q.active=true;
 return true;
}

export function advanceBaseLook(a,now){
 const q=a.atBag;
 if(!q?.active)return false;
 const elapsed=Math.max(0,now-q.started);
 let yaw,look;
 if(q.greet){
  const g=q.greet;
  // On a dropped frame a short salute can begin and end between two
  // draws. Show the raised hand and the turn toward the bench together
  // at least once, then let both clocks return to the mound in sync.
  if(!g.seen&&now-g.start>=385&&a.motion==='runner_dugout_salute'){
   const skipped=Math.max(0,now-g.start-464);
   g.seen=true;
   if(skipped){
    g.start+=skipped;
    if(Number.isFinite(a.updatedAt))a.updatedAt=Math.min(now,a.updatedAt+skipped);
    if(a.returnAt)a.returnAt+=skipped;
   }
  }
  const t=now-g.start;
  const side=angle(g.side-q.open);
  const shoulder=q.open+side*.46;
  const reach=ease(t,10,410)*(1-ease(t,625,1110));
  yaw=g.from+angle(q.open-g.from)*ease(t,0,540)+angle(shoulder-q.open)*reach;
  look=g.eye+angle(q.finish-g.eye)*ease(t,0,480)+angle(g.side-q.finish)*ease(t,0,340)*(1-ease(t,550,1030));
  q.hand=saluteReach(t);
  q.lift=Math.sin(Math.PI*ease(t,12,400))+.83*Math.sin(Math.PI*ease(t,625,1110));
  q.active=t<1110;
 }else{
  const toward=q.from+(q.next-q.from)*ease(elapsed,0,585);
  yaw=toward+angle(q.open-q.next)*ease(elapsed,575,1210);
  look=q.from+(q.glance-q.from)*ease(elapsed,0,321)
    +(q.next-q.glance)*ease(elapsed,350,665)+(q.finish-q.next)*ease(elapsed,685,1140);
  q.lift=Math.sin(Math.PI*ease(elapsed,0,550));
  q.active=elapsed<1210;
 }
 if(!q.active){yaw=q.open;look=q.finish;q.lift=0;}
 q.turn=clamp(angle(look-yaw),-1.55,1.55);
 a.root.rotation.y=yaw;
 const p=a.root.position;
 const atMound=!q.active||Math.abs(angle(yaw+q.turn-q.finish))<.001;
 q.x=atMound?q.mound[0]:p.x+Math.sin(yaw+q.turn)*16;
 q.z=atMound?q.mound[1]:p.z+Math.cos(yaw+q.turn)*16;
 q.y=atMound?1.6:q.hand>0?1.62:1.08;
 return true;
}
