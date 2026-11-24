/* Real canonical-engine sessions: private resumes, replay, legal commands and immutable inputs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),engine=require('./build.cjs').build({root,write:false}).engine;
const suite=String.raw`
const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
const json=x=>JSON.stringify(x,(k,v)=>v instanceof Map?{map:[...v]}:v instanceof Set?{set:[...v]}:v);
DEMO.on=false;withRng(11243001,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
const entries=[cupEntryNow({tid:6,name:'친선 감독 우리'}),cupEntryNow({tid:0,name:'친선 감독 상대'})],input=json(entries),career=JSON.stringify(G);
const priorSource=FO_RNG,random=FrontOfficeCore.createSeededRandom(11243002);let mainDraws=0;FO_RNG=()=>{mainDraws++;return random();};
const context=()=>({game:G,json:JSON.stringify(G),rng:FO_RNG,rules:LRULE,park:PARK,day:SIMDAY,home:HOME_ADV,clutch:CLUTCH,bip:LBIP,rsp:RSP0,min:MIN_SAL,spoiler:SPOIL_SNAP,ros:_rosM,view:_rdM,official:LADDER_WORLD,draws:mainDraws});
const unchanged=(c,label)=>check(G===c.game&&JSON.stringify(G)===c.json&&FO_RNG===c.rng&&LRULE===c.rules&&PARK===c.park&&SIMDAY===c.day&&HOME_ADV===c.home&&CLUTCH===c.clutch&&LBIP===c.bip&&RSP0===c.rsp&&MIN_SAL===c.min&&SPOIL_SNAP===c.spoiler&&_rosM===c.ros&&_rdM===c.view&&LADDER_WORLD===c.official&&mainDraws===c.draws,label);
const native=(seed,home,extra={})=>ulExContext(0,world=>ladderSwap(JSON.parse(world),()=>{
 const E=entries.map(ulManagerEntry),options=ulManagerOptions({seed,home,...extra}),A=ulManagerPregame(E[0],options),B=E[1];
 const ka=cupIdBase(E[0]),kb=cupIdBase(E[1],ka),CA=cupInstall(0,A,ka),CB=cupInstall(1,B,kb),H=home?CA:CB,W=home?CB:CA;
 const rng=FrontOfficeCore.createSeededRandom(rngHash('ul-manager-match',UL_MANAGER_V,seed,...E.map(e=>e.h))),old=FO_RNG;let draws=0,hash=0;FO_RNG=()=>{const v=rng();draws++;hash=rngHash(hash,v);return v;};HOME_ADV=0;CLUTCH=0;LBIP=null;RSP0=false;
 try{const g=simGame(G.day,H.tid,W.tid,false,{sides:{h:ladderSide(H,G.day),a:ladderSide(W,G.day)},pitchRecords:true,bipLog:true});return {game:json(g),world:JSON.stringify(G),draws,hash};}finally{FO_RNG=old;}
}));
const raw=s=>UL_MANAGER_SESSIONS.get(s),count=f=>(f.pbp||[]).filter(p=>typeof p[1]==='number').length;
try{
 G.year=2028;G.cal=withRng(11243028,()=>buildCalendar(2028));G.day=G.cal.open+10;syncMinSal();LRULE={ball:.91,zone:2};PARK=8;SIMDAY=888;HOME_ADV=.71;CLUTCH=.61;LBIP={test:1};RSP0=true;SPOIL_SNAP={test:2};LADDER_WORLD={key:'official-sentinel',json:'unused'};viewMemoOn();playersOf(6);
 const careerBefore=context(),started=ulManagerStart(...entries,{seed:77,home:true});
 check(started.ok&&started.frame.kind==='decision'&&!started.done&&started.cursor===1,'start pauses at the first actual decision');unchanged(careerBefore,'start restores future career globals, active memos, official cache and main RNG');
 check(!started.result&&!raw(started.session).game&&started.frame.pbp.length===0,'start does not precompute or expose a future outcome');
 check(started.roster.ok&&started.roster.controlled==='h'&&started.roster.sides.h.players.every(p=>p.originalId&&p.id!==p.originalId),'authorized roster supplies private command IDs and original pregame IDs');
 check(json(entries)===input,'start leaves both original deck snapshots immutable');
 const first=ulManagerCopy(started.frame),rawBeforeUi=json(raw(started.session).frame);started.frame.score.h=999;started.frame.pbp.push(['UI-only']);started.roster.sides.h.players[0].name='UI-only';
 // The full canonical frame now has both clubs' tactics; the public frame intentionally masks rival commands.
 check(json(raw(started.session).frame)===rawBeforeUi&&json(ulManagerView(raw(started.session)).frame)===json(first)&&ulManagerRoster(started.session).sides.h.players[0].name!=='UI-only','UI edits to returned frame/roster cannot mutate live session');
 const expected=native(77,true),s=raw(started.session);check(s.draws<expected.draws,'paused start consumes only setup/past draws');
 let out=ulManagerAdvance(started.session,{to:'pa',cursor:started.cursor});
 check(out.ok&&(count(out.frame)===1||out.frame.kind==='half-end'),'one-PA advancement resolves a real batter PA or inning end');unchanged(careerBefore,'one-PA resume restores career state before returning');
 for(let i=0;i<6&&!out.done;i++)out=ulManagerAdvance(started.session,{to:'pa',cursor:out.cursor});
 const saved=ulManagerSave(started.session);check(saved.ok&&saved.spec.log.length===7&&!saved.spec.done,'pause saves accepted progress to the current boundary');
 check(saved.spec.engine===FO_ENGINE_HASH&&/^[a-f0-9]{64}$/.test(saved.spec.engine)&&saved.spec.inputHash.length===2,'save pins full engine fingerprint and both immutable deck hashes');
 check(!('worldState' in saved.spec)&&!('G' in saved.spec)&&!('players' in saved.spec)&&!('steps' in saved.spec)&&!('result' in saved.spec)&&!JSON.stringify(saved.spec).includes('history'),'save contains replay inputs rather than career/private world or future result');
 const immutable=JSON.stringify(saved.spec),checkpointFrame=json(out.frame);saved.spec.entries[0].P[0].name='edited export';
 check(ulManagerSave(started.session).spec.entries[0].P[0].name!=='edited export','mutating exported save cannot mutate session snapshot');const spec=JSON.parse(immutable);
 const done=ulManagerAdvance(started.session,{to:'end'});check(done.ok&&done.done&&done.result.log&&done.result.stats,'delegate-to-end returns native completed cup box and broadcast');
 check(json(s.game)===expected.game&&JSON.stringify(s.world)===expected.world,'no-action session full game and private world equal native automatic engine');
 check(s.draws===expected.draws&&s.randomHash===expected.hash,'no-action session uses identical private RNG stream/count');unchanged(careerBefore,'completed game leaves career and main RNG untouched');
 const afterDone=JSON.stringify(ulManagerSave(started.session));const again=ulManagerAdvance(started.session,{to:'end'});
 check(again.ok&&again.done&&JSON.stringify(ulManagerSave(started.session))===afterDone,'completed advance is idempotent without extra log/draws');
 // A real career game may occur while the friendly is paused. Replaying never rewinds that career.
 viewMemoOff();const game=simGame(G.day,6,0,false,{pitchRecords:true,bipLog:true});applyGame(G.day,6,0,game,false);const afterCareer=context();UL_EX_WORLD=null;
 const restored=ulManagerRestore(spec);check(restored.ok&&!restored.done&&json(restored.frame)===checkpointFrame&&restored.cursor===spec.cursor,'JSON reload reconstructs the exact saved boundary from a cold private cache: '+(restored.code||'frame match'));unchanged(afterCareer,'restore/replay preserves an intervening real career game and its RNG position');
 const resumed=ulManagerAdvance(restored.session,{to:'end'}),r=raw(restored.session);check(resumed.ok&&resumed.done&&json(r.game)===expected.game&&r.randomHash===expected.hash&&r.draws===expected.draws,'restored continuation equals uninterrupted final game and RNG');unchanged(afterCareer,'resumed final result cannot overwrite intervening career records');
 // Multiple private live generators may be paused/resumed alternately.
 for(const [seed,home] of [[0,false],[0xffffffff,true],[19,false]]){
   const baseline=native(seed,home),a=ulManagerStart(...entries,{seed,home}),b=ulManagerStart(...entries,{seed:(seed^0x1234)>>>0,home:!home});check(a.ok&&b.ok,'independent sessions start '+seed);
   let state=a;for(let i=0;i<5&&!state.done;i++){state=ulManagerAdvance(a.session,{to:i%2?'half':'pa'});const other=ulManagerAdvance(b.session,{to:'pa'});check(other.ok,'second session advances independently '+seed);}
   const final=ulManagerAdvance(a.session,{to:'end'}),record=raw(a.session);check(final.ok&&final.done&&json(record.game)===baseline.game&&record.randomHash===baseline.hash&&record.draws===baseline.draws,'interleaved PA/half/delegation equals native engine '+seed);
 }
 const active=ulManagerStart(...entries,{seed:21,home:true}),activeRecord=raw(active.session),beforeBad=JSON.stringify(ulManagerSave(active.session)),badContext=context();
 for(const options of [{to:'bad'},{to:'pa',extra:1},{to:'pa',cursor:0},{to:'command'},{to:'pa',command:false},{to:'pa',command:0},{to:'pa',command:'pitch'},{to:'pa',command:{}},{to:'pa',command:{type:'pitch',id:String(active.frame.actions.pitch[0])}},{to:'pa',command:{type:'unknown',id:1}},{to:'pa',command:{type:'constructor'}},{to:'pa',command:{type:'toString'}},{to:'command',command:{type:'pitch',id:active.frame.pitcher}},{to:'command',command:{type:'pitch',id:active.frame.actions.pitch[0],extra:1}}])check(!ulManagerAdvance(active.session,options).ok,'invalid/stale command rejected '+JSON.stringify(options));
 check(JSON.stringify(ulManagerSave(active.session))===beforeBad,'rejected commands change no log/cursor/frame/digest/RNG');unchanged(badContext,'rejected commands change no career context');
 const id=active.frame.actions.pitch[0],drawsBefore=activeRecord.draws,paBefore=count(active.frame),changed=ulManagerAdvance(active.session,{to:'command',command:{type:'pitch',id},cursor:active.cursor});
 check(changed.ok&&changed.frame.pitcher===id&&count(changed.frame)===paBefore&&activeRecord.draws===drawsBefore,'command-only legal pitch replacement resolves no PA and consumes no RNG');
 check(changed.frame.pbp.some(x=>x[1]==='PC'&&x[2]===id),'manual pitcher change is a real native PBP event');
 const pitchSpec=ulManagerSave(active.session).spec;check(pitchSpec.log[0].command.id===id-activeRecord.mine.off,'saved command records original authorized player ID');
 const pitchReplay=ulManagerRestore(ulManagerCopy(pitchSpec));check(pitchReplay.ok&&json(pitchReplay.frame)===json(changed.frame),'manual command replays to identical pitcher and resolved prefix');
 check(!ulManagerAdvance(active.session,{to:'command',command:{type:'pitch',id:active.frame.pitcher}}).ok,'removed pitcher cannot re-enter');
 const half=ulManagerAdvance(active.session,{to:'half'}),opponent=ulManagerAdvance(active.session,{to:'pa'});check(half.ok&&opponent.ok&&opponent.frame.defending==='a'&&!opponent.frame.actions.pitch.length,'opponent pitching choices are not offered to the user');
 const opposingId=raw(active.session).frame.actions.pitch[0];check(!ulManagerAdvance(active.session,{to:'command',command:{type:'pitch',id:opposingId}}).ok,'user cannot command opposing club even with a known player ID');
 const savedPitchEnd=ulManagerAdvance(active.session,{to:'end'}),replayedPitchEnd=ulManagerAdvance(pitchReplay.session,{to:'end'});check(savedPitchEnd.ok&&replayedPitchEnd.ok&&json(savedPitchEnd.result)===json(replayedPitchEnd.result),'manual pitch game save/reload preserves final native scoring and records');
 // Pregame selections use original IDs, one authorized player per field position.
 const own=entries[0],order=ulManagerCopy(own.ln),dh=order.findIndex(x=>x[1]==='DH'),bench=own.P.find(p=>!p.isP&&!order.some(x=>x[0]===p.id)&&!(p.injOut>0)),starter=own.P.find(p=>p.isP&&own.pen.includes(p.id)&&!(p.injOut>0));order[dh][0]=bench.id;
 const selected=ulManagerStart(...entries,{seed:31,home:true,order,starter:starter.id});check(selected.ok&&selected.frame.pitcher===starter.id+raw(selected.session).mine.off&&selected.frame.lineup.h.some(x=>x.id===bench.id+raw(selected.session).mine.off&&x.pos==='DH'),'authorized bench DH and relief/opener starter selections actually enter the game');
 const selectedReplay=ulManagerRestore(ulManagerSave(selected.session).spec);check(selectedReplay.ok&&json(selectedReplay.frame)===json(selected.frame),'pregame order/starter choices survive replay');
 const duplicate=ulManagerCopy(order);duplicate[0][0]=duplicate[1][0];const wrongPos=ulManagerCopy(order);wrongPos[0][1]=wrongPos[1][1];const missing=ulManagerCopy(order);missing[0][0]=999999;
 for(const options of [{seed:'31'},{seed:-1},{seed:1.1},{seed:0x100000000},{home:'false'},{home:null},{extra:1},{order:duplicate},{order:wrongPos},{order:missing},{order:order.slice(1)},{starter:bench.id},{starter:999999}])check(!ulManagerStart(...entries,options).ok,'bad seed/options/unauthorized pregame choice rejected '+JSON.stringify(options));
 const tamperBase=ulManagerSave(restored.session).spec,unchangedBeforeTamper=context();
 for(const mutate of [x=>x.v++,x=>x.engine='0'.repeat(64),x=>x.world='bad',x=>x.inputHash[0]='bad',x=>x.cursor++,x=>x.digest='bad',x=>x.draws++,x=>x.rngHash++,x=>x.entries[0].P[0].r.con++,x=>x.options.seed='77',x=>delete x.options.seed,x=>x.options.home='true',x=>x.extra=1,x=>x.log.push({to:'command',command:{type:'pitch',id:999999}})]){const altered=ulManagerCopy(tamperBase);mutate(altered);const before=JSON.stringify(altered);check(!ulManagerRestore(altered).ok,'tampered/incompatible replay rejected');check(JSON.stringify(altered)===before,'rejected restore leaves stored source specification unchanged');}
 unchanged(unchangedBeforeTamper,'rejected replay attempts leave career/cache/global/RNG state untouched');
 // A thrown resume restores context; its last successful checkpoint remains reloadable.
 const failure=ulManagerStart(...entries,{seed:52}),f=raw(failure.session),checkpoint=ulManagerSave(failure.session).spec,atFailure=context();
 f.steps.next=()=>{LRULE={ball:9};PARK=999;SIMDAY=-1;HOME_ADV=9;CLUTCH=9;LBIP={bad:1};RSP0=false;MIN_SAL=999;R();throw Error('intentional private resume failure');};
 check(!ulManagerAdvance(failure.session,{to:'pa'}).ok,'unexpected private resume error is reported');unchanged(atFailure,'throwing resume restores every proven global, memo, career and RNG source');
 check(JSON.stringify(ulManagerSave(failure.session).spec)===JSON.stringify(checkpoint),'throwing resume retains last successful compact checkpoint');const recovered=ulManagerRestore(checkpoint);check(recovered.ok&&ulManagerAdvance(recovered.session,{to:'end'}).done,'last successful checkpoint recovers after private generator failure');
 check(!ulManagerAdvance({}, {to:'pa'}).ok&&!ulManagerSave({}).ok&&!ulManagerRoster({}).ok,'foreign/stale session handles cannot access private session state');
 return {checks:checks.length,privateStreamNativeEqual:true,actualCareerInterleave:true,replayAndManualPitch:true,engine:FO_ENGINE_HASH};
}finally{FO_RNG=priorSource;viewMemoOff();}
`;
try{const result=new Function(engine+suite)();assert.ok(result.checks>90);console.log('PASS private friendly manager session '+JSON.stringify(result));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(result,null,2)+'\n');}catch(e){console.error(e.stack);process.exitCode=1;}
