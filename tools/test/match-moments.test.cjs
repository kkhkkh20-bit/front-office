const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {buildSync}=require('esbuild'),THREE=require('three');
const root=path.resolve(__dirname,'../../src');
function loadModule(file){
 const module={exports:{}},js=buildSync({entryPoints:[path.join(root,'scene3d',file+'.mjs')],
  platform:'node',format:'cjs',bundle:true,external:['three'],write:false});
 new Function('module','exports','require',js.outputFiles[0].text)(module,module.exports,require);
 return module.exports;
}
const {sendBat}=loadModule('bat-flip');
const {battingForm,battingForms}=loadModule('batter-forms');
const {titleLayout}=loadModule('victory');
function ui(){
 const G={user:0,year:2026,players:{},games:[],history:[]};
 const ctx=vm.createContext({G,UI:{cast:{mode:'hl'}},dobj:()=>({y:2026}),tshort:id=>'구단'+id});
 for(const f of ['22_pbp','42_commentary','21i_game_notes','21g_victory','21f_highlights','21h_review','43_live_commentary']){
  vm.runInContext(fs.readFileSync(path.join(root,'ui/matches',f+'.js'),'utf8'),ctx,{filename:f});
 }
 return ctx;
}
test('both batter boxes release a rigid bat, with gravity and frame-independent landing',()=>{
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);
 for(const side of [-1,1])for(const form of battingForms){
  const bat=new THREE.Object3D();
  bat.position.set(side*.9,1.5,-.5);
  bat.quaternion.setFromUnitVectors(v(0,1,0),v(side*.77,.55,-.17).normalize());
  const copy=bat.clone(),start=bat.clone(),time=3456;
  const a=sendBat(bat,side,form.key,time,1250),b=sendBat(copy,side,form.key,time,625);
  const centre=o=>o.position.clone().addScaledVector(v(0,1,0).applyQuaternion(o.quaternion),.516);
  a.at(time);
  assert(centre(bat).distanceTo(centre(start))<1e-8);
  assert(bat.quaternion.angleTo(start.quaternion)<1e-6);
  const y=centre(bat).y;
  a.at(time+125);const y1=centre(bat).y;
  a.at(time+250);const y2=centre(bat).y;
  assert(Math.abs(y2-2*y1+y+9.81*.125**2)<1e-6);
  assert(centre(bat).x*side>centre(start).x*side+.45);
  assert(bat.quaternion.angleTo(start.quaternion)>1.9);
  for(let ms=260;ms<=1550;ms+=5){
   a.at(time+ms);
   const tip=bat.position.clone().addScaledVector(v(0,1,0).applyQuaternion(bat.quaternion),.864);
   assert(bat.position.y>=.02099&&tip.y>=.03599,'end cap through dirt');
   if([330,895,1010,1490].includes(ms)){
    b.at(time+ms/2);
    assert(bat.position.distanceTo(copy.position)<1e-7);
    assert(bat.quaternion.angleTo(copy.quaternion)<1e-6);
   }
  }
  assert(a.landed&&b.landed&&a.floorTime>.75&&a.floorTime<1.3);
 }
});
test('six repeatable stances use distinct foot and bat placement and three swings',()=>{
 assert.equal(new Set(battingForms.map(f=>f.key)).size,6);
 const styles=new Set();
 for(let i=0;i<1000;i++){
  const f=battingForm(i);assert.equal(f,battingForm(String(i)));styles.add(f);
 }
 assert.equal(styles.size,6);
 assert.equal(new Set([...styles].map(f=>f.swing)).size,3);
 assert.equal(new Set([...styles].map(f=>[f.front,f.open,f.hands[1]].join())).size,6);
});
test('the full championship squad can leave either bench, gather and parade without overlapping slots',()=>{
 const n=30,rows=Array.from({length:n},(_,i)=>titleLayout(i,true,n));
 assert.equal(rows.filter(r=>r.flank).length,2);
 for(const [i,a] of rows.entries()){
  const b=titleLayout(i,false,n);assert.equal(-a.gate.x,b.gate.x);
  assert(a.gate.x<0&&b.gate.x>0);
  for(const p of rows.slice(i+1)){
   assert(a.mound.distanceTo(p.mound)>.52);
   assert(a.gate.distanceTo(p.gate)>.90);
   assert(Math.hypot(a.across-p.across,a.depth-p.depth)>.72);
  }
 }
});
function example(){
 const pa=(kind,bases=[],outs=1)=>[0,15,23,kind,outs,[bases[0]||0,bases[1]||0,bases[2]||0],0,0,0];
 const g={home:0,away:1,day:122,season:2026,hs:0,as:0,
  pbp:[pa('BB',[15],0),pa('K'),pa('1B',[15]),pa('1B',[15]),pa('OUT',[],3)],
  box:{a:{bat:[{id:15,n:'재현'}]},h:{pit:[{id:23,n:'준호'}]}},
  broadcast:{regular:true,pregame:{h2h:{w:3,l:7,t:1}},players:{
   15:{pre:{g:99},career:{g:699,h:1999},season:{h:120},vs:{23:[12,10,4,1,2,1]}},
   23:{pre:{g:15},career:{g:99,so:1499},season:{so:87}}
  }}};
 return g;
}
test('a chase is not an award, a repeated hit cannot award the same milestone twice',()=>{
 const C=ui(),g=example();
 const before=JSON.stringify(g);
 assert.match(C.pcChase(g,0).text,/2000안타까지/);
 assert(!C.pcRecords(g,0).some(r=>r.kind==='career'));
 const records=C.pcRecords(g,2);
 assert(records.some(r=>r.kind==='career'&&r.stat.n===2000&&r.tid===1));
 assert.equal(C.pcRecords(g,3).filter(r=>r.kind==='career').length,0);
 assert.equal(C.pcChase(g,3),null);
 assert(C.pcRecords(g,1).some(r=>r.kind==='career'&&r.stat.n===1500&&r.tid===0));
 assert.equal(JSON.stringify(g),before);
 g.broadcast.regular=false;
 assert.equal(C.pcChase(g,1),null);assert(!C.pcRecords(g,1).some(r=>r.kind==='career'));
 assert.equal(C.pcAppearance(g,0).length,0);
 delete g.broadcast;assert.equal(C.pcMatchIntro(g,0),null);
});
test('first plate appearance only, no double counting a season and career marker',()=>{
 const C=ui(),g=example(),notes=C.pcAppearance(g,0);
 assert.equal(notes.length,2);
 assert.deepEqual(Array.from(notes,n=>n.tid),[1,0]);
 assert.match(notes[0].text,/통산 700경기/); assert.match(notes[1].text,/통산 100경기/);
 assert.equal(C.pcAppearance(g,2).length,0);
 g.broadcast.players[15].career.g=143;
 assert.match(C.pcAppearance(g,0)[0].text,/올 시즌 100경기/);
});
test('the small intro shows the matchup without announcing a result, the full call retains prior homers',()=>{
 const C=ui(),g=example();
 Object.assign(C,{pNmAny:id=>String(id),cPitchTotalBefore:()=>0,castClubStyle:()=>'',castBadge:()=>'',
  cHalfTxt:()=>'1회초',cHlBases:()=>'주자 없음',castModeLabel:()=>'주요 장면',esc:String});
 const opening={n:1,s:0,half:0,b:{sa:0,sh:0,outs:0,bases:[0,0,0],half:0}};
 const card=C.castSegment(g,opening,1);
 assert.match(card,/올 시즌 10타수 4안타/);
 assert.doesNotMatch(card,/홈런|삼진 아웃/);
 assert.match(C.pcMeetings(g,0).line,/10타수 4안타, 홈런 1개/);
 g.pbp[0][3]='HR';
 assert.equal(C.castSegment(g,opening,1),card);
 assert.match(C.pcMeetings(g,1).line,/11타수 5안타, 홈런 2개/);
});
test('pitcher vs hitter and team matchups use the scorebook as of this pitch',()=>{
 const C=ui(),g=example();
 const pre=C.pcMeetings(g,0);
 assert.equal(pre.h,4);assert.equal(pre.ab,10);
 assert.match(C.castOpponentLine(g),/구단0 7승 3패 1무/);
 C.G.user=1;assert.match(C.castOpponentLine(g),/구단1 3승 7패 1무/);
 const atThird=C.pcMeetings(g,2);
 assert.equal(atThird.ab,11);assert.equal(atThird.h,4);assert.equal(atThird.pa,14);assert.equal(atThird.so,2);
 g.pbp[2][3]='HR';g.pbp[3][3]='K';
 C.G.players[15]={name:'바뀐 이름',vs:{m:{23:[12,12,12,12,0,0]}}};
 assert.deepEqual(C.pcMeetings(g,2),atThird);
 assert.equal(C.pcMeetings(g,3).hr,2);
 g.broadcast.regular=false;
 assert.equal(C.pcMeetings(g,3).scope,'정규시즌');assert.equal(C.pcMeetings(g,3).hr,1);
 delete g.broadcast;
 assert.equal(C.pcMeetings(g,0),null);assert.equal(C.pcMeetings(g,3).scope,'오늘');assert.equal(C.pcMeetings(g,3).hr,1);
});
test('recorded defensive positions on both sides, no lookup of tactics from a later date',()=>{
 const C=ui(),g=example();
 C.G.gplan={L:{field:{rules:[{ia:'right'}]}}};
 assert.equal(C.castFieldChange(g,0),null);
 const five=['ia=five,id=in',2204,2159,702,4047,-625,4012,-2199,2164,-2350,7079,0,3100,2365,7059];
 g.pbp[0][23]=five;g.pbp[1][23]=five;
 assert.equal(C.castFieldChange(g,0).tid,0);
 assert.match(C.castFieldChange(g,0).text,/중견수/);
 assert.deepEqual(Array.from(C.castRecordedField(g.pbp[0]).xy.CF),[-0,31]);
 assert.equal(C.castFieldChange(g,1),null);
 g.pbp[2][0]=1;g.pbp[2][23]=['ia=right',...five.slice(1)];
 assert.equal(C.castFieldChange(g,2).tid,1);
 assert.match(C.castFieldChange(g,2).text,/3루/);
 delete g.pbp[2][23];g.pbp[2][21]='dp+deep';
 assert.match(C.castFieldChange(g,2).text,/병살/);
 g.pbp[2][23]=['ia=right',0];assert.equal(C.castRecordedField(g.pbp[2]),null);
 g.pbp[0][23]=['sp=hold',...five.slice(1)];
 assert.doesNotMatch(C.castAlignmentNote(g,0).text,/주자/);
 g.pbp[0][5]=[10,0,0];g.pbp[1][23]=g.pbp[0][23];
 assert.match(C.castAlignmentNote(g,1).text,/견제/);
});
test('only the confirmed clincher, including a club with id zero and an archived season',()=>{
 const C=ui(),g=example();
 g.hs=1;g.kind='한국시리즈 5차전';
 C.G.ps={y:g.season,champ:0,runner:1,res:{ks:[0,1,4,1]},resD:{ks:g.day}};
 assert.equal(C.castTitleSeries(g).winner,0);
 assert.equal(C.castTitleSeries({...g,day:g.day-1}),null);
 assert.equal(C.castTitleSeries({...g,kind:'준플레이오프 5차전'}),null);
 C.G.ps.done=false;delete C.G.ps.champ;assert.equal(C.castTitleSeries(g),null);
 C.G.year++;C.G.ps=null;
 C.G.history=[{y:g.season,champ:0,ps:{ks:[0,1,4,1]}}];
 C.G.games=[g];assert.equal(C.castTitleSeries(g),null);
 for(let i=1;i<=3;i++)C.G.games.push({...g,day:g.day-i});
 assert.equal(C.castTitleSeries(g).winner,0);
 assert.equal(C.castTitleSeries(C.G.games[2]),null);
});
test('The new hitter-runner and a reloaded runner address the mound on all three bases',()=>{
 const {atBase,advanceBaseLook,greetBench}=loadModule('base-watch');
 const marks=[[0,0],[-19.3975,19.3975],[0,38.795],[19.3975,19.3975],[0,18.44]];
 const controls=marks.map(p=>[[],p]);
 const angle=(x,z)=>Math.atan2(x,z);
 const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
 for(const bag of [1,2,3]){
  const [x,z]=marks[bag],[px,pz]=marks[bag-1],[nx,nz]=marks[(bag+1)%4];
  const player=()=>({role:'batter',bat:{visible:true},faceYaw:0,root:{position:{x,z},rotation:{y:angle(x-px,z-pz)}}});
  const a=player(),p=angle(-x,18.44-z),n=angle(nx-x,nz-z);
  const look=()=>a.root.rotation.y+a.atBag.turn;
  const aligned=()=>{assert.ok(Math.abs(wrap(look()-p))<.00001);assert.deepEqual([a.atBag.x,a.atBag.z],[0,18.44]);};
  assert.ok(atBase(a,controls,{x:-42,z:78},0));
  assert.equal(a.atBag.bag,bag);assert.equal(a.faceYaw,null);assert.ok(!a.bat.visible);
  advanceBaseLook(a,674);assert.ok(Math.abs(wrap(look()-n))<.0001);
  advanceBaseLook(a,1400);aligned();assert.ok(!a.atBag.active);
  const b=player();b.role='runner';
  assert.ok(atBase(b,controls,null,0,true));assert.equal(a.root.rotation.y,b.root.rotation.y);
  for(const dugout of [-50,50]){
   greetBench(a,{x:dugout,z:10},1600);
   let prev=look(),peak=0;
   for(let t=1600;t<3050;t+=16){
    advanceBaseLook(a,t);peak=Math.max(a.atBag.hand,peak);
    assert.ok(Math.abs(wrap(look()-prev))<.26,'smooth, even at the ±π seam');prev=look();
   }
   assert.equal(peak,1);assert.equal(a.atBag.hand,0);aligned();
  }
  for(const other of [{role:'field'},{homeRun:true},{leaveAt:9000},{root:{position:{x:0,z:0}}}]){
   assert.equal(atBase(Object.assign(player(),other),controls,null,0),false);
  }
 }
});
test('defensive ribbons show only the recorded exchanges and stop at a missed throw',()=>{
 const {castFieldFinish:notice}=ui();
 const finish=(plan,o='OUT')=>{const row=[];row[3]=o;row[24]=plan;return notice(row);};
 assert.equal(finish(),null);
 assert.equal(finish({pos:'3B',triple:[2.14,3.07,4.33]}).code,'5-4-3');
 assert.equal(finish({pos:'SS',line:true,triple:[1.36,1.81,2.97]}).code,'6-3');
 assert.equal(finish({pos:'1B',pivot:'SS',firstTo:'P'},'DP').code,'3-6-1');
 assert.equal(finish({pos:'SS',step:2,pivot:'SS'},'DP').code,'6-3');
 assert.equal(finish({trap:['P','1B','SS','1B']}).code,'1-3-6-3');
 assert.equal(finish({trap:['P','1B','SS','1B'],error:'rundown'}).code,'1-3-E6');
 assert.equal(finish({trap:['C','SS','1B']}).title,'협살 아웃');
 assert.equal(finish({pos:'LF',relay:{via:'SS',to:'C',base:4,result:'out'}}).code,'7-6-2');
 assert.equal(finish({pos:'RF',relay:{to:'C',base:4,result:'safe'}}),null);
 assert.equal(finish({pos:'RF',relay:{to:'C',base:4,result:'hold'}}),null);
 assert.equal(finish({pos:'RF',relay:{to:'C',base:4,result:'out'}}).title,'홈 보살');
 assert.equal(finish({trap:['C','UNKNOWN']}),null);
});
test('A frame spanning the whole salute displays the hand and the dugout glance together, then resets',()=>{
 const {atBase,advanceBaseLook,greetBench}=loadModule('base-watch');
 const points=[[0,0],[-19.3975,19.3975],[0,38.795],[19.3975,19.3975],[0,18.44]];
 const runner={role:'batter',root:{position:{x:0,z:38.795},rotation:{y:0}}};
 assert.ok(atBase(runner,points.map(p=>[[],p]),null,0,true));
 runner.motion='runner_dugout_salute';
 runner.updatedAt=300;runner.returnAt=1450;
 assert.ok(greetBench(runner,{x:23.74,z:6.45},300));
 advanceBaseLook(runner,3400);
 assert.equal(runner.atBag.hand,1);
 assert.ok(runner.atBag.x>8);
 assert.equal(3400-runner.updatedAt,464);
 assert.equal(runner.returnAt-runner.updatedAt,1150);
 advanceBaseLook(runner,4570);
 assert.equal(runner.atBag.active,false);
 assert.equal(runner.atBag.hand,0);
 assert.deepEqual([runner.atBag.x,runner.atBag.z],[0,18.44]);
});
test('득점 장면이 많은 단일 경기에서도 9회 이후 한 점 차 이내의 이닝 종료 병살을 보여 준다',()=>{
 const ctx=ui();
 // The eight scores and the much larger swing at 8 already exhaust the
 // optional places. Only the late, close double play should force a cut.
 const make=(half,margin,outs=3)=>{
  const pbp=Array.from({length:8},(_,i)=>[i,100+i,200,'HR',0,[0,0,0],1,Math.ceil((i+1)/2),Math.floor((i+1)/2)]);
  pbp.push([15,108,200,'OUT',3,[0,0,0],0,4,4]);
  pbp.push([half,109,201,'DP',outs,[0,0,0],0,4+margin,4]);
  pbp.push([half+1,110,202,'HR',1,[0,0,0],3,4+margin,7]);
  return {home:0,away:1,day:2,pbp};
 };
 Object.assign(ctx,{
  castWinIdx:g=>g.pbp.length-1,cHlSegs:()=>({keep:new Set([8,9])}),
  cBefore:(g,k)=>{const x=g.pbp[k];return {sa:x[7]-(x[6]&&x[0]%2===0?1:0),sh:x[8]-(x[0]%2?x[6]:0),bases:k===8?[0,1,1]:[1,0,0]};},
  castScoreKind:(g,k)=>k===10?'끝내기':'',castOddsChange:(g,k)=>({from:15,to:k===8?98:k===4?65:16}),
  castMatchup:()=>({}),castNotable:()=>false
 });
 for(const [half,margin,outs,retain] of [[16,1,3,true],[17,-1,3,true],[20,0,3,true],[15,0,3,false],[20,2,3,false],[20,0,2,false]]){
  const g=make(half,margin,outs),saved=JSON.stringify(g);
  const cuts=ctx.castRecapEdit(g,false),week=ctx.castRecapEdit(g,true);
  assert.equal(cuts.keep.has(9),retain,JSON.stringify({half,margin,outs}));
  assert.deepEqual(Array.from(week.scenes,q=>q.s),[0,4,8,10],'multi-game recap should still rank the play');
  const indices=Array.from(cuts.scenes,q=>q.s);
  assert.deepEqual(indices,[0,1,2,3,4,5,6,7,8,...(retain?[9]:[]),10]);
  assert.equal(JSON.stringify(g),saved);
 }
});
