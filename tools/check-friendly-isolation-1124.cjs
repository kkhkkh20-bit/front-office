/* Friendly-only isolation. This test runs the real game engine, not synthetic results. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),engine=require('./build.cjs').build({root,write:false}).engine;
const suite=String.raw`
const checks=[],evidence=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);},json=x=>JSON.stringify(x);
DEMO.on=false;withRng(11242551,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
const original=G,entries=[cupEntryNow({tid:G.user,name:'친선 격리 우리'}),cupEntryNow({tid:0,name:'친선 격리 상대'})],decks=json(entries),career=json(G);
const snapshot=()=>({G,career:json(G),source:FO_RNG,rules:LRULE,park:PARK,day:SIMDAY,home:HOME_ADV,clutch:CLUTCH,bip:LBIP,rsp:RSP0,minSal:MIN_SAL,spoiler:SPOIL_SNAP,official:LADDER_WORLD,ros:_rosM,view:_rdM});
const unchanged=(s,label)=>check(G===s.G&&json(G)===s.career&&FO_RNG===s.source&&LRULE===s.rules&&PARK===s.park&&SIMDAY===s.day&&HOME_ADV===s.home&&CLUTCH===s.clutch&&LBIP===s.bip&&RSP0===s.rsp&&MIN_SAL===s.minSal&&SPOIL_SNAP===s.spoiler&&LADDER_WORLD===s.official&&_rosM===s.ros&&_rdM===s.view,label);
let draws=0;const realSource=FO_RNG,source=FrontOfficeCore.createSeededRandom(11242552);FO_RNG=()=>{draws++;return source();};
try{
  UL_EX_WORLD=null;LADDER_WORLD=null;const before=snapshot(),cold=ulExhibit(...entries,{seed:42});
  check(cold.ok&&cold.keys.length===3&&cold.seed===42,'cold friendly runs three real games with replay seed');
  check(draws===0,'cold setup and games consume zero main-source draws');unchanged(before,'cold friendly restores career world, RNG source, globals and official cache');
  const world=UL_EX_WORLD,warm=ulExhibit(...entries,{seed:42});
  check(json(cold)===json(warm)&&UL_EX_WORLD===world,'cold/warm replay has identical complete logs, boxes, lines, tags and MVPs');
  check(json(entries)===decks,'friendly does not modify either authorized deck snapshot');
  const official={key:'official-isolation-sentinel',json:'not a friendly world'};LADDER_WORLD=official;
  const sentinel=snapshot(),same=ulExhibit(...entries,{seed:42});
  check(json(same)===json(cold)&&LADDER_WORLD===official,'existing official cache is neither read nor replaced');unchanged(sentinel,'official-cache friendly restores complete context');
  UL_EX_WORLD=null;const coldAgain=ulExhibit(...entries,{seed:42});
  check(json(coldAgain)===json(cold),'evicted friendly cache reconstructs the same match without using official cache');
  check(draws===0,'warm and rebuilt friendly worlds leave main source untouched');
  const seedResults=[];for(const seed of [0,1,7,0xffffffff]){const out=ulExhibit(...entries,{seed});check(out.ok&&out.keys.length===3&&out.seed===seed,'32-bit seed '+seed+' runs actual games');seedResults.push(json(out));}
  check(new Set(seedResults).size===seedResults.length,'different private seeds produce different real match reports');
  const bad=snapshot();check(!ulExhibit(null,entries[1],{seed:1}).ok&&!ulExhibit(entries[0],entries[0],{seed:1}).ok,'missing and identical decks are rejected');
  for(const seed of [-1,0x100000000,1.5,NaN,'42'])check(!ulExhibit(...entries,{seed}).ok,'invalid replay seed rejected '+seed);
  const invalid=JSON.parse(decks);invalid[0].ln.pop();check(!ulExhibit(...invalid,{seed:1}).ok,'invalid eight-player lineup cannot run a friendly');unchanged(bad,'invalid requests leave career, RNG, globals and official cache unchanged');
  check(draws===0,'invalid requests consume zero main-source draws');
  const future={year:G.year,cal:G.cal,day:G.day,minSal:MIN_SAL,rsp:RSP0};
  try{G.year=2028;G.cal=withRng(112428,()=>buildCalendar(2028));G.day=G.cal.open+11;syncMinSal();RSP0=true;UL_EX_WORLD=null;const later=snapshot(),lateCold=ulExhibit(...entries,{seed:42});
    check(MIN_SAL===33&&RSP0===true,'cold friendly preserves a later-year minimum salary and active PA tendency');unchanged(later,'2028 cold friendly restores career context');
    const lateWarm=ulExhibit(...entries,{seed:42});check(json(lateCold)===json(cold)&&json(lateWarm)===json(cold),'private2026 world is identical from2028 career on cold and warm paths');unchanged(later,'2028 warm friendly restores career context');
  }finally{G.year=future.year;G.cal=future.cal;G.day=future.day;MIN_SAL=future.minSal;RSP0=future.rsp;}
  const nativeSeed=ulSeed32;try{ulSeed32=()=>123456;const auto=ulExhibit(...entries);check(auto.ok&&auto.seed===123456&&json(auto)===json(ulExhibit(...entries,{seed:123456})),'existing two-argument UI call uses device seed and can be replayed');}finally{ulSeed32=nativeSeed;}
  const keep={rules:LRULE,park:PARK,day:SIMDAY,home:HOME_ADV,clutch:CLUTCH,bip:LBIP,rsp:RSP0,minSal:MIN_SAL,spoiler:SPOIL_SNAP};
  LRULE={ball:.93,zone:1};PARK=9;SIMDAY=123;HOME_ADV=.7;CLUTCH=.8;LBIP={t:'GB',pos:'SS',marker:1};RSP0=true;MIN_SAL=33;SPOIL_SNAP={marker:2};
  viewMemoOn();playersOf(G.user);const memo=snapshot();
  try{const active=ulExhibit(...entries,{seed:42});check(json(active)===json(cold),'active career roster/view memo cannot contaminate friendly sides');unchanged(memo,'active career memo references and nondefault match globals are restored');check(playersOf(G.user).every(p=>p.team===G.user),'career roster memo still contains career players after friendly');
    const game=simGame,boom=new Error('intentional friendly game failure');try{simGame=()=>{LRULE={ball:7};PARK=1;SIMDAY=888;HOME_ADV=9;CLUTCH=1;LBIP={marker:'failed'};RSP0=false;MIN_SAL=999;throw boom;};let caught;try{ulExhibit(...entries,{seed:77});}catch(e){caught=e;}check(caught===boom,'real game exception is propagated without a fabricated result');unchanged(memo,'game exception restores career/RNG/globals/active memos and official cache');}finally{simGame=game;}
    const build=ladderWorldBuild;try{UL_EX_WORLD=null;ladderWorldBuild=()=>ladderSwap(null,()=>{G={temporary:1};LRULE={ball:8};CLUTCH=.9;LBIP={marker:'setup'};RSP0=false;MIN_SAL=888;R();throw boom;});let caught;try{ulExhibit(...entries,{seed:77});}catch(e){caught=e;}check(caught===boom&&UL_EX_WORLD===null,'failed private setup publishes no partial friendly cache');unchanged(memo,'setup exception restores career/RNG/globals/active memos and official cache');}finally{ladderWorldBuild=build;}
  }finally{viewMemoOff();LRULE=keep.rules;PARK=keep.park;SIMDAY=keep.day;HOME_ADV=keep.home;CLUTCH=keep.clutch;LBIP=keep.bip;RSP0=keep.rsp;MIN_SAL=keep.minSal;SPOIL_SNAP=keep.spoiler;}
  check(draws===0,'all successful, rejected and thrown friendlies leave main source untouched');
  evidence.push({phase:'friendly',mainSourceDraws:draws,seeds:seedResults.length,coldWarmIdentical:true,careerUnchanged:career===json(G)});
}finally{FO_RNG=realSource;}
// The same actual career games must have identical results and draw stream when friendlies intervene.
const careerBranch=interleave=>{G=JSON.parse(career);worldReset();UL_EX_WORLD=null;LADDER_WORLD=null;const random=FrontOfficeCore.createSeededRandom(11242553),source0=FO_RNG,values=[];FO_RNG=()=>{const x=random();values.push(x);return x;};
  try{const day=G.day,first=simGame(day,6,0,false,{pitchRecords:true,bipLog:true});applyGame(day,6,0,first,false);const at=values.length;
    if(interleave){const hold=snapshot(),a=ulExhibit(...entries,{seed:42});check(a.ok,'friendly completes between two native career games');unchanged(hold,'interleaved friendly restores in-progress career state');check(values.length===at,'interleaved cold friendly consumes zero career draws');const b=ulExhibit(...entries,{seed:7});check(b.ok&&values.length===at,'interleaved warm friendly consumes zero career draws');}
    const second=simGame(day+1,0,6,false,{pitchRecords:true,bipLog:true});applyGame(day+1,0,6,second,false);
    return {games:json([first,second]),world:json(G),values};
  }finally{FO_RNG=source0;}};
const control=careerBranch(false),interleaved=careerBranch(true);
check(control.games===interleaved.games,'native career scores, boxes, PBP, pitch records and fielding remain identical with intervening friendlies');
check(control.world===interleaved.world,'native career postgame history, fatigue, injury and records remain identical');
check(json(control.values)===json(interleaved.values),'native career main RNG values and exact draw count remain identical');
evidence.push({phase:'career-interleave',mainSourceDraws:control.values.length,fullGameAndCareerEqual:true});
// Friendly replay does not need a loaded career and remains deterministic across a fresh private cache.
G=null;worldReset();LADDER_WORLD={key:'logged-out-official',json:'sentinel'};UL_EX_WORLD=null;const loggedOut=snapshot(),a=ulExhibit(...entries,{seed:42}),b=ulExhibit(...entries,{seed:42});
check(a.ok&&json(a)===json(b),'logged-out cold and warm friendly replays are identical');unchanged(loggedOut,'logged-out friendly preserves null career and official cache');
G=original;worldReset();return {checks,evidence};`;
try{const result=new Function(engine+suite)();for(const label of result.checks)console.log('PASS '+label);console.log(JSON.stringify({ok:true,total:result.checks.length,evidence:result.evidence}));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(result,null,2));assert.ok(result.checks.length>=30);}catch(e){console.error(e.stack);process.exitCode=1;}
