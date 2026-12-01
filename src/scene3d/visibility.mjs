import {Matrix4,Vector3,Frustum,Sphere,DynamicDrawUsage,InstancedBufferAttribute,Color} from 'three';
/* Keep full attendance; skip only instances outside a conservatively wider camera view. */
export function indexStands(objects){const batches=[],matrix=new Matrix4(),world=new Matrix4();for(const root of objects){root.updateMatrixWorld(true);root.traverse(mesh=>{if(mesh.isInstancedMesh&&/Crowd|Seats/.test(mesh.name)){mesh.geometry.computeBoundingSphere();const original=mesh.instanceMatrix.array.slice(),centers=new Float32Array(mesh.count*3),radii=new Float32Array(mesh.count),keys=new Int32Array(mesh.count),away=new Uint8Array(mesh.count);for(let i=0;i<mesh.count;i++){matrix.fromArray(original,i*16);world.multiplyMatrices(mesh.matrixWorld,matrix);const p=mesh.geometry.boundingSphere.center.clone().applyMatrix4(world);p.toArray(centers,i*3);radii[i]=mesh.geometry.boundingSphere.radius*world.getMaxScaleOnAxis();
 const x=world.elements[12],y=world.elements[13],z=world.elements[14];
 keys[i]=Math.imul(Math.round(x*20),73856093)^Math.imul(Math.round(y*20),19349663)^Math.imul(Math.round(z*20),83492791);
 away[i]=x>8&&z<70?1:0;}mesh.instanceMatrix.setUsage(DynamicDrawUsage);const crowd=/Crowd/.test(mesh.name),inv=mesh.matrixWorld.clone().invert(),up=new Vector3(0,1,0).applyMatrix4(inv).sub(new Vector3().applyMatrix4(inv));batches.push({mesh,original,centers,radii,total:mesh.count,crowd,cloth:crowd&&/cloth/.test(mesh.material?.name||''),up,keys,away});}mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;});}return {batches,lastAt:-Infinity,lastDir:new Vector3(),lastPos:new Vector3(),lastProjection:new Matrix4(),frustum:new Frustum(),matrix:new Matrix4(),sphere:new Sphere(),camera:null,keep:1,cheer:null,force:false,total:batches.reduce((n,b)=>n+b.total,0),visible:0};}
export function cullStands(state,camera,now){if(!state)return;camera.updateMatrixWorld(true);const dir=camera.getWorldDirection(new Vector3());const projectionChanged=!state.lastProjection.equals(camera.projectionMatrix);let cheer=state.cheer;if(cheer&&cheer.start==null){cheer.start=now;cheer.end=now+cheer.ms;} /* 시작 시각은 그리는 쪽 시계로(호출한 쪽 시계와 기준이 다를 수 있다) */if(cheer&&now>=cheer.end){state.cheer=cheer=null;state.force=true;}if(!cheer&&!state.force){if(!projectionChanged&&now-state.lastAt<120)return;if(!projectionChanged&&state.lastAt>0&&dir.distanceTo(state.lastDir)<.015&&camera.position.distanceTo(state.lastPos)<.5)return;}if(cheer&&!state.force&&!projectionChanged&&now-state.lastAt<40&&dir.distanceTo(state.lastDir)<.015&&camera.position.distanceTo(state.lastPos)<.5)return;
 state.force=false;const ct=cheer?(now-cheer.start)/1000:0;state.lastAt=now;state.lastProjection.copy(camera.projectionMatrix);state.lastDir.copy(dir);state.lastPos.copy(camera.position);if(!state.camera)state.camera=camera.clone();const expanded=state.camera;expanded.fov=Math.min(100,camera.fov+16);expanded.aspect=camera.aspect;expanded.updateProjectionMatrix();state.frustum.setFromProjectionMatrix(state.matrix.multiplyMatrices(expanded.projectionMatrix,camera.matrixWorldInverse));state.visible=0;state.raised=0;for(const b of state.batches){let n=0;for(let i=0;i<b.total;i++){state.sphere.center.fromArray(b.centers,i*3);state.sphere.radius=b.radii[i]+1;if(b.crowd&&state.keep<1&&rnd(b.keys[i],0)>state.keep)continue;if(!state.frustum.intersectsSphere(state.sphere))continue;const M=b.mesh.instanceMatrix.array,o=n*16;for(let k=0;k<16;k++)M[o+k]=b.original[i*16+k];
   if(cheer&&b.crowd){
    const r=rnd(b.keys[i],1),anticipate=cheer.phase==='anticipate',own=!!b.away[i]!==cheer.home;
    const participation=anticipate?.24:own?.16+.66*cheer.level:.045+.10*cheer.level;
    const age=ct-r*.34,fade=Math.min(1,Math.max(0,(cheer.end-now)/620));
    if(r<participation&&age>0){
     const up=Math.min(1,age/.28),bounce=anticipate?0:.035*(1+Math.sin(age*9+r*43));
     const dy=up*fade*(anticipate?.055:.08+.13*cheer.level+bounce);
     if(dy>0)state.raised++;
     M[o+12]+=b.up.x*dy;M[o+13]+=b.up.y*dy;M[o+14]+=b.up.z*dy;
    }
   } /* 환호: 공격 팀 쪽 관중 일부가 일어나 들썩인다(같은 사람은 몸·옷이 같은 seed로 함께 움직인다) */
   if(b.colors){const C=b.mesh.instanceColor.array;C[n*3]=b.colors[i*3];C[n*3+1]=b.colors[i*3+1];C[n*3+2]=b.colors[i*3+2];}n++;}b.mesh.count=n;b.mesh.instanceMatrix.needsUpdate=true;if(b.colors)b.mesh.instanceColor.needsUpdate=true;state.visible+=n;}}

function rnd(i,salt){let h=Math.imul(i+1,2654435761)^Math.imul(salt+17,40503);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return (h>>>0)/4294967296;}
/* 관중 옷 색: 1루 쪽·외야는 홈팀 색, 3루 쪽 내야석은 원정팀 색 비중을 높이고 나머지는 무채색. occ(0~1)는 좌석 점유율 → 보이는 관중 수. */
const NEUTRAL=['#e7e3da','#b9bfc8','#2c3342','#c7b596','#6d7582'].map(c=>new Color(c));
export function styleStands(state,{home,away,occ}={}){if(!state)return;const key=[home,away,occ].join('|');if(state.styleKey===key)return;state.styleKey=key;const grey=new Color('#7d8288'),H=new Color(home||'#888').lerp(grey,.15),A=new Color(away||'#888').lerp(grey,.15);
 state.keep=occ>0?Math.min(1,Math.max(.25,occ*1.1)):1;
 for(const b of state.batches){if(!b.cloth)continue;if(!b.colors){b.colors=new Float32Array(b.total*3);b.mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(b.total*3),3);b.mesh.instanceColor.setUsage(DynamicDrawUsage);b.mesh.material.color.set(0xffffff);b.mesh.material.needsUpdate=true;}
  for(let i=0;i<b.total;i++){const awayZone=b.away[i],r=rnd(b.keys[i],2),c=awayZone?(r<.5?A:r<.6?H:NEUTRAL[Math.floor(rnd(b.keys[i],3)*5)]):(r<.55?H:NEUTRAL[Math.floor(rnd(b.keys[i],3)*5)]);b.colors[i*3]=c.r;b.colors[i*3+1]=c.g;b.colors[i*3+2]=c.b;}}
 state.force=true;}
export function cheerStands(state,level=.6,home=true,phase='result'){
 if(!state)return;
 const ms=phase==='anticipate'?1300:phase==='homer'?3900:1300+1700*level;
 state.cheer={start:null,end:0,ms,level,home,phase};state.force=true;
}
export function resetStandReaction(state){
 if(state?.cheer){state.cheer=null;state.force=true;}
}
