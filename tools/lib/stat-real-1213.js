/* --extension for measure-longrun-1212.cjs. Observe the completed regular season before winter transactions.
   Use --checkpoints outside the repository. The extra file holds the exact season and independent box totals. */
const srApply=applyGame,srEnd=seasonEnd,srYears=new Map();
applyGame=function(day,home,away,g,ps){
  const result=srApply.apply(this,arguments);
  if(WORLD_BUILD||ps||G.ps||day<G.cal.open)return result;
  const n=H.calls();
  if(!srYears.has(G.year))srYears.set(G.year,{games:0,teams:{},runs:0,pc:0,min:0,bat:{},pit:{},errors:0});
  const s=srYears.get(G.year);
  s.games++;s.runs+=g.score.h+g.score.a;s.min+=gameMin(g);
  for(const side of [g.S.h,g.S.a]){
    s.teams[side.tid]=(s.teams[side.tid]||0)+1;
    for(const id of side.pitchers)s.pc+=side.box.get(id)?.pc||0;
    for(const [id,x] of side.box){
      s.errors+=x.e||0;
      const pitch=x.outs!=null,book=pitch?s.pit:s.bat;
      const line=book[id]??={};
      for(const k of Object.keys(pitch?ZP:ZB))line[k]=(line[k]||0)+(x[k]||0);
      if(pitch){
        if(g.dec.w===id)line.wins=(line.wins||0)+1;
        if(g.dec.sv===id)line.saves=(line.saves||0)+1;
      }
    }
  }
  if(n!==H.calls())throw Error('box observer RNG');
  return result;
};
seasonEnd=function(){
  const result=srEnd.apply(this,arguments);
  const box=srYears.get(G.year);
  if(!WORLD_BUILD&&box){
    H.checkpoint('regular-'+G.year,JSON.stringify({game:G,box,calls:H.calls()}));
    H.log('REGULAR '+H.seed+' '+G.year+' '+box.games+' games, '+box.runs+' runs, '+box.pc+' pitches');
  }
  return result;
};
