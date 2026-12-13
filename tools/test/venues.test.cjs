const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path'),vm=require('node:vm');
const {buildSync}=require('esbuild');
const base=path.resolve(__dirname,'../../src');
const read=file=>readFileSync(path.join(base,file),'utf8');
const scene=buildSync({
 stdin:{contents:"export * from './venue.mjs';export * from './broadcast-camera.mjs';export * from './club-art.mjs';",resolveDir:path.join(base,'scene3d')},
 bundle:true,platform:'node',format:'cjs',write:false,external:['three']
}).outputFiles[0].text;
const bindings={};
vm.runInNewContext(scene,{module:bindings,require});
const {fenceHeight,fenceRadius,pitchShot,jerseyWord}=bindings.exports;
const regular={lf:99,rf:100,cf:122,wl:3,wc:3,wr:4};
function ground(stad){
 const teams=[{stad},{},{},{},{},{},{},{},{},{},{city:'중원'}];
 const ui=vm.createContext({
  G:{teams,day:260,year:2026},dobj:d=>({w:d%7,y:d>=0?2026:2025}),
  STAD_DIM:[regular],STAD_CAP:[21100,0,0,0,16000],STAD_NM:['구장','보조구장','','','고양 돔구장'],
  stadXpSeats:(s,d)=>s.xp+(d>=200?500:-200),stadPower:k=>k,esc:x=>x
 });
 vm.runInContext(read('ui/matches/21e_venues.js'),ui);
 return ui;
}

test('이름 변경·시설 공사·신구장 개장 전후에 당시 기록과 담장을 읽고 원본을 유지한다',()=>{
 const old={...regular,wr:7.5},now={...regular,lf:97,wl:4};
 const s={built:2026,opened:180,opens:[180],dome:true,name:'우리 야구장',cap:30000,xp:800,
  lv:{seat:10,prem:4,fnb:7,vis:6,turf:5},dim:now,
  names:[{n:'중원 돔구장',until:227},{n:'구장',until:180,open:1}],
  fenceH:[{d:235,from:regular,to:now},{d:41,from:regular,to:old}]};
 const ui=ground(s),before=JSON.stringify(ui.G);
 const at=(day,extra={})=>ui.castVenue({home:0,day,...extra});
 assert.equal(at(39).dim.wr,4);
 assert.equal(at(41).dim.wr,7.5);
 assert.equal(at(179).name,'구장');
 assert.equal(at(179).dome,false);
 assert.equal(at(180).dome,true);
 assert.equal(at(180).name,'중원 돔구장');
 assert.equal(at(180).dim.wr,4);
 assert.equal(at(185).cap,30000);
 assert.equal(at(200).cap,30700);
 assert.equal(at(227).name,'우리 야구장');
 assert.equal(at(227).dome,true);
 assert.equal(at(234).dim.lf,99);
 assert.equal(at(235).dim.lf,97);
 assert.deepEqual({...at(260).levels},s.lv);
 const noFans=at(146,{att:0,cap:15000});
 assert.equal(noFans.att,0);
 assert.equal(noFans.cap,15000);
 assert.match(ui.castStandInfo(noFans),/0명 \/ 15,000석/);
 assert.equal(JSON.stringify(ui.G),before);
});

test('구 저장과 창단 구단도 기본값을 쓰며 이름만으로 지붕을 바꾸지 않는다',()=>{
 const ui=ground({name:'돔 후원사',dome:false});
 const at=(home,day=201)=>ui.castVenue({home,day});
 assert.equal(at(0).dome,false);
 assert.equal(at(4).dome,true);
 assert.equal(at(4).cap,16000);
 assert.equal(ui.G.teams[4].stad,undefined);
 ui.G.teams[4].stad={built:2026,name:'새 야구장',dome:false};
 assert.equal(at(4,-1).dome,true);
 assert.equal(at(4).dome,false);
 assert.equal(at(10).name,'중원 야구장');
 assert.equal(at(10).cap,17000);
 assert.equal(at(10).dim.lf,98);
 assert.equal(at(10).att,null);
 assert.equal(ui.castMountOptions({home:4,day:7}).day,true);
 assert.equal(ui.castMountOptions({home:4,day:9}).day,false);
});

test('양쪽 폴과 중앙 펜스의 거리·높이가 비대칭 규격을 그대로 따른다',()=>{
 const d={lf:99,cf:122,rf:95,wl:3.2,wc:3.2,wr:8};
 for(const [x,z,r,h] of [[5,5,99,3.2],[0,120,122,3.2],[-8,8,95,8]]){
  assert.equal(fenceRadius(d,x,z),r);
  assert.equal(fenceHeight(d,x,z),h);
 }
 let last=0;
 for(let j=0;j<=100;j++){
  const x=-j/100;
  const r=fenceRadius(d,x,1),h=fenceHeight(d,x,1);
  assert.ok(r>=95&&r<=122&&h>=last&&h<=8);
  last=h;
 }
 for(const aspect of [.75,1.2,2.6]){
  const a=pitchShot('park',aspect,false),b=pitchShot('park',aspect,true,true);
  assert.ok(a.pos.z<0&&b.pos.z<0&&a.pos.y>b.pos.y);
  assert.ok(b.fov<=a.fov&&a.fov<100);
 }
});

test('기본·창단 20구단의 영문 가슴 글씨와 고교 한글 교명',()=>{
 const defs=read('engine/league/01_rules.js').match(/const TEAM_DEF=\[([\s\S]*?)\];/)[1];
 const teams=Array.from(defs.matchAll(/nick:'([^']+)'/g),m=>m[1]);
 const expansion=read('engine/league/89_league_expansion.js').match(/const EXP_NICK=\[([^\]]+)\];/)[1];
 teams.push(...Array.from(expansion.matchAll(/'([^']+)'/g),m=>m[1]));
 const words=teams.map(team=>jerseyWord(team,false));
 assert.equal(words.length,20);
 assert.equal(new Set(words).size,20);
 for(const word of words)assert.match(word,/^[A-Z]+$/);
 for(const name of ['중원고','블레이즈','중원인터넷고'])assert.equal(jerseyWord(name,true),name);
 assert.equal(jerseyWord('사용자 구단',false),'사용자 구단');
});
test('폴 사이 모든 방향의 담장까지 거리와 높이가 경기 판정과 같다',()=>{
 const d={lf:94,cf:125,rf:102,wl:8,wc:2.4,wr:3.5};
 const engine=vm.createContext({});
 const code=read('engine/matches/46c_bip_phys.js');
 vm.runInContext(['fenceAt','wallAt'].map(name=>code.split('\n').find(line=>line.startsWith('function '+name+'('))).join('\n'),engine);
 for(let a=-45;a<=45;a+=.25){
  const x=-Math.sin(a*Math.PI/180),z=Math.cos(a*Math.PI/180);
  assert.ok(Math.abs(fenceRadius(d,x,z)-engine.fenceAt(d,a))<1e-6);
  assert.ok(Math.abs(fenceHeight(d,x,z)-engine.wallAt(d,a))<1e-6);
 }
});
