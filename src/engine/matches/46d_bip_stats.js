/* ===== Batted-ball season aggregates (11-26): 2nd-order defense (dz) and contact quality (qb/qp) =====
 Read-only on the game: built from the physics record of each ball in play (LBIP.ph = pbp r[20], 46c bpLBIP; runner margins LBIP.rn = r[20][13])
 right after the PA is settled (06_game bxPA). No R() call, nothing written to the box rows or results. Off in buildWorld (no physics there anyway).
 Collected on the side objects during a game (s.bx: id -> lines, s.bxL: league partial), written in applyGame (1군 regular season) / applyFarm (퓨처스).
 Season line (p.hist row) keys, all integer arrays:
   dz={pos:[c0..c11, dm,oz,dv,rn,wl,ih,rg,ho,ad,as,ak]}  c = chances by bucket (0-5 ground balls by lateral reach, 6-11 air balls by required speed),
     dm plays made (outs), oz out-of-zone plays, dv diving/stop, rn running catches, wl wall/robbed, ih infield hits allowed, rg metres covered on plays
     made, ho outs on hard buckets (3-5, 9-11), ad/as/ak outfield runner decisions faced / runners sent / runners thrown out.
   qb (as batter) / qp (allowed, pitcher) = [n, sum EV km/h, max EV, sum LA, hard hits (see bxHardMin), barrels, sweet spot LA 8-32, GB, LD, FB, PU, pull, centre, oppo]
   qg / qh = EV x LA grid counts (64 cells) for the expected stats, kept for the current and last season only; older seasons keep qx / qy = expected
     [hits, total bases, wOBA-on-contact] x1000 computed with that season's league table (bxFin).
 League baselines: G.bxLg[y][lvl] = {d:{pos:[n0..n11,o0..o11]}, g:[n,h,tb,w x64] (g dropped after the season is finalized), a:[ad,as,ak] x LF/CF/RF, c:[sb,cs]}. */
const BX_POS=['P','C','1B','2B','3B','SS','LF','CF','RF'];
// EV is stored in whole km/h. 95 mph = 152.88768 km/h. A legacy season
// only retained totals and the 152–159 bucket. Do not change its definition
// partway through or try to reconstruct how many were exactly 152 km/h.
// Both leagues in the same year follow the first table for that year.
const BX_HARD_MIN=Math.ceil(95*1.609344);
function bxHardMin(y){
  const yr=G?.bxLg?.[y], t=yr?.['1군']||yr?.['퓨처스'];
  if(t)return t.hardMin??152;
  // Opening day can be suspended before the first league table exists.
  const pending=G?.suspG?.find(e=>e.y===y);
  return pending?(pending.hardMin??152):BX_HARD_MIN;
}
const BX_GBQ=[1.5,3,4.5,6,8], BX_AQ=[1,2.5,3.8,5,6.2]; /* bucket edges: GB lateral metres x EV/130, air metres per second needed */
const BX_EV=[100,120,135,145,152,160,170], BX_LA=[-10,5,12,20,28,36,50];
const BX_TB={'1B':1,'2B':2,'3B':3,HR:4}, BX_W={'1B':890,'2B':1270,'3B':1620,HR:2100}; /* wOBA weights x1000 (BB .69, HBP .72) */
const DZN=23, QBN=14, BX_DPP={P:1,C:1,'1B':1,'2B':1,'3B':1,SS:1};
const bxBk=(v,E)=>{ let i=0; while(i<E.length&&v>=E[i])i++; return i; };
const bxCell=(ev,la)=>bxBk(ev,BX_EV)*8+bxBk(la,BX_LA);
// The hard-hit cutoff dates the season's contact definitions. A prior
// season only has cumulative barrel counts, so finish it with its old band.
function bxBarrel(ev,la,legacy=false){
  if(legacy){
    const w=(ev-158)*1.1;
    return ev>=158&&la>=Math.max(8,26-w)&&la<=Math.min(50,30+w);
  }
  // The speed-angle class uses whole mph. At 98 mph the window is 26–30°,
  // at 100 mph 24–33°, and at 116 mph 8–50°. See the labeled-pitch check.
  const mph=Math.round(ev/1.609344);
  return mph>=98&&la>=Math.max(8,124-mph)&&la<=Math.min(50,1.5*mph-117);
}
function bxOf(s,id){ const M=s.bx||(s.bx=new Map()); let o=M.get(id); if(!o)M.set(id,o={}); return o; }
function bxArr(o,k,n){ return o[k]||(o[k]=new Array(n).fill(0)); }
function bxQ(o,k,gk,ph,side,gi,hardMin){ /* gk null: contact counters only, the ball stays out of the expected-stat grid */ const q=bxArr(o,k,QBN), ev=ph[0], la=ph[1], a=ph[2]; q[0]++; q[1]+=ev; q[2]=Math.max(q[2],ev); q[3]+=la; if(ev>=hardMin)q[4]++; if(bxBarrel(ev,la,hardMin===152))q[5]++; if(la>=8&&la<=32)q[6]++;
  q[la<10?7:la<25?8:la<50?9:10]++; const pull=side==='R'?a<-15:a>15, oppo=side==='R'?a>15:a<-15; q[pull?11:oppo?13:12]++; if(gk)bxArr(o,gk,64)[gi]++; }
/* one ball in play (06_game, after the PA and the walk-off correction). fs fielding side, bs batting side.
   stat-qc 12-17 #1: sf = sacrifice fly (pbp r[13]). It is not an at-bat, so it stays out of the batter/pitcher grids (xBA/xSLG numerator) and the
   league table (so the table's hit rate is over the same balls and league xH = H). Its EV/LA still count as contact quality. */
function bxPA(fs,bs,b,p,o,dp,eRun,moves,L,dpo,sf){ if(WORLD_BUILD>0||!L||!L.ph||!fs||!bs||o==='K'||o==='BB'||o==='HBP'||o==='SAC')return; try{
  const ph=L.ph, ev=ph[0], la=ph[1], a=ph[2], ct=ph[7], gi=bxCell(ev,la), tb=BX_TB[o]||0;
  const hardMin=bxHardMin(G.year);
  bxQ(bxOf(bs,b.bk||b.id),'qb',sf?null:'qg',ph,L.side,gi,hardMin); bxQ(bxOf(fs,p.id),'qp',sf?null:'qh',ph,L.side,gi,hardMin);
  const LG=fs.bxL||(fs.bxL={d:{},g:new Array(256).fill(0),a:new Array(9).fill(0)}); if(!sf)LG.g[gi*4]++; if(tb){ LG.g[gi*4+1]++; LG.g[gi*4+2]+=tb; LG.g[gi*4+3]+=BX_W[o]; }
  if(o==='HR')return; /* over the fence: not a fielding chance (a robbed one comes back as OUT) */
  const xp=BX_POS[ph[6]-1]; if(!xp)return; const out=o==='OUT'&&!eRun, gb=la<10, Lp=[ph[4],ph[5]], D=bpDim(), st=q=>bpStart(fs,q,D,L.side), dir=xyA(1,a);
  let z=null, bm=1e9; if(gb){ for(const q of ['3B','SS','2B','1B']){ const s=st(q); if(s[0]*dir[0]+s[1]*dir[1]<-2)continue; const pd=Math.abs(s[0]*dir[1]-s[1]*dir[0]); if(pd<bm){ bm=pd; z=q; } } }
  else for(const q of BX_POS){ if((q==='C'||q==='P')&&!(la>=50&&Math.hypot(Lp[0],Lp[1])<30))continue; const d=dist2(st(q),Lp); if(d<bm){ bm=d; z=q; } } /* zone owner: nearest default fielder (lateral for grounders) */
  const cp=out||eRun||ph[12]?xp:(z||xp), fq=fielderAt(fs,cp); /* the fielder who made the play (or erred / allowed the infield hit) is credited; a ball that gets through is the zone owner's */
  if(fq&&!fq.flTemp){ const s0=st(cp), qv=gb?Math.abs(s0[0]*dir[1]-s0[1]*dir[0])*ev/130:dist2(s0,Lp)/Math.max(.6,ph[3]/10), bk=(gb?0:6)+bxBk(qv,gb?BX_GBQ:BX_AQ);
    const dzo=bxOf(fs,fq.id), D0=dzo.dz||(dzo.dz={}), r=D0[cp]||(D0[cp]=new Array(DZN).fill(0)); r[bk]++;
    if(out){ if(ct===BCT.DIVING)dzo.dive=(dzo.dive||0)+1; /* traits 12-12: diving outs alone (fatigue, play record) */ r[12]++; if(z&&cp!==z)r[13]++; if(ct===BCT.DIVING||ct===BCT.STOP)r[14]++; else if(ct===BCT.RUNNING)r[15]++; else if(ct===BCT.WALL||ct===BCT.ROBBED)r[16]++; r[18]+=Math.round(dist2(s0,Lp)); if(bk%6>=3)r[19]++; }
    if(ph[12])r[17]++;
    const ld=LG.d[cp]||(LG.d[cp]=new Array(24).fill(0)); ld[bk]++; if(out)ld[12+bk]++;
    /* DRS 12-12 (appended slots, only written when they happen, so rows of other players keep their length): r[23] reached-on-error balls,
       r[24]/r[25] double-play chances (ground ball fielded with a runner on 1st and <2 out) / double plays turned; league ld[24+bk] errors by bucket, ld[36]/ld[37] the same DP pair */
    const inc=(A,i)=>{ for(let j=A.length;j<i;j++)A[j]=0; A[i]=(A[i]||0)+1; };
    if(eRun){ inc(r,23); inc(ld,24+bk); }
    if(dpo&&gb&&(out||eRun)&&BX_DPP[cp]){ inc(r,24); inc(ld,36); if(dp&&out){ inc(r,25); inc(ld,37); } } }
  if(BP_OF[xp]&&L.rn&&L.rn.length){ const tq=fielderAt(fs,xp); if(tq&&!tq.flTemp){ const to=bxOf(fs,tq.id), D1=to.dz||(to.dz={}), r=D1[xp]||(D1[xp]=new Array(DZN).fill(0));
    const ai=(BX_POS.indexOf(xp)-6)*3; for(const [f,t] of L.rn){ r[20]++; LG.a[ai]++; const m=(moves||[]).find(m=>m.from===f&&m.to===t); if(m){ r[21]++; LG.a[ai+1]++; if(m.result==='out'){ r[22]++; LG.a[ai+2]++; } } } } }
  }catch(e){ console.error(e); } }
const bxAdd=(A,B)=>{ for(let i=0;i<B.length;i++)A[i]=(A[i]||0)+(B[i]||0); return A; };
const bxAddQ=(A,B)=>{ for(let i=0;i<B.length;i++)A[i]=i===2?Math.max(A[i]||0,B[i]||0):(A[i]||0)+(B[i]||0); return A; };
const bxTrim=A=>{ let n=A.length; while(n&&!A[n-1])n--; A.length=n; return A; }; /* grids: drop trailing empty cells (save size) */
function bxLine(h,o){ if(o.dz){ const D=h.dz||(h.dz={}); for(const pos in o.dz)D[pos]=bxAdd(D[pos]||[],o.dz[pos]); }
  for(const k of ['qb','qp'])if(o[k])h[k]=bxAddQ(h[k]||[],o[k]); for(const k of ['qg','qh'])if(o[k])h[k]=bxTrim(bxAdd(h[k]||[],o[k])); }
function bxLgOf(y,lvl){ const Y=(G.bxLg=G.bxLg||{})[y]||(G.bxLg[y]={}); return Y[lvl]||(Y[lvl]={d:{},g:[],a:new Array(9).fill(0),c:[0,0],hardMin:bxHardMin(y)}); }
/* Both a normal commit and a departing pitcher in a suspended game use the
   official scoring decision. A failed bunt still counts as an at-bat. */
function bxSacKey(r){ return typeof r?.[1]!=='number'?null:r[3]==='SAC'?'sha':r[13]?'sfa':null; }
/* end of a game: lineOf(p) gives the season line, or null to skip (temporary farm players) */
function bxFlush(g,y,lvl,lineOf){ if(WORLD_BUILD>0)return; const T=bxLgOf(y,lvl);
  /* Only the settled scorebook distinguishes a sacrifice from a failed bunt
     or a runner thrown out at home. Charge it to the pitcher of that PA,
     including the first part of a resumed game, once at commit. */
  for(const r of g.pbp||[]){
    const k=bxSacKey(r); if(!k)continue;
    const p=G.players[r[2]], h=p&&lineOf(p,g.S[r[0]%2?'a':'h']);
    if(h)h[k]=(h[k]||0)+1;
  }
  for(const k of ['h','a']){ const s=g.S[k]; if(s.bx)for(const [id,o] of s.bx){ const sd=typeof id==='string', p=sd?s.twB:G.players[id]; const h=p&&lineOf(p,!sd&&s.twSD&&s.twSD.id===id?{...s,twB:null}:s); if(h)bxLine(h,o); } /* cafe 12-19: an 이도류 starter's batting balls sit under 'b'+id, his pitching under his id */
    const L=s.bxL; if(L){ for(const pos in L.d)T.d[pos]=bxAdd(T.d[pos]||[],L.d[pos]); T.g=bxAdd(T.g||[],L.g); bxAdd(T.a,L.a); }
    /* stat-qc 12-17 #2: steals against catchers from every game (the same s.fd the catcher's line takes in fdHist), with or without tracked balls */
    if(s.fd)for(const [id,d] of s.fd)if(d.C&&!G.players[id]?.flTemp){ T.c[0]+=d.C.sb||0; T.c[1]+=d.C.cs||0; } } }
/* merged season total (seasonTotal / seasonTotalT): new arrays, never the line's own */
function bxMergeTot(tot,hs){ for(const k of ['dz','qb','qp','qg','qh','qx','qy'])delete tot[k]; for(const h of hs)bxLine(tot,h); for(const k of ['qx','qy'])for(const h of hs)if(h[k])tot[k]=bxAdd(tot[k]||[],h[k]); }
/* expected sums [hits, TB, wOBAcon] from a grid and the season's league table */
function bxXs(grid,y,lvl){ const T=G.bxLg&&G.bxLg[y]&&G.bxLg[y][lvl||'1군'], g=T&&T.g; if(!grid||!g||!g.length)return null; const o=[0,0,0];
  for(let i=0;i<grid.length;i++){ const c=grid[i]; if(!c)continue; const n=g[i*4]; if(!n)continue; o[0]+=c*g[i*4+1]/n; o[1]+=c*g[i*4+2]/n; o[2]+=c*g[i*4+3]/n/1000; } return o; }
function bxXOf(h,isP){ const fin=h[isP?'qy':'qx']; if(fin&&!h[isP?'qh':'qg'])return fin.map(v=>v/1000); return bxXs(h[isP?'qh':'qg'],h.y,h.lvl); }
function bxFin(h){ for(const [gk,xk] of [['qg','qx'],['qh','qy']]){ if(!h[gk])continue; const x=bxXs(h[gk],h.y,h.lvl); if(x)h[xk]=x.map(v=>Math.round(v*1000)); delete h[gk]; } }
/* season end: grids older than the season just played become expected sums; league grids of finalized seasons are dropped (save size) */
function bxSeasonEnd(){
  const y=G.year;
  const finish=rows=>{ for(const h of rows||[])if(h.y<y&&(h.qg||h.qh))bxFin(h); };
  for(const p of Object.values(G.players||{})){ finish(p.hist); finish(p.tw?.hist); }
  /* Players archived mid-season must use the final league table as well.
     Archive rows before the season of departure are already compacted. */
  for(const a of Object.values(G.arch||{})){
    if(!a||a.y<y-1)continue;
    finish(a.rows);finish(a.tw?.rows);
    if(a.playStyleStats?.y<y)delete a.playStyleStats;
  }
  for(const k in G.bxLg||{})if(+k<y)for(const l in G.bxLg[k])delete G.bxLg[k][l].g;
}
/* ---------- derived (display only) ---------- */
const BX_RPO=.8, BX_KR=.8, BX_HR=.2, BX_CSR=.65; /* runs: out instead of a hit, runner thrown out, extra base held, caught stealing vs steal */
/* Outs above average in display units, per position (12-12). The expected outs are unbiased: across 3 seeds x 2 seasons the
   per-player spread left after the fielder's def/spd ratings equals the binomial noise of the chances, and teammates at the same
   position do not move together. The raw excess is wide because the simulated catch rate moves ~2-3% per 10 rating points, so it is
   converted here with one factor per position (raw spread of regulars -> a real-league spread). One factor per position keeps every
   position's league sum at 0. WAR takes DRS since war-drs 12-12 (02_records warFieldRuns); seasons without DRS counters keep the raw runs (dzSeason(h,true)). */
const BX_OAA_K={'1B':.55,'2B':.85,'3B':.58,SS:.8,LF:.72,CF:.85,RF:.62}, BX_OAA_K0=.8;
/* DRS run values (12-12, tuned on 3 seeds x 1 season, docs/claude/drs-1212.md): range factor per position (BX_OAA_K x1.35), runs per error over the
   league rate, per double play over the league rate, and the share of the FRV arm runs. Best fielder per season +16 to +17, median regular |DRS| 4.6 */
const BX_DRS_RK={C:1.08,P:1.08,'1B':.74,'2B':1.15,'3B':.78,SS:1.08,LF:.97,CF:1.15,RF:.84}, BX_ERV=.5, BX_DPV=.45, BX_DRS_ARM=.75;
function dzLgRates(T,pos){ const i=Math.max(0,BX_POS.indexOf(pos)-6)*3, a=(T&&T.a||[]).slice(i,i+3), c=T&&T.c||[0,0]; return {s:a[0]?a[1]/a[0]:0,k:a[1]?a[2]/a[1]:0,cs:c[0]+c[1]?c[1]/(c[0]+c[1]):0}; } /* outfield send / kill rates of the same position */
/* one position on a season line: r = dz[pos], fd = classic fielding row (catcher steals) */
function dzCalc(r,pos,y,lvl,fd,raw){ if(!r)return null; const T=G.bxLg&&G.bxLg[y]&&G.bxLg[y][lvl||'1군'], d=T&&T.d&&T.d[pos], rates=dzLgRates(T,pos);
  let ch=0,xo=0,hc=0,xe=0;
  for(let i=0;i<12;i++){ const c=r[i]||0; ch+=c; if(d&&d[i]){ xo+=c*d[12+i]/d[i]; xe+=c*(d[24+i]||0)/d[i]; } if(i%6>=3)hc+=c; }
  const dm=r[12]||0, excess=dm-xo, oaa=raw?excess:d?(BX_OAA_K[pos]??BX_OAA_K0)*excess:0;
  const ad=r[20]||0, as=r[21]||0, ak=r[22]||0, arm=ad?BX_KR*(ak-as*rates.k)+BX_HR*(ad*rates.s-as):0;
  const sb=pos==='C'&&fd?fd.sb||0:0, cs=pos==='C'&&fd?fd.cs||0:0, cr=pos==='C'&&sb+cs?BX_CSR*(cs-(sb+cs)*rates.cs):0;
  const e=r[23]||0, dpo=r[24]||0, dpm=r[25]||0, lgDp=d&&d[36]?(d[37]||0)/d[36]:0, rk=raw?1:BX_DRS_RK[pos]??1.08;
  /* DRS 12-12 (display only, never in WAR): range = plays made with errors counted as made (the error is charged once, in err), err = league-rate errors minus own,
     dp = double plays turned minus the same season's league rate on the same chances, darm = BX_DRS_ARM x arm, steals as above. Each part sums to 0 per position over the league. */
  const rng=d?BX_RPO*rk*(dm+e-xo-xe):0, err=d?BX_ERV*(xe-e):0, dpr=d&&dpo?BX_DPV*(dpm-dpo*lgDp):0, darm=BX_DRS_ARM*arm, drs=rng+err+dpr+darm+cr;
  return {pos,ch,dm,xo,oaa,e,xe,dpo,dpm,rng,err,dpr,darm,drs,pm:ch?dm/ch:null,xpm:ch?xo/ch:null,hc,ho:r[19]||0,gp:(r[14]||0)+(r[15]||0)+(r[16]||0),dv:r[14]||0,rn:r[15]||0,wl:r[16]||0,oz:r[13]||0,ih:r[17]||0,rg:dm?(r[18]||0)/dm:null,ad,as,ak,hold:ad?1-as/ad:null,arm,sb,cs,cr,runs:BX_RPO*oaa+arm+cr}; }
function dzSeason(h,raw=false){ const fc=h&&h.fd&&h.fd.C, cOk=fc&&(fc.sb||0)+(fc.cs||0)>0&&G.bxLg&&G.bxLg[h.y]; if(!h||!h.dz&&!cOk)return null; const D=Object.assign({},h.dz); if(cOk&&!D.C)D.C=new Array(DZN).fill(0); /* a catcher with no tracked ball still has steals to judge */
  const L=Object.keys(D).filter(k=>BX_POS.includes(k)).sort((a,b)=>BX_POS.indexOf(a)-BX_POS.indexOf(b)).map(pos=>dzCalc(D[pos],pos,h.y,h.lvl,h.fd&&h.fd[pos],raw)).filter(Boolean);
  if(!L.length)return null; const t={pos:L.slice().sort((a,b)=>b.ch+(b.sb+b.cs)*3-a.ch-(a.sb+a.cs)*3)[0].pos,rows:L}; for(const k of ['ch','dm','xo','oaa','e','xe','dpo','dpm','rng','err','dpr','darm','drs','hc','ho','gp','dv','rn','wl','oz','ih','ad','as','ak','arm','sb','cs','cr','runs'])t[k]=L.reduce((s,x)=>s+(x[k]||0),0);
  t.pm=t.ch?t.dm/t.ch:null; t.xpm=t.ch?t.xo/t.ch:null; const rg=L.reduce((s,x)=>s+(x.rg||0)*x.dm,0); t.rg=t.dm?rg/t.dm:null; t.hold=t.ad?1-t.as/t.ad:null; return t; }
/* contact quality of a line: batter (isP false: qb) or allowed (pitcher: qp) */
function bxStats(h,isP){ const q=h&&h[isP?'qp':'qb']; if(!q||!q[0])return null; const n=q[0], x=bxXOf(h,isP);
  /* Both sacrifices are excluded from AB. Only sacrifice flies re-enter the
     wOBA denominator. Old pitcher lines may lack the sacrifice counters. */
  const bb=h.bb||0, hbp=h.hbp||0, sf=(isP?h.sfa:h.sf)||0;
  const ab=isP?Math.max(0,(h.bf||0)-bb-hbp-(h.sha||0)-sf):(h.ab||0), den=ab+bb+sf+hbp;
  // A sacrifice bunt is a plate appearance, even though wOBA excludes it.
  const pa=isP?h.bf:(h.pa||den+(h.sh||0));
  const o={n,ev:q[1]/n,evM:q[2],la:q[3]/n,hh:q[4]/n,brl:q[5]/n,sw:q[6]/n,gb:q[7]/n,ld:q[8]/n,fb:q[9]/n,pu:q[10]/n,pull:q[11]/n,cent:q[12]/n,oppo:q[13]/n,brlPA:pa?q[5]/pa:null};
  /* Lines collected before stat-qc 12-17 kept sacrifice flies in the grid: cap at the possible maximum */
  if(x&&ab){ o.xba=Math.min(1,x[0]/ab); o.xslg=Math.min(4,x[1]/ab); o.xwoba=den?(x[2]+.69*bb+.72*hbp)/den:null; }
  if(!isP&&den){ const s1=(h.h||0)-(h.d||0)-(h.tr||0)-(h.hr||0); o.woba=(.69*bb+.72*hbp+.89*s1+1.27*(h.d||0)+1.62*(h.tr||0)+2.1*(h.hr||0))/den; }
  return o; }
/* sprint-speed-like figure from the runner model (46c bpBat1/bpRunner): metres per second between bases */
function bxSprint(p){ if(!p||!p.r||p.isP)return null; return 27.43/(BP.runB-(bpRunner(p)-50)*BP.runSpd); }
