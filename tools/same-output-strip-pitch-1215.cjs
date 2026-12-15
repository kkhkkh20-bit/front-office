/* STRIP for tools/check-same-output.cjs (pitch metrics 12-15): remove only the keys this change adds to a save, so the rest can be
   compared with the main engine byte for byte. Added: fp/fpsw on G.pitchY and G.batPY rows, called/vmax on G.pitchY per-type rows,
   and the same keys inside a suspended game's pitchStats/batPitch. New keys come last, so the stripped JSON keeps main's key order. */
const ROW_NEW=['fp','fpsw'], TYPE_NEW=['called','vmax'];
const rows=L=>{ for(const id in L||{}){ const r=L[id]; if(!r||typeof r!=='object')continue; for(const k of ROW_NEW)delete r[k]; for(const t of Object.values(r.types||{}))for(const k of TYPE_NEW)delete t[k]; } };
const walk=o=>{ if(!o||typeof o!=='object')return; for(const k of Object.keys(o)){ if(k==='pitchStats'||k==='batPitch')rows(o[k]); else walk(o[k]); } };
module.exports=G=>{
  for(const L of [G.pitchY,G.batPY])for(const y in L||{})rows(L[y]);
  walk(G.live); walk(G.susp); walk(G.res);
};
