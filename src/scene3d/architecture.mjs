import {
 BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,
 Mesh,MeshBasicMaterial,SRGBColorSpace,Vector3
} from 'three';

// Static scenery. Bake colour, ambient shading and procedural UVs into one
// indexed buffer per material instead of a draw call for each window or rib.
export function masonry(s,group,owned){
 const a=new Vector3(),b=new Vector3(),axis=new Vector3(),up=new Vector3(0,1,0),right=new Vector3(1,0,0);
 const colour=new Color(),palette=new Map(),pos=[],rgb=[],ind=[],uv=[];
 function tint(key){
  if(key?.isColor)return key;
  if(!palette.has(key))palette.set(key,colour.set(key).clone());
  return palette.get(key);
 }
 function paint(c){rgb.push(c.r,c.g,c.b);}
 function quad(p,q,r,t,low,high=low,l=0,u=1,b=0,h=1){
  const i=pos.length/3;
  pos.push(...p,...q,...r,...t);
  const f=tint(low),g=tint(high);
  paint(f);paint(f);paint(g);paint(g);
  ind.push(i,i+1,i+2,i,i+2,i+3);
  uv.push(l,b,u,b,u,h,l,h);
 }
 function beam(p,q,w,c){
  axis.fromArray(q).sub(a.fromArray(p)).normalize();
  a.crossVectors(axis,Math.abs(axis.y)>.95?right:up).normalize().multiplyScalar(w);
  b.crossVectors(a,axis);
  const i=pos.length/3;
  for(const x of [p,q]){
   pos.push(x[0]+a.x,x[1]+a.y,x[2]+a.z,x[0]+b.x,x[1]+b.y,x[2]+b.z,
    x[0]-a.x,x[1]-a.y,x[2]-a.z,x[0]-b.x,x[1]-b.y,x[2]-b.z);
   const f=tint(c);paint(f);paint(colour.copy(f).multiplyScalar(.57));paint(f);paint(colour.copy(f).multiplyScalar(1.28));
  }
  for(let j=0;j<4;j++){const x=i+j,y=i+(j+1)%4;ind.push(x,x+4,y+4,x,y+4,y);}
 }
 function box(x,y,z,w,h,d,c,top=c,side=c){
  const p=[x-w/2,y,z-d/2],q=[x+w/2,y,z-d/2],r=[q[0],y,z+d/2],t=[p[0],y,r[2]];
  const [P,Q,R,T]=[p,q,r,t].map(([x,y,z])=>[x,y+h,z]);
  quad(p,q,Q,P,c);quad(q,r,R,Q,side);quad(r,t,T,R,c);quad(t,p,P,T,side);
  quad(P,Q,R,T,top);quad(p,q,r,t,side);
 }
 function build(name,props={}){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  if(props.map)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(ind);
  const mat=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,toneMapped:false,...props});
  const mesh=new Mesh(g,mat);mesh.name=name;
  group.add(mesh);s.customMaterials.push(mat);owned.push(g);
  return mesh;
 }
 return {quad,beam,box,build};
}
export function picture(s,w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 s.ownedTextures.push(map);
 return {g:canvas.getContext('2d'),map,w,h};
}
