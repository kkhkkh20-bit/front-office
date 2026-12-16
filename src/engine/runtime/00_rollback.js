/* One synchronous transaction. The object graph includes shared mail, pending decisions,
   postseason series and (in a settlement) Maps and Sets. Keep original references and
   property order. There is no global snapshot or cross-game invalidation. */
function stateRollback(){
  const nodes=new Map(), roots=[];
  function remember(o){
    if(!o||typeof o!=='object'||nodes.has(o))return null;
    if(o instanceof Map||o instanceof Set){
      const row={items:[...o]};
      nodes.set(o,row);
      return row;
    }
    const ks=Object.keys(o), n=ks.length, len=Array.isArray(o)?o.length:null;
    // Array indices precede other enumerable names. Holes and extra keys need keys + values.
    const dense=len===n&&(!n||ks[n-1]===String(n-1));
    const vs=dense?o.slice():new Array(n);
    if(!dense)for(let i=0;i<n;i++)vs[i]=o[ks[i]];
    const row={ks:dense?null:ks,vs,len};
    nodes.set(o,row);
    return row;
  }
  function take(o){
    const s=remember(o);
    if(!s)return;
    if(s.items){
      if(o instanceof Map)for(const [k,v] of s.items){ take(k); take(v); }
      else for(const item of s.items)take(item);
      return;
    }
    const vs=s.vs;
    for(let i=0;i<vs.length;i++){
      const x=vs[i];
      if(x&&typeof x==='object')take(x);
    }
  }
  function watch(o,keys){
    if(!o)return;
    for(const k of keys){
      const v=o[k];
      roots.push([o,k,Object.hasOwn(o,k),v]);
      if(Array.isArray(v)&&v.length>60){
        // Long news, mail and event lists: keep order and size, plus both editable ends.
        if(remember(v))for(let i=0;i<30;i++){ take(v[i]); take(v[v.length-1-i]); }
      }else take(v);
    }
  }
  function player(p,bulk=false){
    if(!p||typeof p!=='object'||nodes.has(p))return;
    // A whole league at once would keep too many small arrays live. Infrequent
    // settlement snapshots use one string per player and retain career row identity.
    const backup=bulk
      ?{json:JSON.stringify(p),rows:Array.isArray(p.hist)?p.hist.slice():null}
      :{tree:playerRollbackTree(p)};
    nodes.set(p,backup);
  }
  function restore(){
    apDirty();
    for(const [o,s] of nodes){
      if(s.tree){ restorePlayerTree(s.tree); continue; }
      if(s.json){
        const data=JSON.parse(s.json);
        if(s.rows)for(let i=0;i<s.rows.length;i++){
          const row=s.rows[i];
          if(!row||typeof row!=='object'||!data.hist[i]||Array.isArray(row))continue;
          rollbackFields(row,Object.keys(data.hist[i]),Object.values(data.hist[i]),null);
          data.hist[i]=row;
        }
        rollbackFields(o,Object.keys(data),Object.values(data),null);
        continue;
      }
      if(s.items){
        o.clear();
        if(o instanceof Map)for(const [k,v] of s.items)o.set(k,v);
        else for(const x of s.items)o.add(x);
        continue;
      }
      rollbackFields(o,s.ks,s.vs,s.len);
    }
    for(const [o,k,had,v] of roots)if(had)o[k]=v;else delete o[k];
  }
  return {take,watch,remember,player,restore};
}

/* Players are JSON trees, often with hundreds of numeric arrays (spray charts,
   game logs, career rows). Keep a slice of each one, not a string or a Map entry
   per array. Capture every season, including old rows that can be edited in place. */
function playerRollbackTree(o){
  if(Array.isArray(o)){
    const vs=o.slice();
    for(let i=0;i<vs.length;i++){
      const x=vs[i];
      if(x&&typeof x==='object')vs[i]=playerRollbackTree(x);
    }
    return {o,ks:null,vs};
  }
  const ks=Object.keys(o),vs=new Array(ks.length);
  for(let i=0;i<ks.length;i++){
    const x=o[ks[i]];
    vs[i]=x&&typeof x==='object'?playerRollbackTree(x):x;
  }
  return {o,ks,vs};
}
function restorePlayerTree(s){
  rollbackFields(s.o,s.ks,s.vs,s.ks?null:s.vs.length,true);
  return s.o;
}
function rollbackFields(o,ks,vs,len,tree=false){
  // Recreate enumeration order only on failure. Frozen values already match.
  for(const k of Object.keys(o))if(Object.getOwnPropertyDescriptor(o,k)?.configurable)delete o[k];
  for(let i=0;i<vs.length;i++){
    if(!ks&&!Object.hasOwn(vs,i))continue;
    const k=ks?ks[i]:i, x=vs[i];
    const v=tree&&x&&typeof x==='object'?restorePlayerTree(x):x;
    if(k==='__proto__'&&!Object.hasOwn(o,k))Object.defineProperty(o,k,{value:v,writable:true,enumerable:true,configurable:true});
    else if(!Object.is(o[k],v)||!Object.hasOwn(o,k))o[k]=v;
  }
  if(len!=null&&o.length!==len)o.length=len;
}

const BOX_UNDO_KEYS=[
  'mail','stops','mailSeq','evs','evf','evlog','evRecent','evSeq','news','newsSeq',
  'pr','wire','ownerLog','iv','ivSeq','reporters','feats','featN','featSeq','gbest',
  'spend','memoL','autoLog','relPlay','injWeek','mchEv'
];
// A failed game must not leave player load, decisions or a partial score behind.
function boxSnap(g){
  const {h,a}=g.S;
  return matchRollback(h.tid,h.box.keys(),a.tid,a.box.keys());
}
function matchRollback(home,homeIds,away,awayIds){
  const snap=stateRollback();
  snap.watch(G,BOX_UNDO_KEYS);
  snap.watch(G.sea,['rec','tl']);
  for(const [tid,ids] of [[home,homeIds],[away,awayIds]]){
    snap.take(team(tid));
    for(const id of ids)snap.player(G.players[id]);
  }
  return snap.restore;
}

// A signing can also transfer a compensation player from any bidder. Capture
// every possible destination before evaluating offers, including meeting quotes.
// The selling club may receive the transfer and update the players left behind.
function faSigningUndo(p,offers,meeting,force){
  const clubs=new Set([p.faFrom]);
  for(const list of [offers,meeting])if(list)for(const o of list)clubs.add(o.tid);
  if(force)clubs.add(force.tid);
  return settlementUndo({clubs,signing:p});
}

// FA signings and individual playoff games do not run a world day, season
// change or settlement. Keep the roots of the independent leagues, amateur
// schedules, farm scores and archived boxes without descending into them.
// keepGame may trim an old play log or replace the list, so also keep each
// existing record's fields. A regular-season tiebreak uses the full snapshot.
function transactionBooks(game,snap){
  for(const k of ['ovr','ovl','hs4','hs5','amU','amF','amL','campA','fl','gamesOff']){
    snap.remember(game[k]);
  }
  if(Array.isArray(game.games)){
    snap.remember(game.games);
    for(const record of game.games)snap.remember(record);
  }
}

function settlementUndo(scope){
  const game=G, snap=stateRollback();
  if(scope)transactionBooks(game,snap);
  // Settlement leaves older archive records untouched. Keep their containers
  // (insertions and removals must roll back), and capture recent rows in full.
  if(game&&Number.isInteger(game.year)){
    const cut=game.year-1, yearKey=/^\d{4}$/;
    function shelf(o,depth,yearKeys=false){
      if(!o||typeof o!=='object'||o instanceof Map||o instanceof Set){ snap.take(o); return; }
      const s=snap.remember(o);
      if(!s)return;
      for(let i=0;i<s.vs.length;i++){
        const x=s.vs[i];
        if(!x||typeof x!=='object')continue;
        if(!Array.isArray(x)&&typeof x.y==='number'&&x.y<cut)continue;
        if(yearKeys&&s.len==null&&yearKey.test(s.ks[i])&&+s.ks[i]<cut)continue;
        if(depth>0)shelf(x,depth-1);else snap.take(x);
      }
    }
    // Pitch ledgers only receive current-season deltas (applyGame). Year
    // turnover can delete a whole season, so retain all ledger keys and values.
    for(const k of ['awards','psSer','allStars','dlog','pitchY','batPY'])shelf(game[k],0,true);
    // Four-digit player IDs in arch and plog are not years.
    for(const k of ['arch','moves','history','cupAlb'])shelf(game[k],0);
    shelf(game.clubHist,1);
    if(game.plog)shelf(game.plog.p,1);
  }
  const players=game&&game.players;
  if(players&&typeof players==='object'&&!Array.isArray(players)&&!(players instanceof Map)&&!(players instanceof Set)){
    const s=snap.remember(players);
    if(s)for(const p of s.vs){
      // Every player retains all direct fields. Include nested data for the
      // signing, both sides of any compensation, or all rostered players for
      // playoff games (the next series may open and set two other entries).
      const full=!scope||!p||(scope.clubs
        ? p===scope.signing||scope.clubs.has(p.team)
        : p.team!=null);
      if(full)snap.player(p,true);
      else snap.remember(p);
    }
  }
  snap.take(game);
  return ()=>{ G=game; snap.restore(); };
}
