import {
 Color, DynamicDrawUsage, InstancedMesh, PlaneGeometry, ShaderMaterial, Vector3
} from 'three';
import {fieldKind,fieldPatch,tagField,tuneParkMaterial} from '../../assets/match3d/field-look.ts';

/* The source field ships UV maps and three world-space surface shaders.
   Register the latter too, then grade the clays and the mowing pattern.
   The plate and rubber are fixed landmarks, independent of the board projection. */
export function surface(m,anisotropy,venue){
 const kind=fieldKind(m.name);
 if(!kind){
  const patch=tuneParkMaterial(m);if(patch)m.onBeforeCompile=patch;
  if(m.name==='chalk')m.color.set('#e2d9c5');
  if(m.name==='wall_padding'){m.color.set('#8da9b5');m.emissive.set('#0a1a20');m.roughness=.8;}
  return;
 }
 if(m.map)m.map.anisotropy=anisotropy;
 m.roughness=1;
 tagField(m,kind);
 const apply=fieldPatch(kind);
 m.onBeforeCompile=shader=>{
  apply(shader);
  shader.uniforms.uTurf={value:Math.max(0,((venue?.levels?.turf??2)-1)/11)};
  shader.uniforms.uIndoor={value:venue?.dome?1:0};
  shader.uniforms.uSchool={value:venue?.kind!=='school'?0:venue.turf?2:1};
  shader.fragmentShader='uniform float uTurf,uIndoor,uSchool;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    {
     vec2 p=vCbWorld.xz;
     if(uCbFieldKind==0){
       vec2 mound=p-vec2(0.,18.44);
       vec2 box=vec2(abs(p.x)-.9,p.y-.17);
       float noise=cbNoise(p*vec2(5.,2.3));
       float wear=1.-smoothstep(.26,.76,length(mound*vec2(1.,2.2))+.18*noise);
       wear+=1.-smoothstep(.2,.75,length((mound+vec2(0.,1.36))*vec2(1.1,.88))+.14*noise);
       wear+=1.-smoothstep(.25,.89,length(box*vec2(1.43,.73))+.2*noise);
       wear+=1.-smoothstep(.36,1.2,length((p+vec2(0.,1.67))*vec2(1.,.69))+.2*noise);
       float grit=cbNoise(p*vec2(14.,21.))-.5;
       vec3 clay=mix(vec3(.28,.117,.067),vec3(.52,.278,.14),cbFbm(p*.84));
       diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.77,.80,.86),clay,.47);
       diffuseColor.rgb*=.94+.23*grit+.16*(noise-.5);
       diffuseColor.rgb*=1.-.16*(1.-smoothstep(.1,2.65,length(mound)));
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.69,.62,.58),
         clamp(wear,0.,1.)*(.76+grit*.8));
       vec2 comb=p*vec2(23.,14.);
       float scuff=cbNoise(comb+noise*4.)*cbNoise(p*9.5);
       float smudge=cbFbm(p*vec2(4.3,2.3)+noise*.51);
       diffuseColor.rgb*=1.+wear*((scuff-.3)*.35+(smudge-.57)*.52);
       diffuseColor.rgb+=vec3(.039,.027,.018)*scuff*wear;
       if(uSchool==1.){
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.384,.204,.106)*(.84+.23*grit+.18*noise),.43);
       }
     }else if(uCbFieldKind==1){
       float fibres=cbNoise(p*vec2(13.,8.));
       float roll=cbFbm(p*.22);
       diffuseColor.rgb*=vec3(.51,1.04,1.53)*(.91+.12*roll+.092*fibres);
       diffuseColor.rgb+=vec3(.005,.017,.021)*(.68+roll);
       float stress=(1.-uTurf)*smoothstep(.47,.87,roll);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.167,.191,.076),stress*.23);
       diffuseColor.rgb*=vec3(1.-.13*uIndoor,1.+.081*uTurf,1.+.11*uIndoor);
       if(uSchool==1.){
         float ahead=length(p-vec2(0.,18.4));
         float rake=sin(ahead*32.+roll*2.)*(1.-smoothstep(.0,.31,fwidth(ahead)));
         float grain=cbNoise(p*vec2(3.1,4.))+fibres-1.;
         vec3 ash=mix(vec3(.298,.145,.075),vec3(.536,.323,.166),roll);
         diffuseColor.rgb=ash*(.938+.21*grain+.021*rake);
       }else if(uSchool==2.){
         vec3 fibresColor=vec3(.032,.19,.109)*(.85+.125*roll+.106*fibres);
         diffuseColor.rgb=mix(diffuseColor.rgb,fibresColor,.71);
       }
     }
    }
  `);
 };
}

// The mound slopes toward home at one inch per foot. A dense patch of
// ground under each capsule follows this slope even without GPU shadows.
const vs=`
 varying vec2 v;
 varying vec3 shape;
 float surfaceY(vec2 p){
   vec2 q=p-vec2(0.,17.983);
   float r=length(q);
   if(r<2.75){
     float dy=max(0.,abs(p.y-18.71)-.43)/12.;
     float dx=max(0.,abs(p.x)-.76)/12.;
     float slope=.254-length(vec2(dx,dy));
     return max(.06,min(slope,.028+(2.75-r)*.5))+.012;
   }
   if(length(p)<3.77)return .049;
   if(abs(p.x)+abs(p.y-19.4)<18.1)return .065;
   if(p.y<46.95 && (p.y<.0||p.y<abs(p.x)+2.30||length(q)<28.97))return .047;
   return .011;
 }
 void main(){
   shape=instanceMatrix[2].xyz;
   v=position.xy*vec2(shape.x+shape.y,shape.y);
   vec2 p=instanceMatrix[3].xz+instanceMatrix[0].xz*v.x+instanceMatrix[1].xz*v.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(p.x,surfaceY(p),p.y,1.);
 }
`;
const fs=`
 varying vec2 v;
 varying vec3 shape;
 void main(){
   vec2 d=vec2(max(0.,abs(v.x)-shape.x),v.y);
   float r=dot(d,d)/(shape.y*shape.y);
   float opacity=(1.-smoothstep(.025,1.,r))*shape.z;
   gl_FragColor=vec4(.009,.013,.023,opacity);
   #include <colorspace_fragment>
 }
`;
const limbs=[['Hips','Spine2',.285],['Neck','Head',.159],
 ['LeftArm','LeftForeArm',.1],['RightArm','RightForeArm',.1],
 ['LeftForeArm','LeftHand',.098],['RightForeArm','RightHand',.098],
 ['LeftUpLeg','LeftLeg',.151],['RightUpLeg','RightLeg',.151],
 ['LeftLeg','LeftFoot',.107],['RightLeg','RightFoot',.107]];
function joints(a){
 if(a.shadePose)return a.shadePose;
 const nodes={};
 const required=[...new Set(limbs.flatMap(pair=>pair.slice(0,2)).concat('LeftToeBase','RightToeBase'))];
 for(const name of required){
  const bone=a.model.getObjectByName('mixamorig'+name);if(bone)nodes[name]={bone,p:new Vector3()};
 }
 return a.shadePose=nodes;
}

export function createContactShadows(s){
 const g=new PlaneGeometry(2,2,8,4),m=new ShaderMaterial({
  vertexShader:vs,fragmentShader:fs,toneMapped:false,transparent:true,depthWrite:false
 });
 const footprints=new InstancedMesh(g,m,384),M=footprints.instanceMatrix.array;
 footprints.name='ContactShadows';footprints.count=0;footprints.renderOrder=-1;
 footprints.frustumCulled=false;footprints.instanceMatrix.setUsage(DynamicDrawUsage);
 s.scene.add(footprints);s.customMaterials.push(m);
 function capsule(x,z,x1,z1,r,opacity){
  if(opacity<=.005||footprints.count>=footprints.instanceMatrix.count)return;
  const dx=x1-x,dz=z1-z,len=Math.hypot(dx,dz),c=len?dx/len:1,d=len?dz/len:0;
  const i=footprints.count++*16;
  M[i]=c;M[i+2]=d;M[i+4]=d;M[i+6]=-c;
  M[i+8]=len*.5;M[i+9]=r;M[i+10]=opacity;
  M[i+12]=(x+x1)/2;M[i+14]=(z+z1)/2;
 }
 function shade(a){
  if(!a.root.visible)return;
  const close=s.shot==='broadcast';
  if(close&&!a.pitcher&&a.role!=='catcher'&&a.role!=='batter'&&a.ump?.k!=='home')return;
  const parts=joints(a),q=a.root.position;
  a.root.updateMatrixWorld(true);
  for(const {bone,p} of Object.values(parts))p.setFromMatrixPosition(bone.matrixWorld);
  const h=a.pitcher&&q.z>16&&q.z<20?.24:q.z>45?0:.05;
  const hips=parts.Hips?.p||q;
  capsule(hips.x-.15,hips.z,hips.x+.15,hips.z,.61,.21);
  for(const side of ['Left','Right']){
   const a=parts[side+'Foot']?.p,b=parts[side+'ToeBase']?.p;
   if(!a||!b)continue;
   const lift=Math.max(0,Math.min(a.y-.085,b.y-.018)-h);
   capsule(a.x,a.z,b.x,b.z,.15+.35*lift,.63/(1+lift*12));
   capsule(a.x,a.z,b.x,b.z,.32+.35*lift,.21/(1+lift*6));
  }
  // Directional silhouettes for devices without the high-res shadow map.
  if(s.renderer.shadowMap.enabled&&q.z<34&&Math.abs(q.x)<32)return;
  const x=s.day?.88:.54,z=s.day?.258:.178;
  for(const [from,to,r] of limbs){
   const a=parts[from]?.p,b=parts[to]?.p;if(!a||!b)continue;
   const dy=Math.max(0,a.y-h),dy1=Math.max(0,b.y-h);
   capsule(a.x+x*dy,a.z+z*dy,b.x+x*dy1,b.z+z*dy1,r+.05*dy,s.day?.36:.23);
  }
 }
 return {
  update(){
   footprints.count=0;
   for(const a of s.actors.values())shade(a);
   for(const a of s.umps||[])shade(a);
   for(const a of s.coaches||[])shade(a);
   if(s.ball.visible){
    const {x,y,z}=s.ball.position;
    capsule(x,z,x,z,.09+Math.min(.22,y*.058),.64/(1+Math.max(0,y)*.8));
   }
   footprints.instanceMatrix.clearUpdateRanges();
   footprints.instanceMatrix.addUpdateRange(0,footprints.count*16);footprints.instanceMatrix.needsUpdate=true;
  },
  dispose(){g.dispose();footprints.dispose();}
 };
}

export function gradeLights(s){
 s.scene.environmentIntensity=s.day?.42:.27;
 s.light.position.set(s.day?-55:-34,63,s.day?-7:-2);
 s.light.target.position.set(0,0,9);
 s.scene.add(s.light.target);
 s.light.color=new Color(s.day?0xffefdc:0xf0f5ff);
 s.light.intensity=s.day?2.5:1.99;
 if(s.venue?.dome){
  s.scene.environmentIntensity=.433;
  s.light.position.set(-14,76,1);
  s.light.color.setHex(0xf4f9ff);s.light.intensity=2.264;
  s.light.shadow.radius=3.6;
  s.scene.fog.color.setHex(0x657c98);s.scene.fog.near=120;s.scene.fog.far=304;
 }
 s.light.shadow.normalBias=.018;
 s.light.shadow.bias=-.00015;
}
