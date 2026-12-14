import * as T from 'three';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
const seed=(n,k=1)=>{const a=Math.sin((n+1)*13.713+k*73.13)*3719.82;return a-Math.floor(a);};
const turn=Math.PI*2;
const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
 const part=new T.Mesh(geo,mat);part.position.set(x,y,z);parent.add(part);return part;
};
function fabric(opts){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=330;
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.fillStyle=opts.primary;c.fillRect(0,0,w,h);
 c.fillStyle=opts.secondary;c.fillRect(0,15,w,12);c.fillRect(0,h-27,w,12);
 c.fillStyle='#ffe4a0';c.fillRect(0,8,w,3);c.fillRect(0,h-11,w,3);
 c.textAlign='center';
 if(opts.logo?.naturalWidth){
  const im=opts.logo,s=Math.min(305/im.naturalWidth,209/im.naturalHeight);
  c.drawImage(im,(w-im.naturalWidth*s)*.5,134-im.naturalHeight*s*.5,im.naturalWidth*s,im.naturalHeight*s);
 }else{
  c.fillStyle=opts.ink;c.font='900 72px sans-serif';c.fillText(opts.name,w/2,172,435);
 }
 c.fillStyle=opts.ink;c.font='900 31px sans-serif';c.fillText(opts.y+' CHAMPIONS',w/2,283);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 return map;
}
function pennant(opts,flank){
 const flag=new T.Group();flag.name='ChampionsFlag';
 const pole=new T.MeshStandardMaterial({color:'#e4c079',roughness:.38,metalness:.58});
 mesh(flag,new T.CylinderGeometry(.016,.02,2.83,9),pole,0,.49);
 mesh(flag,new T.SphereGeometry(.047,10,7),pole,0,1.94);
 const cloth=new T.PlaneGeometry(1.72,1.12,21,8);
 const mat=new T.MeshBasicMaterial({map:fabric(opts),side:T.DoubleSide,toneMapped:false});
 const plane=mesh(flag,cloth,mat,0,1.29);plane.frustumCulled=false;
 const verts=cloth.attributes.position,basis=verts.array.slice();
 return {root:flag,wave(t){
  for(let i=0;i<verts.count;i++){
   const x=basis[i*3],y=basis[i*3+1],f=(.86+x*flank)/1.72;
   const ripple=Math.sin(t*8.2-6.2*f+1.78*y);
   verts.setXYZ(i,flank*f*(1.61+.047*ripple),y+f*(.051*ripple-.068),f*(.23*ripple+.07*Math.cos(t*6-f*13)));
  }
  verts.needsUpdate=true;
 }};
}
function createCup(opts){
 const cup=new T.Group();cup.name='ChampionsCup';
 const gold=new T.MeshStandardMaterial({color:'#f4b83b',roughness:.26,metalness:.62});
 const sun=new T.MeshStandardMaterial({color:'#fff0ae',roughness:.22,metalness:.73});
 const onyx=new T.MeshStandardMaterial({color:'#192539',roughness:.32,metalness:.41});
 const side=new T.MeshStandardMaterial({color:opts.primary,roughness:.7,side:T.DoubleSide});
 const lathe=(profile,mat)=>mesh(cup,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),36),mat);
 const lip=(r,y,b=.009)=>{mesh(cup,new T.TorusGeometry(r,b,8,36),sun,0,y).rotation.x=Math.PI/2;};
 lathe([[0,-.096],[.16,-.096],[.163,-.074],[.148,-.05],[.148,.002],[.127,.018],[0,.02]],onyx);
 lip(.159,-.077);lip(.144,.006,.007);
 lathe([[.119,.01],[.114,.037],[.055,.071],[.042,.103],[.044,.174],[.08,.19],
   [.134,.209],[.169,.242],[.198,.288],[.214,.367],[.224,.456],[.212,.456],[.181,.327],[.138,.273],[.05,.25],[0,.25]],gold);
 lip(.118,.03);lip(.06,.099);lip(.224,.454,.012);lip(.22,.427,.005);
 for(const x of [-1,1]){
  const line=new T.CatmullRomCurve3([[.194,.388],[.281,.425],[.316,.372],[.283,.289],[.163,.224]]
    .map(([p,y])=>v(p*x,y,0)));
  mesh(cup,new T.TubeGeometry(line,20,.017,7,false),sun);
  const strip=mesh(cup,new T.BoxGeometry(.049,.347,.006),side,x*.305,.218,.018);
  strip.rotation.z=x*.19;
  mesh(cup,new T.BoxGeometry(.048,.022,.009),sun,x*.334,.059,.018);
 }
 const med=mesh(cup,new T.CylinderGeometry(.06,.06,.019,22),sun,0,.344,.213);
 med.rotation.x=Math.PI/2;
 const ball=mesh(cup,new T.SphereGeometry(.043,15,12),new T.MeshStandardMaterial({color:'#fff7dd'}),0,.345,.217);
 ball.scale.z=.56;
 const seam=new T.MeshBasicMaterial({color:'#bc362e'});
 for(const d of [-1,1]){
  const path=[];
  for(let k=-5;k<=5;k++){
   const y=k*.006,x=(.014+.014*(k/5)**2)*d;
   path.push(v(x,.345+y,.219+.56*Math.sqrt(.043**2-y*y-x*x)));
  }
  mesh(cup,new T.TubeGeometry(new T.CatmullRomCurve3(path),14,.002,4),seam);
 }
 return cup;
}
// Each paper flutters independently. Use a single draw call and keep the
// foreground sparse enough to read both the trophy and the team crest.
function paper(scene,opts){
 const count=527;
 const foil=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),count);
 foil.frustumCulled=false;foil.name='TitlePaper';foil.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const colors=['#f3c14c','#fff9d9',opts.primary,'#ffdc75',opts.secondary];
 const pieces=Array.from({length:count},(_,i)=>{
   foil.setColorAt(i,new T.Color(colors[i%colors.length]));
   return {x:19*seed(i)-9.5,z:12*seed(i,2)-3.6,ph:seed(i,3)*turn,speed:1.3+seed(i,4)*1.1,w:.041+.035*seed(i,5)};
 });
 scene.add(foil);
 const obj=new T.Object3D();
 return {root:foil,update(t,anchor,visible){
  foil.visible=visible;if(!visible)return;
  pieces.forEach((p,i)=>{
   const age=p.ph+t*p.speed;
   obj.position.set(anchor.x+p.x+.63*Math.sin(age*1.29),6.3-(age%6.94),anchor.z+p.z+.52*Math.sin(age+p.ph));
   obj.rotation.set(age*3.83,p.ph+age*4.33,age);
   obj.scale.set(p.w,p.w*.48,1);obj.updateMatrix();foil.setMatrixAt(i,obj.matrix);
  });
  foil.instanceMatrix.needsUpdate=true;
 }};
}
function release(root){
 if(!root)return;
 root.removeFromParent();
 const materials=new Set();
 root.traverse(q=>{q.geometry?.dispose();if(q.material)materials.add(q.material);});
 for(const m of materials){m.map?.dispose();m.dispose();}
 if(root.isInstancedMesh)root.dispose();
}
// A cut to the mound, followed by a tracking shot along the winning side.
// Distances are in field metres. Keep the pack loose, with each runner
// following a separate lane and starting from their own dugout or position.
export function titleLayout(i,home,n=30){
 const side=home?-1:1;
 const ring=i<2?0:i<8?1:i<18?2:3,offset=[0,2,8,18][ring];
 const count=ring===3?Math.max(12,n-18):[2,6,10][ring];
 const angle=turn*(i-offset)/count+.53*ring+.16*(seed(i)-.5);
 const radius=[.4,1.2,2.1,3.08][ring]+(seed(i,9)-.5)*.16;
 const mound=v(radius*Math.cos(angle),Math.max(0,.24-.091*radius),18.44+radius*Math.sin(angle));
 const slot=i%8-3.5,row=Math.floor(i/8);
 const gate=v(side*(21.98+slot*1.13-row*.78),0,7.22+slot*1.13+row*.85);
 const band=i===0?0:Math.floor((i-1)/7)+1;
 const rank=i===0?0:(i-1)%7-3;
 const across=rank*1.18+(!i?0:seed(i,7)*.285-.15+(band%2===0?.28:-.12));
 const depth=band===0?0:1.36*band-Math.abs(rank)*.126+.56*seed(i,3);
 return {gate,mound,across,depth,flank:i===1?1:i===7?-1:0};
}
export function createVictory(s,roster,opts,rig){
 const {pose,bone,pos,ik,updatePose}=rig;
 const center=v(0,0,18.44),side=opts.home?-1:1;
 const root=new T.Group();root.name='VictoryParade';s.scene.add(root);
 const cup=createCup(opts);root.add(cup);
 const rain=opts.still?null:paper(root,opts);
 const hidden=[...(s.umps||[]),...(s.coaches||[])].map(a=>[a.root,a.root.visible]);
 for(const [group] of hidden)group.visible=false;
 let stage='',start=0,duration=1,phase=0,clock=0;
 const point=(a,key)=>pos(a,bone(a,key),v());
 const hand=(a,arm,position)=>ik(a,[arm+'Arm',arm+'ForeArm',arm+'Hand'],position,.37);
 const party=roster.map(({a,from},i)=>{
  const p=titleLayout(i,opts.home,roster.length);
  const origin=from||p.gate;
  // A TV cut omits the first part of the trip from the outfield wall.
  const dist=origin.distanceTo(p.mound);
  if(dist>30)origin.lerp(p.mound,1-30/dist);
  const flag=p.flank?pennant(opts,p.flank):null;
  if(flag)root.add(flag.root);
  a.root.position.copy(origin);
  a.root.rotation.y=Math.atan2(p.mound.x-origin.x,p.mound.z-origin.z);
  a.noLabel=true;if(a.label)a.label.hidden=true;
  if(a.labelLine)a.labelLine.style.display='none';
  const e={...p,a,i,flag,origin,delay:from?0:.012*(i%6)+seed(i,2)*.054,
   distance:origin.distanceTo(p.mound),beat:turn*seed(i,5),post:a.post};
  a.post=()=>hands(e);
  return e;
 });
 const anchor=center.clone();
 function hands(e){
  const {a,i,beat,flag,flank}=e;
  if(stage!=='lap'&&stage!=='salute')return;
  const q=clock*6.42+beat;
  if(i===0){
   // Both wrists follow the same plinth under the cup. Use model space for
   // the shoulders and real metres for the trophy itself.
   const mid=point(a,'LeftArm').lerp(point(a,'RightArm'),.5);
   const up=stage==='lap'?.509+.035*Math.sin(q):.441+.092*ease(phase*2.6);
   mid.add(v(0,up,.30-(up-.36)*.56));
   for(const [arm,sign] of [['Left',1],['Right',-1]]){
    hand(a,arm,mid.clone().add(v(sign*.158/a.look.scale,-.057,-.034)));
   }
   cup.position.copy(a.model.localToWorld(mid));
   cup.quaternion.copy(a.root.quaternion);
   cup.rotateZ(.027*Math.sin(q));
  }else if(flag){
   const arm=flank===1?'Left':'Right';
   const grip=point(a,arm+'Arm').add(v(flank*.131,-.072+.068*Math.cos(q),.34));
   hand(a,arm,grip);
   flag.root.position.copy(a.model.localToWorld(grip.add(v(flank*.016,.023,.073))));
   flag.root.quaternion.copy(a.root.quaternion);
   flag.root.rotateZ(-flank*(.198+.099*Math.sin(clock*3.74+beat)));
   flag.root.rotateX(-.10+.06*Math.cos(clock*4.17+beat));
   flag.wave(clock+beat);
  }else if(stage==='lap'&&i%3!==0){
   const arm=e.across<0?'Left':'Right';
   const wave=Math.sin(q*.7);
   const dir=arm==='Left'?1:-1;
   const lifted=.31+.14*Math.sin(q*.5);
   hand(a,arm,point(a,arm+'Arm').add(v(dir*(.19+.11*wave),lifted,.225)));
  }
 }
 function clip(e,name,rate=1){
  const {a}=e;
  const act=pose(a,name,false,{loop:true,rate,fade:0});
  if(act){
   act.time=seed(e.i,6)*(act.getClip().duration||1);
   updatePose(a,0);
   if(opts.still)act.paused=true;
  }
 }
 function gathering(e,u){
  const {a,origin,mound,delay,distance}=e;
  // Players already close to the mound reach it first and turn to greet
  // their teammates. The last arrivals include the outfield and the bench.
  const span=Math.max(.16,distance/33);
  const t=clamp((u-delay)/span);
  const frac=t<.1?t*t/.18:t>.9?1-(1-t)**2/.18:(t-.05)/.9;
  a.root.position.lerpVectors(origin,mound,frac);
  if(t===1&&!e.arrived){
   e.arrived=true;
   a.root.rotation.y=Math.atan2(-mound.x,center.z-mound.z)+.51*(seed(e.i,2)-.5);
   clip(e,e.i%5===1?'pitcher_fist_pump':'celebrate',.78+.32*seed(e.i,3));
  }
 }
 function procession(e,u){
  const {a,across,depth,beat,i}=e;
  const stride=stage==='lap'?.097*Math.sin(clock*3.47+beat):0;
  const drift=stage==='lap'?.11*Math.sin(clock*2.26+beat):0;
  const offset=across+drift;
  a.root.position.copy(anchor);
  a.root.position.x+=.946*offset-.325*side*(depth+stride);
  a.root.position.z+=.325*side*offset+.946*(depth+stride);
  a.root.rotation.y=Math.PI-side*.331+(stage==='salute'?(seed(i,7)-.5)*.51:.047*Math.sin(clock*3+beat));
 }
 function move(now){
  phase=opts.still?1:clamp((now-start)/duration);
  clock=opts.still?0:phase*duration/1000;
  const parade=stage==='lap'||stage==='salute';
  if(parade){
   const u=stage==='lap'?phase:1;
   anchor.set(side*(14+4.5*u),0,36.5-13.1*u);
   for(const e of party)procession(e,u);
  }else{
   anchor.copy(center);
   if(stage==='rush')for(const e of party)gathering(e,phase);
  }
  rain?.update(clock,anchor,stage!=='rush');
 }
 function begin(name,ms){
  stage=name;start=performance.now();duration=Math.max(ms,1);phase=clock=0;
  const parade=name==='lap'||name==='salute';
  s.incident.stage=stage;s.incident.phase={rush:'합류',embrace:'환호',lap:'우승 퍼레이드',salute:'우승 인사'}[stage];
  cup.visible=parade;
  for(const e of party){
   if(e.flag)e.flag.root.visible=parade;
   if(name==='embrace')gathering(e,1);
  }
  move(start);
  for(const e of party){
   const {i,flag}=e;
   const tempo=.86+.31*seed(i,4);
   if(stage==='rush'&&!e.arrived){
    const sprint=e.distance>4;
    clip(e,sprint?'run_sprint':'run',Math.max(.85,Math.min(3.7,1.46*4000/duration)));
   }else if(stage==='lap'){
    clip(e,'jog',Math.min(3.5,1.12*5150/duration));
   }else if(stage==='salute'){
    clip(e,i===0?'idle':flag?'idle':i%4===0?'ballkid_wave':i%6===5?'pitcher_fist_pump':'celebrate',tempo);
   }
  }
  s.dirty=true;
 }
 function camera(){
  const cam=s.camera,aspect=cam.aspect,narrow=aspect<1.15;
  const t=opts.still?.79:phase;
  let eye,look,angle=42;
  if(stage==='rush'){
   const r=ease(t),x=side*(12-11*r);
   eye=v(x+side*5,9.3-2.3*r,-11+13*r);
   look=v(x,.98,12+6.3*r);angle=43-6*r;
  }else if(stage==='embrace'){
   const a=(t-.5)*1.2*side;
   eye=v(10.7*Math.sin(a),4.67-1.29*t,18.44-10.7*Math.cos(a));
   look=v(0,1.18,18.44);angle=28;
  }else{
   const close=stage==='salute',d=close?8.17-.69*ease(t):12.5-1.52*ease(t);
   const drift=close?.27*side:(t-.5)*2.64;
   eye=anchor.clone().add(v(.325*side*d+drift,close?1.64:2.02+1.17*(1-t),-.946*d));
   look=anchor.clone().add(v(-side*.41,close?1.48:1.45,1.28));
   angle=close?28.8:32.7;
  }
  if(narrow)angle=Math.min(77,angle*Math.min(2,1.25/aspect));
  if(cam.fov!==angle||cam.view?.enabled){cam.clearViewOffset();cam.fov=angle;cam.updateProjectionMatrix();}
  s.viewShift=0;s.look=look;cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
 }
 return {begin,move,camera,dispose(){
   for(const [group,visible] of hidden)group.visible=visible;
   for(const e of party)e.a.post=e.post;
   release(root);
 }};
}
