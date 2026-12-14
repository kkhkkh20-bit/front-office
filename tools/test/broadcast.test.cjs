const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const {buildSync}=require('esbuild');
const T=require('three');
const base=path.resolve(__dirname,'../../src');
const ui=vm.createContext({
  tpal:id=>[id==null?'#24364c':id===0?'#fcfcfc':'#15203b','#d83142'],
  tshort:id=>'club-'+id,UI:{cast:{k:0}}
});
for(const file of ['21b_broadcast.js','25_scene_actions.js'])
 vm.runInContext(fs.readFileSync(path.join(base,'ui/matches',file),'utf8').split('/* Warm')[0],ui);
const scene=buildSync({
  stdin:{contents:"export * from './broadcast-camera.mjs'; export * from './footing.mjs'; export * from './portraits.mjs';",resolveDir:path.join(base,'scene3d')},
  bundle:true,write:false,format:'cjs',platform:'node',external:['three']
}).outputFiles[0].text;
const bindings={};
vm.runInNewContext(scene,{module:bindings,require});
const {pitchShot,contactHold,clayAt,playerLook,fitBuild,eyes}=bindings.exports;

test('타석 시점은 타격 즉시 공을 따라가고 중계 시점은 배트 던지기와 스윙을 끝까지 보여 준다',()=>{
 for(const speed of [1,2,3])for(const delay of [1550/speed,650/speed]){
  assert.equal(contactHold('hitter',delay),0);
  for(const lens of ['broadcast','plate','wide','park'])assert.equal(contactHold(lens,delay),delay);
 }
});

test('초·말과 상관없이 현재 플레이를 한 구단이 중계 자막과 기록에 남는다',()=>{
 const g={home:0,away:11,pbp:[]};
 for(const half of [0,1,14,17]){
  const batting=half%2?0:11,fielding=half%2?11:0;
  for(const [result,runs,bases,expected] of [
   ['OUT',0,[],fielding],['OUT',1,[],batting],['OUT',0,[21],batting],
   ['DP',0,[],fielding],['K',0,[],fielding],['BB',0,[21],batting],
   ['HR',4,[],batting],['2B',0,[0,21],batting]
  ]){
   const k=g.pbp.push([half,21,33,result,1,bases,runs])-1;
   for(const step of ['attack','ready'])assert.equal(ui.castCallSide(g,k,step),batting);
   assert.equal(ui.castCallSide(g,k,'defense'),fielding);
   assert.equal(ui.castCallSide(g,k,'neutral'),null);
   assert.equal(ui.castCallSide(g,k,'result'),expected,result);
   assert.equal(ui.castCallSide(g,k,{tid:0}),0);
  }
  for(const [type,tag,expected] of [['PC',null,fielding],['CS',null,fielding],['SB','PK',fielding],['SB',null,batting]]){
   const k=g.pbp.push([half,type,21,1,[],tag])-1;
   assert.equal(ui.castCallSide(g,k,'result'),expected);
   assert.equal(ui.castCallSide(g,k,'ready'),type==='PC'?fielding:batting);
  }
 }
 const c=ui.UI.cast;
 for(const tid of [0,0,11])ui.cLogAdd('중계 멘트','',tid);
 assert.deepEqual(Array.from(c.log,e=>e.tid),[0,11]);
 for(let i=1;i<=200;i++){c.k=i;ui.cLogAdd(String(i),'',i%2);}
 assert.equal(c.log.length,120);
 assert.equal(c.log[0].k,81);
 assert.equal(ui.castCallSide(g,g.pbp.length,'attack'),null);
});

test('유니폼을 직접 설정한 팀도 기본색에 대해 글자 대비 4.5 이상을 유지한다',()=>{
 assert.equal(ui.castClub(0).primary,'#fcfcfc');
 assert.equal(ui.castClub(0).name,'club-0');
 assert.equal(ui.castClub(null).name,'경기 중계');
 for(let v=0;v<256;v++){
  const hex='#'+v.toString(16).padStart(2,'0').repeat(3);
  const c=v/255,l=c<.04045?c/12.92:((c+.055)/1.055)**2.4;
  const ink=ui.castClubInk(hex);
  assert.ok(ink==='#fff'?1.05/(l+.05)>=4.5:ink==='#000'&&(l+.05)/.05>=4.5,hex);
 }
});

test('중계 렌즈는 좌우 타석과 세로 화면에서도 투수와 타자, 포구 위치를 담는다',()=>{
 for(const aspect of [.69,.79,1.22,1.78,2.3,2.9]){
  const screens=[];
  for(const left of [false,true]){
   const {pos,look,fov}=pitchShot('broadcast',aspect,left),hand=left?-1:1;
   const camera=new T.PerspectiveCamera(fov,aspect,.3,700);
   camera.position.copy(pos);camera.lookAt(look);camera.updateMatrixWorld(true);
   const frame=[[0,.254,18.44],[0,2.3,18.44],[.95*hand,.05,0],[.95*hand,2.05,0],[0,.06,-1.45],[0,1.82,-1.45]]
     .map(v=>new T.Vector3(...v).project(camera));
   for(const p of frame){
    assert.ok(Math.abs(p.x)<.99&&Math.abs(p.y)<.99&&p.z<1&&p.z>0,JSON.stringify({aspect,left,p}));
   }
   assert.ok(Math.abs(frame[0].x-frame[2].x)>.50);
   screens.push(frame);
  }
  for(const [i,p] of screens[0].entries()){
   assert.ok(Math.abs(p.x+screens[1][i].x)<.001&&Math.abs(p.y-screens[1][i].y)<.001);
  }
 }
});

test('흙먼지를 만드는 위치는 마운드 경사와 베이스, 홈의 지면 높이를 따른다',()=>{
 assert.equal(clayAt(0,18.44),.254);
 assert.ok(clayAt(0,16.5)<clayAt(0,18.44));
 for(const pt of [[0,0],[19.4,19.4],[0,38.8],[-19.4,19.4]])assert.equal(clayAt(...pt),.044);
 for(const pt of [[0,9],[0,22.7],[0,68],[-40,35],[48,80]])assert.equal(clayAt(...pt),null);
});
test('같은 경기 외형에서는 사진, 선수 ID와 등번호가 바뀌어도 피부와 머리 색이 같다',()=>{
 const colours=new Set();
 for(const race of ['asian','white','brown','black']){
  const a=playerLook({race,id:1,no:24,ht:182,wt:78});
  const b=playerLook({race,id:300,no:11,ht:182,wt:78,img:'example'});
  assert.deepEqual(a,b);
  assert.equal(eyes(a).skin,a.skin);
  assert.equal(eyes(a).hair,a.hair);
  colours.add(a.skin);
 }
 assert.equal(colours.size,4);
 assert.deepEqual(playerLook({race:'__proto__',ht:0,wt:Infinity}),playerLook({}));
});

test('키는 전신 배율, 체중은 옷과 보호구의 체형으로 반영하고 보간 범위를 넘지 않는다',()=>{
 for(let ht=150;ht<=215;ht++)for(let wt=50;wt<=150;wt++){
  const p=playerLook({ht,wt});
  assert.ok(Math.abs(p.scale*182-ht)<1e-6);
  const weights=Object.values(p.build);
  assert.ok(weights.every(x=>x>=0&&x<=1));
  assert.ok(weights.reduce((a,b)=>a+b,0)<=1.00001);
 }
 const lean=playerLook({ht:182,wt:65}),mid=playerLook({ht:182,wt:88}),big=playerLook({ht:182,wt:122});
 assert.ok(Math.abs(playerLook({ht:182,wt:120}).build.build_heavy-.9966)<.00001);
 assert.equal(lean.build.build_lean,1);
 assert.equal(big.build.build_heavy,1);
 assert.ok(mid.build.build_muscular>0&&mid.build.build_stocky>0);
 assert.ok(playerLook({ht:160,wt:88}).build.build_heavy>mid.build.build_heavy);
 const mesh={morphTargetDictionary:{build_lean:2,build_heavy:0},morphTargetInfluences:[0,.5,0]};
 fitBuild(mesh,lean.build);assert.deepEqual(mesh.morphTargetInfluences,[0,.5,1]);
 fitBuild(mesh,big.build);assert.deepEqual(mesh.morphTargetInfluences,[1,.5,0]);
});
test('경기일에 유효한 구단별 후원만 표시하고 계약과 난수를 건드리지 않는다',()=>{
 const contract=(co,extra)=>({co,y0:2026,until:2027,...extra});
 const books={
  0:{c:{
    sleeve:contract('새 후원사',{d0:78}),kit:contract('내년 용품사',{y0:2027}),
    helmet:contract('시즌 종료 뒤',{first:0}),main:contract('구단명'),fence:contract('펜스 광고'),
    unknown:contract('알 수 없는 자리')
   },hist:[contract('작년 패치',{y0:2024,until:2025,slot:'sleeve'}),
     contract('개막 전 취소',{slot:'helmet',ns:1,cut:{d:76}})],
   cutL:[contract('이전 후원사',{slot:'sleeve',cut:{d:65},until:2026})]},
  6:{c:{back:contract('방문 구단')}}
 };
 const before=JSON.stringify(books);
 const ctx=vm.createContext({
  dobj:d=>({y:d<0?2025:d<366?2026:2027}),G:{day:165},
  sponBook:tid=>books[tid],R(){assert.fail('R');},sponInit(){assert.fail('sponInit');}
 });
 vm.runInContext(fs.readFileSync(path.join(base,'ui/matches/21b_broadcast.js'),'utf8'),ctx);
 const get=(day,id=0)=>({...ctx.castSponsors({day},id)});
 assert.deepEqual(get(-2),{sleeve:'작년 패치'});
 assert.deepEqual(get(64),{sleeve:'이전 후원사',main:'구단명',fence:'펜스 광고'});
 assert.deepEqual(get(65),{main:'구단명',fence:'펜스 광고'});
 assert.deepEqual(get(77),get(65));
 assert.deepEqual(get(78),{sleeve:'새 후원사',main:'구단명',fence:'펜스 광고'});
 assert.equal(get(367).kit,'내년 용품사');
 assert.deepEqual(get(99,6),{back:'방문 구단'});
 assert.deepEqual(get(99,4),{});
 assert.equal(JSON.stringify(books),before);
});
test('상대 팀은 장부에 남은 경기일 후원만 쓰고 기존 계약이 비어 있는 자리에만 AI 후원을 더한다',()=>{
 const deal=(co,s0=2026,until=2027)=>({co,s0,until});
 const ai={4:{c:{sleeve:deal('원정은행'),back:deal('원정상사'),helmet:deal('내년보험',2027),kit:deal('옛용품',2025,2025),fence:deal('펜스'),p_card:deal('만료 자리')}},
  7:{c:{helmet:deal('헬멧'),back:deal('이전 자동 계약')}}};
 const G={user:0,day:122,sponV2:2026,sponAI:ai},before=JSON.stringify(G);
 const forbid=()=>assert.fail('reading a uniform must not generate offers or consume RNG');
 const ctx=vm.createContext({
  G,ME:()=>G.user,dobj:d=>({y:2026+Math.floor(d/365)}),sponV2On:y=>y>=G.sponV2,
  sponBook:tid=>tid===7?{c:{back:{co:'승계 계약',y0:2026,until:2026}}}:null,
  R:forbid,sponAiRoll:forbid,sponAiBook:forbid,sponAiBookFor:forbid,sponInit:forbid
 });
 vm.runInContext(fs.readFileSync(path.join(base,'ui/matches/21b_broadcast.js'),'utf8'),ctx);
 const get=(tid,day=122)=>({...ctx.castSponsors({day},tid)});
 assert.deepEqual(get(4),{sleeve:'원정은행',back:'원정상사',fence:'펜스'});
 assert.deepEqual(get(7),{helmet:'헬멧',back:'승계 계약'});
 assert.equal(get(4,365).helmet,'내년보험');
 assert.deepEqual(get(4,-1),{});assert.deepEqual(get(4,750),{});
 assert.deepEqual(get(6),{});
 G.user=4;assert.deepEqual(get(4),{});G.user=0;
 assert.equal(JSON.stringify(G),before);
});
test('같은 프레임의 중계 내역은 마지막 상태만 스크롤하고 사라진 창은 건드리지 않는다',()=>{
 const frames=[];
 ui.requestAnimationFrame=callback=>frames.push(callback);
 let reads=0,rows=1;
 const box={isConnected:true,get scrollHeight(){reads++;return 26*rows;},get childElementCount(){return rows;}};
 try{
  ui.castScrollTail(box);rows=2;ui.castScrollTail(box);
  assert.equal(reads,0);assert.equal(frames.length,1);
  frames.shift()();
  assert.equal(box.scrollTop,52);assert.equal(reads,1);
  ui.castScrollTail(box);box.isConnected=false;frames.shift()();
  assert.equal(reads,1);
  rows=0;ui.castScrollTail(box);assert.equal(frames.length,0);
 }finally{delete ui.requestAnimationFrame;}
});
test('비거리와 체공 시간은 기록으로 재현하고, 수치가 없는 옛 타구에는 적용하지 않는다',()=>{
 const ph=[161,31,-17,46,-37,122,7,8,0,0,0,0,0];
 const row=[];row[3]='HR';row[20]=ph;
 const air=ui.castAirRecord(row);
 assert.deepEqual([air.x,air.z,air.ms],[37,122,4600]);
 assert.ok(air.apex>25&&air.apex<27);
 assert.ok(air.horizontal>170&&air.horizontal<180);
 assert.equal(ui.castAirRecord(null),null);
 assert.equal(ui.castAirRecord([,,, 'HR']),null);
 row[3]='OUT';
 assert.equal(ui.castAirRecord(row),null);
 ph[7]=1;ph[4]=63;ph[5]=89;
 assert.equal(ui.castAirRecord(row).x,-63);
 ph[3]=NaN;
 assert.equal(ui.castAirRecord(row),null);
});
test('A home run always follows the landing row, with or without a backup fielder',()=>{
 const follow=new T.Vector3(-38,8,103),camera=new T.PerspectiveCamera(50,1.8);
 for(const result of ['HR','OUT'])for(const backupKey of [false,null,'missing','left']){
   const actors=new Map([['left',{root:{visible:true,position:new T.Vector3(-31,0,103)}}]]);
   const s={ballMotion:{result},camera,follow,actors,backupKey,cameraFrames:0};
   const {look}=bindings.exports.airborneShot(s,1/60,true);
   assert.equal(look.x===follow.x,result==='HR'||backupKey!=='left');
   assert.ok(Number.isFinite(camera.fov));
 }
});
