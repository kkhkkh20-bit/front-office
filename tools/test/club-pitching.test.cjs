'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {verifyRoles,roleReader}=require('../check-season-totals-1215.cjs');
const line=(g,outs)=>({g,outs,bf:outs,h:0,hr:0,so:0,bb:0,er:0,w:0,l:0,sv:0,hld:0,share:100*outs/20});
const stats=new Map([[6,{pit:{...line(3,20),gs:1}}]]);
const run=(change=()=>{},legacy=false)=>{
  const game={year:2051};
  return verifyRoles(game,stats,(g,ids)=>{
    assert.deepEqual(ids,[6]);
    const r={sp:line(1,15),rp:line(2,5),unknown:line(0,0)};
    change(r,g);
    return {draws:0,lines:[r]};
  },legacy);
};
test('mixed roles preserve appearances, outs and shares, even with unknown old relief',()=>{
  assert.deepEqual(run(),{unknown:0,outs:0});
  const old=r=>{r.rp=line(1,0);r.unknown=line(1,5);};
  assert.throws(()=>run(old),/unknown roles/);
  assert.deepEqual(run(old,true),{unknown:1,outs:5});
  assert.throws(()=>run(r=>{old(r);r.sp.share=100;},true),/role share/);
  assert.throws(()=>run(r=>{old(r);r.unknown.outs--;},true),/role total outs/);
  assert.throws(()=>run(r=>{r.rp.g--;r.sp.g++;}),/starter\/reliever/);
  assert.throws(()=>run(r=>{r.rp.hld++;}),/total hld/);
  assert.throws(()=>run((r,g)=>{g.chartDirty=true;}),/changed the save/);
});
test('the chart probe catches main draws even if no exception escapes',()=>{
  const read=roleReader('let G,FO_RNG,DEMO={};function worldReset(){}function cchLeague(){return {}}function cchRoles(){FO_RNG();}');
  assert.throws(()=>verifyRoles({year:2051},stats,read),/main RNG/);
});
