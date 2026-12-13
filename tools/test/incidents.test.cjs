const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=file=>fs.readFileSync(path.resolve(__dirname,'../../src',file),'utf8');

test('벤치 클리어링은 실제 몸쪽 볼에서 드물게 기록되고 경기 난수·원본 경기를 바꾸지 않는다',()=>{
 // old → new: incidents moved to the league module. A brushback now
 // requires a home run immediately before a deep inside first pitch.
 const base=source('engine/runtime/00_base.js'),rng=base.slice(base.indexOf('function rngHash('),base.indexOf('const R=FO_RANDOM.R'));
 const players={
  1:{id:1,team:0,th:'우',pers:{temp:10}},10:{id:10,team:1,bt:'우',pers:{temp:10}},
  2:{id:2,team:0,name:'홈 벤치',th:'우'},11:{id:11,team:1,name:'원정 벤치',th:'좌'},12:{id:12,team:1,bt:'좌'}
 };
 const safeMath=Object.create(Math);safeMath.random=()=>{throw Error('경기 난수 소비');};
 const ctx={G:{players},Math:safeMath,period:()=>'season',clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
  actOf:tid=>Object.values(players).filter(p=>p.team===tid),healthy:()=>true,isAway:()=>false,storedPitchSequence:r=>r[15]?.pitches};
 vm.createContext(ctx);vm.runInContext(rng+'\n'+source('engine/league/93b_incidents.js'),ctx);
 const row=[0,10,1,'OUT'];row[15]={pitches:[{res:'볼',x:-.32},{res:'타격',x:.5}]};
 const game={pbp:[row],S:{h:{start:[],pitchers:[1]},a:{start:[{id:12},{id:10}],pitchers:[]}}};
 const afterHR={...game,pbp:[[0,12,1,'HR'],row]},before=JSON.stringify([game,afterHR,players]);
 let count=0,example;
 for(let day=0;day<3000;day++){
  assert.equal(ctx.gameIncidents(day,0,1,game).length,0,'선행 홈런 없는 몸쪽 볼');
  const events=ctx.gameIncidents(day,0,1,afterHR);
  if(!events.length)continue;
  count++;example=day;
  assert.equal(events[0].k,1);assert.equal(events[0].pitch,0);assert.equal(events[0].trig,'brush');
  assert.deepEqual(Array.from(events[0].participants,p=>p.id),[2,11],'출전 중인 선수가 벤치에서 복제되어 나오지 않음');
  assert.equal(JSON.stringify(events),JSON.stringify(ctx.gameIncidents(day,0,1,{...afterHR})),'같은 기록은 같은 연출');
 }
 // old → new: the isolated game's generic ~1% chance is now 5% of
 // *eligible* brushbacks at neutral temperament. Also check ineligible games above.
 assert.ok(count>=110&&count<=190,'홈런 직후 몸쪽 공 3000건 중 '+count+'회');
 assert.equal(JSON.stringify([game,afterHR,players]),before,'원본 경기/선수 상태 보존');
 const query=()=>ctx.gameIncidents(example,0,1,{...afterHR}).length;
 row[15].pitches[0].x=1.32;assert.equal(query(),0,'우타자 바깥쪽 볼에는 발생하지 않음');
 row[15].pitches[0]={res:'헛스윙',x:-.32};assert.equal(query(),0,'실제 볼 기록에서만 발생');
 row[15].pitches[0]={res:'볼',x:-.2};assert.equal(query(),0,'타자 몸에 가깝지 않은 볼');
 row[15].pitches[0]={res:'볼',x:-.32};assert.equal(query(),1,'몸쪽 공 복원');
});

test('a substitute taking the field or running the bases cannot also come off the bench',()=>{
 const ctx=vm.createContext({cBefore:()=>({bases:[8,9,0]}),cFielders:()=>[{id:6},{id:7}]});
 const actions=source('ui/matches/25_scene_actions.js');
 vm.runInContext(actions.slice(actions.indexOf('function cBenchParticipants('),actions.indexOf('async function c3DBenchClear(')),ctx);
 const event={participants:[1,2,3,3,4,6,7,8,9].map(id=>({id}))},saved=JSON.stringify(event);
 const players=ctx.cBenchParticipants({pbp:[[0,1,2,'OUT']]},0,event);
 assert.deepEqual(players.map(p=>p.id),[3,4]);
 assert.equal(JSON.stringify(event),saved);
});
