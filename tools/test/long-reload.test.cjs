'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {checkpointLoader}=require('../check-season-totals-1215.cjs');

// Small engine fixtures exercise the audit itself without creating a real league.
const loader=code=>checkpointLoader(`
  let G,FO_RNG,DEMO={on:true};
  function worldReset(){}
  function migrateDraft(){${code}}
`);
function checkpoint(){
  return {year:2046,day:8239,user:4,sea:{rec:[{w:1}],tl:[[[1,2,1,1,4,8238]]],ulog:[]},
    games:[{gid:2968,day:8238,home:0,away:4,hs:2,as:1}]};
}

test('long checkpoint reload accepts one-time metadata and missing result repairs',()=>{
  const read=loader("if(!G.upgraded){G.upgraded=1;G.sea.ulog.push({d:8238,h:0,a:4,hs:2,as:1});}");
  const g=read(checkpoint(),'old');
  assert.equal(g.upgraded,1);
  assert.equal(g.sea.ulog.length,1);
  assert.equal(read(checkpoint(),'other').sea.ulog.length,1);
});

test('long checkpoint reload detects score changes, second-load drift and swallowed RNG calls',()=>{
  for(const change of ['G.games[0].hs++','G.sea.tl[0][0][1]++','G.sea.rec[0].w++','G.user++','G.day++']){
    assert.throws(()=>loader(change)(checkpoint(),'old'),/old.*score/);
  }
  assert.throws(()=>loader('if(G.first)G.school="new";G.first=1;')(checkpoint(),'old'),/old.*second/);
  for(const draws of ['try{FO_RNG();}catch(e){}','if(G.done)FO_RNG();G.done=true;']){
    assert.throws(()=>loader(draws)(checkpoint(),'old'),/old.*RNG/);
  }
});
