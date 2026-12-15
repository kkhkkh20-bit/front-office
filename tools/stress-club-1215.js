/* Non-production extension for measure-longrun-1212.cjs. Append after
   observe-finance-1214.js and observe-bids-1215.js, use team 6. This is
   an explicit stress case. Never pool it with unmodified careers.
   Shock opening cash immediately before settlement only. Leave the loan,
   support, ownership, results and schedule entirely to the normal game. */
{
  const realClose=settlement,measure=measurementSeason,shocks=[],seen=new Set();
  settlement=function(){
    if(!WORLD_BUILD&&G.last?.y!==G.year&&!seen.has(G.year)){
      seen.add(G.year);
      const years=G.year-G.startY;
      const targets=years===0?[-32000,-42000,-33000]:years===1?[12000,-35000,-6000]:[];
      for(let id=0;id<targets.length;id++){
        const t=team(id);
        shocks.push({tid:id,before:t.cash,after:targets[id]});
        t.cash=targets[id];
      }
    }
    return realClose.apply(this,arguments);
  };
  measurementSeason=function(){
    return {...measure(),stressInput:shocks.splice(0)};
  };
}
