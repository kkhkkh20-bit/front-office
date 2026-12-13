/* Extension for measure-longrun-1212.cjs. Record the settled season before winter roster turnover. */
const delegateSeasonRows=new Map();
const delegateAutoAll=autoAll;
let delegateScopes;
autoAll=function(on){
  const result=delegateAutoAll(on);
  if(on){
    delegateScopes ||= {schg:AUTO_SCOPE.schg().slice(0,1),sisv:['jp'],ovsb:['abl']};
    for(const [key,scope] of Object.entries(delegateScopes))autoSet(key,scope);
    autoSet('fall',true);
    autoSet('stalk',true);
  }
  return result;
};
const delegateOffseason=offseason;
offseason=function(){
  const user=G.unemp?null:G.user, ai=G.user===5?4:5;
  const seeds=new Set(G.ps?.seeds||[]);
  const order=G.last?.y===G.year?G.last.order:G.ps?.order;
  if(!order?.length)throw Error('Missing settled standings for '+G.year);
  const clubs=G.teams.filter(t=>order.some(o=>o.tid===t.id)).map(t=>{
    const P=playersOf(t.id).filter(p=>!p.prospect&&!p.fleft&&!(p.joinY>G.year));
    const foreign=P.filter(p=>p.foreign);
    const o=order.find(r=>r.tid===t.id);
    const mean=fn=>P.length?P.reduce((n,p)=>n+fn(p),0)/P.length:null;
    const F=G.last?.fins?.[t.id];
    return {tid:t.id,rank:order.indexOf(o)+1,w:o.w,l:o.l,postseason:seeds.has(t.id),
      cash:t.cash,debt:loanDebt(t.id),payroll:capPay(t.id),
      profit:F?.profit??F?.net??null,age:mean(p=>p.age),ovr:mean(ovr),roster:P.length,
      prospects:P.filter(p=>!p.foreign&&p.age<=24&&(p.pot||0)-ovr(p)>=8).length,
      morale:mean(p=>p.mor??60),lowMorale:P.filter(p=>(p.mor??60)<45).length,
      grievances:P.filter(p=>Object.values(p.grv||{}).some(v=>v>0)).length,
      foreign:foreign.length,foreignOvr:foreign.length?foreign.reduce((n,p)=>n+ovr(p),0)/foreign.length:null};
  });
  delegateSeasonRows.set(G.year,{user,ai,scopes:delegateScopes,clubs});
  return delegateOffseason.apply(this,arguments);
};
function measurementSeason(){
  const row=delegateSeasonRows.get(G.year-1);
  if(!row)throw Error('Missing delegation observation '+(G.year-1));
  delegateSeasonRows.delete(G.year-1);
  return row;
}
