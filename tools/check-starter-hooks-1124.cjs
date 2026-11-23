/* Actual simGame regressions with explicitly scripted PA outcomes and valid pitch
   sequences for the two reported score/count situations. No production RNG hooks. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),arg=k=>process.argv.find(x=>x.startsWith(k+'='))?.slice(k.length+1);
const engine=fs.readFileSync(arg('--engine')||path.join(root,'dist/engine.js'),'utf8');
const result=new Function('assert',engine+String.raw`
withRng(112402,()=>{
 DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
 hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+60;G.entryY=G.year;G.ps=null;G.mgrDir={};
 for(const p of Object.values(G.players))if(p.team!=null){p.injOut=0;p.fat=0;p.boy=0;p.susp=0;if(p.isP){p.lastStart=G.day-6;p.lastApp=G.day-6;p.lastPc=100;p.ld=[[G.day-6,100,1,[[100,1]]]];p.lsD=[G.day-6];}}
 Object.assign(G.mgr[G.user],{pen:70,arm:50,small:40,rest:30,youth:50,dfn:50,tac:50});
 for(const t of G.teams)setEntry(t.id);worldReset();
});
const base=JSON.stringify(G),tid=G.user,op=G.teams.find(t=>t.id!==tid).id,tests=[],measurements={};
const rawShown=value=>{let lo=20,hi=78;for(let i=0;i<35;i++){const m=(lo+hi)/2;if(dvRaw(m)<value)lo=m;else hi=m;}return (lo+hi)/2;};
function run(o){
 G=JSON.parse(base);worldReset();const m=G.mgr[tid];Object.assign(m,{pen:o.pen??70,arm:o.arm??50});
 const S=withRng(42,()=>({h:gameSide(tid,G.day,false),a:gameSide(op,G.day,false)})),id=S.h.sp.id;
 S.h.sp.r.sta=rawShown(o.stamina??96);if(o.ramp)S.h.sp.ld=[];
 if(o.managed){G.mgrDir.arm={ok:true,mid:m.id,day:G.day};G._push=null;}
 const oldOutcome=outcome,oldRecord=gamePitchRecord;let home=0,away=0,spPA=0;
 outcome=(b,p)=>{LBIP=null;if(b.team===tid)return home++<(o.homeRuns||0)?'HR':'K';return o.sequence[away++]||'K';};
 gamePitchRecord=(...args)=>{if(args[6]===id){const i=spPA++;args[8]=o.pitches?.[i]??4;}return oldRecord(...args);};
 let game;try{if(o.world)WORLD_BUILD++;game=withRng(11240201,()=>simGame(G.day,tid,op,!!o.post,{sides:S}));}
 finally{if(o.world)WORLD_BUILD--;outcome=oldOutcome;gamePitchRecord=oldRecord;}
 const rows=game.pbp.filter(r=>typeof r[1]==='number'&&r[2]===id),x=game.S.h.box.get(id),changes=game.pbp.filter(r=>r[1]==='PC'&&game.S.h.pitchers.includes(r[2]));
 assert.ok(rows.every(r=>storedPitchSequence(r)),'scripted counts retain valid real pitch sequences');
 assert.equal(rows.reduce((n,r)=>n+r[15].pitches.length,0),x.pc,'box count matches the actual stored pitch records');
 return {id,box:{...x},rows:rows.map(r=>({half:r[0],outcome:r[3],outs:r[4],score:[r[7],r[8]],pitches:r[15].pitches.length})),changes:changes.map(r=>r.slice()),pitchers:game.S.h.pitchers.slice(),score:game.score};
}
function test(name,fn){try{fn();tests.push({name,pass:true});console.log('PASS '+name);}catch(e){tests.push({name,pass:false,error:e.message});console.error('FAIL '+name+': '+e.message);}}
const spread=['BB','K','K','K','HR','BB','K','K','K','HR','BB','K','K','K','HR','K','K','K'];
const third=['1B','K','K','K','K','K','K','BB','BB','K','K','HR'];
const spreadCounts=Array.from({length:18},(_,i)=>i<16?4:5),thirdCounts=Array.from({length:12},(_,i)=>i<10?4:3);
test('11-3 lead after four innings and74 pitches keeps a fresh high-stamina starter into the fifth',()=>{
 const g=run({sequence:spread,pitches:spreadCounts,homeRuns:11});measurements.largeLead=g;
 const firstFour=g.rows.filter(r=>r.half<8);assert.equal(firstFour.length,18);assert.equal(firstFour.reduce((n,r)=>n+r.pitches,0),74);assert.deepEqual(firstFour.at(-1).score,[3,11]);
 assert.ok(g.rows.some(r=>r.half===8),'third-order3ER shortcut removed starter before fifth');assert.ok(g.box.outs>=15,'starter never reached five innings');
});
test('two walks then two strikeouts and a three-run homer at46 pitches does not automatically end a regular-season start',()=>{
 const g=run({sequence:third,pitches:thirdCounts,stamina:67});measurements.thirdInning=g;
 const hr=g.rows.find(r=>r.half===4&&r.outcome==='HR');assert.ok(hr,'the reported third-inning homer occurred');assert.equal(hr.outs,2);assert.equal(g.rows.slice(0,g.rows.indexOf(hr)+1).reduce((n,r)=>n+r.pitches,0),46);
 assert.equal(g.rows[g.rows.indexOf(hr)+1]?.half,4,'three-run threshold removed starter with two outs and empty bases');assert.ok(g.box.outs>=9,'starter did not finish that inning');
});
test('balanced managers keep the same non-catastrophic early-start opportunity',()=>{
 const g=run({sequence:third,pitches:thirdCounts,stamina:67,pen:50});assert.ok(g.box.outs>=9);measurements.balanced=g.box;
});
test('four runs in one inning can still trigger a genuine early performance hook',()=>{
 const g=run({sequence:['HR','HR','HR','HR','HR','HR'],homeRuns:0});measurements.collapse=g.box;assert.equal(g.box.r,4);assert.equal(g.box.outs,0);assert.ok(g.box.pc<50);
});
test('postseason still permits the existing aggressive three-run inning hook',()=>{
 const g=run({sequence:third,pitches:thirdCounts,stamina:67,post:true});measurements.post=g.box;assert.equal(g.box.outs,8);assert.equal(g.box.pc,46);
});
test('world construction preserves the old third-order shortcut',()=>{
 const g=run({sequence:spread,pitches:spreadCounts,homeRuns:11,world:true});measurements.world=g.box;assert.equal(g.box.outs,12);assert.equal(g.box.pc,74);
});
test('a60-pitch build-up target retains its existing complete-PA boundary even in a big lead',()=>{
 const g=run({sequence:spread,pitches:spreadCounts,homeRuns:11,ramp:true});measurements.ramp=g.box;assert.equal(g.box.pc,69,'the existing target plus mid-inning margin and final PA changed');assert.equal(g.box.outs,11);
});
test('arm protection still prevents a new PA after100 pitches',()=>{
 const g=run({sequence:[],homeRuns:11,managed:true,arm:85,pen:15});measurements.managed=g.box;
 let pc=0;for(const r of g.rows){assert.ok(pc<100,'a new PA began after the protection ceiling');pc+=r.pitches;}assert.ok(pc>=100&&pc<=103);
});
return {tests,measurements,failed:tests.filter(t=>!t.pass).length};
`)(assert);
if(arg('--out'))fs.writeFileSync(arg('--out'),JSON.stringify(result,null,2));
console.log(JSON.stringify({passed:result.tests.filter(t=>t.pass).length,failed:result.failed,measurements:Object.fromEntries(Object.entries(result.measurements).map(([k,v])=>[k,v.box||v]))},null,2));
if(result.failed)process.exitCode=1;
