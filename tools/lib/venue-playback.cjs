const assert=require('node:assert/strict');

// Run inside the normal replay fixture. Reopen clubs and schools in the same
// tab. This catches state leaking through cached models and closed dialogs.
module.exports=async function checkVenues(page){
 page.setDefaultTimeout(60000);
 const ready=async school=>{
  await page.waitForFunction(school=>{
   const s=globalThis.__s;
   return Match3D.ready()&&s?.ready&&s.renderer.domElement.isConnected&&
    s.venue?.kind===(school?'school':'pro')&&!s.dirty&&
    (!school||document.querySelector('dialog.school-ground[open]')?.dataset.mode==='ready');
  },school,{polling:90,timeout:90000});
 };
 const inspect=()=>page.evaluate(()=>{
  const s=__s,v=Match3D.info().venue,n=s.scene.getObjectByName('Wall_YellowLine');
  const a=n.geometry.attributes.position,p=n.position.clone();
  const points=[];
  n.updateWorldMatrix(true,false);
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);
   if(p.z>45)points.push({r:Math.hypot(p.x,p.z),y:p.y,angle:Math.atan2(p.x,p.z)});
  }
  const edge=[1,0,-1].map(sign=>points.reduce((a,b)=>
   Math.abs(a.angle-sign*Math.PI/4)<Math.abs(b.angle-sign*Math.PI/4)?a:b));
  return {v,day:s.day,roof:!!s.scene.getObjectByName('Dome'),keep:s.visibility.keep,edge,
   extended:!!s.scene.getObjectByName('Seats_Extension'),
   shown:document.querySelector('.cs-venue-facts')?.textContent};
 });
 const verify=async ()=>{
  const r=await inspect(),{v}=r;
  console.log('Park',v.name,v.seats,r.keep,r.edge.map(p=>[p.r,p.y].map(x=>x.toFixed(2))));
  assert.equal(r.roof,v.dome);
  assert.equal(v.seats,v.cap);
  if(v.att!=null)assert.equal(r.keep,v.att/v.cap);
  if(v.dome)assert.equal(r.day,false);
  assert.ok(r.shown?.includes(v.name)&&r.shown.includes(v.cap.toLocaleString('ko-KR')));
  for(const [i,c] of ['l','c','r'].entries()){
   const {y,r:radius}=r.edge[i];
   assert.ok(Math.abs(y-v.dim['w'+c])<.27,JSON.stringify(r.edge[i]));
   assert.ok(Math.abs(radius-v.dim[c+'f'])<1.4,JSON.stringify(r.edge[i]));
  }
  return r;
 };
 await ready(false);
 const orig=await verify();
 await checkPosture(page);
 assert.equal(orig.roof,false);
 const large={lf:95,cf:125,rf:101,wl:8,wc:3,wr:2.4};
 for(const [dome,cap,att] of [[true,40000,40000],[false,14500,0]]){
  await page.evaluate(({cap,dome,att,dim})=>{
   A.castClose();
   const g=G.games[0],s=stadOf(g.home);
   Object.assign(s,{dome,dim,name:dome?'빛고을 필드':'돔 기념 야구장',lv:{seat:8,prem:10,fnb:8,vis:9,turf:11}});
   Object.assign(g,{cap,att});
   A.cast(0);castJump(0,false);A.castLens('park');
  },{cap,dome,att,dim:dome?large:orig.v.dim});
  await ready(false);
  const current=await verify();
  assert.equal(current.roof,dome);
  assert.equal(current.v.cap,cap);
  assert.equal(current.extended,cap>30000);
  assert.equal(current.v.att,att);
  if(!dome)assert.deepEqual(current.edge,orig.edge);
 }
 console.log('Outdoor, sold-out indoor and empty outdoor venue geometry, seats and occupancy passed');
 await page.evaluate(()=>A.castClose());
 await checkSchools(page,ready);
};
async function checkSchools(page,ready){
 const teams=await page.evaluate(()=>{
  const schools=Object.keys(schList()).filter(n=>BADGE_SCH[n]);
  const all=schools.map(name=>{
   const park=schoolGround(name),data=schoolGroundData(park),{turf,lights}=park.venue;
   const members=schoolPracticeMembers(name),sources=new Map(members.map(p=>[p.id,p]));
   const valid=data.targets.every(t=>{
    const p=sources.get(t.sourceId);
    return p&&t.name===p.name&&t.ht===p.ht&&t.wt===p.wt&&t.race===p.race;
   });
   return {name,turf,lights,valid,n:data.targets.length,ids:new Set(data.targets.map(p=>p.sourceId)).size};
  });
  return {total:all.length,dirt:all.find(t=>!t.turf&&!t.lights),grass:all.find(t=>t.turf&&t.lights),
   errors:all.filter(t=>!t.valid||t.ids!==t.n||t.n!==10)};
 });
 assert.ok(teams.dirt&&teams.grass&&teams.total>10);
 assert.deepEqual(teams.errors,[]);
 const panel=page.locator('dialog.school-ground');
 const state=()=>page.evaluate(()=>{
  const s=__s;
  return [s.day,s.venue.turf,s.venue.lights,document.querySelector('.sp-label')?.textContent,
   Match3D.info().umps.map(u=>u.visible),s.actors.size,s.host.isConnected,!!s.scene.getObjectByName('Dome')];
 });
 const visible=[true,true,true,true],hidden=[false,false,false,false];
 for(const {name,lights,turf} of [teams.dirt,teams.grass]){
  await page.evaluate(name=>{A.amSch(name);globalThis.schoolSnapshot=JSON.stringify(G);},name);
  await page.locator('[data-a="schoolPark"]').first().click();
  await ready(true);
  assert.deepEqual(await state(),[true,turf,lights,'교내 연습경기',visible,10,true,false]);
  const light=panel.locator('[data-light]');
  assert.equal(await light.count(),Number(lights));
  if(lights){
   await light.click();await ready(true);
   assert.deepEqual(await state(),[false,turf,lights,'교내 연습경기',visible,10,true,false]);
  }
  await panel.locator('.sp-lenses [data-shot="broadcast"]').click();
  await ready(true);
  const drill=panel.locator('[data-drill]'),pitch=panel.locator('[data-throw]');
  await pitch.click();
  await page.waitForFunction(()=>document.querySelector('.sp-label')?.textContent.includes('스트라이크')&&
   __s.umps.some(a=>a.ump.k==='home'&&a.motion==='ump_strike'),null,{polling:35,timeout:14000});
  await page.waitForFunction(()=>!document.querySelector('[data-throw]').disabled);
  await drill.click();
  assert.deepEqual(await state(),[!lights,turf,lights,'투구 훈련',hidden,10,true,false]);
  await drill.click();
  assert.deepEqual(await state(),[!lights,turf,lights,'교내 연습경기',visible,10,true,false]);
  for(const [width,height] of [[390,844],[844,390],[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>Math.abs(__s.width-__s.host.clientWidth)<1&&__s.host.clientWidth>240&&
    Math.abs(__s.height-__s.host.clientHeight)<1&&Match3D.ready()&&__s.renderer.domElement.isConnected);
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1));
  }
  // Close while in the windup. Delayed strike calls cannot appear in the next scene.
  await pitch.click();
  if(lights)await panel.locator('.sp-close').click();
  else await page.keyboard.press('Escape');
  await panel.waitFor({state:'detached'});
  assert.ok(await page.evaluate(()=>JSON.stringify(G)===schoolSnapshot&&!Match3D.ready()&&UI.tab==='club'));
 }
 await page.evaluate(()=>{A.cast(0);castJump(0,false);});
 await ready(false);
 assert.ok(await page.evaluate(()=>__s.venue.kind==='pro'&&__s.umps.length===4&&__s.umps.every(u=>!u.call&&u.root.visible)));
 console.log(teams.total,'school rosters, clay, turf, lights, four officials, strike call, training, resize and close passed');
}
// Sample the loaded skeleton in metres. Seeing the right animation name
// alone would miss a tilted call, an airborne pivot or an elbow snapping
// into the set position at the end of the crossfade.
async function checkPosture(page){
 const {spread,step,risk,stances}=await page.evaluate(()=>{
  const s=__s,ump=s.umps.find(a=>a.ump.k==='home'),pitcher=[...s.actors.values()].find(a=>a.pitcher);
  const at=(a,n)=>a.model.getObjectByName('mixamorig'+n).getWorldPosition(a.root.position.clone());
  const setup=(name,time)=>Match3D.posePreview('ump_home',name,time);
  setup('ump_ready',0);
  const base=['LeftFoot','RightFoot'].map(n=>at(ump,n));
  const duration=setup('ump_strike',0);
  let spread=0,step=0,risk=0;
  for(let i=0;i<=20;i++){
   setup('ump_strike',duration*i/20);
   for(const [k,n] of ['LeftFoot','RightFoot'].entries())
    step=Math.max(step,at(ump,n).distanceTo(base[k]));
   spread=Math.max(spread,at(ump,'RightHand').y-at(ump,'Head').y);
  }
  setup('ump_ready',0);
  const stances={};
  for(const a of s.actors.values()){
   if(a.pitcher||a.role!=='field')continue;
   (stances[a.zone]??=[]).push((at(a,'Hips').y-a.root.position.y)/a.root.scale.y);
  }
  // Keep the same underlying clip and sample both sides of the instant
  // the procedural arm correction hands control back to the set.
  for(const side of ['Left','Right']){
   let prev;
   for(const t of [.887,.914,.919,.922,.94]){
    Match3D.posePreview('pitcher','pitcher_set',.04);
    pitcher.moundReset={start:pitcher.updatedAt-1000*t,ms:1000};
    for(const [node,q,p] of pitcher._poseBase){node.quaternion.copy(q);node.position.copy(p);}
    pitcher.post(pitcher);
    const elbow=at(pitcher,side+'ForeArm');
    if(prev)risk=Math.max(risk,elbow.distanceTo(prev));
    prev=elbow;
   }
  }
  castJump(0,false);
  return {spread,step,risk,stances};
 });
 assert.ok(spread>.14&&step<.012,JSON.stringify({spread,step}));
 assert.ok(risk<.075,'Elbow discontinuity '+risk);
 assert.equal(stances.of?.length,3,JSON.stringify(stances));
 assert.equal(stances.if?.length,4,JSON.stringify(stances));
 assert.ok(Math.min(...stances.if)>.735&&Math.max(...stances.if)<Math.min(...stances.of));
}
