/* Optional extension for measure-longrun-1212.cjs. Compare the actual ratings
   in the lineups with qualified season rates. Unlike the fixed-matchup trial,
   these are descriptive correlations and include teammate/opponent selection.
   node tools/measure-longrun-1212.cjs --seeds 11,22,33 --seasons 1 \
     --extension tools/lib/pitch-cohorts-1214.js --out dist/pitch-cohorts.json */
const measurementSeason=(()=>{
  const apply=applyGame, gone=suspGone, departed=new Map(), batters=new Map(), pitchers=new Map();
  /* A player can leave after the rain stoppage. Keep his last live ratings
     locally until the pending game is committed (including a two-way DH). */
  suspGone=function(p){
    const n=gone.apply(this,arguments);
    if(n)departed.set(p.id,p);
    return n;
  };
  function track(group,p,row,ratings){
    let r=group.get(p.id);
    if(!r)group.set(p.id,r={pa:0,pc:0,k:0,bb:0,hbp:0,hr:0,ev:0,hard:0,barrel:0,bip:0});
    r.pa++;r.pc+=row[22].n;
    for(const [k,v] of Object.entries(ratings)){
      if(!Number.isFinite(v))throw Error('Invalid rating '+k);
      r[k]=(r[k]||0)+v;
    }
    r.hbp+=+(row[3]==='HBP');
    r.k+=+(row[3]==='K');r.bb+=+(row[3]==='BB');r.hr+=+(row[3]==='HR');
    if(row[20]){
      const [ev,la]=row[20];
      r.ev+=ev;r.bip++;r.hard+=+(ev>=95*1.609344);r.barrel+=+bxBarrel(ev,la);
    }
  }
  applyGame=function(day,h,a,g,ps){
    if(!WORLD_BUILD&&!ps&&day>=G.cal.open){
      const calls=H.calls();
      for(const row of g.pbp){
        if(typeof row[1]!=='number'||row[3]==='SAC'||row[18]?.bunt||row[18]?.ibb)continue;
        const hitter=G.players[row[1]]||departed.get(row[1]),p=G.players[row[2]]||departed.get(row[2]);
        const b=hitter.isP&&hitter.tw?twFlat(hitter):hitter;
        track(batters,b,row,{eye:b.r.eye,con:conCompV(b),pow:b.r.pow,avk:avkV(b)});
        track(pitchers,p,row,{stf:p.r.stf,ctl:p.r.ctl,mv:rt2Val(p,'mv')});
      }
      if(H.calls()!==calls)throw Error('Rating observation consumed RNG');
    }
    return apply.apply(this,arguments);
  };
  function qualified(group,ledger,arm){
    const rows=[];
    for(const [id,r] of group){
      const s=ledger[id];
      if(r.pc!==s?.n||r.bip!==s.inplay||r.bip+r.bb+r.k+r.hbp!==r.pa)throw Error('Season ledger mismatch');
      if(r.pa<200)continue;
      const v={};
      for(const k of (arm?['stf','ctl','mv']:['eye','con','pow','avk']))v[k]=r[k]/r.pa;
      for(const k of ['bb','k','hr'])v[k]=100*r[k]/r.pa;
      v.ev=r.ev/r.bip;v.hard=100*r.hard/r.bip;v.barrel=100*r.barrel/r.bip;
      for(const k of (arm?['whiff','csw']:['chase','whiff','zc'])){
        const x=arm?pitchStatValue(s,k):batPitchValue(s,k);
        v[k]=x==null?null:100*x;
      }
      rows.push(v);
    }
    return rows;
  }
  /* Average ranks for ties. Include every player tied at either quartile
     boundary, so ordering of identical ratings never changes the means. */
  function ranks(values){
    const sorted=[...values].sort((a,b)=>a-b), map=new Map();
    for(let i=0,j;i<sorted.length;i=j){
      j=i+1;
      while(j<sorted.length&&sorted[j]===sorted[i])j++;
      map.set(sorted[i],(i+j-sorted.length)/2);
    }
    return values.map(x=>map.get(x));
  }
  function compare(group,x,y){
    const rows=group.filter(v=>Number.isFinite(v[x])&&Number.isFinite(v[y])).sort((a,b)=>a[x]-b[x]);
    const n=rows.length,q=Math.floor(n/4);
    if(!q)throw Error('Insufficient cohort for '+x+' '+y);
    const low=rows.filter(v=>v[x]<=rows[q-1][x]),high=rows.filter(v=>v[x]>=rows[n-q][x]);
    const mean=a=>a.reduce((s,v)=>s+v[y],0)/a.length;
    const X=ranks(rows.map(v=>v[x])),Y=ranks(rows.map(v=>v[y]));
    const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
    const rho=dot(X,Y)/Math.sqrt(dot(X,X)*dot(Y,Y));
    if(!Number.isFinite(rho))throw Error('Undefined rank correlation for '+x+' '+y);
    return {x,y,n,lowN:low.length,highN:high.length,low:mean(low),high:mean(high),rho};
  }
  return ()=>{
    const calls=H.calls(),y=G.year-1;
    const b=qualified(batters,G.batPY[y],false),p=qualified(pitchers,G.pitchY[y],true);
    const metrics=(group,map)=>Object.entries(map).flatMap(([x,keys])=>keys.map(k=>compare(group,x,k)));
    const results={
      bat:metrics(b,{eye:['chase','bb'],con:['whiff','zc'],avk:['k'],pow:['ev','hard','barrel','hr']}),
      pit:metrics(p,{stf:['whiff','k','csw'],ctl:['bb'],mv:['hard','hr']})
    };
    batters.clear();pitchers.clear();departed.clear();
    if(H.calls()!==calls)throw Error('Season observation consumed RNG');
    return results;
  };
})();
