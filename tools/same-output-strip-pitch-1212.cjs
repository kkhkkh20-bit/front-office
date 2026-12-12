/* STRIP for tools/check-same-output.cjs (pitch metrics 12-12): remove only what the change adds to a save, so the rest can be compared
   with the main engine byte for byte. Added: G.batPY (batter pitch ledger), and in G.pitchY the pitcher-row keys zone/zswings/zwhiffs/fouls/inplay
   and the per-type keys swings/whiffs/outside/chases/zone. The original keys keep their order, so the stripped JSON matches main's exactly. */
const ROW_NEW=['zone','zswings','zwhiffs','fouls','inplay'], TYPE_NEW=['swings','whiffs','outside','chases','zone'];
module.exports=G=>{
  delete G.batPY;
  for(const y in G.pitchY||{})for(const id in G.pitchY[y]){ const r=G.pitchY[y][id]; for(const k of ROW_NEW)delete r[k]; for(const t of Object.values(r.types||{}))for(const k of TYPE_NEW)delete t[k]; }
};
