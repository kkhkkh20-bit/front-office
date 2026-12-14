/**
 * Assign one batter to each position from a score matrix in roster order.
 * scores[i][j] rates batter i at positions[j]. The output maps position names
 * to row indices and keeps the original pick order. No player state is read.
 */
export function assignLineup(positions,scores,allowSlide=true){
  const choices=scores.map((score,index)=>({score,index,used:false}));
  const slots=Array(positions.length).fill(null), picks=[];
  // Greedy placement uses position order, then roster order to break a tie.
  // Leave DH until every fielding position has a starter.
  while(picks.length<positions.length){
    let best=null, spot=-1, high=-1e9;
    for(let j=0;j<positions.length;j++){
      if(slots[j]||(positions[j]==='DH'&&picks.length<positions.length-1))continue;
      for(const c of choices)if(!c.used&&c.score[j]>high){
        best=c; spot=j; high=c.score[j];
      }
    }
    if(!best)break;
    best.used=true;
    slots[spot]=best;
    picks.push(spot);
  }
  const filled=picks.slice().sort((a,b)=>a-b);
  for(let pass=0;pass<6;pass++){
    let better=false;
    for(let i=0;i<filled.length;i++)for(let j=i+1;j<filled.length;j++){
      const a=filled[i], b=filled[j], x=slots[a], y=slots[b];
      if(y.score[a]+x.score[b]>x.score[a]+y.score[b]+.3){
        slots[a]=y; slots[b]=x; better=true;
      }
    }
    for(const pos of filled){
      const x=slots[pos];
      for(const q of choices)if(!q.used&&q.score[pos]>x.score[pos]+.3){
        x.used=false; q.used=true; slots[pos]=q; better=true;
        break;
      }
    }
    if(allowSlide&&lineupSlide(slots,filled,choices))better=true;
    if(!better)break;
  }
  // Downstream code enumerates the object in original pick order.
  const ln={};
  for(const j of picks)ln[positions[j]]=slots[j].index;
  return ln;
}

// A starter can slide from b to a, freeing b for a bench player. Choose the
// best such move, not just a pair swap. Preserve the original tie-breaking
// even if adding a base to two different scores rounds to the same gain.
function lineupSlide(slots,positions,choices){
  const bench=choices.filter(c=>!c.used);
  if(!bench.length)return false;
  const high=[];
  for(const b of positions){
    let score=-Infinity;
    for(const q of bench)if(q.score[b]>score)score=q.score[b];
    high[b]=score;
  }
  let best=null, threshold=.3;
  for(const a of positions)for(const b of positions){
    if(a===b)continue;
    const x=slots[a], y=slots[b], base=y.score[a]-x.score[a]-y.score[b], gain=base+high[b];
    if(gain>threshold){
      const q=bench.find(q=>base+q.score[b]===gain);
      if(q){ threshold=gain; best={a,b,q}; }
    }
  }
  if(!best)return false;
  const {a,b,q}=best;
  slots[a].used=false;
  slots[a]=slots[b];
  slots[b]=q;
  q.used=true;
  return true;
}
