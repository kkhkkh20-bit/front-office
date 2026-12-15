'use strict';
// Compare consecutive January files from one perf-long-save-1204.cjs career.
// node tools/check-long-history-1215.cjs path/to/long-{1..21}.json
// Top-league totals stay separate by year. Older minor-league seasons can
// collapse by club. Count both roles, as twSwap moves rows to or from tw.hist.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const digest=data=>crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');

function records(player,until,fields){
  const book={};
  for(const [pitching,rows] of [[!!player.isP,player.hist],[!player.isP,player.tw?.hist]]){
    for(const row of rows||[]){
      if(row.y>=until||!['1군','퓨처스'].includes(row.lvl))continue;
      assert((row.y2??row.y)<until,'aggregate overlaps the incoming season');
      const counts=fields[Number(pitching)].map(k=>row[k]??0);
      assert(counts.every(Number.isFinite),'non-numeric season total');
      if(!counts.some(Boolean))continue; // Empty row for the new role.
      const key=[pitching?'P':'B',row.lvl==='1군'?row.y:'minors',row.t].join('/');
      const group=book[key]??={counts:counts.map(()=>0),years:[]};
      counts.forEach((n,i)=>group.counts[i]+=n);
      if(row.pa||row.outs)group.years=[...new Set(group.years.concat(row.obsY||[row.y]))].sort();
    }
  }
  return book;
}

function snapshot(game,prev,engine){
  const {fields,keep}=engine(game);
  const {year,startY}=game;
  if(prev){
    assert.equal(year,prev.year+1,'consecutive January files required');
    assert.equal(startY,prev.startY,'different starting years');
  }
  assert.equal(year-startY,game.perfSeason,'January season number');
  const start=Math.max(startY,year-keep);
  const years=Array.from({length:year-start},(_,i)=>String(i+start));
  const state={year,startY,players:new Map(),compared:0};
  for(const key of ['pitchY','batPY']){
    assert.deepEqual(Object.keys(game[key]),years,key+' retained years at '+year);
    state[key]={};
    for(const y of years){
      const hash=digest(game[key][y]);
      if(prev&&+y<prev.year)assert.equal(hash,prev[key][y],key+' changed at '+y);
      state[key][y]=hash;
    }
  }
  for(const [id,p] of Object.entries(game.players)){
    if(prev?.players.has(id)){
      assert.deepEqual(records(p,prev.year,fields),prev.players.get(id),'changed history for player '+id+' going into '+year);
      state.compared++;
    }
    const current=records(p,year,fields);
    if(Object.keys(current).length)state.players.set(id,current);
  }
  if(prev)assert(state.compared>0,'no overlapping player histories');
  return state;
}

if(require.main===module){
  const files=process.argv.slice(2);
  assert(files.length>=2,'Pass at least two consecutive January snapshots');
  const engine=new Function('verify',fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8')+`
    return game=>{
      G=game;worldReset();
      FO_RNG=()=>{throw Error('history check used game RNG');};
      const o=dobj(G.day);
      verify.deepEqual([o.y,o.m,o.d],[G.year,1,1]);
      verify.equal(pitchLedgerTrim(),0,'January ledgers not already trimmed');
      return {fields:[Object.keys(ZB),Object.keys(ZP)],keep:PITCH_KEEP_Y};
    };`)(assert);
  let prev=null,compared=0;
  for(const file of files){
    prev=snapshot(JSON.parse(fs.readFileSync(file,'utf8')),prev,engine);
    compared+=prev.compared;
    const years=Object.keys(prev.pitchY);
    console.log('PASS',path.basename(file),prev.year,prev.compared,'overlapping histories, pitch years',years[0],years.at(-1));
  }
  console.log('PASS',files.length,'snapshots,',compared,'overlapping player histories');
}
module.exports={records,snapshot};
