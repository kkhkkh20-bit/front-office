import {
  Color, DoubleSide, DynamicDrawUsage, Frustum, InstancedBufferAttribute,
  InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Sphere, Vector3
} from 'three';

/* All randomness here is keyed to a physical seat. It never consumes a game
   or commentary draw, even when revisiting an inning or changing cameras. */
function rnd(i,salt){
 let h=Math.imul(i+1,2654435761)^Math.imul(salt+17,40503);
 h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;
 return (h>>>0)/4294967296;
}
const NEUTRAL=['#fbf8ef','#eeeae0','#bfcad2','#303843','#d1af84','#848589','#214057','#323444'].map(c=>new Color(c));

/* One material/program for all shirts, faces, caps and seats. Read the
   otherwise unused fourth matrix row as (phase, reaction, height). The mesh
   stays in the local seat frame, with anchored feet and articulated arms. */
function standPaint(day){
 return new ShaderMaterial({
  name:'stand_paint',vertexColors:true,side:DoubleSide,
  uniforms:{clock:{value:0},strength:{value:day?1.02:.82},
   homeDye:{value:new Color('#bc263f')},awayDye:{value:new Color('#286a96')}},
  vertexShader:`
   uniform float clock, strength;
   uniform vec3 homeDye,awayDye;
   attribute vec3 _hinge;
   mat2 bend(float angle){
    float c=cos(angle),s=sin(angle);return mat2(c,-s,s,c);
   }
   varying vec3 cloth;
   void main(){
    vec3 p=position;
    vec3 n=normal;
    float phase=instanceMatrix[0].w;
    float level=instanceMatrix[1].w;
    float height=instanceMatrix[2].w;
    if(height>0.0){
      float t=clock*(1.15+fract(phase)*.5)+phase;
      float clap=sin(t*6.7+sin(phase+t));
      float hand=(uv.y-.5)*2.5;
      bool head=hand>.2&&hand<.4;
      bool scarf=hand<-.2&&hand>-.4;
      bool leg=hand>.4&&hand<.5;
      if(abs(hand)>.5||scarf){
        // The arm turns around the shoulder. Rotate the forearm separately
        // around its own elbow to open the joint without changing its length.
        vec2 pivot=vec2(.15,-.038);
        vec2 upper=_hinge.xy-pivot;
        float lively=smoothstep(.33,.85,fract(phase*2.6));
        float idle=.058*sin(t*1.7)+lively*(.14+.14*clap);
        float reach=level*(.88+.115*sin(t*4.+phase));
        float angle=.947-atan(upper.x,upper.y);
        float shoulder=angle*reach+idle*(1.-level);
        mat2 swing=bend(shoulder);
        if(_hinge.z>3.){
          p.yz=pivot+swing*(p.yz-pivot);
          n.yz=swing*n.yz;
        }else{
          vec2 fore=p.yz-_hinge.xy;
          mat2 wave=bend(_hinge.z*reach+.153*clap*level+idle*(1.-level));
          p.yz=pivot+swing*upper+wave*fore;
          n.yz=wave*n.yz;
          if(!scarf)p.x+=hand*clamp(length(fore)*1.45,0.,1.)*
            (.157*level-.092*clap*lively*(1.-level));
        }
      }
      if(head){
        float yaw=.42*cos(phase*4.)+.13*sin(t*.85)+.075*clap*level;
        mat2 turn=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw));
        p.xz=turn*p.xz;
        n.xz=turn*n.xz;
      }
      // Extend the thigh from the seated hip while the knees, shins and
      // shoes stay at the step. The head and hands move with the torso.
      float lift=leg?1.-smoothstep(-.04,.55,p.z):1.;
      float lean=leg?0.:smoothstep(-.88,.8,p.y);
      p.y+=(height-1.0)*(p.y+.83)*lift;
      float rise=level*lift;
      p.y+=(.864+.077*clap)*rise+.018*sin(t*1.8)*lean;
      p.z+=.575*rise;
      p.x+=(.058*sin(t)+.122*sin(phase*13.0)+level*.115*sin(t*3.0))*lean;
      p.z+=lean*(.09+.17*cos(phase*12.0)+.032*cos(t));
    }
    vec3 world=mat3(instanceMatrix)*p+instanceMatrix[3].xyz;
    vec3 norm=normalize(mat3(instanceMatrix)*n);
    vec3 team=instanceMatrix[3].w>1.5?awayDye:homeDye;
    vec3 dye=uv.x>.89&&uv.x<.99?team:instanceColor;
    vec3 paint=color.rgb*mix(vec3(1.),dye,uv.x);
    float key=max(0.0,dot(norm,vec3(-.39,.72,.57)));
    float occlusion=mix(.24,1.0,smoothstep(-1.4,.55,p.y));
    // Light falls across blocks of seats and the edge of the upper deck.
    float zone=.5+.5*sin(world.x*.26+world.z*.16-1.1);
    float cover=mix(1.,.59,smoothstep(8.,22.,world.y+3.*zone));
    float shade=(.46+.18*norm.y+.58*key)*occlusion*(.83+.26*fract(phase))*cover;
    shade*=.9+.14*zone;
    vec3 bounce=vec3(.022,.028,.041)*occlusion;
    cloth=paint*shade*strength+bounce*.42;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying vec3 cloth;
   void main(){
    gl_FragColor=vec4(cloth,1.);
    #include <colorspace_fragment>
   }`
 });
}
/* A person less than twelve pixels tall can cost over a hundred triangles
   in a long shot. Shade the same seat, cap and hand motion on two triangles
   at that distance. Larger figures always use the actual Blender meshes. */
function distantPaint(paint){
 return new ShaderMaterial({
  name:'UpperRows',uniforms:paint.uniforms,
  vertexShader:`
   uniform float clock,strength;
   varying vec2 local;
   varying vec3 jersey;
   varying vec3 skin;
   varying vec3 pose;
   void main(){
    float phase=instanceMatrix[0].w;
    float rise=instanceMatrix[1].w;
    float t=clock*(1.15+fract(phase)*.5)+phase;
    float clap=sin(t*6.7+sin(phase+t));
    vec3 axis=instanceMatrix[3].xyz;
    axis.y+=.34*rise+.012*sin(1.8*t);
    axis.x+=.05*sin(phase*13.)+.022*sin(t);
    axis.z+=.164*rise+.06*cos(phase*12.);
    vec4 center=modelViewMatrix*vec4(axis,1.);
    local=position.xy;
    center.xy+=vec2(.435,.58)*local;
    center.y+=.16*(instanceMatrix[2].w-1.);
    vec3 s=mix(vec3(.38,.171,.091),vec3(.91,.6,.412),fract(phase*3.18));
    skin=s*strength;
    jersey=instanceColor*(.49+.21*fract(phase))*strength;
    pose=vec3(rise,clap,fract(phase*.73));
    gl_Position=projectionMatrix*center;
   }
  `,
  fragmentShader:`
   varying vec2 local;
   varying vec3 jersey;
   varying vec3 skin;
   varying vec3 pose;
   void main(){
    vec2 p=vec2(abs(local.x),local.y);
    float raise=pose.x,clap=pose.y;
    vec2 head=vec2(p.x*4.,(p.y-.43)*4.7);
    vec2 shoulder=vec2(p.x*1.83,(p.y+.24)*2.19);
    vec2 a=vec2(.375,.014),b=vec2(.39+.345*raise+.045*clap,-.18+raise*(.92+.09*clap));
    vec2 v=b-a;
    float along=clamp(dot(p-a,v)/dot(v,v),0.,1.);
    vec2 arm=p-a-along*v;
    vec3 color;
    if(dot(head,head)<1.){
      vec3 cap=pose.z<.59?jersey*1.11:vec3(.04,.025,.019);
      color=head.y>.19?cap:skin*(.76-.26*head.x);
    }else if(dot(arm,arm)<.019){
      color=along>.48?skin*.68:jersey*.82;
    }else if(dot(shoulder,shoulder)<1.){
      color=jersey*(.98-.28*p.x+1.13*p.y);
    }else if(p.x<.34&&p.y<-.46&&p.y>-.893)color=vec3(.023,.035,.047);
    else discard;
    gl_FragColor=vec4(max(vec3(.008),color),1.);
    #include <colorspace_fragment>
   }
  `
 });
}

function tintBuffer(mesh,count){
 mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(3*count),3);
 mesh.instanceColor.setUsage(DynamicDrawUsage);
 mesh.instanceMatrix.setUsage(DynamicDrawUsage);
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;
}

/* Reuse the exact anchors in the stadium. One seat, at most one spectator.
   The detailed batch has a hard budget independent of ticket sales. */
export function dressStands(s,objects,kit){
 const seats=[],old=[],paint=standPaint(s.day),variants=Array.from({length:10},()=>[]);
 paint.defaultAttributeValues._hinge=[0,0,0]; // Seats have no joints.
 const tinyPaint=distantPaint(paint),tinyGeo=new PlaneGeometry(2,2);
 s.customMaterials.push(paint,tinyPaint);
 for(const root of objects)root.traverse(mesh=>{
  if(!mesh.isInstancedMesh)return;
  if(/^Seats/.test(mesh.name))seats.push(mesh);
  if(/^Crowd/.test(mesh.name))old.push(mesh);
 });
 for(const m of old)m.removeFromParent();
 const shape=name=>kit.getObjectByName(name).geometry;
 const add=(mesh,far,near,limit)=>{
  mesh.geometry=shape(far);mesh.material=paint;
  tintBuffer(mesh,mesh.count);
  const detail=new InstancedMesh(shape(near),paint,limit);
  detail.name='Detail_'+mesh.name;detail.count=0;
  tintBuffer(detail,limit);
  mesh.parent.add(detail);
  mesh.detail=detail;
 };
 const seatScale=new Vector3().setScalar(.3775/.325);
 const matrix=new Matrix4(),turn=new Matrix4();
 for(const mesh of seats){
  add(mesh,'SeatFar','Seat',512);
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   const m=matrix.elements;
   const key=Math.round(m[12]*50)^Math.imul(Math.round(m[14]*100),40503);
   const group=variants[Math.floor(rnd(key,11)*variants.length)];
   matrix.scale(seatScale);
   m[12]+=m[8]*.19;m[13]+=.1775;m[14]+=m[10]*.19;
   matrix.multiply(turn.makeRotationY((rnd(key,12)-.5)*.54));
   group.push(...m);
  }
 }
 variants.forEach((transforms,i)=>{
  const mesh=new InstancedMesh(shape('FanFar'+i%3),paint,transforms.length/16);
  mesh.name='Crowd_'+i;mesh.instanceMatrix.array.set(transforms);
  seats[0].parent.add(mesh);
  add(mesh,'FanFar'+i%3,'Fan'+i,48);
  const tiny=new InstancedMesh(tinyGeo,tinyPaint,mesh.count);
  tiny.name='Gallery_'+i;tintBuffer(tiny,mesh.count);tiny.count=0;
  mesh.parent.add(tiny);mesh.tiny=tiny;
 });
 const state=indexStands(objects,s.venue);
 state.paint=paint;state.tinyGeo=tinyGeo;
 return state;
}

export function indexStands(objects,venue){
 const batches=[],matrix=new Matrix4(),world=new Matrix4();
 for(const root of objects){
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
   if(mesh.isInstancedMesh&&/^(Crowd|Seats)/.test(mesh.name)){
    const original=mesh.instanceMatrix.array.slice(),total=mesh.count;
    const centers=new Float32Array(total*3),radii=new Float32Array(total);
    const keys=new Int32Array(total),away=new Uint8Array(total);
    const crowd=/^Crowd/.test(mesh.name),cells=new Map();
    mesh.geometry.computeBoundingSphere();
    const bounds=mesh.geometry.boundingSphere;
    const colors=mesh.detail?new Float32Array(total*3):null;
    const seatPaint=new Color(/T1/.test(mesh.name)?'#c9c8ab':/T2/.test(mesh.name)?'#8c8290':'#83a1df');
    if(venue?.levels)seatPaint.lerp(new Color('#3c79ac'),Math.min(.85,.07*venue.levels.seat));
    const center=new Vector3();
    for(let i=0;i<total;i++){
     matrix.fromArray(original,i*16);world.multiplyMatrices(mesh.matrixWorld,matrix);
     center.copy(bounds.center).applyMatrix4(world).toArray(centers,i*3);
     radii[i]=bounds.radius*world.getMaxScaleOnAxis();
     const x=world.elements[12],y=world.elements[13],z=world.elements[14];
     const key=keys[i]=Math.imul(Math.round(x*20),73856093)^Math.imul(Math.round(y*20),19349663)^Math.imul(Math.round(z*20),83492791);
     away[i]=x>6&&z<70?1:0;
     // Coarse cells prevent per-seat tests for entire decks behind the camera.
     const a=Math.floor(x/12),b=Math.floor(y/12),c=Math.floor(z/12);
     const id=(a+20)*4096+(b+10)*64+c+20;
     if(!cells.has(id))cells.set(id,{indices:[],bounds:new Sphere(new Vector3(a*12+6,b*12+6,c*12+6),12.5)});
     cells.get(id).indices.push(i);
     if(colors){
      const value=.62+.5*rnd(key,13);
      colors[i*3]=crowd?.65:seatPaint.r*value;
      colors[i*3+1]=crowd?.65:seatPaint.g*value;
      colors[i*3+2]=crowd?.65:seatPaint.b*value;
      original[i*16+3]=rnd(key,5)*121;
      original[i*16+11]=crowd?.87+rnd(key,6)*.235:0;
      if(crowd)original[i*16+15]=1+away[i];
     }
    }
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.count=0;
    batches.push({mesh,original,centers,radii,total,crowd,cloth:crowd,keys,away,colors,cells:[...cells.values()]});
   }
   mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
  });
 }
 return {batches,lastAt:-Infinity,lastDir:new Vector3(),lastPos:new Vector3(),lastProjection:new Matrix4(),
  frustum:new Frustum(),matrix:new Matrix4(),sphere:new Sphere(),camera:null,keep:1,cheer:null,force:false,
  total:batches.reduce((n,b)=>n+b.total,0),visible:0,detail:0};
}
function updateBatch(mesh){
 for(const [attr,n] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){
  if(!attr||!mesh.count)continue;
  attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*n);attr.needsUpdate=true;
 }
}
function reaction(cheer,age,fade,b,i){
 const r=rnd(b.keys[i],1),delay=rnd(b.keys[i],8)*.41,anticipate=cheer.phase==='anticipate',own=!!b.away[i]!==cheer.home;
 const participation=anticipate?.24:own?.16+.66*cheer.level:.045+.10*cheer.level;
 if(r>=participation||age<delay)return 0;
 const entry=Math.min(1,(age-delay)/(.21+.17*r));
 return entry*(2-entry)*fade*(anticipate?.2:.39+.61*cheer.level);
}
export function cullStands(state,camera,now,height=540){
 if(!state)return;
 if(state.paint)state.paint.uniforms.clock.value=now/1000;
 camera.updateMatrixWorld(true);
 const dir=camera.getWorldDirection(new Vector3());
 const projectionChanged=!state.lastProjection.equals(camera.projectionMatrix)||state.height!==height;
 let cheer=state.cheer;
 if(cheer&&cheer.start==null){cheer.start=now-56;cheer.end=now+cheer.ms;}
 if(cheer&&now>=cheer.end){state.cheer=cheer=null;state.force=true;}
 if(!projectionChanged&&!state.force&&state.lastAt>0){
  const angular=Math.min(.015,.0012*camera.fov);
  const nearLast=dir.distanceTo(state.lastDir)<angular&&camera.position.distanceTo(state.lastPos)<.28;
  if(nearLast&&(!cheer||now-state.lastAt<40))return;
 }
 const age=cheer?(now-cheer.start)/1000:0,fade=cheer?Math.min(1,(cheer.end-now)/620):0;
 state.force=false;state.lastAt=now;state.height=height;
 state.lastProjection.copy(camera.projectionMatrix);state.lastDir.copy(dir);state.lastPos.copy(camera.position);
 if(!state.camera)state.camera=camera.clone();
 const expanded=state.camera;
 expanded.copy(camera,false);
 expanded.fov=Math.min(104,camera.fov+Math.min(12,camera.fov*.15));
 expanded.updateProjectionMatrix();
 state.frustum.setFromProjectionMatrix(state.matrix.multiplyMatrices(expanded.projectionMatrix,camera.matrixWorldInverse));
 const pixelScale=height*camera.projectionMatrix.elements[5]*.5;
 state.visible=state.raised=state.detail=state.tiny=0;
 for(const b of state.batches){
  const fine=b.mesh.detail,tiny=b.mesh.tiny,limit=fine?.instanceMatrix.count||0;
  const reach=pixelScale/(b.crowd?22:36);
  b.mesh.count=0;
  if(fine)fine.count=0;
  if(tiny)tiny.count=0;
  for(const cell of b.cells){
   if(!state.frustum.intersectsSphere(cell.bounds))continue;
   for(const i of cell.indices){
    if(b.crowd&&rnd(b.keys[i],0)>=state.keep*(state.thin??1))continue; /* thin: 자동 화질 3단계(관중 수만 줄임, 관중석 점유율 keep은 그대로) */
    const p=state.sphere.center.fromArray(b.centers,i*3);
    state.sphere.radius=b.radii[i]+(b.crowd?.53:.16);
    if(!state.frustum.intersectsSphere(state.sphere))continue;
    const d2=p.distanceToSquared(camera.position);
    const detail=fine&&state.fine!==false&&fine.count<limit&&d2<reach*reach;
    const far=tiny&&144*d2>pixelScale*pixelScale;
    const mesh=detail?fine:far?tiny:b.mesh,n=mesh.count++,o=n*16,M=mesh.instanceMatrix.array;
    for(let k=0;k<16;k++)M[o+k]=b.original[i*16+k];
    if(cheer&&b.crowd){
     const amplitude=reaction(cheer,age,fade,b,i);
     if(amplitude>0)state.raised++;
     M[o+7]=amplitude;
    }
    if(b.colors){
     const colors=mesh.instanceColor.array;
     colors[n*3]=b.colors[i*3];colors[n*3+1]=b.colors[i*3+1];colors[n*3+2]=b.colors[i*3+2];
    }
   }
  }
  updateBatch(b.mesh);state.visible+=b.mesh.count;
  if(tiny){updateBatch(tiny);state.visible+=tiny.count;state.tiny+=tiny.count;}
  if(fine){updateBatch(fine);state.visible+=fine.count;state.detail+=fine.count;}
 }
}
export function styleStands(state,{home,away,occ}={}){
 if(!state)return;
 const key=[home,away,occ].join('|');
 if(state.styleKey===key)return;
 state.styleKey=key;
 const neutral=new Color('#92949c'),H=new Color(home||'#883846').lerp(neutral,.11),A=new Color(away||'#226194').lerp(neutral,.11);
 if(state.paint){
  state.paint.uniforms.homeDye.value.copy(H);
  state.paint.uniforms.awayDye.value.copy(A);
 }
 state.keep=Number.isFinite(occ)?Math.min(1,Math.max(0,occ)):.78;
 for(const b of state.batches){
  if(!b.cloth||!b.colors)continue;
  for(let i=0;i<b.total;i++){
   const key=b.keys[i],awayZone=b.away[i],r=rnd(key,2);
   const basket=Math.floor(Math.abs(b.centers[i*3])*.25)+11*Math.floor(b.centers[i*3+2]*.36);
   const section=.27+.29*rnd(basket,15);
   const c=r<section?(awayZone?A:H):r<section+.06?(awayZone?H:A):NEUTRAL[Math.floor(rnd(key,3)*NEUTRAL.length)];
   const shade=.68+.33*rnd(key,4);
   b.colors[i*3]=c.r*shade;b.colors[i*3+1]=c.g*shade;b.colors[i*3+2]=c.b*shade;
  }
 }
 state.force=true;
}
export function cheerStands(state,level=.6,home=true,phase='result'){
 if(!state)return;
 const ms=phase==='anticipate'?1300:phase==='homer'?3900:1300+1700*level;
 state.raised=0;state.cheer={start:null,end:0,ms,level,home,phase};state.force=true;
}
export function resetStandReaction(state){
 if(state?.cheer){state.cheer=null;state.force=true;state.raised=0;}
}
export function disposeStands(state){
 state?.tinyGeo?.dispose();
 for(const b of state?.batches||[]){b.mesh.dispose();b.mesh.detail?.dispose();b.mesh.tiny?.dispose();}
}
