import {Color,Object3D} from 'three';
import {masonry,picture} from './architecture.mjs';

// Read the silhouette of the actual field, including low side padding.
// Trace a service path just outside, without cutting through the fences.
export function grounds(s,frame,group,owned,points){
 const {day}=s;
 const course=masonry(s,group,owned);
 const tex=picture(s,1024,1024),{g,map}=tex;
 g.fillStyle=day?'#627450':'#182e30';g.fillRect(0,0,1024,1024);
 const seed=i=>Math.abs(Math.sin(i*51749.4)*51797.13)%1;
 for(let i=0;i<7600;i++){
  const a=seed(i+7),x=seed(i+23)*1024,y=seed(i+147)*1024;
  const r=i>5600?30:i>2800?15:4;
  g.fillStyle=a>.5?'#1328221e':'#cafa8610';g.fillRect(x,y,r*a,r);
 }
 const w=206;
 course.quad([-w,-.135,w],[w,-.135,w],[w,-.135,-w],[-w,-.135,-w],'#ffffff');
 course.build('CampusGrass',{map});
 function path(i,col,lo,hi,y){
  const point=(j,d)=>{
   const [x,z]=points[j%points.length],m=d/Math.hypot(x,z-31);
   return [x*(1+m),y,z+(z-31)*m];
  };
  frame.quad(point(i,lo),point(i+1,lo),point(i+1,hi),point(i,hi),col);
 }
 for(let i=0;i<points.length;i++){
  const [x,z]=points[i];
  path(i,day?'#42543b':'#15292b',.03,2,-.075);
  path(i,day?'#9a9a8f':'#353b43',2,5.05,-.068);
  path(i,day?'#636356':'#29333b',5.05,6.5,-.062);
  if(z>112)continue;
  path(i,day?'#a35444':'#522f33',6.5,13.61,-.055);
  for(let j=0;j<=5;j++)path(i,day?'#e7dbc1':'#897674',6.5+j*1.405,6.579+j*1.405,-.008);
  if(i%3||Math.abs(x)<38||Math.abs(x)>75)continue;
  const dx=x/Math.hypot(x,z-31),dz=(z-31)/Math.hypot(x,z-31);
  const px=x+dx*5.64,pz=z+dz*5.64;
  frame.beam([px,0,pz],[px,3.94,pz],.093,'#546677');
  frame.box(px,3.88,pz,.568,.29,.568,day?'#98a7b7':'#ffe0ad');
 }
}
export function sideline(s,frame,frames){
 const {day}=s,park=s.desired.park;
 const color=new Color(park.primary).lerp(new Color('#53726d'),.81).multiplyScalar(day?.54:.307);
 const seat=day?'#717873':'#455162';
 const metal=day?'#99a3a5':'#53677e',cover=day?'#407583':'#2c5869';
 const obj=new Object3D();obj.scale.setScalar(.325);
 for(const side of [-1,1]){
  const at=(u,v,h)=>[side*(u+v)*Math.SQRT1_2,h,(u-v)*Math.SQRT1_2];
  // Heavier padding on both ends of the roof and on the fence corners.
  for(const u of [11.66,30.34]){
   frame.quad(at(u,8.41,0),at(u,13.4,0),at(u,13.4,2.74),at(u,8.41,2.74),color,cover);
   for(let i=0;i<4;i++)frame.beam(at(u,8.47+i*1.61,0),at(u,8.47+i*1.61,2.72),.051,color);
   frame.beam(at(u,8.37,2.66),at(u,13.46,2.66),.083,metal);
  }
  const path=[[.7,21.77],[6.6,14.97],[11.75,10.5],[30.31,10.5],[42,10.6],[56,14.5]];
  for(let j=0;j<path.length-1;j++){
   const [u,v]=path[j],[U,V]=path[j+1];
   const l=Math.ceil(Math.hypot(u-U,v-V)/2);
   const p=(i,h)=>at(u+(U-u)*i/l,v+(V-v)*i/l,h);
   if(j===2)continue;
   frame.quad(p(0,.03),p(l,.03),p(l,1.04),p(0,1.04),color,cover);
   frame.beam(p(0,1.03),p(l,1.03),.068,cover);
   frame.beam(p(0,1.366),p(l,1.366),.041,metal);
   for(let i=0;i<=l;i++)frame.beam(p(i,.15),p(i,1.37),.044,metal);
  }
  // Two small, covered bleachers rather than an upper deck. Schoolmates
  // and family face the diamond, separated by a stairway down the middle.
  for(let b=0;b<2;b++){
   const u=31.07+5.65*b,w=5.39;
   for(let j=0;j<4;j++){
    const d=11.24+j*.836,y=1.07+j*.39;
    frame.quad(at(u,d,0),at(u+w,d,0),at(u+w,d,y),at(u,d,y),color,seat);
    frame.quad(at(u,d,y),at(u+w,d,y),at(u+w,d+.837,y),at(u,d+.837,y),seat);
    for(const m of [u,u+w])frame.quad(at(m,d,0),at(m,d+.837,0),at(m,d+.837,y),at(m,d,y),color);
    for(let i=0;i<8;i++){
     obj.position.set(...at(u+(i+.5)*w/8,d+.53,y+.138));
     obj.rotation.y=Math.atan2(-obj.position.x,18-obj.position.z);obj.updateMatrix();
     frames.push(obj.matrix.clone());
    }
   }
   for(const m of [u,u+w]){
    frame.beam(at(m,14.72,.1),at(m,14.72,4.34),.071,metal);
    frame.beam(at(m,14.72,3.02),at(m,11.26,5),.064,metal);
    frame.beam(at(m,14.72,4.34),at(m,11,5),.071,metal);
   }
   frame.quad(at(u,11,5),at(u+w,11,5),at(u+w,15.2,4.36),at(u,15.2,4.36),cover,color);
   frame.beam(at(u,11,5),at(u+w,11,5),.118,metal);
  }
  // Loose training equipment sits outside the foul line.
  for(const j of [0,1,2]){
   const u=7.2+j*.53,v=15.85;
   frame.beam(at(u,v,.04),at(u,v,.61),.11,'#da5c29');
   frame.beam(at(u,v,.34),at(u,v,.44),.131,'#e8eadf');
  }
 }
}
