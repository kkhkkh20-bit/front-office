const tradeMeasurements = new Map();
function tradeMeasurement() {
  if (!tradeMeasurements.has(G.year)) tradeMeasurements.set(G.year, {offers:[],moves:[]});
  return tradeMeasurements.get(G.year);
}
const measureOfferStamp = offerStamp;
offerStamp = function(offer) {
  if (!WORLD_BUILD && !G.unemp) {
    const cash = offer.cash || 0, pk = pkNorm(offer.pk);
    const ev = evalTrade(G.user,offer.give,offer.get,-cash,{y:pk.y,give:pk.get,get:pk.give},offer.from);
    const detail = ids => ids.map(id => {
      const p = G.players[id];
      return {name:p.name,role:pSlot(p),rating:dv(ovr(p))};
    });
    tradeMeasurement().offers.push({d:G.day,from:tname(offer.from),to:tname(G.user),
      ratio:ev.outV>0?ev.inV/ev.outV:null, get:detail(offer.give),give:detail(offer.get)});
  }
  return measureOfferStamp(offer);
};
const measureTradeMove = mvLog;
mvLog = function(type,p,from,to,...rest) {
  if(!WORLD_BUILD&&type==='트레이드'&&p&&from!==to) tradeMeasurement().moves.push({
    id:p.id,name:p.name,role:pSlot(p),rating:dv(ovr(p)),d:G.day,date:dstr(G.day),from:tname(from),to:tname(to)
  });
  return measureTradeMove(type,p,from,to,...rest);
};
function measurementSeason() { return tradeMeasurements.get(G.year-1) || {offers:[],moves:[]}; }
