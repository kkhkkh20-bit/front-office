/* Read-only settlement observation for measure-longrun-1212.cjs. */
const cashFlatNew=newGame;
newGame=function(){const r=cashFlatNew.apply(this,arguments);G.cfg=G.cfg||{};G.cfg.soft=true;G.cfg.hard=false;return r;};
const cashFlatSettle=settlement;
let cashFlatRows=[];
settlement=function(){
  if(G.last?.y===G.year)return cashFlatSettle.apply(this,arguments);
  H.checkpoint('pre-cash-'+G.year,JSON.stringify({game:G,calls:H.calls()}));
  const before=Object.fromEntries(G.teams.map(t=>[t.id,t.cash]));
  const calls=H.calls(),r=cashFlatSettle.apply(this,arguments),afterCalls=H.calls();
  const rows=G.teams.map(t=>{const f=G.last.fins[t.id];return {year:G.year,tid:t.id,user:t.id===G.user&&!G.unemp,before:before[t.id],after:t.cash,...f};});
  cashFlatRows.push(...rows);
  H.log('CASH '+JSON.stringify({seed:H.seed,year:G.year,rows}));
  if(H.calls()!==afterCalls)throw Error('cash observer consumed RNG');
  return r;
};
function measurementSeason(){const rows=cashFlatRows;cashFlatRows=[];return {cash:rows};}
