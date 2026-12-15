const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../src/engine/matches');
const src=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const copy=v=>JSON.parse(JSON.stringify(v));
const player=(id,spd=50,sty=[])=>({id,r:{spd},sty});
function game(){
 const c=vm.createContext({
   WORLD_BUILD:0,WORLD_WINTER:0,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),R:()=>{throw Error('Unexpected RNG');},
   playStyleHas:(p,k)=>!!p?.sty?.includes(k),playStylesOn:()=>true,playStyles:p=>p.sty,
   persV:(p,k)=>p.pers?.[k]??12,DEF0:50,DEF_SPLIT:false,ERRN:{},
   defAt:()=>50,rngV:()=>50,reaOff:()=>0,dpV:()=>50,errV:()=>50,trt:()=>0
 });
 for(const file of ['46b_bip','46c_bip_phys','46e_pitch_engine','09a_field_play','09_broadcast_context'])vm.runInContext(src(file),c,{filename:file});
 const engine=src('06_game');
 vm.runInContext(engine.slice(engine.indexOf('function gamePA('),engine.indexOf('const _sideMemo')),c);
 const field={order:['C','1B','2B','3B','SS','LF','CF','RF'].map((pos,i)=>({...player(i+2),pos})),cur:player(1)};
 field.posOf=Object.fromEntries(field.order.map(p=>[p.id,p.pos]));
 const count=(pos,stat)=>field.fd?.get(c.fielderAt(field,pos).id)?.[pos]?.[stat]??0;
 return {c,field,count};
}
test('A 5-4-3 needs three winning races in order. All three force outs count once and no run scores',()=>{
 const {c,field,count}=game();
 const b=player(10),bases=[player(11),player(12),player(13)];
 const k={pos:'3B',t:'GB',tp:1.1,rp:[-15.3,23.5],ct:6,arm:37};
 const plan=c.fdTriplePlay(field,k,b,bases,0);
 assert.ok(plan?.triple);
 const [a,t,u]=plan.triple;
 assert.ok(1.6<a&&a<t&&t<3.52&&t<u&&u<4.35);
 for(const outs of [1,2])assert.equal(c.fdTriplePlay(field,k,b,bases,outs),null);
 for(const change of [{tp:1.7},{rp:[-14,31]},{t:'LD'},{pos:'SS'},{ct:7},{ifh:1},{arm:22}])
  assert.equal(c.fdTriplePlay(field,{...k,...change},b,bases,0),null);
 assert.equal(c.fdTriplePlay(field,k,b,[null,bases[1],bases[2]],0),null);
 const moves=[{from:2,to:3,result:'out',id:12},{from:1,to:2,result:'out',id:11}];
 c.fdPA(field,'OUT',false,false,false,moves,{t:'GB',pos:'3B'},plan);
 assert.deepEqual(['3B','2B','1B'].map(pos=>[count(pos,'po'),count(pos,'a')]),[[1,1],[1,1],[1,0]]);
 assert.deepEqual(copy(c.earnedBasesStep(bases,{o:'OUT',b,triple:true,moves})),{base:[null,null,null],scored:[]});
 const row=[0,10,1,'OUT',3,[0,0,0],0,0,0];
 row[18]={triple:true,bipType:'GB',fielder:'3B'};row[14]=moves;
 const fact=c.gamePA(row);
 assert.ok(fact.triple&&fact.ab===1&&!fact.fc&&!fact.error&&!fact.bunt);
 c.WORLD_BUILD=1;assert.equal(c.fdTriplePlay(field,k,b,bases,0),null);
});
test('First base assignments come from the clock, including both directions of a toss and pitcher stepping on first',()=>{
 const {c,field,count}=game();
 const b=player(15,51);
 const check=(pos,pt,time,kind,to)=>{
  const k={pos,t:'GB',rp:pt,tp:time,arm:pos==='P'?30:37};
  const plan=c.fdFieldPlay(field,b,{pos,t:'GB',k},'OUT',false,false,false,[],[],0,false);
  assert.equal(plan.first.kind,kind);assert.equal(plan.first.to,to);
  assert.ok(plan.first.ms>0);
  const prev=count(to,'po'),a=count(pos,'a');
  c.fdPA(field,'OUT',false,false,false,[],{pos,t:'GB'},plan);
  assert.equal(count(to,'po'),prev+1);assert.equal(count(pos,'a'),a+(pos===to?0:1));
 };
 check('P',[0,18],1.65,'throw','1B');
 check('P',[9,18],2.7,'toss','1B');
 check('P',[10.7,19.5],2.7,'step','P');
 check('1B',[17,21],1.5,'step','1B');
 check('1B',[13,25],2.65,'toss','P');
 check('1B',[9,29],2.7,'throw','P');
});
test('An outfielder makes a direct throw or hits the cutoff. The chosen route sets throw time and assists',()=>{
 for(const strong of [false,true]){
  const {c,field,count}=game(),p=c.fielderAt(field,'LF');
  p.sty=strong?['arm','homeThrow']:[];
  const m={from:3,to:4,id:14,result:'out'};
  const k={pos:'LF',rp:[-30,65],t:'FB',arm:29,out:true,T:4.22,ct:1};
  const plan=c.fdFieldPlay(field,player(15),{k,t:k.t,pos:k.pos},'OUT',false,false,false,[m],[],1,true);
  assert.equal(plan.relay.base,4);assert.equal(plan.relay.tag,true);
  assert.equal(plan.relay.via,strong?undefined:'SS');
  assert.equal(plan.relay.to,'C');
  const d=Math.hypot(...k.rp);
  const time=c.fdThrowDelay(k,4,d,p);
  assert.ok(strong?time<.5:time===.7);
  c.fdPA(field,'OUT',false,false,false,[m],{pos:'LF',t:k.t},plan);
  assert.equal(count('C','po'),1);assert.equal(count('LF','a'),1);
  assert.equal(count('LF','po'),1);assert.equal(count('SS','a'),strong?0:1);
 }
});
test('A routine return to the infield does not borrow a maximum-effort throw from a tag play',()=>{
 const {c,field}=game(),rf=c.fielderAt(field,'RF');
 const k={pos:'RF',rp:[35.6,101.6],arm:30.56,tp:6.30,t:'LD'};
 const route=result=>c.fdOutfieldRoute(k,{base:2,result},false,false);
 const d=Math.hypot(k.rp[0],k.rp[1]-38.8);
 assert.equal(route('out').via,undefined);
 assert.equal(route('return').via,'2B');
 const bases=(runner,prior=false)=>c.bpExtra({...k},{arm:k.arm,q:rf},runner,()=>.5,()=>0,prior);
 // An ordinary runner reaches second on the relay. The ball would beat him on a direct throw.
 assert.equal(bases(player(77)),'2B');
 assert.equal(bases(player(77),true),'2B');
 assert.equal(bases(player(78,20)),'1B');
 assert.ok(c.fdThrowDelay(k,2,d,rf)<.25);
 assert.equal(c.fdThrowDelay(k,2,d,rf,false,'return'),.7);
 // The routine relay is still the reference during world generation
 // and on the selective path. Exercise the real mode selector in both.
 assert.equal(vm.runInContext('peOn()',c),true);
 c.WORLD_WINTER=1;
 assert.equal(vm.runInContext('peOn()',c),false);
 assert.equal(bases(player(77)),'2B');
 c.WORLD_WINTER=0;
 vm.runInContext('PITCH_ENGINE=0',c);
 assert.equal(vm.runInContext('peOn()',c),false);
 assert.equal(bases(player(77)),'2B');
 assert.equal(bases(player(78,20)),'1B');
});
test('An outfield hold does not invent an assist, an out, or an advance',()=>{
 const {c,field,count}=game(),k={pos:'RF',rp:[35,70],arm:30,t:'GB'},L={pos:'RF',k};
 const plan=c.fdFieldPlay(field,player(11),L,'1B',false,false,false,[],[{id:12,from:1,to:3}],0,false);
 assert.equal(plan.relay.result,'hold');assert.equal(plan.relay.via,'2B');
 c.fdPA(field,'1B',false,false,false,[],L,plan);
 assert.equal(count('RF','a'),0);assert.equal(count('3B','po'),0);
});
test('Rundown arms, last tagger and pickoff are credited once, including a return throw',()=>{
 for(const pick of [false,true])for(const m of [.9,.993]){
  const {c,field,count}=game(),r=player(14,55);
  assert.equal(c.fdRundown(field,r,2,.02,pick),null);
  assert.equal(c.fdRundown(field,r,4,m,pick),null);
  const plan=c.fdRundown(field,r,2,m,pick);
  assert.equal(plan.trap[0],pick?'P':'C');
  assert.equal(plan.trap.length,m>.95?4:3);
  if(!pick)c.fdCS(field,2,plan);else c.fdTrapOut(field,plan);
  assert.equal(count(plan.trap.at(-1),'po'),1);
  for(const pos of new Set(plan.trap.slice(0,-1)))assert.equal(count(pos,'a'),1);
  assert.equal(count('C','cs'),pick?0:1);
 }
});
test('A replay saves coarse physical cues rather than private personality data',()=>{
 const {c}=game(),p=player(1,60,['upper','headfirst','run','dive']);
 p.pers={temp:17,amb:15,pro:10};
 const first=c.broadcastMotion(p);
 p.sty=['level','slide'];p.pers={temp:8,amb:10,pro:19};
 const next=c.broadcastMotion(p);
 assert.deepEqual(copy(first),{tempo:1,flair:1,bat:1,slide:1,break:1,reach:1});
 assert.deepEqual(copy(next),{tempo:-1,flair:-1,bat:-1,slide:-1});
});
test('Coverage starts at the shifted fielders and never sends two players to the same base',async()=>{
 const {fieldSupport,supportPoint,fieldMetres}=await import('../../src/core/index.mjs');
 const start={P:[0,18.44],C:[0,-1.4],'1B':[-17,29],'2B':[-12,39],SS:[8,37],'3B':[18,28],LF:[42,74],RF:[-42,74],CF:[0,95]};
 const base={start,ball:[-2,18],primary:'P',target:1,reserve:['1B'],bags:[1],ms:1600};
 const charge=fieldSupport(base);
 assert.equal(charge.filter(x=>x.role==='charge').length,1);
 assert.equal(charge.filter(x=>x.role==='second').length,1);
 assert.equal(charge.find(x=>x.role==='charge').pos,'SS');
 const shifted=fieldSupport({...base,start:{...start,'2B':[-4,32],SS:[15,42]}});
 assert.equal(shifted.find(x=>x.role==='charge').pos,'2B');
 const dp=fieldSupport({...base,primary:'3B',ball:[18,22],target:3,reserve:['1B','2B'],bags:[1,2]});
 assert.ok(dp.some(x=>x.role==='backupSecond'&&x.pos==='SS'));
 assert.ok(!dp.some(x=>x.role==='second'||x.pos==='1B'||x.pos==='2B'));
 for(const pos of [charge,shifted,dp])assert.equal(pos.length,new Set(pos.map(x=>x.pos)).size);
 for(const z of [37,38.9,40,43.9,44.89,55])assert.deepEqual(fieldMetres(supportPoint(-12,z)),[-12,z]);
});
test('High outfield fly has one trailing backup and one shading outfielder, within his speed budget',async()=>{
 const {fieldSupport}=await import('../../src/core/index.mjs');
 const ball=[-26,83],start={LF:[42,74],RF:[-42,74],CF:[0,95],SS:[12,39],'2B':[-12,39],P:[0,18.44]};
 const jobs=fieldSupport({start,primary:'RF',ball,air:true,ms:4200,target:4,reserve:['2B','C']});
 const backup=jobs.filter(x=>x.role==='backup');
 assert.equal(backup.length,1);assert.equal(backup[0].pos,'CF');
 assert.ok(backup[0].goal[1]>ball[1]+4);
 assert.equal(jobs.find(x=>x.role==='shade').pos,'LF');
 for(const j of jobs){
  const d=Math.hypot(j.pt[0]-start[j.pos][0],j.pt[1]-start[j.pos][1]);
  assert.ok(d<=j.ms/1000*8.36+.02);
 }
});
test('A first baseman in the hole sends it 3-6-1. Near the bag he comes back himself for 3-6-3',()=>{
 for(const [rp,to] of [[[8.9,30],'P'],[[19.4,20.3],'1B']]){
   const {c,field,count}=game();
   const k={pos:'1B',t:'GB',rp,tp:1.46,arm:37,ct:6};
   const L={pos:k.pos,t:k.t,k};
   const play=c.fdFieldPlay(field,player(10),L,'OUT',true,false,false,[],[],0,false);
   assert.equal(play.firstTo||'1B',to);
   assert.equal(play.pivot,'SS');
   assert.ok(play.end>play.turn&&play.turn>1460);
   c.fdPA(field,'OUT',true,false,false,[],L,play);
   assert.equal(count('SS','po'),1);assert.equal(count('SS','a'),1);
   assert.equal(count('1B','a'),1);assert.equal(count('1B','po'),+(to==='1B'));
   assert.equal(count('P','po'),+(to==='P'));
 }
});
test('A separate tag and a force are scored for the actual two receivers',()=>{
 for(const [pos,base,from,before] of [['SS',4,3,true],['2B',3,2,false],['3B',3,2,true]]){
   const {c,field,count}=game();
   const k={pos,t:'GB',rp:[0,31],tp:1.8,arm:36,ct:6};
   const L={pos,t:k.t,k},moves=[{from,to:base,result:'out',id:14}];
   const play=c.fdFieldPlay(field,player(10),L,'OUT',false,false,false,moves,[],0,false);
   const target=base===4?'C':'3B';
   assert.equal(play.extra.to,target);assert.equal(play.extra.before,before);
   c.fdPA(field,'OUT',false,false,false,moves,L,play);
   assert.equal(count(target,'po'),1);assert.equal(count('1B','po'),1);
   assert.equal(count(target,'a'),+before);assert.equal(count('1B','a'),+!before);
   assert.equal([...field.fd.values()].flatMap(Object.values).reduce((a,q)=>a+q.po,0),2);
 }
});
test('The ground-ball clock includes the look-back and preserves both handoffs on the turn',async()=>{
 const {groundClock}=await import('../../src/core/play-timing.mjs');
 const ph=[80,-31,27,26,9,18,1,6,0,18,1,6,0];
 const play={first:{kind:'toss',to:'1B',ms:965,look:250}};
 const clock=groundClock(ph,play);
 assert.equal(clock.pickup+clock.flight,2600);
 assert.equal(clock.first,3815);
 assert.equal(clock.runner,4415);
 const dp=groundClock(ph,{turn:3342,end:4370});
 assert.equal(dp.turn,3342);assert.equal(dp.end,4370);
 const triple=[2.14,3.07,4.33];
 assert.equal(groundClock(ph,{triple,batterMs:4342}).runner,4342);
 assert.ok(groundClock(ph,{triple}).runner>4330);
 assert.ok(groundClock(ph,{triple,batterMs:4100}).runner>4330);
 assert.equal(groundClock(null,play),null);assert.equal(groundClock(ph,null),null);
 const fly=ph.slice();fly[7]=2;assert.equal(groundClock(fly,play),null);
});
test('The go-ahead run on a wild pitch or passed ball never credits the next hitter',()=>{
 const engine=src('06_game'),c=vm.createContext({PRE_B:['hr']});
 vm.runInContext(engine.slice(engine.indexOf('function pgSum('),engine.indexOf('function keepGame(')),c);
 const pa=(a,h,id=22)=>[0,id,5,'1B',0,[],1,a,h];
 for(const tag of ['WP','PB']){
   const run=[1,'SB',33,0,[0,0,0],tag,[1,2]];
   const g={hs:3,as:1,pbp:[pa(0,1),pa(1,1),run,pa(1,3,34)]};
   assert.equal(c.pgSum(g,false).gw,null);
   g.as=3;g.hs=4;g.pbp.push(pa(3,3),pa(3,4,44));
   assert.deepEqual(copy(c.pgSum(g,false).gw),[0,44,'1B',5]);
   assert.deepEqual(copy(c.pgSum({as:0,hs:2,pbp:[pa(0,1),run]},false).gw),[0,22,'1B',0]);
 }
});
test('A short double play feed is a toss, a long one is thrown and a solo force stays on foot',()=>{
 const {c,field}=game(),pt=c=>vm.runInContext('BASE_XY[2]',c);
 const at=d=>c.fdPivotRoute(field,{pos:'SS',rp:[pt(c)[0]-d,pt(c)[1]],tp:1.1},true);
 assert.equal(at(4).step,2);assert.equal(at(4).toss,undefined);
 assert.equal(at(8).toss,true);assert.equal(at(20).toss,undefined);
});
test('A low liner can catch both middle runners off their bags without a force',()=>{
 for(const pos of ['SS','2B']){
   const {c,field,count}=game(),base=[player(41),player(42),null];
   const k={pos,t:'LD',ct:1,arm:37,tp:1.55,rp:[pos==='SS'?-1.1:1.1,38.5],la:11};
   const plan=c.fdLineTriple(k,base,0);
   assert.ok(plan?.line&&plan.triple.length===3);
   const [catchAt,step,first]=plan.triple;
   assert.ok(catchAt<step&&step<first&&first<catchAt+plan.back[0]/1000);
   c.fdPA(field,'OUT',false,false,false,[],{pos,t:'LD',k},plan);
   assert.equal(count(pos,'po'),2);assert.equal(count(pos,'a'),1);
   assert.equal(count('1B','po'),1);
   for(const change of [{la:32},{t:'GB'},{ct:3},{pos:'3B'},{arm:12},{rp:[-11,36]}])
     assert.equal(c.fdLineTriple({...k,...change},base,0),null);
   assert.equal(c.fdLineTriple(k,base,1),null);
   assert.equal(c.fdLineTriple(k,[base[0],null,base[1]],0),null);
   c.WORLD_BUILD=1;
   assert.equal(c.fdLineTriple(k,base,0),null);
 }
});
test('Manager pickoffs use the same rundown and fielding credits at first and second',()=>{
 for(const n of [1,2])for(const result of ['ordinary','tag','error','wild']){
   const {c,field,count}=game(),r=player(14,50);
   const text=src('06m_mgr_mode');
   c.holdOf=()=>50;
   vm.runInContext(text.slice(text.indexOf('function mgPickoff('),text.indexOf('/* the step at the top of the PA')),c);
   const base=[null,null,null],pO=n===1?.03:.018;
   base[n-1]=r;
   field.box=new Map([[1,{outs:0}]]);
   const x={fs:field,base,outs:0,pbp:[],half:0,ev:[],runnerRefs:new Map([[r.id,{}]]),earnedPlay(v){x.out=v;},
     calAdv(tag,moves,pos,play){x.advance={tag,moves,pos,play};}};
   const u={ordinary:pO*.21,tag:pO*.87,error:pO+.012*.87,wild:pO+.012*.31}[result];
   c.mgPickoff({R:()=>u},x);
   const back=n===1?'1B':'SS',front=n===1?'SS':'3B';
   if(result==='ordinary'||result==='tag'){
     assert.equal(x.outs,1);assert.equal(x.out.o,'CS');assert.equal(field.box.get(1).outs,1);
     assert.equal(count('P','pko'),1);assert.equal(count('P','a'),1);
     if(result==='tag'){
       assert.deepEqual(copy(x.pbp[0][24].trap),['P',back,front]);
       assert.equal(count(back,'a'),1);assert.equal(count(front,'po'),1);
     }else{assert.equal(x.pbp[0][24],undefined);assert.equal(count(back,'po'),1);}
   }else{
     assert.equal(x.outs,0);assert.equal(field.box.get(1).outs,0);
     assert.equal(x.advance.tag,'PKE');assert.deepEqual(copy(x.advance.moves),[[n-1,n]]);
     assert.equal(x.advance.pos,result==='error'?back:'P');
     if(result==='error')assert.equal(x.advance.play.error,'rundown');
     else assert.equal(x.advance.play,null);
   }
 }
});
test('a steal to second has one covering defender in the fielding ledger, replay and rundown',()=>{
 for(const [bt,th,pos] of [['우','우','2B'],['좌','우','SS'],['양','좌','2B'],['양','우','SS']]){
  const {c,field,count}=game();field.cur.th=th;
  const cover=c.fdStealCover(field,{bt}),r=player(155,52);
  assert.equal(cover,pos);
  c.fdCS(field,2,null,cover);
  assert.equal(count(pos,'po'),1);assert.equal(count('C','a'),1);
  assert.equal(count(pos==='SS'?'2B':'SS','po'),0);
  const caught=c.fdStealRow(0,'CS',r.id,2,[null,null,null],cover);
  assert.equal(caught[24].cover,pos);
  assert.equal(c.fdStealRow(1,'SB',r.id,1,[null,r,null],cover)[24].cover,pos);
  const plan=c.fdRundown(field,r,2,.999,false,cover);
  assert.deepEqual(copy(plan.trap),['C',pos,'1B',pos]);
  assert.equal(c.fdStealRow(1,'CS',r.id,1,[null,null,null],cover,plan)[24].trap[1],pos);
  c.WORLD_BUILD=1;assert.equal(c.fdStealCover(field,{bt}),'SS');
  assert.equal(c.fdStealRow(0,'CS',r.id,1,[null,null,null],cover).length,5);
 }
});
test('A cutoff ahead of a runner can start a rundown only with a clear path back to second',()=>{
 for(const [pos,via,back,tag] of [['LF',null,'2B',false],['RF','2B','SS',false],['LF','SS','2B',true],['RF',null,'SS',true]]){
  const {c,field,count}=game();
  const o=tag?'OUT':'1B',from=tag?2:1,b=player(73);
  const k={pos,t:tag?'FB':'LD',arm:28,rp:via?[pos==='LF'?-25:36,113]:[-2,44]};
  const L={k,pos,t:k.t,rn:[[from,3,-11]]},move={id:18,from,to:3,result:'out'},bases=[tag?null:b,null,null];
  const make=()=>c.fdFieldPlay(field,b,L,o,false,false,false,[move],[],0,false,bases);
  const plan=make(),path=[pos,via,'3B',back].filter(Boolean);
  assert.deepEqual(copy(plan.relay.trap),path);
  assert.equal(plan.relay.gap,11);
  c.fdPA(field,o,false,false,false,[move],L,plan);
  assert.equal(count(back,'po'),1);
  assert.equal(count('3B','po'),0);
  assert.equal(count(pos,'po'),tag?1:0);
  for(const p of path.slice(0,-1))assert.equal(count(p,'a'),1);
  for(const i of [1,2]){bases[i]=b;assert.equal(make().relay.trap,undefined);bases[i]=null;}
  for(const margin of [-10,4,null]){L.rn[0][2]=margin;assert.equal(make().relay.trap,undefined);}
  L.rn[0][2]=-19;move.result='safe';assert.equal(make().relay.trap,undefined);
  c.WORLD_BUILD=1;assert.equal(make(),null);
 }
});
