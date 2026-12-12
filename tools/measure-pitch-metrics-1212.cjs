/* League pitch metrics from the new season ledgers (pitch metrics 12-12): one regular season per seed with the pitch engine on.
   Reuses tools/pitch-engine-calib.cjs unchanged (its pbp counts are the cross-check) and adds the sums of G.pitchY (pitchers) and G.batPY (batters).
   Usage (after `bash build.sh --engine-out dist/engine.js`): node tools/measure-pitch-metrics-1212.cjs [seasons=3] [seed0=11] */
const fs=require('fs'), path=require('path'), Module=require('module');
const file=path.join(__dirname,'pitch-engine-calib.cjs'); let src=fs.readFileSync(file,'utf8');
const add=(from,to)=>{ if(!src.includes(from))throw new Error('calib harness changed: '+from.slice(0,60)); src=src.replace(from,to); };
add("return A;`;","const Y=Math.max(...Object.keys(G.pitchY||{}).map(Number)), sumL=L=>{ const o={}; for(const r of Object.values(L||{}))for(const k in r)if(typeof r[k]==='number')o[k]=(o[k]||0)+r[k]; return o; };\nconst P=sumL(G.pitchY?.[Y]), B=sumL(G.batPY?.[Y]); for(const k in P)A['P_'+k]=P[k]; for(const k in B)A['B_'+k]=B[k];\nconst bq=Object.values(G.batPY?.[Y]||{}).filter(r=>r.swings>=50); A.bQual=bq.length;\nreturn A;`;");
process.env.MODE='on'; process.env.JSON='1';
const lines=[]; const log=console.log; console.log=(...x)=>{ const s=x.join(' '); if(s.startsWith('{'))lines.push(JSON.parse(s)); };
const m=new Module(file,module); m.filename=file; m.paths=Module._nodeModulePaths(__dirname); m._compile(src,file);
console.log=log;
const f=(x,n=1)=>Number.isFinite(x)?(+x.toFixed(n)).toFixed(n):'-';
const rows=[['투구 수(투수 장부)',A=>A.P_n,0],['투수·타자 장부 투구 수 일치',A=>A.P_n===A.B_n?'예':'아니오'],
  ['존%',A=>100*A.P_zone/A.P_n],['스윙%',A=>100*A.P_swings/A.P_n],['헛스윙%(스윙당)',A=>100*A.P_whiffs/A.P_swings],['체이스%(존 밖 스윙)',A=>100*A.P_chases/A.P_outside],
  ['존 안 스윙%',A=>100*A.P_zswings/A.P_zone],['존 안 컨택%',A=>100-100*A.P_zwhiffs/A.P_zswings],['파울/컨택%',A=>100*A.P_fouls/(A.P_swings-A.P_whiffs)],
  ['calib pbp 존%(교차 확인)',A=>100*A.zn/A.pit],['calib pbp 헛스윙%(교차 확인)',A=>100*A.wh/A.sw],['50스윙 이상 타자 수',A=>A.bQual,0]];
const tot={}; for(const A of lines)for(const k in A)if(typeof A[k]==='number')tot[k]=(tot[k]||0)+A[k]; tot.bQual=lines.reduce((n,A)=>n+A.bQual,0)/lines.length;
console.log('| 항목 | '+lines.map(A=>'seed '+A.seed).join(' | ')+' | 3시드 합 |'); console.log('|---|'+lines.map(()=>'---|').join('')+'---|');
for(const [l,fn,n=1] of rows){ const v=A=>{ const x=fn(A); return typeof x==='string'?x:f(x,n); }; console.log(`| ${l} | ${lines.map(v).join(' | ')} | ${v(tot)} |`); }
