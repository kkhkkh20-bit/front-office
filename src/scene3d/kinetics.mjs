import {AnimationClip, AnimationMixer, Quaternion, Vector3} from 'three';
import {saluteReach} from './base-watch.mjs';
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const clamp=(t,a,b)=>Math.max(a,Math.min(b,t));
function ease(t,a=0,b=1){
 const f=clamp((t-a)/(b-a),0,1);
 return f*f*(3-2*f);
}
const unit=(x,y,z)=>v(x,y,z).normalize();

// Monotone cubic interpolation: a foot held across two keys cannot move
// between those keys. In particular it cannot dip through the mound.
function path(keys){
 const slope=(i,j)=>{
  const k=keys[i],prev=keys[i-1],next=keys[i+1];
  if(!prev||!next)return 0;
  const a=(k[j]-prev[j])/(k[0]-prev[0]),b=(next[j]-k[j])/(next[0]-k[0]);
  return a*b>0?2*a*b/(a+b):0;
 };
 const tangents=keys.map((_,i)=>[0,slope(i,1),slope(i,2),slope(i,3)]);
 return t=>{
  let i=1;
  while(i<keys.length-1&&t>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],dt=b[0]-a[0],u=clamp((t-a[0])/dt,0,1);
  const f=ease(u),m=dt*u*(1-u);
  function sample(j){
   return a[j]+(b[j]-a[j])*f+m*((1-u)*tangents[i-1][j]-u*tangents[i][j]);
  }
  return v(sample(1),sample(2),sample(3));
 };
}

// Right-handed model space, in metres from the rubber. Handedness and body
// height are applied by the actor's transform. The set, leg lift, drive,
// stride, block and trail leg recovery use the same release time as the clip.
// Leave room to flex the knee on the downhill plant. The rear cleat has
// to take the weight well before the stride foot can lift for recovery.
const hips=path([
 [0,-.069,.928,.05],[.155,-.068,.922,-.022],[.257,-.048,.943,-.045],
 [.34,-.041,.908,.014],[.505,-.044,.791,.31],[.645,-.025,.643,.68],
 [.72,-.008,.631,.756],[.79,.018,.648,.846],[.91,.039,.74,.988],
 [1.11,.053,.792,1.139],[1.26,.03,.799,1.21],[1.48,.02,.785,1.136]
]);
const lead=path([
 [0,-.069,.070,.30],[.077,-.09,.181,.30],[.175,-.248,.419,.19],[.27,-.331,.563,.123],
 [.356,-.283,.475,.214],[.49,-.127,.222,.738],[.587,.003,.084,1.188],
 [.645,.092,-.019,1.348],[1.283,.092,-.019,1.348],
 [1.363,.154,.083,1.259],[1.463,.188,.005,1.062]
]);
const pivot=path([
 [0,-.069,.083,-.12],[.50,-.069,.083,-.12],[.612,-.072,.103,-.003],
 [.687,-.094,.131,.128],[.79,-.146,.179,.299],[.94,-.151,.66,.429],
 [1.013,-.196,.698,.625],[1.137,-.249,.387,1.092],[1.254,-.234,-.028,1.46],
 [1.48,-.234,-.028,1.46]
]);
const slots={
 overhand:[-.208,.422,.414],
 three_quarter:[-.385,.217,.391],
 sidearm:[-.503,-.06,.336],
 submarine:[-.397,-.451,.223]
};

export function createKinetics({bone,modelPos,modelQ,rotModelQ,limbIK,headLook,toModel}){
 const node=(a,n)=>typeof n==='string'?bone(a,n):n;
 const pos=(a,n)=>modelPos(a,node(a,n),v());
 function point(a,b,from,to,weight=1){
  if(weight<=0||from.lengthSq()<1e-10||to.lengthSq()<1e-10)return;
  const q=new Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
  rotModelQ(a,node(a,b),weight<1?new Quaternion().slerp(q,weight):q);
 }
 function twoBone(a,top,middle,distal,target,bend){
  const upper=bone(a,top),joint=bone(a,middle),end=bone(a,distal);
  const p=pos(a,upper),q=pos(a,joint),r=pos(a,end);
  const l1=q.distanceTo(p),l2=r.distanceTo(q);
  const axis=target.clone().sub(p),d=clamp(axis.length(),.08,l1+l2-.0002);
  axis.normalize();
  const z=(l1*l1-l2*l2+d*d)/(2*d);
  const plane=bend.addScaledVector(axis,-axis.dot(bend)).normalize();
  const delta=axis.multiplyScalar(z).addScaledVector(plane,Math.sqrt(Math.max(0,l1*l1-z*z)));
  point(a,upper,q.sub(p),delta);
  const elbow=pos(a,joint);
  point(a,joint,pos(a,end).sub(elbow),target.sub(elbow));
 }
 function knee(a,side,target,bend,tip){
  twoBone(a,side+'UpLeg',side+'Leg',side+'Foot',target,bend);
  const end=bone(a,side+'Foot');
  point(a,end,pos(a,side+'ToeBase').sub(pos(a,end)),tip);
 }
 // The recorded toe bones point inward even with both cleats facing
 // straight ahead. Recover the neutral sole plane from the inverse bind
 // matrices instead of assuming that ankle-to-toe is the shoe's long axis.
 const rest=new WeakMap();
 function cleat(a,side,yaw,pitch=0,w=1){
  if(w<=0)return;
  const rot=new Quaternion().setFromAxisAngle(v(0,1,0),yaw)
    .multiply(new Quaternion().setFromAxisAngle(v(1,0,0),pitch));
  for(const end of ['Foot','ToeBase']){
   const b=bone(a,side+end);if(!b)continue;
   if(!rest.has(b)){
    const rig=a.model.getObjectByName('Cleats')?.skeleton;
    const matrix=rig?.boneInverses[rig.bones.indexOf(b)]?.clone().invert();
    rest.set(b,matrix?new Quaternion().setFromRotationMatrix(matrix.clone().extractRotation(matrix)):null);
   }
   const q=rest.get(b);if(!q)continue;
   const target=rot.clone().multiply(q);
   setOrientation(a,b,w===1?target:orientation(a,b).slerp(target,w));
  }
 }
 function onRubber(a){
  if(a.moundReset){
   const t=clamp((a.updatedAt-a.moundReset.start)/a.moundReset.ms,0,1);
   if(t<1){
    const hp=bone(a,'Hips');
    // Step back with the throwing-side foot, then bring the lead foot in.
    // The two contacts overlap briefly as weight moves across the rubber.
    const right=ease(t,.023,.454),left=ease(t,.439,.814),turn=ease(t,.19,.92);
    const plant=ease(t,.798,.983);
    hp.position.copy(hips(1.48)).lerp(hips(0),ease(t,.015,.985));
    hp.position.y-=.068*Math.sin(t*Math.PI)**2;
    hp.position.x+=.049*Math.sin(t*2*Math.PI);
    const lf=lead(1.48).lerp(lead(0),left);
    const rf=pivot(1.48).lerp(v(-.17,.064,.357),right).lerp(pivot(0),plant);
    rf.y+=.126*Math.sin(Math.PI*right)+.061*Math.sin(Math.PI*plant);
    lf.y+=.102*Math.sin(Math.PI*left);
    const bend=unit(-.18-.81*turn,.125,1-.64*turn);
    twoBone(a,'LeftUpLeg','LeftLeg','LeftFoot',lf,bend.clone());
    twoBone(a,'RightUpLeg','RightLeg','RightFoot',rf,bend);
    cleat(a,'Left',-.08-1.13*left,.08*(1-left)+.33*Math.sin(Math.PI*left));
    cleat(a,'Right',.08-.42*right-1.01*plant,.08*(1-right)+.38*Math.sin(Math.PI*right));
    // Carry the corrected finish through the crossfade as well. Otherwise
    // both wrists snap to their uncorrected last key as the clip changes.
    const blend=1-ease(t,.018,.92);
    if(blend)recovery(a,1.48,blend);
    return;
   }
   a.moundReset=null;
  }
  cleat(a,'Left',-1.21);
  cleat(a,'Right',-1.35);
 }
 function delivery(a,t,style){
  const hp=bone(a,'Hips'),low=style==='submarine';
  const rise=ease(t,.405,.79),finish=ease(t,.79,1.143),kick=ease(t,.065,.237)*(1-ease(t,.299,.525));
  const stride=ease(t,.36,.653),pivotTurn=ease(t,.536,.761),trail=ease(t,.734,.977)*(1-ease(t,1.044,1.25));
  hp.position.copy(hips(t));
  if(low)hp.position.y-=.115*rise*(1-finish);
  if(low||style==='sidearm'){
   // Lower slots also incline the trunk toward the throwing side.
   const lean=ease(t,.49,.757)*(1-ease(t,.838,1.13));
   hp.position.x-=(low?.098:.067)*lean;
   rotModelQ(a,bone(a,'Spine'),new Quaternion().setFromAxisAngle(v(0,0,1),lean*(low?.54:.343)));
  }
  const lift=lead(t);
  lift.y+=kick*((a.id%5)-2)*.022;
  knee(a,'Left',lift,
   v(-.92+stride*.88,.04+kick*.88,.23+stride*.77+kick*.49),
   unit(-.98+stride*.878,-.37-kick*.85-.39*stride,.32+.68*stride));
  knee(a,'Right',pivot(t),
   v(-.85+.67*pivotTurn,0,.34+.76*pivotTurn),
   unit(-.95+.94*pivotTurn,-.31-.72*pivotTurn-.84*trail,.28+.72*pivotTurn));
  cleat(a,'Left',-1.21+stride*1.13,kick*.69+.081*stride);
  cleat(a,'Right',-1.35+1.43*pivotTurn,.39*pivotTurn+.71*trail-.32*ease(t,1.11,1.27));
  // Keep the shoulder rotation from the recording. Its four distinct arm
  // paths must not all be overwritten by one generic arm abduction angle.
  const release=ease(t,.695,.79)*(1-ease(t,.79,.909));
  if(release){
   const arm=bone(a,'RightArm'),direction=pos(a,'RightHand').sub(pos(a,arm));
   point(a,arm,direction,v(...(slots[style]||slots.overhand)),release);
  }
  const look=ease(t,.11,.28)*(1-ease(t,.868,1.26));
  if(look)headLook(a,toModel(a,v(0,.97,0)),.85*look);
 }
// Preserve the grip's orientation when reaching. The solver may saturate
 // near the corners of the zone, so read back the actual wrist displacement.
 const orientation=(a,name)=>modelQ(a,node(a,name),new Quaternion());
 const setOrientation=(a,name,q)=>rotModelQ(a,node(a,name),q.multiply(orientation(a,name).invert()));
 function reach(a,side,target,w,pole){
  const name=side+'Hand',q=orientation(a,name),hand=pos(a,name);
  const goal=hand.clone().lerp(target,w);
  if(pole){
   // Blend the plane of the elbow as well as the wrist. A full elbow
   // correction with zero wrist weight snapped the arm on the last
   // recovery frame. Rotate around the upper-arm to wrist axis.
   if(w<1){
    const top=pos(a,side+'Arm'),axis=goal.clone().sub(top).normalize();
    const before=pos(a,side+'ForeArm').sub(top).projectOnPlane(axis).normalize();
    pole.projectOnPlane(axis).normalize();
    const angle=Math.atan2(axis.dot(v().crossVectors(before,pole)),before.dot(pole));
    if(before.lengthSq()>.5)pole=before.applyAxisAngle(axis,angle*w);
   }
   twoBone(a,side+'Arm',side+'ForeArm',name,goal,pole);
  }else limbIK(a,[side+'Arm',side+'ForeArm',name],goal,.54);
  setOrientation(a,name,q);
  return pos(a,name).sub(hand);
 }
 function recovery(a,t,blend=1){
  // Brake the throwing arm across the front leg. Keep the glove in front
  // of the rib cage as the torso folds and the back foot comes around.
  const chest=pos(a,'Spine2');
  const tuck=ease(t,.6,.768);
  if(tuck){
   const open=ease(t,1.01,1.44);
   const glove=v(.304,-.11,.136).lerp(v(.253,-.369,.299),open);
   const elbow=v(.86,-.54,-.46).lerp(v(.29,-.68,-.99),open);
   reach(a,'Left',chest.clone().add(glove),tuck*blend,elbow);
  }
  const down=ease(t,.855,.984);
  if(down){
   const up=ease(t,.99,1.42);
   const wrist=v(.16,-.533,.332).lerp(v(-.274,-.532,.188),up);
   const elbow=v(-.71,-.52,-.02).lerp(v(-.32,-.4,-.847),up);
   reach(a,'Right',chest.clone().add(wrist),down*blend,elbow);
  }
 }

 // Read the actual grip pivot from the loaded contact key once. Don't
 // evaluate the actor's running mixer early or assume a particular model size.
 let anchor=null;
 function calibrate(a){
  const clip=a.clips.find(c=>c.name==='swing');
  if(anchor||!a.bat||!clip?.userData?.mx)return;
  const mixer=new AnimationMixer(a.model),action=mixer.clipAction(clip);
  action.play();mixer.setTime(clip.userData.contact);
  const pivot=pos(a,'LeftHand'),axis=v(0,1,0).applyQuaternion(orientation(a,a.bat));
  anchor={pivot,offset:pos(a,a.bat).sub(pivot),axis};
  mixer.stopAllAction();mixer.uncacheRoot(a.model);
 }
 // Keep the gaze established by ball tracking, but share the turn between
 // the two cervical joints. The clavicles and the eyes no longer roll with
 // the front elbow as the batter raises his hands.
 function levelGaze(a,w){
  if(w<=0||!bone(a,'Neck')||!bone(a,'Head'))return;
  const forward=v(0,0,1).applyQuaternion(orientation(a,'Head')).normalize();
  const chest=v(0,0,1).applyQuaternion(orientation(a,'Spine2'));
  const axis=chest.lerp(forward,.47).setY(0).normalize();
  const neck=new Quaternion().setFromAxisAngle(v(0,1,0),Math.atan2(axis.x,axis.z));
  const head=new Quaternion().setFromAxisAngle(v(0,1,0),Math.atan2(forward.x,forward.z));
  head.multiply(new Quaternion().setFromAxisAngle(v(1,0,0),-Math.asin(clamp(forward.y,-1,1))));
  const pose=orientation(a,'Head').slerp(head,w);
  setOrientation(a,'Neck',orientation(a,'Neck').slerp(neck,w));
  setOrientation(a,'Head',pose);
 }
 function loadShoulders(a,w){
  // Let the chest open a little toward the pitcher. A square, locked torso
  // forced the head to turn through almost a right angle in the ready pose.
  rotModelQ(a,bone(a,'Spine2'),new Quaternion().setFromAxisAngle(v(0,1,0),.218*w));
  const neck=pos(a,'Neck');
  for(const side of ['Left','Right']){
   const top=side+'Shoulder',arm=side+'Arm',wrist=side+'Hand';
   const p=pos(a,top),d=pos(a,arm).sub(p),q=orientation(a,wrist);
   const hand=pos(a,wrist);
   // The stock motion raises the rear humerus to ear height. Relax the
   // collarbones first, then resolve the elbows around the same handle.
   const target=d.clone().setY(0).normalize();
   const drop=side==='Left'?.093:.077;
   const y=clamp(neck.y-drop-p.y,-.12,0);
   target.multiplyScalar(Math.sqrt(Math.max(.001,d.lengthSq()-y*y))).y=y;
   point(a,top,d,target,w);
   hand.y-=.044*w;
   limbIK(a,[arm,side+'ForeArm',wrist],hand,.54);
   setOrientation(a,wrist,q);
  }
 }
 function stance(a,t,ready,kind){
  const w=ready?1:1-ease(t,.43,.705);
  if(!w)return;
  const high=kind===1,short=kind===2,f=a.form;
  loadShoulders(a,w);
  const beat=ready?a.readyTime||0:0;
  const waggle=Math.sin((t+beat)*f.tempo+Number(a.id%8||0));
  const [dx,dy,dz]=f.hands,[bx,by,bz]=f.barrel;
  const offset=v(dx,dy,dz);
  if(ready&&beat){
   const pulse=Math.sin(beat*f.tempo*.5);
   offset.add(v(.021*pulse,.018*Math.sin(beat*5.3),-.024*pulse));
  }
  reach(a,'Left',pos(a,'LeftHand').add(offset),ready?1:1-ease(t,.114,.56));
  const barrel=unit(bx+f.wag*waggle,by+.7*f.wag*waggle,bz-.4*f.wag*waggle);
  const dir=v(0,1,0).applyQuaternion(orientation(a,a.bat));
  point(a,'LeftHand',dir,barrel,w);
  if(ready)return;
  const gather=ease(t,.055,.398)*(1-ease(t,.43,.686)),arm=pos(a,'LeftHand');
  reach(a,'Left',arm.add(v((short?.2:.091)*gather,gather*(high?.118:.044),.042*gather)),1);
 }
 // Pick the point on the barrel that passes through the ball when the
 // wrist rotates. Use model units here, converting the 86.4 cm bat once.
 function meetBall(a,hand,offset,axis,delta,w){
  const dot=offset.dot(axis);
  const length=clamp(Math.sqrt(Math.max(0,delta.lengthSq()-offset.lengthSq()+dot*dot))-dot,.20,.864/a.look.scale);
  point(a,hand,offset.clone().addScaledVector(axis,length),delta,w);
 }
 function hit(a,t,contact,shift){
  const w=ease(t,contact-.227,contact-.025)*(1-ease(t,contact+.017,contact+.193));
  if(!w||!anchor||!a.pitchTarget)return;
  const goal=toModel(a,a.pitchTarget.clone());
  // Translate the hands first. The remaining correction rotates about
  // the lead wrist for the whole contact interval, preserving bat speed.
  const adjust=v(.003,clamp((goal.y-.98)*.48,-.23,.167),clamp((goal.z-.98)*.61-.065,-.258,.14));
  const move=reach(a,'Left',pos(a,'LeftHand').add(adjust),w);
  const {pivot,offset,axis}=anchor,delta=goal.sub(pivot).sub(move).sub(shift);
  meetBall(a,'LeftHand',offset,axis,delta,w);
 }
 function batter(a,contact){
  if(!a.action?.getClip().userData?.mx)return;
  const ready=a.motion.startsWith('batting_stance');
  if(!ready&&!a.motion.startsWith('swing'))return;
  const t=a.action.time,hp=bone(a,'Hips'),kind=a.motion==='swing_hit_1'?1:a.motion==='swing_hit_2'?2:0;
  const load=ready?0:ease(t,.04,.427)*(1-ease(t,.462,.685));
  const style=kind===1?1:kind===2?-1:0;
  const brace=ready?0:ease(t,.704,.971)*(1-ease(t,1.171,1.394));
  const f=a.form,early=ready?1:1-ease(t,.112,.598);
  const shift=v(0,.071-.079*brace+f.sink*early,0);
  if(early)rotModelQ(a,bone(a,'Spine'),new Quaternion().setFromAxisAngle(v(0,1,0),f.coil*early));
  if(!ready&&a.pitchTarget){
   // Bend at the knees for a low pitch. Keep the planted foot positions
   // independent of the changing hip height.
   const low=clamp(.838-toModel(a,a.pitchTarget.clone()).y,0,.57);
   const gate=ease(t,.594,.883)*(1-ease(t,.918,1.213));
   shift.y-=.473*low*gate;
   shift.z+=.114*low*gate;
  }
  hp.position.add(shift);
  if(ready&&a.readyTime){
   const reset=Math.sin(a.readyTime*3.27);
   hp.position.x-=.027*reset;
   hp.position.y-=.014*reset*reset;
  }
  hp.position.y+=load*style*.028;
  hp.position.x-=load*style*.043;
  const plant=ready?0:ease(t,.54,.69),turn=ready?0:ease(t,.72,.99);
  // Pin the back toe through the pivot. A short stride and a high kick
  // share the same planted contact frame and the same recorded result.
  const L=pos(a,'LeftFoot'),R=pos(a,'RightFoot');
  const front=v(f.front+plant*(.51-f.front)-load*f.draw,.126+load*f.kick,.128+.03*plant+f.open*early);
  const back=v(-.272-.092*turn+.135*(ready?0:ease(t,.957,1.224)),.126+.105*turn,.129+.060*turn);
  // Finish on the rear toe with a planted front foot. The captured
  // last key crosses the feet and rolls both ankles onto their edges.
  const follow=ready?0:ease(t,1.188,1.458);
  front.x-=follow*.071;
  back.z+=.067*follow;
  back.x+=.062*follow;
  back.y-=.091*follow;
  L.copy(front);R.copy(back);
  for(const [side,tgt] of [['Left',L],['Right',R]]){
   const q=orientation(a,side+'Foot');
   limbIK(a,[side+'UpLeg',side+'Leg',side+'Foot'],tgt);
   setOrientation(a,side+'Foot',q);
  }
  cleat(a,'Left',f.toe+(.593-f.toe)*plant,(.206+f.kick)*load);
  cleat(a,'Right',.02+.861*turn,.57*turn-.51*follow);
  stance(a,t,ready,kind);
  if(ready||!contact)return;
  hit(a,t,contact,shift);
  const finish=ease(t,.941,1.07)*(1-ease(t,1.16,1.37));
  if(finish){
   const wrist=pos(a,'LeftHand'),height=f.finish;
   reach(a,'Left',wrist.add(v(.07*style,height,.115*style)),finish);
   rotModelQ(a,bone(a,'LeftHand'),new Quaternion().setFromAxisAngle(v(1,0,0),-1.34*height*finish));
  }
  if(a.homeRun){
   // Carry the lead hand out past the shoulder. Flick the barrel upwards
   // before opening the grip and let the forearm settle as the hitter watches.
   const open=ease(t,1.073,1.219),snap=ease(t,1.195,1.314),drop=ease(t,1.321,1.59);
   if(!open)return;
   const wrist=pos(a,'LeftArm').add(v(-.31+.07*drop,-.146+.372*snap-.502*drop,-.411+.11*drop));
   reach(a,'Left',wrist,open,v(-.16,-.66,-.42));
   const axis=v(0,1,0).applyQuaternion(orientation(a,a.bat));
   point(a,'LeftHand',axis,unit(-.375+.33*snap,.367+.36*snap,-.756),open);
  }
 }
 function bunt(a,t){
  bone(a,'Hips').position.y+=.075;
  const w=ease(t,.2,.604)*(1-ease(t,1.12,1.30));
  if(!w||!a.bat)return;
  const spot=toModel(a,a.pitchTarget?.clone()||v(0,.976,.315));
  // Square to the ball and lower the hips for a low bunt, keeping the
  // soles and the length of the bat fixed even at the tallest edited height.
  const crouch=w*clamp(.767-spot.y,0,.49);
  if(crouch){
   const feet=['Left','Right'].map(s=>[s,pos(a,s+'Foot'),orientation(a,s+'Foot')]);
   bone(a,'Hips').position.add(v(0,-.416*crouch,.119*crouch));
   for(const [s,tgt,q] of feet){
    limbIK(a,[s+'UpLeg',s+'Leg',s+'Foot'],tgt);
    setOrientation(a,s+'Foot',q);
   }
  }
  const axis=unit(.095,.065,1),hand=pos(a,'RightHand');
  point(a,'RightHand',v(0,1,0).applyQuaternion(orientation(a,a.bat)),axis,w);
  const adjust=spot.clone().sub(pos(a,a.bat)).addScaledVector(axis,-.586);
  reach(a,'Right',hand.add(adjust),w);
  const support=pos(a,a.bat).addScaledVector(axis,.357);
  reach(a,'Left',support.sub(v(.05,-.022,.025)),w);
  // A bunt is presented horizontally in front of the plate.
  if(w>.1&&a.pitchTarget){
   const d=pos(a,a.bat).sub(pos(a,'RightHand'));
   meetBall(a,'RightHand',d,axis,spot.sub(pos(a,'RightHand')),w);
  }
 }
 function receive(a,t,event){
  bone(a,'Hips').position.y+=.059;
  if(a.motion==='catcher_crouch'&&a.readyTime){
   const t=a.readyTime;
   const offset=v(.046*Math.sin(2.76*t),-.079*Math.sin(3.52*t),.022*Math.sin(5.64*t));
   reach(a,'Left',pos(a,'LeftHand').add(offset),1);
  }
  const w=a.pitchTarget&&event&&a.gloveGrip?ease(t,.006,event-.019)*(1-ease(t,event+.261,event+.455)):0;
  let wrist;
  if(w){
   const target=toModel(a,a.pitchTarget.clone());
   const give=ease(t,event,event+.121)*(1-ease(t,event+.131,event+.249));
   target.z-=give*.108;
   target.y-=give*.032;
   // First drop for a low pitch. When the pocket would still lie beyond
   // the arm's reach, shift in the crouch before solving the planted legs.
   const arm=pos(a,'LeftArm'),elbow=pos(a,'LeftForeArm'),hand=pos(a,'LeftHand');
   const upper=arm.distanceTo(elbow),lower=elbow.distanceTo(hand);
   const min=Math.sqrt(upper*upper+lower*lower-2*upper*lower*Math.cos(.54))+.004;
   const max=upper+lower-.011,dip=clamp(.654-target.y,0,.44)*.503;
   wrist=target.sub(pos(a,a.gloveGrip)).add(hand);
   const span=wrist.clone().sub(arm);span.y+=dip;
   const d=span.length(),shift=span.normalize().multiplyScalar(clamp(d-clamp(d,min,max),-.12,.255));
   shift.y-=dip;
   bone(a,'Hips').position.addScaledVector(shift,w);
  }
  // Keep the cleats outside the shin guards. The recorded crouch had
  // the toes tucked vertically under the ankles and the soles facing out.
  for(const [s,sign] of [['Left',1],['Right',-1]]){
   const dest=v(sign*.306,.132,.098);
   twoBone(a,s+'UpLeg',s+'Leg',s+'Foot',dest,unit(sign*.6,.09,.9));
   cleat(a,s,sign*.463,.02);
  }
  if(w)reach(a,'Left',wrist,w);
 }

 // Prepare on the balls of the feet. Infielders put the pocket between
 // their knees as the pitch travels, outfielders stay high enough to run.
 // The old takes held both elbows straight and the cleats pointed inward.
 function fieldReady(a,t){
  const out=a.motion==='field_ready_outfield',rest=a.motion==='idle';
  const w=clamp(a.action.getEffectiveWeight(),0,1);
  if(!w)return;
  const variant=(Number(a.id)||0)%5-2;
  const bend=ease(t,.37+.043*variant,1.16)*(1-ease(t,1.38,1.67));
  const shift=Math.sin(t*4.46+variant*1.31);
  const hip=bone(a,'Hips'),x=.012*variant+.014*shift;
  const y=rest?.934:out?.864-.078*bend:.79-.091*bend;
  const z=rest?.008:out?-.026:-.059;
  hip.position.lerp(v(x,y+.003*variant,z),w);
  const brace=a.getUp?ease(w,.04,.33)*(1-ease(w,.58,.99)):0;
  if(brace)hip.position.y=Math.max(.166,hip.position.y-.11*brace);
  // Distribute forward flexion from waist to shoulder. Preserve the
  // natural angle to the hitter as the player moves over his lead foot.
  const lean=rest?.061:out?.316+.17*bend:.563+.136*bend;
  const turn=(rest?-.26:.036)*variant+.039*shift;
  for(const [part,amount] of [['Spine',.62],['Spine1',.87],['Spine2',1]]){
   const q=new Quaternion().setFromAxisAngle(v(0,1,0),turn*amount)
    .multiply(new Quaternion().setFromAxisAngle(v(1,0,0),lean*amount));
   setOrientation(a,part,orientation(a,part).slerp(q,w));
  }
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const foot=pos(a,side+'Foot');
   const width=rest?.162:out?.227:.31;
   const dz=(rest?.086:.028)*k*(variant>0?1:-1);
   foot.lerp(v(k*width,.093,dz),w);
   if(brace){
    foot.lerp(v(k*.21,.104,k===1?.23:-.38),brace);
    foot.y=Math.max(.091,foot.y);
   }
   twoBone(a,side+'UpLeg',side+'Leg',side+'Foot',foot,v(k*(rest?.185:.328),.12,1));
   cleat(a,side,k*(rest?.083:out?.105:.203),0,w);
   const p=pos(a,side+'Shoulder'),d=pos(a,side+'Arm').sub(p);
   const drop=rest?.096:.091;
   const line=v(k*.141,-drop,.016).applyAxisAngle(v(0,1,0),turn);
   point(a,side+'Shoulder',d,line,w);
   const arm=pos(a,side+'Arm'),glove=k===1;
   const target=rest?
    v(k*.249+x,arm.y-.586,glove?.083:.069):
    out?v(k*(glove?.13:.112)+x,arm.y-(glove?.464:.421),arm.z+.333):
    v(k*(glove?.061:.135)+x,arm.y-(glove?.512:.42),arm.z+(glove?.282:.227));
   if(rest)looseArm(a,side,k,turn,glove?.14:.058,glove?.47:.31,w);
   else reach(a,side,target,w,v(k*.626,-.41,-.77));
   if(brace)reach(a,side,v(k*.336,glove?.174:.099,.56),brace,v(k*.77,.2,-.51));
   const name=side+'Hand',q=orientation(a,name);
   if(glove){
    // Rotate from a relaxed carry to an open glove. Use the hand
    // frames of the same rig's grounder and line-drive catches.
    const pocket=new Quaternion(.919,-.163,-.345,.103).normalize();
    const carry=new Quaternion(.811,.197,.513,.203).normalize();
    const active=rest?.22:out?.685:.894+.105*bend;
    setOrientation(a,name,q.slerp(carry.slerp(pocket,active),w));
   }else{
    const forward=pos(a,name).sub(pos(a,side+'ForeArm'));
    point(a,name,v(0,1,0).applyQuaternion(q),forward,w);
   }
  }
  headLook(a,rest?v(0,1.65,12):toModel(a,v(0,1.12,0)),w,false);
  levelGaze(a,w);
 }
 function looseArm(a,side,k,turn,reach,flex,w){
  const axis=v(0,1,0);
  point(a,side+'Arm',pos(a,side+'ForeArm').sub(pos(a,side+'Arm')),
   v(k*.213,-1,reach).applyAxisAngle(axis,turn),w);
  point(a,side+'ForeArm',pos(a,side+'Hand').sub(pos(a,side+'ForeArm')),
   v(-k*.066,-1,flex).applyAxisAngle(axis,turn),w);
 }
 // A base runner keeps one cleat in contact with the bag. Resolve the
 // stance in model space so a mirrored hitter and his non-mirrored runner
 // plant the same foot and turn the same way in the stadium.
 function onBase(a){
  const q=a.atBag,sign=a.model.scale.x<0?-1:1;
  // A long frame can cross the entire arrival before the run clip has
  // faded. Don't leave a fraction of that stride in the frozen posture.
  const w=!q.active||q.greet?1:clamp(a.action.getEffectiveWeight(),0,1);
  if(!w)return;
  const beat=Math.sin((a.readyTime||0)*2.38);
  // Body shape and the moving arm use the sampled animation time.
  // The base path owns the feet and the turn toward the dugout.
  const greeting=q.greet&&a.motion==='runner_dugout_salute'?saluteReach(a.action.time*1000):0;
  const x=sign*(-.202+.035*q.lift+.009*beat),y=.948+.006*greeting-.052*q.lift+.005*beat;
  const hip=bone(a,'Hips'),axis=v(0,1,0);
  // On the corners the foul line meets the outside edge of the bag,
  // while the second-base mark is at its centre. Keep the shoe (not
  // the ankle) over the raised surface as the player pivots.
  const scale=a.root.scale.x||1;
  const base=v((2-q.bag)*.269408/scale,0,0).applyAxisAngle(axis,-a.root.rotation.y);
  base.x*=sign;base.z-=.081;
  hip.position.lerp(v(x,y,-.014).add(base),w);
  const lean=.218-.132*greeting+.092*q.lift-.017*beat,turn=sign*q.turn*.392;
  for(const [part,amount] of [['Hips',0],['Spine',.57],['Spine1',.78],['Spine2',1]]){
   const rot=new Quaternion().setFromAxisAngle(axis,turn*amount)
    .multiply(new Quaternion().setFromAxisAngle(v(1,0,0),lean*amount));
   setOrientation(a,part,orientation(a,part).slerp(rot,w));
  }
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const anchor=k===sign;
   const foot=anchor?v(.014*sign,.091+.102/scale,0):v(-.443*sign,.091+.026/scale+q.lift*.082,.093);
   foot.add(base);
   const end=pos(a,side+'Foot').lerp(foot,w);
   twoBone(a,side+'UpLeg',side+'Leg',side+'Foot',end,v(k*.25,.12,1));
   cleat(a,side,k*(anchor?.144:.276),0,w);
   const d=pos(a,side+'Arm').sub(pos(a,side+'Shoulder'));
   point(a,side+'Shoulder',d,v(k*.139,-.108,.041).applyAxisAngle(axis,turn),w);
   const arm=pos(a,side+'Arm');
   const raise=(q.greet?.arm===anchor)?greeting:0;
   // Let gravity set the upper arm before bending the forearm.
   // Reaching backwards from two fixed wrists retracts both elbows.
   looseArm(a,side,k,turn,(anchor?.233:.154)+k*.018*beat,(anchor?.672:.503)+.026*beat,w);
   if(raise){
    const goal=v(k*.408,.229,.44).applyAxisAngle(axis,turn);
    goal.x+=x+base.x;goal.y+=arm.y;goal.z+=base.z;
    reach(a,side,goal,raise*w,v(k*.684,-.69,-.3).applyAxisAngle(axis,turn));
   }
   const hand=side+'Hand',fore=pos(a,hand).sub(pos(a,side+'ForeArm'));
   point(a,hand,v(0,1,0).applyQuaternion(orientation(a,hand)),fore,w);
  }
  headLook(a,toModel(a,v(q.x,q.y,q.z)),w,false);
  levelGaze(a,w);
 }
 // In the slot, the plate umpire's eyes stay above the mitt. The base
 // umpires stand a little taller. Keep both feet planted through the
 // ordinary strike signal. The original sweeping gesture projected the
 // arm across a left-handed hitter and kicked one shoe off the ground.
 function official(a,home,t){
  const stand=ease(t,.02,.308)*(1-ease(t,.655,.983));
  const show=ease(t,.117,.4)*(1-ease(t,.622,.893));
  const punch=ease(t,.29,.392)*(1-ease(t,.42,.63));
  const hip=bone(a,'Hips');
  const y=home?.73+.207*stand:.845;
  const x=home?-.022*(1-stand):.01;
  hip.position.set(x,y,home?-.087+.058*stand:-.068);
  setOrientation(a,'Hips',new Quaternion());
  const lean=home?.52-.44*stand:.427;
  for(const [part,weight] of [['Spine',.66],['Spine1',.91],['Spine2',1]]){
   setOrientation(a,part,new Quaternion().setFromAxisAngle(v(1,0,0),lean*weight));
  }
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const wrist=side+'Hand',elbow=side+'ForeArm',thigh=side+'UpLeg',shin=side+'Leg';
   const ankle=v(k*(home?.25:.233),.093,k*(home?.069:.026));
   twoBone(a,thigh,shin,side+'Foot',ankle,v(k*.42,.12,1));
   cleat(a,side,k*.158);
   const shoulder=side+'Shoulder';
   const axis=pos(a,side+'Arm').sub(pos(a,shoulder));
   point(a,shoulder,axis,v(k*.154,-.083+.042*(k<0?show:0),.017));
   const target=pos(a,shin).add(v(-k*.041,home?.119:.178,.017));
   const joint=v(k*.57,-.02,-.82);
   if(k<0){
    target.lerp(v(-.311,1.747+.064*punch,.225),show);
    joint.lerp(v(-1,-.139,.21),show);
   }else target.lerp(v(.199,1.057,.231),stand);
   reach(a,side,target,1,joint);
   const line=pos(a,wrist).sub(pos(a,elbow));
   point(a,wrist,v(0,1,0).applyQuaternion(orientation(a,wrist)),line);
  }
 }
 function toss(a,t,release){
  // One short step through the bag. The throwing hand drops behind the
  // belt, sweeps past the thigh, then points at the receiver's chest.
  const f=t/release,w=clamp(a.action.getEffectiveWeight(),0,1);
  if(!w)return;
  const load=ease(f,.04,.45),stride=ease(f,.22,.91),feed=ease(f,.45,1.14);
  const rise=ease(f,.15,1.17),finish=ease(f,.98,1.42),relax=ease(f,1.39,1.77);
  const hip=bone(a,'Hips');
  hip.position.lerp(v(-.067+.105*stride,.812+.077*rise,.009+.103*stride),w);
  const turn=.121+.235*load-.524*feed;
  for(const [name,m] of [['Spine',.55],['Spine1',.8],['Spine2',1]]){
    const q=new Quaternion().setFromAxisAngle(v(0,1,0),turn*m)
      .multiply(new Quaternion().setFromAxisAngle(v(1,0,0),(.29-.159*rise)*m));
    setOrientation(a,name,orientation(a,name).slerp(q,w));
  }
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const p=pos(a,side+'Shoulder'),d=pos(a,side+'Arm').sub(p);
    point(a,side+'Shoulder',d,v(sign*.146,-.067,.021).applyAxisAngle(v(0,1,0),turn),w);
    const left=sign>0,top=side+'UpLeg',knee=side+'Leg',ankle=side+'Foot';
    const foot=left?v(.163,.092+.081*Math.sin(stride*Math.PI),.075+.296*stride):
      v(-.188,.094+.053*finish,-.156+.087*finish);
    twoBone(a,top,knee,ankle,pos(a,ankle).lerp(foot,w),v(.213*sign,0,1));
    cleat(a,side,left?.029:-.285,left?0:.287*finish,w);
  }
  const hand=v(-.089-.244*load+.138*feed,.989-.292*load+.373*feed+.214*finish-.161*relax,.395-.607*load+.939*feed-.135*relax);
  reach(a,'Right',hand,w,v(-.94,-.225,-.52));
  const forearm=pos(a,'RightHand').sub(pos(a,'RightForeArm'));
  point(a,'RightHand',v(0,1,0).applyQuaternion(orientation(a,'RightHand')),forearm,w);
  reach(a,'Left',v(.061+.284*load,1.005+.092*feed,.462-.114*feed),w,v(.74,-.387,-.515));
  setOrientation(a,'LeftHand',orientation(a,'LeftHand').slerp(new Quaternion(.887,.038,.386,.249).normalize(),w));
  headLook(a,v(0,1.21,9),w);levelGaze(a,w);
 }
 // Tag a runner mid-stride at the hip. The base-tag motion instead
 // sweeps near the dirt to meet a hand or the front edge of a cleat.
 function tagRunner(a,t,contact){
  const w=ease(t,.03,contact*.94)*(1-ease(t,contact+.092,contact+.214));
  if(!w)return;
  const pocket=a.gloveGrip||bone(a,'LeftHand');
  const target=toModel(a,a.tagTarget.clone()),offset=pos(a,pocket).sub(pos(a,'LeftHand'));
  reach(a,'Left',target.clone().sub(offset),w,v(.73,-.38,-.26));
  headLook(a,target,.84*w);
 }
 function dive(a,t){
  const w=ease(t,.312,.851);
  if(w<=0)return;
  for(const [side,sign] of [['Left',1],['Right',-1]]){
   reach(a,side,v(.094*sign,.127,-.044),w,v(sign*.35,.87,-.19));
  }
 }
 // The stretch and the upright reaction both start with level soles. A
 // rotation crossfade between them lengthens the stride below the clay.
 // Keep the back cleat on the bag as the lead leg steps back under the hips.
 function receiveAtBag(a,t,controls){
  const finish=a.motion==='fielder_double_play',turn=a.catchRecovery;
  if(finish&&turn)a.root.rotation.y=turn.start+turn.turn*ease(t,.026,.39);
  // At second base a throw can replace the upright reaction. Turn from the
  // incoming throw and release the pivot before the scheduled arm release.
  const relay=a.motion==='throw'&&a.pivotThrow;
  const phase=relay?t/relay.release:0;
  if(relay)a.root.rotation.y=relay.start+relay.turn*ease(phase,0,.76);
  const p=a.root.position,scale=a.root.scale.x||1;
  const weight=clamp(a.action.getEffectiveWeight(),0,1);
  for(let i=1;i<=3;i++){
   const [x,z]=controls[i][1],cx=x+(2-i)*.269408;
   const dist=Math.hypot(cx-p.x,z-p.z);
   if(dist>1.18)continue;
   const center=toModel(a,v(cx,.102,z));
   const hold=relay?1-ease(phase,.08,.92):finish?1:ease(t,.037,.268)*weight;
   const plant=(1-ease(dist,.77,1.18))*hold;
   // Move the pelvis with the pivot, so a short player need not stretch
   // his leg past its full length when the throw arrives from an angle.
   const ankle=pos(a,'RightFoot');
   center.z-=.038;
   bone(a,'Hips').position.addScaledVector(center.clone().sub(ankle).setY(0),plant);
   for(const side of ['Right','Left']){
    const end=side+'Foot',foot=pos(a,end),q=orientation(a,end);
    if(side==='Right')foot.y+=(center.y+.089-foot.y)*plant;
    else if(finish){
     if(turn)foot.y+=.21*Math.sin(Math.PI*weight);
     foot.x+=.112*weight;foot.z+=.103*weight;
    }else if(relay)foot.y+=.155*Math.sin(Math.PI*weight);
    foot.y=Math.max(foot.y,.089+(.044-p.y)/scale);
    limbIK(a,[side+'UpLeg',side+'Leg',end],foot);
    setOrientation(a,end,q);
   }
   break;
  }
 }
 function showCatch(a,t){
  // Let the legs fold under the fielder before rising. The hips and the
  // shoulder on the ground take the first part of the turn towards home.
  const rec=a.catchRecovery;
  if(!rec)return;
  const stand=ease(t,.153,.669),fold=ease(t,.022,.382);
  const hp=bone(a,'Hips'),current=hp.position.clone();
  hp.position.y=.158+.236*fold+.544*stand;
  hp.position.x=current.x+.059*fold*(1-stand);
  hp.position.z=current.z-.092*fold*(1-stand);
  a.root.rotation.y=rec.start+rec.turn*ease(t,.15,.616);
  for(const [s,sign] of [['Left',1],['Right',-1]]){
   const dest=pos(a,s+'Foot');
   const ankle=v(sign*.204,.097,sign>0?.256:-.38).lerp(v(sign*.181,.093,0),stand);
   dest.lerp(ankle,fold);dest.y=Math.max(.092,dest.y);
   knee(a,s,dest,unit(sign*.52,.4*fold,1),unit(sign*.19,-.37,1));
   cleat(a,s,sign*.245,0,fold);
  }
  const head=pos(a,'Head');
  const target=v(.397,head.y+.068,head.z+.276);
  reach(a,'Left',target,.83*ease(t,.025,.223)*(1-ease(t,.589,.839)),v(.94,-.69,.1));
  const down=(1-stand)*ease(t,.023,.168);
  if(down)reach(a,'Right',v(-.373,.107,.032),down,v(-.82,.1,-.42));
 }
 return {onRubber,delivery,recovery,calibrate,batter,bunt,receive,fieldReady,onBase,official,dive,toss,tagRunner,showCatch,receiveAtBag,levelGaze};
}

// Some imported takes face the backstop. Reuse the correctly aligned
// shoulder track, then differentiate load, stride and finish on the rig.
export function battingTakes(clips,events){
 const swing=clips.find(c=>c.name==='swing'),stance=clips.find(c=>c.name==='batting_stance');
 if(!swing?.userData?.mx||!stance?.userData?.mx)return;
 swing.userData.contact=events.swing.contact;
 for(const [name,base] of [['swing_hit_1',swing],['swing_hit_2',swing],['batting_stance_alt',stance]]){
  const i=clips.findIndex(c=>c.name===name);
  const take=new AnimationClip(name,base.duration,base.tracks,base.blendMode);
  take.userData={...base.userData};
  if(i<0)clips.push(take);
  else clips[i]=take;
  events[name]={...events[base.name]};
 }
}

export function pitchPoint(pitch,contact){
 const x=Number.isFinite(pitch?.x)?pitch.x:.5,y=Number.isFinite(pitch?.y)?pitch.y:.5;
 return v((.5-x)*.432,1.34-y*.82,contact?.3:-.9);
}
