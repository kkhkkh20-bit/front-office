/* STRIP for tools/check-same-output.cjs (league parity 12-18, 96_club_common): the only save field the change adds is the domestic ability
   map (ab) on overseas coach contracts that a GM signs (G.ovgm.clubs[lg][c].crew[role].ab, 35x ovgmCoachSign). */
module.exports=G=>{ for(const L of Object.values(G?.ovgm?.clubs||{}))for(const o of L||[])for(const p of Object.values(o?.crew||{}))if(p)delete p.ab; };
