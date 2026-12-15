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
  const state={year,startY,fields,players:new Map(),compared:0};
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

// Count every top-league season once. A retired player can still have a
// shadow archive after returning. An early expansion slot can have no games.
function clubHistory(game,fields,previous=null){
  const {startY,year,tsArch,players}=game;
  const years=Array.from({length:year-startY},(_,i)=>String(startY+i));
  assert(years.length>0&&tsArch,'expected archived seasons');
  assert.deepEqual(Object.keys(tsArch),years,'club archive years at '+year);
  const totals=new Map(), hashes={}, tags=['b','p'];
  function add(rows,pitching,archived){
    const role=Number(!!pitching);
    for(const h of rows||[]){
      if(h.src==='import'||h.y<startY||h.y>=year||h.y2||(!archived&&h.lvl!=='1군'))continue;
      const key=h.y+'/'+h.t+'/'+tags[role];
      assert(tsArch[h.y]?.[h.t]?.g>0,'record outside the league '+key);
      const a=totals.get(key)||{};
      for(const k of fields[role]){
        const n=h[k]??0;
        assert(Number.isSafeInteger(n)&&n>=0,'invalid player stat '+key+'/'+k);
        a[k]=(a[k]??0)+n;
      }
      totals.set(key,a);
    }
  }
  for(const p of Object.values(players)){
    add(p.hist,p.isP,false);
    add(p.tw?.hist,!p.isP,false);
  }
  for(const [id,p] of Object.entries(game.arch||{})){
    if(players[id])continue;
    add(p.rows,p.isP,true);
    add(p.tw?.rows,p.tw?.isP,true);
  }
  for(const r of Object.values(game.archRest||{}))add([r],r.isP,true);

  let clubs=0, cells=0;
  for(const y of years){
    const history=game.history.filter(s=>s.y===+y);
    assert.equal(history.length,1,'archived table '+y);
    const order=history[0].order, ranks=new Map(order.map(r=>[r.tid,r]));
    const active=tsArch[y].flatMap((t,id)=>t?.g?[id]:[]);
    assert(active.length>0,'empty standings '+y);
    assert.deepEqual(order.map(r=>r.tid).sort((a,b)=>a-b),active,'active clubs '+y);
    const league={b:{},p:{}};
    let scored=0, allowed=0, wins=0, losses=0;
    const rows=[];
    for(const id of active){
      const x=tsArch[y][id], {w,l,t}=ranks.get(id), label=y+'/'+id;
      assert.deepEqual([x.g,x.p.gs,x.p.w,x.p.l,x.b.r],[w+l+t,x.g,w,l,x.rs],'team totals '+label);
      assert(x.p.er<=x.ra,'earned runs '+label);
      scored+=x.rs;allowed+=x.ra;wins+=w;losses+=l;
      const values=[id,w,l,t,x.rs,x.ra];
      for(const [i,tag] of tags.entries()){
        const key=label+'/'+tag;
        for(const k of fields[i]){
          const n=totals.get(key)?.[k]??0;
          assert.equal(x[tag][k],n,'archived stat '+key+'/'+k);
          league[tag][k]=(league[tag][k]??0)+n;
          values.push(n);
          cells++;
        }
      }
      rows.push(values);
      clubs++;
    }
    assert.equal(scored,allowed,'league runs '+y);
    assert.equal(wins,losses,'league decisions '+y);
    for(const k of ['pa','h','hr','so','bb','hbp']){
      assert.equal(league.b[k],league.p[k==='pa'?'bf':k],'league totals '+y+'/'+k);
    }
    hashes[y]=digest(rows);
    if(previous?.[y])assert.equal(hashes[y],previous[y],'rewritten archived season '+y);
  }
  return {hashes,clubs,cells};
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
  let prev=null,compared=0,archive=null;
  for(const file of files){
    const game=JSON.parse(fs.readFileSync(file,'utf8'));
    prev=snapshot(game,prev,engine);
    archive=clubHistory(game,prev.fields,archive?.hashes);
    compared+=prev.compared;
    const years=Object.keys(prev.pitchY);
    console.log('PASS',path.basename(file),prev.year,prev.compared,'overlapping histories, pitch years',years[0],years.at(-1),
      archive.clubs,'club-years,',archive.cells,'archived stats');
  }
  console.log('PASS',files.length,'snapshots,',compared,'overlapping player histories');
}
module.exports={records,snapshot,clubHistory};
