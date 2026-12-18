import {Vector3} from 'three';
const v=(x,y,z)=>new Vector3(x,y,z);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// The eye-level shot loses a high drive a few frames after contact. Follow
// from the field immediately. Only the broadcast lens cuts to the bat toss.
export function contactHold(lens,ms){
 return lens==='hitter'?0:ms;
}

/* Plan a real centre-field lens from the width available to the battery.
   Keep the release hand, home plate and both players in frame on the narrow
   phone view. The camera stays on its tripod for the whole pitch. */
export function pitchShot(view,aspect,left,school=false){
 if(view==='park'&&school)return {pos:v(0,12.7,-28.2),look:v(0,1,48),fov:clamp(83/aspect,51,78)};
 const side=left?-1:1;
 if(view==='park')return {pos:v(0,16.2,-32.5),look:v(0,7.6,50),fov:clamp(90/aspect,63,96)};
 if(view==='wide')return {pos:v(0,4.4,-9.8),look:v(0,1.3,24),fov:aspect<1?65:46};
 if(view==='hitter'){
  // Just inside the batter's near eye, clear of the helmet on either side.
  // Keep the plate below the pitcher on a fixed optical axis, with no roll.
  const eye=v(.428*side,1.59,-1.63);
  return {pos:eye,look:v(.056*side,-2.824,17.52),fov:clamp(36/Math.min(1,aspect*.98),36,67)};
 }
 if(view==='plate')return {pos:v(-.35*side,2.42,-5.9),look:v(.16*side,1,3.5),fov:clamp(31/Math.min(1,aspect*.92),31,60)};
 const z=52,mound=z-18.44,aim=z-10;
 const focal=clamp(7.56+aspect*1.86,8,11.46)*Math.min(1,aspect/.79);
 const x=clamp((.426*aspect/focal-.95/z)/(1/mound-1/z),1.78,6.7);
 const slopeX=((.95-x)/z-x/mound)/2-.01*aspect/focal;
 const y=3.39;
 const slopeY=((.044-y)/z+(.26-y)/mound)/2+.278/focal;
 return {pos:v(side*x,y,z),look:v(side*(x+aim*slopeX),y+aim*slopeY,10),
   fov:360/Math.PI*Math.atan(.5/focal)};
}
/* Inning-start defensive layout ('수비 배치', 11-16): high behind home, whole field. Landscape is unchanged.
   Portrait (cafe 12-18, 390x844 Sajik): the two dugout roof signs (ballpark.mjs addBaselines: 18.4 x 5.29 m team-colour
   panels at y 2.96, centred at (+-31.8, 10.2)/sqrt2 and turned 45 deg) sat on the left and right edges and were cut off on
   taller phone canvases (clip x 0.90 at aspect .86, 1.03 at .75). Back the camera away along its own line of sight
   (same aim and lens) until both roofs fit inside |x| <= .86; the fielders stay well inside. */
export function defenseShot(aspect){
 if(!(aspect<1))return {pos:v(0,34,-24),look:v(0,0,40),fov:50};
 const look=v(0,0,44),fov=70,t=Math.tan(fov*Math.PI/360)*aspect,roofs=[];
 for(const sign of [-1,1]){const cx=sign*31.8*Math.SQRT1_2,cz=10.2*Math.SQRT1_2,a=-sign*Math.PI/4,c=Math.cos(a),n=Math.sin(a);
  for(const [x,z] of [[-9.2,-2.645],[9.2,-2.645],[9.2,2.645],[-9.2,2.645]])roofs.push([cx+x*c+z*n,2.96,cz-x*n+z*c]);}
 const edge=pos=>{const fx=look.x-pos.x,fy=look.y-pos.y,fz=look.z-pos.z,fl=Math.hypot(fx,fy,fz),rl=Math.hypot(fx,fz);let m=0;
  for(const [x,y,z] of roofs){const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z,depth=(dx*fx+dy*fy+dz*fz)/fl,side=(dz*fx-dx*fz)/rl;m=Math.max(m,Math.abs(side)/(depth*t));}
  return m;};
 let k=1,pos=v(0,44,-30);
 while(k<1.7&&edge(pos)>.86){k+=.02;pos=v(0,44*k,44-74*k);}
 return {pos,look,fov};
}
// A high ball is photographed from the upper concourse. Keep the tripod on
// one side of the play. Pan with the trajectory and tighten only as the
// fielder closes on the ball. A home run retains the wall and its landing row.
export function airborneShot(s,dt,snap){
 const m=s.ballMotion,p=s.follow;
 const land=m?.to||p,r=Math.max(1,Math.hypot(land.x,land.z));
 const homer=m?.result==='HR'||s.landing?.result==='HR';
 const pos=v(-land.x/r*11+2.3,9.35,-land.z/r*11);
 const look=p.clone();
 const y=Math.max(0,p.y);
 look.y=homer?1.43+y*.494:1.175+y*.506;
 const portrait=Math.max(1,Math.min(1.55,1.08/s.camera.aspect));
 let h=(homer?26+.82*y:6.5+1.357*y)*portrait;
 const backing=!homer&&s.backupKey?s.actors.get(s.backupKey):null;
 if(backing?.root.visible){
   const other=backing.root.position,dx=other.x-look.x,dz=other.z-look.z;
   const side=Math.abs(dx*land.z-dz*land.x)/r;
   const weight=clamp(1-(Math.hypot(dx,dz)-25)/15,0,1)*clamp(1-y/24,0,1);
   // At the catch allow enough room to see a teammate arriving behind
   // the glove. Never lose a high ball or shrink the main fielder to a dot.
   look.x+=dx*.32*weight;look.z+=dz*.32*weight;
   const width=Math.min(19*portrait,(side+3)*1.62/Math.max(.65,s.camera.aspect));
   h+=Math.max(0,width-h)*weight;
 }
 const dist=Math.max(6,pos.distanceTo(look));
 const fov=clamp(360/Math.PI*Math.atan(.5*h/dist),3.64,69);
 // Use a faster expansion than contraction so a rising fly never runs
 // out of headroom. Never zoom tighter than the ball and glove require.
 const k=1-Math.exp(-6.6*dt);
 const field=s.camera;
 field.fov=snap?fov:Math.max(fov,field.fov+(fov-field.fov)*k);
 field.updateProjectionMatrix();
 if(Math.abs(fov-field.fov)>.045)s.cameraFrames=Math.max(s.cameraFrames,2);
 return {pos,look};
}
