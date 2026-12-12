/* STRIP for tools/check-same-output.cjs (DRS 12-12): remove only what the change adds to a save. Added: dz[pos][23..25] on player season
   lines (errors, double-play chances, double plays) and G.bxLg[y][lvl].d[pos][24..37] (errors by bucket, double-play pair). Main's rows are
   exactly 23 and 24 long, so cutting back to those lengths gives main's JSON byte for byte. The manager dialogue cache keys (44 mvDialogueKey0)
   hash the user's whole season lines, new slots included, so only those keys change; the dialogue text itself stays identical. */
const cut=(D,n)=>{ for(const k in D||{})if(Array.isArray(D[k])&&D[k].length>n)D[k].length=n; };
module.exports=G=>{
  for(const p of Object.values(G.players||{}))for(const h of p.hist||[])cut(h.dz,23);
  for(const m of Object.values(G.mgr||{}))for(const t of Object.values(m?.dialogue?.last||{}))if(t)delete t.key;
  for(const y in G.bxLg||{})for(const l in G.bxLg[y])cut(G.bxLg[y][l].d,24);
};
