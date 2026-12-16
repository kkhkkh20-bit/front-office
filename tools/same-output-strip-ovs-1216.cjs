/* STRIP for tools/check-same-output.cjs (overseas/amateur stat lines 12-16): remove only the columns this change adds to a save, on both
   engines, so the rest can be compared with the main engine byte for byte. Added: gs/w/lo/sv/hld on simulated overseas rows (35p
   ovsPlateBlank: sim=1, l or lvl = league; G.abroad[].plate) and the starts/decisions/cs/sh a simulated line keeps in ovpLineE; sv/hld on amateur pitching rows
   (p.amY rows, p.am totals, the two last cells of G.amU entry arrays and their yS transfer copies). Players kept as JSON (G.abroad pj) are stripped the same way. */
const OVS=['gs','w','lo','sv','hld','cs','sh'], AMP=['sv','hld'], AM_LEN=2+14;
const walk=(o,seen)=>{ if(!o||typeof o!=='object'||seen.has(o))return; seen.add(o);
  if(Array.isArray(o)){ for(const x of o)walk(x,seen); return; }
  if(o.sim===1&&(typeof o.l==='string'||typeof o.lvl==='string'))for(const k of OVS)delete o[k];
  if(o.isP&&(o.amY||o.am)){ for(const r of o.amY||[])if(r&&typeof r==='object')for(const k of AMP)delete r[k]; if(o.am)for(const k of AMP)delete o.am[k]; }
  for(const k of Object.keys(o)){ const v=o[k];
    if(k==='pj'&&typeof v==='string'){ try{ const q=JSON.parse(v); walk(q,new Set()); o[k]=JSON.stringify(q); }catch(e){} }
    else walk(v,seen); } };
module.exports=G=>{
  const cut=r=>Array.isArray(r)&&r.length>AM_LEN?r.slice(0,AM_LEN):r;
  for(const e of Object.values(G.amU?.L||{})){ if(!e||!e.P)continue; if(Array.isArray(e.y))e.y=e.y.map(cut); for(const L of Object.values(e.yS||{}))for(const m of L||[])if(m)m.r=cut(m.r); }
  walk(G,new Set());
};
