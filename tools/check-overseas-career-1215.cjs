'use strict';
// Run one complete career at a time, including the domestic calendar.
// bash build.sh --engine-out dist/engine.js
// node tools/check-overseas-career-1215.cjs [MLB|AAA|NPB|CPBL] [seasons] [seed]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8');
const [, ,league='MLB',count='1',seed='gm-'+league.toLowerCase()+'-1215']=process.argv;
const years=Number(count);
assert(Number.isInteger(years)&&years>0&&years<=10);
new Function('assert','target','years','seed',engine+String.raw`{
  DEMO.on=false;
  FO_RNG=seededRand(seed);
  newGame(0,{real:true,overseas:true});
  G.gmP={name:'김해외',age:40,y0:G.year,bg:'corp'};
  assert(OVGM_LEAGUES.includes(target));
  assert.equal(ovgmBegin(target,0),'');
  assert(!G.myC?.stints.length);
  const start=G.year+1;
  let summer=0,drafts=0,reviewed=0;
  while(G.year<start+years){
    const before=G.day;
    advance('event');
    assert(G.day>before||ovgmDraftDue(),dstr(G.day)+' '+blocker());
    const due=ovgmDraftDue(),j=ovgmJob();
    if(due){
      assert.equal(due.day,G.day);
      assert.equal(due.wait,j.c);
      const choice=ovgmBoard(due,j.lg,j.c).find(q=>!due.picks.some(p=>p.x===q.x));
      assert.equal(ovgmDraftPick(j.lg,j.c,ovgmDraftToken(due),choice.x),'');
      assert.equal(ovgmDraftPick(j.lg,j.c,ovgmDraftToken(due),-2),'');
      if(due.twoDays){
        assert(!due.done&&due.picks.length===120);
        advance('day');assert(due.done);
      }
      const q=ovgmProspects(j.lg,j.c)[0];
      assert(q);
      assert.equal(ovgmRookiePriority(j.lg,j.c,q.d.y,q.pick.x),'');
      drafts++;
    }
    const people=r40People();
    for(let c=0;c<OVL_C.MLB.length;c++){
      const n=r40Count(c,people);
      assert(n<=R40.max,dstr(G.day)+' '+ovlNm('MLB',c)+' '+n);
    }
    const offices=Object.values(G.ovgm.clubs).flat();
    assert.equal(offices.length,78);
    assert.equal(offices.filter(o=>o.user).length,Number(!!j));
    if(!j){
      assert(G.ovgm.history?.length);
      assert.equal(ovgmTake(target,1),'');
    }
    if(G.ovgm.market&&G.ovgm.market.start>before&&j){
      const space=ovgmWinterRoom(j.lg,j.c);
      const bid=Object.keys(G.ovgm.market.pool).map(id=>ovgmWinterQuote(j.lg,j.c,+id,130,space)).find(q=>q&&!q.why&&!q.home);
      if(bid)assert.equal(ovgmWinterBid(j.lg,j.c,bid.e.i,130),'');
    }
    if(dobj(G.day).m===7&&G.year!==summer){
      summer=G.year;
      const day=G.day,club=ovgmJob().c;
      G=JSON.parse(JSON.stringify(G));
      worldReset();migrateDraft();
      assert.equal(day,G.day);assert(ovgmOwn(target,club));
    }
    const h=G.ovl[target].h[0];
    // old→new: US and Japan can still be playing when the domestic office closes.
    if(h.y>=start&&h.y>reviewed&&!ovgmAwaitTitle()){
      for(const lg of OVGM_LEAGUES){
        const row=G.ovl[lg].h.find(x=>x.y===h.y);
        assert(row?.rules&&row.board?.length===OVL_C[lg].length,lg+' '+h.y);
        assert(row.po.includes(row.ch));
        if(lg==='MLB'||lg==='NPB'){
          assert.equal(lg==='MLB'?row.usCal:row.jpCal,26);
          assert.equal(row.scores.reduce((n,d)=>n+(d?.length||0)/3,0),lg==='MLB'?2430:858);
          assert.equal(row.post.at(-1)[0][0],lg==='MLB'?ovusRoundDates(h.y,0,3)[0]:ovjpPostDates(h.y,4)[0]);
        }
        const d=ovgmDraft(lg,h.y);
        assert(d?.done);
        assert.equal(new Set(d.picks.map(p=>p.x)).size,d.rounds*d.order.length);
      }
      reviewed=h.y;
      console.log('PASS overseas season',target,h.y,'champion',h.ch,'GM',h.board[0].decision);
    }
  }
  assert.equal(drafts,years);
  assert.equal(reviewed,start+years-1);
  assert(ovgmCompact().some(e=>e.ogDraft));
  console.log('PASS calendar, 40-man, drafts, rookie development, saves and GM reviews',target,years);
}`)(assert,league,years,seed);
