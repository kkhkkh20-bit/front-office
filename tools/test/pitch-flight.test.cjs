const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),{buildSync}=require('esbuild'),THREE=require('three');
const V=THREE.Vector3;
const mod=file=>{
 const result=buildSync({entryPoints:[path.resolve(__dirname,'../../src/'+file+'.mjs')],
  bundle:true,platform:'node',format:'cjs',external:['three'],write:false});
 const m={exports:{}};
 new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require);
 return m.exports;
};
const {pitchShape,pitchRoute,samplePitch,PITCH_SHAPE}=mod('core/pitch-flight');
const {pitchPoint}=mod('scene3d/kinetics');
const {pitchShot}=mod('scene3d/broadcast-camera');
const {createTrace}=mod('scene3d/flight-trace');
const slots=['overhand','three_quarter','sidearm','submarine'];
const near=(actual,want,eps=1e-7)=>assert.ok(Math.abs(actual-want)<eps,actual+' vs '+want);
test('All deliveries and both throwing hands cross the recorded point independently of the catcher',()=>{
 const v=new V();
 let checked=0;
 for(const t in PITCH_SHAPE)for(const delivery of slots)for(const th of ['좌','우']){
  for(const speed of [108,135,162])for(const [x,y] of [[.5,.5],[.15,.94],[1.21,.22],[-.26,.65]]){
   const q=Object.freeze({t,delivery,th,v:speed,x,y});
   const from=new V((th==='좌'?-1:1)*.53,delivery==='submarine'?.51:1.805,16.55);
   const target=pitchPoint(q,true),mitt=pitchPoint(q,false);
   const p=pitchRoute(q,from,mitt);
   const check=(f,vec)=>assert.ok(samplePitch(p,f,v).distanceTo(vec)<1e-6);
   check(0,from);
   let a=0,b=1;
   for(let i=0;i<48;i++){
    const m=(a+b)/2;
    if(samplePitch(p,m,v).z>target.z)a=m;else b=m;
   }
   check((a+b)/2,target);
   near(samplePitch(p,1,v).z,-.9);
   const tap=pitchRoute(q,from,target);
   assert.ok(samplePitch(tap,1,v).distanceTo(target)<1e-6);
   let z=Infinity;
   for(let i=0;i<=30;i++){samplePitch(p,i/30,v);assert.ok(v.z<z&&Number.isFinite(v.y+v.x));z=v.z;}
   checked++;
  }
 }
 assert.equal(checked,96*Object.keys(PITCH_SHAPE).length);
});
test('A sweeper runs away from the fastball, a fork drops and a submarine changes the movement plane',()=>{
 const shapes=new Set();
 for(const t in PITCH_SHAPE){
  const p=pitchShape({t,v:140,th:'우'}),r=pitchShape({t,v:140,th:'좌'});
  near(p.lateral,-r.lateral);near(p.lift,r.lift);shapes.add([p.lateral,p.lift,p.bend].join());
 }
 assert.equal(shapes.size,12);
 const s=(t,delivery)=>pitchShape({t,delivery,th:'우',v:135});
 assert.ok(s('스위퍼').lateral<s('슬라이더').lateral&&s('직구').lateral>0);
 assert.ok(s('투심').lateral>s('직구').lateral);
 assert.ok(s('포크').lift<s('직구').lift&&s('포크').bend>s('커브').bend);
 assert.ok(s('스플리터').lift>s('포크').lift&&s('너클커브').lift<s('커브').lift&&s('싱커').lift<s('투심').lift);
 assert.ok(s('직구','submarine').lift<s('직구').lift);
 assert.ok(pitchShape({v:112}).seconds>pitchShape({v:154}).seconds);
 for(const q of [undefined,null,{v:0},{v:Infinity,t:'기타'}])assert.ok(Number.isFinite(pitchShape(q).seconds));
});
test('The eye camera frames the strike zone for both boxes on desktop and portrait screens',()=>{
 for(const left of [false,true])for(const aspect of [1.93,1.15,.85,.69]){
  const {pos,look,fov}=pitchShot('hitter',aspect,left);
  const camera=new THREE.PerspectiveCamera(fov,aspect,.05,500);
  camera.position.copy(pos);camera.lookAt(look);camera.updateMatrixWorld();
  for(const x of [0,.5,1])for(const y of [0,.5,1]){
    const v=pitchPoint({x,y},true).project(camera);
    assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1,JSON.stringify({left,aspect,x,y,v}));
  }
  const head=new V(0,1.92,18.44).project(camera);
  assert.ok(Math.abs(head.x)<.2&&head.y<.88&&head.y>0);
 }
});
test('The trace samples the actual previous arc even after a seek. It never predicts a landing or leaks into another pitch',()=>{
 const m={pitch:true,duration:480,route:pitchRoute({t:'커브',v:114},new V(.44,1.82,16.65),new V(-.09,.84,-.9))};
 const trace=createTrace(),v=new V(),s={traceOn:true,width:920,height:480,shot:'hitter',ball:{position:new V(),visible:true},minMotion:{matches:false}};
 const at=(m,t,p)=>samplePitch(m.route,t,p),line=trace.geometry.getAttribute('position'),oldest=()=>v.fromBufferAttribute(line,line.count-1).z;
 for(const f of [.53,.9,.07,.42]){
  at(m,f,s.ball.position);
  trace.sample(s,m,f,at);
  assert.ok(trace.visible);
  assert.ok(v.fromBufferAttribute(line,0).distanceTo(s.ball.position)<2e-6);
  const z=oldest();assert.ok(z>s.ball.position.z&&z<=16.65001);
  s.minMotion.matches=true;trace.sample(s,m,f,at);assert.ok(oldest()<=z);
  s.minMotion.matches=false;
 }
 s.traceOn=false;trace.sample(s,m,.76,at);assert.equal(trace.visible,false);
 s.traceOn=true;trace.sample(s,m,0,at);assert.equal(trace.visible,false);
 trace.sample(s,{...m,roll:true},.8,at);assert.equal(trace.visible,false);
 s.ball.visible=false;trace.sample(s,m,.81,at);assert.equal(trace.visible,false);
 trace.geometry.dispose();trace.material.dispose();
});
