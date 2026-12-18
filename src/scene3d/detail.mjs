import {Matrix4,Vector3} from 'three';

// A shortstop in a wide shot might occupy 24 pixels for a whole at-bat.
// Use a shorter triangle list on the very same rig. Joint weights, uniforms,
// handedness and the pose are identical when the camera cuts in or out.
function cluster(mesh,step){
 const g=mesh.geometry,I=g.index?.array,P=g.attributes.position;
 if(!I||I.length<1800||g.groups.length)return g;
 const bind=new Matrix4().multiplyMatrices(mesh.skeleton.bones[0].matrixWorld,mesh.skeleton.boneInverses[0]).multiply(mesh.bindMatrix);
 // Inverse bind poses are shared across skeleton clones. Only the scale is
 // needed, so clustering in object axes keeps a rotating limb from changing it.
 const axis=new Vector3().setFromMatrixScale(bind).multiplyScalar(1/step);
 const remap=new Uint32Array(P.count),keys=new Map(),p=new Vector3();
 for(let i=0;i<P.count;i++){
  p.fromBufferAttribute(P,i).multiply(axis).round();
  const key=p.x+1024*(p.y+1024*p.z);
  if(!keys.has(key))keys.set(key,i);
  remap[i]=keys.get(key);
 }
 const ids=[];
 for(let i=0;i<I.length;i+=3){
  const a=remap[I[i]],b=remap[I[i+1]],c=remap[I[i+2]];
  if(a!==b&&a!==c&&b!==c)ids.push(a,b,c);
 }
 if(ids.length<30||ids.length>.84*I.length)return g;
 const coarse=g.clone();
 coarse.setIndex(ids);
 return coarse;
}

function setup(a,geometries){
 const parts=[];
 a.model.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const name=mesh.name;
  const min=/Teeth|Tongue|Spikes|Eyelash|Cornea|Buttons|BeltBuckle/.test(name)?106:
   /Logo|NameDecal|SleeveNumberDecal|_Laces|Hair|Eyebrow|Eyes|Soles|Collar/.test(name)?54:
   /_BackNumberDecal|Belt|Wristband|Beard/.test(name)?30:0;
  const full=mesh.geometry;
  let small=full;
  if(!min&&/Hand|Head|Helmet|_Cap$|Glove|BattingGlove|Cleats|Mask/.test(name)){
   if(!geometries.has(full))geometries.set(full,cluster(mesh,.033));
   small=geometries.get(full);
  }
  if(min||full!==small)parts.push({mesh,min,full,small});
 });
 return parts;
}
export function playerDetail(s){
 const geometries=new Map();
 function adjust(a,scale){
  if(!a.root.visible)return;
  const pixels=1.84*scale/Math.max(1,s.camera.position.distanceTo(a.root.position));
  const bucket=pixels<30?0:pixels<54?30:pixels<106?54:106;
  if(a.detailLevel===bucket)return;
  a.detailLevel=bucket;
  a.renderParts??=setup(a,geometries);
  for(const {mesh,min,full,small} of a.renderParts){
   // Layers only affect drawing. Keep the equipment toggles and scene
   // queries free to reflect what the player is actually wearing.
   mesh.layers.set(bucket<min?1:0);
   mesh.geometry=bucket<54?small:full;
  }
 }
 return {
  update(){
   const scale=s.height*.5*s.camera.projectionMatrix.elements[5]*s.renderer.getPixelRatio()*(s.detailScale||1);
   for(const a of s.actors.values())adjust(a,scale);
   for(const a of s.umps||[])adjust(a,scale);
   for(const a of s.coaches||[])adjust(a,scale);
  },
  dispose(){for(const [full,small] of geometries)if(full!==small)small.dispose();}
 };
}

// Give dense phone displays enough samples to read the jersey. Bound the
// number of fragments on large panels and leave software rendering at 1x.
// cap: the quality profile's limit (budget.mjs; phones 1.5, after a lost context 1).
export function renderScale(w,h,dpr,software,cap=1.8){
 if(software)return 1;
 return Math.min(dpr||1,cap,Math.max(1,Math.sqrt(1280000/(w*h))));
}
