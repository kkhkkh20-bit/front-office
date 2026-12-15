import {
 BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute,
 Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
 Object3D, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget
} from 'three';

import {createDome} from './dome.mjs';
import {skyline} from './skyline.mjs';
import {createDeck} from './outfield.mjs';
import {isClubImage} from './club-art.mjs';

// Tangents sampled from the bottom of the existing backstop. Stay just
// inside the wall, clear of the batter's boxes and the dugout entrance.
const curve=[[0,-18.287],[1.887,-18.278],[3.385,-18.244],[4.882,-18.174],
 [6.38,-18.062],[7.87,-17.889],[9.341,-17.638],[10.805,-17.309],[12.259,-16.936],
 [13.696,-16.512],[15.116,-16.01],[16.493,-15.43],[17.829,-14.737],
 [19.093,-13.932],[20.261,-12.997],[21.335,-11.949]];
function fence(x){
 const a=Math.abs(x),i=Math.max(1,curve.findIndex(p=>p[0]>=a));
 const [u,h]=curve[i-1],[v,k]=curve[i];
 return h+(a-u)*(k-h)/(v-u)+.112;
}
function bend(width,center,y,depth,height){
 const p=[],uv=[],index=[],n=Math.ceil(width*2);
 for(let i=0;i<=n;i++){
  const x=center+width*(i/n-.5),z=fence(x)+depth;
  p.push(x,y-height/2,z,x,y+height/2,z);
  uv.push(i/n,0,i/n,1);
  const j=i*2;
  if(i)index.push(j-2,j,j+1,j+1,j-1,j-2);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(p,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));
 g.setIndex(index);return g;
}
function art(width,height){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const texture=new CanvasTexture(canvas);
 texture.colorSpace=SRGBColorSpace;
 return {texture,pen:canvas.getContext('2d'),width,height};
}
function printBoard(panel,park,style,badge){
 const {texture,pen:x,width:w,height:h}=panel;
 const team=park.primary,alt=park.secondary;
 const sign=style==='team',parkName=style==='park';
 const col=sign?team:parkName?'#163b49':'#26325c';
 x.save();x.fillStyle=col;x.fillRect(0,0,w,h);
 const vignette=x.createLinearGradient(0,0,w,0);
 vignette.addColorStop(0,'#13223799');vignette.addColorStop(.75,'#0c19294d');vignette.addColorStop(1,'#08162a99');
 x.fillStyle=vignette;x.fillRect(0,0,w,h);
 x.save();x.transform(1,0,-.48,1,0,0);
 for(let k=0;k<6;k++){
  x.fillStyle=k%2===0?'#ffffff15':'#060f2118';
  x.fillRect(w-130+50*k,0,43,h);
 }
 x.restore();
 x.fillStyle=sign?alt:'#ffe09b';x.fillRect(0,4,w,5);
 x.fillStyle='#060e22aa';x.fillRect(0,h-11,w,11);
 x.globalAlpha=.82;
 if(sign&&badge){
  const r=Math.min(.94*h/badge.height,.94*h/badge.width);
  x.drawImage(badge,.58*h-badge.width*r/2,(h-badge.height*r)/2,badge.width*r,badge.height*r);
 }
 if(!sign){
  x.lineWidth=9;x.strokeStyle='#a6cbc8';x.save();x.translate(.61*h,h/2);
  x.rotate(-.7854);x.strokeRect(-.181*h,-.181*h,.362*h,.362*h);x.restore();
  x.beginPath();x.fillStyle='#fcdb90';x.arc(.61*h,h*.46,.064*h,0,2*Math.PI);x.fill();
 }
 const txt=sign?park.home:parkName?park.name:'프런트야구';
 x.fillStyle='#f4f5ef';x.textBaseline='middle';x.textAlign='center';
 x.font='900 '+Math.round(h*.436)+'px "Noto Sans KR",sans-serif';
 x.fillText(txt,(w+h*.76)/2,h*.525,w-1.52*h);
 const vertical=x.createLinearGradient(0,0,0,h);
 vertical.addColorStop(0,'#0c1b29bf');vertical.addColorStop(.25,'#0a27331a');
 vertical.addColorStop(1,'#08142040');
 x.fillStyle=vertical;x.fillRect(0,0,w,h);
 x.restore();texture.needsUpdate=true;
}

function frameFor(t,pos,index,angle=0){
 t.position.set(...pos);t.rotation.set(0,angle,0);
 t.updateMatrix();index.push(t.matrix.clone());
}
function roofFrames(canopy){
 const a=canopy.geometry.attributes.position,v=new Vector3(),points=[];
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).applyMatrix4(canopy.matrixWorld);
  if(Math.abs(v.y-44.1)>.1)continue;
  points.push(v.clone());
 }
 points.sort((a,b)=>Math.atan2(a.x,-a.z)-Math.atan2(b.x,-b.z));
 const spans=[],t=new Object3D();
 let start=points[0];
 for(const p of points){
  const len=p.distanceTo(start);if(len<5.7)continue;
  if(len<10){
   t.scale.x=len/6;
   frameFor(t,[(start.x+p.x)/2,p.y-.74,(start.z+p.z)/2],spans,
     Math.atan2(start.z-p.z,p.x-start.x));
  }
  start=p;
 }
 return spans;
}
// Local origin is the centre of the concrete shell. +Z faces the field,
// so both club signs read correctly over the dugout from a field camera.
function addBaselines(s,group,kit,owned,place){
 const frames=[],poles=[],t=new Object3D(),sides=[];
 const material=()=>new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
 const steel=material();
 s.customMaterials.push(steel);
 for(const sign of [-1,1]){
  const door=new Group(),h=sign<0;
  door.name='DugoutKit_'+(h?'1B':'3B');
  door.position.set(sign*31.8*Math.SQRT1_2,0,10.2*Math.SQRT1_2);
  door.rotation.y=-sign*Math.PI/4;
  const shade=new Mesh(kit.getObjectByName('DugoutKit').geometry,steel);
  door.add(shade);
  const screen=(w,h,W,H,y,z,angle)=>{
   const panel=art(w,h),tex=panel.texture;
   const m=new MeshBasicMaterial({map:tex,toneMapped:false});
   tex.anisotropy=Math.min(4,s.renderer.capabilities.getMaxAnisotropy());
   const g=new PlaneGeometry(W,H),surface=new Mesh(g,m);
   surface.rotation.x=angle;surface.position.set(0,y,z);door.add(surface);
   s.customMaterials.push(m);s.ownedTextures.push(tex);owned.push(g);
   return panel;
  };
  const roof=screen(1024,288,18.4,5.29,2.96,0,-Math.PI/2);
  const face=screen(2048,64,18.52,.514,2.72,2.765,0);
  const rail=screen(1024,32,14.34,.427,.793,2.233,0);
  group.add(door);s.dugouts.push(door);sides.push({roof,face,rail});
  frameFor(t,[sign*79.2*Math.SQRT1_2,0,63.2*Math.SQRT1_2],frames,-sign*Math.PI/4);
  frameFor(t,[sign*71.123,0,71.123],poles,h?-Math.PI/4:-3*Math.PI/4);
 }
 place('PenKit',frames,material());
 place('FairPole',poles,new MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 function teamArt(side,team,logo){
  if(!team)return;
  const {roof,face,rail}=sides[side],x=roof.pen,w=roof.width,h=roof.height;
  const main=team.primary,second=team.secondary,name=side?team.name:team.home;
  const bg=x.createLinearGradient(0,0,w*.49,h);
  bg.addColorStop(0,'#101c2f');bg.addColorStop(.78,main);bg.addColorStop(1,'#152536');
  x.fillStyle=bg;x.fillRect(0,0,w,h);
  x.save();x.transform(1,0,-.45,1,0,0);
  for(let i=0;i<17;i++){x.fillStyle='#e6ebee12';x.fillRect(77*i,0,36,h);}
  x.fillStyle=second;x.fillRect(149,0,46,h);x.fillRect(w-43,0,46,h);
  x.restore();
  if(logo){
   const f=Math.min(216/logo.width,201/logo.height);
   x.drawImage(logo,173-f*logo.width/2,h/2-f*logo.height/2,f*logo.width,f*logo.height);
  }
  x.font='900 122px "Noto Sans KR",sans-serif';x.fillStyle='#f5f6f2';
  x.textAlign='center';x.textBaseline='middle';
  x.fillText(name,logo?595:w/2,h*.495,logo?577:780);
  x.fillStyle='#0b1e375b';x.fillRect(0,0,w,h);
  for(let i=0;i<8;i++){
   const y=i*h/8;x.fillStyle='#14213470';x.fillRect(0,y,w,4);
   x.fillStyle='#e3eff128';x.fillRect(0,y+5,w,2);
  }
  roof.texture.needsUpdate=true;
  for(const panel of [face,rail]){
   const g=panel.pen,w=panel.width,h=panel.height;
   g.fillStyle=panel===face?main:'#133747';g.fillRect(0,0,w,h);
   g.fillStyle=panel===face?'#071c3678':'#05203c33';g.fillRect(0,0,w,h);
   g.font='900 '+Math.floor(h*.63)+'px "Noto Sans KR",sans-serif';
   g.textBaseline='middle';g.textAlign='center';g.fillStyle='#eceeee';
   for(let i=1;i<8;i+=2){
    g.fillText(panel===face?name:team.school?'야구부':'프런트야구',w*i/8,h*.51,w*.185);
   }
   g.fillStyle=second;g.fillRect(0,h*.919,w,h*.081);
   panel.texture.needsUpdate=true;
  }
 }
 return teamArt;
}

function addStructure(s,kit,group,owned){
 function place(name,frames,material){
  const m=new InstancedMesh(kit.getObjectByName(name).geometry,material,frames.length);
  frames.forEach((f,i)=>m.setMatrixAt(i,f));m.name=name;
  s.customMaterials.push(material);owned.push(m);group.add(m);return m;
 }
 const t=new Object3D(),bays=[],pylons=[];
 for(let i=-21;i<21;i++){
  const a=fence(i),b=fence(i+1);
  t.scale.x=Math.hypot(1,b-a);
  frameFor(t,[i+.5,0,(a+b)/2],bays,Math.atan(a-b));
 }
 place('BackstopBay',bays,new MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 t.scale.setScalar(1);
 const crews=[];
 for(const x of [-4.96,10.1]){
  frameFor(t,[x,1.4,fence(x)-.70],crews,Math.atan2(-x,32));
 }
 place('CameraBay',crews,new MeshLambertMaterial({vertexColors:true}));
 for(let i=1;i<=6;i++){
  const tower=s.stadium.getObjectByName('LightTower_'+i),head=s.stadium.getObjectByName('LightTower_'+i+'_Lamps');
  if(!tower||!head)continue;
  tower.visible=head.visible=false;
  head.updateWorldMatrix(true,false);
  head.geometry.computeBoundingBox();
  const p=head.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(head.matrixWorld);
  // The replacement truss is 26 m deep with its foot inside the service deck.
  p.y=34.9;
  frameFor(t,p.toArray(),pylons,Math.atan2(-p.x,30-p.z));
 }
 if(!s.venue?.dome){
  place('Floodlight',pylons,new MeshLambertMaterial({vertexColors:true}));
  place('Reflectors',pylons,new MeshBasicMaterial({vertexColors:true,color:s.day?0xb7c3c9:0xffffff,toneMapped:false}));
 }
 place('RoofSpan',roofFrames(s.stadium.getObjectByName('Canopy')),new MeshLambertMaterial({vertexColors:true}));
 const town=s.venue?.dome?createDome(s,group,owned):skyline(s,group,owned,pylons);
 return {deck:createDeck(s,kit,group,owned,place),town,teamArt:addBaselines(s,group,kit,owned,place)};
}

/* A long lens resolves the field sharply but the rear rows fall out of focus.
   Cache the distant geometry in its own pass. Only the stands go through this
   filter. The players, bat, dirt, pitched ball and its shadow remain full-res. */
function backstopPass(s,owned){
 const rt=new WebGLRenderTarget(1,1,{colorSpace:SRGBColorSpace});
 const us={image:{value:rt.texture},stepPx:{value:new Vector2()},z:{value:1}};
 const m=new ShaderMaterial({
  uniforms:us,toneMapped:false,
  vertexShader:`
   uniform float z;
   varying vec2 st;
   void main(){ st=uv;gl_Position=vec4(position.xy,z,1.0); }
  `,
  fragmentShader:`
   uniform sampler2D image;
   uniform vec2 stepPx;
   varying vec2 st;
   void main(){
     vec2 u=stepPx*vec2(1.,0.),v=stepPx*vec2(0.,1.);
     vec3 col=texture2D(image,st).rgb*.2;
     col+=(texture2D(image,st+u).rgb+texture2D(image,st-u).rgb+
           texture2D(image,st+v).rgb+texture2D(image,st-v).rgb)*.12;
     col+=(texture2D(image,st+v+u).rgb+texture2D(image,st-v+u).rgb+
           texture2D(image,st+v-u).rgb+texture2D(image,st-v-u).rgb)*.08;
     gl_FragColor=vec4(col*vec3(.88,.909,.94)+vec3(.004,.006,.009),1.);
     #include <colorspace_fragment>
   }`
 });
 const plane=new Mesh(new PlaneGeometry(2,2),m);
 plane.frustumCulled=false;plane.visible=false;plane.name='DefocusedStands';
 s.scene.add(plane);s.customMaterials.push(m);owned.push(plane.geometry,rt);
 let at=-Infinity,wasCheering=false;
 const oldView=new Matrix4(),oldProj=new Matrix4();
 return function renderBackstop(now,invalidate){
  const {renderer,scene,camera,stadium}=s,show=s.shot==='broadcast';
  plane.visible=show;stadium.visible=!show;
  if(!show){at=-Infinity;return;}
  const cheer=!!s.visibility.cheer;
  const w=Math.max(1,Math.floor(s.width*.86)),h=Math.max(1,Math.floor(s.height*.86));
  if(!invalidate&&now-at<(cheer?54:124)&&wasCheering===cheer&&
     rt.width===w&&rt.height===h&&oldView.equals(camera.matrixWorld)&&oldProj.equals(camera.projectionMatrix))return;
  oldView.copy(camera.matrixWorld);oldProj.copy(camera.projectionMatrix);
  at=now;wasCheering=cheer;
  const radius=Math.max(.82,Math.min(1.6,h/339));
  rt.setSize(w,h);us.stepPx.value.set(radius/w,radius/h);
  const e=camera.projectionMatrix.elements;
  us.z.value=e[14]/69.83-e[10];
  const target=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate,hidden=[];
  try{
   stadium.visible=true;
   for(const child of scene.children)if(child!==stadium&&!child.isLight&&child.visible){
    child.visible=false;hidden.push(child);
   }
   renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.render(scene,camera);
  }finally{
   renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=shadow;
   for(const node of hidden)node.visible=true;
   stadium.visible=false;
  }
 };
}

export function createPark(s,kit){
 const owned=[],group=new Group();
 s.stadium.add(group);
 const {deck,town,teamArt}=addStructure(s,kit,group,owned);
 const panels=['team','park','league'].map(()=>art(896,208));
 const assignments=[0,2,1,0,null,0,1,2,0];
 for(let i=-4;i<=4;i++){
  const slot=assignments[i+4];if(slot==null)continue;
  const material=new MeshBasicMaterial({map:panels[slot].texture,toneMapped:false,side:DoubleSide});
  const g=bend(4.13,i*4.36,.709,.104,.966);
  s.customMaterials.push(material);owned.push(g);group.add(new Mesh(g,material));
 }
 for(const panel of panels)s.ownedTextures.push(panel.texture);
 const render=backstopPass(s,owned);
 let version=null,valid=true,changed=true;
 return {
  update(data){
   const park=data.park;
   if(!park)return;
   const key=[park.tid,park.primary,park.name,park.visitor?.tid,park.visitor?.primary,park.fence,s.clubArt?.get(park.tid)?.version,s.clubArt?.get(park.visitor?.tid)?.version].join('|');
   if(version===key)return;
   version=key;
   const flags=[];
   function paint(side,team){
    if(!team)return;
    const redraw=badge=>{
     if(!valid||version!==key)return;
     teamArt(side,team,badge);
     if(park.national){
      flags[side]=badge;
      if(flags[0]&&flags[1])deck.update(park,flags[0],flags[1]);
     }
     if(side===0){
      if(!park.national)deck.update(park,badge);
      ['team','park','league'].forEach((style,i)=>printBoard(panels[i],park,style,badge));
     }
     changed=s.dirty=true;
    };
    redraw();
    if(isClubImage(team.crest)){
     const image=new Image();image.onload=()=>redraw(image);image.src=team.crest;
    }
   }
   paint(0,park);paint(1,park.visitor);
  },
  prepare(now){town.visible=s.shot!=='broadcast';deck.prepare(now);render(now,changed);changed=false;},
  dispose(){valid=false;for(const item of owned)item.dispose();}
 };
}
export {addBaselines,fence,bend,backstopPass};
