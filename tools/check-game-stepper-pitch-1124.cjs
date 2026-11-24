/* Manual pitcher entry uses the same real box, used/exit and inherited-run bookkeeping. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=require('./build.cjs').build({root:path.resolve(__dirname,'..'),write:false}).engine;
const suite=String.raw`
const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
const json=x=>JSON.stringify(x),source0=FO_RNG;DEMO.on=false;withRng(11242610,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
const initial=json(G);let inherited=false,actualChanges=0;
for(let seed=1;seed<=12;seed++){G=JSON.parse(initial);worldReset();G.day=G.cal.open+5;for(const t of G.teams)setEntry(t.id);const random=FrontOfficeCore.createSeededRandom(seed);let draws=0;FO_RNG=()=>{draws++;return random();};rosterMemoOn();
 try{const steps=simGameSteps0(G.day,6,0,false,{stepFrames:true,controlledSide:'h',pitchRecords:true,bipLog:true});let next=steps.next(),changed=false,oldId,newId;
  while(!next.done){const f=next.value;if(f.kind==='decision'&&f.defending==='h'&&!changed&&f.actions.pitch.length&&(f.bases.some(Boolean)||seed===1)){
    const before=json(f),world=json(G),at=draws;oldId=f.pitcher;newId=f.actions.pitch[0];
    const bad=steps.next({type:'pitch',id:-999});check(!bad.done&&bad.value.error,'invalid pitcher rejected');const clean={...bad.value};delete clean.error;check(json(clean)===before&&json(G)===world&&draws===at,'invalid pitcher changes no state or random draws');
    const entered=steps.next({type:'pitch',id:newId});check(!entered.done&&entered.value.pitcher===newId,'manual entry yields new pitcher before another PA');check(draws===at,'manual pitcher entry consumes no outcome RNG');check(entered.value.pbp.length===f.pbp.length+1&&entered.value.pbp.at(-1)[1]==='PC','manual entry records exactly one real PC event');check(!entered.value.actions.pitch.includes(oldId)&&!entered.value.actions.pitch.includes(newId),'departed and current pitchers cannot re-enter');
    const frozen=json(entered.value),invalid=steps.next({type:'pitch',id:oldId});check(invalid.value.error&&draws===at,'departed starter re-entry is rejected before RNG');const noerror={...invalid.value};delete noerror.error;check(json(noerror)===frozen,'re-entry rejection keeps the exact resolved prefix');
    inherited||=f.bases.some(Boolean);actualChanges++;changed=true;next=steps.next();continue;
   }next=steps.next();}
  const g=next.value;check(changed,'real manual entry exercised seed'+seed);const s=g.S.h;check(s.pitchers.includes(oldId)&&s.pitchers.includes(newId)&&s.box.has(oldId)&&s.box.has(newId),'original and new pitcher retain real boxes');check(s.used.has(oldId)&&s.used.has(newId)&&s.exit[oldId]!==undefined,'exit and no-reentry ledgers are maintained');check(new Set(s.pitchers).size===s.pitchers.length,'no pitcher enters twice');
  const outs=[...s.pitchers].reduce((n,id)=>n+s.box.get(id).outs,0),runs=s.pitchers.reduce((n,id)=>n+s.box.get(id).r,0),earned=s.pitchers.reduce((n,id)=>n+s.box.get(id).er,0);
  check(outs===g.line.a.filter(x=>typeof x==='number').length*3,'pitcher outs equal actual defensive innings');check(runs===g.score.a&&earned<=runs,'inherited and own runs remain attributed exactly once');
 }finally{rosterMemoOff();FO_RNG=source0;}}
check(inherited,'manual entries with real inherited runners covered');return {checks:checks.length,games:12,actualChanges,inherited};`;
try{const result=new Function(engine+suite)();assert.equal(result.actualChanges,12);console.log('PASS manual pitcher entry '+JSON.stringify(result));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(result,null,2)+'\n');}catch(e){console.error(e.stack);process.exitCode=1;}
