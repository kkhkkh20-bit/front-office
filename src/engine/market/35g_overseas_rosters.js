/* Complete overseas club rosters supplement the existing spotlight players.
   Compact people and seasonal records stay outside G.players. Their independent
   RNG/IDs cannot change domestic games, legacy WPS draws or future names. */
const OVR={v:2,nid0:3000001,keep:4};
const OVR_SLOTS=[['C',2],['1B',2],['2B',2],['3B',1],['SS',2],['LF',1],['CF',2],['RF',1],['DH',1],['SP',5],['RP',9]];
const ovrAll=()=>Array.isArray(G?.ovr?.L)?G.ovr.L:[];
function ovrGet(id){
  const S=G?.ovr;if(!S)return null;const L=ovrAll(),A=Array.isArray(S.A)?S.A:[],AA=Array.isArray(S.AA)?S.AA:[],JF=Array.isArray(S.JF)?S.JF:[],m=S._m; /* AA: US Double-A (35zm); JF: Japan farm (35zo) */
  if(m&&m.L===L&&m.n===L.length&&m.A===A&&m.a===A.length&&m.AA===AA&&m.aa===AA.length&&m.JF===JF&&m.jf===JF.length)return m.M.get(String(id))||null;
  const M=new Map([...A,...AA,...JF,...L].map(e=>[String(e.i),e]));
  Object.defineProperty(S,'_m',{value:{L,n:L.length,A,a:A.length,AA,aa:AA.length,JF,jf:JF.length,M},enumerable:false,configurable:true,writable:true});
  return M.get(String(id))||null;
}
function ovrRoster(lg,c,y=G.year){
  if(y===G.year)return ovrAll().filter(e=>e.lg===lg&&e.c===c);
  return [...ovrAll(),...(Array.isArray(G?.ovr?.A)?G.ovr.A:[])].filter(e=>(e.L||[]).some(h=>h.y===y&&ovlKey(h.l||h.lvl)===lg&&h.c===c));
}
function ovrIds(){
  return new Set([...Object.keys(G.players||{}),...(G.wps?.L||[]).map(e=>e.i),...(G.ovp?.L||[]).map(e=>e.i),...(G.abroad||[]).map(e=>e.id),...ovrAll().map(e=>e.i),...(G.ovr?.A||[]).map(e=>e.i),...(G.ovr?.AA||[]).map(e=>e.i),...(G.ovr?.JF||[]).map(e=>e.i)].map(String));
}
function ovrNames(){
  return new Set([...Object.values(G.players||{}).map(p=>p.name),...(G.wps?.L||[]).map(e=>e.n),...(G.ovp?.L||[]).map(e=>e.n),...(G.abroad||[]).map(e=>e.name),...ovrAll().map(e=>e.n),...(G.ovr?.A||[]).map(e=>e.n),...(G.ovr?.AA||[]).map(e=>e.n),...(G.ovr?.JF||[]).map(e=>e.n)]);
}
const ovrRole=e=>e.P?(e.ro==='SP'?'SP':'RP'):e.ps;
/* Spotlight removal is not person removal in the complete league model. */
function ovrRetireSpotlight(e){
  const S=G?.ovr;if(!S||[...S.L,...S.A].some(p=>p.i===e.i))return;
  e.ret=G.year;S.A.push(e);
}
function ovrDemoteSpotlight(e){
  const S=G?.ovr;if(!S||[...S.L,...S.A].some(p=>p.i===e.i))return;
  e.rr=1;e.fromWps=1;e.ovrY=G.year;S.L.push(e);
}
function ovrMake(lg,c,role,used,ids){
  const S=G.ovr,isP=role==='SP'||role==='RP',nk=wpick(WPS_NAT[lg]),young=R()<.25,age=young?ri(20,24):ri(25,33),st=wpsSt(lg),sd=wpsSd(lg);
  const o=clamp(st+sd*N(young?-.8:-.45,.65),25,76);
  let id=Math.max(OVR.nid0,S.nid||OVR.nid0);while(ids.has(String(id)))id++;S.nid=id+1;ids.add(String(id));
  const e={i:id,n:wpsName(nk,used),na:nk==='mx'?'멕시코':(FN[nk]||FN.us).nat,o:WPS_REG[nk]||'us',lg,c,t:young?'p':'r',P:isP?1:0,a:age,r:wpsRat(isP,isP?null:role,isP?role:null,o),L:[],rr:1};
  if(isP)e.ro=role;else e.ps=role;
  e.pt=Math.round(clamp(Math.max(wpsOvr(e),o)+(young?rnd(3,9):age<=27?rnd(0,3):0),20,80)*10)/10;
  e.th=R()<.25?'좌':'우';e.bt=R()<.06?'양':R()<.3?'좌':'우';
  e.ct=wpsCt(e);bdSetW(e);return e;
}
function ovrLine(e,y,av){
  const l=wpsLine(e,y,av);return {...l};
}
/* Fill missing positions, retaining every existing spotlight/roster identity. */
function ovrFill(y,used=ovrNames(),ids=ovrIds()){
  const S=G.ovr,clubs=new Map(),remove=new Set(),target=Object.fromEntries(OVR_SLOTS);
  for(const e of [...(G.wps?.L||[]),...S.L]){const k=e.lg+':'+e.c;if(!clubs.has(k))clubs.set(k,[]);clubs.get(k).push(e);}
  let count=0;
  for(const lg of WPS_LGS)for(let c=0;c<OVL_C[lg].length;c++){
    const group=clubs.get(lg+':'+c)||[],have={};for(const e of group){const k=ovrRole(e);have[k]=(have[k]||0)+1;}
    for(const [role,n] of OVR_SLOTS)for(let k=have[role]||0;k<n;k++){
      const e=ovgmRookieFill(ovrMake(lg,c,role,used,ids),y,role),earlier=ovrLine(e,y,1);if(!e.ogDraft&&!ovsPlateOn(lg,y))e.L.push(earlier);if(y<G.year)e.cu=ovrLine(e,G.year,1);S.L.push(e);group.push(e);have[role]=(have[role]||0)+1;count++;
    }
    /* Spotlight position turnover must not grow every club forever. Surplus
       supplemental people leave the active roster; their real history remains. */
    let excess=group.length-(lg==='NPB'&&ovjpLive()?OVJP_ORG-ovjpAbroad(c):34);
    for(const e of group.filter(e=>e.rr&&!ovgmKeepDeal(e)&&!ovlegKeep(e)).sort((a,b)=>(a.dp===2)-(b.dp===2)||wpsOvr(a)-wpsOvr(b)||b.a-a.a||a.i-b.i)){ /* deep-league prospects (dp 2) leave last */
      if(excess<=0)break;const role=ovrRole(e);if((have[role]||0)<=(target[role]||0))continue;
      have[role]--;excess--;e.out=G.year;if(e.cu?.sim)ovrSaveObserved(e);delete e.cu;S.A.push(e);remove.add(e.i);
    }
  }
  if(remove.size)S.L=S.L.filter(e=>!remove.has(e.i));
  return count;
}
/* Deep leagues (owner 11-26): MLB/AAA/NPB clubs carry about 30 people = 9 regulars + 5 SP + 4 key RP (the club's own
   lineup) + bench/bullpen depth + 3-5 young prospects. CPBL/LMB keep the 28-slot fill above unchanged.
   e.dp (supplemental people only): 0 regular, 1 bench/bullpen, 2 prospect; wpsLine gives depth fewer PA/IP. */
const OVR_DEEP={MLB:1,AAA:1,NPB:1},OVR_DN={n:30,max:32,trim:30}; /* season end: trim surplus depth to 30, prospects may lift a club to 32 */
const ovrDeepN=(lg,c)=>3+rngHash('ovr-depth-n',lg,c)%3; /* prospects per club, fixed per club (3-5) */
function ovrTiers(lg,c,base){const L=ovrDeriveLineup(lg,c,base);return new Set([...L.batting.map(x=>x.id),...L.rotation.map(x=>x.id),...L.bullpen.slice(0,4).map(x=>x.id)]);}
const ovrTierOf=(e,reg)=>reg.has(e.i)?0:e.a<=23?2:1;
function ovrMakeDepth(lg,c,kind,used,ids){
  const S=G.ovr,pro=kind==='p',st=wpsSt(lg),sd=wpsSd(lg),nk=wpick(WPS_NAT[lg]),isP=R()<.5;
  const role=isP?(R()<(pro?.5:.3)?'SP':'RP'):wpick(pro?{C:.9,'1B':.5,'2B':1,'3B':.9,SS:1.4,LF:.7,CF:1.3,RF:.8}:{C:1.2,'1B':.6,'2B':1,'3B':.8,SS:1,LF:.7,CF:1,RF:.7});
  const age=pro?ri(19,23):ri(24,34),o=clamp(st-sd*(pro?rnd(1.5,2.3):rnd(1,1.4)),25,76);
  let id=Math.max(OVR.nid0,S.nid||OVR.nid0);while(ids.has(String(id)))id++;S.nid=id+1;ids.add(String(id));
  const e={i:id,n:wpsName(nk,used),na:nk==='mx'?'멕시코':(FN[nk]||FN.us).nat,o:WPS_REG[nk]||'us',lg,c,t:pro?'p':age>=34?'v':'r',P:isP?1:0,a:age,r:wpsRat(isP,isP?null:role,isP?role:null,o),L:[],rr:1,dp:pro?2:1};
  if(isP)e.ro=role;else e.ps=role;
  e.pt=Math.round(clamp(Math.max(wpsOvr(e),o)+(pro?rnd(8,16):age<=27?rnd(0,3):0),20,80)*10)/10;
  e.th=R()<.25?'좌':'우';e.bt=R()<.06?'양':R()<.3?'좌':'우';
  e.ct=wpsCt(e);bdSetW(e);return e;
}
/* Season-end call-up: one ready AAA youngster replaces the weakest same-role MLB supplement (no RNG; contracts as ovrMove). */
function ovrSeasonMove(e,lg,c,why){const from=e.lg,fc=e.c;if(G.ovgm)ovgmUnassign(from,fc,[e.i]);e.lg=lg;e.c=c;delete e.kop;
  if(from==='AAA'&&lg==='MLB'&&e.ct?.mi){e.ct={y:Math.max(1,e.ct.y||1),amt:Math.max(ovusMin(),e.ct.amt||0)};e.mlbContract={y:G.year,lg:'MLB',c,kind:'40인 명단 승격'};delete e.mlbRelease;}
  else if(from==='MLB'&&lg==='AAA'&&e.ct?.y>0){e.mlbContract={y:G.year,lg:'MLB',c:fc,kind:'옵션 강등 · 보장계약 유지'};}
  (e.moves=e.moves||[]).push({y:G.year,d:G.day,from,fc,to:lg,tc:c,why});if(e.moves.length>12)e.moves.splice(0,e.moves.length-12);
  if(G.wps)wpsEv(e.n+', '+ovlNm(from,fc)+' → '+ovlNm(lg,c)+' · '+why,e.i);}
function ovrCallUps(){const S=G.ovr,st=wpsSt('MLB'),sd=wpsSd('MLB');let n=0;
  for(let c=0;c<OVL_C.MLB.length;c++){if(ovgmOwn('MLB',c))continue;const ok=e=>e.rr&&!e.ret&&!e.out&&e.r&&!ovrOpportunityActive(e)&&(!G.ovgm||ovgmMovable(e));
    const up=S.L.filter(e=>ok(e)&&e.lg==='AAA'&&e.c===c&&e.a<=25&&wpsOvr(e)>=st-sd).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i);
    for(const u of up){const d=S.L.filter(e=>ok(e)&&e.lg==='MLB'&&e.c===c&&e.dp===1&&ovrRole(e)===ovrRole(u)&&wpsOvr(e)+3<=wpsOvr(u)).sort((a,b)=>wpsOvr(a)-wpsOvr(b)||a.i-b.i)[0];if(!d)continue;
      ovrSeasonMove(u,'MLB',c,'시즌 뒤 유망주 승격');ovrSeasonMove(d,'AAA',c,'시즌 뒤 마이너 강등');n++;break;}}
  if(n)delete S.lineups;return n;}
/* Season end trims surplus depth to OVR_DN.trim; then prospects (up to OVR_DN.max) and depth (to OVR_DN.n) are topped up; tiers are stored last.
   rebuild: a store made in this call -> regenerate its single build line/projection with the final tier. */
function ovrDepth(y,used=ovrNames(),ids=ovrIds(),rebuild=false,seasonEnd=false){
  const S=G.ovr;let n=0;if(!S)return 0;if(seasonEnd&&!WORLD_BUILD)n+=ovrCallUps();
  const target=Object.fromEntries(OVR_SLOTS),wset=new Set(G.wps?.L||[]),clubs=new Map(),removed=new Set();
  for(const e of [...(G.wps?.L||[]),...S.L]){if(e.ret||e.out||!OVR_DEEP[e.lg])continue;const k=e.lg+':'+e.c;if(!clubs.has(k))clubs.set(k,[]);clubs.get(k).push(e);}
  for(const lg of WPS_LGS){if(!OVR_DEEP[lg])continue;for(let c=0;c<OVL_C[lg].length;c++){
    const group=clubs.get(lg+':'+c)||[];
    const trim=lg==='NPB'&&ovjpLive()?OVJP_ORG-ovjpAbroad(c):OVR_DN.trim;
    if(seasonEnd&&group.length>trim){const have={};for(const e of group){const k=ovrRole(e);have[k]=(have[k]||0)+1;}let excess=group.length-trim;
      for(const e of group.filter(e=>!wset.has(e)&&e.dp!==2&&e.a>23&&!ovrOpportunityActive(e)&&!ovgmKeepDeal(e)&&!ovlegKeep(e)).sort((a,b)=>wpsOvr(a)-wpsOvr(b)||b.a-a.a||a.i-b.i)){if(excess<=0)break;const r=ovrRole(e);if((have[r]||0)<=(target[r]||0))continue;have[r]--;excess--;e.out=G.year;if(e.cu?.sim)ovrSaveObserved(e);delete e.cu;S.A.push(e);removed.add(e);n++;}
      const left=group.filter(e=>!removed.has(e)).length; const max=lg==='NPB'&&ovjpLive()?trim:OVR_DN.max; if(!WORLD_BUILD&&left>max){let over=left-max; /* owner 11-28 step 2b: the role-safe pass can leave a club above the hard max (raised leagues move more people between MLB/AAA); drop the weakest non-spotlight veterans past max */
        for(const e of group.filter(e=>!removed.has(e)&&!wset.has(e)&&e.dp!==2&&e.a>23&&!ovrOpportunityActive(e)&&!ovgmKeepDeal(e)&&!ovlegKeep(e)).sort((a,b)=>wpsOvr(a)-wpsOvr(b)||b.a-a.a||a.i-b.i)){if(over<=0)break;over--;e.out=G.year;if(e.cu?.sim)ovrSaveObserved(e);delete e.cu;S.A.push(e);removed.add(e);n++;}}
      if(removed.size)for(let k=group.length-1;k>=0;k--)if(removed.has(group[k]))group.splice(k,1);}
    const add=k=>{const e=ovgmRookieFill(ovrMakeDepth(lg,c,k,used,ids),y,null),earlier=ovrLine(e,y,1);if(!e.ogDraft&&!ovsPlateOn(lg,y))e.L.push(earlier); /* review11 12-12: a depth add in a played season has no games that year */if(y<G.year)e.cu=ovrLine(e,G.year,1);S.L.push(e);group.push(e);n++;};
    const reg0=ovrTiers(lg,c,group);let pros=group.filter(e=>e.a<=23&&!reg0.has(e.i)).length;const nP=ovrDeepN(lg,c);
    while(pros<nP&&group.length<OVR_DN.max){add('p');pros++;}
    while(group.length<OVR_DN.n)add('d');
    const reg=ovrTiers(lg,c,group);
    for(const e of group){if(wset.has(e))continue;const t=ovrTierOf(e,reg),was=e.dp;e.dp=t;
      if(rebuild&&was!==t){const line=ovrLine(e,y,1);if(!ovsPlateOn(lg,y)){e.L=e.L.filter(l=>l.y!==y);e.L.push(line);}if(y<G.year)e.cu=ovrLine(e,G.year,1);}}
  }}
  if(removed.size)S.L=S.L.filter(e=>!removed.has(e));
  return n;
}
function ovrMigrate(){
  if(!G||!G.wps||!Array.isArray(G.wps.L))return null;
  if(G.ovr?.v>=OVR.v&&Array.isArray(G.ovr.L)&&Array.isArray(G.ovr.A))return G.ovr;
  /* v1 save (28-slot fill everywhere): keep every person and line, top up MLB/AAA/NPB depth once. Seeded, no main RNG/nextId. */
  if(G.ovr?.v===1&&Array.isArray(G.ovr.L)&&Array.isArray(G.ovr.A)){const S=G.ovr;withRng(rngHash('ovr-depth-up',G.year,S.nid,S.L.length),()=>ovrDepth(Number(S.y)||G.year));S.v=OVR.v;return S;}
  const previous=G.ovr;
  try{
    const y=wpsDone()||Number(G.wps.y)===G.year?G.year:G.year-1;G.ovr={v:OVR.v,y,ny:G.year,nid:OVR.nid0,L:[],A:[]};
    withRng(rngHash('ovr-build',G.year,G.wps.nid,(G.wps.L||[]).map(e=>e.i).join('|')),()=>ovrFill(y));
    /* Separate seed after the unchanged fill: CPBL/LMB people stay byte-identical to the v1 build. */
    withRng(rngHash('ovr-depth',G.year,G.ovr.nid,G.ovr.L.length),()=>ovrDepth(y,undefined,undefined,true));
    /* 12-17 scout NaN: built after the first preseason, the rows already sit at today's league level (lgSt); mark the one-time lift (mlbLiftOnce) as done so it is not added a second time (+10 AAA/MLB, cap 80). RNG-free */
    if(!ovsAdjOld())for(const x of LV_LIFT)G.ovr[x[2]]=1;
    return G.ovr;
  }catch(e){if(previous===undefined)delete G.ovr;else G.ovr=previous;throw e;}
}
/* 12-17 scout NaN (cafe 재밌게하는중: AAA catcher at 96 in every rating): an old save that built G.ovr after the one-time league lift
   (mlbLiftOnce) got that lift a second time (+10 MLB/AAA, +8 NPB, +6 LMB, +3 CPBL, cap 80). Detected from the save itself: a normal G.ovr
   sits 3.5~5.5 below the spotlight store (G.wps) of the same league, a doubled one above it (measured: AAA -4.8/+4.8, MLB -4.3/+2.7).
   Both AAA and MLB must say so. The extra lift is taken back from G.ovr people and from players signed out of G.ovr (id >= OVR.nid0,
   club or market, every club alike); their 체력(vit) never came from the row and stays. Contracts and salaries stay. RNG-free;
   marked once repaired (G.ovr.liftFix), and a repaired store reads normal again, so a second run changes nothing. */
function ovrLiftGap(lg){ const m=A=>{ let n=0,t=0; for(const e of A||[])if(e&&e.lg===lg&&e.r&&!e.ret&&!e.out){ const o=wpsOvr(e); if(Number.isFinite(o)){ n++; t+=o; } } return n>=20?t/n:NaN; }; return m(G.ovr&&G.ovr.L)-m(G.wps&&G.wps.L); }
function ovrLiftDoubled(){ const S=G&&G.ovr; if(!S||S.liftFix||!Array.isArray(S.L)||!G.wps||!Array.isArray(G.wps.L)||ovsAdjOld()||typeof LV_LIFT==='undefined')return false;
  if(!LV_LIFT.every(x=>S[x[2]]))return false; return ovrLiftGap('AAA')>0&&ovrLiftGap('MLB')>-1; }
function ovrLiftFix(){ if(WORLD_BUILD||!ovrLiftDoubled())return 0; const S=G.ovr, D={}; for(const [lg,k] of LV_LIFT){ const L=LEAGUE_LV[k]; D[lg]=L.st-L.wbSt; }
  const down=(r,d,keep)=>{ for(const x in r)if(x!==keep&&typeof r[x]==='number'&&Number.isFinite(r[x]))r[x]=Math.round(Math.max(20,r[x]-d)*10)/10; };
  let n=0; for(const e of [...S.L,...(S.A||[])]){ const d=e&&e.r&&D[e.lg]; if(!d||!(Number(e.i)>=OVR.nid0))continue; down(e.r,d); if(typeof e.pt==='number')e.pt=Math.max(wpsOvr(e),Math.round((e.pt-d)*10)/10); n++; }
  for(const p of Object.values(G.players||{})){ const q=p&&p.ovRecruit, d=q&&D[q.lg]; if(!d||!p.r||!(Number(p.id)>=OVR.nid0))continue; down(p.r,d,'vit'); if(Number.isFinite(p.pot))p.pot=Math.max(Math.round(ovr(p)*10)/10,Math.round((p.pot-d)*10)/10); if(typeof roundR==='function')roundR(p); n++; }
  S.liftFix=G.year; return n; }
/* Run once after the spotlight season closes, outside its RNG scope. */
function ovrSeasonEnd(expired=new Map()){
  const S=G?.ovr;if(!S||S.y>=G.year)return 0;S.y=G.year;let changes=0;
  withRng(rngHash('ovr-end',G.year,S.nid,S.L.length),()=>{
    const active=[],used=ovrNames(),ids=ovrIds();
    for(const e of S.L){
      // A newly demoted spotlight already closed this year in its original loop.
      if(e.ovrY===G.year){delete e.ovrY;ovrRenewContract(e);delete e.fa;active.push(e);continue;}
      delete e.ovrY;
      const l=ovsPlateCompact(e)||(e.cu?.y===G.year?ovrObserved(e,1):ovrLine(e,G.year,1));delete e.cu;delete e.osf;delete e.osn;delete e.ose;
      ovrCommitSeasonLine(e,l);ovrKeepLines(e);
      const us=ovusRoll(e);
      if(!us&&e.ct?.y===1&&G.ovgm&&ovgmLive()&&!e.fa&&!e.dfa&&!e.rel)expired.set(e.i,e.lg+':'+e.c);
      if(!us&&e.ct)e.ct.y--;
      const retire=e.a>=40?1:e.a>=38?.55:e.a>=36?.2:0;
      if(R()<retire&&!(us?e.ogEnd>G.year:ovgmKeepDeal(e))){e.ret=G.year;S.A.push(e);changes++;continue;}
      ovrRenewContract(e);
      active.push(e);
    }
    S.L=active;
    const watched=new Set((G.ovw||[]).map(w=>String(w.id)));
    S.A=S.A.filter(e=>(e.ret??e.out)>=G.year-OVR.keep||watched.has(String(e.i)));
    changes+=ovrFill(G.year,used,ids);
  });
  withRng(rngHash('ovr-depth-end',G.year,S.nid,S.L.length),()=>{changes+=ovrDepth(G.year,undefined,undefined,false,true);});
  if(ovusLive())for(const e of r40People())if(e.us?.free===G.year)expired.set(e.i,e.lg+':'+e.c);
  if(expired.size)ovgmWinterOpen(expired);
  if(!WORLD_BUILD&&G.f29&&typeof worldPhotoReserve==='function')worldPhotoReserve(G);
  return changes;
}
function ovrNewYear(){
  const S=G?.ovr;if(!S||S.ny>=G.year)return 0;S.ny=G.year;
  withRng(rngHash('ovr-year',G.year,S.nid,S.L.length),()=>{
    for(const e of S.L){
      e.a++;ovqRosterAgeSync(e);const r0c={...e.r},o=wpsOvr(e),age=e.a<=24?1:e.a<=27?.4:e.a<=30?0:e.a<=33?-.7:-1.7,up=e.a<=28?Math.min(Math.max(0,(e.pt||o)-o),rnd(0,1.4)):0,z=N(0,.45);
      for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]+age+up+z,20,80)*10)/10; try{ agClCompact(e,r0c); }catch(x){} /* cafe 12-02 uneven aging (04c) */
      e.pt=Math.max(e.pt||0,wpsOvr(e));if(e.a>=34)e.t='v';else if(e.a>=26)e.t='r';
      ovgmDevelop(e);delete e.osf;delete e.osn;e.cu=ovrLine(e,G.year,wpsInjRoll(e));ovrRecruitSnapshotSync(e);
    }
  });
  return S.L.length;
}

/* Foreign opportunity windows are actual club decisions, persisted on the same
   person. These rates/durations are gameplay choices, not real release rates. */
function ovrMlbReleased(e){return !!(e?.mlbRelease&&e.mlbRelease.y<=G.year&&e.mlbRelease.ct===JSON.stringify(e.ct));}
/* 12-19 foreign signing flow (owner, cafe 1156: an inquiry lapsed mid-negotiation). Real releases to Asia run the whole winter, and in
   season up to the 8/15 registration deadline; a club that has started talks lets them finish. kop.hold extends the club's consent for
   an inquiry (OVQ_HOLD days) and for live negotiation (OVQ_HOLD_NEG days after each offer / rival deadline). Same for every club, RNG-free. */
const OVQ_HOLD=21, OVQ_HOLD_NEG=14;
function ovrWinEnd(e){const w=e?.kop;return w?Math.max(w.end,w.hold||0):-Infinity;}
/* Window length: in season until the registration deadline (28-42 days, never past 8/15 while it is ahead); winter 35-56 days and,
   before the 12/1 market opens, at least three weeks into it. One hashed draw per window (the old 14-27 draw used the same key). */
function ovrWinDays(week,i){const u=withRng(rngHash('ovr-opportunity-duration',week,i),()=>R()),per=period();
  if(per==='season'){const left=foreignDL()-G.day;return left>0?Math.min(Math.max(left,7),28+Math.floor(u*15)):14+Math.floor(u*14);}
  const d=35+Math.floor(u*22),open=KD(12,1);return per!=='pre'&&G.day<open?Math.max(d,open+21-G.day):d;}
/* Keep a club's consent alive while a KBO club talks to the player (inquiry or offer on this window). Pure apart from kop.hold. */
function ovrHoldFor(e,days,id){const w=e?.kop;if(WORLD_BUILD||!w||!ovrOpportunityActive(e)||id!=null&&id!==w.id)return 0;const h=Math.max(w.hold||0,G.day+days);if(h===w.hold)return 0;w.hold=h;return 1;}
function ovrOpportunityActive(e){const w=e?.kop;return !!(w&&w.start<=G.day&&G.day<=ovrWinEnd(e)&&w.lg===e.lg&&w.c===e.c&&w.ct===JSON.stringify(e.ct)&&w.consent===1);}
/* A ready minor leaguer with a clear five-point MLB upgrade is held for that
   route; otherwise the existing affiliate starter/depth can block promotion.
   Clubs know their own tools. The public UI exposes the depth, not exact grades. */
function ovrPromotionBlocked(e,memo){
  if(e?.lg!=='AAA')return false;
  const role=ovrRole(e);
  let club=memo?.get(e.c);
  if(memo&&!club){ club=new Map(); memo.set(e.c,club); }
  let L=club?.get(role);
  if(!L){
    const by=memo&&(memo.by||(memo.by=ovrPeopleByClub('MLB')));
    L=ovrLineupPeople('MLB',e.c,by?by.get(e.c)||[]:undefined)
      .filter(p=>ovrRole(p)===role).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i);
    if(club)club.set(role,L);
  }
  if(!L.length)return false;
  const cutoff=L[Math.min(L.length-1,role==='SP'?4:role==='RP'?7:0)];
  return wpsOvr(e)<wpsOvr(cutoff)+5;
}
function ovrOpportunityWeek(){
  const S=G?.ovr;if(WORLD_BUILD||!S)return 0;const week=G.year+':'+Math.floor(G.day/7);if(S.opWeek===week)return 0;S.opWeek=week;
  return kwBatch(memo=>ovrOpportunityScan(week,memo));
}
function ovrOpportunityScan(week,depthMemo){
  const clubs=new Map();
  for(const e of [...(G.wps?.L||[]),...ovrAll()]){
    if(e.lg!=='AAA'||e.a<26||e.fa||ovgmListed(e)||!e.ct||e.ct.y<=0||ovqRosterContractWhy(e)||!ovrPromotionBlocked(e,depthMemo)||ovrOpportunityActive(e)||e.kop&&G.day<(e.kop.next??e.kop.end+56))continue;
    const k=e.c+':'+(e.P?'P':'B');if(!clubs.has(k))clubs.set(k,[]);clubs.get(k).push(e);
  }
  let n=0;
  for(const [k,L]of clubs){
    const active=[...(G.wps?.L||[]),...ovrAll()].some(e=>e.lg==='AAA'&&e.c===L[0].c&&!!e.P===!!L[0].P&&ovrOpportunityActive(e));if(active)continue;
    const roll=withRng(rngHash('ovr-opportunity-club',week,k),()=>R());if(roll>=.6)continue;
    const score=e=>ovqRosterQuote(e)/USD+withRng(rngHash('ovr-opportunity-person',week,e.i),()=>rnd(0,18));
    const e=L.map(e=>({e,s:score(e)})).sort((a,b)=>b.s-a.s||a.e.i-b.e.i)[0].e;
    const days=ovrWinDays(week,e.i),id=week+':'+e.i;
    e.kop={id,y:G.year,start:G.day,end:G.day+days,next:G.day+Math.max(84,days+42),lg:e.lg,c:e.c,ct:JSON.stringify(e.ct),consent:1,reason:'빅리그 자리 경쟁 · 원 구단 해외 이적 검토'};n++;
    if((G.ovw||[]).some(w=>String(w.id)===String(e.i)))try{ovfPush({id:e.i,from:null},e.n+', 원 구단이 '+dmd(e.kop.end)+'까지 해외 이적 검토 · 무상 방출 동의',7);}catch(x){}
  }
  return n;
}

/* Midseason compact-world stints conserve already observed statistics. A new
   projection is generated once on the actual move, never on a screen read. */
const ovrLineKey=l=>[l.y,ovlKey(l.l||l.lvl),l.c??'',l.stint??0].join(':');
/* 12-05 review #83: a released player's stint ends at release (e.ose, season fraction): nothing accrues while he is unsigned, and the next club's stint starts at signing (ovrMove clears it) */
function ovrObserved(e,f=ovlFrac(G.year)){if(!e)return null;const actual=ovsPlateCompact(e);if(actual)return actual;if(!e.cu||e.cu.y!==G.year)return null;const end=e.ose!=null?Math.min(f,e.ose):f;return ovsPart(e.cu,clamp(end-(e.osf??0),0,1));}
function ovrCommitSeasonLine(e,line){
  if(line.sim&&!ovsPlatePlayed(line))return;
  const i=e.L.findIndex(h=>ovrLineKey(h)===ovrLineKey(line));
  if(i<0)e.L.push(line);
  else if(line.sim&&e.L[i].sim&&(line.pa||line.outs||0)>(e.L[i].pa||e.L[i].outs||0))e.L[i]=line;
  wpsWatchLog(e,line);
}
function ovrKeepLines(e){const min=G.year-OVR.keep+1,kept=e.L.filter(l=>l.y>=min);ovqKeepMlbProof(e,kept);e.L=fameArchive(e,e.L,kept);}
function ovrSaveObserved(e,f=ovlFrac(G.year)){
  const raw=ovrObserved(e,f);if(!raw||!(raw.sim?ovsPlatePlayed(raw):((raw.pa||0)+(raw.outs||0))))return null;const L={...raw,stint:e.osn??0};delete L.live;
  if(e.cu&&e.cu.y===G.year&&e.cu.stint==null)e.cu={...e.cu,stint:L.stint}; /* 12-19: a player who never moved this season and is released keeps one stint key, so his current row and the saved copy are not counted twice (35zq made mid-season releases more frequent) */
  const key=ovrLineKey(L),i=e.L.findIndex(l=>ovrLineKey(l)===key);if(i<0)e.L.push(L);else e.L[i]=L;ovrKeepLines(e);wpsWatchLog(e,L);return L;
}
/* 12-05 review #82: a player in DFA waivers (e.dfa) moves only through the waiver resolution (35l r40Resolve sets OVR_WAIVER_MOVE), never by a promotion, swap or trade */
let OVR_WAIVER_MOVE=0;
function ovrCanMove(e,lg,c){return !!(!WORLD_BUILD&&G.ovr&&e&&e.r&&!e.ret&&!e.out&&(!e.dfa||OVR_WAIVER_MOVE>0)&&OVL_C[lg]?.[c]&&!(e.lg===lg&&e.c===c)&&(lg===e.lg||['MLB','AAA'].includes(lg)&&['MLB','AAA'].includes(e.lg)));}
function ovrMove(e,lg,c,why){
  if(!ovrCanMove(e,lg,c))return false;
  return ovrCommitMove(e,lg,c,why);
}
// Same-league trades, affiliate transfers and free-agent signings must
// each check eligibility first, then write the same observed stint.
function ovrCommitMove(e,lg,c,why){
  const from=e.lg,fc=e.c,f=ovlFrac(G.year);if(G.ovgm)ovgmUnassign(from,fc,[e.i]);ovrSaveObserved(e,f);e.osf=f;delete e.ose;e.osn=(e.osn||0)+1;e.lg=lg;e.c=c;delete e.kop;
  if(from==='AAA'&&lg==='MLB'&&e.ct?.mi){e.ct={y:Math.max(1,e.ct.y||1),amt:Math.max(ovusMin(),e.ct.amt||0)};e.mlbContract={y:G.year,lg:'MLB',c,kind:'40인 명단 승격'};delete e.mlbRelease;}
  else if(from==='MLB'&&lg==='AAA'&&e.ct?.y>0){e.mlbContract={y:G.year,lg:'MLB',c:fc,kind:'옵션 강등 · 보장계약 유지'};}
  e.cu=withRng(rngHash('ovr-move-line',e.i,G.year,G.day,lg,c,e.osn),()=>ovrLine(e,G.year,1));e.cu.stint=e.osn;
  (e.moves=e.moves||[]).push({y:G.year,d:G.day,from,fc,to:lg,tc:c,why});if(e.moves.length>12)e.moves.splice(0,e.moves.length-12);
  if(G.wps)wpsEv(e.n+', '+ovlNm(from,fc)+' → '+ovlNm(lg,c)+' · '+why,e.i);delete G.ovr.lineups;return true;
}
function ovrSwap(a,b,why){if(!a||!b||a===b||ovrRole(a)!==ovrRole(b))return false;const [al,ac,bl,bc]=[a.lg,a.c,b.lg,b.c];if(al===bl&&ac===bc||!ovrCanMove(a,bl,bc)||!ovrCanMove(b,al,ac))return false;if(!ovrMove(a,bl,bc,why))return false;if(!ovrMove(b,al,ac,why))throw Error('overseas reciprocal move failed');return true;}
function ovrYearLine(e,y,lg,endedOnly=false){
  const L=wpsLines(e).filter(h=>h.y===y&&ovlKey(h.lvl)===lg&&(!endedOnly||!h.live));if(!L.length)return null;
  const out={...L[L.length-1]};if(L.length===1)return out;
  for(const k of ['g','pa','ab','h','d','tr','hr','r','rbi','sb','cs','bb','hbp','sf','so','outs','er','w','l','sv','hld'])if(L.every(h=>Number.isFinite(h[k])))out[k]=L.reduce((n,h)=>n+h[k],0);else delete out[k];
  out.stints=L.length;out.live=L.some(h=>h.live)?1:0;return out;
}
/* Coaches choose actual roles; the UI exposes the resulting names/order only,
   with the same restricted scouting grades as every other overseas card. */
function ovrLineupPeople(lg,c,base){
  const out=base?base.slice():[...(G.wps?.L||[]),...ovrAll()].filter(e=>!e.ret&&!e.out&&!e.dfa&&!e.fa&&e.lg===lg&&e.c===c), /* 12-05 review #80/#82: a released free agent (e.fa, 35l r40Release) or a player in DFA waivers keeps his club for history but is off the active roster: no lineup, rotation or bullpen */ids=new Set(out.map(e=>String(e.i)));
  for(const a of G.abroad||[]){if(a.back||a.end!=null||ovlKey(a.lg)!==lg||a.ci!==c||ids.has(String(a.id)))continue;let p=G.players[a.id]||a.fr;if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(x){}if(!p?.r)continue;out.push({i:a.id,n:a.name,P:a.isP?1:0,r:p.r,ps:p.pos,ro:p.role||(p.r.sta>=48?'SP':'RP')});ids.add(String(a.id));}return out;
}
function ovrDeriveLineup(lg,c,base){
  const people=ovrLineupPeople(lg,c,base),bat=e=>(e.r.con||0)*.4+(e.r.pow||0)*.4+(e.r.eye||0)*.2,pit=e=>(e.r.stf||0)*.45+(e.r.ctl||0)*.35+(e.r.sta||0)*.2,used=new Set(),field=[];
  for(const pos of ['C','SS','2B','CF','3B','RF','LF','1B','DH']){const L=people.filter(e=>!e.P&&!used.has(e.i)&&(pos==='DH'||e.ps===pos)).sort((a,b)=>bat(b)-bat(a)||a.i-b.i);if(L.length){const e=L[0];used.add(e.i);field.push({id:e.i,pos,e});}}
  const pool=field.slice(),take=score=>{pool.sort((a,b)=>score(b.e)-score(a.e)||a.id-b.id);return pool.shift();},order=[];order[0]=take(e=>(e.r.con||0)*.3+(e.r.eye||0)*.45+(e.r.spd||0)*.25);order[3]=take(e=>(e.r.pow||0)*.7+bat(e)*.3);order[2]=take(bat);order[1]=take(e=>(e.r.con||0)*.5+(e.r.eye||0)*.4+(e.r.spd||0)*.1);for(let i=4;i<9;i++)order[i]=take(bat);
  const batting=order.filter(Boolean).map((p,i)=>({id:p.id,pos:p.pos,order:i+1})),rotation=people.filter(e=>e.P&&e.ro==='SP').sort((a,b)=>pit(b)-pit(a)||a.i-b.i).slice(0,5).map((e,i)=>({id:e.i,role:(i+1)+'선발'}));
  const starters=new Set(rotation.map(e=>e.id)),bullpen=people.filter(e=>e.P&&!starters.has(e.i)).sort((a,b)=>pit(b)-pit(a)||a.i-b.i).map((e,i)=>({id:e.i,role:i===0?'마무리':i<=2?'셋업':'중간계투'}));return {y:G.year,d:G.day,pool:people.map(e=>e.i).sort((a,b)=>a-b).join(','),batting,rotation,bullpen};
}
function ovrClubLineup(lg,c,base){
  if(ovgmRosterMode(lg))return ovgmLineup(lg,c);
  const saved=G.ovr?.lineups?.[lg+':'+c],ids=new Set(ovrLineupPeople(lg,c,base).map(e=>e.i));return saved&&saved.y===G.year&&saved.pool===[...ids].sort((a,b)=>a-b).join(',')&&[...saved.batting,...saved.rotation,...saved.bullpen].every(p=>ids.has(p.id))?saved:ovrDeriveLineup(lg,c,base);} /* base: that club's active people (same filter and order as ovrLineupPeople's scan), perf 12-05f */
/* Perf 12-05f: active overseas people of one league grouped by club, in scan order (= ovrLineupPeople's filter per club). Only for a stretch with no roster moves. */
function ovrPeopleByClub(lg){const M=new Map();for(const e of [...(G.wps?.L||[]),...ovrAll()]){if(e.ret||e.out||e.dfa||e.fa||e.lg!==lg)continue; /* 12-06x review: same active-roster filter as ovrLineupPeople (released / DFA players stay out of the indexed path too) */let L=M.get(e.c);if(!L)M.set(e.c,L=[]);L.push(e);}return M;}
function ovrLineupsUpdate(){if(WORLD_BUILD||!G.ovr)return 0;G.ovr.lineups=Object.fromEntries(WPS_LGS.flatMap(lg=>{const by=ovrPeopleByClub(lg);return OVL_C[lg].map((_,c)=>[lg+':'+c,ovrDeriveLineup(lg,c,by.get(c)||[])]);}));return Object.keys(G.ovr.lineups).length;} /* perf 12-08: each league's active people grouped once (ovrPeopleByClub, same filter and order); nothing moves while lineups are derived */
function ovrLifecycleWeek(){
  const S=G?.ovr;if(WORLD_BUILD||!S)return 0;const week=G.year+':'+Math.floor(G.day/7);if(S.lifeWeek===week)return 0;S.lifeWeek=week;let n=0;const f=ovlFrac(G.year);
  if(ovgmSeason('MLB')&&G.ovgm)n+=ovgmWeek();
  else if(f>=.12&&f<=.92){
    // A legacy season keeps its fixture engine after a takeover. Its old
    // automatic traders cannot act for the new GM or move a locked contract.
    const movable=e=>!e.ret&&!e.out&&!e.dfa&&!e.fa&&!ovrOpportunityActive(e)&&e.ct?.y>0&&
      (!G.ovgm||!ovgmOwn(e.lg,e.c)&&e.ogLock!==G.year&&!ovgmListed(e));
    for(let c=0;c<OVL_C.MLB.length;c++){
      if(withRng(rngHash('ovr-affiliate-week',week,c),()=>R())>=.45)continue; /* owner 12-01 '트리플A·메이저 연계가 잘': .2 → .45, 강등 기준 ERA 5.5→5.0 · OPS .660→.690 */
      const people=[...(G.wps?.L||[]),...ovrAll()],down=people.filter(e=>e.lg==='MLB'&&e.c===c&&movable(e)).filter(e=>{const h=ovrObserved(e);return h&&(e.P?h.outs>=30&&h.er*27/Math.max(1,h.outs)>=5.0:h.pa>=45&&bRate(wpsH(h,false)).ops<.69);}).sort((a,b)=>wpsOvr(a)-wpsOvr(b)||a.i-b.i);
      for(const d of down){const up=people.filter(e=>e.lg==='AAA'&&e.c===c&&movable(e)&&ovrRole(e)===ovrRole(d)&&e.a<=32&&wpsOvr(e)>=Math.max(wpsSt('MLB')-4,wpsOvr(d)+5)).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i)[0];if(up&&ovrSwap(d,up,'같은 산하 구단 승격·강등')){n++;break;}}
    }
    if(withRng(rngHash('ovr-trade-week',week),()=>R())<.35){const people=[...(G.wps?.L||[]),...ovrAll()].filter(e=>movable(e)&&e.lg==='AAA'&&e.ct.mi),rank=e=>rngHash('ovr-trade-person',week,e.i);people.sort((a,b)=>rank(a)-rank(b)||a.i-b.i);const a=people[0],b=a&&people.find(e=>e.c!==a.c&&ovrRole(e)===ovrRole(a));if(b&&ovrSwap(a,b,'해외 구단 간 트레이드 · 기존 계약 승계'))n++;}
    /* MLB 마감 트레이드(owner 12-01 "해외 구단끼리도 트레이드가 일어나야"): 시즌 35~65% 구간. 하위 1/3 구단의 28세 이상 주전급을 상위 1/3 구단의 같은 보직 약한 선수와 맞바꾼다(우승 경쟁 구단이 보강). 별도 난수.
       12-18 (owner: US-style league, weakest club protection, trades are common): every seller of the week decides on its own (OVLEG.usSell a week) and sells
       to a contender it has not dealt with this week; the player's 10-and-5 / no-trade-clause consent still applies (35zj). */
    if(f>=.35&&f<=.65){ const nC=OVL_C.MLB.length, rk=c=>{ try{ return ovlTeamRec('MLB',c,G.year)?.rk??99; }catch(x){ return 99; } }, cs=[...Array(nC).keys()].sort((x,y)=>rk(x)-rk(y)||x-y), top=cs.slice(0,Math.ceil(nC/3)), low=cs.slice(-Math.ceil(nC/3)), people=[...(G.wps?.L||[]),...ovrAll()].filter(e=>movable(e)&&e.lg==='MLB');
      const pick=k=>rngHash('ovr-mlb-trade',week,k), used=new Set(), moved=new Set();
      for(const seller of low.slice().sort((x,y)=>pick(x)-pick(y)||x-y)){
        if(withRng(rngHash('ovr-mlb-sell',week,seller),()=>R())>=OVLEG.usSell)continue;
        for(const buyer of top.filter(c=>!used.has(c)).sort((x,y)=>pick(x+nC*seller)-pick(y+nC*seller)||x-y)){
          const vet=people.filter(e=>e.c===seller&&e.a>=28&&!moved.has(e)&&!ovlegTradeWhy(e,buyer)).sort((x,y)=>wpsOvr(y)-wpsOvr(x)||x.i-y.i)[0], back=vet&&people.filter(e=>e.c===buyer&&!moved.has(e)&&ovrRole(e)===ovrRole(vet)&&wpsOvr(e)<wpsOvr(vet)&&!ovlegTradeWhy(e,seller)).sort((x,y)=>wpsOvr(x)-wpsOvr(y)||x.i-y.i)[0];
          if(vet&&back&&ovrSwap(vet,back,'MLB 마감 트레이드 · 우승 경쟁 구단 보강')){ n++; used.add(buyer); moved.add(vet); moved.add(back); break; }
        }
      } }
  }
  n+=ovrOpportunityWeek();ovrLineupsUpdate();return n;
}

function ovrRenewContract(e){if(e.ct&&e.ct.y>0)return false;const expired=!!(e.ct&&e.mlbContract);e.ct=wpsCt(e);if(!WORLD_BUILD&&expired&&e.lg==='AAA')e.mlbRelease={y:G.year,ct:JSON.stringify(e.ct),reason:'보존된 MLB 계약 만료 뒤 마이너 계약'};return true;}
/* This is one saved person's actual January development, not a new roll or an
   agency rebalance. Accepted quote/talk terms and already signed people stay. */
function ovrRecruitSnapshotSync(e){const p=G.players?.[e.i];if(WORLD_BUILD||!p?.ovRecruit||p.ovRecruit.joined||p.team!=null)return false;p.age=e.a;p.r={...(!p.isP&&Number.isFinite(p.r?.vit)?{vit:p.r.vit}:{}),...e.r};p.pot=Math.max(wpsOvr(e),e.pt||0);return true;}
