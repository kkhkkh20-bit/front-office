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
      if(e.ovrY===G.year){delete e.ovrY;if(!e.ct||e.ct.y<=0)e.ct=wpsCt(e);delete e.fa;active.push(e);continue;}
      delete e.ovrY;
      const l=e.cu?.y===G.year?e.cu:ovrLine(e,G.year,1);delete e.cu;
      if(!e.L.some(h=>h.y===G.year))e.L.push(l);if(e.L.length>OVR.keep){ovqKeepMlbProof(e,e.L.slice(-OVR.keep));e.L.splice(0,e.L.length-OVR.keep);}wpsWatchLog(e,l);
      if(e.ct)e.ct.y--;
      const retire=e.a>=40?1:e.a>=38?.55:e.a>=36?.2:0;
      if(R()<retire){e.ret=G.year;S.A.push(e);changes++;continue;}
      if(!e.ct||e.ct.y<=0)e.ct=wpsCt(e);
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
      e.cu=ovrLine(e,G.year,wpsInjRoll(e));
    }
  });
  return S.L.length;
}
