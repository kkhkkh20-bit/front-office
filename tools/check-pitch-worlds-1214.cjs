'use strict';
/* Check the winter appointment and the complete team-selection preview,
   including the two worlds from which a player can actually start.
   BASE_ENGINE=/path/to/pre-change.js node tools/check-pitch-worlds-1214.cjs 11 22 33 */
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const live=fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8');
const original=process.env.BASE_ENGINE&&fs.readFileSync(process.env.BASE_ENGINE,'utf8');
const seeds=process.argv.slice(2).map(Number);
if(!seeds.length)seeds.push(112424);
// a077bc36d with the same RNG as check-foreign-market-baseline-1124.cjs
const prior={
  appointment:{timers:[false],hash:'9b34575c333c23c822cdb5aca730004a3ac4b86a3959550f9313c5f5fd606a12',calls:1415837,next:0.5386381356511265},
  preview:{timers:[true,false],hash:'7d05c46287859d1640fc23911bcdc732ba61803628de952b9da25b9926cf95d1',calls:1733277,next:0.6117582842707634}
};
// a077bc36d → 1e6faf1d7. New main has a different initial roster and
// history. Both hashes below come from a separate clean build of main.
// Timer fields, draw counts and the next draw are unchanged in both modes.
const reference=original&&hash(original)==='90eb696c1ee21741d25c79fdbe1940bc96fcfafc18d2943d9815dfd8ec8dd4f8'?prior:{
  appointment:{...prior.appointment,hash:'5e3bd479a4dbba207b35c3b5968c990b829ff3438a64be9bcbd844b3a7db1603'},
  preview:{...prior.preview,hash:'41b9a31db9e08db0fbe3521e41231ef747f5f3494b88d1275fe316233af441a6'}
};
function simulate(source,mode,seed,updated){
  return new Function('hash','mode','value','updated',source+String.raw`
    let calls=0;
    FO_RNG=()=>{
      calls++;value|=0;value=value+0x6D2B79F5|0;
      let t=Math.imul(value^value>>>15,1|value);
      t=t+Math.imul(t^t>>>7,61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
    DEMO.on=false;
    const W=mode==='appointment'?(newGame(6,{real:true}),G):worldForPick();
    if(!(mode==='appointment'?W:W?.win)?.winS)throw Error('Missing winter world');
    if(updated&&!peOn())throw Error('Full pitch engine still disabled after world generation');
    // Only the optional boot timer is wall-clock data. A winter appointment
    // can predate the first amateur class. Compare field presence as well.
    const timers=[];
    for(const w of W.win?[W,W.win]:[W]){
      const present=Object.hasOwn(w,'amBootMs');
      if(present&&!Number.isFinite(w.amBootMs))throw Error('Invalid boot timer');
      timers.push(present);
      w.amBootMs=0;
    }
    return {hash:hash(JSON.stringify(W)),calls,next:R(),timers};
  `)(hash,mode,seed,updated);
}
for(const seed of seeds){
  assert.ok(Number.isSafeInteger(seed)&&(seed===112424||original),'Other seeds require BASE_ENGINE');
  for(const mode of Object.keys(reference)){
    const before=original?simulate(original,mode,seed,false):reference[mode];
    if(seed===112424)assert.deepEqual(before,reference[mode],'Unexpected reference engine');
    const after=simulate(live,mode,seed,true);
    assert.deepEqual(after,before,'Winter save or main RNG changed for '+mode+' seed '+seed);
    console.log('MATCH',mode,seed,after.hash,after.calls,after.next);
  }
}
console.log('PASS',seeds.length*2,'winter worlds and main RNG. Full pitch mode active after setup.');
