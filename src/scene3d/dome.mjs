import {Color,Group,RepeatWrapping,AdditiveBlending} from 'three';
import {masonry,picture} from './architecture.mjs';

// Curved indoor shell, clerestory, concourse and apron lights. No skydome
// or open-air mast peeks through a camera looking up at a high fly ball.
const circle=Math.PI*2;
function balcony(s){
 const {g,map,w,h}=picture(s,1536,512),{prem=2,fnb=2}=s.venue.levels;
 function band(y,height,lo,hi){
  const avg=g.createLinearGradient(0,y,0,y+height);
  avg.addColorStop(0,lo);avg.addColorStop(1,hi);g.fillStyle=avg;g.fillRect(0,y,w,height);
 }
 band(0,h,'#39475b','#172337');
 band(20,123,'#b9d9ed','#587e9b');
 for(let i=0;i<84;i++){
  g.fillStyle=i%7?'#293d5460':'#283a51';g.fillRect(w*i/84,18,i%7?2:6,130);
 }
 for(let i=0;i<4;i++){
  g.fillStyle='#21304580';g.fillRect(0,20+i*30.5,w,2);
 }
 band(142,16,'#859ba5','#3c485d');band(158,74,'#162231','#344255');
 for(let i=0;i<78;i++){
  g.fillStyle='#112032';g.fillRect(w*i/78,163,3,67);
  g.fillStyle='#8197b9';g.fillRect(w*i/78+3,163,1,67);
  const x=w*i/78;
  if(i%13===4||i%13===9){
   g.fillStyle='#152033';g.fillRect(x,180,42,40);
   for(let j=0;j<4;j++){g.fillStyle='#44566b';g.fillRect(x,181+9*j,42,4);}
  }
 }
 for(let row=0;row<2;row++){
  const y=row*120+238;
  band(y,120,'#192535','#0d1421');
  band(y,6,'#8a9ba9','#425166');
  band(y+15,65,'#151e29','#0d1726');
  const bays=12;
  for(let k=0;k<bays;k++){
   const x=w*k/bays,b=w/bays,i=k+row*5;
   const lit=(i*37)%11<(row?prem+1:fnb+2);
   g.fillStyle=lit?'#f3d08f':'#628199';
   g.fillRect(x+6,y+24,b-12,53);
   g.fillStyle=lit?'#fff0c9':'#8baebf';g.fillRect(x+6,y+23,b-12,8);
   for(let m=0;m<6;m++){
    g.fillStyle=lit?'#4f4340':'#243646';
    g.fillRect(x+4+m*b/6,y+23,3,55);
    g.fillStyle='#10203490';g.fillRect(x+10+m*b/6,y+55+(m%3)*6,10,22);
   }
   g.fillStyle='#192838';g.fillRect(x+b-10,y+7,14,80);
   if(i%3===0){
    g.fillStyle='#081924';g.fillRect(x+4,y+19,b-10,61);
    g.fillStyle='#78ebcb';g.fillRect(x+b*.42,y+30,20,7);
    g.fillStyle='#28405b';g.fillRect(x+34,y+42,b-68,34);
   }
  }
  band(y+77,7,'#6686a4','#38536b');band(y+91,17,'#152336','#21354b');
  g.fillStyle='#96adc3';g.fillRect(0,y+109,w,3);
 }
 map.wrapS=RepeatWrapping;
 return map;
}
// Per-bank emission, reflector lattice and falloff. No screen-sized
// postprocessing pass, so the near depth pass can still be cached.
function lamps(s){
 const {g,map}=picture(s,512,256);
 for(const [r,alpha] of [[123,.19],[60,.24],[22,.87]]){
  for(let i=0;i<9;i++){
   const x=111+i*36,glow=g.createRadialGradient(x,128,0,x,128,r);
   glow.addColorStop(0,'rgba(195,229,255,'+alpha+')');
   glow.addColorStop(.62,'rgba(120,186,255,'+alpha*.17+')');
   glow.addColorStop(1,'rgba(112,178,255,0)');
   g.fillStyle=glow;g.fillRect(0,0,512,256);
  }
 }
 for(let i=0;i<18;i++)for(let k=0;k<4;k++){
  const x=95+i*18,y=95+k*17;
  g.fillStyle='#c3eaff';g.fillRect(x,y,15,14);
  g.fillStyle='#fff';g.fillRect(x+2,y+2,11,10);
 }
 return map;
}
export function createDome(s,parent,owned){
 const roof=new Group();roof.name='Dome';parent.add(roof);
 const envelope=masonry(s,roof,owned),ribs=masonry(s,roof,owned);
 const suites=masonry(s,roof,owned),light=masonry(s,roof,owned);
 const R=117+Math.max(0,Math.min(40,(s.venue.cap-22890)*.00234));
 const pt=(a,r,y)=>[r*Math.sin(a),y,32+r*Math.cos(a)];
 const height=r=>74-28*(r/R)**2;
 const arch=(a,r,drop=0)=>pt(a,r,height(r)-drop);
 const span=32,steps=span*6;
 const dark='#24354d',pale='#91a5b6',bright='#d6dee4';
 const lampTint=new Color('#e0eeff').multiplyScalar(1.13);
 const bands=[0,8,16,23,31,39,48,57,66,75,84,92,100];
 function strip(a,b,r,y,h,tint,tint2){
  envelope.quad(pt(a,r,y),pt(b,r,y),pt(b,r,y+h),pt(a,r,y+h),tint,tint2);
 }
 for(let i=0;i<steps;i++){
  const a=circle*i/steps,b=circle*(i+1)/steps;
  const side=i%6;
  // Sloped fabric panels. The radial seams and coloured soffit remain
  // visible even in a very wide shot with mipmapping at the roof edge.
  for(let k=1;k<bands.length;k++){
   const r=R*bands[k-1]/100,d=R*bands[k]/100;
   const outer=k>=10,silk=k===1?'#b9dfff':k===2?'#788ba3':outer?'#8293aa':'#a0b1c4';
   const tint=new Color(silk).multiplyScalar([.65,.898,1,1,.90,.75][side]);
   const lo=tint.clone().multiplyScalar(k%3?.96:1.11);
   envelope.quad(arch(a,r),arch(b,r),arch(b,d),arch(a,d),lo,tint);
   if(i%2===0)ribs.beam(arch(a,r,.27),arch(a,d,.27),.112,pale);
  }
  suites.quad(pt(a,R,.1),pt(b,R,.1),pt(b,R,46.1),pt(a,R,46.1),
    '#ffffff','#ffffff',i/16,(i+1)/16,-.35,1);
  strip(a,b,R-1,14.2,2.9,'#15283b','#091427');
  strip(a,b,R-1,32.88,1.6,'#1d344b','#44566a');
  strip(a,b,R-1,35.68,.27,'#becce1',bright);
  strip(a,b,R-.86,44.04,1.73,'#283c56','#61778c');
  for(const f of [.16,.39,.57,.75,.918]){
   const r=f*R;
   ribs.beam(arch(a,r,1.7),arch(b,r,1.7),.202,dark);
   ribs.beam(arch(a,r,.31),arch(b,r,.31),.159,pale);
   ribs.beam(arch(a,r,1.7),arch(b,r,.31),.071,'#6a7b8a');
  }
  if(i%3===0){
   const l=pt(a,R-2,15.8),m=pt(a,R-2,34),top=pt(a,R-2,45.8);
   ribs.beam(l,m,.437,'#354960');ribs.beam(m,top,.407,'#4c6279');
   ribs.beam(m,pt(a+.059,R-2,44.8),.28,'#6d7f93');
   ribs.beam(m,pt(a-.059,R-2,44.8),.28,'#6d7f93');
  }
  if(side!==0)continue;
  // Triangular radial trusses, with paired upper chords and a common
  // tension member. The ribs grow deeper over the long middle spans.
  for(let k=1;k<bands.length;k++){
   const r=R*bands[k-1]/100,d=R*bands[k]/100;
   const drop=q=>2.29+2.15*Math.sin(Math.PI*q/R);
   const p=arch(a,r,drop(r)),q=arch(a,d,drop(d));
   ribs.beam(p,q,.305,'#344c64');
   for(const sign of [-1,1]){
    const off=sign*.019;
    const top=arch(a+off,r,.068),end=arch(a+off,d,.068);
    ribs.beam(top,end,.189,'#66778c');
    ribs.beam(top,p,.135,'#5a6d84');
    ribs.beam(p,end,.143,'#526780');
   }
  }
  const rad=.823*R,y=height(rad)-7.2;
  const lo=pt(a-.047,rad,y),hi=pt(a+.047,rad,y);
  ribs.beam(lo,hi,.373,dark);ribs.beam(lo,arch(a,rad,1.4),.129,dark);
  ribs.beam(hi,arch(a,rad,1.4),.129,dark);
  const u=10.2/rad;
  const lamp=(theta,h)=>pt(theta,rad-.4+.36*h,y+h);
  light.quad(lamp(a-u,-5),lamp(a+u,-5),lamp(a+u,5),lamp(a-u,5),lampTint);
 }
 envelope.build('DomeSkin');ribs.build('DomeTrusses');suites.build('DomeRing',{map:balcony(s)});
 light.build('CeilingLights',{map:lamps(s),transparent:true,depthWrite:false,blending:AdditiveBlending});
 return roof;
}
