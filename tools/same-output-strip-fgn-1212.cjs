/* STRIP for tools/check-same-output.cjs (fgn-guide 12-12): remove only what the change adds or replaces in a save, so the rest can be compared
   with the main engine byte for byte. Added: G.fgAl (alert record), G.fgE/G.fgId (early offers; not created in the January-start harness),
   p.fge, and the alert mails (m.fgA). Replaced: inside the Nov 15 ~ Mar 1 bundle window the weekly "새 외국인 후보" mail of fNewWeek is replaced
   by the bundle, so that mail and the weekly foreign-scouting digest it merges into (m.dg 'fscout') are removed from both engines. Mail ids/sequence are renumbered in order on both sides. */
module.exports=G=>{
  delete G.fgAl; delete G.fgE; delete G.fgId;
  for(const p of Object.values(G.players||{}))if(p)delete p.fge;
  const drop=m=>m&&(m.fgA||/^새 외국인 후보: /.test(m.subj||'')||m.dg==='fscout'); /* the weekly foreign-scouting digest merges those same mails, so it goes on both sides too */
  const gone=new Set((G.mail||[]).filter(drop).map(m=>m.id));
  G.mail=(G.mail||[]).filter(m=>!drop(m));
  G.stops=(G.stops||[]).filter(m=>!drop(m)&&!gone.has(m&&m.id));
  const ids=new Map(); [...G.mail].reverse().forEach((m,i)=>{ ids.set(m.id,i); m.id=i; }); delete G.mailSeq;
  const walk=(o,d)=>{ if(!o||typeof o!=='object'||d>6)return; if(Array.isArray(o)){ for(const x of o)walk(x,d+1); return; } for(const k in o){ const v=o[k]; if(k==='mid'&&ids.has(v))o[k]=ids.get(v); else if(k==='mid'&&gone.has(v))o[k]=null; else if(v&&typeof v==='object'&&k!=='players')walk(v,d+1); } };
  walk(G,0); /* mail references held elsewhere (events, training plans, requests) follow the renumbering */
};
