/* Complete overseas club rosters supplement the existing spotlight players.
   Compact people and seasonal records stay outside G.players. Their independent
   RNG/IDs cannot change domestic games, legacy WPS draws or future names. */
const OVR={v:1,nid0:3000001,keep:4};
const OVR_SLOTS=[['C',2],['1B',2],['2B',2],['3B',1],['SS',2],['LF',1],['CF',2],['RF',1],['DH',1],['SP',5],['RP',9]];
const ovrAll=()=>Array.isArray(G?.ovr?.L)?G.ovr.L:[];
function ovrGet(id){
  const S=G?.ovr;if(!S)return null;const L=ovrAll(),A=Array.isArray(S.A)?S.A:[],m=S._m;
  if(m&&m.L===L&&m.n===L.length&&m.A===A&&m.a===A.length)return m.M.get(String(id))||null;
  const M=new Map([...A,...L].map(e=>[String(e.i),e]));
  Object.defineProperty(S,'_m',{value:{L,n:L.length,A,a:A.length,M},enumerable:false,configurable:true,writable:true});
  return M.get(String(id))||null;
}
function ovrRoster(lg,c,y=G.year){
  if(y===G.year)return ovrAll().filter(e=>e.lg===lg&&e.c===c);
  return [...ovrAll(),...(Array.isArray(G?.ovr?.A)?G.ovr.A:[])].filter(e=>(e.L||[]).some(h=>h.y===y&&ovlKey(h.l||h.lvl)===lg&&h.c===c));
}
function ovrIds(){
  return new Set([...Object.keys(G.players||{}),...(G.wps?.L||[]).map(e=>e.i),...(G.ovp?.L||[]).map(e=>e.i),...(G.abroad||[]).map(e=>e.id),...ovrAll().map(e=>e.i),...(G.ovr?.A||[]).map(e=>e.i)].map(String));
}
function ovrNames(){
  return new Set([...Object.values(G.players||{}).map(p=>p.name),...(G.wps?.L||[]).map(e=>e.n),...(G.ovp?.L||[]).map(e=>e.n),...(G.abroad||[]).map(e=>e.name),...ovrAll().map(e=>e.n),...(G.ovr?.A||[]).map(e=>e.n)]);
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
      const e=ovrMake(lg,c,role,used,ids);e.L.push(ovrLine(e,y,1));if(y<G.year)e.cu=ovrLine(e,G.year,1);S.L.push(e);group.push(e);have[role]=(have[role]||0)+1;count++;
    }
    /* Spotlight position turnover must not grow every club forever. Surplus
       supplemental people leave the active roster; their real history remains. */
    let excess=group.length-34;
    for(const e of group.filter(e=>e.rr).sort((a,b)=>wpsOvr(a)-wpsOvr(b)||b.a-a.a||a.i-b.i)){
      if(excess<=0)break;const role=ovrRole(e);if((have[role]||0)<=(target[role]||0))continue;
      have[role]--;excess--;e.out=G.year;delete e.cu;S.A.push(e);remove.add(e.i);
    }
  }
  if(remove.size)S.L=S.L.filter(e=>!remove.has(e.i));
  return count;
}
function ovrMigrate(){
  if(!G||!G.wps||!Array.isArray(G.wps.L))return null;
  if(G.ovr?.v>=OVR.v&&Array.isArray(G.ovr.L)&&Array.isArray(G.ovr.A))return G.ovr;
  const previous=G.ovr;
  try{
    const y=wpsDone()||Number(G.wps.y)===G.year?G.year:G.year-1;G.ovr={v:OVR.v,y,ny:G.year,nid:OVR.nid0,L:[],A:[]};
    withRng(rngHash('ovr-build',G.year,G.wps.nid,(G.wps.L||[]).map(e=>e.i).join('|')),()=>ovrFill(y));
    return G.ovr;
  }catch(e){if(previous===undefined)delete G.ovr;else G.ovr=previous;throw e;}
}
/* Run once after the spotlight season closes, outside its RNG scope. */
function ovrSeasonEnd(){
  const S=G?.ovr;if(!S||S.y>=G.year)return 0;S.y=G.year;let changes=0;
  withRng(rngHash('ovr-end',G.year,S.nid,S.L.length),()=>{
    const active=[],used=ovrNames(),ids=ovrIds();
    for(const e of S.L){
      // A newly demoted spotlight already closed this year in its original loop.
      if(e.ovrY===G.year){delete e.ovrY;ovrRenewContract(e);delete e.fa;active.push(e);continue;}
      delete e.ovrY;
      const l=e.cu?.y===G.year?ovrObserved(e,1):ovrLine(e,G.year,1);delete e.cu;delete e.osf;delete e.osn;
      if(!e.L.some(h=>ovrLineKey(h)===ovrLineKey(l)))e.L.push(l);ovrKeepLines(e);wpsWatchLog(e,l);
      if(e.ct)e.ct.y--;
      const retire=e.a>=40?1:e.a>=38?.55:e.a>=36?.2:0;
      if(R()<retire){e.ret=G.year;S.A.push(e);changes++;continue;}
      ovrRenewContract(e);
      active.push(e);
    }
    S.L=active;
    const watched=new Set((G.ovw||[]).map(w=>String(w.id)));
    S.A=S.A.filter(e=>(e.ret??e.out)>=G.year-OVR.keep||watched.has(String(e.i)));
    changes+=ovrFill(G.year,used,ids);
  });
  return changes;
}
function ovrNewYear(){
  const S=G?.ovr;if(!S||S.ny>=G.year)return 0;S.ny=G.year;
  withRng(rngHash('ovr-year',G.year,S.nid,S.L.length),()=>{
    for(const e of S.L){
      e.a++;ovqRosterAgeSync(e);const o=wpsOvr(e),age=e.a<=24?1:e.a<=27?.4:e.a<=30?0:e.a<=33?-.7:-1.7,up=e.a<=28?Math.min(Math.max(0,(e.pt||o)-o),rnd(0,1.4)):0,z=N(0,.45);
      for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]+age+up+z,20,80)*10)/10;
      e.pt=Math.max(e.pt||0,wpsOvr(e));if(e.a>=34)e.t='v';else if(e.a>=26)e.t='r';
      delete e.osf;delete e.osn;e.cu=ovrLine(e,G.year,wpsInjRoll(e));ovrRecruitSnapshotSync(e);
    }
  });
  return S.L.length;
}

/* Foreign opportunity windows are actual club decisions, persisted on the same
   person. These rates/durations are gameplay choices, not real release rates. */
function ovrMlbReleased(e){return !!(e?.mlbRelease&&e.mlbRelease.y<=G.year&&e.mlbRelease.ct===JSON.stringify(e.ct));}
function ovrOpportunityActive(e){const w=e?.kop;return !!(w&&w.start<=G.day&&G.day<=w.end&&w.lg===e.lg&&w.c===e.c&&w.ct===JSON.stringify(e.ct)&&w.consent===1);}
/* A ready minor leaguer with a clear five-point MLB upgrade is held for that
   route; otherwise the existing affiliate starter/depth can block promotion.
   Clubs know their own tools. The public UI exposes the depth, not exact grades. */
function ovrPromotionBlocked(e){if(e?.lg!=='AAA')return false;const role=ovrRole(e),L=ovrLineupPeople('MLB',e.c).filter(p=>ovrRole(p)===role).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i);if(!L.length)return false;const cutoff=L[Math.min(L.length-1,role==='SP'?4:role==='RP'?7:0)];return wpsOvr(e)<wpsOvr(cutoff)+5;}
function ovrOpportunityWeek(){
  const S=G?.ovr;if(WORLD_BUILD||!S)return 0;const week=G.year+':'+Math.floor(G.day/7);if(S.opWeek===week)return 0;S.opWeek=week;
  const clubs=new Map();
  for(const e of [...(G.wps?.L||[]),...ovrAll()]){
    if(e.lg!=='AAA'||e.a<26||e.fa||!e.ct||e.ct.y<=0||ovqRosterContractWhy(e)||!ovrPromotionBlocked(e)||ovrOpportunityActive(e)||e.kop&&G.day<(e.kop.next??e.kop.end+56))continue;
    const k=e.c+':'+(e.P?'P':'B');if(!clubs.has(k))clubs.set(k,[]);clubs.get(k).push(e);
  }
  let n=0;
  for(const [k,L]of clubs){
    const active=[...(G.wps?.L||[]),...ovrAll()].some(e=>e.lg==='AAA'&&e.c===L[0].c&&!!e.P===!!L[0].P&&ovrOpportunityActive(e));if(active)continue;
    const roll=withRng(rngHash('ovr-opportunity-club',week,k),()=>R());if(roll>=.6)continue;
    const score=e=>ovqRosterQuote(e)/USD+withRng(rngHash('ovr-opportunity-person',week,e.i),()=>rnd(0,18));
    const e=L.map(e=>({e,s:score(e)})).sort((a,b)=>b.s-a.s||a.e.i-b.e.i)[0].e;
    const days=withRng(rngHash('ovr-opportunity-duration',week,e.i),()=>ri(14,27)),id=week+':'+e.i;
    e.kop={id,y:G.year,start:G.day,end:G.day+days,next:G.day+84,lg:e.lg,c:e.c,ct:JSON.stringify(e.ct),consent:1,reason:'빅리그 자리 경쟁 · 원 구단 해외 이적 검토'};n++;
    if((G.ovw||[]).some(w=>String(w.id)===String(e.i)))try{ovfPush({id:e.i,from:null},e.n+', 원 구단이 '+dmd(e.kop.end)+'까지 해외 이적 검토 · 무상 방출 동의',7);}catch(x){}
  }
  return n;
}

/* Midseason compact-world stints conserve already observed statistics. A new
   projection is generated once on the actual move, never on a screen read. */
const ovrLineKey=l=>[l.y,ovlKey(l.l||l.lvl),l.c??'',l.stint??0].join(':');
function ovrObserved(e,f=ovlFrac(G.year)){if(!e?.cu||e.cu.y!==G.year)return null;return ovsPart(e.cu,clamp(f-(e.osf??0),0,1));}
function ovrKeepLines(e){const min=G.year-OVR.keep+1,kept=e.L.filter(l=>l.y>=min);ovqKeepMlbProof(e,kept);e.L=kept;}
function ovrSaveObserved(e,f=ovlFrac(G.year)){
  const raw=ovrObserved(e,f);if(!raw||!((raw.pa||0)+(raw.outs||0)))return null;const L={...raw,stint:e.osn??0};delete L.live;
  const key=ovrLineKey(L),i=e.L.findIndex(l=>ovrLineKey(l)===key);if(i<0)e.L.push(L);else e.L[i]=L;ovrKeepLines(e);wpsWatchLog(e,L);return L;
}
function ovrCanMove(e,lg,c){return !!(!WORLD_BUILD&&G.ovr&&e&&e.r&&!e.ret&&!e.out&&OVL_C[lg]?.[c]&&!(e.lg===lg&&e.c===c)&&(lg===e.lg||['MLB','AAA'].includes(lg)&&['MLB','AAA'].includes(e.lg)));}
function ovrMove(e,lg,c,why){
  if(!ovrCanMove(e,lg,c))return false;
  const from=e.lg,fc=e.c,f=ovlFrac(G.year);ovrSaveObserved(e,f);e.osf=f;e.osn=(e.osn||0)+1;e.lg=lg;e.c=c;delete e.kop;
  if(from==='AAA'&&lg==='MLB'&&e.ct?.mi){e.ct={y:Math.max(1,e.ct.y||1),amt:Math.max(74,e.ct.amt||0)};e.mlbContract={y:G.year,lg:'MLB',c,kind:'40인 명단 승격'};delete e.mlbRelease;}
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
function ovrLineupPeople(lg,c){
  const out=[...(G.wps?.L||[]),...ovrAll()].filter(e=>!e.ret&&!e.out&&e.lg===lg&&e.c===c),ids=new Set(out.map(e=>String(e.i)));
  for(const a of G.abroad||[]){if(a.back||a.end!=null||ovlKey(a.lg)!==lg||a.ci!==c||ids.has(String(a.id)))continue;let p=G.players[a.id]||a.fr;if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(x){}if(!p?.r)continue;out.push({i:a.id,n:a.name,P:a.isP?1:0,r:p.r,ps:p.pos,ro:p.role||(p.r.sta>=48?'SP':'RP')});ids.add(String(a.id));}return out;
}
function ovrDeriveLineup(lg,c){
  const people=ovrLineupPeople(lg,c),bat=e=>(e.r.con||0)*.4+(e.r.pow||0)*.4+(e.r.eye||0)*.2,pit=e=>(e.r.stf||0)*.45+(e.r.ctl||0)*.35+(e.r.sta||0)*.2,used=new Set(),field=[];
  for(const pos of ['C','SS','2B','CF','3B','RF','LF','1B','DH']){const L=people.filter(e=>!e.P&&!used.has(e.i)&&(pos==='DH'||e.ps===pos)).sort((a,b)=>bat(b)-bat(a)||a.i-b.i);if(L.length){const e=L[0];used.add(e.i);field.push({id:e.i,pos,e});}}
  const pool=field.slice(),take=score=>{pool.sort((a,b)=>score(b.e)-score(a.e)||a.id-b.id);return pool.shift();},order=[];order[0]=take(e=>(e.r.con||0)*.3+(e.r.eye||0)*.45+(e.r.spd||0)*.25);order[3]=take(e=>(e.r.pow||0)*.7+bat(e)*.3);order[2]=take(bat);order[1]=take(e=>(e.r.con||0)*.5+(e.r.eye||0)*.4+(e.r.spd||0)*.1);for(let i=4;i<9;i++)order[i]=take(bat);
  const batting=order.filter(Boolean).map((p,i)=>({id:p.id,pos:p.pos,order:i+1})),rotation=people.filter(e=>e.P&&e.ro==='SP').sort((a,b)=>pit(b)-pit(a)||a.i-b.i).slice(0,5).map((e,i)=>({id:e.i,role:(i+1)+'선발'}));
  const starters=new Set(rotation.map(e=>e.id)),bullpen=people.filter(e=>e.P&&!starters.has(e.i)).sort((a,b)=>pit(b)-pit(a)||a.i-b.i).map((e,i)=>({id:e.i,role:i===0?'마무리':i<=2?'셋업':'중간계투'}));return {y:G.year,d:G.day,pool:people.map(e=>e.i).sort((a,b)=>a-b).join(','),batting,rotation,bullpen};
}
function ovrClubLineup(lg,c){const saved=G.ovr?.lineups?.[lg+':'+c],ids=new Set(ovrLineupPeople(lg,c).map(e=>e.i));return saved&&saved.y===G.year&&saved.pool===[...ids].sort((a,b)=>a-b).join(',')&&[...saved.batting,...saved.rotation,...saved.bullpen].every(p=>ids.has(p.id))?saved:ovrDeriveLineup(lg,c);}
function ovrLineupsUpdate(){if(WORLD_BUILD||!G.ovr)return 0;G.ovr.lineups=Object.fromEntries(WPS_LGS.flatMap(lg=>OVL_C[lg].map((_,c)=>[lg+':'+c,ovrDeriveLineup(lg,c)])));return Object.keys(G.ovr.lineups).length;}
function ovrLifecycleWeek(){
  const S=G?.ovr;if(WORLD_BUILD||!S)return 0;const week=G.year+':'+Math.floor(G.day/7);if(S.lifeWeek===week)return 0;S.lifeWeek=week;let n=0;const f=ovlFrac(G.year);
  if(f>=.12&&f<=.92){
    const movable=e=>!e.ret&&!e.out&&!ovrOpportunityActive(e)&&!G.players[e.i]?.ovRecruit&&e.ct?.y>0;
    for(let c=0;c<OVL_C.MLB.length;c++){
      if(withRng(rngHash('ovr-affiliate-week',week,c),()=>R())>=.2)continue;
      const people=[...(G.wps?.L||[]),...ovrAll()],down=people.filter(e=>e.lg==='MLB'&&e.c===c&&movable(e)).filter(e=>{const h=ovrObserved(e);return h&&(e.P?h.outs>=30&&h.er*27/Math.max(1,h.outs)>=5.5:h.pa>=45&&bRate(wpsH(h,false)).ops<.66);}).sort((a,b)=>wpsOvr(a)-wpsOvr(b)||a.i-b.i);
      for(const d of down){const up=people.filter(e=>e.lg==='AAA'&&e.c===c&&movable(e)&&ovrRole(e)===ovrRole(d)&&e.a<=32&&wpsOvr(e)>=Math.max(59,wpsOvr(d)+5)).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i)[0];if(up&&ovrSwap(d,up,'같은 산하 구단 승격·강등')){n++;break;}}
    }
    if(withRng(rngHash('ovr-trade-week',week),()=>R())<.35){const people=[...(G.wps?.L||[]),...ovrAll()].filter(e=>movable(e)&&e.lg==='AAA'&&e.ct.mi),rank=e=>rngHash('ovr-trade-person',week,e.i);people.sort((a,b)=>rank(a)-rank(b)||a.i-b.i);const a=people[0],b=a&&people.find(e=>e.c!==a.c&&ovrRole(e)===ovrRole(a));if(b&&ovrSwap(a,b,'해외 구단 간 트레이드 · 기존 계약 승계'))n++;}
  }
  n+=ovrOpportunityWeek();ovrLineupsUpdate();return n;
}

function ovrRenewContract(e){if(e.ct&&e.ct.y>0)return false;const expired=!!(e.ct&&e.mlbContract);e.ct=wpsCt(e);if(!WORLD_BUILD&&expired&&e.lg==='AAA')e.mlbRelease={y:G.year,ct:JSON.stringify(e.ct),reason:'보존된 MLB 계약 만료 뒤 마이너 계약'};return true;}
/* This is one saved person's actual January development, not a new roll or an
   agency rebalance. Accepted quote/talk terms and already signed people stay. */
function ovrRecruitSnapshotSync(e){const p=G.players?.[e.i];if(WORLD_BUILD||!p?.ovRecruit||p.ovRecruit.joined||p.team!=null)return false;p.age=e.a;p.r={...e.r};p.pot=Math.max(wpsOvr(e),e.pt||0);return true;}
