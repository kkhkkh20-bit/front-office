/* STRIP for tools/check-same-output.cjs (pitcher runs allowed 12-15): remove only the keys this change adds to a save.
   Added: r (runs allowed) and rx (line began before r was counted) on pitchers' 1군 season rows in p.hist. r is appended after
   main's keys by addTo, so the stripped JSON keeps main's key order. Applied to both engines. */
module.exports=G=>{
  for(const p of Object.values(G.players||{})){ if(!p||!p.isP||!Array.isArray(p.hist))continue;
    for(const h of p.hist)if(h&&h.lvl==='1군'&&h.src!=='import'){ delete h.r; delete h.rx; } }
};
