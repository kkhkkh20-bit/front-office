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
