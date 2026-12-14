const assert=require('node:assert/strict');

// Exercise the actual player rig, play events and saved postseason. The team with
// ID zero is intentional and must be supported in both home and away roles.
module.exports=async function checkShowcase(page){
 const facts=await page.evaluate(()=>{
  const g=G.games[0],forms={},singles={},homers={},s=__s;
  const side=k=>bSide(G.players[g.pbp[k][1]],G.players[g.pbp[k][2]]);
  for(const [k,x] of g.pbp.entries()){
   if(typeof x[1]!=='number')continue;
   if(x[3]==='1B'&&x[5]?.[0]===x[1]&&g.pbp[k+1]?.[0]===x[0])singles[side(k)]??=k;
   if(x[3]==='HR')homers[side(k)]??=k;
   if(forms[x[1]])continue;
   castJump(k,false);
   forms[x[1]]=s.actors.get('o'+x[1])?.form?.key;
  }
  // A particular box score need not contain every stance. Pull real bench
  // batters into the first slot for the missing takes, then restore the PA.
  const first=g.pbp[0],saved=first[1];
  try{
   for(const p of Object.values(G.players)){
    if(new Set(Object.values(forms)).size===6)break;
    if(!p||p.isP||p.team!==g.away||forms[p.id])continue;
    first[1]=p.id;castJump(0,false);
    forms[p.id]=s.actors.get('o'+p.id)?.form?.key;
   }
  }finally{first[1]=saved;castJump(0,false);}
  return {forms:[...new Set(Object.values(forms))].filter(Boolean).sort(),singles,homers};
 });
 assert.equal(facts.forms.length,6,JSON.stringify(facts));
 assert.deepEqual(Object.keys(facts.singles).sort(),['L','R']);
 assert.deepEqual(Object.keys(facts.homers).sort(),['L','R']);
 const play=k=>page.evaluate(async k=>{
  castJump(k,false);
  const g=G.games[0],seq=cPitchSeq(g,k);
  UI.cast.pitch={k,shown:seq.length-1};
  for(let i=0;i<seq.length-1;i++)cShowPitch(g,k,seq,i);
  await cAnim(k);
 },k);
 const inspect=k=>page.evaluate(k=>{
  const a=__s.actors.get('o'+G.games[0].pbp[k][1]);
  const v=()=>a.root.position.clone().set(0,0,0);
  const at=n=>a.model.getObjectByName('mixamorig'+n).getWorldPosition(v());
  const head=at('Head'),look=a.head.localToWorld(v().set(0,0,1)).sub(head).normalize();
  const degrees=look.angleTo(v().set(0,1.6,18.44).sub(head))*180/Math.PI;
  const feet=['Left','Right'].map(side=>at(side+'Foot'));
  const on=feet.some(p=>Math.hypot(p.x+19.128,p.z-19.397)<.14&&p.y>.166&&p.y<.23);
  const relaxed=['Left','Right'].every(n=>{
   const arm=a.model.worldToLocal(at(n+'Arm'));
   const elbow=a.model.worldToLocal(at(n+'ForeArm'));
   const hand=a.model.worldToLocal(at(n+'Hand'));
   return elbow.y<arm.y-.22&&elbow.z>arm.z-.02&&hand.y<elbow.y&&hand.z>elbow.z+.065;
  });
  return {debug:{k,yaw:a.root.rotation.y,watch:a.atBag,weight:a.action.getEffectiveWeight(),freeze:a.action.paused,feet:feet.map(p=>p.toArray()),f:look.toArray(),head:head.toArray()},degrees,on,relaxed,role:a.role,pose:a.motion,bag:a.atBag?.bag,
   open:a.gloves.every(([fist,open])=>!fist.visible&&open.visible),bat:!!a.bat?.visible};
 },k);
 for(const k of Object.values(facts.singles)){
  await play(k);
  await page.waitForFunction(k=>__s.actors.get('o'+G.games[0].pbp[k][1])?.atBag?.active===false,k,{timeout:8000});
  for(const role of ['batter','runner']){
   if(role==='runner')await page.evaluate(k=>castJump(k+1,false),k);
   const {debug,degrees,...check}=await inspect(k);
   if(degrees>=1||!check.on||!check.relaxed)console.log(JSON.stringify({debug,degrees,check}));
   assert.ok(degrees<1,'runner looks at pitcher from first base, error '+degrees);
   assert.deepEqual(check,{on:true,relaxed:true,role,pose:'idle',bag:1,open:true,bat:false});
  }
 }
 for(const k of Object.values(facts.homers)){
  await play(k);
  assert.deepEqual(await page.evaluate(k=>{
   const s=__s,id=G.games[0].pbp[k][1];
   const event=s.events.some(e=>e.key==='o'+id&&e.phase==='홈런 빠던');
   const bats=s.props.filter(p=>p.kind==='bat').length;
   castJump(0,false);
   return [event,bats,s.props.length,!!s.flip];
  },k),[true,1,0,false]);
 }
 console.log('Both batter sides and safe runners',facts);
const ks=await page.evaluate((seed)=>withRng(seed,()=>{
 G.noRain=true;G.day=KD(10,20);G.cal.end=G.day-2;G.makeup=[];G.games=[];G.res=null;
 for(const t of G.teams)setEntry(t.id);
 const op=G.teams.find(t=>t.id!==G.user).id;
 const seeds=[G.user,op,...G.teams.filter(t=>![G.user,op].includes(t.id)).map(t=>t.id)].slice(0,5);
 G.ps={y:G.year,seeds,res:{},round:'ks',done:false,cur:mkSeries('ks',G.user,op,G.day)};
 const dates=[];
 for(let i=0;i<12&&!G.ps.done;i++){
  const s=G.ps.cur;G.day=s.days[s.gi];
  psDay(G.day);
  dates.push({day:G.day,series:G.ps.cur?.gi,actual:G.games[0]?.kind,done:G.ps.done,result:[s.wh,s.wl],live:!!castTitleSeries(G.games[0])});
  if(G.ps.pendingGame)throw new Error('postseason incomplete');
 }
 const g=G.games[0],title=castTitleSeries(g),roster=title?castTitleSquad(g,title):[];
 return {dates,title,champ:G.ps.champ,home:g.home,runner:G.ps.runner,side:g.home===title?.winner?'h':'a',membership:roster.map(p=>p.id),
  game:g.kind,series:G.ps.res.ks,day:G.ps.resD.ks,as:g.as,hs:g.hs,plays:g.pbp.length,final:g.pbp.at(-1)?.slice(0,8),
  flags:G.games.map(q=>c3DPartyKind(q,q.pbp.length-1)),keys:G.games.map(q=>q.kind)};
// New ground-ball races changed the clincher. 2348 → 2349 keeps team zero winning away.
}),2349);
 assert.equal(ks.champ,0);
 assert.equal(ks.flags.filter(f=>f==='title').length,1);
 assert.equal(ks.flags[0],'title');
 assert.equal(ks.dates.filter(f=>f.live).length,1);
 assert.equal(new Set(ks.membership).size,ks.membership.length);
 assert.ok(ks.membership.length>=18);
 await page.evaluate(()=>{
  UI.cast.g=0;UI.cast.mode='key';UI.cast.spd=1;
  castJump(G.games[0].pbp.length-1,true);
 });
 await page.waitForFunction(()=>__s.incident?.stage==='lap',null,{timeout:100000,polling:65});
 const parade=await page.evaluate(()=>{
  const s=__s;
  let flags=0;s.scene.traverse(o=>{if(o.name==='ChampionsFlag')flags++});
  return {cup:!!s.scene.getObjectByName('ChampionsCup'),flags,
   ids:[...s.actors.values()].map(a=>a.id),caption:document.querySelector('.cs-victory')?.innerText,
   club:document.getElementById('cs-cap').dataset.team};
 });
 assert.equal(parade.cup,true);assert.equal(parade.flags,2);assert.equal(parade.club,String(ks.champ));
 assert.deepEqual(new Set(parade.ids),new Set(ks.membership));
 assert.match(parade.caption,/우승/);
 await page.waitForFunction(()=>__s.events.some(e=>e.key==='title'&&e.phase==='우승 인사'),null,{timeout:32000});
 await page.waitForFunction(()=>!UI.cast.play&&!document.querySelector('.cs-victory'),null,{timeout:30000});
 const done=await page.evaluate(()=>{
  const phases=__s.events.filter(e=>e.key==='title').map(e=>e.phase);
  castJump(0,false);
  return {phases,disposed:!__s.victory&&!__s.scene.getObjectByName('ChampionsCup')&&!document.querySelector('.cs-victory')};
 });
 assert.deepEqual(done,{phases:['합류','환호','우승 퍼레이드','우승 인사'],disposed:true});
 console.log('Postseason clincher',ks.day,ks.series,parade.ids.length,done);
};
