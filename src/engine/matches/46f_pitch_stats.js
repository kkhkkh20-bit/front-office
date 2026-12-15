/* First-team regular-season totals. The game hands this code peResolve's pitches directly.
   The season ledger preserves traded and archived pitchers under the same player ID. */
/* 12-12 pitch metrics: besides the original pitcher fields (n, swings, whiffs, outside, chases, called; per type n, velo, rpm, ab, h),
   the pitcher row counts in-zone pitches, zone swings/whiffs, fouls and balls put in play, and each type row its own swings, whiffs,
   out-of-zone pitches, chases and in-zone pitches. Batters get the same per-pitch counts in a separate season ledger (G.batPY).
   Only game totals are kept; the pitch list itself is never saved. New keys come after the original ones, and old saves without them add from 0. */
// Foul outs are a subset of batted balls. Only fouls that continue the PA
// go into fouls. Previous versions could not generate a foul catch.
const PITCH_ROW_K=['n','swings','whiffs','outside','chases','called','zone','zswings','zwhiffs','fouls','inplay','foulOuts','fp','fpsw'];
const PITCH_TYPE_K=['n','velo','rpm','ab','h','swings','whiffs','outside','chases','zone','called','vmax'];
/* 12-15 pitch metrics: per type 'called' (called strikes, for CSW% by type) and 'vmax' (fastest pitch); pitcher and batter 'fp'/'fpsw' (first
   pitches of a PA / swung at). A season row that existed before these keys never gets them (PITCH_LATE_T/B): its old n would mix generations, so
   that season shows no value for them, and the next season starts complete. vmax merges by max, every other key by sum. */
const BAT_PITCH_K=PITCH_ROW_K;
const PITCH_LATE_T=new Set(['called','vmax']), PITCH_LATE_B=new Set(['fp','fpsw']);
const pitchMerge=(row,key,add,late)=>{ if(late.has(key)&&!(key in row))return; row[key]=key==='vmax'?Math.max(row[key]||0,add):(row[key]||0)+add; };
function pitchClass(pitch){
  const whiff=pitch.res==='헛스윙'||pitch.res==='헛스윙 삼진';
  const swing=whiff||pitch.res==='파울'||pitch.res==='타격';
  const out=pitch.x<0||pitch.x>1||pitch.y<0||pitch.y>1;
  return {whiff,swing,out,called:pitch.res==='스트라이크'||pitch.res==='루킹 삼진',foul:pitch.res==='파울',inplay:pitch.res==='타격',foulOut:!!pitch.foulOut};
}
function pitchCount(row,c){
  row.n++;
  if(c.swing)row.swings++;
  if(c.whiff)row.whiffs++;
  if(c.called)row.called++;
  if(c.out){ row.outside++; if(c.swing)row.chases++; }
  else{ row.zone++; if(c.swing)row.zswings++; if(c.whiff)row.zwhiffs++; }
  if(c.foul)row.fouls++;
  if(c.inplay){row.inplay++;if(c.foulOut)row.foulOuts=(row.foulOuts||0)+1;}
}
function pitchStatsPA(game,id,seq,outcome,sacFly){
  const row=game[id]??(game[id]={n:0,swings:0,whiffs:0,outside:0,chases:0,called:0,types:{},zone:0,zswings:0,zwhiffs:0,fouls:0,inplay:0,foulOuts:0,fp:0,fpsw:0});
  seq.forEach((pitch,i)=>{
    const type=row.types[pitch.t]??(row.types[pitch.t]={n:0,velo:0,rpm:0,ab:0,h:0,swings:0,whiffs:0,outside:0,chases:0,zone:0,called:0,vmax:0});
    const c=pitchClass(pitch);
    pitchCount(row,c);
    if(!i){ row.fp++; if(c.swing)row.fpsw++; }
    type.n++;
    type.velo+=pitch.v;
    if(Number.isFinite(pitch.rpm))type.rpm+=pitch.rpm;
    else type.noSpin=(type.noSpin||0)+1; /* Early simulated saves could lack spin. */
    if(c.swing)type.swings++;
    if(c.whiff)type.whiffs++;
    if(c.out){ type.outside++; if(c.swing)type.chases++; } else type.zone++;
    if(c.called)type.called++;
    if(Number.isFinite(pitch.v)&&pitch.v>type.vmax)type.vmax=pitch.v;
  });
  // AVG against: ending pitch of an official at-bat, including strikeouts and errors.
  if(!sacFly&&['K','OUT','1B','2B','3B','HR'].includes(outcome)){
    const type=row.types[seq[seq.length-1].t];
    type.ab++;
    if(outcome!=='K'&&outcome!=='OUT')type.h++;
  }
}
/* the batter's side of the same pitches (no pitch types: the batter card shows plate discipline only) */
function batPitchPA(game,id,seq){
  const row=game[id]??(game[id]={n:0,swings:0,whiffs:0,outside:0,chases:0,called:0,zone:0,zswings:0,zwhiffs:0,fouls:0,inplay:0,foulOuts:0,fp:0,fpsw:0});
  seq.forEach((pitch,i)=>{ const c=pitchClass(pitch); pitchCount(row,c); if(!i){ row.fp++; if(c.swing)row.fpsw++; } });
}
/* A suspended game can contain old, new or partly upgraded rows. Recount
   stored engine deliveries once, filling missing fields only. A reconstructed
   broadcast sequence is never evidence for a season metric. */
function pitchResumeFix(RS){
  if(!RS||RS.pitchStats!=null&&typeof RS.pitchStats!=='object')return false;
  const recounted={}, B={};
  for(const row of RS.pbp||[]){
    if(!row?.[15]?.simulated||typeof row[1]!=='number'||typeof row[2]!=='number'||row[18]?.bunt||row[3]==='SAC')continue;
    let seq; try{ seq=storedPitchSequence(row); }catch(e){ continue; }
    if(!seq?.length)continue;
    pitchStatsPA(recounted,row[2],seq,row[3]==='DP'?'OUT':row[3],row[13]);
    batPitchPA(B,row[1],seq);
  }
  if(!RS.pitchStats&&!Object.keys(recounted).length)return false;
  const P=RS.pitchStats??(RS.pitchStats={});
  let changed=false;
  const fill=(rows,src,keys)=>{
    for(const [id,r] of Object.entries(src))if(!rows[id]){ rows[id]=r; changed=true; }
    for(const [id,r] of Object.entries(rows))if(r&&typeof r==='object'){
      let filled=false;
      for(const k of keys)if(!Number.isFinite(r[k])){
        if(k==='rpm')r.noSpin=Math.max(0,r.n-((src[id]?.n||0)-(src[id]?.noSpin||0)));
        r[k]=src[id]?.[k]??0;
        changed=filled=true;
      }
      /* 12-15: filled keys follow the recounted row's key order, so a row with the newest keys but not the 12-12 ones ends up as if counted whole */
      if(filled&&src[id]){ const o={...r}; for(const k in o)delete r[k]; for(const k of Object.keys(src[id]))if(k in o)r[k]=o[k]; for(const k in o)if(!(k in r))r[k]=o[k]; }
    }
  };
  fill(P,recounted,PITCH_ROW_K);
  for(const [id,r] of Object.entries(P))if(r&&typeof r==='object'){
    if(!r.types){ r.types={};changed=true; }
    fill(r.types,recounted[id]?.types||{},PITCH_TYPE_K);
  }
  if(RS.batPitch||Object.keys(B).length)fill(RS.batPitch??(RS.batPitch={}),B,BAT_PITCH_K);
  return changed;
}
/* 12-12 long save (cafe: iPhone tab killed in a ~75-season save): the pitch ledgers grow ~150 KB a season with no end. Only the last
   PITCH_KEEP_Y seasons keep them; older seasons read as "no pitch data" like seasons before the 12-12 ledgers (pitch-type tables and
   the percentile card fall back as they already do). Display-only data: no game rule reads a past season's ledger.
   Runs on load (migrateDraft) and at each year turn. RNG-free, idempotent; a new world has nothing that old. */
const PITCH_KEEP_Y=20;
function pitchLedgerTrim(){ if(!G||!Number.isInteger(G.year))return 0; const cut=G.year-PITCH_KEEP_Y; let n=0;
  for(const L of [G.pitchY,G.batPY])if(L&&typeof L==='object')for(const y of Object.keys(L))if(/^\d+$/.test(y)&&+y<cut){ delete L[y]; n++; }
  return n; }
function batPitchCommit(year,game){
  if(!game||!Object.keys(game).length)return;
  const ledger=G.batPY??(G.batPY={}), season=ledger[year]??(ledger[year]={});
  for(const [id,delta] of Object.entries(game)){
    const row=season[id];
    if(!row){ season[id]={...delta}; continue; }
    for(const key of BAT_PITCH_K)pitchMerge(row,key,delta[key]||0,PITCH_LATE_B);
  }
}
function pitchStatsCommit(year,game){
  if(!Object.keys(game).length)return;
  const ledger=G.pitchY??(G.pitchY={}), season=ledger[year]??(ledger[year]={});
  for(const [id,delta] of Object.entries(game)){
    const row=season[id];
    if(!row){ season[id]=structuredPitchStats(delta); continue; }
    for(const key of PITCH_ROW_K)pitchMerge(row,key,delta[key]||0,PITCH_LATE_B); /* old saves: the 12-12 keys start from 0; fp/fpsw wait for the next season */
    for(const [name,added] of Object.entries(delta.types)){
      const type=row.types[name];
      if(!type)row.types[name]={...added};
      else{
        const noSpin=(Number.isFinite(type.rpm)?type.noSpin||0:type.n)+(Number.isFinite(added.rpm)?added.noSpin||0:added.n);
        if(noSpin)type.noSpin=noSpin;
        for(const key of PITCH_TYPE_K)pitchMerge(type,key,added[key]||0,PITCH_LATE_T);
      }
    }
  }
}
function structuredPitchStats(row){
  return {...row,types:Object.fromEntries(Object.entries(row.types).map(([name,type])=>[name,{...type}]))};
}
/* [denominator, minimum, direction]. Spin is ranked from higher to lower, as is velocity. */
const PITCH_STAT_METRICS={
  whiff:['swings',100,1], chase:['outside',100,1], csw:['n',200,1],
  velo:['n',50,1], rpm:['n',50,1], avg:['ab',30,-1]
};
function pitchStatValue(row,key){
  const metric=PITCH_STAT_METRICS[key]; if(!row||!metric)return null;
  const [den,min]=metric;
  if(!Number.isFinite(row[den]))return null;
  const n=row[den]-(key==='rpm'?row.noSpin||0:0);
  if(!Number.isFinite(n)||n<min)return null;
  const numerator={whiff:row.whiffs,chase:row.chases,csw:Number.isFinite(row.called)&&Number.isFinite(row.whiffs)?row.called+row.whiffs:null,velo:row.velo,rpm:row.rpm,avg:row.h}[key];
  return Number.isFinite(numerator)?numerator/n:null;
}
function pitchStatPercentile(rows,key,value,name){
  if(!Number.isFinite(value)||!PITCH_STAT_METRICS[key])return null;
  const dir=PITCH_STAT_METRICS[key][2];
  const values=rows.map(row=>pitchStatValue(name?row?.types?.[name]:row,key)).filter(v=>v!=null);
  return leaguePercentile(values,value,dir);
}
/* 12-12 batter plate discipline from the batter ledger: [numerator, denominator, minimum, direction]. Null below the minimum. */
const BAT_PITCH_METRICS={
  whiff:[r=>r.whiffs,r=>r.swings,50,-1], chase:[r=>r.chases,r=>r.outside,100,-1], zc:[r=>Number.isFinite(r.zwhiffs)?r.zswings-r.zwhiffs:null,r=>r.zswings,50,1]
};
function batPitchRow(id,y){ return G.batPY?.[y]?.[id]||null; }
function pitchRatio(M,t,r){
  if(!t||!M)return null;
  const n=M[0](t,r), d=M[1](t,r);
  return Number.isFinite(n)&&Number.isFinite(d)&&d>=M[2]?n/d:null;
}
function batPitchValue(row,key){ return pitchRatio(BAT_PITCH_METRICS[key],row); }
/* 12-12 per pitch type of a pitcher (Savant card): [numerator, denominator, minimum, direction]. Each ratio takes both counts from
   the same generation of keys (velo and usage from the original n/velo, the rest from the 12-12 keys), so a season begun on an old
   save never divides new counts by old ones. */
const PITCH_TYPE_METRICS={
  usage:[(t,r)=>t.n,(t,r)=>r.n,200,1], velo:[(t,r)=>t.velo,(t,r)=>t.n,50,1], whiff:[t=>t.whiffs,t=>t.swings,40,1],
  chase:[t=>t.chases,t=>t.outside,60,1], zone:[t=>t.zone,t=>Number.isFinite(t.outside)?t.zone+t.outside:null,100,1]
};
function pitchTypeValue(row,name,key){ return pitchRatio(PITCH_TYPE_METRICS[key],row?.types?.[name],row); }
function pitchTypePercentile(rows,name,key,value){ if(!Number.isFinite(value)||!PITCH_TYPE_METRICS[key])return null; const vals=rows.map(r=>pitchTypeValue(r,name,key)).filter(v=>v!=null); return leaguePercentile(vals,value,PITCH_TYPE_METRICS[key][3]); }
/* 12-15 pitch metrics. Pitcher zone% from the season row; per type CSW% and fastest pitch from the 12-15 keys (absent for a season
   that began before them, so the value stays empty rather than mixing counts); batter zone swing% and first-pitch swing%.
   Same [numerator, denominator, minimum, direction] shape. Style metrics (zone%, swing rates) rank higher values higher. */
const PITCH_ROW_METRICS={ zone:[r=>r.zone,r=>Number.isFinite(r.zone)&&Number.isFinite(r.outside)?r.zone+r.outside:null,200,1] };
function pitchRowValue(row,key){ return pitchRatio(PITCH_ROW_METRICS[key],row); }
function pitchRowPercentile(rows,key,value){ const M=PITCH_ROW_METRICS[key]; if(!Number.isFinite(value)||!M)return null; return leaguePercentile(rows.map(r=>pitchRowValue(r,key)).filter(v=>v!=null),value,M[3]); }
PITCH_TYPE_METRICS.csw=[t=>Number.isFinite(t.called)?t.called+t.whiffs:null,t=>Number.isFinite(t.called)?t.n:null,50,1];
const PITCH_VMAX_MIN=50;
function pitchTypeMax(row,name){ const t=row?.types?.[name]; return t&&t.vmax>0&&t.n>=PITCH_VMAX_MIN?t.vmax:null; }
function pitchTypeMaxPercentile(rows,name,value){ if(!Number.isFinite(value))return null; return leaguePercentile(rows.map(r=>pitchTypeMax(r,name)).filter(v=>v!=null),value,1); }
BAT_PITCH_METRICS.zsw=[r=>r.zswings,r=>r.zone,100,1];
BAT_PITCH_METRICS.fpsw=[r=>r.fpsw,r=>Number.isFinite(r.fpsw)?r.fp:null,50,1];
