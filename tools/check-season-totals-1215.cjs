/* Check unedited postseason snapshots made by perf-long-save-1204.cjs.
   SNAP_POST=1 SEASONS=2 SNAP=1,2 OUT=<dir> node tools/perf-long-save-1204.cjs
   node tools/check-season-totals-1215.cjs --history <dir>/long-1-post.json <dir>/long-2-post.json
   With --history, use a newly simulated postseason with per-game scores and its January report.
   Add --reload to run both files through the current dist/engine.js twice before checking.
   Add --roles to reconcile the pitching chart. Only use --allow-unknown with --roles
   for old saves that lost the game logs of departed mixed-role pitchers.
   Omit --history to check a season before the following January has been saved. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {parseArgs}=require('node:util');
// The legacy roster and calendar can be repaired on the first load. A second
// load must be byte-stable, leave the results intact and use no main draws.
function checkpointLoader(source){
  const restore=new Function('verifyCheckpoint',source+`
    DEMO.on=false;
    return (game,label)=>{
      let draws=0;
      G=game;worldReset();
      FO_RNG=()=>{draws++;return .5;};
      migrateDraft();
      verifyCheckpoint.equal(draws,0,label+' used the main RNG');
      return G;
    };`)(assert);
  const digest=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
  const scores=g=>digest(JSON.stringify([g.year,g.day,g.user,g.sea?.rec,g.sea?.tl,g.sea?.roleStarts,
    g.games?.map(b=>[b.gid,b.day,b.home,b.away,b.hs,b.as])]));
  return (game,label)=>{
    const original=scores(game);
    const first=restore(game,label);
    assert.equal(scores(first),original,label+' changed dates, teams or scores');
    const saved=JSON.stringify(first);
    const again=restore(JSON.parse(saved),label);
    assert.equal(digest(JSON.stringify(again)),digest(saved),label+' changed on second load');
    return again;
  };
}

// The postseason starts in the first file. The following January has both
// the completed bracket and the independent season summary shown to the GM.
function verifyPostseason(history,last,stats){
  const {y,champ,runner,ps}=history;
  assert.equal(last?.y,y,y+' closing report');
  assert.equal(last.ps?.y,y,y+' closing bracket');
  assert.equal(ps?.y,y,y+' archived bracket');
  assert.deepEqual([last.ps.champ,last.ps.runner],[champ,runner],y+' summary finalists');
  assert.deepEqual(ps.ks?.slice(0,2),[champ,runner],y+' series finalists');
  assert.ok(ps.ks[2]===4&&ps.ks[3]<4,y+' championship wins');
  assert.ok(ps.days?.ks,y+' final missing');
  let games=0;
  for(const [round,{d,h,p}] of Object.entries(ps.days)){
    if(/^tb/.test(round))continue; // Regular-season tiebreak results use tbRes.
    const label=y+' '+round;
    assert.deepEqual(last.ps[round],ps[round],label+' series summary');
    assert.deepEqual(last.ps.days?.[round],ps.days[round],label+' series scores');
    const [winner,other,w,l]=ps[round];
    assert.ok(stats.has(winner)&&stats.has(other)&&winner!==other,label+' series clubs');
    assert.ok(d.length>0&&d.length===h.length&&p?.length===d.length,label+' series log');
    assert.equal(ps.resD?.[round],d.at(-1),label+' last game date');
    const tally=[0,0];
    for(let i=0;i<d.length;i++){
      assert.ok(Number.isSafeInteger(d[i])&&(i===0||d[i]>d[i-1]),label+' dates');
      assert.ok(h[i]===winner||h[i]===other,label+' home club');
      assert.ok(p[i].length===2&&p[i].every(n=>Number.isSafeInteger(n)&&n>=0),label+' score');
      const [home,away]=p[i];
      if(home!==away){
        const seriesWinnerWon=(home>away)===(h[i]===winner);
        tally[seriesWinnerWon?0:1]++;
      }
      if(round==='ks'&&i+1<d.length)assert.ok(Math.max(...tally)<4,label+' game after title');
      games++;
    }
    assert.deepEqual(tally,[w,l],label+' wins from home and away scores');
  }
  return games;
}

// A completed game can be counted for both teams even when writing the user box fails.
// Compare multisets to keep same-score doubleheaders. The latest 25 boxes must link back too.
function verifyUserGames(g){
  const {user,sea}=g,log=sea.tl[user];
  if(g.unemp||!log?.length)return;
  const label=g.year+' club '+user+' schedule',regular=k=>!/차전|결정전|시범|친선|연습|올스타/.test(k||'');
  const entries=(sea.ulog||[]).filter(x=>regular(x.k));
  const pending=new Map(),ids=new Map();
  const key=(d,h,a,hs,as,res)=>[d,h,a,hs,as,res].join('/');
  for(const x of entries){
    const k=key(x.d,x.h,x.a,x.hs,x.as,x.res);
    pending.set(k,(pending.get(k)||0)+1);
    if(x.gid!=null){
      assert.ok(!ids.has(x.gid),label+' duplicate game ID '+x.gid);
      ids.set(x.gid,k);
    }
  }
  for(const [result,us,them,home,op,d] of log){
    const k=key(d,home?user:op,home?op:user,home?us:them,home?them:us,result>0?'승':result<0?'패':'무');
    const n=pending.get(k);
    assert.ok(n,label+' missing '+k);
    if(n===1)pending.delete(k);else pending.set(k,n-1);
  }
  assert.equal(pending.size,0,label+' extra '+pending.keys().next().value);
  for(const box of g.games||[]){
    if(!regular(box.kind)||box.gid==null)continue;
    assert.equal(ids.get(box.gid),key(box.day,box.home,box.away,box.hs,box.as,box.res),label+' box '+box.gid);
  }
}

// Combine real role lines with the independent first-team totals assembled
// below. Fresh seasons must be fully attributed. A legacy save may declare
// that it has missing splits, but no appearance or out may disappear.
function roleReader(source){
  return new Function(source+`
    DEMO.on=false;
    return (game,ids)=>{
      G=game;worldReset();
      let draws=0;FO_RNG=()=>{draws++;return .5;};
      const league=cchLeague(G.year);
      const lines=ids.map(id=>cchRoles(id,league));
      return {draws,lines};
    };`)();
}
function verifyRoles(game,stats,read,legacy=false){
  const ids=Array.from(stats.keys());
  const fingerprint=()=>require('node:crypto').createHash('sha256').update(JSON.stringify(game)).digest('hex');
  const start=fingerprint(),{draws,lines}=read(game,ids);
  assert.equal(draws,0,'Pitching chart used the main RNG');
  assert.equal(fingerprint(),start,'Pitching chart changed the save');
  assert.equal(lines.length,ids.length);
  let unknown=0,outs=0;
  for(const [i,id] of ids.entries()){
    const label=game.year+' club '+id,expected=stats.get(id).pit;
    const roles=lines[i];
    assert.ok(roles?.sp&&roles?.rp&&roles?.unknown,label+' missing role breakdown');
    const {sp,rp,unknown:other}=roles;
    for(const key of ['g','outs','bf','h','hr','so','bb','er','w','l','sv','hld']){
      const values=[sp[key],rp[key],other[key]];
      assert.ok(values.every(v=>Number.isSafeInteger(v)&&v>=0),label+' invalid role '+key);
      assert.equal(values[0]+values[1]+values[2],expected[key],label+' role total '+key);
      if(!other.g)assert.equal(other[key],0,label+' unattributed '+key);
    }
    assert.ok(sp.g<=expected.gs&&rp.g<=expected.g-expected.gs,label+' starter/reliever count');
    if(!legacy)assert.equal(other.g,0,label+' unknown roles');
    if(expected.outs)for(const side of [sp,rp]){
      assert.ok(Math.abs(side.share-100*side.outs/expected.outs)<1e-8,label+' role share');
    }
    unknown+=other.g;outs+=other.outs;
  }
  return {unknown,outs};
}

function verify(g,january,readRoles,legacy){
  const y=g.year,season=g.sea;
  assert.equal(season?.y,y);
  assert.equal(g.cal?.y,y);
  assert.equal(g.perfPost,y,'Expected a SNAP_POST snapshot');
  assert.equal(g.ps?.y,y,'Postseason year');
  // Future expansion clubs can already have a roster and an empty game log.
  const ids=Object.keys(season.tl).filter(k=>season.tl[k]?.length).map(Number);
  assert.ok(ids.length>=2);
  const clubs=new Set(g.teams.map(t=>t.id));
  verifyUserGames(g);
  const stats=new Map(ids.map(id=>[id,{bat:{},pit:{}}]));
  const addRows=(rows,isPitcher,archive)=>{
    for(const h of rows||[]){
      if(!h||h.y!==y||h.y2||h.src==='import'||(!archive&&h.lvl!=='1군'))continue;
      const club=stats.get(h.t);
      assert.ok(club,`${y} first-team row for inactive club ${h.t}`);
      const target=isPitcher?club.pit:club.bat;
      for(const key of ['h','hr','so','bb','hbp',...(isPitcher?['bf','w','l','gs','er','g','outs','sv','hld']:['pa','r','rbi'])]){
        const n=h[key]===undefined?0:h[key];
        assert.ok(Number.isSafeInteger(n)&&n>=0,`${y} club ${h.t} invalid ${key}`);
        target[key]=(target[key]||0)+n;
      }
    }
  };
  // Keep every stint for its actual club, plus the other side of two-way careers.
  for(const p of Object.values(g.players)){
    addRows(p.hist,p.isP,false);
    addRows(p.tw?.hist,!p.isP,false);
  }
  for(const p of Object.values(g.arch||{})){
    if(g.players[p.id])continue;
    addRows(p.rows,p.isP,true);
    addRows(p.tw?.rows,p.tw?.isP,true);
  }
  for(const row of Object.values(g.archRest||{}))addRows([row],row.isP,true);
  const roleStats=readRoles?verifyRoles(g,stats,readRoles,legacy):null;
  const unmatched=new Map();
  let games=0,runs=0,homers=0;
  for(const id of ids){
    const log=season.tl[id],record=season.rec[id],label=`${y} club ${id}`;
    const {bat,pit}=stats.get(id);
    assert.ok(clubs.has(id),label);
    let w=0,l=0,t=0,scored=0,allowed=0,hr=0,against=0;
    for(const [result,us,them,home,other,day,ours,theirs] of log){
      assert.ok(stats.has(other)&&other!==id,label+' opponent');
      assert.ok([us,them,day,ours,theirs].every(n=>Number.isSafeInteger(n)&&n>=0),label+' box score');
      assert.ok(ours<=us&&theirs<=them&&(home===0||home===1),label+' home runs or venue');
      assert.equal(result,Math.sign(us-them),label+' result');
      if(result>0)w++;else if(result<0)l++;else t++;
      scored+=us;allowed+=them;hr+=ours;against+=theirs;
      // Count both copies, including identical scores on a doubleheader date.
      const key=(home?[day,id,other,us,them,ours,theirs]:[day,other,id,them,us,theirs,ours]).join('/');
      const balance=(unmatched.get(key)||0)+(home?1:-1);
      if(balance)unmatched.set(key,balance);else unmatched.delete(key);
      if(home)games++;
    }
    assert.deepEqual([record.w,record.l,record.t],[w,l,t],label+' standings');
    assert.deepEqual([pit.w,pit.l,pit.gs],[w,l,log.length],label+' decisions and starts');
    assert.deepEqual([bat.r,bat.hr,pit.hr],[scored,hr,against],label+' runs and home runs');
    assert.ok(pit.er<=allowed&&bat.rbi<=scored,label+' earned runs or RBI');
    runs+=scored;homers+=hr;
  }
  assert.equal(unmatched.size,0,`${y} unmatched game ${unmatched.keys().next().value}`);
  const total=(side,k)=>ids.reduce((n,id)=>n+stats.get(id)[side][k],0);
  for(const k of ['pa','h','hr','so','bb','hbp']){
    assert.equal(total('bat',k),total('pit',k==='pa'?'bf':k),`${y} league ${k}`);
  }
  let postseason=0;
  if(january){
    assert.equal(january.year,y+1);
    const history=january.history.filter(h=>h.y===y);
    assert.equal(history.length,1,`${y} history`);
    const {order,champ,runner}=history[0];
    assert.equal(order.length,ids.length);
    assert.deepEqual(new Set(order.map(row=>row.tid)),new Set(ids));
    assert.ok(stats.has(champ)&&stats.has(runner)&&champ!==runner,`${y} finalists`);
    postseason=verifyPostseason(history[0],january.last,stats);
    for(const {tid,w,l,t} of order){
      const rec=season.rec[tid];
      assert.deepEqual([w,l,t],[rec.w,rec.l,rec.t],`${y} club ${tid} history`);
    }
  }
  console.log(`PASS ${y} · ${ids.length} clubs · ${games} games · ${runs} runs · ${homers} HR`+(january?' · history · '+postseason+' postseason games':'')+
    (roleStats?' · unknown roles '+roleStats.unknown+' appearances / '+roleStats.outs+' outs':''));
}

if(require.main===module){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{history:{type:'boolean'},reload:{type:'boolean'},roles:{type:'boolean'},'allow-unknown':{type:'boolean'}}});
  assert.ok(positionals.length,'Pass at least one long-<n>-post.json file');
  assert.ok(!values['allow-unknown']||values.roles,'--allow-unknown requires --roles');
  const source=values.reload||values.roles?fs.readFileSync(require('node:path').resolve(__dirname,'../dist/engine.js'),'utf8'):null;
  const restore=values.reload?checkpointLoader(source):g=>g;
  const readRoles=values.roles?roleReader(source):null;
  const read=file=>restore(JSON.parse(fs.readFileSync(file,'utf8')),file);
  for(const file of positionals){
    if(values.history)assert.match(file,/-post\.json$/);
    verify(read(file),values.history?read(file.replace(/-post\.json$/,'.json')):null,readRoles,values['allow-unknown']);
  }
}
module.exports={checkpointLoader,roleReader,verifyRoles};
