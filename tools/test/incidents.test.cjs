const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {clamp}=require('../../src/core/math.mjs');
test('벤치 클리어링은 실제 몸쪽 볼에서 드물게 기록되고 경기 난수·원본 경기를 바꾸지 않는다',()=>{
 // 7b3cb0f83: any inside ball → first pitch far inside immediately after a homer in the regular season.
 const read=file=>fs.readFileSync(path.resolve(__dirname,'../../src/engine',file),'utf8');
 const base=read('runtime/00_base.js');
 const hash=base.slice(base.indexOf('function rngHash('),base.indexOf('const R=FO_RANDOM.R'));
 const players={
  1:{id:1,team:0,th:'우',pers:{temp:4}},10:{id:10,team:1,bt:'우',pers:{temp:4}},
  2:{id:2,team:0,name:'홈 벤치',th:'우'},11:{id:11,team:1,name:'원정 벤치',th:'좌'},
  12:{id:12,team:1,bt:'우'}
 };
 const safeMath=Object.create(Math);
 safeMath.random=()=>{throw Error('경기 난수 소비');};
 const ctx=vm.createContext({G:{players},Math:safeMath,clamp,period:()=>'season',
  actOf:tid=>Object.values(players).filter(p=>p.team===tid),healthy:()=>true,isAway:()=>false,
  storedPitchSequence:r=>r[15]?.pitches});
 vm.runInContext(hash+'\n'+read('league/93b_incidents.js'),ctx);
 const row=[0,10,1,'OUT'];
 row[15]={pitches:[{res:'볼',x:-.3},{res:'타격',x:.5}]};
 const game={pbp:[[0,12,1,'HR'],row],S:{h:{tid:0,start:[],pitchers:[1]},a:{tid:1,start:[{id:10},{id:12}],pitchers:[]}}};
 const before=JSON.stringify([game,players]);
 // Use a fresh result on each call so the day's non-enumerable incident memo cannot mask a change.
 const events=day=>ctx.gameIncidents(day,0,1,{...game});
 let count=0,example;
 for(let day=0;day<3000;day++){
  const list=events(day);
  if(!list.length)continue;
  count++;example=day;
  assert.equal(list[0].trig,'brush');
  assert.equal(list[0].k,1);
  assert.equal(list[0].pitch,0);
  assert.deepEqual(Array.from(list[0].participants,p=>p.id),[2,11],'출전 중인 선수가 벤치에서 복제되어 나오지 않음');
  assert.equal(JSON.stringify(list),JSON.stringify(events(day)),'같은 기록은 같은 연출');
 }
 // The new trigger is 5% × the minimum temperament factor of 0.5, conditional on the preceding HR.
 const expected=Array.from({length:3000},(_,day)=>ctx.rngHash('inc','bc',day,0,1,1)/4294967296).filter(r=>r<.025).length;
 assert.equal(count,expected);
 assert.ok(count>0);
 assert.equal(JSON.stringify([game,players]),before,'원본 경기/선수 상태 보존');
 row[15].pitches[0].x=1.2;
 assert.equal(events(example).length,0,'우타자 바깥쪽 볼에는 발생하지 않음');
 row[15].pitches[0]={res:'헛스윙',x:-.3};
 assert.equal(events(example).length,0,'실제 볼 기록에서만 발생');
 row[15].pitches[0]={res:'볼',x:-.25};
 assert.equal(events(example).length,0,'경계선은 제외');
 row[15].pitches[0].x=-.3;
 game.pbp[0][3]='OUT';
 assert.equal(events(example).length,0,'직전 홈런이 없으면 발생하지 않음');
});
