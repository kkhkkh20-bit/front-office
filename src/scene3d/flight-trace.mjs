import {BufferGeometry,Float32BufferAttribute,ShaderMaterial,Mesh,DoubleSide,Vector2,Vector3,Color,DynamicDrawUsage} from 'three';

// Screen-width ribbon. Re-sample only the part of the arc already travelled.
// This survives skipped frames and fast replay without tracing the next play.
const N=28;
export function createTrace(){
 const geometry=new BufferGeometry(),indices=[],coords=[];
 const attr=()=>new Float32BufferAttribute(new Float32Array(N*6),3).setUsage(DynamicDrawUsage);
 const vertex=attr(),tangent=attr();
 for(let i=0;i<N;i++){
  const n=i*2;
  coords.push(-1,i/(N-1),1,i/(N-1));
  if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
 }
 geometry.setAttribute('position',vertex);
 geometry.setAttribute('slope',tangent);
 geometry.setAttribute('uv',new Float32BufferAttribute(coords,2));geometry.setIndex(indices);
 const material=new ShaderMaterial({
  uniforms:{dims:{value:new Vector2()},widthPx:{value:3},tint:{value:new Color()},strength:{value:1}},
  transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false,
  vertexShader:`
    attribute vec3 slope;
    uniform vec2 dims;
    uniform float widthPx;
    varying vec2 tex;
    void main(){
     tex=uv;
     vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
     vec4 q=projectionMatrix*modelViewMatrix*vec4(slope,0.);
     vec2 d=(q.xy*p.w-p.xy*q.w)*dims;
     vec2 n=vec2(-d.y,d.x)/max(.00001,length(d));
     float taper=.22+.78*pow(1.-uv.y,.54);
     p.xy+=n*uv.x*widthPx*taper*p.w*2./dims;
     gl_Position=p;
    }`,
  fragmentShader:`
    uniform vec3 tint;
    uniform float strength;
    varying vec2 tex;
    void main(){
     float u=abs(tex.x);
     float edge=1.-smoothstep(.55,1.,u);
     float core=1.-smoothstep(.14,.54,u);
     vec3 c=mix(tint*.106,tint,core);
     float fade=pow(1.-tex.y,1.2);
     gl_FragColor=vec4(c,strength*edge*fade*(.34+.66*core));
     #include <colorspace_fragment>
    }`
 });
 const mesh=new Mesh(geometry,material);
 mesh.name='BallFlightTrace';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=5;
 const curve=Array.from({length:N},()=>new Vector3()),delta=new Vector3();
 mesh.sample=(s,m,f,at)=>{
  mesh.visible=false;
  if(!s.traceOn||!s.ball.visible||m.roll||f<.007)return;
  const u=material.uniforms;
  const batter=m.pitch&&s.shot==='hitter';
  u.dims.value.set(Math.max(1,s.width||s.height*s.camera.aspect),Math.max(1,s.height));
  const width=m.pitch?(batter?5.4:4.1):m.batted?4.85:3.9;
  u.widthPx.value=width*(s.height<300?.81:1);
  u.tint.value.set(m.pitch?0xfff3c5:m.batted?0xffdd8a:0xe2f8ff);
  u.strength.value=(s.minMotion?.matches?.48:1)*(m.pitch?.96:.97);
  const history=m.pitch?(batter?.61:.43):m.ground?.18:m.batted?.126:.32;
  const back=Math.min(f,history*(s.minMotion?.matches?.43:1),m.pitch?.76:560/Math.max(1,m.duration));
  const drift=delta.copy(s.ball.position).sub(at(m,f,curve[0]));
  for(let i=0;i<N;i++){
   const t=i/(N-1);
   const p=at(m,f-back*t,curve[i]).addScaledVector(drift,(1-t)**3);
   if(m.ground)p.y=Math.max(.066,p.y);
   vertex.setXYZ(i*2,p.x,p.y,p.z);vertex.setXYZ(i*2+1,p.x,p.y,p.z);
  }
  for(let i=0;i<N;i++){
   delta.copy(curve[Math.min(N-1,i+1)]).sub(curve[Math.max(0,i-1)]);
   tangent.setXYZ(i*2,delta.x,delta.y,delta.z);tangent.setXYZ(i*2+1,delta.x,delta.y,delta.z);
  }
  vertex.needsUpdate=tangent.needsUpdate=true;mesh.visible=true;
 };
 return mesh;
}
