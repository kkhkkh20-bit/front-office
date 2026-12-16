'use strict';
// Fast, deterministic invariants for careers long enough to receive an offer.
// No newGame, day advancement, or user save required. For full-season play use
// check-overseas-career-1215.cjs. Run after building dist/engine.js.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8');
new Function('assert',engine+String.raw`{
  let draws=0;
  FO_RNG=()=>{draws++;return .48;};
  G={year:2026,startY:2026,day:0,ovl:{}};

  // Include all rotation slots, leap years and the non-leap year 2100.
  function checkSchedule(lg,year){
    const us=lg==='MLB',n=us?30:12;
    const grid=us?ovusGrid(year):ovjpGrid(year);
    const [begin,end]=ovgmBounds(lg,year,{usCal:OVUS_CAL,jpCal:OVJP_CAL});
    assert.equal(grid.length,end-begin+1);
    assert.equal(dobj(begin).w,us?3:5);
    assert.equal(dobj(end).w,us?0:4);
    if(us)assert.equal(dobj(ovusDraftDate(year)).w,6);
    for(const side of [0,1]){
      const rounds=us?[0,1,2,3].map(i=>ovusRoundDates(year,side,i)):
        [side*2,side*2+1,4].map(i=>ovjpPostDates(year,i));
      let last=end;
      for(const stage of rounds)for(const day of stage){
        assert(day>last,lg+' '+year+' overlapping playoff dates');
        last=day;
      }
      assert.equal(dobj(last).y,year);
    }

    const records=Array.from({length:n},()=>({games:0,home:0,div:0,cross:0,vs:Array(n).fill(0)}));
    let games=0;
    for(const day of grid){
      const seen=new Set();
      for(const [a,b] of day){
        assert.notEqual(a,b);
        assert(!seen.has(a)&&!seen.has(b),lg+' '+year+' team booked twice');
        seen.add(a);seen.add(b);games++;records[a].home++;
        for(const [i,j] of [[a,b],[b,a]]){
          const t=records[i];
          t.games++;t.vs[j]++;
          if(OVL_C[lg][i][2]===OVL_C[lg][j][2])t.div++;
          if((i<n/2)!==(j<n/2))t.cross++;
        }
      }
    }
    for(const [i,t] of records.entries()){
      assert.equal(t.games,us?162:143);
      assert(us?t.home===81:[71,72].includes(t.home));
      assert.equal(t.div,us?52:125);
      assert.equal(t.cross,us?48:18);
      for(const [j,count] of t.vs.entries()){
        if(i===j){assert.equal(count,0);continue;}
        const same=OVL_C[lg][i][2]===OVL_C[lg][j][2];
        if(!us){assert.equal(count,same?25:3);continue;}
        const rival=i<15?OVUS_RIVAL[i]:OVUS_RIVAL.indexOf(i);
        if((i<15)!==(j<15))assert.equal(count,j===rival?6:3);
        else if(same)assert.equal(count,13);
        else assert([6,7].includes(count));
      }
    }
    return games;
  }
  let games=0;
  for(let year=2026;year<2126;year++){
    G.year=year;
    for(const lg of ['MLB','NPB'])games+=checkSchedule(lg,year);
  }
  assert.equal(games,328800);
  console.log('PASS 100 years, 4200 team schedules, regular games and playoff dates',games);

  // Compare every season with the untrimmed career after a JSON round trip.
  // The fixture covers starters, relievers, hitters, awards and multiple moves.
  const scores=x=>['KBO',...OVGM_LEAGUES].map(lg=>fameIn(x,lg)).concat(fameOf(x));
  let ratings=0,changes=0;
  for(let i=0;i<120;i++){
    G={year:2026,startY:2026,day:0,abroad:[],history:[],ntArc:[],players:{}};
    const P=i%2,base={i:4500000+i,n:'검증',o:'us',na:'미국',P,t:i%6===0?'s':'r',m:0};
    if(P)base.ro=i%3===0?'SP':'RP';
    const log=[],start=20+i%11;
    let e={...base,L:[]};
    for(let j=0;j<20;j++){
      G.year=2026+j;G.day+=364;
      const lg=OVGM_LEAGUES[(Math.floor(j/4)+i)%4],q=(i*32+j*37)%90;
      const sample=P?{outs:195+q,er:16+q%17,g:39+q%24}:
        {pa:334+q,ab:300+q,g:102+q%31,h:87+q%36,d:14+q%10,tr:3,hr:11+q%18,bb:30,hbp:3,sf:1};
      const h={y:G.year,l:WPS_LV[lg],c:0,...sample};
      if((i+j)%13===0)h.aw=['MVP'];
      if((i+j)%11===0)h.aw=['GG'];
      log.push(h);e.L.push(h);
      if(e.lg&&e.lg!==lg)changes++;
      e.lg=lg;e.a=start+j;
      if(lg==='MLB')e.m+=h.g;
      const expected=scores({...base,m:e.m,a:e.a,lg,L:log});
      ovrKeepLines(e);
      e=JSON.parse(JSON.stringify(e));
      const actual=scores(e);
      assert(e.L.length<=OVR.keep);
      assert(actual.every(v=>Number.isInteger(v)&&v>=0&&v<=1000));
      assert.deepEqual(actual,expected,'player '+i+' season '+j);
      ratings+=actual.length;
    }
  }
  assert.equal(draws,0);
  assert.equal(changes,480);
  assert.equal(ratings,14400);
  console.log('PASS 120 players over 20 seasons, 480 league moves, unchanged ratings',ratings);
}`)(assert);
