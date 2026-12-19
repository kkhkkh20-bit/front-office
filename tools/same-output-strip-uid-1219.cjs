/* 12-19 unified ids c1 (96u_uid): the registry G.uid is the only saved field the stage adds.
   STRIP=tools/same-output-strip-uid-1219.cjs BASE_ENGINE=<main engine.js> node tools/check-same-output.cjs */
module.exports=save=>{ delete save.uid; };
