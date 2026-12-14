import {DynamicDrawUsage,InstancedMesh,PlaneGeometry,ShaderMaterial} from 'three';

// A mound slopes down from the rubber by 1 inch per foot. The cutouts
// around the bags and foul lines use a second, slightly raised clay layer.
export function clayAt(x,z){
 const d=Math.hypot(x,z-17.983);
 if(d<2.72)return .254-Math.hypot(Math.max(0,Math.abs(x)-.76),Math.max(0,Math.abs(z-18.71)-.43))/12;
 if(Math.hypot(x,z)<3.73||Math.hypot(Math.abs(x)-19.4,z-19.4)<1.35||Math.hypot(x,z-38.8)<1.38)return .044;
 if(Math.abs(x)+Math.abs(z-19.4)>18.11&&Math.abs(x)<z+2.2&&d<28.92)return .029;
 return null;
}

const vertex=`
 varying vec2 disk;
 varying vec3 dust;
 void main(){
   vec3 pos=instanceMatrix[3].xyz;
   dust=instanceMatrix[0].xyz;
   disk=position.xy;
   vec4 center=modelViewMatrix*vec4(pos,1.);
   center.xy+=position.xy*instanceMatrix[1].xy;
   gl_Position=projectionMatrix*center;
 }
`;
const fragment=`
 varying vec2 disk;
 varying vec3 dust;
 void main(){
   float radius=dot(disk,disk);
   float edge=1.-smoothstep(dust.y,1.,radius);
   vec3 tanColor=mix(vec3(.23,.098,.054),vec3(.75,.47,.29),dust.z);
   gl_FragColor=vec4(tanColor,edge*dust.x);
   #include <colorspace_fragment>
 }
`;

// One fixed-size batch. Grains are ballistic, the softer dust expands with
// drag. Emit on *crossing* a contact key so a 30 Hz frame cannot skip it.
export function createFooting(s){
 const size=80,geo=new PlaneGeometry(2,2);
 const mat=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false});
 const mesh=new InstancedMesh(geo,mat,size);
 mesh.name='ClayContact';mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
 mesh.instanceMatrix.setUsage(DynamicDrawUsage);
 s.scene.add(mesh);s.customMaterials.push(mat);
 const pool=Array.from({length:size},()=>({end:0})),M=mesh.instanceMatrix.array;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let cursor=0,until=0;
 function puff(now,x,z,amount,rate,dx=0,dz=0){
  const ground=clayAt(x,z);if(ground===null)return;
  const seed=x*11+z*23;
  const velocity=Math.min(4,Math.max(.75,rate));
  for(let i=0;i<amount;i++){
   const p=pool[cursor++%size];
   const mote=i%3!==0,angle=2.4*i+seed,k=.5+.5*Math.sin(angle*4.67);
   const distance=mote?.55+1.73*k:.19+.74*k;
   p.born=now;p.rate=velocity;
   p.x=x+.05*Math.sin(i);p.z=z+.06*Math.cos(i);
   p.y=ground+.026;p.vy=mote?.82+1.25*k:.22+.32*k;
   p.vx=Math.cos(angle)*distance+dx;p.vz=Math.sin(angle)*distance+dz;
   p.mote=mote;p.k=k;p.life=mote?2*p.vy/9.81:.39+.263*k;
   p.end=now+p.life*1000/velocity;until=Math.max(until,p.end);
  }
 }
 function tick(a,now){
  if(!a.action||!a.shadePose||!a.root.visible)return;
  const motion=a.motion,t=a.action.time,rate=a.action.getEffectiveTimeScale();
  const foot=a.shadePose.LeftFoot?.p;
  const old=a._strikeMotion===motion&&a._strikeTime<=t?a._strikeTime:0;
  a._strikeMotion=motion;a._strikeTime=t;
  if(/^pitch_.*_stretch$/.test(motion)&&old<.645&&t>=.645&&foot){
   puff(now,foot.x,foot.z,14,rate,0,-.18);
  }else if(/^swing/.test(motion)&&old<.69&&t>=.69&&foot){
   puff(now,foot.x,foot.z,7,rate);
  }else if(/^(slide|field_slide|field_dive)/.test(motion)){
   const hip=a.shadePose.Hips?.p;
   if(hip&&hip.y<.61&&t>old&&t>.11&&t<1.1&&Math.floor(t*14)>Math.floor(old*14)){
    const yaw=a.root.rotation.y;
    puff(now,hip.x,hip.z,11,rate,.56*Math.sin(yaw),.56*Math.cos(yaw));
   }
  }
 }
 return {
  get visible(){return mesh.visible;},
  clear(){
   until=cursor=mesh.count=0;mesh.visible=false;
   for(const p of pool)p.end=0;
  },
  update(now){
   if(reduced?.matches){mesh.visible=false;return;}
   for(const a of s.actors.values())tick(a,now);
   const m=s.ballMotion;
   if(m?.hops&&m.batted){
    const pos=s.ball.position;
    if(pos.y<.116&&!m.kicked)puff(now,pos.x,pos.z,6,1);
    m.kicked=pos.y<.116;
   }
   mesh.count=0;
   if(until>now)for(const p of pool){
    if(p.end<=now)continue;
    const t=(now-p.born)*p.rate/1000,life=t/p.life;
    const drag=p.mote?t:t/(1+2.7*t);
    const r=p.mote?.008+.019*p.k:.067+.276*life;
    const offset=16*mesh.count++;
    M[offset]=p.mote?.86*(1-life*life):.22*(1-life);
    M[offset+1]=p.mote?.41:0;M[offset+2]=p.mote?p.k:.87;
    M[offset+4]=r;M[offset+5]=p.mote?r:r*.78;
    M[offset+12]=p.x+p.vx*drag;
    M[offset+13]=p.y+p.vy*t-(p.mote?4.905*t*t:0);
    M[offset+14]=p.z+p.vz*drag;
   }
   mesh.visible=mesh.count>0;
   if(mesh.visible){
    mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
    mesh.instanceMatrix.needsUpdate=true;
   }
  },
  dispose(){mesh.dispose();geo.dispose();}
 };
}
