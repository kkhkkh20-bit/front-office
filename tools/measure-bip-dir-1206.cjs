/* Batted-ball direction + outcome rates over one regular season (12-06 bip-dir, docs/claude/BIP-DIR-1206.md).
 Usage: node tools/measure-bip-dir-1206.cjs [seed=11]   env ENGINE (default dist/engine.js), TEAM (6), MICRO=N (no season: N isolated bpPlay draws, fast tuning), MV='[{GB:[...18 bin weights]},...]' spray variants for MICRO
 Direction: pbp r[19] spray angle in the batter's frame (pull>0), bins pull >15, center -15..15, oppo <-15. Bunts and per-pitch fouls are not in r[19].
 Prints one JSON line. Counts 1군 regular-season games only (simGame calls without options). */
const fs=require('fs'), path=require('path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js'); if(!fs.existsSync(ENGINE)){ console.error('missing dist/engine.js'); process.exit(2); }
const SEED=+process.argv[2]||11, TEAM=+process.env.TEAM||6, MICRO=+process.env.MICRO||0;
{ let a=SEED; Math.random=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const errs=[]; console.error=(...a)=>errs.push(a.map(String).join(' ').slice(0,200));
const run=new Function('errs','TEAM','MICRO','SPV',fs.readFileSync(ENGINE,'utf8')+`
DEMO.on=false; newGame(TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; hireMgr(G.mmarket[0].id,3); G.medSet=true;
const A={g:0,pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,sf:0,r:0,dp:0,dir:{},gbf:{L:{left:0,right:0},R:{left:0,right:0}},cpu:{n:0,front:0}};
const bin=(t,side,a)=>{ const s=side==='R'?-a:a; const k=t+' '+side, w=A.dir[k]||(A.dir[k]=[0,0,0]); w[s>15?0:s<-15?2:1]++; };
const take=g=>{ A.g++; for(const k of ['h','a']){ const S=g.S[k]; for(const [id,x] of S.box){ if(x.pa!=null){ for(const f of ['pa','ab','h','d','tr','hr','bb','hbp','so','sf'])A[f]+=x[f]||0; } } }
  A.r+=g.score.h+g.score.a;
  for(const r of g.pbp||[]){ if(!Array.isArray(r)||r[1]==='PC')continue; if(r[3]==='DP')A.dp++; const z=r[19]; if(!z)continue; const b=G.players[r[1]], p=G.players[r[2]]; if(!b||!p)continue; const side=bipSide(b,p);
    bin(r[3]==='HR'?'HR':z[2],side,z[0]); if(z[2]==='GB'&&r[3]!=='HR'){ const q=z[3]; if(q==='3B'||q==='SS')A.gbf[side].left++; else if(q==='1B'||q==='2B')A.gbf[side].right++; }
    const ph=r[20]; if(z[3]==='C'&&z[2]==='PU'&&ph){ A.cpu.n++; if(ph[5]>=0)A.cpu.front++; } } };
if(MICRO){ while(period()!=='season'&&g0++<900){ G.live=null; G.res=null; G.stops=[]; try{ advance('day'); }catch(e){ G.day++; } }
  const P=[]; for(let d=G.day;d<G.day+6;d++)P.push(...(G.cal.sched[d]||[])); const sides=[]; BPH=1; for(const [h,a] of P.slice(0,30)){ const g=simGame(G.day,h,a,false); sides.push([g.S.h,g.S.a,h]); }
  const W0=typeof SPRAY_W!=='undefined'?JSON.parse(JSON.stringify(SPRAY_W)):null, V=SPV?JSON.parse(SPV):[{}], RES=[];
  for(const v of V){ if(W0){ Object.assign(SPRAY_W,W0,v); for(const k in _bpSpC)delete _bpSpC[k]; }
  const T={}, D={}; for(let i=0;i<MICRO;i++){ const [H,Aw,h]=sides[i%sides.length]; const bat=i&1?H:Aw, fs=i&1?Aw:H; const b=bat.order[(i>>1)%9], p=fs.cur; PARK=h;
    const qb=shrinkQ(batProbs(b,0),TWB,QCB,QOF), qp=shrinkQ(pitProbs(p,0),TWP,QCP,QOF), babip=comb(qb.babip,qp.babip,LGP.babip); const rec=bpPlay(b,p,babip,qb,qp,fs,rngHash('micro',i));
    const w=T[rec.t]||(T[rec.t]=[0,0,0,0]); w[0]++; if(rec.res!=='OUT'){ w[1]++; if(rec.res==='2B')w[2]++; if(rec.res==='3B')w[3]++; } const side=bipSide(b,p), s=side==='R'?-rec.a:rec.a; const k=rec.t+' '+side, dd=D[k]||(D[k]=[0,0,0]); dd[s>15?0:s<-15?2:1]++; const bk=rec.t+(side==='R'?'R':'L'), gB=T._bin||(T._bin={}), ar=gB[bk]||(gB[bk]=Array.from({length:18},()=>[0,0,0])), bi=Math.max(0,Math.min(17,Math.floor((s+45)/5))); ar[bi][0]++; if(rec.res!=='OUT')ar[bi][1]++; if(rec.res==='2B'||rec.res==='3B')ar[bi][2]++; }
  RES.push({micro:T,dir:D,v}); } return {multi:RES}; }
const _sg=simGame; let on=false; simGame=function(day,h,a,ps,options){ const g=_sg(day,h,a,ps,options); if(on&&!ps&&!options)take(g); return g; };
let guard=0, was=false, left=1; const step=()=>{ G.live=null; G.res=null; G.stops=[];
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(e){}
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(e){}
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.tid,false,true); }catch(e){}
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); }
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(e){} });
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(e){}
  try{ const n=rosterN(G.user), up=Math.max(0,rosterN(G.user,G.day+1)-n); if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up); }catch(e){}
  try{ if(!G.unemp&&!G.mgr[G.user]){ if(!G.mmarket||!G.mmarket.length)refreshMgrMarket(); hireMgr(G.mmarket[0].id,2); } }catch(e){}
  try{ advance('day'); }catch(e){ errs.push('advance '+e.message); G.day++; } };
while(left>0&&guard++<4000){ const s=period()==='season'; if(s&&!was)on=true; if(!s&&was){ on=false; left--; } was=s; step(); }
return {A};`);
const r=run(errs,TEAM,MICRO,process.env.MV||'');
const pct=w=>{ const n=w[0]+w[1]+w[2]; return w.map(x=>+(100*x/n).toFixed(1)).concat(n); };
if(r.multi){ for(const q of r.multi)show(q); process.exit(0); }
function show(r){ const o={}; const BIN=r.micro._bin; delete r.micro._bin; for(const k in r.micro){ const w=r.micro[k]; o[k]={n:w[0],hit:+(w[1]/w[0]).toFixed(3),x2:+(w[2]/w[0]).toFixed(3),x3:+(w[3]/w[0]).toFixed(4)}; } let n=0,h=0; for(const k in r.micro){ n+=r.micro[k][0]; h+=r.micro[k][1]; } o.all=+(h/n).toFixed(4);
  const d={}; for(const k of Object.keys(r.dir).sort())d[k]=pct(r.dir[k]); console.log(JSON.stringify({seed:SEED,micro:MICRO,v:r.v,out:o,dir:d})); if(process.env.BINS)console.log('bins '+JSON.stringify(BIN)); }
const A=r.A, f=(x,n=3)=>+x.toFixed(n), s1=A.h-A.d-A.tr-A.hr;
const out={seed:SEED,games:A.g,AVG:f(A.h/A.ab),OBP:f((A.h+A.bb+A.hbp)/(A.ab+A.bb+A.hbp+A.sf)),SLG:f((s1+2*A.d+3*A.tr+4*A.hr)/A.ab),BABIP:f((A.h-A.hr)/Math.max(1,A.ab-A.so-A.hr+A.sf)),
  'H/G':f(A.h/A.g/2,2),'1B/G':f(s1/A.g/2,2),'2B/G':f(A.d/A.g/2,3),'3B/G':f(A.tr/A.g/2,3),'HR/G':f(A.hr/A.g/2,3),'R/G':f(A.r/A.g/2,2),'DP/G':f(A.dp/A.g/2,3),'SF/G':f(A.sf/A.g/2,3),
  dir:Object.fromEntries(Object.keys(A.dir).sort().map(k=>[k,pct(A.dir[k])])),gbFielder:A.gbf,catcherPopups:A.cpu,errs:errs.length};
console.log(JSON.stringify(out));
