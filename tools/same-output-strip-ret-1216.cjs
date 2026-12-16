/* STRIP for tools/check-same-output.cjs (retired records 12-16): remove only the keys this change adds to archived players (G.arch).
   Added: a.fr / a.tw.fr (퓨처스 rows), and on pitcher-side rows a counted zero r:0 and the rx flag (main drops zero fields and never stores rx).
   Applied to both engines. */
module.exports=G=>{
  const fix=(rows,isP)=>{ if(!isP||!Array.isArray(rows))return; for(const h of rows)if(h){ if(h.r===0)delete h.r; delete h.rx; } };
  for(const a of Object.values(G.arch||{})){ if(!a)continue; delete a.fr; fix(a.rows,!!a.isP);
    if(a.tw){ delete a.tw.fr; fix(a.tw.rows,!!a.tw.isP); } }
};
