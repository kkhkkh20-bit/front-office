/* Mixamo FBX(같은 mixamorig 골격)를 player.glb 클립(JSON)으로 옮긴다(owner 11-30: Mixamo 투구·타격). Mixamo 애니메이션은 게임에 넣어 배포하는 상업적 사용이 허용된다.
   방식: match3d-cmu-clip.cjs와 같다. FBX를 재생해 관절 위치를 구한 뒤, 골반은 좌우 고관절·척추 좌표계를, 나머지 뼈는 뼈 방향(관절→자식 관절)을 맞추고,
   손은 손 방향(중지 뿌리)과 엄지 방향으로 비틀림까지 맞춘다(배트가 오른손 Bat_Grip에 붙는다). 그래서 두 골격의 정지 자세가 달라도 된다.
   사용: node tools/match3d-fbx-clip.mjs <fbx> <클립 이름> <시작 초> <끝 초> <방향 회전(도, Y축)> <이벤트 JSON(원본 초)> <출력 json> */
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL,fileURLToPath} from 'node:url';
const HERE=path.dirname(fileURLToPath(import.meta.url)), NM=path.join(HERE,'node_modules/three');
const T=await import(pathToFileURL(path.join(NM,'build/three.module.js')).href); T.TextureLoader.prototype.load=function(){ return new T.Texture(); };
const {FBXLoader}=await import(pathToFileURL(path.join(NM,'examples/jsm/loaders/FBXLoader.js')).href);
const [,,fbxPath,clipName,t0s,t1s,yawDeg,eventsJson,outPath]=process.argv; const FPS=30, t0=+t0s, t1=+t1s, EV=JSON.parse(eventsJson||'{}');
const warn=console.warn; console.warn=(...a)=>{ if(!String(a[0]).includes('FBXLoader'))warn(...a); };
const buf=fs.readFileSync(fbxPath), src=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),''); console.warn=warn;
src.updateMatrixWorld(true); const BIND={hip:src.getObjectByName('mixamorigHips').getWorldPosition(new T.Vector3()).y,foot:Math.min(...['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(n=>src.getObjectByName('mixamorig'+n).getWorldPosition(new T.Vector3()).y))}; /* 선 자세(바인드) 기준: 앉은 자세로 시작하는 클립(포수)도 같은 비율 */
const HQ0=src.getObjectByName('mixamorigHead').getWorldQuaternion(new T.Quaternion()); /* 바인드 자세 머리 방향 */
const mixer=new T.AnimationMixer(src); mixer.clipAction(src.animations[0]).play();
const A=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),(+yawDeg||0)*Math.PI/180);
const SB=n=>src.getObjectByName('mixamorig'+n);
const JN=['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTop_End','LeftShoulder','LeftArm','LeftForeArm','LeftHand','LeftHandThumb1','LeftHandMiddle1','RightShoulder','RightArm','RightForeArm','RightHand','RightHandThumb1','RightHandMiddle1','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','LeftToe_End','RightUpLeg','RightLeg','RightFoot','RightToeBase','RightToe_End'];
function joints(t){ mixer.setTime(t); src.updateMatrixWorld(true); const J={}; for(const n of JN){ const b=SB(n); if(!b)continue; J[n]=b.getWorldPosition(new T.Vector3()).applyQuaternion(A); } J.headQ=A.clone().multiply(SB('Head').getWorldQuaternion(new T.Quaternion())).multiply(HQ0.clone().invert()); return J; } /* 머리: 바인드 대비 회전(월드). 끝 관절이 없어 방향 맞추기를 못 하므로 얼굴 방향을 그대로 옮긴다 */
// ---------- player.glb 골격(정지 자세): match3d-cmu-clip.cjs와 같은 계산 ----------
const glb=fs.readFileSync(path.join(HERE,'../assets/match3d/player.glb')),gj=JSON.parse(glb.slice(20,20+glb.readUInt32LE(12)));
const node=n=>gj.nodes.find(x=>x.name==='mixamorig:'+n),parentOf={};gj.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parentOf[c]=i));
const rest={};function restWorld(n){if(rest[n])return rest[n];const x=node(n),i=gj.nodes.indexOf(x),pi=parentOf[i],pn=gj.nodes[pi]?.name?.replace('mixamorig:',''),local={t:new T.Vector3(...(x.translation||[0,0,0])),q:new T.Quaternion(...(x.rotation||[0,0,0,1]))};
 const isM=pn&&gj.nodes[pi].name.startsWith('mixamorig:'),p=isM?restWorld(pn):{p:new T.Vector3(),q:new T.Quaternion()};rest[n]={local,parent:isM?pn:null,q:p.q.clone().multiply(local.q),p:p.p.clone().add(local.t.clone().applyQuaternion(p.q))};return rest[n];}
const BONES=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];BONES.forEach(restWorld);
// 뼈 → [자식 뼈(목표 골격), 원본 관절 시작, 끝]
const MAP={Spine:['Spine1','Spine','Spine1'],Spine1:['Spine2','Spine1','Spine2'],Spine2:['Neck','Spine2','Neck'],Neck:['Head','Neck','Head'],
 LeftShoulder:['LeftArm','LeftShoulder','LeftArm'],LeftArm:['LeftForeArm','LeftArm','LeftForeArm'],LeftForeArm:['LeftHand','LeftForeArm','LeftHand'],
 RightShoulder:['RightArm','RightShoulder','RightArm'],RightArm:['RightForeArm','RightArm','RightForeArm'],RightForeArm:['RightHand','RightForeArm','RightHand'],
 LeftUpLeg:['LeftLeg','LeftUpLeg','LeftLeg'],LeftLeg:['LeftFoot','LeftLeg','LeftFoot'],LeftFoot:['LeftToeBase','LeftFoot','LeftToeBase'],
 RightUpLeg:['RightLeg','RightUpLeg','RightLeg'],RightLeg:['RightFoot','RightLeg','RightFoot'],RightFoot:['RightToeBase','RightFoot','RightToeBase']};
const basis=(x,up)=>{x=x.clone().normalize();const z=new T.Vector3().crossVectors(x,up).normalize(),y=new T.Vector3().crossVectors(z,x).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));};
const hipFrame=(L,R,up)=>basis(L.clone().sub(R),up), mixHip=hipFrame(rest.LeftUpLeg.p,rest.RightUpLeg.p,rest.Spine1.p.clone().sub(rest.Hips.p));
const handFrame=(dir,thumb)=>{const y=dir.clone().normalize(),z=thumb.clone().sub(y.clone().multiplyScalar(thumb.dot(y))).normalize(),x=new T.Vector3().crossVectors(y,z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));};
const restHand={};for(const s of ['Left','Right']){const h=rest[s+'Hand'],dir=new T.Vector3(0,1,0).applyQuaternion(h.q);restHand[s]=handFrame(dir,new T.Vector3(0,0,1));}
const J0=joints(t0), scale=rest.Hips.local.t.y/(BIND.hip-BIND.foot);
const tracks={};BONES.forEach(b=>tracks[b]=[]);const pos=[],times=[];
for(let t=t0;t<=t1+1e-6;t+=1/FPS){ const J=joints(t); times.push(+(t-t0).toFixed(5)); const W={};
 W.Hips=hipFrame(J.LeftUpLeg,J.RightUpLeg,J.Spine1.clone().sub(J.Hips)).multiply(mixHip.clone().invert()).multiply(rest.Hips.q); const local={Hips:W.Hips.clone()};
 pos.push(rest.Hips.local.t.x+(J.Hips.x-J0.Hips.x)*scale,rest.Hips.local.t.y+(J.Hips.y-BIND.hip)*scale,rest.Hips.local.t.z+(J.Hips.z-J0.Hips.z)*scale); /* 높이는 선 자세 기준(앉으면 낮아진다) */
 for(const b of BONES.slice(1)){ const r=rest[b],pw=W[r.parent],prov=pw.clone().multiply(r.local.q); let world=prov;
  if(MAP[b]){ const [child,a,c]=MAP[b]; if(J[a]&&J[c]){ const d0=rest[child].local.t.clone().normalize().applyQuaternion(prov),dt=J[c].clone().sub(J[a]).normalize(); world=new T.Quaternion().setFromUnitVectors(d0,dt).multiply(prov); } }
  else if(b==='Head'){ const fp=new T.Vector3(0,0,1).applyQuaternion(prov), f=new T.Vector3(0,0,1).applyQuaternion(J.headQ); world=new T.Quaternion().setFromUnitVectors(fp.normalize(),f.normalize()).multiply(prov); }
  else if(/Hand$/.test(b)){ const s=b.startsWith('Left')?'Left':'Right', dir=J[s+'HandMiddle1'].clone().sub(J[s+'Hand']), thumb=J[s+'HandThumb1'].clone().sub(J[s+'Hand']); world=handFrame(dir,thumb).multiply(restHand[s].clone().invert()).multiply(r.q); }
  W[b]=world; local[b]=pw.clone().invert().multiply(world); }
 for(const b of BONES){ const q=local[b]; tracks[b].push(q.x,q.y,q.z,q.w); } }
for(const b of BONES){const v=tracks[b];for(let i=4;i<v.length;i+=4)if(v[i]*v[i-4]+v[i+1]*v[i-3]+v[i+2]*v[i-2]+v[i+3]*v[i-1]<0)for(let j=0;j<4;j++)v[i+j]*=-1;}
const r5=a=>a.map(x=>+x.toFixed(5)), events=Object.fromEntries(Object.entries(EV).map(([k,v])=>[k,+(+v-t0).toFixed(4)]));
const clip={name:clipName,replace:true,duration:times.at(-1),source:'Mixamo '+path.basename(fbxPath,'.fbx'),events,tracks:[{name:'mixamorigHips.position',type:'vector',times,values:r5(pos)},...BONES.map(b=>({name:'mixamorig'+b+'.quaternion',type:'quaternion',times,values:r5(tracks[b])}))]};
fs.writeFileSync(outPath,JSON.stringify(clip)); console.log(clipName,'frames',times.length,'duration',clip.duration,'events',JSON.stringify(events),'bytes',fs.statSync(outPath).size);
