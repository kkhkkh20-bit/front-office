/* STRIP for tools/check-same-output.cjs (injury retirement 12-18): remove only the keys this change adds to players.
   Added: p.injSurg (major-surgery record), p.injRet (winter retirement thought), p.retInj (retired after injuries),
   and on injury records h.rf (rehab check done) / h.rs (re-surgery after failed rehab). Applied to both engines. */
module.exports=G=>{
  for(const p of Object.values(G.players||{})){ if(!p)continue; delete p.injSurg; delete p.injRet; delete p.retInj;
    for(const h of p.injHist||[])if(h){ delete h.rf; delete h.rs; } }
};
