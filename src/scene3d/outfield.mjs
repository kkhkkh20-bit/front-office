import {
 BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,InstancedMesh,
 Mesh,MeshBasicMaterial,MeshLambertMaterial,Object3D,PlaneGeometry,ShaderMaterial,
 SRGBColorSpace,Vector3
} from 'three';

// Both curves are measured from the loaded ballpark rather than fitted to
// a circle. Their radii differ near the bullpens and the two foul poles.
function rim(node,minZ,minY,maxY,count){
 const unique=new Map(),attr=node.geometry.attributes.position;
 node.updateWorldMatrix(true,false);
 for(let i=0;i<attr.count;i++){
  const p=new Vector3().fromBufferAttribute(attr,i).applyMatrix4(node.matrixWorld);
  if(p.z<minZ||p.y<minY||p.y>maxY)continue;
  unique.set(p.x+'/'+p.z,p.setY(0));
 }
 const angle=p=>Math.atan2(-p.x,p.z-29);
 const points=[...unique.values()].sort((a,b)=>angle(a)-angle(b));
 const cumulative=[0];
 for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+points[i-1].distanceTo(points[i]));
 const output=[],length=cumulative.at(-1);
 for(let i=0,j=1;i<=count;i++){
  const d=length*i/count;
  while(j<points.length-1&&cumulative[j]<d)j++;
  output.push(points[j-1].clone().lerp(points[j],(d-cumulative[j-1])/(cumulative[j]-cumulative[j-1])));
 }
 return output;
}
function image(s,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;tex.anisotropy=4;
 s.ownedTextures.push(tex);
 return {g:c.getContext('2d'),tex,w,h};
}
function type(g,txt,sz,x,y,width,fg='#f5f5ea',italic=false){
 g.font=(italic?'italic ':'')+'900 '+sz+'px "Noto Sans KR",sans-serif';
 g.fillStyle=fg;g.textBaseline='middle';g.textAlign='center';g.fillText(txt,x,y,width);
}
function boardBadge(g,badge,x,y,h){
 if(!badge)return;
 const size=h/Math.max(badge.width,badge.height);
 g.drawImage(badge,x-size*badge.width/2,y-size*badge.height/2,badge.width*size,badge.height*size);
}
function paintLed({g,tex,w,h},park,badge){
 g.fillStyle='#091529';g.fillRect(0,0,w,h);
 g.save();g.transform(1,0,-.45,1,0,0);
 for(let i=0;i<3;i++){
  g.fillStyle=i===0?park.primary:i===1?'#eff3f1':'#141f30';
  g.fillRect(414*i,0,414,h);
  g.fillStyle='#00000032';
  for(let j=0;j<4;j++)g.fillRect(414*i+22*j,0,11,h);
 }
 g.restore();
 boardBadge(g,badge,54,h/2,h*.97);
 g.fillStyle='#0a0e218a';g.fillRect(106,0,264,h);
 type(g,park.home,48,235,h*.53,240,'#f7f4ed',true);
 type(g,'F R O N T   O F F I C E',35,590,h*.51,296,'#1f3451',true);
 type(g,park.name,43,964,h*.53,296,'#efda9e');
 g.fillStyle='#09173055';
 for(let i=0;i<h;i+=4)g.fillRect(0,i,w,.8);
 tex.needsUpdate=true;
}
function paintWall({g,tex,w,h},park,badge){
 // The centre-field sight line is left free of lettering and bright lights.
 const colors=['#10323c','#b63931','#ecede8','#164b70','#d6aa50','#243341','#13353b','#13353b','#13353b'];
 const d=park.venue?.dim;
 const names=[park.home,'프런트야구',park.name,park.fence||'PLAY BALL','GRAND SLAM','BASEBALL CLUB',String(d?.lf??100),String(d?.cf??122),String(d?.rf??100)];
 for(let i=0;i<names.length;i++){
  const y=i*h/9,row=h/9,dark=i===2||i===4;
  g.fillStyle=colors[i];g.fillRect(0,y,w,row);
  if(i<6){
   g.fillStyle='#ffffff16';g.save();g.translate(w*.93,y);g.transform(1,0,-.58,1,0,0);
   for(let n=0;n<3;n++)g.fillRect(-n*20,0,12,row);
   g.restore();
   if(i===0)boardBadge(g,badge,96,y+row/2,row*.91);
   type(g,names[i],row*.497,i===0?w*.56:w*.49,y+row*.53,w*.68,dark?'#0f283e':'#fffef7',true);
  }else type(g,names[i],row*.62,w/2,y+row*.51,w*.2,'#f2e8a8');
 }
 tex.needsUpdate=true;
}
function strip(s,group,owned,canvas,path,style){
 const positions=[],uv=[],index=[],n=path.length-1;
 for(let i=0;i<n;i++){
  const spec=style(i,n);
  if(!spec)continue;
  const [y,h,inset,lo,hi,v1=0,v2=1]=spec;
  const j=positions.length/3;
  for(const p of [path[i],path[i+1]]){
   const q=p.clone().addScaledVector(new Vector3(-p.x,0,29-p.z).normalize(),inset);
   positions.push(q.x,y,q.z,q.x,y+h,q.z);
  }
  uv.push(lo,v1,lo,v2,hi,v1,hi,v2);
  index.push(j,j+2,j+1,j+1,j+2,j+3);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(index);
 const m=new MeshBasicMaterial({side:DoubleSide,map:canvas.tex,toneMapped:false,color:s.day?0xbfc7cb:0xd2ddf2});
 s.customMaterials.push(m);owned.push(g);
 const strip=new Mesh(g,m);strip.name=canvas.h>100?'WallSigns':'Ribbon';group.add(strip);
}
// Mount the park name on a separate lintel, above the pitcher's silhouette.
// Below it only dark, matte ribs break up the 25-metre screen.
function centreField(s,group,owned){
 const {g,tex,w,h}=image(s,1024,608);
 const geo=new PlaneGeometry(25.49,15.14);
 const paint=new MeshBasicMaterial({map:tex,toneMapped:false});
 const panel=new Mesh(geo,paint);
 panel.name='CentreFieldScreen';panel.position.set(-.012,7.57,121.06);
 panel.rotation.y=Math.PI;group.add(panel);owned.push(geo);
 s.customMaterials.push(paint);
 return (park,badge)=>{
  g.fillStyle=s.day?'#163239':'#11232d';g.fillRect(0,0,w,h);
  for(let i=0;i<32;i++){
   g.fillStyle='#020c1919';g.fillRect(32*i,122,3,h);
   g.fillStyle='#dcedff09';g.fillRect(32*i+3,127,2,h);
  }
  g.fillStyle='#00091465';g.fillRect(0,122,w,14);
  g.fillStyle=s.day?'#0f3236':'#0a232d';g.fillRect(0,h-93,w,93);
  g.fillStyle='#e8bc51';g.fillRect(0,h-93,w,5);
  for(let i=1;i<24;i++){
   g.fillStyle='#02141766';g.fillRect(w/24*i,h-88,2,88);
  }
  type(g,String(park.venue?.dim?.cf??122),48,w/2,h-44,160,'#f2e8a8');
  g.fillStyle='#657482';g.fillRect(0,0,w,128);
  g.fillStyle='#0e1b2b';g.fillRect(4,5,w-8,118);
  for(const x of [0,w]){
   g.save();g.translate(x,0);g.scale(x?-1:1,1);
   g.fillStyle=park.primary;g.transform(1,0,-.47,1,0,0);
   g.fillRect(65,9,115,109);g.fillRect(192,9,16,109);
   g.fillStyle='#ffffff44';g.fillRect(214,9,7,109);g.restore();
   boardBadge(g,badge,x===0?100:w-100,63,103);
  }
  g.save();
  if(!s.day){g.shadowColor='#a6e3fb';g.shadowBlur=8;}
  type(g,Array.from(park.name||'').join('\u2009'),80,512,67,566,s.day?'#d6e3e0':'#f2f9ff');
  g.restore();tex.needsUpdate=true;
 };
}
function pennants(s,group,owned,frames){
 const map=image(s,288,344);
 const geo=new PlaneGeometry(3.14,1.89,15,3);
 geo.translate(1.57,3.74,0);
 const clock={value:0};
 const m=new ShaderMaterial({
  uniforms:{flag:{value:map.tex},clock},side:DoubleSide,toneMapped:false,
  vertexShader:`
   varying vec2 st;
   varying float shade;
   uniform float clock;
   void main(){
    st=uv;
    vec4 o=instanceMatrix[3];
    float wave=st.x*6.6-clock*4.2+o.x*.11+o.z*.16;
    vec3 p=position;
    p.z+=st.x*(.34*sin(wave+st.y*.7)+.17*cos(wave*2.));
    p.y+=st.x*(-.28+.17*cos(wave));
    shade=.806+.171*sin(wave+st.y);
    st.y=st.y*.48+.01+(mod(float(gl_InstanceID),2.)<.5?.5:0.);
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:`
   varying vec2 st;
   varying float shade;
   uniform sampler2D flag;
   void main(){
    gl_FragColor=vec4(texture2D(flag,st).rgb*shade,1.);
    #include <colorspace_fragment>
   }
  `
 });
 const mesh=new InstancedMesh(geo,m,frames.length);mesh.name='Pennants';
 frames.forEach((f,i)=>mesh.setMatrixAt(i,f));
 s.customMaterials.push(m);owned.push(geo,mesh);group.add(mesh);
 return {
  draw(park,badge,visitor){
   const {g,w,h,tex}=map;
   if(park.national&&badge&&visitor){
    g.drawImage(badge,0,0,w,h/2);
    g.drawImage(visitor,0,h/2,w,h/2);
    tex.needsUpdate=true;
    return;
   }
   for(let i=0;i<2;i++){
    g.save();g.translate(0,h/2*i);
    g.fillStyle=i?'#e5ebe9':park.primary;g.fillRect(0,0,w,h/2);
    g.fillStyle=i?park.primary:'#fff9e4';
    g.fillRect(0,0,w,8);g.fillRect(0,h/2-8,w,8);
    g.fillStyle=i?'#718aa32a':'#08162036';g.fillRect(0,54,w,64);
    boardBadge(g,badge,w/2,h/4,h*.435);g.restore();
   }
   tex.needsUpdate=true;
  },
  clock
 };
}
export function createDeck(s,kit,group,owned,place){
 const stadium=s.stadium;
 const middle=rim(stadium.getObjectByName('Bowl_2'),68.8,14.94,15.17,30);
 const lateral=[[-2.7,30],[-1.9,38],[.1,46],[-.25,54],[-.21,62]];
 const flank=sign=>lateral.map(([x,z])=>new Vector3(sign*(72+(z-30)*.28+x),0,z));
 const decks=[...flank(1),...middle,...flank(-1).reverse()];
 const bays=[],rods=[],f=new Object3D();
 for(let i=0;i<decks.length-1;i++){
  const a=decks[i],b=decks[i+1];
  f.position.lerpVectors(a,b,.5);f.position.y=7.475+Math.max(0,68.8-f.position.z)*.043;
  f.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);
  f.scale.set(a.distanceTo(b)/7.50,1,1);f.updateMatrix();
  bays.push(f.matrix.clone());
  if(i%3===0&&(f.position.x<33||f.position.x>63)){
   f.position.y+=7.84;f.position.z-=.06;
   f.scale.setScalar(1);f.rotation.y=Math.PI+.42;f.updateMatrix();
   rods.push(f.matrix.clone());
  }
 }
 place('ClubDeck',bays,new MeshLambertMaterial({vertexColors:true}));
 const glazing=place('ClubGlass',bays,new MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 const premium=s.venue?.levels?.prem??2;
 const windows=s.day?[0x638598,0x8baabe,0x738d99,0x4a697d]:[0x455672,0xffcf89,0xffb657,0xe8f2ff,0x658abb];
 for(let i=0;i<bays.length;i++){
  const tint=new Color(windows[(i*3+Math.floor(i/3))%windows.length]);
  if(i*7%13>premium+2)tint.multiplyScalar(.55);
  glazing.setColorAt(i,tint);
 }
 place('Flagstaff',rods,new MeshLambertMaterial({vertexColors:true}));
 const flags=pennants(s,group,owned,rods);
 const led=image(s,1152,80),signs=image(s,768,1152);
 strip(s,group,owned,led,decks,i=>[7.733,1.29,3.15,(i%3)/3,(i%3+1)/3]);
 const wall=rim(stadium.getObjectByName('Wall_Padding'),70.82,2.28,2.34,342);
 const slots=[6,0,1,3,2,5,4,0,5,2,1,4,3,0,1,2,5,0,8];
 strip(s,group,owned,signs,wall,(i,n)=>{
  const j=Math.floor(i/18),u=i%18,slot=slots[j];
  if(j===9||j===8||j===10||u<1||u>=17)return;
  return [.375,1.424,.065,(u-1)/16,u/16,1-(slot+.996)/9,1-(slot+.004)/9];
 });
 stadium.getObjectByName('AdBoards').visible=false;
 const eye=stadium.getObjectByName('BattersEye');
 const paintScreen=centreField(s,group,owned);
 if(eye){
  eye.material.color.set('#284244');eye.material.emissive.set('#071b1e');eye.material.roughness=1;
 }
 return {
  update(park,badge,visitor){paintLed(led,park,badge);paintWall(signs,park,badge);flags.draw(park,badge,visitor);paintScreen(park,badge);},
  prepare(now){flags.clock.value=now/1000;}
 };
}
