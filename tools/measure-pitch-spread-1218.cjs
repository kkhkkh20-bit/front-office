'use strict';
/* Pitch-spread measurement (owner 12-18, measure only, no game change).
   Question: do pitcher ratings spread per-PA results as widely as real baseball, compared with hitters?
   Runs new worlds with the real daily engine (tools/lib/headless-season.cjs) and observes 1군 regular-season
   games through an applyGame wrapper (read-only, checked to consume no main RNG).
     bash build.sh --engine-out dist/engine.js
     node tools/measure-pitch-spread-1218.cjs --seeds 11,22,33,44,55 --seasons 4 --jobs 3 --out dist/pitch-spread-1218.json
     node tools/measure-pitch-spread-1218.cjs --report dist/pitch-spread-1218.json      (tables only, from saved data)
   Per player-season it stores PA outcomes, runs allowed (pitchers), PA-weighted ratings and the PA-weighted raw model
   rates (pitProbs/batProbs with no form boost, before shrinkQ), so the report can recompute the talent-only spread for
   other TWP/TWB widths without another run. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {parseArgs}=require('node:util');
const ROOT=path.resolve(__dirname,'..');
const {values:opt}=parseArgs({options:{seeds:{type:'string',default:'11,22,33,44,55'},seasons:{type:'string',default:'4'},jobs:{type:'string',default:'3'},
  out:{type:'string',default:'dist/pitch-spread-1218.json'},engine:{type:'string',default:'dist/engine.js'},report:{type:'string'},worker:{type:'string'}}});

const SOURCE=String.raw`
const y0=G.year, lastY=y0+SEASONS-1, P={}, B={}, L={};
const PAO=new Set(['OUT','DP','TP','FC','E','BB','K','1B','2B','3B','HR','HBP','SAC']);
const add=(o,k,v)=>{ o[k]=(o[k]||0)+v; };
const rowOf=(M,y,id,init)=>{ const Y=M[y]||(M[y]={}); return Y[id]||(Y[id]=init()); };
const ap=applyGame;
applyGame=function(day,h,a,g,ps){
  if(!WORLD_BUILD&&!ps&&day>=G.cal.open&&G.year<=lastY){ const c0=calls, y=G.year, lg=L[y]||(L[y]={games:0,runs:0});
    lg.games++; lg.runs+=g.score.h+g.score.a;
    for(const k of ['h','a']){ const s=g.S[k]; for(const id of s.pitchers){ const x=s.box.get(id); const p=G.players[id]; if(!x||!p)continue;
        const r=rowOf(P,y,id,()=>({id,name:p.name,foreign:!!p.foreign}));
        add(r,'g',1); add(r,'gs',id===s.sp?.id?1:0); add(r,'outs',x.outs||0); add(r,'r',x.r||0); add(r,'er',x.er||0); add(r,'bfBox',x.bf||0); add(r,'pc',x.pc||0); } }
    for(const row of g.pbp){ if(typeof row[1]!=='number'||typeof row[2]!=='number'||!PAO.has(row[3]))continue;
      const o=row[3], m=row[18]&&typeof row[18]==='object'?row[18]:{}, ibb=!!m.ibb, sf=row[13]?1:0;
      const hb=G.players[row[1]], pp=G.players[row[2]]; if(!hb||!pp)continue;
      const bt=hb.isP&&hb.tw&&typeof twFlat==='function'?twFlat(hb):hb;
      const ev=r=>{ add(r,'pa',1);
        if(o==='BB'){ if(ibb)add(r,'ibb',1); else add(r,'ubb',1); }
        else if(o==='HBP')add(r,'hbp',1); else if(o==='K')add(r,'k',1); else if(o==='HR')add(r,'hr',1);
        else if(o==='1B')add(r,'h1',1); else if(o==='2B')add(r,'h2',1); else if(o==='3B')add(r,'h3',1);
        else if(o==='SAC'||m.bunt==='sac')add(r,'sac',1); else add(r,'bipOut',1);
        if(sf)add(r,'sf',1); };
      const pr=rowOf(P,y,pp.id,()=>({id:pp.id,name:pp.name,foreign:!!pp.foreign})); ev(pr);
      if(!pr.rt)pr.rt={}; const R1=pr.rt, q=pitProbs(pp,0);
      for(const [k,v] of [['stf',pp.r.stf],['ctl',pp.r.ctl],['sta',pp.r.sta],['velo',veloSim(pp)],['mv',rt2Val(pp,'mv')],['gb',50+gbT(pp)*15],['ovr',ovr(pp)],
        ['xk',q.k],['xbb',q.bb],['xhr',q.hr],['xbabip',q.babip]])add(R1,k,v);
      const br=rowOf(B,y,bt.id,()=>({id:bt.id,name:bt.name,foreign:!!bt.foreign})); ev(br);
      if(!br.rt)br.rt={}; const R2=br.rt, qb=batProbs(bt,0);
      for(const [k,v] of [['con',bt.r.con],['pow',bt.r.pow],['eye',bt.r.eye],['spd',bt.r.spd],['avk',avkV(bt)],['bab',conBabV(bt)],['ovr',ovr(bt)],['off',offV(bt)],
        ['xk',qb.k],['xbb',qb.bb],['xhr',qb.hr],['xbabip',qb.babip]])add(R2,k,v);
    }
    if(calls!==c0)throw Error('observer consumed main RNG');
  }
  return ap.apply(this,arguments);
};
const advanceDay=()=>{ if(step())return true; const reason=blocker()||''; if(!reason.includes('전역해 로스터가'))return false;
  const over=rosterN(G.user,G.day+1)-ROSTER_MAX; if(over<=0)return false; trimRoster(G.user,rosterN(G.user)-over); return step(); };
let i=0; while(!(G.year===lastY&&G.day>G.cal.end)){ if(++i>SEASONS*500+400||!advanceDay())throw Error('stuck '+dstr(G.day)+' '+String(blocker()||'')); if(i%60===0)console.error('seed '+SEED+' '+dstr(G.day)); }
const consts={LGP,QCP,QCB,QOF,TWP,TWB,PW};
return {seed:SEED,y0,lastY,P,B,L,consts};`;

if(opt.worker){
  const {measure:setup}=require('./lib/headless-season.cjs');
  const src=fs.readFileSync(path.resolve(ROOT,opt.engine),'utf8');
  const res=new Function('SEED','SEASONS',src+setup+SOURCE)(+opt.worker,+opt.seasons);
  fs.writeFileSync(opt.out,JSON.stringify(res)); process.exit(0);
}

/* ---------- report ---------- */
const W={ubb:.69,hbp:.72,h1:.89,h2:1.27,h3:1.62,hr:2.10}; /* wOBA weights, FanGraphs-like approximation; runs/PA above average = (wOBA-lg)/1.2 */
const WSCALE=1.2;
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length, sd=a=>{ const m=mean(a); return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)); };
const q=(a,p)=>{ const s=[...a].sort((x,y)=>x-y), i=(s.length-1)*p, lo=Math.floor(i); return s[lo]+(s[Math.ceil(i)]-s[lo])*(i-lo); };
const corr=(x,y)=>{ const mx=mean(x),my=mean(y); let a=0,b=0,c=0; for(let i=0;i<x.length;i++){ a+=(x[i]-mx)*(y[i]-my); b+=(x[i]-mx)**2; c+=(y[i]-my)**2; } return {r:a/Math.sqrt(b*c),slope:a/b}; };
function ols(X,y){ /* X rows without intercept; returns coefficients [b0,b1..] and R2 */
  const n=X.length,k=X[0].length+1,A=Array.from({length:k},()=>new Array(k).fill(0)),v=new Array(k).fill(0);
  for(let i=0;i<n;i++){ const r=[1,...X[i]]; for(let a=0;a<k;a++){ v[a]+=r[a]*y[i]; for(let b=0;b<k;b++)A[a][b]+=r[a]*r[b]; } }
  for(let c=0;c<k;c++){ let p=c; for(let r=c+1;r<k;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r; [A[c],A[p]]=[A[p],A[c]]; [v[c],v[p]]=[v[p],v[c]];
    for(let r=0;r<k;r++)if(r!==c){ const f=A[r][c]/A[c][c]; for(let b=c;b<k;b++)A[r][b]-=f*A[c][b]; v[r]-=f*v[c]; } }
  const beta=v.map((x,i)=>x/A[i][i]), my=mean(y); let ss=0,st=0; for(let i=0;i<n;i++){ const f=beta[0]+X[i].reduce((s,x,j)=>s+x*beta[j+1],0); ss+=(y[i]-f)**2; st+=(y[i]-my)**2; } return {beta,r2:1-ss/st}; }

function rates(r){ const pa=r.pa||0, ubb=r.ubb||0, ibb=r.ibb||0, hbp=r.hbp||0, k=r.k||0, hr=r.hr||0, h1=r.h1||0, h2=r.h2||0, h3=r.h3||0, sf=r.sf||0, sac=r.sac||0, bo=r.bipOut||0;
  const h=h1+h2+h3+hr, ab=pa-ubb-ibb-hbp-sf-sac, bipD=ab-k-hr+sf;
  return {pa,ab,h,K:k/pa,BB:(ubb+ibb)/pa,HR:hr/pa,BABIP:(h-hr)/bipD,AVG:h/ab,OBP:(h+ubb+ibb+hbp)/(ab+ubb+ibb+hbp+sf),ISO:(h2+2*h3+3*hr)/ab,
    wOBA:(W.ubb*ubb+W.hbp*hbp+W.h1*h1+W.h2*h2+W.h3*h3+W.hr*hr)/(ab+ubb+hbp+sf)}; }

function report(data){
  const out={players:{},seasons:[]}; const SP=[],RP=[],BT=[],ALLP=[];
  for(const run of data.runs){ for(let y=run.y0;y<=run.lastY;y++){ const Pm=run.P[y]||{}, Bm=run.B[y]||{}, Lg=run.L[y];
      if(!Lg)continue; const teams=10, tg=Lg.games*2/teams; /* team games */
      /* league totals from all pitcher PAs (= all batter PAs) */
      const T={}; let outs=0,runs=0,er=0; for(const r of Object.values(Pm)){ for(const k of ['pa','ubb','ibb','hbp','k','hr','h1','h2','h3','sf','sac','bipOut'])T[k]=(T[k]||0)+(r[k]||0); outs+=r.outs||0; runs+=r.r||0; er+=r.er||0; }
      const lr=rates(T), ip=outs/3, lgRA9=runs/ip*9, lgERA=er/ip*9, fipRaw=(13*T.hr+3*(T.ubb+T.hbp)-2*T.k)/ip, cERA=lgERA-fipRaw, cRA=lgRA9-fipRaw;
      const seas={seed:run.seed,y,games:Lg.games,teamGames:tg,rpg:Lg.runs/Lg.games/2,lg:{...lr,RA9:lgRA9,ERA:lgERA}}; out.seasons.push(seas);
      const qualIP=tg, qualPA=3.1*tg;
      for(const r of Object.values(Pm)){ if(!r.pa)continue; const x=rates(r), ip=(r.outs||0)/3, fip=(13*(r.hr||0)+3*((r.ubb||0)+(r.hbp||0))-2*(r.k||0))/ip;
        const rt={}; for(const [k,v] of Object.entries(r.rt||{}))rt[k]=v/r.pa;
        const row={seed:run.seed,y,id:r.id,name:r.name,foreign:r.foreign,g:r.g||0,gs:r.gs||0,ip,bf:r.pa,...x,ERA:(r.er||0)/ip*9,RA9:(r.r||0)/ip*9,FIP:fip+cERA,FIPra:fip+cRA,
          dK:x.K-lr.K,dBB:x.BB-lr.BB,dHR:x.HR-lr.HR,dwOBA:x.wOBA-lr.wOBA,
          runsFIP:(lgRA9-(fip+cRA))*ip/9, runsRA:(lgRA9-(r.r||0)/ip*9)*ip/9, runsW:-(x.wOBA-lr.wOBA)/WSCALE*r.pa, teamGames:tg, rt};
        ALLP.push(row);
        if(ip>=qualIP&&row.gs>=row.g*.5)SP.push(row); else if(ip>=50&&row.gs<=row.g*.2)RP.push(row); }
      for(const r of Object.values(Bm)){ if(!(r.pa>=qualPA))continue; const x=rates(r), rt={}; for(const [k,v] of Object.entries(r.rt||{}))rt[k]=v/r.pa;
        BT.push({seed:run.seed,y,id:r.id,name:r.name,foreign:r.foreign,...x,dK:x.K-lr.K,dBB:x.BB-lr.BB,dHR:x.HR-lr.HR,dISO:x.ISO-lr.ISO,dBABIP:x.BABIP-lr.BABIP,dwOBA:x.wOBA-lr.wOBA,
          runsW:(x.wOBA-lr.wOBA)/WSCALE*r.pa,teamGames:tg,rt}); }
  } }
  out.n={SP:SP.length,RP:RP.length,BT:BT.length,seasons:out.seasons.length};
  const dist=(rows,k)=>{ const a=rows.map(r=>r[k]).filter(Number.isFinite); return {mean:mean(a),sd:sd(a),p90:q(a,.9),p10:q(a,.1),max:Math.max(...a),min:Math.min(...a)}; };
  out.dist={SP:{},RP:{},BT:{}};
  for(const k of ['K','BB','HR','BABIP','FIP','ERA','RA9','wOBA','dwOBA','ip','runsFIP','runsRA','runsW'])out.dist.SP[k]=dist(SP,k);
  for(const k of ['K','BB','HR','BABIP','FIP','ERA','RA9','wOBA','dwOBA','ip','runsFIP','runsRA','runsW'])out.dist.RP[k]=dist(RP,k);
  for(const k of ['K','BB','HR','ISO','BABIP','wOBA','dwOBA','AVG','OBP','pa','runsW'])out.dist.BT[k]=dist(BT,k);
  /* per-season leaders (gap from that season's league) */
  const bySeason=(rows)=>{ const M=new Map(); for(const r of rows){ const k=r.seed+':'+r.y; if(!M.has(k))M.set(k,[]); M.get(k).push(r); } return [...M.values()]; };
  const lgOf=r=>out.seasons.find(s=>s.seed===r.seed&&s.y===r.y).lg;
  out.leaders=bySeason(SP).map(L=>{ const lg=lgOf(L[0]), byF=[...L].sort((a,b)=>a.FIP-b.FIP), byE=[...L].sort((a,b)=>a.ERA-b.ERA), byR=[...L].sort((a,b)=>b.runsFIP-a.runsFIP);
    const BL=BT.filter(b=>b.seed===L[0].seed&&b.y===L[0].y).sort((a,b)=>b.wOBA-a.wOBA), BR=[...BL].sort((a,b)=>b.runsW-a.runsW), tg=L[0].teamGames;
    return {seed:L[0].seed,y:L[0].y,lgERA:lg.ERA,lgRA9:lg.RA9,lgwOBA:lg.wOBA,
      fip1:byF[0].FIP,fipGap1:lg.ERA-byF[0].FIP,era1:byE[0].ERA,eraGap1:lg.ERA-byE[0].ERA,top3fipGap:mean(byF.slice(0,3).map(r=>lg.ERA-r.FIP)),
      woba1:BL[0].wOBA,wobaGap1:BL[0].wOBA-lg.wOBA,top3wobaGap:mean(BL.slice(0,3).map(r=>r.wOBA-lg.wOBA)),
      spRunsTop3:byR.slice(0,3).map(r=>({name:r.name,ip:r.ip,gs:r.gs,runsFIP:r.runsFIP,runsRA:r.runsRA,runsW:r.runsW,perTeamGame:r.runsFIP/tg,perStart:r.runsFIP/r.gs,perStartRA:r.runsRA/r.gs})),
      btRunsTop3:BR.slice(0,3).map(r=>({name:r.name,pa:r.pa,runsW:r.runsW,perTeamGame:r.runsW/tg,perPA:r.runsW/r.pa})),
      spIPtop:Math.max(...L.map(r=>r.ip)),spIPtop3:mean([...L].sort((a,b)=>b.ip-a.ip).slice(0,3).map(r=>r.ip))}; });
  /* same-scale spread: runs per PA above average, wOBA weights for both sides */
  const perPA=rows=>rows.map(r=>r.runsW/(r.pa||r.bf));
  out.sameScale={SP:{sd:sd(perPA(SP)),p90:q(perPA(SP),.9),max:Math.max(...perPA(SP))},RP:{sd:sd(perPA(RP)),p90:q(perPA(RP),.9),max:Math.max(...perPA(RP))},BT:{sd:sd(perPA(BT)),p90:q(perPA(BT),.9),max:Math.max(...perPA(BT))},
    SPwobaSD:sd(SP.map(r=>r.dwOBA)),BTwobaSD:sd(BT.map(r=>r.dwOBA)),RPwobaSD:sd(RP.map(r=>r.dwOBA))};
  /* rating -> outcome: correlations, slopes per 10 points, multivariate */
  const rel=(rows,feats,outs)=>{ const o={}; for(const y of outs){ o[y]={}; const Y=rows.map(r=>r[y]); for(const f of feats){ const X=rows.map(r=>r.rt[f]); const c=corr(X,Y); o[y][f]={r:c.r,per10:c.slope*10}; } } return o; };
  out.rel={SP:rel(SP,['ovr','stf','ctl','velo','mv','sta','gb'],['K','BB','HR','BABIP','FIP','ERA','RA9','dwOBA']),RP:rel(RP,['ovr','stf','ctl','velo','mv'],['K','BB','HR','BABIP','FIP','ERA']),
    BT:rel(BT,['ovr','off','con','pow','eye','spd','avk','bab'],['K','BB','ISO','BABIP','wOBA'])};
  out.multi={SP:{},BT:{}};
  for(const y of ['K','BB','HR','BABIP','FIP','dwOBA']){ const m=ols(SP.map(r=>[r.rt.stf,r.rt.ctl,r.rt.velo,r.rt.mv]),SP.map(r=>r[y])); out.multi.SP[y]={per10:m.beta.slice(1).map(b=>b*10),r2:m.r2,feats:['stf','ctl','velo','mv']}; }
  for(const y of ['K','BB','ISO','BABIP','wOBA']){ const m=ols(BT.map(r=>[r.rt.con,r.rt.pow,r.rt.eye,r.rt.spd]),BT.map(r=>r[y])); out.multi.BT[y]={per10:m.beta.slice(1).map(b=>b*10),r2:m.r2,feats:['con','pow','eye','spd']}; }
  /* innings by quality: qualified starters split into FIP quartiles within each season */
  out.ipByFip=(()=>{ const Q=[[],[],[],[]]; for(const L of bySeason(SP)){ const s=[...L].sort((a,b)=>a.FIP-b.FIP); s.forEach((r,i)=>Q[Math.min(3,Math.floor(i*4/s.length))].push(r)); }
    return Q.map(a=>({n:a.length,FIP:mean(a.map(r=>r.FIP)),ip:mean(a.map(r=>r.ip)),gs:mean(a.map(r=>r.gs)),ipPerGs:mean(a.map(r=>r.ip/r.gs)),sta:mean(a.map(r=>r.rt.sta)),ovr:mean(a.map(r=>r.rt.ovr))})); })();
  /* ratings spread among the qualified */
  out.ratingSD={SP:Object.fromEntries(['ovr','stf','ctl','velo','mv','sta'].map(k=>[k,{mean:mean(SP.map(r=>r.rt[k])),sd:sd(SP.map(r=>r.rt[k]))}])),
    BT:Object.fromEntries(['ovr','off','con','pow','eye','spd'].map(k=>[k,{mean:mean(BT.map(r=>r.rt[k])),sd:sd(BT.map(r=>r.rt[k]))}]))};
  /* talent-only spread from the model rates (no form, average opponent), for current and counterfactual widths */
  const C=data.runs[0].consts, LGP=C.LGP;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const lgSplit=(()=>{ let a=0,b=0,c=0; for(const s of data.runs)for(const Y of Object.values(s.P))for(const r of Object.values(Y)){ a+=r.h1||0; b+=r.h2||0; c+=r.h3||0; } const t=a+b+c; return {h1:a/t,h2:b/t,h3:c/t}; })();
  const hbpRate=(()=>{ let h=0,p=0; for(const s of data.runs)for(const Y of Object.values(s.P))for(const r of Object.values(Y)){ h+=r.hbp||0; p+=r.pa||0; } return h/p; })();
  const comb=(pb,pp,pl)=>{ const x=pb*pp/pl, y=(1-pb)*(1-pp)/(1-pl); return x/(x+y); };
  const xRuns=(raw,Wt,Cc,F,side)=>{ const s={}; for(const k of ['bb','k','hr','babip'])s[k]=clamp(Cc[k]+(raw[k]-Cc[k])*Wt[k]+(F[k]||0),.002,.6);
    /* versus the league-average opponent: comb(x, LGP, LGP) = x */
    const bip=1-s.bb-s.k-s.hr-hbpRate, hits=bip*s.babip, w=W.ubb*s.bb+W.hbp*hbpRate+W.hr*s.hr+hits*(W.h1*lgSplit.h1+W.h2*lgSplit.h2+W.h3*lgSplit.h3);
    return {w,...s}; };
  const talent=(rows,side,Wt,Cc)=>{ const v=rows.map(r=>{ const raw={bb:r.rt.xbb,k:r.rt.xk,hr:r.rt.xhr,babip:r.rt.xbabip}; return {r,x:xRuns(raw,Wt,Cc,C.QOF,side)}; });
    const allBF=side==='p'?ALLP:null; const base=mean(v.map(o=>o.x.w));
    return {v,sdW:sd(v.map(o=>o.x.w)),top:side==='p'?Math.min(...v.map(o=>o.x.w)):Math.max(...v.map(o=>o.x.w)),meanW:base,
      sdK:sd(v.map(o=>o.x.k)),sdBB:sd(v.map(o=>o.x.bb)),sdHR:sd(v.map(o=>o.x.hr)),sdBAB:sd(v.map(o=>o.x.babip))}; };
  const leagueMean=(Wt)=>{ /* BF-weighted expected wOBA-against over every pitcher who faced a batter (current usage) */ let s=0,n=0,k=0,bb=0,hr=0,bab=0;
    for(const r of ALLP){ if(!r.rt||r.rt.xk==null)continue; const x=xRuns({bb:r.rt.xbb,k:r.rt.xk,hr:r.rt.xhr,babip:r.rt.xbabip},Wt,C.QCP,C.QOF,'p'); s+=x.w*r.bf; k+=x.k*r.bf; bb+=x.bb*r.bf; hr+=x.hr*r.bf; bab+=x.babip*r.bf; n+=r.bf; }
    return {w:s/n,k:k/n,bb:bb/n,hr:hr/n,babip:bab/n}; };
  const one=k=>({...C.TWP,[k]:1}), mult=f=>Object.fromEntries(Object.entries(C.TWP).map(([k,v])=>[k,Math.min(1.5,v*f)]));
  const scen={current:C.TWP,batterWidths:C.TWB,k1:one('k'),babip09:{...C.TWP,babip:.9},k1_hr1:{...C.TWP,k:1,hr:1},k1_bb1_hr1:{k:1,bb:1,hr:1,babip:C.TWP.babip},x125:mult(1.25),x15:mult(1.5),unshrunk:{k:1,bb:1,hr:1,babip:1}};
  const base=leagueMean(C.TWP);
  out.talent={batters:(()=>{ const t=talent(BT,'b',C.TWB,C.QCB); return {sdW:t.sdW/WSCALE,top:(t.top-t.meanW)/WSCALE,sdK:t.sdK,sdBB:t.sdBB,sdHR:t.sdHR,sdBAB:t.sdBAB}; })(),pitchers:{}};
  for(const [name,Wt] of Object.entries(scen)){ const t=talent(SP,'p',Wt,C.QCP), lm=leagueMean(Wt);
    const top3=t.v.map(o=>({o,gap:(t.meanW-o.x.w)/WSCALE})).sort((a,b)=>b.gap-a.gap).slice(0,3);
    out.talent.pitchers[name]={W:Wt,sdW:t.sdW/WSCALE,top:(t.meanW-t.top)/WSCALE,sdK:t.sdK,sdBB:t.sdBB,sdHR:t.sdHR,sdBAB:t.sdBAB,
      top3RunsPer800BF:mean(top3.map(z=>z.gap*800)),
      league:{dw:lm.w-base.w,dK:lm.k-base.k,dBB:lm.bb-base.bb,dHR:lm.hr-base.hr,dBABIP:lm.babip-base.babip,dRunsPerGame:(lm.w-base.w)/WSCALE*38.5}}; }
  out.lgSplit=lgSplit; out.hbpRate=hbpRate;
  out.env={rpg:mean(out.seasons.map(s=>s.rpg)),ERA:mean(out.seasons.map(s=>s.lg.ERA)),RA9:mean(out.seasons.map(s=>s.lg.RA9)),wOBA:mean(out.seasons.map(s=>s.lg.wOBA)),K:mean(out.seasons.map(s=>s.lg.K)),BB:mean(out.seasons.map(s=>s.lg.BB)),HR:mean(out.seasons.map(s=>s.lg.HR)),BABIP:mean(out.seasons.map(s=>s.lg.BABIP)),AVG:mean(out.seasons.map(s=>s.lg.AVG)),OBP:mean(out.seasons.map(s=>s.lg.OBP))};
  return out;
}
function print(o){
  const f=(x,d=3)=>x==null||!Number.isFinite(x)?'-':x.toFixed(d), pc=x=>(x*100).toFixed(1)+'%';
  console.log('n',JSON.stringify(o.n),'env',JSON.stringify(o.env,(k,v)=>typeof v==='number'?+v.toFixed(4):v));
  for(const g of ['SP','RP','BT']){ console.log('\n##',g); for(const [k,d] of Object.entries(o.dist[g]))console.log(k.padEnd(8),'mean',f(d.mean,4),'sd',f(d.sd,4),'p90',f(d.p90,4),'p10',f(d.p10,4),'max',f(d.max,4),'min',f(d.min,4)); }
  console.log('\n## sameScale',JSON.stringify(o.sameScale,(k,v)=>typeof v==='number'?+v.toFixed(4):v));
  console.log('\n## leaders'); for(const L of o.leaders)console.log(L.seed,L.y,'lgERA',f(L.lgERA,2),'FIP1',f(L.fip1,2),'gap',f(L.fipGap1,2),'top3gap',f(L.top3fipGap,2),'ERA1',f(L.era1,2),'| wOBA1',f(L.woba1),'gap',f(L.wobaGap1),'top3',f(L.top3wobaGap),
    '| SP top3 runs/tg',L.spRunsTop3.map(r=>f(r.perTeamGame,3)+'('+f(r.runsFIP,1)+'R '+f(r.ip,0)+'IP '+r.gs+'GS)').join(' '),'| BT top3 runs/tg',L.btRunsTop3.map(r=>f(r.perTeamGame,3)+'('+f(r.runsW,1)+'R)').join(' '),'IPtop',f(L.spIPtop,0));
  console.log('\n## rel'); for(const [g,O] of Object.entries(o.rel))for(const [y,F] of Object.entries(O))console.log(g,y.padEnd(6),Object.entries(F).map(([k,v])=>k+' r'+f(v.r,2)+' /10:'+f(v.per10,4)).join(' | '));
  console.log('\n## multi'); for(const [g,O] of Object.entries(o.multi))for(const [y,m] of Object.entries(O))console.log(g,y.padEnd(6),'R2',f(m.r2,2),m.feats.map((k,i)=>k+' '+f(m.per10[i],4)).join(' '));
  console.log('\n## ipByFip',JSON.stringify(o.ipByFip,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  console.log('\n## ratingSD',JSON.stringify(o.ratingSD,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  console.log('\n## talent',JSON.stringify(o.talent,(k,v)=>typeof v==='number'?+v.toFixed(4):v,1));
}

if(opt.report){ const data=JSON.parse(fs.readFileSync(opt.report,'utf8')); const o=report(data); print(o); fs.writeFileSync(opt.report.replace(/\.json$/,'')+'-summary.json',JSON.stringify(o,(k,v)=>k==='rt'?undefined:v)); process.exit(0); }

const seeds=opt.seeds.split(',').map(Number), jobs=Math.max(1,+opt.jobs||1), tmp=path.resolve(ROOT,'dist'); fs.mkdirSync(tmp,{recursive:true});
const runs=[]; let next=0,active=0; const t0=Date.now();
function start(){ while(active<jobs&&next<seeds.length){ const s=seeds[next++], file=path.join(tmp,`pitch-spread-1218-${s}.json`); active++;
  const ch=cp.spawn(process.execPath,['--max-old-space-size=6144',__filename,'--worker',String(s),'--seasons',opt.seasons,'--engine',opt.engine,'--out',file],{stdio:['ignore','inherit','pipe']});
  let err=''; ch.stderr.on('data',d=>{ err+=d; const m=String(d).trim().split('\n').pop(); if(/^seed/.test(m))process.stdout.write('\r'+m+'   '); });
  ch.on('close',code=>{ active--; if(code===0)runs.push(JSON.parse(fs.readFileSync(file,'utf8'))); else console.error('\nseed '+s+' failed '+code+'\n'+err.slice(-2000));
    console.log(`\nseed ${s} done (${Math.round((Date.now()-t0)/1000)}s)`); if(next<seeds.length)start(); else if(!active)finish(); }); } }
function finish(){ runs.sort((a,b)=>a.seed-b.seed); const data={engineCommit:(()=>{ try{ return cp.execSync('git rev-parse --short HEAD',{cwd:ROOT}).toString().trim(); }catch(e){ return null; } })(),seasons:+opt.seasons,runs};
  fs.writeFileSync(path.resolve(ROOT,opt.out),JSON.stringify(data)); const o=report(data); print(o); fs.writeFileSync(path.resolve(ROOT,opt.out).replace(/\.json$/,'')+'-summary.json',JSON.stringify(o,(k,v)=>k==='rt'?undefined:v)); }
start();
