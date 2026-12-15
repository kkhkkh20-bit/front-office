/* Optional extension for measure-longrun-1212.cjs. Append after
   observe-finance-1214.js. Follow actual negotiations through a hire,
   not previews. Collect quotes made by the engine without requesting
   an extra quote or changing a save, a bid, a budget or a random draw. */
{
  const nextMeasurement=measurementSeason;
  const season=()=>({coaches:[],imports:[],unmatched:[],errors:[]});
  let results=season();
  measurementSeason=function(){
    const r={...nextMeasurement(),bids:results};
    results=season();
    return r;
  };
  const pendingStaff=new WeakMap(),pendingPlayers=new WeakMap();
  const error=(k,id,tid)=>results.errors.push({k,id,tid,d:G.day});
  const checkStaff=cmBidFunds,raceStaff=cmBidRace,takeStaff=cmAiTake;
  let staffPrices=null;
  cmBidFunds=function(tid,role,sal){
    const r=checkStaff.apply(this,arguments);
    if(staffPrices&&r.ok)staffPrices.set([tid,role,sal].join('/'),{need:r.need,left:r.left});
    return r;
  };
  cmBidRace=function(c,tids,roles,manual){
    const before=staffPrices;
    staffPrices=new Map();
    try{
      const r=raceStaff.apply(this,arguments);
      if(r.winner&&!WORLD_BUILD){
        const row={id:c.id,d:G.day,ask:c.sal,tid:r.win,offers:r.offers.map(b=>({
          tid:b.tid,role:b.role,sal:b.sal,start:b.start,raises:b.raises,
          manual:b.tid===manual?.tid,...staffPrices.get([b.tid,b.role,b.sal].join('/'))
        }))};
        pendingStaff.set(c,row);
      }
      return r;
    }finally{staffPrices=before;}
  };
  cmAiTake=function(tid,c,cur,sal){
    const row=pendingStaff.get(c),r=takeStaff.apply(this,arguments);
    if(WORLD_BUILD)return r;
    if(row?.d===G.day&&row.tid===tid){
      results.coaches.push(row);
      if(!row.offers.some(b=>b.tid===tid&&b.role===c.role&&b.sal===sal&&sal===c.sal))error('staff terms',c.id,tid);
      for(const b of row.offers){
        if(!b.manual&&!(b.need<=b.left))error('staff funds',c.id,b.tid);
        if(b.raises&&!(b.sal>b.start))error('staff raise',c.id,b.tid);
      }
    }else results.unmatched.push({d:G.day,k:'coach',id:c.id,tid});
    pendingStaff.delete(c);
    return r;
  };
  const checkImport=foBidLegal,raceImport=foRivals,takeImport=aiForeignSign;
  let importPrices=null;
  foBidLegal=function(tid,q,up,plan,g,i){
    const ok=checkImport.apply(this,arguments);
    if(importPrices&&ok)importPrices.set([tid,up,g,i].join('/'),{
      need:Math.round(g*plan.fr)+Math.round(i*plan.fr),left:plan.left
    });
    return ok;
  };
  foRivals=function(q){
    const before=importPrices;
    importPrices=new Map();
    try{
      const rows=raceImport.apply(this,arguments);
      if(!WORLD_BUILD&&rows.length&&rows.some(b=>b.total0!=null)){
        const data={id:q.id,d:G.day,kind:q.foreign,ask:q.ask,offers:rows.map(b=>({
          tid:b.tid,g:b.g,i:b.i,up:b.up,start:b.start,total0:b.total0,raises:b.raises,
          ...importPrices.get([b.tid,b.up,b.g,b.i].join('/'))
        }))};
        for(const b of rows)pendingPlayers.set(b,data);
      }
      return rows;
    }finally{importPrices=before;}
  };
  aiForeignSign=function(tid,q,why,offer){
    const row=pendingPlayers.get(offer),open=q.team==null;
    const r=takeImport.apply(this,arguments);
    if(WORLD_BUILD||q.team!==tid||!open)return r;
    if(!row){
      results.unmatched.push({d:G.day,k:'import',id:q.id,tid});
      return r;
    }
    results.imports.push({...row,tid});
    if(!row.offers.some(b=>b.tid===tid&&b.g===q.sal&&b.g===offer.g&&b.i===offer.i))error('import terms',q.id,tid);
    for(const b of row.offers){
      if(!(b.need<=b.left))error('import funds',q.id,b.tid);
      if(b.raises&&!(b.g>b.start||b.g+b.i>b.total0))error('import raise',q.id,b.tid);
    }
    return r;
  };
}
