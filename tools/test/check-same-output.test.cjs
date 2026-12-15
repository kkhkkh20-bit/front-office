'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');

// Run the real CLI and headless-season driver on tiny engines. Writing the
// temporary baseline must never modify the project's reference saves.
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fo-compare-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const d of ['lib','data'])fs.mkdirSync(path.join(dir,d));
  for(const f of ['check-same-output.cjs','lib/headless-season.cjs'])
    fs.copyFileSync(path.resolve(__dirname,'..',f),path.join(dir,f));
  const source=`
    let FO_RNG;
    const R=()=>FO_RNG(), DEMO={}, EV_NAME={};
    const G={year:2026,day:0,user:6,cal:{open:2},mmarket:[{id:1}],mgr:{6:1}};
    function newGame(){R();}
    function fdStart(){}
    function fdAdvance(){}
    function hireMgr(){}
    function faFinalWait(){}
    function faLastLookWait(){}
    function rosterN(){return 0;}
    const ROSTER_MAX=70;
    function blocker(){return '';}
    function period(){return 'season';}
    function advance(){G.day++;}
  `;
  const engine=path.join(dir,'engine.js'),broken=path.join(dir,'broken.js');
  fs.writeFileSync(engine,source);
  fs.writeFileSync(broken,source.replace('G.day++;',"if(SEED===22)throw Error('day failed'); G.day++;"));
  function run(env={},...args){
    const r=cp.spawnSync(process.execPath,['check-same-output.cjs',...args],{
      cwd:dir,encoding:'utf8',env:{...process.env,ENGINE:engine,BASE_ENGINE:'',STRIP:'',LEGEND_CHECK:'',NEW_GAME_ONLY:'',RNG_TABLE:'',FULL:'',...env}
    });
    assert.ifError(r.error);
    return {status:r.status,log:r.stdout+r.stderr};
  }
  return {run,engine,broken,baseline:path.join(dir,'data/same-output-baseline.json')};
}

test('two engines failing on the same seed cannot establish identical output',t=>{
  const {run,engine,broken}=fixture(t);
  const good=run({BASE_ENGINE:engine});
  assert.equal(good.status,0,good.log);
  assert.match(good.log,/PASS same output \(3 seeds, 5 stages each\)/);
  const r=run({ENGINE:broken,BASE_ENGINE:broken});
  assert.equal(r.status,1,r.log);
  assert.match(r.log,/FAIL same output[^]*seed 22:.*day failed/);
  assert.doesNotMatch(r.log,/PASS same output/);
});

test('a matching prefix of a saved baseline cannot hide a missing checkpoint',t=>{
  const {run,baseline}=fixture(t);
  const written=run({},'--write');
  assert.equal(written.status,0,written.log);
  const data=JSON.parse(fs.readFileSync(baseline,'utf8'));
  assert.equal(data.quick[33].stages.pop().stage,'open+40');
  fs.writeFileSync(baseline,JSON.stringify(data));
  const r=run();
  assert.equal(r.status,1,r.log);
  assert.match(r.log,/FAIL same output[^]*seed 33:.*stage count/);
  assert.doesNotMatch(r.log,/PASS same output/);
});
