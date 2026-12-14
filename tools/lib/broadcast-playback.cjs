const assert=require('node:assert/strict');

// Run inside the real, seeded replay with the packaged skeleton and textures.
module.exports=async function checkBroadcast(page){
 await checkPlayerLooks(page);
 await checkLiveBoard(page);
 const results=await page.evaluate(()=>{
  const s=globalThis.__s,g=G.games[0],x=g.pbp[0],p=G.players[x[1]],side=p.bt;
  const view=()=>document.querySelector('#cs-3d').dataset.shot;
  const cap=document.getElementById('cs-cap'),log=document.getElementById('cs-log');
  const team=tid=>cap.dataset.team===String(tid)&&cap.style.getPropertyValue('--cap-bg')===tpal(tid)[0]
    &&cap.querySelector('.cs-cap-club span').textContent===tshort(tid);
  const ready=team(g.away)&&log.lastElementChild.dataset.team===String(g.home)&&!/홈런|삼진|아웃/.test(cap.textContent);
  cCap('뜬공을 따라갑니다.','','defense');
  const defense=team(g.home);
  cCap('주자가 뜁니다.','','attack');
  const switchSide=team(g.away)&&log.lastElementChild.dataset.team===String(g.home)&&log.textContent.includes('뜬공을 따라갑니다.');
  const later=g.pbp.findIndex(row=>row[0]===1&&typeof row[1]==='number');
  castJump(later,false);
  const bottom=team(g.home);
  castJump(0,false);
  const seek=team(g.away)&&!(UI.cast.log||[]).length&&!log.textContent.includes('뜬공을 따라갑니다.');
  const lenses=['plate','wide','hitter','broadcast','park'].map(v=>{
   document.querySelector(`.cs-lens [data-v="${v}"]`).click();
   return [view(),castPitchView(),document.querySelector('.cs-lens [aria-pressed="true"]')?.dataset.v];
  });
  const trace=[],toggle=document.getElementById('cs-trace');
  for(let i=0;i<3;i++){
   if(i)toggle.click();
   castJump(0,false);
   trace.push([s.traceOn,castPref('trace'),toggle.getAttribute('aria-pressed')==='true',!!s.trail.visible]);
  }
  const release=[],gaps=[],footfalls=[];
  try{
   for(const hand of ['우','좌']){
    p.bt=hand;castJump(0,false);
    const batter=[...s.actors.values()].find(a=>a.role==='batter');
    for(const clip of ['swing','swing_hit_1','swing_hit_2']){
     for(const [x,y] of [[.5,.5],[.1,.1],[.1,.9],[.9,.1],[.9,.9]]){
      const target=batter.pitchTarget=batter.root.position.clone().set((.5-x)*.432,1.34-y*.82,.3);
      const duration=Match3D.posePreview('batter',clip,.9);
      const bat=batter.bat,base=bat.localToWorld(target.clone().set(0,0,0));
      const vec=bat.localToWorld(target.clone().set(0,.864,0)).sub(base);
      const f=Math.min(1,Math.max(0,target.clone().sub(base).dot(vec)/vec.lengthSq()));
      const error=base.addScaledVector(vec,f).distanceTo(target);
      gaps.push({clip,x,y,hand,error,mirrored:batter.left,duration});
     }
    }
   }
   const pitcher=[...s.actors.values()].find(a=>a.pitcher);
   // Sample the actual skinned spikes. Joint height alone misses a lifted
   // sole when an extended knee cannot reach its target on the slope.
   const shoes=pitcher.model.getObjectByName('Cleats'),v=shoes.position.clone();
   function groundGap(){
    pitcher.root.updateMatrixWorld(true);
    let gap=Infinity;
    for(let i=0;i<shoes.geometry.attributes.position.count;i++){
     shoes.getVertexPosition(i,v);shoes.localToWorld(v);
     const y=.254-Math.hypot(Math.max(0,Math.abs(v.x)-.76),Math.max(0,Math.abs(v.z-18.71)-.43))/12;
     gap=Math.min(gap,v.y-y);
    }
    return gap;
   }
   const scale=pitcher.root.scale.clone();
   for(const name of ['overhand','three_quarter','sidearm','submarine']){
    try{
     for(const height of [165,187,206]){
      pitcher.root.scale.setScalar(height/182);
      for(const t of [0,.26,.57,.645,.74,.79,.91,1.14,1.22,1.24,1.26,1.28,1.32,1.46]){
       Match3D.posePreview('pitcher','pitch_'+name+'_stretch',t);
       footfalls.push({name,t,height,gap:groundGap()});
      }
     }
    }finally{pitcher.root.scale.copy(scale);}
    Match3D.posePreview('pitcher','pitch_'+name+'_stretch',.79);
    release.push(pitcher.releaseGrip.getWorldPosition(pitcher.root.position.clone()).y);
   }
  }finally{p.bt=side;castJump(0,false);}
  return {ready,defense,switchSide,bottom,seek,lenses,trace,release,gaps,footfalls,renderErrors:s.renderErr||0};
 });
 for(const key of ['ready','defense','switchSide','bottom','seek'])assert.equal(results[key],true,key);
 assert.deepEqual(results.lenses,['plate','wide','hitter','broadcast','park'].map(v=>[v,v,v]));
 assert.deepEqual(results.trace,[[true,true,true,false],[false,false,false,false],[true,true,true,false]]);
 assert.equal(results.renderErrors,0);
 assert.ok(results.release.every((h,i,a)=>h>.55&&h<2.2&&(!i||h<a[i-1]-.05)),JSON.stringify(results.release));
 for(const f of results.footfalls)assert.ok(Math.abs(f.gap)<.008,JSON.stringify(f));
 console.log('Mound contact for four deliveries and three player heights passed',results.footfalls.length);
 for(const p of results.gaps)assert.ok(p.duration>1&&p.mirrored===(p.hand==='좌')&&p.error<.038,JSON.stringify(p));
 const mm=Math.ceil(1000*Math.max(...results.gaps.map(p=>p.error)));
 console.log(`Broadcast views, badge/side, seek, four release heights and ${results.gaps.length} bat contacts (gap ≤ ${mm} mm) passed`);
 await checkClubArt(page);
 await checkLabels(page);
};
// Reproduce the short laptop view and a phone. The battery must remain
// identified on both sides of the plate, even beside the score and zone.
async function checkLabels(page){
 for(const [width,height] of [[1024,614],[390,844]]){
  await page.setViewportSize({width,height});
  // A weekly cut starts with real game data before the next park is ready.
  const loading=await page.evaluate(()=>{
   const host=document.getElementById('cs-3d'),state=host.dataset.state;
   const panels=[...document.querySelectorAll('.md-field-body :is(.md-field-hud,.md-field-track,.cs-view-options)')];
   const visible=n=>n.getClientRects().length&&getComputedStyle(n).visibility==='visible';
   const seen=()=>panels.filter(visible).map(n=>n.className);
   const before=seen(),checks=[];
   try{
    for(const phase of ['pending','loading']){
     host.dataset.state=phase;
     checks.push({phase,panels:seen(),lineup:!!visible(host.querySelector('.cs-prep'))});
    }
   }finally{host.dataset.state=state;}
   return {before,checks,restored:seen()};
  });
  for(const phase of loading.checks){
   assert.ok(phase.lineup,JSON.stringify({width,phase}));
   assert.deepEqual(phase.panels,[],JSON.stringify({width,phase}));
  }
  assert.deepEqual(loading.restored,loading.before);
  for(const view of ['broadcast','plate','wide','park'])for(const hand of ['우','좌']){
   await page.evaluate(({hand,view})=>{
    const p=G.players[G.games[0].pbp[0][1]],original=p.bt;
    try{p.bt=hand;castFit();A.castLens(view);castJump(0,false);}
    finally{p.bt=original;}
   },{hand,view});
   await page.waitForFunction(view=>{
    const s=globalThis.__s;
    return s.shot===view&&!s.dirty&&Math.abs(s.width-s.host.clientWidth)<1;
   },view,{timeout:25000,polling:80});
   const result=await page.evaluate(()=>{
    const s=globalThis.__s,box=n=>n.getBoundingClientRect(),stage=box(s.host);
    const occupied=Array.from(document.querySelectorAll('.md-field-hud,.md-field-track,.cs-mgr,.cs-view-options summary'))
      .filter(n=>getComputedStyle(n).visibility!=='hidden').map(box).filter(b=>b.width&&b.height);
    const failures=[];
    for(const a of s.actors.values()){
     if(!a.pitcher&&a.role!=='batter')continue;
     const b=box(a.label);
     if(!b.width||!b.height||b.left<stage.left||b.right>stage.right||b.top<stage.top||b.bottom>stage.bottom||
        occupied.some(o=>o.left<b.right&&o.right>b.left&&o.top<b.bottom&&o.bottom>b.top))failures.push(a.id);
     occupied.push(b);
    }
    return failures;
   });
   assert.deepEqual(result,[],[width,view,hand].join(' '));
  }
 }
 console.log('Pitcher and batter labels cleared the score, options and zone in both boxes on laptop and phone');
}
// Change the same players in place, so a stale actor cache cannot pass via
// substitution. Both teams, all field slots and the bench use one resolver.
async function checkPlayerLooks(page){
 const report=await page.evaluate(()=>{
  const s=globalThis.__s,data=s.desired,errors=[],players={...G.players};
  const settings=[['black',150,50],['brown',215,150],['white',182,86],['asian',169,72]];
  const colours=new Set(),seen=new Set();
  const fail=(id,k)=>errors.push(id+' '+k);
  const check=(id,look)=>{
   const p=G.players[id],body=bodyOf(p);
   if(look.race!==(p.race||raceOf(p))||look.ht!==body.ht||look.wt!==body.wt)fail(id,'look');
   if(look.skin)colours.add(look.skin);
   seen.add(id);
  };
  s.assets.player.scene.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   const w=o.geometry.attributes.skinWeight;
   for(let i=0;i<w.count;i++){
    if(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)>1e-6){fail(o.name,'weights');break;}
   }
  });
  // A vertical bone alone does not guarantee a straight silhouette. Measure
  // the visible neck in the player's own head frame, from jaw to collar.
  function checkNeck(a,head){
   const ix=head.geometry.index,inv=a.head.matrixWorld.clone().invert().multiply(head.matrixWorld);
   const pts=Array.from({length:head.geometry.attributes.position.count},(_,i)=>
    head.getVertexPosition(i,a.root.position.clone()).applyMatrix4(inv));
   for(const y of [-.033,-.045,-.055,-.065]){
    let left=Infinity,right=-Infinity;
    for(let i=0;i<ix.count;i+=3)for(let edge=0;edge<3;edge++){
     const p=pts[ix.getX(i+edge)],q=pts[ix.getX(i+(edge+1)%3)];
     if(p.y<=y&&q.y>y){
      const x=p.x+(q.x-p.x)*(y-p.y)/(q.y-p.y);
      left=Math.min(left,x);right=Math.max(right,x);
     }
    }
    if(right-left<.09||right-left>.15||Math.abs(left+right)>.008)fail(a.id,'neck contour');
   }
  }
  const onBench=['a','h'].flatMap(k=>data.bench[k].players);
  const all=[...data.targets,...onBench];
  const game=G.games[0],x=game.pbp[0],before=cBefore(game,0);
  let runner=false;
  try{
   for(let i=0;i<settings.length;i++){
    for(const [j,{id}] of all.entries()){
     const [race,ht,wtE]=settings[(i+j)%settings.length];
     G.players[id]={...players[id],ht,wtE,race};
    }
    castJump(0,false);
    const pitcher=[...s.actors.values()].find(a=>a.pitcher),vec=pitcher.root.position.clone();
    s.scene.updateMatrixWorld(true);
    for(const a of s.actors.values()){
     const {id,look}=a;
     check(id,look);
     if(Math.abs(a.root.scale.y*182-look.ht)>.001)fail(id,'scale');
     const head=a.model.getObjectByName('Head');
     if(!head.visible||!a.model.getObjectByName('Eyes').visible)fail(id,'face');
     for(const m of a.materials){
      if(m.name==='skin'&&'#'+m.color.getHexString()!==look.skin)fail(id,'complexion');
      if(m.name==='hair'&&'#'+m.color.getHexString()!==look.hair)fail(id,'hair');
     }
     for(const name of ['Jersey','Pants','Pants_Long','Gear_ChestProtector','Gear_Belt']){
      const o=a.model.getObjectByName(name);
      if(!o?.visible)continue;
      for(const k in look.build)if(o.morphTargetInfluences[o.morphTargetDictionary[k]]!==look.build[k])fail(id,name);
     }
     if(!a.pitcher&&a.role!=='batter')continue;
     checkNeck(a,head);
     const headAt=a.head.getWorldPosition(vec.clone()),neck=a.model.getObjectByName('mixamorigNeck').getWorldPosition(vec.clone());
     if(headAt.y<neck.y+.045||Math.hypot(headAt.x-neck.x,headAt.z-neck.z)>.001)fail(id,'neck');
     const target=a.pitcher?vec.clone().set(0,1,-1.23):pitcher.releaseGrip.getWorldPosition(vec.clone());
     const forward=vec.clone().set(0,0,1).transformDirection(a.head.matrixWorld);
     if(forward.dot(target.sub(headAt).normalize())<.995)fail(id,'head direction');
    }
    // Probe both editor extremes, including the highest outside pitch
    // and a low bunt. The bat keeps its length as body scale changes.
    const hitter=s.actors.get('o'+x[1]),catcher=[...s.actors.values()].find(a=>a.role==='catcher');
    for(const [nx,ny] of [[.1,.9],[.9,.1],[.5,1.2],[.5,-.1]]){
     const goal=vec.clone().set((.5-nx)*.432,1.34-ny*.82,-.9);
     catcher.pitchTarget=goal;
     Match3D.posePreview('catcher','catch_pitch',.2917);
     if(catcher.gloveGrip.getWorldPosition(vec).distanceTo(goal)>.001)fail(catcher.id,'pocket');
     hitter.pitchTarget=goal.clone().setZ(.3);
     for(const clip of ['swing','bunt']){
      Match3D.posePreview('batter',clip,clip==='bunt'?.95:.9);
      const start=hitter.bat.getWorldPosition(vec.clone());
      const ray=hitter.bat.localToWorld(vec.clone().set(0,.864,0)).sub(start);
      if(Math.abs(ray.length()-.864)>.001)fail(hitter.id,'bat scale');
      const t=hitter.pitchTarget.clone().sub(start).dot(ray)/ray.lengthSq();
      if(t<0||t>1||start.addScaledVector(ray,t).distanceTo(hitter.pitchTarget)>.001)fail(hitter.id,clip);
     }
    }
    for(const side of ['a','h']){
     const list=s.desired.bench[side].players,people=s.bench.people[side];
     if(!people.length)fail(side,'bench');
     people.forEach((person,j)=>check(list[j].id,person.look));
    }
    const id=x[1],st={...before,bases:[id,0,0]};
    const base=cTargets(game,0,st).find(t=>t.cls==='of run');
    if(base){check(id,base);runner=true;}
   }
   const valid=Object.values(G.players).filter(Boolean);
   for(const p of valid)check(p.id,cAppearance(p));
   return {errors,colours:colours.size,runner,seen:seen.size,total:valid.length};
  }finally{
   for(const {id} of all)G.players[id]=players[id];
   castJump(0,false);
  }
 });
 assert.deepEqual(report.errors,[]);
 assert.equal(report.runner,true);
 assert.equal(report.colours,4);
 assert.equal(report.seen,report.total);
 console.log('Matched all '+report.total+' player records. Checked four appearance settings per field/bench slot, body, neck and aim.');
}
// Read what was actually sent to the scene. Change one contract and one
// badge on the same club without switching games or replacing the player.
async function checkClubArt(page){
 const report=await page.evaluate(async()=>{
  const s=globalThis.__s,g=G.games[0],tid=g.home,club=t=>s.clubArt.get(t);
  const book=G.spon,images=G.patchImages,owners=G.patchImageOwners;
  const problems=[];
  const check=(result,label)=>{if(!result)problems.push(label);};
  async function ready(art){
   const all=[art.home,art.away,art.badge,art.cap].filter(Boolean);
   for(let i=0;i<120&&all.some(r=>r.pending);i++)await new Promise(done=>setTimeout(done,30));
   check(all.every(r=>r.image?.naturalWidth>0&&r.image?.naturalHeight>0),'missing artwork');
  }
  const player=()=>[...s.actors.values()].find(a=>a.pitcher);
  const version=club(tid).version;
  const member=(t)=>s.desired.targets.filter(r=>r.u.tid===t);
  try{
   for(const t of [tid,g.away]){
    const art=club(t);
    await ready(art);
    check(art.mark===ASSET.uni[t].k&&art.cap.image!==art.badge.image,'cap');
    check(art.home.image.src===ASSET.uni[t].h&&art.away.image.src===ASSET.uni[t].a,'shirt');
   }
   const p=player(),day=g.day,y0=dobj(day).y;
   const contract=co=>({co,y0,until:y0+1,d0:day,first:1});
   const slots={sleeve:'한결은행',helmet:'온누리화재',kit:'루키스포츠',back:'새참푸드',fence:'맑은맥주'};
   G.spon={c:Object.fromEntries(Object.entries(slots).map(([k,co])=>[k,contract(co)])),hist:[]};
   const before=JSON.stringify(G.spon);
   castJump(0,false);
   const after=player();
   check(p!==after&&p.id===after.id,'stale sponsor');
   check(member(tid).length===9&&member(tid).every(r=>Object.entries(slots).every(([k,co])=>r.u.patches[k]===co)),'placement');
   check(member(g.away).every(r=>!r.u.patches.sleeve)&&s.desired.park.fence===slots.fence,'wrong club');
   const next=g.pbp.findIndex(x=>x[0]===1&&typeof x[1]==='number');
   castJump(next,false);
   check(member(tid).some(t=>t.cls.includes('bat')&&t.u.patches.helmet===slots.helmet),'helmet');
   check(JSON.stringify(G.spon)===before,'contract mutation');
   G.spon.c.sleeve.d0=day+1;
   const replacement=domesticBadgeData(g.away).c;
   G.patchImages={...images,preview:replacement};
   G.patchImageOwners={...owners,['club:'+tid]:'preview'};
   castJump(0,false);
   const custom=club(tid);
   await ready(custom);
   check(!member(tid)[0].u.patches.sleeve,'future contract');
   check(!custom.mark&&!custom.home&&!custom.away&&custom.badge.image?.src===replacement&&custom.cap===custom.badge,'custom logo');
   check(custom.version>version&&player()!==after,'stale crest');
  }finally{
   for(const [name,value] of [['spon',book],['patchImages',images],['patchImageOwners',owners]]){
    if(value===undefined)delete G[name];else G[name]=value;
   }
   castJump(0,false);
  }
  await ready(club(tid));
  check(club(tid).mark===ASSET.uni[tid].k,'reset logo');
  check(!s.renderErr,'render error');
  return problems;
 });
 assert.deepEqual(report,[]);
 console.log('Club fronts, cap, custom logo change/reset, date, sponsor placements and inning swap passed');
}
async function checkLiveBoard(page){
 const readings=await page.evaluate(()=>{
  castJump(0,false);
  const s=globalThis.__s,screen=s.screen,ctx=s.boardCanvas.getContext('2d');
  const fill=ctx.fillText,lines=[];
  ctx.fillText=function(value,...args){lines.push(String(value));return fill.call(this,value,...args);};
  try{
   const g=G.games[0],k=g.pbp.findIndex((row,i)=>i>0&&typeof row[1]==='number'&&cPitchSeq(g,i).length>1);
   castJump(k,false);
   const seq=cPitchSeq(g,k),n=cPitchTotalBefore(g,k,g.pbp[k][2]);
   const synced=expected=>['cs-pitcher-count','cs-face-pitches'].every(id=>
    document.getElementById(id)?.textContent===expected+'구');
   cShowPitch(g,k,seq,0);
   const first=synced(n+1);
   castJump(k,false);
   const countReset=synced(n);
   const base=screen.texture.version;
   lines.length=0;
   s.desired.live=true;
   Match3D.scoreboard({playText:'첫 번째 기록',b:1});
   Match3D.scoreboard({playText:'두 번째 기록',s:1});
   const state=Match3D.info().board;
   const before=screen.texture.version-base;
   Match3D.viewBoard(true);
   // As in tick(), re-enable the physical stadium after the defocused pitch view.
   s.park.prepare(performance.now());
   s.renderer.render(s.scene,s.camera);
   const after=screen.texture.version-base;
   s.renderer.render(s.scene,s.camera);
   return {
    first,countReset,before,after,repeat:screen.texture.version-base,count:[state.b,state.s],
    written:lines.filter(x=>x.endsWith('기록'))
   };
  }finally{
   ctx.fillText=fill;Match3D.viewBoard(false);castJump(0,false);
  }
 });
 assert.deepEqual(readings,{first:true,countReset:true,before:0,after:1,repeat:1,count:[1,1],written:['두 번째 기록']});
 console.log('Live counts are immediate. The outfield display uploads once with the latest play on a camera cut.');
}
