/* League offense with the pitch engine off vs on (docs/claude/pitch-engine-offense-1212.md).
   Reuses tools/pitch-engine-calib.cjs unchanged and adds pitcher earned runs / outs (ERA) and BIP stage counters.
   Usage (after `bash build.sh --engine-out dist/engine.js`): node tools/measure-pe-offense-1212.cjs [seasons=3] [seed0=11]   env MODE=both|off|on */
const fs=require('fs'), path=require('path'), Module=require('module');
const file=path.join(__dirname,'pitch-engine-calib.cjs'); let src=fs.readFileSync(file,'utf8');
const add=(from,to)=>{ if(!src.includes(from))throw new Error('calib harness changed: '+from.slice(0,60)); src=src.replace(from,to); };
/* ERA: pitcher box rows (outs, er) in the same games the harness counts */
add("const A={g:0,","const A={er:0,outs:0,peN:0,peBIP:0,g:0,");
add("if(x.pa!=null){","if(x.pa==null&&x.outs!=null){ A.er+=x.er||0; A.outs+=x.outs||0; } if(x.pa!=null){");
/* ERA and K-BB rows in the printed table */
add("'R/G':f(A.r/A.g/2,2),","'R/G':f(A.r/A.g/2,2),ERA:f(A.er*27/A.outs,2),OPS:f((A.h+A.bb+A.hbp)/(A.ab+A.bb+A.hbp+A.sf)+(s1+2*A.d+3*A.tr+4*A.hr)/A.ab),'HR/G':f(A.hr/A.g/2,2),");
const m=new Module(file,module); m.filename=file; m.paths=Module._nodeModulePaths(__dirname); m._compile(src,file);
