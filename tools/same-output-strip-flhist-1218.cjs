/* futures-hub-1218: the only intended save change is the new G.flHist season summary (92b). Strip it from both engines' saves:
   STRIP=tools/same-output-strip-flhist-1218.cjs BASE_ENGINE=<main dist/engine.js> FULL=1 node tools/check-same-output.cjs */
module.exports=save=>{ delete save.flHist; };
