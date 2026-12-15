const obsNewGame=newGame;
newGame=function(){const ret=obsNewGame.apply(this,arguments);G.cfg=G.cfg||{};G.cfg.soft=true;G.cfg.hard=false;return ret;};
const obsSettlement=settlement;
let obsBooks;
settlement=function(){
  if(G.last?.y===G.year)return obsSettlement.apply(this,arguments);
  H.checkpoint('pre-'+G.year,JSON.stringify({game:G,calls:H.calls()}));
  const setup=G.teams.map(t=>({id:t.id,user:t.id===G.user&&!G.unemp,indie:!!t.indie,b3:{...t.b3},owner:t.owner,trust:t.trust,capOver:t.capOver,run:t.plan,cash:t.cash}));
  const ret=obsSettlement.apply(this,arguments),n=H.calls();
  obsBooks=G.teams.map(t=>({...setup[t.id],spent:t.b3last,book:G.last.fins[t.id]}));
  if(n!==H.calls())throw Error('observer changed RNG');
  return ret;
};
function measurementSeason(){return {books:obsBooks,decision:G.assoc?.cmt?.[0],eco:G.ecoFix};}
