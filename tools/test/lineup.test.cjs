const test=require('node:test');
const assert=require('node:assert/strict');
const core=import('../../src/core/index.mjs');

test('A short roster fills the field before DH and keeps the first player on a tie',async()=>{
  const {assignLineup}=await core;
  const order=Object.freeze(['C','SS','DH']);
  const rows=Object.freeze([Object.freeze([5,3,1000]),Object.freeze([5,4,0])]);
  assert.deepEqual(assignLineup(order,[]),{});
  assert.deepEqual(assignLineup(order,rows),{C:0,SS:1});
  assert.deepEqual(assignLineup(order,[[1,1,1],[1,1,1],[1,1,1]]),{C:0,SS:1,DH:2});
});

test('A pair swap still works with no bench or slide rule',async()=>{
  const {assignLineup}=await core;
  const seats=assignLineup(['LF','RF'],[[10,9.5],[9,2]],false);
  assert.deepEqual(seats,{LF:1,RF:0});
});

test('Replacing a starter and sliding another requires a gain above 0.3',async()=>{
  const {assignLineup}=await core, order=['1B','RF'];
  const choices=reserve=>[[5,0],[9,10],[0,reserve]];
  assert.deepEqual(assignLineup(order,choices(6.25)),{RF:1,'1B':0});
  const moved=assignLineup(order,choices(6.5));
  assert.deepEqual(moved,{RF:2,'1B':1});
  assert.deepEqual(Object.keys(moved),['RF','1B']);
});
