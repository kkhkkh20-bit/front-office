import {Color,Float32BufferAttribute,Matrix4,Uint16BufferAttribute,Vector3} from 'three';

const smooth=(a,b,x)=>{
 const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);
};
const gauss=x=>Math.exp(-x*x);

// Sculpt the shared rest mesh in millimetres. The individual glTF objects
// have different, quantised transforms but use the same anatomical landmarks.
function bindFrame(o){
 return new Matrix4().multiplyMatrices(o.skeleton.bones[0].matrixWorld,o.skeleton.boneInverses[0]).multiply(o.bindMatrix);
}
// The baked dugout instances reuse the original density.
export const benchTopology=new WeakMap();

// The head is shared by every actor and its facial blend shapes are unused.
// Weld the original UV splits, then make one Loop subdivision of this one
// surface on load. Keep the eyelids, lips and ear rims close to their initial
// shape. The score-camera LOD still uses the shorter triangle list.
function refineHead(o,rest,pos,inv,spine,neck,head){
 const g=o.geometry,source=[],lookup=new Map(),ids=[];
 for(let i=0;i<rest.length;i+=3){
  const p=new Vector3().fromArray(rest,i),key=[p.x,p.y,p.z].join();
  if(!lookup.has(key)){lookup.set(key,source.length);source.push(p);}
  ids.push(lookup.get(key));
 }
 const adj=source.map(()=>new Set()),edges=new Map(),next=[];
 function split(a,b,c){
  const key=Math.min(a,b)*source.length+Math.max(a,b);
  if(!edges.has(key))edges.set(key,{a,b,i:edges.size+source.length,other:[]});
  const edge=edges.get(key);
  edge.other.push(c);
  adj[a].add(b);adj[b].add(a);
  return edge.i;
 }
 const index=g.index.array;
 benchTopology.set(g,{count:source.length,index:Uint16Array.from(index,i=>ids[i])});
 for(let i=0;i<index.length;i+=3){
  const a=ids[index[i]],b=ids[index[i+1]],c=ids[index[i+2]];
  if(a===b||b===c||c===a)continue;
  const ab=split(a,b,c),bc=split(b,c,a),ca=split(c,a,b);
  next.push(a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca);
 }
 function relax(p){
  const {x,y,z}=p;
  const eyelid=gauss((Math.abs(x)-32)/23)*gauss((y-1730)/12);
  const lips=gauss(x/28)*gauss((y-1658)/9);
  return (.53+.45*smooth(50,117,z))*(1-.91*eyelid-.72*lips);
 }
 const surface=source.map((p,i)=>{
  const mid=new Vector3(),n=adj[i].size;
  if(!n||p.y<1545)return p.clone();
  for(const j of adj[i])mid.add(source[j]);
  return p.clone().lerp(mid.divideScalar(n),(n===3?.5625:.375)*relax(p));
 });
 for(const {a,b,i,other} of edges.values()){
  const p=surface[i]=source[a].clone().lerp(source[b],.5);
  if(other.length===2)p.lerp(source[other[0]].clone().lerp(source[other[1]],.5),.25*relax(p));
 }
 const joint=[],weight=[];
 rest.length=pos.length=0;
 for(const p of surface){
  // A few long horizontal edges made the side of the face come to a
  // point just below the eye. Round the silhouette along a superellipse.
  // Fade out before the ear, the eye socket, the chin and the temple.
  const x=Math.abs(p.x),y=p.y,z=p.z-70;
  const blend=smooth(32,56,x)*smooth(-8,24,z)*smooth(1616,1655,y)*(1-smooth(1714,1758,y));
  if(blend>0){
   const width=72-.00306*Math.max(0,1718-y)**2;
   const depth=89+.7*gauss((y-1700)/20);
   const curve=((x/width)**2.36+(Math.abs(z)/depth)**2.36)**(1/2.36);
   const scale=1+.83*blend*(1/curve-1);
   p.x*=scale;p.z=70+z*scale;
  }
  // Rebind after subdivision. Interpolating skin weights across the old
  // long triangles connected the jaw to the shirt at alternating heights.
  const rise=smooth(1503,1562,p.y),jaw=smooth(1572,1627,p.y+smooth(40,125,p.z)*19);
  const centre=neckCentre(p.y),radius=Math.hypot(p.x,p.z-centre);
  if(p.y<1595&&radius>30){
   const scale=1+(1-smooth(1572,1595,p.y))*(neckRadius(p.y)/radius-1);
   p.x*=scale;p.z=centre+(p.z-centre)*scale;
  }
  joint.push(spine,neck,head,0);weight.push(1-rise,rise*(1-jaw),rise*jaw,0);
  p.toArray(rest,rest.length);
  p.multiplyScalar(.001).applyMatrix4(inv).toArray(pos,pos.length);
 }
 for(const attr of Object.keys(g.attributes))g.deleteAttribute(attr);
 g.morphAttributes={};o.morphTargetInfluences=o.morphTargetDictionary=undefined;
 g.setIndex(next);
 g.setAttribute('skinIndex',new Uint16BufferAttribute(joint,4));
 g.setAttribute('skinWeight',new Float32BufferAttribute(weight,4));
}
// Smooth lighting across the broad cheek and jaw triangles, keeping the
// eyelids crisply shaded. Welding the UV splits makes each edge continuous.
function smoothSkin(g){
 const normal=g.attributes.normal,mm=g.attributes.portraitPoint,ix=g.index.array;
 const adj=Array.from({length:normal.count},()=>new Set());
 for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){
  const a=ix[i+j],b=ix[i+(j+1)%3];adj[a].add(b);adj[b].add(a);
 }
 const sum=new Vector3(),p=new Vector3(),buf=new Float32Array(normal.count*3);
 for(let k=0;k<7;k++){
  for(let i=0;i<normal.count;i++){
   sum.set(0,0,0);
   for(const j of adj[i])sum.add(p.fromBufferAttribute(normal,j));
   const orbital=gauss((Math.abs(mm.getX(i))-31)/22)*gauss((mm.getY(i)-1730)/8);
   p.fromBufferAttribute(normal,i).lerp(sum.normalize(),.56-.32*orbital).normalize().toArray(buf,3*i);
  }
  normal.array.set(buf);
 }
}
// In the bind pose the centre of the cervical joint moves 18 mm forward
// from the clavicles (Z=5.7) to the base of the skull (Z=23.7).
const neckCentre=y=>5.7+.25*Math.max(0,y-1558)-2.5*gauss((y-1576)/29);
const neckRadius=y=>58+12*(1-smooth(1532,1575,y));

// The original piping sits below the jersey in the set position. A single
// sewn collar follows the neckline at the base, and the cervical joint at
// the top. Ring sizes, centre and dip at the front are in millimetres.
function knit(o){
 const rows=[
  [1483,103,78,19,21,0],
  [1519,115,94,19,24,.29],
  [1548,111,99,19,28,.33],
  [1554,109,98,19,28,.33],
  [1560,105,94,19,28,.33],
  [1565,98,90,19,27,.33],
  [1572,88,80,19,21,.41],
  [1577,79,72,20,16,.61],
  [1578,75,70,21,15,.66],
  [1575,68,60,21,13,.73],
  [1567,49,46,22,10,.73],
  [1540,40,40,22,8,.73]
 ];
 const g=o.geometry,inv=bindFrame(o).invert(),pos=[],uv=[],idx=[],joint=[],weight=[];
 const index=name=>o.skeleton.bones.findIndex(b=>b.name==='mixamorig'+name);
 const spine=index('Spine2'),neck=index('Neck'),N=48;
 rows.forEach(([y,rx,rz,z,dip,t],i)=>{
  for(let j=0;j<N;j++){
   const a=2*Math.PI*j/N;
   // Recess the bottom edge inside the jersey at the nape, even
   // when the pitcher turns his shoulders for the set.
   const front=Math.cos(a),back=Math.max(0,-front)*(1-smooth(1518,1552,y));
   const v=new Vector3(rx*Math.sin(a),y-dip*Math.max(0,front),z-14*t+rz*front+23*back);
   v.multiplyScalar(.001).applyMatrix4(inv).toArray(pos,pos.length);
   uv.push(j/N,i/(rows.length-1));joint.push(spine,neck,0,0);weight.push(1-t,t,0,0);
   const k=i*N+j,b=i*N+(j+1)%N;
   if(i)idx.push(k-N,b-N,k,k,b-N,b);
  }
 });
 for(const attr of Object.keys(g.attributes))g.deleteAttribute(attr);
 // This new collar no longer has the four body-size targets of the old seam.
 g.morphAttributes={};o.morphTargetInfluences=o.morphTargetDictionary=undefined;
 g.setIndex(idx);g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));
 g.setAttribute('skinIndex',new Uint16BufferAttribute(joint,4));
 g.setAttribute('skinWeight',new Float32BufferAttribute(weight,4));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
}
// The stock brim folds down at its corners, exposing the inside triangles
// when seen from the pitcher. Identify the detached brim islands by their
// extents, then reuse their vertex slots for a shallow curved double shell.
// The checked-in cap and helmet have different UV seams and index orders.
function bill(o,rest,positions,inv,head){
 const helmet=o.name==='Gear_Helmet',g=o.geometry,idx=g.index.array;
 const {skinIndex,skinWeight,normal,uv}=g.attributes;
 const links=Array.from({length:normal.count},()=>[]);
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],c=idx[i+2];
  links[a].push(b,c);links[b].push(a,c);links[c].push(a,b);
 }
 const free=[],seen=new Set();
 for(let i=0;i<links.length;i++){
  if(seen.has(i))continue;
  const group=[i];seen.add(i);
  let near=Infinity,far=0,high=0;
  for(const j of group){
   const z=rest[j*3+2];
   near=Math.min(near,z);far=Math.max(far,z);high=Math.max(high,rest[j*3+1]);
   for(const v of links[j])if(!seen.has(v)){seen.add(v);group.push(v);}
  }
  if(far>201||near>164&&high<1776)free.push(...group);
 }
 const nx=18,nz=3;
 if(free.length<2*((nx+1)*(nz+1)+nx+1+2*nz))return;
 const discard=new Set(free),next=[];
 for(let i=0;i<idx.length;i+=3)if(!discard.has(idx[i]))next.push(idx[i],idx[i+1],idx[i+2]);
 function profile(u,t){
  const z0=(helmet?185:165)-51*u*u,z1=(helmet?254:251)-33*u*u-23*u**6;
  const x=(helmet?84:80)*u*(1-.037*t*t);
  const y=(helmet?1781:1780)-(4.6+2.1*t)*t-(8+9*t)*u*u;
  return new Vector3(x,y,z0+(z1-z0)*t);
 }
 const put=(u,t,top,edge)=>{
  const i=free.pop(),p=profile(u,t);
  const dx=profile(u+.001,t).sub(p),dz=profile(u,t+.001).sub(p);
  const n=edge||dz.cross(dx).normalize().multiplyScalar(top?1:-1);
  if(!top)p.y-=helmet?5.6:4.3;
  p.toArray(rest,i*3);p.multiplyScalar(.001).applyMatrix4(inv).toArray(positions,i*3);
  skinIndex.setXYZW(i,head,0,0,0);skinWeight.setXYZW(i,1,0,0,0);
  n.transformDirection(inv);normal.setXYZ(i,n.x,n.y,n.z);
  uv.setXY(i,(u+1)*.5,t);
  return i;
 };
 const rim=[];
 for(const top of [true,false]){
  let prev;
  for(let j=0;j<=nz;j++){
   const row=[];
   for(let i=0;i<=nx;i++){
    const u=i*2/nx-1,t=j/nz;
    row.push(put(u,t,top));
    if(top){
     if(!i&&j<nz)rim.push([u,t]);
     if(j===nz)rim.push([u,t]);
    }
    if(i&&j){
     const a=prev[i-1],b=prev[i],c=row[i-1],d=row[i];
     if(top)next.push(a,c,b,b,c,d);else next.push(a,b,c,b,d,c);
    }
   }
   prev=row;
  }
 }
 for(let j=nz-1;j>=0;j--)rim.push([1,j/nz]);
 let prev;
 for(const [u,t] of rim){
  const edge=()=>new Vector3(u,0,t===1?1-.67*u*u:0).normalize();
  const a=put(u,t,true,edge()),b=put(u,t,false,edge());
  if(prev)next.push(prev[0],prev[1],a,a,prev[1],b);
  prev=[a,b];
 }
 g.setIndex(next);
}
function sculpt(o){
 const g=o.geometry,a=g.attributes.position,p=new Vector3(),bind=bindFrame(o),inv=bind.clone().invert();
 const rest=[],pos=[];
 const skin=o.name==='Head';
 const index=name=>o.skeleton.bones.findIndex(b=>b.name==='mixamorig'+name);
 const spine=index('Spine2'),neck=index('Neck'),head=index('Head');
 for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i).applyMatrix4(bind).multiplyScalar(1000);
  const {x,y,z}=p,X=Math.abs(x);
  const front=smooth(95,140,z);
  if(skin&&y<1662){
   // Draw one continuous neck, extending the lower head loop inside the
   // collar. Keep the jaw attached to the head while the nape turns and
   // the lower end shares the chest's twist with the neck joint.
   // The open rim varies from 1576 to 1593 mm. The entire rim
   // must sit below the front and back of the moving collar.
   const lower=(1-smooth(1594,1611,y))*(1-smooth(99,124,z));
   p.y-=lower*59;
   const jaw=smooth(1572,1627,p.y+smooth(40,125,z)*19);
   // Make a rounded column beneath the mandible. It turns with the
   // cervical joint, without twisting the chin when a batter looks up.
   const r=Math.hypot(p.x,p.z-29);
   const blend=(1-jaw)*smooth(18,45,r);
   const a=blend*neckRadius(p.y)/Math.max(1,r);
   p.x=p.x*(1-blend+a);
   p.z=p.z*(1-blend)+blend*neckCentre(p.y)+(p.z-29)*a;
  }
  if(o.name==='Head'){
   const eye=(1-smooth(13,28,Math.abs(y-1730)))*(1-smooth(17,31,Math.abs(X-32)))*smooth(107,137,z);
   p.y+=eye*(.388*(1730-y)+(X-32)*.061);
   p.x+=eye*(32-X)*.156*Math.sign(x);
   // Soften the sharp crease under the orbital rim, fill out the cheek
   // and relax the corners of the mouth while retaining the jaw line.
   const cheek=gauss((X-42)/25)*gauss((y-1705)/21);
   p.z+=front*(cheek*4.8-3.1*gauss((y-1693)/18)*gauss(X/14));
   p.x+=Math.sign(x)*smooth(42,64,X)*gauss((y-1655)/56)*smooth(45,109,z)*3.55;
   p.y+=front*gauss((y-1657)/11)*(gauss((X-23)/12)*2.55+gauss(X/6)*1.34);
   // Round the jaw under the chin without pushing the ears into the helmet.
   const low=gauss((y-1631)/32);
   p.z+=front*low*gauss((X-35)/22)*2.94;
   const round=163-.014*X*X+.83*gauss((y-1627)/14);
   p.z+=(round-p.z)*smooth(138,161,z)*(1-smooth(1641,1652,y))*(1-smooth(22,40,X))*.86;
   p.y+=smooth(95,144,z)*(1-smooth(1613,1656,y))*6.2;
   p.z+=2.1*front*gauss((X-25)/8)*gauss((y-1658)/11);
  }
  if(o.name==='Eyes')p.z+=1.75;
  if(o.name==='Gear_Hair'){
   const tuck=smooth(1710,1768,y);
   p.x*=1-.078*tuck;
   p.z-=tuck*smooth(95,145,z)*13;
   p.y-=4*smooth(1781,1841,y);
  }
  if(o.name==='Gear_Helmet'){
   // Seat the ear guards close to the jaw. The stock lower rim hangs
   // 30 mm away from the cheek and reads as two loose straps head-on.
   const flap=smooth(45,82,X)*(1-smooth(1705,1785,y));
   p.x-=Math.sign(x)*flap*(11+10*(1-smooth(1648,1696,y)));
   p.y+=flap*18*(1-smooth(1608,1678,y));
  }
  if(/^Gear_(Helmet|Cap)$/.test(o.name)){
   p.y+=smooth(136,192,z)*10;
  }
  rest.push(p.x,p.y,p.z);
  p.multiplyScalar(.001).applyMatrix4(inv).toArray(pos,i*3);
 }
 if(skin)refineHead(o,rest,pos,inv,spine,neck,head);
 if(o.name==='Gear_Helmet'||o.name==='Gear_Cap')bill(o,rest,pos,inv,head);
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('portraitPoint',new Float32BufferAttribute(rest,3));
 g.userData.mm=.001/bind.elements[0];
 if(skin){
  g.computeVertexNormals();smoothSkin(g);
  // The nape has very few, elongated triangles. Use the radial normal
  // below the jaw to avoid a diagonal shadow across a straight neck.
  const normal=g.attributes.normal,radial=new Vector3();
  for(let i=0;i<normal.count;i++){
   const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
   if(y>1618)continue;
   radial.set(x,2,z-neckCentre(y)).transformDirection(inv);
   p.fromBufferAttribute(normal,i).lerp(radial,1-smooth(1582,1618,y)).normalize();
   normal.setXYZ(i,p.x,p.y,p.z);
  }
 }
 g.computeBoundingSphere();
}
export function preparePortraits(rig){
 const collar=rig.getObjectByName('Gear_Collar');
 if(collar)knit(collar);
 for(const name of ['Head','Eyes','Gear_Helmet','Gear_Cap','Gear_Hair']){
  const part=rig.getObjectByName(name);
  if(part?.isSkinnedMesh)sculpt(part);
 }
}

const complexion=String.raw`
 float blush(float d){return exp(-d*d);}
 vec3 tone(vec3 skin,vec3 pos){
  float x=abs(pos.x),y=pos.y;
  float front=smoothstep(112.,140.,pos.z);
  float cheek=blush((x-47.)/22.)*blush((y-1701.)/22.);
  float nose=blush(x/15.)*blush((y-1692.)/11.);
  skin*=mix(vec3(1.),vec3(1.035,.91,.885),front*(cheek+.58*nose));
  // A soft shadow under the bill and a discreet beard shadow along the jaw.
  skin*=1.-.432*smoothstep(1704.,1759.,y);
  skin*=1.-.31*blush((y-1603.)/35.)*(1.-front);
  skin*=1.-.12*front*blush((y-1632.)/15.)*blush(x/25.);
  skin*=1.-.22*front*blush((y-1680.)/3.7)*blush(x/14.);
  skin*=1.-.64*front*blush((y-1682.)/1.92)*blush((x-8.)/3.03);
  skin*=mix(vec3(1.),vec3(.91,.94,.98),(1.-smoothstep(1635.,1677.,y))*front);
  float lid=blush((x-32.)/19.)*blush((y-1730.)/9.);
  float brow=1742.1+1.74*sin((x-19.)*.083)-.005*(x-33.)*(x-33.);
  float arch=smoothstep(9.,19.,x)*(1.-smoothstep(42.,61.,x));
  float hair=arch*(1.-smoothstep(1.68,4.3,abs(y-brow)));
  float crease=1737.1-.014*(x-33.)*(x-33.);
  skin*=1.-front*.56*arch*blush((y-crease+2.6)/1.36);
  skin*=1.-front*.108*arch*blush((y-1723.7)/1.21);
  skin*=1.-front*.26*arch*blush((y-crease)/1.05);
  skin*=1.-front*.235*lid;
  skin=mix(skin,browColor,hair*front*.81);
  float line=1658.35+1.59*smoothstep(9.,27.,x)-.36*blush(x/4.);
  float lip=blush((y-line)/5.55)*(1.-smoothstep(15.,28.,x))*front;
  skin=mix(skin,skin*vec3(.871,.54,.58),lip);
  skin*=1.-front*.62*blush((y-line)/1.16)*(1.-smoothstep(19.,27.,x));
  return skin;
 }
`;
const iris=String.raw`
 vec3 focusedEye(vec3 p){
  // Project the sight line from each eye centre to its curved cornea.
  vec3 centre=vec3(31.7*sign(p.x),1730.76,138.);
  vec3 forward=normalize(sight-centre);
  vec2 delta=p.xy-centre.xy-14.5*forward.xy;
  float d=length(delta);
  float edge=clamp(.48*fwidth(d),.32,1.32);
  float ring=1.-smoothstep(6.-edge,6.+edge,d);
  float white=1.-.58*smoothstep(4.,15.,abs(p.x-centre.x));
  vec3 colour=vec3(.36,.317,.291)*white;
  vec3 brown=mix(vec3(.069,.026,.013),vec3(.014,.008,.006),smoothstep(4.4,6.,d));
  colour=mix(colour,brown,ring);
  colour=mix(colour,vec3(.004,.003,.004),1.-smoothstep(2.68-edge,2.68+edge,d));
  float grad=1.-smoothstep(1728.,1735.,p.y)*.64;
  float glint=(1.-smoothstep(.27,1.23+edge,length(delta-vec2(-2.38,1.34))))/(1.+.14*fwidth(d));
  return grad*colour+glint*.55;
 }
`;
export function portraitMaterial(n,m,gaze){
 if(n.name==='Gear_Collar'){
  m.roughness=.95;m.metalness=0;m.map=m.aoMap=m.normalMap=m.roughnessMap=m.metalnessMap=null;
  m.color.multiplyScalar(.53);
 }
 if(m.name==='skin'){
  m.metalness=0;m.roughness=.88;m.metalnessMap=m.roughnessMap=m.normalMap=m.aoMap=null;
  m.color.set(gaze.skin);
  m.map=null;
 }
 if(/^hair|^stubble/.test(m.name))m.color.set(gaze.hair);
 if(!['Head','Eyes'].includes(n.name)||!n.geometry.attributes.portraitPoint)return;
 const face=n.name==='Head';
 m.roughness=.81;m.metalness=0;m.map=m.normalMap=m.aoMap=m.metalnessMap=m.roughnessMap=null;
 m.onBeforeCompile=shader=>{
  shader.uniforms.sight=gaze.target;
  shader.uniforms.closure=gaze.lid;
  shader.uniforms.browColor=gaze.brow;
  shader.uniforms.mm={value:n.geometry.userData.mm};
  shader.vertexShader=`
   attribute vec3 portraitPoint;
   varying vec3 feature;
   uniform float closure,mm;
  `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   feature=portraitPoint;
   ${face?`
    float ax=abs(feature.x);
    float socket=smoothstep(108.,143.,feature.z)*(1.-smoothstep(15.,23.,abs(ax-32.)));
    float height=feature.y-1729.6-(ax-32.)*.068;
    float eyelid=socket*(1.-smoothstep(4.,13.,abs(height)));
    transformed.y-=eyelid*closure*(height+1.8)*mm;
    transformed.z+=eyelid*closure*mm*3.8;
   `:''}
  `);
  shader.fragmentShader=`
   varying vec3 feature;
   uniform vec3 sight,browColor;
   ${face?complexion:iris}
  `+shader.fragmentShader;
  if(face){
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n diffuseColor.rgb=tone(diffuseColor.rgb,feature);');
  }else{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight=focusedEye(feature);\n#include <opaque_fragment>');
  }
 };
 m.customProgramCacheKey=()=>'player.'+n.name;
}
// The roster chooses the palette. Keep one neutral sculpt, including the
// pitch-tracking eyes. Neither numbers nor portraits seed facial features.
const palettes={
 asian:{skin:'#dca682',hair:'#19120e'},
 white:{skin:'#f0bea4',hair:'#503322'},
 brown:{skin:'#b87953',hair:'#21150e'},
 black:{skin:'#824d34',hair:'#140e0c'}
};
export function playerLook(t={}){
 const race=Object.hasOwn(palettes,t.race)?t.race:'asian';
 const ht=Number.isFinite(t.ht)&&t.ht>=150&&t.ht<=215?t.ht:182;
 const wt=Number.isFinite(t.wt)&&t.wt>=50&&t.wt<=150?t.wt:null;
 // Use relative mass so that two players of the same weight but different
 // heights do not get the same silhouette. The four authored targets are
 // blended within their envelope, even at the editor's extremes.
 const bmi=wt?wt/(ht/100)**2:25.5;
 const lean=1-smooth(19.8,25.5,bmi);
 const heavy=smooth(28.5,36.5,bmi);
 const broad=smooth(25,31,bmi);
 const build={
  build_lean:lean,
  build_muscular:(1-lean)*(.22+.2*smooth(24,27,bmi))*(1-broad),
  build_stocky:.93*broad*(1-heavy),
  build_heavy:heavy
 };
 return {...palettes[race],race,ht,wt,build,scale:ht/182};
}
// Apply shape weights to every mesh, even when several pieces share a material.
export function fitBuild(n,build){
 const dict=n.morphTargetDictionary;
 if(dict?.build_lean==null)return;
 for(const k in build)if(dict[k]!=null)n.morphTargetInfluences[dict[k]]=build[k];
}
export function eyes({skin,hair}=palettes.asian){
 const brow={value:new Color(hair).lerp(new Color('#4e342b'),.43)};
 return {target:{value:new Vector3(0,1731,18000)},lid:{value:0},skin,hair,brow};
}
const point=new Vector3();
export function followPlay(s){
 let pitch=null;
 for(const a of s.actors.values())if(a.pitcher)pitch=a;
 function track(a){
  if(!a.head||!a.root.visible||!a.gaze)return;
  const plate=a.role==='batter'||a.role==='catcher'||a.ump?.k==='home';
  const live=s.ball.visible&&s.ballMotion;
  if(a.atBag)point.set(a.atBag.x,a.atBag.y,a.atBag.z);
  else if(live)point.copy(s.ball.position);
  else if(s.fieldRead&&s.fieldRead.skip!==a.key)point.copy(s.fieldRead.target);
  else if(a.pitcher)point.set(0,1,-1.23);
  else if(!plate)point.set(0,1.23,0);
  else if(pitch?.releaseGrip)pitch.releaseGrip.getWorldPosition(point);
  else point.set(0,1.64,18.44);
  const local=a.head.worldToLocal(point);
  a.gaze.target.value.copy(local).multiplyScalar(1000);
  a.gaze.target.value.y+=1629.8;a.gaze.target.value.z+=23.7;
  const time=a.readyTime||0;
  const delay=(time+.18*((a.id||0)%9))%3.982;
  a.gaze.lid.value=!live&&time>0?smooth(2.31,2.383,delay)*(1-smooth(2.388,2.487,delay)):0;
 }
 for(const a of s.actors.values())track(a);
 for(const u of s.umps||[])track(u);
}
