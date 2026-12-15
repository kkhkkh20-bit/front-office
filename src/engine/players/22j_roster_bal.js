/* Roster balance summary (owner 12-13, roster hub): read-only, no RNG, no state writes.
   Used by the .fopatch download preview (vs the default league of the same season) and the hub card badge.
   - club strength: mean ovr of the club's best RB_TOP players (hitters and pitchers together, registered players already joined, excluding current service)
   - avg: mean club strength over league clubs; spread: strongest minus weakest club; stars: players on league clubs with ovr >= RB_STAR
   Values are raw ovr (the UI converts with dv). rosterBalTag compares to fixed default-league reference values (RB_REF, measured on
   default worlds) so the badge does not need a second world: std = close to default, boost = clearly stronger or lopsided, fantasy = far beyond. */
const RB_TOP=26, RB_STAR=62; /* raw 62 = display 70 on the default scale */
/* default league reference (12-13, 6 seeds of fresh worlds: avg 48.6-50.6, stars 1-5, spread 3.5-6.8) */
const RB_REF={avg:49.6,stars:3,spread:5.4};
const RB_TAG={std:'표준 균형',boost:'강화됨',fantasy:'판타지'};
function rosterBal(g){
  // indie is an ownership model. That club still plays in the same league.
  g=g||G; const T=(g&&Array.isArray(g.teams)?g.teams:[]).filter(Boolean), P=g&&g.players||{}, y=g&&g.year|0;
  const by=new Map(T.map(t=>[t.id,[]])); let stars=0;
  for(const k in P){ const p=P[k]; if(!p||!p.r||typeof p.r!=='object'||!by.has(p.team)||p.joinY>y||p.ys||p.prospect||p.fdPool||milOn(p,g.day))continue;
    let v; try{ v=ovr(p); }catch(e){ continue; }
    if(!Number.isFinite(v))continue; by.get(p.team).push(v); if(v>=RB_STAR)stars++; }
  const str=[...by.values()].filter(a=>a.length).map(a=>{ a.sort((x,z)=>z-x); const b=a.slice(0,RB_TOP); return b.reduce((s,v)=>s+v,0)/b.length; });
  if(!str.length)return null;
  const r1=v=>Math.round(v*10)/10;
  return {avg:r1(str.reduce((s,v)=>s+v,0)/str.length),stars,spread:r1(Math.max(...str)-Math.min(...str)),clubs:str.length};
}
/* badge: compare to ref (the default league before the patch when known, else RB_REF). Thresholds sit outside the default-world range above */
function rosterBalTag(b,ref){ if(!b||!Number.isFinite(b.avg))return ''; ref=ref&&Number.isFinite(ref.avg)?ref:RB_REF; const da=b.avg-ref.avg, ds=b.stars-ref.stars, dd=b.spread-ref.spread;
  if(da>=6||ds>=40||dd>=15)return 'fantasy';
  if(da>1.5||ds>6||dd>5)return 'boost';
  return 'std'; }
