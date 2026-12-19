/* STRIP for tools/check-same-output.cjs (Japan farm 12-19, 35zo/35zs): remove the overseas state this change touches, on both engines,
   so the rest of the save can be compared with the main engine byte for byte. The farm (G.ovr.JF, G.ovr.jf) and its swaps change the
   overseas rosters (G.ovr), the NPB first-team registration and box scores (G.ovl.NPB), the overseas GM desks' logs (G.ovgm) and the
   farm rows of spotlight players (G.wps.L[].jf/jfL). Main R() call counts are compared unstripped. */
module.exports=G=>{
  delete G.ovr;
  if(G.ovl)delete G.ovl.NPB;
  delete G.ovgm;
  for(const e of G.wps?.L||[]){delete e.jf;delete e.jfL;}
};
