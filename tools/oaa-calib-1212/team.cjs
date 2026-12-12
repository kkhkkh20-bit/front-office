/* Usage: node team.cjs <run.json>...  same team+position player pairs: a team-level (tactics/park) bias would correlate them */
/* team-level bias test: per (season,team,pos) pairs of players, correlation of per-chance excess */
const fs=require('fs'); const {calc}=require('./an.cjs');
const pairs={}, teamEff={};
for(const f of process.argv.slice(2)){ const D=JSON.parse(fs.readFileSync(f));
 for(const S of D.seasons){ const G={};
  for(const p of S.P)for(const row of p.rows||[])for(const pos in row.dz){ if(!['1B','2B','3B','SS','LF','CF','RF'].includes(pos))continue; const x=calc(row.dz[pos],pos,S.lg,null,'raw'); if(x.ch<40)continue;
    (G[row.t+'|'+pos]=G[row.t+'|'+pos]||[]).push({e:x.oaa/x.ch,ch:x.ch,oaa:x.oaa,v:x.var}); }
  for(const k in G){ const L=G[k].sort((a,b)=>b.ch-a.ch), pos=k.split('|')[1]; if(L.length>=2)(pairs[pos]=pairs[pos]||[]).push([L[0].e,L[1].e]);
    const tot=L.reduce((s,x)=>s+x.oaa,0), ch=L.reduce((s,x)=>s+x.ch,0), v=L.reduce((s,x)=>s+x.v,0); (teamEff[pos]=teamEff[pos]||[]).push({oaa:tot,ch,v}); } } }
for(const pos in pairs){ const L=pairs[pos],n=L.length; const m0=L.reduce((s,x)=>s+x[0],0)/n,m1=L.reduce((s,x)=>s+x[1],0)/n; let a=0,b=0,c=0; for(const [x,y] of L){a+=(x-m0)*(y-m1);b+=(x-m0)**2;c+=(y-m1)**2;}
  const T=teamEff[pos], tsd=Math.sqrt(T.reduce((s,x)=>s+x.oaa**2,0)/T.length), tn=Math.sqrt(T.reduce((s,x)=>s+x.v,0)/T.length);
  console.log(pos,'pairs',n,'corr',(a/Math.sqrt(b*c)).toFixed(2),'| team-season total SD',tsd.toFixed(1),'binomial',tn.toFixed(1)); }
