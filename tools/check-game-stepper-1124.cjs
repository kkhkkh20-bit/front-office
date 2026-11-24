/* One canonical engine: frozen released simulator vs ordinary drain vs paused PA frames. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const baseline=cp.execFileSync('git',['show','20b6298116fd11b76437d694f02c659a31aba019:src/engine/matches/06_game.js'],{cwd:root,encoding:'utf8'});
const start=baseline.indexOf('function simGame0('),end=baseline.indexOf('/* 실제 수비 위치는',start);
assert.ok(start>=0&&end>start,'released simulator body exists');
const frozen=baseline.slice(start,end).replace('function simGame0(','function frozenSimGame1124(');
const engine=require('./build.cjs').build({root,write:false}).engine;
const suite=String.raw`
const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
const json=x=>JSON.stringify(x,(key,v)=>v instanceof Map?{map:[...v]}:v instanceof Set?{set:[...v]}:v);
DEMO.on=false;withRng(11242601,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
const initial=JSON.stringify(G),source0=FO_RNG;let sawWalkoff=false,sawExtras=false,sawRunnerExit=false,sawSub=false,framesTotal=0;
const play=(spec,kind)=>{G=JSON.parse(initial);worldReset();G.day=G.cal.open+spec.day;for(const t of G.teams)setEntry(t.id);let values=[];const random=FrontOfficeCore.createSeededRandom(spec.seed);FO_RNG=()=>{const x=random();values.push(x);return x;};
 try{const options={pitchRecords:spec.pitch,bipLog:true},h=spec.h,a=spec.a;let out,frames=[];
  if(kind==='frozen'){rosterMemoOn();try{out=frozenSimGame1124(G.day,h,a,spec.ps,options);}finally{rosterMemoOff();}}
  else if(kind==='ordinary')out=simGame(G.day,h,a,spec.ps,options);
  else{rosterMemoOn();try{const steps=simGameSteps0(G.day,h,a,spec.ps,{...options,stepFrames:true});let next;while(!(next=steps.next()).done){const frame=next.value;check(frame.v===1&&['decision','half-end'].includes(frame.kind),'frame protocol');check(!('S' in frame)&&!('dec' in frame)&&!('W' in frame)&&!('finalScore' in frame),'frame contains only resolved state');const draws=values.length;json(frame);check(values.length===draws,'observing a paused frame consumes no draws');frames.push(json(frame));
     // A renderer may annotate its copy; it must not mutate authoritative state.
     frame.score.h=999;frame.pbp.push(['renderer-only']);frame.line.h.push('renderer-only');frame.lineup.h[0].id=-1;
    }out=next.value;}finally{rosterMemoOff();}}
  return {game:json(out),world:JSON.stringify(G),values:json(values),frames,result:out};
 }finally{FO_RNG=source0;}};
const cases=[];for(let seed=1;seed<=24;seed++)cases.push({seed,h:seed%10,a:(seed+3)%10,day:seed*3,pitch:seed%3!==0,ps:seed%2?false:{noTie:seed%4===0,elimT:[],cup:1}});
for(const spec of cases){const base=play(spec,'frozen'),ordinary=play(spec,'ordinary'),stepped=play(spec,'steps');for(const [label,actual] of [['ordinary',ordinary],['stepped',stepped]]){check(actual.game===base.game,label+' complete game equals released engine seed'+spec.seed);check(actual.world===base.world,label+' complete career world equals released engine seed'+spec.seed);check(actual.values===base.values,label+' every RNG draw equals released engine seed'+spec.seed);}
 const resolved=base.result;let previous=0;for(const raw of stepped.frames){const f=JSON.parse(raw);check(f.pbp.length>=previous&&f.pbp.length<=resolved.pbp.length,'resolved PBP prefix grows monotonically');check(json(f.pbp)===json(resolved.pbp.slice(0,f.pbp.length)),'frame exposes the exact resolved prefix');previous=f.pbp.length;}
 framesTotal+=stepped.frames.length;sawWalkoff||=resolved.walk;sawExtras||=resolved.inn>9;sawRunnerExit||=resolved.pbp.some(x=>x[1]==='CS');sawSub||=resolved.pbp.some(x=>x[1]==='PC');
}
check(sawWalkoff,'real walkoff case covered');check(sawExtras,'real extra-inning case covered');check(sawRunnerExit,'real runner-out without a PA case covered');check(sawSub,'real pitching substitutions covered');
return {cases:cases.length,frames:framesTotal,checks:checks.length,coverage:{walkoff:sawWalkoff,extras:sawExtras,runnerExit:sawRunnerExit,pitchingChange:sawSub}};
`;
try{const result=new Function(engine+'\n'+frozen+'\n'+suite)();assert.ok(result.frames>100);console.log('PASS released/ordinary/stepped full game + world + every RNG value '+JSON.stringify(result));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(result,null,2)+'\n');}catch(e){console.error(e.stack);process.exitCode=1;}
