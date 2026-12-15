/* For tools/check-same-output.cjs with the engine that includes 88d_fan_map.
   Compare the full game and RNG across settlement, Jan 1 and next opening.
   Drop only the winter comparison snapshot and the previous city counts.
   Current shares, reputation, population, markets and fan archives remain. */
'use strict';
module.exports=g=>{
  if(g.sea)delete g.sea.fanMapClose;
  if(g.fmap)delete g.fmap.q;
};
