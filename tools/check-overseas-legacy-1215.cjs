'use strict';
// Exercise a midseason save from the revision before overseas offices.
// Build the engine in both trees. Set FOREIGN_MARKET_BASE_ENGINE to the
// dist/engine.js from c6ae9899e. This test never writes a user's save.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const previous=process.env.FOREIGN_MARKET_BASE_ENGINE;
assert(previous,'Set FOREIGN_MARKET_BASE_ENGINE to the engine built from c6ae9899e');
const current=path.resolve(__dirname,'../dist/engine.js');
const load=p=>fs.readFileSync(p,'utf8');
const build=()=>new Function('assert',load(previous)+String.raw`{
  DEMO.on=false;
  FO_RNG=seededRand('legacy-ovgm-1215');
  newGame(0,{real:true});
  G.gmP={name:'이단장',age:41,y0:G.year,bg:'corp'};
  assert.equal(resignGM(),'');
  const until=dnum(G.year+1,6,12);
  while(G.day<until){
    const before=G.day;
    advance('event');
    assert(G.day>before,dstr(G.day)+' '+blocker());
  }
  assert(!G.ovgm);
  for(const lg of ['MLB','AAA','NPB','CPBL']){
    const gm=G.ovl[lg].cur.gm;
    assert(!gm.rules&&gm.W.some(w=>w>10),lg+' fixture');
  }
  console.log('PASS existing summer save',dstr(G.day));
  return JSON.stringify(G);
}`)(assert);
const data=build();
new Function('assert','snapshot',load(current)+String.raw`{
  DEMO.on=false;
  const state=()=>OVGM_LEAGUES.map(lg=>{
    const L=G.ovl[lg],m=L.cur.gm;
    return JSON.stringify([L.h,L.cur.y,m]);
  });
  const load=()=>{
    G=JSON.parse(snapshot);
    const before=state();
    worldReset();migrateDraft();
    assert.deepEqual(state(),before,'migration changed league games');
    return before;
  };
  FO_RNG=seededRand('reload-ovgm-1215');
  for(const lg of OVGM_LEAGUES){
    const before=load();
    assert.equal(ovgmTake(lg,0),'',lg);
    assert(ovgmOwn(lg,0));
    assert.deepEqual(state(),before,lg+' rewrote legacy game data');
    assert.equal(ovgmDraftView(lg).y,G.year+1,lg+' unexpected draft date');
    assert.equal(Object.values(G.ovgm.clubs).flat().filter(o=>o.user).length,1);
    G=JSON.parse(JSON.stringify(G));worldReset();migrateDraft();migrateDraft();
    assert(ovgmOwn(lg,0));
    assert.deepEqual(state(),before,lg+' data changed on subsequent load');
    console.log('PASS unchanged standings, results, fixtures, appointment and reload',lg);
  }
  const y=G.year;
  const user=ovgmJob();
  let chosen=false;
  while(G.year<=y+1){
    const before=G.day;
    advance('event');
    const pending=ovgmDraftDue();
    assert(G.day>before||pending,dstr(G.day)+' '+blocker());
    if(pending){
      assert(!chosen);
      assert.equal(pending.y,y+1);
      assert.equal(pending.lg,user.lg);
      assert.equal(ovgmDraftPick(user.lg,user.c,ovgmDraftToken(pending),-2),'');
      chosen=true;
    }
    if(G.year===y){
      assert(!G.ovl[user.lg].cur?.gm?.rules);
      assert(!ovgmDraft(user.lg,y));
    }
  }
  assert(chosen);
  for(const lg of OVGM_LEAGUES){
    assert.equal(G.ovl[lg].h.filter(h=>h.y===y).length,1,lg+' duplicate legacy season');
    assert.equal(G.ovl[lg].h.filter(h=>h.y===y+1).length,1,lg+' duplicate new season');
    const old=G.ovl[lg].h.find(h=>h.y===y),fresh=G.ovl[lg].h.find(h=>h.y===y+1);
    assert(old&&!old.rules&&!old.board,'old season '+lg);
    assert(fresh?.rules&&fresh.board?.length===OVL_C[lg].length,'first full season '+lg);
    assert(fresh.po.includes(fresh.ch));
    assert(ovgmDraft(lg,y+1)?.done);
  }
  console.log('PASS legacy season finished once, new schedules, GM reviews, drafts and playoffs',y,y+1);
}`)(assert,data);
