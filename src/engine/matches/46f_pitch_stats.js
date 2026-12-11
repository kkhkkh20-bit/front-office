/* First-team regular-season totals. The game hands this code peResolve's pitches directly.
   The season ledger preserves traded and archived pitchers under the same player ID. */
function pitchStatsPA(game,id,seq,outcome,sacFly){
  const row=game[id]??(game[id]={n:0,swings:0,whiffs:0,outside:0,chases:0,called:0,types:{}});
  for(const pitch of seq){
    const type=row.types[pitch.t]??(row.types[pitch.t]={n:0,velo:0,rpm:0,ab:0,h:0});
    row.n++;
    type.n++;
    type.velo+=pitch.v;
    type.rpm+=pitch.rpm;
    const whiff=pitch.res==='헛스윙'||pitch.res==='헛스윙 삼진';
    const swing=whiff||pitch.res==='파울'||pitch.res==='타격';
    if(swing)row.swings++;
    if(whiff)row.whiffs++;
    if(pitch.res==='스트라이크'||pitch.res==='루킹 삼진')row.called++;
    if(pitch.x<0||pitch.x>1||pitch.y<0||pitch.y>1){
      row.outside++;
      if(swing)row.chases++;
    }
  }
  // AVG against: ending pitch of an official at-bat, including strikeouts and errors.
  if(!sacFly&&['K','OUT','1B','2B','3B','HR'].includes(outcome)){
    const type=row.types[seq[seq.length-1].t];
    type.ab++;
    if(outcome!=='K'&&outcome!=='OUT')type.h++;
  }
}
function pitchStatsCommit(year,game){
  if(!Object.keys(game).length)return;
  const ledger=G.pitchY??(G.pitchY={}), season=ledger[year]??(ledger[year]={});
  for(const [id,delta] of Object.entries(game)){
    const row=season[id];
    if(!row){ season[id]=structuredPitchStats(delta); continue; }
    for(const key of ['n','swings','whiffs','outside','chases','called'])row[key]+=delta[key];
    for(const [name,added] of Object.entries(delta.types)){
      const type=row.types[name];
      if(!type)row.types[name]={...added};
      else for(const key of ['n','velo','rpm','ab','h'])type[key]+=added[key];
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
