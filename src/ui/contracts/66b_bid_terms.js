/* The same proposed salary, role and operating balance are shown in the
   details and in the last confirmation (including a one-click table bid). */
function cmBidView(c,to,prem){
  const sal=cmPremSal(c,prem),x=cmBidFunds(G.user,to,sal);
  const ready=x.ok||c.gmFol?.k==='me';
  const rows=[['우리 제안',`연 ${money(sal)}`]];
  const rivals=c.gmFol?.k==='me'?[]:cmRivals(c);
  if(rivals.length&&ready){
    const race=cmMyRace(c,prem,to,rivals);
    const top=race.rows.filter(r=>r.tid!==G.user).sort((a,b)=>b.s-a.s||a.tid-b.tid)[0];
    const bid=top&&race.offers.find(o=>o.tid===top.tid);
    if(bid)rows.push([`${tshort(bid.tid)} 경쟁 제안${bid.role!==to?' · '+CROLE[bid.role].l:''}`,`연 ${bid.raises?money(bid.start)+' → ':''}${money(bid.sal)}${bid.raises?' · '+bid.raises+'회 인상':''}`]);
  }
  const diff=x.change<0?`${money(-x.change)} 절약`:`${money(x.change)} 추가`;
  rows.push([`올해 운영비${x.sev?' · 정산 '+money(x.sev)+' 포함':''}`,diff]);
  rows.push(['쓸 수 있는 운영비',ready?`${money(x.left)} → ${money(x.left-x.change)}`:`${money(x.left)} · ${money(x.gap)} 부족`,ready?'good':'bad']);
  return {rows,why:ready?'':cmBidWhy(x)};
}
function marketBidNote(attr,rows){
  return `<div class="market-bid-note" ${attr}>${rows.map(([l,v,k])=>`<div><span>${esc(l)}</span><b class="${k||''}">${esc(v)}</b></div>`).join('')}</div>`;
}
function cmBidNote(c,to,prem){
  const x=cmBidView(c,to,prem);
  return marketBidNote('data-coach-race',x.rows)+(x.why?`<p class="bad keep">${esc(x.why)}</p>`:'');
}
function cmBidLines(c,to,prem){
  const x=cmBidView(c,to,prem);
  return x.rows.slice(1).map(([l,v])=>l+' '+v).concat(x.why?[x.why]:[]);
}
function foYearCost(F){
  const fr=period()==='season'?remainFrac():1;
  const pay=Math.round(F.g*fr),opt=Math.round(F.i*fr);
  return {pay,opt};
}
function foYearCostText(F){
  const {pay,opt}=foYearCost(F);
  return `올해 보장액 ${money(pay)}${opt?' · 인센티브 달성 시 최대 '+money(pay+opt):''}`;
}
function foBidNote(F,room,bids,known,err){
  const {pay,opt}=foYearCost(F);
  const rows=[
    ['제안 한도 · 보장과 인센티브 합계',`${usdT(room)} · ${money(room)}`],
    ['올해 보장액'+(opt?' · 인센티브 달성 시':''),opt?`${money(pay)} · 최대 ${money(pay+opt)}`:money(pay),err?'bad':'']
  ];
  if(known){
    const best=bids[0];
    if(bids.some(r=>r.raises)){
      const lead=best.raises?`보장 ${usdT(best.start)} → ${usdT(best.g)}`:`보장 ${usdT(best.g)} 유지`;
      rows.push([`${bids.length}개 구단 경쟁 · 재입찰 후 선두`,`${tshort(best.tid)} ${lead}`]);
    }
  }
  return marketBidNote('data-import-race',rows);
}
