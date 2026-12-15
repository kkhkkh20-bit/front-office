'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');

function simulate(t,issue,measure=false){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fo-long-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const engine=path.join(dir,'engine.js'),save=path.join(dir,'game.json');
  fs.writeFileSync(save,JSON.stringify({year:2042,day:6575,players:{},unemp:true}));
  fs.writeFileSync(engine,`
    let G;const DEMO={},EV_NAME={};
    function period(){return 'off';}
    function dstr(d){return 'day-'+d;}
    function migrateDraft(){if('${issue}'==='load')console.error(new Error('migration failure'));}
    function advance(){
      if('${issue}'==='caught')console.error(new TypeError('missing list'));
      G.year++;
      if('${issue}'==='thrown')throw new Error('day failure');
      G.day++;
    }
  `);
  const env={ENGINE:engine,OUT:dir,RESUME:save,SEASONS:'1',SNAP:'1',SEED:'13'};
  if(measure)Object.assign(env,{MEASURE:save,NO_DAYS:'1'});
  return spawnSync(process.execPath,[path.resolve(__dirname,'../perf-long-save-1204.cjs')],{env,encoding:'utf8'});
}

test('long-save checks finish a clean season without a false error',t=>{
  const r=simulate(t,'clean');
  assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/season 1 \(2042\)/);
  assert.equal(r.stderr,'');
});

test('a handled engine error fails the run and identifies the day and source',t=>{
  const r=simulate(t,'caught');
  assert.match(r.stdout,/wrote .*long-1\.json/);
  assert.equal(r.status,1);
  assert.match(r.stderr,/day-6575/);assert.match(r.stderr,/TypeError: missing list/);assert.match(r.stderr,/at advance/);
});

test('fixture advance recovery still reports failure',t=>{
  const r=simulate(t,'thrown');
  assert.match(r.stdout,/wrote .*long-1\.json/);
  assert.equal(r.status,1);assert.match(r.stderr,/day failure/);
});

test('a migration error fails even the load-only measurement',t=>{
  const r=simulate(t,'load',true);
  assert.match(r.stdout,/load \(parse/);
  assert.equal(r.status,1);assert.match(r.stderr,/migration failure/);assert.match(r.stderr,/at migrateDraft/);
});
