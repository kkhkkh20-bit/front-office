/* Paired full regular-season schedule. Keep opening rosters and per-game seeds
   fixed, carry forward the spray observations, and apply the trial rules to
   both clubs. No transactions or accumulated fatigue between games. */
const fs=require('node:fs'), path=require('node:path');
const reference=process.argv[2];
if(!reference)throw Error('Pass the separately built origin/main engine path');
const engine=path.resolve(__dirname,'../dist/engine.js');
const runner=String.raw`
DEMO.on=false;
withRng(rngHash('def-board-world',seed),()=>{buildWorld({lite:true});claimTeam(6);});
wpsMigrate();
G.day=G.cal.open; G.entryY=G.year;
G.tut={done:true,step:99}; G.medSet=true;
for(const team of G.teams)setEntry(team.id);
roleSync(G.user);
const A={games:0,runs:0,h:0,ab:0,so:0,hr:0,sf:0,dp:0,dpChances:0,front:0,shift:0};
if(trial){
  const F={rules:[
    gpFieldRule('custom',{...gpFieldPreset('in'),when:GP_FIELD_EXAMPLE}),
    gpFieldRule('custom',{...gpFieldPreset('pull'),when:{hitter:'pull'}}),
    gpFieldRule('base')
  ]};
  const actual=gpFieldResolve;
  gpFieldResolve=(plan,style,C)=>{
    const r=actual(F,style,C);
    if(r.index===0)A.front++;
    if(r.index===1)A.shift++;
    return r;
  };
}
for(let day=G.cal.open;day<=G.cal.end;day++){
  G.day=day;
  for(const [h,a] of G.cal.sched[day]||[]){
    const g=withRng(rngHash('def-board-game',seed,day,h,a),()=>simGame(day,h,a,false,{pitchRecords:false}));
    if(g.halt)throw Error('Interrupted schedule fixture');
    A.games++; A.runs+=g.score.h+g.score.a;
    for(const s of [g.S.h,g.S.a])for(const box of s.box.values()){
      if(box.ab==null)continue;
      for(const k of ['h','ab','so','hr','sf'])A[k]+=box[k]||0;
    }
    let half=-1, outs=0, bases=[];
    for(const r of g.pbp){
      if(r[0]!==half){ half=r[0]; outs=0; bases=[]; }
      if(typeof r[1]==='number'){
        if(outs<2&&bases[0]&&r[19]?.[2]==='GB'&&!r[18]?.bunt){ A.dpChances++; if(r[3]==='DP')A.dp++; }
        outs=r[4]; bases=r[5];
      }else if(Number.isInteger(r[3])&&Array.isArray(r[4])){
        outs=r[3]; bases=r[4];
      }
    }
    for(const [record,...args] of g.W)if(record===sprAdd)record(...args);
  }
}
return A;`;
const make=file=>new Function('seed','trial',fs.readFileSync(file,'utf8')+runner);
const base=make(reference), after=make(engine);
const output=(seed,trial,A)=>console.log(JSON.stringify({seed,trial,...A,
  babip:(A.h-A.hr)/(A.ab-A.so-A.hr+A.sf),runsPerGame:A.runs/A.games,dpRate:A.dp/A.dpChances}));
for(const [i,seed] of [11,22,33].entries()){
  for(const [trial,run] of i%2?[[true,after],[false,base]]:[[false,base],[true,after]])output(seed,trial,run(seed,trial));
}
