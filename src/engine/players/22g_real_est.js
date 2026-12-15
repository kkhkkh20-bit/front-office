/* ===== Real-league-based roster: stats -> ratings estimator (12-08) =====
   Pure functions, no RNG, no reads of G. Used by the optional "실제 리그 기반 로스터" new game and by the
   planned editor import. Forward model (fitted by tools/real-roster-fit.cjs on seasons this engine simulated
   with known ratings): every per-PA / per-BF rate is linear in the ratings, separately for 1군 and 퓨처스.
   Estimation is the MAP inverse of that model: each season line is one noisy observation of each rate
   (binomial noise + model residual), combined with a rating prior for the player's position or role.
   Real lines are first moved to this engine's scoring environment: rate x engine league rate / real league
   rate of the same season and level (BABIP by difference), so a league-average hitter maps to an
   engine-average hitter whatever the real run environment was.
   Line: {y, lvl:'1군'|'퓨처스', pa,ab,h,d,tr,hr,bb,hbp,so,sb,cs | bf,outs,h,hr,bb,hbp,so,er,g,gs, lg:{league totals}}
   Ratings not covered by stats: def from opts.def (20-80 grade) or opts.fRuns (fielding runs per season,
   heuristic), vit from opts.gShare (games / club games, heuristic); otherwise the position prior. */
const RR_RATES={
  batKeys:['con','pow','eye','spd'], pitKeys:['stf','ctl'],
  bat:{
    k:h=>({x:h.so/h.pa,n:h.pa}),
    bb:h=>({x:((h.bb||0)+(h.hbp||0))/h.pa,n:h.pa}),
    hr:h=>({x:h.hr/h.pa,n:h.pa}),
    babip:h=>{ const n=h.ab-h.so-h.hr; return {x:n>0?(h.h-h.hr)/n:0,n:Math.max(0,n)}; },
    xbh:h=>{ const n=h.h-h.hr; return {x:n>0?((h.d||0)+(h.tr||0))/n:0,n:Math.max(0,n)}; },
    sba:h=>{ const n=h.h-(h.d||0)-(h.tr||0)-h.hr+(h.bb||0)+(h.hbp||0); return {x:n>0?((h.sb||0)+(h.cs||0))/n:0,n:Math.max(0,n)}; },
  },
  pit:{
    k:h=>({x:h.so/h.bf,n:h.bf}),
    bb:h=>({x:((h.bb||0)+(h.hbp||0))/h.bf,n:h.bf}),
    hr:h=>({x:h.hr/h.bf,n:h.bf}),
    babip:h=>{ const n=h.bf-(h.bb||0)-(h.hbp||0)-h.so-h.hr; return {x:n>0?(h.h-h.hr)/n:0,n:Math.max(0,n)}; },
  },
  add:{babip:1}, /* moved to the engine environment by difference; the rest by ratio */
};
/*RR_COEF_BEGIN*/const RR_COEF={"lg":{"1군":{"bat":{"k":0.1964400687004286,"bb":0.103471687388489,"hr":0.025941604635700014,"babip":0.33428361545662605,"xbh":0.20712087075175326,"sba":0.07480934283053535},"pit":{"k":0.20168919405738,"bb":0.10623658083202443,"hr":0.02663479689323746,"babip":0.34120118234281444}},"퓨처스":{"bat":{"k":0.20509450455444886,"bb":0.09441319554749936,"hr":0.021444425757396437,"babip":0.34629914693369535,"xbh":0.2582972713610603,"sba":0.023116532441639585},"pit":{"k":0.20821063681338253,"bb":0.09584767573970983,"hr":0.021770244662306152,"babip":0.34536148552525847}}},"bat":{"1군":{"k":{"b":[0.43237,-0.003022,0.00012075,-0.0015162,-0.00011471],"m":0.0109,"sd":0.02158,"n":1115},"bb":{"b":[-0.033645,0.00024998,0.00018501,0.0020035,0.00018662],"m":0.00164,"sd":0.01504,"n":1115},"hr":{"b":[-0.013839,-0.0000091008,0.00083175,-0.000016967,-0.000045011],"m":0.001,"sd":0.007569,"n":1115},"babip":{"b":[0.24248,0.001315,-0.000064182,-0.000072172,0.00057106],"m":0.0177,"sd":0.03277,"n":1115},"xbh":{"b":[-0.014861,0.0010031,0.0016763,-0.000039069,0.0015613],"m":0.00703,"sd":0.0441,"n":1115},"sba":{"b":[-0.17017,0.00013488,-0.00016634,-0.0001957,0.0048144],"m":0.0239,"sd":0.0339,"n":1115}},"퓨처스":{"k":{"b":[0.34485,-0.0026172,-0.000043401,-0.001096,0.000015076],"m":0.00943,"sd":0.02497,"n":1570},"bb":{"b":[0.00078431,-0.00001494,-0.000012726,0.0024923,0.000029519],"m":0.001,"sd":0.01677,"n":1570},"hr":{"b":[-0.0097836,-0.000064054,0.00089579,-0.000043934,0.000033466],"m":0.00119,"sd":0.008572,"n":1570},"babip":{"b":[0.27007,0.0011615,-0.000069174,0.000033298,0.0008728],"m":0.0151,"sd":0.03658,"n":1570},"xbh":{"b":[0.06756,0.0013943,0.0027235,-0.00031163,0.0011944],"m":0.00668,"sd":0.05373,"n":1570},"sba":{"b":[-0.088252,0.0000013281,-0.000033604,-0.000069868,0.0029755],"m":0.025,"sd":0.0304,"n":1570}}},"pit":{"1군":{"k":{"b":[0.062362,0.0027565,-0.00015986],"m":0.001,"sd":0.0233,"n":1484},"bb":{"b":[0.20293,0.000039979,-0.0019479],"m":0.00652,"sd":0.01823,"n":1484},"hr":{"b":[0.055694,-0.00026365,-0.00031003],"m":0.00688,"sd":0.01069,"n":1484},"babip":{"b":[0.38278,-0.00026926,-0.00077932],"m":0.0219,"sd":0.03768,"n":1484}},"퓨처스":{"k":{"b":[0.092291,0.0033043,-0.000093147],"m":0.00764,"sd":0.02567,"n":1681},"bb":{"b":[0.14649,0.000037344,-0.0014639],"m":0.00355,"sd":0.01832,"n":1681},"hr":{"b":[0.033645,-0.00012344,-0.00021237],"m":0.00292,"sd":0.009409,"n":1681},"babip":{"b":[0.38163,-0.00013607,-0.0010596],"m":0.00353,"sd":0.03512,"n":1681}}},"sta":{"b":[35.593,2.1411,-4.6728],"sd":10.47},"pos":{"C":{"con":[39.14,9.02],"pow":[41,10.08],"eye":[42.22,9.43],"spd":[35.45,8.7],"def":[51.25,11.44],"vit":[52.16,9.16]},"1B":{"con":[42.76,10.8],"pow":[47.76,10.79],"eye":[42.95,9.71],"spd":[43.13,10.87],"def":[39,10.54],"vit":[52.25,8.62]},"2B":{"con":[41.07,9.21],"pow":[36.36,8.46],"eye":[40.43,10.42],"spd":[44.77,10.96],"def":[45.96,10.73],"vit":[51.73,9.53]},"3B":{"con":[43.86,8.95],"pow":[43.22,9.26],"eye":[43.67,10.3],"spd":[43.77,11.94],"def":[43.68,10.65],"vit":[51.04,9.1]},"SS":{"con":[41.12,9.53],"pow":[38.08,9.08],"eye":[40.65,9.5],"spd":[45.41,11.21],"def":[47.66,11.01],"vit":[51.79,8.82]},"LF":{"con":[43.06,9.22],"pow":[47.5,9.62],"eye":[42.81,10.26],"spd":[42.95,10.82],"def":[38.34,10.17],"vit":[52.13,9.65]},"CF":{"con":[40.07,9.85],"pow":[37.27,9.25],"eye":[40.85,9.59],"spd":[45.39,9.91],"def":[46.49,8.94],"vit":[51.33,9.72]},"RF":{"con":[42.39,8.68],"pow":[48.39,10.15],"eye":[43.5,11.22],"spd":[43.87,10.75],"def":[39.06,9.35],"vit":[52.85,8.44]},"SP":{"stf":[53.54,7.51],"ctl":[53.95,7.08],"sta":[60.56,7.24]},"RP":{"stf":[39.3,8.44],"ctl":[39.85,8.5],"sta":[38.63,11.13]}},"sta2":{"b":[17.76,3.1986,-5.6419],"sd":8.65},"pos1":{"C":{"con":[47.44,7.53],"pow":[50.25,6.28],"eye":[50.01,7.26],"spd":[42.36,8.79],"def":[62.38,5.24],"vit":[53.76,9.54]},"1B":{"con":[53.92,7.36],"pow":[58.47,6.28],"eye":[53.39,7.13],"spd":[54,7.33],"def":[49.41,8.37],"vit":[52.25,8.91]},"2B":{"con":[51.23,7.44],"pow":[44.46,9.13],"eye":[50.59,8.8],"spd":[55.88,5.98],"def":[57.7,7.63],"vit":[52.58,9.01]},"3B":{"con":[51.96,5.98],"pow":[51.24,7.36],"eye":[52.69,8.23],"spd":[53.48,10.5],"def":[54.32,8.19],"vit":[51.85,8.96]},"SS":{"con":[50.17,6.92],"pow":[46.15,6.9],"eye":[47.97,8.69],"spd":[54.82,7.43],"def":[59.82,4],"vit":[52.6,8.41]},"LF":{"con":[52.63,4],"pow":[57.09,5.78],"eye":[51.54,7.86],"spd":[54.37,6.53],"def":[49.31,7.06],"vit":[52.16,9.91]},"CF":{"con":[50.06,7.88],"pow":[46.27,9.36],"eye":[49.84,6.49],"spd":[53.41,6.26],"def":[55.66,6.78],"vit":[50.98,9.31]},"RF":{"con":[50.93,4.21],"pow":[57.1,6.1],"eye":[54.38,7.69],"spd":[53.47,7.95],"def":[49.28,8.19],"vit":[54.02,7.53]},"SP":{"stf":[54.9,5.29],"ctl":[54.88,6.56],"sta":[61.34,6.64]},"RP":{"stf":[47.93,5.2],"ctl":[48.77,5.59],"sta":[44.62,11.16]}},"pos2":{"C":{"con":[33.86,5.87],"pow":[35.3,7.66],"eye":[36.12,4.63],"spd":[31.26,5.22],"def":[45.2,9.85],"vit":[51.58,8.39]},"1B":{"con":[37.43,7.7],"pow":[42.74,7.05],"eye":[37.43,5.39],"spd":[36.68,7.45],"def":[32.32,4.33],"vit":[52.52,8.34]},"2B":{"con":[37.49,5.45],"pow":[33.21,4.86],"eye":[36.06,6.98],"spd":[40.14,8.34],"def":[41.43,6.72],"vit":[51.71,9.38]},"3B":{"con":[39.41,6.43],"pow":[38.51,6.44],"eye":[38.93,6.99],"spd":[38.27,8.62],"def":[36.88,5.49],"vit":[51.04,8.88]},"SS":{"con":[35.62,5.59],"pow":[33.88,6.68],"eye":[36.47,6.54],"spd":[39.88,9.06],"def":[42.05,7.17],"vit":[51.33,9.27]},"LF":{"con":[38.47,6.24],"pow":[43.08,5.71],"eye":[38.5,8.5],"spd":[37.27,7.27],"def":[31.87,5.21],"vit":[52.82,9.44]},"CF":{"con":[35.39,6.66],"pow":[33.34,5.9],"eye":[36.07,7.4],"spd":[41.46,6.89],"def":[42.64,4.32],"vit":[51.66,9.8]},"RF":{"con":[38.52,6.81],"pow":[43.71,8.65],"eye":[36.92,7.43],"spd":[38.63,8.62],"def":[33.68,4],"vit":[52.72,9]},"SP":{"stf":[36.42,11.58],"ctl":[42.58,4],"sta":[51.93,7.87]},"RP":{"stf":[34.53,5.04],"ctl":[35.21,5.47],"sta":[37.2,10.92]}},"target":{"bat":{"con":[42.1,11],"pow":[42,11.6],"eye":[41.5,11.1],"spd":[43.2,11.9],"def":[44.7,11.9],"vit":[51.9,8.6]},"pit":{"stf":[40.7,10.6],"ctl":[41.3,10.4],"sta":[42.1,13.7]}}};/*RR_COEF_END*/
const rrClamp=(v,a,b)=>v<a?a:v>b?b:v;
/* League rates from league totals (batting side for bat rates, pitching side for pit rates) */
function rrLgOf(t){ const o={bat:{},pit:{}};
  if(t.pa)for(const k in RR_RATES.bat)o.bat[k]=RR_RATES.bat[k](t).x;
  const bf=t.bf||t.pa; if(bf){ const tp=Object.assign({},t,{bf}); for(const k in RR_RATES.pit)o.pit[k]=RR_RATES.pit[k](tp).x; }
  return o; }
const RR_RECENT=[1,.75,.5,.35]; /* season weight by years before the newest line */
/* Move one rate observation to the engine environment */
function rrMove(kind,key,x,lvl,lg){ const eng=RR_COEF.lg[lvl]&&RR_COEF.lg[lvl][kind][key], real=lg&&lg[kind]&&lg[kind][key];
  if(eng==null||real==null||!(real>0))return x; return RR_RATES.add[key]?x+eng-real:x*eng/real; }
function rrSolve(A,b){ const n=b.length, M=A.map((r,i)=>r.concat([b[i]]));
  for(let c=0;c<n;c++){ let p=c; for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r; const t=M[c]; M[c]=M[p]; M[p]=t;
    for(let r=0;r<n;r++)if(r!==c){ const f=M[r][c]/M[c][c]; for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]; } }
  return M.map((r,i)=>r[n]/r[i]); }
/* MAP solve for the stat-driven keys. prior: {key:[mean,sd]}. Full rosters can pass a sample-aware
   opts.prior and a weight per season (including a combined pre-history line). Other callers use RR_RECENT. */
function rrMap(kind,keys,lines,prior){
  const n=keys.length, A=keys.map(()=>Array(n).fill(0)), b=Array(n).fill(0);
  keys.forEach((k,i)=>{ const [m,s]=prior[k]; A[i][i]+=1/(s*s); b[i]+=m/(s*s); });
  const yMax=Math.max(...lines.map(l=>l.y||0)); let used=0;
  for(const L of lines){ const lvl=L.lvl==='퓨처스'?'퓨처스':'1군', model=RR_COEF[kind==='bat'?'bat':'pit'][lvl]; if(!model)continue;
    const w=L.weight??RR_RECENT[Math.min(RR_RECENT.length-1,Math.max(0,yMax-(L.y||yMax)))], lg=L.lg&&(L.lg.bat||L.lg.pit)?L.lg:(L.lg?rrLgOf(L.lg):null);
    if(!(kind==='bat'?L.pa>0:L.bf>0))continue; used+=w*(kind==='bat'?L.pa:L.bf);
    for(const key in RR_RATES[kind]){ const c=model[key]; if(!c||L.skip?.[key])continue; const o=RR_RATES[kind][key](L); if(!(o.n>0))continue;
      const x=rrMove(kind,key,o.x,lvl,lg), p0=rrClamp(RR_COEF.lg[lvl][kind][key],.005,.995), prec=w/(p0*(1-p0)/o.n+c.m*c.m), y=x-c.b[0];
      for(let i=0;i<n;i++){ b[i]+=prec*c.b[i+1]*y; for(let j=0;j<n;j++)A[i][j]+=prec*c.b[i+1]*c.b[j+1]; } } }
  const x=rrSolve(A,b), r={}; keys.forEach((k,i)=>r[k]=Math.round(rrClamp(x[i],20,80)*10)/10); return {r,used}; }
/* Prior: 1군 regulars when most of the sample is 1군, 퓨처스 regulars when it is 퓨처스, else every club player of that position/role */
function rrPrior(kind,lines,key){ let a=0,f=0; for(const L of lines){ const n=kind==='bat'?L.pa||0:L.bf||0; if(L.lvl==='퓨처스')f+=n; else a+=n; } const T=a>=f&&a>0?RR_COEF.pos1:f>0&&RR_COEF.pos2?RR_COEF.pos2:RR_COEF.pos; return T[key]||T.LF; }
/* Batter: lines (any seasons/levels), opts {pos, def, fRuns, gShare} -> {r:{con,pow,eye,spd,def,vit}, used} */
function rrEstBat(lines,opts={}){ const pri=opts.prior||rrPrior('bat',lines,opts.pos||'LF'), o=rrMap('bat',RR_RATES.batKeys,lines,pri), r=o.r;
  const dm=pri.def[0], ds=pri.def[1];
  r.def=Math.round(rrClamp(opts.def!=null?opts.def:opts.fRuns!=null?dm+rrClamp(opts.fRuns,-20,20)/10*ds:dm,20,80)*10)/10;
  r.vit=Math.round(rrClamp(opts.gShare!=null?pri.vit[0]+(rrClamp(opts.gShare,0,1)-.7)*30:pri.vit[0],25,80)*10)/10;
  return {r,used:o.used}; }
/* Pitcher: lines, opts {role:'SP'|'RP'} -> {r:{stf,ctl,sta}, used}. Stamina from the newest usage (outs per game, start share) */
function rrEstPit(lines,opts={}){ const role=opts.role==='SP'?'SP':'RP', pri=opts.prior||rrPrior('pit',lines,role), o=rrMap('pit',RR_RATES.pitKeys,lines,pri), r=o.r;
  const U=lines.filter(l=>l.g>0&&l.outs>0).sort((a,b)=>(b.y||0)-(a.y||0)||(a.lvl==='퓨처스')-(b.lvl==='퓨처스'))[0]; /* newest usage, 1군 first; 퓨처스 usage counts half */
  const usage=L=>{
    const c=(L.lvl==='퓨처스'&&RR_COEF.sta2||RR_COEF.sta).b;
    const starts=L.skip?.gs?(role==='SP'?1:0):rrClamp((L.gs||0)/L.g,0,1);
    return c[0]+c[1]*L.outs/L.g+c[2]*starts;
  };
  let sta=pri.sta[0];
  if(opts.blendUsage){
    // A single relief outing must not erase a previous season of starts.
    let sum=0, load=0;
    for(const l of lines)if(l.g&&l.outs){
      const k=(l.weight??1)*Math.min(1,l.outs/240);
      sum+=k*rrClamp(usage(l),20,80); load+=k;
    }
    if(load>0)sta+=(sum/load-sta)*Math.min(1,load);
  }else if(U){
    const k=Math.min(1,U.outs/240)*(U.lvl==='퓨처스'?.5:1);
    sta=sta*(1-k)+usage(U)*k;
  }
  r.sta=Math.round(rrClamp(sta,20,80)*10)/10; return {r,used:o.used}; }
/* Pool normalization: shift and scale each key so the estimated pool matches a target {key:[mean,sd]} (the default world's
   domestic distribution). strength 0..1 blends toward it. Returns new rating objects; inputs are not changed. */
function rrNormalize(list,target,strength=1){ const out=list.map(r=>Object.assign({},r));
  for(const k in target){ const v=out.map(r=>r[k]).filter(x=>x!=null); if(v.length<10)continue; const m=v.reduce((a,b)=>a+b,0)/v.length, s=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length)||1;
    for(const r of out)if(r[k]!=null){ const z=(r[k]-m)/s, t=target[k][0]+z*target[k][1]; r[k]=Math.round(rrClamp(r[k]+(t-r[k])*strength,20,80)*10)/10; } }
  return out; }
