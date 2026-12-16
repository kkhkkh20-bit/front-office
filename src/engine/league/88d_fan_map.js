/* ===== Regional fan map (cafe 12-16, owner approved "해보자") =====
   Every city of the population model (88c G.pop) has a baseball fan pie = pop x fan share (popFans). Clubs hold shares of each pie; the rest are fans with
   no club. Fans never appear from nothing: a club grows only by taking shares from other clubs or from the unattached fans of a city.
   G.fmap = {v:1, y: last season applied, c:[city...], s:{tid:[share per city]}, h:{tid:home city when last applied}, r:{tid:reputation}, q:{tid:[fans per city
   before the last update]}, qy: season of q}. Missing G.fmap = the reference split (pure reads use it; old saves start from today's numbers).
   - Pull of a club in a city = affinity by distance (home city, same 시·도 or its metro core, neighbouring 시·도, same 권역, rest of the country) x A^e,
     A = clamp(exp(FM_K x reputation), .6, 2.5), e = .25 at home (home fans stay) and 1.2 elsewhere. Target share = pull / (all pulls + FM_NONE).
     Reference split = target with every A = 1 (depends only on the league layout).
   - Season end (fmYear, from popYear after the population drift, before markets are set): reputation <- .75 x old + .25 x (season score - league mean),
     season score = rank (+1 first .. -1 last) + .3 postseason + 1 champion (.3 runner-up) + star pull (top-3 star power, <= .4). Shares move 35% of the way
     to the target, so one title moves few fans; a run of good seasons spreads the club over nearby provinces and the country. Same for every club (parity).
   - New clubs get their reference shares (taken evenly from everyone in that city). A relocated club keeps its old shares (they drift away) and starts its new
     home at 60% of the reference home share; until the next season end a club whose home changed reads as neutral.
   - Link: fmRatio = club fans now / reference fans (same populations), clamped [.7, 1.8]. fan30Base (관중·팬 현황 추정 팬, 활동 팬) x fmRatio;
     t.market x fmRatio^FM_MKE (attendance, merch, sponsors...), the fan factor never lifts a market above FM_MKT_CAP.
   - No RNG. Off during buildWorld (popYear is). fmInit is idempotent. */
const FM_SIDO={'서울':'서울','인천':'인천','수원':'경기','고양':'경기','성남':'경기','용인':'경기','화성':'경기','부천':'경기','안산':'경기','평택':'경기','의정부':'경기','남양주':'경기','김포':'경기','파주':'경기','시흥':'경기','안양':'경기',
  '원주':'강원','춘천':'강원','강릉':'강원','대전':'대전','청주':'충북','충주':'충북','천안':'충남','아산':'충남','서산':'충남','세종':'세종',
  '광주':'광주','전주':'전북','익산':'전북','군산':'전북','순천':'전남','목포':'전남','여수':'전남',
  '부산':'부산','대구':'대구','울산':'울산','창원':'경남','김해':'경남','진주':'경남','양산':'경남','거제':'경남','포항':'경북','구미':'경북','경주':'경북','안동':'경북','제주':'제주','서귀포':'제주'};
const FM_SIDO_DEF={'수도권':'경기','강원':'강원','충청':'충남','호남':'전남','영남':'경북','제주':'제주'};
/* tile map position [col,row] (rough geography) */
const FM_TILE={'경기':[1,0],'강원':[2,0],'인천':[0,1],'서울':[1,1],'충북':[2,1],'경북':[3,1],'충남':[0,2],'세종':[1,2],'대전':[2,2],'대구':[3,2],'울산':[4,2],
  '전북':[1,3],'경남':[2,3],'부산':[3,3],'광주':[0,4],'전남':[1,4],'제주':[0,5]};
const FM_ADJ={'서울':['경기','인천'],'인천':['서울','경기'],'경기':['서울','인천','강원','충북','충남'],'강원':['경기','충북','경북'],'충북':['경기','강원','경북','대전','세종','충남','전북'],
  '충남':['경기','충북','세종','대전','전북'],'대전':['충북','충남','세종'],'세종':['충북','충남','대전'],'전북':['충남','충북','경북','경남','전남'],'전남':['전북','광주','경남'],'광주':['전남'],
  '경북':['강원','충북','전북','경남','대구','울산'],'대구':['경북','경남'],'울산':['경북','경남','부산'],'부산':['경남','울산'],'경남':['전북','전남','경북','대구','울산','부산'],'제주':[]};
/* a metro club's pull on its surrounding province counts like its own 시·도 */
const FM_CORE={'서울':['경기'],'인천':['경기'],'대구':['경북'],'광주':['전남'],'대전':['충남','충북','세종'],'부산':['경남'],'울산':['경남'],'세종':['충남']};
const FM_AFF=[10,3,1.2,.6,.15], FM_NONE=1.5, FM_MOVE=.35, FM_EMA=.25, FM_K=.35, FM_LO=.7, FM_HI=1.8, FM_MKE=.5, FM_MKT_CAP=1.45, FM_MKT_LO=.7, FM_RELOC=.6;
function fmSido(city){ return FM_SIDO[city]||FM_SIDO_DEF[popReg(city)]||'경기'; }
function fmCities(){ return Object.keys(popGet().c).sort(); }
/* home cities: the club's city, or for a province-wide club (t.wide) its region's cities that host no other club */
function fmHome(t){ if(!t)return []; if(t.wide){ const P=popGet(); const L=Object.keys(P.c).filter(n=>P.c[n].r===t.wide&&!popClubs(n).some(o=>o.id!==t.id)); if(L.length)return L; } return t.city?[t.city]:[]; }
function fmGeo(t){ const H=fmHome(t), S=new Set(H.map(fmSido)), core=new Set(), adj=new Set(); for(const s of S){ for(const x of FM_CORE[s]||[])core.add(x); for(const x of FM_ADJ[s]||[])adj.add(x); }
  return {H:new Set(H),S,core,adj,r:popReg(t.city,t)}; }
function fmLvl(g,city){ if(g.H.has(city))return 0; const s=fmSido(city); if(g.S.has(s)||g.core.has(s))return 1; if(g.adj.has(s))return 2; return popReg(city)===g.r?3:4; }
const fmPull=(lvl,A)=>FM_AFF[lvl]*Math.pow(A,lvl?1.2:.25);
function fmA(tid){ const F=typeof G!=='undefined'&&G&&G.fmap, r=F&&F.r&&F.r[tid]||0; return clamp(Math.exp(FM_K*r),.6,2.5); }
/* target shares for the clubs in the league: {tid:[share per city in C]} */
function fmTarget(C,Af){ const T=G.teams.map(t=>({id:t.id,g:fmGeo(t),A:Af(t.id)})), out={}; for(const x of T)out[x.id]=[];
  C.forEach((c,i)=>{ const p=T.map(x=>fmPull(fmLvl(x.g,c),x.A)), tot=p.reduce((s,v)=>s+v,0)+FM_NONE; T.forEach((x,j)=>{ out[x.id][i]=p[j]/tot; }); });
  return out; }
let _fmRef=null;
function fmLayoutKey(C){ return C.join(',')+'|'+G.teams.map(t=>t.id+':'+t.city+':'+(t.wide||'')).join(','); }
function fmRef(){ const C=fmCities(), k=fmLayoutKey(C); if(!_fmRef||_fmRef.g!==G||_fmRef.k!==k)_fmRef={g:G,k,C,s:fmTarget(C,()=>1)}; return _fmRef; }
/* shares of one club per city (state when its home is unchanged since the last update, else the reference) */
function fmShares(tid){ const ref=fmRef(), F=typeof G!=='undefined'&&G&&G.fmap, t=team(tid); const out={};
  if(F&&F.s&&F.s[tid]&&t&&F.h&&F.h[tid]===t.city){ F.c.forEach((c,i)=>{ out[c]=F.s[tid][i]||0; }); for(const c of ref.C)if(!(c in out))out[c]=0; return out; }
  ref.C.forEach((c,i)=>{ out[c]=ref.s[tid]?ref.s[tid][i]:0; }); return out; }
function fmRefOwn(tid){ const F=typeof G!=='undefined'&&G&&G.fmap, t=team(tid); return !(F&&F.s&&F.s[tid]&&t&&F.h&&F.h[tid]===t.city); }
/* raw fans (people) of a club: shares x city fan pies */
function fmRaw(S){ const P=popGet(); let w=0; for(const c in S){ const x=P.c[c]; if(x)w+=S[c]*popFans(x)*10000; } return w; }
function fmRatio(tid){ if(fmRefOwn(tid))return 1; const ref=fmRef(), R={}; ref.C.forEach((c,i)=>{ R[c]=ref.s[tid]?ref.s[tid][i]:0; }); const w0=fmRaw(R); if(!(w0>0))return 1;
  const r=fmRaw(fmShares(tid))/w0; return Math.abs(r-1)<1e-4?1:clamp(r,FM_LO,FM_HI); }
/* market factor (t.market): never lifts a market above FM_MKT_CAP nor drops it below FM_MKT_LO (the model's own floor) */
function fmMk(t){ const r=t?fmRatio(t.id):1; return r===1?1:Math.pow(r,FM_MKE); }
function fmMktApply(t,m){ const f=fmMk(t); if(f===1)return m; const v=m*f; return f>1?Math.min(v,Math.max(m,FM_MKT_CAP)):Math.max(v,Math.min(m,FM_MKT_LO)); }
/* old saves and the first season end: start from today's split. Idempotent, RNG-free */
function fmInit(){ if(typeof G==='undefined'||!G)return null; if(G.fmap&&G.fmap.v===1&&Array.isArray(G.fmap.c)&&G.fmap.s)return G.fmap;
  const ref=fmRef(), s={}, h={}; for(const t of G.teams){ s[t.id]=ref.s[t.id].map(fmRound); h[t.id]=t.city; }
  return G.fmap={v:1,y:null,c:ref.C.slice(),s,h,r:{},q:null,qy:null}; }
const fmRound=x=>Math.round(x*1e6)/1e6;
/* fans of a club per city in 추정 팬 units (sum = fan30Base): raw fans x (old city base / reference raw fans) */
function fmScale(tid){ const t=team(tid), c=t&&popCity(t.city); if(!c)return 0; const ref=fmRef(), R={}; ref.C.forEach((x,i)=>{ R[x]=ref.s[tid]?ref.s[tid][i]:0; }); const w0=fmRaw(R);
  return w0>0?10000*popFans(c)/Math.pow(Math.max(1,popClubs(t.city).length),.6)/w0:0; }
function fmCityFans(tid,S){ const P=popGet(), k=fmScale(tid), r=fmRatio(tid), raw=fmRaw(S=S||fmShares(tid)), out={};
  /* the ratio clamp also applies to the map, so the map total equals the 추정 팬 total */ const adj=raw>0&&!fmRefOwn(tid)?r*fmRaw(fmRefShares(tid))/raw:1;
  for(const c in S){ const x=P.c[c]; if(x)out[c]=S[c]*popFans(x)*10000*k*adj; } return out; }
function fmRefShares(tid){ const ref=fmRef(), R={}; ref.C.forEach((c,i)=>{ R[c]=ref.s[tid]?ref.s[tid][i]:0; }); return R; }
/* Before the next annual update a new or relocated club uses reference
   shares. Leave its share out of the pool divided among existing clubs
   and unattached fans. Only the report changes. Market ratios still use
   the last applied split until fmYear settles all clubs together. */
function fmReportShares(tid){
  const S=fmShares(tid);
  if(fmRefOwn(tid))return S;
  const pending=G.teams.filter(t=>fmRefOwn(t.id));
  if(pending.length){
    const ref=fmRef();
    ref.C.forEach((c,i)=>{
      const reserved=sum(pending.map(t=>ref.s[t.id][i]));
      S[c]*=Math.max(0,1-reserved);
    });
  }
  return S;
}
/* The club report closes before winter moves and the population drift.
   Keep the same city values through a winter save. Carry fractions until
   each province is summed so its comparison matches last year's display. */
function fmClose(y){
  const c=fmCities(), q={};
  for(const t of G.teams){
    const V=fmCityFans(t.id,fmReportShares(t.id));
    q[t.id]=c.map(name=>V[name]||0);
  }
  return {y,c,q};
}
function fmPrevious(y){
  const snap=G.sea?.fanMapClose;
  return snap?.y===y?snap:fmClose(y);
}
/* season score of every club from the archived season y, centred on the league mean */
function fmStar(tid,y){ try{ const L=playersOf(tid).map(p=>starPowerOf(p,0,seasonTotal(p,y,'1군'))).filter(s=>s>0).sort((a,b)=>b-a).slice(0,3); return Math.min(.4,sum(L)/250); }catch(e){ return 0; } }
function fmScores(y){ const H=(G.history||[]).find(h=>h.y===y); if(!H||!H.order||!H.order.length)return null; const ids=H.order.map(raceId), N=ids.length, Q={};
  for(const t of G.teams){ const i=ids.indexOf(t.id); if(i<0)continue; Q[t.id]=(N>1?(N-1-2*i)/(N-1):0)+(psQualified(H,t.id)?.3:0)+(H.champ===t.id?1:H.runner===t.id?.3:0)+fmStar(t.id,y); }
  const k=Object.keys(Q); if(!k.length)return null; const m=sum(k.map(x=>Q[x]))/k.length; for(const x of k)Q[x]-=m; return Q; }
/* season end: y = the season that just ended (popYear, after G.year++) */
function fmYear(y,prior){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; const F=fmInit(); if(!F||(F.y!=null&&F.y>=y))return;
  const C=fmCities();
  /* city list changed (a city added): remap by name */
  if(F.c.join(',')!==C.join(',')){ for(const id in F.s){ const m={}; F.c.forEach((c,i)=>{ m[c]=F.s[id][i]||0; }); F.s[id]=C.map(c=>m[c]||0); } F.c=C.slice(); }
  const ids=new Set(G.teams.map(t=>t.id));
  /* An expansion club founded after the report has no prior season. */
  const snapshot=prior||fmPrevious(y), q={}, positions=C.map(c=>snapshot.c.indexOf(c));
  for(const t of G.teams){
    const row=snapshot.q[t.id];
    if(row)q[t.id]=positions.map(i=>row[i]||0);
  }
  for(const id of Object.keys(F.s))if(!ids.has(+id)){ delete F.s[id]; delete F.h[id]; delete F.r[id]; } /* a club that left: its fans become unattached */
  const ref=fmRef();
  for(const t of G.teams){ /* new club: reference shares taken evenly from the city */
    if(!F.s[t.id]){ const rs=ref.s[t.id]; C.forEach((c,i)=>{ const x=rs[i]; for(const id in F.s)F.s[id][i]*=(1-x); }); F.s[t.id]=rs.slice(); F.h[t.id]=t.city; continue; }
    if(F.h[t.id]!==t.city){ /* relocation: old fans stay for now, the new home starts at 60% of its reference share */
      const g=fmGeo(t); C.forEach((c,i)=>{ if(!g.H.has(c))return; const old=F.s[t.id][i]||0, want=Math.max(old,FM_RELOC*ref.s[t.id][i]); if(want<=old)return;
        const rest=1-old, k=rest>0?(1-want)/rest:0; for(const id in F.s)if(+id!==t.id)F.s[id][i]*=k; F.s[t.id][i]=want; });
      F.h[t.id]=t.city; } }
  const Q=fmScores(y); if(Q)for(const t of G.teams){ const r=F.r[t.id]||0; F.r[t.id]=Math.round((r*(1-FM_EMA)+(Q[t.id]||0)*FM_EMA)*1e4)/1e4; }
  const T=fmTarget(C,fmA);
  for(const t of G.teams){ const s=F.s[t.id], g=T[t.id]; F.s[t.id]=C.map((c,i)=>fmRound((s[i]||0)+FM_MOVE*(g[i]-(s[i]||0)))); }
  /* rounding may push a city a hair over 1: scale back */
  C.forEach((c,i)=>{ let tot=0; for(const id in F.s)tot+=F.s[id][i]; if(tot>1)for(const id in F.s)F.s[id][i]=Math.floor(F.s[id][i]/tot*1e6)/1e6; });
  F.q=q; F.qy=y; F.y=y; }
/* ---- reads for the 지역별 팬 view ---- */
/* {tot, prev (null before the first season end), sido:[{k,v,p}], city:{c:{v,p,sido,s: share of the city's baseball fans}}} in 추정 팬 units */
function fmView(tid){ const F=typeof G!=='undefined'&&G&&G.fmap, SH=fmReportShares(tid), V=fmCityFans(tid,SH), sido={}, city={};
  const archive=F&&F.qy!=null?(G.history||[]).find(h=>h.y===F.qy)?.fanSeason:null;
  const qi=F?.q?.[tid]&&!fmRefOwn(tid)&&(!archive||archive[tid])?F.q[tid]:null;
  for(const c in V){ const s=fmSido(c), i=F&&F.c?F.c.indexOf(c):-1, p=qi&&i>=0?qi[i]:null; city[c]={v:V[c],p,sido:s,s:SH[c]||0};
    const o=sido[s]||(sido[s]={k:s,v:0,p:qi?0:null}); o.v+=V[c]; if(qi)o.p+=p||0; }
  const L=Object.values(sido).sort((a,b)=>b.v-a.v||(a.k<b.k?-1:1)), tot=sum(L.map(x=>x.v)), prev=qi?(archive?.[tid]?.fans??Math.round(sum(L.map(x=>x.p)))):null;
  return {tot,prev,qy:F&&F.qy,sido:L,city}; }
