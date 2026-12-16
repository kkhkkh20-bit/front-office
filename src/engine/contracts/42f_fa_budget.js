/* Live FA offers compete for one balance. Derive these holds directly
   from the existing books. No new save fields, no payment on a quote,
   and no release code to miss when a player walks away or signs.
   Use the same annual share of a bonus as the player's contract. */
function faBidAmounts(tid,p,o,manual=false,price=false){
  const terms=o.terms||(manual?{annual:o.annual,bonus:0}:price?aiFaPayment(p,o,tid):aiBookedPayment(o)||aiFaSplit(p,o));
  const years=Math.max(1,terms.years||o.years||1),bonus=terms.bonus||0;
  const annual=terms.annual||0,charge=annual+Math.round(bonus/years);
  const comp=o.snt?Math.max(0,Math.round(o.snt.ret||0)):faCompMax(p,tid);
  return {pid:p.id,years,annual,bonus,comp,cash:bonus+comp,charge};
}
function faOpenBids(tid,except){
  const F=G.fa;
  if(WORLD_BUILD||!F||F.closed||!F.pool?.length||F.y0!=null&&F.y0+1<sponSeason())return [];
  const mine=tid===G.user&&!G.unemp,full=faOutN(tid)>=faCapLimit(F),bids=[];
  for(const id of F.pool){
    if(id===except)continue;
    const p=G.players[id];
    if(!p||p.foreign||p.team!=null||full&&p.faFrom!==tid)continue;
    const user=mine&&F.offers?.[id];
    const o=user||F.ai?.[id]?.[tid];
    if(!o||o.rej||!user&&mine&&!faDelegateBid(p,o))continue;
    if(!Number.isFinite(o.terms?.annual??o.annual))continue;
    bids.push(faBidAmounts(tid,p,o,!!user));
  }
  return bids;
}
function faCashHeld(tid,except){
  return sum(faOpenBids(tid,except).map(x=>x.cash));
}
/* The transfer budget covers this season only. Cash held for the
   bank still excludes payroll, which is paid through settlement. */
function faTransferHeld(tid,except){
  return sum(faOpenBids(tid,except).map(x=>x.annual+x.cash));
}
function faCapPledges(tid,pid,amount,s,skip){
  const bids=faOpenBids(tid,pid);
  return capPayWith(tid,pid,amount,s,skip,bids);
}
