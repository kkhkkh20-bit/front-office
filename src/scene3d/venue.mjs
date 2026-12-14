import {
 BufferGeometry,DoubleSide,Float32BufferAttribute,InstancedMesh,Matrix4,Mesh,
 MeshLambertMaterial,Object3D,Vector3
} from 'three';
import {fieldBoxes} from './boxes.mjs';

// Plate = origin, +Z = straightaway, +X = left field. A smooth, asymmetric
// arc goes through both poles and centre. Beyond a pole hold the corner
// dimensions constant while blending into the original foul territory.
const stock={lf:100.58,cf:121.92,rf:100.58,wl:2.44,wc:2.44,wr:2.44};
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>(3-2*x)*x*x;
// Keep the same interpolation as fenceAt/wallAt in 46c_bip_phys. The
// source mesh follows a different curve, so measure its old radius separately.
const angle=(x,z)=>sat(Math.abs(Math.atan2(x,z))*4/Math.PI);
const modelRadius=(x,z)=>stock.cf+(stock.lf-stock.cf)*sat(2*x*x/Math.max(.001,x*x+z*z));
export function fenceRadius(d,x,z){
 return d.cf+((x>=0?d.lf:d.rf)-d.cf)*Math.pow(angle(x,z),1.3);
}
export function fenceHeight(d,x,z){
 return d.wc+((x>=0?d.wl:d.wr)-d.wc)*angle(x,z);
}

// Add stepped outfield bleachers to the back of the existing lower ring.
// Leave two aisles around the video board and a continuous front parapet.
function bleachers(s,count,owned){
 const {dim:d}=s.venue,seat=s.stadium.getObjectByName('Seats_T1');
 const frames=[],pos=[],index=[],f=new Object3D();
 const span=Math.PI*.318,rows=Math.min(54,Math.ceil(count/342));
 function edge(a,row,h){
  const x=Math.sin(a),z=Math.cos(a),r=fenceRadius(d,x,z)+13.4+.738*row;
  return [r*x,15.64+fenceHeight(d,x,z)-2.44+.447*row+h,r*z];
 }
 const quad=(a,b,c,d)=>{
  const i=pos.length/3;pos.push(...a,...b,...c,...d);
  index.push(i,i+1,i+2,i,i+2,i+3);
 };
 const steps=64;
 for(let j=0;j<steps;j++){
  const a=span*(2*j/steps-1),b=a+span*2/steps;
  if(b>.242&&a<.606)continue;
  quad(edge(a,0,-7),edge(b,0,-7),edge(b,0,.12),edge(a,0,.12));
  for(let row=0;row<rows;row++){
   quad(edge(a,row,0),edge(b,row,0),edge(b,row+1,-.447),edge(a,row+1,-.447));
   quad(edge(a,row+1,-.447),edge(b,row+1,-.447),edge(b,row+1,0),edge(a,row+1,0));
   const m=edge(a,row+.49,0),n=edge(b,row+.49,0);
   const width=Math.hypot(m[0]-n[0],m[2]-n[2]);
   const cols=Math.floor(width/.538);
   for(let k=j%4===0?2:0;k<cols;k++){
    const theta=a+(b-a)*(k+.5)/cols;
    const [x,y,z]=edge(theta,row+.48,.117);
    // Fill from the front, with the last partial row split across sections.
    frames.push([row+(k+1)/(cols+1),x,y,z]);
   }
  }
 }
 const stands=new BufferGeometry();
 stands.setAttribute('position',new Float32BufferAttribute(pos,3));stands.setIndex(index);
 stands.computeVertexNormals();
 const mat=new MeshLambertMaterial({color:0x74828b,side:DoubleSide});
 const risers=new Mesh(stands,mat);risers.name='Extension';
 s.stadium.add(risers);owned.push(stands);s.customMaterials.push(mat);
 frames.sort((a,b)=>a[0]-b[0]);
 const n=Math.min(count,frames.length),m=new InstancedMesh(seat.geometry,seat.material,n);
 m.name='Seats_Extension';f.scale.setScalar(.325);
 for(let i=0;i<n;i++){
  const [,x,y,z]=frames[i];
  f.position.set(x,y,z);f.rotation.y=Math.atan2(-x,30-z);f.updateMatrix();m.setMatrixAt(i,f.matrix);
 }
 s.stadium.add(m);
 return n;
}

// Edit a clone of each affected mesh exactly once at mount. Original glTF
// attributes are shared by the asset cache, sometimes quantised int16. Work
// in world metres, then return floating point positions to mesh space.
export function fitGround(s,roots){
 const owned=[],{dim:d,levels,cap}=s.venue;
 const dispose=()=>owned.forEach(g=>g.dispose());
 const p=new Vector3(),m=new Matrix4(),inv=new Matrix4();
 const tiers=['Seats_T1','Seats_T2','Seats_T3'].map(n=>s.stadium.getObjectByName(n));
 const boxes=fieldBoxes(s,owned);
 const capacity=tiers.reduce((n,m)=>n+m.count,boxes);
 let occupied=boxes,top=0,limit=cap-boxes;
 for(const mesh of tiers){
  mesh.updateWorldMatrix(true,false);
  const n=mesh.count,use=Math.min(n,Math.max(0,limit));
  if(use<n){
   const src=mesh.instanceMatrix.array.slice();
   const order=Array.from({length:n},(_,i)=>i);
   order.sort((a,b)=>src[a*16+13]-src[b*16+13]);
   for(let i=0;i<use;i++){
    m.fromArray(src,order[i]*16);mesh.setMatrixAt(i,m);top=Math.max(top,m.elements[13]);
   }
   mesh.count=use;
  }else top=Math.max(top,mesh===tiers[0]?9.64:mesh===tiers[1]?21.1:37.84);
  occupied+=use;limit-=use;
 }
 const roofLine=Math.max(16,top+.42);
 function place(v,name){
  const {x,z,y}=v,r=Math.hypot(x,z);
  if(name==='Scoreboard'||name==='Scoreboard_Screen'){
   const u=48.5,w=113.2,scale=.92+.043*(levels.vis-1);
   const dr=(fenceRadius(d,u,w)-modelRadius(u,w))/Math.hypot(u,w);
   v.set(u*(1+dr)+(x-u)*scale,16.55+(y-16.55)*scale+fenceHeight(d,u,w)-2.44,
     w*(1+dr)+(z-w)*scale);return;
  }
  if(name==='BattersEye'||name==='CentreFieldScreen'){
   v.z+=d.cf-stock.cf;
   v.y*=1+Math.max(0,d.wc-3)/15;return;
  }
  if(name==='Canopy'||name==='RoofSpan')v.y-=Math.max(0,37.8-roofLine)*.68;
  if(name.startsWith('Bowl_')&&y>roofLine)v.y=roofLine+(y-roofLine)*.17;
  if(z<39||r<47)return;
  const mix=ease(sat((r-47)/48))*ease(sat((z-39)/29));
  const delta=mix*(fenceRadius(d,x,z)-modelRadius(x,z))/r;
  v.x+=delta*x;v.z+=delta*z;
  const h=mix*(fenceHeight(d,x,z)-2.44);
  if(name==='Wall_Padding'||name==='WallSigns')
   v.y+=h*sat(y/2.288);
  else if(name==='Wall_YellowLine')v.y+=h;
  else if(/^(Bowl_|Seats_|Flagstaff|Pennants|Club|Ribbon)/.test(name))v.y+=h*sat(y/1.02);
 }
 const meshes=/^(Wall_Padding|Wall_YellowLine|Grass_Outfield|WarningTrack|Chalk|WallSigns|Ribbon|Bowl_[12]|BattersEye|CentreFieldScreen|Scoreboard(_Screen)?|Canopy)$/;
 const instances=/^(Seats_T[123]|ClubDeck|ClubGlass|Flagstaff|Pennants|FairPole|RoofSpan)$/;
 for(const root of roots){
  root.updateMatrixWorld(true);
  root.traverse(n=>{
   if(!n.isMesh)return;
   if(n.isInstancedMesh&&instances.test(n.name)){
    inv.copy(n.matrixWorld).invert();
    for(let i=0;i<n.count;i++){
     n.getMatrixAt(i,m);
     p.setFromMatrixPosition(m).applyMatrix4(n.matrixWorld);
     place(p,n.name);
     m.setPosition(p.applyMatrix4(inv));n.setMatrixAt(i,m);
    }
    n.boundingBox=n.boundingSphere=null;n.instanceMatrix.needsUpdate=true;
   }else if(meshes.test(n.name)){
    const g=n.geometry.clone(),a=n.geometry.attributes.position;
    inv.copy(n.matrixWorld).invert();
    const target=new Float32BufferAttribute(new Float32Array(a.count*3),3);
    for(let i=0;i<a.count;i++){
     p.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);
     place(p,n.name);p.applyMatrix4(inv);target.setXYZ(i,p.x,p.y,p.z);
    }
    g.setAttribute('position',target);
    g.computeBoundingSphere();g.computeBoundingBox();n.geometry=g;owned.push(g);
    if(n.name==='Scoreboard_Screen')s.boardCenter.copy(g.boundingSphere.center).applyMatrix4(n.matrixWorld);
   }
  });
 }
 if(cap>capacity)occupied+=bleachers(s,cap-capacity,owned);
 return {dispose,seats:occupied};
}
