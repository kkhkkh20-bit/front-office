/* First-team regular-season totals. The game hands this code peResolve's pitches directly.
   The season ledger preserves traded and archived pitchers under the same player ID. */
/* 12-12 pitch metrics: besides the original pitcher fields (n, swings, whiffs, outside, chases, called; per type n, velo, rpm, ab, h),
   the pitcher row counts in-zone pitches, zone swings/whiffs, fouls and balls put in play, and each type row its own swings, whiffs,
   out-of-zone pitches, chases and in-zone pitches. Batters get the same per-pitch counts in a separate season ledger (G.batPY).
   Only game totals are kept; the pitch list itself is never saved. New keys come after the original ones, and old saves without them add from 0. */
const PITCH_ROW_K=['n','swings','whiffs','outside','chases','called','zone','zswings','zwhiffs','fouls','inplay'];
const PITCH_TYPE_K=['n','velo','rpm','ab','h','swings','whiffs','outside','chases','zone'];
const BAT_PITCH_K=['n','swings','whiffs','outside','chases','called','zone','zswings','zwhiffs','fouls','inplay'];
function pitchClass(pitch){
  const whiff=pitch.res==='헛스윙'||pitch.res==='헛스윙 삼진';
  const swing=whiff||pitch.res==='파울'||pitch.res==='타격';
  const out=pitch.x<0||pitch.x>1||pitch.y<0||pitch.y>1;
  return {whiff,swing,out,called:pitch.res==='스트라이크'||pitch.res==='루킹 삼진',foul:pitch.res==='파울',inplay:pitch.res==='타격'};
}
function pitchCount(row,c){
  row.n++;
  if(c.swing)row.swings++;
  if(c.whiff)row.whiffs++;
  if(c.called)row.called++;
  if(c.out){ row.outside++; if(c.swing)row.chases++; }
  else{ row.zone++; if(c.swing)row.zswings++; if(c.whiff)row.zwhiffs++; }
  if(c.foul)row.fouls++;
  if(c.inplay)row.inplay++;
}
function pitchStatsPA(game,id,seq,outcome,sacFly){
  const row=game[id]??(game[id]={n:0,swings:0,whiffs:0,outside:0,chases:0,called:0,types:{},zone:0,zswings:0,zwhiffs:0,fouls:0,inplay:0});
  for(const pitch of seq){
    const type=row.types[pitch.t]??(row.types[pitch.t]={n:0,velo:0,rpm:0,ab:0,h:0,swings:0,whiffs:0,outside:0,chases:0,zone:0});
    const c=pitchClass(pitch);
    pitchCount(row,c);
    type.n++;
    type.velo+=pitch.v;
    type.rpm+=pitch.rpm;
    if(c.swing)type.swings++;
    if(c.whiff)type.whiffs++;
    if(c.out){ type.outside++; if(c.swing)type.chases++; } else type.zone++;
  }
  // AVG against: ending pitch of an official at-bat, including strikeouts and errors.
  if(!sacFly&&['K','OUT','1B','2B','3B','HR'].includes(outcome)){
    const type=row.types[seq[seq.length-1].t];
    type.ab++;
    if(outcome!=='K'&&outcome!=='OUT')type.h++;
  }
}
/* the batter's side of the same pitches (no pitch types: the batter card shows plate discipline only) */
function batPitchPA(game,id,seq){
  const row=game[id]??(game[id]={n:0,swings:0,whiffs:0,outside:0,chases:0,called:0,zone:0,zswings:0,zwhiffs:0,fouls:0,inplay:0});
  for(const pitch of seq)pitchCount(row,pitchClass(pitch));
}
/* review9 12-12 #1: a suspended game stopped before the 12-12 metrics resumes with pitcher rows that lack the new keys (row.zone++ would give NaN).
   Once, without RNG: the missing counters start at 0 and the stored engine pitch lists of the rows before the stoppage (pbp[15], simulated)
   fill only the new pitcher/type keys and the batter rows; the original keys were already counted. A snapshot with the new keys is left as it is. */
function pitchResumeFix(RS){ const P=RS&&RS.pitchStats; if(!P||typeof P!=='object')return false; const rows=Object.values(P).filter(r=>r&&typeof r==='object');
  if(!rows.some(r=>r.zone==null||Object.values(r.types||{}).some(t=>t&&t.zone==null)))return false;
  for(const r of rows){ for(const k of PITCH_ROW_K)if(r[k]==null)r[k]=0; r.types=r.types||{}; for(const t of Object.values(r.types))if(t)for(const k of PITCH_TYPE_K)if(t[k]==null)t[k]=0; }
  const newBat=!RS.batPitch, B=RS.batPitch||{};
  for(const row of RS.pbp||[]){ const rec=row&&row[15]; if(!rec||!rec.simulated||typeof row[1]!=='number')continue; let seq=null; try{ seq=storedPitchSequence(row); }catch(e){} if(!seq||!seq.length)continue;
    const r=P[row[2]]; if(r)for(const pitch of seq){ const c=pitchClass(pitch); if(c.out){} else { r.zone++; if(c.swing)r.zswings++; if(c.whiff)r.zwhiffs++; } if(c.foul)r.fouls++; if(c.inplay)r.inplay++;
      const t=r.types[pitch.t]; if(t){ if(c.swing)t.swings++; if(c.whiff)t.whiffs++; if(c.out){ t.outside++; if(c.swing)t.chases++; } else t.zone++; } }
    if(newBat)batPitchPA(B,row[1],seq); }
  if(newBat&&Object.keys(B).length)RS.batPitch=B; return true; }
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
    for(const key of BAT_PITCH_K)row[key]=(row[key]||0)+(delta[key]||0);
  }
}
function pitchStatsCommit(year,game){
  if(!Object.keys(game).length)return;
  const ledger=G.pitchY??(G.pitchY={}), season=ledger[year]??(ledger[year]={});
  for(const [id,delta] of Object.entries(game)){
    const row=season[id];
    if(!row){ season[id]=structuredPitchStats(delta); continue; }
    for(const key of PITCH_ROW_K)row[key]=(row[key]||0)+(delta[key]||0); /* old saves: the 12-12 keys start from 0 */
    for(const [name,added] of Object.entries(delta.types)){
      const type=row.types[name];
      if(!type)row.types[name]={...added};
      else for(const key of PITCH_TYPE_K)type[key]=(type[key]||0)+(added[key]||0);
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
  const [den,min]=PITCH_STAT_METRICS[key];
  if(!row||row[den]<min)return null;
  const numerator={whiff:row.whiffs,chase:row.chases,csw:row.called+row.whiffs,velo:row.velo,rpm:row.rpm,avg:row.h}[key];
  return numerator/row[den];
}
function pitchStatPercentile(rows,key,value,name){
  if(value==null)return null;
  const dir=PITCH_STAT_METRICS[key][2];
  const values=rows.map(row=>pitchStatValue(name?row.types[name]:row,key)).filter(v=>v!=null);
  return leaguePercentile(values,value,dir);
}
/* 12-12 batter plate discipline from the batter ledger: [numerator, denominator, minimum, direction]. Null below the minimum. */
const BAT_PITCH_METRICS={
  whiff:[r=>r.whiffs,r=>r.swings,50,-1], chase:[r=>r.chases,r=>r.outside,100,-1], zc:[r=>r.zswings-r.zwhiffs,r=>r.zswings,50,1]
};
function batPitchRow(id,y){ return G.batPY?.[y]?.[id]||null; }
function batPitchValue(row,key){ const M=BAT_PITCH_METRICS[key]; if(!row||!M)return null; const d=M[1](row)||0; return d>=M[2]?M[0](row)/d:null; }
/* 12-12 per pitch type of a pitcher (Savant card): [numerator, denominator, minimum, direction]. Each ratio takes both counts from
   the same generation of keys (velo and usage from the original n/velo, the rest from the 12-12 keys), so a season begun on an old
   save never divides new counts by old ones. */
const PITCH_TYPE_METRICS={
  usage:[(t,r)=>t.n,(t,r)=>r.n,200,1], velo:[(t,r)=>t.velo,(t,r)=>t.n,50,1], whiff:[(t,r)=>t.whiffs||0,(t,r)=>t.swings||0,40,1],
  chase:[(t,r)=>t.chases||0,(t,r)=>t.outside||0,60,1], zone:[(t,r)=>t.zone||0,(t,r)=>(t.zone||0)+(t.outside||0),100,1]
};
function pitchTypeValue(row,name,key){ const t=row?.types?.[name], M=PITCH_TYPE_METRICS[key]; if(!t||!M)return null; const d=M[1](t,row)||0; return d>=M[2]?M[0](t,row)/d:null; }
function pitchTypePercentile(rows,name,key,value){ if(value==null)return null; const vals=rows.map(r=>pitchTypeValue(r,name,key)).filter(v=>v!=null); return leaguePercentile(vals,value,PITCH_TYPE_METRICS[key][3]); }
