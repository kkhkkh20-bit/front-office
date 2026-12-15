import {Color,Float32BufferAttribute,Matrix4,Vector3} from 'three';
import {jerseySheet,mark,patchSheet} from './club-art.mjs';

// The mesh compression transform is different for each piece. Work in
// metres in the bind pose so a jersey, belt and number stay layered as the
// bones turn, even for the mirrored left-handed rig.
const layers={
 Jersey:.011, Pants:.013, Pants_Long:.01, Socks:.001, Undershirt:0,
 Gear_ChestProtector:.002,Gear_ShinGuard_L:0,Gear_ShinGuard_R:0,
 Gear_Belt:.0025, Gear_BeltBuckle:.006,
 Gear_BattingGlove_L:.002,Gear_BattingGlove_R:.002
};
// Fit the neckline to the ribbed collar, leaving the shoulder free to
// move below it. The rest of the sleeve still follows the throwing arm.
function tailorNeck(n,bind){
 const g=n.geometry,{position,skinWeight,skinIndex}=g.attributes;
 const spine=n.skeleton.bones.findIndex(b=>b.name==='mixamorigSpine2');
 const neck=n.skeleton.bones.findIndex(b=>b.name==='mixamorigNeck');
 if(spine<0||neck<0)return;
 const inv=bind.clone().invert(),p=new Vector3();
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).applyMatrix4(bind);
  const r=Math.hypot(p.x,p.z-.019);
  const f=smooth(1.45,1.504,p.y)*(1-smooth(.109,.173,r));
  if(!f)continue;
  const fall=Math.max(0,(p.z-.019)/Math.max(r,.001));
  const seam=1.56-.028*fall-.36*(r-.09)-.011*g.attributes.normal.getY(i);
  p.y+=f*(seam-p.y);
  // Fade out the shoulder's influence at the neck opening. This keeps the
  // top seam from folding into triangles as the player brings his hands up.
  const w=new Map(),add=(b,k)=>w.set(b,(w.get(b)||0)+k);
  for(let j=0;j<4;j++)add(skinIndex.getComponent(i,j),skinWeight.getComponent(i,j)*(1-f));
  add(spine,.67*f);add(neck,.33*f);
  const bones=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=bones.reduce((a,[,k])=>a+k,0);
  let remaining=1;
  for(let j=3;j>=0;j--){
   skinIndex.setComponent(i,j,bones[j]?.[0]??0);
   skinWeight.setComponent(i,j,j?(bones[j]?.[1]??0)/sum:remaining);
   remaining-=skinWeight.getComponent(i,j);
  }
  for(const m of g.morphAttributes.position||[])for(let j=0;j<3;j++){
   m.setComponent(i,j,m.getComponent(i,j)*(1-f));
  }
  p.applyMatrix4(inv);position.setXYZ(i,p.x,p.y,p.z);
 }
}
export function prepareKits(scene){
 scene.updateMatrixWorld(true);
 const p=new Vector3();
 scene.traverse(n=>{
  if(!n.isSkinnedMesh||(!(n.name in layers)&&n.name!=='Body_Skin'))return;
  const g=n.geometry,rest=g.attributes.position;
  const bind=new Matrix4().multiplyMatrices(n.skeleton.bones[0].matrixWorld,n.skeleton.boneInverses[0]).multiply(n.bindMatrix);
  if(n.name==='Jersey')tailorNeck(n,bind);
  // Strip only the covered triangles of the inner layer. Keeping the
  // complete torso under three pieces of cloth caused spots at the shoulder
  // and seat when neighbouring meshes used different skin weights.
  const out=[],keep=[],skin=n.name==='Body_Skin';
  for(let i=0;i<rest.count;i++){
   p.fromBufferAttribute(rest,i).applyMatrix4(bind);
   out.push(p.x,p.y,p.z);
   keep.push(skin?Math.abs(p.x)>.535:Math.abs(p.x)>.305);
  }
  if(skin||n.name==='Undershirt'){
   const old=g.index.array,index=[];
   for(let i=0;i<old.length;i+=3){
    const a=old[i],b=old[i+1],c=old[i+2];
    if(keep[a]||keep[b]||keep[c])index.push(a,b,c);
   }
   g.setIndex(index);
  }
  if(!skin){
   g.setAttribute('kitPoint',new Float32BufferAttribute(out,3));
   g.userData.kitScale=p.setFromMatrixScale(bind).x;
  }
 });
}
const patches=String.raw`
 uniform sampler2D kitPatches;
 uniform float kitHand,kitSleeve;
 vec3 printPatch(vec3 cloth,vec2 uv,float row){
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.5)return cloth;
  if(row==3.)uv.x=.5+(uv.x-.5)*.25;
  vec4 ink=texture2D(kitPatches,vec2(uv.x,(row+uv.y)*.25));
  return mix(cloth,ink.rgb,ink.a);
 }
`;
// Project the symbol on the shell itself instead of suspending a flat
// logo above a curved cap. Exclude the underside of the ear guards.
function headgear(s,n,q,t,hand){
 const helmet=n.name==='Gear_Helmet';
 const cap=mark(s,t,t.u?.H||t.col||'#273650'),sheet=helmet?patchSheet(s,t):null;
 q.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{kitCap:{value:cap},kitPatches:{value:sheet},kitHand:{value:hand}});
  shader.vertexShader='attribute vec3 portraitPoint;\n varying vec4 shell; varying float visorUp;\n'+
   shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n visorUp=normal.y; shell=vec4(portraitPoint,dot(normal.xz,portraitPoint.xz-vec2(0.,52.)));');
  shader.fragmentShader='varying vec4 shell; varying float visorUp;\nuniform sampler2D kitCap;\n'+patches+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // The underside of the visor is matte. Pick out the cap's panel
   // seams and the stitching following the curved edge of its bill.
   float u=clamp(abs(shell.x)/80.,0.,1.);
   float front=251.-33.*u*u-23.*pow(u,6.)-shell.z;
   float bandWidth=max(.7,fwidth(front));
   if(shell.z>184.&&shell.y<1782.){
    if(visorUp<-.25)diffuseColor.rgb*=.36;
    ${helmet?'':`float seam=1.-smoothstep(0.,1.35+bandWidth,abs(front-7.));
    diffuseColor.rgb*=1.-.32*seam;`}
   }
   ${helmet?'':`if(shell.w>0.&&shell.y>1774.&&shell.z<192.){
    vec2 crown=shell.xz-vec2(0.,58.);
    float panels=min(abs(crown.x),abs(.51*abs(crown.x)-.86*abs(crown.y)));
    float width=.7+fwidth(panels);
    diffuseColor.rgb*=1.-.28*(1.-smoothstep(0.,width+1.3,panels));
   }`}
   if(shell.w>0.&&shell.z>91.&&shell.y>1781.){
    // In bind-pose millimetres the cap is 173 wide and the helmet 202.
    // Match the portrait artwork square (23.5%) above each visor.
    vec2 logoUV=.5+vec2(kitHand*shell.x,${helmet?'1822.':'1819.'}-shell.y)/${helmet?'48.':'41.'};
    if(max(abs(logoUV.x-.5),abs(logoUV.y-.5))<.5){
     vec4 ink=texture2D(kitCap,logoUV);
     diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a);
    }
   }
   ${helmet?`if(shell.w>0.&&abs(shell.x)>68.){
    vec2 decalUV=vec2(.5-sign(shell.x)*kitHand*(shell.z-61.)/109.,.5+(1755.-shell.y)/36.);
    diffuseColor.rgb=printPatch(diffuseColor.rgb,decalUV,1.);
   }`:''}`);
 };
 q.customProgramCacheKey=()=>helmet?'kit.helmet':'kit.cap';
}
function collar(q,edge){
 q.onBeforeCompile=shader=>{
  shader.uniforms.kitEdge={value:new Color(edge)};
  shader.vertexShader='varying float course;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n course=uv.y;');
  shader.fragmentShader='varying float course; uniform vec3 kitEdge;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float aa=max(.012,fwidth(course));
   float welt=1.-smoothstep(.013-aa,.013+aa,abs(course-.48));
   diffuseColor.rgb=mix(diffuseColor.rgb,kitEdge,welt*.83);`);
 };
 q.customProgramCacheKey=()=>'kit.collar';
}
const band=String.raw`
 float kitBand(float d,float halfWidth){
  float aa=max(fwidth(d)*0.62,0.0004);
  return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
 }
`;
// Small ridges are evaluated on the rest mesh, then differentiated on the
// deformed surface. A crease stays attached to the waist or shoulder through
// a full swing. Filter it away before it becomes a subpixel stripe.
const fabric=String.raw`
 float ridge(float d,float r){
  float t=max(0.,1.-abs(d/r));
  return t*t*(3.-2.*t);
 }
 vec3 raisedThread(vec3 base,vec3 at,float relief){
  vec3 dx=dFdx(at),dy=dFdy(at);
  vec3 u=cross(dy,base),v=cross(base,dx);
  float k=dot(dx,u);
  vec3 change=(dFdx(relief)*u+dFdy(relief)*v);
  vec3 b=normalize(base-sign(k)*change/max(1.e-8,abs(k)));
  float lod=smoothstep(.013,.046,max(length(dx),length(dy)));
  return mix(b,base,lod);
 }
`;
// Sleeve colour, piping, pinstripe spacing and side panel for the two
// versions of each original kit, in the same order as the club catalogue.
// A null panel keeps the body colour. Custom kits keep their own palette.
const ivory='#f2efe6';
const cuts={
 seoul_comets:    [[null,'#a50034',.039],[ivory,'#aa0034']],
 seoul_hounds:    [['#131230','#ed1c24'],[null,ivory,0,'#ed1c24']],
 incheon_seagulls:[[null,'#15233b'],[ivory,'#18283d']],
 suwon_sparks:    [['#17171c','#ed1c24',0,'#ed1c24'],[null,'#ed1c24',0,'#a70717']],
 goyang_storm:    [[null,'#c6b18a',0,'#570514'],[null,'#c6b18a']],
 daejeon_redfox:  [['#282828','#f37321',0,'#f37321'],['#282828',ivory]],
 gwangju_blazes:  [['#e40029','#ffd34f'],['#202027','#ffd34f',0,'#ffd34f']],
 daegu_thunders:  [[null,'#074ca1',.038],[null,ivory,0,'#10305a']],
 busan_waves:     [['#041e42','#d00f31'],[ivory,'#d00f31']],
 changwon_anchors:[[null,'#c6a269'],[null,'#c6a269',0,'#c6a269']]
};
// Use the same eight cuts as the club page. Contrasting trim keeps the
// crest and player number legible when either colour is customised.
function teamCut(art,cloth,ink){
 const base=new Color(art.primary),accent=new Color(art.secondary);
 const tone=c=>.2126*c.r+.7152*c.g+.0722*c.b;
 const far=c=>Math.abs(tone(cloth)-tone(c))>.18;
 const panel=far(base)?base:far(accent)?accent:ink;
 switch(art.pattern){
  case 0:return [null,accent,.038];
  case 1:return [panel,accent];
  case 2:return [null,accent,0,panel];
  case 3:return [panel,accent,.041];
  case 4:return [panel,accent,0,null,1];
  case 5:return [panel,accent,0,null,2];
  case 6:return [null,accent,0,panel,3];
  default:return [null,accent,.043,panel];
 }
}
const jersey=String.raw`
 float side=abs(vKit.x);
 float sleeve=side-.57*(vKit.y-1.34);
 float distanceToSeam=side-min(.230,.099+.56*max(0.,1.55-vKit.y));
 if(kitYoke==1.)distanceToSeam=max(distanceToSeam,vKit.y-1.492+.13*side);
 if(kitYoke==2.)distanceToSeam=max(distanceToSeam,vKit.y-1.476-.26*min(.21,side));
 float filterWidth=max(.001,.62*fwidth(distanceToSeam));
 float panel=smoothstep(-filterWidth,filterWidth,distanceToSeam);
 float cuff=step(.25,side)*kitBand(sleeve-.383,.009);
 float trim=step(.25,side)*kitBand(sleeve-.361,kitYoke==3.?.009:.003);
 float piping=kitBand(distanceToSeam,.0028)*kitRaglan;
 float sideSeam=kitGusset*kitBand(vKit.z,.021)*smoothstep(.126,.158,side)*(1.-smoothstep(1.32,1.36,vKit.y));
 float placket=step(.077,vKit.z)*step(vKit.y,1.542)*kitBand(vKit.x+kitHand*.012,.0019);
 float button=length(vec2(vKit.x-kitHand*.0058,mod(vKit.y-1.49+.045,.09)-.045));
 // The catalogue artwork already includes the button placket.
 float stud=step(.113,vKit.z)*step(vKit.y,1.51)*kitBand(button,.007)*(1.-kitPrinted*step(1.051,vKit.y));
 float ply=mod(vKit.x+.5*kitPin,kitPin)-.5*kitPin;
 float stripe=step(kitPin,.1)*kitBand(ply,.00125)*step(.024,side);
 float clean=smoothstep(.098,.198,side)+step(-.02,vKit.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitTrim,min(1.,clean)*stripe*.54);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitPanel,panel);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitInsert,sideSeam);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitTrim,max(cuff,placket*.84));
 diffuseColor.rgb=mix(diffuseColor.rgb,kitEdge,max(piping,trim));
 diffuseColor.rgb=mix(diffuseColor.rgb,kitContrast,stud*.69);
 if(vKit.z>.055&&side<.181&&vKit.y>1.044&&vKit.y<1.478){
  vec2 st=vec2(.5+kitHand*vKit.x/.362,(1.478-vKit.y)/.434);
  vec4 printInk=texture2D(kitLogo,vec2(st.x,st.y*3./7.));
  diffuseColor.rgb=mix(diffuseColor.rgb,printInk.rgb,printInk.a*(1.-panel));
 }
 if(vKit.z<-.021&&side<.191&&vKit.y>1.065&&vKit.y<1.453){
  float x=-kitHand*vKit.x,y=vKit.y;
  vec2 st=y>1.34?vec2(.5+x/.382,(1.448-y-x*x*.88)/.108):vec2(.5+x/.265,(1.34-y)/.264);
  if(max(abs(st.x-.5),abs(st.y-.5))<.5){
   st.y=y>1.34?(st.y+3.)/7.:(st.y*3.+4.)/7.;
   vec4 number=texture2D(kitLogo,st);
   diffuseColor.rgb=mix(diffuseColor.rgb,number.rgb,number.a);
  }
 }
 // Place the lettering in the bind frame. Mirror the print coordinates
 // once for left-handers so words still read from left to right.
 if(side>.276&&vKit.y>1.356){
  float u=-kitHand*sign(vKit.x)*(vKit.z-.004);
  if(kitSleeve>.5){
   vec2 decalUV=vec2(.5+u/.145,.5+(sleeve-.299)/.070);
   diffuseColor.rgb=printPatch(diffuseColor.rgb,decalUV,0.);
  }else if(kitHand*vKit.x<0.){
   vec2 decalUV=vec2(.5+u/.10,.5+(sleeve-.293)/.118);
   diffuseColor.rgb=printPatch(diffuseColor.rgb,decalUV,3.);
  }else{
   vec2 numberUV=vec2(.5+u/.132,.5+(sleeve-.295)/.118);
   if(max(abs(numberUV.x-.5),abs(numberUV.y-.5))<.5){
    vec4 number=texture2D(kitLogo,vec2(numberUV.x,(numberUV.y*3.+4.)/7.));
    diffuseColor.rgb=mix(diffuseColor.rgb,kitDigit,number.a);
   }
  }
 }
 if(vKit.z<-.025&&vKit.y>1.443){
  vec2 decalUV=vec2(.5-kitHand*vKit.x/.188,.5+(1.482-vKit.y)/.049);
  diffuseColor.rgb=printPatch(diffuseColor.rgb,decalUV,2.);
 }
 float height=vKit.y+.035*sin(12.*vKit.x+vKit.z*9.)+vKit.z*.09;
 float low=ridge(height-1.022,.021)+.76*ridge(height-1.063+side*.073,.014);
 low+=.68*ridge(height-1.133+vKit.x*.26,.031)*smoothstep(.011,.15,side);
 float pleat=ridge(side-.121-.39*(vKit.y-1.12),.024)*ridge(vKit.y-1.18,.207);
 float fold=ridge(vKit.y+.28*vKit.z-.29*side-1.059,.018)*smoothstep(.066,.181,side);
 float arm=smoothstep(.195,.25,side);
 float shoulder=ridge(sleeve+.096*vKit.z-.291,.019)+.55*ridge(sleeve-.33,.014);
 float under=ridge(side-.199,.061)*ridge(vKit.y-1.345,.115);
 float occlusion=.26*under+.17*ridge(vKit.y-.993,.071)+.10*ridge(vKit.y-1.52,.09)*ridge(side,.12);
 float drape=mix(low+pleat+.66*fold,shoulder,arm);
 float kitRise=.0051*drape+.0021*cuff+.0013*placket+.0013*piping+.002*stud-.007*under;
 diffuseColor.rgb*=1.-occlusion+.071*drape;
`;
const pants=String.raw`
 float side=abs(vKit.x);
 if(vKit.z>.047){
  vec2 decalUV=vec2(.5+(kitHand*vKit.x+.129)/.119,.5+(.824-vKit.y)/.049);
  diffuseColor.rgb=printPatch(diffuseColor.rgb,decalUV,2.);
 }
 float outerLeg=step(.145,side);
 float seam=outerLeg*kitBand(vKit.z-.018,.0045);
 float leg=vKit.y+.18*vKit.x*sign(vKit.z+.13)+.028*sin(vKit.z*22.-vKit.x*11.);
 float gait=ridge(leg-.548,.018)+.61*ridge(leg-.586,.024);
 float tension=ridge(leg+.46*side-.93,.021)+.73*ridge(leg+.24*side-.892,.029);
 float tucked=ridge(leg-.155,.026)+.59*ridge(leg-.208,.014);
 float roll=.75*gait+.85*tension+tucked;
 float pocket=step(vKit.z,-.05)*ridge(side-.115,.066)*ridge(vKit.y+side*.16-.925,.005);
 float kitRise=.0058*roll+.0014*seam-.003*pocket;
 diffuseColor.rgb=mix(diffuseColor.rgb,kitSide,seam*.88);
 diffuseColor.rgb*=1.-.14*ridge(vKit.y-.977,.084)-.19*pocket+.067*roll;
`;
const guard=String.raw`
 float side=abs(vKit.x);
 float panel=step(.11,vKit.z);
 float arch=.18*side+vKit.y;
 float joint=.18*abs(fract((arch-1.095)/.09)-.5);
 float lower=1.-smoothstep(1.34,1.39,arch);
 float ribs=kitBand(joint,.009)*lower;
 float sidePad=kitBand(side-.144-.05*(vKit.y-1.2),.007);
 float binding=kitBand(side-.192,.008);
 float chestY=arch-1.403;
 float yoke=kitBand(chestY,.016);
 float welt=kitBand(chestY-.025,.004);
 float split=max(ribs,sidePad);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitSide,.59*step(.147,side));
 diffuseColor.rgb=mix(diffuseColor.rgb,kitTrim,panel*max(binding,yoke));
 diffuseColor.rgb=mix(diffuseColor.rgb,kitContrast,panel*welt*.84);
 diffuseColor.rgb*=1.-split*.58;
 float kitRise=panel*(.002*yoke-.0045*split);
`;
const shin=String.raw`
 float rim=kitBand(vKit.y-.517,.012);
 float ribs=kitBand(abs(vKit.x)-.138,.025)*step(vKit.y,.426);
 float kitRise=.0015*rim+.0035*ribs;
 diffuseColor.rgb=mix(diffuseColor.rgb,kitSide,ribs*.8);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitTrim,rim*.7);
`;
const socks=String.raw`
 float cuff=max(kitBand(vKit.y-.412,.0075),kitBand(vKit.y-.438,.0035));
 diffuseColor.rgb=mix(diffuseColor.rgb,kitContrast,cuff*.85);
`;
const wrist=String.raw`
 float tape=kitBand(abs(vKit.x)-.627,.014);
 diffuseColor.rgb=mix(diffuseColor.rgb,kitSide,tape);
`;
const paint={Gear_ChestProtector:guard,Gear_ShinGuard_L:shin,Gear_ShinGuard_R:shin,Jersey:jersey,Pants:pants,Pants_Long:pants,Socks:socks,Gear_BattingGlove_L:wrist,Gear_BattingGlove_R:wrist};

export function kitMaterial(s,n,q,t,clock,mirrored){
 const k=n.name,g=n.geometry,hand=mirrored?-1:1;
 if((k==='Gear_Cap'||k==='Gear_Helmet')&&g.attributes.portraitPoint)headgear(s,n,q,t,hand);
 if(k!=='Gear_Collar'&&(!(k in layers)||!g.attributes.kitPoint))return;
 const shirt=new Color(t.u?.S||'#eeeeee'),light=.21*shirt.r+.72*shirt.g+.07*shirt.b>.42;
 const dark=t.u?.H||'#19314d',white='#fffdf7',primary=new Color(dark);
 const strong=primary.r*.21+primary.g*.72+primary.b*.07>.56?'#142339':dark;
 const line=light?strong:white,edge=light?white:strong;
 const side=light?dark:t.u?.S||dark;
 const art=s.clubArt?.get(t.u?.tid);
 const printed=art?.kit&&cuts[art.mark]?.[light?0:1];
 const cut=printed||(art&&teamCut(art,shirt,line));
 const [panel,trim,pin,insert,yoke]=cut||[];
 if(k==='Gear_Collar'){
  if(cut)collar(q,trim);
  return;
 }
 const cloth=printed&&light?ivory:shirt;
 const sleeve=new Color(panel||cloth);
 const digit=.21*sleeve.r+.72*sleeve.g+.07*sleeve.b>.42?strong:white;
 if(k==='Jersey')q.color.set(cloth);
 if(k==='Pants'||k==='Pants_Long')q.color.set(light?'#f1f2f1':'#d3d8dd');
 if(k.startsWith('Gear_BattingGlove'))q.color.set(t.id%3===1?dark:'#eeefeb');
 const pads=k==='Gear_ChestProtector'||k.startsWith('Gear_ShinGuard');
 if(pads){q.color.set(dark).lerp(new Color('#18202c'),.78);q.roughness=.65;}
 const logo=k==='Jersey'?jerseySheet(s,t,line,edge,light):null;
 const sheet=k==='Jersey'||k==='Pants'||k==='Pants_Long'?patchSheet(s,t):null;
 const meter=1/g.userData.kitScale;
 const loose=k==='Pants'||k==='Pants_Long';
 q.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   kitPatches:{value:sheet},kitHand:{value:hand},kitSleeve:{value:t.u?.patches?.sleeve?1:0},
   kitYoke:{value:yoke||0},kitPrinted:{value:printed?1:0},kitRaglan:{value:panel?1:0},kitGusset:{value:insert?1:0},kitPin:{value:pin||1},
   kitPanel:{value:sleeve},kitDigit:{value:new Color(digit)},kitEdge:{value:new Color(trim||line)},kitInsert:{value:new Color(insert||line)},
   kitLogo:{value:logo},kitTrim:{value:new Color(pads?dark:line)},kitSide:{value:new Color(pads?dark:side)},
   kitContrast:{value:new Color(white)},kitSize:{value:meter*layers[k]},kitTime:clock
  });
  shader.vertexShader=`
   uniform float kitTime,kitSize;
   attribute vec3 kitPoint;
   varying vec3 vKit;
  `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vKit=kitPoint;
   float kitD=kitSize;
   ${loose?'kitD*=1.+.105*sin(kitTime*7.0+kitPoint.y*21.+abs(kitPoint.x)*12.)*(1.-smoothstep(.35,.89,kitPoint.y));':''}
   transformed+=normalize(normal)*kitD;
  `);
  if(paint[k]){
   shader.fragmentShader=`
    varying vec3 vKit;
    uniform float kitYoke,kitPrinted,kitRaglan,kitGusset,kitPin;
    uniform vec3 kitPanel,kitEdge,kitInsert,kitDigit;
    uniform vec3 kitTrim,kitSide,kitContrast;
    uniform sampler2D kitLogo;
    ${patches}
    ${band}
    ${fabric}
   `+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+paint[k]);
   if(pads||loose||k==='Jersey')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
     '#include <normal_fragment_maps>\nnormal=raisedThread(normal,-vViewPosition,kitRise);');
  }
 };
 q.customProgramCacheKey=()=>'kit.'+(paint[k]?k:'outer');
}
