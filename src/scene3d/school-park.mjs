import {
 Color,DoubleSide,Group,IcosahedronGeometry,InstancedMesh,Mesh,MeshBasicMaterial,
 MeshLambertMaterial,Object3D,PlaneGeometry,RepeatWrapping
} from 'three';
import {masonry,picture} from './architecture.mjs';
import {grounds,sideline} from './campus.mjs';
import {sky,ridges,lampGlow} from './skyline.mjs';
import {addBaselines,backstopPass,bend,fence} from './ballpark.mjs';

const tau=Math.PI*2;
function part(i){const x=Math.sin(i*196.161+7.8811)*16238.961;return x-Math.floor(x);}
function trees(s,parent,owned,frame){
 const crowns=[],colors=[],obj=new Object3D();
 const leaves=s.day?['#458135','#508843','#71a043','#38743b','#497748']:['#293e36','#183938','#2c5036','#19322e','#2a464f'];
 function tree(x,z,h,i){
  const r=.22*h;
  const shadow=s.day?'#334735':'#102123';
  for(let j=0;j<9;j++){
   const p=a=>[x+h*(.45*Math.cos(a)+(s.day?.36:.134)),-.028,z+.394*h*Math.sin(a)];
   frame.quad([x,-.028,z],p(j*tau/9),p((j+1)*tau/9),[x,-.028,z],shadow);
  }
  frame.beam([x,-.31,z],[x,h*.81,z],.036*h,s.day?'#674c39':'#211f24');
  for(let j=0;j<5;j++){
   const a=j*tau*.25+part(i*3),d=j===4?.03:r*.718;
   obj.position.set(x+d*Math.cos(a),h*(j===4?.891:.59+part(i+j)*.16),z+d*Math.sin(a));
   obj.rotation.set(0,a,part(78*i)*.62);
   obj.scale.set(r*(.76+.45*part(i-j)),r*(1.17+.46*part(i+j)),r);
   obj.updateMatrix();crowns.push(obj.matrix.clone());
   colors.push(new Color(leaves[(j+i)%5]).multiplyScalar(j===4?1.16:.8));
  }
 }
 for(let i=0;i<184;i++){
  const a=i*tau/184,x=(108+8*part(i))*Math.sin(a),z=32+(104+8*part(i+9))*Math.cos(a);
  if(z>110&&Math.abs(x)<76||z<0&&Math.abs(x)<25)continue;
  tree(x,z,6+7*part(3*i),i);
 }
 for(let j=0;j<46;j++)tree((j-22)*4.9,169+9*part(j-7),9+part(85+j)*13,j);
 for(let j=0;j<20;j++){
  const x=(j-9.5)*6.7;
  if(Math.abs(x-3)<10||Math.abs(x+43)<9)continue;
  tree(x,128+6*part(j),4+3*part(j),j);
 }
 // Thicker windbreaks around the track and behind home plate.
 for(let i=0;i<242;i++){
  const a=tau*i/242,dx=Math.sin(a),dz=Math.cos(a);
  if(dz>.72)continue;
  const r=115+22*part(i+49);
  tree(r*dx,32+r*dz,10+6*part(i+1),i);
 }
 for(const sign of [-1,1]){
  for(let i=0;i<40;i++){
   const u=5.4*i-24;
   const z=.87*u-20;
   if(z>93)break;
   const x=Math.min(104,48+.76*u)+part(i)*9;
   tree(sign*x,z,5+6*part(41+i),i);
  }
 }
 for(let i=0;i<26;i++)tree(-46+i*3.7,-43-part(i)*9,4.7+part(9+i)*6,i);
 const g=new IcosahedronGeometry(1,1);
 const a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i),f=.906+.226*part(x*41+y*17+z*35);
  a.setXYZ(i,x*f,y*f,z*f);
 }
 g.computeVertexNormals();
 const m=new MeshLambertMaterial({flatShading:true});
 const stands=new InstancedMesh(g,m,crowns.length);
 crowns.forEach((matrix,i)=>{stands.setMatrixAt(i,matrix);stands.setColorAt(i,colors[i]);});
 stands.name='SchoolTrees';parent.add(stands);owned.push(stands,g);s.customMaterials.push(m);
}
function sign(s,parent,owned,geometry,canvas){
 const mat=new MeshBasicMaterial({side:DoubleSide,map:canvas.map,toneMapped:false});
 const panel=new Mesh(geometry,mat);parent.add(panel);owned.push(geometry);s.customMaterials.push(mat);
 return panel;
}
function text(g,value,x,y,color,size,w){
 g.font='800 '+size+'px "Noto Sans KR",sans-serif';g.fillStyle=color;
 g.textBaseline='middle';g.textAlign='center';g.fillText(value,x,y,w);
}
function campus(s,frame,parent,owned){
 const {facilities:f}=s.venue,day=s.day;
 function building(x,z,w,floors,color,old=false){
  const h=floors*3.52;
  const concrete=day?(old?'#b3a798':'#d6d4c8'):'#586078',deep=day?'#8e806f':'#343e4f';
  frame.box(x,-.45,z+6,w,h+.56,12,color,concrete,deep);
  const cols=Math.floor(w/3.48),d=w/cols;
  for(let j=0;j<floors;j++){
   const y=3.52*j;
   frame.box(x,y+.061,z,w+.32,.32,.47,concrete,concrete,deep);
   frame.box(x,y+.381,z,w+.32,.11,.362,deep);
   for(let i=0;i<cols;i++){
    const xc=x-w*.5+d*(i+.5),lit=part(i*12+j+z);
    if(i%7===3)continue;
    const glass=day?['#476274','#3c576d','#456471','#5f7f8b'][i%4]:
     lit>.76||j===0?'#ecc58b':lit>.57?'#b4d3e7':'#212d3e';
    const width=d*.86;
    frame.box(xc,y+1.051,z-.036,width+.24,2.09,.11,deep);
    frame.box(xc,y+1.14,z-.111,width,1.89,.12,glass);
    frame.box(xc,y+1.053,z-.225,width+.28,.128,.426,concrete);
    frame.box(xc,y+1.11,z-.18,.09,2,.046,concrete);
    frame.box(xc,y+2.584,z-.18,width,.076,.057,concrete);
   }
  }
  for(let i=0;i<=cols;i+=5){
   frame.box(x-w/2+i*d,.1,z-.143,.48,h,.54,concrete);
  }
  frame.box(x,h,z+5,w+.9,.67,12.7,concrete,concrete,deep);
  frame.box(x,h-.24,z-.57,w+.9,.25,1.4,deep);
  for(const k of [-.34,.37])frame.box(x+w*k,h+.3,z+5,6.4,1.01,3.1,deep,concrete);
  frame.box(x,0,z-.34,6.54,3.76,.77,'#1f3547');
  frame.box(x,3.78,z-1.57,8.86,.37,3.58,concrete);
  for(const i of [-1,1])frame.box(x+i*3.64,.06,z-2.49,.36,3.73,.37,deep);
  return h;
 }
 const eaves=building(4,143,82,4,day?'#b67c5a':'#594051');
 building(-68,139,30,f.dorm?5:3,day?'#d1c4a4':'#414963',f.dorm==='old');
 if(f.weight)building(66,136,20,2,day?'#bc8c68':'#394354',f.weight==='old');
 const trim=day?'#d5d6c6':'#87969a';
 frame.box(4,0,142,8.33,eaves+3.77,3,day?'#e1d5bd':'#657083');
 frame.box(4,eaves+3.47,141,9.16,.48,3.6,trim);
 const clock=picture(s,256,256),g=clock.g;
 g.fillStyle=day?'#e1d5bd':'#657083';g.fillRect(0,0,256,256);
 g.fillStyle='#fcf6df';g.strokeStyle='#1b3442';g.lineWidth=11;g.beginPath();g.arc(128,128,117,0,tau);g.fill();g.stroke();
 g.translate(128,128);g.fillStyle='#1b3442';
 for(let k=0;k<12;k++){g.fillRect(-4,-110,8,18);g.rotate(tau/12);}
 g.lineCap='round';g.beginPath();g.moveTo(-53,-33);g.lineTo(0,0);g.lineTo(52,-67);g.stroke();
 const face=sign(s,parent,owned,new PlaneGeometry(5.17,5.17),clock);
 face.position.set(4,eaves+.24,140.4);face.rotation.y=Math.PI;
 if(f.hall){
  const color=day?'#d4dee2':'#6f8192',side=day?'#7e9198':'#41506d';
  frame.box(89,0,118,25,9.2,47,side,side,side);
  for(let k=0;k<6;k++){
   const y=9.2+2.7*Math.sin(k*Math.PI/6);
   const Y=9.2+2.7*Math.sin((k+1)*Math.PI/6);
   const u=76+k*4.33;
   frame.quad([u,y,94],[u+4.33,Y,94],[u+4.33,Y,142],[u,y,142],color,side);
   frame.quad([u,9,94.03],[u+4.33,9,94.03],[u+4.33,Y,94.03],[u,y,94.03],side);
   frame.box(u,0,94,.24,9.53,.45,color);
   frame.box(u+2.08,5.42,94.1,3.69,2.47,1,day?'#7f9fb2':'#c7d2b5');
  }
 }
 if(f.bus){
  const bus=day?'#eeb536':'#ac6b2d';
  frame.box(-47,.51,121,12.35,3.16,2.62,bus,'#d7ccb6','#bb692a');
  frame.box(-47,2,120.21,12.41,1.37,1.14,'#263e4c');
  for(let k=0;k<9;k++)frame.box(-52.94+k*1.43,2,119.6,.114,1.31,.2,'#566265');
  frame.box(-47,.92,119.65,12.41,.2,.11,'#f3f1d8');
  for(const x of [-51,-43])for(const z of [120,122]){
   frame.box(x,.025,z,1.2,1.22,1.03,'#141d25');
   frame.box(x,.327,z,.61,.61,1.14,'#97a0aa');
  }
 }
}
function chainFence(s,frame,group,owned){
 const canvas=picture(s,256,256),{map,g}=canvas;
 g.strokeStyle=s.day?'#233f39b8':'#354355ba';g.lineWidth=3.2;
 g.beginPath();
 for(let i=-256;i<512;i+=32){
  g.moveTo(i,0);g.lineTo(i+256,256);g.moveTo(i,0);g.lineTo(i-256,256);
 }
 g.stroke();
 map.wrapS=map.wrapT=RepeatWrapping;
 const fenceMap=masonry(s,group,owned),shade=s.day?'#42615e':'#214248',rail=s.day?'#8ba7a4':'#405765';
 // Low outfield padding and a high ball-stop net, including the bullpens.
 const a=s.stadium.getObjectByName('Wall_Padding');
 a.material.color.set(s.day?'#609a86':'#346754');
 a.updateWorldMatrix(true,false);
 const position=a.geometry.attributes.position,p=new Object3D().position,path=[],points=new Map();
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).applyMatrix4(a.matrixWorld);
  if(p.y<.46)continue;
  const theta=Math.atan2(p.x,p.z-31),bin=Math.round(theta/.051);
  if(!points.has(bin))points.set(bin,[p.x,p.z]);
 }
 for(const k of [...points.keys()].sort((a,b)=>a-b))path.push(points.get(k));
 grounds(s,frame,group,owned,path);
 const height=z=>Math.min(8.9,3.76+Math.max(0,z-10)*.146);
 for(let i=0;i<path.length;i++){
  const [x,z]=path[i],q=[x,height(z),z];
  if(z<-7||Math.abs(x)<17&&z<10)continue;
  frame.beam([x,0,z],q,.089,shade);
  if(!i)continue;
  const [u,v]=path[i-1],r=[u,height(v),v],l=Math.hypot(x-u,z-v);
  frame.beam(r,q,.065,rail);frame.beam([u,r[1]*.65,v],[x,q[1]*.65,z],.041,shade);
  fenceMap.quad([u,1.1,v],[x,1.1,z],q,r,'#ffffff','#ffffff',0,l*.45,0,3.4);
 }
 fenceMap.build('SchoolNet',{transparent:true,map,depthWrite:false});
}
function bleachers(s,frame,group,owned,base){
 // Three rows behind the catcher. Keep the central aisle clear of the
 // delivery so a dark mesh fence forms the batter's background.
 const frames=[],obj=new Object3D();
 const rail=s.day?'#81928f':'#545e6b';
 for(const side of [-1,1]){
  for(let b=0;b<3;b++){
   const start=side*(1.53+b*5.41),end=start+side*4.97;
   const point=(i,h,d)=>[start+(end-start)*i,h,fence(start)*(1-i)+fence(end)*i-d];
   const first=point(0,1.41,.72),last=point(1,1.41,.72);
   frame.beam(first,last,.08,rail);
   for(let j=0;j<3;j++){
    const y=1.18+.378*j,d=1.16+.868*j;
    frame.quad(point(0,y,d),point(1,y,d),point(1,y,d+.868),point(0,y,d+.868),'#706e61');
    frame.quad(point(0,.043,d),point(1,.043,d),point(1,y,d),point(0,y,d),'#545b60');
    for(let i=0;i<8;i++){
     obj.position.set(...point((i+.5)/8,y+.132,d+.446));obj.scale.setScalar(.325);
     obj.rotation.y=Math.atan2(-obj.position.x,17-obj.position.z);obj.updateMatrix();
     frames.push(obj.matrix.clone());
    }
   }
   for(let k=0;k<2;k++){
    const floor=point(k,0,4.03),p=point(k,3.6,4.03);
    frame.beam(floor,p,.06,rail);frame.beam(point(k,1.45,.84),p,.035,rail);
   }
   frame.beam(point(0,3.34,4.03),point(1,3.34,4.03),.042,rail);
   if(b===1){
    frame.quad(point(0,4.62,.5),point(1,4.62,.5),point(1,4.21,4.3),point(0,4.21,4.3),'#426b77','#bec6aa');
    for(const k of [0,1])frame.beam(point(k,.12,4),point(k,4.21,4),.079,rail);
   }
  }
 }
 sideline(s,frame,frames);
 const seats=new InstancedMesh(base.geometry,base.material,frames.length);
 seats.name='Seats_T1_School';
 frames.forEach((m,i)=>seats.setMatrixAt(i,m));s.stadium.add(seats);
 // Three banners are separate curved strips that follow the backstop.
 const cloth=picture(s,1152,220);
 sign(s,group,owned,bend(7.57,0,.671,.104,.91),cloth);
 for(let i=0;i<14;i++){
  const x=-21+i*3;
  frame.beam([x,.32,fence(x)-1.12],[x,3.25,fence(x)-1.12],.048,rail);
 }
 const board=picture(s,1024,420);
 const signpost=sign(s,group,owned,new PlaneGeometry(15.82,6.5),board);
 signpost.position.set(30,7.71,120.72);signpost.rotation.y=Math.PI+.237;
 for(const x of [24,36])frame.box(x,.03,122.42-(x-30)*.245,.67,10.3,.68,'#284244');
 const eye=picture(s,1536,224);
 const screen=sign(s,group,owned,new PlaneGeometry(25.16,3.67),eye);
 screen.position.set(0,4.19,122.36);screen.rotation.y=Math.PI;
 for(let j=-2;j<=2;j++)frame.box(j*6,0,122.77,.17,6.03,.22,'#244347');
 return (park,badge)=>{
  const name=park.home,pale='#eeeedd',color=park.primary,ink=new Color(color);
  const fg=ink.r*.2126+ink.g*.7152+ink.b*.0722>.34?'#122538':'#fffefa';
  const seal=(g,x,y,w)=>{if(badge)g.drawImage(badge,x-w/2,y-w/2,w,w);};
  for(const panel of [cloth,eye]){
   const {g,w,h,map}=panel;
   g.fillStyle=color;g.fillRect(0,0,w,h);
   g.fillStyle=park.secondary;g.fillRect(0,0,w,9);g.fillRect(0,h-9,w,9);
   g.fillStyle='#ffffff12';
   for(let i=20;i<w;i+=32)g.fillRect(i,0,1.3,h);
   seal(g,w*.145,h*.51,h*.787);
   text(g,name+' 야구부',w*.572,h*.5,fg,108,w*.628);
   map.needsUpdate=true;
  }
  const {g,w,h,map}=board;
  g.fillStyle='#eae6d5';g.fillRect(0,0,w,h);g.fillStyle='#173638';g.fillRect(7,7,w-14,h-14);
  g.strokeStyle='#aac6bd';g.lineWidth=4;
  seal(g,70,65,88);text(g,name+' 야구장',w*.5,65,pale,68,w*.68);
  for(let k=0;k<4;k++)g.strokeRect(30,128+k*84,w-60,.8);
  for(let j=0;j<11;j++){
   g.strokeRect(221+j*77,128,.8,251);
   if(j<10)text(g,j===9?'R':String(j+1),260+j*77,170,pale,51,65);
  }
  text(g,'팀',124,170,pale,43,160);
  text(g,'백',124,253,pale,45,160);text(g,'청',124,338,pale,45,160);
  map.needsUpdate=true;
 };
}
export function createSchoolPark(s,kit){
 const root=s.stadium,group=new Group(),owned=[];
 const spare=[],base=root.getObjectByName('Seats_T1');
 root.traverse(n=>{if(n.isInstancedMesh&&/^(Seats|Crowd)/.test(n.name))spare.push(n);});
 for(const n of spare)n.removeFromParent();
 root.add(group);group.name='SchoolPark';
 const frame=masonry(s,group,owned);
 sky(s,group,owned);ridges(s,group,owned);
 trees(s,group,owned,frame);campus(s,frame,group,owned);
 chainFence(s,frame,group,owned);
 const signArt=bleachers(s,frame,group,owned,base);
 function place(name,frames,material){
  const mesh=new InstancedMesh(kit.getObjectByName(name).geometry,material,frames.length);
  frames.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;
  s.customMaterials.push(material);owned.push(mesh);group.add(mesh);return mesh;
 }
 const teamArt=addBaselines(s,group,kit,owned,place);
 if(s.venue.lights){
  const t=new Object3D(),lamps=[];
  for(const side of [-1,1])for(const [u,z] of [[54,119],[72,35],[39,-8]]){
   const x=u*side;
   t.position.set(x,21.52,z);t.rotation.y=Math.atan2(-x,35-z);
   t.scale.set(.483,.667,.652);t.updateMatrix();lamps.push(t.matrix.clone());
   frame.beam([x,0,z],[x,7.9,z],.48,'#566578');
  }
  place('Floodlight',lamps,new MeshLambertMaterial({vertexColors:true}));
  place('Reflectors',lamps,new MeshBasicMaterial({vertexColors:true,color:s.day?0xb7c3c9:0xffffff,toneMapped:false}));
  lampGlow(s,group,owned,lamps);
 }
 frame.build('SchoolBuildings');
 const render=backstopPass(s,owned);
 let changed=true,last=null,valid=true;
 return {
  update(data){
   const park=data.park;if(!park||park===last)return;last=park;
   const art=s.clubArt?.get(park.tid)?.badge;
   const paint=()=>{
    if(!valid)return;
    signArt(park,art?.image);
    teamArt(0,park,art?.image);teamArt(1,park.visitor,art?.image);
    changed=s.dirty=true;
   };
   paint();art?.pending?.push(paint);
  },
  prepare(now){render(now,changed);changed=false;},
  dispose(){valid=false;for(const x of owned)x.dispose();}
 };
}
