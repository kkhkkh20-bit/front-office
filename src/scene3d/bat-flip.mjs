import {Quaternion,Vector3} from 'three';

const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const length=.864,pivot=.516;
const gravity=9.81;
// The rig origin is at the knob. Free flight rotates around the centre
// of mass, using the transform at release even for a mirrored batter.
export function sendBat(object,side,form,start,ms,flair=0){
 const q=object.quaternion.clone(),axis=v(0,1,0).applyQuaternion(q);
 const from=object.position.clone().addScaledVector(axis,pivot);
 const omega=v(-side*.19,.098,1).projectOnPlane(axis).normalize();
 const power=form==='upright'||form==='open'?.43:form==='spread'?.08:.28;
 const velocity=v(side*(2.06+power+.16*flair),3.12+power+.68*flair,-.88+.16*flair);
 const spin=-side*(8.54+2.44*power+1.56*flair);
 const dir=v(),middle=v(),rotation=new Quaternion();
 function airborne(t){
  rotation.setFromAxisAngle(omega,t*spin).multiply(q);
  dir.set(0,1,0).applyQuaternion(rotation);
  middle.copy(from).addScaledVector(velocity,t);
  middle.y-=gravity*.5*t*t;
  return middle.y-Math.max(.021+pivot*dir.y,.036-(length-pivot)*dir.y);
 }
 // Resolve contact at the earlier end even if a slow frame spans a bounce.
 let lo=0,hi=.01;
 while(hi<2&&airborne(hi)>0){lo=hi;hi+=.01;}
 for(let n=0;n<14;n++){
  const t=(lo+hi)*.5;
  if(airborne(t)>0)lo=t;else hi=t;
 }
 const floorTime=lo;
 airborne(floorTime);
 const hit=middle.clone(),impact=rotation.clone();
 const flat=dir.clone().setY(0).normalize();
 const rest=new Quaternion().setFromUnitVectors(dir,flat).multiply(impact);
 const tumble=.254;
 const prop={kind:'bat',object,side,start,rate:1250/ms,landed:false,floorTime};
 prop.at=now=>{
  const t=Math.max(0,(now-start)*.001)*prop.rate;
  if(t<floorTime)airborne(t);
  else{
   const f=Math.min(1,(t-floorTime)/tumble);
   const slip=1-(1-f)**2;
   rotation.copy(impact).slerp(rest,slip);
   dir.set(0,1,0).applyQuaternion(rotation);
   middle.copy(hit).addScaledVector(velocity,.079*slip);
   middle.y=Math.max(.021+pivot*dir.y,.036-(length-pivot)*dir.y)+.078*4*f*(1-f);
   prop.landed=f>=1;
  }
  object.position.copy(middle).addScaledVector(dir,-pivot);
  object.quaternion.copy(rotation);
 };
 return prop;
}
export function batCamera(s){
 const {side,start,rate}=s.flip;
 const f=Math.min(1,(performance.now()-start)*.001*rate);
 const cam=s.camera;
 const target=v(side*(1.32+.45*f),1.39+.064*Math.sin(Math.PI*f),-.13);
 const distance=6.08*Math.max(1,1.26/cam.aspect);
 const angle=30.6;
 if(cam.fov!==angle||cam.view?.enabled){cam.clearViewOffset();cam.fov=angle;cam.updateProjectionMatrix();}
 cam.position.copy(target).addScaledVector(v(-side*.31,.048,1),distance);
 cam.lookAt(target);cam.updateMatrixWorld();
 s.viewShift=0;s.look=target;
}
