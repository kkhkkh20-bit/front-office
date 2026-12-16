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
// The league counts the full package against the registration limit.
// Cash for a mid-season deal is paid only for the remaining games.
function foTotalRoom(){
  const {cap,tot}=fgnSlots();
  return cap-tot;
}
function foTotalSummary(used,cap){
  return usdT(used).replace(' 달러','')+' / '+usdT(cap);
}
function foRosterTerms(p){
  const C=G.contract,sy=C&&!C.done&&C.y!=null?C.y+1:null;
  const negotiating=sy&&C.foreignEnd?.includes(p.id)&&!(p.fCtY>=sy);
  const offer=negotiating?fReRoster(G.user,sy,C).find(x=>x.id===p.id):null;
  const contract=offer||p,total=fCommit(contract,sy),pay=contract.sal||0;
  const tag=offer?'재계약안':p.rsy?`재계약 ${p.rsy}년차`:'첫 계약';
  const body=total>pay?`보장 ${money(pay)} + 인센티브 ${money(total-pay)}`:money(pay);
  return {total,label:tag+' · '+body,pending:!!offer};
}
function foBudgetView(b=budget()){
  // The payroll expense is the greater of committed pay and the forecast
  // allocation. The gap is uncommitted. This includes released guarantees.
  const total=b.fR||0,left=b.fRoom||0,expense=b.exp.find(r=>r[2]==='for')?.[1]||0;
  const used=Math.max(0,expense-left),over=total?Math.max(0,used-total):0;
  return {used,left,total,over};
}
function foBudgetExplain(){
  return '외국인 연봉은 영입 예산·운영비와 별도로 결산합니다. 배정액은 아시아쿼터까지 포함한 연봉 예상액입니다. 배정액을 넘겨도 등록 한도 안에서는 제안할 수 있습니다. 방출 후에도 보장액은 남습니다.';
}
function foRegistrationLine(F,p){
  if(p.foreign==='아시아')return ['등록 구분',`아시아쿼터 ${asiaMax()}명 · 일반 총액과 별도`];
  const before=foTotalRoom(),after=before-F.g-F.i;
  const show=x=>x<0?money(-x)+' 초과':money(x);
  return ['일반 외국인 총액 여유',`${show(before)} → ${show(after)}`,after<0?'bad':''];
}
function foRegistrationText(F,p){
  const [label,amount]=foRegistrationLine(F,p);
  return label+' '+amount;
}
function foCostPeriod(){
  return sponSeason()===G.year?'올해':sponSeason()+'년';
}
function foYearCost(F){
  const fr=period()==='season'?remainFrac():1;
  const pay=Math.round(F.g*fr),opt=Math.round(F.i*fr);
  return {pay,opt};
}
function foYearCostText(F){
  const {pay,opt}=foYearCost(F);
  return `${foCostPeriod()} 보장액 ${money(pay)}${opt?' · 인센티브 달성 시 최대 '+money(pay+opt):''}`;
}
function foBidNote(F,room,bids,known,err,p){
  const {pay,opt}=foYearCost(F);
  const rows=[
    ['제안 한도 · 보장과 인센티브 합계',`${usdT(room)} · ${money(room)}`],
    foRegistrationLine(F,p),
    [foCostPeriod()+' 보장액'+(opt?' · 인센티브 달성 시':''),opt?`${money(pay)} · 최대 ${money(pay+opt)}`:money(pay),err?'bad':'']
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
