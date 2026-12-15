'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {snapshot}=require('../check-long-history-1215.cjs');
const engine=()=>({fields:[['pa','h'],['outs','h']],keep:2});
function pair(){
  const line={y:2026,lvl:'1군',t:0,outs:12,h:1};
  const farm={y:2026,lvl:'퓨처스',t:0,outs:15,h:3};
  const prev=snapshot({
    startY:2026,year:2029,perfSeason:3,pitchY:{2027:{},2028:{a:1}},batPY:{2027:{},2028:{}},
    players:{7:{isP:true,hist:[line,farm,{...farm,y:2027,outs:6,h:2}]}}
  },null,engine);
  const current={
    startY:2026,year:2030,perfSeason:4,pitchY:{2028:{a:1},2029:{}},batPY:{2028:{},2029:{}},
    players:{7:{isP:false,hist:[{y:2026,t:0,lvl:'1군',pa:0,h:0},{y:2029,t:0,lvl:'1군',pa:7,h:2}],
      tw:{hist:[{...line},{...farm,y2:2027,obsY:[2026,2027],outs:21,h:5}]}}}
  };
  return {prev,current};
}
test('history check accepts role changes, compacted minors and the rolling pitch window',()=>{
  const {prev,current}=pair();
  assert.equal(snapshot(current,prev,engine).compared,1);
});
test('history check detects missing stats, changed observation years and ledger drift',()=>{
  for(const [edit,expected] of [
    [s=>s.players[7].tw.hist[0].outs--,/changed history/],
    [s=>s.players[7].tw.hist[1].h++,/changed history/],
    [s=>s.players[7].tw.hist[1].obsY.pop(),/changed history/],
    [s=>s.pitchY[2028].a++,/pitchY changed/],
    [s=>delete s.batPY[2028],/batPY retained years/],
    [s=>s.pitchY[2027]={},/pitchY retained years/]
  ]){
    const {prev,current}=pair();
    edit(current);assert.throws(()=>snapshot(current,prev,engine),expected);
  }
});

// One top-league game, one unused expansion slot, a two-way player, a
// returning player with an old archive, a retired player and pooled stats.
const {clubHistory}=require('../check-long-history-1215.cjs');
const clubFields=[['pa','h','hr','so','bb','hbp','r','e'],['bf','h','hr','so','bb','hbp','er','gs','w','l']];
function clubFixture(){
  const line=(t=0)=>({t,y:2026,lvl:'1군'});
  const stats=(i,v)=>Object.fromEntries(clubFields[i].map(k=>[k,v[k]??0]));
  const a=stats(0,{pa:1,h:1,hr:1,r:1}),b=stats(0,{pa:1,so:1});
  const p=stats(1,{gs:1,w:1,bf:1,so:1}),q=stats(1,{gs:1,l:1,er:1,bf:1,h:1,hr:1});
  return {startY:2026,year:2027,
    players:{7:{isP:false,hist:[{...line(),...a},{...line(),lvl:'퓨처스',hr:2},{...line(),src:'import',h:2}],
      tw:{hist:[{...line(),...p}]}}},
    arch:{7:{isP:false,rows:[{...line(),...a}]},8:{isP:false,tw:{isP:true,rows:[{...line(1),...q}]}}},
    archRest:{one:{...line(1),...b,isP:false}},
    history:[{y:2026,order:[{tid:0,w:1,l:0,t:0},{tid:1,w:0,l:1,t:0}]}],
    tsArch:{2026:[{g:1,rs:1,ra:0,b:a,p},{g:1,rs:0,ra:1,b,p:q},{g:0}]}};
}
test('club history counts both roles, archives and pooled rows once and excludes unopened slots',()=>{
  const result=clubHistory(clubFixture(),clubFields);
  assert.equal(result.clubs,2);
  assert.equal(result.cells,36);
  assert.deepEqual(clubHistory(clubFixture(),clubFields,result.hashes),result);
});
test('club history catches omissions and detects matching changes to both sides of an old record',()=>{
  const baseline=clubHistory(clubFixture(),clubFields);
  for(const [edit,error] of [
    [g=>delete g.tsArch[2026],/archive years/],
    [g=>g.history[0].order[1].tid=0,/active clubs/],
    [g=>g.players[7].tw.hist[0].t=2,/outside the league/],
    [g=>g.players[7].hist[0].pa=-1,/invalid player stat/],
    [g=>g.arch[8].tw.rows.pop(),/archived stat/],
    [g=>delete g.archRest.one,/archived stat/],
    [g=>g.tsArch[2026][1].ra++,/league runs/],
    [g=>g.players[7].hist[0].h=g.tsArch[2026][0].b.h=2,/league totals/],
    [g=>g.players[7].hist[0].e=g.tsArch[2026][0].b.e=1,/rewritten archived season/]
  ]){
    const game=clubFixture();
    edit(game);
    assert.throws(()=>clubHistory(game,clubFields,baseline.hashes),error);
  }
});
